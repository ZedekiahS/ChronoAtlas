import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Pause, Play, Repeat2, RotateCcw, ScrollText, X } from "lucide-react";
import { journeyEntry, journeyYear, journeys, mainRoutes, sides, type BattleCursor, type BattleSide } from "./liuBeiItinerary";
import { citation } from "./liuBei208";
import { Evidence, fly, useJourneyClock, type JourneyProps } from "./journeyShared";
import { choiceReason, decisionResult, directionFor, evidenceFor, parties, recapDecisions, stages } from "./redCliffs";
import RedCliffsMap from "./RedCliffsMap";
import "./red-cliffs.css";

type Props = JourneyProps & {
  cursor: BattleCursor;
  answers: Record<string, string>;
  onAnswer: (id: string, answer: string) => void;
  onReturn?: () => void;
};

function Party({ side }: { side: BattleSide }) {
  return <><i aria-hidden="true" style={{ background: parties[side].color }} />{parties[side].name}</>;
}

function Reason({ index, answers }: { index: number; answers: Props["answers"] }) {
  const reason = choiceReason(index, answers);
  if (!reason) return null;
  return <aside className="battle-reason" aria-label="当时的考量">
    <p>{reason.text}</p>
    {reason.quotes.map(({ speaker, excerpt, ref }) => {
      const source = citation(ref);
      return <blockquote key={excerpt}>
        <a href={source.url} title={source.name} aria-label={speaker + "，查看" + source.name}
          target="_blank" rel="noreferrer">{speaker}</a>「{excerpt}」
      </blockquote>;
    })}
  </aside>;
}

const aftermath = {
  liu: "追至南郡，后来在公安立营。",
  cao: "北还，留曹仁、徐晃守江陵。",
  sun: "曹仁撤出后，周瑜进驻江陵。",
};

function BattleRecap({ answers, side, onSide, onVisit, onBack, onRestart, onTravel, onReturn }:
  Pick<Props, "answers" | "onTravel" | "onReturn"> & {
    side: BattleSide;
    onSide: (side: BattleSide) => void;
    onVisit: (index: number, side: BattleSide) => void;
    onBack: () => void;
    onRestart: () => void;
  }) {
  return <article className="journey-story battle-story battle-recap">
    <header aria-live="polite">
      <div className="journey-dateline"><span>208—209 年</span><span>赤壁三方推演</span></div>
      <h2>战局复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到江陵</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>赢了赤壁，为什么还要争江陵？</h3>
      <p>第一幕，有人劝刘备赶去守江陵，那里存着大批军需。赤壁一战，曹操退了，江陵的守军却没走。周瑜和曹仁又相持了一年多。</p>
      <div role="group" aria-label="在地图上查看三方去向" className="battle-destinations">
        {sides.map(key => <button key={key} type="button" aria-pressed={key === side} onClick={() => onSide(key)}>
          <b><Party side={key} /></b><span>{aftermath[key]}</span><LocateFixed aria-hidden="true" />
        </button>)}
      </div>
    </section>
    <section>
      <h3>四次抉择</h3>
      {recapDecisions(answers).map(({ index, title, side: actor, result }) =>
        <button type="button" className="battle-review-row" key={title} onClick={() => onVisit(index, actor)}>
          <strong>{title}<span><Party side={actor} /></span><ArrowRight /></strong>
          {result ? <>
            <span>{result.picked ? "你选　" + result.picked : "直接看史实"}</span>
            <span>史实　{result.historical}</span>
          </> : <span>未作抉择 · 回到这一幕</span>}
        </button>)}
    </section>
    <button className="battle-next" type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    {onReturn ? <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button> :
      <section className="battle-walks"><h3>沿着人物行迹读下去</h3>
        {mainRoutes.map(mode => <button key={mode} type="button" onClick={() => onTravel(journeyEntry(mode, 208))}>
          {journeys[mode].name}<ArrowRight />
        </button>)}
      </section>}
  </article>;
}

export default function RedCliffsBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onView, onResume, onExit, onAnswer, onReturn } = props;
  // The first play shares the walk's answers. A retry lasts only until we leave this battle.
  const [retry, setRetry] = useState<Props["answers"] | null>(null);
  const answers = retry ?? props.answers;
  const [reviewing, setReviewing] = useState(false);
  const { index, side } = cursor;
  const stage = stages[index];
  const { choice } = stage;
  const view = stage.sides[side];
  const result = decisionResult(index, answers);
  const waiting = Boolean(choice && !result);
  const last = index === stages.length - 1;
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const revealFeedback = useRef(false);
  const leave = onReturn ?? onExit;
  const leaveLabel = onReturn ? "返回行迹" : "退出推演";

  function go(to: number, auto = false, nextSide = side) {
    setReviewing(false);
    const pending = stages[to].choice;
    setPlaying(auto && to < stages.length - 1 && (!pending || Boolean(answers[pending.choiceId])));
    if (inspecting) onResume();
    onTravel({ ...cursor, index: to, side: nextSide });
    if (!auto && bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function answer(id: string, value: string) {
    pause();
    revealFeedback.current = true;
    if (retry) setRetry({ ...retry, [id]: value });
    else onAnswer(id, value);
  }
  function restart() {
    setRetry({});
    go(0, false, "liu");
  }
  function switchSide(to: BattleSide) {
    pause();
    if (reviewing) {
      // On narrow screens the recap sits below the map. Keep the selected
      // route visible, even after the reader has panned away from Jiangling.
      setFocus(v => v + 1);
      layer?.ownerSVGElement?.scrollIntoView({ block: "nearest" });
    }
    onTravel({ ...cursor, side: to });
  }
  useJourneyClock(props, playing, index, pause, () => go(index + 1, true));
  useLayoutEffect(() => {
    if (!layer?.ownerSVGElement || inspecting) return;
    const [lon, lat, width] = index === 0 ? [113, 31.56, 11.1]
      : last ? [112.97, 30.24, 8.4] : [113.62, index === 1 ? 31.12 : 30.36, 13.2];
    const [x, y] = project(lon, lat);
    return fly(layer.ownerSVGElement, [x - width / 2, y - width * .4, width, width * .8], onView);
  }, [layer, inspecting, focus, index, last, onView, project]);
  useLayoutEffect(() => {
    if (!panel) return;
    panel.scrollTop = 0;
    if (reviewing && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
  }, [index, side, panel, reviewing]);
  useLayoutEffect(() => {
    if (!revealFeedback.current) return;
    revealFeedback.current = false;
    feedback.current?.scrollIntoView({ block: "nearest" });
  });

  const next = () => last ? setReviewing(true) : go(index + 1);

  return <>
    <div className="journey-bar battle-bar" ref={bar}>
      <div className="journey-row">
        <h2><span>{journeyYear(cursor)} 年</span>赤壁三方推演</h2>
        <div className="journey-actions">
          {inspecting ? <button className="journey-primary" type="button" onClick={onResume}>返回战局</button>
            : <button className="journey-primary" type="button" disabled={!layer || !panel || waiting}
                title={waiting ? "先作抉择或直接看史实" : "每幕八秒，遇到未作的抉择暂停"}
                onClick={() => last ? go(0, true, "liu") : setPlaying(!playing)}>
              {playing ? <Pause /> : <Play />}{last ? "回放本次" : playing ? "暂停" : "播放战局"}
            </button>}
          <button type="button" onClick={() => { if (inspecting) onResume(); leave(); }}>
            {onReturn ? <ArrowLeft /> : <X />}{leaveLabel}
          </button>
        </div>
      </div>
      <nav aria-label="赤壁六幕">{stages.map((item, i) =>
        <button type="button" key={item.title} aria-current={i === index ? "step" : undefined}
          className={i < index ? "passed" : ""} onClick={() => go(i)}>{item.title}</button>)}
      </nav>
    </div>
    {layer && !inspecting && createPortal(<RedCliffsMap key={index} cursor={cursor} layer={layer} project={project} revealed={!waiting} />, layer)}
    {panel && !inspecting && createPortal(last && reviewing ?
      <BattleRecap answers={answers} side={side} onSide={switchSide} onBack={() => setReviewing(false)}
        onRestart={restart} onVisit={(i, actor) => go(i, false, actor)} onTravel={onTravel} onReturn={onReturn} />
    : <article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{stage.time}</span><span>第 {index + 1} 幕 / 共 {stages.length} 幕</span></div>
        <h2>{stage.title}<span>{view.place}</span></h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        <button type="button" onClick={() => { pause(); setFocus(v => v + 1); }}><LocateFixed />定位</button>
        <button type="button" onClick={next}>{last ? "战局复盘" : "下一幕"}<ArrowRight /></button>
      </div>
      <div role="group" aria-label="切换同一幕的视角" className="battle-parties">
        {sides.map(key => <button type="button" key={key} data-side={key} aria-pressed={side === key}
          onClick={() => switchSide(key)}><Party side={key} /></button>)}
      </div>
      <div aria-live="polite">
        <strong className="battle-direction">{directionFor(index, side, !waiting)}</strong>
        <p>{view.brief}</p>
      </div>
      {choice && <section className="journey-question">
        {choice.side === side ? <>
          <h3>{choice.decision.question}</h3>
          {choice.decision.options.map(option =>
            <button type="button" key={option.label} aria-pressed={result?.picked === option.label}
              onClick={() => answer(choice.choiceId, option.label)}>
              {option.label}{result?.picked === option.label && <Check />}
            </button>)}
        </> : <button type="button" className="journey-seat" onClick={() => switchSide(choice.side)}>
          <Repeat2 />换到{parties[choice.side].name}，{waiting ? "作出抉择" : "回看抉择"}<ArrowRight />
        </button>}
        {waiting && <button type="button" className="journey-reveal" onClick={() => answer(choice.choiceId, "skip")}>直接看史实</button>}
      </section>}
      {!waiting && <section className="battle-effects" aria-live="polite">
        {result && <div ref={feedback} className="battle-feedback">
          <h3>当时的考量</h3>
          <dl className="battle-result">
            {result.picked && <><dt>你的选择</dt><dd>{result.picked}</dd></>}
            <dt>史实 · {result.name}</dt><dd>{result.historical}</dd>
          </dl>
          <Reason index={index} answers={answers} />
        </div>}
        <h3>三方得失</h3>
        {sides.map(key => <div key={key}>
          <b><Party side={key} /></b><p>{stage.sides[key].effect}</p>
        </div>)}
      </section>}
      {!waiting && <button type="button" className="battle-next" onClick={next}>
        {last ? <><ScrollText />战局复盘</> : <>下一幕 · {stages[index + 1].title}</>}<ArrowRight />
      </button>}
      {!waiting && <details key={side} onToggle={e => { if (e.currentTarget.open) pause(); }}>
        <summary><BookOpen />{parties[side].name}一方 · 史料与异说<ChevronDown /></summary>
        {evidenceFor(index, side).map(({ ref, fromPack }, i) => <Evidence key={i} refs={[ref]} pack={fromPack} />)}
      </details>}
      <footer>
        {index === 4 && <p>赤壁战场的位置仍有争议，圈内只示交战江段。</p>}
        {last && <p>刘备的追击箭头只指向南郡一带，公安是后来立营的地点。赤壁战后曹仁、徐晃守江陵，209 年曹仁撤出后周瑜进驻。城防变化不代表全郡易手。</p>}
        <small>实线示军队行进，虚线示使者往来。箭头只示方向，地块沿用逐年势力图。选择后按史实展开。</small>
      </footer>
    </article>, panel)}
  </>;
}
