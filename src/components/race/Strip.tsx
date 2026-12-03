import type { CSSProperties } from "react";

/**
 * Decorative strips. Usage: <Strip kind="chevron" height={12} /> (colour = currentColor, default the accent) or
 * <Strip kind="checker" square={6} /> (height is two rows of squares: 2 x square). Max 2 of each per page.
 */
export function Strip({ kind, height = 12, square = 8, className = "" }: { kind: "chevron" | "checker"; height?: number; square?: number; className?: string }) {
  if (kind === "chevron") {
    return <span aria-hidden="true" className={`strip-chevron ${className}`} style={{ height, "--tile": `${height}px` } as CSSProperties} />;
  }
  return <span aria-hidden="true" className={`strip-checker ${className}`} style={{ height: square * 2, "--tile": `${square * 2}px` } as CSSProperties} />;
}
