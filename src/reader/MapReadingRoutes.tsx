import { ArrowLeft, ArrowRight } from "lucide-react";
import { stepKey, type PublishedRoute, type PublishedStep } from "./readingRoutes";

type RouteProps = {
  routes: PublishedRoute[];
  selected: string;
  onSelect: (step: PublishedStep) => void;
};

export function ReadingRoutePicker({ routes, selected, onSelect }: RouteProps) {
  if (!routes.length) return null;
  const options = routes.flatMap(route => route.steps);
  return <label className="map-activity-picker">阅读路线
    <select aria-label="选择地图阅读路线与站点" value={options.some(step => stepKey(step) === selected) ? selected : ""}
      onChange={event => {
        const step = options.find(item => stepKey(item) === event.currentTarget.value);
        if (step) onSelect(step);
      }}>
      <option value="" disabled>选择路线与站点</option>
      {routes.map(route => <optgroup key={route.title} label={route.title}>
        {route.steps.map(step => <option key={stepKey(step)} value={stepKey(step)}>{step.year} 年 · {step.featureId} · {step.title}</option>)}
      </optgroup>)}
    </select>
  </label>;
}

export function ReadingRouteNeighbors({ routes, selected, onSelect }: RouteProps) {
  const route = routes.find(item => item.steps.some(step => stepKey(step) === selected));
  if (!route) return null;
  const index = route.steps.findIndex(step => stepKey(step) === selected);
  const current = route.steps[index], previous = route.steps[index - 1], next = route.steps[index + 1];
  const revisits = routes.filter(other => other !== route)
    .flatMap(other => other.steps.filter(step => step.featureId === current.featureId && step.year !== current.year));
  return <section><h3>{route.title}</h3>
    <nav className="reader-event-neighbors" aria-label="地图阅读路线">
      {previous && <button type="button" onClick={() => onSelect(previous)}><small>上一站 · {previous.year} 年 · {previous.featureId}</small><span>{previous.title}</span><ArrowLeft size={16} /></button>}
      {next && <button type="button" onClick={() => onSelect(next)}><small>下一站 · {next.year} 年 · {next.featureId}</small><span>{next.title}</span><ArrowRight size={16} /></button>}
      {revisits.map(step => <button key={stepKey(step)} type="button" onClick={() => onSelect(step)}><small>同一地块 · {step.year} 年 · {step.featureId}</small><span>{step.title}</span><ArrowRight size={16} /></button>)}
    </nav>
  </section>;
}
