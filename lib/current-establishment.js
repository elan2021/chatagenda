import { cookies } from "next/headers";
import { findEstablishmentByPhone } from "./establishments";
import { endProductionSession, readProductionSession } from "./production-auth";
import { SESSION_COOKIE, readToken, revokeToken } from "./test-login";

export async function getCurrentEstablishment() {
  const jar = await cookies();
  if (process.env.NODE_ENV !== "development") {
    const establishment = await readProductionSession(jar);
    return { establishment, phone: establishment?.whatsapp.slice(3) ?? null };
  }
  const phone = readToken(jar.get(SESSION_COOKIE)?.value, "session");
  const establishment = phone ? await findEstablishmentByPhone(phone) : null;
  return { phone, establishment };
}

export async function endSession() {
  const jar = await cookies();
  if (process.env.NODE_ENV !== "development") {
    await endProductionSession(jar);
    return;
  }
  revokeToken(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
}
