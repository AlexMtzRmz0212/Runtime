"use client";

import { Plus } from "@phosphor-icons/react";
import Link from "next/link";
import { useOwner } from "./useOwner";

/** "Add a show", for the owner only (the empty Library). Visitors get nothing; it holds no space for them either. */
export function OwnerAddShow() {
  const owner = useOwner();
  if (!owner) return null;
  return (
    <Link href="/add" className="btn btn-primary">
      <Plus size={16} weight="bold" aria-hidden />
      Add a show
    </Link>
  );
}
