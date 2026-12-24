import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../store';
import { act } from '../backend';
import { I, Modal } from './ui';

// The open demo building (for recruiters and the curious) and the "coming soon" state of payments in real buildings.
// A demo building is full of pretend neighbours; what visitors add is cleared every 24 hours.

/** The contact address for "want payments in the app? tell us". Empty = the link is not shown. */
export const CONTACT_EMAIL: string = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || '';

export type DemoRole = 'resident' | 'committee_head';

/** Is the open building a demo one, and when does it clear next. */
export function useDemo() {
  const { buildings, bid } = useApp();
  const demo = buildings.find((b: any) => b.isDemo);
  const here = !!demo && demo.id === bid;
  const hoursLeft = demo?.demoResetAt ? Math.max(1, Math.ceil((new Date(demo.demoResetAt).getTime() + 24 * 3600e3 - Date.now()) / 3600e3)) : null;
  return { demo, here, hoursLeft };
}

/** Joins (or switches role in) the demo building, then opens it. */
export function useJoinDemo() {
  const { reloadBuildings, setBid, go, toast } = useApp();
  const [busy, setBusy] = useState<DemoRole | null>(null);
  const join = async (role: DemoRole) => {
    setBusy(role);
    try {
      const b: any = await act.joinDemo(role);
      await reloadBuildings();
      if (b?.id) setBid(b.id);
      go('home');
      return true;
    } catch (e: any) { toast(e?.message || 'The demo building is not available right now'); return false; }
    finally { setBusy(null); }
  };
  return { join, busy };
}

/** The two ways in: as a resident or as the committee head. */
export function DemoRolePicker({ onDone, current }: { onDone?: () => void; current?: DemoRole }) {
  const { join, busy } = useJoinDemo();
  const pick = async (r: DemoRole) => { if (await join(r)) onDone?.(); };
  const tiles: [DemoRole, string, string, ReactNode][] = [
    ['resident', 'As a resident', 'See your fee, pay it (pretend money), report an issue, read the documents.', I.home],
    ['committee_head', 'As the committee head', 'Run the building: collect fees, follow up on issues, manage the people.', I.people],
  ];
  return (
    <div className="tiles demo-roles">
      {tiles.map(([r, title, sub, icon]) => (
        <button key={r} className={'tile' + (current === r ? ' on' : '')} type="button" disabled={!!busy || current === r} onClick={() => pick(r)}>
          <span className="ic">{icon}</span><b>{busy === r ? 'Opening…' : title}</b><span>{current === r ? 'This is how you see it now.' : sub}</span>
        </button>))}
    </div>
  );
}

/** The rail button for someone who is not in the demo building yet (once in, it is a rail square of its own). */
export function DemoRailButton() {
  const { show, user } = useApp();
  const { demo } = useDemo();
  const [exists, setExists] = useState(false);
  // Asked once signed in (the rail is drawn behind the sign-in screen too).
  useEffect(() => { if (!user) return; act.demoInfo().then((d) => setExists(!!d)).catch(() => setExists(false)); }, [user]);
  if (demo || !exists) return null;
  return <button className="rail-b demo" type="button" aria-label="See a demo building" title="See a demo building" onClick={() => show('demojoin')}>Demo</button>;
}

export function DemoJoinModal() {
  const { hide } = useApp();
  return (
    <Modal name="demojoin" labelledBy="djTitle">
      <h2 id="djTitle">See a demo building</h2>
      <span className="sub">A pretend building with pretend neighbours, so you can see how Buildy works without a building of your own. Nothing in it is real. What visitors add is cleared every 24 hours.</span>
      <DemoRolePicker onDone={() => hide('demojoin')} />
    </Modal>
  );
}

/** "What is this?" in the demo building: hard to miss, says again that nothing here is real. */
export function DemoInfoModal() {
  const { hide, role, show, leaveBuilding, toast } = useApp();
  const { hoursLeft } = useDemo();
  return (
    <Modal name="demoinfo" labelledBy="diTitle">
      <h2 id="diTitle">This is a demo building</h2>
      <div className="demo-facts">
        <p><b>Nothing here is real.</b> The neighbours, issues, documents and payments are made up to show a building that is in use.</p>
        <p><b>Try anything.</b> Pay a fee, report an issue, upload a document, mark apartments paid. No real money moves.</p>
        <p><b>It clears itself.</b> {`What visitors add or change is wiped every 24 hours${hoursLeft ? ` (next time in about ${hoursLeft} h)` : ''}, and the pretend content comes back.`}</p>
        <p><b>Other visitors see what you add</b> until then, so keep it friendly.</p>
      </div>
      <span className="label">Switch how you see it</span>
      <DemoRolePicker current={role === 'head' ? 'committee_head' : 'resident'} onDone={() => hide('demoinfo')} />
      <div className="row-actions spread">
        <button className="tbtn tall quiet" type="button" onClick={() => { hide('demoinfo'); show('confirm', { title: 'Leave the demo building?', body: 'You can come back any time from the Demo button in the buildings bar.', label: 'Leave', run: async () => { await leaveBuilding(); toast('You left the demo building'); } }); }}>Leave the demo</button>
        <button className="tbtn primary tall" type="button" onClick={() => hide('demoinfo')}>Got it</button>
      </div>
    </Modal>
  );
}

/** A floating island over the building's pages while in the demo building (not in settings or full-screen flows). */
export function DemoIsland() {
  const { sec, show } = useApp();
  const { here } = useDemo();
  if (!here || sec === 'settings' || sec === 'admin') return null;
  return (
    <div className="demo-island" role="status">
      <span className="demo-dot" aria-hidden="true" />
      <span className="demo-island-t"><b>Demo building</b><span>Pretend neighbours · nothing here is real</span></span>
      <button className="demo-island-btn" type="button" onClick={() => show('demoinfo')}>{I.help}<span>What is this?</span></button>
    </div>
  );
}

/**
 * Payments in a real building: the controls stay where they are, greyed out and off, with a note on top.
 * In the demo building everything works, so this shows its children as they are.
 */
export function ComingSoon({ children, compact }: { children: ReactNode; compact?: boolean }) {
  const { here } = useDemo();
  const { state } = useApp();
  if (here || !state) return <>{children}</>;
  return (
    <div className={'soon' + (compact ? ' compact' : '')}>
      <div className="soon-dim" inert aria-hidden="true">{children}</div>
      <div className="soon-layer">
        <div className="soon-card">
          <span className="soon-tag">Coming soon</span>
          {compact ? <b>Payments in the app</b> : <>
            <b>Payments in the app are a feature for later</b>
            <span>Buildy is a very small project for now. Until payments arrive, collect fees the way you do today (bank transfer, Bit, cash).</span>
            {CONTACT_EMAIL && <span>{'Would your building use it? '}<a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Payments in Buildy')}`}>Tell us</a>{', we would be glad to hear.'}</span>}
          </>}
        </div>
      </div>
    </div>
  );
}
