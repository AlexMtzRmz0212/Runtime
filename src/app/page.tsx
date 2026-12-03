import { LibraryHero } from "@/components/LibraryHero";
import { LibraryView } from "@/components/LibraryView";
import { SetupError } from "@/components/SetupError";
import { bibNumbers } from "@/lib/bib";
import { getLibrary } from "@/lib/library";
import { libraryStats } from "@/lib/stats";
import { summarize } from "@/lib/summary";
import type { ShowSummary } from "@/lib/types";

// Public showcase: re-read Notion at most every 15 min (owner actions refresh it right away).
export const revalidate = 900;

export default async function Home() {
  let shows: ShowSummary[];
  try {
    const library = await getLibrary();
    shows = summarize(library);
  } catch (error) {
    return <SetupError error={error} />;
  }
  // Worked out here, on the server, and handed down as plain numbers.
  const stats = libraryStats(shows);
  const bibs = Object.fromEntries(bibNumbers(shows));
  return (
    <>
      <LibraryHero stats={stats} />
      {shows.length > 0 && <LibraryView shows={shows} bibs={bibs} />}
    </>
  );
}
