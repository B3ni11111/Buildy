import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../store';
import { I, PageHead } from './ui';
import { ProfileForm } from '../flows/AccountSettings';

// Settings is a page of its own. Its sections are listed in the right column (where the residents usually are);
// on narrow windows, where that column is hidden, the same list shows as pills at the top.
export const SETTINGS: { group: string; items: [string, string][] }[] = [
  { group: 'Account', items: [['profile', 'Profile'], ['preferences', 'Preferences'], ['notifications', 'Notifications']] },
  { group: 'Help', items: [['help', 'Help & about']] },
  { group: 'Prototype', items: [['demo', 'Demo answers'], ['scene', '3D building']] },
];
// The prototype group (demo answers, 3D building) is for the admin only
const visible = (admin: boolean) => SETTINGS.filter((g) => admin || g.group !== 'Prototype');
function useSettingsPage() { const { sec, sub, isAdmin } = useApp(); return sec === 'settings' && visible(isAdmin).some((g) => g.items.some((x) => x[0] === sub)) ? sub : 'profile'; }

export function SettingsNav() {
  const { go, isAdmin } = useApp();
  const page = useSettingsPage();
  return (
    <aside className="side-col" aria-label="Settings">
      {visible(isAdmin).map((g) => (
        <nav className="side-card" key={g.group} aria-label={g.group}>
          <span className="side-title">{g.group}</span>
          {g.items.map(([k, l]) => <button key={k} className="side-link" type="button" aria-current={page === k ? 'page' : undefined} onClick={() => go('settings/' + k)}>{l}</button>)}
        </nav>))}
    </aside>
  );
}

const Row = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => (
  <div className="row"><span className="row-main"><span className="row-title">{title}</span>{sub ? <span className="row-sub">{sub}</span> : null}</span>{children}</div>
);
const Val = ({ title, v }: { title: string; v?: ReactNode }) => <Row title={title}><span className="row-val">{v}</span></Row>;
// Every section stays mounted (a component made inside render would be remounted each time and lose the legacy listeners)
const Sec = ({ k, page, title, sub, children }: { k: string; page: string; title: string; sub: string; children: ReactNode }) => {
  const { state } = useApp();
  return <div className="settings-sec" hidden={page !== k}><PageHead compact crumbs={[[state?.building.name ?? '', 'home'], ['Settings', 'settings/profile'], [title]]} title={title} sub={sub} />{children}</div>;
};
const ls = (k: string, d: boolean) => { try { const v = localStorage.getItem(k); return v == null ? d : v === '1'; } catch { return d; } };

function Switch({ id, label }: { id: string; label: string }) {
  const [on, setOn] = useState(() => ls('buildy-notify-' + id, true));
  return <button className="switch" type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => { setOn(!on); try { localStorage.setItem('buildy-notify-' + id, on ? '0' : '1'); } catch { /* private mode */ } }} />;
}

// The language, appearance and 3D controls are driven by the prototype's scripts (legacy/*) through their ids, so every
// settings page stays in the markup all the time and only the chosen one is shown.
export function SettingsPage() {
  const { state, role, flags, setFlag, toast, go, isAdmin, saveProfile, signOut, leaveBuilding, deleteAccount, show } = useApp();
  const page = useSettingsPage();
  const [theme, setTheme] = useState((window as any).__themePref || 'auto');
  const head = role === 'head';
  const me = state?.people.find((p: any) => p.you), myApts: any[] = state?.myApts ?? [];
  const seg = (key: keyof typeof flags, opts: [string, string][]) => <div className="mini-seg">{opts.map(([v, l]) => <button key={v} aria-pressed={flags[key] === v} onClick={() => setFlag(key, v)}>{l}</button>)}</div>;
  return (
    <section className="view settings-view">
      <div className="settings-pills" role="group" aria-label="Settings">
        {visible(isAdmin).flatMap((g) => g.items).map(([k, l]) => <button key={k} className="pill-btn" type="button" aria-current={page === k ? 'page' : undefined} onClick={() => go('settings/' + k)}>{l}</button>)}
      </div>

      <Sec page={page} k="profile" title="Profile" sub="How the building knows you.">
        <div className="group"><ProfileForm /></div>
        <div className="group">
          <Val title="Apartment" v={myApts.length ? myApts.map((a) => `Apt ${a.number}${a.floor != null ? ` · Floor ${a.floor}` : ''}`).join(', ') : 'None yet'} />
          <Val title="Lives here as" v={me?.type || '—'} />
          <Val title="In the building" v={me?.role === 'head' ? 'Committee head' : me?.role === 'mgmt' ? 'Management company' : head ? 'Admin' : 'Resident'} />
        </div>
        <div className="group-title">Account</div>
        <div className="group">
          <button className="row" type="button" onClick={signOut}><span className="row-main"><span className="row-title">Sign out</span><span className="row-sub">You can sign in again with your account</span></span>{I.chev}</button>
          {state && <button className="row" type="button" onClick={() => show('confirm', { title: `Leave ${state.building.name}?`, body: 'Your apartment and its payment history leave the building. The committee can add you again.', label: 'Leave building', type: 'leave', run: async () => { await leaveBuilding(); toast('You left the building'); } })}><span className="row-main"><span className="row-title">Leave this building</span><span className="row-sub">{`Your apartment is removed from ${state.building.name}`}</span></span>{I.chev}</button>}
          {<button className="row" type="button" onClick={() => show('confirm', { title: 'Delete your account?', body: 'You leave every building and your profile is deleted. This cannot be undone.', label: 'Delete account', type: 'delete', run: async () => { await deleteAccount(); } })}><span className="row-main"><span className="row-title danger-title">Delete my account</span><span className="row-sub">Removes you from every building and deletes your profile</span></span>{I.chev}</button>}
        </div>
      </Sec>

      <Sec page={page} k="preferences" title="Preferences" sub="Only on this computer.">
        <div className="group">
          <Row title="Language"><div className="mini-seg" id="langSeg" role="group" aria-label="Language"><button data-lang="en" aria-pressed="true" data-no-tr>English</button><button data-lang="he" aria-pressed="false" data-no-tr>עברית</button></div></Row>
          <Row title="Appearance" sub="Auto follows your computer">
            <div className="mini-seg" role="group" aria-label="Appearance">{['light', 'dark', 'auto'].map((v) => <button key={v} aria-pressed={theme === v} onClick={() => { (window as any).setThemePref(v); setTheme(v); }}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
          </Row>
        </div>
      </Sec>

      <Sec page={page} k="notifications" title="Notifications" sub="Nothing is sent outside the app yet. Payment reminders show up on Home.">
        <div className="group-title">Tell me when</div>
        <div className="group">
          {head
            ? <Row title="An apartment pays" sub="One message a day with everyone who paid"><Switch id="paid" label="An apartment pays" /></Row>
            : <Row title="My monthly fee is due" sub="On the first day of the month"><Switch id="due" label="My monthly fee is due" /></Row>}
          {head
            ? <Row title="Someone reports an issue"><Switch id="issue" label="Someone reports an issue" /></Row>
            : <Row title="An issue I reported changes" sub="A reply from the committee, or a new status"><Switch id="issue" label="An issue I reported changes" /></Row>}
          <Row title="A document is shared with me"><Switch id="doc" label="A document is shared with me" /></Row>
        </div>
      </Sec>

      <Sec page={page} k="help" title="Help & about" sub="Questions, ideas, and the small print.">
        <div className="group">
          <button className="row" type="button" onClick={() => (document.getElementById('openTour') as HTMLElement | null)?.click()}><span className="row-main"><span className="row-title">Show me around</span><span className="row-sub">A short tour of the app</span></span>{I.chev}</button>
          {<button className="row" type="button" onClick={() => saveProfile({ onboarded: false })}><span className="row-main"><span className="row-title">Replay the welcome steps</span><span className="row-sub">Language, name, appearance and picture again</span></span>{I.chev}</button>}
          {isAdmin && <button className="row" type="button" onClick={() => go('admin')}><span className="row-main"><span className="row-title">Admin console</span><span className="row-sub">Every building in Buildy</span></span>{I.chev}</button>}
        </div>
        <div className="group-title">Terms and privacy</div>
        <div className="group legal">
          <p><b>Your data.</b> Buildy keeps the details you give it (your name, phone number, apartment and the building's documents and issues) only to run your building. Building management sees your phone number; neighbours see your name and apartment.</p>
          <p><b>Your choices.</b> You can edit your profile, leave a building or delete your account at any time in Settings.</p>
          <p className="sub">This is a prototype: nothing here is a real agreement yet.</p>
        </div>
        <div className="group"><Val title="Version" v="Web prototype" /></div>
      </Sec>

      <Sec page={page} k="demo" title="Demo answers" sub="Force a failed answer on the screens that show one. Real means the server answers. Switch between committee and resident with View as in the menu.">
        <div className="group">
          <Row title="Payment result" sub="What the Pay button gets">{seg('pay', [['ok', 'Real'], ['fail', 'Fail']])}</Row>
          <Row title="Upload result" sub="What the upload animation ends with">{seg('upload', [['ok', 'Real'], ['heavy', 'Heavy'], ['fail', 'Fail']])}</Row>
          <Row title="Issue report result" sub="What the report animation ends with">{seg('issue', [['ok', 'Real'], ['fail', 'Fail']])}</Row>
        </div>
      </Sec>

      <Sec page={page} k="scene" title="3D building" sub="The model on Home.">
        <div className="group">
          <Row title="Time of day" sub="Night hours come from the server later">
            <div className="mini-seg" id="todSeg" role="group" aria-label="Time of day"><button data-tod="auto" aria-pressed="false">Auto</button><button data-tod="day" aria-pressed="true">Day</button><button data-tod="night" aria-pressed="false">Night</button></div>
          </Row>
          <Row title="Turn speed"><div className="mini-seg" role="group" aria-label="Turn speed"><button data-sec="30" aria-pressed="false">30s</button><button data-sec="60" aria-pressed="true">60s</button><button data-sec="90" aria-pressed="false">90s</button></div></Row>
          <Row title="Building turning"><button className="mini-seg play-btn" id="play">Pause</button></Row>
        </div>
      </Sec>
    </section>
  );
}
