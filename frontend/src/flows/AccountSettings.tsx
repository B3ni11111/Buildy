import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { AvatarPicker } from './Onboarding';

// Your profile (name, phone, picture) and your preferences (language, look): the same forms in Settings and on the
// "no building yet" screen, where they are the only settings there are.
export function ProfileForm() {
  const { user, profile, saveProfile, toast } = useApp();
  const [pf, setPf] = useState({ name: profile.name, phone: profile.phone, picture: profile.picture }), [busy, setBusy] = useState(false);
  useEffect(() => { setPf({ name: profile.name, phone: profile.phone, picture: profile.picture }); }, [profile.name, profile.phone, profile.picture]);
  const dirty = pf.name !== profile.name || pf.phone !== profile.phone || pf.picture !== profile.picture;
  return (
    <div className="profile-edit">
      <AvatarPicker name={pf.name} picture={pf.picture} onChange={(p) => setPf((x) => ({ ...x, picture: p }))} size={96} />
      <div className="field"><span className="label">Full name</span><input value={pf.name} maxLength={40} onChange={(e) => setPf((x) => ({ ...x, name: e.target.value }))} /></div>
      <div className="field"><span className="label">Phone number</span><input inputMode="tel" dir="ltr" value={pf.phone} maxLength={20} placeholder="Only building management sees it" onChange={(e) => setPf((x) => ({ ...x, phone: e.target.value }))} /></div>
      <div className="row-actions"><button className="tbtn primary tall" type="button" disabled={!dirty || !pf.name.trim() || busy} onClick={async () => { setBusy(true); await saveProfile({ name: pf.name.trim(), phone: pf.phone.trim(), picture: pf.picture }); setBusy(false); toast('Profile saved'); }}>{busy ? 'Saving…' : 'Save'}</button></div>
      <div className="field"><span className="label">Your user id</span><div className="idbox" dir="ltr">{user}</div></div>
    </div>
  );
}

// Language and appearance. The language buttons are driven by the Hebrew translator through #langSeg, which lives in Settings (always in the markup).
export function PreferencesForm() {
  const [lang, setLang] = useState(() => (document.documentElement.lang === 'he' ? 'he' : 'en')), [look, setLook] = useState<string>((window as any).__themePref || 'auto');
  return (
    <div className="profile-edit">
      <div className="field"><span className="label">Language</span>
        <div className="mini-seg wideseg" role="group" aria-label="Language">{[['en', 'English'], ['he', 'עברית']].map(([c, l]) => <button key={c} type="button" data-no-tr aria-pressed={lang === c} onClick={() => { setLang(c); (document.querySelector(`#langSeg [data-lang="${c}"]`) as HTMLElement | null)?.click(); }}>{l}</button>)}</div></div>
      <div className="field"><span className="label">Appearance</span>
        <div className="mini-seg wideseg" role="group" aria-label="Appearance">{[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(([v, l]) => <button key={v} type="button" aria-pressed={look === v} onClick={() => { setLook(v); (window as any).setThemePref?.(v); }}>{l}</button>)}</div></div>
    </div>
  );
}
