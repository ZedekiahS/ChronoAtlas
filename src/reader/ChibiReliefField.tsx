import upstream from "../assets/battles/jingzhou/upstream.jpg";
import { reliefMove, type SiegeView } from "./chibiTerrain";

const wu = "#174e8b", grain = "#006056", wei = "#ad3216", paper = "#fff1c5";

// The two lanes follow the same bend. On the return leg the marks reverse
// along these paths, so a ship never cuts across the headland.
const west = "M917 439C765 502 619 456 479 396S257 323 164 316";
const westCargo = "M894 513C724 572 568 511 431 448S294 389 205 374";
const patrol = "M917 439Q876 389 971 327";
const localCargo = "M894 513Q816 487 856 410";

function onPath(d:string, at:number) {
  return {offsetPath:'path("'+d+'")',offsetDistance:(at*100)+"%"};
}

function Course({d, cargo, returning}:{d:string; cargo:boolean; returning:boolean}) {
  const ink = cargo ? grain : wu;
  return <g fill="none" strokeLinejoin="round">
    <path d={d} stroke="#243433" strokeWidth="22" opacity=".55"/>
    <path d={d} stroke={paper} strokeWidth="17"/>
    <path d={d} stroke={ink} strokeWidth="11" strokeDasharray={cargo ? "19 12" : undefined}/>
    {(d===west || d===westCargo ? [.22,.65] : [.5]).map(t=>
      <g className="dj-arrow" style={onPath(d,t)} key={t}>
        <path d="M-19 -16L24 0L-19 16L-9 0Z" fill={ink} stroke={paper} strokeWidth="3.5"
          transform={returning ? "rotate(180)" : undefined}/>
      </g>
    )}
  </g>;
}

function Flag({ink,empty=false}:{ink:string; empty?:boolean}) {
  return <g>
    <path d="M0 0V-68" stroke="#372614" strokeWidth="7"/>
    <path d="M1 -2V-66H43L33 -49L43 -32H1" stroke={paper} strokeWidth="4"
      fill={empty ? "#2130329c" : ink} strokeDasharray={empty ? "8 5" : undefined}/>
    {!empty && <path d="M11 -49L19 -57L27 -49L19 -41Z" fill={paper}/>}
  </g>;
}

function Ship({cargo=false}:{cargo?:boolean}) {
  return <g stroke="#382515" strokeWidth="3.5" strokeLinejoin="round">
    <path d="M-79 0Q-12 17 59 -6M-56 14Q-23 19 35 10" fill="none" stroke="#e1f2d5"/>
    {cargo ? <g>
      <path d="M-32 -13L-27 -41H-7V-50H13V-41H28L34 -12Z" fill="#ffcb77"/>
      <path d="M-30 -30H28M-14 -40V-14M13 -46V-14" stroke="#82531e"/>
    </g> : <>
      <path d="M-16 -17V-78M-16 -74L32 -20" fill="none"/>
      <path d="M-16 -65Q28 -57 31 -25L-16 -24Z" fill="#ffeab1"/>
      <path d="M-14 -54L14 -48M-14 -39L24 -36" stroke="#996b40" strokeWidth="3"/>
      <path d="M-17 -79L-56 -72L-17 -60Z" fill={wu} stroke={paper} strokeWidth="3"/>
    </>}
    <path d="M-53 -21Q-16 -12 34 -19L58 -33L37 0H-35Z" fill="#9f5a2e"/>
    <path d="M-45 -11H38" stroke={cargo ? grain : wu} strokeWidth="9"/>
    <path d="M-51 -19Q-12 -11 35 -19L53 -29" fill="none" stroke={paper}/>
  </g>;
}

function Banks({reduced}:{reduced:boolean}) {
  return <>
    {/* The besieging troops stay outside Yiling in both projections. */}
    <g transform="translate(148 247)">
      <path d="M-98 19C-151 -114 153 -104 101 19" fill="none" stroke={paper} strokeWidth="17"/>
      <path d="M-98 19C-151 -114 153 -104 101 19" fill="none" stroke={wei}
        strokeDasharray="26 9" strokeWidth="12"/>
      <Flag ink={wu}/>
    </g>
    <g transform="translate(964 220)" stroke="#452918" strokeWidth="4" strokeLinejoin="round">
      <ellipse cy="9" rx="116" ry="20" fill="#37281b66" stroke="none"/>
      <path d="M-93 -24L-42 -61H96L66 -24Z" fill="#96794c"/>
      <path d="M-93 -24H66V17H-93Z" fill="#dcb580"/>
      <path d="M66 -24L96 -61V-14L66 17Z" fill="#967248"/>
      <path d="M-93 -24H66L96 -61" fill="none" strokeDasharray="10 7" strokeWidth="13"/>
      <path d="M-30 16V-2A15 15 0 0 1 0 -2V16Z" fill="#38271a"/>
      <path d="M-42 -26V-60H12V-26Z" fill="#ebc883"/>
      <path d="M-61 -52L-27 -78H-2L30 -52Z" fill="#564832"/>
      <g transform="translate(91 -36)"><Flag ink={wei}/></g>
    </g>
    <g transform="translate(1044 525)" stroke="#372615" strokeWidth="3">
      {[-46,0,46].map(x=><g key={x} transform={`translate(${x} 0)`}>
        <path d="M-34 0L-6 -36H12L37 0Z" fill="#edcb8e"/>
        <path d="M-17 0L-6 -24L5 0Z" fill={wu}/>
      </g>)}
    </g>
    {[953,1006,1059].map((x,i)=><g key={x} transform={`translate(${x} 592)`}>
      <Flag ink={wu} empty={reduced && i!==2}/>
    </g>)}
  </>;
}

function Flow() {
  return <g>
    {[[103,403,5],[387,401,19],[562,469,17],[742,495,-2],[803,570,-12]].map(([x,y,angle])=>
      <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-35 0H28L13 -10M28 0L13 10" stroke="#236367" strokeWidth="9"/>
        <path d="M-35 0H28L13 -10M28 0L13 10" stroke="#c8fff3" strokeWidth="5"/>
      </g>
    )}
    <rect x="167" y="458" width="191" height="52" rx="9" fill="#113f42ef"/>
    <text x="262" y="495" fill="#d7fffa" fontSize="36" textAnchor="middle" fontWeight="bold">江流向东 →</text>
  </g>;
}

export function ChibiReliefField({plan,phase,pressure:pressed,layer}:SiegeView) {
  const {rescue,returning,pressure,reduced,at,load} = reliefMove(plan,phase,pressed);
  const troops = rescue ? west : patrol;
  const provisions = rescue ? westCargo : localCargo;
  const danger = rescue ? [963,392] : [141,234];
  return <svg className="dj-art" viewBox="0 0 1200 800" role="img"
    aria-label={`情境推想。长江向东。绿色虚线为粮船。${rescue ? returning ? "援军顺流回接" : "援军逆流西上夷陵" : "主力守在江陵渡口"}，${reduced ? "南岸守备减弱" : "南岸兵力集中"}。${pressure ? "渡口受压。" : ""}`}>
    <image href={upstream} width="1200" height="800"/>
    <Banks reduced={reduced}/>
    <Flow/>
    {pressure && <g stroke={wei} strokeWidth="6">
      <path d="M907 291Q996 251 1080 296L1048 407Q968 432 885 392Z" strokeDasharray="13 8" fill="#96190545"/>
      <path d="M918 234L879 337L866 309M879 337L908 321" stroke={paper} strokeWidth="16" fill="none"/>
      <path d="M918 234L879 337L866 309M879 337L908 321" strokeWidth="10" fill="none"/>
    </g>}
    <g opacity={layer==="supply" ? .34 : 1}>
      <Course d={troops} cargo={false} returning={returning}/>
    </g>
    <g opacity={layer==="supply" ? 1 : .76}>
      <Course d={provisions} cargo returning={returning}/>
    </g>
    <g className="dj-march" style={onPath(troops,at)} opacity={layer==="supply" ? .62 : 1}>
      <g transform={returning ? undefined : "scale(-1 1)"}><Ship/></g>
    </g>
    <g className="dj-march" style={onPath(provisions,load)}>
      <g transform={returning ? undefined : "scale(-1 1)"}><Ship cargo/></g>
    </g>
    {layer==="risk" && <g transform={`translate(${danger.join(" ")})`}>
      <ellipse rx="132" ry="80" fill="#182a3180" stroke={paper} strokeDasharray="18 11" strokeWidth="6"/>
      <circle r="33" fill="#86290f" stroke={paper} strokeWidth="5"/>
      <text textAnchor="middle" fontWeight="bold" y="18" fill={paper} fontSize="54">?</text>
    </g>}
  </svg>;
}
