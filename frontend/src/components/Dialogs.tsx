import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { http } from '../api';
import { act } from '../backend';
import { Modal } from './ui';
import { ContactsEditor, type ContactInput } from '../flows/Editors';

// "Are you sure?" for things that cannot be undone. Open it with show('confirm', { title, body, label, type?, run }):
// when `type` is given, the button stays off until that word is typed (leaving a building, deleting an account).
export interface ConfirmProps { title: string; body: string; label: string; type?: string; run: () => Promise<void> }
export function ConfirmModal() {
  const { props, open, hide, toast } = useApp();
  const c: ConfirmProps | undefined = props.confirm;
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { if (open.confirm) { setText(''); setErr(''); setBusy(false); } }, [open.confirm]);
  const go = async () => {
    if (!c) return;
    setBusy(true); setErr('');
    try { await c.run(); hide('confirm'); } catch (e: any) { setErr(e.message || 'Something went wrong'); toast(e.message || 'Something went wrong'); }
    setBusy(false);
  };
  return (
    <Modal name="confirm" labelledBy="cfTitle">
      <h2 id="cfTitle">{c?.title}</h2>
      <span className="sub">{c?.body}</span>
      {c?.type && <div className="field"><span className="label">{`Type “${c.type}” to confirm`}</span><input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={c.type} /></div>}
      {err && <span className="form-err">{err}</span>}
      <div className="row-actions spread">
        <button className="tbtn tall" type="button" onClick={() => hide('confirm')}>Cancel</button>
        <button className="tbtn danger tall" type="button" disabled={busy || (!!c?.type && text.trim().toLowerCase() !== c.type.toLowerCase())} onClick={go}>{busy ? 'Please wait…' : c?.label}</button>
      </div>
    </Modal>
  );
}

// Change what the building is called, where it is, the door code and how to reach the committee.
export function BuildingEditModal() {
  const { state, open, mutate, hide, toast, isAdmin } = useApp();
  const b = state?.building;
  const [d, setD] = useState({ name: '', cityId: 0, city: '', address: '', description: '', entryCode: '' }), [links, setLinks] = useState<ContactInput[]>([]);
  const [cities, setCities] = useState<{ id: number; name: string }[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => {
    if (open.bedit && b) { setErr(''); setD({ name: b.name, cityId: b.cityId ?? 0, city: b.city, address: b.address, description: b.description ?? '', entryCode: b.doorCode ?? '' }); setLinks((b.contacts ?? []).map((c: any) => ({ id: c.id, type: c.type, link: c.link }))); if (isAdmin && !cities.length) http('GET', '/cities').then(setCities).catch(() => {}); }
  }, [open.bedit]);   // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof d, v: string | number) => setD((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setBusy(true); setErr('');
    try { await mutate(() => act.saveBuilding(b, d, links, isAdmin)); toast('Building saved'); hide('bedit'); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Modal name="bedit" labelledBy="beTitle">
      <h2 id="beTitle">Edit building</h2>
      <div className="form-grid">
        {isAdmin ? (
          <>
            <div className="field"><span className="label">Name</span><input value={d.name} maxLength={40} onChange={(e) => set('name', e.target.value)} /></div>
            <div className="field"><span className="label">City</span><select value={d.cityId} onChange={(e) => set('cityId', Number(e.target.value))}>{!cities.some((c) => c.id === d.cityId) && <option value={d.cityId}>{d.city}</option>}{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="field"><span className="label">Address</span><input value={d.address} maxLength={60} onChange={(e) => set('address', e.target.value)} /></div>
          </>
        ) : (
          <div className="field wide"><span className="label">Building</span><div className="idbox">{d.name + ' · ' + d.address + ', ' + d.city}</div><span className="sub">The name, city and address are changed by a Buildy admin.</span></div>
        )}
        <div className="field"><span className="label">Door code</span><input dir="ltr" value={d.entryCode} maxLength={20} placeholder="None" onChange={(e) => set('entryCode', e.target.value)} /></div>
        <div className="field wide"><span className="label">About the building</span><textarea rows={3} maxLength={200} value={d.description} onChange={(e) => set('description', e.target.value)} /></div>
      </div>
      <div className="field"><span className="label">How residents reach the committee</span><ContactsEditor links={links} onChange={setLinks} /></div>
      {err && <span className="form-err">{err}</span>}
      <div className="row-actions spread"><button className="tbtn tall" type="button" onClick={() => hide('bedit')}>Cancel</button><button className="tbtn primary tall" type="button" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></div>
    </Modal>
  );
}
