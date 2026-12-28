import ground from "../assets/battles/baima.jpg";
import { Along, Rider, Route, Wagon } from "./GuanduPieces";
import PassageTable from "./PassageTable";
import { baima, baimaMove } from "./baimaTerrain";
import type { PassageView } from "./passageTypes";
import type { Table } from "./sandTable";

const [[cao],[jade],[yuan]]=baima.legend;
const ink="#321d12", paper="#fff0cf";

// Only the light column turns east. Both paths end short of the siege line.
const fork="C480 783 548 712 583 661";
const westRoad="C583 627 464 619 380 614C319 610 318 595 281 577";
const eastRoad="C913 594 950 601 987 588";
const turnBack="C318 595 319 610 380 614C464 619 552 639 626 635C718 629 765 627 864 604"+eastRoad;
const toCity="C617 623 740 630 864 604"+eastRoad;
const direct="M552 856"+fork+toCity;
const viaFerry="M552 856"+fork+westRoad+turnBack;
const cartRoad="M645 949C627 892 580 925 552 856"+fork;
const westBank="M966 251C793 276 446 269 270 256";
const turn=545/1264; // first leg / combined length in drawing units

function FerrySignal() {
  return <g strokeLinejoin="round">
    <ellipse cx="300" cy="437" rx="139" ry="83" fill="#fff3ab33" stroke={paper} strokeDasharray="14 10" strokeWidth="5"/>
    {[0,1].map(i=><g key={i} transform={i?"translate(228 474)":"translate(359 456) scale(.82)"} stroke={ink} strokeWidth="4">
      <path d="M-63 11H62M-30 22H53" stroke={paper} strokeLinecap="round"/>
      <path d="M-66 -28Q0 -9 70 -28L43 0H-39Z" fill="#c3874c"/>
      <path d="M-25 -18V-91" strokeWidth="6"/>
      <path d="M-25 -89L34 -79L17 -65L31 -52L-25 -58Z" fill={cao} stroke={paper}/>
      <path d="M-9 -22L4 -11M9 -23L22 -12M28 -24L41 -13"/>
    </g>)}
  </g>;
}

function NorthBank({v}:{v:PassageView}) {
  const {feint,west}=baimaMove(v);
  const status = v.phase<2 ? "北岸动向未明" : !west ? "若兵留黎阳" : feint ? "若分兵向西" : "若只派哨骑";
  return <g>
    {west>0 && <g opacity=".7">
      <path d={westBank} pathLength="100" stroke={yuan} fill="none" strokeWidth="19" opacity=".28"
        strokeDasharray={west*100+" 100"}/>
      <path d={westBank} pathLength="100" stroke={paper} fill="none" strokeWidth="8"
        strokeDasharray={"1.35 1.15 ".repeat(Math.floor(west*40))+"0 100"}/>
    </g>}
    <Along d={westBank} at={west}>
      <ellipse rx="105" ry="79" cy="-46" fill={yuan} fillOpacity=".28" stroke={paper} strokeWidth="5" strokeDasharray="12 8"/>
      <g opacity=".74">
        {(feint || !west) && <g transform="translate(39 -17) scale(.82)"><Rider color={yuan}/></g>}
        <g transform="translate(-24 4)"><Rider color={yuan}/></g>
      </g>
      <circle cx="-82" cy="-104" r="32" fill={yuan} stroke={paper} strokeWidth="4"/>
      <text x="-82" y="-87" textAnchor="middle" fill={paper} fontWeight="bold" fontSize="48">?</text>
    </Along>
    <g transform="translate(70 28)">
      <rect width="320" height="76" rx="8" fill="#241e3be8"/>
      <text x="160" y="54" textAnchor="middle" fontWeight="bold" fontSize="44" fill={paper}>{status}</text>
    </g>
  </g>;
}

function BaimaField(v:PassageView) {
  const {feint,approach,east,wagons,showBoats}=baimaMove(v);
  const supply=v.layer==="supply", risk=v.layer==="risk";
  const column=feint ? viaFerry : direct;
  const baggage=cartRoad+(feint ? westRoad : toCity);
  const at=feint ? turn*approach+(1-turn)*east : approach;
  return <svg className="dj-art" viewBox="0 0 1536 1024" role="img" aria-label={"情境推想 · "+baima.brief(v)}>
    <image href={ground} width="1536" height="1024"/>
    <path d="M0 0H1536V310C1320 265 1105 361 928 333S507 369 276 327Q118 297 0 319Z" fill="#242338" opacity={risk ? .53 : .22}/>
    <text x="764" y="422" fill={paper} stroke="#1e4144" strokeWidth="8" paintOrder="stroke"
      fontWeight="bold" fontSize="56" textAnchor="middle">黄　河</text>
    <NorthBank v={v}/>
    <path d="M1135 508C991 519 995 742 1136 759Q1300 791 1490 731" stroke={yuan} fill="none"
      strokeWidth="14" strokeDasharray="26 11"/>
    {[[1052,661],[1260,780]].map(([x,y])=><g key={x} transform={"translate("+x+" "+y+") scale(.75)"}><Rider color={yuan}/></g>)}
    {risk && <ellipse cx={feint?1260:1166} cy={feint?639:185} rx="236" ry="150"
      stroke="#ffdb8a" strokeWidth="8" strokeDasharray="15 12" fill="#aa321b38"/>}
    {!supply && <Route d={column} color={cao}
      arrows={feint ? [.09,east ? .53 : .32,.77,.92] : [.19,.68]}/>}
    {supply && <Route d={baggage} color={jade} arrows={[.33,.72]} dash/>}
    {showBoats && <FerrySignal/>}
    <Along d={baggage} at={wagons*(feint ? .86 : 1)}>
      <g transform={feint?undefined:"scale(-1 1)"}><Wagon color={jade}/></g>
    </Along>
    <Along d={column} at={at}>
      <Rider color={cao} right={!feint || east>0}/>
    </Along>
  </svg>;
}

export default function BaimaTable({table}:{table:Table}) {
  return <PassageTable seat="cao" table={table} scenario={baima} Field={BaimaField}/>;
}
