import { useEffect, useState } from "react";
import { Check, Loader2, PenLine, Search } from "lucide-react";
import { STATUS_LABELS, type SearchResult, type Status } from "../../shared/types.ts";
import { useAddBook, useBooks, useSearch } from "../lib/api.ts";
import { authorLine, today } from "../lib/books.ts";
import { Cover } from "../components/Cover.tsx";
import { Meta } from "../components/Meta.tsx";

const ADD_AS: Status[] = ["want_to_read", "reading", "read"];

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function AddPage() {
  const [q, setQ] = useState("");
  const query = useDebounced(q.trim(), 400);
  const search = useSearch(query);
  const { data: books = [] } = useBooks();
  const [manual, setManual] = useState(false);

  const onShelf = (r: SearchResult) =>
    books.find((b) => b.source === r.source && b.sourceId === r.sourceId && r.sourceId);

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="font-hand text-5xl sm:text-6xl leading-tight pt-4 sm:pt-8"><span className="hl">הוספת ספר</span></h1>
      <p className="text-muted text-lg mt-3">חיפוש לפי שם, סופר או ISBN, בעברית או בכל שפה, ב-Google Books וב-Open Library.</p>

      <label className="relative block mt-6">
        <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          enterKeyHint="search"
          autoCorrect="off"
          dir="auto"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="למשל: כנופיית המפציצים"
          className="w-full rounded-full border-2 border-ink bg-paper pr-12 pl-12 py-3.5 sm:py-4 text-lg shadow-[0_3px_0_var(--fg)] placeholder:text-muted"
        />
        {search.isFetching && <Loader2 className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 animate-spin text-muted" />}
      </label>

      {search.isError && <p className="text-pink mt-4">{search.error.message}</p>}
      {search.data?.length === 0 && !search.isFetching && (
        <p className="text-muted mt-6">לא נמצאו ספרים עבור "{query}". אפשר להוסיף אותו ידנית למטה.</p>
      )}

      <ul className="mt-6 divide-y divide-ink/15">
        {search.data?.map((r) => (
          <ResultRow key={`${r.source}${r.sourceId}`} result={r} existing={onShelf(r)?.status} />
        ))}
      </ul>

      <div className="mt-10 border-t-2 border-ink pt-6">
        {manual ? (
          <ManualForm onDone={() => setManual(false)} />
        ) : (
          <button onClick={() => setManual(true)} className="inline-flex items-center gap-2 min-h-11 text-muted hover:text-ink cursor-pointer">
            <PenLine className="w-4 h-4" /> לא מצאתי? הוספה ידנית
          </button>
        )}
      </div>
    </div>
  );
}

function ResultRow({ result, existing }: { result: SearchResult; existing?: Status }) {
  const add = useAddBook();
  const [added, setAdded] = useState<Status | null>(null);
  const status = existing ?? added;

  const addAs = (s: Status) =>
    add.mutate(
      {
        ...result,
        status: s,
        startedAt: s === "reading" ? today() : null,
        finishedAt: s === "read" ? today() : null,
      },
      { onSuccess: () => setAdded(s) },
    );

  return (
    <li className="flex gap-4 py-4">
      <Cover book={result} className="w-16 h-24 shrink-0 border-2 border-[#161616]" />
      <div className="min-w-0 flex-1">
        <div dir="auto" className="text-lg font-semibold leading-snug">
          {result.title}
          {result.subtitle && <span className="font-normal text-muted">: {result.subtitle}</span>}
        </div>
        <div dir="auto" className="text-sm">{authorLine(result.authors)}</div>
        <Meta
          className="text-xs text-muted mt-0.5"
          parts={[result.publisher, result.publishedYear, result.pageCount && `${result.pageCount} עמודים`]}
        />
        {add.isError && <div className="text-sm text-pink mt-1">{add.error.message}</div>}
        <div className="mt-2.5">
          {status ? (
            <span className="inline-flex items-center gap-1.5 min-h-9 text-sm font-medium">
              <Check className="w-4 h-4" /> <span className="hl">על המדף: {STATUS_LABELS[status]}</span>
            </span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {ADD_AS.map((s) => (
                <button
                  key={s}
                  disabled={add.isPending}
                  onClick={() => addAs(s)}
                  className="min-h-10 rounded-full border-2 border-ink bg-paper px-3.5 text-sm font-medium active:bg-hi active:text-[#161616] hover:bg-hi hover:text-[#161616] disabled:opacity-50 cursor-pointer"
                >
                  + {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function ManualForm({ onDone }: { onDone: () => void }) {
  const add = useAddBook();
  const [f, setF] = useState({ title: "", authors: "", publisher: "", pages: "", year: "", status: "want_to_read" as Status });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });
  const input = "mt-1 w-full rounded-lg border-2 border-ink bg-paper px-3 py-2";

  return (
    <form
      className="grid sm:grid-cols-2 gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate(
          {
            source: "manual",
            sourceId: null,
            title: f.title.trim(),
            subtitle: null,
            authors: f.authors.split(",").map((a) => a.trim()).filter(Boolean),
            coverUrl: null,
            pageCount: Number(f.pages) || null,
            publishedYear: Number(f.year) || null,
            publisher: f.publisher.trim() || null,
            isbn: null,
            subjects: [],
            status: f.status,
            startedAt: f.status === "reading" ? today() : null,
            finishedAt: f.status === "read" ? today() : null,
          },
          { onSuccess: onDone },
        );
      }}
    >
      <label className="sm:col-span-2">שם הספר<input required dir="auto" value={f.title} onChange={set("title")} className={input} /></label>
      <label className="sm:col-span-2">סופר/ים, מופרדים בפסיקים<input dir="auto" value={f.authors} onChange={set("authors")} className={input} /></label>
      <label className="sm:col-span-2">הוצאה<input dir="auto" value={f.publisher} onChange={set("publisher")} className={input} /></label>
      <label>עמודים<input type="number" min={1} value={f.pages} onChange={set("pages")} className={input} /></label>
      <label>שנת הוצאה<input type="number" value={f.year} onChange={set("year")} className={input} /></label>
      <label>מדף
        <select value={f.status} onChange={set("status")} className={input}>
          {ADD_AS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </label>
      <div className="flex items-end gap-3">
        <button disabled={add.isPending} className="min-h-11 rounded-full bg-hi text-[#161616] border-2 border-[#161616] px-5 font-medium shadow-[0_2px_0_#161616] cursor-pointer">הוספה</button>
        <button type="button" onClick={onDone} className="min-h-11 px-2 text-muted cursor-pointer">ביטול</button>
      </div>
      {add.isError && <p className="text-pink sm:col-span-2">{add.error.message}</p>}
    </form>
  );
}
