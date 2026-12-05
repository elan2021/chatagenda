import { getEstablishmentsDatabase } from "./establishments";

export async function appointmentsDatabase() {
  const database = await getEstablishmentsDatabase();
  await database.execute(`
    CREATE TABLE IF NOT EXISTS establishment_appointments (
      id INTEGER PRIMARY KEY,
      establishment_id INTEGER NOT NULL REFERENCES establishments(id),
      service_id INTEGER NOT NULL REFERENCES establishment_services(id),
      service_name TEXT NOT NULL,
      day TEXT NOT NULL,
      start_minute INTEGER NOT NULL,
      end_minute INTEGER NOT NULL,
      client_name TEXT NOT NULL,
      client_whatsapp TEXT NOT NULL,
      request_key TEXT NOT NULL,
      whatsapp_accepted INTEGER NOT NULL DEFAULT 0,
      UNIQUE (establishment_id, request_key)
    )
  `);
  await database.execute(`CREATE INDEX IF NOT EXISTS appointments_by_day
    ON establishment_appointments (establishment_id, day, start_minute)`);
  return database;
}

export async function appointmentsForWhatsApp(establishmentId, digits, today, minute) {
  const database = await appointmentsDatabase();
  await database.execute(`CREATE INDEX IF NOT EXISTS appointments_by_client
    ON establishment_appointments (establishment_id, client_whatsapp, day, start_minute)`);
  const result = await database.execute({
    sql: `SELECT service_name, day, start_minute, end_minute,
            (day > ? OR (day = ? AND end_minute > ?)) AS upcoming
          FROM establishment_appointments
          WHERE establishment_id = ? AND client_whatsapp = ?
          ORDER BY upcoming DESC, CASE WHEN upcoming THEN day END ASC,
            day DESC, CASE WHEN upcoming THEN start_minute END ASC, start_minute DESC LIMIT 50`,
    args: [today, today, minute, establishmentId, digits],
  });
  return result.rows.map(({ service_name, day, start_minute, end_minute, upcoming }) => ({
    service: service_name, day, start: start_minute, end: end_minute, upcoming: Boolean(upcoming),
  }));
}

export async function appointmentsForDay(establishmentId, day) {
  const database = await appointmentsDatabase();
  const result = await database.execute({
    sql: `SELECT service_name, client_name, client_whatsapp, start_minute, end_minute, id
          FROM establishment_appointments WHERE establishment_id = ? AND day = ? ORDER BY start_minute`,
    args: [establishmentId, day],
  });
  return result.rows;
}

export async function appointmentCountsByDay(establishmentId, firstDay, lastDay) {
  const database = await appointmentsDatabase();
  const result = await database.execute({
    sql: `SELECT day, COUNT(*) AS count FROM establishment_appointments
          WHERE establishment_id = ? AND day BETWEEN ? AND ? GROUP BY day`,
    args: [establishmentId, firstDay, lastDay],
  });
  return new Map(result.rows.map(({ day, count }) => [day, Number(count)]));
}

export async function reserveAppointment(establishmentId, service, booking) {
  const database = await appointmentsDatabase();
  const { day, start, end, name, phone, key } = booking;
  const saved = await database.execute({
    sql: `INSERT INTO establishment_appointments
          (establishment_id, service_id, service_name, day, start_minute, end_minute, client_name, client_whatsapp, request_key)
          SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
          WHERE NOT EXISTS (
            SELECT 1 FROM establishment_appointments
            WHERE establishment_id = ? AND day = ? AND start_minute < ? AND end_minute > ?
          )
          ON CONFLICT(establishment_id, request_key) DO NOTHING
          RETURNING id, whatsapp_accepted`,
    args: [establishmentId, service.id, service.name, day, start, end, name, phone, key, establishmentId, day, end, start],
  });
  if (saved.rows[0]) return { ...saved.rows[0], created: true };

  const existing = await database.execute({
    sql: `SELECT id, whatsapp_accepted FROM establishment_appointments
          WHERE establishment_id = ? AND request_key = ? AND service_id = ? AND day = ?
            AND start_minute = ? AND client_name = ? AND client_whatsapp = ?`,
    args: [establishmentId, key, service.id, day, start, name, phone],
  });
  return existing.rows[0] ? { ...existing.rows[0], created: false } : null;
}

export async function markWhatsAppAccepted(establishmentId, id) {
  const database = await appointmentsDatabase();
  await database.execute({
    sql: "UPDATE establishment_appointments SET whatsapp_accepted = 1 WHERE establishment_id = ? AND id = ?",
    args: [establishmentId, id],
  });
}
