import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StatusChip } from "@/components/Bits";
import { ChangeCover } from "@/components/ChangeCover";
import { Controls } from "@/components/Controls";
import { CourseBlock } from "@/components/CourseBlock";
import { EpisodeBoard } from "@/components/EpisodeBoard";
import { Poster } from "@/components/Poster";
import { FillEpisodes } from "@/components/FillEpisodes";
import { PaceDial } from "@/components/PaceDial";
import { Reveal } from "@/components/Reveal";
import { SetupError } from "@/components/SetupError";
import { ShowEditor } from "@/components/ShowEditor";
import { Bib } from "@/components/race/Bib";
import { FinishMoment } from "@/components/race/FinishMoment";
import { Medal } from "@/components/race/Medal";
import { bibNumbers } from "@/lib/bib";
import { hours, minutesPerEpisode } from "@/lib/distance";
import { dayLabel, plural, posterSize, score1, yearLabel } from "@/lib/format";
import { episodesByShow, getLibrary, type Library } from "@/lib/library";
import { progressOf, sortEpisodes } from "@/lib/progress";
import { getStore } from "@/lib/store";
import { toPublicEpisode, toPublicShow } from "@/lib/types";
import { today } from "@/lib/validate";

export const revalidate = 900;

type Props = { params: Promise<{ slug: string }> };

// No pages are built ahead of time, but with this each show page is generated on first visit and then cached like the
// others (revalidate above) instead of re-reading Notion on every request.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const show = await getLibrary().then((l) => l.shows.find((s) => s.slug === slug)).catch(() => undefined);
  return { title: show?.name ?? "Show" };
}

/** One cell of the Facts strip. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const Score = ({ value }: { value: number }) => (
  <>
    <span className="timing text-base">{score1(value)}</span>
    <span className="font-normal text-muted"> / 10</span>
  </>
);

export default async function ShowPage({ params }: Props) {
  const { slug } = await params;
  let library: Library;
  let statusOptions: string[];
  try {
    library = await getLibrary();
    statusOptions = await getStore().statusOptions();
  } catch (error) {
    return <SetupError error={error} />;
  }
  const found = library.shows.find((s) => s.slug === slug);
  if (!found) notFound();

  const show = toPublicShow(found);
  const episodes = sortEpisodes(episodesByShow(library.episodes).get(found.pageId) ?? []);
  const progress = progressOf(found, episodes);
  const subtitle = [show.type, yearLabel(show), show.seasons !== undefined && plural(show.seasons, "season")].filter(Boolean).join(", ");
  const day = today();
  const finished = show.status === "Watched";
  const bib = bibNumbers(library.shows).get(slug);
  const top = show.top ? Number(show.top) : undefined;
  // Without an episode list the pace dial can only go by the estimate.
  const estimateLeft = episodes.length === 0 && progress.source === "estimate" ? progress.total - progress.watched : 0;
  const finishedOn = episodes.flatMap((e) => (e.watched && e.watchedDate ? [e.watchedDate] : [])).sort().at(-1);
  const facts = [
    show.score !== undefined && <Fact key="score" label="My score"><Score value={show.score} /></Fact>,
    show.imdb !== undefined && <Fact key="imdb" label="IMDb"><Score value={show.imdb} /></Fact>,
    show.directors.length > 0 && <Fact key="creator" label="Creator">{show.directors.join(", ")}</Fact>,
    show.cast.length > 0 && <Fact key="cast" label="Cast">{show.cast.join(", ")}</Fact>,
  ].filter(Boolean);
  const watchedCount = episodes.filter((e) => e.watched).length;

  // Poster (with the bib pinned to its corner) on the left; beside it who the show is, then where you are on its course. On a phone
  // the course runs full width under the poster. Built once, then placed beside the episode feed.
  const header = (
    <header className="show-head">
      {/* The owner changes the cover from a small button on the poster itself. */}
      <div className="show-poster group">
        <span className="hard block">
          <Poster url={show.poster} name={show.name} size="original" priority className="show-poster-img" />
        </span>
        {bib !== undefined && (
          <span aria-hidden="true" className="show-bib">
            <Bib size="md" bandTone={top ? "gold" : "primary"} rotate={4}>{bib}</Bib>
          </span>
        )}
        <ChangeCover slug={show.slug} />
      </div>

      <div className="show-title">
        <h1 className={`display-l ${show.name.length > 24 ? "display-l-long" : ""}`}>{show.name}</h1>
        {subtitle && <p className="body-l text-muted">{subtitle}</p>}
        {show.genres.length > 0 && (
          <ul aria-label="Genres" className="flex flex-wrap items-center gap-2">
            {show.genres.map((g) => (
              <li key={g} className="chip">{g}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <StatusChip status={show.status} />
          {top !== undefined && <Bib size="sm" className="bg-gold text-lg uppercase" ><span title="Top pick">Top #{top}</span></Bib>}
          {/* Owner tools open in a dialog from here, so they never push the episodes down. */}
          <div className="ml-auto">
            <Controls slug={show.slug}>
              <ShowEditor
                key={`${show.status}-${show.score}-${show.currentSeason}-${show.lastWatchedEpisode}`}
                slug={show.slug}
                statusOptions={statusOptions}
                status={show.status}
                score={show.score}
                currentSeason={show.currentSeason}
                lastWatchedEpisode={show.lastWatchedEpisode}
                hasEpisodes={episodes.length > 0}
                finish={{ name: show.name, poster: show.poster, episodes: episodes.length || undefined, hours: found.runtime ? hours(found.runtime) : undefined }}
              />

              <FillEpisodes
                slug={show.slug}
                name={show.name}
                tvmazeId={show.tvmazeId}
                hasEpisodes={episodes.length > 0}
                status={show.status}
                seasons={show.seasons}
                currentSeason={show.currentSeason}
                lastWatchedEpisode={show.lastWatchedEpisode}
              />
            </Controls>
          </div>
        </div>
      </div>

      {progress.source !== "none" && (
        <div className="show-course">
          {/* The course: hours of the show still ahead (Runtime from TVmaze), or the share done when that isn't known. */}
          <CourseBlock
            name={show.name}
            status={show.status}
            seasons={show.seasons}
            currentSeason={show.currentSeason}
            episodesOfCurrentSeason={show.episodesOfCurrentSeason}
            lastWatchedEpisode={show.lastWatchedEpisode}
            runtime={show.runtime}
          />
        </div>
      )}

      <div className="show-below">
        {!finished && <PaceDial runtime={show.runtime} estimateLeft={estimateLeft} today={day} />}
        {finished && (
          <section aria-label="Finished" className="finish-card">
            <Medal poster={show.poster} initial={show.name.trim().slice(0, 1).toUpperCase()} size={96} />
            <div className="min-w-0 flex-1">
              <p className="body-l">
                Finished{finishedOn && <> on <time dateTime={finishedOn} className="timing text-base">{dayLabel(finishedOn)}</time></>}.
              </p>
              {watchedCount > 0 && <p className="caption mt-1 text-muted">{plural(watchedCount, "episode")} watched</p>}
            </div>
          </section>
        )}
        {facts.length > 0 && (
          <Reveal>
            <dl className="facts" data-n={facts.length}>{facts}</dl>
          </Reveal>
        )}
      </div>
    </header>
  );

  return (
    <article>
      {show.poster && (
        <div aria-hidden="true" className="cover-wash">
          <span style={{ backgroundImage: `url(${JSON.stringify(posterSize(show.poster, "medium"))})` }} />
        </div>
      )}
      {episodes.length > 0 ? (
        <EpisodeBoard slug={show.slug} name={show.name} poster={show.poster} episodes={episodes.map(toPublicEpisode)} today={day} minutes={minutesPerEpisode(found.runtime, episodes, day)} header={header} />
      ) : (
        <>
          <div className="mb-12">{header}</div>
          <section aria-labelledby="where">
            <h2 id="where" className="h2 mb-4">Where I am</h2>
            <p className="text-muted">
              {show.currentSeason !== undefined
                ? `Season ${show.currentSeason}${show.lastWatchedEpisode !== undefined ? `, episode ${show.lastWatchedEpisode}${show.episodesOfCurrentSeason ? ` of ${show.episodesOfCurrentSeason}` : ""}` : ""}.`
                : show.status === "Watched"
                  ? "All watched."
                  : "No episode list for this show."}
            </p>
          </section>
        </>
      )}
      {/* Drawn only when a show is completed (the last episode ticked, or the status set to Watched). */}
      <FinishMoment />
    </article>
  );
}
