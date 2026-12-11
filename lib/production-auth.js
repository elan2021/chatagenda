import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { getEstablishmentsDatabase } from "./establishments";

export const productionChallengeCookie = "chatagenda_otp";
export const productionSessionCookie = "chatagenda_auth";
export const productionChallengeTtl = 5 * 60;
const sessionTtl = 8 * 60 * 60;
const cookieOptions = { httpOnly: true, sameSite: "strict", secure: true, path: "/" };
const tokenPattern = /^[a-zA-Z0-9_-]{43}$/;
const newToken = () => randomBytes(32).toString("base64url");
const tokenHash = (token) => createHash("sha256").update(token).digest("hex");
const codeHash = (token, code) => createHmac("sha256", process.env.AUTH_SECRET).update(token + ":" + code).digest("hex");

export function productionLoginConfigured() {
  if ((process.env.AUTH_SECRET?.length ?? 0) < 32) return false;
  if (usesRailwayOtp()) return Boolean(otpEndpoint(process.env.OTP_RAILWAY_URL)) && (process.env.OTP_RAILWAY_TOKEN?.length ?? 0) >= 32;
  if (usesOtpWebhook()) return Boolean(otpEndpoint(process.env.OTP_WEBHOOK_URL)) && (process.env.OTP_WEBHOOK_SECRET?.length ?? 0) >= 32;
  return Boolean(process.env.WHATSAPP_LOGIN_TEMPLATE) &&
    Boolean(process.env.WHATSAPP_ACCESS_TOKEN) && /^\d+$/.test(process.env.WHATSAPP_PHONE_NUMBER_ID ?? "") &&
    /^v\d+\.\d+$/.test(process.env.WHATSAPP_API_VERSION ?? "");
}

function usesRailwayOtp() {
  return Boolean(process.env.OTP_RAILWAY_URL || process.env.OTP_RAILWAY_TOKEN);
}

function usesOtpWebhook() {
  return Boolean(process.env.OTP_WEBHOOK_URL || process.env.OTP_WEBHOOK_SECRET);
}

function otpEndpoint(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.hash ? url : null;
  } catch {
    return null;
  }
}

let ready;

async function initializeAuthDatabase() {
  const database = await getEstablishmentsDatabase();
  await database.batch([
    `CREATE TABLE IF NOT EXISTS login_challenges (
      establishment_id INTEGER PRIMARY KEY REFERENCES establishments(id),
      whatsapp TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, code_hash TEXT NOT NULL,
      sent_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
      consumed INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS login_sessions (
      token_hash TEXT PRIMARY KEY, establishment_id INTEGER NOT NULL REFERENCES establishments(id),
      whatsapp TEXT NOT NULL, expires_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS login_session_expiry ON login_sessions(expires_at)",
  ], "write");
  return database;
}

function authDatabase() {
  ready ??= initializeAuthDatabase().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

export async function beginProductionLogin(jar, establishment) {
  const token = newToken();
  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const now = Date.now();
  const database = await authDatabase();
  const saved = await database.execute({
    sql: `INSERT INTO login_challenges (establishment_id, whatsapp, token_hash, code_hash, sent_at, expires_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(establishment_id) DO UPDATE SET whatsapp=excluded.whatsapp,
            token_hash=excluded.token_hash, code_hash=excluded.code_hash, sent_at=excluded.sent_at,
            expires_at=excluded.expires_at, attempts=0, consumed=0
          WHERE login_challenges.sent_at <= ? RETURNING establishment_id`,
    args: [establishment.id, establishment.whatsapp, tokenHash(token), codeHash(token, code),
      now, now + productionChallengeTtl * 1000, now - 60000],
  });
  if (!saved.rows.length) return;

  if (usesRailwayOtp()) {
    await sendRailwayOtp(establishment.whatsapp, code);
  } else if (usesOtpWebhook()) {
    const result = await fetch(otpEndpoint(process.env.OTP_WEBHOOK_URL), {
      method: "POST",
      headers: { "X-ChatAgenda-OTP": process.env.OTP_WEBHOOK_SECRET, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(9000),
      redirect: "error",
      body: JSON.stringify({ number: establishment.whatsapp.slice(1), code }),
    });
    if (!result.ok) throw new Error("O webhook recusou o envio do código");
  } else {
    await sendMetaOtp(establishment.whatsapp.slice(1), code);
  }
  jar.set(productionChallengeCookie, token, { ...cookieOptions, maxAge: productionChallengeTtl });
}

async function sendRailwayOtp(phone, code) {
  const result = await fetch(otpEndpoint(process.env.OTP_RAILWAY_URL), {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.OTP_RAILWAY_TOKEN, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25000),
    redirect: "error",
    body: JSON.stringify({ phone, code }),
  });
  if (!result.ok) throw new Error("O serviço de OTP recusou o envio");
  const { messageId } = await result.json();
  if (typeof messageId !== "string" || !messageId) throw new Error("O serviço de OTP não confirmou o envio");
}

async function sendMetaOtp(number, code) {
  const result = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.WHATSAPP_ACCESS_TOKEN, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(7000),
    body: JSON.stringify({
      messaging_product: "whatsapp", to: number, type: "template",
      template: {
        name: process.env.WHATSAPP_LOGIN_TEMPLATE, language: { code: "pt_BR" },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    }),
  });
  if (!result.ok || !(await result.json()).messages?.[0]?.id) throw new Error("WhatsApp recusou a autenticação");
}

export async function finishProductionLogin(jar, code) {
  const token = jar.get(productionChallengeCookie)?.value;
  if (!tokenPattern.test(token ?? "") || !/^\d{6}$/.test(code ?? "")) return false;
  const database = await authDatabase();
  const result = await database.execute({
    sql: `UPDATE login_challenges
          SET attempts = attempts + 1, consumed = (code_hash = ?)
          WHERE token_hash = ? AND consumed = 0 AND expires_at > ? AND attempts < 5
            AND EXISTS (SELECT 1 FROM establishments e
                        WHERE e.id = login_challenges.establishment_id AND e.whatsapp = login_challenges.whatsapp)
          RETURNING establishment_id, whatsapp, consumed`,
    args: [codeHash(token, code), tokenHash(token), Date.now()],
  });
  const challenge = result.rows[0];
  if (!challenge?.consumed) return false;
  jar.delete(productionChallengeCookie);
  await replaceProductionSession(jar, challenge.establishment_id, challenge.whatsapp);
  return true;
}

export async function readProductionSession(jar) {
  const token = jar.get(productionSessionCookie)?.value;
  if (!tokenPattern.test(token ?? "")) return null;
  const database = await authDatabase();
  const result = await database.execute({
    sql: `SELECT e.id, e.name, e.owner_name, e.whatsapp, e.slug FROM login_sessions s
          JOIN establishments e ON e.id = s.establishment_id AND e.whatsapp = s.whatsapp
          WHERE s.token_hash = ? AND s.expires_at > ?`,
    args: [tokenHash(token), Date.now()],
  });
  return result.rows[0] ?? null;
}

export async function replaceProductionSession(jar, establishmentId, whatsapp, phoneChanged = false) {
  const previous = jar.get(productionSessionCookie)?.value;
  const token = newToken();
  const now = Date.now();
  const database = await authDatabase();
  await database.batch([
    { sql: "DELETE FROM login_sessions WHERE expires_at <= ? OR token_hash = ? OR (? AND establishment_id = ?)",
      args: [now, previous ? tokenHash(previous) : "", phoneChanged, establishmentId] },
    { sql: "DELETE FROM login_challenges WHERE ? AND establishment_id = ?", args: [phoneChanged, establishmentId] },
    { sql: "INSERT INTO login_sessions (token_hash, establishment_id, whatsapp, expires_at) VALUES (?, ?, ?, ?)",
      args: [tokenHash(token), establishmentId, whatsapp, now + sessionTtl * 1000] },
  ], "write");
  jar.set(productionSessionCookie, token, { ...cookieOptions, maxAge: sessionTtl });
}

export async function endProductionSession(jar) {
  const token = jar.get(productionSessionCookie)?.value;
  if (tokenPattern.test(token ?? "")) {
    const database = await authDatabase();
    await database.execute({ sql: "DELETE FROM login_sessions WHERE token_hash = ?", args: [tokenHash(token)] });
  }
  jar.delete(productionSessionCookie);
  jar.delete(productionChallengeCookie);
}
