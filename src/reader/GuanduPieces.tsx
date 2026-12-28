import type { ReactNode } from "react";

const paper="#fff1cd", ink="#382512";

export function Along({d,at,children,arrow=false}:{d:string;at:number|string;children:ReactNode;arrow?:boolean}) {
  return <g className={arrow?"dj-arrow":"dj-march"} style={{offsetPath:'path("'+d+'")',offsetDistance:typeof at==="string" ? at : at*100+"%"}}>{children}</g>;
}

export function Route({d,color,arrows,reverse=false,dash=false}:{d:string;color:string;arrows:number[];reverse?:boolean;dash?:boolean}) {
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke={ink} strokeWidth="21" opacity=".5"/>
    <path d={d} stroke={paper} strokeWidth="16"/>
    <path d={d} stroke={color} strokeWidth="10" strokeDasharray={dash ? "15 14" : undefined}/>
    {arrows.map(t=><Along key={t} d={d} at={t} arrow>
      <path d="M-19 -16L23 0L-19 16L-10 0Z" fill={color} stroke={paper} strokeWidth="3" transform={reverse?"rotate(180)":undefined}/>
    </Along>)}
  </g>;
}

export function Rider({color,right=false}:{color:string;right?:boolean}) {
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

export function Wagon({color}:{color:string}) {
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
