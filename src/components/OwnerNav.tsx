"use client";

import { LockSimple, LockSimpleOpen, Plus, Rows, SignOut } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NavLink } from "./NavLink";
import { QuickSearch } from "./QuickSearch";
import { ThemeToggle } from "./ThemeToggle";
import { useOwner } from "./useOwner";

/**
 * The header's two groups, placed by the .site-nav grid: nav plates, then the tool cluster (search, theme toggle, owner lock).
 * Visitors get a lock button that leads to the sign-in page. The owner gets "Add show" and an unlocked-lock menu with Ranks and
 * Sign out (on phones "Add show" lives in the menu).
 */
export function OwnerNav({ links }: { links: { href: string; label: string }[] }) {
  const owner = useOwner();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/";
  }

  // The menu closes on Escape (focus goes back to its button), on a click outside, and when focus leaves it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <div className="nav-plates">
        {links.map((l) => (
          <NavLink key={l.href} href={l.href}>{l.label}</NavLink>
        ))}
      </div>
      <div className="nav-tools">
        <QuickSearch />
        <ThemeToggle />
        {owner === null && <span aria-hidden="true" className="inline-block size-11" />}
        {owner === false && (
          <Link href="/login" className="btn btn-square" aria-label="Owner sign-in" title="Owner sign-in">
            <LockSimple size={20} aria-hidden />
          </Link>
        )}
        {owner && (
          <>
            <Link href="/add" className="btn btn-primary max-sm:hidden max-lg:w-11 max-lg:px-0">
              <Plus size={16} weight="bold" aria-hidden />
              <span className="max-lg:sr-only">Add show</span>
            </Link>
            <div ref={box} className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
              <button
                ref={button}
                type="button"
                className="btn btn-square"
                aria-label="Owner menu"
                aria-haspopup="true"
                aria-expanded={open}
                aria-controls="owner-menu"
                onClick={() => setOpen((o) => !o)}
              >
                <LockSimpleOpen size={20} aria-hidden />
              </button>
              {open && (
                <div id="owner-menu" className="menu">
                  <Link href="/add" className="menu-item sm:hidden" onClick={() => setOpen(false)}>
                    <Plus size={16} weight="bold" aria-hidden />
                    Add show
                  </Link>
                  <Link href="/ranks" className="menu-item" onClick={() => setOpen(false)}>
                    <Rows size={16} aria-hidden />
                    Ranks
                  </Link>
                  <button type="button" className="menu-item" onClick={logout}>
                    <SignOut size={16} aria-hidden />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
