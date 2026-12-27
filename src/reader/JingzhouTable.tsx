import { useState, type ReactNode } from "react";
import { ChevronRight, EyeOff, GitCompareArrows, Play, RotateCcw, Route, TriangleAlert, Wheat } from "lucide-react";
import type { Table } from "./sandTable";
import { fields, fieldFor, preview, type Field, type Phase } from "./jingzhouTerrain";
import { JingzhouField, inks, type Layer } from "./JingzhouField";
import { jingzhouSources } from "./jingzhouSources";
import "./dingjun-table.css";
import "./yiling-table.css";
import "./shu-terrain.css";
import "./jingzhou-table.css";

const layers = [["move","调动",Route],["supply","补给接应",Wheat],["risk","风险",TriangleAlert]] as const;
const floodKey = [
  {side:"cao",name:"守军"}, {side:"grain",name:"粮担"}, {side:"liu",name:"围船"},
] as const;

function RiverTable({field,table}:{field:Field;table:Table}) {
  const [pick,choose] = useState(0);
  const [compare,both] = useState(false);
  const [phase,advance] = useState<Phase>(0);
  const [layer,show] = useState<Layer>("move");
  const [condition,vary] = useState(field==="fan" ? 1 : 0);
  const [site,select] = useState<number|null>(null);
  const {title,steps,actions,conditions,sources} = fields[field];
  function step(next:Phase) {
    advance(next);
    select(null);
  }
  const tabs = <div className="bt-tools" role="group" aria-label="查看图层">
    {layers.map(([key,label,Icon])=><button type="button" key={key} aria-pressed={layer===key}
      onClick={()=>{show(key); select(null);}}><Icon/>{label}</button>)}
  </div>;
  const controls = <div className="dj-step">
    <span>{steps[phase]}</span>
    {phase===1 && <button type="button" aria-label="重置预演" onClick={()=>step(0)}><RotateCcw/></button>}
    <button type="button" className="dj-play" onClick={()=>step(phase===2 ? 0 : phase===0 ? 1 : 2)}>
      {phase===2 ? <><RotateCcw/>重置预演</> : <>{phase===0 ? <Play/> : <ChevronRight/>}{actions[phase]}</>}
    </button>
  </div>;
  const alternatives = conditions && (compare || (field==="alliance" ? pick===1 : field!=="chase" || !pick)) &&
    <div className="shu-alternatives" role="group" aria-label="改变假设">
      {conditions.map((label,i)=><button type="button" key={i} aria-pressed={condition===i}
        onClick={()=>{vary(i); select(null);}}>{label}</button>)}
    </div>;
  const detail = <p className="dj-detail" aria-live="polite">
    {site===null ? <><b><EyeOff/>尚不清楚</b>{table.mist}</> : <><b>{table.points[site][0]}</b>{table.points[site][4]}</>}
  </p>;
  function panel(p:number) {
    const plan = table.plans[p];
    const {lanes,report} = preview(field,p,phase,condition);
    return <div className="dj-report" aria-live="polite">
      {!compare && <h3>{layer==="risk" ? "险处在哪？" : layer==="supply" ? "补给与接应" : steps[phase]}</h3>}
      <p>{report}</p>
      {layer!=="move" && <p className="jz-order"><b>{layer==="risk" ? "再想一步" : "原定调度"}</b>
        {layer==="risk" ? plan.risk : plan.supply}</p>}
      <div className="shu-register">
        {(field==="fan" ? floodKey : lanes).map(({side,name})=><span key={name}>
          <i style={{borderColor:inks[side],borderStyle:side==="grain" ? "dashed" : "solid"}}/>{name}
        </span>)}
        {field==="fan" && <span>✕ 通路受阻</span>}
        {field==="rear" && <span>空旗位表示调离</span>}
      </div>
    </div>;
  }
  function map(p:number) {
    return <JingzhouField key={p} field={field} plan={p} phase={phase} layer={layer} condition={condition}
      table={table} site={site} select={i=>select(site===i ? null : i)}/>;
  }
  return <div className="bt-sheet dj-sheet yt-sheet shu-sheet jz-sheet" data-stage={phase}>
    <div className="dj-head">
      <div className="bt-heading"><h2>{title}</h2><span>情境推想</span></div>
      <div className="bt-plans" role="group" aria-label="预演方案" data-count="2">
        {table.plans.map((plan,i)=><button type="button" key={i} aria-pressed={pick===i || compare}
          onClick={()=>{choose(i); both(false); select(null);}}>
          <i style={{background:i===0 ? "#943719" : "#284d75"}}>{"甲乙"[i]}</i>{plan.name}
        </button>)}
        <button type="button" className="bt-compare" aria-pressed={compare} onClick={()=>both(!compare)}>
          <GitCompareArrows/>{compare ? "单看" : "对照"}
        </button>
      </div>
    </div>
    {compare ? <>
      <div className="dj-compare-tools">{tabs}{controls}</div>
      {alternatives}
      <div className="dj-pair">
        {table.plans.map((plan,i)=><section key={i}>
          <div className="dj-caption"><b>{"甲乙"[i]} · {plan.name}</b>{steps[phase]}</div>
          {map(i)}{panel(i)}
        </section>)}
      </div>
      {detail}
    </> : <div className="dj-layout">
      <div>{map(pick)}{controls}{alternatives}</div>
      <div className="dj-info">
        {tabs}{panel(pick)}{detail}
        <div className="dj-hint">点地名看地势。切换方案会保留当前进度。</div>
      </div>
    </div>}
    <details className="jz-record">
      <summary>史料记载 · {sources.map(id=>jingzhouSources[id].work).filter((w,i,a)=>a.indexOf(w)===i).join(" ")}</summary>
      {sources.map(id=>{
        const {work,layer,excerpt,url} = jingzhouSources[id];
        return <p key={id}><a href={url} target="_blank" rel="noreferrer">{work} · {layer}</a> {excerpt}</p>;
      })}
      {field==="alliance" && <p>《吕蒙传》这段议论的时间存疑。这里只取吕蒙对徐州地势的分析。</p>}
      {field==="fan" && <p>轻船夜走是史书所载的建议。泊船处、栈道和两处缺口的具体位置均为推想。</p>}
    </details>
    <p className="bt-foot">地形与路线为示意。水势、兵力调配和行军进度均为情境推想。预演不下令。</p>
  </div>;
}

export default function JingzhouTable({index,side,table,children}:{index:number;side:string;table:Table;children:ReactNode}) {
  const field = fieldFor(index,side);
  return field ? <RiverTable key={field} field={field} table={table}/> : children;
}
