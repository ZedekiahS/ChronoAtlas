import { useState, type ComponentType } from "react";
import { Eye, EyeOff, GitCompareArrows, Play, RotateCcw, Route, Wheat } from "lucide-react";
import type { Passage, PassageView } from "./passageTypes";
import type { Table } from "./sandTable";
import "./dingjun-table.css";
import "./yiling-table.css";
import "./chibi-table.css";
import "./passage-table.css";

const modes = [["move","调动",Route],["supply","补给接应",Wheat],["risk","视野与风险",Eye]] as const;
const plans = [0,1] as const;
const phases = [0,1,2,3] as const;

function Pair({title,options,value,change}:{
  title:string; options:[string,string]; value:boolean; change:(v:boolean)=>void;
}) {
  return <div className="cb-pair" role="group" aria-label={title}>
    <b>{title}</b>
    {options.map((text,i)=><button type="button" key={text} aria-pressed={value===(i===1)}
      onClick={()=>change(i===1)}>{text}</button>)}
  </div>;
}

// Local rehearsal only. Neither plan, the map clock nor the player's orders are
// changed by moving the counters, comparing proposals or changing assumptions.
export default function PassageTable({seat,table,scenario,Field}:{
  seat:string; table:Table; scenario:Passage; Field:ComponentType<PassageView>;
}) {
  const [pick,choose] = useState<PassageView["plan"]>(0);
  const [compare,both] = useState(false);
  const [phase,advance] = useState<PassageView["phase"]>(0);
  const [layer,show] = useState<PassageView["layer"]>("move");
  const [pressure,vary] = useState(false);
  const [reserve,store] = useState(false);
  const [site,select] = useState<number|null>(null);
  const {title,steps,sites,condition,options,legend,sources,note} = scenario;
  function step(next:PassageView["phase"]) {
    advance(next);
    select(null);
  }
  const controls = <div className="dj-step cb-step">
    <div role="group" aria-label="预演进度">
      {phases.map(i=><button type="button" key={i} aria-pressed={phase===i} aria-label={steps[i]} title={steps[i]}
        onClick={()=>step(i)}>{i+1}</button>)}
    </div>
    <span>{steps[phase]}</span>
    <button type="button" className="dj-play" onClick={()=>step(phases[(phase+1)%4])}>
      {phase===3 ? <><RotateCcw/>重置预演</> : <><Play/>{phase ? "下一步" : "开始预演"}</>}
    </button>
  </div>;
  const layers = <div className="bt-tools" role="group" aria-label="查看图层">
    {modes.map(([key,label,Icon])=><button type="button" key={key} aria-pressed={layer===key}
      onClick={()=>{show(key);select(null);}}><Icon/>{label}</button>)}
  </div>;
  const settings = <div className="cb-switches">
    <Pair title={condition} options={options} value={pressure} change={v=>{vary(v);select(null);}}/>
    {scenario.reserve && <Pair title={scenario.reserveTitle ?? "接应"} options={scenario.reserve} value={reserve} change={v=>{store(v);select(null);}}/>}
  </div>;
  const key = <div className="pt-key">{legend.map(([color,label])=>
    <span key={label}><i style={{borderColor:color}}/>{label}</span>)}</div>;
  const detail = <p className="dj-detail" aria-live="polite">
    {site===null ? <><b><EyeOff/>尚不清楚</b>{table.mist}</> : <><b>{table.points[site][0]}</b>{table.points[site][4]}</>}
  </p>;
  function view(plan:PassageView["plan"]) { return {seat,plan,phase,pressure,reserve,layer}; }
  function map(plan:PassageView["plan"]) {
    return <div className="dj-ground cb-field" key={plan}>
      <Field {...view(plan)}/>
      {sites.map(([x,y],i)=><button type="button" key={i} className="dj-place" aria-pressed={site===i}
        style={{left:x+"%",top:y+"%"}} onClick={()=>select(site===i ? null : i)}>
        {table.points[i][0]}
      </button>)}
    </div>;
  }
  function report(plan:PassageView["plan"]) {
    const order = table.plans[plan];
    return <div className="dj-report" aria-live="polite">
      {!compare && <h3>{steps[phase]}</h3>}
      <p>{scenario.brief(view(plan))}</p>
      {layer!=="move" && <p className="cb-extra"><b>{layer==="risk" ? "再想一步" : "原定调度"}</b>
        {layer==="risk" ? order.risk : order.supply}</p>}
    </div>;
  }
  return <div className="bt-sheet dj-sheet yt-sheet cb-sheet pt-sheet" data-stage={phase}>
    <div className="dj-head">
      <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
      <div className="bt-plans" role="group" aria-label="预演方案" data-count="2">
        {plans.map(i=><button type="button" key={i} aria-pressed={pick===i || compare}
          onClick={()=>{choose(i);both(false);select(null);}}>
          <i style={{background:i===0 ? "#943719" : "#284d75"}}>{"甲乙"[i]}</i>{table.plans[i].name}
        </button>)}
        <button type="button" className="bt-compare" aria-pressed={compare} onClick={()=>both(!compare)}>
          <GitCompareArrows/>{compare ? "单看" : "对照"}
        </button>
      </div>
    </div>
    {compare ? <>
      <div className="dj-compare-tools">{layers}{controls}</div>
      {settings}
      <div className="dj-pair">
        {plans.map(plan=><section key={plan}>
          <div className="dj-caption"><b>{"甲乙"[plan]} · {table.plans[plan].name}</b>{steps[phase]}</div>
          {map(plan)}{report(plan)}
        </section>)}
      </div>
      {key}{detail}
    </> : <div className="dj-layout">
      <div>{map(pick)}{controls}</div>
      <div className="dj-info">
        {layers}{settings}{report(pick)}{key}{detail}
        <p className="dj-hint">点地名看地势。切换方案时保留进度。</p>
      </div>
    </div>}
    <details className="cb-evidence">
      <summary>史料记载 · {[...new Set(sources.map(s=>s.work))].join(" ")}</summary>
      {sources.map(({work,layer,excerpt,url},i)=><p key={i}>
        <a href={url} target="_blank" rel="noreferrer">{work} · {layer}</a> {excerpt}
      </p>)}
      <p>{note}</p>
    </details>
    <p className="bt-foot">地形、路线与行军次序为示意。预演不下令，不改变历史进程。</p>
  </div>;
}
