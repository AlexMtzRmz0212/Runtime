"use client";

import { useLayoutEffect } from "react";

/**
 * Safety net for the head script in layout.tsx. A 404 from a prerendered route (the show page) is served as Next's bare error shell
 * and the real page is then rendered on the client, where an inline <script> is never executed: <html> would have no data-theme and
 * the 404 would ignore the saved theme. If that happened, apply the same choice here, before the first paint of the client render.
 * Does nothing on every other page (the head script has already run there).
 */
export function ThemeGuard() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.theme) return;
    let theme: string | null = null;
    try {
      theme = localStorage.getItem("runtime-theme");
    } catch {}
    if (theme !== "light" && theme !== "dark") theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    root.classList.add("js", "intro-seen");
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (bg) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", bg));
  }, []);
  return null;
}
