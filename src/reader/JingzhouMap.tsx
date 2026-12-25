import { createPortal } from "react-dom";
import type { JingzhouCursor } from "./liuBeiItinerary";
import { parties } from "./redCliffs";
import { marksFor, movesFor, places, type Mark } from "./jingzhou";
import type { SeatId } from "./jingzhouSeat";
import type { JourneyProps } from "./journeyShared";
import { Arrow, BattleKey } from "./RedCliffsMap";
import { plateWidth, usePlatesInView } from "./battlePlates";
import "./jingzhou.css";

type Project = JourneyProps["project"];
export type JingzhouFilm = { seat: SeatId; shot: number; skipped: boolean };

function Town({ mark: { at, label, party, dock }, project }: { mark: Mark; project: Project }) {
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

/** The base map of 219 already shows who took Jing Province, so its new colors wait for the last reveal. */
export default function JingzhouMap({ cursor: { index, side }, project, revealed, layer, film }: {
  cursor: JingzhouCursor; project: Project; revealed: boolean; layer: SVGGElement; film?: JingzhouFilm;
}) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const marks = marksFor(index, film?.seat ?? null, revealed);
  const moves = movesFor(index, film?.seat ?? null, film?.shot ?? 0, revealed)
    .sort((a, b) => Number(a.party === side) - Number(b.party === side));
  return <g className="battle-map" data-campaign="jingzhou" data-stage={index + 1} data-unsettled={index < 5 || !revealed || undefined}>
    {legend && createPortal(<BattleKey side={side} />, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {marks.map(({ at }) => <g key={at} transform={`translate(${project(...places[at])})`}>
        <rect className="journey-sign" x="-77" y="-49" width="154" height="98" fill="black" />
      </g>)}
    </mask>
    {moves.map(move => <Arrow key={`${move.party}-${move.from}-${move.to}`} move={move} at={places} project={project}
      active={side === move.party || film?.shot === 0} unfold={film?.shot === 0 && !film.skipped} />)}
    {marks.map(mark => <Town key={mark.at} mark={mark} project={project} />)}
  </g>;
}
