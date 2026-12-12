export const STATUSES = ["want_to_read", "reading", "read", "dnf"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  want_to_read: "To read",
  reading: "Reading",
  read: "Read",
  dnf: "Did not finish",
};

/** A book as returned by the worldwide-database search. */
export interface SearchResult {
  source: "openlibrary" | "google" | "manual";
  sourceId: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  coverUrl: string | null;
  pageCount: number | null;
  publishedYear: number | null;
  publisher: string | null;
  isbn: string | null;
  subjects: string[];
}

/** A book on the user's shelf. Dates are YYYY-MM-DD strings. */
export interface ShelfBook extends SearchResult {
  id: number;
  description: string | null;
  status: Status;
  rating: number | null;
  notes: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NewBook = SearchResult & {
  status: Status;
  startedAt?: string | null;
  finishedAt?: string | null;
};

export type BookPatch = Partial<
  Pick<ShelfBook, "status" | "rating" | "notes" | "startedAt" | "finishedAt" | "pageCount" | "coverUrl">
>;
