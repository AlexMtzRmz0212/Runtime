/**
 * A roadside mile-marker plate on a post. Usage: <MileMarker label="S2" size="md" done /> (md 48x60, sm 32x40). `done` adds a gold
 * band and a check; `sub` is read by screen readers only. Decorative: wrap or label it where it matters.
 */
export function MileMarker({ label, sub, done = false, size }: { label: string; sub?: string; done?: boolean; size: "sm" | "md" }) {
  return (
    <span className={`mile mile-${size} ${done ? "mile-done" : ""}`}>
      <span className="mile-plate">
        {done && <span aria-hidden="true" className="mile-done-band" />}
        <span>{label}</span>
        {done && (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" className="mile-check" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 6.5 5 9.5 10 3" />
          </svg>
        )}
        {sub && <span className="sr-only">{sub}</span>}
      </span>
      <span aria-hidden="true" className="mile-post" />
    </span>
  );
}
