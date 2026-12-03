/**
 * Stopwatch, 24 viewBox, stroke currentColor. Usage: <Stopwatch className="size-4" /> as the Waiting icon, or
 * <Stopwatch spin className="size-4" /> as the loading indicator (hand turns once every 900ms; static at 45deg under reduced motion).
 */
export function Stopwatch({ className = "", spin = false }: { className?: string; spin?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={`${spin ? "sw-spin" : ""} ${className}`}
    >
      <circle cx="12" cy="13" r="8" />
      <rect x="10" y="2.5" width="4" height="2.5" fill="currentColor" stroke="none" />
      <path d="M18 6.5l1.6-1.6" />
      <g className="sw-hand">
        <path d="M12 13V8.5" />
      </g>
    </svg>
  );
}
