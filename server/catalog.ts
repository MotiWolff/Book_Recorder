// Search the worldwide book databases. Open Library and Google Books are asked
// at the same time and their results merged. Google Books has far more Hebrew
// editions (from Israeli publishers), so for Hebrew searches it comes first.
import type { SearchResult } from "../shared/types.ts";

const UA = "BookRecorder/2.0 (personal reading tracker)";
const TIMEOUT_MS = 7000;
const HEBREW = /[֐-׿]/;

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const host = new URL(url).host;
    if (res.status === 429 && host.includes("googleapis")) {
      throw new Error("Google Books' free daily limit is used up (set GOOGLE_BOOKS_API_KEY to fix this)");
    }
    throw new Error(`${host} answered ${res.status}`);
  }
  return res.json();
}

const pickIsbn = (list: string[] | undefined) =>
  list?.find((i) => i.length === 13) ?? list?.find((i) => i.length === 10) ?? null;

async function searchOpenLibrary(q: string): Promise<SearchResult[]> {
  const fields =
    "key,title,subtitle,author_name,cover_i,number_of_pages_median,first_publish_year,isbn,subject,publisher";
  const data = await getJson(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=20&fields=${fields}`,
  );
  return (data.docs ?? []).map(
    (d: any): SearchResult => ({
      source: "openlibrary",
      sourceId: d.key,
      title: d.title,
      subtitle: d.subtitle ?? null,
      authors: d.author_name ?? [],
      coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
      pageCount: d.number_of_pages_median ?? null,
      publishedYear: d.first_publish_year ?? null,
      publisher: d.publisher?.[0] ?? null,
      isbn: pickIsbn(d.isbn),
      subjects: (d.subject ?? []).slice(0, 8),
    }),
  );
}

async function searchGoogle(q: string): Promise<SearchResult[]> {
  const isIsbn = /^\d{9}[\dX]$|^\d{13}$/.test(q.replace(/-/g, ""));
  const query = isIsbn ? `isbn:${q.replace(/-/g, "")}` : q;
  const key = process.env.GOOGLE_BOOKS_API_KEY ? `&key=${process.env.GOOGLE_BOOKS_API_KEY}` : "";
  const data = await getJson(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=30&printType=books${key}`,
  );
  return (data.items ?? []).map((item: any): SearchResult => {
    const v = item.volumeInfo ?? {};
    const ids: { type: string; identifier: string }[] = v.industryIdentifiers ?? [];
    return {
      source: "google",
      sourceId: item.id,
      title: v.title,
      subtitle: v.subtitle ?? null,
      authors: v.authors ?? [],
      coverUrl: v.imageLinks?.thumbnail?.replace(/^http:/, "https:").replace("&edge=curl", "") ?? null,
      pageCount: v.pageCount || null,
      publishedYear: v.publishedDate ? Number(String(v.publishedDate).slice(0, 4)) || null : null,
      publisher: v.publisher ?? null,
      isbn:
        ids.find((i) => i.type === "ISBN_13")?.identifier ??
        ids.find((i) => i.type === "ISBN_10")?.identifier ??
        null,
      subjects: v.categories ?? [],
    };
  });
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export async function searchBooks(q: string): Promise<SearchResult[]> {
  const hebrew = HEBREW.test(q);
  const sources = hebrew ? [searchGoogle, searchOpenLibrary] : [searchOpenLibrary, searchGoogle];
  const settled = await Promise.allSettled(sources.map((s) => s(q)));

  const errors: string[] = [];
  const seen = new Set<string>();
  const merged: SearchResult[] = [];
  for (const r of settled) {
    if (r.status === "rejected") {
      errors.push(r.reason instanceof Error ? r.reason.message : String(r.reason));
      continue;
    }
    for (const book of r.value) {
      if (!book.title) continue;
      // The same edition can come from both sources: keep the first one.
      const key = book.isbn ?? `${norm(book.title)}|${norm(book.authors[0] ?? "")}|${book.publishedYear ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(book);
    }
  }
  // For a Hebrew search, books with Hebrew titles go to the top.
  if (hebrew) merged.sort((a, b) => Number(HEBREW.test(b.title)) - Number(HEBREW.test(a.title)));

  if (!merged.length && errors.length) throw new Error(`Book search is unavailable: ${errors.join("; ")}`);
  return merged.slice(0, 40);
}

/** Best-effort: fetch a book's description when it's added to the shelf. */
export async function fetchDescription(source: string, sourceId: string | null): Promise<string | null> {
  if (!sourceId) return null;
  try {
    if (source === "openlibrary" && sourceId.startsWith("/works/")) {
      const w = await getJson(`https://openlibrary.org${sourceId}.json`);
      const d = typeof w.description === "string" ? w.description : w.description?.value;
      return d ?? null;
    }
    if (source === "google") {
      const key = process.env.GOOGLE_BOOKS_API_KEY ? `?key=${process.env.GOOGLE_BOOKS_API_KEY}` : "";
      const g = await getJson(`https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(sourceId)}${key}`);
      const html: string | undefined = g.volumeInfo?.description;
      return html ? html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null;
    }
  } catch {
    /* description is optional */
  }
  return null;
}
