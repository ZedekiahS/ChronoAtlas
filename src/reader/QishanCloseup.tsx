import type { Track, closeAt } from "./qishanClose";
import { closeTitles } from "./qishanClose";
import { names } from "./qishanGround";
import { Mist, MistInk, Rank, Standard } from "./JietingTerrain";
import QinlingLandscape from "./QinlingLandscape";
import LongyouLandscape from "./LongyouLandscape";
import VanguardLandscape from "./VanguardLandscape";
import RetreatLandscape from "./RetreatLandscape";
import "./qishan-close.css";

type View = ReturnType<typeof closeAt>;
const at = (x: number, y: number) => ({left: x / 720 * 100 + "%", top: y / 320 * 100 + "%"});
const tracks: Record<Track, [string, string, string, string?]> = {
  shu: ["蜀军", "var(--jt-shu)", "var(--jt-deep)"],
  wei: ["魏军", "var(--jt-wei)", "var(--jt-route)"],
  grain: ["军需", "var(--jt-water)", "var(--jt-route)", "10 6"],
  order: ["协同", "var(--jt-ink)", "var(--jt-paper)", "6 5"],
  feint: ["声称", "var(--jt-shu)", "var(--jt-deep)", "9 7"],
  threat: ["假设", "var(--jt-wei)", "var(--jt-route)", "9 7"],
};

function Baggage() {
  return <g fill="var(--jt-stone)">
    <path d="M-13 -10 Q-19 -18 -12 -24 L-14 -28 H-5 L-7 -24 Q1 -17 -3 -10Z" />
    <path d="M1 -9 Q-4 -16 4 -22 L2 -26 H11 L9 -22 Q18 -15 13 -9Z" />
    <path d="M-14 -23H-6M3 -21H10" />
  </g>;
}

function Symbols({ piece: [kind,x,y] }: { piece: View["pieces"][number] }) {
  if (kind === "shu" || kind === "wei" || kind === "camp") {
    return <Standard army={kind === "wei" ? "wei" : "shu"} x={x} y={y} camp={kind === "camp"} />;
  }
  if (kind === "column" || kind === "escort") return <Rank army={kind === "column" ? "shu" : "wei"} x={x} y={y} />;
  return <g transform={`translate(${x} ${y})`} stroke="var(--jt-deep)" strokeWidth="2" strokeLinejoin="round" fill="var(--jt-route)">
    <g className="jt-symbol">
      <ellipse rx="21" ry="4" fill="var(--jt-deep)" opacity=".32" />
      {kind === "grain" && <>
        <Baggage />
        <path d="M-19 -17H15L12 -7H-16ZM12 -8L26 -12" fill="#a8763a" />
        <circle cx="-7" cy="-5" r="7" />
        <path d="M-12 -5H-2M-7 -10V0" />
      </>}
      {kind === "sacks" && <g transform="translate(0 9)"><Baggage /></g>}
      {kind === "dispatch" && <g transform="rotate(-18)">
        <rect x="-15" y="-18" width="30" height="24" rx="2" />
        <path d="M-14 -16L0 -4L14 -16M-14 3L-4 -7M14 3L4 -7" fill="none" />
        <circle cy="-5" r="4" fill="var(--jt-wei)" />
      </g>}
      {kind === "family" && [-14,0,14].map((dx,i) =>
        <g key={dx} transform={`translate(${dx} 0) scale(${i === 1 ? .7 : 1})`}>
          <path d="M-4 0L-2 -11H3L5 0M-6 -6L-3 -20H3L7 -6Z" fill={i ? "var(--jt-stone)" : "var(--jt-route)"} />
          <circle cy="-23" r="4" /><path d="M-6 -24L0 -30L6 -24Z" fill="var(--jt-deep)" />
        </g>)}
      {kind === "block" && <g stroke="var(--jt-wei)" strokeWidth="4">
        <circle r="14" /><path d="M-7 -7L7 7M7 -7L-7 7" />
      </g>}
    </g>
  </g>;
}

type Props = { view: View; index: number; focus: string; select: (id: string) => void };

export default function QishanCloseup({ view, index, focus, select }: Props) {
  const { pins, routes, pieces, notes, mist, risk } = view;
  const Landscape = [QinlingLandscape, LongyouLandscape, VanguardLandscape, null, null, RetreatLandscape][index]!;
  const kinds = [...new Set(routes.map(([kind]) => kind))];
  const label = [...notes, ...mist ? [mist] : [], ...risk ? [risk] : []].map(n => n[0]).join("，");
  return <section className="jt-terrain qc-scene" aria-label={closeTitles[index]}>
    <div className="jt-field">
      <svg viewBox="0 0 720 320" preserveAspectRatio="none" role="img" aria-label={label + "。地势、道路与阵位示意。"}>
        <defs>
          <MistInk />
          {kinds.map(k => <marker key={k} id={"qc-" + k} markerWidth="22" markerHeight="22" orient="auto"
            refX="18" refY="11" markerUnits="userSpaceOnUse">
            <path d="M2 2L20 11 2 20 6 11Z" stroke={tracks[k][2]} strokeWidth="2" fill={tracks[k][1]} />
          </marker>)}
        </defs>
        <Landscape />
        {mist && <Mist x={mist[1]} y={mist[2]} radius={128} />}
        {routes.map(([kind,d], i) => <g key={d + kind + i} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} stroke={tracks[kind][2]} strokeWidth="8.5" />
          <path className={"qc-" + kind} d={d} stroke={tracks[kind][1]} strokeWidth="5"
            strokeDasharray={tracks[kind][3]} markerEnd={"url(#qc-" + kind + ")"} />
        </g>)}
        {pins.map(([id,x,y,lx,ly]) => <g key={id} fill="none">
          <line x1={lx} y1={ly} x2={x} y2={y} stroke="var(--jt-deep)" strokeWidth="1.6" />
          {focus === id && <ellipse className="jt-focus" cx={x} cy={y} rx="48" ry="24"
            stroke="var(--jt-route)" strokeDasharray="8 5" strokeWidth="3" />}
        </g>)}
        {pieces.map((piece,i) => <Symbols key={i} piece={piece} />)}
      </svg>
      {notes.map(([text,x,y]) => <span className="jt-action" style={at(x,y)} key={text}>{text}</span>)}
      {mist && <span className="jt-fog" style={at(mist[1],mist[2])}>{mist[0]}</span>}
      {risk && <span className="jt-hazard" style={at(risk[1],risk[2])}>{risk[0]}</span>}
      {pins.map(([id,,,x,y]) => <button type="button" key={id} style={at(x,y)}
        aria-pressed={focus === id} onClick={() => select(id)}>{id === "jieting" ? "街亭约址" : names[id]}</button>)}
    </div>
    <div className="jt-key">
      {kinds.map(k => <span className="qc-line" key={k}>
        <i style={{borderColor: tracks[k][1], borderStyle: tracks[k][3] ? "dashed" : "solid", background: tracks[k][2]}} />
        {tracks[k][0]}
      </span>)}
      {!kinds.length && <span>三郡吏民响应</span>}
      <span className="jt-scale">地势与阵位示意</span>
    </div>
  </section>;
}
