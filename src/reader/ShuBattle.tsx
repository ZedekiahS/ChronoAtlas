import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, LocateFixed, Repeat2, ScrollText } from "lucide-react";
import { shuSeatKeys, type ShuCursor, type ShuSeat } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import { opening, useAnswers, useKept, useStagings, type Staging } from "./battleProgress";
import { acts, blockedBy, lastBeat, ordered, questions, seats, waitingFor } from "./shuFall";
import { shuParties } from "./shuSeats";
import type { Answers } from "./weighing";
import ShuMap from "./ShuMap";
import ShuRecap from "./ShuRecap";
import { SceneOverMap } from "./PaintedScene";
import { shuOutcomes, shuScene } from "./shuScenes";
import { ShuFilm, ShuReview, Side } from "./ShuFilm";
import { openSound, type Sound } from "./chaisangSound";
import "./red-cliffs.css";
import "./shu-fall.css";

type Props = JourneyProps & {
  cursor: ShuCursor;
  /** Names the act whose map may be read in full, or null while a decision is open. */
  onReveal: (act: number | null) => void;
};

const unplayed = Object.fromEntries(shuSeatKeys.flat().map(key => [key, opening])) as Record<ShuSeat, Staging>;
const titles = acts.map(({ title }) => title);

/** One seat has ordered and the other has not. Nothing is told yet. */
function Pending({ index, of, answers, onSeat, onSkip }: {
  index: number; of: ShuSeat; answers: Answers; onSeat: (seat: ShuSeat) => void; onSkip: () => void;
}) {
  const at = ordered(of, answers);
  return <section className="journey-question battle-letter" aria-label="另一方的抉择" aria-live="polite">
    <h3>你已经下令，另一方还没有</h3>
    {at !== null && <p>{seats[of].name} · 你选了「{seats[of].options[at].label}」。</p>}
    {waitingFor(index, answers).map(key => <button type="button" key={key} className="journey-seat" onClick={() => onSeat(key)}>
      <Repeat2 />坐到{seats[key].name}的位子上 · {seats[key].title}<ArrowRight />
    </button>)}
    <small>两边都下令以后，再对照史实。你的选择不会改写战局。</small>
    <button type="button" className="journey-reveal" onClick={onSkip}>直接看史实</button>
  </section>;
}

export default function ShuBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onResume, onExit, onReveal, onFinish } = props;
  const { index } = cursor;
  const act = acts[index];
  const last = index === acts.length - 1;
  const [saved, setSaved] = useAnswers("shu-fall", "answers", questions);
  // A link may name the second seat. The act still starts from the first.
  const side = blockedBy(cursor.side, saved) ?? cursor.side;
  const seat = seats[side];
  const [recap, setReviewing] = useKept("shu-fall", "reviewing", false);
  const reviewing = recap && last;
  const [replay, setReplay] = useState(false);
  // Side choices remade in a replay wait for a new order. Leaving without one drops them.
  const [drafts, setDrafts] = useState<Answers>({});
  const redrafted = replay && Object.entries(drafts).some(([id, label]) => saved[id] !== label);
  const answers = redrafted ? { ...saved, ...drafts } : saved;
  const [stagings, setStagings] = useStagings("shu-fall", unplayed);
  const [panRun, setPanRun] = useState(0);
  const [sound, setSound] = useState<Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);

  const waiting = waitingFor(index, saved).length > 0;
  const filming = !saved[seat.id] || replay;
  const revealed = !waiting && !filming;
  const { shot, pan, beats } = stagings[side];
  const final = lastBeat(side, shot);
  // A replay shows every step at once, so both choices can be compared quickly.
  const beat = replay ? final : Math.min(beats[shot], final);

  const stage = (change: Partial<Staging>) => setStagings(prev => ({ ...prev, [side]: { ...prev[side], ...change } }));
  function toTop() {
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function go(to: number, seatKey: ShuSeat = acts[to].seats[0], auto = false) {
    setReviewing(false);
    setReplay(false);
    setPlaying(auto && to < acts.length - 1 && !waitingFor(to, saved).length);
    if (inspecting) onResume();
    onTravel({ mode: "shu-fall", index: to, side: seatKey });
    if (!auto) toTop();
  }
  function switchSeat(to: ShuSeat) {
    pause();
    // A choice remade in one seat must not be saved by an order in the other.
    setReplay(false);
    setDrafts({});
    onTravel({ ...cursor, side: to });
  }
  function order(label: string) {
    pause();
    setSaved({ ...answers, [seat.id]: label });
    setReplay(false);
    sound?.cue("drum");
    // The first order carries the reader to the other side.
    const other = !replay && act.seats.find(key => key !== side && !saved[seats[key].id]);
    if (other) onTravel({ ...cursor, side: other });
    toTop();
  }
  function skip() {
    pause();
    setSaved({ ...saved, ...Object.fromEntries(waitingFor(index, saved).map(key => [seats[key].id, "skip"])) });
    setReplay(false);
    toTop();
  }
  function startFilm() {
    stage(opening);
    setPanRun(run => run + 1);
  }
  function replaySeat(to: ShuSeat, from: number) {
    // Playback would carry the reader off to the next act in mid-scene.
    pause();
    setDrafts({});
    setReplay(true);
    if (to !== side) onTravel({ ...cursor, side: to });
    setStagings(prev => ({ ...prev, [to]: from ? { ...prev[to], shot: from, pan: 3 } : opening }));
    if (!from) setPanRun(run => run + 1);
    toTop();
  }
  function restart() {
    setSaved({});
    setStagings(unplayed);
    go(0);
    setPlaying(false);
  }

  useLayoutEffect(() => {
    onReveal(revealed ? index : null);
    return () => onReveal(null);
  }, [onReveal, revealed, index]);
  useJourneyClock(props, playing, index, pause, () => go(index + 1, undefined, true));
  useEffect(() => () => sound?.close(), [sound]);
  useEffect(() => sound?.river(0), [sound]);
  const panning = filming && shot === 0 && pan < 2 && Boolean(layer) && !inspecting;
  useEffect(() => {
    if (!panning) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => stage({ pan: still || pan === 1 ? 2 : 1 }), still ? 0 : pan === 0 ? 1100 : 6400);
    return () => clearTimeout(timer);
  }, [panning, pan, side]);
  useEffect(() => {
    if (filming && shot === 0 && pan >= 2) sound?.cue("paper");
  }, [filming, side, shot, pan, sound]);
  // Skipping (pan 4) settles the camera at once.
  // Moving from pan 1 to 2 keeps both target and pace, so it never restarts the flight.
  useBattleFrame(props, !filming ? act.camera : shot === 0 && pan === 0 ? seat.start : seat.frames[shot], index, focus,
    !filming || shot > 0 ? undefined : pan === 4 ? 0 : pan === 1 || pan === 2 ? 6200 : undefined);
  useLayoutEffect(() => {
    if (!panel) return;
    panel.scrollTop = 0;
    if (reviewing && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
  }, [index, side, panel, reviewing, shot, replay, revealed]);

  const next = () => last ? setReviewing(true) : go(index + 1);
  const seatSwitch = act.seats.length > 1 && <div role="group" aria-label="切换同一幕的视角" className="battle-parties shu-seats">
    {act.seats.map(key => {
      const blocked = blockedBy(key, saved);
      return <button type="button" key={key} aria-pressed={side === key} disabled={blocked !== null}
        title={blocked ? `先坐${seats[blocked].name}的位子` : undefined} onClick={() => switchSeat(key)}>
        <Side party={seats[key].party} name={seats[key].name} />
      </button>;
    })}
  </div>;
  // The opening flight is over the map. The picture comes when it lands.
  const scene = reviewing ? null : revealed ? shuOutcomes[index] : filming && (shot > 0 || pan >= 2) ? shuScene(side, shot, beat) : null;
  // After the side choice is remade, the earlier order no longer stands as the answer.
  const given = redrafted ? null : ordered(side, saved);

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={titles} playing={playing} waiting={waiting} year={act.time.slice(0, 3)}
      tableSeat={!reviewing && { side, name: seat.name }}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)}
      onPlay={() => last ? go(0, undefined, true) : setPlaying(!playing)}
      onRestart={Object.keys(saved).length ? restart : undefined} onResume={onResume} onExit={onExit}
      onFinish={last && revealed ? onFinish : undefined} />
    {layer && !inspecting && createPortal(<ShuMap key={filming ? side + panRun : index} cursor={{ ...cursor, side }} party={seat.party} layer={layer} project={project}
      revealed={revealed} opening={!filming || shot === 0} unfold={filming && shot === 0 && pan !== 4} />, layer)}
    {layer && !inspecting && scene && <SceneOverMap layer={layer} scene={scene} locate={focus} />}
    {panel && !inspecting && createPortal(last && reviewing && !waiting ?
      <ShuRecap answers={saved} onBack={() => setReviewing(false)} onRestart={restart} onVisit={(i, key) => go(i, key)}
        onFinish={onFinish} />
    : filming ? <ShuFilm key={side} of={side} shot={shot} beat={beat} arrived={pan >= 2} answers={answers} sound={sound !== null}
      replay={replay} redrafted={redrafted}
      onSkipPan={() => stage({ pan: 4 })} onReplayPan={startFilm}
      onShot={to => { stage({ shot: to, pan: 3 }); toTop(); }}
      onSound={() => setSound(sound ? null : openSound())}
      onBeat={to => stage({ beats: beats.map((n, i) => i === shot ? to : n) })}
      onChoose={(id, label) => replay ? setDrafts(prev => ({ ...prev, [id]: label })) : setSaved(prev => ({ ...prev, [id]: label }))}
      onExitReplay={() => setReplay(false)}
      order={<section className="journey-question">
        <h3>{seat.question}</h3>
        {seat.options.map(({ label }, i) => <button type="button" key={label} aria-pressed={given === i} onClick={() => order(label)}>
          {label}{given === i && <Check />}
        </button>)}
      </section>}
      footer={<>
        {seatSwitch}
        <div className="journey-turn">
          <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
          {waiting && <button type="button" onClick={skip}>直接看史实<ArrowRight /></button>}
        </div>
      </>} />
    : <article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{act.time}</span><span>第 {index + 1} 幕 / 共 {acts.length} 幕</span></div>
        <h2>{act.title}<span>{seat.where}</span></h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        <button type="button" onClick={() => { pause(); setFocus(v => v + 1); }}><LocateFixed />定位</button>
        <button type="button" disabled={waiting} onClick={next}>{last ? "战局复盘" : "下一幕"}<ArrowRight /></button>
      </div>
      {seatSwitch}
      {waiting ? <Pending index={index} of={side} answers={saved} onSeat={switchSeat} onSkip={skip} /> : <>
        <strong className="battle-direction">{act.question}</strong>
        <ShuReview index={index} of={side} answers={saved} onReplay={replaySeat} onEngage={pause} />
        <section className="battle-effects">
          <h3>两方得失</h3>
          {(["wei", "shu"] as const).map(party => <div key={party}>
            <b><Side party={party} /></b><p>{act.effects[party]}</p>
          </div>)}
        </section>
        <button type="button" className="battle-next" onClick={next}>
          {last ? <><ScrollText />战局复盘</> : <>下一幕 · {titles[index + 1]}，坐到{seats[acts[index + 1].seats[0]].name}的位子上</>}<ArrowRight />
        </button>
      </>}
      <footer>
        {act.mapNote && <p>{act.mapNote}</p>}
        <small>实线示军队行进，虚线示使者往来。箭头只示方向。选择后按史实展开。</small>
      </footer>
    </article>, panel)}
  </>;
}
