import { useState } from "react";
import { ChevronDown, ShieldCheck, Swords, Tent, Wheat } from "lucide-react";
import { createPortal } from "react-dom";
import { guanduSides, type GuanduCursor, type GuanduSide } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { commanders } from "./guandu";
import type { Film } from "./guanduFilms";
import { guanduColors, guanduLabelBox, guanduPlaces, guanduRiverJoin, guanduSituation, type GuanduMark, type GuanduMove } from "./guanduMapData";
import "./red-cliffs-map.css";
import "./guandu-map.css";

type Project = JourneyProps["project"];
type Sketch = NonNullable<ReturnType<typeof guanduSituation>["sketch"]>;
const paper = "#fff0c3";

function MapKey({ cursor, moves }: { cursor: GuanduCursor; moves: GuanduMove[] }) {
  return <div className="battle-key" role="group" aria-label="官渡战局图例">
    <div>{guanduSides.map(side => <span key={side} aria-current={side === cursor.side ? "true" : undefined}>
      <i style={{ background: guanduColors[side] }} />{commanders[side]}
    </span>)}</div>
    {moves.length > 0 && <div>
      {moves.some(move => !move.letter) && <span className="battle-army">行军</span>}
      {moves.some(move => move.letter) && <span className="battle-envoy">书信</span>}
    </div>}
    <span className="battle-territory">虚圈示大致范围</span>
  </div>;
}

// Camp relationships are schematic. 武帝纪 gives a distance from Yuan's
// camp, not from the plotted location of Guandu.
const campTitles = {
  grain: "袁军运粮", report: "乌巢粮营", raid: "夜袭乌巢", alarm: "乌巢告急",
  riders: "援骑逼近", split: "分兵救援", fall: "乌巢失守",
} satisfies Record<Sketch, string>;

function CampSketch({ sketch, side }: { sketch: Sketch; side: GuanduSide }) {
  const [expanded, setExpanded] = useState(true);
  const { cao, yuan } = guanduColors;
  const split = sketch === "split" || sketch === "fall";
  const raid = sketch !== "grain" && sketch !== "report";
  const messenger = sketch === "report" || sketch === "raid";
  const status = campTitles[sketch];
  return <div className="guandu-inset" data-dispatch={sketch}>
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      近营示意{expanded && <small>不按比例</small>}<ChevronDown size={14} aria-hidden="true" />
    </button>
    {expanded && <svg className="guandu-sketch" viewBox="0 0 174 126" role="img" aria-label={status}
      textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={600} fill={paper}>
      <defs>
        {[cao, yuan, paper].map(color => <marker key={color} id={"guandu-tip-" + color.slice(1)}
          refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0 0 L8 4 L0 8 L2 4Z" fill={color} />
        </marker>)}
      </defs>
      <text x="87" y="15" fill={raid ? "#ffbc8c" : paper}>{status}</text>
      {[{ key: "yuan", y: 57, name: "袁营" }, { key: "cao", y: 105, name: "曹营" }].map(camp =>
        <g key={camp.key} transform={`translate(87 ${camp.y})`}>
          <rect x="-23" y="-13" width="46" height="26" rx="3" fill={side === camp.key ? "#344542" : "none"}
            stroke={camp.key === "yuan" ? yuan : cao} strokeWidth={side === camp.key ? 3 : 2} />
          <text>{camp.name}</text>
        </g>)}
      <path d="M66 81 H108" stroke="#eadcb888" strokeDasharray="4 3" />
      {sketch === "grain" && <path d="M87 26 V41" stroke={yuan} strokeWidth={3}
        markerEnd={`url(#guandu-tip-${yuan.slice(1)})`} />}
      {messenger && <g>
        <path d="M113 57 Q150 81 113 105" fill="none" stroke={paper} strokeWidth={1.8}
          strokeDasharray="4 3" markerEnd={`url(#guandu-tip-${paper.slice(1)})`} />
        <text x="153" y="81">许攸</text>
      </g>}
      {raid && <g>
        <path d="M61 105 Q11 58 54 16" fill="none" stroke={cao} strokeWidth={4}
          markerEnd={`url(#guandu-tip-${cao.slice(1)})`} />
        <text x="18" y="57">{sketch === "raid" ? "夜袭" : "曹军"}</text>
      </g>}
      {(split || sketch === "riders") && <g>
        <path d={split ? "M113 54 Q145 35 121 16" : "M157 45 Q135 41 121 16"} fill="none" stroke={yuan}
          strokeWidth={2.5} markerEnd={`url(#guandu-tip-${yuan.slice(1)})`} />
        <text x="153" y={split ? 34 : 58}>{split ? "轻骑" : "援骑"}</text>
      </g>}
      {split && <g>
        <path d="M113 60 Q150 82 113 105" fill="none" stroke={yuan} strokeWidth={4.5}
          markerEnd={`url(#guandu-tip-${yuan.slice(1)})`} />
        <text x="153" y="81">重兵</text>
      </g>}
    </svg>}
  </div>;
}

// The spectator view is a separate board, not another layer of geographic
// coordinates. Only show movements already reported by the current shot.
export function WatchCamps({ sketch }: { sketch: Sketch }) {
  const [showMap, setShowMap] = useState(false);
  const { cao, yuan } = guanduColors;
  const attack = sketch === "alarm" || sketch === "split" || sketch === "fall";
  const split = sketch === "split" || sketch === "fall";
  const fallen = sketch === "fall";
  const raid = attack || sketch === "raid";
  const camps = [
    { name: "乌巢粮营", status: fallen ? "曹军破营" : attack ? "淳于琼退守" : "淳于琼接粮",
      color: yuan, Icon: attack ? Swords : Wheat },
    { name: "袁军大营", status: split ? "兵分两路" : attack ? "粮营告急" : "袁绍",
      color: yuan, Icon: Tent },
    { name: "曹军大营", status: split ? "曹营未下" : raid ? "曹洪留守" : "曹操",
      color: cao, Icon: split ? ShieldCheck : Tent },
  ];
  const arrows = [
    { show: sketch === "grain", label: "接应粮车", d: "M36 48 H121", color: yuan, x: 74, y: 27 },
    { show: sketch === "report", label: "许攸来投", d: "M276 141 C323 153 323 222 276 235", color: paper, x: 353, y: 188 },
    { show: raid, label: attack ? "猛攻粮营" : "轻兵夜行", d: "M124 235 C71 210 71 76 124 47", color: cao, x: 39, y: 141 },
    { show: split, label: "轻骑救粮", d: "M276 141 C323 126 323 62 276 47", color: yuan, x: 353, y: 93 },
    { show: split, label: "重兵攻营", d: "M276 141 C323 153 323 222 276 235", color: yuan, x: 353, y: 188 },
  ].filter(arrow => arrow.show);
  const description = [campTitles[sketch], ...arrows.map(a => a.label), ...camps.map(c => c.name + " · " + c.status)].join("，");
  return <div className="guandu-watch-field" data-dispatch={sketch} data-map={showMap || undefined}>
    <div className="guandu-watch-heading">
      {!showMap && <strong>近营示意<small>不按比例</small></strong>}
      <button type="button" onClick={() => setShowMap(!showMap)}>
        {showMap ? "展开营图" : "查看郡图"}
      </button>
    </div>
    {!showMap && <svg className="guandu-watch-camps" role="img" aria-label={description} viewBox="0 0 400 282"
      strokeLinejoin="round" textAnchor="middle" dominantBaseline="central" fill={paper}>
      <defs>
        {[cao, yuan, paper].map(color => <marker key={color} id={"watch-tip-" + color.slice(1)}
          refX="12" refY="7" markerWidth="15" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0 1 L13 7 L0 13 L3 7Z" fill={color} stroke={paper} strokeWidth="1" />
        </marker>)}
      </defs>
      <path d="M200 76 V111 M200 171 V206" stroke="#d4c29673" strokeDasharray="2 4" />
      <path d="M112 188 H288" stroke="#d4c29675" strokeDasharray="12 4 2 4" />
      {arrows.map(({ label, d, color, x, y }) =>
        <g key={label} data-action={label}>
          <g fill="none" strokeLinecap="round">
            {color !== paper && <path d={d} stroke={paper} strokeWidth="6" />}
            <path d={d} stroke={color} markerEnd={`url(#watch-tip-${color.slice(1)})`}
              {...(color === paper ? { strokeWidth: 2.8, strokeDasharray: "5 6" }
                : { strokeWidth: 4.2, className: "guandu-march", pathLength: 1 })} />
          </g>
          <text x={x} y={y} fontSize="16" fontWeight="600">{label}</text>
        </g>)}
      {camps.map(({ name, color, status, Icon }, i) =>
        <g key={name} transform={`translate(200 ${47 + i * 94})`}>
          {i === 0 && attack && <rect className="guandu-alarm" x="-75" y="-34" width="150" height="68" rx="8"
            fill="none" stroke="#ffb27a" strokeWidth="2" strokeDasharray={fallen ? "9 6" : undefined} />}
          <rect x="-68" y="-27" width="136" height="54" rx="5" fill="#142428"
            stroke={i === 0 && fallen ? "#ffb27a" : color} strokeWidth="2" />
          <path d="M-64 -23 H-32 V21 L-48 14 L-64 21Z" fill={i === 0 && fallen ? cao : color} />
          <Icon x="-60" y="-16" width="24" height="24" stroke="#fff" strokeWidth="1.7" />
          <text x="16" y="-9" fontSize="19" fontWeight="700">{name}</text>
          <text x="16" y="13" fontSize="15" fill={i === 0 && attack ? "#ffbc87" : "#e0dbca"}>{status}</text>
        </g>)}
    </svg>}
    {!showMap && <div className="guandu-watch-status"><span>{campTitles[sketch]}</span>箭头仅示行动方向</div>}
  </div>;
}

function Mark({ mark, project }: { mark: GuanduMark; project: Project }) {
  const { at, label, town, front } = mark;
  const color = mark.side ? guanduColors[mark.side] : paper;
  const { dx, dy, width, height } = guanduLabelBox(mark);
  return <g transform={`translate(${project(...guanduPlaces[at])})`} data-battle-place={at}>
    <g className="journey-sign">
      {town ? <circle r={4} fill={color} stroke="#231e15" strokeWidth={1.5} /> :
        <ellipse rx="10" ry="8" fill="#142322e6" stroke={color} strokeWidth={2} strokeDasharray="4 2" />}
      <rect x={dx - width / 2} y={dy - height / 2} width={width} height={height} rx="3"
        fill="#171e1b" stroke={color} strokeWidth={mark.side || front ? 2 : 1} />
      {front && <g transform={`translate(0 ${dy})`} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize="15" fontWeight="700">
        <path d="M-56 -14 H-37 L-34 0 L-37 14 H-56Z" fill={guanduColors.yuan} />
        <path d="M56 -14 H37 L34 0 L37 14 H56Z" fill={guanduColors.cao} />
        <text x="-46">袁</text><text x="46">曹</text>
        <path d="M-5 16 L0 25 L5 16Z" fill={paper} />
      </g>}
      <text x={dx} y={dy} textAnchor="middle" dominantBaseline="central" fontSize={front ? 16 : 13} fontWeight="700" fill={paper}>{label}</text>
    </g>
  </g>;
}

function March({ move, project, active }: { move: GuanduMove; project: Project; active: boolean }) {
  const [x, y] = project(...guanduPlaces[move.from]);
  const [u, v] = project(...guanduPlaces[move.to]);
  const length = Math.hypot(u - x, v - y);
  const cx = (u + x) / 2 - (v - y) * move.bend / length;
  const cy = (v + y) / 2 + (u - x) * move.bend / length;
  const path = `M${x} ${y} Q${cx} ${cy} ${u} ${v}`;
  const tilt = Math.atan2(v - cy, u - cx) * 180 / Math.PI;
  const color = guanduColors[move.side];
  const width = active ? 4 : 3;
  return <g data-party={move.side} data-to={move.to} opacity={active ? 1 : .92}>
    <g fill="none" strokeLinecap="round" strokeDasharray={move.letter ? "4 6" : undefined}>
      <path d={path} vectorEffect="non-scaling-stroke" stroke="#211f19" strokeWidth={width + 4} />
      <path d={path} vectorEffect="non-scaling-stroke" stroke={paper} strokeWidth={width + 1.8} />
      <path d={path} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth={width} />
    </g>
    <g transform={`translate(${u} ${v}) rotate(${tilt})`}>
      <g className="journey-sign"><path d="M-9 0 -22 -6 -19 0 -22 6Z" fill={color} stroke={paper} strokeWidth={1.2} strokeLinejoin="round" /></g>
    </g>
  </g>;
}

export default function GuanduMap({ cursor, project, revealed, layer, hideDispatch, watchStep, film }: {
  cursor: GuanduCursor; project: Project; revealed: boolean; layer: SVGGElement; hideDispatch: boolean; watchStep?: 0 | 1 | 2; film?: Film;
}) {
  const frame = layer.ownerSVGElement?.parentElement;
  const legend = frame?.querySelector(".cmd-legend");
  const { marks, moves, sketch } = guanduSituation(cursor, revealed, watchStep, film);
  return <g className="guandu-map" data-stage={cursor.index + 1} data-sealed={cursor.index < 3 && !revealed && watchStep === undefined || undefined}>
    {legend && createPortal(<MapKey cursor={cursor} moves={moves} />, legend)}
    {frame && sketch && !hideDispatch && createPortal(watchStep !== undefined
      ? <WatchCamps key={sketch} sketch={sketch} />
      : <CampSketch sketch={sketch} side={cursor.side} />, frame)}
    <path className="map-river tier-1 guandu-river-join" d={`M${project(...guanduRiverJoin[0])}L${project(...guanduRiverJoin[1])}`} />
    {moves.map(move => <March key={move.to + move.side} move={move} project={project} active={move.side === cursor.side} />)}
    {marks.map(mark => <Mark key={mark.at} mark={mark} project={project} />)}
  </g>;
}
