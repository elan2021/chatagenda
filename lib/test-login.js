import { randomUUID } from "node:crypto";

export const TEST_CODE = "482619";
export const CHALLENGE_COOKIE = "chatagenda_challenge";
export const SESSION_COOKIE = "chatagenda_session";
export const CHALLENGE_TTL = 5 * 60;
export const SESSION_TTL = 8 * 60 * 60;
const cookieOptions = { httpOnly: true, sameSite: "strict", path: "/" };

const tokens = globalThis.chatAgendaTestTokens ??= new Map();

export function issueToken(kind, value, ttl) {
  const now = Date.now();
  for (const [token, entry] of tokens) {
    if (entry.expires <= now) tokens.delete(token);
  }
  const token = randomUUID();
  tokens.set(token, { kind, value, expires: now + ttl * 1000 });
  return token;
}

export function readToken(token, kind) {
  const entry = tokens.get(token);
  if (entry?.kind === kind && entry.expires > Date.now()) return entry.value;
  return null;
}

export function revokeToken(token) {
  tokens.delete(token);
}

export function refreshSession(jar, phone) {
  revokeToken(jar.get(SESSION_COOKIE)?.value);
  jar.set(SESSION_COOKIE, issueToken("session", phone, SESSION_TTL), {
    ...cookieOptions, maxAge: SESSION_TTL,
  });
}

export function revokePhoneTokens(phone) {
  for (const [token, entry] of tokens) {
    if (entry.value === phone) tokens.delete(token);
  }
}
