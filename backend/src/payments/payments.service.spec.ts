import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentsService, currentPeriod } from './payments.service.js';

// Runs against a throwaway Postgres with every migration applied:
//   TEST_DATABASE_URL=postgresql://user:pass@localhost:5599/db npx vitest run src/payments
// Skipped when TEST_DATABASE_URL is not set, so `npm test` stays database-free.
const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite('payments: part payments, several months, balance, receipts', () => {
  let prisma: PrismaService, service: PaymentsService;
  let buildingId: string, manager: { id: string }, payer: { id: string }, other: { id: string };
  let apt1: number, apt2: number;
  const users = new Map<string, { id: string }>();
  // Stand-in for BuildingsService: the "sub" of a test user is its key.
  const buildings = { requireManager: async (sub: string) => users.get(sub)!, requireMember: async (sub: string) => users.get(sub)! } as never;
  const addMonths = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    prisma = new PrismaService();
    await prisma.$connect();
    service = new PaymentsService(prisma, buildings);
    await prisma.city.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: 'Test city' } });
    const mk = (key: string) => prisma.user.create({ data: { cognitoSub: 'test-' + key + '-' + Date.now(), name: key, email: key + Date.now() + '@test.local' } }).then((u) => { users.set(key, u); return u; });
    [manager, payer, other] = await Promise.all([mk('manager'), mk('payer'), mk('other')]);
    const b = await prisma.building.create({ data: { cityId: 1, name: 'Spec building', address: 'Spec ' + Date.now() } });
    buildingId = b.id;
    const a1 = await prisma.apartment.create({ data: { buildingId, number: 1, monthlyPayment: 400 } });
    const a2 = await prisma.apartment.create({ data: { buildingId, number: 2, monthlyPayment: 500 } });
    apt1 = a1.id; apt2 = a2.id;
    await prisma.apartmentResident.createMany({ data: [
      { apartmentId: apt1, userId: payer.id, relationType: 'owner', linkedAt: addMonths(currentPeriod(), -6) },
      { apartmentId: apt2, userId: other.id, relationType: 'owner', linkedAt: addMonths(currentPeriod(), -6) },
    ] });
    // Two earlier months already open for apartment 1 (unpaid), as if it had been owing.
    await prisma.payment.createMany({ data: [-2, -1].map((n) => ({ buildingId, apartmentId: apt1, apartmentNumber: 1, period: addMonths(currentPeriod(), n), amount: 400 })) });
    await service.openMonth('manager', buildingId);
  });

  afterAll(async () => {
    await prisma.building.delete({ where: { id: buildingId } }).catch(() => {});
    await prisma.$disconnect();
  });

  it('opens the month and shows the debt of earlier months', async () => {
    const o = await service.overview('manager', buildingId);
    expect(o.goal).toBe(900);
    expect(o.debtTotal).toBe(800);
    expect(o.apartments.find((a) => a.number === 1)!.debt).toBe(800);
    const bal = await service.balance('manager', buildingId);
    expect(bal.debtors).toHaveLength(1);
    expect(bal.debtors[0].months).toHaveLength(2);
  });

  it('a part payment leaves the month unpaid but counts towards what was collected', async () => {
    const r = await service.pay('payer', buildingId, apt1, { periods: [currentPeriod().toISOString().slice(0, 7)], amount: 150 });
    expect(r.receipt.amount).toBe(150);
    const row = await prisma.payment.findFirstOrThrow({ where: { buildingId, apartmentId: apt1, period: currentPeriod() } });
    expect(row.paidAmount).toBe(150);
    expect(row.status).toBe('unpaid');
    expect((await service.overview('manager', buildingId)).collected).toBe(150);
  });

  it('one payment covers several months, oldest first, and clears the balance', async () => {
    const r = await service.pay('payer', buildingId, apt1, {});   // everything owed: 400 + 400 + 250
    expect(r.receipt.amount).toBe(1050);
    expect(r.receipt.months).toHaveLength(3);
    const rows = await prisma.payment.findMany({ where: { buildingId, apartmentId: apt1 } });
    expect(rows.every((x) => x.status === 'paid' && x.paidAmount === x.amount)).toBe(true);
    expect((await service.balance('manager', buildingId)).debtTotal).toBe(0);
    const tx = await service.transactions('manager', buildingId);
    expect(tx.map((t) => t.amount).sort((a, b) => a - b)).toEqual([150, 1050]);
    expect(new Set(tx.map((t) => t.reference)).size).toBe(tx.length);
  });

  it('cannot pay more than is owed, or an apartment that is not yours', async () => {
    await expect(service.pay('payer', buildingId, apt1, { amount: 5 })).rejects.toThrow();   // nothing left to pay
    await expect(service.pay('payer', buildingId, apt2, {})).rejects.toThrow();              // not their apartment
    await expect(service.pay('other', buildingId, apt2, { amount: 501 })).rejects.toThrow(); // more than owed
  });

  it('the fee cannot be lowered under what is already paid; mark-all pays the rest as separate payments', async () => {
    await service.pay('other', buildingId, apt2, { amount: 200 });
    await expect(service.changeFee('manager', buildingId, apt2, 100, 'once')).rejects.toThrow();
    const before = (await service.transactions('manager', buildingId)).length;
    await service.markAllPaid('manager', buildingId);
    const tx = await service.transactions('manager', buildingId);
    expect(tx.length).toBe(before + 1);
    expect(tx[0].amount).toBe(300);
    expect(tx[0].confirmation).toBe('bulk');
    const o = await service.overview('manager', buildingId);
    expect(o.collected).toBe(o.goal);
  });

  it('a resident only sees their own apartments and payments', async () => {
    const mine = await service.mine('other', buildingId);
    expect(mine.apartments.map((a) => a.number)).toEqual([2]);
    expect(mine.transactions.every((t) => t.apartmentNumber === 2)).toBe(true);
  });
});
