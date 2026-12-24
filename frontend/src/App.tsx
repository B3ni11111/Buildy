import { useEffect } from 'react';
import { AppProvider, useApp } from './store';
import Home from './pages/Home';
import Money from './pages/Money';
import Issues, { IssuePage, IssueStatusModal } from './pages/Issues';
import Documents, { DocPage } from './pages/Documents';
import Building from './pages/Building';
import People, { AddResidentsModal, MemberModal } from './pages/People';
import Admin from './pages/Admin';
import { ActionModal, BuildingStrip, DoorModal, ResidentsPage, RightColumn, SideNav } from './components/Shell';
import { SettingsPage } from './components/Settings';
import { BuildingEditModal, ConfirmModal } from './components/Dialogs';
import { AnimationOverlay, CoinOverlay, ReportPage, Toast, UploadPage, useUploadBridge } from './components/Flows';
import { PartDialog, PayDialog, TxDialog } from './components/MoneyPages';
import Flows from './flows/Flows';
import { DemoInfoModal, DemoIsland, DemoJoinModal } from './components/Demo';

// The first slide spotlights Home things, so the tour overlay lives at the top level (the tour script drives it by id).
function TourMarkup() {
  return (
    <div className="tour" id="tour" role="dialog" aria-modal="true" aria-labelledby="tourTitle" hidden>
      <div className="tour-spot" id="tourSpot" />
      <div className="tour-card" id="tourCard">
        <button className="tour-skip" id="tourSkip" type="button">Skip</button>
        <h3 id="tourTitle" /><p id="tourText" />
        <div className="tour-foot"><div className="tour-dots" id="tourDots" aria-hidden="true" />
          <div className="tour-btns"><button className="tour-btn ghost" id="tourBack" type="button">Back</button><button className="tour-btn go" id="tourNext" type="button">Next</button></div></div>
      </div>
    </div>
  );
}

const DIALOGS = ['demojoin', 'demoinfo', 'tx', 'part', 'pay', 'door', 'action', 'member', 'addres', 'bedit', 'confirm', 'istatus'];   // top first (Escape closes the top one)
const SECTIONS = ['home', 'money', 'issues', 'docs', 'people', 'settings', 'residents', 'building', 'admin'];

function Shell() {
  const { section, sec, open, hide, go, role } = useApp();
  useUploadBridge();
  // Tapping the 3D building opens Building info; the tour goes back to Home before it starts.
  useEffect(() => { (window as any).openBuildingInfo = () => go('building'); (window as any).showTab = (s: string) => go(s); }, [go]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.getElementById('rfb')?.classList.contains('open')) return;
      const up = ['upPage', 'repPage'].map((id) => document.getElementById(id)).find((el) => el?.classList.contains('open')); if (up) { document.getElementById(up.id === 'upPage' ? 'upClose' : 'repClose')?.click(); return; }
      for (const d of DIALOGS) if (open[d]) { hide(d); return; }
    };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, [open, hide]);
  // The prototype's own scripts (3D building, animations, tour, Hebrew) attach to the markup above once it exists.
  useEffect(() => {
    (async () => {
      const THREE = await import('three'); (window as any).THREE = THREE;
      const rive: any = await import('@rive-app/canvas'); rive.RuntimeLoader?.setWasmUrl?.('/rive.wasm'); (window as any).rive = rive;
      await import('./legacy/scene.js'); (window as any).__setFloors?.((window as any).__floorsWanted ?? 3); await import('./legacy/animations.js'); await import('./legacy/tour.js'); await import('./legacy/translator.js');
    })().catch((e) => console.error('legacy scripts', e));
  }, []);
  const top = SECTIONS.includes(sec) ? sec : 'home';
  // Each section's own page stays mounted (hidden) so it keeps its place; a page inside a section (an issue, a document) replaces it.
  // Money's tabs and the My uploads tab of Documents are part of their sections.
  const at = { home: section === 'home' || !SECTIONS.includes(sec), money: sec === 'money', issues: section === 'issues', docs: section === 'docs' || section === 'docs/mine', people: sec === 'people', admin: sec === 'admin', settings: sec === 'settings', building: sec === 'building' };
  return (
    <>
      <div className={'shell role-' + role}>
        <BuildingStrip /><SideNav />
        <main className="main"><div className={'app app-' + top + (open.doc ? ' app-wide' : '')}>
          <div hidden={!at.home}><Home /></div>
          <div hidden={!at.money}><Money /></div>
          <div hidden={!at.issues}><Issues /></div>
          <div hidden={!at.docs}><Documents /></div>
          <div hidden={!at.people}><People /></div>
          <div hidden={!at.admin}><Admin /></div>
          <div hidden={!at.settings}><SettingsPage /></div>
          <div hidden={!at.building}><Building /></div>
          <DocPage /><IssuePage /><ResidentsPage />
        </div></main>
        <RightColumn />
        <DemoIsland />
      </div>
      <PayDialog /><PartDialog /><TxDialog /><DoorModal /><ActionModal /><MemberModal /><AddResidentsModal /><BuildingEditModal /><ConfirmModal /><IssueStatusModal /><DemoJoinModal /><DemoInfoModal />
      <UploadPage /><ReportPage /><AnimationOverlay /><CoinOverlay /><Toast /><TourMarkup />
      <Flows />
    </>
  );
}

export default function App() { return <AppProvider><Shell /></AppProvider>; }
