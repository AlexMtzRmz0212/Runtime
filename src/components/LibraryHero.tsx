import type { LibraryStats } from "@/lib/stats";
import { ProgressBar } from "./Bits";
import { OwnerAddShow } from "./OwnerAddShow";
import { TimingBoard, type BoardCell } from "./TimingBoard";
import { Gantry } from "./race/Gantry";
import { HeroBackdrop } from "./race/HeroBackdrop";

const CLOCK_CAPTION = "The clock starts with the first episode.";

/**
 * The Library's hero: start gantry, the RUNTIME wordmark spanning the content width, the timing board and the whole-library course
 * line. A server component: the stats arrive as plain numbers (see lib/stats.ts) and only the count-up and the owner button are
 * client code. Full-bleed (`bleed`), so it sits straight in the page shell.
 */
export function LibraryHero({ stats }: { stats: LibraryStats }) {
  const empty = stats.shows === 0;
  const zero = !empty && stats.episodes === 0 && stats.finished === 0 && stats.hoursRun === 0;
  const cells: BoardCell[] = [
    { label: "Hours run", value: stats.hoursRun, format: "hmm", unit: "h:min", hero: true },
    { label: "Finished", value: stats.finished, format: "pad3" },
    { label: "In progress", value: stats.inProgress, format: "pad3" },
    { label: "Episodes watched", value: stats.episodes, format: "int" },
    { label: "Current pace", value: stats.activeWeek, format: "int", unit: "shows this week" },
  ];
  const percent = stats.totalEpisodes > 0 ? Math.min(100, Math.round((stats.episodes / stats.totalEpisodes) * 100)) : 0;
  const progress = empty || stats.totalEpisodes === 0 ? { watched: 0, total: 0, percent: 0, source: "none" as const } : { watched: stats.episodes, total: stats.totalEpisodes, percent, source: "episodes" as const };

  return (
    <section aria-labelledby="library-title" className="bleed">
      <Gantry text="Start line">
        <HeroBackdrop />
        <div className="hero-body">
          <h1 id="library-title" className="display-fit wordmark-line">
            <span className="display-fit-text" translate="no">Runtime</span>
            <span className="sr-only"> library</span>
          </h1>
          <p className="body-l mt-5 max-w-[34rem] sm:mt-6">Every show I&rsquo;m running, one episode at a time.</p>

          <div className="mt-8">
            <TimingBoard cells={cells} empty={empty} caption={empty || zero ? CLOCK_CAPTION : undefined} />
          </div>

          {empty && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <p>No shows on the course yet.</p>
              <OwnerAddShow />
            </div>
          )}

          <div className="hero-course mt-6">
            <ProgressBar
              progress={progress}
              status="In Progress"
              label="Whole library progress"
              valueText={progress.source === "none" ? "No episodes yet" : `${progress.watched} of ${progress.total} episodes`}
              size="course"
              runner
              run
            />
            <div aria-hidden="true" className="caption mt-2 flex justify-between pr-[10px] text-muted">
              <span>Start</span>
              <span>Finish</span>
            </div>
          </div>
        </div>
      </Gantry>
    </section>
  );
}
