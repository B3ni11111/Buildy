// Small formatters. Text is English on purpose: the Hebrew translator (legacy/translator.js) swaps it live.
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmt = (n: number) => '₪' + Math.round(n).toLocaleString('en-US');
export const fdate = (iso: string) => { const d = new Date(iso); return SHORT[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
export const fshort = (iso: string) => { const d = new Date(iso); return SHORT[d.getMonth()] + ' ' + d.getDate(); };
export const ftime = (iso: string) => { const d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
export function ago(iso: string) {
  const mins = (Date.now() - new Date(iso).getTime()) / 60000;
  if (mins < 60) return 'just now';
  const days = Math.floor(mins / 1440);
  if (mins < 1440) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return days + ' days ago';
  return Math.floor(days / 7) + ' weeks ago';
}
export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
