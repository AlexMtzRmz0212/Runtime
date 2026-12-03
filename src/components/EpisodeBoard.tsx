"use client";

import { Check, Play } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { duration, hours } from "@/lib/distance";
import { dayLabel, plural } from "@/lib/format";
import { aired, episodeLabel, isUpTo, seasonsOf, sortEpisodes } from "@/lib/progress";
import { localDay, SAVE_FAILED, sendPatch } from "@/lib/tick";
import type { PublicEpisode } from "@/lib/types";
import { Spinner } from "./Progress";
import { RunProvider } from "./RunState";
import { toast } from "./Toaster";
import { useOwner } from "./useOwner";
import { Bib } from "./race/Bib";
import { fireFinish, type Finish } from "./race/FinishMoment";
import { MileMarker } from "./race/MileMarker";
import { Stopwatch } from "./race/Stopwatch";
import { Strip } from "./race/Strip";

const key = (e: { season: number; episode: number }) => `${e.season}-${e.episode}`;
const seasonName = (season: number) => (season === 0 ? "Specials" : `Season ${season}`);
const seasonShort = (season: number) => (season === 0 ? "Sp" : `S${season}`);
const named = (e: PublicEpisode) => e.title && e.title !== `Episode ${e.episode}`;
/** Episodes listed under the next one in the feed. */
const QUEUE = 3;

type Change = { season: number; episodes?: number[]; upTo?: { season: number; episode: number }; watched: boolean };
/** What follows a save that went through: seasons to announce, and whether the whole show is done. */
type Effects = { cleared: number[]; finish?: Finish };

/** The bib number, split-flap style: when it changes the old one leaves upward and the new one rises from below. */
function SplitFlap({ value }: { value: string }) {
  const [state, setState] = useState({ cur: value, prev: "" });
  if (state.cur !== value) setState({ cur: value, prev: state.cur });
  useEffect(() => {
    if (!state.prev) return;
    const t = window.setTimeout(() => setState((s) => ({ ...s, prev: "" })), 450);
    return () => window.clearTimeout(t);
  }, [state.prev, state.cur]);
  return (
    <span className="flap-num">
      {state.prev && (
        <span key={`out-${state.prev}`} aria-hidden="true" className="flap-out">
          {state.prev}
        </span>
      )}
      <span key={state.cur} className={state.prev ? "flap-in" : "block"}>
        {state.cur}
      </span>
    </span>
  );
}

/**
 * The show's episodes in two parts. First the feed: the next episode as a race bib (the owner starts it and ticks it watched,
 * and the one after steps up), with the few after it underneath; watched ones never show here. On a wide screen it sits in a
 * column beside `header` (the show's own header), under it on narrower ones. Then the splits: a plate per season that opens and
 * folds that season's episodes, for ticking anything by hand. It also shares the episodes with the header (RunState), so the
 * course figure, the pacer flag and the pace dial move with each tick, and it announces cleared splits and the finish.
 */
export function EpisodeBoard({
  slug,
  name,
  poster,
  episodes: initial,
  today,
  minutes,
  header,
}: {
  slug: string;
  name: string;
  poster?: string;
  episodes: PublicEpisode[];
  today: string;
  minutes?: number;
  header: React.ReactNode;
}) {
  const owner = useOwner();
  const router = useRouter();
  const [episodes, setEpisodes] = useState(initial);
  // Ticks show at once and are saved one after another behind; `pending` counts the ones not in Notion yet.
  const [pending, setPending] = useState(0);
  const waiting = useRef(0);
  const queued = useRef(Promise.resolve());
  const busy = pending > 0;
  // The page re-renders on the server after every save (and after a status change marks episodes); follow what it sends,
  // but not while ticks are still on their way, or they would flicker back.
  useEffect(() => {
    if (waiting.current === 0) setEpisodes(initial);
  }, [initial]);
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);
  const [error, setError] = useState("");
  // After ticking episodes: which ones, so one click can take them back.
  const [undo, setUndo] = useState<PublicEpisode[] | null>(null);
  // Episodes the last tick changed (their check pops in), and seasons it cleared (their plate stamps).
  const [popped, setPopped] = useState<Set<string>>(() => new Set());
  const [stamped, setStamped] = useState<number[]>([]);
  useEffect(() => {
    if (stamped.length === 0) return;
    const t = window.setTimeout(() => setStamped([]), 700);
    return () => window.clearTimeout(t);
  }, [stamped]);

  const sorted = useMemo(() => sortEpisodes(episodes), [episodes]);
  const seasons = useMemo(() => seasonsOf(episodes), [episodes]);
  const open = sorted.filter((e) => !e.watched && (!e.airDate || e.airDate <= today));
  // The one on screen comes first, else the first aired one not watched yet.
  const next = open.find((e) => e.watching) ?? open[0];
  const queue = open.filter((e) => e !== next).slice(0, QUEUE);
  const soon = next ? undefined : sorted.find((e) => !e.watched && e.airDate && e.airDate > today);

  // The feed already shows where you are, so the seasons start folded: a season's plate opens its episodes, and pressing
  // it again folds them away.
  const [current, setCurrent] = useState<number | null>(null);

  /** Run a request after the ones already waiting; once the last is through, fetch what Notion has now. */
  function enqueue(request: () => Promise<void>) {
    setPending(++waiting.current);
    queued.current = queued.current.then(async () => {
      try {
        await request();
      } finally {
        setPending(--waiting.current);
        if (waiting.current === 0) router.refresh();
      }
    });
  }

  function save(before: PublicEpisode[], after: PublicEpisode[], request: () => Promise<void>, marked: PublicEpisode[] = [], effects?: Effects) {
    setEpisodes(after);
    setError("");
    setUndo(null);
    enqueue(async () => {
      try {
        await request();
        if (marked.length > 0) setUndo(marked);
        // Only a save that went through is announced.
        for (const n of effects?.cleared ?? []) {
          const total = seasonsOf(after).find((s) => s.season === n)?.total ?? 0;
          toast({
            title: n === 0 ? "Specials cleared" : `Split ${n} cleared`,
            body: `${seasonName(n)} done.${minutes ? ` ${hours(minutes * total)} run.` : ""}`,
            icon: <MileMarker label={seasonShort(n)} size="sm" done />,
          });
        }
        if (effects?.finish) fireFinish(effects.finish);
      } catch (e) {
        // Put back only what this save changed: later ticks stay.
        const old = new Map(before.flatMap((ep, i) => (ep === after[i] ? [] : [[key(ep), ep] as const])));
        setEpisodes((list) => list.map((ep) => old.get(key(ep)) ?? ep));
        setError(e instanceof Error ? e.message : SAVE_FAILED);
      }
    });
  }

  function apply(change: Change) {
    const before = episodes;
    const date = change.upTo ? undefined : localDay();
    const affected = (e: PublicEpisode) => (change.upTo ? isUpTo(e, change.upTo.season, change.upTo.episode) : e.season === change.season && (!change.episodes || change.episodes.includes(e.episode)));
    const marked = change.watched ? before.filter((e) => affected(e) && !e.watched) : [];
    const after = before.map((e) => (affected(e) && !(change.upTo && e.watched) ? { ...e, watched: change.watched, watchedDate: change.watched ? date : undefined, watching: false } : e));

    // Seasons this tick took from "some left" to "all watched", and whether it ran out the last aired episode of a show with nothing coming.
    const was = new Map(seasonsOf(before).map((s) => [s.season, s.watched]));
    const cleared = change.watched ? seasonsOf(after).flatMap((s) => (s.watched === s.total && (was.get(s.season) ?? 0) < s.total ? [s.season] : [])) : [];
    const isOpen = (e: PublicEpisode) => !e.watched && (!e.airDate || e.airDate <= today);
    const finishing = change.watched && before.some(isOpen) && !after.some(isOpen) && !after.some((e) => !e.watched && e.airDate && e.airDate > today);
    const finish: Finish | undefined = finishing
      ? { slug, name, poster, episodes: after.filter((e) => e.watched).length, hours: minutes ? hours(minutes * aired(after, today).length) : undefined }
      : undefined;

    setPopped(new Set(after.flatMap((e, i) => (e.watched !== before[i].watched ? [key(e)] : []))));
    setStamped(cleared);
    return save(before, after, () => sendPatch("/api/episodes", change.upTo ? { show: slug, upTo: change.upTo, watched: true } : { show: slug, season: change.season, episodes: change.episodes, watched: change.watched, date }), marked, { cleared, finish });
  }

  function toggleWatching(ep: PublicEpisode) {
    const watching = !ep.watching;
    const after = episodes.map((e) => (key(e) === key(ep) ? { ...e, watching } : e));
    setPopped(new Set());
    return save(episodes, after, () => sendPatch("/api/episodes/watching", { show: slug, season: ep.season, episode: ep.episode, watching }));
  }

  /** Untick exactly the episodes the last tick marked, one request per season. */
  function takeBack(marked: PublicEpisode[]) {
    const keys = new Set(marked.map(key));
    setEpisodes((list) => list.map((e) => (keys.has(key(e)) ? { ...e, watched: false, watchedDate: undefined } : e)));
    setPopped(new Set());
    setError("");
    setUndo(null);
    enqueue(async () => {
      try {
        for (const season of new Set(marked.map((e) => e.season))) {
          await sendPatch("/api/episodes", { show: slug, season, episodes: marked.filter((e) => e.season === season).map((e) => e.episode), watched: false });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : SAVE_FAILED);
      }
    });
  }

  if (episodes.length === 0) return null;

  const list = sorted.filter((e) => e.season === current);
  const season = seasons.find((s) => s.season === current);
  const allWatched = season ? season.watched === season.total : false;
  const watching = Boolean(next?.watching);

  return (
    <RunProvider value={episodes}>
      {/* Wide screens: the show's header on the left, and a column on the right with the feed and the splits, never taller
          than the screen; an open season scrolls inside it, so the page itself doesn't have to. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start">
        {header}

        <div className="run-column" data-open={current !== null ? "" : undefined}>
          <section aria-labelledby="up-next" className="shrink-0">
            {/* The status line sits on the heading row, so it never pushes the card down while a save runs. */}
            <div className="mb-4 flex items-end justify-between gap-x-4">
              <h2 id="up-next" className="h2">Up next</h2>
              <div role="status" className="min-w-0 pb-1 text-right text-sm text-muted empty:hidden">
                {busy && (
                  <span className="inline-flex items-center gap-2">
                    <Spinner />
                    Saving to Notion…
                  </span>
                )}
                {undo && !busy && (
                  <p className="flex flex-wrap items-center justify-end gap-x-2">
                    {undo.length === 1 ? `${episodeLabel(undo[0].season, undo[0].episode)} marked watched.` : `Marked ${plural(undo.length, "episode")} as watched.`}
                    <button className="btn btn-ghost btn-sm" onClick={() => takeBack(undo)}>
                      Undo
                    </button>
                  </p>
                )}
              </div>
            </div>
            {error && <p role="alert" className="field-error mb-3">{error}</p>}
            {next ? (
              <div className="upnext">
                <Strip kind="chevron" height={12} className={watching ? "text-accent" : "text-border"} />
                {/* The next episode wears the bib; the band turns course blue while it's on screen. */}
                <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-4 p-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:gap-x-6 sm:p-4 lg:grid-cols-[7.5rem_minmax(0,1fr)] lg:gap-x-4">
                  <Bib size="lg" band={watching ? "Watching" : "Next up"} bandTone="primary" className={`bib-compact ${watching ? "is-watching" : ""}`}>
                    <SplitFlap value={episodeLabel(next.season, next.episode)} />
                  </Bib>
                  <div className="min-w-0">
                    <p className="text-lg leading-tight font-bold break-words">{named(next) ? next.title : `Episode ${next.episode}`}</p>
                    <p className="caption mt-1 text-muted">
                      {[seasonName(next.season), minutes && duration(minutes), next.airDate && `aired ${dayLabel(next.airDate)}`].filter(Boolean).join(", ")}
                    </p>
                    <p className="caption mt-1 text-muted">{plural(open.length, "episode")} left to watch</p>
                  </div>
                  {owner && (
                    <div className="col-span-2 flex gap-2 sm:col-span-1 sm:flex-col lg:col-span-2 lg:flex-row">
                      <button
                        className={`btn flex-1 sm:flex-none ${watching ? "border-primary bg-primary/15" : ""}`}
                        aria-pressed={watching}
                        aria-label={`Watching ${episodeLabel(next.season, next.episode)}`}
                        title={watching ? "Mark as not started" : "Mark as started"}
                        onClick={() => toggleWatching(next)}
                      >
                        <Play size={16} weight={watching ? "fill" : "regular"} aria-hidden />
                        {watching ? "Watching" : "Start"}
                      </button>
                      <button className="btn btn-primary flex-1 sm:flex-none" onClick={() => apply({ season: next.season, episodes: [next.episode], watched: true })}>
                        <Check size={16} weight="bold" aria-hidden />
                        Watched
                      </button>
                    </div>
                  )}
                </div>
                {queue.length > 0 && (
                  <ol aria-label="After that" className="px-2 pb-2 sm:px-3 sm:pb-3">
                    {queue.map((e) => (
                      <li key={key(e)} className="group/row relative flex min-h-11 items-center gap-3 px-2 hover:bg-well/60 focus-within:bg-well/60">
                        <span className="row-code w-16 shrink-0 text-[0.9375rem] text-muted">{episodeLabel(e.season, e.episode)}</span>
                        <span className="min-w-0 flex-1 truncate text-sm">{named(e) ? e.title : `Episode ${e.episode}`}</span>
                        {owner && (
                          <button
                            className="btn btn-sm shrink-0 pointer-fine:absolute pointer-fine:top-1/2 pointer-fine:right-2 pointer-fine:-translate-y-1/2 pointer-fine:bg-panel pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:focus-visible:opacity-100"
                            title={`Mark everything up until ${episodeLabel(e.season, e.episode)} as watched`}
                            onClick={() => apply({ season: e.season, upTo: { season: e.season, episode: e.episode }, watched: true })}
                          >
                            Up until here
                          </button>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ) : (
              <p className="flex items-center gap-3 border-2 border-dashed border-field-edge p-6 text-muted">
                {soon?.airDate ? (
                  <>
                    <Stopwatch className="size-5 shrink-0 text-teal" />
                    <span>
                      Caught up. {episodeLabel(soon.season, soon.episode)} airs <time dateTime={soon.airDate} className="timing text-teal">{dayLabel(soon.airDate)}</time>.
                    </span>
                  </>
                ) : (
                  "Every episode watched."
                )}
              </p>
            )}
          </section>

          <section aria-labelledby="episodes" className="flex min-h-0 flex-col">
            <h2 id="episodes" className="h2 mb-4">Splits</h2>
            <div className="split-row">
              {seasons.map((s) => {
                const on = s.season === current;
                const cleared = s.watched === s.total;
                const stamp = stamped.includes(s.season) ? "split-stamp" : "";
                return (
                  <button
                    key={s.season}
                    id={`tab-${s.season}`}
                    aria-expanded={on}
                    aria-controls={on ? "season-panel" : undefined}
                    aria-label={`${seasonName(s.season)}, ${s.watched} of ${s.total} watched`}
                    data-state={cleared ? "cleared" : s.watched > 0 ? "running" : "untouched"}
                    onClick={() => setCurrent(on ? null : s.season)}
                    className="split-plate"
                  >
                    {cleared && <span aria-hidden="true" className={`split-band ${stamp}`} />}
                    <span className="split-label">
                      {seasonShort(s.season)}
                      {cleared && (
                        <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={stamp}>
                          <path d="M2 6.5 5 9.5 10 3" />
                        </svg>
                      )}
                    </span>
                    <span className="split-count">{s.watched}/{s.total}</span>
                    <span aria-hidden="true" className="split-bar">
                      <span style={{ transform: `scaleX(${s.watched / s.total})` }} />
                    </span>
                  </button>
                );
              })}
            </div>

            {current !== null && (
              <div role="region" id="season-panel" aria-labelledby={`tab-${current}`} className="season-panel mt-2 lg:max-h-[70vh] lg:min-h-48 lg:flex-1 lg:overflow-y-auto">
                <ol className="p-1 sm:p-2">
                  {list.map((e) => {
                    const code = episodeLabel(e.season, e.episode);
                    const isNext = next && key(e) === key(next);
                    const box = (
                      <span className="tick-box" data-on={e.watched ? "" : undefined} data-pop={e.watched && popped.has(key(e)) ? "" : undefined}>
                        <Check size={14} weight="bold" aria-hidden />
                      </span>
                    );
                    return (
                      // Long seasons: rows off screen skip layout and paint until they scroll near.
                      <li key={e.episode} className={`group/row relative flex min-h-11 items-center gap-1 pr-1 [contain-intrinsic-size:auto_2.75rem] [content-visibility:auto] hover:bg-well/60 focus-within:bg-well/60 ${isNext ? "bg-primary/10" : ""}`}>
                        {owner ? (
                          <button
                            className="tick"
                            aria-label={`${code} ${e.title} watched`}
                            aria-pressed={e.watched}
                            onClick={() => apply({ season: e.season, episodes: [e.episode], watched: !e.watched })}
                          >
                            {box}
                          </button>
                        ) : (
                          <span className="grid size-11 flex-none place-items-center" role="img" aria-label={e.watched ? "Watched" : "Not watched"}>
                            {box}
                          </span>
                        )}
                        <span className="row-code w-7 shrink-0 text-right text-[0.8125rem] text-muted">{e.episode}</span>
                        <span className={`min-w-0 flex-1 py-1.5 pl-2 text-[0.9375rem] leading-snug break-words ${e.watched ? "text-muted" : "text-text"}`}>
                          {e.title}
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 empty:hidden">
                            {e.watching && !e.watched && <span className="tick-tag text-primary">Watching</span>}
                            {isNext && !e.watching && <span className="tick-tag text-accent-text">Next up</span>}
                            {e.watchedDate && <time dateTime={e.watchedDate} className="caption text-muted">{dayLabel(e.watchedDate)}</time>}
                            {!e.watched && e.airDate && e.airDate > today && (
                              <span className="caption inline-flex items-center gap-1 text-teal">
                                <Stopwatch className="size-3.5" />
                                airs {dayLabel(e.airDate)}
                              </span>
                            )}
                          </span>
                        </span>
                        {owner && !e.watched && (
                          // Shown on hover where there is a mouse; always shown on touch screens, which can't hover.
                          <button
                            className="btn btn-sm shrink-0 pointer-fine:absolute pointer-fine:top-1/2 pointer-fine:right-2 pointer-fine:-translate-y-1/2 pointer-fine:bg-panel pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:focus-visible:opacity-100"
                            title={`Mark everything up until ${code} as watched`}
                            onClick={() => apply({ season: e.season, upTo: { season: e.season, episode: e.episode }, watched: true })}
                          >
                            Up until here<span className="sr-only"> ({code})</span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
                {owner && season && (
                  <button
                    className="btn m-3 mt-1"
                    onClick={() => {
                      // Unticking throws away the watched dates, so it asks first.
                      if (allWatched && !window.confirm(`Unmark all ${plural(season.total, "episode")} of ${seasonName(season.season)}? Their watched dates will be lost.`)) return;
                      apply({ season: season.season, watched: !allWatched });
                    }}
                  >
                    {allWatched ? "Unmark season" : "Mark season watched"}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </RunProvider>
  );
}
