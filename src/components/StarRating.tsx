import { Star } from "lucide-react";
import { useState } from "react";

/** Half-star rating. Click the left half of a star for ½. Click the current value again to clear. */
export function StarRating({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  return (
    <div className="flex items-center gap-1" onMouseLeave={() => setHover(null)}>
      <div className="flex" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => {
          const fill = shown >= n ? 1 : shown >= n - 0.5 ? 0.5 : 0;
          return (
            <span key={n} className="relative w-7 h-7">
              <Star className="absolute inset-0 w-7 h-7 text-line" fill="currentColor" strokeWidth={0} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="w-7 h-7 text-[#c99a3d]" fill="currentColor" strokeWidth={0} />
              </span>
              {[n - 0.5, n].map((v, i) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={value === v}
                  aria-label={`${v} star${v === 1 ? "" : "s"}`}
                  className={`absolute top-0 h-full w-1/2 cursor-pointer ${i ? "right-0" : "left-0"}`}
                  onMouseEnter={() => setHover(v)}
                  onFocus={() => setHover(v)}
                  onBlur={() => setHover(null)}
                  onClick={() => onChange(value === v ? null : v)}
                />
              ))}
            </span>
          );
        })}
      </div>
      <span className="text-sm text-muted w-8 tabular-nums">{value ? value.toFixed(1) : ""}</span>
    </div>
  );
}
