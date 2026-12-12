import express, { Router } from "express";
import { z } from "zod";
import { pool } from "./db.ts";
import { fetchDescription, searchBooks } from "./catalog.ts";
import { STATUSES, type ShelfBook } from "../shared/types.ts";

export const api = Router();

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const rating = z.number().min(0.5).max(5).multipleOf(0.5).nullable();

const newBookSchema = z.object({
  source: z.enum(["openlibrary", "google", "manual"]),
  sourceId: z.string().max(200).nullable(),
  title: z.string().trim().min(1).max(500),
  subtitle: z.string().max(500).nullable(),
  authors: z.array(z.string().max(200)).max(20),
  coverUrl: z.url().max(1000).nullable(),
  pageCount: z.number().int().positive().max(100000).nullable(),
  publishedYear: z.number().int().nullable(),
  publisher: z.string().max(300).nullable().default(null),
  isbn: z.string().max(20).nullable(),
  subjects: z.array(z.string().max(200)).max(20),
  status: z.enum(STATUSES),
  startedAt: date.optional(),
  finishedAt: date.optional(),
});

const patchSchema = z
  .object({
    status: z.enum(STATUSES),
    rating,
    notes: z.string().max(20000).nullable(),
    startedAt: date,
    finishedAt: date,
    pageCount: z.number().int().positive().max(100000).nullable(),
    // A cover picked from another edition (a web address), or null to remove it.
    coverUrl: z.url({ protocol: /^https$/ }).max(1000).nullable(),
  })
  .partial();

const COLUMNS: Record<string, string> = {
  status: "status",
  rating: "rating",
  notes: "notes",
  startedAt: "started_at",
  finishedAt: "finished_at",
  pageCount: "page_count",
  coverUrl: "cover_url",
};

function toBook(r: any): ShelfBook {
  return {
    id: r.id,
    source: r.source,
    sourceId: r.source_id,
    title: r.title,
    subtitle: r.subtitle,
    authors: r.authors,
    coverUrl: r.cover_url,
    pageCount: r.page_count,
    publishedYear: r.published_year,
    publisher: r.publisher,
    isbn: r.isbn,
    description: r.description,
    subjects: r.subjects,
    status: r.status,
    rating: r.rating,
    notes: r.notes,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

api.get("/search", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) return res.json([]);
  try {
    res.json(await searchBooks(q.slice(0, 200)));
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : "Search failed" });
  }
});

api.get("/books", async (_req, res) => {
  const r = await pool.query("SELECT * FROM shelf_books ORDER BY created_at DESC");
  res.json(r.rows.map(toBook));
});

api.post("/books", async (req, res) => {
  const parsed = newBookSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.prettifyError(parsed.error) });
  const b = parsed.data;
  const description = await fetchDescription(b.source, b.sourceId);
  const r = await pool.query(
    `INSERT INTO shelf_books
       (source, source_id, title, subtitle, authors, cover_url, page_count, published_year,
        isbn, description, subjects, status, started_at, finished_at, publisher)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     ON CONFLICT (source, source_id) DO NOTHING
     RETURNING *`,
    [
      b.source,
      b.source === "manual" ? null : b.sourceId,
      b.title,
      b.subtitle,
      b.authors,
      b.coverUrl,
      b.pageCount,
      b.publishedYear,
      b.isbn,
      description,
      b.subjects,
      b.status,
      b.startedAt ?? null,
      b.finishedAt ?? null,
      b.publisher,
    ],
  );
  if (!r.rowCount) return res.status(409).json({ error: "This book is already on your shelf." });
  res.status(201).json(toBook(r.rows[0]));
});

api.patch("/books/:id", async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.prettifyError(parsed.error) });
  const entries = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
  if (!entries.length) return res.status(400).json({ error: "Nothing to update." });
  const sets = entries.map(([k], i) => `${COLUMNS[k]} = $${i + 2}`);
  const r = await pool.query(
    `UPDATE shelf_books SET ${sets.join(", ")}, updated_at = now() WHERE id = $1 RETURNING *`,
    [Number(req.params.id), ...entries.map(([, v]) => v)],
  );
  if (!r.rowCount) return res.status(404).json({ error: "Book not found." });
  // A new cover address (or none) replaces any photo uploaded earlier.
  if (parsed.data.coverUrl !== undefined) {
    await pool.query("DELETE FROM book_covers WHERE book_id = $1", [Number(req.params.id)]);
  }
  res.json(toBook(r.rows[0]));
});

// ---- Covers you upload yourself ------------------------------------------

const MAX_COVER_BYTES = 3 * 1024 * 1024;

/** Recognise the image type from its first bytes, so only real images are stored. */
function imageType(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return "image/webp";
  return null;
}

api.put(
  "/books/:id/cover",
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: MAX_COVER_BYTES }),
  async (req, res) => {
    const id = Number(req.params.id);
    const data = req.body;
    if (!Buffer.isBuffer(data) || !data.length) return res.status(400).json({ error: "No image received." });
    const mime = imageType(data);
    if (!mime) return res.status(400).json({ error: "That file is not a JPEG, PNG or WebP image." });
    const book = await pool.query("SELECT 1 FROM shelf_books WHERE id = $1", [id]);
    if (!book.rowCount) return res.status(404).json({ error: "Book not found." });
    await pool.query(
      `INSERT INTO book_covers (book_id, mime, data) VALUES ($1, $2, $3)
       ON CONFLICT (book_id) DO UPDATE SET mime = $2, data = $3, updated_at = now()`,
      [id, mime, data],
    );
    // The version in the address makes phones fetch the new picture instead of a cached one.
    const r = await pool.query(
      "UPDATE shelf_books SET cover_url = $2, updated_at = now() WHERE id = $1 RETURNING *",
      [id, `/api/covers/${id}?v=${Date.now()}`],
    );
    res.json(toBook(r.rows[0]));
  },
);

api.get("/covers/:id", async (req, res) => {
  const r = await pool.query("SELECT mime, data FROM book_covers WHERE book_id = $1", [Number(req.params.id)]);
  if (!r.rowCount) return res.status(404).end();
  res.set("Content-Type", r.rows[0].mime);
  res.set("Cache-Control", "private, max-age=31536000, immutable");
  res.send(r.rows[0].data);
});

api.delete("/books/:id", async (req, res) => {
  const r = await pool.query("DELETE FROM shelf_books WHERE id = $1", [Number(req.params.id)]);
  if (!r.rowCount) return res.status(404).json({ error: "Book not found." });
  res.status(204).end();
});
