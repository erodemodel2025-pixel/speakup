import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { loadDb, saveDb, type DbAuthSession } from './db.ts';

export const STUDENT_COOKIE_NAME = 'speakup_session';
export const ADMIN_COOKIE_NAME = 'speakup_admin_session';
const SESSION_DAYS = 30;
const SESSION_MAX_AGE_SEC = SESSION_DAYS * 24 * 60 * 60;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function cleanDisplayName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function hashSecret(secret: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifySecret(secret: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(secret, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function createSession(userId: string, role: 'student' | 'admin'): { token: string; record: DbAuthSession } {
  const db = loadDb();
  const token = generateSessionToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_MAX_AGE_SEC * 1000);
  const record: DbAuthSession = {
    tokenHash: hashToken(token),
    userId,
    role,
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  };
  db.sessionsAuth.push(record);
  saveDb();
  return { token, record };
}

export function revokeSession(token: string): void {
  const db = loadDb();
  const targetHash = hashToken(token);
  const next = db.sessionsAuth.filter((s) => s.tokenHash !== targetHash);
  if (next.length !== db.sessionsAuth.length) {
    db.sessionsAuth = next;
    saveDb();
  }
}

export function parseCookies(header?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(value);
    }
  }
  return result;
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.startsWith('https://')) {
    return true;
  }
  return false;
}

export function setSessionCookie(req: Request, res: Response, name: string, token: string): void {
  const isHttps = isHttpsRequest(req);
  const attrs = [
    `${name}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SEC}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  appendSetCookie(res, attrs.join('; '));
}

export function clearSessionCookie(req: Request, res: Response, name: string): void {
  const isHttps = isHttpsRequest(req);
  const attrs = [`${name}=`, 'HttpOnly', 'Path=/', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  appendSetCookie(res, attrs.join('; '));
}

function appendSetCookie(res: Response, value: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', value);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, value]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), value]);
  }
}

export interface AuthLookup {
  session: DbAuthSession;
  token: string;
  source: 'bearer' | 'cookie';
}

export function extractAuth(req: Request, cookieName: string, expectedRole: 'student' | 'admin'): AuthLookup | null {
  const db = loadDb();
  const now = Date.now();

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const targetHash = hashToken(token);
      const session = db.sessionsAuth.find(
        (s) => s.tokenHash === targetHash && s.role === expectedRole && Date.parse(s.expiresAt) > now,
      );
      if (session) return { session, token, source: 'bearer' };
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[cookieName];
  if (cookieToken) {
    const targetHash = hashToken(cookieToken);
    const session = db.sessionsAuth.find(
      (s) => s.tokenHash === targetHash && s.role === expectedRole && Date.parse(s.expiresAt) > now,
    );
    if (session) return { session, token: cookieToken, source: 'cookie' };
  }

  return null;
}

export function isValidCsrfForCookie(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return true;
  if (req.headers['x-requested-with']) return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
