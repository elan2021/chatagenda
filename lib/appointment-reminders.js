import { randomUUID } from "node:crypto";
import { appointmentsDatabase } from "./appointments";
import { bookingClockMinute, bookingDateRange, formatBookingTime } from "./booking-times";

const minuteMs = 60_000;
const graceMs = 20 * minuteMs;
const leaseMs = 5 * minuteMs;
const maximumAttempts = 3;
const batchSize = 30;

let ready;

async function initializeReminderDatabase() {
  const database = await appointmentsDatabase();
  await database.batch([
    `CREATE TABLE IF NOT EXISTS appointment_reminders (
      appointment_id INTEGER NOT NULL REFERENCES establishment_appointments(id),
      lead_hours INTEGER NOT NULL CHECK (lead_hours IN (24, 3)),
      status TEXT NOT NULL CHECK (status IN ('sending', 'sent', 'retry', 'failed', 'uncertain')),
      attempts INTEGER NOT NULL,
      dispatch_key TEXT NOT NULL,
      next_action_at INTEGER NOT NULL,
      provider_id TEXT,
      PRIMARY KEY (appointment_id, lead_hours)
    )`,
    "CREATE INDEX IF NOT EXISTS appointments_reminder_window ON establishment_appointments (day, start_minute)",
    "CREATE INDEX IF NOT EXISTS appointment_reminders_dispatch ON appointment_reminders (dispatch_key)",
    "CREATE INDEX IF NOT EXISTS appointment_reminders_pending ON appointment_reminders (status, next_action_at)",
  ], "write");
  return database;
}

function reminderDatabase() {
  ready ??= initializeReminderDatabase().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

function bounds(now, lead) {
  const end = new Date(now.getTime() + lead * 60 * minuteMs);
  const start = new Date(end.getTime() - graceMs);
  return [lead, bookingDateRange(start).today, bookingClockMinute(start),
    bookingDateRange(end).today, bookingClockMinute(end)];
}

export async function claimAppointmentReminders(now = new Date()) {
  const database = await reminderDatabase();
  const time = now.getTime();
  const dispatchKey = randomUUID();
  await database.batch([
    {
      // Se houve perda da resposta após o envio, repetir poderia mandar o mesmo WhatsApp duas vezes.
      sql: "UPDATE appointment_reminders SET status = 'uncertain' WHERE status = 'sending' AND next_action_at <= ?",
      args: [time],
    },
    {
      sql: `WITH windows (lead_hours, first_day, first_minute, last_day, last_minute) AS
              (VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?))
            INSERT INTO appointment_reminders (appointment_id, lead_hours, status, attempts, dispatch_key, next_action_at)
            SELECT a.id, w.lead_hours, 'sending', 1, ?, ?
            FROM windows w
            JOIN establishment_appointments a
              ON (a.day, a.start_minute) >= (w.first_day, w.first_minute)
             AND (a.day, a.start_minute) <= (w.last_day, w.last_minute)
            LEFT JOIN appointment_reminders r ON r.appointment_id = a.id AND r.lead_hours = w.lead_hours
            WHERE r.appointment_id IS NULL OR (r.status = 'retry' AND r.next_action_at <= ? AND r.attempts < ?)
            ORDER BY w.lead_hours, a.day, a.start_minute, a.id
            LIMIT ?
            ON CONFLICT (appointment_id, lead_hours) DO UPDATE SET
              status = excluded.status, attempts = appointment_reminders.attempts + 1,
              dispatch_key = excluded.dispatch_key, next_action_at = excluded.next_action_at`,
      args: [...bounds(now, 3), ...bounds(now, 24), dispatchKey, time + leaseMs, time, maximumAttempts, batchSize],
    },
  ], "write");

  const result = await database.execute({
    sql: `SELECT r.appointment_id, r.lead_hours, a.client_whatsapp, a.service_name,
            a.day, a.start_minute, e.name AS establishment
          FROM appointment_reminders r
          JOIN establishment_appointments a ON a.id = r.appointment_id
          JOIN establishments e ON e.id = a.establishment_id
          WHERE r.dispatch_key = ? AND r.status = 'sending'
          ORDER BY r.lead_hours, a.day, a.start_minute`,
    args: [dispatchKey],
  });
  return result.rows.map((row) => ({
    appointmentId: row.appointment_id,
    leadHours: row.lead_hours,
    dispatchKey,
    number: "55" + row.client_whatsapp,
    text: [
      `Lembrete do Chat Agenda: seu atendimento em ${row.establishment} está marcado.`,
      `Serviço: ${row.service_name}`,
      `Data: ${row.day.split("-").reverse().join("/")} às ${formatBookingTime(row.start_minute)} (horário de Brasília).`,
    ].join("\n"),
  }));
}

export async function recordReminderOutcome({ appointmentId, leadHours, dispatchKey, outcome, providerId }, now = new Date()) {
  const database = await reminderDatabase();
  const result = await database.execute({
    sql: `UPDATE appointment_reminders
          SET status = CASE WHEN ? = 'retry' AND attempts >= ? THEN 'failed' ELSE ? END,
              provider_id = ?, next_action_at = ?
          WHERE appointment_id = ? AND lead_hours = ? AND dispatch_key = ?
            AND status IN ('sending', 'uncertain')
          RETURNING status`,
    args: [outcome, maximumAttempts, outcome, providerId ?? null, now.getTime() + 2 * minuteMs,
      appointmentId, leadHours, dispatchKey],
  });
  // Uma confirmação repetida da mesma execução não altera o resultado persistido.
  if (result.rows[0]) return result.rows[0].status;
  const existing = await database.execute({
    sql: "SELECT status FROM appointment_reminders WHERE appointment_id = ? AND lead_hours = ? AND dispatch_key = ?",
    args: [appointmentId, leadHours, dispatchKey],
  });
  return existing.rows[0]?.status ?? null;
}
