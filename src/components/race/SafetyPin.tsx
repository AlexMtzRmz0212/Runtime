/**
 * A safety pin, 28x10 viewBox. Usage: <SafetyPin width={24} side="left" /> (placement and tilt come from the .safety-pin-l/-r
 * classes; Bib places them for you).
 */
export function SafetyPin({ width = 24, side }: { width?: number; side: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 28 10"
      width={width}
      height={(width * 10) / 28}
      className={`safety-pin ${side === "left" ? "safety-pin-l" : "safety-pin-r"}`}
    >
      <circle cx="4" cy="5" r="3" fill="none" stroke="var(--pin)" strokeWidth="1.5" />
      <path d="M7 2.5H22M7 7.5H21" stroke="var(--pin)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <rect x="20.5" y="1" width="6.5" height="8" rx="1.5" fill="var(--pin)" />
    </svg>
  );
}
