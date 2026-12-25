import { API_URL, bearer } from './auth';
import { xhr, type Progress } from './files';

// One place that talks to the Buildy server. Every call carries the signed-in token; an admin previewing a role also says so (X-View-As).
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

let viewAs: string | null = null;
export const setViewAs = (r: string | null) => { viewAs = r; };
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (f: () => void) => { onUnauthorized = f; };

export async function http<T = any>(method: string, path: string, body?: unknown, form?: FormData, onProgress?: Progress): Promise<T> {
  const headers: Record<string, string> = {};
  const token = await bearer();
  if (token) headers.Authorization = `Bearer ${token}`;
  // Admin-console routes are about the whole app, not one role: previewing "Resident" must not turn them into 403 "Admins only".
  if (viewAs && !path.startsWith('/admin/')) headers['X-View-As'] = viewAs;
  let payload: BodyInit | undefined;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res: Response;
  try {
    if (form && onProgress) { const a = await xhr(method, API_URL + path, headers, form, onProgress); res = new Response(a.status === 204 ? null : a.text, { status: a.status }); }
    else res = await fetch(API_URL + path, { method, headers, body: payload });
  } catch { throw new ApiError(0, navigator.onLine ? 'The server is not answering' : 'No internet connection'); }
  if (!res.ok) {
    let msg = res.statusText;
    try { const j = await res.json(); msg = Array.isArray(j.message) ? j.message.join('. ') : j.message || msg; } catch { /* not json */ }
    if (res.status === 401) onUnauthorized();
    throw new ApiError(res.status, msg);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
