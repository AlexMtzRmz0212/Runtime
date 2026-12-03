import { seasonLabel } from "@/lib/fillClient";

export interface TvmazeCandidate {
  id: number;
  name: string;
  premiered?: string;
  ended?: string;
  status?: string;
  network?: string;
  image?: string;
  genres: string[];
  /** Slug of the library show with the same name, if there is one. */
  inLibrary?: string;
}

/** One TVmaze search result: poster, name, years, network. Posters stay square-cornered. */
export function CandidateInfo({ c }: { c: TvmazeCandidate }) {
  const meta = [seasonLabel(c.premiered, c.ended), c.network, c.status].filter(Boolean).join(", ");
  return (
    <span className="flex min-w-0 items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {c.image ? <img src={c.image} alt="" width={56} height={79} loading="lazy" className="aspect-[2/3] w-14 shrink-0 bg-well object-cover" /> : <span aria-hidden className="aspect-[2/3] w-14 shrink-0 bg-well" />}
      <span className="min-w-0">
        <span className="h3 block">{c.name}</span>
        <span className="caption mt-1 block text-muted">{meta || "No details"}</span>
        {c.genres.length > 0 && <span className="caption block truncate text-muted">{c.genres.join(", ")}</span>}
      </span>
    </span>
  );
}
