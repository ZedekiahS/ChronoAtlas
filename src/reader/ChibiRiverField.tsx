import { useId } from "react";
import river from "../assets/battles/river/ground.webp";
import { briefing, crossing, type Conditions, type Layer, type Phase, type Point } from "./chibiTerrain";

const paper="#fff2cd", wu="#174e8b", wei="#ad3216", jade="#006056";
type Props = {
  bank:"north"|"south"; plan:number; phase:Phase; layer:Layer; conditions:Conditions;
};

function Hull({ink,large=false,hidden=false}:{ink:string;large?:boolean;hidden?:boolean}) {
  return <g stroke="#2e251c" strokeWidth="3.6" strokeLinejoin="round">
    <path d="M-66 4Q-27 13 54 5M-37 13H11" fill="none" stroke="#d9f1df" strokeWidth="3"/>
    <path d="M-54 -24Q-8 -12 56 -25L38 -3H-36Z" fill="#965231" stroke={paper} strokeWidth="7"/>
    <path d="M-54 -24Q-8 -12 56 -25L38 -3H-36Z" fill="#995936"/>
    <path d="M-38 -15L39 -15" stroke="#edbe7d"/>
    {large && <>
      <path d="M-34 -23L-28 -46H16L28 -21Z" fill={hidden ? "#635748" : "#cda06a"}/>
      <path d="M-13 -45V-22M6 -45L9 -22" stroke="#433326"/>
    </>}
    {!hidden && !large && <path d="M-6 -25L-37 5M11 -25L-17 5M26 -25L3 5" stroke={paper}/>}
    <path d="M27 -22V-88" strokeWidth="5"/>
    <path d="M26 -86Q3 -91 -16 -81L-6 -68L-18 -53Q4 -63 26 -55Z" fill={ink} stroke={paper}/>
    {hidden && <text x="6" y="-62" textAnchor="middle" stroke="none" fontWeight="bold" fontSize="30" fill={paper}>?</text>}
  </g>;
}

// Stretch only the open water (y=324..496), never a second copy of either fleet.
function Shores({north}:{north:boolean}) {
  const id = useId();
  return <>
    <defs>
      <image id={id+"-shore"} href={river} width="1200" height="760"/>
      <linearGradient id={id+"-haze"} x2="0" y2="1">
        {north ? <>
          <stop offset=".53" stopColor="#173e47" stopOpacity="0"/>
          <stop offset=".72" stopColor="#1e454d" stopOpacity=".84"/>
          <stop offset=".81" stopColor="#163b42"/>
          <stop offset="1" stopColor="#102f35"/>
        </> : <>
          <stop stopColor="#1e3e45" stopOpacity=".91"/>
          <stop offset=".16" stopColor="#34575f" stopOpacity=".37"/>
          <stop offset=".36" stopColor="#215054" stopOpacity="0"/>
        </>}
      </linearGradient>
    </defs>
    <use href={"#"+id+"-shore"} y="113"/>
    <svg width="1200" height="210" overflow="hidden"><use href={"#"+id+"-shore"} y="-118"/></svg>
    <svg y="206" width="1200" height="403" viewBox="0 324 1200 172" preserveAspectRatio="none" overflow="hidden">
      <use href={"#"+id+"-shore"}/>
    </svg>
    <rect width="1200" height="800" fill={`url(#${id}-haze)`}/>
    {north && <g fill="none" stroke="#b2cdd0" opacity=".19" strokeWidth="4">
      {[0,1,2].map(i=><path key={i} transform={`translate(${i*133} ${i*43})`} d="M-300 673Q60 645 300 677T1040 652M158 680Q365 696 626 679"/>)}
    </g>}
  </>;
}

function Weather({along,fast}:Conditions) {
  return <g strokeLinecap="round" fill="none">
    <g transform={along ? "translate(148 310)" : "translate(148 330) rotate(-90)"} stroke="#ffdc83" strokeWidth="7">
      <path d="M-61 0H65L43 -18M65 0L43 18M-43 -17H20M-55 16H10" stroke="#173a43" strokeWidth="14"/>
      <path d="M-61 0H65L43 -18M65 0L43 18M-43 -17H20M-55 16H10"/>
    </g>
    {[0,1,2].map(i=><g key={i} transform={`translate(${i===0 ? 67 : 984} ${i===0 ? 480 : 475+i*32})`} opacity={i===0 ? 1 : .63}>
      <path d="M0 0Q38 -11 80 0T168 0" stroke="#244954" strokeWidth="9"/>
      <path className={fast ? "cb-rapid" : "cb-flow"} d="M0 0Q38 -11 80 0T168 0" stroke="#b8fffa" strokeWidth="6" strokeDasharray="25 14"/>
      <path d="M150 -13L172 -1L154 17" stroke="#d1fff9" strokeWidth="6"/>
      {fast && <path d="M122 -10L144 2L126 20" stroke="#d1fff9" strokeWidth="6"/>}
    </g>)}
  </g>;
}

function Course({track,ink,phase,cargo=false}:{track:Point[];ink:string;phase:Phase;cargo?:boolean}) {
  return <g strokeLinejoin="round" fill="none">
    {track.slice(1).map(([x,y],i)=>{
      const [a,b] = track[i];
      if (a===x && b===y) return null;
      const d = `M${a} ${b}L${x} ${y}`;
      return <g key={i} opacity={i>=phase && phase>0 && phase<3 ? .62 : 1}>
        <path d={d} stroke="#29332e" strokeWidth="22" opacity=".57"/>
        <path d={d} stroke={paper} strokeWidth="17"/>
        <path d={d} stroke={ink} strokeWidth="11" strokeDasharray={cargo ? "16 8" : undefined}/>
        {Math.hypot(x-a,y-b)>80 && <path d="M-15 -15L19 0L-15 15L-8 0Z"
          transform={`translate(${(a+x)/2} ${(b+y)/2}) rotate(${Math.atan2(y-b,x-a)*180/Math.PI})`}
          stroke={paper} strokeWidth="3" fill={ink}/>}
      </g>;
    })}
  </g>;
}

// The return leg may include a rendezvous and a turn. Ride the line we draw
// even if the reader jumps directly from the first step to the last.
function Moving({track,phase,children}:{track:Point[];phase:Phase;children:React.ReactNode}) {
  const end = phase===3 ? track.length-1 : phase;
  let distance = 0;
  for (let i=1;i<=end;i++) distance+=Math.hypot(track[i][0]-track[i-1][0],track[i][1]-track[i-1][1]);
  return <g className="dj-march cb-ship" style={{offsetPath:'path("M'+track.join("L")+'")',offsetDistance:distance+"px"}}>{children}</g>;
}

export function ChibiRiverField({bank,plan,phase,layer,conditions}:Props) {
  const north = bank==="north";
  const {main,support,watch,limit,stopped,pickup} = crossing(bank,plan,conditions);
  const returnTrack:Point[] = pickup ? [support[0],support[1],support[2],pickup,
    [Math.min(988,pickup[0]+100),470],support[3]] : support;
  const guard = !north && plan===1;
  const risk = layer==="risk";
  const ink = north ? "#644226" : wu;
  const [x,y] = main[phase];
  const [wx,wy] = watch;
  const [lx,ly] = limit;
  return <div className="cb-river">
    <svg className="dj-art" viewBox="0 0 1200 800" role="img" aria-label={briefing(bank,plan,phase,conditions)}>
      <Shores north={north}/>
      <path d={north ? `M${wx} ${wy}L280 560Q555 685 978 528Z` :
        guard ? "M940 607L505 319Q795 240 1160 349Z" : "M363 605L241 207Q604 146 1005 202Z"}
        stroke="#ffedad" strokeWidth="4" strokeDasharray="10 10" fill="#ffed99" fillOpacity={risk ? .22 : .09} opacity={risk ? 1 : .61}/>
      <Weather {...conditions}/>
      {!guard && <g opacity={layer==="supply" ? .6 : 1}>
        <path d={`M${lx-118} ${ly-23}H${wx+160}`} stroke={stopped ? wei : paper}
          strokeWidth="7" strokeDasharray="13 9"/>
        <g transform={`translate(${wx+160} ${wy+14}) scale(.73)`}>
          {north || conditions.pressure ? <Hull ink={wei}/> :
            <g stroke={paper} strokeWidth="4"><circle r="34" fill="#15353a"/><text textAnchor="middle" y="16" stroke="none" fontWeight="bold" fontSize="48" fill={paper}>?</text></g>}
        </g>
      </g>}
      <g opacity={layer==="supply" ? .39 : 1}><Course track={main} ink={ink} phase={phase}/></g>
      <g opacity={layer==="move" ? .81 : 1}><Course track={returnTrack} ink={jade} phase={phase} cargo/></g>
      {!guard && (risk || phase>=2) && <g stroke="#ffedbb" fill="none" strokeWidth="5">
        <path d={`M${x-112} 203h32m-16 0V${y}m-16 0h32`} stroke="#173131" strokeWidth="10"/>
        <path d={`M${x-112} 203h32m-16 0V${y}m-16 0h32`}/>
      </g>}
      {risk && <ellipse cx={guard ? 821 : lx} cy={guard ? 532 : ly} rx="129" ry="81" fill="#a330184d"
        stroke="#fff0ac" strokeWidth="5" strokeDasharray="16 8"/>}
      {pickup && <path transform={`translate(${pickup.join(" ")})`} d="M0 -16L16 0L0 16L-16 0Z" fill="#ffde8e" stroke="#153f39" strokeWidth="5"/>}
      <Moving track={main} phase={phase}>
        {!guard && <g transform="translate(-63 28) scale(.55)"><Hull ink={ink} hidden={north} large/></g>}
        <Hull ink={ink} hidden={north} large={!guard}/>
      </Moving>
      <Moving track={returnTrack} phase={phase}><g transform="scale(.83)"><Hull ink={jade}/></g></Moving>
    </svg>
    <span className="cb-wind">风向{conditions.along ? " →" : " ↑"}</span>
    <span className="cb-current">{conditions.fast ? "急流" : "缓流"} →</span>
    {north && <span className="cb-veil">对岸部署不明</span>}
    {!north && <span className="cb-veil cb-veil-north">营内不明</span>}
  </div>;
}
