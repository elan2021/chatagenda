import { createClient } from "@libsql/client";
import { slugFromName } from "./slug";
import { isValidWhatsApp, whatsappDigits } from "./whatsapp";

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

export async function registerEstablishment(data, transaction) {
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const owner = typeof data?.owner === "string" ? data.owner.trim() : "";
  const digits = whatsappDigits(data?.whatsapp);
  const phone = digits.length > 11 && digits.startsWith("55") ? digits.slice(2) : digits;
  const slug = slugFromName(name);
  if (!slug || name.length > 100 || !owner || owner.length > 100 || !isValidWhatsApp(phone)) {
    return { status: 400, message: "Confira os nomes e informe um WhatsApp com DDD e 10 ou 11 dígitos." };
  }

  const whatsapp = "+55" + phone;
  const database = transaction ?? await getEstablishmentsDatabase();
  const inserted = await database.execute({
    sql: `INSERT INTO establishments (name, slug, owner_name, whatsapp)
          SELECT ?, ?, ?, ?
          WHERE NOT EXISTS (SELECT 1 FROM establishments WHERE whatsapp = ?)
          ON CONFLICT (slug) DO NOTHING RETURNING id, name, slug, owner_name, whatsapp`,
    args: [name, slug, owner, whatsapp, whatsapp],
  });
  if (inserted.rows.length) return { status: 201, establishment: inserted.rows[0] };

  const conflict = await database.execute({
    sql: "SELECT 1 FROM establishments WHERE slug = ?",
    args: [slug],
  });
  return { status: 409, message: conflict.rows.length
    ? "Esse slug já está em uso. Ajuste o nome do estabelecimento e tente novamente."
    : "Já existe um cadastro com esse WhatsApp." };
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
