import { useState, type ReactNode } from "react";
import { ChevronRight, Eye, EyeOff, GitCompareArrows, Play, RotateCcw, Route, TriangleAlert, Wheat } from "lucide-react";
import { campToCrest, crestToFoot, deployment, type Layer, type Plan, type Stage } from "./dingjun";
import type { Table } from "./sandTable";
import ridge from "../assets/battles/dingjun/ridge.jpg";
import "./dingjun-table.css";

const layers = [
  ["move", "调动", Route], ["sight", "视野", Eye], ["supply", "补给接应", Wheat], ["risk", "风险", TriangleAlert],
] as const;
const plans = [0, 1] as const;
const colors = ["#ac3219", "#194e80"];
const sight = [
  ["山脊望下", "坡面开阔，从山脊能望见坡脚。右侧山肩挡住了后面的谷地，不能凭眼前的人马推断敌军总数。"],
  ["坡脚仰望", "仰看能见山脊，却看不见背坡上的弯道。粮队有没有跟上，要靠留在高处的人传信。"],
  ["营地望上", "沿弯道望去，只见前面的山壁。山脊遮住右坡，营里的人看不见坡脚的动静。"],
] as const;
// Positions on the painting. Labels sit off the roads, rather than over their endpoints.
const places = [[34, 12], [87, 91], [15, 91], [12, 7]];

function OnRoad({ path, at, children }: { path: string; at: number; children: ReactNode }) {
  return <g className="dj-march" style={{ offsetPath: 'path("' + path + '")', offsetDistance: at * 100 + "%" }}>{children}</g>;
}

function Road({ path, color, reverse = false, haul = false }: {
  path: string; color: string; reverse?: boolean; haul?: boolean;
}) {
  return <g strokeLinejoin="round" strokeLinecap="round">
    <path d={path} fill="none" stroke="#311d11" strokeOpacity=".5" strokeWidth="24"/>
    <path d={path} fill="none" stroke="#fff5d6" strokeWidth="18"/>
    <path d={path} fill="none" stroke={color} strokeWidth="11" strokeDasharray={haul ? "19 17" : undefined}/>
    {[.27, .66].map(at => <g key={at} className="dj-arrow" style={{ offsetPath: 'path("' + path + '")', offsetDistance: at * 100 + "%" }}>
      <path transform={reverse ? "rotate(180)" : undefined} d="M-21 -21L29 0L-21 21L-10 0Z" fill={color} stroke="#fff5d6" strokeWidth="5"/>
    </g>)}
  </g>;
}

function Soldier({ load = false, color }: { load?: boolean; color: string }) {
  return <g stroke="#251e17" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
    <ellipse rx="19" ry="5" fill="#241908" opacity=".44" stroke="none" />
    <path d="M-10 0L-4 -18H3L10 0M-12 -32L-17 -15M9 -30L17 -19" fill="none" strokeWidth="7"/>
    <path d="M-11 -33Q0 -43 11 -33L14 -12H-13Z" fill={color}/>
    <path d="M-10 -22H12" stroke="#ffce7d"/>
    <circle cy="-42" r="9" fill="#ffd396"/>
    <path d="M-11 -44Q-3 -65 10 -47L12 -42H-11Z" fill="#403b2d"/>
    {load ? <path d="M-21 -17L-24 -41L-5 -43L-1 -20Z M-15 -40L-10 -20" fill="#f1ba5e"/>
      : <path d="M13 0L22 -66L26 -57L17 -58L22 -66" fill="#fff3c3" />}
  </g>;
}

function Camp() {
  return <g transform="translate(149 806)" stroke="#3e2a1e" strokeWidth="4" strokeLinejoin="round">
    <ellipse rx="111" ry="16" fill="#65492e" opacity=".45" />
    {[[36,-23],[-58,-6],[8,5]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M-47 0L-12 -48L25 -45L54 -2L17 5Z" fill="#ffe5aa"/>
      <path d="M-12 -48L17 5L54 -2L25 -45Z" fill="#ae7343"/>
      <path d="M-26 1L-13 -28L3 4Z" fill="#472e24"/>
    </g>)}
    <path d="M-26 -14V-122L25 -107L15 -96L29 -84H-26" fill="#9f2d14"/>
  </g>;
}

function Terrain({ table, plan, stage, layer, look, site, select }: {
  table: Table; plan: Plan; stage: Stage; layer: Layer; look: number; site: number | null; select: (id: number) => void;
}) {
  const state = deployment(plan, stage);
  const attack = plan === 0;
  const supply = layer === "supply";
  const vision = layer === "sight";
  const risk = layer === "risk";
  const id = "dj-" + plan;
  // The return column stretches out behind its leader. On the rear trail
  // escorts first come down to meet the porters, then turn and lead them up.
  const spacing = attack ? (stage === 2 ? .067 : -.026) : (stage === 2 ? -.023 : .026);
  const view = [
    "M528 222L1030 442L1176 558L1470 773L1310 895L938 705Z",
    "M1345 787L1085 456L674 245L514 216L755 473L993 775Z",
    "M135 792L26 583L291 426L397 458L332 685Z",
  ][look];
  return <div className="dj-ground">
    <svg className="dj-art" viewBox="0 0 1536 1024" role="img"
      aria-label={vision ? sight[look].join("。") : state.position + "。" + (supply ? state.supply : state.move)}>
      <defs>
        <radialGradient id={id + "-fog"}>
          <stop stopColor="#102a2c" stopOpacity=".98"/><stop offset=".48" stopColor="#102a2c" stopOpacity=".74"/>
          <stop offset="1" stopColor="#183232" stopOpacity="0"/>
        </radialGradient>
        <mask id={id + "-view"}>
          <rect width="1536" height="1024" fill="white"/>
          <path d={view} fill="black"/>
        </mask>
      </defs>
      <image width="1536" height="1024" href={ridge} />
      <ellipse cx="1240" cy="327" rx="355" ry="255" fill={`url(#${id}-fog)`} opacity={vision || risk ? 1 : .67}/>
      {vision && <>
        <rect width="1536" height="1024" mask={`url(#${id}-view)`} fill="#061c22" opacity=".54"/>
        <path d={view} fill="#ffde75" fillOpacity=".32" stroke="#ffea9f" strokeWidth="4" strokeDasharray="12 8"/>
        <circle cx={[528,1345,135][look]} cy={[222,787,792][look]} r="54" fill="none" stroke="#ffdb6b" strokeWidth="6"/>
      </>}
      {!vision && <Road path={supply ? campToCrest : state.march} color={supply ? "#00605b" : colors[plan]}
        reverse={!supply && attack === state.uphill} haul={supply}/>}
      {risk && <ellipse cx={attack ? 1169 : 1283} cy={attack ? 713 : 434} rx="152" ry="88" transform={attack ? "rotate(33 1169 713)" : undefined}
        fill="#ae3116" fillOpacity=".34" stroke="#ffdd86" strokeWidth="6" strokeDasharray="18 12"/>}
      <Camp/>
      <g transform="translate(504 248)" stroke="#422813" strokeWidth="5">
        <path d="M0 0V-86" /><path d="M0 -84Q-24 -96 -71 -65L-57 -56L-69 -40Q-21 -60 0 -47Z" fill="#b73112" stroke="#ffdf8b" strokeWidth="3"/>
      </g>
      <g opacity={vision && look !== 2 ? .38 : 1}>
        {[0,1,2].map(i => <OnRoad key={i} path={campToCrest} at={state.haul - .04 * i}>
          <Soldier color="#197873" load />
        </OnRoad>)}
      </g>
      <g opacity={vision || supply ? .62 : 1}>
        {[0,1,2,3].map(i => <OnRoad key={i} path={state.march} at={state.column + i * spacing}>
          <g transform="translate(0 -8)"><Soldier color={colors[plan]}/></g>
          {attack && <g transform="translate(-18 28)"><Soldier color={colors[plan]}/></g>}
        </OnRoad>)}
      </g>
      {supply && <OnRoad path={campToCrest} at={state.haul}>
        <path d="M10 -19L55 13H85" stroke="#fff0bd" strokeWidth="5" fill="none"/>
        <circle cx="90" cy="13" r="33" fill="#09504e" stroke="#ffe5a1" strokeWidth="4"/>
        <text x="90" y="13" textAnchor="middle" dominantBaseline="central" fontSize="42" fontWeight="bold" fill="#fff4d7">粮</text>
      </OnRoad>}
    </svg>
    <span className="dj-water">沔 水</span>
    {places.map(([x,y],i) => <button type="button" key={i} className="dj-place" style={{left:x+"%",top:y+"%"}}
      aria-pressed={vision && i < 3 ? i === look : i === site} onClick={() => select(i)}>{table.points[i][0]}</button>)}
    <span className="dj-veil"><EyeOff/>岭后不明</span>
    {vision && <span className="dj-visible">{["坡脚可见", "只见前坡", "山壁遮挡"][look]}</span>}
  </div>;
}

function Profile({ plan, stage }: { plan: Plan; stage: Stage }) {
  const state = deployment(plan,stage);
  const front = "M105 20L145 35 194 77 260 95";
  const rear = "M23 91L55 54 77 46 105 20";
  return <div className="dj-section"><svg className="dj-profile" viewBox="0 0 300 126" aria-hidden="true">
    <path d="M0 92L23 91L55 54L77 46L105 20L145 35L194 77L260 95H300V100H0Z" fill="currentColor" opacity=".12"/>
    <path d="M0 92L23 91L55 54L77 46L105 20L145 35L194 77L260 95H300" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    <path d="M105 29V96" stroke="currentColor" strokeDasharray="2 3" opacity=".6"/>
    <path d={plan === 0 ? front : rear} stroke="var(--journey-seal)" strokeWidth="2.5" fill="none"/>
    <OnRoad path={plan === 0 ? front : rear} at={state.column}>
      <circle r="5.5" fill="var(--journey-seal)" stroke="var(--atlas-paper)" strokeWidth="1.5"/>
    </OnRoad>
    <OnRoad path={rear} at={state.haul}>
      <path d="M0 3L7 10L0 17L-7 10Z" fill="currentColor" stroke="var(--atlas-paper)" strokeWidth="1.5"/>
    </OnRoad>
    <g fill="currentColor" fontSize="14" textAnchor="middle">
      <text x="105" y="13">山脊</text><text x="24" y="118">营地</text><text x="261" y="118">山脚</text>
      <text x="210" y="22">{stage === 2 ? "逆坡上行" : plan === 0 ? "顺坡下击" : "沿弯道接粮"}</text>
    </g>
  </svg>
    <div><span>● {plan === 0 ? "前队" : "接应队"}</span><span>◆ 粮队 · {state.grain}</span></div>
  </div>;
}

export default function DingjunTable({ table }: { table: Table }) {
  const [pick, choose] = useState<Plan>(0);
  const [stage, advance] = useState<Stage>(0);
  const [layer, show] = useState<Layer>("move");
  const [compare, both] = useState(false);
  const [site, select] = useState<number | null>(null);
  const [look, observe] = useState(0);
  const vision = layer === "sight";
  function setLayer(l: Layer) {
    show(l);
    select(null);
  }
  function inspect(i: number) {
    if (vision && i < 3) observe(i);
    select(site === i ? null : i);
  }
  function next() {
    advance(stage === 2 ? 0 : stage === 0 ? 1 : 2);
    select(null);
  }
  const tabs = <div className="bt-tools" role="group" aria-label="查看图层">{layers.map(([l, label, Icon]) =>
    <button type="button" key={l} aria-pressed={layer === l} onClick={() => setLayer(l)}><Icon/>{label}</button>)}</div>;
  const controls = vision ? <div className="dj-look" role="group" aria-label="切换观察位置">
    {sight.map(([from],i) => <button type="button" key={i} aria-pressed={look === i} onClick={() => { observe(i); select(i); }}>{from}</button>)}
  </div> : <div className="dj-step">
    <span>{compare ? ["据高待命", "分看两案", "局势有变"][stage] : deployment(pick,stage).position}</span>
    {stage === 1 && <button type="button" aria-label="重置预演" onClick={() => {advance(0); select(null);}}><RotateCcw/></button>}
    <button type="button" className="dj-play" onClick={next}>
      {stage === 2 ? <RotateCcw/> : stage === 0 ? <Play/> : <ChevronRight/>}
      {compare ? ["同时调兵", "试撤兵与送粮", "重置预演"][stage] : deployment(pick,stage).next}
    </button>
  </div>;
  function report(p: Plan) {
    const state = deployment(p,stage);
    const plan = table.plans[p];
    const heading = layer === "risk" ? (p === 0 ? "若坡脚受阻" : "若来军合兵") : vision ? sight[look][0]
      : layer === "supply" ? (p === 0 ? "谁留在弯道接粮？" : "沿盘山路接力")
      : (p === 0 ? ["趁敌立足未稳", "身后是上坡路", "首尾难相顾"] : ["先接粮，还是抢先手？", "窄弯只容一队", "粮到，战机还在吗？"])[stage];
    const content = vision ? sight[look][1] : layer === "risk" ? plan.risk : state[layer];
    return <div className="dj-report" aria-live="polite">
      <h3>{heading}</h3>
      <p>{content}</p>
    </div>;
  }
  function field(p: Plan) {
    return <Terrain key={p} table={table} plan={p} stage={stage} layer={layer} look={look} site={site} select={inspect}/>;
  }
  const detail = site === null ? <><b>尚不清楚</b>{table.mist}</> : <><b>{table.points[site][0]}</b>{table.points[site][4]}</>;
  return <div className="bt-sheet dj-sheet" data-stage={stage}>
    <div className="dj-head">
      <div className="bt-heading"><h2>定军山 · {table.title}</h2><span>情境推想</span></div>
      <div className="bt-plans" role="group" aria-label="预演方案" data-count="2">
        {plans.map(i => <button type="button" key={i} aria-pressed={!compare && i === pick}
          onClick={() => {choose(i); both(false); select(null);}}>
          <i style={{background:colors[i]}}>{"甲乙"[i]}</i>{table.plans[i].name}
        </button>)}
        <button type="button" className="bt-compare" aria-pressed={compare} onClick={() => both(!compare)}>
          <GitCompareArrows/>{compare ? "单看" : "对照"}
        </button>
      </div>
    </div>
    {compare ? <>
      <div className="dj-compare-tools">{tabs}{controls}</div>
      <div className="dj-pair">
        {plans.map(i => <section key={i}>
          <div className="dj-caption"><b>{"甲乙"[i]} · {table.plans[i].name}</b>{deployment(i,stage).position}</div>
          {field(i)}
          {!vision && report(i)}
        </section>)}
      </div>
      {vision && report(pick)}
      <p className="dj-detail">{detail}</p>
    </> : <div className="dj-layout">
      <div>
        {field(pick)}
        {controls}
      </div>
      <div className="dj-info">
        {tabs}
        {report(pick)}
        {!vision && <Profile key={pick} plan={pick} stage={stage}/>}
        <p className="dj-detail">{detail}</p>
        <div className="dj-hint">{vision ? "浅金色为可见范围，暗处仍需派人探查。" : "点地名看地势，切换方案可比较同一阶段。"}</div>
      </div>
    </div>}
    <p className="bt-foot">据《先主传》《法正传》示意南渡、据高。坡形、视界、营位、兵力与粮道均为推想。预演不下令。</p>
  </div>;
}
