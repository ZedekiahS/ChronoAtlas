import { useId } from "react";
import jianghan from "../assets/battles/jingzhou/jianghan.jpg";
import upstream from "../assets/battles/jingzhou/upstream.jpg";
import gongan from "../assets/battles/jingzhou/gongan.jpg";
import { Blocked, Boat, FanFlood, March } from "./FanFlood";
import { fields, preview, type Field, type Lane, type Phase } from "./jingzhouTerrain";
import type { Table } from "./sandTable";

const grounds = { jianghan, upstream, gongan };
export const inks = { liu:"#854500", cao:"#a82219", sun:"#224782", grain:"#006353" };
export type Layer = "move"|"supply"|"risk";
const cream = "#fff2c6";

function Guard({x,y,present,slots=present}:{x:number;y:number;present:number;slots?:number}) {
  return <g transform={`translate(${x} ${y})`}>
    {Array.from({length:slots},(_,i) => <g key={i} transform={`translate(${i*47} 0)`}>
      <ellipse cy="3" rx="17" ry="6" fill="#281d18ad"/>
      <path d="M0 4V-54" stroke="#362216" strokeWidth="7"/>
      <path d="M0 0V-53H36L27 -37L36 -21H0" stroke={cream} strokeWidth="4"
        fill={i<present ? "#9b380e" : "#36221699"} strokeDasharray={i<present ? undefined : "7 5"}/>
      {i<present && <path d="M12 -45L20 -37L12 -29L5 -37Z" fill={cream}/>}
    </g>)}
  </g>;
}

function SymbolFor({lane}:{lane:Lane}) {
  if (lane.unit === "cart") return <g stroke="#2a231a" strokeWidth="4" strokeLinejoin="round">
    <path d="M-22 -21Q-26 -56 -13 -49L-17 -55H-2L-5 -49Q5 -51 7 -24M2 -28Q1 -53 17 -48L12 -55H26L20 -48Q35 -45 24 -23" fill="#ffda80"/>
    <path d="M-35 -34H36L30 -11H-30ZM-40 -10H48" fill={inks.grain} stroke={cream}/>
    {[-21,21].map(x=><circle key={x} cx={x} cy="-7" r="11" fill="#e2b468"/>)}
  </g>;
  if (lane.unit === "boat") return <Boat ink={inks[lane.side]} cargo={lane.side === "grain"}/>;
  return <g stroke="#452819" strokeWidth="4">
    <path d="M0 0V-18" strokeWidth="7"/>
    <rect x="-31" y="-60" width="62" height="43" fill={cream} rx="5"/>
    <path d="M-29 -56L0 -33L29 -56" fill="none"/>
    <circle cy="-34" r="8" fill="#9c2416"/>
  </g>;
}

function Warning({point,alarm=false}:{point:[number,number];alarm?:boolean}) {
  return <g transform={`translate(${point.join(" ")})`}>
    <ellipse rx="96" ry="62" fill="#2a242f70" stroke={cream} strokeWidth="5" strokeDasharray="14 9"/>
    <circle r="30" fill={alarm ? "#99260e" : "#152e32"} stroke={cream} strokeWidth="4"/>
    <text textAnchor="middle" y="17" fontSize="50" fontWeight="bold" fill={cream}>{alarm ? "!" : "?"}</text>
  </g>;
}

function River({x,y,name}:{x:number;y:number;name:string}) {
  return <span className="jz-river" style={{left:x+"%",top:y+"%"}}>{name} →</span>;
}

type Props = {
  field:Field; plan:number; condition:number; phase:Phase; layer:Layer;
  table:Table; site:number|null; select:(site:number)=>void;
};

export function JingzhouField({field,plan,condition,phase,layer,table,site,select}:Props) {
  const fog = useId();
  const {ground,sites} = fields[field];
  const {report,lanes,guard,signal,risk} = preview(field,plan,phase,condition);
  const gateOpen = field==="gate" && !plan && phase>0;
  return <div className="dj-ground shu-field jz-field">
    {ground==="flood" ? <FanFlood plan={plan} phase={phase} layer={layer} water={condition}/> :
      <svg className="dj-art" viewBox="0 0 1200 800" role="img" aria-label={report}>
        <defs>
          <radialGradient id={fog}>
            <stop stopColor="#112629" stopOpacity=".89"/>
            <stop offset=".55" stopColor="#1f3835" stopOpacity=".69"/>
            <stop offset="1" stopColor="#143239" stopOpacity="0"/>
          </radialGradient>
        </defs>
        <image href={grounds[ground]} width="1200" height="800"/>
        {field==="alliance" && <ellipse cx="150" cy="248" rx="315" ry="221" fill={`url(#${fog})`}/>}
        {(field==="arrow"||field==="chase") && <ellipse cx="461" cy="526" rx="225" ry="138" fill={`url(#${fog})`}/>}
        {field==="gate" && <>
          <ellipse cx="1030" cy="484" rx="245" ry="180" fill={`url(#${fog})`}/>
          <g transform="translate(980 535)"><WuCamp/></g>
          {!gateOpen && <>
            <path d="M609 524V503Q625 477 642 503V524Z" fill="#502410" stroke="#f9c67e" strokeWidth="4"/>
            <Blocked x={626} y={518}/>
          </>}
        </>}
        {field==="chase" && <>
          {[589,839].map(x=><g key={x} transform={`translate(${x} 187) scale(.82)`}><Boat ink={inks.liu}/></g>)}
          {condition===1 && plan===0 && <Blocked x={751} y={180}/>}
        </>}
        {guard && <>
          <Guard x={382} y={247} present={plan===1 && phase>0 ? 0 : 1} slots={1}/>
          <Guard x={758} y={229} present={plan===1 && phase>0 ? 2 : guard.front-1}/>
          <Guard x={576} y={551} present={guard.jiangling} slots={2}/>
          <Guard x={512} y={756} present={guard.gongan} slots={2}/>
        </>}
        {lanes.map(lane => {
          const cargo = lane.side==="grain";
          const relay = field==="rear" && plan===0 && phase===2;
          return <g key={lane.name} className={relay && lane.unit==="boat" ? "jz-ferry" : relay && lane.awaitingLanding===false ? "jz-arrival" : undefined}>
            <March d={lane.d} t={lane.at} grain={cargo} ink={inks[lane.side]} waiting={lane.awaitingLanding}
            opacity={layer==="supply" ? cargo ? 1 : .4 : cargo ? .77 : 1}
            icon={lane.unit!=="infantry" ? <SymbolFor lane={lane}/> : undefined}/>
          </g>;
        })}
        {layer==="risk" && <Warning point={risk}/>}
        {signal && <Warning point={signal} alarm={field!=="gate"}/>}
      </svg>}
    {ground==="jianghan" && <><River x={14} y={20} name="汉水"/><River x={15} y={77} name="长江"/></>}
    {ground==="upstream" && <River x={27} y={50} name="长江"/>}
    {ground==="gongan" && <River x={70} y={13} name="长江"/>}
    {sites.map(([x,y],i)=><button type="button" key={i} className="dj-place"
      style={{left:x+"%",top:y+"%"}} aria-pressed={site===i} onClick={()=>select(i)}>
      {table.points[i][0]}
    </button>)}
  </div>;
}

function WuCamp() {
  return <g fill={inks.sun} stroke={cream} strokeWidth="4">
    <path d="M-52 0L-22 -56L8 0ZM-8 0L22 -56L52 0Z"/>
    <path d="M22 -52V-96L66 -78L22 -67"/>
  </g>;
}
