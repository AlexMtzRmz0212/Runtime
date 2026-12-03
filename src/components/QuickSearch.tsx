"use client";

import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { plural } from "@/lib/format";
import { normalizeName } from "@/lib/merge";
import { StatusChip } from "./Bits";
import { useFindKey } from "./useFindKey";
import { useOwner } from "./useOwner";
import { Poster } from "./Poster";

interface Entry {
  slug: string;
  name: string;
  poster?: string;
  status?: string;
  year?: string;
}

// The list is fetched once per page load, the first time the popup opens. A failed fetch is forgotten, so the next
// opening tries again.
let index: Promise<Entry[]> | undefined;
const loadIndex = () =>
  (index ??= fetch("/api/shows-index")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
    .then((d: { shows: Entry[] }) => d.shows)
    .catch((error: unknown) => {
      index = undefined;
      throw error;
    }));

// Pages with a search of their own. Everywhere else Ctrl+F opens this popup.
const OWN_SEARCH = ["/", "/add", "/login"];

/**
 * A search popup for pages that have no search box (a show page, Top): type a name to jump to a show in the library; if it
 * isn't there, the owner gets the same "Add as a new show" as in the Library, and Enter does it.
 */
export function QuickSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const owner = useOwner();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const findKey = useFindKey();
  const [shows, setShows] = useState<Entry[]>([]);
  const [load, setLoad] = useState<"loading" | "ready" | "failed">("loading");
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const available = !OWN_SEARCH.includes(pathname);

  function open() {
    if (!dialog.current || dialog.current.open) return;
    setQ("");
    setActive(0);
    dialog.current.showModal();
    input.current?.focus();
    setLoad((l) => (l === "ready" ? l : "loading"));
    loadIndex().then(
      (list) => {
        setShows(list);
        setLoad("ready");
      },
      () => setLoad("failed"),
    );
  }

  // Ctrl+F (Cmd+F on a Mac) opens the popup. With the popup already open, a second press falls through to the browser's own find.
  useEffect(() => {
    if (!available) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "f") return;
      if (dialog.current?.open) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [available]);

  // Leaving the page by a link inside the popup closes it.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  const matches = useMemo(() => {
    const needle = normalizeName(q);
    if (!needle) return [];
    const scored = shows
      .map((s) => ({ s, n: normalizeName(s.name) }))
      .filter(({ n }) => n.includes(needle))
      .sort((a, b) => Number(b.n.startsWith(needle)) - Number(a.n.startsWith(needle)) || a.s.name.localeCompare(b.s.name));
    return scored.slice(0, 8).map(({ s }) => s);
  }, [shows, q]);

  const trimmed = q.trim();
  const canAdd = owner === true && load === "ready" && trimmed.length >= 2 && matches.length === 0;
  // Read out as the results change; the visible list says the same thing.
  const announcement = !trimmed || load === "loading" ? "" : load === "failed" ? "Couldn't load your library" : matches.length ? plural(matches.length, "match", "matches") : "No shows match";
  const addHref = `/add?q=${encodeURIComponent(trimmed)}`;

  function go(href: string) {
    dialog.current?.close();
    router.push(href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" && matches.length > 0) {
      e.preventDefault();
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp" && matches.length > 0) {
      e.preventDefault();
      setActive((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (matches[active]) go(`/show/${matches[active].slug}`);
      else if (canAdd) go(addHref);
    }
  }

  if (!available) return null;

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="btn max-lg:w-11 max-lg:px-0"
        aria-label="Search the library"
        aria-keyshortcuts="Control+F Meta+F"
        title={`Search (${findKey})`}
      >
        <MagnifyingGlass size={20} aria-hidden />
        <kbd className="kbd font-sans">{findKey}</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="quick-title"
        className="quick"
        onClick={(e) => {
          // A click on the backdrop (the dialog element itself) closes it.
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="dialog-panel w-[min(40rem,calc(100vw-2rem))]">
          <div className="dialog-head">
            <h2 id="quick-title" className="sign">Search the library</h2>
            <button type="button" className="dialog-close" aria-label="Close search" onClick={() => dialog.current?.close()}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="border-b-2 border-border p-3">
            <label htmlFor="quick-q" className="label">Show name</label>
            <input
              id="quick-q"
              ref={input}
              className="input"
              type="search"
              name="q"
              autoComplete="off"
              spellCheck={false}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={matches.length > 0}
              aria-controls="quick-results"
              aria-activedescendant={matches[active] ? `quick-${matches[active].slug}` : undefined}
              placeholder="Search your library…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
            />
          </div>

          <div className="max-h-[60vh] overflow-y-auto overscroll-contain p-2">
            <p role="status" className="sr-only">{announcement}</p>
            {!trimmed && <p className="px-3 py-6 text-center text-sm text-muted">Type a show’s name.</p>}

            {/* Options aren't buttons: focus stays in the field, which moves through them with the arrow keys. */}
            <ul id="quick-results" role="listbox" aria-label="Shows in your library" hidden={matches.length === 0}>
              {matches.map((s, i) => (
                <li
                  key={s.slug}
                  id={`quick-${s.slug}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => go(`/show/${s.slug}`)}
                  onMouseMove={() => setActive(i)}
                  className={`flex cursor-pointer items-center gap-3 p-2 ${i === active ? "bg-well" : ""}`}
                >
                  <Poster url={s.poster} name={s.name} className="w-9 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="caption block truncate text-muted">In your library{s.year ? `, ${s.year}` : ""}</span>
                  </span>
                  <StatusChip status={s.status} />
                </li>
              ))}
            </ul>

            {trimmed && matches.length === 0 && (
              <div className="flex flex-col items-center gap-3 px-3 py-6 text-center">
                <p className={`text-sm ${load === "failed" ? "text-danger" : "text-muted"}`}>
                  {load === "loading" ? "Loading…" : load === "failed" ? "Couldn't load your library. Close this and try again." : "No shows match."}
                </p>
                {canAdd && (
                  <>
                    <button type="button" className="btn btn-primary max-w-full" onClick={() => go(addHref)}>
                      <span className="truncate">Add “{trimmed}” as a new show</span>
                    </button>
                    <p className="caption text-muted">or press Enter</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
