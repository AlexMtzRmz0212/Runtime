/** Saving from the browser: used by the show page and the side peek. */
export const SAVE_FAILED = "Couldn't save that. Try again.";

export const localDay = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the browser's time zone

export async function sendPatch(url: string, body: object) {
  const res = await fetch(url, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? SAVE_FAILED);
}
