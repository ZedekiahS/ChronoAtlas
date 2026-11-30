import { frontierAreas, plateauFeature } from "./frontierAreas";

const plateauColor = frontierAreas.find(area => area.featureId === plateauFeature)!.color;
const steppeColor = frontierAreas.find(area => area.featureId === "鲜卑")!.color;

export default function FrontierMapFills() {
  return <>
    <linearGradient id="frontier-steppe">
      <stop stopColor="#7d8578" />
      <stop offset="32%" stopColor={steppeColor} />
      <stop offset="100%" stopColor={steppeColor} />
    </linearGradient>
    <radialGradient id="frontier-plateau-tint">
      <stop offset="48%" stopColor={plateauColor} />
      <stop offset="100%" stopColor={plateauColor} stopOpacity="0" />
    </radialGradient>
    <pattern id="frontier-plateau" width="1" height="1" patternContentUnits="objectBoundingBox">
      <rect width="1" height="1" fill="#7d8578" />
      {/* Within the old polygon: the northern mountain corridor and the upper Yellow River. */}
      <ellipse cx=".42" cy=".12" rx=".56" ry=".24" fill="url(#frontier-plateau-tint)" />
      <ellipse cx=".9" cy=".32" rx=".28" ry=".29" fill="url(#frontier-plateau-tint)" />
    </pattern>
  </>;
}
