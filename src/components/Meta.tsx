import { Fragment } from "react";

/** "Publisher · 2021 · 250 pages", with each part keeping its own text direction. */
export function Meta({ parts, className = "" }: { parts: (string | number | null | false | undefined)[]; className?: string }) {
  const shown = parts.filter((p) => p !== null && p !== false && p !== undefined && p !== "");
  return (
    <p className={className}>
      {shown.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && " · "}
          <bdi>{p}</bdi>
        </Fragment>
      ))}
    </p>
  );
}
