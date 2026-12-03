import { Star } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { hours } from "@/lib/distance";
import { plural, score1 } from "@/lib/format";
import { Reveal } from "./Reveal";
import { TimingBoard, type BoardCell } from "./TimingBoard";
import { Gantry } from "./race/Gantry";
import { HeroBackdrop } from "./race/HeroBackdrop";
import { Medal } from "./race/Medal";

export interface Finisher {
  slug: string;
  name: string;
  poster?: string;
  /** Minutes: the course length. */
  runtime?: number;
  seasons?: number;
  episodes: number;
  score?: number;
  /** YYYY-MM-DD, the last episode's watched date. */
  finishedOn?: string;
}

// "FINISHERS" at weight 900 is this many em wide (measured, see .display-fit in globals.css).
const FIT = 3.58;

const PLACES = ["First place", "Second place", "Third place"];
const initialOf = (name: string) => name.trim().slice(0, 1).toUpperCase();

/**
 * The Finishers page: finish gantry, the FINISHERS wordmark spanning the width, a 3-cell timing board, the podium of the three
 * longest courses, and the medal wall. `list` arrives longest course first. A server component with plain public data only.
 */
export function FinishersView({ list }: { list: Finisher[] }) {
  const timed = list.filter((f) => f.runtime);
  const total = timed.reduce((n, f) => n + (f.runtime ?? 0), 0);
  const episodes = list.reduce((n, f) => n + f.episodes, 0);
  const podium = timed.slice(0, 3);
  const cells: BoardCell[] = [
    { label: "Hours run", value: total, format: "hmm", unit: "h:min", hero: true },
    { label: "Finishers", value: list.length, format: "pad3" },
    { label: "Episodes", value: episodes, format: "int" },
  ];
  const caption =
    list.length > 0 && timed.length === 0
      ? "No finished show has a known runtime yet."
      : timed.length < list.length
        ? `Across the ${plural(timed.length, "show")} with a known runtime`
        : undefined;

  return (
    <>
      <section aria-labelledby="finishers-title" className="bleed">
        <Gantry text="Finish line" tone="finish">
          <HeroBackdrop />
          <div className="hero-body">
            <h1 id="finishers-title" className="display-fit wordmark-line" style={{ "--fit": FIT } as React.CSSProperties}>
              <span className="display-fit-text" translate="no">Finishers</span>
            </h1>
            <div className="mt-8">
              <TimingBoard cells={cells} caption={caption} />
            </div>
          </div>
        </Gantry>
      </section>

      {list.length === 0 ? (
        <section aria-labelledby="no-finishers" className="mt-12 lg:mt-16">
          <h2 id="no-finishers" className="h2">No finishers yet</h2>
          <p className="body-l mt-4 max-w-prose">Shows land here when every episode is watched.</p>
          <div className="podium-stage mt-12">
            <ol aria-hidden="true" className="podium podium-empty">
              {[1, 2, 3].map((place) => (
                <li key={place} className={`podium-${place}`}>
                  <div className="podium-block" />
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : (
        <>
          {podium.length === 3 && (
            <section aria-labelledby="longest" className="mt-12 lg:mt-16">
              <Reveal>
                <h2 id="longest" className="h2 mb-10 lg:mb-14">Longest courses</h2>
              </Reveal>
              <div className="podium-stage">
                <Reveal as="ol" stagger className="podium">
                  {podium.map((f, i) => (
                    <li key={f.slug} className={`podium-${i + 1}`}>
                      <Link href={`/show/${f.slug}`} className="medal podium-top">
                        <span className="fit-medal">
                          <Medal poster={f.poster} initial={initialOf(f.name)} size={200} swing />
                        </span>
                        <h3 className="h3 podium-name">{f.name}</h3>
                        <p className="numeral fig-s text-gold-text">{hours(f.runtime ?? 0)}</p>
                      </Link>
                      <div className="podium-block">
                        <span aria-hidden="true">{i + 1}</span>
                        <span className="sr-only">{PLACES[i]}</span>
                      </div>
                    </li>
                  ))}
                </Reveal>
              </div>
            </section>
          )}

          <section aria-labelledby="wall" className={podium.length === 3 ? "mt-[var(--section)]" : "mt-12 lg:mt-16"}>
            <Reveal>
              <h2 id="wall" className="h2 mb-10 lg:mb-14">Medal wall</h2>
            </Reveal>
            <ul className="wall">
              {list.map((f) => (
                <Reveal as="li" key={f.slug}>
                  <Link href={`/show/${f.slug}`} className="medal wall-link">
                    <span className="medal-drop fit-medal">
                      <Medal poster={f.poster} initial={initialOf(f.name)} size={180} swing />
                    </span>
                    <span className="wall-text flex flex-col items-center">
                      <span className="wall-name">{f.name}</span>
                      {f.runtime ? <span className="numeral fig-xs mt-2 text-gold-text">{hours(f.runtime)}</span> : null}
                      {f.finishedOn && (
                        <span className="mt-3 flex flex-wrap items-baseline justify-center gap-x-2">
                          <span className="caption text-muted">Finished</span>
                          <time dateTime={f.finishedOn} className="timing">{f.finishedOn}</time>
                        </span>
                      )}
                      {f.score !== undefined && (
                        <span className="mt-2 inline-flex items-center gap-1" title="My score">
                          <Star size={12} weight="fill" aria-hidden />
                          <span className="sr-only">My score </span>
                          <span className="timing">{score1(f.score)}</span>
                        </span>
                      )}
                      <span className="caption mt-2 text-muted">
                        {[f.seasons && plural(f.seasons, "season"), f.episodes > 0 && plural(f.episodes, "episode")].filter(Boolean).join(", ") || "Length unknown"}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
