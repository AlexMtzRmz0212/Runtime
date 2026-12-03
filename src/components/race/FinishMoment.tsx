"use client";

import { useSyncExternalStore } from "react";
import { plural } from "@/lib/format";
import { toast } from "../toast";
import { Medal } from "./Medal";
import { Strip } from "./Strip";

export interface Finish {
  slug: string;
  name: string;
  /** Episodes watched, when the show has an episode list. */
  episodes?: number;
  /** The course length as text ("125 h"), when known. */
  hours?: string;
  /** The cover (raw TVmaze URL), drawn on the medal. */
  poster?: string;
}

interface Layer extends Finish {
  id: number;
}

// A tiny module store, like toast.ts: fireFinish() can be called from any client code, and the one <FinishMoment /> on the page draws it.
let layer: Layer | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => layer;
const getServerSnapshot = () => null;

const TAPE_MS = 400; // the tape breaks here: confetti, and the toast a beat later
const LAYER_MS = 3300; // the layer has finished playing by here

/** Mini medal: a V ribbon over a disc. The toast's icon (and the only thing shown with reduced motion). */
function MiniMedal() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-6" fill="currentColor">
      <path d="M6 1h4.2L12 8.5M18 1h-4.2L12 8.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="16" r="7" />
    </svg>
  );
}

/**
 * The finish-line moment: a tape across the page that breaks, a burst of confetti and the medal dropping in, with a toast that
 * stays. Call it when a show is completed: fireFinish({ slug, name, episodes, hours, poster }). Plays once per show per browser
 * session. With reduced motion only the toast shows. It is drawn by <FinishMoment /> (mount it once on the show page), never
 * takes pointer events, and the page underneath carries on as usual.
 */
export function fireFinish(finish: Finish): void {
  if (typeof window === "undefined") return;
  const key = `runtime-finish:${finish.slug}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {}

  const parts = [finish.episodes ? plural(finish.episodes, "episode") : "", finish.hours ? `${finish.hours} run` : ""].filter(Boolean).join(", ");
  const showToast = () => toast({ title: "Finish line", body: `${finish.name} complete.${parts ? ` ${parts}.` : ""}`, icon: <MiniMedal />, action: { label: "See the finishers", href: "/finishers" } });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    showToast();
    return;
  }

  const id = nextId++;
  layer = { ...finish, id };
  emit();
  // The confetti is loaded only now, so it never weighs on a page where nothing finishes.
  const confetti = import("./Confetti");
  window.setTimeout(() => {
    confetti.then((m) => m.burst({ x: window.innerWidth / 2, y: window.innerHeight * 0.38 + 24 })).catch(() => {});
    showToast();
  }, TAPE_MS);
  window.setTimeout(() => {
    if (layer?.id === id) {
      layer = null;
      emit();
    }
  }, LAYER_MS);
}

const WORDS = Array.from({ length: 24 }, (_, i) => i);

function Tape({ side }: { side: "l" | "r" }) {
  return (
    <div className={`finish-tape finish-tape-${side}`}>
      <div className="finish-tape-in">
        <Strip kind="chevron" height={10} />
        <p className="finish-tape-band sign">
          {WORDS.map((i) => (
            <span key={i}>Finish</span>
          ))}
        </p>
        <Strip kind="chevron" height={10} />
      </div>
    </div>
  );
}

/** Mount once on a page that can finish a show. Renders nothing until fireFinish() runs. */
export function FinishMoment() {
  const active = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!active) return null;
  return (
    <div aria-hidden="true" className="finish-layer" key={active.id}>
      <Tape side="l" />
      <Tape side="r" />
      <div className="finish-medal">
        <div className="finish-medal-drop">
          <Medal poster={active.poster} initial={active.name.trim().slice(0, 1).toUpperCase()} size={160} swing />
        </div>
      </div>
    </div>
  );
}
