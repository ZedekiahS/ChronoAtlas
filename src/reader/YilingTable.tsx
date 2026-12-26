import { useState } from "react";
import { ChevronRight, EyeOff, Footprints, GitCompareArrows, Play, RotateCcw, Route, Ship, TriangleAlert, Wheat } from "lucide-react";
import type { Table } from "./sandTable";
import { fields, isSupport, type Field, type Plan, type Phase } from "./yilingTerrain";
import { YilingField, inks, supplyInk, type Layer } from "./YilingField";
import "./dingjun-table.css";
import "./yiling-table.css";

const layers = [["move","调动",Route],["supply","补给接应",Wheat],["risk","风险",TriangleAlert]] as const;
const plans = [0,1] as const;

export default function YilingTable({ table, field }: { table: Table; field: Field }) {
  const [pick, choose] = useState<Plan>(0);
  const [compare, both] = useState(false);
  const [phase, advance] = useState<Phase>(0);
  const [layer, show] = useState<Layer>("move");
  const [site, select] = useState<number | null>(null);
  const { title, basis, schemes, steps, actions } = fields[field];
  const front = field === "assault" && site === 1;
  const detail = <p className="dj-detail" aria-live="polite">
    {site === null ? <><b><EyeOff/>尚不清楚</b>{field === "assault" ? "山脊隔住视线，各队能合上时机吗？" : table.mist}</>
      : front ? <><b>正面营门</b>谷口直通营门，越接近营前，越看不见山侧的队伍。</>
      : <><b>{table.points[site][0]}</b>{table.points[site][4]}</>}
  </p>;
  function step(next: Phase) {
    advance(next);
    select(null);
  }
  const tabs = <div className="bt-tools" role="group" aria-label="查看图层">
    {layers.map(([key,label,Icon]) => <button type="button" key={key} aria-pressed={layer === key}
      onClick={() => {show(key); select(null);}}><Icon/>{label}</button>)}
  </div>;
  const controls = <div className="dj-step">
    <span>{steps[phase]}</span>
    {phase === 1 && <button type="button" aria-label="重置预演" onClick={() => step(0)}><RotateCcw/></button>}
    <button type="button" className="dj-play" onClick={() => step(phase === 2 ? 0 : phase === 0 ? 1 : 2)}>
      {phase === 2 ? <><RotateCcw/>重置预演</> : <>{phase === 0 ? <Play/> : <ChevronRight/>}{actions[phase]}</>}
    </button>
  </div>;
  function drawing(p: Plan) {
    return <YilingField field={field} table={table} key={p} plan={p} phase={phase} layer={layer}
      site={site} select={i => select(i === site ? null : i)}/>;
  }
  function report(p: Plan) {
    const { reports, lanes } = schemes[p];
    const plan = table.plans[p];
    return <div className="dj-report" aria-live="polite">
      {!compare && <h3>{layer === "risk" ? "险处在哪？" : layer === "supply" ? "补给与接应" : steps[phase]}</h3>}
      <p>{layer === "risk" ? plan.risk : layer === "supply" ? plan.supply : reports[phase]}</p>
      <div className="yt-register">{lanes.map(lane => {
        const supply = isSupport(lane.unit);
        const Icon = lane.unit === "barge" || lane.unit === "fleet" ? Ship : lane.unit === "porter" ? Wheat : Footprints;
        return <div key={lane.name}>
          <i style={{borderColor:supply ? supplyInk : inks[p],borderStyle:supply ? "dashed" : "solid"}}/>
          <Icon/>{lane.name}<b>{lane.status[phase]}</b>
        </div>;
      })}</div>
    </div>;
  }
  return <div className="bt-sheet dj-sheet yt-sheet" data-stage={phase}>
    <div className="dj-head">
      <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
      <div className="bt-plans" role="group" aria-label="预演方案" data-count="2">
        {plans.map(i => <button type="button" key={i} aria-pressed={!compare && pick === i}
          onClick={() => {choose(i); both(false); select(null);}}>
          <i style={{background:inks[i]}}>{"甲乙"[i]}</i>{table.plans[i].name}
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
          <div className="dj-caption"><b>{"甲乙"[i]} · {table.plans[i].name}</b>{steps[phase]}</div>
          {drawing(i)}
          {report(i)}
        </section>)}
      </div>
      {detail}
    </> : <div className="dj-layout">
      <div>{drawing(pick)}{controls}</div>
      <div className="dj-info">
        {tabs}
        {report(pick)}
        {detail}
        <div className="dj-hint">点地名查看地势。切换方案会保留当前进度。</div>
      </div>
    </div>}
    <p className="bt-foot">{basis} 地貌、营位、路线、兵船数量与进度均为示意。预演不下令。</p>
  </div>;
}
