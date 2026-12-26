import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftRight, Check, Droplet, Minus, Plus, RotateCcw, Wheat } from "lucide-react";
import { locations, qishanScene, type Mark } from "./qishanMapData";
import { fieldAt, type Movement } from "./qishanTactics";
import { plansAt } from "./qishanPlans";
import { officers } from "./qishan";
import type { QishanSide } from "./qishanTypes";
import JietingTerrain from "./JietingTerrain";
import QishanCloseup from "./QishanCloseup";
import { closeAt, closeTitles } from "./qishanClose";
import rivers from "../../data/map-layers/china-rivers.v1.json";
import relief from "../assets/terrain/qishan-hillshade.webp";
import reliefInfo from "../assets/terrain/qishan-hillshade.json";
import "./qishan-map.css";

export { qishanFrame } from "./qishanMapData";
type Props = {
  layer: SVGGElement; index: number; step: number; seat: QishanSide;
  revealed: boolean; reviewing: boolean; focus: string; overview: boolean;
  places: string[]; selected: string; onSelect: (id: string) => void;
  plan: number; probe: boolean; change: (i: number) => void; test: () => void;
  stores: boolean; toggleStores: () => void;
  toggle?: () => void; locate: number;
};

const watercourses = rivers.rivers.filter(r => ["han", "wei", "jialing", "jing"].includes(r.id));
const at = ([x, y]: number[]) => ({ left: x + "%", top: y + "%" });
const colors = { shu: "#ffce58", wei: "#b63222", supply: "#00648b", feint: "#ffce58", risk: "#a12c1a", message: "#284337" };

// Corners are illustrative. Endpoints remain registered to the terrain grid.
function Trail({ line: { via, kind }, width, height }: { line: Movement; width: number; height: number }) {
  const paper = kind === "shu" || kind === "feint" ? "#243b35" : "#fff5d8";
  const bold = kind === "shu" || kind === "wei";
  const pts = via.map(([x, y]) => [x * width / 100, y * height / 100]);
  const last = pts.at(-1)!;
  let d = "M" + pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const [x,y] = pts[i], [u,v] = pts[i + 1];
    d += " Q" + pts[i] + " " + (x + u) / 2 + " " + (y + v) / 2;
  }
  d += " L" + last;
  const prev = pts.at(-2)!;
  const angle = Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180 / Math.PI;
  return <g data-stroke={kind} fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke={paper} strokeWidth={bold ? 8 : 5.5} opacity=".92" />
    <path className="qs-ink" d={d} stroke={colors[kind]} strokeWidth={bold ? 4.7 : 3.1}
      strokeDasharray={bold ? undefined : kind === "supply" ? "3 5" : "8 6"} />
    {kind !== "risk" && <path transform={"translate(" + last + ") rotate(" + angle + ")"}
      d="M1 0L-14 -7 -11 0 -14 7Z" stroke={paper} fill={colors[kind]} strokeWidth="1.65" />}
  </g>;
}

function Plaque({ mark, active, select }: { mark: Mark; active: boolean; select?: () => void }) {
  const { at: id, label, district } = mark;
  const name = id === "jieting" ? "街亭约址" : label.replace(/ · (主力|疑军)$/, "");
  const content = <>
    <svg viewBox="0 0 24 22" width="24" height="22" aria-hidden="true">
      {district ? <><circle cx="12" cy="11" r="8" /><circle cx="12" cy="11" r="3" /></>
        : id === "jigu" || id === "jieting" ? <path d="M6 21V1L22 5 6 11M2 21H13" />
        : <path d="M2 18V6H6V10H10V5H14V10H18V6H22V18H15V15A3 3 0 0 0 9 15V18Z" />}
    </svg>
    <span>{name}</span>
  </>;
  return select ? <button type="button" aria-pressed={active} onClick={select}>{content}</button> : <div>{content}</div>;
}

function Strategic({ index, seat, revealed, reviewing, plan, probe, places, selected, onSelect, focus, locate, step, overview,
  stores }: Props) {
  const { marks } = qishanScene(index, step, seat, revealed, reviewing, focus, overview);
  const { position, moves, notes } = fieldAt(index, seat, plan, probe, stores, revealed, reviewing);
  const [west, south, east, north] = reliefInfo.bbox;
  const [x, y] = position([west, north]), [right, bottom] = position([east, south]);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{x: number; y: number} | null>(null);
  const [size, measure] = useState([0, 0]);
  const [scale, zoom] = useState(1);
  const width = size[0] * scale, height = size[1] * scale;
  const pixel = ([u,v]: number[]) => [u * width / 100, v * height / 100];
  const [left, top] = pixel([x,y]);
  const anchor = marks.find(m => m.at === (focus || selected))?.at;
  const [cx,cy] = anchor ? position(locations[anchor]) : [50, 50];
  useLayoutEffect(() => {
    const el = stage.current!;
    const observer = new ResizeObserver(() => measure([el.clientWidth, el.clientHeight]));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => { zoom(focus ? 1.6 : 1); }, [focus, locate, index, seat, revealed]);
  useLayoutEffect(() => {
    const el = stage.current!;
    el.scrollLeft = width * cx / 100 - size[0] / 2;
    el.scrollTop = height * cy / 100 - size[1] / 2;
  }, [width, height, cx, cy, size, locate]);

  function pan(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || scale === 1 || e.button || (e.target as Element).closest("button")) return;
    const el = e.currentTarget;
    drag.current = { x: e.clientX + el.scrollLeft, y: e.clientY + el.scrollTop };
    el.setPointerCapture(e.pointerId);
  }
  const kinds = new Set(moves.map(m => m.kind));
  return <>
    <div className="qs-window">
      <div className="qs-scroll" data-zoom={scale > 1 || undefined} ref={stage} onPointerDown={pan}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={e => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          e.currentTarget.scrollLeft = drag.current.x - e.clientX;
          e.currentTarget.scrollTop = drag.current.y - e.clientY;
        }}>
        <div className="qs-chart" style={{ width, height }}>
          <svg width={width} height={height} overflow="hidden" aria-hidden="true">
            <image href={relief} x={left} y={top} width={(right - x) * width / 100} height={(bottom - y) * height / 100} preserveAspectRatio="none" />
            <g stroke="#5093a7" strokeWidth={scale * 1.65} fill="none" opacity=".86">
              {watercourses.map(r => <path key={r.id} d={r.lines.map(l => "M" + l.map(p => pixel(position(p))).join("L")).join(" ")} />)}
            </g>
            {notes.filter(n => n.kind === "fog").map(n => <g key={n.text}>
              <defs><radialGradient id="qs-fog"><stop stopColor="#2c3d42" stopOpacity=".72" />
                <stop offset=".52" stopColor="#354852" stopOpacity=".46" /><stop offset="1" stopColor="#48565d" stopOpacity="0" />
              </radialGradient></defs>
              <ellipse cx={pixel(n.at)[0]} cy={pixel(n.at)[1]} rx={width * .22} ry={height * .245} fill="url(#qs-fog)" />
            </g>)}
            <g key={[index, seat, plan, probe, revealed, stores].join("-")}>
              {moves.map((m,i) => <Trail key={i} line={m} width={width} height={height} />)}
            </g>
          </svg>
          {notes.map(n => <span key={n.text} className={"qs-note qs-" + n.kind} style={at(n.at)}>{n.text}</span>)}
          {marks.map(m => <div key={m.at} data-battle-place={m.at} className="qs-place" data-army={m.party}
            style={at(position(locations[m.at]))}>
            <Plaque mark={m} active={m.at === anchor} select={places.includes(m.at) ? () => onSelect(m.at) : undefined} />
          </div>)}
        </div>
      </div>
      <div className="qs-compass" aria-label="上北下南">北</div>
      <div className="qs-zoom">
        <button type="button" aria-label="放大沙盘" disabled={scale >= 2.2} onClick={() => zoom(scale === 1 ? 1.6 : 2.2)}><Plus /></button>
        <button type="button" aria-label="缩小沙盘" disabled={scale === 1} onClick={() => zoom(scale === 1.6 ? 1 : 1.6)}><Minus /></button>
      </div>
    </div>
    <div className="qs-legend">
      {kinds.has("shu") && <span><i />蜀军</span>}
      {kinds.has("wei") && <span><i className="qs-wei" />魏军</span>}
      {kinds.has("feint") && <span><i className="qs-feint" />声称</span>}
      {kinds.has("supply") && <span><i className="qs-supply" />军需</span>}
      {kinds.has("message") && <span><i className="qs-message" />{reviewing ? "出师" : index === 5 ? "追责" : "协同"}</span>}
      {kinds.has("risk") && <span><i className="qs-risk" />假设</span>}
      {marks.some(m => m.district) && <span>◎ {index === 1 ? "吏民响应" : "三郡复归魏"}</span>}
      <span className="qs-scale">低<i />高</span>
    </div>
  </>;
}

export default function QishanMap(props: Props) {
  const { index, step, seat, revealed, reviewing, focus, layer, overview, selected, onSelect, plan, probe, change, test, toggle } = props;
  const { stores, toggleStores } = props;
  const frame = layer.ownerSVGElement?.parentElement;
  const { caption, detail } = qishanScene(index, step, seat, revealed, reviewing, focus, overview);
  const local = !overview && !detail ? closeAt(index, seat, plan, probe, stores, revealed) : null;
  const choices = plansAt(index, seat);
  const choice = choices[plan];
  if (!frame) return null;
  return createPortal(<section className="qs-map" data-campaign="qishan" data-stage={index + 1}
    aria-label="第一次北伐军事沙盘" data-seat={seat} data-layer={revealed ? "record" : probe ? "trial" : stores ? "supply" : "plan"}>
    <div className="qs-header">
      <b>{reviewing ? "全役复盘" : revealed ? "史料记载" : officers[seat].name}<small>{revealed ? "方位示意" : "预演 · 情境推想"}</small></b>
      {!revealed && <button type="button" aria-pressed={stores} onClick={toggleStores}>
        {detail ? <Droplet /> : <Wheat />}{stores ? "看兵势" : detail ? "看水路" : "看军需"}</button>}
      {toggle && <button type="button" onClick={toggle}><ArrowLeftRight />{overview ? closeTitles[index] : "战略全图"}</button>}
    </div>
    <div className="qs-body">
      {detail ? <JietingTerrain detail={detail} side={seat} focus={selected} onFocus={onSelect} plan={plan} probe={probe} preview={!revealed} />
        : local ? <QishanCloseup view={local} index={index} focus={selected} select={onSelect} />
        : <Strategic {...props} />}
    </div>
    {revealed ? <div className="qs-caption">{local?.result ?? caption}</div> :
      <div className="qs-orders">
        <div role="group" aria-label="沙盘预演方案">
          {choices.map((p,i) => <button type="button" key={p.name} aria-pressed={plan === i} onClick={() => change(i)}>
            {plan === i && <Check />}{p.name}</button>)}
          <button type="button" className="qs-probe" aria-pressed={probe} onClick={test}>
            {probe ? <><RotateCcw />撤回假设</> : choice.test + "？"}</button>
        </div>
        <p aria-live="polite"><b>{probe ? "试探" : stores ? "军需" : "意图"}</b>{probe ? choice.risk : stores ? choice.supply : choice.aim}</p>
      </div>}
  </section>, frame);
}
