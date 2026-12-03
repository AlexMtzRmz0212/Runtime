"use client";

import { CaretLeft, Check, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { RunItem } from "@/lib/continue";
import { hours } from "@/lib/distance";
import { episodeLabel } from "@/lib/progress";
import { localDay, SAVE_FAILED, sendPatch } from "@/lib/tick";
import { ProgressBar } from "./Bits";
import { Poster } from "./Poster";
import { Spinner } from "./Progress";
import { useOwner } from "./useOwner";
import { Strip } from "./race/Strip";

type Episode = RunItem["upcoming"][number];
interface Tick {
  slug: string;
  name: string;
  season: number;
  episode: number;
}

const keyOf = (slug: string, e: { season: number; episode: number }) => `${slug}-${e.season}-${e.episode}`;

/** A fresh list in the order already on screen, so a row never moves out from under the pointer while the panel is open. */
function inPlace(old: RunItem[] | null, fresh: RunItem[]): RunItem[] {
  if (!old) return fresh;
  const place = new Map(old.map((s, i) => [s.slug, i]));
  return [...fresh].sort((a, b) => (place.get(a.slug) ?? old.length) - (place.get(b.slug) ?? old.length));
}

/** On the Library the tab waits until "Continue the run" has scrolled out of sight; elsewhere it is always there. */
function useTabShown(path: string) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const section = path === "/" ? document.querySelector('section[aria-labelledby="continue"]') : null;
    if (!section) {
      setAway(true);
      return;
    }
    const watcher = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    watcher.observe(section);
    return () => watcher.disconnect();
  }, [path]);
  return away && path !== "/login";
}

/**
 * "Continue the run" within reach from any page: a tab on the right edge slides out a panel with the next episode of every
 * show in progress. The owner can tick it watched right there; ticks show at once and are saved one after another behind.
 */
export function ContinuePeek() {
  const path = usePathname();
  const shown = useTabShown(path);
  const owner = useOwner();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [shows, setShows] = useState<RunItem[] | null>(null);
  const [failed, setFailed] = useState("");
  const [error, setError] = useState("");
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const [undo, setUndo] = useState<Tick | null>(null);
  const [pending, setPending] = useState(0);
  const waiting = useRef(0);
  const queued = useRef(Promise.resolve());

  useEffect(() => {
    if (pending === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  async function load(keepOrder: boolean) {
    try {
      const res = await fetch("/api/continue", { cache: "no-store" });
      const data = (await res.json()) as { shows?: RunItem[]; error?: string };
      if (!res.ok || !data.shows) throw new Error(data.error);
      const fresh = data.shows;
      setShows((old) => inPlace(keepOrder ? old : null, fresh));
      setFailed("");
      // With nothing left to save, the list from the server already has every tick.
      if (waiting.current === 0) setTicked(new Set());
    } catch {
      setFailed("Couldn't load your shows. Close this and try again.");
    }
  }

  function enqueue(request: () => Promise<void>, onFail: () => void) {
    setPending(++waiting.current);
    setError("");
    queued.current = queued.current.then(async () => {
      try {
        await request();
      } catch (e) {
        onFail();
        setError(e instanceof Error ? e.message : SAVE_FAILED);
      }
      setPending(--waiting.current);
      if (waiting.current === 0) {
        await load(true);
        router.refresh();
      }
    });
  }

  const forget = (key: string) => setTicked((old) => new Set([...old].filter((k) => k !== key)));

  function watched(show: RunItem, e: Episode) {
    const key = keyOf(show.slug, e);
    const tick = { slug: show.slug, name: show.name, season: e.season, episode: e.episode };
    setTicked((old) => new Set(old).add(key));
    setUndo(tick);
    enqueue(
      () => sendPatch("/api/episodes", { show: tick.slug, season: tick.season, episodes: [tick.episode], watched: true, date: localDay() }),
      () => {
        forget(key);
        setUndo(null);
      },
    );
  }

  function takeBack(tick: Tick) {
    setUndo(null);
    forget(keyOf(tick.slug, tick));
    enqueue(
      () => sendPatch("/api/episodes", { show: tick.slug, season: tick.season, episodes: [tick.episode], watched: false }),
      () => {},
    );
  }

  const close = () => dialog.current?.close();

  return (
    <>
      {shown && (
        <button
          type="button"
          className="peek-tab"
          aria-haspopup="dialog"
          onClick={() => {
            dialog.current?.showModal();
            setError("");
            load(false);
          }}
        >
          <CaretLeft size={14} weight="bold" aria-hidden />
          <span className="peek-tab-text">Continue</span>
        </button>
      )}
      <dialog ref={dialog} aria-labelledby="peek-title" className="peek" onClick={(e) => e.target === dialog.current && close()}>
        <div className="flex h-full flex-col">
          <Strip kind="chevron" height={12} className="shrink-0 text-accent" />
          <div className="flex items-center justify-between gap-3 border-b-2 border-border p-4">
            <h2 id="peek-title" className="h2">Continue</h2>
            <button type="button" className="dialog-close" aria-label="Close" onClick={close}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3 text-sm text-muted empty:hidden">
            {pending > 0 && (
              <span className="inline-flex items-center gap-2">
                <Spinner />
                Saving to Notion…
              </span>
            )}
            {undo && (
              <>
                <span>
                  {undo.name} {episodeLabel(undo.season, undo.episode)} marked watched.
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => takeBack(undo)}>
                  Undo
                </button>
              </>
            )}
          </div>
          {(error || failed) && <p role="alert" className="field-error px-4 pt-3">{error || failed}</p>}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
            {!shows ? (
              !failed && (
                <p className="inline-flex items-center gap-2 text-muted">
                  <Spinner />
                  Loading…
                </p>
              )
            ) : shows.length === 0 ? (
              <p className="text-muted">Nothing in progress with an episode waiting.</p>
            ) : (
              <ul className="flex flex-col gap-5">
                {shows.map((s) => {
                  const next = s.upcoming.find((e) => !ticked.has(keyOf(s.slug, e)));
                  const left = s.distance ? s.distance.total - s.distance.done : 0;
                  return (
                    <li key={s.slug} className="flex gap-3 border-b-2 border-dashed border-border pb-5 last:border-b-0 last:pb-0">
                      <Link href={`/show/${s.slug}`} onClick={close} tabIndex={-1} aria-hidden="true" className="w-14 shrink-0 self-start">
                        <Poster url={s.poster} name={s.name} className="w-full" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link href={`/show/${s.slug}`} onClick={close} className="block truncate font-bold hover:underline">
                          {s.name}
                        </Link>
                        <p className="mt-1 flex min-w-0 items-baseline gap-2">
                          <span className="row-code shrink-0">{next ? episodeLabel(next.season, next.episode) : (s.guess ?? "Done")}</span>
                          {next && <span className="truncate text-sm text-muted">{next.title}</span>}
                        </p>
                        <div className="mt-2">
                          <ProgressBar progress={s.progress} status={s.status} label={`${s.name} progress`} />
                        </div>
                        <div className="mt-2 flex min-h-9 items-center justify-between gap-3">
                          <span className="caption text-muted">{left > 0 ? `${hours(left)} to go` : ""}</span>
                          {owner && next && (
                            <button type="button" className="btn btn-primary btn-sm" aria-label={`Mark ${s.name} ${episodeLabel(next.season, next.episode)} watched`} onClick={() => watched(s, next)}>
                              <Check size={14} weight="bold" aria-hidden />
                              Watched
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
