import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Pause, Play, Repeat2, X } from "lucide-react";
import { journeyYear, sides, type BattleCursor, type BattleSide } from "./liuBeiItinerary";
import { Evidence, fly, useJourneyClock, type JourneyProps } from "./journeyShared";
import { decisionResult, directionFor, evidenceFor, parties, stages } from "./redCliffs";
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

export default function RedCliffsBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onView, onResume, onExit, answers, onAnswer, onReturn } = props;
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
  const leave = onReturn ?? onExit;
  const leaveLabel = onReturn ? "返回行迹" : "退出推演";

  function go(to: number, auto = false) {
    const pending = stages[to].choice;
    setPlaying(auto && to < stages.length - 1 && (!pending || Boolean(answers[pending.choiceId])));
    if (inspecting) onResume();
    onTravel({ ...cursor, index: to });
    if (!auto && bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function switchSide(to: BattleSide) {
    pause();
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
    if (panel) panel.scrollTop = 0;
  }, [index, side, panel]);

  return <>
    <div className="journey-bar battle-bar" ref={bar}>
      <div className="journey-row">
        <h2><span>{journeyYear(cursor)} 年</span>赤壁三方推演</h2>
        <div className="journey-actions">
          {inspecting ? <button className="journey-primary" type="button" onClick={onResume}>返回战局</button>
            : <button className="journey-primary" type="button" disabled={!layer || !panel || waiting}
                title={waiting ? "先作抉择或直接看史实" : "每幕八秒，遇到未作的抉择暂停"}
                onClick={() => last ? go(0, true) : setPlaying(!playing)}>
              {playing ? <Pause /> : <Play />}{last ? "重播" : playing ? "暂停" : "播放战局"}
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
    {layer && !inspecting && createPortal(<RedCliffsMap key={index} cursor={cursor} project={project} revealed={!waiting} />, layer)}
    {panel && !inspecting && createPortal(<article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{stage.time}</span><span>第 {index + 1} 幕 / 共 {stages.length} 幕</span></div>
        <h2>{stage.title}<span>{view.place}</span></h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        <button type="button" onClick={() => { pause(); setFocus(v => v + 1); }}><LocateFixed />定位</button>
        <button type="button" onClick={() => last ? leave() : go(index + 1)}>{last ? leaveLabel : "下一幕"}<ArrowRight /></button>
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
              onClick={() => { pause(); onAnswer(choice.choiceId, option.label); }}>
              {option.label}{result?.picked === option.label && <Check />}
            </button>)}
        </> : <button type="button" className="journey-seat" onClick={() => switchSide(choice.side)}>
          <Repeat2 />换到{parties[choice.side].name}，{waiting ? "作出抉择" : "回看抉择"}<ArrowRight />
        </button>}
        {waiting && <button type="button" className="journey-reveal" onClick={() => onAnswer(choice.choiceId, "skip")}>直接看史实</button>}
      </section>}
      {!waiting && <section className="battle-effects" aria-live="polite">
        <h3>{choice ? "史实与三方得失" : "三方各自的结果"}</h3>
        {result && <dl className="battle-result">
          {result.picked && <><dt>你的选择</dt><dd>{result.picked}</dd></>}
          <dt>史实 · {result.name}</dt><dd>{result.historical}</dd>
        </dl>}
        {sides.map(key => <div key={key}>
          <b><Party side={key} /></b><p>{stage.sides[key].effect}</p>
        </div>)}
      </section>}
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
