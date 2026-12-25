import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { shuYears, type ShuCursor } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { marksOf, places, routesOf, type Mark, type Route } from "./shuFall";
import { shuParties, type ShuParty } from "./shuSeats";
import { plateWidth, usePlatesInView } from "./battlePlates";
import "./red-cliffs-map.css";
import "./shu-fall.css";

type Project = JourneyProps["project"];

function ShuKey({ party, year }: { party: ShuParty; year: number }) {
  return <div className="battle-key" role="group" aria-label="战局图例">
    <div><span>路线</span>{(["wei", "shu"] as const).map(id => <span key={id} aria-current={party === id ? "true" : undefined}>
      <i style={{ background: shuParties[id].color }} />{shuParties[id].name}
    </span>)}</div>
    <div><span className="battle-army">军队</span><span className="battle-envoy">使者</span></div>
    <span className="battle-territory">{year === 262 ? "底色取 262 年，开战前一年" : `底色取 ${year} 年`}</span>
  </div>;
}

function Arrow({ move, project, active, unfold }: { move: Route; project: Project; active: boolean; unfold: boolean }) {
  const [x, y] = project(...places[move.from]);
  const [u, v] = project(...places[move.to]);
  const len = Math.hypot(u - x, v - y);
  const cx = (u + x) / 2 - (v - y) * move.bend / len;
  const cy = (v + y) / 2 + (u - x) * move.bend / len;
  const path = `M${x} ${y} Q${cx} ${cy} ${u} ${v}`;
  const tilt = Math.atan2(v - cy, u - cx) * 180 / Math.PI;
  const { color } = shuParties[move.party];
  const width = (active ? 4.8 : 3.2) - (move.envoy ? .6 : 0);
  const runner = useRef<SVGAnimateMotionElement>(null);
  const line = useRef<SVGAnimateElement>(null);
  // The march is drawn along its own path while the camera moves. Without motion the whole line is simply there.
  const draw = unfold && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mask = `shu-unfold-${move.from}-${move.to}`;
  useLayoutEffect(() => {
    // The parent SVG's clock started when the user opened the map.
    runner.current?.beginElement();
    line.current?.beginElement();
  }, [active]);
  return <g data-party={move.party} data-from={move.from} data-to={move.to} data-envoy={move.envoy || undefined}
    opacity={active ? 1 : .82} mask={draw ? `url(#${mask})` : undefined}>
    {draw && <mask id={mask} maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <path d={path} fill="none" stroke="white" strokeWidth="2" pathLength="1" strokeDasharray="1 1">
        <animate ref={line} attributeName="stroke-dashoffset" from="1" to="0" dur="6s" begin="indefinite" />
      </path>
    </mask>}
    <g fill="none" strokeLinecap="round" strokeDasharray={move.envoy ? "4 7" : undefined}>
      {active && <path d={path} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth={width + 10} opacity={.28} />}
      <path d={path} vectorEffect="non-scaling-stroke" stroke="#211f19" strokeWidth={width + 3} />
      <path d={path} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth={width} />
    </g>
    <g transform={`translate(${u} ${v}) rotate(${tilt})`}>
      <g className="journey-sign">
        <path d="M-6 0 -21 -7 -18 0 -21 7Z" fill={color} stroke="#211f19" strokeLinejoin="round" strokeWidth={1.4} />
      </g>
    </g>
    <g className="battle-runner" key={String(active)}>
      <animateMotion ref={runner} path={path} dur="1.35s" begin="indefinite" />
      <g className="journey-sign"><circle r="4" fill="#fffce4" stroke="#352820" strokeWidth="1.5" /></g>
    </g>
  </g>;
}

function Sign({ at, label, party, dock, area, project }: Mark & { project: Project }) {
  const [x, y] = project(...places[at]);
  const color = party ? shuParties[party].color : "#fff1ce";
  const w = plateWidth(label);
  const dx = dock === "left" ? -12 - w / 2 : dock === "right" ? 12 + w / 2 : 0;
  const dy = dock === "top" ? -25 : dock === "bottom" ? 25 : 0;
  return <g transform={`translate(${x} ${y})`} data-battle-place={at}>
    {area && <ellipse rx={.42} ry={.28} fill="#f5c05b33" stroke={color}
      strokeDasharray="5 3" vectorEffect="non-scaling-stroke" strokeWidth="1.8" />}
    <g className="journey-sign">
      {!area && <circle r={5} fill={color} stroke="#211f19" strokeWidth={2} />}
      <g transform={`translate(${dx} ${dy})`}>
        <g className="battle-plate">
          <rect x={-w / 2} y={-12} width={w} height={24} rx="3" fill="#191b16" stroke={color} />
          <text y={.5} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill={color}>{label}</text>
        </g>
      </g>
    </g>
  </g>;
}

export default function ShuMap({ cursor: { index, side }, party, project, revealed, layer, unfold, opening }: {
  cursor: ShuCursor; party: ShuParty; project: Project; revealed: boolean; layer: SVGGElement; unfold: boolean; opening: boolean;
}) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const marks = marksOf(index, side, revealed);
  // Draw the reader's own side last where routes meet.
  const moves = routesOf(index, side, revealed).sort((a, b) => Number(a.party === party) - Number(b.party === party));
  return <g className="battle-map shu-map" data-stage={index + 1}>
    {legend && createPortal(<ShuKey party={party} year={shuYears[index]} />, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {marks.map(({ at }) => <g key={at} transform={`translate(${project(...places[at])})`}>
        <rect className="journey-sign" x="-77" y="-40" width="154" height="80" fill="black" />
      </g>)}
      {moves.map(({ from, to }) => <path key={from + to} d={`M${project(...places[from])}L${project(...places[to])}`} stroke="black" strokeWidth={1.1} />)}
    </mask>
    {moves.map(move => <Arrow key={`${move.party}-${move.from}-${move.to}`} move={move} project={project}
      active={opening || move.party === party} unfold={unfold} />)}
    {marks.map(mark => <Sign key={mark.at} {...mark} project={project} />)}
  </g>;
}
