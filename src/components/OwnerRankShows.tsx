"use client";

import Link from "next/link";
import { useOwner } from "./useOwner";

/** "Rank shows", for the owner only (an empty Top list). Visitors get nothing. */
export function OwnerRankShows() {
  const owner = useOwner();
  if (!owner) return null;
  return (
    <Link href="/ranks" className="btn">
      Rank shows
    </Link>
  );
}
