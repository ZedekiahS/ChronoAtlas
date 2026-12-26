import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, EyeOff, LocateFixed, Pause, Play, Repeat2, RotateCcw, ScrollText } from "lucide-react";
import { guanduSides, type GuanduCursor, type GuanduSide } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { BackToYears, useBattleFrame } from "./BattleBar";
import { opening, useAnswers, useKept, useStagings, type Staging } from "./battleProgress";
import GuanduMap from "./GuanduMap";
import { guanduColors, guanduFrame } from "./guanduMapData";
import { commanders, guanduActs, guanduBriefing, guanduResult, guanduTitle, guanduWaits, hasUnseenGuanduHistory, orderGuandu, revealGuandu,
  type GuanduAnswers, type GuanduPick } from "./guandu";
import { guanduSources } from "./guanduSources";
import Source from "./GuanduEvidence";
import { CouncilBriefing, CouncilReview, YuanCounsel, uncertainties, type Concern } from "./GuanduCouncil";
import { FieldCounsel, XuYouReview, ZhangHeReview, questions as inquiries, type Inquiry } from "./GuanduPerspectives";
import { guanduWatch } from "./guanduWatch";
import { FilmReview, GuanduFilm } from "./GuanduFilm";
import { filmAt, filmIds, films, memoryOf, questions, recallOf, weighingOf, type Film } from "./guanduFilms";
import { openSound, type Sound } from "./chaisangSound";
import type { Answers as Notes } from "./weighing";
import "./red-cliffs.css";
import "./guandu.css";

type Props = JourneyProps & {
  /** Names the act whose map may be read in full, or null while a decision is open. */
  onReveal: (act: number | null) => void;
  cursor: GuanduCursor;
  onReturn?: () => void;
  onReading: () => void;
  readingNotice: React.RefObject<HTMLDialogElement | null>;
};
type Visit = (index: number, side?: GuanduSide) => void;

function Party({ side }: { side: GuanduSide }) {
  return <><i aria-hidden="true" style={{ background: guanduColors[side] }} />{commanders[side]}</>;
}

function Outcome({ index, answers }: { index: number; answers: GuanduAnswers }) {
  const result = guanduResult(index, answers);
  if (!result) return null;
  return <section className="guandu-outcome">
    {result.choices.some(c => c.picked) && <div className="guandu-forecast">
      <h3>{result.outlook ? "两军交锋" : "你的军令"}<span>情境推想</span></h3>
      {result.choices.map(({ actor, picked }) => picked && <div key={actor}>
        <h4><Party side={actor} /> · {picked.label}</h4>
        {!result.outlook && <p>{picked.reasoning}</p>}
      </div>)}
      {result.outlook && <p>{result.outlook}</p>}
    </div>}
    <p><strong>史料记载</strong>　{result.fact}</p>
    <Source id={result.quote} />
  </section>;
}

const lastShot = guanduWatch.length * 3 - 1;

function WatchPanel({ frame, playing, fast, onSeek, onToggle, onSpeed, onPause, onReturn, onFinish }: {
  frame: number; playing: boolean; fast: boolean; onSeek: (frame: number) => void;
  onToggle: () => void; onSpeed: () => void; onPause: () => void; onReturn: () => void; onFinish: () => void;
}) {
  const index = Math.floor(frame / 3);
  const step = frame % 3;
  const shot = guanduWatch[index][step];
  const finished = frame === lastShot;
  return <article className="journey-story battle-story guandu-story guandu-watch">
    <header aria-live="polite">
      <div className="journey-dateline">
        <span>观战 · 第 {index + 1} 幕 · {guanduActs[index].title}</span>
        <span>镜头 {frame + 1} / {lastShot + 1}</span>
      </div>
      <div className="guandu-film" aria-hidden="true">
        {guanduWatch[index].map(({ title }, i) => <i key={title} className={i <= step ? "lit" : ""} />)}
      </div>
      <h2>{shot.title}</h2>
      <p>{shot.text}</p>
    </header>
    <div className="guandu-controls">
      <button type="button" disabled={frame === 0} onClick={() => onSeek(frame - 1)}><ArrowLeft />上一镜</button>
      <button type="button" className="battle-next" onClick={onToggle}>
        {finished ? <><RotateCcw />重播</> : playing ? <><Pause />暂停</> : <><Play />继续</>}
      </button>
      <button type="button" disabled={finished} onClick={() => onSeek(frame + 1)}>下一镜<ArrowRight /></button>
      <button type="button" title="切换播放速度" onClick={onSpeed}>{fast ? "2×" : "1×"}</button>
    </div>
    {finished && <section>
      <h3>战至乌巢</h3>
      <p>袁军把重兵投向曹营，曹军把兵力留在乌巢。曹营守住了，袁军却先失去粮草。官渡胜负已分，河北之争还要继续。</p>
      <button type="button" className="journey-seat" onClick={onReturn}><Repeat2 />返回推演<ArrowRight /></button>
      <BackToYears mode="guandu" onFinish={onFinish} />
    </section>}
    <details key={frame} onToggle={e => { if (e.currentTarget.open) onPause(); }}>
      <summary><BookOpen />本镜史料 · {guanduSources[shot.source].work}<ChevronDown /></summary>
      <Source id={shot.source} />
      {shot.also?.map(id => <Source key={id} id={id} />)}
      {finished && <Source id="regroup" />}
    </details>
    <footer><small>按史料叙述，箭头示意行动方向。观战保留你的推演进度。</small></footer>
  </article>;
}

const unplayed = Object.fromEntries(filmIds.map(id => [id, opening])) as Record<Film, Staging>;

function Recap({ answers, notes, onVisit, onRestart, onBack, onReading, onReturn, onFinish }:
  Pick<Props, "onReading" | "onReturn" | "onFinish"> & {
    answers: GuanduAnswers; notes: Notes; onVisit: Visit; onRestart: () => void; onBack: () => void;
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
      <h3>六幕 · 十道军令</h3>
      {guanduActs.map(({ title }, i) => {
        const result = guanduResult(i, answers);
        const estimates = filmIds.filter(id => films[id].index === i).map(id => ({ id, recall: recallOf(id, notes) }));
        return <button type="button" className="battle-review-row" key={title} onClick={() => onVisit(i)}>
          <strong>{title}<ArrowRight /></strong>
          {result ? <>
            {result.choices.map(({ actor, picked }) => <span key={actor}>{commanders[actor]}　{picked?.label ?? "直接看史实"}</span>)}
            {estimates.map(({ id, recall }) => recall && <span key={id}>{commanders[films[id].side]}一席　{recall.thought}</span>)}
            <span>史实　{result.fact}</span>
          </> : <span>尚未完成 · 回到这一幕</span>}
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
    <BackToYears mode="guandu" onFinish={onFinish} />
    {onReturn && <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button>}
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
  </article>;
}

export default function GuanduBattle(props: Props) {
  const { cursor, layer, inspecting, project, panel, onTravel, onExit, onResume, onReturn, onReading, onReveal, onFinish } = props;
  const { index, side } = cursor;
  const last = index === guanduActs.length - 1;
  const [concern, setConcern] = useKept<Concern | null>("guandu", "concern", null, kept => kept && kept in uncertainties ? kept : null);
  const [inquiry, setInquiry] = useKept<Inquiry | null>("guandu", "inquiry", null, kept => kept && kept in inquiries ? kept : null);
  const watchNotice = useRef<HTMLDialogElement>(null);
  const [answers, setAnswers] = useKept<GuanduAnswers>("guandu", "answers", {});
  const [playing, setPlaying] = useState(false);
  const [review, setReview] = useKept("guandu", "reviewing", false);
  const [startWithSixth, setStartWithSixth] = useKept("guandu", "startWithSixth", false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const scrollAfterPick = useRef(false);
  const [frame, setFrame] = useState<number | null>(null);
  const [fast, setFast] = useState(false);
  // What the reader looked into and expected in the first three acts. It never changes events.
  const [saved, setSaved] = useAnswers("guandu", "notes", questions);
  const [replay, setReplay] = useState(false);
  // Notes remade in a replay wait for a new order. Leaving without one drops them.
  const [drafts, setDrafts] = useState<Notes>({});
  const redrafted = replay && Object.entries(drafts).some(([id, label]) => saved[id] !== label);
  const notes = redrafted ? { ...saved, ...drafts } : saved;
  const [stagings, setStagings] = useStagings("guandu", unplayed);
  const [ungated, setUngated] = useKept<Film[]>("guandu", "ungated", []);
  const [sound, setSound] = useState<Sound | null>(null);
  const watching = frame !== null;
  const stage = watching ? Math.floor(frame / 3) : index;
  const watchStep = watching ? frame % 3 as 0 | 1 | 2 : undefined;
  const display: GuanduCursor = watchStep === undefined ? cursor :
    { mode: "guandu", index: stage, side: guanduWatch[stage][watchStep].side };
  const view = guanduBriefing(index, side, answers);
  const offerFifth = !watching && view.offerFifth && !startWithSixth;
  const { actor, decision, result, handoff, fog, revealed } = view;
  const film = watching ? null : filmAt(index, side);
  const open = film !== null && (view.picked === undefined || replay);
  const waitFor = film && open && !replay && !ungated.includes(film) ? guanduWaits(index, side, answers) : null;
  const filming = open && !waitFor;
  const { shot, pan, beats } = film ? stagings[film] : opening;
  const reviewing = !watching && last && review && revealed;
  const titles = guanduActs.map((act, i) => watching ? act.title : guanduTitle(i, answers));
  const ready = Boolean(layer && panel);
  const council = index === 3;
  const councilSeat = council && side === "cao" && !revealed;
  const unseenHistory = hasUnseenGuanduHistory(answers);

  function scrollToBar() {
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function leaveReplay() {
    setReplay(false);
    setDrafts({});
  }
  function go(to: number, nextSide?: GuanduSide, auto = false) {
    setReview(false);
    leaveReplay();
    setPlaying(auto && to < guanduActs.length - 1 && Boolean(guanduResult(to, answers)));
    if (inspecting) onResume();
    const nextActor = guanduBriefing(to, "liu", answers).actor;
    onTravel({ mode: "guandu", index: to, side: nextSide ?? nextActor });
    if (!auto) scrollToBar();
  }
  function next() {
    if (!last) go(index + 1);
    else if (revealed) { pause(); setReview(true); }
  }
  function pick(value: GuanduPick) {
    pause();
    scrollAfterPick.current = true;
    if (redrafted) setSaved(notes);
    leaveReplay();
    if (value === "skip") return setAnswers(revealGuandu(index, answers));
    if (!decision) return;
    const ordered = orderGuandu(index, decision.actor, value, answers);
    setAnswers(ordered);
    if (!filming) return;
    sound?.cue("drum");
    // The first order carries the reader to the other commander's film.
    if (!guanduResult(index, ordered)) {
      scrollAfterPick.current = false;
      switchSide(guanduBriefing(index, side, ordered).actor);
      scrollToBar();
    }
  }
  function switchSide(key: GuanduSide) {
    pause();
    leaveReplay();
    onTravel({ ...cursor, side: key });
  }
  function retry() {
    if (council) setConcern(null);
    if (index === 4) setInquiry(null);
    const own = filmIds.filter(id => films[id].index === index);
    const asked = own.flatMap(id => [weighingOf(id).probe.id, weighingOf(id).forecast.id]);
    setSaved(Object.fromEntries(Object.entries(saved).filter(([id]) => !asked.includes(id))));
    setStagings(prev => ({ ...prev, ...Object.fromEntries(own.map(id => [id, opening])) }));
    setUngated(ungated.filter(id => !own.includes(id)));
    const remaining = { ...answers };
    delete remaining[index];
    setAnswers(remaining);
    switchSide(guanduActs[index].decisions[0].actor);
    scrollToBar();
  }
  function restart() {
    setAnswers({});
    setConcern(null);
    setInquiry(null);
    setStartWithSixth(false);
    setSaved({});
    setStagings(unplayed);
    setUngated([]);
    go(0, guanduActs[0].decisions[0].actor);
  }
  function stageFilm(change: Partial<Staging>) {
    if (film) setStagings(prev => ({ ...prev, [film]: { ...prev[film], ...change } }));
  }
  function showShot(to: number) {
    // The opening pan plays once. Afterwards the document is ready at once.
    stageFilm({ shot: to, pan: 3 });
    scrollToBar();
  }
  function replayFilm(id: Film, from: number) {
    // Playback would carry the reader off to the next act in mid-scene.
    switchSide(films[id].side);
    setReplay(true);
    setStagings(prev => ({ ...prev, [id]: from ? { ...prev[id], shot: from, pan: 3 } : opening }));
    scrollToBar();
  }
  function toggleSound() {
    sound?.close();
    setSound(sound ? null : openSound());
  }
  function seek(to: number | null, auto = false) {
    leaveReplay();
    setFrame(to);
    setPlaying(auto && to !== null && to < lastShot);
    if (inspecting) onResume();
    if (to === null || !watching) scrollToBar();
  }
  useJourneyClock(props, playing, watching ? "watch" + frame : index, pause, () => {
    if (watching) seek(frame + 1, true);
    else if (!last && revealed) go(index + 1, undefined, true);
    else pause();
  }, watching && fast ? 4000 : 8000);
  const readable = watching || revealed && !filming;
  // Watching to the last shot tells the whole battle too.
  const finished = watching ? frame === lastShot : last && readable;
  useLayoutEffect(() => {
    onReveal(readable ? index : null);
    return () => onReveal(null);
  }, [onReveal, readable, index]);
  useEffect(() => () => sound?.close(), [sound]);
  // Acts two and three are fought on the Yellow River. Act one is not.
  useEffect(() => sound?.river(!filming || index === 0 ? 0 : shot === 2 ? .35 : 1), [sound, filming, index, shot]);
  const panning = filming && shot === 0 && pan < 2 && ready && !inspecting;
  useEffect(() => {
    if (!panning) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => stageFilm({ pan: still || pan === 1 ? 2 : 1 }), still ? 0 : pan === 0 ? 1100 : 6400);
    return () => clearTimeout(timer);
  }, [panning, pan, film]);
  useEffect(() => {
    if (filming && shot === 0 && pan >= 2) sound?.cue("paper");
  }, [filming, film, shot, pan, sound]);
  useBattleFrame(props, film && filming ? shot === 0 && pan === 0 ? films[film].start : films[film].frames[shot] : guanduFrame(stage), stage, focus,
    !filming || shot > 0 ? undefined : pan === 4 ? 0 : pan === 1 || pan === 2 ? 6200 : undefined);
  useLayoutEffect(() => {
    if (!panel) return;
    panel.scrollTop = 0;
    if (reviewing && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
  }, [index, side, panel, reviewing, offerFifth, frame, revealed, shot, replay, waitFor]);
  useLayoutEffect(() => {
    if (!scrollAfterPick.current) return;
    scrollAfterPick.current = false;
    feedback.current?.scrollIntoView({ block: revealed ? "start" : "nearest" });
  });

  const partySwitch = <div role="group" aria-label="切换同一幕的视角" className="battle-parties">
    {guanduSides.map(key => <button type="button" key={key} aria-pressed={key === side} onClick={() => switchSide(key)}>
      <Party side={key} />{key === "liu" && <span>客席</span>}
    </button>)}
  </div>;
  // After a note is remade, the earlier order no longer stands as the answer.
  const ordered = redrafted ? undefined : view.picked;
  const options = decision && <>
    <h3>{decision.question}</h3>
    {decision.options.map((option, i) =>
      <button type="button" key={option.label} aria-pressed={ordered === i} disabled={film !== null && !filming && ordered !== i}
        onClick={() => pick(i === 0 ? 0 : 1)}>
        {option.label}{ordered === i && <Check />}
      </button>)}
  </>;
  const stageOf = (id: Film) => <GuanduFilm key={id} id={id} memory={memoryOf(id, answers)}
    shot={shot} beat={replay ? films[id].beats[shot] : beats[shot]} arrived={pan >= 2} answers={notes}
    sound={sound !== null} replay={replay} redrafted={redrafted}
    onSkipPan={() => stageFilm({ pan: 4 })} onReplayPan={() => stageFilm(opening)} onShot={showShot} onSound={toggleSound}
    onBeat={to => stageFilm({ beats: beats.map((n, i) => i === shot ? to : n) })}
    onChoose={(key, label) => (replay ? setDrafts : setSaved)(prev => ({ ...prev, [key]: label }))}
    onExitReplay={leaveReplay}
    order={<section className="journey-question">{options}</section>}
    footer={<>
      {partySwitch}
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        {!revealed && <button type="button" onClick={() => pick("skip")}>直接看史实<ArrowRight /></button>}
      </div>
    </>} />;

  return <>
    <BattleBar bar={bar} cursor={display} titles={titles} playing={playing} waiting={!revealed}
      tableSeat={!watching && !reviewing && !offerFifth && !waitFor && !!decision && { side, name: commanders[side] }}
      ready={ready} inspecting={inspecting} onGo={watching ? to => seek(to * 3) : go}
      modeAction={watching ? <button type="button" className="journey-primary" onClick={() => seek(null)}>
        <ArrowLeft />返回推演
      </button> : playing ? undefined : <button type="button" className="journey-primary" disabled={!ready}
        aria-haspopup={unseenHistory ? "dialog" : undefined}
        onClick={() => unseenHistory ? watchNotice.current?.showModal() : seek(0, true)}>
        <Play />观战模式
      </button>}
      onRestart={!watching && (Object.keys(answers).length || Object.keys(saved).length) ? restart : undefined}
      onPlay={pause} onResume={onResume} onExit={onExit} onReturn={onReturn}
      onFinish={finished ? onFinish : undefined} />
    <dialog className="battle-notice" ref={watchNotice} aria-labelledby="guandu-watch-warning" aria-describedby="guandu-watch-text">
      <h3 id="guandu-watch-warning">观战会揭晓史实</h3>
      <p id="guandu-watch-text">还有军令未下。观战将从第一幕播放，也会揭晓尚未完成的战况。返回推演时保留你的选择。</p>
      <form method="dialog">
        <button type="submit">继续推演</button>
        <button type="button" onClick={() => { watchNotice.current?.close(); seek(0, true); }}>开始观战</button>
      </form>
    </dialog>
    {!watching && unseenHistory && <dialog className="battle-notice" ref={props.readingNotice} aria-labelledby="guandu-warning">
      <h3 id="guandu-warning">官渡阅读包会揭晓战果</h3>
      <p>还有军令未下。现在打开阅读包会退出推演，提前揭晓战果。</p>
      <form method="dialog">
        <button type="submit">留在战局</button>
        <button type="button" onClick={onReading}>退出并阅读</button>
      </form>
    </dialog>}
    {layer && !inspecting && createPortal(<GuanduMap cursor={display} project={project} layer={layer}
      revealed={watching ? watchStep === 2 : readable} watchStep={watchStep} hideDispatch={offerFifth}
      film={film && filming ? film : undefined} locate={focus} />, layer)}
    {panel && !inspecting && createPortal(watching ?
      <WatchPanel frame={frame} playing={playing} fast={fast} onSeek={seek} onSpeed={() => setFast(!fast)}
        onToggle={() => frame === lastShot ? seek(0, true) : setPlaying(!playing)} onPause={pause} onReturn={() => seek(null)}
        onFinish={onFinish} /> :
      reviewing ?
      <Recap answers={answers} notes={saved} onVisit={go} onReading={onReading} onReturn={onReturn}
        onBack={() => setReview(false)} onRestart={restart} onFinish={onFinish} /> :
      offerFifth ? <article className="journey-story battle-story guandu-story" aria-live="polite">
        <header>
          <div className="journey-dateline"><span>建安五年 · 十月</span><span>第 6 幕 / 共 6 幕</span></div>
          <h2>两营之间</h2>
        </header>
        <p>第五幕的抉择还没完成。第六幕的军报会透露第五幕之后的战况。想先自己判断，建议从第五幕开始。</p>
        <button type="button" className="battle-next" onClick={() => go(4)}>从第五幕开始<ArrowRight /></button>
        <button type="button" onClick={() => setStartWithSixth(true)}>直接进入第六幕</button>
      </article> :
      film && filming ? stageOf(film) :
      film && waitFor ? <article className="journey-story battle-story guandu-story" aria-live="polite">
        <header>
          <div className="journey-dateline"><span>{view.time}</span><span>第 {index + 1} 幕 / 共 6 幕</span></div>
          <h2>{view.title}</h2>
        </header>
        <p>{commanders[waitFor]}还没有下令。{films[film].after}</p>
        <button type="button" className="battle-next" onClick={() => switchSide(waitFor)}>先坐{commanders[waitFor]}的位子<ArrowRight /></button>
        <button type="button" onClick={() => setUngated([...ungated, film])}>直接坐{commanders[side]}的位子</button>
        {partySwitch}
      </article> :
      <article className="journey-story battle-story guandu-story" key={index}>
        <header aria-live="polite">
          <div className="journey-dateline"><span>{view.time}</span><span>第 {index + 1} 幕 / 共 6 幕</span></div>
          <h2>{view.title}<span>{council && revealed ? "两军对读" : view.place}</span></h2>
        </header>
        <div className="journey-turn">
          <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
          <button type="button" onClick={() => { pause(); setFocus(n => n + 1); }}><LocateFixed />定位</button>
          <button type="button" disabled={!revealed} onClick={next}>
            {last ? "战局复盘" : "下一幕"}<ArrowRight />
          </button>
        </div>
        {partySwitch}
        {councilSeat ? <CouncilBriefing concern={concern} onConcern={setConcern} /> :
          <section className={fog ? "guandu-dispatch fogged" : "guandu-dispatch"} aria-live="polite">
            <h3>{fog && <EyeOff aria-hidden="true" />}{view.heading}</h3>
            <p>{view.brief}</p>
            {fog && side !== "liu" && <small>两军各下一令。对方的选择将在本幕结束时揭晓。</small>}
            {side === "liu" && index >= 4 && <small>这段行迹见于《先主传》，与官渡战况的确切先后未详。</small>}
            {council && side === "yuan" && !revealed && <YuanCounsel />}
            {council && side === "liu" && <Source id="runan" />}
          </section>}
        {fog && <FieldCounsel key={side} index={index} side={side} inquiry={inquiry} onInquiry={setInquiry} />}
        {!result && <section className="journey-question">
          {decision ? <>
            {options}
            {handoff && typeof view.picked === "number" && <div ref={feedback} className="guandu-handoff" aria-live="polite">
              <p><strong>情境推想</strong>　{decision.options[view.picked].reasoning}</p>
              <button type="button" className="battle-next" onClick={() => switchSide(handoff)}>
                <Repeat2 />转到{commanders[handoff]}一方下令<ArrowRight />
              </button>
            </div>}
          </> : <button type="button" className="journey-seat" onClick={() => switchSide(actor)}>
            <Repeat2 />换到{commanders[actor]}，作出抉择<ArrowRight />
          </button>}
          <button className="journey-reveal" type="button" onClick={() => pick("skip")}>
            {fog ? "直接看两军史实" : "直接看史实"}
          </button>
        </section>}
        {result && <>
          <div className="guandu-debrief" ref={feedback} aria-live="polite">
            <Outcome index={index} answers={answers} />
            {council && <CouncilReview concern={concern} pick={answers[index]?.cao} />}
            {index === 4 && <XuYouReview inquiry={inquiry} pick={answers[index]?.cao} />}
            {index === 5 && <ZhangHeReview />}
            {index < 3 && <FilmReview index={index} notes={saved} onReplay={replayFilm} onEngage={pause} />}
            <p>{result.consequence}</p>
          </div>
          <button className="battle-next" type="button" onClick={next}>
            {last ? <><ScrollText />战局复盘</> : <>下一幕 · {titles[index + 1]}</>}<ArrowRight />
          </button>
          <div className="journey-turn">
            <button type="button" onClick={retry}><RotateCcw />重选本幕</button>
            {!playing && <button type="button" onClick={() => last ? go(0, undefined, true) : setPlaying(true)}>
              <Play />{last ? "回放本次" : "播放战局"}
            </button>}
          </div>
          <details onToggle={e => { if (e.currentTarget.open) pause(); }}>
            <summary><BookOpen />本幕史料与异说<ChevronDown /></summary>
            {result.note && <p>{result.note}</p>}
            {result.evidence.map(id => <Source key={id} id={id} />)}
          </details>
        </>}
        <footer>
          <small>{index >= 4 ? "营位只示相对关系。两军情报范围为情境推想。" : "箭头示意行动方向。"} 地图与下幕沿史实展开。</small>
        </footer>
      </article>, panel)}
  </>;
}
