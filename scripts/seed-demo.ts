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
  started?: string, finished?: string, rating?: number, subject?: string, notes?: string];
const books: Row[] = [
  ["כנופיית המפציצים", "מלקולם גלדוול", 240, 2021, "reading", "2026-12-08", undefined, undefined, "היסטוריה"],
  ["סוקרטס אקספרס", "אריק וייס", 256, 2025, "read", "2026-11-20", "2026-12-02", 4.5, "עיון • פילוסופיה", "ספר שמחזיר את הפילוסופיה לחיי היומיום. כל פרק — רכבת אחרת."],
  ["בתוככי הרייך השלישי", "אלברט שפאר", 640, 2025, "read", "2026-09-15", "2026-11-10", 4, "היסטוריה • זיכרונות"],
  ["וייטנאם: טרגדיה אפית", "מקס הייסטינגס", 896, 2021, "read", "2026-07-01", "2026-09-05", 5, "היסטוריה"],
  ["סיפור על אהבה וחושך", "עמוס עוז", 584, 2002, "read", "2026-05-20", "2026-06-25", 5, "פרוזה • זיכרונות", "הפרק על אמא שלו שבר אותי."],
  ["קיצור תולדות האנושות", "יובל נח הררי", 443, 2011, "read", "2026-04-02", "2026-05-10", 4, "עיון"],
  ["מיכאל שלי", "עמוס עוז", 232, 1968, "read", "2026-03-01", "2026-03-12", 3.5, "פרוזה"],
  ["Piranesi", "Susanna Clarke", 272, 2020, "read", "2026-02-02", "2026-02-09", 5, "Fiction"],
  ["אחד היה ברחוב", "יהודה עמיחי", 120, 1985, "read", "2026-01-05", "2026-01-16", 4, "שירה"],
  ["תמול שלשום", "ש״י עגנון", 607, 1945, "read", "2025-10-03", "2025-11-19", 4.5, "פרוזה"],
  ["The Road", "Cormac McCarthy", 287, 2006, "read", "2025-08-01", "2025-08-06", 4, "Fiction"],
  ["אלטנוילנד", "בנימין זאב הרצל", 310, 1902, "read", "2025-05-01", "2025-05-22", 3, "פרוזה"],
  ["החיים כמשל", "פנחס שדה", 352, 1958, "read", "2025-02-08", "2025-03-02", 4.5, "פרוזה"],
  ["רודף העפיפונים", "חאלד חוסייני", 371, 2003, "dnf", "2025-06-01", "2025-06-20"],
  ["מלחמה ושלום", "לב טולסטוי", 1225, 1869, "want_to_read"],
  ["האחים קרמזוב", "פיודור דוסטויבסקי", 796, 1880, "want_to_read"],
  ["שירה", "ש״י עגנון", 640, 1971, "want_to_read"],
  ["Wolf Hall", "Hilary Mantel", 653, 2009, "want_to_read"],
  ["מאה שנים של בדידות", "גבריאל גרסיה מרקס", 417, 1967, "want_to_read"],
];

await pool.query("DELETE FROM shelf_books WHERE source = 'manual' AND source_id LIKE 'demo-%'");
let n = 0;
for (const [title, author, pages, year, status, started, finished, rating, subject, notes] of books) {
  await pool.query(
    `INSERT INTO shelf_books (source, source_id, title, authors, page_count, published_year, status,
       started_at, finished_at, rating, subjects, notes)
     VALUES ('manual', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [`demo-${n++}`, title, [author], pages, year, status, started ?? null, finished ?? null, rating ?? null,
      subject ? [subject] : [], notes ?? null],
  );
}
console.log(`Added ${books.length} demo books.`);
await pool.end();
