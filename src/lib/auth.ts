import { cookies } from 'next/headers';
import { getSql } from './db';

export const SESSION_COOKIE_NAME = 'ratiokitchen_admin_session';

function getSecret(): string {
  return process.env.AUTH_SECRET || 'dev-only-secret-change-before-vercel-deploy';
}

async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function signPayload(payloadB64: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  return Buffer.from(sig).toString('base64url');
}

export async function createSessionToken(username: string): Promise<string> {
  const exp = Date.now() + 1000 * 60 * 60 * 24;
  const payloadB64 = Buffer.from(
    JSON.stringify({ sub: username, role: 'admin', exp })
  ).toString('base64url');
  const sig = await signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined
): Promise<{ username: string; role: 'admin' } | null> {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  const expectedSig = await signPayload(payloadB64);
  if (sig !== expectedSig) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp || parsed.role !== 'admin') return null;
    return { username: parsed.sub, role: 'admin' };
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) return false;

  const sql = getSql();
  const rows = await sql`
    SELECT password_hash FROM admin_users WHERE username = ${cleanUser} LIMIT 1
  `;
  if (rows.length === 0) return false;

  const storedHash = String(rows[0].password_hash || '');
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;

  const actualHex = await sha256Hex(`${salt}${password}`);
  return actualHex === expectedHex;
}