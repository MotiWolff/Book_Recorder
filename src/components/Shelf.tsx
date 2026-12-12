import type { ReactNode } from "react";
import type { ShelfBook } from "../../shared/types.ts";
import { Spine } from "./Spine.tsx";
import { Cover } from "./Cover.tsx";
import { daysBetween, today } from "../lib/books.ts";

interface ShelfProps {
  title: string;
  subtitle?: string;
  books: ShelfBook[];
  onOpen: (b: ShelfBook) => void;
  empty?: ReactNode;
  faceOut?: boolean;
  actions?: ReactNode;
}

export function Shelf({ title, subtitle, books, onOpen, empty, faceOut, actions }: ShelfProps) {
  return (
    <section className="mb-8 sm:mb-10">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3 px-1">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="bookcase">
        <div className="shelf-rows flex flex-wrap items-end px-2 sm:px-4 gap-x-0 min-h-[calc(var(--row)+var(--plank))]">
          {books.length === 0 && (
            <div className="h-[var(--row)] flex items-center text-[#d8c3a5]/80 italic px-2">{empty ?? "This shelf is empty."}</div>
          )}
          {books.map((b) =>
            faceOut ? <FaceOut key={b.id} book={b} onOpen={onOpen} /> : <Spine key={b.id} book={b} onOpen={onOpen} />,
          )}
          {/* lines up the plank under the last row */}
          <div className="h-[calc(var(--row)+var(--plank))] w-0" />
        </div>
      </div>
    </section>
  );
}

function FaceOut({ book, onOpen }: { book: ShelfBook; onOpen: (b: ShelfBook) => void }) {
  const day = book.startedAt ? daysBetween(book.startedAt, today()) + 1 : null;
  return (
    <div className="flex items-end h-[var(--row)] pr-5 last:pr-0">
      <button
        type="button"
        onClick={() => onOpen(book)}
        aria-label={`${book.title}, currently reading`}
        className="face-out relative cursor-pointer text-left"
      >
        <Cover book={book} className="w-[112px] h-[168px] rounded-[2px] shadow-[4px_6px_12px_rgb(0_0_0/.55)] text-[13px]" />
        {day !== null && day > 0 && (
          <span className="absolute -top-2 -right-2 rounded-full bg-paper text-ink text-[11px] font-medium px-2 py-0.5 shadow">
            Day {day}
          </span>
        )}
      </button>
    </div>
  );
}
