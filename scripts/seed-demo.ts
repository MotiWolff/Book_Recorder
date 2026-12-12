// Fills a LOCAL database with sample books so you can see the shelf without
// searching. Refuses to run against anything but localhost.
import "dotenv/config";

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  console.error("seed:demo only runs against a local database.");
  process.exit(1);
}
const { pool, migrate } = await import("../server/db.ts");
await migrate();

type Row = [title: string, author: string, pages: number, year: number, status: string,
  started?: string, finished?: string, rating?: number];
const books: Row[] = [
  ["The Left Hand of Darkness", "Ursula K. Le Guin", 304, 1969, "reading", "2026-12-01"],
  ["Middlemarch", "George Eliot", 880, 1871, "reading", "2026-11-18"],
  ["Piranesi", "Susanna Clarke", 272, 2020, "read", "2026-11-02", "2026-11-09", 5],
  ["The Remains of the Day", "Kazuo Ishiguro", 258, 1989, "read", "2026-10-12", "2026-10-20", 4.5],
  ["Klara and the Sun", "Kazuo Ishiguro", 303, 2021, "read", "2026-09-01", "2026-09-14", 4],
  ["Educated", "Tara Westover", 352, 2018, "read", "2026-08-03", "2026-08-15", 4],
  ["The Name of the Rose", "Umberto Eco", 536, 1980, "read", "2026-06-10", "2026-07-21", 3.5],
  ["Pachinko", "Min Jin Lee", 496, 2017, "read", "2026-05-01", "2026-05-24", 4.5],
  ["Stoner", "John Williams", 288, 1965, "read", "2026-04-02", "2026-04-11", 5],
  ["The Overstory", "Richard Powers", 502, 2018, "read", "2026-02-14", "2026-03-20", 4],
  ["Never Let Me Go", "Kazuo Ishiguro", 288, 2005, "read", "2026-01-05", "2026-01-16", 4.5],
  ["Sapiens", "Yuval Noah Harari", 443, 2011, "read", "2026-01-17", "2026-02-10", 3],
  ["Beloved", "Toni Morrison", 324, 1987, "read", "2025-11-03", "2025-11-19", 5],
  ["The Road", "Cormac McCarthy", 287, 2006, "read", "2025-10-01", "2025-10-06", 4],
  ["Dune", "Frank Herbert", 688, 1965, "read", "2025-07-01", "2025-08-02", 4.5],
  ["Normal People", "Sally Rooney", 266, 2018, "read", "2025-05-10", "2025-05-15", 3.5],
  ["The Hobbit", "J. R. R. Tolkien", 310, 1937, "read", "2025-03-01", "2025-03-12", 4],
  ["A Gentleman in Moscow", "Amor Towles", 462, 2016, "read", "2025-01-08", "2025-02-02", 4.5],
  ["Thinking, Fast and Slow", "Daniel Kahneman", 499, 2011, "dnf", "2025-06-01", "2025-06-20"],
  ["War and Peace", "Leo Tolstoy", 1225, 1869, "want_to_read"],
  ["The Brothers Karamazov", "Fyodor Dostoevsky", 796, 1880, "want_to_read"],
  ["Mrs Dalloway", "Virginia Woolf", 194, 1925, "want_to_read"],
  ["The Dispossessed", "Ursula K. Le Guin", 387, 1974, "want_to_read"],
  ["Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", 401, 2022, "want_to_read"],
  ["One Hundred Years of Solitude", "Gabriel García Márquez", 417, 1967, "want_to_read"],
  ["Small Things Like These", "Claire Keegan", 116, 2021, "want_to_read"],
  ["The Master and Margarita", "Mikhail Bulgakov", 384, 1967, "want_to_read"],
  ["Anna Karenina", "Leo Tolstoy", 864, 1878, "want_to_read"],
  ["Wolf Hall", "Hilary Mantel", 653, 2009, "want_to_read"],
];

await pool.query("DELETE FROM shelf_books WHERE source = 'manual' AND notes = '[demo]'");
for (const [title, author, pages, year, status, started, finished, rating] of books) {
  await pool.query(
    `INSERT INTO shelf_books (source, title, authors, page_count, published_year, status,
       started_at, finished_at, rating, notes)
     VALUES ('manual', $1, $2, $3, $4, $5, $6, $7, $8, '[demo]')`,
    [title, [author], pages, year, status, started ?? null, finished ?? null, rating ?? null],
  );
}
console.log(`Added ${books.length} demo books.`);
await pool.end();
