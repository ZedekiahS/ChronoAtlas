import { useState } from "react";
import { ChevronRight, EyeOff, GitCompareArrows, Play, RotateCcw, Route, TriangleAlert, Wheat } from "lucide-react";
import type { Table } from "./sandTable";
import { fieldFor, fields, preview, type Field, type Phase } from "./shuTerrain";
import { ShuField, inks, type Layer } from "./ShuField";
import "./dingjun-table.css";
import "./yiling-table.css";
import "./shu-terrain.css";

const layers = [["move","调动",Route],["supply","补给接应",Wheat],["risk","风险",TriangleAlert]] as const;
const ranks = "甲乙丙丁";

function Rehearsal({ field, table }: { field: Field; table: Table }) {
  const [pick, choose] = useState(0);
  const [rival, pair] = useState(1);
  const [compare, both] = useState(false);
  const [phase, advance] = useState<Phase>(0);
  const [layer, show] = useState<Layer>("move");
  const [variation, vary] = useState(0);
  const [site, select] = useState<number | null>(null);
  const { title, steps, actions, options, basis } = fields[field];
  const many = table.plans.length > 2;
  const pairIds = many ? [pick,rival] : [0,1];
  const variants = phase === 2 && options.length > 0 && (compare || !pick || field === "block");
  function step(next: Phase) {
    advance(next);
    select(null);
    vary(0);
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
  const alternatives = variants && <div className="shu-alternatives" role="group" aria-label="改变假设">
    {options.map((text,i) => <button type="button" key={i} aria-pressed={variation === i}
      onClick={() => {vary(i); select(null); show("move");}}>{text}</button>)}
  </div>;
  const detail = <p className="dj-detail" aria-live="polite">
    {site === null ? <><b><EyeOff/>尚不清楚</b>{table.mist}</>
      : <><b>{table.points[site][0]}</b>{table.points[site][4]}</>}
  </p>;
  function drawing(p:number) {
    return <ShuField key={p} field={field} plan={p} phase={phase} variation={variation} layer={layer}
      table={table} site={site} select={i=>select(site===i ? null : i)}/>;
  }
  function report(p:number) {
    const { reports, lanes } = preview(field,p,variation);
    const plan = table.plans[p];
    return <div className="dj-report" aria-live="polite">
      {!compare && <h3>{layer === "risk" ? "险处在哪？" : layer === "supply" ? "补给与接应" : steps[phase]}</h3>}
      <p>{layer === "risk" ? plan.risk : layer === "supply" ? plan.supply : reports[phase]}</p>
      <div className="shu-register">
        {lanes.map(l => <span key={l.name}>
          <i style={{borderColor:inks[l.side], borderStyle:l.side === "grain" ? "dashed" : "solid"}}/>{l.name}
        </span>)}
      </div>
    </div>;
  }
  return <div className="bt-sheet dj-sheet yt-sheet shu-sheet" data-stage={phase}>
    <div className="dj-head">
      <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
      <div className="bt-plans" role="group" aria-label="预演方案" data-count={table.plans.length}>
        {table.plans.map((plan,i) => <button type="button" key={i} aria-pressed={pick === i || (compare && i === rival)}
          onClick={() => {
            if (compare && many && pick !== i) pair(i);
            else {
              if (rival === i) pair(pick);
              choose(i);
              both(false);
            }
            select(null);
          }}>
          <i style={{background:["#943719","#284d75","#724a74","#306345"][i]}}>{ranks[i]}</i>{plan.name}
        </button>)}
        <button type="button" className="bt-compare" aria-pressed={compare} onClick={() => both(!compare)}>
          <GitCompareArrows/>{compare ? "单看" : "对照"}
        </button>
      </div>
    </div>
    {compare ? <>
      {many && <p className="shu-pin">固定「{table.plans[pick].name}」，点其他方案更换对照。</p>}
      <div className="dj-compare-tools">{tabs}{controls}</div>
      {alternatives}
      <div className="dj-pair">
        {pairIds.map(i => <section key={i}>
          <div className="dj-caption"><b>{ranks[i]} · {table.plans[i].name}</b>{steps[phase]}</div>
          {drawing(i)}{report(i)}
        </section>)}
      </div>
      {detail}
    </> : <div className="dj-layout">
      <div>{drawing(pick)}{controls}{alternatives}</div>
      <div className="dj-info">
        {tabs}{report(pick)}{detail}
        <div className="dj-hint">点地名看地势。切换方案会保留当前进度。</div>
      </div>
    </div>}
    <p className="bt-foot">{basis} 路线、兵数与进度为示意。预演不下令。</p>
  </div>;
}

export default function ShuTerrainTable({ table, index, side }: { table: Table; index: number; side: string }) {
  const field = fieldFor(index,side);
  return field ? <Rehearsal field={field} table={table}/> : null;
}
