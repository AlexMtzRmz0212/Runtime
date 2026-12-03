"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Scroll reveal: the wrapper's children rise 24px and fade in once, when it enters the viewport. Usage:
 *   <Reveal stagger as="ul" className="grid ...">{items}</Reveal>      (children enter 60ms apart, capped at 8)
 *   <Reveal delay={120}>...</Reveal>                                   (heading 0, text 60, picture 120)
 * `y` overrides the offset (px; default 24, 16 under 640px). Never wrap the h1, the hero, header, footer or dialogs. Reduced motion
 * and no-JS: nothing is hidden. Tall wrappers (a long card grid) reveal once 15% of the viewport height is covered.
 */
export function Reveal({
  as,
  stagger = false,
  y,
  delay,
  className,
  children,
}: {
  as?: ElementType;
  stagger?: boolean;
  y?: number;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const Tag: ElementType = as ?? "div";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.setAttribute("data-in", "");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const rootHeight = e.rootBounds?.height ?? window.innerHeight;
          if (e.isIntersecting && (e.intersectionRatio >= 0.15 || e.intersectionRect.height >= rootHeight * 0.15)) {
            el.setAttribute("data-in", "");
            io.disconnect();
            return;
          }
        }
      },
      { threshold: [0, 0.01, 0.05, 0.1, 0.15], rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const style: Record<string, string> = {};
  if (y !== undefined) style["--ry"] = `${y}px`;
  if (delay !== undefined) style["--rd"] = `${delay}ms`;
  return (
    <Tag ref={ref} data-reveal="" data-stagger={stagger ? "" : undefined} className={className} style={style as CSSProperties}>
      {children}
    </Tag>
  );
}
