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
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold">Add a book</h1>
      <p className="text-muted mt-2">Search by title, author or ISBN, in Hebrew or any other language, across Google Books and Open Library.</p>

      <label className="relative block mt-6">
        <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          enterKeyHint="search"
          autoCorrect="off"
          dir="auto"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. כנופיית המפציצים, or The Left Hand of Darkness"
          className="w-full rounded-2xl border border-line bg-paper pl-12 pr-12 py-3.5 sm:py-4 text-lg shadow-sm"
        />
        {search.isFetching && <Loader2 className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-muted" />}
      </label>

      {search.isError && <p className="text-accent mt-4">{search.error.message}</p>}
      {search.data?.length === 0 && !search.isFetching && (
        <p className="text-muted mt-6">No books found for "{query}". You can add it by hand below.</p>
      )}

      <ul className="mt-6 divide-y divide-line">
        {search.data?.map((r) => (
          <ResultRow key={`${r.source}${r.sourceId}`} result={r} existing={onShelf(r)?.status} />
        ))}
      </ul>

      <div className="mt-10 border-t border-line pt-6">
        {manual ? (
          <ManualForm onDone={() => setManual(false)} />
        ) : (
          <button onClick={() => setManual(true)} className="inline-flex items-center gap-2 min-h-11 text-muted hover:text-ink cursor-pointer">
            <PenLine className="w-4 h-4" /> Can't find it? Add a book by hand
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
      <Cover book={result} className="w-16 h-24 shrink-0 rounded-[2px] shadow" />
      <div className="min-w-0 flex-1">
        <div dir="auto" className="font-serif text-lg font-semibold leading-snug">
          {result.title}
          {result.subtitle && <span className="font-normal text-muted">: {result.subtitle}</span>}
        </div>
        <div dir="auto" className="text-sm">{authorLine(result.authors)}</div>
        <Meta
          className="text-xs text-muted mt-0.5"
          parts={[result.publisher, result.publishedYear, result.pageCount && `${result.pageCount} pages`]}
        />
        {add.isError && <div className="text-sm text-accent mt-1">{add.error.message}</div>}
        <div className="mt-2.5">
          {status ? (
            <span className="inline-flex items-center gap-1.5 min-h-9 text-sm text-[#2f5d50] font-medium">
              <Check className="w-4 h-4" /> On your shelf: {STATUS_LABELS[status]}
            </span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {ADD_AS.map((s) => (
                <button
                  key={s}
                  disabled={add.isPending}
                  onClick={() => addAs(s)}
                  className="min-h-10 rounded-full border border-line bg-paper px-3.5 text-sm font-medium active:bg-ink active:text-paper hover:bg-ink hover:text-paper hover:border-ink disabled:opacity-50 cursor-pointer"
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
  const input = "mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2";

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
      <label className="sm:col-span-2">Title<input required dir="auto" value={f.title} onChange={set("title")} className={input} /></label>
      <label className="sm:col-span-2">Author(s), separated by commas<input dir="auto" value={f.authors} onChange={set("authors")} className={input} /></label>
      <label className="sm:col-span-2">Publisher<input dir="auto" value={f.publisher} onChange={set("publisher")} className={input} /></label>
      <label>Pages<input type="number" min={1} value={f.pages} onChange={set("pages")} className={input} /></label>
      <label>Year published<input type="number" value={f.year} onChange={set("year")} className={input} /></label>
      <label>Shelf
        <select value={f.status} onChange={set("status")} className={input}>
          {ADD_AS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </label>
      <div className="flex items-end gap-3">
        <button disabled={add.isPending} className="min-h-11 rounded-full bg-accent text-paper px-5 font-medium hover:bg-accent-dark cursor-pointer">Add book</button>
        <button type="button" onClick={onDone} className="min-h-11 px-2 text-muted cursor-pointer">Cancel</button>
      </div>
      {add.isError && <p className="text-accent sm:col-span-2">{add.error.message}</p>}
    </form>
  );
}
