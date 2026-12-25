import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store';
import { I } from './ui';
import { act, MAX_FILE_MB } from '../backend';
import { http } from '../api';
import { prepare } from '../files';

// The upload and report flows are full-screen forms that turn into the Rive animations. The animation code
// (legacy/animations.js, taken from the prototype) drives these elements by id, so the markup stays plain and static.

const COIN = '<svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true"><circle cx="81" cy="81" r="56" fill="#DEDCD5"/><circle cx="75" cy="75" r="56" fill="#FFFFFF"/><circle cx="75" cy="75" r="40" fill="#F1F0EC"/><text x="75" y="91" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="44" fill="#4B4E4B">₪</text></svg>';
const COIN_DARK = '<svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true"><circle cx="81" cy="81" r="56" fill="#0A0B0A"/><circle cx="75" cy="75" r="56" fill="#282A28"/><circle cx="75" cy="75" r="40" fill="#1B1D1B"/><text x="75" y="91" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="44" fill="#A2A59F">₪</text></svg>';

export function Toast() {
  const { toastMsg, toastOn } = useApp();
  return <div className={'toast' + (toastOn ? ' show' : '')} role="status" aria-live="polite">{toastMsg}</div>;
}

export function CoinOverlay() {
  const { coin } = useApp();
  const dark = document.documentElement.dataset.theme === 'dark';
  return (
    <div className={'feedback' + (coin ? ' open waiting' : '')} role="status" aria-live="polite">
      <div className="fb-stage"><div className="fb-obj" dangerouslySetInnerHTML={{ __html: dark ? COIN_DARK : COIN }} /><div className="badge" /></div>
      <p className="fb-title">Paying</p><p className="fb-text" />
    </div>
  );
}

export function AnimationOverlay() {
  return (
    <div className="rfb" id="rfb" role="dialog" aria-modal="true" aria-label="Uploading">
      <div className="rfb-stage" id="rfbStage"><canvas id="rfbCanvas" width="780" height="1688" />
        <p className="rfb-live" id="rfbLive" role="status" aria-live="polite" />
        <div className="rfb-cap" id="rfbCap" role="status" aria-live="polite"><b id="rfbTitle" /><span id="rfbText" /></div>
        <div className="rfb-done"><button className="btn btn-white" id="rfbDone">Done</button></div></div>
      <canvas className="rfb-ext" id="rfbExt" aria-hidden="true" />
    </div>
  );
}

const Count = ({ n, max }: { n: number; max: number }) => <span className={'field-count' + (n >= max ? ' full' : '')} aria-hidden="true">{n}/{max}</span>;

export function UploadPage() {
  const { state } = useApp();
  const [name, setName] = useState('House rules 2026');
  const max = state?.limits.docName ?? 30;
  return (
    <div className="up-page" id="upPage" role="dialog" aria-modal="true" aria-labelledby="upTitle">
      <div className="inner">
        <div className="top"><button className="icon-btn" id="upClose" aria-label="Close" type="button">{I.close}</button><span className="eyebrow">{state?.building.name}</span><span style={{ width: 44 }} /></div>
        <h1 id="upTitle">Upload a document</h1>
        <form className="up-card" id="upCard" noValidate onSubmit={(e) => e.preventDefault()}>
          <div className="field"><span className="label">Document name</span><input id="upName" value={name} maxLength={max} autoComplete="off" onChange={(e) => setName(e.target.value)} /><Count n={name.length} max={max} /></div>
          <div className="field" hidden><span className="label">Type</span>
            <div className="places" id="upType"><button type="button" className="place" aria-pressed="true">Rules</button><button type="button" className="place" aria-pressed="false">Contract</button><button type="button" className="place" aria-pressed="false">Receipt</button><button type="button" className="place" aria-pressed="false">Other</button></div></div>
          <div className="field"><span className="label">File</span>
            <div className="file-row"><span className="file-ic">PDF</span><span className="row-main"><span className="row-title" id="upFile">house-rules-2026.pdf</span><span className="row-sub" id="upSize">1.2 MB</span></span><button type="button" className="file-change" id="upChange">Change</button></div></div>
          <div className="field"><span className="label">Who can see it</span>
            <div className="mini-seg" id="upWho" style={{ alignSelf: 'flex-start' }}><button type="button" aria-pressed="true">Everyone</button><button type="button" aria-pressed="false">Committee only</button></div></div>
          <button className="btn btn-green" id="upSend" type="submit">Upload</button>
        </form>
      </div>
    </div>
  );
}

const PLACES = ['Lobby', 'Elevator', 'Stairs', 'Roof', 'Parking', 'Garden', 'My apartment', 'Other'];
export function ReportPage() {
  const { state, save, flags, bid } = useApp();
  const [title, setTitle] = useState(''), [text, setText] = useState(''), [where, setWhere] = useState('Elevator');
  const ta = useRef<HTMLTextAreaElement>(null), card = useRef<HTMLFormElement>(null), form = useRef({ title: '', details: '', where: 'Elevator' });
  const tmax = state?.limits.issueTitle ?? 30, dmax = state?.limits.issueText ?? 200;
  useEffect(() => { const t = ta.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }, [text]);   // the box grows with the text, no inner scroll
  useEffect(() => { const h = () => { setTitle(''); setText(''); }; window.addEventListener('report-reset', h); return () => window.removeEventListener('report-reset', h); }, []);
  useEffect(() => {
    (window as any).__issueAnswer = async () => {
      const w = window as any; w.__issueError = '';
      if (flags.issue === 'fail') return 2;
      try { await save((b) => act.report(b, form.current)); return 1; } catch (e: any) { w.__issueError = e.message || ''; return 2; }
    };   // the server answers (an admin may force a failure)
  }, [save, flags.issue, bid]);
  const send = () => {
    const c = card.current!, from = c.getBoundingClientRect(), look = c.cloneNode(true) as HTMLElement;
    form.current = { title, details: text, where }; c.style.visibility = 'hidden';
    (window as any).playIssueAnimation(from, look, (out: number) => {
      if (out !== 1) { c.style.visibility = ''; document.getElementById('repPage')?.classList.add('open'); return; }   // failed: back to the form with the text kept
      setTitle(''); setText(''); c.style.visibility = ''; (window as any).toast?.('Issue reported'); location.hash = 'issues';
    });
  };
  return (
    <div className="up-page" id="repPage" role="dialog" aria-modal="true" aria-labelledby="repHead">
      <div className="inner">
        <div className="top"><button className="icon-btn" id="repClose" aria-label="Close" type="button">{I.close}</button><span className="eyebrow">{state?.building.name}</span><span style={{ width: 44 }} /></div>
        <h1 id="repHead">Report an issue</h1>
        <form className="up-card" id="repCard" ref={card} noValidate onSubmit={(e) => e.preventDefault()}>
          <div className="field"><span className="label">What happened?</span><input id="repTitle" placeholder="Elevator stuck on floor 2" maxLength={tmax} autoComplete="off" value={title} onChange={(e) => setTitle(e.target.value)} /><Count n={title.length} max={tmax} /></div>
          <div className="field"><span className="label">Where?</span>
            <div className="places" id="places">{PLACES.map((p) => <button key={p} type="button" className="place" aria-pressed={where === p} onClick={() => setWhere(p)}>{p}</button>)}</div></div>
          <div className="field"><span className="label">Details (optional)</span><textarea id="repText" ref={ta} rows={3} maxLength={dmax} placeholder="Anything that helps the committee" value={text} onChange={(e) => setText(e.target.value)} /><Count n={text.length} max={dmax} /></div>
          <button className="btn btn-green" id="repSend" type="button" onClick={send}>Send report</button>
        </form>
      </div>
    </div>
  );
}

// The animation code asks this for the answer: the real server saves the file. A failed upload says why on the animation's last screen.
export function useUploadBridge() {
  const { save, role, flags, toast } = useApp();
  useEffect(() => {
    const w = window as any;
    w.__getView = () => role;
    // Opening a form wakes the server and the database, which sleep when nobody uses them, so sending doesn't wait for that.
    w.__warmServer = () => { http('GET', '/users/me').catch(() => {}); };
    w.__prepareFile = prepare;
    w.__uploadAnswer = async (doc: any, onProgress?: (sent: number) => void) => {
      const f: File | undefined = w.__pickedFile; w.__uploadError = '';
      if (!f) return 3;
      if (flags.upload === 'fail') return 3;
      if (flags.upload === 'heavy' || (await prepare(f)).size > MAX_FILE_MB * 1048576) return 2;
      try { await save((b) => act.upload(b, doc.name, f, !!doc.committeeOnly && role === 'head', onProgress)); return 1; }
      catch (e: any) { w.__uploadError = e.message || ''; return e.status === 413 ? 2 : 3; }
    };
    w.addUploadedDoc = (doc: any) => { toast('Saved to Documents'); };
  }, [save, role, flags.upload, toast]);
}
