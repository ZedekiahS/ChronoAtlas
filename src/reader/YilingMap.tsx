import { createPortal } from "react-dom";
import type { JourneyProps } from "./journeyShared";
import type { YilingCursor } from "./liuBeiItinerary";
import { parties } from "./redCliffs";
import { Arrow } from "./RedCliffsMap";
import { places, sceneFor, type Mark } from "./yiling";
import { plateWidth, usePlatesInView } from "./battlePlates";
import "./red-cliffs-map.css";

type Project = JourneyProps["project"];
const powers = { liu: "蜀汉", sun: "孙吴", cao: "曹魏" };

function Sign({ mark: { at, label, party, dock }, project }: { mark: Mark; project: Project }) {
  const [x, y] = project(...places[at]);
  const color = party ? parties[party].color : "#fff1ce";
  const w = plateWidth(label);
  const dx = dock === "left" ? -12 - w / 2 : dock === "right" ? 12 + w / 2 : 0;
  const dy = dock === "top" ? -25 : dock === "bottom" ? 25 : 0;
  return <g transform={`translate(${x} ${y})`} data-battle-place={at}>
    <g className="journey-sign">
      <circle r={5} fill={color} stroke="#211f19" strokeWidth={2} />
      <g transform={`translate(${dx} ${dy})`}>
        <g className="battle-plate">
          <rect x={-w / 2} y={-12} width={w} height={24} rx="3" fill="#191b16" stroke={color} />
          <text y={.5} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill={color}>{label}</text>
        </g>
      </g>
    </g>
  </g>;
}

export default function YilingMap({ cursor: { index, side }, project, layer, revealed, opening }: {
  cursor: YilingCursor; project: Project; layer: SVGGElement; revealed: boolean;
  /** The first shot of a film draws its routes with the camera. */
  opening: "drawn" | "still" | null;
}) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const { moves, marks } = sceneFor(index, side, revealed);
  // The map of the year already knows how the war went, down to the new name of Baidi.
  return <g className="battle-map" data-campaign="yiling" data-stage={index + 1} data-unordered={!revealed || undefined}>
    {legend && createPortal(<div className="battle-key" role="group" aria-label="战局图例">
      <div><span>路线</span>{(["liu", "sun", "cao"] as const).map(id => <span key={id} aria-current={side === id ? "true" : undefined}>
        <i style={{ background: parties[id].color }} />{powers[id]}
      </span>)}</div>
      <div><span className="battle-army">军队</span><span className="battle-envoy">使者</span></div>
      <span className="battle-territory">{revealed ? "底色示地块归属" : "底色示归属，争夺中的郡留素色"}</span>
    </div>, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {marks.map(({ at }) => <g key={at} transform={`translate(${project(...places[at])})`}>
        <rect className="journey-sign" x="-77" y="-49" width="154" height="98" fill="black" />
      </g>)}
      {moves.map((move, i) => <path key={i} d={`M${project(...places[move.from])}L${project(...places[move.to])}`} stroke="black" strokeWidth={1.25} />)}
    </mask>
    {[...moves].sort((a, b) => Number(a.party === side) - Number(b.party === side)).map(move =>
      <Arrow key={`${move.party}-${move.from}-${move.to}`} move={move} project={project} at={places}
        active={side === move.party || opening !== null} unfold={opening === "drawn"} />)}
    {marks.map(mark => <Sign key={mark.at} mark={mark} project={project} />)}
  </g>;
}
