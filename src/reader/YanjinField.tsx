import ground from "../assets/battles/yanjin.jpg";
import PassageTable from "./PassageTable";
import type { Table } from "./sandTable";
import { useId, type ReactNode } from "react";
import { crossing, landing, slope, yanjin } from "./yanjinTerrain";
import type { PassageView } from "./passageTypes";

const paper="#fff1cd", ink="#382512", cao="#9e321e", yuan="#593e8c", jade="#076054";

function Along({d,at,children,arrow=false}:{d:string;at:number|string;children:ReactNode;arrow?:boolean}) {
  return <g className={arrow?"dj-arrow":"dj-march"} style={{offsetPath:'path("'+d+'")',offsetDistance:typeof at==="string" ? at : at*100+"%"}}>{children}</g>;
}

function Route({d,color,arrows,reverse=false,dash=false}:{d:string;color:string;arrows:number[];reverse?:boolean;dash?:boolean}) {
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke={ink} strokeWidth="21" opacity=".5"/>
    <path d={d} stroke={paper} strokeWidth="16"/>
    <path d={d} stroke={color} strokeWidth="10" strokeDasharray={dash ? "15 14" : undefined}/>
    {arrows.map(t=><Along key={t} d={d} at={t} arrow>
      <path d="M-19 -16L23 0L-19 16L-10 0Z" fill={color} stroke={paper} strokeWidth="3" transform={reverse?"rotate(180)":undefined}/>
    </Along>)}
  </g>;
}

function Rider({color,right=false}:{color:string;right?:boolean}) {
  return <g transform={right?"scale(-1 1)":undefined} stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <ellipse rx="48" ry="8" fill={ink} opacity=".33"/>
    <path d="M-18 -23L-43 -13L-51 0M-15 -23L-5 -3M16 -26L38 -6L42 -2M12 -23L3 -8L3 0" strokeWidth="6" fill="none"/>
    <path d="M-34 -50L-46 -61L-45 -46L-60 -30L-54 -26L-39 -33L-27 -17Q6 -7 27 -19Q38 -29 54 -11Q52 -34 32 -34L17 -39H-15L-28 -49Z" fill="#ba7441"/>
    <path d="M-15 -41H12L10 -23L-12 -24Z" fill={color} stroke={paper}/>
    <path d="M0 -62L-9 -60L-15 -43L0 -41L-8 -21M-5 -48L-30 -43" strokeWidth="7" fill="none"/>
    <path d="M-16 -44L-10 -62H6L13 -42Z" fill={color}/>
    <circle cx="-6" cy="-69" r="9" fill="#efc381"/>
    <path d="M-18 -69Q-7 -92 5 -69Z" fill={color}/>
    <path d="M8 -35L30 -104" fill="none" strokeWidth="4"/>
    <path d="M28 -100L73 -91L55 -82L64 -73L20 -77Z" fill={color} stroke={paper}/>
  </g>;
}

function Wagon({color}:{color:string}) {
  return <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
    <ellipse rx="57" ry="7" fill={ink} opacity=".24"/>
    <path d="M-50 -15L42 -21L49 -39L-25 -38L-22 -15Z" fill={color} stroke={paper}/>
    <path d="M-16 -38V-55H-4V-67L21 -65L22 -55H40V-38Z" fill="#ebba64"/>
    <path d="M-3 -55H25M5 -55V-38M27 -55V-38" fill="none"/>
    {[-14,30].map(x=><g key={x} transform={`translate(${x} -12)`}><circle r="14" fill="#ffe0a0"/><path d="M-11 0H11M0 -11V11"/></g>)}
    <circle cx="-50" cy="-39" r="8" fill="#f2cb83"/>
    <path d="M-54 -31L-60 -12L-47 -13L-44 -28ZM-55 -11L-64 0M-49 -12L-42 0" fill={color}/>
  </g>;
}

function FerryBank() {
  const id=useId(), fill=(s:string)=>"url(#"+id+s+")";
  return <>
    <defs>
      <linearGradient id={id+"plain"} x2=".35" y2="1">
        <stop stopColor="#c6c695"/><stop offset=".3" stopColor="#e8d6a6"/><stop offset=".76" stopColor="#e9d7a9"/><stop offset="1" stopColor="#aca566"/>
      </linearGradient>
      <linearGradient id={id+"water"} x2=".06" y2="1">
        <stop stopColor="#a4c3a7"/><stop offset=".42" stopColor="#4c8481"/><stop offset=".75" stopColor="#528f8e"/><stop offset="1" stopColor="#a4cca7"/>
      </linearGradient>
      <pattern id={id+"grass"} width="66" height="39" patternUnits="userSpaceOnUse">
        <path d="M10 9l-3 -4m4 4l2 -5M38 30h8M25 16h9" stroke="#706e38" opacity=".38" strokeWidth="1.7"/>
        <path d="M48 10h9M14 29h7M6 10h9" stroke="#fff1c9" strokeWidth="2"/>
      </pattern>
      <g id={id+"willow"} stroke="#414223" strokeWidth="2">
        <ellipse rx="27" ry="5" cx="10" opacity=".25"/>
        <path d="M-4 0L3 -54L4 0" fill="#57422c"/>
        <path d="M-24 -17Q-31 -43 -12 -64Q-5 -75 4 -65Q20 -67 24 -27L26 -11L11 -38L11 -16L2 -35L-8 -18L-7 -42Z" fill="#4c6743"/>
        <path d="M-19 -37Q-16 -56 2 -62L-2 -53L9 -59L15 -43L6 -48L-11 -36L-9 -48Z" stroke="none" fill="#99a252"/>
      </g>
      <g id={id+"tent"} stroke={ink} strokeWidth="3">
        <path d="M-50 3L-18 -40H9L54 3L-8 9Z" fill="#d9a970"/>
        <path d="M-50 3L-18 -40L9 6L-8 9Z" fill="#fff2ce"/>
        <path d="M-31 5L-18 -21L-10 7Z" fill="#362b1c"/>
      </g>
      <g id={id+"granary"} stroke={ink} strokeWidth="3">
        <path d="M-36 -43H36V-7Q0 3 -36 -7Z" fill="#c68943"/>
        <path d="M-48 -37L-3 -78L51 -35Q5 -20 -48 -37Z" fill="#edc479"/>
        <path d="M-29 -40L-3 -78L27 -39M-3 -30V-5M-36 -19H37" fill="none"/>
      </g>
    </defs>
    <rect width="1200" height="800" fill={fill("plain")}/>
    <path d="M0 94L78 28L214 66L281 22L380 48L548 0L679 50L719 25L890 86L991 38L1200 99V0H0Z" fill="#76886a" opacity=".52"/>
    <path d="M-20 175L177 113L382 140L611 85L802 42L1026 117L1240 134M-40 713L183 689L364 743L661 760L1005 668L1230 710" fill="none" stroke="#968945" strokeWidth="50" strokeDasharray="4 9" opacity=".4"/>
    <rect width="1200" height="800" fill={fill("grass")}/>
    <path d="M1200 560Q973 542 764 577Q551 624 388 625L-10 601M555 506Q422 668 116 811" fill="none" stroke="#b98b55" strokeWidth="37"/>
    <path d="M1200 560Q973 542 764 577Q551 624 388 625L-10 601M555 506Q422 668 116 811" fill="none" stroke="#f9dfac" strokeWidth="31"/>
    <path d="M-20 295Q168 236 420 301T832 310Q1046 247 1240 278V454Q1099 437 965 466Q647 535 380 454Q233 402 -20 454Z"
      fill={fill("water")} stroke="#d0b474" strokeWidth="23"/>
    {Array.from({length:6},(_,i)=><path key={i} transform={`translate(0 ${i*21})`}
      d="M0 305Q209 264 406 329T861 340T1200 303" stroke="#d9efcb" strokeWidth={i%2+2} fill="none" opacity=".58" strokeDasharray={`${35+i*9} 33 12 61`}/>)}
    <g stroke="#fff7da" strokeWidth="5" fill="none" opacity=".86">
      <path d="M80 344H236L212 326M236 344L212 362M883 396L1062 368L1038 357M1062 368L1044 389"/>
    </g>
    {[[20,255],[128,190],[868,175],[1081,224],[110,568],[432,753],[1080,755],[822,771]].map(([x,y],i)=>
      <g transform={`translate(${x} ${y})`} key={i}>{[0,1,2,3,4].map(j=><use key={j} href={"#"+id+"willow"} transform={`translate(${j*21} ${(17*j)%31}) scale(${.64+(j*7%4)*.15})`}/>)}</g>)}
    {[0,1,2,3,4].map(i=><use key={i} href={"#"+id+"tent"} x={221+(i%3)*83+(i>2?49:0)} y={137+(i>2?49:0)}/>)}
    {[0,1,2].map(i=><use key={i} href={"#"+id+"granary"} x={939+i*73} y={198-(i%2)*35}/>)}
    {[302,470].map(y=><g key={y} transform={`translate(545 ${y})`} stroke="#533f25" strokeWidth="4">
      <path d="M-62 0H62V36H-62Z" fill="#cd9b61"/>
      <path d="M-61 12H62M-61 24H62M-44 -12V44M45 -12V44" fill="none"/>
    </g>)}
  </>;
}

const landingPath = "M546 251V501";
const guandu = landingPath+"Q451 644 242 712";
const chase = landingPath+"Q693 519 864 586";
const supplyRoad = "M944 200Q757 135 574 265";
const carts = "M1084 557Q865 545 628 606T260 613";

function Ferry({v}:{v:PassageView}) {
  const {pursue,fallBack,lead,army,grain} = crossing(v);
  const line = pursue ? chase : guandu;
  const risk = v.layer==="risk";
  function riders(at:number,main:boolean) {
    const sailing = at>78 && at<landing-22;
    return <Along d={line} at={at+"px"}>
      <g transform={main && !at?"translate(-163 -15)":undefined}>
        {main && <g transform="translate(-48 -20) scale(.7)"><Rider color={yuan}/></g>}
        <Rider color={yuan} right={pursue!==(!main && fallBack)}/>
        {sailing && <path d="M-96 -20Q-20 -7 62 -20L38 9H-64Z" fill="#845333" stroke={paper} strokeWidth="5"/>}
      </g>
    </Along>;
  }
  return <>
    <FerryBank/>
    {risk && <path d="M18 410L700 433L1190 413V800H17Z" fill="#253b3d" opacity=".21"/>}
    <g opacity={v.layer==="supply" ? .43:1}>
      <Route d={line} color={yuan} reverse={fallBack} arrows={fallBack&&pursue?[.57,.88]:[.25,.57,.86]}/>
      {fallBack && pursue && <Route d={landingPath} color={yuan} arrows={[.43]}/>}
    </g>
    <Route d={supplyRoad} color={jade} dash arrows={[.5]}/>
    <Along d={supplyRoad} at={grain}><Wagon color={jade}/></Along>
    <Along d={carts} at={v.phase*.069}><Wagon color={cao}/></Along>
    {riders(army,true)}
    {riders(lead,false)}
    {(risk || fallBack) && <ellipse cx={pursue?546:367} cy={pursue?446:620} rx="110" ry={pursue?137:87}
      stroke="#af3815" strokeWidth="7" strokeDasharray="17 12" fill="#bc5b1517"/>}
    {fallBack && pursue && <g transform="translate(546 467)" strokeLinecap="round">
      <path d="M-18 -19L18 19M18 -19L-18 19" stroke={paper} strokeWidth="23"/>
      <path d="M-18 -19L18 19M18 -19L-18 19" stroke="#9a270e" strokeWidth="13"/>
    </g>}
  </>;
}

// The camp and the road are on different levels. Both the column withdrawing
// to the gate and traffic from the carts use the same winding track.
const uphill = "C462 422 452 413 473 385C508 347 391 344 417 305C439 274 458 267 373 246S335 220 287 195";
const climb = "M505 449"+uphill;
const charge = "M505 449Q574 480 594 530T785 543";
const freight = "M1095 642Q804 628 612 634C580 586 612 549 594 508Q567 472 505 449"+uphill;
const advance = "M1070 190C1118 272 1092 289 1043 362";
const turn = advance+"Q945 426 1038 484T959 582";
const direct = advance+"Q899 499 669 531";

function Hillside({v}:{v:PassageView}) {
  const {ride,wait,convoy,pursuit,scatter}=slope(v);
  const vision=v.layer==="risk";
  const route=wait?charge:climb;
  const id=useId();
  const danger=!wait ? [872,638] : v.pressure ? [603,504] : [932,540];
  return <>
    <image href={ground} width="1200" height="800"/>
    <defs>
      <mask id={id}>
        <rect width="1200" height="800" fill="white"/>
        <path d="M167 99L1151 151Q1167 407 831 525Z" fill="black"/>
      </mask>
    </defs>
    {vision && <rect width="1200" height="800" fill="#172d30" mask={"url(#"+id+")"} opacity=".37"/>}
    <path d="M167 99L1151 151Q1167 407 831 525Z" stroke="#ffffd4" strokeWidth="4" strokeDasharray="13 9"
      fill="#fff6b0" opacity={vision ? .85:.42} fillOpacity={vision ? .35:.18}/>
    <circle cx="167" cy="99" r="30" stroke="#fff1a7" strokeWidth="5" fill="none"/>
    <Route d={wait?"M1095 642Q901 632 776 634":freight} color={jade} arrows={wait?[.46]:[.28,.57,.84]} dash/>
    <g opacity={v.layer==="supply" ? .27:1}>
      {(!wait || v.phase===3 && scatter) && <Route d={route} color={cao} arrows={[.32,.8]}/>}
      {wait && !ride && <ellipse cx="505" cy="448" rx="88" ry="52" fill="#a2351929" stroke={paper} strokeWidth="5" strokeDasharray="14 8"/>}
    </g>
    {vision && <ellipse cx={danger[0]} cy={danger[1]} rx="133" ry="71" stroke="#fff4bc" strokeWidth="6" strokeDasharray="17 11" fill="#94220e4d"/>}
    <g opacity={v.layer==="supply" ? .61:1}>
      <Along d={route} at={ride}>
        <g transform={wait && !ride?"translate(-47 -8) scale(.65)":"translate(43 -11) scale(.62)"}><Rider color={cao} right={wait}/></g>
        <Rider color={cao} right={wait}/>
      </Along>
      <Along d={v.pressure?direct:turn} at={pursuit}>
        {[0,1,2].map(i=><g key={i} transform={`translate(${(i-1)*53} ${i===1 ? 0:scatter ? -77:-15}) scale(${i===1 ? .88:.68})`}>
          <Rider color={yuan} right={scatter && i===2}/>
        </g>)}
      </Along>
    </g>
    {[convoy,convoy-.114].map((position,i)=><Along key={i} d={freight} at={Math.max(0,position)}>
      <g transform={position<0?"translate(70 -7) scale(.6)":"scale(.86)"}><Wagon color={jade}/></g>
    </Along>)}
    <g transform={`translate(75 677)`}>
      <rect width="314" height="69" rx="8" fill="#173e3bf2"/>
      <text x="157" y="47" textAnchor="middle" fontWeight="bold" fontSize="38" fill={paper}>
        {wait ? ride ? "出击 · 逼近车队" : "待机 · 坡下留骑" : ride===1 ? "退守 · 已入营" : "收兵 · 向营垒"}
      </text>
    </g>
  </>;
}

export function YanjinField(v:PassageView) {
  return <svg className="dj-art" viewBox="0 0 1200 800" role="img" aria-label={"情境推想 · "+yanjin[v.seat].brief(v)}>
    {v.seat==="yuan" ? <Ferry v={v}/> : <Hillside v={v}/>}
  </svg>;
}

export default function YanjinTable({seat,table}:{seat:string;table:Table}) {
  return <PassageTable key={seat} seat={seat} table={table} scenario={yanjin[seat]} Field={YanjinField}/>;
}
