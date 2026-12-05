import { createClient } from "@libsql/client";

let database;

export async function getEstablishmentsDatabase() {
  database ??= createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  await database.execute(`
    CREATE TABLE IF NOT EXISTS establishments (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      owner_name TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  return database;
}

export async function findEstablishmentByPhone(digits) {
  const database = await getEstablishmentsDatabase();
  const result = await database.execute({
    sql: "SELECT id, name, owner_name, whatsapp, slug FROM establishments WHERE whatsapp = ? ORDER BY id LIMIT 1",
    args: ["+55" + digits],
  });
  return result.rows[0] ?? null;
}

export async function findEstablishmentBySlug(slug) {
  const database = await getEstablishmentsDatabase();
  const result = await database.execute({
    sql: "SELECT id, name, owner_name, slug FROM establishments WHERE slug = ?",
    args: [slug],
  });
  return result.rows[0] ?? null;
}

export async function updateEstablishment(current, { name, owner, slug, whatsapp }) {
  const database = await getEstablishmentsDatabase();
  const result = await database.execute({
    sql: `UPDATE establishments
            SET name = ?, owner_name = ?, slug = ?, whatsapp = ?
          WHERE id = ? AND whatsapp = ?
            AND NOT EXISTS (SELECT 1 FROM establishments WHERE slug = ? AND id <> ?)
            AND (whatsapp = ? OR NOT EXISTS (SELECT 1 FROM establishments WHERE whatsapp = ? AND id <> ?))
          RETURNING id`,
    args: [name, owner, slug, whatsapp, current.id, current.whatsapp, slug, current.id,
      whatsapp, whatsapp, current.id],
  });
  return result.rows.length > 0;
}
