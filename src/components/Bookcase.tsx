import type { ShelfBook } from "../../shared/types.ts";
import { authorLine, daysBetween, today } from "../lib/books.ts";
import { Spine } from "./Spine.tsx";
import { Cover } from "./Cover.tsx";

export interface ShelfRow {
  label: string;
  books: ShelfBook[];
  empty?: string;
}

/** "המדף": one shelf a year, plus the book on the go and the to-read pile. */
export function Bookcase({ reading, rows, onOpen }: { reading: ShelfBook[]; rows: ShelfRow[]; onOpen: (b: ShelfBook) => void }) {
  return (
    <section className="outlined rounded-2xl px-4 sm:px-7 pt-5 pb-8 mt-10" aria-labelledby="shelf-title">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="shelf-title" className="font-hand text-4xl sm:text-5xl leading-none">המדף</h2>
        <p className="text-muted text-sm sm:text-base">מדף לכל שנה. לחיצה על ספר מובילה לכרטיס שלו.</p>
      </div>

      {reading.length > 0 && (
        <div className="shelf-line flex gap-6 overflow-x-auto pt-6 pb-0 mt-2">
          {reading.map((b) => {
            const day = b.startedAt ? daysBetween(b.startedAt, today()) + 1 : null;
            return (
              <button key={b.id} type="button" onClick={() => onOpen(b)} className="flex items-end gap-4 shrink-0 text-right cursor-pointer group">
                <Cover book={b} className="w-[86px] h-[128px] border-2 border-[#161616] group-hover:-translate-y-1 transition-transform" />
                <span className="pb-3 max-w-48">
                  <span className="block font-hand text-pink text-2xl leading-none mb-1.5">בקריאה עכשיו</span>
                  <span dir="auto" className="block font-medium leading-snug line-clamp-2">{b.title}</span>
                  <span dir="auto" className="block text-sm text-muted line-clamp-1">{authorLine(b.authors)}</span>
                  {day !== null && day > 0 && <span className="block text-xs text-muted mt-0.5">יום {day}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {rows.map((row) => (
        <div key={row.label} className="relative mt-8">
          <div className="shelf-line flex items-end gap-1.5 overflow-x-auto overflow-y-hidden pt-4 ps-1 pe-20 min-h-[150px]">
            {row.books.map((b) => (
              <Spine key={b.id} book={b} onOpen={onOpen} />
            ))}
            {row.books.length === 0 && <p className="text-muted text-sm self-center">{row.empty ?? "המדף הזה עוד ריק."}</p>}
          </div>
          <span className="absolute left-1 -bottom-3 z-10 bg-hi text-[#161616] outlined border-[#161616]! rounded-[3px] px-2 py-0.5 text-sm font-bold -rotate-3">
            {row.label}
          </span>
        </div>
      ))}
    </section>
  );
}
