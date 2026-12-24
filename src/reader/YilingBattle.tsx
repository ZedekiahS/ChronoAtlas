import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, ChevronDown, LocateFixed, Repeat2, RotateCcw, ScrollText } from "lucide-react";
import type { YilingCursor, YilingSide } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import BattleBar, { useBattleFrame } from "./BattleBar";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices, type FilmProps } from "./CouncilFilm";
import { LeftAside, Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";
import { foreseen, probed, type Answers } from "./weighing";
import type { Sources } from "./council";
import type { Passage, Quoted, Seat } from "./yilingScript";
import { yilingSources, type YilingSource } from "./yilingSources";
import { REVEALED, acts, cursorAt, entriesFor, lastBeats, memoryOf, pendingForecast, recallsAt, seatAt, settled, waitingSeats } from "./yiling";
import YilingMap from "./YilingMap";
import { Party, YilingReview } from "./YilingReview";
import { openSound, type Sound } from "./chaisangSound";
import "./red-cliffs.css";
import "./fire.css";
import "./yiling.css";

const sources: Sources<YilingSource> = yilingSources;

function Paragraphs({ text }: { text: string[] }) {
  return text.map(line => <p key={line}>{line}</p>);
}
function Originals({ title, ids, note }: Quoted) {
  return <Quotes title={title} ids={ids} sources={sources}>{note && <p>{note}</p>}</Quotes>;
}
function File({ seat, stage, answers }: { seat: Seat; stage: number; answers: Answers }) {
  return <Dossier key={seat.order.id} stage={stage} entries={tab => entriesFor(seat, tab, stage, answers)}
    people={seat.people} ties={seat.ties} self={seat.self} sources={sources} />;
}

function Opening({ seat: { opening }, memory, arrived, onSkipPan, onReplayPan }: { seat: Seat; memory: string | null } & FilmProps) {
  if (!arrived) return <OpeningCaption lines={opening.lines} onSkip={onSkipPan} />;
  const { excerpt, url, work, layer } = sources[opening.document.id];
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    <figure className="chaisang-letter fire-longletter">
      <blockquote>{excerpt}</blockquote>
      <figcaption>{opening.document.who} · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer}</figcaption>
    </figure>
    <Paragraphs text={opening.text} />
    <Originals {...opening.quotes} />
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Film({ seat, memory, ...film }: { seat: Seat; memory: string | null } & FilmProps) {
  const { shot, beat, answers, order, onChoose, onShot } = film;
  const { weighing } = seat;
  return <CouncilFilm film={film} dateline={seat.dateline} shots={seat.shots} final={lastBeats[shot]}
    nextLabels={seat.labels.next} beatLabels={[[], seat.labels.steps, [seat.labels.weigh], []]}
    ready={shot !== 2 || Boolean(probed(weighing.probe, answers) && foreseen(weighing.forecast, answers))}
    dossier={<File seat={seat} stage={shot} answers={answers} />}>
    {shot === 0 && <Opening seat={seat} memory={memory} {...film} />}
    {shot === 1 && seat.steps.map(({ text, speech, voices, quotes, note, hush }, at) => <Beat key={at} at={at} beat={beat}>
      <Paragraphs text={text} />
      {speech && <blockquote className="chaisang-speech">{speech}</blockquote>}
      {voices && <Voices at={at} voices={seat.voices} sources={sources} />}
      {quotes && <Originals {...quotes} />}
      {note && <p className="chaisang-note">{note}</p>}
      {hush && <p className="chaisang-hush">{hush}</p>}
    </Beat>)}
    {shot === 2 && <>
      <Beat at={0} beat={beat}>
        <p>{seat.doubts.text}</p>
        <Points items={seat.doubts.points} />
        <p className="chaisang-note">这几个疑问是情境推想。</p>
      </Beat>
      <Beat at={1} beat={beat}><WeighQuestions weighing={weighing} sources={sources} {...film} /></Beat>
    </>}
    {shot === 3 && <>
      <p>{seat.summons}</p>
      <WeighedOrder weighing={weighing} freeze={seat.freeze} answers={answers} order={order} onChoose={onChoose} onShot={onShot} />
    </>}
  </CouncilFilm>;
}

/** The camps along the hills and the fire, drawn without scale. */
function Camps() {
  const camps = [[36, 58], [76, 42], [116, 56], [156, 40], [196, 55], [236, 42], [276, 58], [312, 46]];
  return <figure className="fire-river yiling-field">
    <svg viewBox="0 0 360 150" role="img" aria-label="蜀军的营寨沿着山连成一线，吴军从江边放火进攻。">
      <rect width="360" height="150" fill="#d8cda5" />
      <path className="yiling-hill" d="M0 0h360v66q-24-22-48-4t-54-6t-48 8t-52-8t-52 10t-54-10t-52 8z" />
      <path className="yiling-river" d="M-8 122q80-22 180-6t196-10" />
      {camps.map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}>
        <path className="yiling-camp" d="M-9 7 0-8 9 7z" />
        {i > 2 && <path className="yiling-flame" d="M0-22q9 8 5 15q-1 4-5 4t-5-4q-2-6 3-8q-1-4 2-7z" />}
      </g>)}
      {[156, 236, 312].map(x => <path key={x} className="yiling-attack" d={`M${x} 104V68m-6 9l6-9l6 9`} />)}
      <text x="8" y="142">长江</text><text x="8" y="16">山岭</text>
    </svg>
    <figcaption>连营与火攻示意，不按比例，营数不按图计算</figcaption>
  </figure>;
}

function Told({ title, fold, text, ids }: Passage) {
  const body = <>
    <Paragraphs text={text} />
    {ids?.map(id => <Cited key={id} of={sources[id]} />)}
  </>;
  if (fold) return <details><summary>{fold}<ChevronDown /></summary>{body}</details>;
  return <>
    <h3>{title}</h3><Paragraphs text={text} />
    {ids && <Quotes title="原文" ids={ids} sources={sources} />}
  </>;
}

function Reveal({ index, answers, onReplay, onEngage, seat }: {
  index: number; answers: Answers; seat: Seat; onReplay: (seat: Seat, shot: number) => void; onEngage: () => void;
}) {
  const act = acts[index];
  const recalls = recallsAt(index, answers);
  const pending = pendingForecast(index, answers);
  const two = act.seats.length > 1;
  return <section className="chaisang-review yiling-reveal" aria-label={act.title + "复盘"} onClickCapture={onEngage}>
    {act.seats.map(({ order, name, title }) => <div key={order.id} className="battle-feedback">
      <h3>{two ? `${name} · ${title}` : "你的令，和史实"}</h3>
      <dl className="battle-result">
        {answers[order.id] !== "skip" && <><dt>你的选择</dt><dd>{answers[order.id]}</dd></>}
        <dt>史实 · {name}</dt><dd>{order.historical}</dd>
      </dl>
      <Quotes title={order.speaker + "原文"} ids={[order.source]} sources={sources} />
    </div>)}
    {recalls.length + pending.length > 0 && <section className="chaisang-recall" aria-label="你先前的估计">
      {recalls.map(({ id, seat: who, said, came }) => <p key={id}><b>{who}</b>　你估计，{said}。{came}</p>)}
      {pending.map(({ name, said, act: at }) => <p key={name}><b>{name}</b>　你估计，{said}。后来怎样，第 {at + 1} 幕再回头看。</p>)}
    </section>}
    {index === 5 && <Camps />}
    {act.reveal.map(passage => <Told key={passage.title ?? passage.fold} {...passage} />)}
    <h3>下令以前，你没有查问的事</h3>
    {act.seats.map(item => <LeftAside key={item.order.id} weighing={item.weighing} sources={sources} answers={answers} prefix={two ? item.name + " · " : ""} />)}
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {act.seats.map(item => <button type="button" key={item.order.id} onClick={() => onReplay(item, 2)}>
        再坐一次{item.name}的位子<ArrowRight />
      </button>)}
    </section>
    <File seat={seat} stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(seat, 0)}><RotateCcw />回看{seat.name}的四个镜头</button>
  </section>;
}

// pan: 0 holds the first frame, 1 moves, 2 has arrived, 3 is any later visit, 4 was skipped.
type Staging = { shot: number; pan: 0 | 1 | 2 | 3 | 4; beats: number[] };
const opening: Staging = { shot: 0, pan: 0, beats: [0, 0, 0, 0] };

export default function YilingBattle(props: JourneyProps & {
  cursor: YilingCursor; onReveal: (act: number | null) => void; onReturn?: () => void;
}) {
  const { cursor, onTravel, layer, panel, inspecting, project, onResume, onExit, onReturn, onReveal } = props;
  const { index, side } = cursor;
  const [saved, setSaved] = useState<Answers>({});
  // Side choices remade in a replay wait for a new order. Leaving without one drops them.
  const [drafts, setDrafts] = useState<Answers>({});
  const [replay, setReplay] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [stagings, setStagings] = useState<Record<string, Staging>>({});
  const [panRun, setPanRun] = useState(0);
  const [sound, setSound] = useState<Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState(0);
  const pause = useCallback(() => setPlaying(false), []);
  const bar = useRef<HTMLDivElement>(null);
  const act = acts[index];
  const seat = seatAt(index, side);
  const id = seat.order.id;
  const last = index === acts.length - 1;
  const redrafted = replay && Object.entries(drafts).some(([key, label]) => saved[key] !== label);
  const answers = redrafted ? { ...saved, ...drafts } : saved;
  const waiting = waitingSeats(index, saved);
  const filming = !saved[id] || replay;
  const revealed = waiting.length === 0 && !replay;
  const { shot, pan, beats } = stagings[id] ?? opening;
  const beat = replay ? lastBeats[shot] : beats[shot];

  function stage(change: Partial<Staging>) {
    setStagings(prev => ({ ...prev, [id]: { ...(prev[id] ?? opening), ...change } }));
  }
  function toTop() {
    if (bar.current && bar.current.getBoundingClientRect().top < 0) bar.current.scrollIntoView({ block: "start" });
  }
  function go(to: YilingCursor, auto = false) {
    setReviewing(false);
    setReplay(false);
    setDrafts({});
    setPlaying(auto && to.index < acts.length - 1 && !waitingSeats(to.index, saved).length);
    if (inspecting) onResume();
    onTravel(to);
    if (!auto) toTop();
  }
  const visit = (to: number, as: YilingSide = side) => go(cursorAt(to, as));
  function order(label: string) {
    pause();
    const next = { ...answers, [id]: label };
    setSaved(next);
    sound?.cue("drum");
    // The first order of a pair hands the reader over. Both stay sealed until the second.
    const other = waitingSeats(index, next)[0];
    if (other && !replay) go({ ...cursor, side: other.side });
    setReplay(false);
    setDrafts({});
    toTop();
  }
  function skip() {
    pause();
    setSaved(prev => ({ ...prev, ...Object.fromEntries(waitingSeats(index, prev).map(item => [item.order.id, "skip"])) }));
    toTop();
  }
  function replaySeat(to: Seat, from: number) {
    pause();
    setDrafts({});
    setReplay(true);
    if (to.side !== side) onTravel({ ...cursor, side: to.side });
    setStagings(prev => ({ ...prev, [to.order.id]: from ? { ...(prev[to.order.id] ?? opening), shot: from, pan: 3 } : opening }));
    if (!from) setPanRun(run => run + 1);
    toTop();
  }
  function restart() {
    setSaved({});
    setStagings({});
    visit(0);
  }

  useLayoutEffect(() => {
    onReveal(revealed ? index : null);
    return () => onReveal(null);
  }, [onReveal, revealed, index]);
  useJourneyClock(props, playing, index, pause, () => go(cursorAt(index + 1, side), true));
  useEffect(() => () => sound?.close(), [sound]);
  const hushed = shot === 1 && beat === 2;
  useEffect(() => sound?.river(!filming ? 0 : hushed ? .35 : 1), [sound, filming, hushed]);
  const panning = filming && shot === 0 && pan < 2 && Boolean(layer) && !inspecting;
  useEffect(() => {
    if (!panning) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => stage({ pan: still || pan === 1 ? 2 : 1 }), still ? 0 : pan === 0 ? 1100 : 6400);
    return () => clearTimeout(timer);
  }, [panning, pan, id]);
  useEffect(() => {
    if (filming && shot === 0 && pan >= 2) sound?.cue("paper");
  }, [filming, id, shot, pan, sound]);
  useBattleFrame(props, !filming ? settled[index] : shot === 0 && pan === 0 ? seat.start : seat.frames[shot], index, focus,
    !filming || shot > 0 ? undefined : pan === 4 ? 0 : pan === 1 || pan === 2 ? 6200 : undefined);
  useLayoutEffect(() => {
    if (panel) panel.scrollTop = 0;
  }, [index, side, panel, reviewing, shot, replay, revealed]);

  const turn = <div className="journey-turn">
    <button type="button" disabled={!index} onClick={() => visit(index - 1)}><ArrowLeft />上一幕</button>
    {waiting.length > 0 && <button type="button" onClick={skip}>直接看史实<ArrowRight /></button>}
    {revealed && <button type="button" onClick={() => { pause(); setFocus(run => run + 1); }}><LocateFixed />定位</button>}
    {revealed && <button type="button" onClick={() => last ? setReviewing(true) : visit(index + 1)}>{last ? "全局复盘" : "下一幕"}<ArrowRight /></button>}
  </div>;
  const other = act.seats.find(item => item !== seat);
  const change = other && <button type="button" className="journey-seat" onClick={() => {
    pause();
    setReplay(false);
    setDrafts({});
    onTravel({ ...cursor, side: other.side });
  }}><Repeat2 />换到{other.name}的位子 · {other.title}<ArrowRight /></button>;
  const picked = redrafted ? undefined : saved[id];

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={acts.map(item => item.title)} playing={playing} waiting={waiting.length > 0}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={to => visit(to)}
      onPlay={() => {
        if (last) return go(cursorAt(0, "liu"), true);
        setReplay(false);
        setPlaying(!playing);
      }}
      onResume={onResume} onReturn={onReturn} onExit={onExit} />
    {layer && !inspecting && createPortal(<YilingMap key={id + panRun + revealed} cursor={cursor} project={project} layer={layer} revealed={revealed}
      opening={filming && shot === 0 ? pan === 4 ? "still" : "drawn" : null} />, layer)}
    {panel && !inspecting && createPortal(reviewing && last && revealed ?
      <YilingReview answers={saved} onBack={() => setReviewing(false)} onRestart={restart} onVisit={visit} onTravel={onTravel} onReturn={onReturn} />
    : filming ? <Film key={id} seat={seat} memory={memoryOf(seat, saved)} {...{ shot, beat, answers, replay, redrafted }} arrived={pan >= 2} sound={sound !== null}
      onSkipPan={() => stage({ pan: 4 })}
      onReplayPan={() => { stage(opening); setPanRun(run => run + 1); }}
      onShot={to => { stage({ shot: to, pan: 3 }); toTop(); }}
      onBeat={to => stage({ beats: beats.map((n, i) => i === shot ? to : n) })}
      onChoose={(key, label) => (replay ? setDrafts : setSaved)(prev => ({ ...prev, [key]: label }))}
      onSound={() => { sound?.close(); setSound(sound ? null : openSound()); }}
      onExitReplay={() => { setReplay(false); setDrafts({}); }}
      order={<section className="journey-question">
        <h3>{seat.order.question}</h3>
        {seat.order.options.map(({ label }) => <button type="button" key={label} aria-pressed={picked === label} onClick={() => order(label)}>
          {label}{picked === label && <Check />}
        </button>)}
      </section>}
      footer={<>{change}{turn}</>} />
    : <article className="journey-story battle-story" key={index}>
      <header aria-live="polite">
        <div className="journey-dateline"><span>{act.time}</span><span>第 {index + 1} 幕 / 共 {acts.length} 幕</span></div>
        <h2>{act.title}<span>{act.place}</span></h2>
      </header>
      {turn}
      {!revealed && other ? <section className="journey-question" aria-live="polite">
        <h3>{seat.name}已经下令，{other.name}还没有</h3>
        <p>你选了「{saved[id]}」。</p>
        {change}
        <small>两边都下令以后，再对照史实。你的选择不会改写战局。</small>
      </section> : <>
        <Reveal index={index} answers={saved} seat={seat} onReplay={replaySeat} onEngage={pause} />
        <section className="battle-effects" aria-live="polite">
          <h3>这一幕以后</h3>
          {(["liu", "sun"] as const).map(key => <div key={key}><b><Party side={key} /></b><p>{act.effects[key]}</p></div>)}
        </section>
        <button type="button" className="battle-next" onClick={() => last ? setReviewing(true) : visit(index + 1)}>
          {last ? <><ScrollText />全局复盘</> : <>下一幕 · {acts[index + 1].title}，坐到{seatAt(index + 1, cursorAt(index + 1, side).side).name}的位子上</>}<ArrowRight />
        </button>
        <footer>
          {(index === 4 || index === 5) && <p>猇亭、夷道和马鞍山的位置取大致估计。</p>}
          <small>实线示军队行进，虚线示使者往来。箭头只示方向，地块沿用逐年势力图。选择后按史实展开。</small>
        </footer>
      </>}
    </article>, panel)}
  </>;
}
