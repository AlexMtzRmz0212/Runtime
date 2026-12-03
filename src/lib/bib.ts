/** FNV-1a, 32 bit: a small, stable string hash (the same on the server and in the browser). */
function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

const FIRST = 100;
const COUNT = 900; // 100 to 999

/**
 * Every show's race-bib number. Top picks wear their rank (1, 2, 3…: the elite bibs); everyone else gets FNV-1a(slug) mod 900 + 100,
 * nudged up by one (wrapping 999 to 100) while another show already wears it. Shows are handled in slug order, so the same library
 * always gives the same numbers. The Library and the show page both call this with the full list of shows.
 */
export function bibNumbers(shows: { slug: string; top?: string }[]): Map<string, number> {
  const bibs = new Map<string, number>();
  const taken = new Set<number>();
  const sorted = [...shows].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const rest: string[] = [];
  for (const s of sorted) {
    const rank = s.top ? Number(s.top) : NaN;
    if (Number.isInteger(rank) && rank > 0 && rank < FIRST) {
      bibs.set(s.slug, rank);
      taken.add(rank);
    } else {
      rest.push(s.slug);
    }
  }
  for (const [i, slug] of rest.entries()) {
    if (i >= COUNT) break; // more shows than numbers: unreachable in practice, and it keeps the probe below finite
    let n = FIRST + (fnv1a(slug) % COUNT);
    while (taken.has(n)) n = n === FIRST + COUNT - 1 ? FIRST : n + 1;
    bibs.set(slug, n);
    taken.add(n);
  }
  return bibs;
}
