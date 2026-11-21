import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { cognitoConfigured, devLoginEnabled, listDevUsers, loginUrl, signInAsDevUser, type DevUser } from '../auth';

// Decorative: "hello" in many languages, like the original app's first screen.
const HELLO = ['Hello', 'שלום', 'مرحبا', 'Bonjour', 'Hola', 'Ciao', 'Hallo', 'Привет', 'こんにちは', '안녕하세요', 'Olá', 'Namaste'];

// First screen: Google through Cognito. On a developer's machine (VITE_DEV_LOGIN) the seeded mock people can be picked instead.
export default function SignIn() {
  const { signedIn, authError } = useApp();
  const [i, setI] = useState(0), [users, setUsers] = useState<DevUser[]>([]), [err, setErr] = useState(''), [sub, setSub] = useState('');
  useEffect(() => { const t = setInterval(() => setI((n) => (n + 1) % HELLO.length), 1300); return () => clearInterval(t); }, []);
  useEffect(() => { if (devLoginEnabled) listDevUsers().then(setUsers).catch((e) => setErr(e.message)); }, []);
  const roleOf = (u: DevUser) => (u.isAdmin ? 'Admin' : u.roles.some((r) => r.role !== 'resident') ? 'Committee' : u.roles.length ? 'Resident' : 'No building');
  return (
    <div className="flow solo signin" role="dialog" aria-modal="true" aria-label="Sign in">
      <main className="flow-main">
        <div className="signin-grid">
          <div className="signin-hero">
            <div className="wordmark big">buildy</div>
            <div className="hello" aria-hidden="true"><span key={i} data-no-tr>{HELLO[i]}</span></div>
            <p>Your building, in one place: who lives here, what is broken, what was signed, and who paid.</p>
          </div>
          <div className="up-card flow-card signin-card">
            <h2>Sign in</h2>
            <p className="sub">Buildy is for people who live in an apartment building, or run one.</p>
            <button className="tbtn primary tall wide" type="button" disabled={!cognitoConfigured} onClick={() => window.location.assign(loginUrl())}>Continue with Google</button>
            {!cognitoConfigured && <span className="sub">Google sign-in is not set up on this computer.</span>}
            {authError && <span className="form-err">{authError}</span>}
            {devLoginEnabled && (
              <>
                <div className="or"><i /><span>or sign in as a test person</span><i /></div>
                <div className="dev-users">
                  {users.map((u) => (
                    <button key={u.sub} className="tbtn wide dev-user" type="button" onClick={() => { signInAsDevUser(u); signedIn(); }}>
                      <b data-no-tr>{u.name || u.sub}</b><small data-no-tr>{roleOf(u)} · {u.sub}</small>
                    </button>))}
                  {!users.length && <span className="sub">{err || 'Looking for test people…'}</span>}
                  <form className="dev-sub" onSubmit={(e) => { e.preventDefault(); const n = sub.trim().replace(/^mock-user-/, ''); if (!/^[0-9]+$/.test(n)) return; signInAsDevUser({ sub: 'mock-user-' + n, id: '', name: null, email: null, isAdmin: false, roles: [], apartments: [] }); signedIn(); }}>
                    <input dir="ltr" value={sub} placeholder="mock-user-12" onChange={(e) => setSub(e.target.value)} aria-label="Another test person" />
                    <button className="tbtn" type="submit" disabled={!sub.trim()}>Sign in</button>
                  </form>
                </div>
              </>)}
          </div>
        </div>
      </main>
    </div>
  );
}
