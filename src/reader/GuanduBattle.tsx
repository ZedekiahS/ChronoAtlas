import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, EyeOff, LocateFixed, Repeat2, RotateCcw, ScrollText } from "lucide-react";
import { guanduSides, type GuanduCursor, type GuanduSide } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import GuanduMap from "./GuanduMap";
import { guanduColors, guanduFrame } from "./guanduMapData";
import { commanders, guanduActs, guanduBriefing, guanduResult, guanduTitle, revealGuandu,
  type GuanduAnswers, type GuanduPick, type GuanduSource } from "./guandu";
import { guanduSources } from "./guanduSources";
import "./red-cliffs.css";
import "./guandu.css";

type Props = JourneyProps & {
  cursor: GuanduCursor;
  onReturn?: () => void;
  onReading: () => void;
  readingNotice: React.RefObject<HTMLDialogElement | null>;
};
type Visit = (index: number, side?: GuanduSide) => void;

function Party({ side }: { side: GuanduSide }) {
  return <><i aria-hidden="true" style={{ background: guanduColors[side] }} />{commanders[side]}</>;
}

function Source({ id }: { id: GuanduSource }) {
  const { excerpt, work, layer, url } = guanduSources[id];
  return <figure>
    <blockquote>「{excerpt}」</blockquote>
    <figcaption><a href={url} target="_blank" rel="noreferrer">{work}</a> · {layer}</figcaption>
  </figure>;
}

function Outcome({ index, answers }: { index: number; answers: GuanduAnswers }) {
  const result = guanduResult(index, answers);
  if (!result) return null;
  const { decision } = guanduActs[index];
  return <section className="guandu-outcome">
    {decision && <h3><Party side={decision.actor} />{result.picked ? " · 你选了「" + result.picked.label + "」" : " · 直接看史实"}</h3>}
    {result.picked && <p><strong>情境推想</strong>　{result.picked.reasoning}</p>}
    <p><strong>史料记载</strong>　{result.fact}</p>
    <Source id={result.quote} />
  </section>;
}

function Recap({ answers, onVisit, onRestart, onBack, onReading, onReturn }:
  Pick<Props, "onReading" | "onReturn"> & {
    answers: GuanduAnswers; onVisit: Visit; onRestart: () => void; onBack: () => void;
  }) {
  return <article className="journey-story battle-story battle-recap guandu-story">
    <header aria-live="polite">
      <div className="journey-dateline"><span>200—204 年</span><span>官渡 · 曹袁推演</span></div>
      <h2>战局复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到乌巢</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>曹操缺粮，怎么先断了袁绍的粮？</h3>
      <p>许攸带来了一条有时限的消息。曹操赶在粮车进入袁营前出击，自己却留下了一个可能被攻破的大营。袁绍把重兵押在曹营，赶去乌巢的轻骑没能救下粮营，曹洪也守住了本营。</p>
      <button type="button" className="journey-seat" onClick={() => onVisit(5, "yuan")}><Repeat2 />回看两军如何分兵<ArrowRight /></button>
    </section>
    <section>
      <h3>五次抉择</h3>
      {guanduActs.map(({ title, decision }, i) => {
        if (!decision) return null;
        const result = guanduResult(i, answers);
        return <button type="button" className="battle-review-row" key={title}
          onClick={() => onVisit(i, decision.actor)}>
          <strong>{title}<span><Party side={decision.actor} /></span><ArrowRight /></strong>
          {result ? <>
            <span>{result.picked ? "你选　" + result.picked.label : "直接看史实"}</span>
            <span>史实　{result.fact}</span>
          </> : <span>未作抉择 · 回到这一幕</span>}
        </button>;
      })}
    </section>
    <section>
      <h3>从官渡到邺城，为何又过了四年？</h3>
      <p>袁绍渡河北还，次年收拢散卒，重新平定反叛的郡县。202 年袁绍去世，继承之争使袁谭和袁尚走向内战。直到 204 年八月，审荣夜开东门，曹军才拿下邺城。</p>
      <details><summary><BookOpen />官渡之后 · 史料<ChevronDown /></summary>
        <Source id="regroup" /><Source id="ye" />
      </details>
      <button type="button" className="battle-next" onClick={onReading}><BookOpen />接着读 · 从官渡到邺城<ArrowRight /></button>
    </section>
    {onReturn && <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button>}
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
  </article>;
}

export default function GuanduBattle(props: Props) {
  const { cursor, layer, inspecting, project, panel, onTravel, onExit, onResume, onReturn, onReading } = props;
  const { index, side } = cursor;
  const [answers, setAnswers] = useState<GuanduAnswers>({});
  const [playing, setPlaying] = useState(false);
  const [review, setReview] = useState(false);
  const [startWithSixth, setStartWithSixth] = useState(false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const scrollAfterPick = useRef(false);
  const view = guanduBriefing(index, side, answers);
  const offerFifth = view.offerFifth && !startWithSixth;
  const { actor, decision, result, otherOrder, fog, revealed } = view;
  const last = index === guanduActs.length - 1;
  const reviewing = last && review && revealed;
  const titles = guanduActs.map((_, i) => guanduTitle(i, answers));

  function go(to: number, nextSide = guanduActs[to].decision?.actor ?? side, auto = false) {
    setReview(false);
    setPlaying(auto && to < guanduActs.length - 1 && Boolean(guanduResult(to, answers)));
    if (inspecting) onResume();
    onTravel({ mode: "guandu", index: to, side: nextSide });
    if (!auto && bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function next() {
    if (otherOrder !== null) go(otherOrder);
    else if (!last) go(index + 1);
    else if (revealed) { pause(); setReview(true); }
  }
  function pick(value: GuanduPick) {
    pause();
    scrollAfterPick.current = true;
    const updated = value === "skip" ? revealGuandu(index, answers) : { ...answers, [index]: value };
    setAnswers(updated);
    // If the reader started from Yuan's alarm, open the same two-order
    // comparison and relief sketch as a chronological playthrough.
    if (fog && index === 4 && guanduResult(5, updated)) go(5);
  }
  function switchSide(key: GuanduSide) {
    pause();
    onTravel({ ...cursor, side: key });
  }
  useJourneyClock(props, playing, index, pause, () => go(index + 1, undefined, true));
  useBattleFrame(props, guanduFrame(index), index, focus);
  useLayoutEffect(() => {
    if (!panel) return;
    panel.scrollTop = 0;
    if (reviewing && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
  }, [index, side, panel, reviewing, offerFifth]);
  useLayoutEffect(() => {
    if (!scrollAfterPick.current) return;
    scrollAfterPick.current = false;
    feedback.current?.scrollIntoView({ block: "nearest" });
  });

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={titles} playing={playing} waiting={!revealed}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={go}
      onPlay={() => last ? go(0, "yuan", true) : setPlaying(!playing)}
      onResume={onResume} onExit={onExit} onReturn={onReturn} />
    {fog && <dialog className="guandu-notice" ref={props.readingNotice} aria-labelledby="guandu-warning">
      <h3 id="guandu-warning">官渡阅读包会揭晓战果</h3>
      <p>两军还没有完成抉择。现在打开阅读包会退出推演。</p>
      <form method="dialog">
        <button type="submit">留在战局</button>
        <button type="button" onClick={onReading}>退出并阅读</button>
      </form>
    </dialog>}
    {layer && !inspecting && createPortal(<GuanduMap cursor={cursor} project={project} layer={layer} revealed={revealed} hideDispatch={offerFifth} />, layer)}
    {panel && !inspecting && createPortal(reviewing ?
      <Recap answers={answers} onVisit={go} onReading={onReading} onReturn={onReturn}
        onBack={() => setReview(false)} onRestart={() => { setAnswers({}); setStartWithSixth(false); go(0, "yuan"); }} /> :
      offerFifth ? <article className="journey-story battle-story guandu-story" aria-live="polite">
        <header>
          <div className="journey-dateline"><span>建安五年 · 十月</span><span>第 6 幕 / 共 6 幕</span></div>
          <h2>两营之间</h2>
        </header>
        <p>曹营还没下令。第六幕的军报会透露第五幕之后的战况。想先自己判断，建议从第五幕开始。</p>
        <button type="button" className="battle-next" onClick={() => go(4)}>从第五幕开始<ArrowRight /></button>
        <button type="button" onClick={() => setStartWithSixth(true)}>直接进入第六幕</button>
      </article> :
      <article className="journey-story battle-story guandu-story" key={index}>
        <header aria-live="polite">
          <div className="journey-dateline"><span>{view.time}</span><span>第 {index + 1} 幕 / 共 6 幕</span></div>
          <h2>{view.title}<span>{view.place}</span></h2>
        </header>
        <div className="journey-turn">
          <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
          <button type="button" onClick={() => { pause(); setFocus(n => n + 1); }}><LocateFixed />定位</button>
          <button type="button" disabled={last && !revealed && otherOrder === null} onClick={next}>
            {otherOrder === 4 ? "回到第五幕" : last ? "战局复盘" : "下一幕"}<ArrowRight />
          </button>
        </div>
        <div role="group" aria-label="切换同一幕的视角" className="battle-parties">
          {guanduSides.map(key => <button type="button" key={key} aria-pressed={key === side} onClick={() => switchSide(key)}>
            <Party side={key} />{key === "liu" && <span>客席</span>}
          </button>)}
        </div>
        <section className={fog ? "guandu-dispatch fogged" : "guandu-dispatch"} aria-live="polite">
          <h3>{fog && <EyeOff aria-hidden="true" />}{view.heading}</h3>
          <p>{view.brief}</p>
          {fog && <small>只显示这一方的军情。两军下令后，再对读史实。</small>}
        </section>
        {actor && <section className="journey-question">
          {decision ? <>
            <h3>{decision.question}</h3>
            {decision.options.map((option, i) =>
              <button type="button" key={option.label} aria-pressed={view.picked === i} onClick={() => pick(i === 0 ? 0 : 1)}>
                {option.label}{view.picked === i && <Check />}
              </button>)}
          </> : <button type="button" className="journey-seat" onClick={() => switchSide(actor)}>
            <Repeat2 />换到{commanders[actor]}，{revealed || otherOrder !== null ? "回看抉择" : "作出抉择"}<ArrowRight />
          </button>}
          {otherOrder !== null && <div ref={feedback} className="guandu-handoff" aria-live="polite">
            <p>军令已记下。两幕各自依据史书记载的处境，选择不会改写下一幕。</p>
            <button type="button" className="battle-next" onClick={next}>
              <Repeat2 />{otherOrder === 5 ? "转到袁营 · 第六幕" : "转到曹营 · 第五幕"}<ArrowRight />
            </button>
          </div>}
          {!revealed && <button className="journey-reveal" type="button" onClick={() => pick("skip")}>
            {fog ? "直接看两军史实" : "直接看史实"}
          </button>}
        </section>}
        {result && <>
          <div className="guandu-debrief" ref={feedback} aria-live="polite">
            {last && <h3>迷雾散去 · 两军对读</h3>}
            {last && <Outcome index={4} answers={answers} />}
            <Outcome index={index} answers={answers} />
            <p>{result.consequence}</p>
          </div>
          <button className="battle-next" type="button" onClick={next}>
            {last ? <><ScrollText />战局复盘</> : <>下一幕 · {titles[index + 1]}</>}<ArrowRight />
          </button>
          <details onToggle={e => { if (e.currentTarget.open) pause(); }}>
            <summary><BookOpen />{last ? "两军" : "本幕"}史料与异说<ChevronDown /></summary>
            {(last ? [guanduActs[4], result] : [result]).map(({ note, evidence }, i) =>
              <section key={i}>{note && <p>{note}</p>}{evidence.map(id => <Source key={id} id={id} />)}</section>)}
          </details>
        </>}
        <footer>
          {side === "liu" && index >= 3 && <p>刘备在汝南与袁军之间的行止有记载，各次行动与官渡战况未必同日。</p>}
          <small>{index >= 4 ? "营位只示相对关系。两军的情报范围是情境推想。" : "箭头示意行动方向，地块沿用当年归属。"} 选择后按史实展开。</small>
        </footer>
      </article>, panel)}
  </>;
}
