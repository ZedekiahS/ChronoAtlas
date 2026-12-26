import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, LocateFixed, ScrollText } from "lucide-react";
import { gaopingSides, type GaopingCursor, type GaopingSide } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import { opening as fresh, useAnswers, useKept, useStagings, type Staging } from "./battleProgress";
import { actFilms, acts, blockedBy, filmAt, filmIds, films, lastBeat, opening, ordered, questions, scenes, waitingIn, wideView, type FilmId } from "./gaoping";
import type { Answers } from "./weighing";
import { GaopingFilm } from "./GaopingFilms";
import { ActReview, GaopingRecap, Party } from "./GaopingReview";
import GaopingMap from "./GaopingMap";
import { openSound, type Sound } from "./chaisangSound";
import "./red-cliffs.css";
import "./gaoping.css";

type Props = JourneyProps & {
  cursor: GaopingCursor;
  onReveal: (act: number | null) => void;
  onReturn?: () => void;
};

const unplayed = Object.fromEntries(filmIds.map(id => [id, fresh])) as Record<FilmId, Staging>;

export default function GaopingBattle(props: Props) {
  const { cursor, onTravel, layer, panel, inspecting, project, onResume, onExit, onReturn, onReveal, onFinish } = props;
  const { index, side } = cursor;
  const last = index === acts.length - 1;
  const [saved, setSaved] = useAnswers("gaoping", "answers", questions);
  // Side choices remade in a replay wait for a new order, as in the other battles.
  const [drafts, setDrafts] = useState<Answers>({});
  const [replay, setReplay] = useState<FilmId | null>(null);
  const [recap, setReviewing] = useKept("gaoping", "reviewing", false);
  const reviewing = recap && last;
  const [stagings, setStagings] = useStagings("gaoping", unplayed);
  const [sound, setSound] = useState<Sound | null>(null);
  const [focus, setFocus] = useState(0);
  const bar = useRef<HTMLDivElement>(null);

  const asked = filmAt(index, side);
  // A link may name the second seat of an act. It still opens on the first.
  const id = blockedBy(asked, saved) ?? asked;
  const { order } = films[id];
  const replaying = replay === id;
  const redrafted = replaying && Object.entries(drafts).some(([key, label]) => saved[key] !== label);
  const answers = redrafted ? { ...saved, ...drafts } : saved;
  const waiting = waitingIn(index, saved).length > 0;
  const filming = replaying || !ordered(id, saved);
  const revealed = !waiting && !filming;
  const { shot, pan, beats } = stagings[id];
  const final = lastBeat(id, shot);
  // A replay shows every step at once, so both choices can be compared quickly.
  const beat = replaying ? final : Math.min(beats[shot], final);

  function stage(to: FilmId, change: Partial<Staging>) {
    setStagings(prev => ({ ...prev, [to]: { ...prev[to], ...change } }));
  }
  function toTop() {
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function endReplay() {
    setReplay(null);
    setDrafts({});
  }
  function go(to: number, seat?: GaopingSide) {
    setReviewing(false);
    endReplay();
    if (inspecting) onResume();
    // Without a named seat, take the one that orders first.
    onTravel({ ...cursor, index: to, side: seat ?? films[actFilms(to)[0]].side });
    toTop();
  }
  function switchSide(to: GaopingSide) {
    endReplay();
    onTravel({ ...cursor, side: to });
  }
  function answer(label: string) {
    setSaved(prev => ({ ...prev, ...drafts, [order.id]: label }));
    sound?.cue("drum");
    // The first order carries the reader to the other seat, which then opens its own film.
    const other = !replaying && waitingIn(index, saved).find(seat => seat !== id);
    endReplay();
    if (other) onTravel({ ...cursor, side: films[other].side });
    toTop();
  }
  function skip() {
    setSaved(prev => ({ ...prev, ...Object.fromEntries(waitingIn(index, prev).map(seat => [films[seat].order.id, "skip"])) }));
    toTop();
  }
  function replayFilm(to: FilmId, from: number) {
    setDrafts({});
    setReplay(to);
    stage(to, from ? { shot: from, pan: 3 } : fresh);
    if (films[to].side !== side) onTravel({ ...cursor, side: films[to].side });
    toTop();
  }
  function restart() {
    setSaved({});
    setStagings(unplayed);
    go(0);
  }
  function toggleSound() {
    if (sound) sound.close();
    setSound(sound ? null : openSound());
  }

  useLayoutEffect(() => {
    onReveal(revealed ? index : null);
    return () => onReveal(null);
  }, [onReveal, revealed, index]);
  useEffect(() => () => sound?.close(), [sound]);
  const hushed = shot === 1 && beat === final;
  useEffect(() => sound?.river(!filming ? 0 : hushed ? .35 : 1), [sound, filming, hushed]);
  const panning = filming && shot === 0 && pan < 2 && Boolean(layer) && !inspecting;
  const settle = useCallback((next: 1 | 2) => setStagings(prev => ({ ...prev, [id]: { ...prev[id], pan: next } })), [id]);
  useEffect(() => {
    if (!panning) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => settle(still || pan === 1 ? 2 : 1), still ? 0 : pan === 0 ? 1100 : 4600);
    return () => clearTimeout(timer);
  }, [panning, pan, settle]);
  useEffect(() => {
    if (filming && shot === 0 && pan >= 2) sound?.cue("paper");
  }, [filming, id, shot, pan, sound]);
  const scene = scenes[id][filming ? shot : 4];
  useBattleFrame(props, reviewing ? wideView : filming && shot === 0 && pan === 0 ? opening : scene.view,
    index, focus, !filming || shot > 0 ? undefined : pan === 4 ? 0 : pan === 1 || pan === 2 ? 4400 : undefined);
  useLayoutEffect(() => {
    if (panel) panel.scrollTop = 0;
  }, [index, id, panel, reviewing, shot, filming]);

  const seats = actFilms(index);
  const partySwitch = seats.length > 1 && <div role="group" aria-label="切换同一幕的位子" className="battle-parties gaoping-seats">
    {gaopingSides.map(key => {
      const film = filmAt(index, key);
      const blocked = blockedBy(film, saved);
      return <button type="button" key={key} aria-pressed={film === id} disabled={Boolean(blocked)}
        title={blocked ? `先坐${films[blocked].seat}的位子` : undefined} onClick={() => switchSide(key)}><Party side={key} /></button>;
    })}
  </div>;
  const picked = redrafted ? null : answers[order.id];
  const film = {
    id, shot, beat, arrived: pan >= 2, answers, sound: sound !== null, replay: replaying, redrafted,
    onSkipPan: () => stage(id, { pan: 4 }), onReplayPan: () => stage(id, fresh), onSound: toggleSound,
    onShot: (to: number) => { stage(id, { shot: to, pan: 3 }); toTop(); },
    onBeat: (to: number) => stage(id, { beats: beats.map((n, i) => i === shot ? to : n) }),
    onChoose: (key: string, label: string) => replaying ? setDrafts(prev => ({ ...prev, [key]: label }))
      : setSaved(prev => ({ ...prev, [key]: label })),
    onExitReplay: endReplay,
    order: <section className="journey-question">
      <h3>{order.question}</h3>
      {order.options.map(({ label }) => <button type="button" key={label} aria-pressed={picked === label} onClick={() => answer(label)}>
        {label}{picked === label && <Check />}
      </button>)}
    </section>,
    footer: <>
      {partySwitch}
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        {waiting && <button type="button" onClick={skip}>直接看史实<ArrowRight /></button>}
      </div>
    </>,
  };
  const pending = waitingIn(index, saved);
  const next = () => last ? setReviewing(true) : go(index + 1);

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={acts.map(act => act.title)} playing={false} waiting={waiting} modeAction={<></>}
      tableSeat={!reviewing && { side: films[id].side, name: films[id].seat }}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)} onPlay={() => {}} onRestart={Object.keys(saved).length ? restart : undefined}
      onResume={onResume} onReturn={onReturn} onExit={onExit}
      onFinish={last && revealed ? onFinish : undefined} />
    {layer && !inspecting && createPortal(<GaopingMap scene={reviewing ? scenes.trial[4] : scene} side={films[id].side} layer={layer} project={project}
      arrived={!filming || shot > 0 || pan >= 2} after={revealed} />, layer)}
    {panel && !inspecting && createPortal(last && reviewing ?
      <GaopingRecap answers={saved} onVisit={go} onBack={() => setReviewing(false)} onRestart={restart} onReturn={onReturn}
        onFinish={onFinish} />
    : filming ? <GaopingFilm key={id} {...film} />
    : <article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{acts[index].time}</span><span>第 {index + 1} 幕 / 共 {acts.length} 幕</span></div>
        <h2>{acts[index].title}</h2>
      </header>
      <div className="journey-turn">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
        <button type="button" onClick={() => setFocus(v => v + 1)}><LocateFixed />定位</button>
        <button type="button" disabled={waiting} onClick={next}>{last ? "全剧复盘" : "下一幕"}<ArrowRight /></button>
      </div>
      {partySwitch}
      {waiting ? <section className="journey-question" aria-label="两边抉择">
        <h3>你已经下令，另一边还没有</h3>
        {pending.map(seat => <button type="button" key={seat} className="journey-seat" onClick={() => switchSide(films[seat].side)}>
          坐到{films[seat].seat}的位子上<ArrowRight />
        </button>)}
        <small>两边都下令以后，再对照史实。你的选择不会改写历史。</small>
        <button type="button" className="journey-reveal" onClick={skip}>直接看史实</button>
      </section> : <>
        <ActReview index={index} id={id} answers={saved} onReplay={replayFilm} />
        <button type="button" className="battle-next" onClick={next}>
          {last ? <><ScrollText />全剧复盘</> : <>下一幕 · {acts[index + 1].title}，坐到{films[actFilms(index + 1)[0]].seat}的位子上</>}<ArrowRight />
        </button>
      </>}
      <footer>
        <small>洛阳城南是示意图，不按比例，房舍、田地和人马都是画出来的。洛水、浮桥、城门和武库的相对位置依史书和注文。太傅府在哪里、桓范和鲁芝从哪里渡河，没有记载。选择后按史实展开。</small>
      </footer>
    </article>, panel)}
  </>;
}
