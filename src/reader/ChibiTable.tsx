import { useState } from "react";
import { Eye, GitCompareArrows, Play, RotateCcw, Route, Waves, Wind, Wheat } from "lucide-react";
import { briefing, fields, fieldFor, type Conditions, type Field, type Layer, type Phase } from "./chibiTerrain";
import { ChibiRiverField } from "./ChibiRiverField";
import { ChibiGateField } from "./ChibiGateField";
import { ChibiReliefField } from "./ChibiReliefField";
import type { Table } from "./sandTable";
import "./dingjun-table.css";
import "./yiling-table.css";
import "./chibi-table.css";

const layers = [["move","调动",Route],["supply","补给接应",Wheat],["risk","视野与风险",Eye]] as const;
const phases = [0,1,2,3] as const;
const ink = {south:"#174e8b",north:"#644226",relief:"#174e8b",gate:"#ad3216"};

function Register({field,plan,phase,layer}:{field:Field;plan:number;phase:Phase;layer:Layer}) {
  const river = field==="north" || field==="south";
  const [order,support] = {
    south: plan ? ["巡船","沿岸粮械"] : ["前船","接应小艇"],
    north: ["来船",plan ? "查验小船" : "引船"],
    relief: [plan ? "巡船" : "援船","粮船"],
    gate: plan ? ["上城守军","器械"] : ["出援骑兵","壕边接应"],
  }[field];
  return <div className="cb-key">
    <span><i style={{borderColor:ink[field]}}/>{order}</span>
    <span><i/>{support}</span>
    {river && <span><i/>瞭望范围</span>}
    {field==="south" && plan===0 && <span><i className="cb-pickup"/>接人处</span>}
    {river && !(field==="south" && plan===1) && (layer==="risk" || phase>=2) &&
      <span><i className="cb-ruler"/>距船阵的余地</span>}
    {river && layer==="risk" && <span><i className="cb-danger"/>需留意的水域</span>}
  </div>;
}

export default function ChibiTable({index,side,table}:{index:number;side:string;table:Table}) {
  const field = fieldFor(index,side);
  return field ? <Rehearsal key={field} field={field} table={table}/> : null;
}

function Rehearsal({field,table}:{field:Field;table:Table}) {
  const [pick,choose] = useState(0);
  const [compare,both] = useState(false);
  const [phase,advance] = useState<Phase>(0);
  const [layer,show] = useState<Layer>("move");
  const [conditions,setConditions] = useState<Conditions>({along:false,fast:false,pressure:false});
  const [site,select] = useState<number|null>(null);
  const {title,steps,sites,sources,question,alternatives,note} = fields[field];
  const river = field==="north" || field==="south";
  function step(next:Phase) {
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
  const tabs = <div className="bt-tools" role="group" aria-label="查看图层">
    {layers.map(([key,label,Icon])=><button type="button" key={key} aria-pressed={layer===key}
      onClick={()=>{show(key);select(null);}}><Icon/>{label}</button>)}
  </div>;
  function pair(key:keyof Conditions, label:string, options:string[]) {
    return <div className="cb-pair" role="group" aria-label={label}>
      <b>{key==="along" ? <Wind/> : key==="fast" ? <Waves/> : null}{label}</b>
      {options.map((option,i)=><button type="button" key={i} aria-pressed={Number(conditions[key])===i}
        onClick={()=>{setConditions({...conditions,[key]:Boolean(i)});select(null);}}>{option}</button>)}
    </div>;
  }
  const settings = <div className="cb-switches">
    {river && pair("along","风向",["吹向北岸","吹向下游"])}
    {river && pair("fast","水势",["缓流","急流"])}
    {pair("pressure",question,alternatives)}
  </div>;
  function board(p:number) {
    const props = {plan:p,phase,layer,pressure:conditions.pressure};
    return <div className="dj-ground cb-field" key={p}>
      {field==="gate" ? <ChibiGateField {...props}/> : field==="relief" ? <ChibiReliefField {...props}/> :
        <ChibiRiverField bank={field} {...props} conditions={conditions}/>}
      {sites.map(([x,y],i)=><button type="button" key={i} className="dj-place"
        style={{left:x+"%",top:y+"%"}} aria-pressed={site===i} onClick={()=>select(site===i ? null : i)}>
        {table.points[i][0]}
      </button>)}
    </div>;
  }
  function report(p:number) {
    const plan = table.plans[p];
    return <div className="dj-report" aria-live="polite">
      {!compare && <h3>{steps[phase]}</h3>}
      <p>{briefing(field,p,phase,conditions)}</p>
      {layer!=="move" && <p className="cb-extra"><b>{layer==="risk" ? "再想一步" : "接应安排"}</b>
        {layer==="risk" ? plan.risk : plan.supply}</p>}
      <Register field={field} plan={p} phase={phase} layer={layer}/>
    </div>;
  }
  const detail = <p className="dj-detail" aria-live="polite">
    {site===null ? <><b>尚不清楚</b>{table.mist}</> : <><b>{table.points[site][0]}</b>{table.points[site][4]}</>}
  </p>;
  return <div className="bt-sheet dj-sheet yt-sheet cb-sheet" data-stage={phase}>
    <div className="dj-head">
      <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
      <div className="bt-plans" role="group" aria-label="预演方案" data-count="2">
        {table.plans.map((plan,i)=><button type="button" key={i} aria-pressed={pick===i || compare}
          onClick={()=>{choose(i);both(false);select(null);}}>
          <i style={{background:i===0 ? "#943719" : "#284d75"}}>{"甲乙"[i]}</i>{plan.name}
        </button>)}
        <button type="button" className="bt-compare" aria-pressed={compare} onClick={()=>both(!compare)}>
          <GitCompareArrows/>{compare ? "单看" : "对照"}
        </button>
      </div>
    </div>
    {compare ? <>
      <div className="dj-compare-tools">{tabs}{controls}</div>
      {settings}
      <div className="dj-pair">
        {table.plans.map((plan,i)=><section key={i}>
          <div className="dj-caption"><b>{"甲乙"[i]} · {plan.name}</b>{steps[phase]}</div>
          {board(i)}{report(i)}
        </section>)}
      </div>
      {detail}
    </> : <div className="dj-layout">
      <div>{board(pick)}{controls}</div>
      <div className="dj-info">{tabs}{settings}{report(pick)}{detail}</div>
    </div>}
    <details className="cb-evidence">
      <summary>史料记载 · {[...new Set(sources.map(s=>s.work))].join(" ")}</summary>
      {sources.map(({work,layer,excerpt,url},i)=><p key={i}>
        <a href={url} target="_blank" rel="noreferrer">{work} · {layer}</a> {excerpt}
      </p>)}
      <p>{note}</p>
    </details>
    <p className="bt-foot">{river ? "风向、水势、瞭望范围和停船位置" : "地形、阵位和进退次序"}均为假设示意。预演不下令，史实在双方下令后揭晓。</p>
  </div>;
}
