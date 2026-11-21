import { useState } from 'react';
import { useApp } from '../store';
import { CheckDone, FlowShell, StepButtons } from './FlowShell';
import { initials } from '../components/Shell';

const STEPS = [{ id: 'language', label: 'Language' }, { id: 'name', label: 'Your name' }, { id: 'look', label: 'Appearance' }, { id: 'phone', label: 'Phone' }, { id: 'picture', label: 'Picture' }];
// Only English and Hebrew are translated on the web so far; the others are listed so people know they are coming.
const LANGS: { code: string; native: string; label: string; soon?: boolean }[] = [
  { code: 'en', native: 'English', label: 'English' }, { code: 'he', native: 'עברית', label: 'Hebrew' },
  { code: 'ar', native: 'العربية', label: 'Arabic', soon: true }, { code: 'ru', native: 'Русский', label: 'Russian', soon: true },
  { code: 'fr', native: 'Français', label: 'French', soon: true }, { code: 'es', native: 'Español', label: 'Spanish', soon: true },
];
const LOOKS = [['light', 'Light', 'Bright, for the day'], ['dark', 'Dark', 'Easy on the eyes at night'], ['auto', 'Like my device', 'Follows your computer or phone']] as const;

// Turns a picked image into a small square data URL (the demo keeps it in this browser).
export function squareImage(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d')!;
      const s = Math.min(img.width, img.height); x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a picture')); };
    img.src = url;
  });
}
export function AvatarPicker({ name, picture, onChange, size = 120 }: { name: string; picture: string; onChange: (p: string) => void; size?: number }) {
  const [err, setErr] = useState('');
  return (
    <div className="avatar-pick">
      <span className="avatar-big" style={{ width: size, height: size, fontSize: size / 3 }}>{picture ? <img src={picture} alt="" /> : initials(name || 'You')}</span>
      <div className="avatar-actions">
        <label className="tbtn tall">Upload a picture<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { setErr(''); onChange(await squareImage(f)); } catch (x: any) { setErr(x.message); } }} /></label>
        {picture && <button className="tbtn tall quiet" type="button" onClick={() => onChange('')}>Remove</button>}
      </div>
      {err && <span className="form-err">{err}</span>}
    </div>
  );
}

// Profile and preferences only; nothing about a building (the committee adds you by the id you will see next).
export default function Onboarding() {
  const { profile, saveProfile, user } = useApp();
  const [step, setStep] = useState('language');
  const [lang, setLang] = useState(profile.language || 'en'), [name, setName] = useState(profile.name), [look, setLook] = useState<string>((window as any).__themePref || 'auto');
  const [phone, setPhone] = useState(profile.phone), [picture, setPicture] = useState(profile.picture), [done, setDone] = useState(false);
  const idx = STEPS.findIndex((s) => s.id === step), next = () => setStep(STEPS[idx + 1].id), back = () => setStep(STEPS[idx - 1].id);
  const first = name.trim().split(' ')[0];
  const pickLang = (code: string) => { setLang(code); (document.querySelector(`#langSeg [data-lang="${code}"]`) as HTMLElement | null)?.click(); };
  const pickLook = (v: string) => { setLook(v); (window as any).setThemePref?.(v); };
  const finish = () => saveProfile({ name: name.trim(), phone: phone.trim(), language: lang, picture, onboarded: true });

  if (done) return <FlowShell solo heading="Welcome" title="" children={<CheckDone title={`Welcome, ${first}`} sub="You are all set." onDone={finish} />} />;
  const T: Record<string, [string, string]> = {
    language: ['Choose your language', 'You can change it any time in Settings.'], name: ['What should we call you?', 'Your neighbours and the committee will see this name.'],
    look: ['Pick how Buildy looks', 'Applied right away. You can change it later.'], phone: ['Your phone number', 'Optional. Only building management can see it, to reach you when needed.'],
    picture: ['Add a picture', 'Optional. Neighbours will see it next to your name. Without one, your initials are used.'],
  };
  return (
    <FlowShell heading="Welcome" steps={STEPS} current={step} onStep={setStep} title={T[step][0]} sub={T[step][1]}
      foot={step === 'language' ? <><span /><StepButtons onNext={next} disabled={!lang} /></>
        : step === 'name' ? <StepButtons onBack={back} onNext={next} disabled={!name.trim()} />
        : step === 'look' ? <StepButtons onBack={back} onNext={next} />
        : step === 'phone' ? <StepButtons onBack={back} onNext={next} onSkip={() => { setPhone(''); next(); }} />
        : <StepButtons onBack={back} onNext={() => setDone(true)} onSkip={() => { setPicture(''); setDone(true); }} nextLabel="Finish" disabled={!name.trim()} />}
      side={<span className="sub flow-id" title="Your id in the demo">{user.slice(0, 8)}…</span>}>
      {step === 'language' && <div className="opts">{LANGS.map((l) => (
        <button key={l.code} type="button" className="opt" aria-pressed={lang === l.code} disabled={l.soon} onClick={() => pickLang(l.code)}>
          <span><b data-no-tr>{l.native}</b><small>{l.soon ? `${l.label} · coming soon` : l.label}</small></span>{lang === l.code && <i className="opt-check" />}
        </button>))}</div>}
      {step === 'name' && <div className="field"><span className="label">Full name</span><input autoFocus value={name} maxLength={40} placeholder="Noa Levi" autoComplete="name" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) next(); }} /></div>}
      {step === 'look' && <div className="opts">{LOOKS.map(([v, l, d]) => <button key={v} type="button" className="opt" aria-pressed={look === v} onClick={() => pickLook(v)}><span><b>{l}</b><small>{d}</small></span>{look === v && <i className="opt-check" />}</button>)}</div>}
      {step === 'phone' && <div className="field"><span className="label">Phone number</span><input autoFocus inputMode="tel" dir="ltr" value={phone} maxLength={20} placeholder="050-123-4567" onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') next(); }} /></div>}
      {step === 'picture' && <AvatarPicker name={name} picture={picture} onChange={setPicture} />}
    </FlowShell>
  );
}
