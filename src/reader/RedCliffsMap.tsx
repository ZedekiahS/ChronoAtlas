import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { sides, type BattleCursor, type BattleSide } from "./liuBeiItinerary";
import { filmRoutes, fireRoutes, parties, places, routesFor, type BattleFilm, type Movement } from "./redCliffs";
import type { JourneyProps } from "./journeyShared";
import { plateWidth, usePlatesInView } from "./battlePlates";
import "./red-cliffs-map.css";

type Project = JourneyProps["project"];
type Place = keyof typeof places;

export function BattleKey({ side }: { side: BattleSide }) {
  return <div className="battle-key" role="group" aria-label="战局图例">
    <div><span>路线</span>{sides.map(id => <span key={id} aria-current={side === id ? "true" : undefined}>
      <i style={{ background: parties[id].color }} />{parties[id].name}
    </span>)}</div>
    <div><span className="battle-army">军队</span><span className="battle-envoy">使者</span></div>
    <span className="battle-territory">底色示地块归属</span>
  </div>;
}

type Route = Omit<Movement, "from" | "to"> & { from: string; to: string };
/** `at` lets another campaign draw the same arrows between its own places. */
export function Arrow({ move, project, active, unfold, at = places }: {
  move: Route; project: Project; active: boolean; unfold: boolean; at?: Record<string, [number, number]>;
}) {
  const [x, y] = project(...at[move.from]);
  const [u, v] = project(...at[move.to]);
  const len = Math.hypot(u - x, v - y);
  const cx = (u + x) / 2 - (v - y) * move.bend / len;
  const cy = (v + y) / 2 + (u - x) * move.bend / len;
  const path = `M${x} ${y} Q${cx} ${cy} ${u} ${v}`;
  const tilt = Math.atan2(v - cy, u - cx) * 180 / Math.PI;
  const color = parties[move.party].color;
  const width = (active ? 4.8 : 2.8) - (move.envoy ? .6 : 0);
  const runner = useRef<SVGAnimateMotionElement>(null);
  const curtain = useRef<SVGAnimateElement>(null);
  const edge = useRef<SVGAnimateElement>(null);
  // Draw the march in its own direction with the camera. Without motion the whole line is simply there.
  const draw = unfold && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [left, span, west] = [Math.min(x, u) - 1, Math.abs(u - x) + 2, u < x];
  const sweep = { from: "0", to: span, dur: "6.5s", begin: "indefinite" };
  const clip = `battle-unfold-${move.from}-${move.to}`;
  useLayoutEffect(() => {
    // The parent SVG's clock started when the user opened the map.
    runner.current?.beginElement();
    curtain.current?.beginElement();
    edge.current?.beginElement();
  }, [active]);
  return <g data-party={move.party} data-to={move.to} data-envoy={move.envoy || undefined} opacity={active ? 1 : .78}
    clipPath={draw ? `url(#${clip})` : undefined}>
    {draw && <clipPath id={clip}><rect x={left} y={Math.min(y, v) - 3} width={span} height={Math.abs(v - y) + 6}>
      <animate ref={curtain} attributeName="width" {...sweep} />
      {west && <animate ref={edge} attributeName="x" {...sweep} from={left + span} to={left} />}
    </rect></clipPath>}
    <g fill="none" strokeLinecap="round" strokeDasharray={move.envoy ? "4 7" : undefined}>
      {active && <path d={path} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth={width + 10} opacity={.32} />}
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

function Sign({ at, label, party, project, dock }: {
  at: Place; label: string; party?: BattleSide; project: Project; dock: "left" | "right" | "top" | "bottom";
}) {
  const [x, y] = project(...places[at]);
  const area = at === "reach" || at === "nanjun" || at === "poyang";
  const color = party ? parties[party].color : "#fff1ce";
  const w = plateWidth(label);
  // Stagger the two labels along the south bank so neither covers the
  // pursuit arrow on a narrow screen.
  const dx = dock === "left" ? -12 - w / 2 : dock === "right" ? 12 + w / 2
    : at === "nanjun" ? w / 2 : at === "gongan" || at === "poyang" ? -14 : 0;
  const dy = dock === "top" ? -25 : at === "nanjun" ? 44 : dock === "bottom" ? 25 : 0;
  return <g transform={`translate(${x} ${y})`} data-battle-place={at}>
    {area && <ellipse rx={.48} ry={.31} fill="#f5c05b33" stroke={color}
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

export default function RedCliffsMap({ cursor: { index, side }, project, revealed, layer, film }: {
  cursor: BattleCursor; project: Project; revealed: boolean; layer: SVGGElement;
  film?: BattleFilm;
}) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const east = index > 2 || (index === 2 && revealed);
  const chaisang = film?.council === "chaisang";
  const away = chaisang && film.shot > 0;
  // The camera looks from Chaisang toward Poyang, so this label would only be cut by the edge.
  const downriver = chaisang && (film.shot === 2 || film.zhou === "summoned");
  const fleeing = film?.council === "dangyang" || film?.council === "changban";
  const hidden = new Set<Place>([
    ...(away ? [] : ["poyang"] as const),
    ...(film?.council === "dangyang" && film.shot % 3 === 0 ? [] : ["wan"] as const),
    ...(index === 5 && (film ? film.council === "outside" && film.shot > 0 : revealed) ? [] : ["yiling"] as const),
    ...(index === 5 && !revealed ? ["gongan"] as const : []),
  ]);
  // Draw the chosen party last where routes meet, notably at Jiangling.
  const moves = [...film ? filmRoutes(film) : index === 4 ? fireRoutes(side, revealed) : routesFor(index, revealed)].sort((a, b) => Number(a.party === side) - Number(b.party === side));
  return <g className="battle-map" data-stage={index + 1} data-sealed={index === 5 && !revealed || undefined}>
    {legend && createPortal(<BattleKey side={side} />, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {Object.entries(places).filter(([id]) => !hidden.has(id as Place)).map(([id, point]) => <g key={id} transform={`translate(${project(...point)})`}>
        <rect className="journey-sign" x="-77" y="-49" width="154" height="98" fill="black" />
      </g>)}
      {moves.map((m, i) => <path key={i} d={`M${project(...places[m.from])}L${project(...places[m.to])}`}
        stroke="black" strokeWidth={1.25} />)}
    </mask>
    {moves.map(move => <Arrow key={`${move.party}-${move.from}-${move.to}`} move={move} project={project} active={side === move.party || film?.shot === 0} unfold={film?.shot === 0 && !film.skipped} />)}
    {!hidden.has("wan") && <Sign at="wan" party="cao" label="宛" project={project} dock="right" />}
    {index === 0 && <Sign at="xinye" party="cao" label="新野" project={project} dock="right" />}
    {index <= 1 && <Sign at="xiangyang" party="cao" label="襄阳" project={project} dock="left" />}
    {index <= 2 && <Sign at="dangyang" party={index ? undefined : "liu"}
      label={index ? "长坂" : "当阳"} project={project} dock={index === 2 ? "top" : "left"} />}
    <Sign at="jiangling" project={project} dock={index >= 4 ? "top" : "bottom"}
      party={index >= 2 && !(index === 5 && revealed) ? "cao" : undefined}
      label={index === 5 ? revealed ? "江陵 曹仁→周瑜" : "江陵 · 曹仁" : index === 4 ? "江陵 · 曹军" : "江陵"} />
    {index === 5 && film?.council !== "inside" && <Sign at="nanjun" party="liu" label="南郡一带" project={project} dock="bottom" />}
    {!hidden.has("yiling") && <Sign at="yiling" party="sun" label={revealed ? "夷陵" : "夷陵 · 甘宁"} project={project} dock="top" />}
    {index === 5 && revealed && <Sign at="gongan" party="liu" label="公安 · 刘备" project={project} dock="bottom" />}
    {index <= 3 && <Sign at="xiakou" project={project} dock={chaisang ? "bottom" : "top"} party={fleeing || (film && !chaisang && film.shot < 2) ? undefined : index === 0 ? "sun" : index >= 2 ? "liu" : undefined}
      label={index === 0 && !film ? "夏口 · 鲁肃" : "夏口"} />}
    {index >= 3 && index < 5 && !(index === 4 && side === "cao" && !revealed) && <Sign at="fankou" project={project} dock="right" party="liu" label="樊口" />}
    {index >= 1 && index < 5 && <Sign at="chaisang" party="sun" label="柴桑" project={project} dock={chaisang ? "top" : "bottom"} />}
    {away && <Sign at="poyang" party="sun" label={film.zhou === "back" ? "鄱阳" : "鄱阳 · 周瑜"} project={project} dock="bottom" />}
    {east && !downriver && <Sign at="reach" label={index >= 4 ? "赤壁一带" : "长江中游"} project={project} dock={index === 5 ? "right" : "bottom"} />}
  </g>;
}
