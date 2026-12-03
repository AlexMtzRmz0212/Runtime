import type { ReactNode } from "react";

export interface ToastInput {
  title: string;
  body?: string;
  /** Shown on the left cell; defaults to a running shoe. A <MileMarker size="sm" /> suits split and finish toasts. */
  icon?: ReactNode;
  action?: { label: string; href?: string; onClick?: () => void };
}

export interface ToastItem extends ToastInput {
  id: number;
  leaving?: boolean;
}

const MAX_VISIBLE = 3;
const EXIT_MS = 200;
const EMPTY: ToastItem[] = [];

let items: ToastItem[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = () => items;
export const getServerSnapshot = () => EMPTY;

/** Remove a toast: it plays its exit, then leaves the list. */
export function dismiss(id: number) {
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, EXIT_MS);
}

/** Show a toast from anywhere on the client: toast({ title: "Split 2 cleared", body: "Season 2 done." }). Returns its id. */
export function toast(input: ToastInput): number {
  const id = nextId++;
  items = [...items, { ...input, id }];
  emit();
  const live = items.filter((t) => !t.leaving);
  for (const old of live.slice(0, Math.max(0, live.length - MAX_VISIBLE))) dismiss(old.id);
  return id;
}
