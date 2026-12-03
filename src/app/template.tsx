/** Wraps every page: the full-bleed content grid (see .page-enter in globals.css) and the page-enter fade. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
