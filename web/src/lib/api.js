const KEY = 'umyfind.session';

// Error with the server's message and its field errors: { email: 'Email is required' }
export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function readSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

let onSessionChange = () => {};
export const listenToSession = (listener) => { onSessionChange = listener; };

export function saveSession(session) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  onSessionChange(session);
}

export const isSessionKey = (key) => key === KEY || key === null;

async function send(path, { method = 'GET', body, signal } = {}, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, { method, headers, signal, body: isForm || !body ? body : JSON.stringify(body) });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    throw new ApiError(response.status, json?.message || 'Something went wrong. Please try again.', json?.errors);
  }
  return json.data;
}

let refreshing = null;

// Tabs share one session, and a refresh token works only once. The lock makes tabs take
// turns; the second tab then finds the new token already stored.
const inOneTab = (work) => (navigator.locks ? navigator.locks.request(KEY, work) : work());

function refreshSession(usedToken) {
  refreshing ??= inOneTab(async () => {
    const session = readSession();
    if (!session) throw new ApiError(401, 'Please log in');
    if (session.accessToken !== usedToken) return session.accessToken;
    try {
      const next = await send('/api/auth/refresh', { method: 'POST', body: { refreshToken: session.refreshToken } });
      saveSession(next);
      return next.accessToken;
    } catch (err) {
      if (err.status === 401) saveSession(null);
      throw err;
    }
  }).finally(() => { refreshing = null; });
  return refreshing;
}

// AUTH-6, AUTH-7: sends the access token, and refreshes it once when it has expired.
export async function api(path, options) {
  const token = readSession()?.accessToken;
  try {
    return await send(path, options, token);
  } catch (err) {
    if (err.status !== 401 || !token) throw err;
    return send(path, options, await refreshSession(token));
  }
}

export const publicApi = (path, body) => send(path, { method: 'POST', body });

export function toQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  });
  return query.size ? `?${query}` : '';
}

export function toFormData(fields, photo) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  if (photo) form.append('photo', photo, 'photo.jpg');
  return form;
}
