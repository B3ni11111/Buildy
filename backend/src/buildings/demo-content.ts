import { randomBytes } from 'node:crypto';
import type { Prisma, PaymentConfirmation, RelationType } from '@prisma/client';
import { currentPeriod, periodsBack } from '../payments/period.js';

// The fake "lived-in" content of the open demo building (for recruiters). No Nest imports, so both the
// app (DemoService, every reset) and prisma/seed-demo.ts (first creation) use it.
//
// Fake people have a cognito_sub starting with "demo-": nobody can sign in as them, the reset puts them
// back, and a visitor may remove or edit them (never a real visitor).

type Db = Prisma.TransactionClient;

export const DEMO_SUB_PREFIX = 'demo-';
/** The committee head of the fake building (kept from the first version of the demo). */
export const DEMO_HEAD_SUB = 'demo-neighbour';
/** Visitors get apartments from this number up, so they never collide with the fake ones (1-12). */
export const VISITOR_APT_FROM = 101;
/** Sample files live under this key prefix and are never deleted by a reset. */
export const DEMO_FILES_PREFIX = 'buildings/demo-samples/';

export const DEMO_DEFAULTS = {
  name: 'Buildy Demo Building',
  description: 'A pretend building with pretend neighbours, open to everyone who wants to see how Buildy works. What visitors add is cleared every 24 hours.',
  entryCode: '1234',
  defaultFee: 400,
};

export const isFakeSub = (sub: string | null | undefined) => !!sub && sub.startsWith(DEMO_SUB_PREFIX);

interface FakePerson { sub: string; name: string; apt: number; rel: RelationType; head?: boolean }
const PEOPLE: FakePerson[] = [
  { sub: DEMO_HEAD_SUB, name: 'Dana Levi', apt: 1, rel: 'owner', head: true },
  { sub: 'demo-yossi', name: 'Yossi Cohen', apt: 2, rel: 'owner' },
  { sub: 'demo-amir', name: 'Amir Katz', apt: 3, rel: 'owner' },
  { sub: 'demo-noa', name: 'Noa Bar', apt: 3, rel: 'tenant' },
  { sub: 'demo-ronit', name: 'Ronit Shapiro', apt: 4, rel: 'owner' },
  { sub: 'demo-david', name: 'David Mizrahi', apt: 5, rel: 'owner' },
  { sub: 'demo-tamar', name: 'Tamar Golan', apt: 6, rel: 'tenant' },
  { sub: 'demo-eli', name: 'Eli Peretz', apt: 7, rel: 'owner' },
  { sub: 'demo-shira', name: 'Shira Friedman', apt: 8, rel: 'owner' },
  { sub: 'demo-omer', name: 'Omer Azulay', apt: 9, rel: 'owner' },
  { sub: 'demo-lior', name: 'Lior Ben-David', apt: 10, rel: 'owner' },
  { sub: 'demo-michal', name: 'Michal Avraham', apt: 10, rel: 'tenant' },
  { sub: 'demo-avi', name: 'Avi Rosen', apt: 11, rel: 'owner' },
  { sub: 'demo-yael', name: 'Yael Dahan', apt: 12, rel: 'owner' },
];
/** 12 apartments, 3 per floor; the top floor is bigger and pays more. */
const APARTMENTS = Array.from({ length: 12 }, (_, i) => ({ number: i + 1, floor: Math.floor(i / 3) + 1, fee: i >= 9 ? 450 : 400 }));

/** Sample documents (PDFs made by `samplePdf`, uploaded once by the seed). */
export const SAMPLE_DOCS = [
  { file: 'house-rules.pdf', title: 'House rules', by: DEMO_HEAD_SUB, committeeOnly: false, daysAgo: 40,
    lines: ['House rules', '', 'Quiet hours: 14:00-16:00 and 23:00-07:00.', 'Bikes and strollers go in the storage room, not the lobby.', 'Recycling bins are behind the building.', 'Report anything broken in Buildy.'] },
  { file: 'cleaning-schedule.pdf', title: 'Cleaning schedule', by: DEMO_HEAD_SUB, committeeOnly: false, daysAgo: 12,
    lines: ['Cleaning schedule', '', 'Stairwell and lobby: Sunday and Wednesday.', 'Windows: first Monday of the month.', 'Garden: every second Thursday.'] },
  { file: 'elevator-contract.pdf', title: 'Elevator service contract', by: DEMO_HEAD_SUB, committeeOnly: true, daysAgo: 25,
    lines: ['Elevator service contract (sample)', '', 'Monthly check and yearly safety inspection.', 'Emergency call-out within 4 hours.', 'This is a pretend document for the demo.'] },
  { file: 'garden-quote.pdf', title: 'Garden renovation quote', by: 'demo-shira', committeeOnly: false, daysAgo: 3,
    lines: ['Garden renovation quote (sample)', '', 'New lawn and irrigation: 6,500 ILS.', 'Two benches: 1,800 ILS.', 'Uploaded by a neighbour to discuss at the next meeting.'] },
];

/** A tiny one-page PDF with a few lines of text (Helvetica), so the sample documents open for real. */
export function samplePdf(lines: string[]): Buffer {
  const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const text = lines.map((l, i) => `BT /F1 ${i === 0 ? 20 : 12} Tf 72 ${740 - i * 24} Td (${esc(l)}) Tj ET`).join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out);
}

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

/** Puts the fake people back (users, membership, roles, apartments, links). Visitors are left as they are. */
async function restorePeople(tx: Db, buildingId: string) {
  const users = new Map<string, string>();
  for (const p of PEOPLE) {
    const u = await tx.user.upsert({
      where: { cognitoSub: p.sub },
      update: { name: p.name },
      create: { cognitoSub: p.sub, name: p.name, language: 'en', onboardedAt: new Date() },
      select: { id: true },
    });
    users.set(p.sub, u.id);
  }
  const ids = [...users.values()];
  // A visitor may have moved fake people around: their links outside their own apartment go.
  await tx.apartmentResident.deleteMany({ where: { userId: { in: ids }, apartment: { buildingId } } });
  await tx.userRoleAssignment.deleteMany({ where: { userId: { in: ids }, buildingId } });
  await tx.buildingUser.createMany({ data: ids.map((userId) => ({ buildingId, userId })), skipDuplicates: true });
  await tx.userRoleAssignment.createMany({
    data: PEOPLE.flatMap((p) => [
      { buildingId, userId: users.get(p.sub)!, role: 'resident' as const },
      ...(p.head ? [{ buildingId, userId: users.get(p.sub)!, role: 'committee_head' as const }] : []),
    ]),
    skipDuplicates: true,
  });
  const apts = new Map<number, number>();
  for (const a of APARTMENTS) {
    const row = await tx.apartment.upsert({
      where: { buildingId_number: { buildingId, number: a.number } },
      update: { floor: a.floor, monthlyPayment: a.fee, paymentMethod: 'card', payerId: null },
      create: { buildingId, number: a.number, floor: a.floor, monthlyPayment: a.fee, paymentMethod: 'card' },
      select: { id: true },
    });
    apts.set(a.number, row.id);
  }
  // Fake apartments belong to fake people only.
  await tx.apartmentResident.deleteMany({ where: { apartmentId: { in: [...apts.values()] } } });
  await tx.apartmentResident.createMany({
    data: PEOPLE.map((p) => ({ apartmentId: apts.get(p.apt)!, userId: users.get(p.sub)!, relationType: p.rel, linkedAt: ago(400) })),
  });
  return { users, apts };
}

/** Three past months (mostly paid, one apartment in debt) and the current month about half paid. */
async function restorePayments(tx: Db, buildingId: string, users: Map<string, string>, apts: Map<number, number>) {
  const head = users.get(DEMO_HEAD_SUB)!;
  // An owner pays; an apartment with only a renter (6) is paid by the renter.
  const payerOf = (n: number) => users.get((PEOPLE.find((p) => p.apt === n && p.rel === 'owner') ?? PEOPLE.find((p) => p.apt === n)!).sub)!;
  const now = Date.now();
  const paidCurrent = new Set([1, 2, 4, 5, 8, 9, 12]);
  for (const back of [3, 2, 1, 0]) {
    const period = back === 0 ? currentPeriod() : periodsBack(back);
    for (const a of APARTMENTS) {
      const unpaid = back === 0 ? !paidCurrent.has(a.number) : a.number === 7 && back <= 2;
      const part = back === 1 && a.number === 11;
      const paidAmount = unpaid ? 0 : part ? 200 : a.fee;
      // Paid a few days into the period, never in the future.
      let paidAt = new Date(period.getTime() + ((a.number * 7) % 9 + 1) * DAY);
      if (paidAt.getTime() > now) paidAt = new Date(Math.max(period.getTime() + 60_000, now - a.number * 60 * 60 * 1000));
      const confirmation: PaymentConfirmation = back === 3 ? 'bulk' : a.number % 3 === 0 ? 'self' : 'single';
      const payer = payerOf(a.number);
      const row = await tx.payment.create({
        data: {
          buildingId, apartmentId: apts.get(a.number)!, apartmentNumber: a.number, period, amount: a.fee, paidAmount,
          status: paidAmount >= a.fee ? 'paid' : 'unpaid',
          ...(paidAmount > 0 ? { paidAt, paidById: payer, confirmedById: confirmation === 'self' ? payer : head, confirmation, method: 'card' as const } : {}),
        },
      });
      if (paidAmount > 0) {
        await tx.paymentTransaction.create({
          data: {
            buildingId, apartmentId: apts.get(a.number)!, apartmentNumber: a.number, amount: paidAmount, method: 'card',
            reference: 'DEMO-' + randomBytes(5).toString('hex').toUpperCase(),
            paidById: payer, confirmedById: confirmation === 'self' ? payer : head, confirmation, createdAt: paidAt,
            items: { create: { paymentId: row.id, amount: paidAmount } },
          },
        });
      }
    }
  }
}

async function restoreIssues(tx: Db, buildingId: string, users: Map<string, string>) {
  const u = (sub: string) => users.get(sub)!;
  const head = u(DEMO_HEAD_SUB);
  const issues: { by: string; title: string; where: string; text: string; days: number; status?: 'in_process' | 'resolved' | 'denied'; note?: string; noteDays?: number }[] = [
    { by: 'demo-tamar', title: 'Light is out in the stairwell', where: 'Stairwell', text: 'The light between floors 2 and 3 has been flickering and now it is off.', days: 1 },
    { by: 'demo-david', title: 'Water leak in the garage', where: 'Parking', text: 'There is a puddle under the pipe near spot 4 every morning.', days: 3, status: 'in_process', note: 'A plumber is coming on Thursday.', noteDays: 1 },
    { by: 'demo-noa', title: 'Elevator stops between floors', where: 'Elevator', text: 'It stopped for a minute between 3 and 4 this morning, then went on.', days: 2, status: 'in_process', note: 'The service company is booked for tomorrow.', noteDays: 1 },
    { by: 'demo-yael', title: 'Intercom does not ring in apartment 12', where: 'Entrance', text: 'Guests press 12 and nothing rings upstairs.', days: 0.3 },
    { by: 'demo-yossi', title: 'Gate remote does not open the gate', where: 'Entrance', text: 'The remote needs a new battery or a re-pair.', days: 6, status: 'resolved', note: 'Battery replaced, works again.', noteDays: 4 },
    { by: 'demo-omer', title: 'Paint the lobby walls', where: 'Lobby', text: 'The lobby walls are scratched from moving furniture.', days: 20, status: 'denied', note: 'Not in this year\'s budget; we will bring it up at the yearly meeting.', noteDays: 15 },
    { by: 'demo-ronit', title: 'Garden sprinklers run at noon', where: 'Garden', text: 'They water at the hottest hour, most of it evaporates.', days: 9, status: 'resolved', note: 'Timer moved to 05:30.', noteDays: 7 },
  ];
  for (const i of issues) {
    await tx.issue.create({
      data: {
        buildingId, authorId: u(i.by), title: i.title, location: i.where, description: i.text,
        status: i.status ?? 'opened', createdAt: ago(i.days), statusChangedAt: ago(i.noteDays ?? i.days),
        ...(i.status ? { updates: { create: { authorId: head, fromStatus: 'opened', toStatus: i.status, text: i.note ?? '', createdAt: ago(i.noteDays ?? i.days) } } } : {}),
      },
    });
  }
}

async function restoreDocs(tx: Db, buildingId: string, users: Map<string, string>) {
  for (const d of SAMPLE_DOCS) {
    await tx.doc.create({
      data: {
        buildingId, uploaderId: users.get(d.by)!, title: d.title, committeeOnly: d.committeeOnly, uploadDate: ago(d.daysAgo),
        src: DEMO_FILES_PREFIX + d.file, fileName: d.file, mimeType: 'application/pdf', sizeBytes: samplePdf(d.lines).length,
      },
    });
  }
}

/**
 * Brings the demo building back to its fake, lived-in state. Run inside one transaction after everything
 * visitors made was wiped: people, apartments, payments, issues and documents of the fake neighbours.
 */
export async function restoreDemoContent(tx: Db, buildingId: string) {
  await tx.building.update({
    where: { id: buildingId },
    data: { name: DEMO_DEFAULTS.name, description: DEMO_DEFAULTS.description, entryCode: DEMO_DEFAULTS.entryCode },
  });
  // Automatic from day 1, so a visitor's apartment gets this month's charge as soon as anyone looks.
  const settings = { openMode: 'auto' as const, openDay: 1, defaultFee: DEMO_DEFAULTS.defaultFee, defaultMethod: 'card' as const };
  await tx.buildingPaymentSettings.upsert({ where: { buildingId }, update: settings, create: { buildingId, ...settings } });
  const { users, apts } = await restorePeople(tx, buildingId);
  await restorePayments(tx, buildingId, users, apts);
  await restoreIssues(tx, buildingId, users);
  await restoreDocs(tx, buildingId, users);
}

/** Long enough for the whole restore over a remote database. */
export const DEMO_TX_OPTIONS = { timeout: 60_000, maxWait: 10_000 };
