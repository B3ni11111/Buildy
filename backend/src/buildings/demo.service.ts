import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { removeUploads } from '../uploads/uploads.js';
import type { AuthUser } from '../auth/auth-user.type.js';
import { BuildingsService } from './buildings.service.js';
import { DEMO_FILES_PREFIX, DEMO_TX_OPTIONS, VISITOR_APT_FROM, restoreDemoContent } from './demo-content.js';

/** The demo building's content is wiped when its last reset is older than this. */
export const DEMO_RESET_MS = 24 * 60 * 60 * 1000;
/** Safety cap so an open building cannot grow without limit. */
const MAX_DEMO_MEMBERS = 300;

export type DemoRole = 'resident' | 'committee_head';

/**
 * The open "recruiter" building. Anyone signed in can join it, as a resident or as the committee head,
 * and try every feature next to fake neighbours. Visitors stay members; everything else (what they add
 * or change, and the fake content) goes back to its fake state every 24 hours.
 *
 * There is no scheduler: whoever opens or joins the building after 24 hours triggers the reset
 * (one atomic UPDATE decides who runs it, so two requests never reset twice).
 */
@Injectable()
export class DemoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly buildings: BuildingsService,
  ) {}

  /** Is there a demo building to offer? (The rail shows its entry only then.) */
  async info() {
    const demo = await this.prisma.building.findFirst({ where: { isDemo: true }, select: { id: true, name: true } });
    return demo ?? null;
  }

  /**
   * Joins the demo building with the chosen role, or switches role if already in it.
   * Returns the building like `GET /buildings/mine` does.
   */
  async join(authUser: AuthUser, role: DemoRole) {
    const user = await this.usersService.findOrCreate(authUser);
    const demo = await this.prisma.building.findFirst({ where: { isDemo: true }, select: { id: true } });
    if (!demo) throw new NotFoundException('There is no demo building right now');
    await this.ensureFresh(demo.id);

    await this.prisma.$transaction(async (tx) => {
      const already = await tx.buildingUser.findUnique({ where: { buildingId_userId: { buildingId: demo.id, userId: user.id } } });
      if (!already) {
        if ((await tx.buildingUser.count({ where: { buildingId: demo.id } })) >= MAX_DEMO_MEMBERS) {
          throw new ConflictException('The demo building is full right now, try again tomorrow');
        }
        await tx.buildingUser.create({ data: { buildingId: demo.id, userId: user.id } });
      }
      // The role they picked: a committee head lives here too, so both see the resident side of their apartment.
      await tx.userRoleAssignment.deleteMany({ where: { buildingId: demo.id, userId: user.id } });
      await tx.userRoleAssignment.createMany({
        data: [
          { buildingId: demo.id, userId: user.id, role: 'resident' },
          ...(role === 'committee_head' ? [{ buildingId: demo.id, userId: user.id, role: 'committee_head' as const }] : []),
        ],
      });
      const hasApartment = await tx.apartmentResident.findFirst({ where: { userId: user.id, apartment: { buildingId: demo.id } } });
      if (hasApartment) return;
      // Their own apartment, numbered from 101: reuse an empty one (someone left) before opening a new number.
      const apartments = await tx.apartment.findMany({
        where: { buildingId: demo.id, number: { gte: VISITOR_APT_FROM } },
        select: { id: true, number: true, _count: { select: { residents: true } } },
        orderBy: { number: 'asc' },
      });
      const free = apartments.find((a) => a._count.residents === 0);
      const next = (apartments.at(-1)?.number ?? VISITOR_APT_FROM - 1) + 1;
      const apartmentId =
        free?.id ??
        (await tx.apartment.create({ data: { buildingId: demo.id, number: next, floor: 1 + ((next - VISITOR_APT_FROM) % 4) } })).id;
      await tx.apartmentResident.create({ data: { apartmentId, userId: user.id, relationType: 'owner' } });
    });
    return this.buildings.detail(demo.id, user);
  }

  /** Called when a user loads their buildings: resets any demo building they are in that is due. */
  async refreshMine(authUser: AuthUser) {
    const rows = await this.prisma.building.findMany({
      where: { isDemo: true, members: { some: { user: { cognitoSub: authUser.cognitoSub } } } },
      select: { id: true },
    });
    for (const { id } of rows) await this.ensureFresh(id);
  }

  /** Resets the building if its last reset is more than 24 hours ago. Cheap when it is not due. */
  async ensureFresh(buildingId: string) {
    const cutoff = new Date(Date.now() - DEMO_RESET_MS);
    // The first caller past the cutoff claims the reset; everyone else sees count 0 and moves on.
    const claimed = await this.prisma.building.updateMany({
      where: { id: buildingId, isDemo: true, OR: [{ demoResetAt: null }, { demoResetAt: { lt: cutoff } }] },
      data: { demoResetAt: new Date() },
    });
    if (claimed.count === 1) await this.reset(buildingId);
  }

  /** Wipes everything the visitors created or changed and puts the fake content back. Visitors stay members. */
  async reset(buildingId: string) {
    // Files first, while the rows that name them still exist. The sample files are shared and stay.
    const [docs, attachments] = await Promise.all([
      this.prisma.doc.findMany({ where: { buildingId }, select: { src: true } }),
      this.prisma.issueAttachment.findMany({ where: { issue: { buildingId } }, select: { src: true } }),
    ]);
    const keys = [...docs, ...attachments].map((r) => r.src).filter((k) => !k.startsWith(DEMO_FILES_PREFIX));

    await this.prisma.$transaction(async (tx) => {
      await tx.issue.deleteMany({ where: { buildingId } }); // updates and attachments go with them
      await tx.doc.deleteMany({ where: { buildingId } });
      await tx.paymentTransaction.deleteMany({ where: { buildingId } });
      await tx.payment.deleteMany({ where: { buildingId } });
      await tx.notification.deleteMany({ where: { buildingId } });
      await tx.contactLink.deleteMany({ where: { buildingId } });
      await tx.buildingBlock.deleteMany({ where: { buildingId } });
      // Visitors' apartments stay (they say who lives where); only what management set on them is cleared.
      await tx.apartment.updateMany({ where: { buildingId, number: { gte: VISITOR_APT_FROM } }, data: { monthlyPayment: null, paymentMethod: null, payerId: null } });
      await restoreDemoContent(tx, buildingId);
    }, DEMO_TX_OPTIONS);
    // Best effort: a failed delete only leaves an orphan file, never a broken building.
    await removeUploads(keys).catch(() => undefined);
  }

}
