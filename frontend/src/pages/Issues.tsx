import { useEffect, useRef, useState } from 'react';
import { useApp, UUID } from '../store';
import { act, attachmentUrl, loadIssue } from '../backend';
import { prepare } from '../files';
import { ago, fdate } from '../format';
import { I, Modal, Page, PageHead, StatePill } from '../components/ui';

const PER_PAGE = 8;
export const ST: any = { open: ['s-open', 'Open'], progress: ['s-progress', 'In progress'], closed: ['s-closed', 'Resolved'], denied: ['s-denied', 'Denied'] };
const last = (x: any) => x.changedAt || x.createdAt;
const day = (iso: string) => (ago(iso) === 'just now' || ago(iso) === 'today' ? 'Today' : fdate(iso).replace(/, \d{4}$/, ''));

export function openReport(keep?: boolean) {
  const page = document.getElementById('repPage'), card = document.getElementById('repCard');
  if (card) card.style.visibility = '';
  page?.classList.add('open');
  if (keep !== true) window.dispatchEvent(new CustomEvent('report-reset'));
  setTimeout(() => document.getElementById('repTitle')?.focus(), 450);
  (window as any).preloadIssueAnimation?.();   // Rive loads while the person types
}

// The list of issues as a table, filtered by status. Opening one shows its whole history.
export default function Issues() {
  const { state, show } = useApp();
  const [f, setF] = useState<'all' | 'open' | 'progress' | 'closed' | 'denied'>('all'), [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [f]);
  if (!state) return <section className="view" />;
  const list: any[] = [...state.issues].sort((a, b) => Date.parse(last(b)) - Date.parse(last(a)));
  const cnt = { all: list.length, open: list.filter((i) => i.st === 'open').length, progress: list.filter((i) => i.st === 'progress').length, closed: list.filter((i) => i.st === 'closed').length, denied: list.filter((i) => i.st === 'denied').length };
  const shown = list.filter((x) => f === 'all' || x.st === f), rows = shown.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  return (
    <section className="view">
      <PageHead compact crumbs={[[state.building.name, 'home'], ['Issues']]} title="Issues" sub="Follow every report until it is fixed."
        right={<button className="tbtn primary tall" type="button" onClick={() => openReport()}>{I.plus}Report an issue</button>} />
      <div className="mtabs" role="group" aria-label="Filter issues">
        {([['all', 'All'], ['open', 'Open'], ['progress', 'In progress'], ['closed', 'Resolved'], ['denied', 'Denied']] as const).map(([k, l]) => <button key={k} className="mtab" type="button" aria-pressed={f === k} onClick={() => setF(k)}>{`${l} ${cnt[k]}`}</button>)}
      </div>
      <div className="panel tcard">
        <div className="tbl iss-tbl" style={{ '--tcols': 'minmax(0,1.7fr) minmax(0,1fr) 160px 110px 24px' } as any}>
          <div className="tbl-head"><span>Issue</span><span>Reported by</span><span>Status</span><span>Updated</span><span /></div>
          {rows.length ? rows.map((x) => (
            <button className="tbl-row click" type="button" key={x.id} onClick={() => show('issue', { id: x.id })}>
              <span className="who"><i className="tile-ic sm">{x.st === 'closed' ? I.checkBig : x.st === 'denied' ? I.close : x.st === 'progress' ? I.clock : I.issues}</i><span className="stack"><b>{x.title}</b><small>{x.where}</small></span></span>
              <span className="fee">{x.who}</span>
              <span><StatePill kind={x.st}>{ST[x.st][1]}</StatePill></span>
              <span className="fee">{day(last(x))}</span>
              <span className="end">{I.chev}</span>
            </button>)) : <div className="tbl-empty">{f === 'all' ? 'The building is quiet. Nothing has been reported.' : 'Nothing here.'}</div>}
        </div>
        <div className="pager2">
          <span>{`${shown.length ? page * PER_PAGE + 1 : 0}–${Math.min(shown.length, page * PER_PAGE + PER_PAGE)} of ${shown.length} issues`}</span>
          {pages > 1 && <div className="pager2-btns" role="group" aria-label="Pages">{Array.from({ length: pages }, (_, k) => <button key={k} type="button" aria-current={k === page ? 'page' : undefined} onClick={() => setPage(k)}>{k + 1}</button>)}</div>}
        </div>
      </div>
    </section>
  );
}

// One issue: what was reported, every reply and status change, a composer, and the actions you may take.
export function IssuePage() {
  const { state, sub, open, mutate, save, toast, role, show } = useApp();
  const [text, setText] = useState(''), [files, setFiles] = useState<File[]>([]), [busy, setBusy] = useState(false), [detail, setDetail] = useState<any>(null);
  const pick = useRef<HTMLInputElement>(null);
  const id = open.issue && UUID.test(sub) ? sub : '';
  const x = state?.issues.find((i: any) => i.id === id);
  const sig = x ? `${x.st}|${x.notes}|${x.pingedAt}` : '';
  useEffect(() => { setText(''); setFiles([]); }, [id]);
  useEffect(() => { let gone = false; if (id && x && state) loadIssue(id, state.me).then((d) => { if (!gone) setDetail(d); }).catch(() => {}); else setDetail(null); return () => { gone = true; }; }, [id, sig]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!state || !x) return <Page name="issue"><div /></Page>;
  const head = role === 'head', final = x.st === 'closed' || x.st === 'denied', step = { open: 1, progress: 2, closed: 3, denied: 2 }[x.st as 'open'];
  const log: any[] = detail && detail.id === x.id ? detail.log : [];
  const nameOf = (e: any) => (e.byMe ? 'You' : e.who || (e.by === 'committee' ? 'Committee' : 'A former resident'));
  const canWrite = (head || x.mine) && x.st === 'progress';
  const canPing = x.mine && !final && !(x.canPingAt && Date.parse(x.canPingAt) > Date.now());
  const send = async () => {
    if ((!text.trim() && !files.length) || busy) return;
    setBusy(true);
    try { await save(() => act.addUpdate(x.id, text, files)); setText(''); setFiles([]); } catch (e: any) { toast(e.message); }
    setBusy(false);
  };
  const openFile = async (fid: string) => { try { window.open(await attachmentUrl(fid), '_blank', 'noopener'); } catch (e: any) { toast(e.message); } };
  return (
    <Page name="issue">
      <PageHead crumbs={[[state.building.name, 'home'], ['Issues', 'issues'], ['Issue']]} title={x.title} sub={`${x.who} · ${x.where} · ${ago(x.createdAt)}`} right={<StatePill kind={x.st}>{ST[x.st][1]}</StatePill>} />
      <div className="issue-layout">
        <div className="panel">
          <h2 className="panel-h">History</h2>
          <div className="msgs">
            {log.map((e: any, k: number) => e.kind === 'status'
              ? <div className={'msg-sys' + (e.text === 'Denied' ? ' denied' : '')} key={k}><i /><b>{e.text}</b><small>{ago(e.t)}</small></div>
              : <div className={'msg' + (e.byMe ? ' mine' : '')} key={k}>
                <div className="msg-h"><b>{nameOf(e)}</b><small>{ago(e.t)}</small></div>{e.text ? <p>{e.text}</p> : null}
                {e.files?.length ? <div className="msg-ph">{e.files.map((f: any) => <button className="file-chip" type="button" key={f.id} title={f.name} onClick={() => openFile(f.id)}>{I.clip}<span>{f.name}</span></button>)}</div> : null}
              </div>)}
            {!log.length && <span className="sub">Loading…</span>}
          </div>
          {canWrite && (
            <div className="composer">
              <input ref={pick} type="file" multiple hidden onChange={(e) => { const picked = Array.from(e.target.files ?? []); e.target.value = ''; picked.forEach(prepare); setFiles((f) => [...f, ...picked].slice(0, 10)); }} />
              <button className="icon-btn sm" type="button" aria-label="Attach a file" aria-pressed={files.length > 0} onClick={() => pick.current?.click()}>{I.clip}</button>
              <input maxLength={state.limits.message} autoComplete="off" placeholder={files.length ? `${files.length} ${files.length === 1 ? 'file' : 'files'} attached. Write an update` : 'Write an update'} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} />
              <button className="tbtn primary" type="button" disabled={busy} onClick={send}>Send</button>
            </div>)}
          {!canWrite && !final && <span className="sub composer-note">{x.st === 'open' ? 'Updates can be added once the committee starts working on it.' : ''}</span>}
        </div>
        <div className="issue-side">
          <div className="panel">
            <h2 className="panel-h">Progress</h2>
            <div className={'track-bar' + (x.st === 'denied' ? ' denied' : '')}>{(x.st === 'denied' ? [0, 1] : [0, 1, 2]).map((k) => <span key={k} className={k < step ? 'on' : ''} />)}</div>
            <div className="track-labels">{x.st === 'denied' ? <><span>Reported</span><span>Denied</span></> : <><span>Reported</span><span>In progress</span><span>Resolved</span></>}</div>
            <div className="plain-rows">
              <div className="row"><span className="row-main"><span className="row-title">Where</span></span><span className="row-val">{x.where}</span></div>
              <div className="row"><span className="row-main"><span className="row-title">Reported by</span></span><span className="row-val">{x.who}</span></div>
              <div className="row"><span className="row-main"><span className="row-title">Reported</span></span><span className="row-val">{fdate(x.createdAt)}</span></div>
            </div>
            <div className="side-actions">
              {head && !final && <button className="tbtn primary wide" type="button" onClick={() => show('istatus', { id: x.id, action: x.st === 'open' ? 'start' : 'resolve', nonce: Date.now() })}>{x.st === 'open' ? 'Start working' : 'Mark resolved'}</button>}
              {head && x.st === 'open' && <button className="tbtn danger-text wide" type="button" onClick={() => show('istatus', { id: x.id, action: 'deny', nonce: Date.now() })}>Deny</button>}
              {x.mine && !final && <button className="tbtn wide" type="button" disabled={!canPing} onClick={async () => { try { await mutate(() => act.ping(x.id)); toast('Moved to the top. You can do this once a week'); } catch (e: any) { toast(e.message); } }}>Still a problem</button>}
              {x.mine && !final && !canPing && x.canPingAt && <span className="sub">{`You can remind the committee again on ${fdate(x.canPingAt)}.`}</span>}
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

// Changing an issue's status asks for a short note: the reporter reads it in the history.
const WORDS: Record<string, [string, string, string]> = {
  start: ['Start working', 'The reporter sees that you are on it.', 'Start working'],
  resolve: ['Mark resolved', 'Say what was done. The issue closes and cannot be reopened.', 'Mark resolved'],
  deny: ['Deny this issue', 'Say why. The issue closes and cannot be reopened.', 'Deny'],
};
export function IssueStatusModal() {
  const { props, open, mutate, hide, toast } = useApp();
  const p = props.istatus || {}, w = WORDS[p.action] || WORDS.start;
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { if (open.istatus) { setNote(''); setErr(''); } }, [open.istatus, p.nonce]);   // eslint-disable-line react-hooks/exhaustive-deps
  const go = async () => {
    setBusy(true); setErr('');
    try { await mutate(() => act.changeStatus(p.id, p.action, note.trim())); toast(p.action === 'start' ? 'Marked in progress' : p.action === 'resolve' ? 'Marked resolved' : 'Issue denied'); hide('istatus'); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Modal name="istatus" labelledBy="isTitle">
      <h2 id="isTitle">{w[0]}</h2>
      <span className="sub">{w[1]}</span>
      <div className="field"><textarea rows={4} autoFocus maxLength={200} value={note} placeholder="A short note" onChange={(e) => setNote(e.target.value)} /><span className="field-count">{`${note.length} / 200`}</span></div>
      {err && <span className="form-err">{err}</span>}
      <div className="row-actions spread"><button className="tbtn tall" type="button" onClick={() => hide('istatus')}>Cancel</button><button className={'tbtn tall ' + (p.action === 'deny' ? 'danger' : 'primary')} type="button" disabled={!note.trim() || busy} onClick={go}>{busy ? 'Please wait…' : w[2]}</button></div>
    </Modal>
  );
}
