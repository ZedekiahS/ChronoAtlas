import type { Detail } from "./qishanMapData";
import type { QishanSide } from "./qishanTypes";
import "./jieting-terrain.css";

type Props = {
  detail: Detail;
  focus: string;
  onFocus: (place: string) => void;
  side: QishanSide;
  plan: number;
  probe: boolean;
  preview: boolean;
};

const sites = { hill: "南山", town: "山下城", water: "取水路" };

// Separate illustration from the projected map. The sources identify the
// three features, but do not locate the water course, walls or camps.
function Landscape() {
  return <g>
    <defs>
      <linearGradient id="jt-fade" x2="0" y2="1"><stop stopColor="var(--jt-sky)" /><stop offset="1" stopColor="var(--jt-land)" /></linearGradient>
      <linearGradient id="jt-hill" x1=".2" y1="0" x2=".75" y2=".95"><stop stopColor="var(--jt-lit)" /><stop offset="1" stopColor="var(--jt-flank)" /></linearGradient>
      <path id="jt-bank" d="M-20 246Q39 251 89 234T207 229Q250 236 291 220T410 230T543 249Q595 236 648 259T743 273" />
      <linearGradient id="jt-ground" x2="0" y2="1">
        <stop stopColor="var(--jt-lit)" /><stop offset=".5" stopColor="var(--jt-land)" /><stop offset="1" stopColor="var(--jt-stone)" />
      </linearGradient>
      <MistInk />
      <linearGradient id="jt-view">
        <stop stopColor="#f5de94" stopOpacity=".22" /><stop offset="1" stopColor="#fff1ab" stopOpacity=".85" />
      </linearGradient>
      <g id="jt-fir">
        <ellipse cx="4" cy="4" rx="8" ry="1.5" fill="var(--jt-deep)" opacity=".33" />
        <path fill="var(--jt-deep)" d="M-1 -1H1V5H-1Z" />
        <path fill="var(--jt-tree)" d="M0 -19L-5 -10H-3L-7 -5L-4 -6L-8 0H8L4 -6L7 -5L3 -10H5Z" />
        <path fill="var(--jt-lit)" opacity=".5" d="M0 -19L-5 -10L-2 -11L-7 -5L-3 -7L-8 0L0 -3Z" />
      </g>
      <g id="jt-grove">
        <use href="#jt-fir" x="-11" y="4" />
        <use href="#jt-fir" transform="translate(1 0) scale(1.3)" />
        <use href="#jt-fir" x="12" y="6" />
        <use href="#jt-fir" transform="translate(24 2) scale(.8)" />
      </g>
      <g id="jt-watch" stroke="var(--jt-deep)" strokeWidth="1.5">
        <path fill="var(--jt-stone)" d="M-9 0H9L7 -7V-19H-7V-7Z" />
        <path fill="var(--jt-deep)" d="M-14 -18Q-7 -18 -4 -25H4Q7 -18 14 -18L9 -16H-9Z" />
        <path d="M-3 -14V-9M3 -14V-9M-9 -7H9M-6 -25H6" />
      </g>
      <pattern id="jt-hatch" width="5" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V9" stroke="var(--jt-deep)" strokeWidth="1.5" opacity=".4" />
      </pattern>
      <g id="jt-grass" stroke="var(--jt-flank)" strokeWidth=".9" opacity=".8">
        <path d="M-5 -4L0 0L4 -5M0 0V-7M7 -3L10 1V-4" fill="none" />
      </g>
      <path id="jt-ridge" d="M162 140L209 112L243 104L300 69L324 80L377 47L398 62L418 62L451 43L493 66L521 78L560 69L619 106L645 99L720 135V173L600 164L561 183L472 190L404 176L372 188L321 179L286 189L250 171L241 156Z" />
    </defs>
    <rect width="720" height="320" fill="url(#jt-fade)" />
    <path d="M0 77L65 40L91 48L170 10L193 28L216 24L280 61L322 46L338 49L405 20L445 36L466 32L544 65L625 28L649 44L680 37L720 59V160H0Z" fill="var(--jt-flank)" opacity=".27" />
    <path d="M170 10L143 49L109 65L155 57L193 28ZM405 20L376 51L334 64L360 46ZM625 28L620 53L568 72L602 44Z" fill="var(--jt-lit)" opacity=".65" />
    <path d="M8 48H100Q114 49 131 52H58Q39 50 8 48M210 55H312Q297 58 254 58H238ZM511 29H652L616 32H536Z" opacity=".53" fill="var(--jt-sky)" />
    <path d="M0 61L55 92L139 64L168 73L223 57L277 98L333 95L421 68L563 101L642 74L720 34V174H0Z" fill="var(--jt-flank)" opacity=".39" />
    <path fill="var(--jt-sky)" opacity=".5" d="M0 105H57L180 111H0ZM620 97L720 85V94ZM64 77H211L146 82Z" />
    <g opacity=".55">
      {[0, 21, 41, 63, 84, 144, 158, 171, 188, 201, 666, 682, 695, 713].map(x =>
        <use key={x} href="#jt-grove" transform={`translate(${x} ${x > 650 ? 110 : 136 + Math.abs(x - 106) * .15}) scale(.5)`} />)}
    </g>
    <path d="M0 153Q108 125 205 136T387 171L720 111V320H0Z" fill="url(#jt-ground)" />
    <g fill="none" stroke="var(--jt-flank)" strokeWidth="1.1" opacity=".46">
      <path d="M-8 165Q28 150 64 153M-6 177Q25 164 53 164M201 153Q207 163 255 165M181 180Q218 195 275 183M189 195Q217 205 255 198" />
      <path d="M-12 289Q69 289 135 263T254 259M-16 301Q69 301 135 275T284 285M-17 313Q69 313 135 287T296 299M473 296Q551 265 601 282T740 308M508 303Q552 282 596 292T711 319" />
    </g>
    <use href="#jt-ridge" transform="translate(8 7)" fill="var(--jt-flank)" opacity=".22" />
    <use href="#jt-ridge" stroke="var(--jt-flank)" fill="url(#jt-hill)" />
    <use href="#jt-ridge" fill="url(#jt-hatch)" />
    <path d="M378 48L419 78L452 44L494 67L521 80L550 129L594 161L535 147L563 181L492 152L457 120L470 156L426 113L404 91Z" fill="var(--jt-deep)" opacity=".51" />
    <path d="M377 48L299 106L307 125L257 167L330 144L358 113L396 91L349 110L344 101Z M452 44L411 84L387 87L379 107L422 94L449 76L475 77Z M560 70L587 120L631 146L604 108Z" fill="var(--jt-lit)" />
    <path d="M560 70L588 119L646 161L699 160L622 123L603 97ZM300 69L282 107L213 133L290 121L324 81Z" fill="var(--jt-deep)" opacity=".37" />
    <path d="M195 136L245 108L298 76M329 84L375 51L381 59M432 59L450 47L461 53M536 81L557 73L572 81M420 132L444 126L471 137M487 158L507 171" stroke="var(--jt-route)" strokeWidth="1.8" opacity=".6" strokeLinecap="round" fill="none" />
    <g fill="none" stroke="var(--jt-deep)" opacity=".46" strokeWidth="1.1">
      <path d="M194 137L254 115L300 87M228 145L274 130L317 96L350 82M249 150L290 141L322 118L363 101L389 77L444 67M259 159L301 151L330 130L377 109L393 94L443 80L497 94L521 133L579 160M273 166L313 159L366 130L412 116L444 100L485 112L520 152L559 169M284 175L323 166L376 143L434 131L466 134L488 153L515 173M328 175L397 154L439 151L466 169M377 181L425 163L452 175" />
    </g>
    {[[50, 220, .68], [77, 226, .47], [215, 146, .62], [237, 144, .94], [273, 165, .7],
      [294, 171, .88], [521, 171, .7], [543, 169, .82], [618, 134, .85], [667, 153, .76],
      [698, 155, .66], [680, 309, 1.3], [632, 301, .9], [142, 302, 1.4], [201, 313, 1.2],
      [8, 215, .9], [29, 222, .8]].map(([x, y, scale]) =>
      <use key={x} href="#jt-grove" transform={`translate(${x} ${y}) scale(${scale})`} />)}
    {[[26, 185], [200, 199], [245, 188], [109, 281], [153, 261], [241, 279], [49, 304],
      [507, 302], [578, 286], [708, 240], [692, 196], [379, 206]].map(([x, y]) =>
      <use key={x} href="#jt-grass" x={x} y={y} />)}
    <path d="M61 187L140 205L194 178L216 190L152 214Z" fill="var(--jt-deep)" opacity=".26" />
    <g stroke="var(--jt-deep)" strokeLinejoin="round" strokeWidth="2">
      <path d="M61 167L109 145L188 159L140 184Z" fill="var(--jt-stone)" />
      <path d="M61 167V187L140 202V184Z" fill="var(--jt-flank)" />
      <path d="M140 184L188 159V178L140 202Z" fill="var(--jt-deep)" />
      <path d="M101 194V184Q107 172 113 186V196" fill="var(--jt-deep)" />
      <use href="#jt-watch" x="122" y="165" />
      <path d="M70 167L108 150L180 161M73 171L139 185L181 163" fill="none" stroke="var(--jt-route)" strokeWidth="3" />
      <path d="M72 173L139 187L184 164" fill="none" stroke="var(--jt-deep)" strokeWidth="4" strokeDasharray="3 4" />
      <use href="#jt-watch" x="61" y="167" />
      <use href="#jt-watch" x="109" y="145" />
      <use href="#jt-watch" x="188" y="159" />
      <use href="#jt-watch" x="140" y="182" />
    </g>
    <path d="M109 196Q126 219 223 211T320 202M326 201Q475 214 559 204T730 224" stroke="var(--jt-route)" strokeWidth="9" opacity=".7" fill="none" />
    <path d="M430 98Q358 125 342 155T272 194M464 98Q484 132 496 147T540 185M114 205L98 225M180 219L164 231"
      stroke="var(--jt-route)" strokeWidth="2" opacity=".55" fill="none" />
    <g fill="none">
      <use href="#jt-bank" stroke="var(--jt-flank)" strokeWidth="32" opacity=".3" />
      <use href="#jt-bank" stroke="var(--jt-foam)" strokeWidth="24" />
      <use href="#jt-bank" stroke="var(--jt-river)" strokeWidth="21" />
      <use href="#jt-bank" stroke="var(--jt-foam)" strokeWidth="2" strokeDasharray="25 11 5 10" opacity=".8" />
      <use href="#jt-bank" stroke="var(--jt-foam)" strokeWidth="1.5" strokeDasharray="8 11 21 30" transform="translate(12 6)" />
      <use href="#jt-bank" stroke="var(--jt-foam)" strokeWidth="1.5" strokeDasharray="41 11 5 18" transform="translate(-10 -6)" />
      <path d="M0 263Q33 268 92 251M148 241Q189 239 242 246M430 248Q473 264 533 264T628 268M436 210Q490 230 530 228" stroke="var(--jt-flank)" opacity=".52" />
      <path d="M60 244L75 242M114 235L152 227M248 235L301 223M338 217L381 216M492 248L515 249M645 265L678 272" stroke="var(--jt-foam)" strokeWidth="2.5" />
    </g>
  </g>;
}

type Army = "shu" | "wei";

export function Standard({ x, y, army, camp = false }: { x: number; y: number; army: Army; camp?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <g className="jt-symbol" fill={`var(--jt-${army})`} stroke="var(--jt-deep)" strokeWidth="2" strokeLinejoin="round">
      <ellipse cy="2" rx={camp ? 38 : 17} ry="5" fill="var(--jt-deep)" opacity=".34" stroke="none" />
      <path d="M0 1V-52M0 -49L37 -43 29 -36 36 -28 0 -30Z" transform={army === "wei" ? "scale(-1 1)" : undefined} />
      <circle cy="-52" r="3" />
      {camp ? <>
        <path d="M-31 0L-13 -26 8 0ZM5 2L20 -18 34 2Z" />
        <path d="M-22 0L-13 -14 -6 0ZM14 2L20 -9 25 2Z" fill="var(--jt-deep)" />
        <path d="M-13 -22L-25 -5M20 -14L11 -1" stroke="var(--jt-route)" />
      </> : <path d="M-12 3L-9 -5H9L12 3Z" />}
    </g>
  </g>;
}

function Route({ path, army, possible = false }: { path: string; army: Army; possible?: boolean }) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} stroke="var(--jt-deep)" strokeWidth="10" />
    <path d={path} stroke={`var(--jt-${army})`} strokeWidth="6" strokeDasharray={possible ? "8 9" : undefined}
      markerEnd={`url(#jt-to-${army})`} />
  </g>;
}

function Water({ city, broken }: { city: boolean; broken: boolean }) {
  const road = city ? "M111 194Q144 197 161 222" : "M449 92Q420 98 428 113T403 132Q364 135 399 154T380 180T325 195L313 217";
  return <g fill="none" strokeLinecap="round" className="jt-waterway">
    <path d={road} stroke="var(--jt-route)" strokeWidth="9" />
    <path d={road} className={broken ? "" : "jt-trace"} stroke="var(--jt-water)" strokeWidth="4.5" strokeDasharray="9 7" />
    <g transform={city ? "translate(161 222)" : "translate(313 217)"}>
      <g className="jt-symbol" stroke="var(--jt-water)">
        <circle r="14" fill="var(--jt-route)" strokeWidth="2" />
        <path d="M0 -9Q-11 4 -2 8Q10 9 5 -2Z" fill="var(--jt-water)" />
      </g>
    </g>
    {broken && <g transform="translate(339 191)">
      <g className="jt-symbol" stroke="var(--jt-wei)">
        <circle r="16" strokeWidth="3" fill="var(--jt-route)" />
        <path d="M-7 -7L7 7M7 -7L-7 7" strokeWidth="5" />
      </g>
    </g>}
  </g>;
}

// Mist represents gaps in the current seat's knowledge. It deliberately does
// not cover a hidden enemy token, or imply a measured line of sight.
export function MistInk() {
  return <radialGradient id="jt-mist">
    <stop stopColor="#1c3135" stopOpacity=".93" />
    <stop offset=".56" stopColor="#273f41" stopOpacity=".7" />
    <stop offset="1" stopColor="#344447" stopOpacity="0" />
  </radialGradient>;
}

export function Mist({ x, y, radius = 165 }: { x: number; y: number; radius?: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse rx={radius} ry={radius * .55} fill="url(#jt-mist)" />
    <path d="M-104 -22H-54Q-40 -22 -34 -27H31M28 -21H83M-80 20H-33M-20 24H59Q69 24 76 20H91"
      stroke="var(--jt-foam)" opacity=".48" strokeWidth="2" fill="none" />
  </g>;
}

function Sight({ hill, enemy }: { hill: boolean; enemy: boolean }) {
  return <path d={hill ? "M455 84L170 121Q141 164 175 207Z" : "M137 153L284 125Q314 147 318 189Z"}
    fill={enemy ? "var(--jt-wei)" : "url(#jt-view)"} fillOpacity={enemy ? .28 : .85}
    stroke={enemy ? "var(--jt-wei)" : "var(--jt-route)"} strokeWidth="2.5" strokeDasharray="5 5" />;
}

function Drum() {
  return <g transform="translate(241 167)" stroke="var(--jt-deep)" strokeWidth="2" fill="var(--jt-shu)">
    <g className="jt-symbol">
      <circle className="jt-drum" r="35" fill="none" stroke="var(--jt-route)" strokeWidth="3" />
      <path d="M-16 -6Q0 -15 16 -6V9Q0 18 -16 9Z" />
      <ellipse cy="-6" rx="16" ry="7" fill="var(--jt-route)" />
      <path d="M-6 -10L-13 -20M3 -10L11 -20" fill="none" strokeWidth="3" />
    </g>
  </g>;
}

export function Rank({ x, y, army }: { x: number; y: number; army: Army }) {
  return <g transform={`translate(${x} ${y})`} fill={`var(--jt-${army})`} stroke="var(--jt-deep)" strokeWidth="2">
    <g className="jt-symbol"><path d="M-17 -4H-8V5H-17ZM-5 -4H4V5H-5ZM7 -4H16V5H7Z" /></g>
  </g>;
}

function Battle({ detail, side, plan, probe, preview }: Omit<Props, "focus" | "onFocus">) {
  const second = plan === 1;
  if (detail === "survey") {
    if (side === "su") return <>
      <Sight hill={second || probe} enemy={probe && !second} />
      <Water city={!second} broken={false} />
      <Mist x={659} y={112} />
      {second ? <>
        <Route path="M240 173Q285 109 411 88" army="shu" />
        <Standard army="shu" x={457} y={89} camp />
        <Rank army="shu" x={358} y={170} />
        {probe && <Route army="wei" possible path="M650 199Q497 215 368 193" />}
      </> : <>
        <Route path="M300 171Q251 192 185 180" army="shu" />
        <Standard army="shu" x={116} y={156} />
        <Rank army="shu" x={278} y={132} />
        {probe && <>
          <Route army="wei" possible path="M649 191Q570 117 497 90" />
          <Standard army="wei" x={460} y={87} />
        </>}
      </>}
    </>;
    // Wang Ping may ask to leave or stay beside the commander. Neither
    // decision gives him control of Ma Su's other camps.
    return <>
      <Sight hill enemy={false} />
      <Water city={false} broken={false} />
      <Standard x={457} y={89} army="shu" camp />
      <Mist x={657} y={142} />
      {second ? <>
        <Route path="M479 104Q491 169 356 208" army="shu" />
        <Standard army="shu" x={284} y={197} />
        {probe && <>
          <Mist x={414} y={148} radius={111} />
          <path stroke="var(--jt-route)" fill="none" strokeWidth="4" strokeDasharray="5 5" d="M289 146L348 124M408 103L436 94" />
        </>}
      </> : <>
        <Standard army="shu" x={374} y={110} />
        {probe ? <Route army="shu" path="M233 170Q301 165 362 116" /> : <Mist x={309} y={198} radius={119} />}
      </>}
    </>;
  }
  if (detail === "camp") return <>
    <Sight hill enemy={false} />
    <Water city={false} broken={false} />
    <Standard x={457} y={89} army="shu" camp />
    {preview && <>
      <Standard x={650} y={198} army="wei" />
      <Mist x={329} y={53} radius={152} />
      {second ? <>
        <Route army="wei" path="M626 198Q497 209 352 192" />
        {probe && <Route army="shu" possible path="M473 105Q499 137 384 171" />}
      </> : <>
        <Route army="wei" path="M626 193Q540 179 503 127" />
        {probe && <>
          <Rank army="shu" x={521} y={102} /><Rank army="shu" x={568} y={121} />
          <Route army="shu" possible path="M468 100Q473 142 524 163" />
        </>}
      </>}
    </>}
  </>;

  const drum = detail === "rally" || second;
  return <>
    <Water city={false} broken />
    {[[232, 94], [281, 129], [317, 147], [505, 129], [410, 111], [371, 86], [477, 87], [521, 160]].map(([x, y]) =>
      <circle key={x} cx={x} cy={y} r="5.7" fill="var(--jt-shu)" stroke="var(--jt-deep)" strokeWidth="2" />)}
    <Rank army="wei" x={384} y={200} />
    {preview && <Mist x={656} y={119} />}
    {drum ? <>
      <Route army="shu" path="M383 112Q319 111 276 147" />
      <Route army="shu" path="M462 171Q375 156 284 171" />
      <Drum />
    </> : <>
      <Route army="shu" path="M245 153Q259 101 341 105" />
      <Route army="shu" path="M270 177Q319 162 378 166" />
      <Route army="shu" path="M218 187Q164 210 79 215" />
      <Standard army="shu" x={238} y={179} />
    </>}
    {probe && preview && <Route army="wei" possible path={second ? "M618 191Q458 93 287 155" : "M622 207Q522 210 418 165"} />}
    {!preview && <Standard army="wei" x={650} y={198} />}
  </>;
}

// Labels are HTML so letters and touch targets keep their size even when the
// battlefield is drawn at a different aspect ratio on a narrow screen.
export default function JietingTerrain({ detail, focus, onFocus, side, plan, probe, preview }: Props) {
  const second = plan === 1;
  const placing = detail === "survey" && side === "su";
  const city = placing && !second;
  const fog = !preview ? "" : detail === "survey" ? "魏军多远？" : detail === "camp" ? "存水多少？" : "追兵多远？";
  const move = !preview ? (detail === "camp" ? "依山未据城" : "鸣鼓收兵")
    : placing ? (second ? "护送汲水" : "主力据城")
    : detail === "survey" ? (second ? "王平查路" : "留营进谏")
    : detail === "camp" ? (second ? "扼取水路" : "抢攻山脚")
    : second ? "就地鸣鼓" : "分队接人";
  const hazard = !preview || !probe ? "" : placing ? (second ? "山口受逼" : "城下暴露")
    : detail === "survey" ? (second ? "信号难传" : "诸营已动")
    : detail === "camp" ? (second ? "蜀军突围" : "坡上列阵")
    : second ? "鼓声引敌" : "各队遇追";

  return <section className="jt-terrain" data-jieting={detail} data-site={focus} data-seat={side}
    data-deployment={preview ? plan : "record"} data-probe={preview && probe || undefined} aria-label="街亭地势示意">
    <div className="jt-field">
      <svg viewBox="0 0 720 320" preserveAspectRatio="none" role="img"
        aria-label={`南山临城，蓝虚线示${city ? "城边" : "山上"}取水。营位与路线为情境推想。${move}。${fog}${hazard && "若有变，" + hazard + "。"}`}>
        <defs>
          {(["shu", "wei"] as const).map(army => <marker key={army} id={"jt-to-" + army} markerWidth="28" markerHeight="26"
            refX="23" refY="13" orient="auto" markerUnits="userSpaceOnUse">
            <path d="M3 2L25 13 3 24 7 13Z" fill={`var(--jt-${army})`} stroke="var(--jt-deep)" strokeWidth="2.4" strokeLinejoin="round" />
          </marker>)}
        </defs>
        <Landscape />
        <g className="jt-focus" fill="none" stroke="var(--jt-route)" strokeWidth="3" strokeDasharray="8 6">
          {focus === "hill" && <ellipse cx="449" cy="87" rx="75" ry="47" />}
          {focus === "town" && <ellipse cx="122" cy="168" rx="92" ry="57" />}
          {focus === "water" && <circle cx={city ? 161 : 313} cy={city ? 222 : 217} r="24" />}
        </g>
        <g key={detail + side + plan + hazard}><Battle {...{ detail, side, plan, probe, preview }} /></g>
        <path d={`M111 69L108 131M561 41L497 79M${city ? "161 276L161 237" : "319 276L313 232"}`}
          fill="none" stroke="var(--jt-deep)" strokeWidth="1.8" />
      </svg>
      <span className="jt-action">{move}</span>
      {fog && <span className="jt-fog">{fog}</span>}
      {hazard && <span className="jt-hazard">若{hazard}</span>}
      {Object.entries(sites).map(([place, label]) =>
        <button key={place} type="button" data-pick={place} aria-pressed={focus === place}
          onClick={() => onFocus(place)}>{label}</button>)}
    </div>
    <div className="jt-key">
      <span className="jt-sides"><i />蜀<i />魏</span>
      <span className="jt-route">取水</span>
      {(detail === "survey" || detail === "camp") && <span className="jt-sight">视野</span>}
      <span className="jt-scale">营位与路线示意</span>
    </div>
  </section>;
}
