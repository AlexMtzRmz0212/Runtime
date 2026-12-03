"use client";

import { useSyncExternalStore } from "react";

const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};
const isNight = () => document.documentElement.dataset.theme === "dark";

/**
 * Day/Night switch. Usage: <ThemeToggle /> (in the header). The theme lives on <html data-theme>, set by the head script before first
 * paint; the icon and label swap in CSS from that, so there is no theme state in React and no flash. Persists to localStorage
 * ("runtime-theme") and updates the meta theme-color.
 */
export function ThemeToggle() {
  const night = useSyncExternalStore(subscribe, isNight, () => false);

  function toggle() {
    const root = document.documentElement;
    const next = isNight() ? "light" : "dark";
    root.dataset.theme = next;
    root.style.colorScheme = next;
    try {
      localStorage.setItem("runtime-theme", next);
    } catch {}
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", bg));
  }

  return (
    <button type="button" role="switch" aria-checked={night} aria-label="Night theme" className="theme-toggle" onClick={toggle}>
      <span aria-hidden="true" className="tt-icon">
        <svg viewBox="0 0 24 24" className="tt-sun" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" />
          <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
        </svg>
        <svg viewBox="0 0 24 24" className="tt-flood" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <rect x="3" y="3" width="10" height="7" fill="currentColor" stroke="none" />
          <path d="M8 10v11M16.5 4l4.5-1.5M16.5 6.5h5M16.5 9l4.5 1.5" />
        </svg>
      </span>
      <span aria-hidden="true" className="tt-label tt-label-day">Day</span>
      <span aria-hidden="true" className="tt-label tt-label-night">Night</span>
    </button>
  );
}
