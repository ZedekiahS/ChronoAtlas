import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Pause, Play, Repeat2, X } from "lucide-react";
import { advance, answerAt, begin, camera, citation, companions, court, follow, isLiu, itinerary, mapPosition, resumeJourney, routeThrough, scene, switchRoute, visit,
  type Progress, type Reference } from "./liuBei208";
import { journeys, journeyYear, mainRoutes, type JourneyCursor } from "./liuBeiItinerary";
import { mapPlaces } from "./mapLayers";
import { normalizeMapView } from "./navigation";
import "./liu-bei-journey.css";

type Props = {
  cursor: JourneyCursor;
  onTravel: (cursor: JourneyCursor) => void;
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
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || from[2] > 22 ||
      Math.hypot(to[0] - from[0], to[1] - from[1]) > to[2] * 2) {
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

function Route({ state, project }: { state: ReturnType<typeof mapPosition>; project: Props["project"] }) {
  const { stops, names } = itinerary(state.mode);
  const points = routeThrough(state.index, project, state.mode);
  const flagWidth = 26 + names[state.index].length * 16;
  // At Zhuo the neighboring city of Ji lies directly under a right-facing flag.
  const faceLeft = state.mode === "core" && stops[state.index].seq === 3;
  // Hide only the coincident place label while this flag is visible.
  // Sequence numbers repeat across the three chronicles.
  const point = state.flag ? stops[state.index].place.point : null;
  const city = point && mapPlaces.find(p => p.lon === point.lon && p.lat === point.lat);
  const color = state.mode === "cao-cao" ? "#293c6b" : state.mode === "sun-quan" ? "#14574d" : "#8e3020";
  return <g data-journey-stop={stops[state.index].seq} data-journey-mode={state.mode}>
    {city && <style>{`#china-commandery-map .map-place[data-place-id="${city.id}"] text { opacity: 0; }`}</style>}
    {points.map(({ id, seq, xy: [x, y], index }, i) => {
      const prev = points[i - 1];
      const line = prev && (prev.xy[0] !== x || prev.xy[1] !== y);
      // A further stop can use the same estimate, e.g. Dangyang and Changban.
      const hidden = points.slice(i + 1).some(q => Math.hypot(q.xy[0] - x, q.xy[1] - y) < .15);
      return <g key={id}>
        {line && <clipPath id={id + "-reveal"}>
          <circle className="journey-reveal-line" cx={prev.xy[0]} cy={prev.xy[1]}
            r={Math.hypot(x - prev.xy[0], y - prev.xy[1]) + .25} />
        </clipPath>}
        {line && <g className="journey-leg" opacity={state.mode !== "208" && index < state.index - 1 ? .38 : 1} clipPath={"url(#" + id + "-reveal)"}>
          <path d={`M${prev.xy} L${x},${y}`} stroke="#412b1a" strokeWidth="5" />
          <path d={`M${prev.xy} L${x},${y}`} stroke="#ffdf85" strokeWidth="2.6"
            strokeDasharray={seq > prev.seq + 1 ? "5 5" : undefined} />
        </g>}
        {!hidden && <g transform={`translate(${x} ${y})`}>
          <g className={line ? "journey-sign arrival" : "journey-sign"}>
            <circle r="4.5" stroke="#412b1a" strokeWidth="2" fill="#ffdf85" />
            {state.flag === seq && <>
              <circle r="10" fill="none" stroke="#ffe7a4" strokeWidth="2" />
              <path transform={faceLeft ? "scale(-1 1)" : undefined} d={`M0-6 V-48 H${flagWidth} L${flagWidth - 7}-35 L${flagWidth}-22 H0`} fill={color} stroke="#ffebba" strokeWidth="1.6" />
              <text data-journey-flag={seq} x={(faceLeft ? -1 : 1) * (flagWidth / 2 - 4)} y="-30" textAnchor="middle" fill="#fff6d8" fontSize="15" fontWeight="bold">{names[index]}</text>
            </>}
          </g>
        </g>}
      </g>;
    })}
  </g>;
}

const coreHeadings = [
  "马商相助", "刺客不忍下手", "徐州来迎", "席间论英雄", "投奔袁绍",
  "荆州北门", "三顾茅庐", "十万人同行", "请命东行", "联军破曹",
  "立营油江口", "地少人多", "宾主相会", "庞统献三计", "刘璋出降",
  "争夺汉中", "登坛称王", "群臣劝进", "夷陵兵败", "永安托孤",
];
const coreNotes: Record<number, string> = {
  3: "借涿县标示起兵的地区，史书没有记下具体地点。",
  24: "袁绍出邺相迎，旗帜标在邺城，不代表两人相见的地点。",
  33: "借今当阳示意南撤途中。",
  38: "战场位置有争议，只展示长江中游。",
  46: "211 年末入驻葭萌。地图取庞统献计的 212 年。",
  58: "借成都标示武担之南，未另标武担山。",
  65: "用白帝城标示刘备在永安的最后一站，未标出永安宫的具体位置。",
};

const headings = ["曹军已到宛城", "隔城相望", "十万人同行", "败后何往", "遇见关羽的船队", "请命东行", "江边候船", "联军破曹", "水陆并进"];
const mapNotes = [
  "汉水北岸，樊城位置取近似值。", "渡过汉水，刘备来到襄阳城下。",
  "借今当阳示意南撤途中。", "长坂位置有争议，与上站共用当阳示意点。",
  "渡口位置未详，镜头只展示汉水沿线。", "虚线跨过汉津，仅示意行程先后。",
  "樊口取今鄂州西侧的大致位置。", "战场位置有争议，只展示长江中游。",
  "史书记至南郡，未指明城邑。地图仍显示 208 年。"
];

export default function PersonJourney({ cursor, onTravel, layer, panel, inspecting, project, onView, onResume, onExit }: Props) {
  const [progress, setState] = useState(() => begin(cursor.mode, cursor.index));
  const state = { ...progress, ...cursor };
  const { index, mode, atCourt, playing, focus, returnTo } = state;
  const { stops, names } = itinerary(mode);
  const { stop, id, decision, answer, waiting, seat, perspective } = scene(state);
  const position = mapPosition(state);
  const last = index === stops.length - 1;
  const core = mode !== "208";
  const owner = journeys[mode].name;
  const links = companions(state);
  const chaisang = perspective?.id === court.id;
  const rail = useRef<HTMLElement>(null);
  const returnIndex = useRef<number | undefined>(undefined);
  function move(next: Progress) {
    setState(next);
    if (next.index !== index || next.mode !== mode) onTravel(next);
  }
  function changeRoute() {
    if (inspecting) onResume();
    if (core) returnIndex.current = index;
    move(switchRoute(state, returnIndex.current));
  }
  function navigate(next: Progress) {
    if (inspecting) onResume();
    move(next);
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  useLayoutEffect(() => {
    const track = rail.current;
    const active = track?.querySelector<HTMLElement>("[aria-current]");
    if (!track || !active) return;
    const center = () => { track.scrollLeft = active.offsetLeft - (track.clientWidth - active.offsetWidth) / 2; };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(track);
    return () => observer.disconnect();
  }, [index, mode]);
  const pause = useCallback(() => setState(prev => prev.playing ? { ...prev, playing: false } : prev), []);
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!layer?.ownerSVGElement || inspecting) return;
    return fly(layer.ownerSVGElement, camera(position, project), onView);
  }, [layer, mode, position.index, atCourt, focus, inspecting, project, onView]);
  useEffect(() => {
    if (!panel || inspecting) return;
    panel.scrollTop = 0;
  }, [panel, id, inspecting]);
  useEffect(() => {
    if (!playing) return;
    if (inspecting || !layer || !panel) { pause(); return; }
    const map = layer.ownerSVGElement!.parentElement!;
    const timer = window.setTimeout(() => move(advance(state)), 8000);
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
  }, [playing, mode, id, inspecting, panel, layer, pause]);

  function go(to: number, seat = false) {
    navigate(visit(state, to, seat));
  }
  const name = perspective?.where ?? names[position.index];
  const author = perspective?.author ?? owner;
  const historical = decision?.options.find(option => option.chosen);
  const sameAdvisor = decision && decision.options.every(option => option.advocates === decision.options[0].advocates);
  const togglePlay = () => move(last ? { ...begin(mode), returnTo, playing: !stops[0].decision } : { ...state, playing: !playing });
  const note = mode === "core" ? coreNotes[stop.seq] : mode === "208" ? mapNotes[index] : stop.locationNote;

  return <>
    <div ref={bar} className="journey-bar">
      <div className="journey-row">
        <h2><span>{journeyYear(state)} 年</span>
          <label className="journey-person">{owner}行迹<ChevronDown />
            <select aria-label="切换人物行迹" value={mode === "208" ? "core" : mode} onFocus={pause}
              onChange={e => {
                const to = mainRoutes.find(key => key === e.currentTarget.value)!;
                navigate(follow(state, links.find(link => link.mode === to) ?? { mode: to, index: 0 }));
              }}>
              {mainRoutes.map(key => {
                const link = links.find(item => item.mode === key);
                const place = owner === journeys[key].name ? names[index] : link?.place ?? itinerary(key).names[0];
                return <option key={key} value={key}>{journeys[key].name}行迹 · {place}</option>;
              })}
            </select>
          </label>
        </h2>
        <div className="journey-actions">
          {isLiu(mode) && <button type="button" onClick={changeRoute} className="journey-branch">
            <Repeat2 />{core ? "208 年九站" : returnIndex.current == null ? "全程二十站" : "返回主线"}
          </button>}
          {inspecting ? <button type="button" className="journey-primary" onClick={() => go(index, atCourt)}>返回行迹</button>
            : <button type="button" className="journey-primary" onClick={togglePlay}
                disabled={!layer || !panel || waiting} title={waiting ? "选择一项或直接看史实后继续" : "每站停留八秒，遇到抉择自动暂停"}>
                {playing ? <Pause /> : <Play />}{last ? "重播" : playing ? "暂停" : "播放行迹"}</button>}
          <button type="button" onClick={onExit}><X />退出行迹</button>
        </div>
      </div>
      <nav ref={rail} aria-label={owner + (core ? "行迹二十站" : "行迹九站")} className={core ? "journey-core" : undefined}>
        {names.map((label, i) => <button type="button" key={stops[i].id} onClick={() => go(i)}
          aria-current={i === index ? "step" : undefined} className={i < index ? "passed" : ""}>
          {label}{core && <small>{journeyYear({ mode, index: i })}</small>}
        </button>)}
      </nav>
    </div>

    {layer && createPortal(<Route state={position} project={project} />, layer)}
    {panel && !inspecting && createPortal(<article className="journey-story" key={id}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{chaisang ? court.timeLabel : atCourt ? journeyYear(state) + " 年" : stop.timeLabel}</span>
          <span>{atCourt ? author + "视角" : `第 ${index + 1} 站 / 共 ${stops.length} 站`}</span></div>
        <h2>{name}<span>{perspective?.heading ?? stop.heading ?? (core ? coreHeadings[index] : headings[index])}</span></h2>
        {!atCourt && !stop.place.point && <small>仅示相关区域，未标个人位置</small>}
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(atCourt ? index : index - 1)}>
          <ArrowLeft />{atCourt ? (chaisang ? "回到夏口" : "回到刘备") : "上一站"}</button>
        <button type="button" onClick={() => go(index, atCourt)}><LocateFixed />定位</button>
        <button type="button" onClick={() => !last ? go(index + 1) : !core && returnIndex.current != null ? changeRoute() : onExit()}>
          {last ? (!core && returnIndex.current != null ? "返回主线" : "结束行迹") : "下一站"}<ArrowRight /></button>
      </div>
      {returnTo && <button type="button" className="journey-return" onClick={() => navigate(resumeJourney(state))}>
        <ArrowLeft />回到{journeys[returnTo.mode].name}行迹 · {returnTo.atCourt
          ? scene({ ...state, ...returnTo }).perspective?.heading
          : itinerary(returnTo.mode).names[returnTo.index]}
      </button>}
      <p>{perspective?.situation ?? stop.situation}</p>

      {decision && <section className="journey-question">
        <h3>{decision.question}</h3>
        {decision.options.map(option => <button type="button" key={option.label} aria-pressed={answer === option.label}
          onClick={() => setState(answerAt(state, option.label))}>
          <span>{option.label}</span>{answer === option.label && <Check />}</button>)}
        {!answer ? <button className="journey-reveal" type="button" onClick={() => setState(answerAt(state, "skip"))}>直接看史实</button> :
          <div className="journey-outcome" aria-live="polite">
            <strong>{decision.outcomeLabel ?? author + "的选择"} · {historical?.label.split("：")[0]}</strong>
            <p>{decision.outcome}</p>
            {!sameAdvisor && decision.options.map(option =>
              <small key={option.label}>{option.label} · {option.advocates}</small>)}
            {decision.note && <small>{decision.note}</small>}
          </div>}
      </section>}
      {seat && !atCourt && !waiting && <button type="button" className="journey-seat" onClick={() => go(index, true)}>
        <Repeat2 /><span>{seat.id === court.id ? "随诸葛亮去柴桑" : "换到" + seat.author + "视角"}
          <small>{seat.id === court.id ? "换到孙权视角，听江东议战" : seat.decision.question}</small></span><ArrowRight />
      </button>}
      {!waiting && links.map(link => {
        const target = journeys[link.mode].name;
        // Keep the existing guest decision first. After answering it, offer
        // the full walk instead of repeating the question.
        if (seat?.author === target && !atCourt) return null;
        if (perspective && perspective.author !== target) return null;
        if (returnTo && journeys[returnTo.mode].name === target &&
            itinerary(returnTo.mode).stops[returnTo.index].seq === itinerary(link.mode).stops[link.index].seq) return null;
        return <button key={link.mode} type="button" className="journey-seat journey-cross"
          onClick={() => navigate(follow(state, link))}>
          <Repeat2 /><span>{perspective?.author === target ? "继续" : "转到"}{target}行迹 · {link.place}
            <small>{link.title} · {itinerary(link.mode).stops[link.index].heading ?? coreHeadings[link.index]}</small>
          </span><ArrowRight />
        </button>;
      })}
      {!waiting && <details onToggle={e => { if (e.currentTarget.open) pause(); }}>
        <summary><BookOpen />史料与异说<ChevronDown /></summary>
        {!atCourt && <Evidence refs={stop.sourceRefs} />}
        {chaisang && <Evidence refs={court.sourceRefs} />}
        {decision && decision.options.map(option => <div key={option.label}>
          <h4>{option.label}{atCourt && " · " + option.advocates}</h4><Evidence refs={option.sourceRefs} />
        </div>)}
        {decision && <Evidence refs={decision.outcomeRefs} pack={chaisang} />}
        {!atCourt && stop.variants?.map(variant => <div key={variant.point}>
          <h4>{variant.point}</h4>
          {variant.versions.map(version => <div key={version.says}>
            <p>{version.says}</p><Evidence refs={version.sourceRefs} />
          </div>)}
        </div>)}
        {!atCourt && <><p>{stop.timeBasis}</p>{stop.timeRef && <Evidence refs={[stop.timeRef]} />}</>}
      </details>}
      <footer>
        <strong>{position.index !== index && "目的地 · 京口 · "}{chaisang ? "柴桑 · 今江西九江西南" : [stop.place.adminThen, stop.place.modern].filter(Boolean).join(" · ")}</strong>
        {chaisang ? <p>出使的是诸葛亮。图上只保留刘备走过的站点。</p>
          : atCourt ? <p>这里只切换叙述视角，地图仍显示刘备的行迹。</p>
          : note ? <p>{note}</p> : stop.place.point?.source === "approx" && <p>旗帜标示大致位置。</p>}
        {!atCourt && stop.place.adminNote && <p>{stop.seq === 31
          ? "樊城当时在南阳郡邓县境内，地图沿用后来的襄阳郡边界。"
          : stop.place.adminNote}</p>}
        {!atCourt && stop.place.adminRefs && <Evidence refs={stop.place.adminRefs} />}
        <small>{core ? "连线只示先后，虚线略去中途停留。地块颜色表示当年势力范围。" : "连线示意先后顺序。"}郡界参照约 262 年。</small>
      </footer>
    </article>, panel)}
  </>;
}
