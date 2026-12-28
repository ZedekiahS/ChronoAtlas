import { useId } from "react";
import camps from "../assets/battles/wuchao.jpg";
import stockade from "../assets/battles/wuchao-gate.jpg";
import { Along, Rider, Route, Wagon } from "./GuanduPieces";
import PassageTable from "./PassageTable";
import type { PassageView } from "./passageTypes";
import type { Table } from "./sandTable";
import { atGate, cao, gate, grain, nightPatrol, nightRaid, patrol, reinforce, relief, sortie, yuan } from "./wuchaoTerrain";

const paper="#fff2cd", ink="#2c1c19", gold="#ffc55b";
const grainRoad="M966 201C937 254 810 234 787 293C753 349 669 324 590 429";
const northRoad="M590 429C669 324 753 349 787 293C810 234 937 254 966 201";
const southRoad="M536 530C473 611 541 613 526 671C511 730 479 712 501 823";
const outerRoad="M679 489Q842 406 955 429Q1085 449 1118 344L1214 284";
const frontRoad="M536 530C473 611 541 613 526 671L512 707";
const sideRoad="M609 895C690 894 650 845 799 851C865 852 894 798 986 794C1121 766 979 720 1120 686C1213 666 1231 642 1209 598C1177 531 1357 554 1307 465C1264 425 1349 382 1224 312C1170 258 1322 224 1095 161";
const lookOut="M411 870Q200 706 292 540T548 332";

function Mark({x,y}:{x:number;y:number}) {
  return <g transform={"translate("+x+" "+y+")"}>
    <circle r="46" stroke={gold} strokeWidth="4" strokeDasharray="8 8" fill="#181b28" fillOpacity=".75"/>
    <text textAnchor="middle" y="23" fill={paper} fontWeight="bold" fontSize="68">?</text>
  </g>;
}

function Gap({x,y}:{x:number;y:number}) {
  return <g transform={"translate("+x+" "+y+")"}>
    <ellipse rx="93" ry="43" fill="#ab491a55" stroke={gold} strokeWidth="7" strokeDasharray="15 10"/>
    <path stroke="#672410" strokeWidth="15" d="M-20 -21L20 21M-20 21L20 -21"/>
    <path stroke={paper} strokeWidth="7" d="M-20 -21L20 21M-20 21L20 -21"/>
  </g>;
}

// A banner and its ranks distinguish the main body from a single detachment.
function Ranks({color}:{color:string}) {
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <ellipse fill="#291c19" opacity=".4" rx="90" ry="16"/>
    <path d="M-11 -8V-145" strokeWidth="8"/>
    <path d="M-11 -142L90 -133L69 -114L84 -93L-11 -99Z" fill={color} stroke={paper}/>
    <path fill={paper} stroke="none" d="M23 -133L40 -116L23 -103L6 -117Z"/>
    {[-2,-1,0,1,2].map(i=><g key={i} transform={"translate("+i*33+" "+(i%2===0?0:-15)+")"}>
      <path d="M13 -4L23 -85M18 -78L24 -99L27 -77Z" fill={paper}/>
      <path d="M-10 -1V-32H5V-1" fill="none" strokeWidth="7"/>
      <circle cy="-57" r="12" fill="#de9d54"/>
      <path d="M-16 -57Q-3 -86 16 -57ZM-16 -44H9L16 -17H-18Z" fill={color}/>
      <path d="M-18 -39L-5 -43L7 -39V-17L-5 -8L-18 -16Z" fill={color} stroke={paper} strokeWidth="3"/>
    </g>)}
  </g>;
}

function Cue({text}:{text:string}) {
  return <g transform="translate(36 32)">
    <rect fill="#0c202de8" width={text.length*46+48} height="78" rx="8"/>
    <path stroke={gold} strokeWidth="9" d="M4 0V78"/>
    <text fill={paper} x="25" y="55" fontSize="46" fontWeight="bold">{text}</text>
  </g>;
}

function Night(v:PassageView) {
  const id=useId();
  const lamp=!!v.reserve, risk=v.layer==="risk", supply=v.layer==="supply";
  const escort=v.seat==="yuan";
  const {outer,watch,cart,alarm,frontCovered}=patrol(v);
  const {raid,at,contact,returning,home}=sortie(v);
  const d=escort ? (outer ? outerRoad : frontRoad) : (raid ? sideRoad : lookOut);
  const pos=escort ? watch : at;
  const color=escort ? yuan : cao;
  const radius=lamp?242:122;
  const [cx,cy]=escort?[546,482]:[512,875];
  const sight="url(#"+id+"-sight)", fire="url(#"+id+"-fire)", fog="url(#"+id+"-fog)";
  // A sighting stays at its last known position, even as the scout moves on.
  const sighting=escort
    ? (outer ? [1021,282] : [771,409])
    : (raid ? [1100,513] : [440,308]);
  const warning=escort?alarm:contact;
  const showReturn=!escort && supply;
  const arrows=returning && raid ? [.13,.46] : [.24,.72];
  const signal=escort ? (outer?"外哨示警":"粮车旁有人") : (returning?"上次遇哨处":"前方有人");
  const pool=<ellipse rx={radius*1.35} ry={radius} cy="-39" fill={sight}/>;
  const scenario=escort?nightPatrol:nightRaid;
  return <svg className="dj-art" viewBox="0 0 1536 1024" role="img" aria-label={"情境推想 · "+scenario.brief(v)}>
    <defs>
      <radialGradient id={id+"-sight"}>
        <stop offset=".43" stopColor="black"/><stop offset="1" stopColor="black" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={id+"-fire"}>
        <stop stopColor="#fffaac"/><stop offset=".14" stopColor="#ffb531" stopOpacity=".91"/>
        <stop offset="1" stopColor="#ff8a11" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={id+"-fog"}>
        <stop offset=".61" stopColor="#172840"/><stop offset="1" stopColor="#172840" stopOpacity="0"/>
      </radialGradient>
      <mask id={id+"-shadow"} maskUnits="userSpaceOnUse" x="0" y="0" width="1536" height="1024">
        <rect width="1536" height="1024" fill="white"/>
        <ellipse cx={cx} cy={cy} rx="262" ry="178" fill={sight}/>
        {escort && <>
          <ellipse cx="992" cy="156" rx="194" ry="124" fill={sight}/>
          <Along d={grainRoad} at={cart}><ellipse rx="122" ry="88" fill={sight}/></Along>
        </>}
        <Along d={d} at={pos}>{pool}</Along>
      </mask>
    </defs>
    <image href={camps} width="1536" height="1024"/>
    <rect width="1536" height="1024" fill="#062569" opacity=".2"/>
    {escort ? <ellipse cx="510" cy="879" rx="305" ry="179" fill={fog}/> :
      <ellipse cx="1001" cy="155" rx="257" ry="138" fill={fog}/>}
    <rect width="1536" height="1024" fill="#010e26" opacity={risk?.89:.65} mask={"url(#"+id+"-shadow)"}/>
    {(escort ? [[509,498],[604,482],[945,172]] : [[465,892],[554,891]]).map(([x,y])=>
      <circle key={x} cx={x} cy={y} r="61" fill={fire}/>)}
    {escort ? <>
      <Route color={grain} d={grainRoad} arrows={[.34,.77]} dash/>
      {supply && <Route color={grain} d={frontRoad} arrows={[.53]} dash/>}
      <Along d={grainRoad} at={cart}>
        {supply && <g transform="translate(73 -34) scale(.83)"><Wagon color={grain}/></g>}
        <Wagon color={grain}/>
      </Along>
      {!frontCovered && <Gap x={515} y={694}/>}
      {risk && !outer && <Mark x={1101} y={396}/>}
    </> : <>
      <Mark x={988} y={220}/>
      {v.phase===3 && raid && !contact && <circle cx="1066" cy="202" r="35" fill={fire}/>}
      {home ? <g transform="translate(488 909) scale(.72)"><Ranks color={cao}/></g> :
        <g transform="translate(475 906) scale(.76)"><Rider color={cao} right/></g>}
      {risk && !home && <Gap x={502} y={750}/>}
    </>}
    <g opacity={risk ? .69 : 1}>
      <path d={d} fill="none" stroke="#080d1b" strokeWidth="19"/>
      <path d={d} fill="none" stroke="#fff2cc" strokeWidth="8" strokeDasharray="9 12" strokeLinecap="round"/>
      {showReturn ? <Route color={grain} d={d} arrows={arrows} dash reverse/> : <>
        <path d={d} fill="none" stroke={paper} strokeWidth="16" pathLength="1" strokeDasharray={pos+" 1"}/>
        <path d={d} fill="none" stroke={color} strokeWidth="10" pathLength="1" strokeDasharray={pos+" 1"}/>
        {arrows.map(t=><Along key={t} d={d} at={t} arrow>
          <path d="M-19 -16L24 0L-19 16L-10 0Z" fill={color} stroke={paper} strokeWidth="4" transform={returning?"rotate(180)":undefined}/>
        </Along>)}
      </>}
    </g>
    <Along d={d} at={pos}>
      {lamp && <circle cy="-43" r={radius} fill={fire} opacity=".52"/>}
      {lamp && risk && <ellipse rx="345" ry="257" cy="-39" fill="none" stroke={gold} strokeOpacity=".48" strokeWidth="4" strokeDasharray="6 14"/>}
      <ellipse rx={radius} ry={radius*.73} cy="-39" stroke={lamp?gold:"#b9e4ff"} fill="none"
        strokeDasharray="13 10" strokeWidth={risk?6:3} opacity={risk?1:.66}/>
      {!escort && raid && !home && <g transform="translate(-53 32) scale(.8)"><Rider color={cao} right={!returning}/></g>}
      <Rider color={color} right={escort ? outer : raid!==returning}/>
      {lamp && <g transform="translate(32 -59)"><circle r="46" fill={fire}/>
        <path fill="#fff9bb" d="M0 9Q-18 0 3 -26Q1 -20 9 -8Q15 8 0 9"/></g>}
    </Along>
    {warning && <Mark x={sighting[0]} y={sighting[1]}/>}
    <Cue text={lamp && risk ? "外圈 · 火光易见" : warning ? signal : lamp ? "举火 · 远处可见" : "微光 · 暗处未明"}/>
  </svg>;
}

function Relief(v:PassageView) {
  const {north,northAt,southAt,stalled,departed}=reinforce(v);
  const supply=v.layer==="supply", risk=v.layer==="risk";
  return <svg className="dj-art" viewBox="0 0 1536 1024" role="img" aria-label={"情境推想 · "+relief.brief(v)}>
    <image href={camps} width="1536" height="1024"/>
    <path d="M0 0H1536V1024H0Z" fill="#ffe192" opacity=".12"/>
    <g opacity={supply ? 1 : .79} transform="translate(76 76)">
      <Route d={grainRoad} color={grain} arrows={[.23,.73]} dash/>
      <Along d={grainRoad} at={stalled ? .43 : [.08,.26,.61,.92][v.phase]}><Wagon color={grain}/></Along>
    </g>
    {([[northRoad,northAt,north],[southRoad,southAt,!north]] as const).map(([route,at,main])=>
      <g key={route}>
        {main && <path d={route} fill="none" stroke="#fbe2a6" strokeWidth="36" opacity=".72"/>}
        <Route d={route} color={yuan} arrows={[.33,.78]}/>
        <Along d={route} at={at}>
          {main ? <Ranks color={yuan}/> : <g transform="scale(.84)"><Rider color={yuan} right={northRoad===route}/></g>}
        </Along>
      </g>)}
    {departed && <Gap x={531} y={463}/>}
    {stalled && <Gap x={923} y={242}/>}
    {risk && <Mark x={north?642:1146} y={north?823:234}/>}
    <Cue text={stalled ? "粮道受阻" : north ? "主力向北" : "主力向南"}/>
  </svg>;
}

const retreat="M817 468Q533 561 360 638T35 891";
const charge="M608 563Q809 463 844 377";
const meet="M618 706Q844 675 901 601";
const join="M618 706Q689 591 720 446";
const ride="M1374 706C1119 635 1380 597 1030 506";
function Gate(v:PassageView) {
  const id=useId();
  const {behind,attackers,detachment,riders,threatened}=atGate(v);
  const risk=v.layer==="risk", supply=v.layer==="supply";
  return <svg className="dj-art" viewBox="0 0 1536 1024" role="img" aria-label={"情境推想 · "+gate.brief(v)}>
    <image href={stockade} width="1536" height="1024"/>
    <defs>
      <radialGradient id={id}>
        <stop stopColor="#13223c"/><stop offset=".6" stopColor="#233346" stopOpacity=".7"/>
        <stop offset="1" stopColor="#394d61" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="1540" cy="761" rx="541" ry="549" fill={"url(#"+id+")"} opacity={risk ? .92 : .57}/>
    <g opacity={supply||threatened ? 1 : .75}>
      <Route d={retreat} color={grain} arrows={[.35,.68,.9]} dash/>
      {supply && <Along d={retreat} at={.57}><Wagon color={grain}/></Along>}
    </g>
    <Route d={charge} color={cao} arrows={[.54]}/>
    <Route d={v.plan===0?meet:join} color={cao} arrows={[.55]}/>
    <Route d={ride} color={yuan} arrows={[.36,.85]}/>
    {threatened && <Gap x={837} y={537}/>}
    {risk && <Mark x={1417} y={516}/>}
    <Along d={charge} at={attackers}><Ranks color={cao}/></Along>
    <Along d={v.plan===0?meet:join} at={detachment}>
      <g transform={behind?"rotate(23) scale(.84)":"scale(.83)"}><Ranks color={cao}/></g>
    </Along>
    <Along d={ride} at={riders}><Rider color={yuan}/></Along>
    <Cue text={threatened?"岔口告急":behind?"岔口有人接应":"后路未设防"}/>
  </svg>;
}

export default function WuchaoTable({index,seat,table}:{index:4|5;seat:string;table:Table}) {
  const isYuan=seat==="yuan";
  const scenario=index===4 ? (isYuan?nightPatrol:nightRaid) : (isYuan?relief:gate);
  return <PassageTable seat={seat} table={table} scenario={scenario} Field={index===4?Night:isYuan?Relief:Gate}/>;
}
