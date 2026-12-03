import Link from "next/link";
import { MileMarker } from "@/components/race/MileMarker";
import { PacerFlagMark } from "@/components/race/PacerFlag";

/** 404: "Off course". The painted course runs out at a 404 marker and the pacer flag stands off to one side of it. */
export default function NotFound() {
  return (
    <div>
      <h1 className="display-xl pt-4 text-balance">Off course</h1>
      <p className="body-l mt-6">This page isn&rsquo;t on the course.</p>
      <Link href="/" className="btn btn-primary mt-8">
        Back to Library
      </Link>
      <div aria-hidden="true" className="off-track mt-16 mb-12">
        <div className="off-track-line" />
        <MileMarker label="404" size="md" />
        <div className="off-flag">
          <PacerFlagMark />
        </div>
      </div>
    </div>
  );
}
