"use client";

import { Funnel, Star } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { hours } from "@/lib/distance";
import { plural, score1, yearLabel } from "@/lib/format";
import type { ShowSummary } from "@/lib/types";
import { ProgressBar, StatusChip, progressText } from "./Bits";
import { FetchCovers } from "./FetchCovers";
import { Reveal } from "./Reveal";
import { useFindKey } from "./useFindKey";
import { useOwner } from "./useOwner";
import { Poster } from "./Poster";
import { Bib } from "./race/Bib";
import { Strip } from "./race/Strip";

type Sort = "top" | "score" | "imdb" | "name" | "progress";

const SORTS: { value: Sort; label: string }[] = [
  { value: "top", label: "Top picks" },
  { value: "score", label: "My score" },
  { value: "imdb", label: "IMDb" },
  { value: "progress", label: "Progress" },
  { value: "name", label: "Name" },
];

const num = (n?: number) => n ?? -1;

/** Shows listed beside the lead bib in Continue the run; the rest are one click away. */
const ROWS = 5;

/** What is left of a show's course, as a figure and its words: "49 h" + "to go", "125 h" + "run", "12" + "episodes left". Null when there is nothing to say. */
function toGo(s: ShowSummary): { value: string; rest: string } | null {
  if (s.distance) {
    const left = s.distance.total - s.distance.done;
    return left > 0 ? { value: hours(left), rest: "to go" } : { value: hours(s.distance.total), rest: "run" };
  }
  const left = s.progress.total - s.progress.watched;
  return left > 0 ? { value: String(left), rest: left === 1 ? "episode left" : "episodes left" } : null;
}

/** The to-go figure in mono digits with its words in the text face. */
function ToGo({ show, className = "" }: { show: ShowSummary; className?: string }) {
  const t = toGo(show);
  if (!t) return null;
  return (
    <span className={`whitespace-nowrap ${className}`}>
      <span className="timing">{t.value}</span> <span className="caption">{t.rest}</span>
    </span>
  );
}

/** Pinned bibs tilt a little, by what they say: the same bib always hangs the same way. */
const tilt = (bib: string) => (([...bib].reduce((n, c) => n + c.charCodeAt(0), 0) % 7) - 3) * 0.6;

const sorters: Record<Sort, (a: ShowSummary, b: ShowSummary) => number> = {
  top: (a, b) => (a.top ?? "99").localeCompare(b.top ?? "99") || num(b.score) - num(a.score) || a.name.localeCompare(b.name),
  score: (a, b) => num(b.score) - num(a.score) || a.name.localeCompare(b.name),
  imdb: (a, b) => num(b.imdb) - num(a.imdb) || a.name.localeCompare(b.name),
  progress: (a, b) => b.progress.percent - a.progress.percent || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
};

const uniq = (lists: string[][]) => [...new Set(lists.flat())].sort((a, b) => a.localeCompare(b));

const pad3 = (n: number) => String(n).padStart(3, "0");

function Select({ label, value, onChange, options, all }: { label: string; value: string; onChange: (v: string) => void; options: string[]; all: string }) {
  return (
    <label className="block min-w-0 lg:col-span-2">
      <span className="label">{label}</span>
      <select className="input" name={label.toLowerCase()} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

/** `bibs` maps each show's slug to what its race bib says (lib/bib.ts), worked out on the server so the show page agrees. */
export function LibraryView({ shows, bibs, hero }: { shows: ShowSummary[]; bibs: Record<string, string>; hero: ReactNode }) {
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const owner = useOwner();
  const router = useRouter();
  const findKey = useFindKey();

  // Ctrl+F (Cmd+F on a Mac) jumps to the search box here instead of the browser's find. Press it again while the box is
  // focused and the browser's own find opens, so searching the page text is still one more keystroke away.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "f") return;
      const box = searchRef.current;
      if (!box || document.activeElement === box) return;
      e.preventDefault();
      box.focus();
      box.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [genre, setGenre] = useState("");
  const [sort, setSort] = useState<Sort>("top");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fromUrl, setFromUrl] = useState(false);

  // Search, filters and sort live in the address (?q=…&genre=…), so Back from a show returns to the same list and a
  // filtered list can be shared. Read once before the first paint (the server rendered the unfiltered list), then kept
  // in step with replaceState so typing doesn't pile up history entries.
  useLayoutEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ(p.get("q") ?? "");
    setStatus(p.get("status") ?? "");
    setType(p.get("type") ?? "");
    setGenre(p.get("genre") ?? "");
    const s = p.get("sort");
    if (s && s in sorters) setSort(s as Sort);
    setFromUrl(true);
  }, []);
  useEffect(() => {
    if (!fromUrl) return;
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, status, type, genre, sort: sort === "top" ? "" : sort })) if (v) p.set(k, v);
    const search = p.size > 0 ? `?${p}` : "";
    if (search !== window.location.search) window.history.replaceState(null, "", `${window.location.pathname}${search}`);
  }, [fromUrl, q, status, type, genre, sort]);

  const options = useMemo(
    () => ({
      status: uniq([shows.flatMap((s) => (s.status ? [s.status] : []))]),
      type: uniq([shows.flatMap((s) => (s.type ? [s.type] : []))]),
      genre: uniq(shows.map((s) => s.genres)),
    }),
    [shows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return shows
      .filter((s) => (!needle || s.name.toLowerCase().includes(needle)) && (!status || s.status === status) && (!type || s.type === type) && (!genre || s.genres.includes(genre)))
      .sort(sorters[sort]);
  }, [shows, q, status, type, genre, sort]);

  const filtering = Boolean(q || status || type || genre);
  const activeFilters = [status, type, genre].filter(Boolean).length + (sort === "top" ? 0 : 1);
  // The show touched last (a tick, a status change, any edit in Notion) comes first.
  const watching = shows.filter((s) => s.status === "In Progress" && s.next).sort((a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""));
  const [lead, ...others] = watching;
  const rest = others.slice(0, ROWS);
  const more = others.length - rest.length;
  const showInProgress = () => {
    setStatus("In Progress");
    document.getElementById("field")?.scrollIntoView();
  };
  const clearFilters = () => {
    setQ("");
    setStatus("");
    setType("");
    setGenre("");
  };

  return (
    <>
      {/* What you're in the middle of comes first, above the start line. It stays put while the list below is filtered. */}
      {lead && (
        <section aria-labelledby="continue" className="hard mb-10 lg:mb-14">
          <Strip kind="chevron" height={12} className="text-accent" />
          <div className="p-4 sm:p-6 lg:p-8">
            <h2 id="continue" className="h2 mb-6 lg:mb-8">Continue the run</h2>
            {/* The show touched last wears the race bib, its number the next episode; the others line up beside it. */}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:items-start">
              <Link href={`/show/${lead.slug}`} className="lead-link intro-rise max-w-[30rem]" style={{ "--i": 0 } as CSSProperties}>
                <span className="hard block w-[104px] shrink-0 self-start sm:w-[160px]">
                  <Poster url={lead.poster} name={lead.name} priority className="w-full border-2 border-[var(--card-edge)]" />
                </span>
                <Bib size="lg" band={<span className="truncate">{lead.name}</span>} bandTone="primary" className="aspect-auto min-w-0 flex-1">
                  <span className="lead-body flex w-full flex-1 flex-col">
                    <span className="flex flex-1 flex-col items-center justify-center gap-2 py-3">
                      <span className="caption">Next up</span>
                      <span className="numeral lead-num">{lead.next}</span>
                    </span>
                    <span className="tear -mx-4 -mb-3 block px-4 pt-2 pb-6">
                      <ProgressBar progress={lead.progress} status={lead.status} label={`${lead.name} progress`} splits={lead.splits} onPaper runner />
                      <span className="mt-2 flex justify-end">
                        <ToGo show={lead} />
                      </span>
                    </span>
                  </span>
                </Bib>
              </Link>

              {rest.length > 0 && (
                <div className="max-w-[32rem]">
                  <Reveal as="ol" stagger>
                    {rest.map((s, i) => (
                      <li key={s.slug}>
                        <Link href={`/show/${s.slug}`} className="row-link intro-rise" style={{ "--i": i + 1 } as CSSProperties}>
                          <Bib size="md" className="w-[4.75rem] shrink-0 sm:w-[5.75rem]"><span className="pt-1">{s.next}</span></Bib>
                          <span className="min-w-0 flex-1">
                            <span className="row-name block truncate font-bold">{s.name}</span>
                            <span className="mt-2 block max-w-48">
                              <ProgressBar progress={s.progress} status={s.status} label={`${s.name} progress`} />
                            </span>
                          </span>
                          <ToGo show={s} className="shrink-0 text-right text-muted sm:w-24" />
                        </Link>
                      </li>
                    ))}
                  </Reveal>
                  {more > 0 && (
                    <button type="button" className="btn btn-ghost -ml-5 mt-2" onClick={showInProgress}>
                      {plural(more, "more show")} in progress
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {hero}

      <div className="mt-12 lg:mt-16">
        <FetchCovers
          missing={shows.filter((s) => !s.poster).map((s) => ({ slug: s.slug, name: s.name }))}
          noIcon={shows.filter((s) => s.needsIcon).map((s) => ({ slug: s.slug, name: s.name }))}
          noRuntime={shows.filter((s) => s.runtime === undefined).map((s) => ({ slug: s.slug, name: s.name }))}
        />

        <section aria-labelledby="field">
          <Reveal stagger>
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 id="field" className="h2">The field</h2>
              {/* The words are for screen readers; the sighted count is a board figure: 086 / 112 while filtering, 112 otherwise. */}
              <p className="shrink-0 pb-1" aria-live="polite">
                <span className="sr-only">{filtering ? `${filtered.length} of ${plural(shows.length, "show")}` : plural(shows.length, "show")}</span>
                <span aria-hidden="true" className="timing text-[1.125rem]">{filtering ? `${pad3(filtered.length)} / ${pad3(shows.length)}` : pad3(shows.length)}</span>
              </p>
            </div>

            {/* Registration console. On a phone the selects fold behind one Filters button, so the list starts on the first screen. */}
            <div className="console mb-10 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 sm:grid-cols-4 lg:grid-cols-12">
              <label className="block min-w-0 sm:col-span-4 lg:col-span-4">
                <span className="label">Search shows</span>
                <span className="relative block">
                  <input
                    ref={searchRef}
                    className="input pointer-fine:pr-20"
                    type="search"
                    name="q"
                    autoComplete="off"
                    spellCheck={false}
                    aria-keyshortcuts="Control+F Meta+F"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      // Nothing matches: Enter is the same as pressing the "Add as a new show" button.
                      if (e.key === "Enter" && owner && filtered.length === 0 && q.trim().length >= 2) router.push(`/add?q=${encodeURIComponent(q.trim())}`);
                    }}
                  />
                  {/* The shortcut, for keyboards only; it steps aside once there's text (and the field's own clear button). */}
                  {!q && (
                    <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 border-2 border-border px-1.5 py-px font-sans text-xs text-muted pointer-fine:block">
                      {findKey}
                    </kbd>
                  )}
                </span>
              </label>
              <button type="button" className="btn sm:hidden" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen((o) => !o)}>
                <Funnel size={16} aria-hidden />
                Filters{activeFilters > 0 && <span className="timing text-muted">{activeFilters}</span>}
              </button>
              <div id="filters" className={`${filtersOpen ? "grid" : "hidden"} col-span-2 grid-cols-2 gap-4 sm:contents`}>
                <Select label="Status" value={status} onChange={setStatus} options={options.status} all="Any status" />
                <Select label="Type" value={type} onChange={setType} options={options.type} all="Any type" />
                <Select label="Genre" value={genre} onChange={setGenre} options={options.genre} all="Any genre" />
                <label className="block min-w-0 lg:col-span-2">
                  <span className="label">Sort by</span>
                  <select className="input" name="sort" autoComplete="off" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                    {SORTS.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </Reveal>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-4 border-2 border-dashed border-field-edge p-10 text-center">
              <p className="body-l">No shows match.</p>
              <button type="button" className="btn" onClick={clearFilters}>Clear filters</button>
              {/* Owner only: carry the search over to the Add page, which runs it on TVmaze right away. */}
              {owner && q.trim().length >= 2 && (
                <>
                  <Link href={`/add?q=${encodeURIComponent(q.trim())}`} className="btn btn-primary max-w-full">
                    <span className="truncate">Add “{q.trim()}” as a new show</span>
                  </Link>
                  <p className="caption text-muted">or press Enter</p>
                </>
              )}
            </div>
          ) : (
            <Reveal as="ul" stagger delay={120} className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-9 pt-3 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3">
              {filtered.map((s) => {
                const bib = bibs[s.slug];
                const top = s.top ? Number(s.top) : undefined;
                const foot = s.progress.source !== "none";
                return (
                  <li key={s.slug} className="card-cell">
                    <Link href={`/show/${s.slug}`} className="card hard flex h-full flex-col gap-4">
                      {bib !== undefined && (
                        <span aria-hidden="true" className="absolute top-[-28px] right-3 z-[var(--z-pin)]">
                          <Bib size="md" bandTone={top ? "gold" : "primary"} rotate={tilt(bib)}>{bib}</Bib>
                        </span>
                      )}
                      <div className="flex gap-4">
                        <Poster url={s.poster} name={s.name} className="w-[88px] shrink-0 self-start" />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <h3 className="h3 max-[359px]:text-[1.375rem]">
                            {s.name}
                            {top && <span className="sr-only"> (Top pick {top})</span>}
                          </h3>
                          <span className="caption mt-1.5 block text-muted">{[s.type, yearLabel(s)].filter(Boolean).join(", ")}</span>
                          <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-3">
                            <StatusChip status={s.status} />
                            {s.score !== undefined && (
                              <span className="inline-flex items-center gap-1" title="My score">
                                <Star size={12} weight="fill" aria-hidden />
                                <span className="sr-only">My score </span>
                                <span className="timing">{score1(s.score)}</span>
                              </span>
                            )}
                            {s.imdb !== undefined && (
                              <span className="caption text-muted" title="IMDb">
                                IMDb <span className="timing">{score1(s.imdb)}</span>
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                      {foot && (
                        <span className="card-foot block">
                          <ProgressBar progress={s.progress} status={s.status} label={`${s.name} progress`} splits={s.splits} run />
                          <span className="mt-2 flex items-baseline justify-between gap-3">
                            <span className="caption min-h-[1.0625rem] text-muted">{progressText(s.progress)}</span>
                            <ToGo show={s} />
                          </span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </Reveal>
          )}
        </section>
      </div>
    </>
  );
}
