// Money rules shared by the pages. The server decides everything that matters (and hides what a resident may not see);
// this only derives what the screens show.
import { fmt, fshort } from './format';

// A resident's month: what all their apartments owe, and what they may pay themselves (the apartments they are the payer of)
export const owedMe = (m: any) => Math.max(0, m.mine.fee - m.mine.got);
export const debtAll = (s: any) => s.months.reduce((a: number, m: any) => a + owedMe(m), 0);
export const pastDebt = (s: any) => s.months.reduce((a: number, m: any, i: number) => (i < s.cur ? a + owedMe(m) : a), 0);
export const payableAll = (s: any) => s.months.reduce((a: number, m: any) => a + (m.mine.payable ?? 0), 0);

// The line under a month or an apartment: paid and when (late if the month was already over), part paid, or not paid.
export function subLine(paid: boolean, got: number, paidOn: string | null, late: boolean, past: boolean) {
  if (paid) return paidOn ? (late ? 'Paid late · ' : 'Paid · ') + fshort(paidOn) : 'Paid';
  if (got > 0) return 'Part paid';
  return past ? 'Overdue' : 'Not paid yet';
}

// Whole shekels that add up exactly to the budget (leftover shekels go to the biggest remainders).
export function shares(B: number, w: number[]) {
  const W = w.reduce((a, x) => a + x, 0);
  if (!B || !W) return w.map(() => 0);
  const raw = w.map((x) => (B * x) / W), out = raw.map(Math.floor);
  let left = B - out.reduce((a, x) => a + x, 0);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).forEach((e) => { if (left > 0) { out[e[1]]++; left--; } });
  return out;
}
export const num = (v: unknown) => { const n = parseFloat(String(v).replace(/,/g, '')); return n > 0 ? n : 0; };

// What the resident's Money card, ring and Home card say about this month
export function myMonthLine(s: any, mi: number, home = false) {
  const m = s.months[mi], g = m.mine.got, fee = m.mine.fee;
  if (!m.opened) return 'This month is not open yet';
  if (home) { const all = debtAll(s), pd = pastDebt(s); if (all === 0) return 'Your fee is paid. Thank you'; if (pd > 0) return 'Debt from earlier months: ' + fmt(pd); }
  return g >= fee ? 'Your fee is paid. Thank you' : g > 0 ? 'Partly paid · ' + fmt(fee - g) + ' left' : 'Not paid yet';
}
