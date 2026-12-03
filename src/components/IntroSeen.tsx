"use client";

import { useEffect } from "react";

/**
 * Mounted once in the layout. The first page of a session plays the hero assembly (html has no `intro-seen`); once it has settled
 * (about 2.1s) this marks the session as seen, so soft navigations back to a hero page do not replay it.
 */
export function IntroSeen() {
  useEffect(() => {
    const t = window.setTimeout(() => document.documentElement.classList.add("intro-seen"), 3000);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
