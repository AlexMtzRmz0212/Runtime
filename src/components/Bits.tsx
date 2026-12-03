import { hours } from "@/lib/distance";
import { statusTone, type Tone } from "@/lib/format";
import type { Distance, Progress } from "@/lib/types";
import { CourseLine } from "./race/CourseLine";
import { Shoe } from "./race/Shoe";
import { Stopwatch } from "./race/Stopwatch";

const icon: Record<Tone, React.ReactNode> = {
  active: <Shoe />,
  done: (
    // Mini medal: a disc under a V ribbon.
    <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="currentColor">
      <path d="M3.5.5h3.2L8 5.5M12.5.5H9.3L8 5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8" cy="11" r="5" />
    </svg>
  ),
  want: (
    // Bib outline: a rectangle with two pin holes.
    <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16">
      <rect x="1" y="3" width="14" height="10" rx="1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="4.5" cy="10" r="1" fill="currentColor" />
      <circle cx="11.5" cy="10" r="1" fill="currentColor" />
    </svg>
  ),
  waiting: <Stopwatch />,
  idle: <span aria-hidden="true" className="block h-[2px] w-2 bg-current" />,
};

/** A show's status as icon + the Notion status verbatim + border style, never colour alone. Usage: <StatusChip status={show.status} />. */
export function StatusChip({ status }: { status?: string }) {
  if (!status) return null;
  const tone = statusTone(status);
  return (
    <span className={`status-chip status-${tone} sign`}>
      {tone === "idle" ? <span className="grid size-4 place-items-center">{icon.idle}</span> : icon[tone]}
      {status}
    </span>
  );
}

/** The course line (see race/CourseLine.tsx for props). Kept under its old name so every page that draws progress keeps working. */
export const ProgressBar = CourseLine;

export function progressText(p: Progress): string {
  switch (p.source) {
    case "episodes":
      return `${p.watched} of ${p.total} episodes`;
    case "estimate":
      return `about ${p.percent}%`;
    case "status":
      return "All watched";
    default:
      return "";
  }
}

/** Progress plus what's left of the course: "128 of 201 episodes, 49 h to go". */
export function courseText(p: Progress, distance?: Distance): string {
  const text = progressText(p);
  if (!distance) return text;
  const left = distance.total - distance.done;
  if (left <= 0) return `${text}, ${hours(distance.total)} run`;
  return `${text}, ${hours(left)} to go`;
}
