import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Repeat2, ScrollText } from "lucide-react";
import { sides, type BattleCursor, type BattleSide } from "./liuBeiItinerary";
import { citation, type Reference } from "./liuBei208";
import { Evidence, useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import { opening, useAnswers, useKept, useStagings, type Staging } from "./battleProgress";
import { choiceReason, councilAt, councils, decisionResult, directionFor, evidenceFor, parties, questions, quoteSource, stages, waitingForDecision, type Council } from "./redCliffs";
import RedCliffsMap from "./RedCliffsMap";
import { ChaisangFilm, ChaisangReview } from "./ChaisangCouncil";
import { ForecastRecall, JianglingFilm, JianglingReview } from "./JianglingCouncil";
import { FireFilm, FireReview } from "./FireCouncil";
import { ChangbanReview, DangyangReview, EnvoyRecall, RetreatFilm } from "./RetreatCouncil";
import { SiegeFilm, SiegeReview } from "./SiegeCouncil";
import { BattleRecap, Party } from "./CampaignReview";
import { ZHOU_HEARD, chaisangMemory, lastBeat as lastChaisangBeat, waitedForZhou } from "./chaisang";
import { lastBeat as lastJianglingBeat } from "./jiangling";
import { jianglingMemory, lastBeat as lastFireBeat } from "./fire";
import { dangyangMemory, jianglingRemembers, lastBeat as lastRetreatBeat } from "./retreat";
import { lastBeat as lastSiegeBeat, planMemory } from "./siege";
import { letterSeats } from "./redCliffsStory";
import { openSound, type Sound } from "./chaisangSound";
import { SceneOverMap } from "./PaintedScene";
import { riverScenes, siegeScenes } from "./battleScenes";
import "./red-cliffs.css";

type Props = JourneyProps & {
  /** Names the act whose map may be read in full, or null while a decision is open. */
  onReveal: (act: number | null) => void;
  cursor: BattleCursor;
  answers: Record<string, string>;
  onAnswer: (id: string, answer: string) => void;
  onReturn?: () => void;
};

function Quote({ speaker, excerpt, sourceRef }: { speaker: string; excerpt: string; sourceRef: Reference }) {
  const source = citation(sourceRef);
  return <blockquote>
    <a href={source.url} title={source.name} aria-label={speaker + "，查看" + source.name}
      target="_blank" rel="noreferrer">{speaker}</a>「{excerpt}」
  </blockquote>;
}

function Reason({ index, answers }: { index: number; answers: Props["answers"] }) {
  const reason = choiceReason(index, answers);
  if (!reason) return null;
  return <aside className="battle-reason" aria-label="当时的考量">
    <p>{reason.text}</p>
    {reason.quotes.map(({ speaker, excerpt, ref }) =>
      <Quote key={excerpt} speaker={speaker} excerpt={excerpt} sourceRef={ref} />)}
  </aside>;
}

/** Outside the two films, while at least one seat still waits for its order. */
function LetterSeats({ cursor: { side, index }, answers, onSkip, onSide }:
  Pick<Props, "cursor" | "answers"> & { onSkip: () => void; onSide: (side: BattleSide) => void }) {
  const seats = stages[index].seats!;
  const own = seats.find(item => item.side === side);
  const picked = own && answers[own.id];
  const siege = index === 5;
  return <section className="journey-question battle-letter" aria-label={siege ? "城内外抉择" : "两岸抉择"} aria-live="polite">
    <h3>{own ? siege ? "你已经下令，另一边还没有" : "你已经下令，另一岸还没有"
      : siege ? "江陵城内外，各有一道抉择" : "隔江两岸，各有一道抉择"}</h3>
    {picked && picked !== "skip" && <p>{own.name} · 你选了「{picked}」。</p>}
    {seats.map(item => item !== own && (answers[item.id]
      ? <p key={item.id}>{item.name}一席已经下令。</p>
      : <button type="button" key={item.id} className="journey-seat" onClick={() => onSide(item.side)}>
        <Repeat2 />坐到{item.name}的位子上 · {item.title}<ArrowRight />
      </button>))}
    <small>两边都下令以后，再对照史实。你的选择不会改写战局。</small>
    <button type="button" className="journey-reveal" onClick={onSkip}>直接看史实</button>
  </section>;
}

function LetterReview({ answers }: Pick<Props, "answers">) {
  return <>
    <h3>两岸对读</h3>
    {letterSeats.map(seat => {
      const option = seat.options.find(item => item.label === answers[seat.id]);
      return <section key={seat.id} className="battle-reason">
        <h4>{seat.name} · {seat.title}</h4>
        {option && <p><b>你选 · {option.label}</b><br />情境推想　{option.reason}</p>}
        <p><strong>史料记载</strong>　{seat.historical}</p>
        <Quote speaker={seat.speaker} excerpt={seat.excerpt} sourceRef={quoteSource(4, seat.side, seat.excerpt)} />
      </section>;
    })}
  </>;
}

const unplayed = Object.fromEntries(Object.keys(councils).map(id => [id, opening])) as Record<Council, Staging>;

function finalBeat(council: Council | null, shot: number, waited: boolean) {
  switch (council) {
    case "dangyang": case "changban": return lastRetreatBeat(council, shot);
    case "jiangling": return lastJianglingBeat(shot);
    case "south": case "north": return lastFireBeat(council, shot);
    case "outside": case "inside": return lastSiegeBeat(council, shot);
    default: return lastChaisangBeat(shot, waited);
  }
}

export default function RedCliffsBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onResume, onExit, onAnswer, onReturn, onReveal, onFinish } = props;
  const { index, side } = cursor;
  const last = index === stages.length - 1;
  // The first play shares the walk's answers. A retry stands alone.
  const [retried, setRetried] = useKept("red-cliffs", "retried", false);
  const [saved, setSaved] = useAnswers("red-cliffs", "answers", questions, retried ? {} : props.answers);
  const [recap, setReviewing] = useKept("red-cliffs", "reviewing", false);
  const reviewing = recap && last;
  const [replay, setReplay] = useState(false);
  // Side choices remade in a replay wait for a new order. Leaving without one drops them.
  const [drafts, setDrafts] = useState<Props["answers"]>({});
  const redrafted = replay && Object.entries(drafts).some(([id, label]) => saved[id] !== label);
  const answers = redrafted ? { ...saved, ...drafts } : saved;
  const [stagings, setStagings] = useStagings("red-cliffs", unplayed);
  const [panRun, setPanRun] = useState(0);
  const [sound, setSound] = useState<Sound | null>(null);
  const stage = stages[index];
  const { choice } = stage;
  const view = stage.sides[side];
  const result = decisionResult(index, answers);
  const waiting = waitingForDecision(index, answers);
  const council = councilAt(index, side);
  const bank = council === "south" || council === "north" ? council : null;
  const camp = council === "outside" || council === "inside" ? council : null;
  const seat = council && stage.seats?.find(item => item.side === side);
  const { shot, pan, beats } = council ? stagings[council] : opening;
  const filming = council !== null && ((seat ? !answers[seat.id] : waiting) || replay);
  const waited = waitedForZhou(answers);
  // A replay shows every step at once, so both choices can be compared quickly.
  const final = finalBeat(council, shot, waited);
  const beat = replay ? final : Math.min(beats[shot], final);
  const zhou = !waited || shot < 2 ? "away" : shot === 3 && beat > 0 ? "back" : "summoned";
  const memory = index === 4 ? chaisangMemory(answers, stages[3].choice!.choiceId) : null;
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const revealFeedback = useRef(false);

  function stageCouncil(change: Partial<Staging>) {
    if (council) setStagings(prev => ({ ...prev, [council]: { ...prev[council], ...change } }));
  }
  function go(to: number, auto = false, nextSide = side) {
    setReviewing(false);
    setReplay(false);
    setPlaying(auto && to < stages.length - 1 && !waitingForDecision(to, answers));
    if (inspecting) onResume();
    onTravel({ ...cursor, index: to, side: nextSide });
    if (!auto) toTop();
  }
  function answer(id: string, value: string) {
    pause();
    revealFeedback.current = true;
    if (council) {
      if (redrafted) for (const [key, label] of Object.entries(drafts)) save(key, label);
      // The order can only be given after his speech. The record can be opened before it.
      if (council === "chaisang" && waited && (replay || beats[3] > 0)) save(ZHOU_HEARD, "yes");
      setReplay(false);
      if (value !== "skip") sound?.cue("drum");
    }
    save(id, value);
    // The first order carries the reader across the river. The other bank then opens its own film.
    const other = seat && !replay && value !== "skip" && stage.seats!.find(item => item !== seat && !answers[item.id]);
    if (other) {
      revealFeedback.current = false;
      switchSide(other.side);
      toTop();
    }
  }
  function skip() {
    if (stage.seats) stage.seats.filter(item => !answers[item.id]).forEach(item => answer(item.id, "skip"));
    else answer(choice!.choiceId, "skip");
  }
  function toTop() {
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function save(id: string, value: string) {
    setSaved(prev => ({ ...prev, [id]: value }));
    if (!retried) onAnswer(id, value);
  }
  function startFilm() {
    stageCouncil(opening);
    setPanRun(run => run + 1);
  }
  function showShot(to: number) {
    // The opening pan plays once. Afterwards the letter is ready at once.
    stageCouncil({ shot: to, pan: 3 });
    toTop();
  }
  function replayCouncil(to: Council, from: number) {
    // Playback would carry the reader off to the next act in mid-scene.
    pause();
    setDrafts({});
    setReplay(true);
    if (to !== council) onTravel({ ...cursor, side: councils[to].side });
    setStagings(prev => ({ ...prev, [to]: from ? { ...prev[to], shot: from, pan: 3 } : opening }));
    if (!from) setPanRun(run => run + 1);
    toTop();
  }
  function play() {
    if (last) return go(0, true, "liu");
    setReplay(false);
    setPlaying(!playing);
  }
  function toggleSound() {
    if (sound) sound.close();
    setSound(sound ? null : openSound());
  }
  function restart() {
    setSaved({});
    setRetried(true);
    setStagings(unplayed);
    go(0, false, "liu");
  }
  function switchSide(to: BattleSide) {
    pause();
    // Acts five and six have a film for each seat. A choice remade in one must not be saved by an order in the other.
    if (stage.seats) {
      setReplay(false);
      setDrafts({});
    }
    if (reviewing) {
      // On narrow screens the recap sits below the map. Keep the selected
      // route visible, even after the reader has panned away from Jiangling.
      setFocus(v => v + 1);
      layer?.ownerSVGElement?.scrollIntoView({ block: "nearest" });
    }
    onTravel({ ...cursor, side: to });
  }
  const revealed = !waiting && !filming;
  useLayoutEffect(() => {
    onReveal(revealed ? index : null);
    return () => onReveal(null);
  }, [onReveal, revealed, index]);
  useJourneyClock(props, playing, index, pause, () => go(index + 1, true));
  useEffect(() => () => sound?.close(), [sound]);
  // The river falls back when the room goes quiet, and under the eaves.
  const hushed = bank ? shot === 2 : (shot === 1 && beat === 2) || (council === "chaisang" && shot === 2);
  useEffect(() => sound?.river(!filming ? 0 : hushed ? .35 : 1), [sound, filming, hushed]);
  const panning = filming && shot === 0 && pan < 2 && Boolean(layer) && !inspecting;
  useEffect(() => {
    if (!panning) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => stageCouncil({ pan: still || pan === 1 ? 2 : 1 }), still ? 0 : pan === 0 ? 1100 : 6400);
    return () => clearTimeout(timer);
  }, [panning, pan, council]);
  useEffect(() => {
    if (filming && shot === 0 && pan >= 2) sound?.cue("paper");
  }, [filming, council, shot, pan, sound]);
  // Skipping (pan 4) settles the camera at once.
  // Moving from pan 1 to 2 keeps both target and pace, so it never restarts the flight.
  useBattleFrame(props, filming ? shot === 0 && pan === 0 ? councils[council].start : councils[council].frames[council === "chaisang" && zhou === "summoned" ? 2 : shot] : index === 0 ? [113, 31.56, 11.1]
    : last ? [112.97, 30.24, 8.4] : [113.62, index === 1 ? 31.12 : 30.36, 13.2], index, focus,
    !filming || shot > 0 ? undefined : pan === 4 ? 0 : pan === 1 || pan === 2 ? 6200 : undefined);
  useLayoutEffect(() => {
    if (!panel) return;
    panel.scrollTop = 0;
    if (reviewing && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
  }, [index, side, panel, reviewing, shot, replay]);
  useLayoutEffect(() => {
    if (!revealFeedback.current) return;
    revealFeedback.current = false;
    feedback.current?.scrollIntoView({ block: "nearest" });
  });

  // From one council to the next, the reader takes the seat that decides. Other viewpoints stay put.
  const nextSeat = council && !last ? stages[index + 1].choice?.side ?? side : side;
  // The opening shot travels over the map first, then the picture of the place comes up.
  const arrived = shot > 0 || pan >= 2;
  const scene = reviewing ? null
    : filming ? !arrived ? null : bank ? riverScenes[bank](shot) : camp === "inside" ? siegeScenes.inside(shot) : null
    : !revealed ? null : index === 4 ? riverScenes.fire : last ? siegeScenes.ride : null;
  const next = () => last ? setReviewing(true) : go(index + 1, false, nextSeat);

  const partySwitch = <div role="group" aria-label="切换同一幕的视角" className="battle-parties">
    {sides.map(key => <button type="button" key={key} data-side={key} aria-pressed={side === key}
      onClick={() => switchSide(key)}><Party side={key} /></button>)}
  </div>;

  // After the side choice is remade, the earlier order no longer stands as the answer.
  const ordered = redrafted ? null : result?.picked;
  const order = choice && <>
    <h3>{choice.decision.question}</h3>
    {choice.decision.options.map(option =>
      <button type="button" key={option.label} aria-pressed={ordered === option.label}
        onClick={() => answer(choice.choiceId, option.label)}>
        {option.label}{ordered === option.label && <Check />}
      </button>)}
  </>;

  const seatOrdered = seat && !redrafted ? answers[seat.id] : null;
  const seatOrder = seat && <>
    <h3>{seat.question}</h3>
    {seat.options.map(({ label }) =>
      <button type="button" key={label} aria-pressed={seatOrdered === label} onClick={() => answer(seat.id, label)}>
        {label}{seatOrdered === label && <Check />}
      </button>)}
  </>;
  const film = {
    shot, beat, arrived: pan >= 2, answers, sound: sound !== null, replay, redrafted,
    onSkipPan: () => stageCouncil({ pan: 4 }), onReplayPan: startFilm, onShot: showShot, onSound: toggleSound,
    onBeat: (to: number) => stageCouncil({ beats: beats.map((n, i) => i === shot ? to : n) }),
    onChoose: (id: string, label: string) => replay ? setDrafts(prev => ({ ...prev, [id]: label })) : save(id, label),
    onExitReplay: () => setReplay(false),
    order: <section className="journey-question">{seatOrder ?? order}</section>,
    footer: <>
      {partySwitch}
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        {waiting && <button type="button" onClick={skip}>直接看史实<ArrowRight /></button>}
      </div>
    </>,
  };
  const review = { answers, onEngage: pause, onReplay: (from: number) => council && replayCouncil(council, from) };
  function playFilm(id: Council) {
    switch (id) {
      case "dangyang": case "changban":
        return <RetreatFilm key={id} {...film} act={id} memory={id === "changban" ? dangyangMemory(answers, stages[0].choice!.choiceId) : null} />;
      case "jiangling": return <JianglingFilm key={id} {...film} memory={jianglingRemembers(answers, stages[0].choice!.choiceId)} />;
      case "chaisang": return <ChaisangFilm key={id} {...film} />;
      case "south": case "north":
        return <FireFilm key={id} {...film} bank={id} memory={id === "south" ? memory : jianglingMemory(answers, stages[2].choice!.choiceId)} />;
      default: return <SiegeFilm key={id} {...film} camp={id} memory={id === "outside" ? planMemory(answers, letterSeats[0]) : null} />;
    }
  }

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={stages.map(item => item.title)} playing={playing} waiting={waiting}
      tableSeat={!reviewing && !!council && { side, name: seat?.name ?? parties[side].name }}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)}
      onPlay={play} onRestart={Object.keys(saved).length ? restart : undefined}
      onResume={onResume} onReturn={onReturn} onExit={onExit}
      onFinish={last && revealed ? onFinish : undefined} />
    {layer && !inspecting && createPortal(<RedCliffsMap key={filming ? council + panRun : index} cursor={cursor} layer={layer} project={project} revealed={revealed}
      film={filming ? { council, shot, skipped: pan === 4, zhou } : undefined} />, layer)}
    {layer && !inspecting && scene && <SceneOverMap layer={layer} scene={scene} locate={focus} />}
    {panel && !inspecting && createPortal(last && reviewing ?
      <BattleRecap answers={answers} side={side} onSide={switchSide} onBack={() => setReviewing(false)}
        onRestart={restart} onVisit={(i, actor) => go(i, false, actor)} onTravel={onTravel} onReturn={onReturn} onFinish={onFinish} />
    : filming ? playFilm(council)
    : <article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{stage.time}</span><span>第 {index + 1} 幕 / 共 {stages.length} 幕</span></div>
        <h2>{stage.title}<span>{view.place}</span></h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        <button type="button" onClick={() => { pause(); setFocus(v => v + 1); }}><LocateFixed />定位</button>
        <button type="button" disabled={last && waiting} onClick={next}>{last ? "战局复盘" : "下一幕"}<ArrowRight /></button>
      </div>
      {partySwitch}
      <div aria-live="polite">
        <strong className="battle-direction">{directionFor(index, side, !waiting)}</strong>
        {memory && <p className="chaisang-memory">{memory}</p>}
        {!council && <p>{view.brief}</p>}
      </div>
      {choice && !council && <section className="journey-question">
        {choice.side === side ? order : <button type="button" className="journey-seat" onClick={() => switchSide(choice.side)}>
          <Repeat2 />换到{parties[choice.side].name}，{waiting ? "作出抉择" : "回看抉择"}<ArrowRight />
        </button>}
        {waiting && <button type="button" className="journey-reveal" onClick={() => answer(choice.choiceId, "skip")}>直接看史实</button>}
      </section>}
      {stage.seats && waiting && <LetterSeats cursor={cursor} answers={answers} onSkip={skip} onSide={switchSide} />}
      {!waiting && <section className="battle-effects" aria-live="polite">
        {stage.seats && <div className="battle-feedback battle-letter-review" ref={feedback}>
          {last ? <SiegeReview answers={answers} camp={camp ?? "outside"} onReplay={replayCouncil} onEngage={pause} /> : <>
            <LetterReview answers={answers} />
            <FireReview answers={answers} bank={bank ?? "south"} onReplay={replayCouncil} onEngage={pause} />
          </>}
        </div>}
        {result && <div ref={feedback} className="battle-feedback">
          <h3>当时的考量</h3>
          <dl className="battle-result">
            {result.picked && <><dt>你的选择</dt><dd>{result.picked}</dd></>}
            <dt>史实 · {result.name}</dt><dd>{result.historical}</dd>
          </dl>
          <Reason index={index} answers={answers} />
        </div>}
        {index === 3 && <>
          <EnvoyRecall answers={answers} orderId={stages[1].choice!.choiceId} />
          <ForecastRecall answers={answers} orders={[stages[2].choice!.choiceId, stages[3].choice!.choiceId]} />
        </>}
        {council === "dangyang" && <DangyangReview {...review} orderId={choice!.choiceId} />}
        {council === "changban" && <ChangbanReview {...review} orderId={choice!.choiceId} />}
        {council === "jiangling" && <JianglingReview {...review} />}
        {council === "chaisang" && <ChaisangReview {...review} />}
        <h3>三方得失</h3>
        {sides.map(key => <div key={key}>
          <b><Party side={key} /></b><p>{stage.sides[key].effect}</p>
        </div>)}
      </section>}
      {!waiting && <button type="button" className="battle-next" onClick={next}>
        {last ? <><ScrollText />战局复盘</> : <>下一幕 · {stages[index + 1].title}{nextSeat !== side && `，坐到${parties[nextSeat].name}的位子上`}</>}<ArrowRight />
      </button>}
      {!waiting && <details key={side} onToggle={e => { if (e.currentTarget.open) pause(); }}>
        <summary><BookOpen />{parties[side].name}一方 · 史料与异说<ChevronDown /></summary>
        {evidenceFor(index, side).map(({ ref, fromPack }, i) => <Evidence key={i} refs={[ref]} pack={fromPack} />)}
      </details>}
      <footer>
        {index === 4 && <p>赤壁战场的位置仍有争议，圈内只示交战江段。</p>}
        {last && <p>刘备的追击箭头只指向南郡一带。{waiting ? "城防与归属的变化，下令以后再看。" : "公安是后来立营的地点。赤壁战后曹仁、徐晃守江陵，209 年曹仁撤出后周瑜进驻。城防变化不代表全郡易手。"}</p>}
        <small>实线示军队行进，虚线示使者往来。箭头只示方向，地块沿用逐年势力图。选择后按史实展开。</small>
      </footer>
    </article>, panel)}
  </>;
}
