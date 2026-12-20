// Safe storage wrapper: if localStorage is blocked inside an iframe,
// operations silently fall back to in-memory only.

const STUDENT_TOKEN_KEY = 'speakup_token';
const ADMIN_TOKEN_KEY = 'speakup_admin_token';

let memStudentToken: string | null = null;
let memAdminToken: string | null = null;

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked in embedded context — memory fallback handles it.
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function getStoredStudentToken(): string | null {
  return memStudentToken ?? safeGet(STUDENT_TOKEN_KEY);
}

export function setStoredStudentToken(token: string | null): void {
  memStudentToken = token;
  if (token) {
    safeSet(STUDENT_TOKEN_KEY, token);
  } else {
    safeRemove(STUDENT_TOKEN_KEY);
  }
}

export function getStoredAdminToken(): string | null {
  return memAdminToken ?? safeGet(ADMIN_TOKEN_KEY);
}

export function setStoredAdminToken(token: string | null): void {
  memAdminToken = token;
  if (token) {
    safeSet(ADMIN_TOKEN_KEY, token);
  } else {
    safeRemove(ADMIN_TOKEN_KEY);
  }
}

export function getStoredTheme(): 'light' | 'dark' | null {
  const val = safeGet('speakup_theme');
  return val === 'dark' || val === 'light' ? val : null;
}

export function setStoredTheme(theme: 'light' | 'dark'): void {
  safeSet('speakup_theme', theme);
}
