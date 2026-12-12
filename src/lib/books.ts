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
  return new Date(d + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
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
  authors.length > 2 ? `${authors[0]} and others` : authors.join(" & ") || "Unknown author";

// ---- How a book looks standing on the shelf -------------------------------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Book-cloth colours: [background, text] */
const CLOTH: [string, string][] = [
  ["#7a2e2a", "#f3e6cf"], ["#284b63", "#f1e7d2"], ["#2f5d50", "#f0e4c8"], ["#c99a3d", "#2b1d14"],
  ["#e8dcc4", "#3a2a1e"], ["#1f2a2e", "#d9b86a"], ["#5b3a6b", "#f2e5d0"], ["#8a4f2a", "#f6e9d2"],
  ["#3e6d8c", "#f7efe0"], ["#a8452f", "#fbeedb"], ["#4a5a2c", "#efe3c2"], ["#d9c7a3", "#3b2416"],
  ["#2c3e50", "#e8c87a"], ["#6e1f3a", "#f3dfc5"], ["#b8663a", "#2b1d14"], ["#d7d2c4", "#7a2e2a"],
];

export interface SpineLook {
  bg: string;
  fg: string;
  width: number;
  height: number;
  style: "bands" | "label" | "plain" | "foil";
}

export function spineLook(book: Pick<ShelfBook, "title" | "authors" | "pageCount">): SpineLook {
  const h = hash(book.title + "|" + book.authors.join(","));
  const [bg, fg] = CLOTH[h % CLOTH.length];
  const pages = book.pageCount ?? 180 + (h % 260);
  return {
    bg,
    fg,
    width: Math.round(Math.min(64, Math.max(22, 14 + pages / 13))),
    height: 150 + ((h >>> 5) % 42),
    style: (["bands", "label", "plain", "foil"] as const)[(h >>> 9) % 4],
  };
}
