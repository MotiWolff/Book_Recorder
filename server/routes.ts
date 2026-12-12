import { Router } from "express";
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
  })
  .partial();

const COLUMNS: Record<string, string> = {
  status: "status",
  rating: "rating",
  notes: "notes",
  startedAt: "started_at",
  finishedAt: "finished_at",
  pageCount: "page_count",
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
  res.json(toBook(r.rows[0]));
});

api.delete("/books/:id", async (req, res) => {
  const r = await pool.query("DELETE FROM shelf_books WHERE id = $1", [Number(req.params.id)]);
  if (!r.rowCount) return res.status(404).json({ error: "Book not found." });
  res.status(204).end();
});
