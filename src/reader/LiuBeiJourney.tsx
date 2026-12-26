import { lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Pause, Play, Repeat2, Swords, X } from "lucide-react";
import { advance, answerAt, begin, camera, companions, court, follow, isLiu, itinerary, mapPosition, resumeJourney, routeThrough, scene, switchRoute, visit,
  type Progress } from "./liuBei208";
import { guanduFromWalk, hanzhongFromWalk, jingzhouFromWalk, journeys, journeyYear, mainRoutes, yilingFromWalk, type BattleCursor, type GuanduCursor, type HanzhongCursor, type JingzhouCursor, type YilingCursor } from "./liuBeiItinerary";
import { mapPlaces } from "./mapLayers";
import { Evidence, fly, useJourneyClock, type JourneyProps as Props } from "./journeyShared";
import { battleEntry } from "./redCliffs";
import RedCliffsBattle from "./RedCliffsBattle";
import GuanduBattle from "./GuanduBattle";
import YilingBattle from "./YilingBattle";
import JingzhouBattle from "./JingzhouBattle";
import GaopingBattle from "./GaopingBattle";
import "./liu-bei-journey.css";

const ShuBattle = lazy(() => import("./ShuBattle"));
const HanzhongBattle = lazy(() => import("./HanzhongBattle"));
const QishanBattle = lazy(() => import("./QishanBattle"));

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

export default function PersonJourney(props: Props & {
  /** Counts the moves through the browser history. Each one reopens a battle from what was kept. */
  visit: number;
  onReveal: (act: number | null) => void; onReading: () => void; readingNotice: React.RefObject<HTMLDialogElement | null>;
}) {
  const { cursor, onTravel, visit } = props;
  const [progress, setState] = useState(() => "side" in cursor ? begin() : begin(cursor.mode, cursor.index));
  const returnIndex = useRef<number | undefined>(undefined);
  const fromWalk = useRef(false);
  const onReturn = fromWalk.current ? () => onTravel(progress) : undefined;
  if (cursor.mode === "hanzhong") return <HanzhongBattle {...props} key={visit} cursor={cursor} onReturn={onReturn} />;
  if (cursor.mode === "qishan") return <QishanBattle {...props} key={visit} cursor={cursor} />;
  if (cursor.mode === "guandu") {
    return <GuanduBattle {...props} key={visit} cursor={cursor} onReturn={onReturn} />;
  }
  if (cursor.mode === "yiling") return <YilingBattle {...props} key={visit} cursor={cursor} onReturn={onReturn} />;
  const onAnswer = (id: string, answer: string) => setState(prev => ({ ...prev, answers: { ...prev.answers, [id]: answer } }));
  if (cursor.mode === "jingzhou") {
    return <JingzhouBattle {...props} key={visit} cursor={cursor} onReturn={onReturn} />;
  }
  if (cursor.mode === "gaoping") {
    return <GaopingBattle {...props} key={visit} cursor={cursor} onReturn={onReturn} />;
  }
  if (cursor.mode === "shu-fall") return <ShuBattle {...props} key={visit} cursor={cursor} />;
  if (cursor.mode === "red-cliffs") {
    return <RedCliffsBattle {...props} key={visit} cursor={cursor} answers={progress.answers} onAnswer={onAnswer} onReturn={onReturn} />;
  }
  return <Walk {...props} state={{ ...progress, ...cursor }} setState={setState} returnIndex={returnIndex}
    onBattle={(state, battle) => {
      fromWalk.current = true;
      setState({ ...state, playing: false });
      onTravel(battle);
    }} />;
}

function Walk(props: Props & {
  state: Progress;
  setState: React.Dispatch<React.SetStateAction<Progress>>;
  returnIndex: React.RefObject<number | undefined>;
  onBattle: (state: Progress, battle: BattleCursor | GuanduCursor | HanzhongCursor | YilingCursor | JingzhouCursor) => void;
}) {
  const { state, setState, returnIndex, onTravel, layer, panel, inspecting, project, onView, onResume, onExit } = props;
  const { index, mode, atCourt, playing, focus, returnTo } = state;
  const { stops, names } = itinerary(mode);
  const { stop, id, decision, answer, waiting, seat, perspective } = scene(state);
  const position = mapPosition(state);
  const last = index === stops.length - 1;
  const core = mode !== "208";
  const owner = journeys[mode].name;
  const links = companions(state);
  const battle = guanduFromWalk(state) ?? yilingFromWalk(state) ?? jingzhouFromWalk(state) ?? battleEntry(state);
  const hanzhong = hanzhongFromWalk(state);
  const chaisang = perspective?.id === court.id;
  const rail = useRef<HTMLElement>(null);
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
  useJourneyClock(props, playing, id, pause, () => move(advance(state)));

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
      {hanzhong && <button type="button" className="battle-link" onClick={() => props.onBattle(state, hanzhong)}>
        <Swords /><span>汉中之战 · 第 {hanzhong.index + 1} 幕<small>{hanzhong.index === 0 ? "曹操进了南郑，还要往南走吗？" : hanzhong.index === 3 ? "站在定军山上，等一个出击的时机" : "阳平相持，留军还是撤回关中？"}</small></span><ArrowRight />
      </button>}
      {battle && <button type="button" className="battle-link" onClick={() => props.onBattle(state, battle)}>
        <Swords />{battle.mode === "guandu"
          ? <span>官渡 · 曹袁推演<small>从徐州到乌巢，换到曹操或袁绍一方</small></span>
          : battle.mode === "yiling" ? <span>夷陵 · 吴蜀推演<small>从成都议伐到白帝收兵，坐到刘备、孙权或陆逊的位子上</small></span>
          : battle.mode === "jingzhou" ? <span>襄樊 · 三方推演<small>从前将军印到江陵城门，坐到关羽、曹仁或孙权的位子上</small></span>
          : <span>赤壁 · 三方推演<small>同一幕，换到刘备、曹操或孙权一方</small></span>}<ArrowRight />
      </button>}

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
