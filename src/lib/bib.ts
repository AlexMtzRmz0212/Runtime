/**
 * What every show's race bib says: the length of the whole show as hours and minutes written as one number (46 h 58 min is "4658"), or "?" while its Runtime
 * isn't known. Two shows of exactly the same length wear the same bib. Top picks are told apart by their gold band. The
 * Library, Top and show pages all call this.
 */
export function bibNumbers(shows: { slug: string; runtime?: number }[]): Map<string, string> {
  return new Map(shows.map((s) => [s.slug, s.runtime ? bibTime(s.runtime) : "?"]));
}

function bibTime(minutes: number): string {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60)}${String(m % 60).padStart(2, "0")}`;
}
