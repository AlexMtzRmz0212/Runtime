/**
 * A finishing position. 1 to 3 are plates (gold, silver, bronze) with an ink numeral and a mini medal; 4 and up are a plain numeral.
 * Always readable as text ("Place 1"), never by colour alone. Usage: <PosPlate place={Number(show.top)} />. The size follows
 * --pos (56px; 48px inside .results-stack and .rank-row).
 */
export function PosPlate({ place }: { place: number }) {
  const plate = Number.isInteger(place) && place >= 1 && place <= 3;
  return (
    <span className={`pos ${plate ? `pos-plate pos-${place}` : ""}`}>
      <span className="sr-only">Place </span>
      {plate && (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="currentColor" className="pos-medal">
          <path d="M3.5.5h3.2L8 5.5M12.5.5H9.3L8 5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="8" cy="11" r="5" />
        </svg>
      )}
      {place}
    </span>
  );
}
