import { randomUUID } from "node:crypto";
import { getEstablishmentsDatabase } from "./establishments";

async function profileDatabase() {
  const database = await getEstablishmentsDatabase();
  await database.execute(`
    CREATE TABLE IF NOT EXISTS establishment_public_profiles (
      establishment_id INTEGER PRIMARY KEY REFERENCES establishments(id),
      address TEXT NOT NULL,
      contact TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      photo BLOB,
      photo_type TEXT
    )
  `);
  await database.execute(`
    CREATE TABLE IF NOT EXISTS establishment_public_covers (
      establishment_id INTEGER PRIMARY KEY REFERENCES establishments(id),
      photo BLOB NOT NULL,
      photo_type TEXT NOT NULL,
      revision TEXT NOT NULL
    )
  `);
  return database;
}

export async function getPublicProfile(id) {
  const database = await profileDatabase();
  const result = await database.execute({
    sql: `SELECT p.address, p.contact, p.latitude, p.longitude, p.photo IS NOT NULL AS has_photo,
            c.revision AS cover_revision
          FROM establishment_public_profiles p
          LEFT JOIN establishment_public_covers c ON c.establishment_id = p.establishment_id
          WHERE p.establishment_id = ?`,
    args: [id],
  });
  const row = result.rows[0];
  return row ? { ...row } : null;
}

export async function savePublicProfile(id, { address, contact, latitude, longitude, photo, photoType, cover, coverType }) {
  const database = await profileDatabase();
  const profile = {
    sql: `INSERT INTO establishment_public_profiles
          (establishment_id, address, contact, latitude, longitude, photo, photo_type)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(establishment_id) DO UPDATE SET address = excluded.address,
          contact = excluded.contact, latitude = excluded.latitude, longitude = excluded.longitude,
          photo = COALESCE(excluded.photo, photo), photo_type = COALESCE(excluded.photo_type, photo_type)`,
    args: [id, address, contact, latitude, longitude, photo, photoType],
  };
  if (!cover) {
    await database.execute(profile);
    return;
  }
  await database.batch([profile, {
    sql: `INSERT INTO establishment_public_covers (establishment_id, photo, photo_type, revision)
          VALUES (?, ?, ?, ?) ON CONFLICT(establishment_id) DO UPDATE SET
          photo = excluded.photo, photo_type = excluded.photo_type, revision = excluded.revision`,
    args: [id, cover, coverType, randomUUID()],
  }], "write");
}

export async function getPublicProfilePhoto(id) {
  const database = await profileDatabase();
  const result = await database.execute({
    sql: "SELECT photo, photo_type FROM establishment_public_profiles WHERE establishment_id = ? AND photo IS NOT NULL",
    args: [id],
  });
  return result.rows[0] ?? null;
}

export async function getPublicCoverPhoto(id) {
  const database = await profileDatabase();
  const result = await database.execute({
    sql: "SELECT photo, photo_type FROM establishment_public_covers WHERE establishment_id = ?",
    args: [id],
  });
  return result.rows[0] ?? null;
}
