// Pure period helpers (no Nest imports), shared by the payments service and the demo building content.

/** Testing only: `PAYMENTS_PERIOD_MINUTES=5` (set in docker-compose.override.yml) makes a "month" last 5 minutes. */
export const testPeriodMinutes = () => Number(process.env.PAYMENTS_PERIOD_MINUTES) || 0;

export function israelDate(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Start of the period containing `now`: the first day of the month in Israel (as UTC midnight), or the test slot. */
export function currentPeriod(now = new Date()): Date {
  const minutes = testPeriodMinutes();
  if (minutes > 0) {
    const ms = minutes * 60_000;
    return new Date(Math.floor(now.getTime() / ms) * ms);
  }
  const { year, month } = israelDate(now);
  return new Date(Date.UTC(year, month - 1, 1));
}

/** Start of the period `n` periods before the current one (n = 1: last month, or the previous test slot). */
export function periodsBack(n: number, now = new Date()): Date {
  const cur = currentPeriod(now);
  const minutes = testPeriodMinutes();
  if (minutes > 0) return new Date(cur.getTime() - n * minutes * 60_000);
  return new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() - n, 1));
}
