import { useId, type CSSProperties } from "react";
import type { Table } from "./sandTable";
import { fields, preview, type Field, type Lane, type Phase } from "./shuTerrain";
import bridge from "../assets/battles/shu/bridge.jpg";
import fucheng from "../assets/battles/shu/fucheng.jpg";
import chengdu from "../assets/battles/shu/chengdu.jpg";
import jiange from "../assets/battles/shu/jiange.jpg";
import mianzhu from "../assets/battles/mianzhu/ground.webp";
import formations from "../assets/battles/mianzhu/lines.webp";

const grounds = { bridge, fucheng, chengdu, jiange, mianzhu };
export const inks = { shu:"#995405", wei:"#a82219", grain:"#006353" };
export type Layer = "move" | "supply" | "risk";

function Detachment({ side, unit }: Pick<Lane,"side"|"unit">) {
  const fill = side === "shu" ? "#ffca4c" : "#ae2316";
  if (unit === "cart") return <g stroke="#332210" strokeWidth="4" strokeLinejoin="round">
    <ellipse rx="40" ry="9" fill="#32221380" stroke="none"/>
    <path d="M-32 -30H32L26 -11H-27Z" fill="#c3813c"/>
    <path d="M-27 -30L-22 -47H16L26 -30Z" fill="#fde29b"/>
    <path d="M-12 -45V-28M7 -45V-28" stroke={inks.grain}/>
    {[-18,18].map(x=><circle key={x} cx={x} cy="-10" r="10" fill={inks.grain} stroke="#fff0cd"/>)}
  </g>;
  return <g stroke="#2d1b13" strokeWidth="3.5" strokeLinejoin="round">
    <ellipse rx={unit ? 20 : 39} ry="8" fill="#2a160a99" stroke="none"/>
    <path d="M-6 0V-88" strokeWidth="5"/>
    <path d="M-6 -87H45L37 -66L45 -45H-6Z" fill={unit === "envoy" ? "#fff2c5" : fill} stroke="#fff4c8"/>
    <text x="17" y="-55" fontSize="29" fontWeight="900" textAnchor="middle"
      stroke="none" fill={side === "shu" ? "#381d09" : "#fff5cc"}>
      {unit === "scout" ? "探" : unit === "envoy" ? "使" : side === "shu" ? "蜀" : "魏"}
    </text>
    {(unit ? [0] : [-23,21,0]).map(x => <g key={x} transform={`translate(${x} ${x ? -6 : 1})`}>
      <path d="M-7 0V-16H6V0M-9 -22H9L11 -7H-10Z" fill={fill}/>
      <circle cy="-30" r="8" fill="#fcdda4"/>
      <path d="M-10 -30Q-8 -48 9 -30Z" fill="#41403a"/>
      {!unit && <path d="M-9 -7L-14 -53L-16 -43L-11 -44Z" fill="#fff6d9"/>}
    </g>)}
  </g>;
}

function at(d: string, t: number): CSSProperties {
  return { offsetPath: 'path("' + d + '")', offsetDistance: t * 100 + "%" };
}

function Lines({ lane, phase }: { lane: Lane; phase: Phase }) {
  const { d, side, progress, turn } = lane;
  const back = phase === 2 && !!turn;
  const route = back ? turn : d;
  if (progress[2] === 0 || (phase < 2 && progress[1] === 0)) return null;
  const supply = side === "grain";
  const ink = inks[side];
  const length = back ? 1 : Math.max(...progress);
  // Trim at the intended stop. A column halted at the pass must not draw a line through it.
  const trim = length < 1 ? {pathLength:100, strokeDasharray: (length*100) + " 100"} : {};
  return <g fill="none" strokeLinejoin="round">
    <path d={route} stroke="#312416" strokeWidth="22" strokeOpacity=".55" {...trim}/>
    <path d={route} stroke="#fff5cc" strokeWidth="16" {...trim}/>
    {supply ? <path d={route} stroke={ink} strokeWidth="10" pathLength="100"
      strokeDasharray={(`${length*10} ${length*40/6} `).repeat(6) + "0 100"}/>
      : <path d={route} stroke={ink} strokeWidth="10" {...trim}/>}
    {(route.length > 86 ? [.24,.67,.92] : [.65]).map(t => <g key={t} className="dj-arrow" style={at(route,t*length)}>
      <path d="M-19 -16L23 0L-19 16L-10 0Z" fill={ink} stroke="#fff5cc" strokeWidth="3.5"/>
    </g>)}
  </g>;
}

function Opening({ field, plan, phase }: { field: Field; plan: number; phase: Phase }) {
  const center = useId();
  if (field === "wings") return <>
    {/* Keep the Shu line and the Wei centre. The two outer blocks march with their officers. */}
    <clipPath id={center}><path d="M250 180H700V655H250ZM700 355H1030V495H700Z"/></clipPath>
    <image href={formations} x="270" y="200" width="760" height="442" preserveAspectRatio="none" clipPath={`url(#${center})`}/>
    {plan === 1 && phase === 2 && <path d="M967 482V336L1125 314L1158 483Z" fill="#ffc77455" stroke="#661e0d" strokeWidth="9" strokeDasharray="12 5"/>}
  </>;
  if (field === "court") return <>
    <g transform="translate(588 110)"><Detachment side="wei"/></g>
    {plan === 3 && <path d="M432 266L736 266L768 482L407 482Z" fill="#e799131f" stroke="#ffe38c" strokeWidth="12"
      strokeDasharray="28 10"/>}
  </>;
  if (field === "pass" && plan === 1 && phase < 2) return <g transform="translate(585 445)"><Detachment side="shu"/></g>;
  if (field === "mouth" && plan === 1) return <g transform="translate(345 569)"><Detachment side="shu"/></g>;
  return null;
}

export function ShuField({ field, plan, phase, layer, variation, table, site, select }: {
  field: Field; plan: number; phase: Phase; layer: Layer; variation: number; table: Table;
  site: number | null; select: (i:number) => void;
}) {
  const fog = useId();
  const wing = useId();
  const { ground, sites } = fields[field];
  const { lanes, reports, risk:[x,y], marker:[label,left,top] } = preview(field,plan,variation);
  const danger = layer === "risk";
  const supply = layer === "supply";
  const routes = supply ? lanes : [...lanes].reverse();
  const opacity = (side: Lane["side"]) => danger || (side === "grain") === supply ? 1 : supply ? .52 : .68;
  return <div className="dj-ground yt-field shu-field">
    <svg className="dj-art" viewBox="0 0 1200 800" role="img" aria-label={reports[phase] + lanes.map(l=>l.name).join("、")}>
      <defs><radialGradient id={fog}>
        <stop stopColor="#052529" stopOpacity=".89"/><stop offset=".57" stopColor="#092d30" stopOpacity=".58"/>
        <stop offset="1" stopColor="#102726" stopOpacity="0"/>
      </radialGradient>
        {field === "wings" && <clipPath id={wing}><rect x="-46" y="-54" width="94" height="108"/></clipPath>}
      </defs>
      <image href={grounds[ground]} width="1200" height="800" preserveAspectRatio="none"/>
      <Opening field={field} plan={plan} phase={phase}/>
      {danger && <ellipse cx={x} cy={y} rx="228" ry="166" fill={`url(#${fog})`}/>}
      {routes.map(l => <g key={l.name} opacity={opacity(l.side)}><Lines lane={l} phase={phase}/></g>)}
      {routes.map(l => {
        const turn = phase === 2 && l.turn;
        return <g key={l.name + (turn || "")} className={"dj-march" + (turn ? " shu-turn" : "")}
          style={at(turn || l.d,turn ? 1 : l.progress[phase])} opacity={opacity(l.side)}>
          {field === "wings" && l.side === "wei" ?
            <image href={formations} x="-467" y="-54" width="570" height="332" preserveAspectRatio="none"
              clipPath={`url(#${wing})`}/>
            : <Detachment side={l.side} unit={l.unit}/>}
        </g>;
      })}
      {danger && <g transform={`translate(${x} ${y})`}>
        <ellipse rx="104" ry="66" stroke="#ffdc79" strokeWidth="6" strokeDasharray="18 9" fill="none"/>
        <circle r="29" fill="#872716" stroke="#fff1c2" strokeWidth="4"/>
        <text fontWeight="bold" fill="#fff1c2" fontSize="46" dominantBaseline="central" textAnchor="middle">?</text>
      </g>}
    </svg>
    {field === "wings" && <><span className="shu-officer">师纂</span><span className="shu-officer">邓忠</span></>}
    {phase === 2 && !danger && <span key={label} className="yt-marker" style={{left:left+"%",top:top+"%"}}>{label}</span>}
    {sites.map(([sx,sy],i) => <button type="button" className="dj-place" key={i}
      aria-pressed={site === i} style={{left:sx+"%",top:sy+"%"}} onClick={()=>select(i)}>
      {table.points[i][0]}{table.points[i][0] === "成都" && field !== "court" ? "方向" : ""}
    </button>)}
  </div>;
}
