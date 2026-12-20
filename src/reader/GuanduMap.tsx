import { createPortal } from "react-dom";
import { guanduSides, type GuanduCursor, type GuanduSide } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { commanders } from "./guandu";
import { guanduColors, guanduLabelBox, guanduPlaces, guanduRiverJoin, guanduSituation, type GuanduMark, type GuanduMove } from "./guanduMapData";
import "./red-cliffs-map.css";
import "./guandu-map.css";

type Project = JourneyProps["project"];
type Sketch = NonNullable<ReturnType<typeof guanduSituation>["sketch"]>;
const paper = "#fff0c3";

function MapKey({ cursor }: { cursor: GuanduCursor }) {
  return <div className="battle-key" role="group" aria-label="官渡战局图例">
    <div>{guanduSides.map(side => <span key={side} aria-current={side === cursor.side ? "true" : undefined}>
      <i style={{ background: guanduColors[side] }} />{commanders[side]}
    </span>)}</div>
    {cursor.index < 4 && <div><span className="battle-army">行军</span>
      {cursor.index === 3 && <span className="battle-envoy">书信</span>}
    </div>}
    <span className="battle-territory">虚圈示大致范围</span>
  </div>;
}

// This is a tactical inset, not georeferenced camp positions. In particular,
// the distance in 武帝纪 is from Yuan's camp, not from the Guandu marker.
function CampSketch({ sketch, side }: { sketch: Sketch; side: GuanduSide }) {
  const { cao, yuan } = guanduColors;
  const { status, messenger, raid, relief } = sketch;
  return <g className="guandu-sketch" textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={600}>
    <path d="M10 0 H27" stroke={paper} strokeWidth={1.6} />
    <g transform="translate(26 0)">
      <rect x="0" y="-83" width="174" height="170" rx="6" fill="#112323" fillOpacity=".95" stroke="#dbc599" />
      <text x="87" y="-68" fontSize={12} fill={paper}>近营示意 · 不按比例</text>
      <path d="M10 -55 H164" stroke="#bfad8666" />
      <defs>
        {[cao, yuan, paper].map(color => <marker key={color} id={"guandu-tip-" + color.slice(1)}
          refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0 0 L8 4 L0 8 L2 4Z" fill={color} />
        </marker>)}
      </defs>
      <text x="87" y="-36" fill={raid || status === "乌巢告急" ? "#ffb78e" : paper}>{status}</text>
      {[{ key: "yuan", y: 10, name: "袁营" }, { key: "cao", y: 59, name: "曹营" }].map(camp =>
        <g key={camp.key} transform={`translate(87 ${camp.y})`}>
          <rect x="-22" y="-12" width="44" height="24" rx="3" fill={side === camp.key ? "#324748" : "none"}
            stroke={camp.key === "yuan" ? yuan : cao} strokeWidth={side === camp.key ? 2 : 1} />
          <text fill={camp.key === "yuan" ? yuan : cao}>{camp.name}</text>
        </g>)}
      {!messenger && !relief && <path d="M65 35 H109" stroke="#eadcb888" strokeDasharray="4 3" />}
      {messenger && <g fill={paper}>
        <path d="M111 10 Q160 35 111 59" fill="none" stroke={paper} strokeWidth={1.8}
          strokeDasharray="4 3" markerEnd={`url(#guandu-tip-${paper.slice(1)})`} />
        <text x="153" y="35" fontSize={12}>许攸</text>
      </g>}
      {raid && <g fill={cao}>
        <path d="M64 59 Q10 11 56 -36" fill="none" stroke={cao} strokeWidth={2.8}
          markerEnd={`url(#guandu-tip-${cao.slice(1)})`} />
        <text x="17" y="11">夜袭</text>
      </g>}
      {relief && <g fill={yuan}>
        <path d="M111 7 Q146 -13 118 -36" fill="none" stroke={yuan} strokeWidth={1.7}
          markerEnd={`url(#guandu-tip-${yuan.slice(1)})`} />
        <text x="152" y="-14">轻骑</text>
        <path d="M111 13 Q152 35 111 59" fill="none" stroke={yuan} strokeWidth={3.6}
          markerEnd={`url(#guandu-tip-${yuan.slice(1)})`} />
        <text x="152" y="35">重兵</text>
      </g>}
    </g>
  </g>;
}

function Mark({ mark, project, sketch, side }: {
  mark: GuanduMark; project: Project; sketch: Sketch | null; side: GuanduSide;
}) {
  const { at, label, town } = mark;
  const color = mark.side ? guanduColors[mark.side] : paper;
  const { dx, dy, width } = guanduLabelBox(mark);
  return <g transform={`translate(${project(...guanduPlaces[at])})`} data-battle-place={at}>
    <g className="journey-sign">
      {town ? <circle r={4} fill={color} stroke="#231e15" strokeWidth={1.5} /> :
        <ellipse rx="10" ry="8" fill="#162624bb" stroke={color} strokeWidth={1.6} strokeDasharray="4 2" />}
      <rect x={dx - width / 2} y={dy - 12} width={width} height="24" rx="3" fill="#171e1b" stroke={color} />
      <text x={dx} y={dy} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill={color}>{label}</text>
      {sketch && <CampSketch sketch={sketch} side={side} />}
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
  const width = active ? 4 : 2.7;
  return <g data-party={move.side} data-to={move.to} opacity={active ? 1 : .85}>
    <g fill="none" strokeLinecap="round" strokeDasharray={move.letter ? "4 6" : undefined}>
      <path d={path} vectorEffect="non-scaling-stroke" stroke="#211f19" strokeWidth={width + 3} />
      <path d={path} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth={width} />
    </g>
    <g transform={`translate(${u} ${v}) rotate(${tilt})`}>
      <g className="journey-sign"><path d="M-9 0 -20 -5 -18 0 -20 5Z" fill={color} stroke="#211f19" strokeLinejoin="round" /></g>
    </g>
  </g>;
}

export default function GuanduMap({ cursor, project, revealed, layer, hideDispatch }: {
  cursor: GuanduCursor; project: Project; revealed: boolean; layer: SVGGElement; hideDispatch: boolean;
}) {
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const { marks, moves, sketch } = guanduSituation(cursor, revealed);
  return <g className="guandu-map" data-stage={cursor.index + 1}>
    {legend && createPortal(<MapKey cursor={cursor} />, legend)}
    <path className="map-river tier-1 guandu-river-join" d={`M${project(...guanduRiverJoin[0])}L${project(...guanduRiverJoin[1])}`} />
    {moves.map(move => <March key={move.to + move.side} move={move} project={project} active={move.side === cursor.side} />)}
    {marks.map(mark => <Mark key={mark.at} mark={mark} project={project} sketch={hideDispatch ? null : sketch} side={cursor.side} />)}
  </g>;
}
