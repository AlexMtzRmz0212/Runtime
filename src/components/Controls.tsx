"use client";

import { GearSix, Warning, X } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { plural } from "@/lib/format";
import { Spinner } from "./Progress";
import { useOwner } from "./useOwner";

const FIELDS = [
  { field: "genres", label: "Genres", one: "genre" },
  { field: "cast", label: "Cast", one: "name" },
  { field: "directors", label: "Creator", one: "name" },
] as const;

/** Fill one column of the show from TVmaze; it only adds, never removes. */
function FillDetails({ slug }: { slug: string }) {
  const router = useRouter();
  const [running, setRunning] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function fill(field: string, label: string, one: string) {
    setRunning(field);
    setMsg(null);
    const res = await fetch(`/api/shows/${encodeURIComponent(slug)}/details`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ field }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { added?: string[]; error?: string } | null;
    if (res?.ok && data?.added) {
      setMsg({ ok: true, text: data.added.length ? `${label}: added ${data.added.length > 3 ? plural(data.added.length, one) : data.added.join(", ")}.` : `${label}: nothing new on TVmaze.` });
      router.refresh();
    } else {
      setMsg({ ok: false, text: data?.error ?? "Couldn't reach TVmaze" });
    }
    setRunning(null);
  }

  return (
    <div>
      <p className="label">Fill from TVmaze</p>
      <div className="flex flex-wrap items-center gap-2">
        {FIELDS.map((f) => (
          <button key={f.field} className="btn" disabled={running !== null} onClick={() => fill(f.field, f.label, f.one)}>
            {running === f.field && <Spinner />}
            {f.label}
          </button>
        ))}
        {msg && (
          <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-sm text-muted" : "field-error inline-flex items-center gap-1.5"}>
            {!msg.ok && <Warning size={16} weight="fill" aria-hidden />}
            {msg.text}
          </span>
        )}
      </div>
    </div>
  );
}

/** Owner-only tools for the show: a small button by the title that opens them in a dialog, so the page stays one screen. */
export function Controls({ slug, children }: { slug: string; children: React.ReactNode }) {
  const owner = useOwner();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!owner) return null;
  return (
    <>
      <button className="btn" onClick={() => dialog.current?.showModal()}>
        <GearSix size={16} aria-hidden />
        Controls
      </button>
      <dialog ref={dialog} aria-labelledby="controls-title" className="quick" onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
        <div className="dialog-panel w-[min(35rem,calc(100vw-2rem))]">
          <div className="dialog-head">
            <h2 id="controls-title" className="sign">Controls</h2>
            <button type="button" className="dialog-close" aria-label="Close controls" onClick={() => dialog.current?.close()}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="flex max-h-[min(70vh,40rem)] flex-col gap-8 overflow-y-auto p-5 [&>*+*]:border-t-2 [&>*+*]:border-dashed [&>*+*]:border-border [&>*+*]:pt-8">
            {children}
            <FillDetails slug={slug} />
          </div>
        </div>
      </dialog>
    </>
  );
}
