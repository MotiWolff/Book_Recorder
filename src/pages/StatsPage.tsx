import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ShelfBook } from "../../shared/types.ts";
import { useBooks } from "../lib/api.ts";
import { authorLine, daysBetween, today } from "../lib/books.ts";

const MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];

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
        label: `${n}★`,
        books: rated.filter((b) => Math.ceil(b.rating!) === n).length,
      })),
      topAuthors: [...authors.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6),
      longest: inScope.filter((b) => b.pageCount).sort((a, b) => b.pageCount! - a.pageCount!)[0],
      fastest: withDays.sort((a, b) => daysOf(a)! - daysOf(b)!)[0],
    };
  }, [read, year, years]);

  if (isLoading) return <p className="text-muted py-10">סופר עמודים…</p>;
  const scope = year === "all" ? "מכל הזמנים" : `ב-${year}`;

  return (
    <div>
      <div className="pt-4 sm:pt-8 mb-8 sm:mb-10">
        <div>
          <h1 className="font-hand text-5xl sm:text-6xl leading-tight"><span className="hl">הקריאה שלי במספרים</span></h1>
          <p className="text-muted text-lg mt-3">כל מה שסיימתי, בספירה.</p>
        </div>
        <div className="flex gap-2.5 mt-7 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="תקופה">
          {["all", ...years].map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              aria-pressed={year === y}
              className={`shrink-0 min-h-11 px-5 rounded-full border-2 border-ink font-medium cursor-pointer ${year === y ? "bg-hi text-[#161616]" : "hover:bg-soft"}`}
            >
              {y === "all" ? "הכל" : y}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Tile label="ספרים שנקראו" value={s.count.toString()} />
        <Tile label="עמודים" value={s.pages.toLocaleString()} />
        <Tile label="ימים לספר" value={s.avgDays ? s.avgDays.toFixed(1) : "—"} hint="בממוצע, מהתחלה ועד הסוף" />
        <Tile label="דירוג ממוצע" value={s.avgRating ? `${s.avgRating.toFixed(1)} ★` : "—"} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
        {year === "all" ? (
          <Card title="ספרים בכל שנה">
            <BarPlot data={s.perYear} />
          </Card>
        ) : (
          <Card title={`ספרים בכל חודש, ${year}`}>
            <BarPlot data={s.perMonth} />
          </Card>
        )}
        <Card title={`הדירוגים שלי ${scope}`}>
          <BarPlot data={s.ratings} />
        </Card>
        <Card title={`הסופרים שקראתי הכי הרבה ${scope}`}>
          {s.topAuthors.length === 0 ? (
            <Empty />
          ) : (
            <ul className="space-y-3">
              {s.topAuthors.map(([name, n]) => (
                <li key={name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span dir="auto">{name}</span>
                    <span className="tabular-nums text-muted">{n === 1 ? "ספר אחד" : `${n} ספרים`}</span>
                  </div>
                  <div className="h-3 rounded-full border-2 border-ink">
                    <div className="h-full rounded-full bg-hi" style={{ width: `${(n / s.topAuthors[0][1]) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={`רגעי שיא ${scope}`}>
          <dl className="space-y-4">
            <Highlight label="הספר הארוך ביותר" book={s.longest} detail={s.longest && `${s.longest.pageCount} עמודים`} />
            <Highlight label="נקרא הכי מהר" book={s.fastest} detail={s.fastest && `${daysOf(s.fastest)} ימים`} />
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">עכשיו</dt>
              <dd>
                {books.filter((b) => b.status === "reading").length} בקריאה ·{" "}
                {books.filter((b) => b.status === "want_to_read").length} מחכים לתורם ·{" "}
                {books.filter((b) => b.status === "dnf").length} נזנחו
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
    <div className="rounded-2xl border-2 border-ink p-4 sm:p-5">
      <div className="text-4xl sm:text-5xl font-extrabold tabular-nums leading-none">{value}</div>
      <div className="text-muted mt-2">{label}</div>
      {hint && <div className="text-xs text-muted mt-1">{hint}</div>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-ink p-4 sm:p-5">
      <h2 className="font-hand text-3xl leading-tight mb-4">{title}</h2>
      {children}
    </section>
  );
}

const Empty = () => <p className="text-muted text-sm py-8 text-center">עוד אין ספרים שנקראו בתקופה הזו.</p>;

function BarPlot({ data }: { data: { label: string; books: number }[] }) {
  if (data.every((d) => d.books === 0)) return <Empty />;
  return (
    <>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: -24, left: 4, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="var(--soft)" />
            <XAxis dataKey="label" reversed interval={0} tickLine={false} axisLine={{ stroke: "var(--fg)", strokeWidth: 2 }} tick={{ fill: "var(--muted-c)", fontSize: 11 }} />
            <YAxis orientation="right" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-c)", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "rgb(255 228 92 / .25)" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="rounded-lg bg-ink text-paper text-sm px-3 py-2 shadow-lg">
                    {label}: <strong>{payload[0].value}</strong> ספרים
                  </div>
                ) : null
              }
            />
            <Bar dataKey="books" fill="#ffe45c" radius={[4, 4, 0, 0]} maxBarSize={36} stroke="var(--fg)" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm text-muted">
        <summary className="cursor-pointer">הצגה כטבלה</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-ink/15">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-left tabular-nums">{d.books}</td>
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
            <span dir="auto" className="font-semibold">{book.title}</span>{" "}
            <span className="text-muted">· {authorLine(book.authors)} · {detail}</span>
          </>
        ) : (
          <span className="text-muted">—</span>
        )}
      </dd>
    </div>
  );
}
