import { useState } from "react";
import { authorLine, spineLook } from "../lib/books.ts";

interface Props {
  book: { title: string; authors: string[]; pageCount: number | null; coverUrl: string | null };
  className?: string;
}

/** The book's cover from the database, or a generated cloth cover if there is none. */
export function Cover({ book, className = "" }: Props) {
  const [failed, setFailed] = useState(false);
  const look = spineLook(book);
  if (book.coverUrl && !failed) {
    return (
      <img
        src={book.coverUrl}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={`object-cover bg-line ${className}`}
      />
    );
  }
  return (
    <div
      className={`@container ${className}`}
      style={{ background: look.bg, color: look.fg }}
      aria-hidden
    >
      <div className="h-full flex flex-col justify-between p-[9cqw] text-center">
      <div className="h-px opacity-50" style={{ background: look.fg }} />
      <div dir="auto" className="w-full font-serif font-semibold leading-tight line-clamp-5 [overflow-wrap:break-word] text-[11.5cqw]">
        {book.title}
      </div>
      <div dir="auto" className="w-full text-[8cqw] opacity-80 line-clamp-2">{authorLine(book.authors)}</div>
      </div>
    </div>
  );
}
