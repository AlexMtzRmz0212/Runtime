import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { continueList } from "@/lib/continue";
import { getLibrary } from "@/lib/library";
import { today } from "@/lib/validate";

// Public: what the Library's "Continue the run" already shows, for the side peek on every page.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ shows: continueList(await getLibrary(), today()) });
  } catch (error) {
    return fail(error);
  }
}
