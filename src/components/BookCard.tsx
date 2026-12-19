import { useState } from "react";
import { PenLine, Star } from "lucide-react";
import { STATUS_LABELS, type ShelfBook } from "../../shared/types.ts";
import { authorLine, daysBetween, formatDate, monthYear, readingTime, ribbonFor, today } from "../lib/books.ts";
import { Cover } from "./Cover.tsx";
import { Meta } from "./Meta.tsx";
import { OWNER } from "../owner.ts";

/** One book: a taped-in cover and a library card that flips over to show what Moti thought. */
export function BookCard({ book, number, index, onOpen }: { book: ShelfBook; number: number | null; index: number; onOpen: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const time = readingTime(book.pageCount);
  const days = book.startedAt && book.finishedAt ? daysBetween(book.startedAt, book.finishedAt) + 1 : null;
  const tag = book.subjects[0];
  const tilt = index % 2 ? "rotate-2" : "-rotate-2";

  return (
    <article id={`book-${book.id}`} className="scroll-mt-24 grid grid-cols-[auto_1fr] gap-x-5 sm:gap-x-7 gap-y-5">
      <button type="button" onClick={onOpen} className={`relative self-start mt-3 cursor-pointer sm:row-span-2 ${tilt}`} aria-label={`עריכת ${book.title}`}>
        <Cover book={book} className="w-[104px] h-[156px] sm:w-[132px] sm:h-[198px] border-2 border-[#161616] shadow-[3px_4px_0_rgb(0_0_0/.12)]" />
        <span className="tape" aria-hidden />
        <span className="ribbon left-4" style={{ background: ribbonFor(book.id) }} aria-hidden />
      </button>

      <div className="min-w-0 pt-2">
        <p dir="auto" className="text-pink text-sm font-medium">
          {tag ? <bdi>{tag}</bdi> : STATUS_LABELS[book.status]}
        </p>
        <h3 dir="auto" className="font-hand text-[2rem] sm:text-[2.4rem] leading-[1.05] mt-1">
          <button type="button" onClick={onOpen} className="text-start cursor-pointer hover:underline decoration-2 underline-offset-4">
            {book.title}
          </button>
        </h3>
        {book.subtitle && <p dir="auto" className="text-muted text-sm mt-1 line-clamp-2">{book.subtitle}</p>}
        <p dir="auto" className="text-lg mt-1">{authorLine(book.authors)}</p>
        <Meta className="text-sm text-muted mt-0.5" parts={[book.publisher && `הוצאה: ${book.publisher}`]} />
      </div>

      <div className="col-span-2 sm:col-span-1 sm:col-start-2 relative pb-4 self-start">
        <div className={`flip ${flipped ? "flipped" : ""}`}>
          <div className="flip-inner">
            {/* front: the library card */}
            <div className="front bg-card text-card-ink border-2 border-current rounded-[3px] shadow-[3px_3px_0_rgb(0_0_0/.1)]" aria-hidden={flipped}>
              <div className="flex items-baseline justify-between px-4 pt-3 pb-1.5 border-b border-current">
                <span className="font-hand text-2xl leading-none">כרטיס ספר</span>
                {number !== null && <span className="text-sm">מס' {String(number).padStart(2, "0")}</span>}
              </div>
              <dl className="grid grid-cols-3 gap-2 px-4 py-3">
                <Field label="עמודים" value={book.pageCount ? book.pageCount.toLocaleString() : "—"} />
                <Field
                  label="זמן קריאה משוער"
                  value={
                    time ? (
                      <>
                        {time.h > 0 && <>{time.h}<small className="text-xs font-normal">ש׳</small> </>}
                        {(time.m > 0 || time.h === 0) && <>{time.m}<small className="text-xs font-normal">ד׳</small></>}
                      </>
                    ) : "—"
                  }
                />
                <Field label="שנת הוצאה" value={book.publishedYear ?? "—"} />
              </dl>
              <div className="grid grid-cols-2 border-t border-current min-h-36">
                <div className="px-4 py-2.5 border-e border-current">
                  <div className="text-sm text-current/70">{book.status === "reading" ? "הושאל" : "הוחזר"}</div>
                  <StampFor book={book} />
                </div>
                <div className="px-4 py-2.5">
                  <div className="text-sm text-current/70">דירוג</div>
                  <Stars value={book.rating} />
                  {days !== null && days > 0 && (
                    <p className="text-sm mt-2">
                      נקרא ב-{days} {days === 1 ? "יום" : "ימים"}
                    </p>
                  )}
                  {book.status === "reading" && book.startedAt && (
                    <p className="text-sm mt-2">יום {daysBetween(book.startedAt, today()) + 1} של קריאה</p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-current px-4 py-2 text-sm">
                <span>
                  {[book.startedAt && `התחלתי ${formatDate(book.startedAt)}`, book.finishedAt && `סיימתי ${formatDate(book.finishedAt)}`]
                    .filter(Boolean)
                    .join(" • ") || "\u00a0"}
                </span>
                <button type="button" onClick={onOpen} className="shrink-0 inline-flex items-center gap-1 underline underline-offset-2 cursor-pointer" tabIndex={flipped ? -1 : 0}>
                  <PenLine className="w-3.5 h-3.5" /> עריכה
                </button>
              </div>
            </div>

            {/* back: the notes */}
            <div className="back bg-card text-card-ink border-2 border-current rounded-[3px] px-4 py-3 flex flex-col" aria-hidden={!flipped}>
              <div className="font-hand text-2xl leading-none pb-1.5 border-b border-current">מה חשבתי</div>
              {book.notes ? (
                <p dir="auto" className="whitespace-pre-line leading-relaxed mt-3 overflow-y-auto">{book.notes}</p>
              ) : (
                <p className="text-current/70 mt-3">עוד לא כתבתי כלום על הספר הזה.</p>
              )}
              <button type="button" onClick={onOpen} className="mt-auto pt-3 self-start inline-flex items-center gap-1 text-sm underline underline-offset-2 cursor-pointer" tabIndex={flipped ? 0 : -1}>
                <PenLine className="w-3.5 h-3.5" /> {book.notes ? "עריכת המחשבות" : "לכתוב מה חשבתי"}
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFlipped(!flipped)}
          className="absolute left-3 bottom-0 z-10 bg-hi text-[#161616] border-2 border-[#161616] rounded-[4px] px-2.5 py-1 text-sm font-medium -rotate-2 shadow-[0_2px_0_#161616] cursor-pointer active:translate-y-px"
        >
          {flipped ? "חזרה לכרטיס ↻" : "מה חשבתי? הפכו ↻"}
        </button>
      </div>
    </article>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs sm:text-sm text-current/70 leading-tight">{label}</dt>
      <dd className="text-xl sm:text-2xl font-bold mt-0.5 tabular-nums">{value}</dd>
    </div>
  );
}

function Stars({ value }: { value: number | null }) {
  if (!value) return <p className="text-sm text-current/60 mt-1">עוד לא דירגתי</p>;
  return (
    <div className="flex gap-0.5 mt-1.5" aria-label={`${value} מתוך 5`} dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = value >= n ? 100 : value >= n - 0.5 ? 50 : 0;
        return (
          <span key={n} className="relative w-5 h-5">
            <Star className="absolute inset-0 w-5 h-5" strokeWidth={1.6} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
              <Star className="w-5 h-5 text-[#161616] fill-hi" strokeWidth={1.6} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** The rubber stamp: when it was returned ("read"), or since when it's out. */
function StampFor({ book }: { book: ShelfBook }) {
  const date = book.status === "reading" ? book.startedAt : book.finishedAt;
  const word = book.status === "reading" ? "בקריאה" : book.status === "dnf" ? "נזנח" : book.status === "read" ? "נקרא" : "לקריאה";
  const color = book.status === "reading" ? "text-pink" : book.status === "dnf" ? "text-muted" : "text-stamp";
  return (
    <div className={`stamp ${color} relative mt-1 h-28`}>
      {date && (
        <div className="absolute top-0 right-0 font-bold tracking-wider text-lg sm:text-xl -rotate-3 whitespace-nowrap opacity-90">
          {monthYear(date)}
        </div>
      )}
      <div className="absolute top-7 right-3 w-[84px] h-[84px] rounded-full border-[3px] border-current flex items-center justify-center -rotate-12 opacity-85">
        <div className="w-[70px] h-[70px] rounded-full border border-current flex flex-col items-center justify-center leading-none">
          <span className="text-[9px] font-medium">ספריית {OWNER}</span>
          <span className="text-lg font-bold border-y-2 border-current px-1.5 my-1">{word}</span>
          <span className="text-[8px]">✶ ✶ ✶</span>
        </div>
      </div>
    </div>
  );
}
