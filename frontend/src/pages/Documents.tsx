import { useEffect, useRef, useState } from 'react';
import { useApp, UUID } from '../store';
import { act, docUrl } from '../backend';
import { fdate, fshort } from '../format';
import { I, Page, PageHead } from '../components/ui';

const PER_PAGE = 7;
export const ext = (f: string) => f.split('.').pop()!.toUpperCase();

// New = someone else added it in the last three weeks and you have not opened it yet.
const NEW_DAYS = 21;
export function useIsNew() {
  const { seen } = useApp();
  return (d: any) => !d.mine && !seen(d.id) && Date.now() - Date.parse(d.date) < NEW_DAYS * 864e5;
}
const addedBy = (d: any) => (d.by === 'committee' ? (d.mine ? 'You · Committee' : `${d.who} · Committee`) : `${d.who}${d.apt ? ` · Apt ${d.apt}` : ''}`);

// The list of documents as a table: tabs for where they come from, a search, a filter by type.
export default function Documents() {
  const { state, role, show, section } = useApp();
  const isNew = useIsNew();
  const [tab, setTab] = useState<'all' | 'committee' | 'residents' | 'mine'>('all'), [type, setType] = useState('all'), [q, setQ] = useState(''), [page, setPage] = useState(0);
  useEffect(() => { if (section === 'docs/mine') setTab('mine'); }, [section]);
  useEffect(() => { setPage(0); }, [tab, type, q]);
  if (!state) return <section className="view" />;
  const head = role === 'head', docs: any[] = state.docs;
  // The committee sees everything; a resident sees what the committee shared for everyone, and what the building shared.
  const base = docs.filter((d) => head || d.vis === 'all');
  const byTab: Record<string, any[]> = { all: base, committee: base.filter((d) => d.by === 'committee'), residents: base.filter((d) => d.by === 'resident'), mine: docs.filter((d) => d.mine) };
  const tabs: [string, string][] = [['all', 'All'], ['committee', 'From the committee'], ['residents', 'From residents'], ...(head ? [] : [['mine', 'My uploads'] as [string, string]])];
  const inTab = byTab[tab] ?? base, types = ['PDF', 'Image', 'Document', 'Other'];
  const needle = q.trim().toLowerCase();
  const list = inTab.filter((d) => (type === 'all' || d.type === type) && (!needle || d.name.toLowerCase().includes(needle))).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const rows = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const nNew = base.filter(isNew).length;
  return (
    <section className="view">
      <PageHead compact crumbs={[[state.building.name, 'home'], ['Documents']]} title="Documents" sub={nNew ? `${nNew} new since your last visit.` : 'Rules, contracts and receipts for the building.'}
        right={<button className="tbtn primary tall" type="button" onClick={() => (window as any).startUploadAnimation()}>{I.upload}Upload a document</button>} />
      <div className="mtabs" role="tablist" aria-label="Documents">
        {tabs.map(([k, l]) => <button key={k} className="mtab" type="button" role="tab" aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k as any)}>{l}</button>)}
      </div>
      <div className="panel tcard">
        <div className="tools first">
          <label className="tsearch">{I.search}<input placeholder="Search documents" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="fpills" role="group" aria-label="Type">
            {[['all', 'All'], ...types.map((t) => [t, t])].map(([k, l]) => <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)}>{l}</button>)}
          </div>
        </div>
        <div className="tbl" style={{ '--tcols': 'minmax(0,1.7fr) 100px minmax(0,1fr) 110px 150px 24px' } as any}>
          <div className="tbl-head"><span>Name</span><span>Kind</span><span>Added by</span><span>Date</span><span>Visible to</span><span /></div>
          {rows.length ? rows.map((d) => (
            <button className="tbl-row click" type="button" key={d.id} onClick={() => show('doc', { id: d.id })}>
              <span className="who"><i className="file-ic sm">{ext(d.file)}</i><span className="stack"><b>{d.name}{isNew(d) ? <em className="new-dot" aria-label="New" /> : null}</b><small>{d.size}</small></span></span>
              <span className="fee">{d.type}</span>
              <span className="fee">{addedBy(d)}</span>
              <span className="fee">{fshort(d.date)}</span>
              <span><span className={'spill ' + (d.vis === 'all' ? 'unpaid' : 'part')}>{d.vis === 'all' ? 'Everyone' : 'Committee only'}</span></span>
              <span className="end">{I.chev}</span>
            </button>)) : <div className="tbl-empty">{tab === 'mine' ? 'You have not uploaded anything yet.' : q || type !== 'all' ? 'No document matches.' : 'No documents yet.'}</div>}
        </div>
        <div className="pager2">
          <span>{`${list.length ? page * PER_PAGE + 1 : 0}–${Math.min(list.length, page * PER_PAGE + PER_PAGE)} of ${list.length} documents`}</span>
          {pages > 1 && <div className="pager2-btns" role="group" aria-label="Pages">{Array.from({ length: pages }, (_, k) => <button key={k} type="button" aria-current={k === page ? 'page' : undefined} onClick={() => setPage(k)}>{k + 1}</button>)}</div>}
        </div>
      </div>
    </section>
  );
}

// One document: the real file (an image or PDF is shown right here), the details, who can see it, and Download.
export function DocPage() {
  const { state, sub, role, mutate, toast, open, markSeen, show, go } = useApp();
  const id = open.doc && UUID.test(sub) ? sub : '';
  const d = state?.docs.find((x: any) => x.id === id);
  const [url, setUrl] = useState<string | null>(null), [busy, setBusy] = useState(false), [nm, setNm] = useState<string | null>(null);
  useEffect(() => { setNm(null); }, [open.doc, sub]);
  const view = useRef<HTMLDivElement>(null), [wide, setWide] = useState(false);
  // The browser's own full screen when it allows it; otherwise the preview fills the whole window (Esc or the button closes it).
  const fullScreen = async () => { try { await view.current!.requestFullscreen(); } catch { setWide(true); } };
  const exitFull = () => { if (document.fullscreenElement) document.exitFullscreen?.(); setWide(false); };
  useEffect(() => { if (!wide) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setWide(false); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [wide]);
  useEffect(() => { setWide(false); }, [id]);
  useEffect(() => {
    let gone = false; setUrl(null);
    if (open.doc && d && state) docUrl(d.id).then((u) => { if (!gone) setUrl(u); }).catch((e) => toast(e.message));
    return () => { gone = true; };
  }, [open.doc, id, d?.id, state?.building.id]);   // eslint-disable-line  (also when the data arrives after the page: a refreshed document page)
  useEffect(() => { if (open.doc && d) markSeen([d.id]); }, [open.doc, d?.id]);   // eslint-disable-line
  if (!state || !d) return <Page name="doc"><div /></Page>;
  const kind = /\.(pdf|txt)$/i.test(d.file) ? 'pdf' : /\.(png|jpe?g|gif|webp)$/i.test(d.file) ? 'img' : 'other';
  const drw = (k: string, v: string) => <div className="row" key={k}><span className="row-main"><span className="row-title">{k}</span></span><span className="row-val">{v}</span></div>;
  const download = () => {
    if (!url || busy) return; setBusy(true);
    const a = document.createElement('a'); a.href = url; a.download = d.file; a.target = '_blank'; a.rel = 'noreferrer'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { setBusy(false); toast('Downloaded'); }, 600);
  };
  const setVis = async (vis: string) => { if (vis === d.vis) return; try { await mutate(() => act.editDoc(d.id, { committeeOnly: vis === 'committee' })); } catch (e: any) { toast(e.message); return; } toast(vis === 'all' ? 'Now visible to everyone' : 'Now only the committee can see it'); };
  return (
    <Page name="doc">
      <PageHead crumbs={[[state.building.name, 'home'], ['Documents', 'docs'], ['Document']]} title={d.name} sub={`${d.type} · ${d.size}`}
        right={<>
          <button className="tbtn tall" type="button" disabled={!url} onClick={fullScreen}>{I.expand}Full screen</button>
          <button className="tbtn primary tall" type="button" disabled={!url || busy} onClick={download}>{I.download}{busy ? 'Downloading…' : 'Download'}</button>
        </>} />
      <div className="doc-layout">
        <div className={'doc-preview' + (wide ? ' expanded' : '')} ref={view}>
          <button className="tbtn tall fs-exit" type="button" onClick={exitFull}>{I.close}Exit full screen</button>
          {!url ? <span className="sub">Loading…</span> : kind === 'pdf' ? <iframe title={d.name} src={url} /> : kind === 'img' ? <img src={url} alt={d.name} /> : <div className="doc-other"><span className="file-ic">{ext(d.file)}</span><span className="sub">No preview for this file type. Download it to open it.</span></div>}
        </div>
        <div className="doc-side">
          <div className="panel">
            <h2 className="panel-h">Details</h2>
            <div className="plain-rows">{drw('Kind', d.type)}{drw('Size', d.size)}{drw('Added', fdate(d.date))}{drw('Added by', addedBy(d))}</div>
          </div>
          <div className="panel doc-who-card">
            <h2 className="panel-h">Who can see it</h2>
            {d.canEdit && role === 'head'
              ? <><div className="mini-seg doc-who" role="group" aria-label="Who can see it">{[['all', 'Everyone'], ['committee', 'Committee only']].map(([v, l]) => <button key={v} type="button" aria-pressed={d.vis === v} onClick={() => setVis(v)}>{l}</button>)}</div><span className="sub">You can change this any time.</span></>
              : <><b className="doc-vis">{d.vis === 'all' ? 'Everyone' : 'Committee only'}</b><span className="sub">Only the person who uploaded it can change this.</span></>}
          </div>
          {d.canEdit && (
            <div className="panel">
              <h2 className="panel-h">Manage</h2>
              {nm === null ? (
                <div className="row-actions"><button className="tbtn" type="button" onClick={() => setNm(d.name)}>Rename</button><button className="tbtn danger-text" type="button" onClick={() => show('confirm', { title: `Delete ${d.name}?`, body: 'The file is removed for everyone. This cannot be undone.', label: 'Delete document', run: async () => { await mutate(() => act.deleteDoc(d.id)); go('docs'); toast('Document deleted'); } })}>Delete</button></div>
              ) : (
                <div className="field"><input autoFocus value={nm} maxLength={30} onChange={(e) => setNm(e.target.value)} onKeyDown={async (e) => { if (e.key === 'Enter' && nm.trim()) { try { await mutate(() => act.editDoc(d.id, { title: nm.trim() })); toast('Renamed'); setNm(null); } catch (x: any) { toast(x.message); } } if (e.key === 'Escape') setNm(null); }} />
                  <div className="row-actions"><button className="tbtn primary" type="button" disabled={!nm.trim()} onClick={async () => { try { await mutate(() => act.editDoc(d.id, { title: nm.trim() })); toast('Renamed'); setNm(null); } catch (x: any) { toast(x.message); } }}>Save</button><button className="tbtn quiet" type="button" onClick={() => setNm(null)}>Cancel</button></div></div>)}
            </div>)}
        </div>
      </div>
    </Page>
  );
}
