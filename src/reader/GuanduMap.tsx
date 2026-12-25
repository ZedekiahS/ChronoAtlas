import { createPortal } from "react-dom";
import { guanduSides, type GuanduCursor } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { commanders } from "./guandu";
import type { Film } from "./guanduFilms";
import { guanduColors, guanduLabelBox, guanduPlaces, guanduRiverJoin, guanduSituation, type GuanduMark, type GuanduMove } from "./guanduMapData";
import PaintedScene, { SceneOverMap } from "./PaintedScene";
import { guanduScene } from "./battleScenes";
import { usePlatesInView } from "./battlePlates";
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

/** The camps close up. Only the movements already reported by the current shot are drawn. */
export function WatchCamps({ sketch }: { sketch: Sketch }) {
  return <PaintedScene scene={guanduScene(sketch, true)} />;
}

function Mark({ mark, project }: { mark: GuanduMark; project: Project }) {
  const { at, label, town, front } = mark;
  const color = mark.side ? guanduColors[mark.side] : paper;
  const { dx, dy, width, height } = guanduLabelBox(mark);
  return <g transform={`translate(${project(...guanduPlaces[at])})`} data-battle-place={at}>
    <g className="journey-sign">
      {town ? <circle r={4} fill={color} stroke="#231e15" strokeWidth={1.5} /> :
        <ellipse rx="10" ry="8" fill="#142322e6" stroke={color} strokeWidth={2} strokeDasharray="4 2" />}
      <g className="battle-plate">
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

export default function GuanduMap({ cursor, project, revealed, layer, hideDispatch, watchStep, film, locate }: {
  cursor: GuanduCursor; project: Project; revealed: boolean; layer: SVGGElement; hideDispatch: boolean; watchStep?: 0 | 1 | 2; film?: Film;
  /** Counts the calls for one's place on the map, which put the picture of the camps away. */
  locate?: number;
}) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const { marks, moves, sketch } = guanduSituation(cursor, revealed, watchStep, film);
  return <g className="guandu-map" data-stage={cursor.index + 1} data-sealed={cursor.index < 3 && !revealed && watchStep === undefined || undefined}>
    {legend && createPortal(<MapKey cursor={cursor} moves={moves} />, legend)}
    {sketch && !hideDispatch && <SceneOverMap layer={layer} scene={guanduScene(sketch, watchStep !== undefined)} locate={locate} />}
    <path className="map-river tier-1 guandu-river-join" d={`M${project(...guanduRiverJoin[0])}L${project(...guanduRiverJoin[1])}`} />
    {moves.map(move => <March key={move.to + move.side} move={move} project={project} active={move.side === cursor.side} />)}
    {marks.map(mark => <Mark key={mark.at} mark={mark} project={project} />)}
  </g>;
}
