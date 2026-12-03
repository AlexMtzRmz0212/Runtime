import type { Metadata } from "next";
import { RankEditor, type RankShow } from "@/components/RankEditor";
import { SetupError } from "@/components/SetupError";
import { yearLabel } from "@/lib/format";
import { mergeShows } from "@/lib/merge";
import { ranked } from "@/lib/ranks";
import { getStore } from "@/lib/store";
import type { Show } from "@/lib/types";

export const metadata: Metadata = { title: "Ranks" };
// Owner only (the proxy sends visitors to sign in), and always the current order.
export const dynamic = "force-dynamic";

const toRankShow = (s: Show): RankShow => ({ slug: s.slug, name: s.name, top: s.top, poster: s.poster, meta: [s.type, yearLabel(s)].filter(Boolean).join(", ") });

export default async function Ranks() {
  let shows: Show[];
  try {
    // Ranks only concern the shows, so the episodes (the slow part) aren't read.
    shows = mergeShows(await getStore().listShows());
  } catch (error) {
    return <SetupError error={error} />;
  }
  const list = ranked(shows).map(toRankShow);
  const others = shows.filter((s) => !s.top).sort((a, b) => a.name.localeCompare(b.name)).map(toRankShow);
  return <RankEditor list={list} others={others} />;
}
