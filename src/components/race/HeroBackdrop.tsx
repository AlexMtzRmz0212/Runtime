/**
 * Day: a halftone field in the bottom-right. Night: two flat floodlight beams. Usage: put it as the first child of a hero (a
 * Gantry works: it is positioned against the gantry) so it sits behind the content. Decorative, off under prefers-contrast: more.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="hero-backdrop">
      <div className="halftone" />
      <div className="beam beam-l" />
      <div className="beam beam-r" />
    </div>
  );
}
