import { useId } from "react";
import ground from "../assets/battles/flood/ground.webp";
import ships from "../assets/battles/flood/ships.webp";
import { floodMoves, floodReport, type FloodPhase } from "./fanWater";

const troops = "#a82219";
const stores = "#006353";
const pale = "#ffedc1";

export function Blocked({x,y}:{x:number; y:number}) {
  return <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round">
    <path d="M-13 -13L13 13M-13 13L13 -13" stroke={pale} strokeWidth="18"/>
    <path d="M-13 -13L13 13M-13 13L13 -13" stroke="#9b331c" strokeWidth="10"/>
  </g>;
}

function Tide({ water }: {water:number}) {
  const id = useId();
  const low = water === 0, high = water === 2;
  const shore = [
    "M0 169Q135 146 251 183T452 149Q646 130 782 159L822 182Q868 202 900 189L956 163Q1100 200 1200 173",
    "M0 124Q111 137 269 117T519 126Q710 101 895 126T1200 114",
    "M0 87Q115 125 249 90T519 104Q716 76 899 100T1200 93",
  ][water];
  const wall = [437,419,400][water];
  return <>
    <defs>
      <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor={high ? "#176170" : "#527c72"} stopOpacity={high ? .74 : .45}/>
        <stop offset="1" stopColor="#1c5363" stopOpacity={high ? .5 : .24}/>
      </linearGradient>
      <pattern id={id+"-waves"} width="115" height="47" patternUnits="userSpaceOnUse">
        <path d="M7 14q21 -7 57 0m-20 5 33 2M86 36l24 -2" fill="none" stroke="#efffdf" strokeWidth="2" opacity=".46"/>
      </pattern>
    </defs>
    {low && <>
      <path d={shore+"V100H0Z"} fill="#c4b482"/>
      <path d="M0 123Q125 154 253 121T494 130M790 119Q969 160 1200 119" stroke="#ac986e" strokeWidth="11" fill="none" opacity=".65"/>
      <path d="M90 165Q121 195 198 202L213 219L178 227Q94 209 63 179Z" fill="#c3ab74" stroke="#ecd794" strokeWidth="3"/>
      <path d="M354 418H844V449H354Z" fill="#a58b5d" stroke="#544024" strokeWidth="2"/>
      {[425,432,439].map(y=><path key={y} d={`M354 ${y}H844`} stroke="#896637" strokeWidth="1.5"/>)}
    </>}
    <g fill="none" strokeLinecap="round">
      <path d="M821 199Q889 198 939 154T1073 80" stroke="#8e7b4d" strokeWidth="51"/>
      <path d="M821 199Q889 198 939 154T1073 80" stroke="#eed296" strokeWidth="24"/>
      <path d="M821 199Q889 198 939 154T1073 80" stroke="#a8824e" strokeWidth="4" strokeDasharray="8 9"/>
    </g>
    <path d={shore+"V660Q1000 649 830 675T486 656Q250 631 0 654ZM356 179H844V410H356Z"}
      fillRule="evenodd" fill={`url(#${id})`}/>
    {!low && <path d={`M823 188Q898 119 942 121T1046 ${high ? 93 : 136}Q1005 203 940 207T844 238L844 191Z`}
      fill="#507e7c" opacity=".91"/>}
    {high && <path d="M385 203H815V382H385Z" fill="#3b7581" opacity=".43"/>}
    <path d={shore} stroke="#eff4d3" strokeWidth="3" fill="none"/>
    <path d={shore+"V641H0ZM352 179H849V421H352Z"} fillRule="evenodd" opacity={low ? .34 : high ? .9 : .55}
      fill={`url(#${id}-waves)`}/>
    <g transform={`translate(0 ${wall})`}>
      <path d="M339 0q76 4 153 -1t155 0t218 1v21H339Z" fill="#497b7a" opacity=".9"/>
      <path d="M338 0q76 4 153 -1t155 0t218 1M371 12q41 -5 114 1M695 13l104 -4" stroke="#e8f5d6" strokeWidth="3" fill="none"/>
    </g>
    {!low && <Blocked x={929} y={169}/>}
    {high && <g stroke="#e6f5da" strokeWidth="4" fill="none" opacity=".86">
      {[88,882,1062].map(x=><path key={x} d={`M${x} 416q73 13 127 1l-14 -8m14 8-20 11`}/>)}
    </g>}
  </>;
}

export function Boat({ cargo=false, ink=troops }: {cargo?:boolean; ink?:string}) {
  return <g stroke="#392614" strokeWidth="3.4" strokeLinejoin="round">
    <ellipse rx="51" ry="9" fill="#e1edcf" opacity=".7" stroke="none"/>
    <path d="M-49 -22Q-2 -15 48 -24L31 -3H-36Z" fill="#915a32"/>
    <path d="M-43 -16Q-6 -10 42 -18" stroke="#eec184" fill="none"/>
    {cargo && <path d="M-26 -20L-22 -37H5L12 -18M-12 -36L-10 -18" fill="#ebc168"/>}
    <path d="M20 -22V-71" strokeWidth="5"/>
    <path d="M21 -69Q1 -74 -17 -65L-8 -52L-15 -39Q2 -48 21 -40Z" fill={ink} stroke={pale}/>
    <path d="M-8 -65Q-1 -56 12 -60" fill="none" stroke="#fdd774"/>
  </g>;
}

function Men({ grain, ink }: {grain:boolean; ink:string}) {
  return <g stroke="#33251b" strokeWidth="3.5">
    <ellipse rx="36" ry="9" fill="#231b13" opacity=".44" stroke="none"/>
    {[-14,13].map(x=><g key={x} transform={`translate(${x} 0)`}>
      <path d="M-6 0V-17H6V0M-10 -23H9L11 -8H-12Z" fill={ink}/>
      <circle cy="-31" r="9" fill="#ffdfab"/>
      <path d="M-11 -30Q-5 -49 10 -30Z" fill="#4d5240"/>
      {grain ? <path d="M-14 -28L-3 -24V-9H-19Z" fill="#eeb458"/> :
        <path d="M8 -7L14 -59L18 -47L11 -47Z" fill="#fff9cf"/>}
    </g>)}
  </g>;
}

export function March({ d, t, grain=false, opacity, boat=false, waiting=false, ink=grain ? stores : troops, icon }: {
  d:string; t:number; grain?:boolean; opacity:number; boat?:boolean; waiting?:boolean;
  ink?:string; icon?:React.ReactNode;
}) {
  const offsetPath = 'path("'+d+'")';
  return <g opacity={opacity}>
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke="#282119" strokeWidth="21" opacity=".54"/>
      <path d={d} stroke={pale} strokeWidth="16"/>
      <path d={d} stroke={ink} strokeWidth="10" strokeDasharray={grain ? "15 9" : undefined}/>
    </g>
    <g className="dj-arrow" style={{offsetPath,offsetDistance:"63%"}}>
      <path d="M-15 -15L22 0L-15 15L-7 0Z" fill={ink} stroke={pale} strokeWidth="3"/>
    </g>
    {!waiting && <g className="dj-march" style={{offsetPath,offsetDistance:t*100+"%"}}>
      {icon ?? (boat ? <Boat cargo={t>0} ink={ink}/> : <Men grain={grain} ink={ink}/>)}
    </g>}
  </g>;
}

export function FanFlood({plan,phase,layer,water}:{
  plan:number; phase:FloodPhase; layer:"move"|"supply"|"risk"; water:number;
}) {
  const { cut, foot, grain, sailing, sail } = floodMoves(plan,phase,water);
  const hold = plan === 0;
  const moveOpacity = layer === "supply" ? .57 : 1;
  const supplyOpacity = layer === "supply" ? 1 : .77;
  const focus = hold ? [771,396] : cut ? [377,297] : water === 0 ? [196,209] : [232,289];
  return <svg className="dj-art" viewBox="0 0 1200 760" preserveAspectRatio="none" role="img" aria-label={floodReport(plan,phase,water)}>
    <image href={ground} width="1200" height="760"/>
    <Tide water={water}/>
    <image href={ships} x="60" y={water === 2 ? 161 : 170} width="1100" height="440"/>
    {[452,772].map(x=><g key={x} transform={`translate(${x} 401)`}>
      <path d="M-30 -12L-9 7L-4 0L8 17L28 -12" stroke="#e3e8ce" strokeWidth="5" fill="#477977"/>
      {phase>0 && hold && <g opacity={cut ? .61 : 1} fill="#f2c579" stroke="#6c4831" strokeWidth="3">
        {[-21,1,23].map(px=><rect x={px-11} key={px} y="-9" width="22" height="15" rx="5"/>)}
        {phase===2 && !cut && <rect x="-22" y="-22" width="44" height="14" rx="5"/>}
      </g>}
    </g>)}
    <path d="M326 302H396" stroke="#624323" strokeWidth="29"/>
    <path d="M326 302H396" stroke="#c49e65" strokeWidth="24" strokeDasharray="9 3"/>
    {cut && <g stroke="#def0cf" fill="#457573">
      <path d="M350 277Q368 291 389 276L390 326H350Z" strokeWidth="3"/>
      <path d="M350 299H386M356 308H377" fill="none" strokeWidth="4"/>
      <Blocked x={373} y={302}/>
    </g>}
    {(cut || hold) && <g transform="translate(316 300)"><Boat cargo={hold && cut}/></g>}
    {hold ? <>
      <March d="M563 319Q490 329 452 382" t={foot} opacity={moveOpacity}/>
      <March d="M686 315Q744 330 772 382" t={foot} opacity={moveOpacity}/>
      {!cut && <March d="M335 304Q423 261 571 245" t={grain} grain opacity={supplyOpacity}/>}
    </> : <>
      <March d={cut ? "M575 311Q492 263 430 296" : "M575 311Q480 264 365 291"}
        t={foot} opacity={moveOpacity} waiting={sailing}/>
      <March d={cut ? "M698 238Q489 183 415 249" : "M698 238Q501 165 353 247"}
        t={grain} grain opacity={supplyOpacity} waiting={sailing}/>
      {!cut && <March d={sail} t={sailing ? 1 : 0} boat opacity={moveOpacity}/>}
    </>}
    {layer==="risk" && <g transform={`translate(${focus.join(" ")})`}>
      <ellipse rx="86" ry="58" fill="#132f3390" stroke="#ffe6a4" strokeWidth="6" strokeDasharray="16 9"/>
      <circle r="27" fill="#8a2f19" stroke={pale} strokeWidth="4"/>
      <text fontSize="42" fontWeight="bold" textAnchor="middle" dominantBaseline="central" fill={pale}>?</text>
    </g>}
  </svg>;
}
