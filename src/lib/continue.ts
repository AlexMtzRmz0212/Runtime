import { episodesByShow, type Library } from "./library";
import { aired, sortEpisodes } from "./progress";
import { summarize } from "./summary";
import type { Distance, Progress } from "./types";

/** Episodes sent ahead per show, so ticking in the side peek steps on without waiting for Notion. */
const AHEAD = 20;

export interface RunItem {
  slug: string;
  name: string;
  poster?: string;
  status?: string;
  progress: Progress;
  distance?: Distance;
  /** Aired episodes not watched yet, the next one first. Empty for a show without an episode list. */
  upcoming: { season: number; episode: number; title: string }[];
  /** "S2E12" guessed from the show's columns, when there is no episode list to tick. */
  guess?: string;
}

/** Shows in progress with something to watch, the one touched last first. Public fields only. */
export function continueList(library: Library, today: string): RunItem[] {
  const byShow = episodesByShow(library.episodes);
  return summarize(library)
    .map((summary, i) => ({ summary, episodes: sortEpisodes(byShow.get(library.shows[i].pageId) ?? []) }))
    .filter(({ summary }) => summary.status === "In Progress")
    .sort((a, b) => (b.summary.lastActive ?? "").localeCompare(a.summary.lastActive ?? ""))
    .flatMap(({ summary: s, episodes }) => {
      const open = aired(episodes, today).filter((e) => !e.watched);
      // The one on screen comes first, as on the show's page.
      const current = open.find((e) => e.watching);
      const upcoming = (current ? [current, ...open.filter((e) => e !== current)] : open).slice(0, AHEAD).map(({ season, episode, title }) => ({ season, episode, title }));
      const guess = episodes.length === 0 ? s.next : undefined;
      if (upcoming.length === 0 && !guess) return [];
      return [{ slug: s.slug, name: s.name, poster: s.poster, status: s.status, progress: s.progress, distance: s.distance, upcoming, guess }];
    });
}
