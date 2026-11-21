import { useState } from 'react';
import { useApp } from '../store';
import { http } from '../api';
import { devLoginEnabled } from '../auth';
import { I } from '../components/ui';
import { initials } from '../components/Shell';

// Pieces shared by "Create a building" and the screens that edit a building later (people, contacts, payment setup).

// ---------------------------------------------------------------- payment setup
export interface PaySettings { openMode: 'auto' | 'manual'; openDay: number; defaultFee: number | null; defaultMethod: string }
export const DEFAULT_PAY: PaySettings = { openMode: 'auto', openDay: 1, defaultFee: null, defaultMethod: 'card' };
// Card is the only way to pay for now; cash, transfer and Bit / PayBox come later.
export const METHODS: [string, string][] = [['card', 'Card']];
export const methodLabel = (m?: string | null) => METHODS.find(([k]) => k === m)?.[1] ?? '—';
export const payValid = (p: PaySettings) => p.defaultFee === null || p.defaultFee >= 0;

export function PaymentSettingsForm({ value, onChange }: { value: PaySettings; onChange: (p: PaySettings) => void }) {
  const set = (patch: Partial<PaySettings>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className="field"><span className="label">How is each month opened?</span>
        <div className="mini-seg wideseg" role="group" aria-label="Open a month">
          {([['auto', 'Automatically'], ['manual', 'By hand']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={value.openMode === k} onClick={() => set({ openMode: k })}>{l}</button>)}
        </div>
        <span className="sub">{value.openMode === 'auto' ? 'Every month opens by itself and apartments start owing the fee.' : 'You open each month yourself when you are ready to collect.'}</span>
      </div>
      {value.openMode === 'auto' && (
        <div className="field"><span className="label">Opens on day</span>
          <select value={value.openDay} onChange={(e) => set({ openDay: Number(e.target.value) })}>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
        </div>)}
      <div className="field"><span className="label">Monthly fee for every apartment (₪)</span>
        <input inputMode="numeric" dir="ltr" placeholder="Optional: you can set each apartment later" value={value.defaultFee ?? ''} onChange={(e) => { const v = e.target.value.replace(/[^\d]/g, ''); set({ defaultFee: v === '' ? null : Number(v) }); }} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- contact links
export interface ContactInput { id?: number; type: 'email' | 'whatsapp' | 'phone'; link: string }
const CONTACT_TYPES: [ContactInput['type'], string][] = [['email', 'Email'], ['whatsapp', 'WhatsApp'], ['phone', 'Phone']];
export const contactLabel = (t: string) => CONTACT_TYPES.find(([k]) => k === t)?.[1] ?? t;

export function ContactsEditor({ links, onChange }: { links: ContactInput[]; onChange: (l: ContactInput[]) => void }) {
  const [type, setType] = useState<ContactInput['type']>('email'), [text, setText] = useState('');
  const add = () => { const v = text.trim(); if (!v || links.length >= 10) return; onChange([...links, { type, link: v }]); setText(''); };
  return (
    <div className="contacts-ed">
      <div className="inline-add">
        <select value={type} onChange={(e) => setType(e.target.value as ContactInput['type'])} aria-label="Type">{CONTACT_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input dir="ltr" value={text} placeholder={type === 'email' ? 'committee@example.com' : type === 'whatsapp' ? 'https://chat.whatsapp.com/…' : '050-123-4567'} maxLength={80} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button className="tbtn tall" type="button" disabled={!text.trim()} onClick={add}>Add</button>
      </div>
      {links.length ? <ul className="chips-list">{links.map((c, i) => (
        <li key={i}><span className="tag">{contactLabel(c.type)}</span><span dir="ltr">{c.link}</span><button type="button" className="x" aria-label="Remove" onClick={() => onChange(links.filter((_, k) => k !== i))}>{I.close}</button></li>))}</ul>
        : <span className="sub">No contacts yet. Residents see these in Building info.</span>}
    </div>
  );
}

// ---------------------------------------------------------------- residents (by user id)
export interface ResidentDraft { userId: string; name: string; problem: 'alreadyMember' | 'blocked' | 'isMe' | null; number: string; relationType: 'owner' | 'tenant'; floor: string }
export const addable = (d: ResidentDraft[]) => d.filter((x) => !x.problem);
export const residentsReady = (d: ResidentDraft[]) => addable(d).every((x) => Number(x.number) >= 1 && Number(x.number) <= 32767);
export const toResidentInputs = (d: ResidentDraft[]) => addable(d).map((x) => ({ userId: x.userId, apartments: [{ number: Number(x.number), relationType: x.relationType, floor: x.floor.trim() === '' ? undefined : Number(x.floor) }] }));
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
// Local development only: the seeded test people who are in no building (see TEST_DATA.md)
const DEMO_IDS = ['00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000010'];

// Paste the ids people sent you, then give every apartment its number in one table.
export function ResidentsEditor({ drafts, onChange, buildingId, selfBlocked }: { drafts: ResidentDraft[]; onChange: (d: ResidentDraft[]) => void; buildingId?: string; selfBlocked?: boolean }) {
  const { user } = useApp();
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const [bulk, setBulk] = useState<{ relationType: '' | 'owner' | 'tenant'; floor: string }>({ relationType: '', floor: '' });
  const upd = (i: number, patch: Partial<ResidentDraft>) => onChange(drafts.map((d, k) => (k === i ? { ...d, ...patch } : d)));
  const find = async () => {
    const ids = [...new Set((text.match(UUID) ?? []).map((x) => x.toLowerCase()))].filter((id) => !drafts.some((d) => d.userId === id));
    if (!ids.length) { setMsg(text.trim() ? 'No new user id found in that text' : 'Paste one or more user ids first'); return; }
    setBusy(true); setMsg('');
    const found: ResidentDraft[] = []; let missing = 0;
    try {
      const people = await http('POST', '/buildings/preview-users', { ids, ...(buildingId ? { buildingId } : {}) }) as any[];
      for (const id of ids) {
        const p = people.find((x) => x.userId === id);
        if (!p) { missing++; continue; }
        found.push({ userId: p.userId, name: p.name || 'Unnamed', problem: p.alreadyMember ? 'alreadyMember' : p.blocked ? 'blocked' : p.isMe || (selfBlocked && p.userId === user) ? 'isMe' : null, number: '', relationType: 'owner', floor: '' });
      }
    } catch (e: any) { setMsg(e.message); setBusy(false); return; }
    onChange([...drafts, ...found]); setText('');
    setMsg(missing ? `${missing} id${missing === 1 ? '' : 's'} did not match anyone` : '');
    setBusy(false);
  };
  const applyBulk = () => onChange(drafts.map((d) => (d.problem ? d : { ...d, relationType: bulk.relationType || d.relationType, floor: bulk.floor !== '' ? bulk.floor : d.floor })));
  const PROBLEM: Record<string, string> = { alreadyMember: 'Already in this building', blocked: 'Blocked from this building', isMe: 'This is you' };
  return (
    <div className="res-ed">
      <div className="field"><span className="label">User ids</span>
        <textarea rows={3} dir="ltr" value={text} placeholder="Paste the ids people sent you, one per line or separated by spaces" onChange={(e) => setText(e.target.value)} />
      </div>
      <div className="row-actions">
        <button className="tbtn primary tall" type="button" disabled={busy || !text.trim()} onClick={find}>{busy ? 'Looking…' : 'Find people'}</button>
        {devLoginEnabled && <button className="tbtn tall quiet" type="button" onClick={() => setText(DEMO_IDS.join('\n'))}>Paste test ids</button>}
      </div>
      {msg && <span className="form-err">{msg}</span>}
      {drafts.length > 0 && (
        <>
          <div className="bulk"><span className="label">Set for everyone</span>
            <select value={bulk.relationType} onChange={(e) => setBulk({ ...bulk, relationType: e.target.value as '' | 'owner' | 'tenant' })} aria-label="Owner or renter"><option value="">Owner or renter</option><option value="owner">Owner</option><option value="tenant">Renter</option></select>
            <input inputMode="numeric" placeholder="Floor" value={bulk.floor} onChange={(e) => setBulk({ ...bulk, floor: e.target.value.replace(/\D/g, '') })} aria-label="Floor" />
            <button className="tbtn" type="button" onClick={applyBulk}>Apply</button>
          </div>
          <div className="tbl res-tbl" style={{ '--tcols': 'minmax(0,1.4fr) 90px 150px 90px 36px' } as any}>
            <div className="tbl-head"><span>Person</span><span>Apt</span><span>Owner / renter</span><span>Floor</span><span /></div>
            {drafts.map((d, i) => (
              <div className="tbl-row" key={d.userId}>
                <span className="who"><i className="num">{initials(d.name)}</i><span className="stack"><b>{d.name}</b>{d.problem && <small className="bad">{PROBLEM[d.problem]}</small>}</span></span>
                <input inputMode="numeric" disabled={!!d.problem} value={d.number} placeholder="No." aria-label={`Apartment of ${d.name}`} onChange={(e) => upd(i, { number: e.target.value.replace(/\D/g, '') })} />
                <select disabled={!!d.problem} value={d.relationType} onChange={(e) => upd(i, { relationType: e.target.value as 'owner' | 'tenant' })} aria-label="Owner or renter"><option value="owner">Owner</option><option value="tenant">Renter</option></select>
                <input inputMode="numeric" disabled={!!d.problem} value={d.floor} placeholder="—" aria-label="Floor" onChange={(e) => upd(i, { floor: e.target.value.replace(/\D/g, '') })} />
                <button type="button" className="x" aria-label={`Remove ${d.name}`} onClick={() => onChange(drafts.filter((_, k) => k !== i))}>{I.close}</button>
              </div>))}
          </div>
          {!residentsReady(drafts) && addable(drafts).length > 0 && <span className="sub">Give every person an apartment number (an owner and a renter can share one).</span>}
        </>)}
    </div>
  );
}
