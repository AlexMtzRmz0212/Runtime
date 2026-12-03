"use client";

import { distanceOf, hours } from "@/lib/distance";
import { seasonsOf, progressOf, splitsOf } from "@/lib/progress";
import type { PublicEpisode } from "@/lib/types";
import { ProgressBar, courseText, progressText } from "./Bits";
import { useRunEpisodes } from "./RunState";

const NONE: PublicEpisode[] = [];

interface Props {
  name: string;
  status?: string;
  seasons?: number;
  currentSeason?: number;
  episodesOfCurrentSeason?: number;
  lastWatchedEpisode?: number;
  /** Minutes of the whole course (TVmaze), when known. */
  runtime?: number;
}

/**
 * Where you are on the show's course: the big figure ("49 h to go", "125 h run", or the share done when the length isn't known),
 * and the course line with a plate per season, the pacer flag at your position and the checkers at the end. It reads the episodes
 * from EpisodeBoard (RunState), so ticking one moves the figure and the flag straight away; without a board it works from the
 * show's own columns.
 */
export function CourseBlock({ name, status, seasons, currentSeason, episodesOfCurrentSeason, lastWatchedEpisode, runtime }: Props) {
  const episodes = useRunEpisodes() ?? NONE;
  const progress = progressOf({ status, seasons, currentSeason, episodesOfCurrentSeason, lastWatchedEpisode }, episodes);
  if (progress.source === "none") return null;

  const distance = distanceOf(runtime, progress);
  const left = distance ? distance.total - distance.done : 0;
  const complete = distance ? left <= 0 : progress.percent >= 100;
  const [value, unit] = (distance ? hours(left > 0 ? left : distance.total) : `${progress.percent}%`).split(" ");
  const words = distance ? `${unit} ${left > 0 ? "to go" : "run"}` : "";
  const detail = `${distance && left > 0 ? `${progress.percent}%, ${hours(distance.done)} of ${hours(distance.total)}, ` : ""}${progressText(progress)}`;

  return (
    <section aria-label="Course">
      <div className="course-figure">
        <span className={`numeral ${complete ? "text-gold-text" : ""}`}>{value}</span>
        {words && <span className="sign">{words}</span>}
        <span className="caption min-w-0 text-muted">{detail}</span>
      </div>
      {progress.source === "estimate" && <p className="caption mb-2 text-muted">(estimated from the current season)</p>}
      <ProgressBar
        progress={progress}
        status={complete ? "Watched" : status}
        label={`${name} progress`}
        valueText={courseText(progress, distance)}
        splits={splitsOf(episodes)}
        doneSeasons={seasonsOf(episodes).flatMap((s) => (s.watched === s.total ? [s.season] : []))}
        size="course"
        runner
        run
      />
    </section>
  );
}
