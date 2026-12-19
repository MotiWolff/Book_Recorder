import { useMemo, useRef, useState } from "react";
import { Camera, ImageOff, Loader2, Search, X } from "lucide-react";
import type { ShelfBook } from "../../shared/types.ts";
import { useSearch, useUpdateBook, useUploadCover } from "../lib/api.ts";
import { shrinkImage } from "../lib/image.ts";

/** Add or change a book's cover: a photo, a cover from another edition, or none. */
export function CoverPicker({ book, onDone }: { book: ShelfBook; onDone: () => void }) {
  const upload = useUploadCover();
  const update = useUpdateBook();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEditions, setShowEditions] = useState(false);
  const busy = upload.isPending || update.isPending;

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const image = await shrinkImage(file);
      upload.mutate({ id: book.id, image }, { onSuccess: onDone, onError: (e) => setError(e.message) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "לא הצלחתי לקרוא את התמונה.");
    }
  };

  const button =
    "w-full min-h-12 flex items-center gap-3 px-4 rounded-xl border-2 border-ink bg-paper text-start hover:bg-soft disabled:opacity-50 cursor-pointer";

  return (
    <div className="mt-4 rounded-2xl bg-soft border-2 border-ink p-3">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">כריכה</span>
        <button onClick={onDone} className="w-9 h-9 -ml-1 flex items-center justify-center rounded-full hover:bg-paper cursor-pointer" aria-label="סגירת אפשרויות הכריכה">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-2">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            onPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button className={button} disabled={busy} onClick={() => fileInput.current?.click()}>
          {upload.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          <span>
            <span className="block font-medium">צילום או בחירת תמונה</span>
            <span className="block text-xs text-muted">לצלם את הכריכה או לבחור מהתמונות</span>
          </span>
        </button>
        <button className={button} disabled={busy} onClick={() => setShowEditions(!showEditions)}>
          <Search className="w-5 h-5" />
          <span>
            <span className="block font-medium">חיפוש כריכה ברשת</span>
            <span className="block text-xs text-muted">ממהדורות אחרות ב-Google Books וב-Open Library</span>
          </span>
        </button>
        {showEditions && (
          <EditionCovers
            book={book}
            onPick={(url) => update.mutate({ id: book.id, patch: { coverUrl: url } }, { onSuccess: onDone })}
          />
        )}
        {book.coverUrl && (
          <button
            className={button}
            disabled={busy}
            onClick={() => update.mutate({ id: book.id, patch: { coverUrl: null } }, { onSuccess: onDone })}
          >
            <ImageOff className="w-5 h-5" />
            <span className="font-medium">הסרת הכריכה</span>
          </button>
        )}
      </div>
      {(error || update.error) && <p className="text-sm text-pink mt-2 px-1">{error ?? update.error?.message}</p>}
    </div>
  );
}

function EditionCovers({ book, onPick }: { book: ShelfBook; onPick: (url: string) => void }) {
  const search = useSearch(book.title);
  const covers = useMemo(() => {
    const seen = new Set<string>();
    return (search.data ?? []).filter((r) => r.coverUrl && r.coverUrl !== book.coverUrl && !seen.has(r.coverUrl) && seen.add(r.coverUrl)).slice(0, 12);
  }, [search.data, book.coverUrl]);

  if (search.isFetching) return <p className="text-sm text-muted px-1 py-3 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> מחפש כריכות…</p>;
  if (search.isError) return <p className="text-sm text-pink px-1 py-3">{search.error.message}</p>;
  if (!covers.length) return <p className="text-sm text-muted px-1 py-3">לא נמצאו כריכות לספר הזה. אפשר לצלם במקום.</p>;
  return (
    <div className="grid grid-cols-3 gap-3 py-2 px-1">
      {covers.map((r) => (
        <button key={r.coverUrl} onClick={() => onPick(r.coverUrl!)} className="text-start cursor-pointer group" aria-label={`הכריכה של מהדורת ${r.publishedYear ?? ""}`}>
          <img src={r.coverUrl!} alt="" loading="lazy" className="w-full aspect-[2/3] object-cover border-2 border-[#161616] group-hover:ring-4 group-hover:ring-hi" />
          <span dir="auto" className="block text-[11px] text-muted mt-1 truncate">{[r.publishedYear, r.publisher].filter(Boolean).join(" · ") || r.title}</span>
        </button>
      ))}
    </div>
  );
}
