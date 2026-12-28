import { lazy, useState } from "react";
import { ArrowRight, EyeOff, GitCompareArrows, Route, TriangleAlert, Truck } from "lucide-react";
import { Mist, MistInk } from "./JietingTerrain";
import { SandTerrain, SitePiece } from "./SandTerrain";
import { tableFor, type Table } from "./sandTable";
import { tableRoutes, type TableRoute } from "./tableRoutes";
import { redCliffsTables, yilingTables, jingzhouTables } from "./southSandTables";
import { guanduTables, hanzhongTables } from "./northSandTables";
import { gaopingTables, shuTables } from "./lateSandTables";
import { fieldFor } from "./yilingTerrain";

const ShuPassTable = lazy(() => import("./ShuPassTable"));
const ShuTerrainTable = lazy(() => import("./ShuTerrainTable"));
const DingjunTable = lazy(() => import("./DingjunTable"));
const YilingTable = lazy(() => import("./YilingTable"));
const JingzhouTable = lazy(() => import("./JingzhouTable"));
const ChibiTable = lazy(() => import("./ChibiTable"));
const XieguTable = lazy(() => import("./XieguField"));
const BaimaTable = lazy(() => import("./BaimaField"));
const WuchaoTable = lazy(() => import("./WuchaoTable"));
const YanjinTable = lazy(() => import("./YanjinField"));
const GaopingTable = lazy(() => import("./GaopingField"));
const campaigns = {
  "red-cliffs": redCliffsTables, jingzhou: jingzhouTables, yiling: yilingTables,
  guandu: guanduTables, hanzhong: hanzhongTables, gaoping: gaopingTables, "shu-fall": shuTables,
};
const ink = ["#9e351c", "#274f86", "#694476", "#32674b"];
const numerals = "甲乙丙丁";

function Trail({ leg, pick, supply, compare }: {
  leg: TableRoute; pick: number; supply: boolean; compare: boolean;
}) {
  const { d, mx, my, angle, forward, reverse } = leg;
  const opposed = forward.length > 0 && reverse.length > 0;
  const users = [...forward, ...reverse];
  const color = (plans: number[]) => plans.length > 1 || (supply && !compare) ? "#005669" : ink[plans[0]];
  return <g strokeLinecap="round" strokeLinejoin="round" opacity={users.includes(pick) ? 1 : .72}>
    <path d={d} stroke="#fff5d8" strokeWidth={supply ? 9 : 11} fill="none" />
    <path d={d} stroke={color(users)} strokeWidth={supply ? 5 : 7} fill="none" strokeDasharray={supply ? "10 9" : undefined}
      className={supply && !opposed ? "bt-haul" : undefined} style={{animationDirection: reverse.length ? "reverse" : "normal"}}/>
    <g transform={`translate(${mx} ${my}) rotate(${angle})`}>
      {[forward, reverse].map((plans, i) => plans.length > 0 && <path key={i}
        transform={`rotate(${180 * i}) translate(${opposed ? 12 : 0} 0)`} d="M-12 -11L14 0L-12 11L-6 0Z"
        fill={color(plans)} stroke="#fff5d8" strokeWidth="2"/>)}
    </g>
  </g>;
}

type Mode = "move" | "supply" | "risk";
function Board({ table }: { table: Table }) {
  const { title, points, mist, plans } = table;
  const [pick, choose] = useState(0);
  const [mode, show] = useState<Mode>("move");
  const [compare, setCompare] = useState(false);
  const [site, select] = useState<number | null>(null);
  const plan = plans[pick];
  const risk = mode === "risk";
  const supply = mode === "supply";
  const route = supply ? plan.supplyPath : plan.path;
  const roads = tableRoutes(table, "path");
  const trails = tableRoutes(table, supply ? "supplyPath" : "path", compare ? undefined : pick);
  const shared = trails.find(leg => leg.forward.length + leg.reverse.length > 1);
  const target = risk ? plan.at : route[route.length - 1];
  const at = site ?? target;
  const [, , fx, fy] = points[plan.at];
  function change(i: number) {
    choose(i);
    select(null);
  }
  function layer(which: Mode) {
    show(which);
    select(null);
  }
  return <div className="bt-sheet">
    <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
    <div className="bt-plans" role="group" aria-label="预演方案" data-count={plans.length}>
      {plans.map((p, i) => <button type="button" key={i} aria-pressed={pick === i} onClick={() => change(i)}>
        <i style={{background:ink[i]}}>{numerals[i]}</i>{p.name}
      </button>)}
      <button type="button" className="bt-compare" aria-pressed={compare}
        onClick={() => setCompare(!compare)}>
        <GitCompareArrows />{compare ? "单看" : "对照"}
      </button>
    </div>
    <div className="bt-layout">
      <div>
        <div className="jt-terrain bt-art">
          <svg className="bt-pane" viewBox="0 0 780 360" preserveAspectRatio="none" aria-hidden="true">
            <defs><MistInk /></defs>
            <SandTerrain table={table}/>
            {!["river", "fleet", "flood", "city"].includes(table.terrain) &&
              roads.map(({key, d}) => <g key={key} fill="none" opacity=".7" strokeLinejoin="round">
                <path d={d} stroke="#ffefcd" strokeWidth="10"/>
                <path d={d} stroke="#916c45" strokeWidth="1.5" strokeDasharray="9 4"/>
              </g>)}
            <Mist x={fx * 7.8} y={fy * 3.6} radius={risk ? 172 : 112} />
            {trails.map(leg => <Trail key={leg.key} leg={leg} pick={pick} supply={supply} compare={compare}/>)}
            {risk && <g transform={`translate(${fx * 7.8} ${fy * 3.6})`} fill="none" stroke="#ffdd7b">
              <ellipse rx="66" ry="48" strokeWidth="3" strokeDasharray="8 5"/><ellipse rx="73" ry="56" opacity=".6"/>
            </g>}
          </svg>
          {points.map(([name,kind,x,y],i) => <button key={name} type="button" className="bt-site"
            style={{left:x+"%",top:y+"%"}} aria-pressed={i === at} onClick={() => select(i)}>
            <SitePiece type={kind} /><span>{name}</span>
            {i === plan.at && <b aria-hidden="true">{risk ? "!" : "?"}</b>}
          </button>)}
        </div>
        <div className="bt-key">
          <span>{supply ? "虚线 · 接应" : "实线 · 调动"}</span><span>雾区 · 变数</span>
          <span>{shared ? `青线 · ${[...shared.forward, ...shared.reverse].sort().map(i => numerals[i]).join("")}共路` : "地势与路线示意"}</span>
        </div>
        <p className="bt-place" aria-live="polite"><b>{points[at][0]}</b>{points[at][4]}</p>
      </div>
      <div className="bt-orders">
        <div className="bt-tools" role="group" aria-label="查看图层">
          <button type="button" aria-pressed={mode === "move"} onClick={() => layer("move")}><Route />调动</button>
          <button type="button" aria-pressed={mode === "supply"} onClick={() => layer("supply")}><Truck />补给接应</button>
          <button type="button" aria-pressed={risk} onClick={() => layer("risk")}><TriangleAlert />风险</button>
        </div>
        <div className="bt-read" aria-live="polite">
          {compare ? plans.map((p,i) =>
            <button type="button" key={p.name} aria-pressed={pick === i} onClick={() => change(i)}>
              <strong><i style={{background:ink[i]}}>{numerals[i]}</i>{p.name}</strong>
              {risk ? p.risk : mode === "supply" ? p.supply : p.intent}
            </button>
          ) : <>
            <div className="bt-path">
              {(risk ? [plan.at] : route).map((id,i) =>
                <span key={i}>{i > 0 && <ArrowRight/>}{points[id][0]}</span>)}
            </div>
            <p>{risk ? plan.risk : mode === "supply" ? plan.supply : plan.intent}</p>
            {mode !== "move" && <button className="bt-extra" type="button" onClick={() => layer("move")}>
              <strong><Route/>调动</strong>{plan.intent}
            </button>}
            {!supply && <button className="bt-extra" type="button" onClick={() => layer("supply")}>
              <strong><Truck/>补给接应</strong>{plan.supply}
            </button>}
            {!risk && <button className="bt-extra" type="button" onClick={() => layer("risk")}>
              <strong><TriangleAlert/>风险</strong>{plan.risk}
            </button>}
          </>}
        </div>
        <div className="bt-fog"><strong><EyeOff/>尚不清楚</strong>{mist}</div>
      </div>
    </div>
    <p className="bt-foot">点地名看争夺缘由。预演不记入军令，回到推演后再决定。史实在揭晓时对照。</p>
  </div>;
}

export default function BattleTable({ mode, index, side }: { mode: keyof typeof campaigns; index: number; side: string }) {
  const table = tableFor(campaigns[mode][index], side);
  const field = mode === "yiling" && fieldFor(index, side);
  if (table && field) return <YilingTable table={table} field={field}/>;
  if (table && mode === "red-cliffs" && (index === 4 || index === 5)) {
    return <ChibiTable index={index} side={side} table={table}/>;
  }
  if (table && mode === "jingzhou") {
    return <JingzhouTable index={index} side={side} table={table}><Board table={table}/></JingzhouTable>;
  }
  if (table && mode === "hanzhong" && index === 3 && side === "liu") return <DingjunTable table={table}/>;
  if (table && mode === "hanzhong" && index === 4 && side === "cao") return <XieguTable table={table}/>;
  if (table && mode === "guandu") {
    if (index === 1) return <BaimaTable table={table}/>;
    if (index === 2) return <YanjinTable seat={side} table={table}/>;
    if (index === 4 || index === 5) return <WuchaoTable index={index} seat={side} table={table}/>;
  }
  if (table && mode === "gaoping" && (index === 1 || index === 2)) {
    return <GaopingTable seat={index === 1 ? "fan" : side} table={table}/>;
  }
  if (table && mode === "shu-fall" && index === 2 && side === "deng-ai") return <ShuPassTable table={table}/>;
  if (table && mode === "shu-fall" && [1,3,4].includes(index)) {
    return <ShuTerrainTable key={side} table={table} index={index} side={side}/>;
  }
  return table ? <Board table={table}/> : <p>请切换到本幕的下令席查看沙盘。</p>;
}
