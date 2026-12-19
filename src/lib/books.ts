import type { BookPatch, ShelfBook, Status } from "../../shared/types.ts";

/** Today's date in the reader's own time zone, as YYYY-MM-DD. */
export function today(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

export function formatDate(d: string | null): string {
  if (!d) return "";
  return new Date(d + "T12:00:00").toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" });
}

/** "ינואר 2026" */
export function monthYear(d: string): string {
  return new Date(d + "T12:00:00").toLocaleDateString("he-IL", { month: "long", year: "numeric" });
}

/** Estimated reading time at about a page a minute. */
export function readingTime(pages: number | null): { h: number; m: number } | null {
  if (!pages) return null;
  return { h: Math.floor(pages / 60), m: pages % 60 };
}

/** Fill in sensible dates when a book moves to a new status. */
export function statusPatch(book: Pick<ShelfBook, "startedAt" | "finishedAt">, status: Status): BookPatch {
  const patch: BookPatch = { status };
  if (status === "reading" && !book.startedAt) patch.startedAt = today();
  if ((status === "read" || status === "dnf") && !book.finishedAt) patch.finishedAt = today();
  if (status === "reading" || status === "want_to_read") patch.finishedAt = null;
  if (status === "want_to_read") patch.startedAt = null;
  return patch;
}

export const authorLine = (authors: string[]) =>
  authors.length > 2 ? `${authors[0]} ואחרים` : authors.join(", ") || "מחבר לא ידוע";

// ---- How a book looks standing on the shelf -------------------------------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Pastel spine colours, drawn with a black outline */
const PASTELS = [
  "#d4a491", "#f0b48a", "#e0a090", "#8fcfdc", "#e8cfa8", "#efa8b8", "#c9c9c9", "#f0c987",
  "#f2bca5", "#ecc9a4", "#dfe8b8", "#b9d7b0", "#c6b8e6", "#f6dc82", "#a9c8ee", "#f4b6c8",
];

export interface SpineLook {
  bg: string;
  width: number;
  height: number;
  tilt: number;
}

export function spineLook(book: Pick<ShelfBook, "title" | "authors" | "pageCount">): SpineLook {
  const h = hash(book.title + "|" + book.authors.join(","));
  const pages = book.pageCount ?? 180 + (h % 260);
  const tilts = [0, 0, 0, -1.5, 1.2, 0, -0.8, 2];
  return {
    bg: PASTELS[h % PASTELS.length],
    width: Math.round(Math.min(52, Math.max(26, 18 + pages / 16))),
    height: 112 + ((h >>> 5) % 34),
    tilt: tilts[(h >>> 9) % tilts.length],
  };
}

/** Bookmark ribbon colours under a card's cover */
export const RIBBONS = ["#c8175d", "#ffe45c", "#8fcfdc", "#b9d7b0", "#c6b8e6", "#f0b48a"];
export const ribbonFor = (id: number) => RIBBONS[id % RIBBONS.length];
