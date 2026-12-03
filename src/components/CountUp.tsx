"use client";

import { useEffect, useRef } from "react";
import { formatBoardValue, type BoardFormat } from "./race/formatValue";

/**
 * A number that counts up from zero once, when it first scrolls into view on the first visit of a session. Usage:
 *   <CountUp to={1482 * 60 + 20} format="hmm" delay={840} />
 * The server renders the final string (so it is right with no JavaScript, with reduced motion, and on later visits); the animated
 * span is aria-hidden and a screen-reader-only copy keeps the final value. `delay` is ms after it enters view. Put it inside an
 * element with the `timing` class (TimingBoard does).
 */
export function CountUp({ to, format, delay = 0 }: { to: number; format: BoardFormat; delay?: number }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const final = formatBoardValue(to, format);

  useEffect(() => {
    const outer = wrap.current;
    const node = text.current?.firstChild;
    if (!outer || !node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || document.documentElement.classList.contains("intro-seen") || to <= 0 || !("IntersectionObserver" in window)) {
      outer.dataset.done = "";
      return;
    }
    let raf = 0;
    let timer = 0;
    const duration = 1200; // --d-count
    const run = () => {
      node.nodeValue = formatBoardValue(0, format);
      outer.dataset.done = "";
      timer = window.setTimeout(() => {
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = t >= 1 ? 1 : 1 - 2 ** (-10 * t);
          node.nodeValue = formatBoardValue(to * eased, format);
          if (t < 1) raf = requestAnimationFrame(tick);
          else node.nodeValue = final;
        };
        raf = requestAnimationFrame(tick);
      }, delay);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(outer);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      node.nodeValue = final;
    };
  }, [to, format, delay, final]);

  return (
    <span ref={wrap} className="countup">
      <span ref={text} aria-hidden="true">{final}</span>
      <span className="sr-only">{final}</span>
    </span>
  );
}
