import type { ShelfBook } from "../../shared/types.ts";
import { authorLine, spineLook } from "../lib/books.ts";

export function Spine({ book, onOpen }: { book: ShelfBook; onOpen: (b: ShelfBook) => void }) {
  const look = spineLook(book);
  const surname = book.authors[0]?.split(" ").at(-1) ?? "";
  const big = look.width >= 34;
  return (
    <div className="flex items-end h-[var(--row)] px-px">
      <button
        type="button"
        onClick={() => onOpen(book)}
        title={`${book.title} — ${authorLine(book.authors)}`}
        aria-label={`${book.title} by ${authorLine(book.authors)}`}
        className="spine relative flex flex-col items-center justify-between rounded-t-[3px] rounded-b-[1px] py-2 overflow-hidden cursor-pointer"
        style={{ width: look.width, height: look.height, background: look.bg, color: look.fg }}
      >
        {look.style === "bands" && (
          <>
            <span className="absolute inset-x-0 top-3 h-[3px] border-y" style={{ borderColor: look.fg, opacity: 0.6 }} />
            <span className="absolute inset-x-0 bottom-3 h-[3px] border-y" style={{ borderColor: look.fg, opacity: 0.6 }} />
          </>
        )}
        {look.style === "foil" && (
          <span className="absolute inset-x-0 top-0 h-6" style={{ background: "rgb(0 0 0 / .25)" }} />
        )}
        <span
          dir="auto"
          className={`spine-title font-serif font-semibold leading-none overflow-hidden whitespace-nowrap text-ellipsis mt-4 ${
            look.style === "label" ? "px-[3px] py-2 rounded-[2px]" : ""
          }`}
          style={{
            maxHeight: look.height - (big ? 56 : 44),
            fontSize: big ? 14 : look.width >= 26 ? 12 : 10,
            ...(look.style === "label" ? { background: look.fg, color: look.bg } : {}),
          }}
        >
          {book.title}
        </span>
        <span className="spine-title text-[9px] uppercase tracking-wider opacity-80 mb-1 whitespace-nowrap overflow-hidden text-ellipsis max-h-16">
          {surname}
        </span>
      </button>
    </div>
  );
}
