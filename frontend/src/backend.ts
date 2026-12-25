// The data layer: talks to the real Buildy server (src/api.ts) and shapes what it returns into the one `state` object the pages draw.
// The server is many-to-many (a person can have several apartments, an apartment an owner and a renter, one role per person per building),
// so people and apartments are two lists: `state.people` (one row per person) and `state.apts` (one row per apartment, committee only).
import { ApiError, http } from './api';
import { prepare, xhr, type Progress } from './files';

// The server (Lambda) takes about 4 MB of files in one request; see act.upload.
const DIRECT_OVER = 3 * 1048576, TOGETHER_MAX = 4 * 1048576;

export type Json = any;
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const LIMITS = { docName: 30, issueTitle: 30, issueText: 200, message: 200 };
export const MAX_FILE_MB = 10;

// ---------------------------------------------------------------- months
// A payments period is "YYYY-MM"; on the dev server (PAYMENTS_PERIOD_MINUTES) it is the full ISO time of a short slot.
export const periodMeta = (key: string) => {
  if (key.length <= 7) {
    const [y, m] = key.split('-').map(Number);
    return { label: `${LONG[m - 1]} ${y}`, short: LONG[m - 1], end: Date.UTC(y, m, 1) };
  }
  const d = new Date(key), t = `${SHORT[d.getMonth()]} ${d.getDate()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return { label: t, short: t, end: d.getTime() + 5 * 60_000 };
};
const isLate = (key: string, paidAt: string | null) => !!paidAt && Date.parse(paidAt) > periodMeta(key).end;

export const fileSize = (bytes: number) => (bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB');
const kindOf = (mime: string, name: string) => (/pdf/i.test(mime) || /\.pdf$/i.test(name) ? 'PDF' : /^image\//.test(mime) ? 'Image' : /word|excel|sheet|text|officedocument/i.test(mime) ? 'Document' : 'Other');
export const roleKey = (r: string) => (r === 'committee_head' ? 'head' : r === 'management_company' ? 'mgmt' : null);
const relLabel = (r: string) => (r === 'tenant' ? 'Renter' : 'Owner');
const ISSUE_ST: Record<string, string> = { opened: 'open', in_process: 'progress', resolved: 'closed', denied: 'denied' };
export const ISSUE_SERVER: Record<string, string> = { start: 'in_process', resolve: 'resolved', deny: 'denied' };
const ST_LABEL: Record<string, string> = { in_process: 'In progress', resolved: 'Resolved', denied: 'Denied', opened: 'Open' };

// ---------------------------------------------------------------- buildings (the rail)
export const mapBuilding = (b: Json) => ({
  id: b.id, name: b.name, address: b.address, city: b.city?.name ?? '', cityId: b.city?.id ?? null, floors: b.floors, doorCode: b.entryCode ?? '', description: b.description ?? '',
  contacts: b.contactLinks ?? [], isDemo: !!b.isDemo, demoResetAt: b.demoResetAt ?? null, myRole: b.myRole, canManage: !!b.canManage, myApartments: b.myApartments ?? [], memberCount: b.memberCount,
});
export async function loadBuildings(): Promise<Json[]> { return ((await http('GET', '/buildings/mine')) as Json[]).map(mapBuilding); }

// ---------------------------------------------------------------- the building's state
export async function loadState(b: Json, me: Json): Promise<Json> {
  const id = b.id, head: boolean = b.canManage;
  const get = (p: string) => http('GET', `/buildings/${id}${p}`);
  const [members, issues, docs, money, blocks, notes] = await Promise.all([
    get('/members'), get('/issues'), get('/docs'),
    head ? Promise.all([get('/manage/payments'), get('/manage/payments/log'), get('/manage/payments/balance')]) : get('/payments/mine'),
    head ? get('/manage/blocks') : Promise.resolve([]),
    http('GET', '/notifications').catch(() => []),
  ]);

  // ---- apartments (committee): one row per apartment, from the payments overview
  let apts: Json[] = [], months: Json[] = [], balance: Json = undefined, pay: Json = undefined, opened = true, cur = 0, txs: Json[] = [], myApts: Json[] = [];
  const feeOf = new Map<number, number>();
  if (head) {
    const [overview, log, bal] = money as [Json, Json[], Json];
    apts = [...overview.apartments].sort((a, c) => a.number - c.number).map((a: Json, i: number) => {
      const residents = [...a.residents].sort((x: Json, y: Json) => (x.relationType === y.relationType ? 0 : x.relationType === 'owner' ? -1 : 1)).map((r: Json) => ({ userId: r.userId, name: r.name || 'Unnamed', type: relLabel(r.relationType) }));
      feeOf.set(a.apartmentId, a.fee);
      return { i, id: a.apartmentId, apt: a.number, number: a.number, floor: a.floor, sqrm: a.sqrm, fee: a.fee, method: a.method, payer: a.payer, residents, name: residents.map((r: Json) => r.name).join(' · ') || 'No residents yet' };
    });
    const idx = new Map<number, number>(apts.map((a) => [a.number, a.i]));
    const byKey = new Map<string, Map<number, Json>>();
    log.forEach((r) => { if (!byKey.has(r.period)) byKey.set(r.period, new Map()); byKey.get(r.period)!.set(r.apartmentNumber, r); });
    const keys = [...byKey.keys()]; opened = byKey.has(overview.month); if (!opened) keys.push(overview.month); keys.sort();
    months = keys.map((key) => {
      const rows = byKey.get(key), meta = periodMeta(key), n = apts.length;
      const fees = Array(n).fill(0), got = Array(n).fill(0), paid: boolean[] = Array(n).fill(!!rows), paidOn: (string | null)[] = Array(n).fill(null), late: boolean[] = Array(n).fill(false);
      if (rows) rows.forEach((r, num) => { const i = idx.get(num); if (i === undefined) return; fees[i] = r.amount; got[i] = r.paidAmount; paid[i] = r.status === 'paid'; paidOn[i] = r.paidAt; late[i] = isLate(key, r.paidAt); });
      else apts.forEach((a) => { fees[a.i] = a.fee; paid[a.i] = false; });
      return { key, label: meta.label, short: meta.short, opened: !!rows, fees, got, paid, paidOn, late, total: fees.reduce((x: number, y: number) => x + y, 0), collected: got.reduce((x: number, y: number) => x + y, 0), paidCount: paid.filter(Boolean).length };
    });
    cur = months.length - 1;
    const now = months[cur];
    balance = {
      collected: now.collected, total: now.total, debtSum: bal.debtTotal, fund: log.reduce((s, r) => s + r.paidAmount, 0),
      debts: bal.debtors.map((d: Json) => { const i = idx.get(d.apartmentNumber) ?? -1; return { i, name: apts[i]?.name ?? d.payer?.name ?? '—', apt: d.apartmentNumber, sum: d.debt, cnt: d.months.length }; }).sort((x: Json, y: Json) => y.sum - x.sum),
    };
    pay = overview.settings ? { openMode: overview.settings.openMode, openDay: overview.settings.openDay, defaultFee: overview.settings.defaultFee ?? null, defaultMethod: overview.settings.defaultMethod ?? 'card' } : { openMode: 'auto', openDay: 1, defaultFee: null, defaultMethod: 'card' };
  }

  // ---- my own apartments (anyone can have some, a committee head too)
  const mineData = head ? null : (money as Json);
  const own: Json[] = b.myApartments ?? [];
  if (mineData) {
    myApts = mineData.apartments.map((a: Json) => {
      const o = own.find((x) => x.id === a.apartmentId) ?? {};
      return { id: a.apartmentId, number: a.number, floor: o.floor ?? null, sqrm: o.sqrm ?? null, fee: a.payment?.amount ?? o.monthlyPayment ?? 0, method: o.paymentMethod ?? a.payment?.method ?? 'card', type: relLabel(a.relationType), relationType: a.relationType,
        payer: a.payer, isPayer: a.isPayer, canChoosePayer: a.canChoosePayer, residents: a.residents.map((r: Json) => ({ userId: r.userId, name: r.name || 'Unnamed', type: relLabel(r.relationType) })), debt: a.debt };
    });
    // ---- my months: past periods from the history, this period from each apartment's current charge
    const payer = new Map<number, boolean>(myApts.map((a: Json) => [a.number, a.isPayer]));
    const rows: Json[] = [...mineData.history];
    mineData.apartments.forEach((a: Json) => { if (a.payment) rows.push({ period: mineData.month, apartmentNumber: a.number, amount: a.payment.amount, paidAmount: a.payment.paidAmount, status: a.payment.status, paidAt: a.payment.paidAt }); });
    const keys = [...new Set<string>(rows.map((r) => r.period))]; opened = keys.includes(mineData.month); if (!opened) keys.push(mineData.month); keys.sort();
    months = keys.map((key) => {
      const rs = rows.filter((r) => r.period === key), meta = periodMeta(key);
      const fee = rs.reduce((s, r) => s + r.amount, 0), got = rs.reduce((s, r) => s + r.paidAmount, 0), paid = rs.length > 0 && rs.every((r) => r.status === 'paid');
      const paidOn = paid ? rs.map((r) => r.paidAt).filter(Boolean).sort().pop() ?? null : null;
      const owing = rs.filter((r) => r.amount - r.paidAmount > 0).map((r) => ({ number: r.apartmentNumber, owed: r.amount - r.paidAmount, canPay: !!payer.get(r.apartmentNumber) }));
      return { key, label: meta.label, short: meta.short, opened: rs.length > 0, mine: { fee, got, paid, paidOn, late: isLate(key, paidOn), payable: owing.filter((o) => o.canPay).reduce((s, o) => s + o.owed, 0), owing } };
    });
    cur = months.length - 1;
    txs = mineData.transactions.map((t: Json) => ({ id: t.id, ref: t.reference, t: t.createdAt, amount: t.amount, apt: t.apartmentNumber, by: t.paidBy?.name ?? null, covers: t.months.map((m: Json) => ({ label: periodMeta(m.period).label, amt: m.amount })) }));
  } else {
    myApts = own.map((o) => ({ id: o.id, number: o.number, floor: o.floor, sqrm: o.sqrm, fee: feeOf.get(o.id) ?? o.monthlyPayment ?? 0, method: o.paymentMethod ?? 'card', type: relLabel(o.relationType), relationType: o.relationType }));
  }

  // ---- people: one row per person
  const isMgr = new Set<string>(members.filter((m: Json) => m.role !== 'resident').map((m: Json) => m.userId));
  const people = (members as Json[]).map((m) => {
    const as = (m.apartments as Json[]).map((a) => ({ id: a.id ?? null, number: a.number, floor: a.floor ?? null, sqrm: a.sqrm ?? null, fee: a.id != null ? feeOf.get(a.id) ?? a.monthlyPayment ?? null : null, method: a.paymentMethod ?? null, type: relLabel(a.relationType), relationType: a.relationType }))
      .sort((x, y) => x.number - y.number);
    const floors = as.map((a) => a.floor).filter((f) => f != null) as number[];
    return { id: m.userId, userId: m.userId, name: m.name || 'Unnamed', role: roleKey(m.role), serverRole: m.role, you: m.userId === me.id, apts: as, apt: as.map((a) => a.number).join(', '), floor: floors.length ? Math.min(...floors) : null,
      type: [...new Set(as.map((a) => a.type))].join(' · '), fee: as.some((a) => a.fee != null) ? as.reduce((s, a) => s + (a.fee ?? 0), 0) : null, phone: m.phone ?? null, isAdmin: !!m.isAdmin, hasPicture: !!m.picture?.version };
  }).sort((x, y) => (x.role ? 0 : 1) - (y.role ? 0 : 1) || (x.apts[0]?.number ?? 1e9) - (y.apts[0]?.number ?? 1e9) || x.name.localeCompare(y.name)).map((p, i) => ({ ...p, i }));
  const aptNumbers = new Set<number>(people.flatMap((p) => p.apts.map((a: Json) => a.number)));
  const aptOf = new Map<string, number>(people.filter((p) => p.apts.length).map((p) => [p.id, p.apts[0].number]));

  // ---- issues (the list; one issue's history is loaded when it opens)
  const issueRows = (issues as Json[]).map((x) => {
    const mine = x.author?.id === me.id;
    return { id: x.id, title: x.title, details: x.description ?? '', who: mine ? 'You' : x.author?.name ?? 'A former resident', mine, where: x.location || 'Other', st: ISSUE_ST[x.status] ?? 'open', photo: (x._count?.attachments ?? 0) > 0, createdAt: x.createdAt, changedAt: x.statusChangedAt ?? x.createdAt, pingedAt: x.lastPingedAt, canPingAt: x.canPingAt ?? null, notes: x._count?.updates ?? 0 };
  });

  // ---- documents
  const admin = !!me.isAdmin && head;
  const docRows = (docs as Json[]).map((d) => {
    const mine = d.uploader?.id === me.id, byMgr = d.uploader ? isMgr.has(d.uploader.id) : false;
    return { id: d.id, name: d.title, file: d.fileName, mime: d.mimeType, type: kindOf(d.mimeType, d.fileName), size: fileSize(d.sizeBytes), date: d.uploadDate, by: byMgr ? 'committee' : 'resident', vis: d.committeeOnly ? 'committee' : 'all', mine,
      who: d.uploader ? (mine ? 'You' : d.uploader.name || 'Unnamed') : 'A former resident', apt: d.uploader ? aptOf.get(d.uploader.id) ?? null : null, canEdit: mine || admin };
  });

  return {
    building: { id, name: b.name, address: b.address, city: b.city, cityId: b.cityId, floors: b.floors, doorCode: b.doorCode, description: b.description, contacts: b.contacts, pay,
      blocked: (blocks as Json[]).map((x) => ({ id: x.userId, name: x.name || x.email || 'Unnamed', email: x.email, by: x.blockedBy })) },
    role: head ? 'head' : 'resident', opened, cur, months, docs: docRows, issues: issueRows, people, apts, myApts, txs, balance, limits: LIMITS,
    me: { id: me.id, name: me.name || 'You', apt: myApts[0]?.number ?? 0 }, aptCount: head ? apts.length : aptNumbers.size,
    notes: (notes as Json[]).filter((n) => n.buildingId === id), sizes: head ? apts.map((a) => a.sqrm ?? 0) : undefined,
  };
}

// ---------------------------------------------------------------- one issue's history
export async function loadIssue(id: string, me: Json): Promise<Json> {
  const x = await http('GET', `/issues/${id}`);
  const files = (list: Json[]) => (list ?? []).map((a) => ({ id: a.id, name: a.fileName, image: /^image\//.test(a.mimeType ?? '') }));
  const log: Json[] = [{ by: 'reporter', byMe: x.author?.id === me.id, text: x.description || 'No details', files: files(x.attachments), t: x.createdAt, who: x.author?.name }];
  (x.updates as Json[]).forEach((u) => {
    if (u.fromStatus !== u.toStatus) log.push({ kind: 'status', text: ST_LABEL[u.toStatus] ?? u.toStatus, t: u.createdAt });
    if (u.text || u.attachments?.length) log.push({ by: u.author?.id && u.author.id === x.author?.id ? 'reporter' : 'committee', byMe: u.author?.id === me.id, text: u.text, files: files(u.attachments), t: u.createdAt, who: u.author?.name });
  });
  return { id: x.id, log, canPingAt: x.canPingAt, draft: x.draft ?? null, mine: x.author?.id === me.id };
}

// ---------------------------------------------------------------- files (a short-lived link from the server)
export const docUrl = async (id: string): Promise<string> => (await http('GET', `/docs/${id}/file`)).url;
export const attachmentUrl = async (id: string): Promise<string> => (await http('GET', `/issue-attachments/${id}/file`)).url;
export async function avatarUrl(userId: string): Promise<string> { try { return (await http('GET', `/users/${userId}/avatar`)).url; } catch { return ''; } }

// ---------------------------------------------------------------- actions (each is one server call; the store refreshes afterwards)
const m = (b: string, p = '') => `/buildings/${b}/manage${p}`;
const pm = (b: string, p = '') => `/buildings/${b}/manage/payments${p}`;
export const act = {
  // the open demo building (for recruiters): anyone signed in can join it
  joinDemo: (role: 'resident' | 'committee_head') => http('POST', '/buildings/demo/join', { role }),
  demoInfo: () => http('GET', '/buildings/demo') as Promise<{ id: string; name: string } | null>,
  // money (committee)
  openMonth: (b: string) => http('POST', pm(b, '/open')),
  markPaid: (b: string, aptId: number) => http('POST', pm(b, `/${aptId}/paid`), {}),
  markAllPaid: (b: string) => http('POST', pm(b, '/mark-all-paid')),
  remind: (b: string): Promise<{ count: number }> => http('POST', pm(b, '/remind')),
  setFee: (b: string, aptId: number, amount: number, scope: 'once' | 'permanent') => http('PATCH', pm(b, `/${aptId}/fee`), { amount, scope }),
  saveSettings: (b: string, p: Json) => http('PUT', pm(b, '/settings'), { openMode: p.openMode, openDay: p.openDay, defaultFee: p.defaultFee, defaultMethod: p.defaultMethod || 'card' }),
  // money (resident); payMonths() below pays several months across several apartments
  payApartment: (b: string, aptId: number, periods: string[], amount?: number) => http('POST', `/buildings/${b}/payments/${aptId}/pay`, { periods, ...(amount ? { amount } : {}) }),
  setPayer: (b: string, aptId: number, userId: string | null) => http('PUT', `/buildings/${b}/payments/${aptId}/payer`, { userId }),
  // people
  addResidents: (b: string, residents: Json[]) => http('POST', m(b, '/members'), { residents }),
  setApartments: (b: string, userId: string, apartments: Json[]) => http('PUT', m(b, `/members/${userId}/apartments`), { apartments }),
  removeMember: (b: string, userId: string, block: boolean) => http('DELETE', m(b, `/members/${userId}${block ? '?block=true' : ''}`)),
  unblock: (b: string, userId: string) => http('DELETE', m(b, `/blocks/${userId}`)),
  setRole: (b: string, userId: string, role: string) => http('PUT', `/admin/buildings/${b}/members/${userId}/role`, { role }),
  leave: (b: string) => http('POST', `/buildings/${b}/leave`),
  // building
  setFloors: (b: string, floors: number) => http('PATCH', m(b, '/details'), { floors }),
  async saveBuilding(b: Json, d: { name?: string; cityId?: number | null; address?: string; description: string; entryCode: string; floors?: number }, links: Json[], admin: boolean) {
    if (admin) await http('PATCH', `/admin/buildings/${b.id}`, { name: d.name, ...(d.cityId ? { cityId: d.cityId } : {}), address: d.address, description: d.description, entryCode: d.entryCode || null });
    else await http('PATCH', m(b.id, '/details'), { description: d.description, entryCode: d.entryCode || null });
    const keep = new Set(links.filter((l) => l.id).map((l) => l.id));
    for (const c of b.contacts as Json[]) if (!keep.has(c.id)) await http('DELETE', admin ? `/admin/contact-links/${c.id}` : m(b.id, `/contact-links/${c.id}`));
    for (const l of links.filter((x) => !x.id)) await http('POST', admin ? `/admin/buildings/${b.id}/contact-links` : m(b.id, '/contact-links'), { type: l.type, link: l.link });
  },
  // issues
  report: (b: string, f: { title: string; details: string; where: string }, files: File[] = []) => {
    const fd = new FormData(); fd.append('title', f.title.trim() || 'Something needs fixing'); if (f.details.trim()) fd.append('description', f.details.trim()); fd.append('location', (f.where || 'Other').slice(0, 20)); files.forEach((x) => fd.append('files', x, x.name));
    return http('POST', `/buildings/${b}/issues`, undefined, fd);
  },
  changeStatus: (id: string, action: string, text: string) => http('POST', `/issues/${id}/status`, { status: ISSUE_SERVER[action], text }, undefined),
  addUpdate: async (id: string, text: string, picked: File[] = []) => { const files = await Promise.all(picked.map(prepare)); if (files.reduce((n, x) => n + x.size, 0) > TOGETHER_MAX) throw new ApiError(413, 'These files are too heavy together. Send them in two updates.'); const fd = new FormData(); if (text.trim()) fd.append('text', text.trim()); files.forEach((x) => fd.append('files', x, x.name)); return http('POST', `/issues/${id}/updates`, undefined, fd); },
  ping: (id: string) => http('POST', `/issues/${id}/ping`),
  // documents
  upload: async (b: string, title: string, picked: File, committeeOnly: boolean, onProgress?: Progress) => {
    const file = await prepare(picked);
    // A bigger file goes straight to the bucket. If the bucket can't be reached (a local setup without CORS), it goes through the server.
    if (file.size > DIRECT_OVER) {
      const { key, url } = await http('POST', `/buildings/${b}/docs/direct`, { fileName: file.name, mimeType: file.type, sizeBytes: file.size });
      const sent = await xhr('PUT', url, { 'Content-Type': file.type }, file, onProgress).catch(() => null);
      if (!navigator.onLine) throw new ApiError(0, 'No internet connection');
      if (sent && sent.status >= 300) throw new ApiError(sent.status, 'The file did not get through');
      if (sent) return http('POST', `/buildings/${b}/docs/direct/done`, { key, fileName: file.name, title, committeeOnly });
    }
    const fd = new FormData(); fd.append('title', title); fd.append('committeeOnly', String(committeeOnly)); fd.append('file', file, file.name);
    return http('POST', `/buildings/${b}/docs`, undefined, fd, onProgress);
  },
  editDoc: (id: string, patch: { title?: string; committeeOnly?: boolean }) => http('PATCH', `/docs/${id}`, patch),
  deleteDoc: (id: string) => http('DELETE', `/docs/${id}`),
  // notifications
  readNotes: () => http('POST', '/notifications/read', {}),
};

// A resident pays the chosen months across the apartments they pay for (a part payment pays the oldest owed month first).
// Returns the receipt references; the caller reads the receipts back from the refreshed state.
export async function payMonths(b: string, state: Json, picks: number[], amount?: number): Promise<string[]> {
  const apt = new Map<number, Json>(state.myApts.map((a: Json) => [a.number, a]));
  const plan = new Map<number, { periods: string[]; owed: number }>();
  picks.forEach((mi) => state.months[mi].mine.owing.filter((o: Json) => o.canPay).forEach((o: Json) => { const p = plan.get(o.number) ?? { periods: [], owed: 0 }; p.periods.push(state.months[mi].key); p.owed += o.owed; plan.set(o.number, p); }));
  let left = amount ?? Infinity; const refs: string[] = [];
  for (const [number, p] of [...plan.entries()].sort((x, y) => x[0] - y[0])) {
    if (left <= 0) break;
    const part = Math.min(left, p.owed);
    const r = await act.payApartment(b, apt.get(number).id, p.periods, part < p.owed ? part : undefined);
    left -= r.receipt.amount; refs.push(r.receipt.reference);
  }
  return refs;
}
