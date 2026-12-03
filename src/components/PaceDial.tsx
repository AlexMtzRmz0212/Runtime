"use client";

import { useEffect, useId, useState } from "react";
import { duration, minutesPerEpisode } from "@/lib/distance";
import { dayLabel } from "@/lib/format";
import { addDays, recentPace } from "@/lib/pace";
import { aired } from "@/lib/progress";
import type { PublicEpisode } from "@/lib/types";
import { useRunEpisodes } from "./RunState";

const PACES = [1, 2, 3, 4, 6];
const KEY = "runtime:pace";
const NONE: PublicEpisode[] = [];

/**
 * "Finish line": pick a pace (episodes a night) and see the night you'd cross the finish line. Starts at your real recent pace on
 * this show when there is one, else the pace you picked last time on any show, else 2. What is left is counted from the episodes
 * EpisodeBoard holds (so it follows ticks), or `estimateLeft` for a show without an episode list. Shows nothing once nothing is left.
 */
export function PaceDial({ runtime, estimateLeft, today }: { runtime?: number; estimateLeft: number; today: string }) {
  const id = useId();
  const episodes = useRunEpisodes() ?? NONE;
  const left = episodes.length > 0 ? aired(episodes, today).filter((e) => !e.watched).length : estimateLeft;
  const minutes = minutesPerEpisode(runtime, episodes, today);
  const recent = recentPace(episodes, today);

  const [pace, setPace] = useState(recent ?? 2);
  useEffect(() => {
    if (recent) return;
    try {
      const saved = Number(localStorage.getItem(KEY));
      if (PACES.includes(saved)) setPace(saved);
    } catch {}
  }, [recent]);

  if (left <= 0) return null;

  const choose = (p: number) => {
    setPace(p);
    try {
      localStorage.setItem(KEY, String(p));
    } catch {}
  };

  const paces = recent && !PACES.includes(recent) ? [...PACES, recent].sort((a, b) => a - b) : PACES;
  const nights = Math.ceil(left / pace);
  return (
    <section aria-labelledby="finish-line" className="min-w-0">
      <h2 id="finish-line" className="h2 mb-5">Finish line</h2>
      <fieldset>
        <legend className="mb-3 text-sm text-muted">Episodes a night{recent ? `, my pace lately is ${recent}` : ""}</legend>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
          <div className="flex flex-wrap gap-2">
            {paces.map((p) => (
              <label key={p} className="block">
                <input type="radio" name={id} value={p} checked={pace === p} onChange={() => choose(p)} className="pace-input sr-only" />
                <span className="pace-plate">{p}</span>
              </label>
            ))}
          </div>
          <p aria-live="polite" className="pace-result">
            <span className="sign">Finish</span>
            <time dateTime={addDays(today, nights - 1)} className="pace-date">{dayLabel(addDays(today, nights - 1))}</time>
            <span className="caption text-muted">
              in <span className="timing text-text">{nights}</span> {nights === 1 ? "night" : "nights"}
              {minutes ? <>, <span className="font-semibold text-text">{duration(Math.min(left, pace) * minutes)}</span> a night</> : ""}
            </span>
          </p>
        </div>
      </fieldset>
    </section>
  );
}
