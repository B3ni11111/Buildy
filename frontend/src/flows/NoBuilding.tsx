import { useState } from 'react';
import { useApp } from '../store';
import { FlowShell } from './FlowShell';
import { PreferencesForm, ProfileForm } from './AccountSettings';
import { I } from '../components/ui';
import { DemoRolePicker } from '../components/Demo';

// Home for someone who is in no building yet. Nobody joins by themselves: the committee adds people by this id.
// Settings here are just the person's own: profile and preferences.
export default function NoBuilding() {
  const { user, profile, reloadBuildings, startCreate, signOut, toast } = useApp();
  const [copied, setCopied] = useState(false), [busy, setBusy] = useState(false), [view, setView] = useState<'wait' | 'settings'>('wait');
  const copy = async () => {
    try { await navigator.clipboard.writeText(user); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { toast('Copy is not allowed here: select the id and copy it'); }
  };
  const check = async () => { setBusy(true); try { const l = await reloadBuildings(); if (!l.length) toast('Not added yet'); } catch { toast('The server is not answering'); } setBusy(false); };
  const menu = (
    <>
      <button type="button" className="nav-item" aria-current={view === 'wait' ? 'page' : undefined} onClick={() => setView('wait')}><span className="nav-ic">{I.home}</span><span className="nav-label">Waiting to be added</span></button>
      <button type="button" className="nav-item" aria-current={view === 'settings' ? 'page' : undefined} onClick={() => setView('settings')}><span className="nav-ic">{I.settings}</span><span className="nav-label">Settings</span></button>
    </>);
  return (
    <FlowShell heading="Welcome" free menu={menu}
      title={view === 'settings' ? 'Settings' : `Hello, ${profile.name.split(' ')[0] || 'neighbour'}`}
      sub={view === 'settings' ? 'Your profile and your preferences.' : 'You are not in a building yet. Send your id to the person who runs your building, and they will add you.'}
      side={<button className="nav-item" type="button" onClick={signOut}><span className="nav-ic">{I.back}</span><span className="nav-label">Sign out</span></button>}>
      {view === 'settings' ? (
        <>
          <div className="field"><span className="label">Profile</span></div>
          <ProfileForm />
          <div className="field"><span className="label">Preferences</span></div>
          <PreferencesForm />
        </>
      ) : (
        <>
          <div className="field"><span className="label">Your user id</span><div className="idbox" dir="ltr">{user}</div></div>
          <div className="row-actions">
            <button className="tbtn primary tall" type="button" onClick={copy}>{copied ? I.checkSm : I.copy}{copied ? 'Copied' : 'Copy my id'}</button>
            <button className="tbtn tall" type="button" disabled={busy} onClick={check}>{busy ? 'Checking…' : 'Check again'}</button>
          </div>
          <div className="note-card"><b>How it works</b><span className="sub">The committee head or the management company adds you with this id, together with your apartment. Once they have, press Check again and your building appears here. Your id is not a secret, but it is yours: it is the only way to be added.</span></div>
          <div className="note-card"><b>Just looking around?</b><span className="sub">See a demo building: pretend neighbours, pretend money, every feature working. Nothing in it is real, and what visitors add is cleared every 24 hours.</span>
            <DemoRolePicker /></div>
          <div className="note-card"><b>Running a building yourself?</b><span className="sub">Create it in a few steps: its details, the first residents, and how fees are collected. You become its committee head or management company.</span>
            <button className="tbtn tall" type="button" onClick={() => startCreate()}>Create a building</button></div>
        </>)}
    </FlowShell>
  );
}
