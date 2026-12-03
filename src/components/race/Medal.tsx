import { posterSize } from "@/lib/format";

/**
 * Finisher's medal on its ribbon. Usage: <Medal poster={show.poster} initial={show.name.trim().slice(0, 1).toUpperCase()} size={160} swing />.
 * `size` is the width in px (the box is 120:172). `poster` is the raw TVmaze URL; without one the initial is drawn in gold. With
 * `swing`, wrap it in a link with class "medal": hover or keyboard focus on that link swings the medal once; a press scales it .98.
 * Add class `medal-drop` and `style={{ "--i": n }}` on the wrapper for the Finishers wall entrance.
 */
export function Medal({ poster, initial, size, swing = false }: { poster?: string; initial: string; size: number; swing?: boolean }) {
  return (
    <span className="medal-box" style={{ width: size }}>
      <span className={swing ? "medal-swing" : "absolute inset-0 block"}>
        <svg viewBox="0 0 120 172" aria-hidden="true" focusable="false" className="block w-full">
          <path d="M20 0h32l14 88H46z" fill="var(--primary)" />
          <path d="M33 0h6l19 88h-6z" fill="var(--paper)" />
          <path d="M68 0h32L74 88H54z" fill="var(--accent)" />
          <path d="M81 0h6L68 88h-6z" fill="var(--paper)" />
          <circle cx="60" cy="92" r="7" fill="none" stroke="var(--gold-deep)" strokeWidth="4" />
          <circle cx="60" cy="130" r="40" fill="var(--gold)" stroke="var(--gold-deep)" strokeWidth="2" />
          <circle cx="60" cy="130" r="36" fill="none" stroke="var(--gold-deep)" strokeWidth="3" strokeDasharray="1.6 2.2" />
          <circle cx="60" cy="130" r="31" fill="var(--gold-deep)" />
          <path d="M28 113a35 35 0 0 1 19-17" fill="none" stroke="var(--paper)" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className="medal-face" style={{ fontSize: size * 0.3 }}>
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={posterSize(poster, "medium")} alt="" width={210} height={295} loading="lazy" decoding="async" />
          ) : (
            initial
          )}
        </span>
      </span>
    </span>
  );
}
