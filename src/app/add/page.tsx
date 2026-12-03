import { CaretRight } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { AddFromSearch } from "@/components/AddFromSearch";
import { AddShowForm } from "@/components/AddShowForm";
import { SetupError } from "@/components/SetupError";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Add a show" };
export const dynamic = "force-dynamic";

export default async function Add({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const initialQuery = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100) ?? "";
  let statusOptions: string[];
  try {
    statusOptions = await getStore().statusOptions();
  } catch (error) {
    return <SetupError error={error} />;
  }
  return (
    <div>
      <h1 className="h1">Register a show</h1>
      <p className="body-l mt-5 mb-10 max-w-prose">Search TVmaze, then add the show to the library.</p>
      <AddFromSearch key={initialQuery} statusOptions={statusOptions} initialQuery={initialQuery} />
      <details className="group mt-8 max-w-2xl border-t-2 border-border pt-2">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold select-none [&::-webkit-details-marker]:hidden">
          <CaretRight size={16} weight="bold" aria-hidden className="transition-transform group-open:rotate-90 motion-reduce:transition-none" />
          Can&rsquo;t find it? Add it by hand
        </summary>
        <div className="mt-5">
          <AddShowForm statusOptions={statusOptions} />
        </div>
      </details>
    </div>
  );
}
