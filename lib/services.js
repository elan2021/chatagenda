import { getEstablishmentsDatabase } from "./establishments";

async function getServicesDatabase() {
  const database = await getEstablishmentsDatabase();
  await database.execute(`
    CREATE TABLE IF NOT EXISTS establishment_services (
      id INTEGER PRIMARY KEY,
      establishment_id INTEGER NOT NULL REFERENCES establishments(id),
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      photo BLOB NOT NULL,
      photo_type TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      professional_name TEXT NOT NULL
    )
  `);
  await database.execute(`
    CREATE INDEX IF NOT EXISTS establishment_services_by_establishment
    ON establishment_services (establishment_id, id)
  `);
  return database;
}

export async function listServices(establishmentId) {
  const database = await getServicesDatabase();
  const result = await database.execute({
    sql: `SELECT id, name, description, duration_minutes, price_cents, professional_name
          FROM establishment_services WHERE establishment_id = ? ORDER BY id DESC`,
    args: [establishmentId],
  });
  return result.rows;
}

export async function createService(establishment, service) {
  const database = await getServicesDatabase();
  await database.execute({
    sql: `INSERT INTO establishment_services
          (establishment_id, name, description, photo, photo_type, duration_minutes, price_cents, professional_name)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [establishment.id, service.name, service.description, service.photo, service.photoType,
      service.duration, service.priceCents, establishment.owner_name],
  });
}

export async function findServicePhoto(establishmentId, id) {
  const database = await getServicesDatabase();
  const result = await database.execute({
    sql: "SELECT photo, photo_type FROM establishment_services WHERE establishment_id = ? AND id = ?",
    args: [establishmentId, id],
  });
  return result.rows[0] ?? null;
}

export async function getServiceCover(establishmentId, includePhoto = false) {
  const database = await getServicesDatabase();
  const columns = includePhoto ? "photo, photo_type" : "id";
  const result = await database.execute({
    sql: `SELECT ${columns} FROM establishment_services WHERE establishment_id = ? ORDER BY id DESC LIMIT 1`,
    args: [establishmentId],
  });
  return result.rows[0] ?? null;
}

export async function findBookingService(establishmentId, id) {
  const database = await getServicesDatabase();
  const result = await database.execute({
    sql: "SELECT id, name, duration_minutes FROM establishment_services WHERE establishment_id = ? AND id = ?",
    args: [establishmentId, id],
  });
  return result.rows[0] ?? null;
}
