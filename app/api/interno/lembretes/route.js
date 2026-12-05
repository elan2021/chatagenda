import { createHash, timingSafeEqual } from "node:crypto";
import { claimAppointmentReminders, recordReminderOutcome } from "../../../../lib/appointment-reminders";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const digest = (value) => createHash("sha256").update(value).digest();
const outcomes = new Set(["sent", "failed", "retry", "uncertain"]);

export async function POST(request) {
  const secret = process.env.REMINDERS_WEBHOOK_SECRET;
  if (!secret || secret.length < 32) return reply({ message: "Lembretes indisponíveis." }, 503);
  const supplied = request.headers.get("x-chatagenda-reminders") ?? "";
  if (!timingSafeEqual(digest(secret), digest(supplied))) return reply({ message: "Não autorizado." }, 401);

  const data = await request.json().catch(() => null);
  try {
    if (data?.action === "health") return reply({ enabled: true });
    if (data?.action === "claim") return reply({ reminders: await claimAppointmentReminders() });
    if (data?.action !== "report" || !Number.isSafeInteger(data.appointmentId) || data.appointmentId < 1 ||
      ![24, 3].includes(data.leadHours) || typeof data.dispatchKey !== "string" ||
      !/^[a-f\d-]{36}$/i.test(data.dispatchKey) || !outcomes.has(data.outcome) ||
      (data.outcome === "sent" && (typeof data.providerId !== "string" || !data.providerId.trim() || data.providerId.length > 200))) {
      return reply({ message: "Solicitação inválida." }, 400);
    }
    const status = await recordReminderOutcome({ ...data, providerId: data.outcome === "sent" ? data.providerId : null });
    return status ? reply({ status }) : reply({ message: "Envio não encontrado." }, 404);
  } catch (error) {
    console.error("Falha ao processar lembretes:", error.code ?? error.name);
    return reply({ message: "Não foi possível processar os lembretes." }, 503);
  }
}
