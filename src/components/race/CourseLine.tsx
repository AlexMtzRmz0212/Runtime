import type { CSSProperties } from "react";
import { statusTone, type Tone } from "@/lib/format";
import type { Progress, Split } from "@/lib/types";
import { MileMarker } from "./MileMarker";
import { PacerFlag } from "./PacerFlag";

const fill: Record<Tone, string> = { done: "bg-gold", active: "bg-primary", waiting: "bg-teal", want: "bg-muted", idle: "bg-muted" };

const MAX_PLATES = 12;
// Each season owns a slot as wide as its share of the line; the slot's own width decides which plate fits (see .cl-slot in globals.css).
// Hard-edged stripes that mark a guess, not a colour fade.
const HATCH = "repeating-linear-gradient(135deg, transparent 0 4px, rgb(0 0 0 / 0.28) 4px 7px)"; // taste-skill-ignore

/**
 * The course line: a painted lane with the done part filled in the status colour and the rest a dashed centre line. Seasons end at
 * split ticks; the "course" size names each season with a mile-marker plate above and ends in a checker block. Estimated progress is
 * hatched so it never passes for a count. Usage:
 *   <ProgressBar progress={p} status={s.status} label="Name progress" splits={s.splits} />            (thin, for cards and rows)
 *   <ProgressBar progress={p} status={s.status} label="..." splits={...} size="course" runner run />  (big, with the pacer flag)
 * `run` animates the fill out once; `runner` adds the pacer flag (course size, or thin on the Library's lead bib); `onPaper` for use on a bib; `valueText` becomes
 * aria-valuetext (pass courseText(...)); `doneSeasons` lists the fully watched seasons for the plates. Fill and flag move by transform only. ProgressBar (Bits.tsx) is this component.
 */
export function CourseLine({
  progress,
  status,
  label,
  splits = [],
  size = "thin",
  onPaper = false,
  run = false,
  runner = false,
  valueText,
  doneSeasons,
  className = "",
}: {
  progress: Progress;
  status?: string;
  label: string;
  splits?: Split[];
  size?: "thin" | "course";
  onPaper?: boolean;
  run?: boolean;
  runner?: boolean;
  valueText?: string;
  /** Seasons that are fully watched, for the plates (without it a plate is done once everything up to it is). */
  doneSeasons?: number[];
  className?: string;
}) {
  const estimate = progress.source === "estimate";
  const course = size === "course";
  const percent = Math.min(100, Math.max(0, progress.percent));
  const markers = splits.filter((s) => s.end < 1);
  const plates = course && splits.length > 1 && splits.length <= MAX_PLATES;
  const watchedShare = progress.source === "none" ? 0 : progress.source === "episodes" && progress.total > 0 ? progress.watched / progress.total : percent / 100;
  const showRunner = runner;

  return (
    <div className={`cl ${course ? "cl-course" : ""} ${showRunner ? "cl-has-runner" : ""} ${onPaper ? "cl-paper" : ""} ${run ? "cl-run" : ""} ${className}`} style={{ "--p": percent } as CSSProperties}>
      {plates ? (
        <div aria-hidden="true" className="cl-plates">
          {splits.map((s, i) => {
            const start = i === 0 ? 0 : splits[i - 1].end;
            const share = s.end - start;
            if (!(share > 0)) return null;
            const label = s.season === 0 ? "Sp" : `S${s.season}`;
            const done = doneSeasons ? doneSeasons.includes(s.season) : watchedShare >= s.end - 1e-6 && watchedShare > 0;
            return (
              <span key={s.season} className="cl-slot" style={{ left: `${start * 100}%`, width: `${share * 100}%` }}>
                {/* The compact plate shows when the slot is too narrow for the full one, which is drawn over it as soon as it fits. */}
                <span className="cl-plate cl-plate-sm">
                  <MileMarker label={label} size="sm" done={done} />
                </span>
                <span className="cl-plate cl-plate-md">
                  <MileMarker label={label} size="md" done={done} />
                </span>
              </span>
            );
          })}
        </div>
      ) : (
        showRunner && <div aria-hidden="true" className="cl-runner-gap" />
      )}
      <div className="cl-row">
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-valuetext={valueText}
          className="cl-track"
        >
          <span aria-hidden="true" className="cl-lane" />
          <span aria-hidden="true" className="cl-clip">
            <span className={`cl-fill ${fill[statusTone(status)]}`} style={estimate ? { backgroundImage: HATCH } : undefined} />
          </span>
          {markers.map((s) => (
            <span key={s.season} aria-hidden="true" className="cl-tick" style={{ left: `${s.end * 100}%` }} />
          ))}
          {showRunner && <PacerFlag percent={percent} />}
        </div>
        {course && <span aria-hidden="true" className="cl-finish" />}
      </div>
    </div>
  );
}
