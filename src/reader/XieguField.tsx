import { type ReactNode } from "react";
import mountain from "../assets/battles/xiegu.jpg";
import PassageTable from "./PassageTable";
import type { PassageView } from "./passageTypes";
import type { Table } from "./sandTable";
import { trestle, valleyMove, xiegu } from "./xieguTerrain";

const road = "M110 980 C187 954 245 890 321 888 C382 885 479 899 468 842 C458 771 628 789 650 733 C661 712 604 689 660 666 C736 605 880 622 899 562 C902 532 1002 518 976 470 C947 442 1056 430 1041 404 C1021 372 802 362 803 338 C806 307 1040 298 1046 275 C1053 248 852 237 852 212 C857 185 957 198 1007 190 C1060 182 1110 162 1174 156 C1246 148 1280 132 1257 108 C1247 91 1341 78 1429 61";
const spur = "M445 875 C499 825 414 800 580 768 C650 754 654 732 635 695 C598 641 758 640 550 595 Q436 568 580 523";
const paper="#fff1c8", ink="#302015";
const [[red],[jade],[blue]]=xiegu.legend;

function Along({at,d=road,children,turn=false}:{at:number;d?:string;children:ReactNode;turn?:boolean}) {
  return <g className={turn?"dj-arrow":"dj-march"} style={{offsetPath:'path("'+d+'")',offsetDistance:at+"%"}}>{children}</g>;
}

function Track({from,to,color,d=road,dashed=false}:{from:number;to:number;color:string;d?:string;dashed?:boolean}) {
  const low=Math.min(from,to), span=Math.abs(to-from);
  if(span<1) return null;
  const dash="0 "+low+" "+span+" 101";
  return <g fill="none" strokeLinejoin="round">
    <path d={d} pathLength="100" stroke={ink} strokeWidth="23" opacity=".45" strokeDasharray={dash}/>
    <path d={d} pathLength="100" stroke={paper} strokeWidth="18" strokeDasharray={dash}/>
    <path d={d} pathLength="100" stroke={color} strokeWidth="11"
      strokeDasharray={dashed ? "0 "+low+" "+"0.84 0.56 ".repeat(Math.floor(span/1.4))+"0 101" : dash}/>
    {(span<15 ? [.5] : [.19,.53,.87]).map(t=><Along key={t} at={from+(to-from)*t} d={d} turn>
      <path transform={to<from?"rotate(180)":undefined} d="M-21 -20L24 0L-21 20L-10 0Z" fill={color} stroke={paper} strokeWidth="4"/>
    </Along>)}
  </g>;
}

function Troop({color,mark}:{color:string;mark:string}) {
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <ellipse rx="49" ry="11" fill={ink} opacity=".45"/>
    <path d="M0 -8V-133" stroke={paper} strokeWidth="10"/>
    <path d="M0 -8V-133"/>
    <path transform={mark==="后"?"scale(-1 1)":undefined} d="M0 -126H88L76 -96L88 -65H0Z" fill={color} stroke={paper} strokeWidth="4"/>
    <text x={mark==="后"?-37:37} y="-79" fill={paper} stroke="none" textAnchor="middle" fontSize="46" fontWeight="900">{mark}</text>
    {[-32,0,32].map((x,i)=><g key={x} transform={"translate("+x+","+(i===1?3:-7)+")"}>
      <path d="M-7 3L-3 -20H4L8 3" strokeWidth="8" fill="none"/>
      <circle cy="-35" r="11" fill="#edc083"/>
      <path d="M-15 -37Q0 -63 15 -37ZM-10 -25H10L14 -7H-14Z" fill={color} stroke={paper} strokeWidth="3"/>
      {i!==1 && <path d="M16 0V-62L12 -54H20L16 -62" fill={paper}/>}
    </g>)}
  </g>;
}

function Load({west,relay=false}:{west:boolean;relay?:boolean}) {
  return <g transform={west?"scale(-1 1)":undefined} stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <ellipse rx="48" ry="9" fill={ink} opacity=".45"/>
    <path d="M-31 -28L-38 0M-22 -28L-16 0M13 -28L6 -1M17 -28L28 0" strokeWidth="8"/>
    <path d="M-35 -42Q-57 -41 -46 -14L-36 -32L-30 -17H20L36 -49L48 -41L54 -48L39 -70L40 -83L30 -73L20 -69L11 -43Z" fill="#ac6634" stroke={paper} strokeWidth="4"/>
    <path d="M-30 -46H14V-20H-30Z" fill={relay?blue:jade} stroke={paper} strokeWidth="4"/>
    {[-21,3].map(x=><path key={x} transform={"translate("+x+",0)"} d="M-6 -68H8L5 -60Q22 -38 0 -40Q-18 -39 -3 -60Z" fill="#ffd060" strokeWidth="3"/>)}
  </g>;
}

function XieguField(v:PassageView) {
  const {blocked,retreat,front,wagons,guard,aid}=valleyMove(v);
  const supply=v.layer==="supply", risk=v.layer==="risk";
  const status = blocked ? (retreat?"辎重堵在南段":"运粮停在北头")
    : v.phase===0 ? "临崖栈道，难以并行" : retreat ? ["","前军先过","辎重过栈","后卫出险"][v.phase] : ["","粮绕北坡","驮队过栈","粮到阳平"][v.phase];
  return <>
    <svg className="dj-art" viewBox="0 0 1536 1024" role="img" aria-label={"阳平在左下，关中在右上。"+status}>
      <image href={mountain} width="1536" height="1024"/>
      <rect width="1536" height="1024" fill="#0c201f" opacity={risk ? .34 : supply ? .23 : .05}/>
      <path d="M62 573H244M100 555L62 573L100 591" fill="none" stroke={paper} strokeWidth="7"/>
      <text x="153" y="629" textAnchor="middle" fontSize="44" fontWeight="bold" fill={paper} stroke={ink} strokeWidth="6" paintOrder="stroke">西侧方向</text>
      {(risk || v.pressure) && <path d={road} fill="none" pathLength="100"
        strokeDasharray={"0 "+trestle[0]+" "+(trestle[1]-trestle[0])+" 101"}
        stroke={v.pressure?"#ff631e":"#ffe48e"} strokeWidth="75" opacity=".62"/>}
      {risk && <path d="M636 507Q856 529 931 409L827 290L688 410Z" fill="#0d2127" opacity=".55"/>}
      <g opacity={supply ? .58 : 1}>
        {retreat ? <Track from={1} to={97} color={red}/> : <Track d={spur} from={0} to={100} color={red}/>}
      </g>
      {(!retreat || supply) && <Track from={retreat?6:97} to={retreat?(blocked?32:85):(blocked?44:5)} dashed color={jade}/>}
      {guard!==null && <Track from={1} to={guard} color={blue}/>}
      {aid!==null && <Track from={26} to={aid} color={blue}/>}
      <g transform="translate(578 520)" stroke={ink} strokeWidth="5" strokeLinejoin="round">
        <path d="M-47 -35H46L36 10H-36Z" fill="#c37a34"/>
        <path d="M-60 -28L0 -76L60 -28Z" fill="#ffd985"/>
        <path d="M0 -70V-140L70 -116L0 -100" fill="#ddb028"/>
      </g>
      {v.pressure && <Along at={36.8}>
        <circle r="40" stroke={paper} strokeWidth="6" fill={blocked?"#a6220e":"#834516"}/>
        {blocked ? <path d="M-21 -17L21 17M-21 17L21 -17" stroke={paper} strokeWidth="12" strokeLinecap="round"/>
          : <text y="21" fontSize="61" fontWeight="bold" fill={paper} textAnchor="middle">?</text>}
      </Along>}
      <Along at={front} d={retreat?road:spur}><Troop color={red} mark="前"/></Along>
      {wagons.map((at,i)=><Along at={at} key={i}><Load west={!retreat}/></Along>)}
      {guard!==null && <Along at={guard}><Troop color={blue} mark="后"/></Along>}
      {aid!==null && <Along at={aid}><Load west={!retreat || v.phase<2} relay/>
        <circle cy="-102" r="33" fill={blue} stroke={paper} strokeWidth="4"/>
        <text y="-87" fill={paper} fontSize="42" fontWeight="bold" textAnchor="middle">援</text>
      </Along>}
    </svg>
    <div className="xg-caption"><b>{status}</b>
      <span>{risk ? "山脊挡住弯道后的队伍" : aid!==null ? (v.phase===0?"南口预留军粮":retreat?"接应队照应后卫":"谷口分粮南送") : retreat?"粮在辎重 · 后卫殿后":"关中运粮至阳平"}</span>
    </div>
  </>;
}

export default function XieguTable({table}:{table:Table}) {
  return <PassageTable table={table} seat="cao" scenario={xiegu} Field={XieguField}/>;
}
