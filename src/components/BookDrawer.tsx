import { useEffect, useRef, useState } from "react";
import { Camera, Trash2, X } from "lucide-react";
import { STATUSES, STATUS_LABELS, type BookPatch, type ShelfBook } from "../../shared/types.ts";
import { useDeleteBook, useUpdateBook } from "../lib/api.ts";
import { authorLine, daysBetween, statusPatch } from "../lib/books.ts";
import { Cover } from "./Cover.tsx";
import { StarRating } from "./StarRating.tsx";
import { Meta } from "./Meta.tsx";
import { CoverPicker } from "./CoverPicker.tsx";
import { OWNER } from "../owner.ts";

export function BookDrawer({ book, onClose }: { book: ShelfBook; onClose: () => void }) {
  const update = useUpdateBook();
  const remove = useDeleteBook();
  const [notes, setNotes] = useState(book.notes ?? "");
  const [showAll, setShowAll] = useState(false);
  const [editCover, setEditCover] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => setNotes(book.notes ?? ""), [book.id, book.notes]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Keep the page behind the sheet from scrolling.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Swipe the sheet down to close it, as in iOS.
  const [drag, setDrag] = useState(0);
  const startY = useRef<number | null>(null);
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      startY.current = panel.current && panel.current.scrollTop <= 0 ? e.touches[0].clientY : null;
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (startY.current === null) return;
      setDrag(Math.max(0, e.touches[0].clientY - startY.current));
    },
    onTouchEnd: () => {
      if (drag > 110) onClose();
      setDrag(0);
      startY.current = null;
    },
  };

  const save = (patch: BookPatch) => update.mutate({ id: book.id, patch });
  const days =
    book.startedAt && book.finishedAt ? daysBetween(book.startedAt, book.finishedAt) + 1 : null;
  const badDates = days !== null && days < 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end">
      <div className="backdrop absolute inset-0 bg-[#1a0f08]/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={book.title}
        {...swipe}
        style={{ transform: drag ? `translateY(${drag}px)` : undefined, transition: drag ? "none" : undefined }}
        className="sheet relative w-full max-h-[92dvh] rounded-t-3xl sm:rounded-none sm:max-w-md sm:h-full sm:max-h-none overflow-y-auto overscroll-contain bg-paper shadow-2xl outline-none transition-transform pb-[env(safe-area-inset-bottom)]"
      >
        {/* grabber: swipe down to close */}
        <div className="sm:hidden sticky top-0 z-10 flex justify-center pt-2.5 pb-1 bg-paper">
          <span className="w-10 h-1.5 rounded-full bg-line" />
        </div>
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-11 h-11 flex items-center justify-center rounded-full hover:bg-line/60 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-5 pb-8 pt-3 sm:p-6 sm:pt-8">
          <div className="flex gap-5">
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setEditCover(!editCover)}
                className="relative block cursor-pointer"
                aria-label={book.coverUrl ? "Change cover" : "Add a cover"}
              >
                <Cover book={book} className="w-28 h-42 rounded-[2px] shadow-[3px_5px_12px_rgb(0_0_0/.3)]" />
                <span className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-ink text-paper flex items-center justify-center shadow-md">
                  <Camera className="w-4 h-4" />
                </span>
              </button>
              {!book.coverUrl && (
                <button onClick={() => setEditCover(true)} className="block w-28 mt-3 text-xs text-accent font-medium cursor-pointer">
                  Add a cover
                </button>
              )}
            </div>
            <div className="min-w-0 pt-1">
              <h2 dir="auto" className="font-serif text-2xl font-semibold leading-tight">{book.title}</h2>
              {book.subtitle && <p dir="auto" className="text-muted mt-1 leading-snug">{book.subtitle}</p>}
              <p dir="auto" className="mt-2 font-medium">{authorLine(book.authors)}</p>
              <Meta
                className="text-sm text-muted mt-1"
                parts={[book.publisher, book.publishedYear, book.pageCount && `${book.pageCount} pages`]}
              />
              {book.isbn && <p className="text-xs text-muted mt-1">ISBN {book.isbn}</p>}
            </div>
          </div>

          {editCover && <CoverPicker book={book} onDone={() => setEditCover(false)} />}

          <fieldset className="mt-7">
            <legend className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Shelf</legend>
            <div className="grid grid-cols-4 rounded-lg border border-line overflow-hidden text-sm">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => s !== book.status && save(statusPatch(book, s))}
                  aria-pressed={book.status === s}
                  className={`min-h-11 py-2 px-1 leading-tight cursor-pointer border-l border-line first:border-l-0 ${
                    book.status === s ? "bg-ink text-paper" : "hover:bg-line/50"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </fieldset>

          {book.status !== "want_to_read" && (
            <div className="grid grid-cols-2 gap-3 mt-5">
              <DateField label="Started" value={book.startedAt} onChange={(v) => save({ startedAt: v })} />
              {(book.status === "read" || book.status === "dnf") && (
                <DateField
                  label={book.status === "dnf" ? "Stopped" : "Finished"}
                  value={book.finishedAt}
                  onChange={(v) => save({ finishedAt: v })}
                />
              )}
            </div>
          )}
          {badDates && <p className="text-sm text-accent mt-2">The finish date is before the start date.</p>}
          {days !== null && !badDates && (
            <p className="text-sm text-muted mt-2">
              Read in {days} day{days === 1 ? "" : "s"}
              {book.pageCount ? ` · about ${Math.round(book.pageCount / days)} pages a day` : ""}
            </p>
          )}

          {book.status !== "want_to_read" && (
            <div className="mt-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Your rating</div>
              <StarRating value={book.rating} onChange={(v) => save({ rating: v })} />
            </div>
          )}

          {!book.pageCount && (
            <label className="block mt-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">Pages</span>
              <input
                type="number"
                min={1}
                placeholder="Not known — add it for page statistics"
                className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
                onBlur={(e) => {
                  const n = Number(e.target.value);
                  if (n > 0) save({ pageCount: Math.round(n) });
                }}
              />
            </label>
          )}

          <label className="block mt-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => notes !== (book.notes ?? "") && save({ notes: notes || null })}
              rows={5}
              dir="auto"
              placeholder="Thoughts, favourite moments, who recommended it…"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 leading-relaxed"
            />
          </label>

          {book.description && (
            <div className="mt-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">About the book</div>
              <p dir="auto" className={`text-sm leading-relaxed whitespace-pre-line ${showAll ? "" : "line-clamp-5"}`}>
                {book.description}
              </p>
              {book.description.length > 300 && (
                <button onClick={() => setShowAll(!showAll)} className="text-sm text-accent mt-1 cursor-pointer">
                  {showAll ? "Show less" : "Read more"}
                </button>
              )}
            </div>
          )}

          {book.subjects.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-5">
              {book.subjects.slice(0, 6).map((s) => (
                <span key={s} className="text-xs rounded-full bg-line/60 px-2.5 py-1">{s}</span>
              ))}
            </div>
          )}

          {update.isError && <p className="text-sm text-accent mt-4">Couldn't save: {update.error.message}</p>}

          <button
            type="button"
            onClick={() => {
              if (confirm(`Remove "${book.title}" from your shelf?`)) remove.mutate(book.id, { onSuccess: onClose });
            }}
            className="mt-8 inline-flex items-center gap-2 text-sm text-muted hover:text-accent cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Remove from shelf
          </button>
          <p className="mt-8 text-center font-serif italic text-muted">Ex libris {OWNER}</p>
        </div>
      </div>
    </div>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
      <input
        type="date"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
      />
    </label>
  );
}
