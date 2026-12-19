import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Search } from "lucide-react";
import type { ShelfBook } from "../../shared/types.ts";
import { useBooks } from "../lib/api.ts";
import { Bookcase, type ShelfRow } from "../components/Bookcase.tsx";
import { BookCard } from "../components/BookCard.tsx";
import { BookDrawer } from "../components/BookDrawer.tsx";
import { Cover } from "../components/Cover.tsx";
import { authorLine, today } from "../lib/books.ts";
import { OWNER } from "../owner.ts";

const year = (b: ShelfBook) => b.finishedAt?.slice(0, 4) ?? "ללא תאריך";
const byFinished = (a: ShelfBook, b: ShelfBook) => (b.finishedAt ?? "").localeCompare(a.finishedAt ?? "");

export function ShelfPage() {
  const { data: books = [], isLoading, error } = useBooks();
  const [openId, setOpenId] = useState<number | null>(null);
  const [scope, setScope] = useState<string>("all");
  const [filter, setFilter] = useState("");
  const open = books.find((b) => b.id === openId) ?? null;

  const v = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const match = (b: ShelfBook) =>
      !f || b.title.toLowerCase().includes(f) || b.authors.some((a) => a.toLowerCase().includes(f));
    const read = books.filter((b) => b.status === "read");
    // Card numbers count every book read, oldest first, like a borrower's card.
    const numbers = new Map(
      [...read].sort((a, b) => (a.finishedAt ?? "").localeCompare(b.finishedAt ?? "") || a.id - b.id).map((b, i) => [b.id, i + 1]),
    );
    const years = [...new Set(read.map(year))].sort((a, b) => (a === "ללא תאריך" ? 1 : b === "ללא תאריך" ? -1 : b.localeCompare(a)));
    const inScope = (b: ShelfBook) => scope === "all" || year(b) === scope;
    const readShown = read.filter((b) => inScope(b) && match(b)).sort(byFinished);
    const reading = books.filter((b) => b.status === "reading" && match(b));
    const toRead = books.filter((b) => b.status === "want_to_read" && match(b)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const dnf = books.filter((b) => b.status === "dnf" && inScope(b) && match(b));

    const rows: ShelfRow[] = (scope === "all" ? years : [scope]).map((y) => ({
      label: y,
      books: readShown.filter((b) => year(b) === y),
    }));
    if (scope === "all" && !years.includes(today().slice(0, 4))) {
      rows.unshift({ label: today().slice(0, 4), books: [], empty: "הספר הראשון של השנה עוד מחכה." });
    }
    if (dnf.length) rows.push({ label: "נזנחו", books: dnf });

    const counted = readShown;
    const pages = counted.reduce((n, b) => n + (b.pageCount ?? 0), 0);
    return {
      years,
      rows,
      reading,
      toRead,
      cards: [...(scope === "all" || scope === today().slice(0, 4) ? reading : []), ...readShown, ...dnf],
      numbers,
      stats: { books: counted.length, pages, hours: Math.round(pages / 60) },
    };
  }, [books, scope, filter]);

  if (isLoading) return <p className="text-muted py-10">מנגב אבק מהמדפים…</p>;
  if (error) return <p className="text-pink py-10">לא הצלחתי לטעון את הספרים: {error.message}</p>;

  if (books.length === 0) {
    return (
      <div className="py-16">
        <h1 className="font-hand text-5xl sm:text-6xl leading-tight"><span className="hl">הספרייה של {OWNER}</span></h1>
        <p className="text-muted text-lg mt-4">המדפים עוד ריקים. אפשר לחפש מיליוני ספרים, בעברית ובכל שפה.</p>
        <Link to="/add" className="inline-block mt-8 bg-hi text-[#161616] border-2 border-[#161616] rounded-full px-6 py-3 font-medium shadow-[0_3px_0_#161616]">
          להוספת הספר הראשון
        </Link>
      </div>
    );
  }

  const openBook = (b: ShelfBook) => setOpenId(b.id);
  const goToCard = (b: ShelfBook) => {
    const el = document.getElementById(`book-${b.id}`);
    if (el) el.scrollIntoView({ block: "start" });
    else openBook(b);
  };
  const title = scope === "all" ? `הספרייה של ${OWNER}` : `הספרייה של ${scope}`;

  return (
    <>
      <section className="pt-4 sm:pt-8">
        <h1 className="font-hand text-[3.2rem] sm:text-7xl leading-[1.1]">
          <span className="hl">{title}</span>
        </h1>
        <p className="text-muted text-lg sm:text-xl mt-3">כל ספר שקראתי, בכרטיס קורא משלו.</p>

        <div className="flex gap-2.5 mt-7 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="תקופה">
          {["all", ...v.years].map((y) => (
            <button
              key={y}
              onClick={() => setScope(y)}
              aria-pressed={scope === y}
              className={`shrink-0 min-h-11 px-5 rounded-full border-2 border-ink font-medium cursor-pointer ${
                scope === y ? "bg-hi text-[#161616]" : "hover:bg-soft"
              }`}
            >
              {y === "all" ? "הכל" : y}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:flex gap-x-4 sm:gap-x-14 mt-7">
          <Stat value={v.stats.books} label="ספרים" />
          <Stat value={v.stats.pages} label="עמודים" />
          <Stat value={v.stats.hours} label="שעות קריאה (משוער)" />
        </div>
      </section>

      <Bookcase reading={scope === "all" || scope === today().slice(0, 4) ? v.reading : []} rows={v.rows} onOpen={goToCard} />

      <section className="mt-14" aria-labelledby="cards-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="cards-title" className="font-hand text-4xl sm:text-5xl leading-none"><span className="hl">הכרטיסים</span></h2>
          <label className="relative block w-full sm:w-64">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              type="search"
              enterKeyHint="search"
              dir="auto"
              placeholder="חיפוש לפי שם או סופר"
              className="w-full rounded-full border-2 border-ink bg-paper pr-10 pl-4 py-2.5 placeholder:text-muted"
            />
          </label>
        </div>
        {v.cards.length === 0 ? (
          <p className="text-muted mt-8">אין כאן ספרים{filter ? ` שמתאימים ל"${filter}"` : ""}.</p>
        ) : (
          <div className="grid lg:grid-cols-2 gap-x-12 gap-y-16 mt-10">
            {v.cards.map((b, i) => (
              <BookCard key={b.id} book={b} index={i} number={v.numbers.get(b.id) ?? null} onOpen={() => openBook(b)} />
            ))}
          </div>
        )}
      </section>

      {v.toRead.length > 0 && (
        <section className="mt-16" aria-labelledby="pile-title">
          <h2 id="pile-title" className="font-hand text-4xl sm:text-5xl leading-none"><span className="hl">הערימה ליד המיטה</span></h2>
          <p className="text-muted mt-2">{v.toRead.length} ספרים מחכים לתורם.</p>
          <ul className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-x-4 gap-y-6 mt-6">
            {v.toRead.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => openBook(b)} className="block w-full text-start cursor-pointer group">
                  <Cover book={b} className="w-full aspect-[2/3] border-2 border-[#161616] group-hover:-translate-y-1 transition-transform" />
                  <span dir="auto" className="block text-sm font-medium mt-2 leading-snug line-clamp-2">{b.title}</span>
                  <span dir="auto" className="block text-xs text-muted line-clamp-1">{authorLine(b.authors)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-16 pt-4 border-t border-ink/20 text-sm text-muted space-y-1">
        <p>זמן קריאה משוער: בערך דקה לעמוד.</p>
        <p>הנתונים על הספרים מגיעים מ-Google Books ומ-Open Library.</p>
      </footer>

      {open && <BookDrawer book={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="text-[2.1rem] sm:text-6xl font-extrabold tabular-nums leading-none">{value.toLocaleString()}</div>
      <div className="text-muted text-sm sm:text-base mt-2 leading-snug">{label}</div>
    </div>
  );
}
