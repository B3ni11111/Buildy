import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { act } from '../backend';
import { fmt } from '../format';
import { I, Modal, PageHead } from '../components/ui';
import { initials } from '../components/Shell';
import { Pager } from './Money';
import { ResidentsEditor, residentsReady, toResidentInputs, type ResidentDraft } from '../flows/Editors';

// People: who lives in the building and everything about their apartments. The committee manages it (add, change, remove, block);
// a resident sees their own apartments. The list on the right of every page stays a plain "who lives here".
const roleLabel = (r: string | null) => (r === 'head' ? 'Committee head' : r === 'mgmt' ? 'Management company' : '—');
const aptText = (p: any) => (p.apts.length ? p.apts.map((a: any) => `${a.number} · ${a.type}`).join(', ') : 'No apartment');

export default function People() {
  const { state, role, show, toast, mutate } = useApp();
  const [tab, setTab] = useState<'people' | 'blocked'>('people'), [q, setQ] = useState(''), [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [q, tab]);
  if (!state) return <section className="view" />;
  const b = state.building, head = role === 'head', people: any[] = state.people, blocked: any[] = b.blocked ?? [];
  const crumbs: [string, string?][] = [[b.name, 'home'], ['People']];
  if (!head) return <ResidentView crumbs={crumbs} />;
  const needle = q.trim().toLowerCase();
  const list = people.filter((p) => !needle || p.name.toLowerCase().includes(needle) || p.apts.some((a: any) => String(a.number) === needle));
  const rows = list.slice(page * 6, page * 6 + 6);
  return (
    <section className="view people-view">
      <PageHead crumbs={crumbs} title="People" sub="Everyone who lives here, and everything about their apartments."
        right={<button className="tbtn primary tall" type="button" onClick={() => show('addres', { nonce: Date.now() })}>{I.plus}Add residents</button>} />
      <div className="mtabs" role="tablist" aria-label="People">
        <button className="mtab" type="button" role="tab" aria-current={tab === 'people' ? 'page' : undefined} onClick={() => setTab('people')}>{`Residents ${people.length}`}</button>
        <button className="mtab" type="button" role="tab" aria-current={tab === 'blocked' ? 'page' : undefined} onClick={() => setTab('blocked')}>{`Blocked ${blocked.length}`}</button>
      </div>
      {tab === 'people' ? (
        <div className="panel tcard">
          <div className="tools"><label className="tsearch">{I.search}<input placeholder="Search apartment or resident" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
          <div className="tbl" style={{ '--tcols': 'minmax(0,1.2fr) minmax(0,1fr) minmax(0,.45fr) minmax(0,.6fr) minmax(0,.9fr) 28px' } as any}>
            <div className="tbl-head"><span>Resident</span><span>Apartments</span><span>Floor</span><span>Monthly fee</span><span>Role</span><span /></div>
            {rows.length ? rows.map((p) => (
              <button className="tbl-row" key={p.id} type="button" onClick={() => show('member', { id: p.id })}>
                <span className="who"><i className="num">{initials(p.name)}</i><span className="stack"><b>{p.name}</b>{p.you && <small>You</small>}</span></span>
                <span>{aptText(p)}</span><span>{p.floor ?? '—'}</span><span className="fee">{p.fee == null ? '—' : fmt(p.fee)}</span>
                <span>{p.role === 'head' ? <span className="tag green">Committee head</span> : p.role === 'mgmt' ? <span className="tag">Management company</span> : '—'}</span>
                <span className="end">{I.chev}</span>
              </button>)) : <div className="tbl-empty">{needle ? 'No resident matches.' : 'No residents yet. Add the people who sent you their id.'}</div>}
          </div>
          <Pager total={list.length} page={page} set={setPage} what="residents" />
        </div>
      ) : (
        <div className="panel tcard">
          <div className="tcard-head"><h2>Blocked</h2></div>
          <p className="sub">People you removed and blocked cannot be added to this building again until you unblock them.</p>
          {blocked.length ? blocked.map((x) => (
            <div className="row" key={x.id}>
              <span className="avatar">{initials(x.name)}</span>
              <span className="row-main"><span className="row-title">{x.name}</span><span className="row-sub" dir="ltr">{x.id}</span></span>
              <button className="tbtn" type="button" onClick={async () => { try { await mutate((bid) => act.unblock(bid, x.id)); toast(`${x.name} can be added again`); } catch (e: any) { toast(e.message); } }}>Unblock</button>
            </div>)) : <div className="tbl-empty">No one is blocked.</div>}
        </div>
      )}
    </section>
  );
}

// A resident sees their own apartments (and who pays each), not the building's fees.
function ResidentView({ crumbs }: { crumbs: [string, string?][] }) {
  const { state, mutate, toast, user } = useApp();
  const apts: any[] = state.myApts, b = state.building;
  const pick = async (a: any, userId: string | null) => { try { await mutate((bid) => act.setPayer(bid, a.id, userId)); toast('Saved'); } catch (e: any) { toast(e.message); } };
  return (
    <section className="view people-view">
      <PageHead crumbs={crumbs} title="My apartment" sub={`Your apartment in ${b.name}. To change something, ask the committee.`} />
      {apts.length ? apts.map((a) => (
        <div className="panel" key={a.id}>
          <h2 className="panel-h">{`Apartment ${a.number}`}</h2>
          <div className="plain-rows">
            {([['Floor', a.floor ?? '—'], ['Lives here as', a.type], ['Size', a.sqrm ? `${a.sqrm} m²` : '—'], ['Monthly fee', fmt(a.fee)], ['Who lives here', a.residents?.map((r: any) => `${r.name} (${r.type})`).join(', ') || '—'], ['Pays the fee', a.payer?.id === user ? 'You' : a.payer?.name ?? '—']] as [string, any][]).map(([k, v]) => (
              <div className="row" key={k}><span className="row-main"><span className="row-title">{k}</span></span><span className="row-val">{v}</span></div>))}
          </div>
          {a.canChoosePayer && a.residents?.length > 1 && (
            <div className="field" style={{ marginTop: 14 }}><span className="label">Who pays the fee?</span>
              <div className="mini-seg" role="group" aria-label="Who pays">{a.residents.map((r: any) => <button key={r.userId} type="button" aria-pressed={a.payer?.id === r.userId} onClick={() => pick(a, r.userId)}>{r.userId === user ? 'Me' : r.name}</button>)}</div>
              <span className="sub">As an owner you decide who pays. Only that person sees the Pay button.</span></div>)}
        </div>)) : <div className="panel"><div className="tbl-empty">You are not linked to an apartment.</div></div>}
      <div className="panel">
        <h2 className="panel-h">The committee</h2>
        <div className="plain-rows">
          {state.people.filter((p: any) => p.role).map((p: any) => (
            <div className="row" key={p.id}><span className="avatar">{initials(p.name)}</span><span className="row-main"><span className="row-title">{p.name}</span><span className="row-sub">{[roleLabel(p.role), p.apt ? `Apt ${p.apt}` : ''].filter(Boolean).join(' · ')}</span></span></div>))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- dialogs
const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v));
interface AptDraft { id: number | null; number: string; relationType: 'owner' | 'tenant'; floor: string; sqrm: string; fee: string; oldFee: number | null }

export function MemberModal() {
  const { state, props, open, mutate, hide, toast, isAdmin } = useApp();
  const p = state?.people.find((x: any) => x.id === props.member?.id);
  const [apts, setApts] = useState<AptDraft[]>([]), [roleSel, setRoleSel] = useState('resident'), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ask, setAsk] = useState<'' | 'remove' | 'block'>('');
  useEffect(() => {
    if (open.member && p) {
      setErr(''); setAsk(''); setRoleSel(p.serverRole);
      setApts(p.apts.map((a: any) => ({ id: a.id, number: String(a.number), relationType: a.relationType, floor: a.floor == null ? '' : String(a.floor), sqrm: a.sqrm ? String(a.sqrm) : '', fee: a.fee == null ? '' : String(a.fee), oldFee: a.fee })));
    }
  }, [open.member, props.member?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const upd = (i: number, patch: Partial<AptDraft>) => setApts((x) => x.map((a, k) => (k === i ? { ...a, ...patch } : a)));
  const nums = apts.map((a) => a.number), valid = apts.every((a) => Number(a.number) >= 1 && Number(a.number) <= 32767) && new Set(nums).size === nums.length;
  const save = async () => {
    setBusy(true); setErr('');
    try {
      await mutate(async (b) => {
        await act.setApartments(b, p.id, apts.map((a) => ({ number: Number(a.number), relationType: a.relationType, floor: numOrNull(a.floor), sqrm: numOrNull(a.sqrm) })));
        for (const a of apts) if (a.id != null && a.fee !== '' && Number(a.fee) !== a.oldFee) await act.setFee(b, a.id, Number(a.fee), 'permanent');
        if (isAdmin && roleSel !== p.serverRole && ['resident', 'committee_head'].includes(roleSel)) await act.setRole(b, p.id, roleSel);
      });
      toast('Saved'); hide('member');
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const remove = async (block: boolean) => {
    setBusy(true); setErr('');
    try { await mutate((b) => act.removeMember(b, p.id, block)); toast(`${p.name} removed${block ? ' and blocked' : ''}`); hide('member'); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Modal name="member" labelledBy="memTitle">
      {p && <>
        <h2 id="memTitle">{p.name}</h2>
        <span className="sub" dir="ltr">{[p.userId, p.phone].filter(Boolean).join(' · ')}</span>
        {ask ? (
          <div className="confirm-box">
            <b>{ask === 'block' ? `Remove and block ${p.name}?` : `Remove ${p.name}?`}</b>
            <span className="sub">{`Their apartments leave them. The apartments, their payments and what they wrote stay in the building.${ask === 'block' ? ' They cannot be added again until you unblock them.' : ' You can add them again later.'}`}</span>
            {err && <span className="form-err">{err}</span>}
            <div className="row-actions"><button className="tbtn" type="button" onClick={() => setAsk('')}>Cancel</button><button className="tbtn danger" type="button" disabled={busy} onClick={() => remove(ask === 'block')}>{ask === 'block' ? 'Remove and block' : 'Remove'}</button></div>
          </div>
        ) : (
          <>
            <div className="apt-ed">
              <span className="label">{apts.length ? 'Apartments' : 'No apartment yet'}</span>
              {apts.map((a, i) => (
                <div className="apt-row" key={i}>
                  <div className="field"><span className="label">Apartment</span><input inputMode="numeric" value={a.number} onChange={(e) => upd(i, { number: e.target.value.replace(/\D/g, '') })} /></div>
                  <div className="field"><span className="label">Owner or renter</span><div className="mini-seg">{([['owner', 'Owner'], ['tenant', 'Renter']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={a.relationType === k} onClick={() => upd(i, { relationType: k })}>{l}</button>)}</div></div>
                  <div className="field"><span className="label">Floor</span><input inputMode="numeric" value={a.floor} placeholder="—" onChange={(e) => upd(i, { floor: e.target.value.replace(/\D/g, '') })} /></div>
                  <div className="field"><span className="label">Size (m²)</span><input inputMode="numeric" value={a.sqrm} placeholder="—" onChange={(e) => upd(i, { sqrm: e.target.value.replace(/\D/g, '') })} /></div>
                  {a.id != null ? <div className="field"><span className="label">Monthly fee (₪)</span><input inputMode="numeric" value={a.fee} onChange={(e) => upd(i, { fee: e.target.value.replace(/\D/g, '') })} /></div> : <span />}
                  <button type="button" className="x" aria-label={`Remove apartment ${a.number}`} onClick={() => setApts((x) => x.filter((_, k) => k !== i))}>{I.close}</button>
                </div>))}
              <button className="tbtn" type="button" disabled={apts.length >= 20} onClick={() => setApts((x) => [...x, { id: null, number: '', relationType: 'owner', floor: '', sqrm: '', fee: '', oldFee: null }])}>{I.plus}Add an apartment</button>
            </div>
            {isAdmin && <div className="field wide"><span className="label">Role in the building (admin)</span><div className="mini-seg">{([['resident', 'Resident'], ['committee_head', 'Committee head']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={roleSel === k} onClick={() => setRoleSel(k)}>{l}</button>)}</div></div>}
            {err && <span className="form-err">{err}</span>}
            <div className="row-actions spread">
              <span className="row-actions">{!p.you && <><button className="tbtn danger-text" type="button" onClick={() => setAsk('remove')}>Remove</button><button className="tbtn danger-text" type="button" onClick={() => setAsk('block')}>Remove and block</button></>}</span>
              <button className="tbtn primary tall" type="button" disabled={busy || !valid} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </>)}
      </>}
    </Modal>
  );
}

export function AddResidentsModal() {
  const { state, open, props, mutate, hide, toast } = useApp();
  const [drafts, setDrafts] = useState<ResidentDraft[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { if (open.addres) { setDrafts([]); setErr(''); } }, [open.addres, props.addres?.nonce]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ready = drafts.some((d) => !d.problem) && residentsReady(drafts);
  const add = async () => {
    setBusy(true); setErr('');
    try { const n = toResidentInputs(drafts).length; await mutate((b) => act.addResidents(b, toResidentInputs(drafts))); toast(`${n} ${n === 1 ? 'resident' : 'residents'} added`); hide('addres'); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Modal name="addres" labelledBy="addTitle">
      <h2 id="addTitle">Add residents</h2>
      <span className="sub">Ask each person for the user id shown on their welcome screen, then give them their apartment.</span>
      {open.addres && state && <ResidentsEditor drafts={drafts} onChange={setDrafts} buildingId={state.building.id} />}
      {err && <span className="form-err">{err}</span>}
      <div className="row-actions spread"><button className="tbtn tall" type="button" onClick={() => hide('addres')}>Cancel</button><button className="tbtn primary tall" type="button" disabled={!ready || busy} onClick={add}>{busy ? 'Adding…' : `Add ${drafts.filter((d) => !d.problem).length || ''} to the building`}</button></div>
    </Modal>
  );
}
