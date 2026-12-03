import { attachEpisodes, mergeShows } from "./merge";
import { getStore } from "./store";
import type { Episode, Show, ShowPatch } from "./types";

export interface Library {
  shows: Show[];
  episodes: Episode[];
}

// Reading every episode takes several seconds (Notion hands out 100 rows per request), so pages never wait for it when
// there is a copy in memory: an old copy is served at once and re-read behind. The app's own writes are folded into the
// copy (patchLibrary), so it only lags behind edits made directly in Notion.
const onVercel = Boolean(process.env.VERCEL);
const TTL_MS = onVercel ? 15_000 : 60_000;
// On Vercel there are several instances and nothing runs behind a finished request, so an old copy is never served.
const MAX_STALE_MS = onVercel ? TTL_MS : 60 * 60_000;

interface Entry {
  at: number;
  value: Promise<Library>;
  refreshing?: boolean;
}
// On globalThis so that pages and API routes share one copy even when they are bundled apart.
const holder = globalThis as typeof globalThis & { runtimeLibrary?: { entry?: Entry; version: number } };
const state = (holder.runtimeLibrary ??= { version: 0 });

async function read(): Promise<Library> {
  const store = getStore();
  const [rows, episodes] = await Promise.all([store.listShows(), store.listEpisodes()]);
  const shows = mergeShows(rows);
  return { shows, episodes: attachEpisodes(shows, episodes) };
}

function keep(at: number, value: Promise<Library>): Promise<Library> {
  const entry: Entry = { at, value };
  state.entry = entry;
  value.catch(() => {
    if (state.entry === entry) state.entry = undefined;
  });
  return value;
}

function refreshBehind(entry: Entry) {
  if (entry.refreshing) return;
  entry.refreshing = true;
  const at = Date.now();
  const { version } = state;
  read()
    .then((library) => {
      // A write that happened meanwhile may be missing from this read, so it is thrown away.
      if (state.version === version) keep(at, Promise.resolve(library));
    })
    .catch(() => {})
    .finally(() => {
      entry.refreshing = false;
    });
}

export function getLibrary({ fresh = false } = {}): Promise<Library> {
  const entry = state.entry;
  const age = entry ? Date.now() - entry.at : Infinity;
  if (fresh || !entry || age > MAX_STALE_MS) return keep(Date.now(), read());
  if (age > TTL_MS) refreshBehind(entry);
  return entry.value;
}

/** Forget the copy: the next page waits for a full read. */
export const invalidateLibrary = () => {
  state.version++;
  state.entry = undefined;
};

/** Fold something just written to (or read from) Notion into the copy, instead of re-reading everything. */
export function patchLibrary(change: (library: Library) => Library) {
  state.version++;
  if (state.entry) keep(state.entry.at, state.entry.value.then(change));
}

/** One show and its episodes straight from Notion: a request or two instead of the whole library. */
export async function readShow(slug: string): Promise<{ show: Show; episodes: Episode[] } | undefined> {
  const find = (l: { shows: Show[] }) => l.shows.find((s) => s.slug === slug);
  const known = find(await getLibrary()) ?? find(await getLibrary({ fresh: true }));
  if (!known) return undefined;
  const store = getStore();
  const [rows, listed] = await Promise.all([store.listShows(), store.listEpisodes(known.pageIds)]);
  const shows = mergeShows(rows);
  const show = find({ shows });
  if (!show) return undefined;
  const episodes = attachEpisodes(shows, listed).filter((e) => e.showPageId === show.pageId);
  patchLibrary((l) => ({
    shows: l.shows.map((s) => (s.slug === slug ? show : s)),
    episodes: [...l.episodes.filter((e) => e.showPageId !== known.pageId), ...episodes],
  }));
  return { show, episodes };
}

/** The copy after episodes (by page id) and, optionally, their show's columns were written. */
export function withWrites(library: Library, slug: string, episodeIds: Set<string>, episode: Partial<Episode>, show: ShowPatch = {}): Library {
  const editedTime = new Date().toISOString();
  const columns = Object.fromEntries(Object.entries(show).map(([key, value]) => [key, value ?? undefined])) as Partial<Show>;
  return {
    shows: Object.keys(columns).length > 0 ? library.shows.map((s) => (s.slug === slug ? { ...s, ...columns, editedTime } : s)) : library.shows,
    episodes: library.episodes.map((e) => (episodeIds.has(e.pageId) ? { ...e, ...episode, editedTime } : e)),
  };
}

export function episodesByShow(episodes: Episode[]): Map<string, Episode[]> {
  const map = new Map<string, Episode[]>();
  for (const ep of episodes) {
    const list = map.get(ep.showPageId);
    if (list) list.push(ep);
    else map.set(ep.showPageId, [ep]);
  }
  return map;
}
