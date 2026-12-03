import { describe, expect, it } from "vitest";
import { bibNumbers } from "@/lib/bib";
import { libraryStats } from "@/lib/stats";
import type { ShowSummary } from "@/lib/types";

describe("bibNumbers", () => {
  it("gives Top picks their rank and everyone else a three-digit number", () => {
    const bibs = bibNumbers([{ slug: "severance", top: "01" }, { slug: "lost", top: "03" }, { slug: "the-wire" }, { slug: "ted-lasso" }]);
    expect(bibs.get("severance")).toBe(1);
    expect(bibs.get("lost")).toBe(3);
    for (const slug of ["the-wire", "ted-lasso"]) {
      const n = bibs.get(slug) as number;
      expect(n).toBeGreaterThanOrEqual(100);
      expect(n).toBeLessThanOrEqual(999);
    }
  });
  it("is stable: the same slug always wears the same number, whatever the list order", () => {
    const a = bibNumbers([{ slug: "a" }, { slug: "b" }, { slug: "c" }]);
    const b = bibNumbers([{ slug: "c" }, { slug: "a" }, { slug: "b" }]);
    expect([...a]).toEqual([...b]);
    expect(bibNumbers([{ slug: "a" }]).get("a")).toBe(a.get("a"));
  });
  it("never hands out the same number twice", () => {
    const shows = Array.from({ length: 400 }, (_, i) => ({ slug: `show-${i}` }));
    const numbers = [...bibNumbers(shows).values()];
    expect(new Set(numbers).size).toBe(400);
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
