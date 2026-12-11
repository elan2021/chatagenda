import { randomUUID } from "node:crypto";
import { getEstablishmentsDatabase, registerEstablishment } from "./establishments";

let ready;

function templateDatabase() {
  ready ??= getEstablishmentsDatabase().then(async (database) => {
    await database.execute(`CREATE TABLE IF NOT EXISTS establishment_public_templates (
      establishment_id INTEGER PRIMARY KEY REFERENCES establishments(id),
      draft_html TEXT NOT NULL,
      draft_revision TEXT NOT NULL,
      published_html TEXT,
      published_revision TEXT
    )`);
    return database;
  }).catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

export async function registerEstablishmentWithTemplate(data, html) {
  const database = await templateDatabase();
  const transaction = await database.transaction("write");
  try {
    const result = await registerEstablishment(data, transaction);
    if (result.status !== 201) return result;

    await transaction.execute({
      sql: `INSERT INTO establishment_public_templates
            (establishment_id, draft_html, draft_revision, published_html, published_revision)
            SELECT ?, html, revision, html, revision FROM (SELECT ? AS html, ? AS revision)`,
      args: [result.establishment.id, html, randomUUID()],
    });
    await transaction.commit();
    return result;
  } finally {
    transaction.close();
  }
}

export async function getTemplateStatus(id) {
  const database = await templateDatabase();
  const result = await database.execute({
    sql: "SELECT draft_revision, published_revision FROM establishment_public_templates WHERE establishment_id = ?",
    args: [id],
  });
  return result.rows[0] ?? null;
}

export async function getTemplateHtml(id, draft = false) {
  const database = await templateDatabase();
  const result = await database.execute({
    sql: `SELECT ${draft ? "draft_html" : "published_html"} AS html FROM establishment_public_templates WHERE establishment_id = ?`,
    args: [id],
  });
  return result.rows[0]?.html ?? null;
}

export async function saveTemplateDraft(id, html) {
  const database = await templateDatabase();
  const result = await database.execute({
    sql: `INSERT INTO establishment_public_templates (establishment_id, draft_html, draft_revision)
      VALUES (?, ?, ?) ON CONFLICT(establishment_id) DO UPDATE SET
      draft_html = excluded.draft_html, draft_revision = excluded.draft_revision
      RETURNING draft_revision, published_revision`,
    args: [id, html, randomUUID()],
  });
  return result.rows[0];
}

export async function publishTemplate(id, revision) {
  const database = await templateDatabase();
  const result = await database.execute({
    sql: `UPDATE establishment_public_templates SET published_html = draft_html, published_revision = draft_revision
      WHERE establishment_id = ? AND draft_revision = ? RETURNING draft_revision, published_revision`,
    args: [id, revision],
  });
  return result.rows[0] ?? null;
}

export async function restoreDefaultTemplate(id) {
  const database = await templateDatabase();
  const result = await database.execute({
    sql: `UPDATE establishment_public_templates SET published_html = NULL, published_revision = NULL
      WHERE establishment_id = ? RETURNING draft_revision, published_revision`,
    args: [id],
  });
  return result.rows[0] ?? null;
}
