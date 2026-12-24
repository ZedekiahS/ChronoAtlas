import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Repeat2, RotateCcw, ScrollText } from "lucide-react";
import { journeyEntry, journeys, mainRoutes, sides, type BattleCursor, type BattleSide } from "./liuBeiItinerary";
import { citation, type Reference } from "./liuBei208";
import { Evidence, useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import { chaisangFrames, choiceReason, decisionResult, directionFor, evidenceFor, fireCameras, jianglingFrames, jianglingStart, panStart, parties, quoteSource, recapDecisions, stages, waitingForDecision } from "./redCliffs";
import RedCliffsMap from "./RedCliffsMap";
import { ChaisangFilm, ChaisangReview } from "./ChaisangCouncil";
import { ForecastRecall, JianglingFilm, JianglingReview } from "./JianglingCouncil";
import { FireFilm, FireReview } from "./FireCouncil";
import { ZHOU_HEARD, chaisangMemory, lastBeat, waitedForZhou } from "./chaisang";
import { lastBeat as lastJianglingBeat } from "./jiangling";
import { banks, jianglingMemory, lastBeat as lastFireBeat, type Bank } from "./fire";
import { openSound, type Sound } from "./chaisangSound";
import "./red-cliffs.css";

type Props = JourneyProps & {
  cursor: BattleCursor;
  answers: Record<string, string>;
  onAnswer: (id: string, answer: string) => void;
  onReturn?: () => void;
};

function Party({ side, name }: { side: BattleSide; name?: string }) {
  return <><i aria-hidden="true" style={{ background: parties[side].color }} />{name ?? parties[side].name}</>;
}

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

/** Outside the two films, while at least one bank still waits for its order. */
function LetterSeats({ cursor: { side, index }, answers, onSkip, onSide }:
  Pick<Props, "cursor" | "answers"> & { onSkip: () => void; onSide: (side: BattleSide) => void }) {
  const seats = stages[index].seats!;
  const own = seats.find(item => item.side === side);
  const picked = own && answers[own.id];
  return <section className="journey-question battle-letter" aria-label="两岸抉择" aria-live="polite">
    <h3>{own ? "你已经下令，另一岸还没有" : "隔江两岸，各有一道抉择"}</h3>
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

function LetterReview({ index, answers }: { index: number; answers: Props["answers"] }) {
  return <>
    <h3>两岸对读</h3>
    {stages[index].seats!.map(seat => {
      const option = seat.options.find(item => item.label === answers[seat.id]);
      return <section key={seat.id} className="battle-reason">
        <h4>{seat.name} · {seat.title}</h4>
        {option && <p><b>你选 · {option.label}</b><br />情境推想　{option.reason}</p>}
        <p><strong>史料记载</strong>　{seat.historical}</p>
        <Quote speaker={seat.speaker} excerpt={seat.excerpt} sourceRef={quoteSource(index, seat.side, seat.excerpt)} />
      </section>;
    })}
  </>;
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
      <h3>六次抉择</h3>
      {recapDecisions(answers).map(({ index, title, side: actor, name, result }) =>
        <button type="button" className="battle-review-row" key={title} onClick={() => onVisit(index, actor)}>
          <strong>{title}<span><Party side={actor} name={name} /></span><ArrowRight /></strong>
          {result ? <>
            <span>{result.picked ? "你选　" + result.picked : "直接看史实"}</span>
            <span>{result.historical ? "史实　" + result.historical : "另一方尚未作答 · 回到这一幕"}</span>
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

type Council = "jiangling" | "chaisang" | Bank;
// pan: 0 holds upstream, 1 pans downstream, 2 has arrived, 3 is any later visit, 4 was skipped.
type Staging = { shot: number; pan: 0 | 1 | 2 | 3 | 4; beats: number[] };
const opening: Staging = { shot: 0, pan: 0, beats: [0, 0, 0, 0] };
const cameras = {
  jiangling: { start: jianglingStart, frames: jianglingFrames },
  chaisang: { start: panStart, frames: chaisangFrames },
  ...fireCameras,
};
const unplayed: Record<Council, Staging> = { jiangling: opening, chaisang: opening, south: opening, north: opening };
const bankSides = { south: "sun", north: "cao" } as const;

export default function RedCliffsBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onResume, onExit, onAnswer, onReturn } = props;
  // The first play shares the walk's answers. A retry lasts only until we leave this battle.
  const [retry, setRetry] = useState<Props["answers"] | null>(null);
  const saved = retry ?? props.answers;
  const [reviewing, setReviewing] = useState(false);
  const [replay, setReplay] = useState(false);
  // Side choices remade in a replay wait for a new order. Leaving without one drops them.
  const [drafts, setDrafts] = useState<Props["answers"]>({});
  const redrafted = replay && Object.entries(drafts).some(([id, label]) => saved[id] !== label);
  const answers = redrafted ? { ...saved, ...drafts } : saved;
  const [stagings, setStagings] = useState(unplayed);
  const [panRun, setPanRun] = useState(0);
  const [sound, setSound] = useState<Sound | null>(null);
  const { index, side } = cursor;
  const stage = stages[index];
  const { choice } = stage;
  const view = stage.sides[side];
  const result = decisionResult(index, answers);
  const waiting = waitingForDecision(index, answers);
  const last = index === stages.length - 1;
  const bank: Bank | null = index !== 4 || side === "liu" ? null : side === "sun" ? "south" : "north";
  const seat = bank && stage.seats!.find(item => item.side === side)!;
  const council: Council | null = bank ?? (index === 2 && side === "cao" ? "jiangling" : index === 3 && side === "sun" ? "chaisang" : null);
  const { shot, pan, beats } = council ? stagings[council] : opening;
  const filming = council !== null && ((seat ? !answers[seat.id] : waiting) || replay);
  const waited = waitedForZhou(answers);
  // A replay shows every step at once, so both choices can be compared quickly.
  const finalBeat = bank ? lastFireBeat(bank, shot) : council === "jiangling" ? lastJianglingBeat(shot) : lastBeat(shot, waited);
  const beat = replay ? finalBeat : Math.min(beats[shot], finalBeat);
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
    if (retry) setRetry(prev => ({ ...prev, [id]: value }));
    else onAnswer(id, value);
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
  function replayFrom(to: number) {
    // Playback would carry the reader off to the next act in mid-scene.
    pause();
    setDrafts({});
    setReplay(true);
    if (to) showShot(to);
    else startFilm();
  }
  function replayBank(to: Bank, from: number) {
    pause();
    setDrafts({});
    setReplay(true);
    if (to !== bank) onTravel({ ...cursor, side: bankSides[to] });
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
    setRetry({});
    setStagings(unplayed);
    go(0, false, "liu");
  }
  function switchSide(to: BattleSide) {
    pause();
    // Both seats of act five have a film. A choice remade on one bank must not be saved by an order on the other.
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
  useBattleFrame(props, filming ? shot === 0 && pan === 0 ? cameras[council].start : cameras[council].frames[council === "chaisang" && zhou === "summoned" ? 2 : shot] : index === 0 ? [113, 31.56, 11.1]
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

  // The council asks what Sun Quan will do. The next act puts the reader in his seat.
  const next = () => last ? setReviewing(true) : go(index + 1, false, council === "jiangling" ? "sun" : side);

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
  const Film = council === "jiangling" ? JianglingFilm : ChaisangFilm;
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
        <button type="button" onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        {waiting && <button type="button" onClick={skip}>直接看史实<ArrowRight /></button>}
      </div>
    </>,
  };

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={stages.map(item => item.title)} playing={playing} waiting={waiting}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)}
      onPlay={play}
      onResume={onResume} onReturn={onReturn} onExit={onExit} />
    {layer && !inspecting && createPortal(<RedCliffsMap key={filming ? council + panRun : index} cursor={cursor} layer={layer} project={project} revealed={!waiting && !filming}
      film={filming ? { shot, skipped: pan === 4, zhou: council === "chaisang" ? zhou : undefined } : undefined} />, layer)}
    {panel && !inspecting && createPortal(last && reviewing ?
      <BattleRecap answers={answers} side={side} onSide={switchSide} onBack={() => setReviewing(false)}
        onRestart={restart} onVisit={(i, actor) => go(i, false, actor)} onTravel={onTravel} onReturn={onReturn} />
    : filming ? bank ? <FireFilm key={bank} {...film} bank={bank} memory={bank === "south" ? memory : jianglingMemory(answers, stages[2].choice!.choiceId)} />
      : <Film key={council} {...film} />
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
          <LetterReview index={index} answers={answers} />
          <FireReview answers={answers} bank={bank ?? "south"} onReplay={replayBank} onEngage={pause} />
        </div>}
        {result && <div ref={feedback} className="battle-feedback">
          <h3>当时的考量</h3>
          <dl className="battle-result">
            {result.picked && <><dt>你的选择</dt><dd>{result.picked}</dd></>}
            <dt>史实 · {result.name}</dt><dd>{result.historical}</dd>
          </dl>
          <Reason index={index} answers={answers} />
        </div>}
        {index === 3 && <ForecastRecall answers={answers} orders={[stages[2].choice!.choiceId, stages[3].choice!.choiceId]} />}
        {council === "jiangling" && <JianglingReview answers={answers} onEngage={pause} onReplay={replayFrom} />}
        {council === "chaisang" && <ChaisangReview answers={answers} onEngage={pause} onReplay={replayFrom} />}
        <h3>三方得失</h3>
        {sides.map(key => <div key={key}>
          <b><Party side={key} /></b><p>{stage.sides[key].effect}</p>
        </div>)}
      </section>}
      {!waiting && <button type="button" className="battle-next" onClick={next}>
        {last ? <><ScrollText />战局复盘</> : <>下一幕 · {stages[index + 1].title}{council === "jiangling" && "，坐到孙权的位子上"}</>}<ArrowRight />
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
