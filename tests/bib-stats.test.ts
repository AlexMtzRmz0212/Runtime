import { describe, expect, it } from "vitest";
import { bibNumbers } from "@/lib/bib";
import { libraryStats } from "@/lib/stats";
import type { ShowSummary } from "@/lib/types";

describe("bibNumbers", () => {
  it("gives every show, Top picks included, its length in hours and minutes", () => {
    const bibs = bibNumbers([{ slug: "severance", runtime: 900 }, { slug: "the-wire", runtime: 3612 }, { slug: "short", runtime: 45 }]);
    expect([...bibs.values()]).toEqual(["1500", "6012", "045"]);
  });
  it("shows a question mark while the length isn't known", () => {
    expect(bibNumbers([{ slug: "ted-lasso" }]).get("ted-lasso")).toBe("?");
  });
  it("lets shows of the same length wear the same bib", () => {
    expect([...bibNumbers([{ slug: "a", runtime: 600 }, { slug: "b", runtime: 600 }]).values()]).toEqual(["1000", "1000"]);
  });
  it("copes with an empty library", () => {
    expect(bibNumbers([]).size).toBe(0);
  });
});

const now = Date.parse("2026-10-21T12:00:00Z");
const show = (over: Partial<ShowSummary>): Pick<ShowSummary, "status" | "progress" | "distance" | "lastActive"> => ({
  progress: { watched: 0, total: 0, percent: 0, source: "none" },
  ...over,
});

describe("libraryStats", () => {
  it("adds up the library", () => {
    const stats = libraryStats(
      [
        show({ status: "In Progress", progress: { watched: 3, total: 10, percent: 30, source: "episodes" }, distance: { total: 600, done: 180 }, lastActive: "2026-10-20T08:00:00Z" }),
        show({ status: "Watched", progress: { watched: 8, total: 8, percent: 100, source: "episodes" }, distance: { total: 400, done: 400 }, lastActive: "2026-09-01T08:00:00Z" }),
        show({ status: "Watched", progress: { watched: 0, total: 0, percent: 100, source: "status" } }),
        show({ status: "Want to watch" }),
      ],
      now,
    );
    expect(stats).toEqual({ shows: 4, hoursRun: 580, finished: 2, inProgress: 1, episodes: 11, totalEpisodes: 18, activeWeek: 1 });
  });
  it("counts only the last 7 days as this week", () => {
    const stats = libraryStats([show({ lastActive: "2026-10-14T12:00:00Z" }), show({ lastActive: "2026-10-14T11:59:59Z" }), show({})], now);
    expect(stats.activeWeek).toBe(1);
  });
  it("is all zeros for an empty library", () => {
    expect(libraryStats([], now)).toEqual({ shows: 0, hoursRun: 0, finished: 0, inProgress: 0, episodes: 0, totalEpisodes: 0, activeWeek: 0 });
  });
});
