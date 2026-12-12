import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Search } from "lucide-react";
import type { ShelfBook } from "../../shared/types.ts";
import { useBooks } from "../lib/api.ts";
import { Shelf } from "../components/Shelf.tsx";
import { BookDrawer } from "../components/BookDrawer.tsx";
import { greeting } from "../owner.ts";

type SortKey = "finished" | "title" | "author" | "rating";
const SORTS: Record<SortKey, string> = { finished: "Date finished", title: "Title", author: "Author", rating: "Rating" };

const byFinished = (a: ShelfBook, b: ShelfBook) => (b.finishedAt ?? "").localeCompare(a.finishedAt ?? "");
const sorters: Record<SortKey, (a: ShelfBook, b: ShelfBook) => number> = {
  finished: byFinished,
  title: (a, b) => a.title.localeCompare(b.title),
  author: (a, b) =>
    (a.authors[0]?.split(" ").at(-1) ?? "").localeCompare(b.authors[0]?.split(" ").at(-1) ?? "") ||
    a.title.localeCompare(b.title),
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byFinished(a, b),
};

export function ShelfPage() {
  const { data: books = [], isLoading, error } = useBooks();
  const [openId, setOpenId] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<SortKey>("finished");
  const open = books.find((b) => b.id === openId) ?? null;

  const shelves = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const visible = f
      ? books.filter((b) => b.title.toLowerCase().includes(f) || b.authors.some((a) => a.toLowerCase().includes(f)))
      : books;
    const of = (s: ShelfBook["status"]) => visible.filter((b) => b.status === s);
    const read = of("read").sort(sorters[sort]);
    // When sorted by date, give every year its own shelf, like a reading diary.
    const readGroups =
      sort === "finished"
        ? Object.entries(
            Object.groupBy(read, (b: ShelfBook) => b.finishedAt?.slice(0, 4) ?? "Undated") as Record<string, ShelfBook[]>,
          ).sort(([a], [b]) => (a === "Undated" ? 1 : b === "Undated" ? -1 : b.localeCompare(a)))
        : [["All", read] as [string, ShelfBook[]]];
    return {
      reading: of("reading").sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? "")),
      toRead: of("want_to_read").sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      dnf: of("dnf"),
      read,
      readGroups,
    };
  }, [books, filter, sort]);

  if (isLoading) return <p className="text-muted">Dusting the shelves…</p>;
  if (error) return <p className="text-accent">Couldn't load your books: {error.message}</p>;

  if (books.length === 0) {
    return (
      <div className="text-center py-20">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold">{greeting()}</h1>
        <p className="font-serif text-xl mt-2">Your bookcase is empty.</p>
        <p className="text-muted mt-3 mb-8">Search millions of books and put the first one on your shelf.</p>
        <Link to="/add" className="inline-block rounded-full bg-accent text-paper px-6 py-3 font-medium hover:bg-accent-dark">
          Add your first book
        </Link>
      </div>
    );
  }

  const openBook = (b: ShelfBook) => setOpenId(b.id);
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">{greeting()}</h1>
          <p className="text-muted mt-1">
          <strong className="text-ink">{books.filter((b) => b.status === "read").length}</strong> read ·{" "}
          <strong className="text-ink">{books.filter((b) => b.status === "reading").length}</strong> reading ·{" "}
          <strong className="text-ink">{books.filter((b) => b.status === "want_to_read").length}</strong> to read
          </p>
        </div>
        <label className="relative block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            type="search"
            enterKeyHint="search"
            dir="auto"
            placeholder="Find on your shelves"
            className="rounded-full border border-line bg-paper pl-9 pr-4 py-2.5 w-full sm:w-64"
          />
        </label>
      </div>

      <Shelf
        title="Currently reading"
        books={shelves.reading}
        onOpen={openBook}
        faceOut
        empty="Nothing on the go. Pick something from your to-read pile."
      />
      <Shelf title="To read" subtitle={`${shelves.toRead.length} waiting`} books={shelves.toRead} onOpen={openBook} />

      {shelves.readGroups.map(([group, list], i) => (
        <Shelf
          key={group}
          title={group === "All" ? "Read" : `Read in ${group}`}
          subtitle={`${list.length} book${list.length === 1 ? "" : "s"}`}
          books={list}
          onOpen={openBook}
          actions={
            i === 0 && (
              <label className="text-sm text-muted">
                Sort by{" "}
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="ml-1 rounded-md border border-line bg-paper px-2 py-1 text-ink"
                >
                  {Object.entries(SORTS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
            )
          }
        />
      ))}
      {shelves.read.length === 0 && <Shelf title="Read" books={[]} onOpen={openBook} />}

      {shelves.dnf.length > 0 && <Shelf title="Did not finish" books={shelves.dnf} onOpen={openBook} />}

      {open && <BookDrawer book={open} onClose={() => setOpenId(null)} />}
    </>
  );
}
