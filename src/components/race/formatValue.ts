/** How a number reads on the timing board: "hmm" is minutes as H:MM (1482:20), "int" a plain integer, "pad3" zero-padded to 3 digits (012). */
export type BoardFormat = "hmm" | "int" | "pad3";

export function formatBoardValue(value: number, format: BoardFormat): string {
  const n = Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
  switch (format) {
    case "hmm":
      return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
    case "pad3":
      return String(n).padStart(3, "0");
    default:
      return String(n);
  }
}

/** What an empty board shows in place of a value. */
export function emptyBoardValue(format: BoardFormat): string {
  return format === "hmm" ? "--:--" : "---";
}
