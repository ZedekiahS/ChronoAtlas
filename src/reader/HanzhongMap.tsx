import { createPortal } from "react-dom";
import { Arrow } from "./RedCliffsMap";
import { parties } from "./redCliffs";
import { plateWidth, usePlatesInView } from "./battlePlates";
import type { JourneyProps } from "./journeyShared";
import { locations, hanzhongScene, hanzhongHolder, type Town, type Route } from "./hanzhongMapData";
import { factionById } from "./factions";
import "./red-cliffs.css";
import "./hanzhong-map.css";

export { hanzhongFrame } from "./hanzhongMapData";
type Project = JourneyProps["project"];
type Props = {
  project: Project; layer: SVGGElement; index: number; step: number;
  revealed: boolean; reviewing: boolean; focus: string;
};
const ink = "#172420";
const silk = "#ffedc1";

function Place({ mark, project, active }: { mark: Town; project: Project; active: boolean }) {
  const { at, dock, label, party } = mark;
  const color = party ? parties[party].color : silk;
  const width = plateWidth(label);
  const dx = dock === "left" ? -13 - width / 2 : dock === "right" ? 13 + width / 2 : 0;
  const dy = dock === "top" ? -26 : dock === "bottom" ? 26 : 0;
  return <g transform={`translate(${project(...locations[at])})`} data-battle-place={at}>
    <g className="journey-sign">
      {active && <circle r="11" fill="none" stroke={silk} strokeWidth="1.5" />}
      <circle r="6" fill={ink} stroke={color} strokeWidth="1.5" />
      <path d="M0 -4 4 0 0 4 -4 0Z" fill={color} />
      <g transform={`translate(${dx} ${dy})`}>
        <g className="battle-plate">
          <rect x={-width / 2} y="-12" width={width} height="24" rx="3" fill={ink} stroke={color} />
          <text textAnchor="middle" dominantBaseline="central" fontWeight="700" fontSize="13" fill={color}>{label}</text>
        </g>
      </g>
    </g>
  </g>;
}

/** A fixed seal on each dashed arc keeps mail and transport distinguishable when motion is off. */
function Dispatch({ route, project }: { route: Route; project: Project }) {
  const { from, to, party, kind, bend } = route;
  const [x, y] = project(...locations[from]);
  const [u, v] = project(...locations[to]);
  const len = Math.hypot(u - x, v - y);
  const cx = (x + u) / 2 - (v - y) * bend / len;
  const cy = (y + v) / 2 + (u - x) * bend / len;
  const path = `M${x} ${y}Q${cx} ${cy} ${u} ${v}`;
  const tilt = Math.atan2(v - cy, u - cx) * 180 / Math.PI;
  const color = kind === "plan" ? parties[party].color : silk;
  return <g data-route={kind} data-to={to}>
    <g className="hz-dashes" strokeDasharray="5 7" fill="none" strokeLinecap="round">
      <path d={path} stroke={ink} strokeWidth="5" vectorEffect="non-scaling-stroke" />
      <path d={path} stroke={color} strokeWidth="2.6" vectorEffect="non-scaling-stroke" />
    </g>
    {kind !== "link" && <g transform={`translate(${u} ${v}) rotate(${tilt})`}>
      <g className="journey-sign"><path d="M-7 0 -21 -6 -18 0 -21 6Z" stroke={ink} fill={color} strokeLinejoin="round" /></g>
    </g>}
    <g transform={`translate(${(x + u + 2 * cx) / 4} ${(y + v + 2 * cy) / 4})`}>
      <g className="journey-sign">
        <circle r="13" fill={ink} stroke={color} strokeWidth="1.5" />
        {kind === "plan" ? <text y="1" fill={color} fontWeight="700" fontSize="17" textAnchor="middle" dominantBaseline="central">?</text>
          : kind === "relay" ? <g fill={silk}>
            <path d="M-4 -8H4L2 -5H-2ZM-2 -4H2Q8 1 7 5Q6 9 0 8Q-6 9 -7 5Q-8 1 -2 -4Z" />
            <path d="M0 -2V6M-3 .5 0 3 3 .5" fill="none" stroke={ink} strokeWidth="1.4" />
          </g> : <g stroke={silk} fill="none" strokeLinejoin="round" strokeWidth="1.5">
            <rect x="-7.5" y="-5" width="15" height="10" rx="1" /><path d="M-7 -4 0 1 7 -4" />
          </g>}
      </g>
    </g>
  </g>;
}

/** The two points would be only six pixels apart on a phone. Enlarge the
 * relative positions on a separate sketch, not the scale of the county map. */
function Crossing({ project, revealed, focus }: Pick<Props, "project" | "revealed" | "focus">) {
  const gold = parties.liu.color;
  const river = "M-126 0Q-93 12 -51 2T29 -4Q80 9 126 -2";
  return <g transform={`translate(${project(106.65, 33.14)})`} data-route="crossing">
    <g className="journey-sign"><g className="hz-crossing" fill={silk} fontSize="13" fontWeight="700">
      <rect x="-128" y="-83" width="256" height="166" rx="5" fill={ink} fillOpacity=".97" stroke="#d9b675" />
      <rect x="-124" y="-79" width="248" height="158" rx="3" fill="none" stroke="#d9b675" opacity=".45" />
      <path d="M-122 56 -89 29 -76 34 -61 19 -38 36 -13 21 6 36 25 28 55 51 79 34 121 64V77H-122Z" fill="#455143" />
      <path d="M-122 67 -87 48 -62 57 -28 34 -11 42 14 21 56 58 84 44 121 66V77H-122Z" fill="#263a32" stroke="#778267" />
      <path d={river} stroke="#427f86" strokeWidth="15" fill="none" />
      <path d={river} stroke="#8bb5b5" strokeWidth="1" fill="none" />
      <text x="66" y="5">沔水</text>
      <text x="-112" y="-55" fill={gold}>阳平</text>
      <text x="111" y="-55" textAnchor="end" fill="#d7ceaf" fontSize="12" fontWeight="400">局部示意 · 不按比例</text>
      <g fill={gold} stroke={gold}>
        <path d="M-98 -44V-32H-78V-44L-84 -42V-47H-92V-42ZM-92 -32V-38H-85V-32" fill="none" strokeWidth="2" />
        {focus === "yangping" && <circle cx="-88" cy="-39" r="17" fill="none" />}
        <path d="M-72 -34Q-50 -26 -42 -4T-7 27" stroke={ink} strokeWidth="6" fill="none" />
        <path className="hz-cross" d="M-72 -34Q-50 -26 -42 -4T-7 27" strokeWidth="3" fill="none" />
        <path d="M-6 28 -17 17 -18 28Z" />
        <path d="M0 39 11 25 22 39ZM11 25V15L24 18 11 21" />
        {focus === "dingjun" && <circle cx="12" cy="29" r="18" fill="none" />}
      </g>
      <text x="-47" y="63" textAnchor="end" fill={gold}>定军山</text>
      <path d="M-41 59H-25L2 40" fill="none" stroke={gold} />
      <text x="111" y="64" textAnchor="end" fill={revealed ? gold : parties.cao.color}>
        {revealed ? "黄忠乘高出击" : "夏侯渊来争"}
      </text>
    </g></g>
  </g>;
}

export default function HanzhongMap({ project, index, step, revealed, reviewing, focus, layer }: Props) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const { marks, routes, caption, detail } = hanzhongScene(index, step, revealed, reviewing, focus);
  const holder = hanzhongHolder(index, revealed);
  return <g className="battle-map hz-map" data-campaign="hanzhong" data-stage={index + 1} data-unsettled>
    <style>{`#china-commandery-map:has(.hz-map) #china-handover-汉中郡 rect:first-child { fill: ${factionById(holder)?.color}; }`}</style>
    {legend && createPortal(<div className="battle-key" role="group" aria-label="汉中战局图例">
      <div>{(["cao", "liu"] as const).map(id => <span key={id}><i style={{ background: parties[id].color }} />{parties[id].name}</span>)}</div>
      <span className={routes.some(r => r.kind !== "army") ? "battle-envoy" : routes.length ? "battle-army" : undefined}>{caption}</span>
    </div>, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {marks.map(({ at }) => <g key={at} transform={`translate(${project(...locations[at])})`}>
        <rect className="journey-sign" x="-77" y="-49" width="154" height="98" fill="black" />
      </g>)}
    </mask>
    {routes.map(r => r.kind === "army"
      ? <Arrow key={r.to} move={r} at={locations} project={project} active unfold={false} />
      : <Dispatch key={r.kind} route={r} project={project} />)}
    {marks.map(mark => <Place key={mark.at} mark={mark} project={project} active={mark.at === focus} />)}
    {detail && <Crossing project={project} revealed={revealed || index === 5} focus={focus} />}
  </g>;
}
