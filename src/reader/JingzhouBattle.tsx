import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, LocateFixed, Repeat2, ScrollText } from "lucide-react";
import { sides, type BattleSide, type JingzhouCursor } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import { answersIn, opening, useAnswers, useKept, useStagings, type Staging } from "./battleProgress";
import { actFrames, acts, blockedBy, isWaiting, lastBeat, memoryFor, orderId, ordered, picked, questions, seatAt, seatIds, seats, seatsOf, waitingFor } from "./jingzhou";
import type { SeatId } from "./jingzhouSeat";
import JingzhouMap from "./JingzhouMap";
import JingzhouRecap from "./JingzhouRecap";
import { JingzhouFilm, JingzhouReview } from "./JingzhouCouncil";
import { Party } from "./CampaignReview";
import { openSound, type Sound } from "./chaisangSound";
import type { Answers } from "./weighing";
import { SceneOverMap } from "./PaintedScene";
import { floodScenes } from "./battleScenes";
import "./red-cliffs.css";
import "./fire.css";
import "./jingzhou.css";

type Props = JourneyProps & {
  /** Opens the map to reading. The base map shows who won, so only the last act does so. */
  onReveal: (act: number | null) => void;
  cursor: JingzhouCursor;
  onReturn?: () => void;
};

/** Outside the films, while a seat of this act still waits for its order. */
function OpenSeats({ index, own, answers, onSkip, onSide }: {
  index: number; own: SeatId | null; answers: Answers; onSkip: () => void; onSide: (side: BattleSide) => void;
}) {
  const mine = own && picked(own, answers);
  const locked = own && !ordered(own, answers) && blockedBy(own, answers);
  const others = seatsOf(index).filter(id => id !== own);
  return <section className="journey-question battle-letter" aria-label="本幕的抉择" aria-live="polite">
    <h3>{locked ? `${seats[locked].name}还没有下令` : own ? "你已经下令，还有人没有" : "这一幕，要下令的是别人"}</h3>
    {locked && <p>{seats[own].name}面对的局面，要等{seats[locked].name}下令以后才出现。</p>}
    {mine && <p>{seats[own].name} · 你选了「{mine.label}」。</p>}
    {others.map(id => {
      const wait = blockedBy(id, answers);
      return ordered(id, answers) ? <p key={id}>{seats[id].name}一席已经下令。</p>
        : wait ? <p key={id}>{seats[id].name}一席，等{seats[wait].name}下令以后再开。</p>
        : <button type="button" key={id} className="journey-seat" onClick={() => onSide(seats[id].side)}>
          <Repeat2 />坐到{seats[id].name}的位子上 · {seats[id].title}<ArrowRight />
        </button>;
    })}
    <small>{seatsOf(index).length > 1 ? "每个人都下令以后，再对照史实。" : "下令以后，再对照史实。"}你的选择不会改写战局。</small>
    <button type="button" className="journey-reveal" onClick={onSkip}>直接看史实</button>
  </section>;
}

const unplayed = Object.fromEntries(seatIds.map(id => [id, opening])) as Record<SeatId, Staging>;

export default function JingzhouBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onResume, onExit, onReturn, onReveal, onFinish } = props;
  const { index, side } = cursor;
  const last = index === acts.length - 1;
  const [own, setOwn] = useAnswers("jingzhou", "answers", questions);
  // One seat remembers what was ordered ten years earlier at 赤壁.
  const saved: Answers = { ...answersIn("red-cliffs"), "hanzhong-rank": answersIn("hanzhong").rank, ...own };
  const [recap, setReviewing] = useKept("jingzhou", "reviewing", false);
  const reviewing = recap && last;
  const [replay, setReplay] = useState(false);
  // Side choices remade in a replay wait for a new order. Leaving without one drops them.
  const [drafts, setDrafts] = useState<Answers>({});
  const redrafted = replay && Object.entries(drafts).some(([id, label]) => saved[id] !== label);
  const answers = redrafted ? { ...saved, ...drafts } : saved;
  const [stagings, setStagings] = useStagings("jingzhou", unplayed);
  const [panRun, setPanRun] = useState(0);
  const [sound, setSound] = useState<Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const revealFeedback = useRef(false);

  const act = acts[index];
  const waiting = isWaiting(index, answers);
  const seat = seatAt(index, side);
  const filming = seat !== null && (replay || (!ordered(seat, answers) && !blockedBy(seat, answers)));
  const { shot, pan, beats } = seat ? stagings[seat] : opening;
  const final = seat ? lastBeat(seat, shot) : 0;
  // A replay shows every step at once, so both choices can be compared quickly.
  const beat = replay ? final : Math.min(beats[shot], final);
  const revealed = !waiting && !filming;

  function stage(change: Partial<Staging>) {
    if (seat) setStagings(prev => ({ ...prev, [seat]: { ...prev[seat], ...change } }));
  }
  function toTop() {
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function go(to: number, auto = false, nextSide?: BattleSide) {
    setReviewing(false);
    setReplay(false);
    setPlaying(auto && to < acts.length - 1 && !isWaiting(to, answers));
    if (inspecting) onResume();
    // An open act seats the reader with whoever orders next.
    const open = waitingFor(to, answers)[0];
    onTravel({ ...cursor, index: to, side: nextSide ?? (open ? seats[open].side : side) });
    if (!auto) toTop();
  }
  function save(id: string, value: string) {
    setOwn(prev => ({ ...prev, [id]: value }));
  }
  function give(label: string) {
    if (!seat) return;
    pause();
    if (redrafted) for (const [key, value] of Object.entries(drafts)) save(key, value);
    sound?.cue("drum");
    save(orderId(seat), label);
    const next = !replay && waitingFor(index, answers).find(id => id !== seat);
    setReplay(false);
    if (next) {
      onTravel({ ...cursor, side: seats[next].side });
      toTop();
    } else revealFeedback.current = true;
  }
  function skip() {
    pause();
    setReplay(false);
    revealFeedback.current = true;
    waitingFor(index, answers).forEach(id => save(orderId(id), "skip"));
  }
  function switchSide(to: BattleSide) {
    pause();
    // A choice remade in one seat must not be saved by an order in another.
    setReplay(false);
    setDrafts({});
    if (reviewing) {
      setFocus(v => v + 1);
      layer?.ownerSVGElement?.scrollIntoView({ block: "nearest" });
    }
    onTravel({ ...cursor, side: to });
  }
  function replaySeat(to: SeatId, from: number) {
    pause();
    setDrafts({});
    setReplay(true);
    if (to !== seat) onTravel({ ...cursor, side: seats[to].side });
    setStagings(prev => ({ ...prev, [to]: from ? { ...prev[to], shot: from, pan: 3 } : opening }));
    if (!from) setPanRun(run => run + 1);
    toTop();
  }
  function restart() {
    setOwn({});
    setStagings(unplayed);
    setReviewing(false);
    setReplay(false);
    setPlaying(false);
    onTravel({ ...cursor, index: 0, side: "liu" });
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

  const settled = last && revealed;
  useLayoutEffect(() => {
    onReveal(settled ? index : null);
    return () => onReveal(null);
  }, [onReveal, settled, index]);
  useJourneyClock(props, playing, index, pause, () => go(index + 1, true));
  useEffect(() => () => sound?.close(), [sound]);
  const hushed = shot === 2 || (shot === 1 && beat === final);
  useEffect(() => sound?.river(!filming ? 0 : hushed ? .35 : 1), [sound, filming, hushed]);
  const panning = filming && shot === 0 && pan < 2 && Boolean(layer) && !inspecting;
  useEffect(() => {
    if (!panning) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => stage({ pan: still || pan === 1 ? 2 : 1 }), still ? 0 : pan === 0 ? 1100 : 6400);
    return () => clearTimeout(timer);
  }, [panning, pan, seat]);
  useEffect(() => {
    if (filming && shot === 0 && pan >= 2) sound?.cue("paper");
  }, [filming, seat, shot, pan, sound]);
  // Skipping (pan 4) settles the camera at once.
  // Moving from pan 1 to 2 keeps both target and pace, so it never restarts the flight.
  useBattleFrame(props, filming ? shot === 0 && pan === 0 ? seats[seat].start : seats[seat].frames[shot] : actFrames[index], index, focus,
    !filming || shot > 0 ? undefined : pan === 4 ? 0 : pan === 1 || pan === 2 ? 6200 : undefined);
  useLayoutEffect(() => {
    if (!panel) return;
    panel.scrollTop = 0;
    if (reviewing && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
  }, [index, side, panel, reviewing, shot, replay]);
  useLayoutEffect(() => {
    if (!revealFeedback.current || !feedback.current) return;
    revealFeedback.current = false;
    feedback.current.scrollIntoView({ block: "nearest" });
  });

  const next = () => last ? setReviewing(true) : go(index + 1);
  const nextSeat = last ? undefined : waitingFor(index + 1, answers)[0];
  const partySwitch = <div role="group" aria-label="切换同一幕的视角" className="battle-parties">
    {sides.map(key => <button type="button" key={key} data-side={key} aria-pressed={side === key}
      onClick={() => switchSide(key)}><Party side={key} /></button>)}
  </div>;

  function film(id: SeatId) {
    const { question, options } = seats[id];
    // After a side choice is remade, the earlier order no longer stands as the answer.
    const chosen = redrafted ? null : answers[orderId(id)];
    return <JingzhouFilm key={id} seat={id} memory={memoryFor(id, answers)} shot={shot} beat={beat} arrived={pan >= 2} answers={answers}
      sound={sound !== null} replay={replay} redrafted={redrafted}
      onSkipPan={() => stage({ pan: 4 })}
      onReplayPan={() => { stage(opening); setPanRun(run => run + 1); }}
      onShot={to => { stage({ shot: to, pan: 3 }); toTop(); }}
      onSound={toggleSound}
      onBeat={to => stage({ beats: beats.map((n, i) => i === shot ? to : n) })}
      onChoose={(key, label) => replay ? setDrafts(prev => ({ ...prev, [key]: label })) : save(key, label)}
      onExitReplay={() => setReplay(false)}
      order={<section className="journey-question">
        <h3>{question}</h3>
        {options.map(({ label }) => <button type="button" key={label} aria-pressed={chosen === label} onClick={() => give(label)}>
          {label}{chosen === label && <Check />}
        </button>)}
      </section>}
      footer={<>
        {partySwitch}
        <div className="journey-turn">
          <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
          {waiting && <button type="button" onClick={skip}>直接看史实<ArrowRight /></button>}
        </div>
      </>} />;
  }

  // The opening shot travels over the map first, then the picture of the place comes up.
  const scene = index !== 1 || reviewing ? null : revealed ? floodScenes.oath
    : filming && (shot > 0 || pan >= 2) ? floodScenes.inside(shot) : null;

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={acts.map(item => item.title)} playing={playing} waiting={waiting}
      tableSeat={!reviewing && !!seat && !blockedBy(seat, answers) && { side, name: seats[seat].name }}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)}
      onPlay={play} onRestart={Object.keys(own).length ? restart : undefined} onResume={onResume} onReturn={onReturn} onExit={onExit}
      onFinish={last && revealed ? onFinish : undefined} />
    {layer && !inspecting && createPortal(<JingzhouMap key={filming ? seat + panRun : index} cursor={cursor} layer={layer} project={project}
      revealed={revealed} film={filming ? { seat, shot, skipped: pan === 4 } : undefined} />, layer)}
    {layer && !inspecting && scene && <SceneOverMap layer={layer} scene={scene} locate={focus} />}
    {panel && !inspecting && createPortal(settled && reviewing ?
      <JingzhouRecap answers={answers} side={side} onSide={switchSide} onBack={() => setReviewing(false)}
        onRestart={restart} onVisit={(i, actor) => go(i, false, actor)} onTravel={onTravel} onReturn={onReturn} onFinish={onFinish} />
    : filming ? film(seat)
    : <article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{act.time}</span><span>第 {index + 1} 幕 / 共 {acts.length} 幕</span></div>
        <h2>{act.title}</h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        <button type="button" onClick={() => { pause(); setFocus(v => v + 1); }}><LocateFixed />定位</button>
        <button type="button" disabled={last && waiting} onClick={next}>{last ? "战局复盘" : "下一幕"}<ArrowRight /></button>
      </div>
      {partySwitch}
      {index === 0 && memoryFor("seal", answers) && <p className="battle-memory">{memoryFor("seal", answers)}</p>}
      {act.brief[side] && <p aria-live="polite">{act.brief[side]}</p>}
      {waiting && <OpenSeats index={index} own={seat} answers={answers} onSkip={skip} onSide={switchSide} />}
      {!waiting && <section className="battle-effects" aria-live="polite">
        <div ref={feedback} className="battle-feedback">
          <JingzhouReview index={index} seat={seat} answers={answers} onReplay={replaySeat} onEngage={pause} />
        </div>
        <h3>三方得失</h3>
        {sides.map(key => <div key={key}><b><Party side={key} /></b><p>{act.effect[key]}</p></div>)}
      </section>}
      {!waiting && <button type="button" className="battle-next" onClick={next}>
        {last ? <><ScrollText />战局复盘</> : <>下一幕 · {acts[index + 1].title}{nextSeat && `，坐到${seats[nextSeat].name}的位子上`}</>}<ArrowRight />
      </button>}
      <footer>
        {!settled && <p>地块底色显示这场仗开始时的归属。{last ? "变化要等各席下令以后再看。" : "看完最后一幕，才会显示变化。"}</p>}
        <p>麦城、临沮和陆口的位置是约略标示。</p>
        <small>实线示军队行进，虚线示使者往来。箭头只示方向。选择后按史实展开。</small>
      </footer>
    </article>, panel)}
  </>;
}
