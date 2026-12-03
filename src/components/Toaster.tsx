"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Shoe } from "./race/Shoe";
import { dismiss, getServerSnapshot, getSnapshot, subscribe, toast, type ToastItem } from "./toast";

export { toast };

const LIFETIME = 5000;

/**
 * Timing-slip toasts. Mount <Toaster /> once in the layout; call toast({ title, body?, icon?, action? }) from any client code
 * (import { toast } from "@/components/Toaster"). Auto-dismiss after 5s, paused on hover, focus and while the tab is hidden; max 3
 * visible. The region is a polite live region.
 */
export function Toaster() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const live = items.filter((t) => !t.leaving);
  return (
    <section aria-label="Notifications" role="status" aria-live="polite" className="toaster">
      {items.map((t) => (
        <ToastView key={t.id} item={t} depth={t.leaving ? 0 : live.length - 1 - live.indexOf(t)} />
      ))}
    </section>
  );
}

function ToastView({ item, depth }: { item: ToastItem; depth: number }) {
  const { id } = item;
  const remaining = useRef(LIFETIME);
  const started = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const hovered = useRef(false);
  const focused = useRef(false);
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    const stop = () => {
      if (timer.current === undefined) return;
      window.clearTimeout(timer.current);
      timer.current = undefined;
      remaining.current -= performance.now() - started.current;
    };
    const sync = () => {
      if (hovered.current || focused.current || document.hidden) return stop();
      if (timer.current !== undefined) return;
      started.current = performance.now();
      timer.current = window.setTimeout(() => dismiss(id), Math.max(0, remaining.current));
    };
    syncRef.current = sync;
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, [id]);

  const action = item.action;
  return (
    <div
      className="toast"
      data-depth={depth}
      data-leaving={item.leaving ? "" : undefined}
      onPointerEnter={() => {
        hovered.current = true;
        syncRef.current();
      }}
      onPointerLeave={() => {
        hovered.current = false;
        syncRef.current();
      }}
      onFocus={() => {
        focused.current = true;
        syncRef.current();
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        focused.current = false;
        syncRef.current();
      }}
    >
      <div aria-hidden="true" className="toast-tear tear" />
      <div aria-hidden="true" className="toast-icon text-on-primary">
        {item.icon ?? <Shoe className="size-6" />}
      </div>
      <div className="toast-main">
        <p className="toast-title">{item.title}</p>
        {item.body && <p className="toast-body">{item.body}</p>}
        {action &&
          (action.href ? (
            <Link href={action.href} className="toast-action" onClick={() => dismiss(id)}>
              {action.label}
            </Link>
          ) : (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                action.onClick?.();
                dismiss(id);
              }}
            >
              {action.label}
            </button>
          ))}
      </div>
    </div>
  );
}
