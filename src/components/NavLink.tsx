"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header nav plate: marks the current page with a filled plate (and a kilometre-marker post from 640px up). */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname() === href;
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className="nav-plate sign">
      {children}
    </Link>
  );
}
