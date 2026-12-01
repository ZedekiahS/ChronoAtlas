import { northeastPeoples } from "./northeastPeoples";

// Layout in the commandery map's projected units. The sources give relative directions,
// not surveyed boundaries. The offshore ring and the remote northern margin stay neutral.
const layout: Record<string, { x: number; y: number; rx: number; ry: number }> = {
  buyeo:    { x: 80, y: 20.6, rx: 15, ry: 10 },
  goguryeo: { x: 80, y: 27.5, rx: 10, ry: 6.8 },
  yilou:    { x: 93, y: 16.4, rx: 16, ry: 11 },
};
const areas = northeastPeoples.map(people => ({ ...people, ...layout[people.id] }));
const areasFrontToBack = [...areas].reverse();
export const northeastLegendFill = `linear-gradient(35deg, ${areas.map(area => area.color).join(", ")})`;

export default function NortheastMapFill() {
  return <>
    {areas.map(area => <radialGradient key={area.id} id={`northeast-color-${area.id}`}>
      <stop offset="62%" stopColor={area.color} />
      <stop offset="100%" stopColor={area.color} stopOpacity="0" />
    </radialGradient>)}
    <pattern id="northeast-peoples-fill" patternUnits="userSpaceOnUse" width="160" height="100">
      <rect width="160" height="100" fill="#7d8578" />
      {areas.map(area => <ellipse key={area.id} cx={area.x} cy={area.y} rx={area.rx} ry={area.ry}
        fill={`url(#northeast-color-${area.id})`} />)}
    </pattern>
  </>;
}

export function northeastPeopleAtPoint(x: number, y: number) {
  // Only the visibly colored cores lead straight to a people. The fading margins open the overview.
  return areasFrontToBack.find(area => Math.hypot((x - area.x) / area.rx, (y - area.y) / area.ry) <= .78)?.id;
}

export function northeastNameBounds(year: number, fontSize: number) {
  return areas.map(area => {
    const halfWidth = (area.name.length / 2 + .2) * fontSize;
    const dated = area.events.some(event => event.year === year);
    return { left: area.x - halfWidth, right: area.x + halfWidth, top: area.y - .65 * fontSize,
      bottom: area.y + (dated ? 1.5 : .65) * fontSize };
  });
}

export function NortheastMapNames({ year, fontSize = 2 }: { year: number; fontSize?: number }) {
  return <g aria-hidden="true" pointerEvents="none">
    {areas.map(area => {
      const events = area.events.filter(event => event.year === year);
      return <text className="cmd-label-text" key={area.id} x={area.x} y={area.y}
        dominantBaseline="middle" style={{ fontSize }}>
        {area.name}
        {events.length > 0 && <tspan x={area.x} dy="1.2em" fontSize=".75em">
          纪事<title>{events.map(event => event.title).join("、")}</title>
        </tspan>}
      </text>;
    })}
  </g>;
}
