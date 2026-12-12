import pg from "pg";

// Return DATE columns as plain "YYYY-MM-DD" strings instead of JS Dates,
// so reading dates never shift by a day because of time zones.
pg.types.setTypeParser(1082, (v) => v);
// NUMERIC (used for half-star ratings) as a number.
pg.types.setTypeParser(1700, (v) => Number(v));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);

export const pool = new pg.Pool({
  connectionString: url,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

const SCHEMA = `
CREATE TABLE IF NOT EXISTS shelf_books (
  id             SERIAL PRIMARY KEY,
  source         TEXT NOT NULL,
  source_id      TEXT,
  title          TEXT NOT NULL,
  subtitle       TEXT,
  authors        TEXT[] NOT NULL DEFAULT '{}',
  cover_url      TEXT,
  page_count     INT CHECK (page_count > 0),
  published_year INT,
  isbn           TEXT,
  description    TEXT,
  subjects       TEXT[] NOT NULL DEFAULT '{}',
  status         TEXT NOT NULL CHECK (status IN ('want_to_read','reading','read','dnf')),
  rating         NUMERIC(2,1) CHECK (rating >= 0.5 AND rating <= 5),
  notes          TEXT,
  started_at     DATE,
  finished_at    DATE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source, source_id)
);
ALTER TABLE shelf_books ADD COLUMN IF NOT EXISTS publisher TEXT;
-- Covers you add yourself (photos), stored in the database because the
-- server's own disk is wiped on every deploy.
CREATE TABLE IF NOT EXISTS book_covers (
  book_id    INT PRIMARY KEY REFERENCES shelf_books(id) ON DELETE CASCADE,
  mime       TEXT NOT NULL,
  data       BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export async function migrate() {
  await pool.query(SCHEMA);
  await importLegacyBooks();
}

/**
 * Version 1 of this app stored books in a "books" table. Copy them onto the
 * new shelf once, as "read" books. The old table is left untouched.
 */
async function importLegacyBooks() {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'legacy_imported'");
  if (done.rowCount) return;
  const legacy = await pool.query("SELECT to_regclass('public.books') AS t");
  if (legacy.rows[0].t) {
    try {
      const r = await pool.query(`
        INSERT INTO shelf_books
          (source, source_id, title, authors, isbn, cover_url, status, rating, notes, finished_at)
        SELECT 'legacy', 'legacy-' || id, title,
               CASE WHEN author IS NULL OR author = '' THEN '{}' ELSE ARRAY[author] END,
               NULLIF(isbn, ''), cover_url, 'read',
               CASE WHEN rating BETWEEN 1 AND 5 THEN rating END,
               notes, date_read
        FROM books
        ON CONFLICT (source, source_id) DO NOTHING`);
      console.log(`Imported ${r.rowCount} book(s) from the old "books" table.`);
    } catch (err) {
      console.error("Could not import the old books table; skipping.", err);
      return;
    }
  }
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('legacy_imported', now()::text)");
}
