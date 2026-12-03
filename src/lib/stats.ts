import type { ShowSummary } from "./types";

/** What the Library's timing board shows. Every figure comes from the summaries the page already has; nothing private. */
export interface LibraryStats {
  /** Shows in the library. */
  shows: number;
  /** Minutes of runtime behind me: the sum of every show's done distance. Shows without a known runtime add nothing. */
  hoursRun: number;
  /** Shows with status "Watched". */
  finished: number;
  /** Shows with status "In Progress". */
  inProgress: number;
  /** Episodes watched, over every show that has progress to count. */
  episodes: number;
  /** Episodes in those same shows: the whole course, for the hero course line. */
  totalEpisodes: number;
  /** Shows touched in the last 7 days. */
  activeWeek: number;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

type StatsInput = Pick<ShowSummary, "status" | "progress" | "distance" | "lastActive">;

/** Race stats for the whole library. `now` is injectable so tests don't depend on the clock. */
export function libraryStats(shows: StatsInput[], now: number = Date.now()): LibraryStats {
  const stats: LibraryStats = { shows: shows.length, hoursRun: 0, finished: 0, inProgress: 0, episodes: 0, totalEpisodes: 0, activeWeek: 0 };
  const since = now - WEEK_MS;
  for (const s of shows) {
    if (s.distance) stats.hoursRun += s.distance.done;
    if (s.status === "Watched") stats.finished++;
    else if (s.status === "In Progress") stats.inProgress++;
    if (s.progress.source !== "none") {
      stats.episodes += s.progress.watched;
      stats.totalEpisodes += s.progress.total;
    }
    const active = s.lastActive ? Date.parse(s.lastActive) : NaN;
    if (active >= since) stats.activeWeek++;
  }
  return stats;
}
