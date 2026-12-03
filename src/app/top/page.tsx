import { Star } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { StatusChip } from "@/components/Bits";
import { OwnerRankShows } from "@/components/OwnerRankShows";
import { Poster } from "@/components/Poster";
import { PosPlate } from "@/components/PosPlate";
import { Reveal } from "@/components/Reveal";
import { SetupError } from "@/components/SetupError";
import { Bib } from "@/components/race/Bib";
import { formatBoardValue } from "@/components/race/formatValue";
import { bibNumbers } from "@/lib/bib";
import { score1, yearLabel } from "@/lib/format";
import { getLibrary } from "@/lib/library";
import { ranked } from "@/lib/ranks";
import { summarize } from "@/lib/summary";
import type { ShowSummary } from "@/lib/types";

export const revalidate = 900;
export const metadata: Metadata = { title: "Top" };

const meta = (s: ShowSummary) => [s.type, yearLabel(s), s.genres.slice(0, 3).join(", ")].filter(Boolean).join(", ");
const time = (s: ShowSummary) => (s.runtime ? formatBoardValue(s.runtime, "hmm") : "—");

function Score({ show }: { show: ShowSummary }) {
  if (show.score === undefined) return <span className="timing text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5" title="My score">
      <Star size={12} weight="fill" aria-hidden />
      <span className="sr-only">My score </span>
      <span className="timing">{score1(show.score)}</span>
    </span>
  );
}

export default async function Top() {
  let shows: ShowSummary[];
  try {
    shows = summarize(await getLibrary());
  } catch (error) {
    return <SetupError error={error} />;
  }
  const list = ranked(shows);
  const bibs = bibNumbers(shows);

  return (
    <div>
      <h1 className="h1">Top</h1>
      <p className="body-l mt-5 mb-10 max-w-prose lg:mb-14">Official results. The shows I&rsquo;d recommend first, in order.</p>

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-4 border-2 border-dashed border-field-edge p-10 text-center">
          <p className="body-l">No results posted.</p>
          <OwnerRankShows />
        </div>
      ) : (
        <>
          <table className="results hidden md:table">
            <caption className="sr-only">Top shows, in order</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[88px]">Pos</th>
                <th scope="col" className="w-[112px]">Bib</th>
                <th scope="col">Show</th>
                <th scope="col" className="num">
                  Time<span className="res-unit">h:min</span>
                </th>
                <th scope="col" className="num">Score</th>
                <th scope="col" className="hidden lg:table-cell">Status</th>
              </tr>
            </thead>
            <Reveal as="tbody" stagger>
              {list.map((s) => {
                const place = Number(s.top);
                const podium = place <= 3;
                return (
                  <tr key={s.slug} className={podium ? "res-top" : undefined}>
                    <td>
                      <PosPlate place={place} />
                    </td>
                    <td>
                      <Bib size="md">{bibs.get(s.slug)}</Bib>
                    </td>
                    <td>
                      <span className="flex min-w-0 items-center gap-4">
                        <Poster url={s.poster} name={s.name} className={`shrink-0 ${podium ? "w-14" : "w-10"}`} />
                        <span className="min-w-0">
                          <Link href={`/show/${s.slug}`} className="res-name block">{s.name}</Link>
                          <span className="caption block text-muted">{meta(s)}</span>
                        </span>
                      </span>
                    </td>
                    <td className="num">
                      <span className="timing">{time(s)}</span>
                    </td>
                    <td className="num">
                      <Score show={s} />
                    </td>
                    <td className="hidden lg:table-cell">
                      <StatusChip status={s.status} />
                    </td>
                  </tr>
                );
              })}
            </Reveal>
          </table>

          <Reveal as="ol" stagger className="results-stack md:hidden">
            {list.map((s) => (
              <li key={s.slug}>
                <PosPlate place={Number(s.top)} />
                <span className="min-w-0 self-center">
                  <Link href={`/show/${s.slug}`} className="res-name block">{s.name}</Link>
                  <span className="caption block text-muted">{meta(s)}</span>
                </span>
                <span className="res-line">
                  <Bib size="sm" className="text-sm">{bibs.get(s.slug)}</Bib>
                  <span className="res-fig">
                    <span className="caption text-muted">Time</span>
                    <span className="timing">{time(s)}</span>
                  </span>
                  <span className="res-fig">
                    <span className="caption text-muted">Score</span>
                    <Score show={s} />
                  </span>
                </span>
              </li>
            ))}
          </Reveal>
        </>
      )}
    </div>
  );
}
