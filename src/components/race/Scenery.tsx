"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { type View, viewOf, VIEWS } from "./sceneryViews";
import { paint, type Frame } from "./sceneryPaint";

/** Every number and colour of a view, flattened, so the camera can glide from one page's view to the next. */
function frameOf(view: View, night: boolean): Frame {
  const { camera, day, night: dark } = VIEWS[view];
  const colors = night ? dark : day;
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return {
    camera: { ...camera },
    colors: { sky: rgb(colors.sky), glow: rgb(colors.glow), trackFar: rgb(colors.trackFar), trackNear: rgb(colors.trackNear), lane: rgb(colors.lane), stand: rgb(colors.stand), crowd: rgb(colors.crowd), lamp: rgb(colors.lamp), prop: rgb(colors.prop) },
  };
}

/** Move `now` a share `t` of the way to `to`. */
function glide(now: Frame, to: Frame, t: number) {
  for (const key of Object.keys(to.camera) as (keyof Frame["camera"])[]) now.camera[key] += (to.camera[key] - now.camera[key]) * t;
  for (const key of Object.keys(to.colors) as (keyof Frame["colors"])[]) now.colors[key] = now.colors[key].map((v, i) => v + (to.colors[key][i] - v) * t);
}

/**
 * What stands behind every page: a stadium track seen in perspective, running towards you. Each page has its own camera,
 * colours and trackside props (sceneryViews.ts), and going from page to page the camera swings across. With reduced motion
 * it is a still picture. Decorative only.
 */
export function Scenery() {
  const view = viewOf(usePathname());
  const ref = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef(view);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    viewRef.current = view;
    redraw.current();
  }, [view]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const root = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const target = () => frameOf(viewRef.current, root.dataset.theme === "dark");
    const now = target();
    let distance = 0;
    let last = 0;
    let raf = 0;
    let width = 0;
    let height = 0;

    const draw = (time: number) => paint(ctx, width, height, now, VIEWS[viewRef.current].prop, distance, time);

    const tick = (time: number) => {
      const elapsed = last ? (time - last) / 1000 : 0;
      last = time;
      // The camera takes the same time to swing across however slow the frames; the track never jumps after a pause.
      glide(now, target(), 1 - Math.exp(-3 * elapsed));
      distance += now.camera.speed * Math.min(0.05, elapsed);
      draw(time);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (still.matches) {
        glide(now, target(), 1);
        draw(0);
      } else raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      // Soft shapes behind the content: more than 1.5x pixels would cost battery for nothing.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      start();
    };

    redraw.current = () => {
      if (still.matches) start();
    };
    const theme = new MutationObserver(() => redraw.current());
    theme.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    const size = new ResizeObserver(resize);
    size.observe(canvas);
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(raf);
      theme.disconnect();
      size.disconnect();
      still.removeEventListener("change", start);
    };
  }, []);

  return (
    <div aria-hidden="true" className="scenery" data-view={view}>
      <canvas ref={ref} className="scenery-canvas" />
      <div className="scenery-flood scenery-flood-l" />
      <div className="scenery-flood scenery-flood-r" />
    </div>
  );
}
