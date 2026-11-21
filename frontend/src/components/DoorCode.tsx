import { useEffect, useRef, useState } from 'react';
import { I } from './ui';

// The door code: tap to show for 3 s (a timer ring drains), tap again to copy. The 3 seconds start once, at the reveal:
// copying (once or twice) never restarts them, and when they run out the code is hidden again.
export function DoorCode({ code, big }: { code: string; big?: boolean }) {
  const [phase, setPhase] = useState<'hidden' | 'shown' | 'copied' | 'blocked'>('hidden');
  const [run, setRun] = useState(0);
  const t = useRef<number>(0), live = useRef(false);
  const arm = () => { live.current = true; setRun((n) => n + 1); clearTimeout(t.current); t.current = window.setTimeout(() => { live.current = false; setPhase('hidden'); }, 3000); };
  useEffect(() => () => clearTimeout(t.current), []);
  async function tap() {
    if (phase === 'hidden') { setPhase('shown'); arm(); return; }
    if (phase === 'copied') return;
    let ok = false;   // the timer keeps running: no arm() here
    try { await navigator.clipboard.writeText(code); ok = true; } catch {
      const x = document.createElement('textarea'); x.value = code; x.setAttribute('readonly', ''); x.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(x); x.select(); try { ok = document.execCommand('copy'); } catch { /* blocked */ } x.remove();
    }
    if (live.current) setPhase(ok ? 'copied' : 'blocked');   // the 3 seconds may have run out while copying
  }
  const shown = phase !== 'hidden';
  return (
    <button className={'door-row' + (big ? ' big' : '')} type="button" onClick={tap} aria-label="Door code, tap to show">
      <span className="mini-icon">
        {!shown && I.key}
        {shown && phase !== 'copied' && I.copy}
        {phase === 'copied' && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
        {shown && <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} viewBox="0 0 36 36" aria-hidden="true"><circle key={run} id="timerArc" className="run" cx="18" cy="18" r="16" fill="none" stroke="#00D438" strokeWidth="3" strokeLinecap="round" strokeDasharray="100.53" strokeDashoffset="0" transform="rotate(-90 18 18)" /></svg>}
      </span>
      <span className="row-main"><span className="label">Door code</span><b className="code">{shown ? code : '••••'}</b></span>
      <span className="sub">{phase === 'hidden' ? 'Tap to show' : phase === 'copied' ? 'Code copied' : phase === 'blocked' ? 'Copy not allowed here' : 'Tap again to copy'}</span>
    </button>
  );
}
