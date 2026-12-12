import { useId } from "react";
import "./atlas-outlines.css";

export type AtlasOutlinesData = {
  land: string;
  viewBox: string;
  paths: Record<string, string | undefined>;
};

type Destination = {
  id: string;
  label: string;
  open: () => void;
};

export default function AtlasOutlines({ geometry, destinations, label }: {
  geometry: AtlasOutlinesData;
  destinations: Destination[];
  label: string;
}) {
  const clipId = useId();
  return <svg className="atlas-outlines" viewBox={geometry.viewBox} role="group" aria-label={label}>
    <defs>
      <clipPath id={clipId}><path d={geometry.land} /></clipPath>
    </defs>
    <g clipPath={`url(#${clipId})`}>
      {destinations.map(({ id, label, open }) => {
        const d = geometry.paths[id];
        if (!d) return null;
        return <path key={id} d={d} data-region={id} fillRule="evenodd" role="button"
          aria-label={label} tabIndex={0} onClick={open}
          onKeyDown={event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!event.repeat) open();
          }}>
          <title>{label}</title>
        </path>;
      })}
    </g>
  </svg>;
}
