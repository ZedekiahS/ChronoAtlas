import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Pause, Play, Repeat2, X } from "lucide-react";
import { advance, answerAt, begin, camera, citation, court, names, routeThrough, scene, stops, visit, xiakou,
  type Progress, type Reference } from "./liuBei208";
import { normalizeMapView } from "./navigation";
import "./liu-bei-journey.css";

type Props = {
  layer: SVGGElement | null;
  panel: HTMLElement | null;
  inspecting: boolean;
  project: (lon: number, lat: number) => [number, number];
  onView: (view: string) => void;
  onResume: () => void;
  onExit: () => void;
};

function Evidence({ refs, pack = false }: { refs: Reference[]; pack?: boolean }) {
  return refs.map((ref, i) => {
    const source = citation(ref, pack);
    return <figure key={i}>
      {ref.excerpt && <blockquote>{ref.excerpt}</blockquote>}
      <figcaption><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
        {ref.locator && !source.name.includes(ref.locator) && <span>{ref.locator}</span>}
      </figcaption>
    </figure>;
  });
}

// Only the SVG moves during a flight. As in mapPan, commit a single view to
// React and the URL, and yield ownership if another control changes the view.
function fly(svg: SVGSVGElement, to: number[], commit: Props["onView"]) {
  const initial = svg.getAttribute("viewBox")!;
  const from = initial.split(" ").map(Number);
  const target = normalizeMapView(to.join(" "));
  if (target === initial) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || from[2] > 22) {
    commit(target);
    return;
  }
  let painted = initial;
  let frame: number;
  const start = performance.now();
  const controls = svg.parentElement!;
  function stop() {
    cancelAnimationFrame(frame);
    controls.removeEventListener("pointerdown", interrupt, true);
    controls.removeEventListener("wheel", interrupt, true);
    controls.removeEventListener("keydown", interrupt, true);
  }
  function interrupt() {
    stop();
    if (svg.getAttribute("viewBox") === painted) commit(normalizeMapView(painted));
  }
  function draw(now: number) {
    if (svg.getAttribute("viewBox") !== painted) return stop();
    const t = Math.min(1, Math.max(0, (now - start) / 680));
    const ease = t * t * (3 - 2 * t);
    painted = t === 1 ? target : from.map((v, i) => v + (to[i] - v) * ease).join(" ");
    svg.setAttribute("viewBox", painted);
    if (t < 1) frame = requestAnimationFrame(draw);
    else { stop(); commit(target); }
  }
  controls.addEventListener("pointerdown", interrupt, true);
  controls.addEventListener("wheel", interrupt, true);
  controls.addEventListener("keydown", interrupt, true);
  frame = requestAnimationFrame(draw);
  return () => {
    stop();
    if (painted !== target && svg.getAttribute("viewBox") === painted) svg.setAttribute("viewBox", initial);
  };
}

function Route({ state, project }: { state: Progress; project: Props["project"] }) {
  const points = routeThrough(state.index, project);
  const current = points.find(p => p.index === state.index);
  return <g data-journey-stop={stops[state.index].seq}>
    {points.map(({ id, xy: [x, y], index }, i) => {
      const prev = points[i - 1];
      const line = prev && (prev.xy[0] !== x || prev.xy[1] !== y);
      // A further stop can use the same estimate, e.g. Dangyang and Changban.
      const hidden = points.slice(i + 1).some(q => Math.hypot(q.xy[0] - x, q.xy[1] - y) < .15);
      return <g key={id}>
        {line && <clipPath id={id + "-reveal"}>
          <circle className="journey-reveal-line" cx={prev.xy[0]} cy={prev.xy[1]}
            r={Math.hypot(x - prev.xy[0], y - prev.xy[1]) + .25} />
        </clipPath>}
        {line && <g className="journey-leg" clipPath={"url(#" + id + "-reveal)"}>
          <path d={`M${prev.xy} L${x},${y}`} stroke="#412b1a" strokeWidth="5" />
          <path d={`M${prev.xy} L${x},${y}`} stroke="#ffdf85" strokeWidth="2.6"
            strokeDasharray={index > prev.index + 1 ? "5 5" : undefined} />
        </g>}
        {!hidden && <g transform={`translate(${x} ${y})`}>
          <g className={line ? "journey-sign arrival" : "journey-sign"}>
            <circle r="4.5" stroke="#412b1a" strokeWidth="2" fill="#ffdf85" />
            {current?.id === id && !state.atCourt && <>
              <circle r="10" fill="none" stroke="#ffe7a4" strokeWidth="2" />
              <path d="M0-6 V-48 H58 L51-35 L58-22 H0" fill="#8e3020" stroke="#ffebba" strokeWidth="1.6" />
              <text x="25" y="-30" textAnchor="middle" fill="#fff6d8" fontSize="15" fontWeight="bold">{names[index]}</text>
            </>}
          </g>
        </g>}
      </g>;
    })}
  </g>;
}

const headings = ["曹军已到宛城", "隔城相望", "十万人同行", "败后何往", "遇见关羽的船队", "请命东行", "江边候船", "联军破曹", "水陆并进"];
const mapNotes = [
  "汉水北岸，樊城位置取近似值。", "渡过汉水，刘备来到襄阳城下。",
  "借今当阳示意南撤途中。", "长坂位置有争议，与上站共用当阳示意点。",
  "渡口位置未详，镜头只展示汉水沿线。", "虚线跨过汉津，仅示意行程先后。",
  "樊口取今鄂州西侧的大致位置。", "战场位置有争议，只展示长江中游。",
  "史书记至南郡，未指明城邑。地图仍显示 208 年。"
];

export default function LiuBeiJourney({ layer, panel, inspecting, project, onView, onResume, onExit }: Props) {
  const [state, setState] = useState(begin);
  const { index, atCourt, playing, focus } = state;
  const { stop, id, decision, answer, waiting } = scene(state);
  const last = index === stops.length - 1;
  const pause = useCallback(() => setState(prev => prev.playing ? { ...prev, playing: false } : prev), []);
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!layer?.ownerSVGElement || inspecting) return;
    return fly(layer.ownerSVGElement, camera(state, project), onView);
  }, [layer, index, atCourt, focus, inspecting, project, onView]);
  useEffect(() => {
    if (!panel || inspecting) return;
    panel.scrollTop = 0;
  }, [panel, id, inspecting]);
  useEffect(() => {
    if (!playing) return;
    if (inspecting || !layer || !panel) { pause(); return; }
    const map = layer.ownerSVGElement!.parentElement!;
    const timer = window.setTimeout(() => setState(advance), 8000);
    const hide = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", hide);
    map.addEventListener("pointerdown", pause, true);
    map.addEventListener("wheel", pause, true);
    map.addEventListener("keydown", pause, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
      map.removeEventListener("pointerdown", pause, true);
      map.removeEventListener("wheel", pause, true);
      map.removeEventListener("keydown", pause, true);
    };
  }, [playing, id, inspecting, panel, layer, pause]);

  function go(to: number, seat = false) {
    if (inspecting) onResume();
    setState(visit(state, to, seat));
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  const name = atCourt ? "柴桑" : names[index];
  const author = atCourt ? "孙权" : "刘备";
  const showCourt = index === xiakou && !atCourt;
  const historical = decision?.options.find(option => option.chosen);
  const togglePlay = () => setState(prev => last ? { ...begin(), playing: true } : { ...prev, playing: !prev.playing });

  return <>
    <div ref={bar} className="journey-bar">
      <div className="journey-row">
        <h2><span>208 年</span>刘备行迹</h2>
        <div className="journey-actions">
          {inspecting ? <button type="button" className="journey-primary" onClick={() => go(index, atCourt)}>返回行迹</button>
            : <button type="button" className="journey-primary" onClick={togglePlay}
                disabled={!layer || !panel || waiting} title={waiting ? "选择一项或直接看史实后继续" : "每站停留八秒，遇到抉择自动暂停"}>
                {playing ? <Pause /> : <Play />}{last ? "重播" : playing ? "暂停" : "播放行迹"}</button>}
          <button type="button" onClick={onExit}><X />退出行迹</button>
        </div>
      </div>
      <nav aria-label="刘备行迹九站">
        {names.map((label, i) => <button type="button" key={label} onClick={() => go(i)}
          aria-current={i === index ? "step" : undefined} className={i < index ? "passed" : ""}>{label}</button>)}
      </nav>
    </div>

    {layer && createPortal(<Route state={state} project={project} />, layer)}
    {panel && !inspecting && createPortal(<article className="journey-story" key={id}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{atCourt ? court.timeLabel : stop.timeLabel}</span>
          <span>{atCourt ? "孙权视角" : `第 ${index + 1} 站 / 共 ${stops.length} 站`}</span></div>
        <h2>{name}<span>{atCourt ? "江东议战" : headings[index]}</span></h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(atCourt ? index : index - 1)}>
          <ArrowLeft />{atCourt ? "回到夏口" : "上一站"}</button>
        <button type="button" onClick={() => go(index, atCourt)}><LocateFixed />定位</button>
        <button type="button" onClick={() => last ? onExit() : go(index + 1)}>
          {last ? "结束行迹" : atCourt ? "回到刘备" : "下一站"}<ArrowRight /></button>
      </div>
      <p>{atCourt ? "诸葛亮随鲁肃前来。刘备仍在江夏，等候江东的消息。曹操得到荆州水军，江东的长江之险还能倚靠吗？" : stop.situation}</p>

      {showCourt && <button type="button" className="journey-seat" onClick={() => go(index, true)}>
        <Repeat2 /><span>随诸葛亮去柴桑<small>换到孙权视角，听江东议战</small></span><ArrowRight />
      </button>}
      {decision && <section className="journey-question">
        <h3>{decision.question}</h3>
        {decision.options.map(option => <button type="button" key={option.label} aria-pressed={answer === option.label}
          onClick={() => setState(answerAt(state, option.label))}>
          <span>{option.label}</span>{answer === option.label && <Check />}</button>)}
        {!answer ? <button className="journey-reveal" type="button" onClick={() => setState(answerAt(state, "skip"))}>直接看史实</button> :
          <div className="journey-outcome" aria-live="polite">
            <strong>{author}的选择 · {historical?.label}</strong>
            <p>{decision.outcome}</p>
            {!atCourt && decision.options.map(option =>
              <small key={option.label}>{option.label} · {option.advocates}</small>)}
            {decision.note && <small>{decision.note}</small>}
          </div>}
      </section>}
      {!waiting && <details onToggle={e => { if (e.currentTarget.open) pause(); }}>
        <summary><BookOpen />史料与异说<ChevronDown /></summary>
        <Evidence refs={atCourt ? court.sourceRefs : stop.sourceRefs} />
        {decision && decision.options.map(option => <div key={option.label}>
          <h4>{option.label}{atCourt && " · " + option.advocates}</h4><Evidence refs={option.sourceRefs} />
        </div>)}
        {decision && <Evidence refs={decision.outcomeRefs} pack={atCourt} />}
        {!atCourt && stop.variants?.map(variant => <div key={variant.point}>
          <h4>{variant.point}</h4>
          {variant.versions.map(version => <div key={version.says}>
            <p>{version.says}</p><Evidence refs={version.sourceRefs} />
          </div>)}
        </div>)}
        {!atCourt && <><p>{stop.timeBasis}</p>{stop.timeRef && <Evidence refs={[stop.timeRef]} />}</>}
      </details>}
      <footer>
        <strong>{atCourt ? "柴桑 · 今江西九江西南" : stop.place.modern}</strong>
        <p>{atCourt ? "出使的是诸葛亮。图上只保留刘备走过的站点。" : mapNotes[index]}</p>
        {!atCourt && stop.place.adminNote && <p>{stop.seq === 31
          ? "樊城当时在南阳郡邓县境内，地图沿用后来的襄阳郡边界。"
          : stop.place.adminNote}</p>}
        {!atCourt && stop.place.adminRefs && <Evidence refs={stop.place.adminRefs} />}
        <small>连线示意先后顺序，郡界参照约 262 年。</small>
      </footer>
    </article>, panel)}
  </>;
}
