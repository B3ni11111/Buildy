import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../store';
import { http } from '../api';
import { CheckDone, FlowShell, StepButtons } from './FlowShell';
import { ContactsEditor, DEFAULT_PAY, PaymentSettingsForm, ResidentsEditor, addable, contactLabel, methodLabel, payValid, residentsReady, toResidentInputs, type ContactInput, type PaySettings, type ResidentDraft } from './Editors';
import { I } from '../components/ui';

// Everyone who creates a building runs it as its committee head (management companies come later).
const ALL = [['name', 'Name'], ['city', 'City'], ['address', 'Address'], ['details', 'Details'], ['contacts', 'Contacts'], ['residents', 'Residents'], ['payments', 'Payments'], ['review', 'Review']] as const;
const TEXT: Record<string, [string, string]> = {
  name: ['What is the building called?', 'Residents see this name. Often the street and the number.'],
  city: ['Which city?', 'Start typing and pick it from the list.'],
  address: ['What is the address?', 'The street and the number.'],
  details: ['A few details', 'Both are optional and can be changed later.'],
  contacts: ['How can residents reach the committee?', 'Optional. Email, WhatsApp or phone: shown to everyone in the building.'],
  residents: ['Who lives here?', 'Optional. Add the people who already sent you their user id, and give each their apartment. You can add more later.'],
  payments: ['How are fees collected?', 'This sets the defaults. You can change any apartment later.'],
  review: ['Check and create', 'Nothing is saved until you press Create.'],
};

// Creating a building: its details, contacts, the first residents (by user id) and how money is collected. Steps are stacked in a menu on the
// left; the review step creates it. An admin creates a building for others and does not become part of it, so has no role step.
export default function CreateBuilding() {
  const { creating, endCreate } = useApp();
  const admin = !!creating?.admin;
  const steps = useMemo(() => ALL.map(([id, label]) => ({ id, label })), []);
  const [step, setStep] = useState<string>(steps[0].id);
  const [d, setD] = useState({ role: 'committee_head', name: '', city: '', cityId: 0, address: '', description: '', entryCode: '' });
  const [contacts, setContacts] = useState<ContactInput[]>([]), [residents, setResidents] = useState<ResidentDraft[]>([]), [pay, setPay] = useState<PaySettings>(DEFAULT_PAY);
  const [cities, setCities] = useState<{ id: number; name: string }[]>([]), [q, setQ] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [made, setMade] = useState<string | null>(null);
  useEffect(() => { http('GET', '/cities').then(setCities).catch(() => {}); }, []);
  const idx = steps.findIndex((s) => s.id === step), next = () => setStep(steps[idx + 1].id), back = () => (idx === 0 ? endCreate() : setStep(steps[idx - 1].id));
  const set = (k: keyof typeof d, v: string | number) => setD((x) => ({ ...x, [k]: v }));
  const matches = useMemo(() => (q.trim() ? cities.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : []), [cities, q]);
  const enter = (ok: boolean) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' && ok) next(); };
  const create = async () => {
    setBusy(true); setErr('');
    try {
      const body = { name: d.name.trim(), cityId: d.cityId, address: d.address.trim(), description: d.description || null, entryCode: d.entryCode || null, contactLinks: contacts.map((c) => ({ type: c.type, link: c.link })), residents: toResidentInputs(residents), payments: { openMode: pay.openMode, openDay: pay.openDay, defaultFee: pay.defaultFee, defaultMethod: 'card' } };
      const r = await http('POST', admin ? '/admin/buildings' : '/buildings', admin ? body : { ...body, role: 'committee_head' });
      setMade(r.id);
    } catch (e: any) { setErr(e.message || 'Could not create the building'); }
    setBusy(false);
  };
  if (made) return <FlowShell solo heading="New building" title="" children={<CheckDone title="Building created" sub={d.name} onDone={() => endCreate(made)} />} />;

  const rows: [string, string][] = ([
    ['Name', d.name], ['City', d.city], ['Address', d.address], ['Description', d.description], ['Door code', d.entryCode],
    ['Contacts', contacts.map((c) => `${contactLabel(c.type)}: ${c.link}`).join('\n')],
    ['Residents', addable(residents).map((r) => `${r.name} · Apt ${r.number} · ${r.relationType === 'owner' ? 'Owner' : 'Renter'}`).join('\n')],
    ['Payments', [pay.openMode === 'auto' ? `Opens by itself on day ${pay.openDay}` : 'Opened by hand', pay.defaultFee !== null ? `Fee: ₪${pay.defaultFee}` : '', 'Paid by card'].filter(Boolean).join('\n')],
  ] as [string, string][]).filter(([, v]) => v.trim());
  const ok: Record<string, boolean> = { name: !!d.name.trim(), city: !!d.cityId, address: !!d.address.trim(), details: true, contacts: true, residents: residentsReady(residents), payments: payValid(pay), review: true };

  return (
    <FlowShell heading="New building" steps={steps} current={step} onStep={setStep} title={TEXT[step][0]} sub={TEXT[step][1]} wide={step === 'residents'}
      side={<button className="nav-item" type="button" onClick={() => endCreate()}><span className="nav-ic">{I.close}</span><span className="nav-label">Cancel</span></button>}
      foot={<StepButtons onBack={back} onNext={step === 'review' ? create : next} nextLabel={step === 'review' ? 'Create building' : 'Continue'} disabled={!ok[step]} busy={busy}
        onSkip={['details', 'contacts', 'residents'].includes(step) && !(step === 'residents' && residents.length) ? next : undefined} />}>
      {step === 'name' && <div className="field"><span className="label">Building name</span><input autoFocus value={d.name} maxLength={40} placeholder="Herzl 12" onChange={(e) => set('name', e.target.value)} onKeyDown={enter(ok.name)} /></div>}
      {step === 'city' && <div className="field"><span className="label">City</span>
        {d.city ? <div className="picked"><b>{d.city}</b><button type="button" className="tbtn quiet" onClick={() => { set('city', ''); set('cityId', 0); setQ(''); }}>Change</button></div>
          : <><input autoFocus value={q} placeholder="Tel Aviv" onChange={(e) => setQ(e.target.value)} />
            {matches.length > 0 && <div className="pick-list" role="listbox">{matches.map((c) => <button key={c.id} type="button" role="option" onClick={() => { set('city', c.name); set('cityId', c.id); setQ(''); }}>{c.name}</button>)}</div>}
            {q.trim() && !matches.length && cities.length > 0 && <span className="sub">No city matches “{q}”.</span>}</>}
      </div>}
      {step === 'address' && <div className="field"><span className="label">Address</span><input autoFocus value={d.address} maxLength={60} placeholder="Herzl Street 12" onChange={(e) => set('address', e.target.value)} onKeyDown={enter(ok.address)} /></div>}
      {step === 'details' && <><div className="field"><span className="label">About the building</span><textarea autoFocus rows={3} maxLength={200} value={d.description} placeholder="A few words for new neighbours" onChange={(e) => set('description', e.target.value)} /></div>
        <div className="field"><span className="label">Door code</span><input dir="ltr" maxLength={20} value={d.entryCode} placeholder="Optional" onChange={(e) => set('entryCode', e.target.value)} /></div></>}
      {step === 'contacts' && <ContactsEditor links={contacts} onChange={setContacts} />}
      {step === 'residents' && <ResidentsEditor drafts={residents} onChange={setResidents} selfBlocked={!admin} />}
      {step === 'payments' && <PaymentSettingsForm value={pay} onChange={setPay} />}
      {step === 'review' && <><div className="review">{rows.map(([k, v]) => <div key={k}><span className="label">{k}</span><b>{v.split('\n').map((l, i) => <span key={i}>{l}</span>)}</b></div>)}</div>{err && <span className="form-err">{err}</span>}</>}
    </FlowShell>
  );
}
