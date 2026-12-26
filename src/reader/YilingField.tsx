import type { CSSProperties } from "react";
import { fields, isSupport, tents, type Field, type Lane, type Phase, type Plan } from "./yilingTerrain";
import type { Table } from "./sandTable";
import gorge from "../assets/battles/yiling/gorge.jpg";
import ferry from "../assets/battles/yiling/ferry.jpg";
import bank from "../assets/battles/yiling/bank.jpg";

const ground = { gorge, ferry, camps: bank, assault: bank };
export const inks = ["#ad3216", "#174e8b"];
export const supplyInk = "#006056";
const shu = "#bb3b16", wu = "#1c546c";

function Flag({ color }: { color: string }) {
  return <>
    <path d="M0 0V-104" stroke="#342418" strokeWidth="6"/>
    <path d="M-2 -101Q20 -110 59 -90L43 -76L59 -56Q25 -70 -2 -58Z" fill={color} stroke="#fff0b8" strokeWidth="3.5"/>
  </>;
}

function Camp({ x, y, color = shu }: { x: number; y: number; color?: string }) {
  return <g transform={`translate(${x} ${y})`} stroke="#352517" strokeWidth="4" strokeLinejoin="round">
    <ellipse rx="84" ry="22" fill="#372816" opacity=".35"/>
    <g transform="translate(-23 -6)"><Flag color={color}/></g>
    {[[0,-25],[-38,5],[25,9]].map(([dx,dy]) => <g key={dx} transform={`translate(${dx} ${dy})`}>
      <path d="M-34 0L-8 -45L19 -43L43 -2L15 6Z" fill="#fff0bd"/>
      <path d="M-8 -45L15 6L43 -2L19 -43Z" fill="#b17a46"/>
      <path d="M-22 0L-9 -28L3 2" fill={color}/>
    </g>)}
    <path d="M-76 -5L-53 18L48 24L78 2" stroke="#52311a" strokeWidth="13" fill="none"/>
    <path d="M-76 -5L-53 18L48 24L78 2" stroke="#e7ad6d" strokeWidth="11" strokeDasharray="6 5" fill="none"/>
  </g>;
}

function Siege() {
  return <g transform="translate(1080 774)" stroke="#322618" strokeLinejoin="round" strokeWidth="5">
    <ellipse rx="196" ry="98" fill="#76280e" fillOpacity=".2" stroke={shu} strokeWidth="14" strokeDasharray="60 20"/>
    <ellipse rx="196" ry="98" fill="none" stroke="#ffe4aa" strokeWidth="3" strokeDasharray="60 20"/>
    {[-1,1].map(i => <g key={i} transform={`translate(${i * 190} 6) scale(.82)`}><Flag color={shu}/></g>)}
    <path d="M-95 -20L-36 -48H95V15L45 49H-95Z" fill="#988667"/>
    <path d="M-95 -20L45 -18V49H-95Z" fill="#e4c089"/>
    <path d="M-95 -20H46L96 -50" fill="none" stroke="#352719" strokeWidth="15" strokeDasharray="12 7"/>
    <path d="M-44 49V26A19 19 0 0 1 -6 26V49" fill="#372719"/>
    <g transform="translate(-27 -35)"><Flag color={wu}/></g>
    <path d="M-56 -15V-51H7V-15Z" fill="#eac58a"/>
    <path d="M-84 -46L-44 -72H-5L35 -46Z" fill={wu}/>
  </g>;
}

function Boat({ cargo, color }: { cargo: boolean; color: string }) {
  return <g strokeLinejoin="round" strokeWidth="4" stroke="#352416">
    <path d="M-100 -1Q-55 28 73 -4M-75 24Q-9 33 48 13" stroke="#ebfff5" strokeOpacity=".8" fill="none" strokeLinecap="round"/>
    {cargo ? <g fill="#ffc576">
      <path d="M-40 -7L-36 -41H29L40 -8Z"/><path d="M-15 -6V-51H10V-6Z"/>
      <path d="M-38 -28H30M-26 -39L-23 -8M22 -40L27 -10" fill="none" stroke="#89572e"/>
    </g> : <>
      <path d="M-22 -20V-91L27 -51" fill="none"/>
      <path d="M-23 -83Q32 -74 33 -31L-23 -25Z" fill="#ffe1a4"/>
      <path d="M-22 -68L9 -62M-22 -51L23 -49M-22 -38L29 -40" stroke="#805734" strokeWidth="3"/>
      <path d="M-23 -97L-65 -82L-23 -68Z" fill={color}/>
    </>}
    <path d="M-68 -27Q-21 -12 43 -24L73 -42Q58 -7 30 4H-45Z" fill="#904720"/>
    <path d="M-62 -20Q-8 0 58 -24" fill="none" stroke="#ffdfa5" strokeWidth="4"/>
    <path d="M-50 -8H40" stroke={color} strokeWidth="11"/>
  </g>;
}

function FileOfMen({ cargo, color }: { cargo: boolean; color: string }) {
  return <g stroke="#271f15" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    {[[0,-20],[-29,8],[24,15]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <ellipse rx="21" ry="6" fill="#332714" opacity=".48"/>
      <path d="M-10 0L-5 -20H4L11 0" fill="none" strokeWidth="7"/>
      <path d="M-11 -35Q0 -41 11 -35L17 -12H-14Z" fill={color}/>
      <path d="M-10 -22H13" stroke="#ffdf94"/>
      <circle cy="-44" r="10" fill="#ffcb83"/>
      <path d="M-12 -46Q-6 -66 10 -50L13 -45Z" fill="#574f39"/>
      {cargo ? <path d="M-22 -20L-23 -42L-6 -45L-1 -21Z M-18 -40L-12 -22" fill="#ffbc5b"/>
        : <path d="M14 0L24 -80L27 -65L18 -67L24 -80" fill="#fff4c6"/>}
    </g>)}
  </g>;
}

function Stretcher() {
  return <g stroke="#362516" strokeWidth="5" strokeLinecap="round">
    <path d="M-64 -17H64M-64 -33H64" />
    <rect x="-35" y="-43" width="70" height="32" rx="11" fill="#ffebb4"/>
    <path d="M-16 -39V-15M15 -39V-15" stroke="#86683c"/>
    {[-47,47].map(x => <g key={x} transform={`translate(${x} 0)`}>
      <path d="M-9 0L-5 -16H4L11 0M-11 -34H11L14 -12H-14Z" fill={supplyInk}/>
      <circle cy="-44" r="10" fill="#ffcd8b"/>
    </g>)}
  </g>;
}

function onPath(path: string, fraction: number): CSSProperties {
  return { offsetPath: 'path("' + path + '")', offsetDistance: (fraction * 100) + "%" };
}

function Line({ lane, color, reverse }: { lane: Lane; color: string; reverse: boolean }) {
  const { path, unit } = lane;
  return <g fill="none" strokeLinejoin="round">
    <path d={path} stroke="#2a1d10" strokeWidth="25" strokeOpacity=".56"/>
    <path d={path} stroke="#fff0c9" strokeWidth="18"/>
    <path d={path} stroke={color} strokeWidth="11" strokeDasharray={isSupport(unit) ? "20 14" : undefined}/>
    {(path.length > 60 ? [.33,.75] : [.52]).map(t => <g key={t} className="dj-arrow" style={onPath(path,t)}>
      <path d="M-22 -20L29 0L-22 20L-10 0Z" fill={color} stroke="#ffedbe" strokeWidth="4"
        transform={reverse ? "rotate(180)" : undefined}/>
    </g>)}
  </g>;
}

export type Layer = "move" | "supply" | "risk";

export function YilingField({ field, table, plan, phase, layer, site, select }: {
  field: Field; table: Table; plan: Plan; phase: Phase; layer: Layer; site: number | null; select: (i: number) => void;
}) {
  const { places, schemes } = fields[field];
  const { lanes, reports, risk: [x,y], callout: [label,left,top] } = schemes[plan];
  const danger = layer === "risk";
  const support = layer === "supply";
  const fog = "yt-fog-" + plan;
  const mark = (lane: Lane) => isSupport(lane.unit) ? supplyInk : inks[plan];
  const opacity = (lane: Lane) => support !== isSupport(lane.unit) && !danger ? (support ? .27 : .58) : 1;
  const replay = field === "assault" && phase === 2 && plan === 0;
  // Draw the selected layer last where porters and infantry share a path.
  const routes = support ? lanes : [...lanes].reverse();
  function piece(lane: Lane) {
    const { unit, at, path, name } = lane;
    const crossing = field === "ferry" && plan === 0 && phase === 2 && unit === "foot";
    const style = { ...onPath(path,at[phase]), "--yt-start": at[0] * 100 + "%" };
    return <g key={name + replay} className={"dj-march" + (replay ? " yt-replay" : "")}
      style={style} opacity={support && !isSupport(unit) ? .48 : 1}>
      {unit === "fleet" || unit === "barge"
        ? <g transform={field === "ferry" || (phase === 2 && unit === "fleet") ? "scale(-1 1)" : undefined}>
            <Boat cargo={unit === "barge"} color={mark(lane)}/>
          </g>
        : unit === "evac" ? <Stretcher/> : <>
          {crossing && <g className="yt-cross" transform="scale(-.88 .88)"><Boat cargo={false} color={wu}/></g>}
          <g className={crossing ? "yt-land" : undefined}>
            <FileOfMen cargo={unit === "porter"} color={unit === "porter" ? supplyInk : field === "gorge" || field === "camps" ? shu : wu}/>
          </g>
        </>}
    </g>;
  }
  return <div className="dj-ground yt-field">
    <svg className="dj-art" viewBox="0 0 1536 1024" role="img" aria-label={reports[phase] + lanes.map(l => l.name + "，" + l.status[phase]).join("。")}>
      <defs><radialGradient id={fog}>
        <stop stopColor="#102726" stopOpacity=".93"/><stop offset=".62" stopColor="#102726" stopOpacity=".61"/>
        <stop offset="1" stopColor="#102726" stopOpacity="0"/>
      </radialGradient></defs>
      <image href={ground[field]} width="1536" height="1024"/>
      {field === "gorge" && <>
        <Camp x={217} y={800}/>
        <path d="M754 549Q851 505 972 549M783 615Q888 665 977 604" stroke="#ffe4a5" strokeWidth="7" fill="none" strokeDasharray="14 10"/>
        {[1190,1310,1420].map(px => <path key={px} transform={`translate(${px} ${640 - (px-1190) * .16}) rotate(-10)`}
          d="M-36 -3H34L15 -16" stroke="#d3ffef" strokeWidth="6" strokeLinecap="round" fill="none"/>)}
      </>}
      {field === "ferry" && <>
        <Camp x={589} y={211} color={wu}/><Camp x={221} y={590}/>
        <Siege/>
        {(plan === 1 || phase === 0) && <g transform="translate(639 506) scale(.76)"><Boat cargo={false} color={wu}/></g>}
      </>}
      {(field === "camps" || field === "assault") && <>
        {tents.map(([tx,ty]) => <Camp key={tx} x={tx} y={ty}/>)}
        {field === "assault" && <Camp x={1373} y={600} color={wu}/>}
      </>}
      {danger && <ellipse cx={x} cy={y} rx="305" ry="227" fill={`url(#${fog})`}/>}
      {routes.map(l => <g key={l.name} opacity={opacity(l)}>
        <Line lane={l} color={mark(l)} reverse={l.at[2] < l.at[1] && (l.unit === "porter" || phase === 2)}/>
      </g>)}
      {lanes.map(piece)}
      {danger && <g transform={`translate(${x} ${y})`}>
        <ellipse rx="136" ry="84" stroke="#ffdc79" strokeWidth="8" strokeDasharray="22 10" fill="none"/>
        <circle cy="-87" r="37" fill="#86290f" stroke="#ffefba" strokeWidth="5"/>
        <text y="-86" fill="#ffefba" fontSize="55" fontWeight="bold" dominantBaseline="central" textAnchor="middle">?</text>
      </g>}
    </svg>
    {phase === 2 && !danger && <span className="yt-marker" style={{left:left+"%",top:top+"%"}}>{label}</span>}
    {places.map(([left,top],i) => <button type="button" key={i} className="dj-place" style={{left:left+"%", top:top+"%"}}
      aria-pressed={site === i} onClick={() => select(i)}>{field === "assault" && i === 1 ? "正面营门" : table.points[i][0]}</button>)}
  </div>;
}
