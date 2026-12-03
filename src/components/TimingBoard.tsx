import { CountUp } from "./CountUp";
import { emptyBoardValue, type BoardFormat } from "./race/formatValue";

export interface BoardCell {
  label: string;
  /** Minutes for "hmm", otherwise a count. */
  value: number;
  format: BoardFormat;
  /** Shown after the value, e.g. "h:min". */
  unit?: string;
  /** The wide first cell, 1.4x the digits. */
  hero?: boolean;
}

/**
 * The black timing board: amber mono digits on dark cells. Usage:
 *   <TimingBoard cells={[{ label: "Hours run", value: 88940, format: "hmm", unit: "h:min", hero: true }, { label: "Finished", value: 12, format: "pad3" }]} caption="..." />
 * Put the hero cell first. `empty` shows --:-- / --- instead of values (caption explains). The numbers count up once on the first
 * visit (CountUp); cells flip in on the first visit. Rendered as a <dl> inside role="group" aria-label="Race stats".
 */
export function TimingBoard({ cells, caption, empty = false }: { cells: BoardCell[]; caption?: string; empty?: boolean }) {
  const hasHero = cells.some((c) => c.hero);
  const rest = hasHero ? cells.length - 1 : cells.length;
  const lastMd = rest % 3 === 0 ? 1 : 4 - (rest % 3);
  const lastSm = rest % 2 === 1 ? 2 : 1;
  return (
    <div role="group" aria-label="Race stats" className="board">
      <dl className={`board-grid ${hasHero ? "has-hero" : ""}`} style={{ "--rest": Math.max(1, rest), "--count": cells.length } as React.CSSProperties}>
        {cells.map((c, i) => {
          const last = i === cells.length - 1 && !c.hero;
          return (
            <div
              key={c.label}
              className={`board-cell ${c.hero ? "board-hero" : ""} ${last ? "board-cell-last" : ""}`}
              style={{ "--i": i, ...(last ? { "--last-md": lastMd, "--last-sm": lastSm } : {}) } as React.CSSProperties}
            >
              <dt className="board-label">{c.label}</dt>
              <dd className="board-value">
                <span className="timing">
                  {empty ? <span aria-label="No value yet">{emptyBoardValue(c.format)}</span> : <CountUp to={c.value} format={c.format} delay={420 + 70 * i + 360 + 60} />}
                </span>
                {c.unit && <span className="board-unit">{c.unit}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      {caption && <p className="board-caption">{caption}</p>}
    </div>
  );
}
