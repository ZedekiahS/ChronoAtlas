import { useState } from "react";
import { Maximize2, Minimize2, Route, TriangleAlert, Truck } from "lucide-react";
import type { Table } from "./sandTable";
import ravine from "../assets/battles/yinping/ground.webp";
import gate from "../assets/battles/jiange/ground.webp";
import column from "../assets/battles/jiange/assault.webp";
import "./shu-pass-table.css";

type Layer = "move" | "supply" | "risk";
type Trial = { layer: Layer; tried: boolean };

// Keep the 1200 × 760 coordinates of scripts/paint/battles.mjs. The two windows
// look across the trail and into the pass, not down on a shared horizontal plane.
function Party({ x, y, load }: { x: number; y: number; load: boolean }) {
  return <g transform={`translate(${x} ${y})`} stroke="#301f18" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-5 -1L0 -13L6 -1M-6 -19L8 -12L11 -2" strokeWidth="4" fill="none"/>
    <path d="M-6 -21L2 -21L5 -9H-8Z" fill="#c14220" strokeWidth="2"/>
    <circle cx="0" cy="-25" r="4" fill="#f0b575" strokeWidth="2"/>
    <path d="M-6 -26Q-2 -36 4 -28L7 -26Z" fill="#442f24" strokeWidth="2"/>
    {load ? <path d="M-14 -25H-4V-11H-16Z" fill="#ffd074" strokeWidth="2"/>
      : <path d="M7 0L11 -37" strokeWidth="2"/>}
  </g>;
}

function Yinping({ layer, tried }: Trial) {
  const gap = tried ? 400 : 193;
  const load = layer === "supply";
  return <svg className="sp-art" viewBox="0 80 800 680" preserveAspectRatio="none" role="img"
    aria-label={tried ? "试接第一道断崖后，纵队在下一道深沟前停下。" : "崖腰小径被深谷切断，前队无路可走。远处崖下是河谷。"}>
    <defs>
      <linearGradient id="sp-depth" x2="0" y2="1">
        <stop stopColor="#172728" stopOpacity=".15"/>
        <stop offset=".58" stopColor="#091c1d" stopOpacity=".65"/>
        <stop offset="1" stopColor="#193730" stopOpacity=".24"/>
      </linearGradient>
      <linearGradient id="sp-haze">
        <stop stopColor="#f3edd8" stopOpacity="0"/><stop offset="1" stopColor="#f3edd8" stopOpacity=".87"/>
      </linearGradient>
    </defs>
    <image href={ravine} width="1200" height="760"/>
    <path d="M0 477L90 461L181 489L207 490L300 460L384 492L417 492L500 482L590 518L640 543L648 666L490 740L410 772H0Z" fill="url(#sp-depth)"/>
    <path d="M493 80H800V704Q760 624 662 654T493 80Z" fill="url(#sp-haze)" opacity={layer === "risk" ? 1 : .42}/>
    {/* No route across a cleft. A hypothetical gallery only reaches the next ledge. */}
    {tried && <g transform="translate(161 476)" stroke="#432b1a" strokeWidth="3">
      <path d="M0 22L32 7L60 26M0 0H66V9H0Z" fill="#955525"/>
      <path d="M0 2H66" stroke="#f5ca78" strokeWidth="6" strokeDasharray="6 2"/>
      <path d="M1 0V-16Q31 -8 65 -16V0M31 -11V4" fill="none" strokeWidth="2"/>
    </g>}
    <path d={tried ? "M0 474Q82 441 164 481H224Q292 442 371 481" : "M0 474Q82 441 164 481"}
      className="sp-trail" fill="none" stroke={load ? "#005462" : "#a73115"} strokeWidth="6" strokeDasharray="10 9"/>
    {[[14,464],[38,459],[63,455],[87,453],[111,456],[134,463],[158,472],
      ...tried ? [[222,472],[246,462],[271,455],[299,451],[322,455],[345,463],[366,473]] : []]
      .map(([x,y]) => <Party key={x} x={x} y={y} load={load}/>)}
    <g stroke="#fff0bd" strokeWidth="2" fill="#98371f">
      <path d="M124 456V390" stroke="#392516" strokeWidth="4"/>
      <path d="M124 391Q110 387 88 400L98 409L91 418L124 413Z"/>
    </g>
    <g transform={`translate(${gap} 421)`}>
      <path d="M0 -78V-20M0 20V49" className="sp-pointer"/>
      <circle r="18" fill="#8e2714" stroke="#fff3ca" strokeWidth="3"/>
      <path d="M-8 -8L8 8M8 -8L-8 8" stroke="#fff4cf" strokeWidth="5"/>
      <path d="M0 90V210" className="sp-pointer" strokeDasharray="6 5"/>
      <path d="M-10 196L0 213L10 196" className="sp-pointer"/>
    </g>
    {layer === "risk" && <path d="M426 485Q518 444 592 514L623 633L640 601M623 633L600 615"
      fill="none" stroke="#ffda76" strokeWidth="5" strokeDasharray="10 9"/>}
  </svg>;
}

function Jiange({ layer, tried }: Trial) {
  return <svg className="sp-art" viewBox="170 20 860 731" preserveAspectRatio="none" role="img"
    aria-label={tried ? "两翼增援挤在谷外，能正面接敌的仍然只有中间一列。" : "两壁陡立，姜维列营横封谷口，钟会大军沿一条窄路仰攻。"}>
    <defs>
      <linearGradient id="sp-shadow">
        <stop stopColor="#1c2b26" stopOpacity="0"/>
        <stop offset="1" stopColor="#10201e" stopOpacity=".64"/>
      </linearGradient>
    </defs>
    <image href={gate} width="1200" height="760"/>
    {/* Darken the two faces that fall directly into the throat of the pass. */}
    <g fill="url(#sp-shadow)">
      <path d="M330 172L440 196L530 226L532 462L490 452L476 430L430 372L350 316Z"/>
      <path transform="translate(1194 0) scale(-1 1)" d="M344 202L454 180L534 214L532 462L490 452L478 428L424 360L344 312Z"/>
    </g>
    {layer === "risk" && <g fill="#a3391d" fillOpacity=".36" stroke="#ffde8a" strokeWidth="3" strokeDasharray="8 6">
      <path d="M508 210L543 463L635 568Z"/><path d="M700 202L651 466L554 563Z"/>
    </g>}
    <image href={column} x="440" y="420" width="330" height="250"/>
    {tried && <g className="sp-reserves">
      {[0,1,2,3].map(row => <g key={row} transform={`translate(0 ${row*17})`}>
        {Array.from({length: 11+row*2}, (_,i) => <Party key={i} x={592 + (i-5-row)*20} y={659} load={false}/>)}
      </g>)}
    </g>}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M533 405Q598 421 661 405" stroke="#362213" strokeWidth="13"/>
      <path d="M533 405Q598 421 661 405" stroke="#ffd361" strokeWidth="7"/>
      <path d="M597 122V273" className="sp-pointer"/>
      <path d="M540 447V424H654V447M540 436H654M540 436L553 425M540 436L553 447M654 436L641 425M654 436L641 447"
        className="sp-pointer"/>
      {layer !== "risk" && [-1,1].map(d => <g key={d} transform={`translate(595 0) scale(${d} 1)`}>
        <path d="M226 684Q85 627 52 469L41 502M52 469L76 495" stroke="#fff3ce" strokeWidth="11"/>
        <path d="M226 684Q85 627 52 469L41 502M52 469L76 495" stroke={layer === "supply" ? "#005462" : "#952e17"}
          strokeWidth="6" strokeDasharray="11 8" className="sp-trail"/>
      </g>)}
    </g>
  </svg>;
}

export default function ShuPassTable({ table }: { table: Table }) {
  const [layer, setLayer] = useState<Layer>("move");
  const [focus, setFocus] = useState<number | null>(null);
  const [bridged, bridge] = useState(false);
  const [reinforced, reinforce] = useState(false);
  const [site, setSite] = useState<number | null>(null);
  const { title, plans, points, mist } = table;
  function point(i: number, x: number, y: number, text = points[i][0]) {
    return <button type="button" className={i === 1 ? "sp-point sp-break" : "sp-point"} style={{left:x+"%",top:y+"%"}} aria-pressed={site === i}
      onClick={() => setSite(site === i ? null : i)}>{text}</button>;
  }
  function view(mode: Layer) {
    setLayer(mode);
    setSite(null);
  }
  return <div className="bt-sheet sp-sheet">
    <div className="sp-toolbar">
      <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
      <div className="bt-tools" role="group" aria-label="查看图层">
        <button type="button" aria-pressed={layer === "move"} onClick={() => view("move")}><Route/>调动</button>
        <button type="button" aria-pressed={layer === "supply"} onClick={() => view("supply")}><Truck/>补给接应</button>
        <button type="button" aria-pressed={layer === "risk"} onClick={() => view("risk")}><TriangleAlert/>风险</button>
      </div>
    </div>
    <div className="sp-pair" data-single={focus !== null}>
      {plans.map((plan,i) => {
        if (focus !== null && focus !== i) return null;
        const trail = i === 0;
        const tried = trail ? bridged : reinforced;
        const current = site !== null && (trail ? site <= 2 : site >= 3) ? site : null;
        const line = trail ? "头一道沟接上了，下一处又断了。若一路都要架栈，行粮能撑到江油吗？"
          : "援兵已经赶到，关前仍只有这一条窄路。后排的人使不上力，却一样要吃粮。";
        return <section key={i} className="sp-panel" aria-label={plan.name}>
          <div className="sp-head">
            <strong><b>{trail ? "甲" : "乙"}</b>{plan.name}</strong>
            <span>{trail ? "绕向江油" : "会师剑阁"}</span>
            <button type="button" onClick={() => {setFocus(focus === i ? null : i); setSite(null);}}>
              {focus === i ? <><Minimize2/>对照</> : <><Maximize2/>放大</>}
            </button>
          </div>
          <div className="sp-window">
            {trail ? <>
              <Yinping layer={layer} tried={tried}/>
              {point(0, 14, 76, "阴平来路")}
              {point(1, tried ? 50 : 24, 36, tried ? "又遇断崖" : "崖路中断")}
              {point(2, 82, 25, "江油方向？")}
            </> : <>
              <Jiange layer={layer} tried={tried}/>
              {point(4, 49.6, 12, "剑阁 · 姜维守险")}
              {point(3, 20, 68, tried ? "援兵受阻" : "钟会军")}
            </>}
          </div>
          <div className="sp-explain">
            <p aria-live="polite">{current !== null ? <><b>{points[current][0]}</b>{points[current][4]}</>
              : layer !== "move" ? plan[layer] : tried ? line : points[trail ? 1 : 4][4]}</p>
            <button type="button" aria-pressed={tried} onClick={() => {
              view("move");
              if (trail) bridge(!tried); else reinforce(!tried);
            }}>{trail ? (tried ? "撤去栈桥" : "试搭一段栈桥") : (tried ? "撤回援兵" : "再添一军")}</button>
          </div>
        </section>;
      })}
    </div>
    <p className="bt-foot"><b>尚不清楚</b>{focus === 1 ? "谷道里能同时送上多少援兵和粮草？" : mist}
      <span>地势据《邓艾传》《姜维传》示意，断口、阵位与人数均属推想。预演不下令。</span></p>
  </div>;
}
