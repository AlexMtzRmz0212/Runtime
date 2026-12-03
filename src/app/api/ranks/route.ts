import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { patchLibrary } from "@/lib/library";
import { mergeShows } from "@/lib/merge";
import { parseOrder, rankChanges } from "@/lib/ranks";
import { getStore } from "@/lib/store";

export const maxDuration = 60;

/** Save the Top list in a new order: the shows sent hold 01, 02, 03…, every other show leaves the list. */
export async function PUT(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    // Ranks only concern the shows, so the episodes (the slow part) aren't re-read.
    const store = getStore();
    const shows = mergeShows(await store.listShows());
    const parsed = parseOrder(body, new Set(shows.map((s) => s.slug)));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const bySlug = new Map(shows.map((s) => [s.slug, s]));
    const changes = rankChanges(shows, parsed.value);
    // One show at a time: each write already fans out to the show's duplicate rows within Notion's rate limit.
    for (const change of changes) await store.updateShows(bySlug.get(change.slug)!.pageIds, { top: change.top });

    const tops = new Map(changes.map((c) => [c.slug, c.top ?? undefined]));
    patchLibrary((l) => ({ ...l, shows: l.shows.map((s) => (tops.has(s.slug) ? { ...s, top: tops.get(s.slug) } : s)) }));
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, changed: changes.length });
  } catch (error) {
    return fail(error);
  }
}
