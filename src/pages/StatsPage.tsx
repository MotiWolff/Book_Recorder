import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ShelfBook } from "../../shared/types.ts";
import { useBooks } from "../lib/api.ts";
import { authorLine, daysBetween, today } from "../lib/books.ts";
import { OWNER } from "../owner.ts";

const ACCENT = "#9c3d2e";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const daysOf = (b: ShelfBook) => (b.startedAt && b.finishedAt ? daysBetween(b.startedAt, b.finishedAt) + 1 : null);

export function StatsPage() {
  const { data: books = [], isLoading } = useBooks();
  const read = books.filter((b) => b.status === "read");
  const years = useMemo(() => {
    const ys = new Set(read.flatMap((b) => (b.finishedAt ? [b.finishedAt.slice(0, 4)] : [])));
    ys.add(today().slice(0, 4));
    return [...ys].sort().reverse();
  }, [read]);
  const [year, setYear] = useState<string>("all");

  const s = useMemo(() => {
    const inScope = year === "all" ? read : read.filter((b) => b.finishedAt?.startsWith(year));
    const durations = inScope.map(daysOf).filter((d): d is number => d !== null && d > 0);
    const rated = inScope.filter((b) => b.rating != null);
    const authors = new Map<string, number>();
    inScope.forEach((b) => b.authors.slice(0, 1).forEach((a) => authors.set(a, (authors.get(a) ?? 0) + 1)));
    const withDays = inScope.filter((b) => (daysOf(b) ?? 0) > 0);
    return {
      count: inScope.length,
      pages: inScope.reduce((n, b) => n + (b.pageCount ?? 0), 0),
      avgDays: avg(durations),
      avgRating: avg(rated.map((b) => b.rating!)),
      perMonth: MONTHS.map((m, i) => ({
        label: m,
        books: inScope.filter((b) => b.finishedAt && Number(b.finishedAt.slice(5, 7)) === i + 1).length,
      })),
      perYear: years
        .slice()
        .reverse()
        .map((y) => ({ label: y, books: read.filter((b) => b.finishedAt?.startsWith(y)).length })),
      ratings: [1, 2, 3, 4, 5].map((n) => ({
        label: `${n} ★`,
        books: rated.filter((b) => Math.ceil(b.rating!) === n).length,
      })),
      topAuthors: [...authors.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6),
      longest: inScope.filter((b) => b.pageCount).sort((a, b) => b.pageCount! - a.pageCount!)[0],
      fastest: withDays.sort((a, b) => daysOf(a)! - daysOf(b)!)[0],
    };
  }, [read, year, years]);

  if (isLoading) return <p className="text-muted">Counting pages…</p>;
  const scope = year === "all" ? "all time" : year;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">{OWNER}'s reading</h1>
          <p className="text-muted mt-1">Everything you've finished, in numbers.</p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-full border border-line bg-paper p-1 text-sm" role="group" aria-label="Period">
          {["all", ...years].map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              aria-pressed={year === y}
              className={`shrink-0 min-h-9 px-3.5 rounded-full cursor-pointer ${year === y ? "bg-ink text-paper" : "hover:bg-line/50"}`}
            >
              {y === "all" ? "All time" : y}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Tile label="Books read" value={s.count.toString()} />
        <Tile label="Pages read" value={s.pages.toLocaleString()} />
        <Tile label="Days per book" value={s.avgDays ? s.avgDays.toFixed(1) : "—"} hint="average, start to finish" />
        <Tile label="Average rating" value={s.avgRating ? `${s.avgRating.toFixed(1)} ★` : "—"} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
        {year === "all" ? (
          <Card title="Books per year">
            <BarPlot data={s.perYear} />
          </Card>
        ) : (
          <Card title={`Books finished each month, ${year}`}>
            <BarPlot data={s.perMonth} />
          </Card>
        )}
        <Card title={`Your ratings, ${scope}`}>
          <BarPlot data={s.ratings} />
        </Card>
        <Card title={`Most-read authors, ${scope}`}>
          {s.topAuthors.length === 0 ? (
            <Empty />
          ) : (
            <ul className="space-y-3">
              {s.topAuthors.map(([name, n]) => (
                <li key={name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span dir="auto">{name}</span>
                    <span className="tabular-nums text-muted">{n} book{n === 1 ? "" : "s"}</span>
                  </div>
                  <div className="h-2 rounded-full bg-line/60">
                    <div className="h-2 rounded-full" style={{ width: `${(n / s.topAuthors[0][1]) * 100}%`, background: ACCENT }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={`Highlights, ${scope}`}>
          <dl className="space-y-4">
            <Highlight label="Longest book" book={s.longest} detail={s.longest && `${s.longest.pageCount} pages`} />
            <Highlight label="Fastest read" book={s.fastest} detail={s.fastest && `${daysOf(s.fastest)} day(s)`} />
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">On the go</dt>
              <dd>
                {books.filter((b) => b.status === "reading").length} reading now ·{" "}
                {books.filter((b) => b.status === "want_to_read").length} waiting to be read ·{" "}
                {books.filter((b) => b.status === "dnf").length} not finished
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-paper border border-line p-4 sm:p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="font-serif text-3xl sm:text-4xl font-semibold mt-1 tabular-nums">{value}</div>
      {hint && <div className="text-xs text-muted mt-1">{hint}</div>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-paper border border-line p-4 sm:p-5">
      <h2 className="font-serif text-xl font-semibold mb-4">{title}</h2>
      {children}
    </section>
  );
}

const Empty = () => <p className="text-muted text-sm py-8 text-center">No finished books in this period yet.</p>;

function BarPlot({ data }: { data: { label: string; books: number }[] }) {
  if (data.every((d) => d.books === 0)) return <Empty />;
  return (
    <>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="#e7dccb" />
            <XAxis dataKey="label" interval={0} tickLine={false} axisLine={{ stroke: "#ddcfbb" }} tick={{ fill: "#6f5d4e", fontSize: 12 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#6f5d4e", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "rgb(156 61 46 / .08)" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="rounded-lg bg-ink text-paper text-sm px-3 py-2 shadow-lg">
                    {label}{/★/.test(String(label)) ? " rating" : ""}: <strong>{payload[0].value}</strong> book{payload[0].value === 1 ? "" : "s"}
                  </div>
                ) : null
              }
            />
            <Bar dataKey="books" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={36} stroke="#fbf7f0" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm text-muted">
        <summary className="cursor-pointer">Show as table</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-line">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-right tabular-nums">{d.books}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

function Highlight({ label, book, detail }: { label: string; book?: ShelfBook; detail?: string | false }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd>
        {book ? (
          <>
            <span dir="auto" className="font-serif font-semibold">{book.title}</span>{" "}
            <span className="text-muted">by {authorLine(book.authors)} · {detail}</span>
          </>
        ) : (
          <span className="text-muted">—</span>
        )}
      </dd>
    </div>
  );
}
