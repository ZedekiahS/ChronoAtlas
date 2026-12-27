import { useId } from "react";
import ground from "../assets/battles/siege/ground.webp";
import ring from "../assets/battles/siege/ring.webp";
import ride from "../assets/battles/siege/ride.webp";
import { gateMove, type SiegeView } from "./chibiTerrain";

const wei = "#ad3216", wu = "#174e8b", supply = "#006056", paper = "#ffefc4";
const sortie = "M600 257V345Q600 385 614 440L633 529";
const wall = "M1070 97Q936 50 824 92T716 169";
const outStores = "M297 101Q433 69 570 111Q600 117 600 173V257Q600 293 505 310";
const wallStores = "M297 101Q382 96 477 169";

function Route({d, at, reverse=false, cargo=false, opacity, children}:{
  d:string; at:number; reverse?:boolean; cargo?:boolean; opacity:number; children:React.ReactNode;
}) {
  const ink = cargo ? supply : wei;
  const offsetPath = 'path("'+d+'")';
  return <g opacity={opacity}>
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#362211" strokeWidth="23" opacity=".52"/>
      <path d={d} stroke={paper} strokeWidth="17"/>
      <path d={d} stroke={ink} strokeWidth="11" strokeDasharray={cargo ? "13 14" : undefined}/>
    </g>
    <g className="dj-arrow" style={{offsetPath,offsetDistance:reverse ? "85%" : "57%"}}>
      <path transform={reverse ? "rotate(180)" : undefined} d="M-18 -17L23 0L-18 17L-10 0Z"
        stroke={paper} strokeWidth="4" fill={ink}/>
    </g>
    <g className="dj-march" style={{offsetPath,offsetDistance:at+"%"}}>{children}</g>
  </g>;
}

function Infantry({color=wei}:{color?:string}) {
  return <g stroke="#372919" strokeWidth="3" strokeLinejoin="round">
    <ellipse cy="2" rx="38" ry="9" fill="#322718" stroke="none" opacity=".32"/>
    {[-14,14].map(x=><g key={x} transform={`translate(${x} 0)`}>
      <path d="M-7 1V-16H7V1M-9 -31H9L13 -10H-13Z" fill={color}/>
      <circle cy="-38" r="9" fill="#ffda94"/>
      <path d="M-13 -40Q0 -61 13 -40Z" fill="#493d31"/>
      <path d="M10 -6L18 -67L21 -51L13 -52Z" fill={paper}/>
    </g>)}
  </g>;
}

function Rider({returning}:{returning:boolean}) {
  // Use the leading riders from the existing column, leaving room to see the banks.
  const id = useId();
  return <g transform={returning ? "scale(-1 1)" : undefined}>
    <clipPath id={id}><rect x="-65" y="-104" width="130" height="104"/></clipPath>
    <g transform="scale(.73)" clipPath={`url(#${id})`}>
      <image href={ride} x="-124" y="-116" width="380" height="600"/>
    </g>
  </g>;
}

function Stores() {
  return <g stroke="#372919" strokeWidth="3" strokeLinejoin="round">
    <ellipse rx="44" ry="9" fill="#342416" stroke="none" opacity=".42"/>
    <path d="M-32 -28V-51H20V-28M-12 -50V-28M7 -50V-28" fill="#eeb767"/>
    <path d="M-41 -35H34L28 -11H-32ZM-40 -11H46" fill={supply} stroke={paper}/>
    {[-22,17].map(x=><circle key={x} cx={x} cy="-7" r="10" fill="#deaf66"/>)}
  </g>;
}

function Ditch() {
  return <>
    <path d="M0 331Q161 311 311 330T607 328T886 335T1200 336V362Q1030 350 894 364T601 362T297 364T0 362Z"
      fill="#195867" opacity=".38"/>
    {/* A narrow ford for the rehearsal. The account mentions a ditch, not a bridge. */}
    <path d="M578 320L570 368H632L622 320Z" fill="#c8c799" opacity=".76"/>
    <path d="M526 336Q550 341 581 330M612 352Q649 340 687 350M419 344L486 341M915 351Q942 357 999 348"
      stroke="#ddf2df" strokeWidth="4" fill="none"/>
    {[570,630].map(x=><path key={x} d={`M${x} 318v57`} stroke={paper} strokeWidth="5" strokeDasharray="8 7"/>)}
  </>;
}

function CutOff() {
  return <>
    {[false,true].map(mirror=><g key={String(mirror)} transform={mirror ? "translate(1200 0) scale(-1 1)" : undefined}>
      <path d="M435 473Q429 415 517 397L510 381L552 393L519 424L518 409Q462 419 435 473Z"
        stroke={paper} strokeWidth="3.5" fill={wu}/>
      <g transform="translate(520 416) scale(.74)"><Infantry color={wu}/></g>
    </g>)}
    <g transform="translate(600 365)" strokeLinecap="round">
      <path d="M-18 -18L18 18M-18 18L18 -18" stroke={paper} strokeWidth="22"/>
      <path d="M-18 -18L18 18M-18 18L18 -18" stroke="#882114" strokeWidth="12"/>
    </g>
  </>;
}

export function ChibiGateField({plan,phase,pressure,layer}:SiegeView) {
  const {riding,returning,threat,position,stock,followers} = gateMove(plan,phase,pressure);
  const risk = layer==="risk";
  const gate = useId();
  const description = riding
    ? ["骑兵在城门集结，壕外牛金部被围。","前骑出城抵壕，接应队在后。","前骑过壕，试接围中人。",
      threat ? "壕边受阻，回骑和接出的人都停在壕外。" : "假设归路尚通，回骑沿来路带一队人回城门。"][phase]
    : "城门关闭，预备兵和器械留在城头，牛金部仍在围中。";
  return <svg className="dj-art" viewBox="0 0 1200 800" role="img" aria-label={"情境推想 · "+description}>
    <image href={ground} width="1200" height="800" preserveAspectRatio="none"/>
    <image href={ring} x="380" y="418" width="530" height="278"/>
    <Ditch/>
    {risk && <>
      <path d="M737 174L361 535Q625 651 901 526Z" fill="#fff4b4" fillOpacity=".29"
        stroke="#724e20" strokeWidth="4" strokeDasharray="13 10"/>
      <ellipse cx={riding ? 600 : 645} cy={riding ? 347 : 558} rx={riding ? 111 : 236} ry={riding ? 68 : 109}
        stroke="#8f2e19" strokeWidth="7" strokeDasharray="22 10" fill="#99331a" fillOpacity=".13"/>
      <g transform={riding ? "translate(421 348)" : "translate(356 553)"}>
        <circle r="30" stroke={paper} strokeWidth="4" fill="#812f16"/>
        <text y="16" textAnchor="middle" fill={paper} fontWeight="bold" fontSize="49">?</text>
      </g>
    </>}
    <defs>
      <mask id={gate}>
        <rect width="1200" height="800" fill="white"/>
        <rect x="529" y="102" width="142" height="139" fill="black"/>
      </mask>
    </defs>
    <g mask={riding ? `url(#${gate})` : undefined}>
      <Route d={riding ? outStores : wallStores} at={stock} cargo opacity={layer==="supply" ? 1 : .8}><Stores/></Route>
    </g>
    {!riding && <>
      <path d="M581 256V216Q599 194 619 216V256Z" fill="#621f17" stroke="#43241a" strokeWidth="4"/>
      <path d="M600 208V254M580 224H620M580 246H620" stroke="#bc925e" strokeWidth="5"/>
      <g transform="translate(455 103)"><Rider returning={false}/></g>
    </>}
    <Route d={riding ? sortie : wall} at={position} reverse={returning} opacity={layer==="supply" ? .58 : 1}>
      {riding ? <Rider returning={returning}/> : <Infantry/>}
    </Route>
    {riding && phase>=2 && <g className="dj-march" style={{
      offsetPath:'path("'+sortie+'")',offsetDistance:followers+"%",
    }}>
      <g transform="translate(0 9) scale(.75)" opacity={returning ? 1 : 0}><Infantry/></g>
    </g>}
    {threat && <CutOff/>}
  </svg>;
}
