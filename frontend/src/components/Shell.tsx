import { useState, type ReactElement } from 'react';
import { useApp } from '../store';
import { I, Modal, Page } from './ui';
import { openReport } from '../pages/Issues';
import { SettingsNav } from './Settings';
import { DoorCode } from './DoorCode';
import { DemoRailButton } from './Demo';

export const initials = (name: string) => name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const stripLabel = (name: string) => { const m = name.match(/^(\w)\w*\s+(\d+)/); return m ? m[1] + m[2] : name.slice(0, 3); };

// The far-left rail: Buildy's house, then one square per building (the chosen one is green).
export function BuildingStrip() {
  const { buildings, bid, setBid, go, startCreate, section, sec } = useApp();
  return (
    <aside className="rail" aria-label="Buildings">
      <button className="rail-logo" type="button" aria-label="Home" onClick={() => go('home')}>{I.home}</button>
      <div className="rail-list">
        {buildings.map((b) => (
          <button key={b.id} className={'rail-b' + (b.isDemo ? ' demo' : '') + (b.id === bid ? ' on' : '')} type="button" title={b.name + ' · ' + b.address} aria-label={b.name} aria-current={b.id === bid ? 'true' : undefined} onClick={() => setBid(b.id)}>{b.isDemo ? 'Demo' : stripLabel(b.name)}</button>))}
        <DemoRailButton />
        <button className="rail-b add" type="button" aria-label="Add a building" title="Add a building" onClick={() => startCreate()}>{I.plus}</button>
      </div>
      <div className="rail-tools">
        <button className="rail-tool" type="button" aria-label="Building info" aria-current={section === 'building' ? 'page' : undefined} onClick={() => go('building')}>{I.building}</button>
        <button className="rail-tool" type="button" aria-label="Settings" aria-current={sec === 'settings' ? 'page' : undefined} onClick={() => go('settings/profile')}>{I.settings}</button>
      </div>
    </aside>
  );
}

// The menu: the four places, what to do (report or upload), then things about this building, then you.
export function SideNav() {
  const { sec, section, go, show, state, role, setRole, isAdmin } = useApp();
  const items: [string, string, ReactElement][] = [['home', 'Home', I.home], ['money', 'Money', I.money], ['people', role === 'head' ? 'People' : 'My apartment', I.people], ['issues', 'Issues', I.issues], ['docs', 'Documents', I.docs]];
  const open = state ? state.issues.filter((i: any) => i.st === 'open' || i.st === 'progress').length : 0;
  return (
    <nav className="sidenav" aria-label="Main">
      <div className="wordmark">buildy</div>
      <div className="nav-list">
        {items.map(([k, label, icon]) => (
          <button key={k} className="nav-item" type="button" data-nav={k} aria-current={sec === k ? 'page' : undefined} onClick={() => go(k)}>
            <span className="nav-ic">{icon}</span><span className="nav-label">{label}</span>
            {k === 'issues' && open > 0 && <span className="nav-badge">{open}</span>}
          </button>))}
        <button className="nav-item nav-cta" type="button" onClick={() => show('action')}><span className="nav-ic">{I.plus}</span><span className="nav-label">Report or upload</span></button>
      </div>
      <div className="nav-sec" id="navBuilding">
        <span className="nav-label-s">This building</span>
        <div className="nav-list">
          <button className="nav-item" type="button" onClick={() => show('door')}><span className="nav-ic">{I.key}</span><span className="nav-label">Door code</span></button>
          <button className="nav-item" type="button" aria-current={section === 'building' ? 'page' : undefined} onClick={() => go('building')}><span className="nav-ic">{I.building}</span><span className="nav-label">Building info</span></button>
        </div>
      </div>
      <div className="nav-grow" />
      {isAdmin && <div className="viewas" role="group" aria-label="View as">
        <span className="label">View as</span>
        <div className="mini-seg">{([['head', 'Committee'], ['resident', 'Resident']] as const).map(([k, l]) => <button key={k} aria-pressed={role === k} onClick={() => setRole(k)}>{l}</button>)}</div>
      </div>}
      <div className="nav-list nav-foot">
        <button className="nav-item" type="button" aria-current={sec === 'settings' ? 'page' : undefined} onClick={() => go('settings/profile')}><span className="nav-ic">{I.settings}</span><span className="nav-label">Settings</span></button>
        <button className="nav-item" type="button" id="openTour"><span className="nav-ic">{I.help}</span><span className="nav-label">Show me around</span></button>
      </div>
    </nav>
  );
}

// The member list on the right: the committee first, then the floors. Everyone may see who lives here (never who paid).
export function Residents({ inPage }: { inPage?: boolean }) {
  const { state, role, show } = useApp();
  const [q, setQ] = useState('');
  if (!state) return <aside className="members" />;
  const people: any[] = state.people.filter((p: any) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.apts.some((a: any) => String(a.number) === q));
  const committee = people.filter((p) => p.role);
  const groupOf = (p: any) => (p.floor != null ? p.floor : p.apts.length ? 'x' : 'n');   // a floor, 'x' = has an apartment but no floor yet, 'n' = no apartment
  const floors = [...new Set(people.filter((p) => !p.role).map(groupOf))].sort((a: any, b: any) => (typeof a === 'number' ? (typeof b === 'number' ? a - b : -1) : typeof b === 'number' ? 1 : String(a).localeCompare(String(b))));
  const Row = ({ p }: { p: any }) => (
    <button className="member" type="button" onClick={() => { if (role === 'head') show('member', { id: p.id }); }}>
      <span className="avatar">{initials(p.name)}</span>
      <span className="row-main"><span className="row-title">{p.name}</span><span className="row-sub">{[p.apt ? `Apt ${p.apt}` : '', p.role === 'head' ? 'Committee head' : p.role === 'mgmt' ? 'Management company' : p.type].filter(Boolean).join(' · ')}</span></span>
      {p.you ? <span className="tag">You</span> : p.role === 'head' ? <span className="tag green">Head</span> : null}
    </button>);
  return (
    <aside className={'members' + (inPage ? ' in-page' : '')} aria-label="Residents">
      <div className="members-head"><b>Residents</b><span className="sub">{`${state.aptCount} apartments`}</span></div>
      <label className="search">{I.search}<input placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="members-body">
      {committee.length > 0 && <><div className="group-title">Committee</div>{committee.map((p) => <Row key={p.i} p={p} />)}</>}
      {floors.map((f: any) => <div key={String(f)}><div className="group-title">{f === 'n' ? 'No apartment yet' : f === 'x' ? 'Floor not set' : `Floor ${f}`}</div>{people.filter((p) => groupOf(p) === f && !p.role).map((p) => <Row key={p.i} p={p} />)}</div>)}
      {!people.length && <div className="group-title">No one matches</div>}
      </div>
    </aside>
  );
}

// The right column follows the page: the residents of the building, or the list of settings sections while in Settings.
export function RightColumn() { const { sec } = useApp(); return sec === 'settings' ? <SettingsNav /> : <Residents />; }

// Narrow windows have no right column: the residents get a page of their own (from Building info).
export function ResidentsPage() {
  const { state } = useApp();
  return <Page name="people"><div className="phead"><nav className="crumbs"><span>{state?.building.name}</span><span className="crumb-sep">/</span><span className="crumb-now">Residents</span></nav><div className="phead-row"><div className="phead-text"><h1>Residents</h1></div></div></div><Residents inPage /></Page>;
}

export function ActionModal() {
  const { hide } = useApp();
  return (
    <Modal name="action" labelledBy="actTitle">
      <h2 id="actTitle">What's up?</h2>
      <div className="tiles">
        <button className="tile" type="button" onClick={() => { hide('action'); openReport(); }}><span className="ic">{I.issues}</span><b>Report an issue</b><span>Something broken or missing? Tell the committee.</span></button>
        <button className="tile" type="button" onClick={() => { hide('action'); (window as any).startUploadAnimation(); }}><span className="ic">{I.docs}</span><b>Upload a document</b><span>Rules, contracts, receipts.</span></button>
      </div>
    </Modal>
  );
}

// "Door code" in the menu: a small dialog, since it is something you need for a few seconds at the door.
export function DoorModal() {
  const { state } = useApp();
  return (
    <Modal name="door" labelledBy="doorTitle">
      <h2 id="doorTitle">Door code</h2>
      <span className="sub">{state ? `The entrance of ${state.building.name}` : ''}</span>
      {state && <DoorCode code={state.building.doorCode} big />}
    </Modal>
  );
}
