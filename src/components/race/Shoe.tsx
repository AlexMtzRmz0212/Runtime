/** Running shoe, 24 viewBox, fill currentColor. Usage: <Shoe className="size-4" />. The In Progress icon. */
export function Shoe({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M2 16.5 3.3 8l3.4-1.3 1.6 2 2.7-1.1c.6-.2 1.2 0 1.5.5l2.5 4.1 5.4 1c1 .2 1.6 1 1.6 2v1.3zM2 18h20v2H2z" />
    </svg>
  );
}
