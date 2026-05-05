const BASE = import.meta.env.VITE_API_URL || 'https://hackwave-ctf-backend.onrender.com/api';

// Session token stored in memory (not localStorage — no leakage)
let _token: string | null = null;

export function getToken() { return _token; }
export function setToken(t: string) { _token = t; }

function headers(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (_token) h['x-session-token'] = _token;
  return h;
}

export async function initSession(): Promise<{ token: string; headers: Record<string, string> }> {
  const res = await fetch(`${BASE}/init`, { method: 'GET' });

  // Capture ALL response headers (the fragment is hidden in one)
  const respHeaders: Record<string, string> = {};
  res.headers.forEach((v, k) => { respHeaders[k] = v; });

  // Extract session token from header
  const tok = respHeaders['x-session-token'];
  if (tok) setToken(tok);

  return { token: tok, headers: respHeaders };
}

export async function fetchStage(endpoint: string): Promise<unknown> {
  const res = await fetch(`${BASE}${endpoint}`, {
    method: 'GET',
    headers: headers(),
  });
  return res.json();
}

export async function verifyAnswer(stage: number, answer: string): Promise<unknown> {
  const res = await fetch(`${BASE}/verify`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ stage, answer }),
  });
  return res.json();
}

export async function submitFlag(flag: string): Promise<unknown> {
  const res = await fetch(`${BASE}/submit`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ flag }),
  });
  return res.json();
}

export async function getStatus(): Promise<{ unlocked: number[]; solved: number[] }> {
  const res = await fetch(`${BASE}/status`, {
    method: 'GET',
    headers: headers(),
  });
  return res.json();
}
