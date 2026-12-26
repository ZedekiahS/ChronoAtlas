import { lazy, useState } from "react";
import { ArrowRight, EyeOff, GitCompareArrows, Route, TriangleAlert, Truck } from "lucide-react";
import { Mist, MistInk } from "./JietingTerrain";
import { SandTerrain, SitePiece } from "./SandTerrain";
import { tableFor, type Table, type TablePoint } from "./sandTable";
import { redCliffsTables, yilingTables, jingzhouTables } from "./southSandTables";
import { guanduTables, hanzhongTables } from "./northSandTables";
import { gaopingTables, shuTables } from "./lateSandTables";

const ShuPassTable = lazy(() => import("./ShuPassTable"));
const campaigns = {
  "red-cliffs": redCliffsTables, jingzhou: jingzhouTables, yiling: yilingTables,
  guandu: guanduTables, hanzhong: hanzhongTables, gaoping: gaopingTables, "shu-fall": shuTables,
};
const ink = ["#9e351c", "#274f86", "#694476", "#32674b"];
const numerals = "甲乙丙丁";

function Trail({ points, path, color, bend, dashed, track }: {
  points: TablePoint[]; path: number[]; color: string; bend: number; dashed?: boolean; track?: boolean;
}) {
  // Arrows go on the middle of each leg so that even a short route keeps its
  // direction visible under the fixed-size city labels on a phone.
  return <g strokeLinecap="round" strokeLinejoin="round">
    {path.slice(1).map((to, i) => {
      const a = points[path[i]], b = points[to];
      const x = a[2] * 7.8, y = a[3] * 3.6;
      const dx = (b[2] - a[2]) * 7.8, dy = (b[3] - a[3]) * 3.6;
      const angle = Math.atan2(dy, dx);
      // The feint at Yanjin and the relief of Baima both stay on the south bank.
      const arc = a[0] === "延津" && b[0] === "白马" ? 1 : bend;
      const offset = Math.min(Math.hypot(dx, dy) / 5, 32) * arc;
      const mx = x + dx / 2 - offset * Math.sin(angle), my = y + dy / 2 + offset * Math.cos(angle);
      const d = `M${x} ${y}Q${2 * mx - x - dx / 2} ${2 * my - y - dy / 2} ${x + dx} ${y + dy}`;
      if (track) return <g key={i} fill="none" opacity=".7">
        <path d={d} stroke="#ffefcd" strokeWidth="10"/>
        <path d={d} stroke="#916c45" strokeWidth="1.5" strokeDasharray="9 4"/>
      </g>;
      return <g key={i}>
        <path d={d} stroke="#fff5d8" strokeWidth={dashed ? 9 : 11} fill="none" />
        <path d={d} stroke={color} strokeWidth={dashed ? 5 : 7} fill="none" strokeDasharray={dashed ? "10 9" : undefined}
          className={dashed ? "bt-haul" : undefined}/>
        <path transform={`translate(${mx} ${my}) rotate(${angle * 180 / Math.PI})`} d="M-12 -11L14 0L-12 11L-6 0Z"
          fill={color} stroke="#fff5d8" strokeWidth="2"/>
      </g>;
    })}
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
        onClick={() => { setCompare(!compare); layer("move"); }}>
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
              plans.map((p,i) => <Trail key={i} points={points} path={p.path} color={ink[i]} bend={i % 2 ? -.9 : .9} track/>)}
            <Mist x={fx * 7.8} y={fy * 3.6} radius={risk ? 172 : 112} />
            {compare && plans.map((other,i) => i !== pick && <g key={i} opacity=".72">
              <Trail points={points} path={supply ? other.supplyPath : other.path} color={ink[i]} dashed={supply}
                bend={(i % 2 === 0 ? .9 : -.9) * (supply ? -1 : 1)} />
            </g>)}
            <g opacity={supply ? .27 : 1}>
              <Trail points={points} path={plan.path} color={ink[pick]} bend={pick % 2 === 0 ? .9 : -.9} />
            </g>
            {supply && <Trail points={points} path={route} color={compare ? ink[pick] : "#005669"} dashed bend={pick % 2 === 0 ? -1.25 : 1.25}/>}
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
          <span>{supply ? "虚线 · 接应" : "实线 · 调动"}</span><span>雾区 · 变数</span><span>地势与路线示意</span>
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
  if (table && mode === "shu-fall" && index === 2 && side === "deng-ai") return <ShuPassTable table={table}/>;
  return table ? <Board table={table}/> : <p>请切换到本幕的下令席查看沙盘。</p>;
}
