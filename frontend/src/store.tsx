import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { http, setUnauthorizedHandler, setViewAs } from './api';
import { clearTokens, signOutUrl, startAuth } from './auth';
import { avatarUrl, loadBuildings, loadState, type Json } from './backend';

export type { Json };
export type Role = 'head' | 'resident';
// What an admin may force on the screens that play with an outcome: the real server answers by default.
export interface Flags { pay: string; upload: string; issue: string }
export interface Profile { name: string; phone: string; language: string; picture: string; onboarded: boolean }
// Which full screen is in front: the sign-in, the onboarding steps, "you are in no building yet", creating a building, or the app.
export type Stage = 'signin' | 'onboarding' | 'loading' | 'nobuilding' | 'create' | 'app';
interface Ctx {
  buildings: Json[]; bid: string; setBid: (id: string) => void;
  role: Role; setRole: (r: Role) => Promise<void> | void;
  state: Json | null; refresh: () => Promise<Json | null>;
  // Runs one change on the server for the open building, then reloads what the pages show.
  mutate: <T>(fn: (buildingId: string) => Promise<T>) => Promise<T>;
  save: <T>(fn: (buildingId: string) => Promise<T>) => Promise<T>;
  flags: Flags; setFlag: (k: keyof Flags, v: string) => void;
  toast: (msg: string) => void; toastMsg: string; toastOn: boolean;
  // Pages and dialogs are opened by name and keep their last props. A page is a place with its own address (#money/calc),
  // a dialog is a short moment over the page (pay, receipt, report or upload). `open[name]` is true for both.
  open: Record<string, boolean>; props: Record<string, Json>;
  show: (name: string, props?: Json) => void; hide: (name: string) => void;
  section: string; sec: string; sub: string; go: (s: string) => void;
  // Documents you have opened (per building and role), so Home can show what is new since you last looked
  seen: (id: string) => boolean; markSeen: (ids: string[]) => void;
  coin: boolean; setCoin: (v: boolean) => void;
  user: string; isAdmin: boolean; profile: Profile; stage: Stage; creating: { admin: boolean } | null; authError: string;
  signedIn: () => void; signOut: () => void; saveProfile: (p: Partial<Profile>) => Promise<void>;
  startCreate: (admin?: boolean) => void; endCreate: (id?: string) => Promise<void>;
  reloadBuildings: () => Promise<Json[]>; leaveBuilding: () => Promise<void>; deleteAccount: () => Promise<void>;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(C);
const ls = (k: string, d: string) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const lset = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const ldel = (k: string) => { try { localStorage.removeItem(k); } catch { /* private mode */ } };
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The prototype's full pages: on the web each one is a page or a tab with an address (hash route), not a drawer.
// Money's tabs are #money, #money/balance, #money/history, #money/calc, #money/setup; the others open over their section.
const ROUTE: Record<string, (p: Json) => string> = {
  calc: () => 'money/calc', balance: () => 'money/balance', all: () => 'money/history',
  mydocs: () => 'docs/mine', doc: (p) => 'docs/' + p.id, issue: (p) => 'issues/' + p.id,
  people: () => 'residents', settings: (p) => 'settings/' + (p?.page || 'profile'), building: () => 'building',
};
const routeOpen = (r: string): Record<string, boolean> => ({
  calc: r === 'money/calc', balance: r === 'money/balance', all: r === 'money/history',
  mydocs: r === 'docs/mine', doc: /^docs\/[0-9a-f-]{36}$/i.test(r), issue: /^issues\/[0-9a-f-]{36}$/i.test(r), people: r === 'residents', settings: r.startsWith('settings'), building: r === 'building',
});
export const parentOf = (r: string) => (r.startsWith('settings') || r === 'residents' || r === 'building' ? 'home' : r.split('/')[0]);
const hashNow = () => (location.hash || '#home').slice(1) || 'home';

const EMPTY: Profile = { name: '', phone: '', language: 'en', picture: '', onboarded: false };
const dataUrlToBlob = async (u: string) => (await fetch(u)).blob();

export function AppProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<boolean | null>(null), [authError, setAuthError] = useState('');
  const [me, setMe] = useState<Json | null>(null), [picture, setPicture] = useState('');
  const [replay, setReplay] = useState(false);
  const [creating, setCreating] = useState<{ admin: boolean } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [buildings, setBuildings] = useState<Json[]>([]);
  const [bid, setBidState] = useState(ls('buildy-building', ''));
  const [viewRole, setViewRole] = useState<Role>(ls('buildy-role', 'head') === 'resident' ? 'resident' : 'head');
  const [state, setState] = useState<Json | null>(null);
  const [flags, setFlags] = useState<Flags>({ pay: ls('demo-pay', 'ok'), upload: ls('demo-upload', 'ok'), issue: ls('demo-issue', 'ok') });
  const [toastMsg, setToastMsg] = useState(''); const [toastOn, setToastOn] = useState(false); const tt = useRef<number>(0);
  const [open, setOpen] = useState<Record<string, boolean>>({}); const [props, setProps] = useState<Record<string, Json>>({});
  const [coin, setCoin] = useState(false);
  const [section, setSection] = useState(hashNow());
  const isAdmin = !!me?.isAdmin;
  const seenKey = `buildy-seen-${bid}-${viewRole}`;
  const [seenIds, setSeenIds] = useState<string[]>([]);
  useEffect(() => { try { setSeenIds(JSON.parse(localStorage.getItem(seenKey) || '[]')); } catch { setSeenIds([]); } }, [seenKey]);

  const toast = useCallback((msg: string) => { setToastMsg(msg); setToastOn(true); clearTimeout(tt.current); tt.current = window.setTimeout(() => setToastOn(false), 2200); }, []);
  useEffect(() => { (window as Json).toast = toast; }, [toast]);
  const go = useCallback((s: string) => {
    if (hashNow() !== s) location.hash = s;
    setSection(s); document.querySelector('.main')?.scrollTo(0, 0);
  }, []);

  const bidRef = useRef(bid), meRef = useRef(me), buildingsRef = useRef(buildings), tick = useRef(0);
  bidRef.current = bid; meRef.current = me; buildingsRef.current = buildings;

  // ---- who is signed in
  useEffect(() => { startAuth().then((r) => { setAuthed(r.signedIn); if (r.error) setAuthError(r.error); }); }, []);
  const clearAccount = useCallback(() => { setMe(null); setPicture(''); setBuildings([]); setLoaded(false); setState(null); setCreating(null); setReplay(false); setViewAs(null); }, []);
  const signOut = useCallback(() => {
    const url = signOutUrl(); clearAccount(); setAuthed(false);
    ['buildy-building', 'buildy-role'].forEach(ldel);
    if (url) window.location.assign(url); else location.hash = 'home';
  }, [clearAccount]);
  useEffect(() => { setUnauthorizedHandler(() => { clearTokens(); clearAccount(); setAuthed(false); }); }, [clearAccount]);
  // After a dev "sign in as" the tokens are stored; this starts the session.
  const signedIn = useCallback(() => { setAuthError(''); setAuthed(true); location.hash = 'home'; setSection('home'); }, []);

  // An admin who left "View as resident" on keeps it: the header must be set before anything else is read
  const loadMe = useCallback(async () => { setViewAs(ls('buildy-role', 'head') === 'resident' ? 'resident' : null); const u = await http('GET', '/users/me'); if (!u.isAdmin) setViewAs(null); setMe(u); return u; }, []);
  useEffect(() => { if (authed) loadMe().catch((e) => { setAuthError(e.message); }); }, [authed, loadMe]);
  useEffect(() => {
    let gone = false;
    if (!me) { setPicture(''); return; }
    if (me.picture?.version) avatarUrl(me.id).then((u) => { if (!gone) setPicture(u || me.picture.google || ''); });
    else setPicture(me.picture?.google ?? '');
    return () => { gone = true; };
  }, [me?.id, me?.picture?.version, me?.picture?.google]);   // eslint-disable-line react-hooks/exhaustive-deps
  // The language kept on the server wins when this browser starts showing something else
  useEffect(() => {
    if (!me?.onboarded || (me.language !== 'en' && me.language !== 'he')) return;
    let n = 0; const t = setInterval(() => { const w = window as Json; if (w.setLang) { clearInterval(t); if (ls('buildy-lang', 'en') !== me.language) w.setLang(me.language); } else if (++n > 40) clearInterval(t); }, 250);
    return () => clearInterval(t);
  }, [me?.id, me?.onboarded]);   // eslint-disable-line react-hooks/exhaustive-deps

  const reloadBuildings = useCallback(async () => {
    const list = await loadBuildings();
    setBuildings(list); setLoaded(true);
    return list;
  }, []);
  useEffect(() => {
    if (!authed || !me) return;
    setLoaded(false);
    reloadBuildings().catch(() => { setLoaded(true); toast('The server is not answering'); });
  }, [authed, me?.id, reloadBuildings, toast]);   // eslint-disable-line react-hooks/exhaustive-deps
  // A person who has other buildings than the one remembered here starts in their first one
  useEffect(() => { if (loaded && buildings.length && !buildings.some((b) => b.id === bid)) { lset('buildy-building', buildings[0].id); setBidState(buildings[0].id); } }, [loaded, buildings, bid]);

  const current = buildings.find((b) => b.id === bid);
  const live = !!authed && !!me?.onboarded && loaded && !!current;
  const refresh = useCallback(async () => {
    const b = buildingsRef.current.find((x) => x.id === bidRef.current);
    if (!b || !meRef.current) return null;
    const n = ++tick.current;
    const s = await loadState(b, meRef.current);
    if (n === tick.current) setState(s);
    return s;
  }, []);
  // A building's own data
  useEffect(() => { if (live) { setState(null); refresh().catch((e) => toast(e.message || 'The server is not answering')); } }, [live, bid, viewRole, refresh, toast]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Coming back to the tab shows what others did meanwhile
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible' && live) { reloadBuildings().then(() => refresh()).catch(() => {}); } };
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f);
  }, [live, refresh, reloadBuildings]);

  // The building's own details live in the list, so both are read again after a change
  const mutate = useCallback(async <T,>(fn: (buildingId: string) => Promise<T>) => {
    const r = await fn(bidRef.current);
    const list = await loadBuildings(); buildingsRef.current = list; setBuildings(list);
    await refresh();
    return r;
  }, [refresh]);
  // For screens that tell the person "saved": they hear it as soon as the server saved it. The page data is read again behind,
  // so a slow or failed reading never looks like a failed save.
  const save = useCallback(async <T,>(fn: (buildingId: string) => Promise<T>) => {
    const r = await fn(bidRef.current);
    refresh().catch(() => {});
    return r;
  }, [refresh]);

  const saveProfile = useCallback(async (p: Partial<Profile>) => {
    const cur = meRef.current;
    if (!cur) return;
    if (p.onboarded === false) { setReplay(true); return; }
    const name = (p.name ?? cur.name ?? '').trim();
    if (p.language !== undefined || p.onboarded === true) await http('PUT', '/users/me/onboarding', { name: name || 'Neighbour', language: p.language ?? cur.language ?? 'en' });
    else if (p.name !== undefined) await http('PATCH', '/users/me', { name });
    if (p.phone !== undefined) await http('PATCH', '/users/me', { phone: p.phone.trim() });
    if (p.picture !== undefined && p.picture !== picture) {
      if (!p.picture) await http('DELETE', '/users/me/avatar');
      else if (p.picture.startsWith('data:')) { const fd = new FormData(); fd.append('file', await dataUrlToBlob(p.picture), 'avatar.jpg'); await http('PUT', '/users/me/avatar', undefined, fd); }
    }
    const u = await loadMe(); meRef.current = u;
    if (p.onboarded === true) setReplay(false);
    if (bidRef.current) refresh().catch(() => {});
  }, [loadMe, picture, refresh]);

  // A language picked here (Settings, the welcome steps) is kept on the server too
  useEffect(() => { (window as Json).__onLang = (l: string) => { const m = meRef.current; if (m?.onboarded && l !== m.language) saveProfile({ language: l }).catch(() => {}); }; }, [saveProfile]);

  // "View as": the building list (which says what you may do there) is read again before the screens are
  const setRole = useCallback(async (r: Role) => {
    if (!meRef.current?.isAdmin) return;
    lset('buildy-role', r); setViewAs(r === 'resident' ? 'resident' : null);
    try { const l = await loadBuildings(); buildingsRef.current = l; setBuildings(l); } catch { /* the next call shows the error */ }
    setViewRole(r);
  }, []);

  const startCreate = useCallback((admin = false) => setCreating({ admin }), []);
  const endCreate = useCallback(async (id?: string) => {
    if (id) { lset('buildy-building', id); setBidState(id); location.hash = 'home'; setSection('home'); }
    try { await reloadBuildings(); } catch { /* the list reloads at the next call */ }
    setCreating(null);
  }, [reloadBuildings]);
  const leaveBuilding = useCallback(async () => { await http('POST', `/buildings/${bidRef.current}/leave`); setState(null); await reloadBuildings(); }, [reloadBuildings]);
  const deleteAccount = useCallback(async () => { await http('DELETE', '/users/me'); ['buildy-building', 'buildy-role'].forEach(ldel); signOut(); }, [signOut]);

  const profile: Profile = useMemo(() => (me ? { name: me.name ?? '', phone: me.phone ?? '', language: me.language ?? 'en', picture, onboarded: !!me.onboarded && !replay } : EMPTY), [me, picture, replay]);
  const stage: Stage = !authed ? 'signin' : !me ? 'loading' : creating ? 'create' : !profile.onboarded ? 'onboarding' : !loaded ? 'loading' : buildings.length === 0 ? 'nobuilding' : 'app';
  const role: Role = (state?.role as Role) ?? (current ? (current.canManage ? 'head' : 'resident') : viewRole);

  const value = useMemo<Ctx>(() => ({
    buildings, bid, setBid: (id) => { lset('buildy-building', id); setBidState(id); }, role, setRole,
    state, refresh, mutate, save, flags, setFlag: (k, v) => { lset('demo-' + k, v); setFlags((f) => ({ ...f, [k]: v })); },
    toast, toastMsg, toastOn, open: { ...open, ...routeOpen(section) }, props,
    show: (name, p) => { setProps((x) => ({ ...x, [name]: p ?? x[name] })); if (ROUTE[name]) go(ROUTE[name](p)); else setOpen((o) => ({ ...o, [name]: true })); },
    hide: (name) => { if (!ROUTE[name]) setOpen((o) => ({ ...o, [name]: false })); else if (routeOpen(section)[name]) go(parentOf(section)); },
    coin, setCoin, section, sec: section.split('/')[0], sub: section.split('/').slice(1).join('/'), go,
    seen: (id) => seenIds.includes(id),
    markSeen: (ids) => { const next = [...new Set([...seenIds, ...ids])]; if (next.length === seenIds.length) return; setSeenIds(next); lset(seenKey, JSON.stringify(next)); },
    user: me?.id ?? '', isAdmin, profile, stage, creating, authError, signedIn, signOut, saveProfile, startCreate, endCreate, reloadBuildings, leaveBuilding, deleteAccount,
  }), [buildings, bid, role, setRole, state, refresh, mutate, save, flags, toast, toastMsg, toastOn, open, props, section, go, coin, seenIds, seenKey, me, isAdmin, profile, stage, creating, authError, signedIn, signOut, saveProfile, startCreate, endCreate, reloadBuildings, leaveBuilding, deleteAccount]);

  useEffect(() => { const h = () => setSection(hashNow()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  return <C.Provider value={value}>{children}</C.Provider>;
}
