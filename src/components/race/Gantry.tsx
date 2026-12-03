import { useId, type ReactNode } from "react";
import { Strip } from "./Strip";

/**
 * Start/finish gantry: two posts, a truss, a banner hanging from two hangers, and your content under it in the middle column
 * (the posts run the full height). Full-bleed: put it in the page shell with className="bleed". Usage:
 *   <Gantry text="Start line"><HeroBackdrop /> ...hero content... </Gantry>          (primary banner, drops in on the first visit)
 *   <Gantry text="Finish line" tone="finish" as="h2"> ... </Gantry>                  (accent banner + 12px checker under the truss)
 * The banner text is decorative (aria-hidden) unless `as="h2"`. Children are optional.
 */
export function Gantry({
  text,
  tone = "start",
  as = "p",
  className = "",
  children,
}: {
  text: string;
  tone?: "start" | "finish";
  as?: "p" | "h2";
  className?: string;
  children?: ReactNode;
}) {
  const pid = `truss${useId().replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  const Banner = as;
  return (
    <div className={`gantry ${tone === "finish" ? "gantry-finish" : ""} ${className}`}>
      <span aria-hidden="true" className="gantry-post gantry-post-l" />
      <span aria-hidden="true" className="gantry-post gantry-post-r" />
      <svg className="gantry-truss" height="22" aria-hidden="true" focusable="false">
        <defs>
          <pattern id={pid} width="24" height="22" patternUnits="userSpaceOnUse">
            <path d="M0 19 12 3 24 19" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </pattern>
        </defs>
        <rect width="100%" height="22" fill={`url(#${pid})`} />
        <rect width="100%" height="3" fill="currentColor" />
        <rect y="19" width="100%" height="3" fill="currentColor" />
      </svg>
      {tone === "finish" && <Strip kind="checker" square={6} className="gantry-checker" />}
      <div className="gantry-row">
        <div className="gantry-drop">
          <span aria-hidden="true" className="gantry-hanger" style={{ left: "18%" }} />
          <span aria-hidden="true" className="gantry-hanger" style={{ left: "82%" }} />
          <Banner className="gantry-banner" aria-hidden={as === "p" ? true : undefined}>
            <span aria-hidden="true" className="gantry-chev gantry-chev-l">
              <Strip kind="chevron" height={14} className="text-inherit" />
            </span>
            {text}
            <span aria-hidden="true" className="gantry-chev gantry-chev-r">
              <Strip kind="chevron" height={14} className="text-inherit" />
            </span>
          </Banner>
        </div>
      </div>
      {children !== undefined && <div className="gantry-body">{children}</div>}
    </div>
  );
}
