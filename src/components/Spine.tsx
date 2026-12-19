import type { ShelfBook } from "../../shared/types.ts";
import { authorLine, spineLook } from "../lib/books.ts";

export function Spine({ book, onOpen }: { book: ShelfBook; onOpen: (b: ShelfBook) => void }) {
  const look = spineLook(book);
  return (
    <button
      type="button"
      onClick={() => onOpen(book)}
      title={`${book.title} — ${authorLine(book.authors)}`}
      aria-label={`${book.title}, ${authorLine(book.authors)}`}
      className="spine shrink-0 flex items-center justify-center rounded-[3px] px-1 py-2.5 overflow-hidden cursor-pointer text-[#161616] origin-bottom"
      style={{ width: look.width, height: look.height, background: look.bg, transform: `rotate(${look.tilt}deg)`, ["--tilt" as string]: `${look.tilt}deg` }}
    >
      <span
        dir="auto"
        className="spine-title font-medium leading-none overflow-hidden whitespace-nowrap text-ellipsis"
        style={{ maxHeight: look.height - 20, fontSize: look.width >= 36 ? 13 : 12 }}
      >
        {book.title}
      </span>
    </button>
  );
}
