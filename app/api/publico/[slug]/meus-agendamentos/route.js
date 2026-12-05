import { appointmentsForWhatsApp } from "../../../../../lib/appointments";
import { bookingClockMinute, bookingDateRange } from "../../../../../lib/booking-times";
import { findEstablishmentBySlug } from "../../../../../lib/establishments";
import { isValidWhatsApp, whatsappDigits } from "../../../../../lib/whatsapp";

const windowMs = 5 * 60 * 1000;
const attempts = globalThis.chatAgendaAppointmentLookups ??= {
  reset: 0, total: 0, byClient: new Map(),
};
const reply = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { ...headers, "Cache-Control": "no-store" } });

function retryAfter(request) {
  const now = Date.now();
  if (now >= attempts.reset) {
    attempts.reset = now + windowMs;
    attempts.total = 0;
    attempts.byClient.clear();
  }
  const client = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const count = attempts.byClient.get(client) ?? 0;
  if (count >= 10 || attempts.total >= 150) return Math.ceil((attempts.reset - now) / 1000);
  attempts.byClient.set(client, count + 1);
  attempts.total++;
  return 0;
}

export async function POST(request, { params }) {
  const retry = retryAfter(request);
  if (retry) return reply({ message: "Muitas consultas em pouco tempo. Tente novamente em alguns minutos." }, 429, { "Retry-After": String(retry) });

  try {
    const { slug } = await params;
    const data = await request.json().catch(() => null);
    let digits = typeof data?.whatsapp === "string" && data.whatsapp.length <= 30 ? whatsappDigits(data.whatsapp) : "";
    if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
    if (!isValidWhatsApp(digits)) return reply({ message: "Informe o WhatsApp com DDD." }, 400);

    const establishment = await findEstablishmentBySlug(slug);
    if (!establishment) return reply({ message: "Estabelecimento não encontrado." }, 404);
    const now = new Date();
    const { today } = bookingDateRange(now);
    const appointments = await appointmentsForWhatsApp(establishment.id, digits, today, bookingClockMinute(now));
    return reply({ appointments });
  } catch {
    return reply({ message: "Não foi possível consultar agora. Tente novamente." }, 503);
  }
}
