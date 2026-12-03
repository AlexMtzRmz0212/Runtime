import type { CSSProperties } from "react";

/** The flag itself (32x44), pole base and dot on the bottom. Usage on its own: <PacerFlagMark /> (404 art). */
export function PacerFlagMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 32 44" width="32" height="44" className={className}>
      <circle className="pf-ring" cx="16" cy="38" r="5" fill="none" stroke="var(--accent)" strokeWidth="2" />
      <rect x="15" y="4" width="2.5" height="34" fill="var(--text)" />
      <path d="M17.5 4H31l-5 6.5 5 6.5H17.5z" fill="var(--accent)" stroke="var(--text)" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="16.25" cy="38" r="3.5" fill="var(--accent)" stroke="var(--bg)" strokeWidth="2" />
    </svg>
  );
}

/**
 * Runner marker: place inside a `position: relative` track. Usage: <PacerFlag percent={61} /> sits on the line centre at 61% and
 * moves by transform when `percent` changes. CourseLine renders it for `runner`; the track must be the positioned parent.
 */
export function PacerFlag({ percent }: { percent: number }) {
  const p = Math.min(100, Math.max(0, percent));
  return (
    <span aria-hidden="true" className="pacer" style={{ "--p": p } as CSSProperties}>
      <PacerFlagMark />
    </span>
  );
}
