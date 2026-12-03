import type { Metadata } from "next";
import { FinishersView, type Finisher } from "@/components/FinishersView";
import { SetupError } from "@/components/SetupError";
import { episodesByShow, getLibrary, type Library } from "@/lib/library";

export const revalidate = 900;
export const metadata: Metadata = { title: "Finishers" };

/** Every show watched to the end, longest course first. */
function finishers({ shows, episodes }: Library): Finisher[] {
  const byShow = episodesByShow(episodes);
  return shows
    .filter((s) => s.status === "Watched")
    .map((s) => {
      const eps = byShow.get(s.pageId) ?? [];
      return {
        slug: s.slug,
        name: s.name,
        poster: s.poster,
        runtime: s.runtime,
        seasons: s.seasons,
        episodes: eps.filter((e) => e.watched).length,
        score: s.score,
        finishedOn: eps.flatMap((e) => (e.watched && e.watchedDate ? [e.watchedDate] : [])).sort().at(-1)?.slice(0, 10),
      };
    })
    .sort((a, b) => (b.runtime ?? -1) - (a.runtime ?? -1) || a.name.localeCompare(b.name));
}

export default async function Finishers() {
  let list: Finisher[];
  try {
    list = finishers(await getLibrary());
  } catch (error) {
    return <SetupError error={error} />;
  }
  return <FinishersView list={list} />;
}
