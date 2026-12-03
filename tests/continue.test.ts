import { describe, expect, it } from "vitest";
import { continueList } from "@/lib/continue";
import type { Episode, Show } from "@/lib/types";

const show = (slug: string, over: Partial<Show> = {}): Show => ({ slug, name: slug, pageId: slug, pageIds: [slug], status: "In Progress", genres: [], cast: [], directors: [], ...over });
const ep = (showPageId: string, episode: number, over: Partial<Episode> = {}): Episode => ({ pageId: `${showPageId}-${episode}`, showPageId, season: 1, episode, title: `E${episode}`, watched: false, ...over });

describe("continueList", () => {
  it("lists shows in progress, last touched first, with the episode on screen ahead of the rest", () => {
    const list = continueList(
      {
        shows: [show("old", { editedTime: "2026-01-01T00:00:00Z" }), show("new", { editedTime: "2026-02-01T00:00:00Z" }), show("done", { status: "Watched" })],
        episodes: [ep("old", 1), ep("new", 1, { watched: true }), ep("new", 2), ep("new", 3, { watching: true }), ep("done", 1)],
      },
      "2026-12-03",
    );
    expect(list.map((s) => s.slug)).toEqual(["new", "old"]);
    expect(list[0].upcoming.map((e) => e.episode)).toEqual([3, 2]);
  });
  it("leaves out a show that is caught up, and unaired episodes", () => {
    const list = continueList({ shows: [show("a")], episodes: [ep("a", 1, { watched: true }), ep("a", 2, { airDate: "2027-01-01" })] }, "2026-12-03");
    expect(list).toEqual([]);
  });
  it("guesses the next episode of a show without a list, with nothing to tick", () => {
    const [item] = continueList({ shows: [show("a", { currentSeason: 2, lastWatchedEpisode: 3 })], episodes: [] }, "2026-12-03");
    expect(item).toMatchObject({ guess: "S2E04", upcoming: [] });
  });
  it("sends no Notion ids", () => {
    const text = JSON.stringify(continueList({ shows: [show("a", { pageId: "secret-page", pageIds: ["secret-page"] })], episodes: [ep("secret-page", 1, { pageId: "secret-episode" })] }, "2026-12-03"));
    expect(text).not.toContain("secret");
  });
});
