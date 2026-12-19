import { useState } from "react";
import { authorLine, spineLook } from "../lib/books.ts";

interface Props {
  book: { title: string; authors: string[]; pageCount: number | null; coverUrl: string | null };
  className?: string;
}

/** The book's cover from the database, or a hand-lettered one if there is none. */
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
        className={`object-cover bg-soft ${className}`}
      />
    );
  }
  return (
    <div className={`@container text-[#161616] ${className}`} style={{ background: look.bg }} aria-hidden>
      <div className="h-full flex flex-col justify-between p-[10cqw] text-center">
        <div dir="auto" className="w-full font-hand leading-[1.05] line-clamp-5 [overflow-wrap:break-word] text-[15cqw] pt-[6cqw]">
          {book.title}
        </div>
        <div dir="auto" className="w-full text-[8.5cqw] line-clamp-2">{authorLine(book.authors)}</div>
      </div>
    </div>
  );
}
