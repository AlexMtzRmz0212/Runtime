import type { CSSProperties, ReactNode } from "react";
import { SafetyPin } from "./SafetyPin";

/**
 * A paper race bib. Usage:
 *   <Bib size="lg" band="Severance" bandTone="primary" tear><span className="caption">Next up</span><span className="numeral">S2E5</span></Bib>
 *   <Bib size="md" rotate={(n % 7 - 3) * 0.6}>{n}</Bib>
 *   <Bib size="sm">{n}</Bib>  (inline, 1.5em tall)
 * `band` is the top strip (lg: sign text; md: colour only), `rotate` is degrees (cards pass +-0.6 to 1.8 from the bib number),
 * `tear` adds the tear-off strip under the children (lg). Pass `className`/`style` to size or position it (e.g. pinned on a card).
 */
export function Bib({
  size,
  band,
  bandTone = "primary",
  rotate = 0,
  tear = false,
  className = "",
  style,
  children,
}: {
  size: "lg" | "md" | "sm";
  band?: ReactNode;
  bandTone?: "primary" | "gold" | "accent";
  rotate?: number;
  tear?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const pins = size !== "sm";
  const showBand = size !== "sm";
  return (
    <span className={`bib bib-${size} ${className}`} style={{ "--rot": `${rotate}deg`, ...style } as CSSProperties}>
      <span aria-hidden="true" className="bib-grain" />
      {pins && <SafetyPin side="left" width={size === "lg" ? 24 : 14} />}
      {pins && <SafetyPin side="right" width={size === "lg" ? 24 : 14} />}
      {showBand && <span className={`bib-band bib-band-${bandTone}`}>{size === "lg" ? band : null}</span>}
      <span className="bib-body">{children}</span>
      {tear && <span aria-hidden="true" className="tear relative z-[1] mt-auto block h-4" />}
    </span>
  );
}
