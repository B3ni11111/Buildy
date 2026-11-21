// Who is signed in: tokens kept in this browser. Two ways in:
//  - the real one: Cognito Hosted UI + Google (authorization code flow, refreshed silently);
//  - local dev ("sign in as" a seeded mock user): an unsigned token the backend accepts only with its own DEV_LOGIN=true.
// The backend validates the *id* token.

export interface Tokens { access_token: string; id_token: string; refresh_token?: string; expires_in: number; token_type: string }
export interface DevUser { sub: string; id: string; name: string | null; email: string | null; isAdmin: boolean; roles: { building: string; role: string }[]; apartments: { building: string; number: number; relationType: string }[] }

const env = import.meta.env;
const COGNITO_DOMAIN: string = env.VITE_COGNITO_DOMAIN || '';
const CLIENT_ID: string = env.VITE_COGNITO_CLIENT_ID || '';
const SCOPES: string = env.VITE_COGNITO_SCOPE || 'openid email profile';
const configured: string = (env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
// Dev on a phone: the page is opened through the PC's LAN address, where "localhost" would be the phone itself.
export const API_URL = configured.replace(/^(https?:\/\/)localhost(?=[:/]|$)/, (_, s) => `${s}${window.location.hostname}`);
export const devLoginEnabled = env.VITE_DEV_LOGIN === 'true';
export const cognitoConfigured = !!(COGNITO_DOMAIN && CLIENT_ID);

const KEY = 'auth_tokens', EXP = 'token_expiry';
const redirectUri = () => env.VITE_REDIRECT_URI || `${window.location.origin}/callback`;

export function saveTokens(t: Tokens) { try { localStorage.setItem(KEY, JSON.stringify(t)); localStorage.setItem(EXP, String(Date.now() + t.expires_in * 1000)); } catch { /* private mode */ } }
export function storedTokens(): Tokens | null { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch { return null; } }
export function clearTokens() { try { localStorage.removeItem(KEY); localStorage.removeItem(EXP); } catch { /* nothing stored */ } }
const expiry = () => { try { return Number(localStorage.getItem(EXP)) || 0; } catch { return 0; } };
export const isDevToken = (t?: string) => !!t && t.split('.')[2] === 'dev';

// ---- dev sign-in
const b64 = (v: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(v))));
export async function listDevUsers(): Promise<DevUser[]> {
  const r = await fetch(`${API_URL}/dev/users`);
  if (!r.ok) throw new Error('Dev sign-in is not available on this server');
  return r.json();
}
export function signInAsDevUser(u: DevUser) {
  const t = `${b64({ alg: 'none', typ: 'dev' })}.${b64({ sub: u.sub, name: u.name ?? undefined, email: u.email ?? undefined })}.dev`;
  saveTokens({ access_token: t, id_token: t, expires_in: 30 * 24 * 3600, token_type: 'Bearer' });
}

// ---- Cognito
export function loginUrl() {
  const p = new URLSearchParams({ client_id: CLIENT_ID, response_type: 'code', redirect_uri: redirectUri(), scope: SCOPES, identity_provider: 'Google', prompt: 'select_account' });
  return `${COGNITO_DOMAIN}/oauth2/authorize?${p}`;
}
const tokenCall = async (params: Record<string, string>): Promise<Tokens> => {
  const r = await fetch(`${COGNITO_DOMAIN}/oauth2/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params).toString() });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(`Sign-in failed: ${e.error || r.statusText}`); }
  return r.json();
};
async function renew(refresh: string): Promise<boolean> {
  try { const fresh = await tokenCall({ grant_type: 'refresh_token', client_id: CLIENT_ID, refresh_token: refresh }); saveTokens({ ...fresh, refresh_token: fresh.refresh_token ?? refresh }); return true; } catch { return false; }
}

// Runs once at start: finishes a Cognito sign-in (/callback?code=...), or renews an expired session. Returns true when there are usable tokens.
export async function startAuth(): Promise<{ signedIn: boolean; error?: string }> {
  if (window.location.pathname === '/callback') {
    const q = new URLSearchParams(window.location.search), code = q.get('code');
    history.replaceState(null, '', '/');
    if (q.get('error')) return { signedIn: false, error: q.get('error_description') || q.get('error') || 'Sign-in was cancelled' };
    if (code) { try { saveTokens(await tokenCall({ grant_type: 'authorization_code', client_id: CLIENT_ID, code, redirect_uri: redirectUri() })); return { signedIn: true }; } catch (e: any) { return { signedIn: false, error: e.message }; } }
  }
  const t = storedTokens();
  if (!t) return { signedIn: false };
  if (Date.now() < expiry() - 30_000) return { signedIn: true };
  if (isDevToken(t.id_token)) return { signedIn: true };
  if (t.refresh_token && (await renew(t.refresh_token))) return { signedIn: true };
  clearTokens();
  return { signedIn: false };
}

// The token to send. Renews a Cognito token that is about to expire.
export async function bearer(): Promise<string | null> {
  const t = storedTokens();
  if (!t) return null;
  if (!isDevToken(t.id_token) && Date.now() > expiry() - 60_000 && t.refresh_token) { if (await renew(t.refresh_token)) return storedTokens()?.id_token ?? null; }
  return t.id_token;
}

// Ends the session. A real session also ends the Cognito one (otherwise the next sign-in silently reuses the account).
export function signOutUrl(): string | null {
  const dev = isDevToken(storedTokens()?.id_token);
  clearTokens();
  if (dev || !cognitoConfigured) return null;
  return `${COGNITO_DOMAIN}/logout?${new URLSearchParams({ client_id: CLIENT_ID, logout_uri: env.VITE_LOGOUT_URI || window.location.origin })}`;
}
