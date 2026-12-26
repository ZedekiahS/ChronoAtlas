import { Fragment } from "react";
import { ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import type { ShuSeat } from "./liuBeiItinerary";
import type { Sources } from "./council";
import { acts, entriesFor, forecastRecall, lastBeat, memoryFor, ordered, seats } from "./shuFall";
import { answersIn } from "./battleProgress";
import { memorialEcho } from "./qishanMemory";
import { REVEALED, shuParties, type Line, type Seat, type ShuParty } from "./shuSeats";
import { shuSources, type ShuSource } from "./shuSources";
import { foreseen, probed, type Answers } from "./weighing";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source, Voices, type FilmProps } from "./CouncilFilm";
import { PaintedFigure } from "./PaintedScene";
import { shuOutcomes } from "./shuScenes";
import { LeftAside, Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";

const sources: Sources<ShuSource> = shuSources;

export function Side({ party, name }: { party: ShuParty; name?: string }) {
  return <><i aria-hidden="true" style={{ background: shuParties[party].color }} />{name ?? shuParties[party].name}</>;
}

function Scene({ line, seat, step }: { line: Line; seat: Seat; step: number }) {
  if (typeof line === "string") return <p>{line}</p>;
  if ("say" in line) return <blockquote className="chaisang-speech">{line.say}</blockquote>;
  if ("points" in line) return <Points items={line.points} />;
  if ("note" in line && !("cite" in line)) return <p className="chaisang-note">{line.note}</p>;
  if ("hush" in line) return <p className="chaisang-hush">{line.hush}</p>;
  if ("cite" in line) return <Quotes title={line.title} ids={line.cite} sources={sources}>{line.note && <p>{line.note}</p>}</Quotes>;
  if ("letter" in line) {
    const { excerpt, url, work, layer } = sources[line.letter];
    return <figure className="chaisang-letter">
      <blockquote>{excerpt}</blockquote>
      <figcaption>{line.by} · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer}</figcaption>
    </figure>;
  }
  return <Voices at={step} voices={seat.voices} sources={sources} />;
}

function File({ of, stage, answers }: { of: ShuSeat; stage: number; answers: Answers }) {
  const { people, ties, self } = seats[of];
  return <Dossier key={of} stage={stage} entries={tab => entriesFor(of, tab, stage, answers)}
    people={people} ties={ties} self={self} sources={sources} />;
}

export function ShuFilm({ of, ...film }: FilmProps & { of: ShuSeat }) {
  const seat = seats[of];
  const { shot, beat, arrived, answers, replay, order, onSkipPan, onReplayPan, onChoose, onShot } = film;
  const { weighing } = seat;
  const steps = shot < 3 ? seat.shots[shot].steps : [];
  const memory = (of === "liu-shan" ? memorialEcho(answersIn("qishan")) : null) ?? memoryFor(of, answers);
  return <CouncilFilm film={film} dateline={seat.dateline} final={lastBeat(of, shot)}
    shots={[...seat.shots, { name: "下令", title: seat.order.title }]}
    nextLabels={seat.shots.map(({ next }) => next)}
    beatLabels={[...seat.shots.map(({ steps }, i) => [...steps.slice(1).map(({ open }) => open!), ...i === 2 ? ["下令前，再查一件事"] : []]), []]}
    ready={shot !== 2 || Boolean(probed(weighing.probe, answers) && foreseen(weighing.forecast, answers))}
    dossier={<File of={of} stage={shot} answers={answers} />}>
    {shot === 0 && !arrived ? <OpeningCaption onSkip={onSkipPan} lines={seat.opening} /> : <>
      {shot === 0 && memory && <p className="chaisang-memory">{memory}</p>}
      {steps.map(({ lines }, at) => <Beat key={at} at={at} beat={beat}>
        {lines.map((line, i) => <Scene key={i} line={line} seat={seat} step={at} />)}
      </Beat>)}
      {shot === 0 && <ReplayPan onReplay={onReplayPan} />}
      {shot === 2 && <Beat at={steps.length} beat={beat}>
        <WeighQuestions weighing={weighing} sources={sources} answers={answers} replay={replay} onChoose={onChoose}
          lead={seat.lead && <p>{seat.lead}</p>} />
      </Beat>}
      {shot === 3 && <>
        <p>{seat.order.lead}</p>
        <WeighedOrder weighing={weighing} freeze={seat.freeze} answers={answers} order={order} onChoose={onChoose} onShot={onShot} />
      </>}
    </>}
  </CouncilFilm>;
}

/** One seat after the reveal: the order given, the record, and the forecast. They are never compared by score. */
function SeatReview({ of, answers }: { of: ShuSeat; answers: Answers }) {
  const seat = seats[of];
  const at = ordered(of, answers);
  const recall = forecastRecall(of, answers);
  return <section>
    <h4><Side party={seat.party} name={seat.name} /> · {seat.title}</h4>
    <dl className="battle-result">
      {at !== null && <><dt>你的选择</dt><dd>{seat.options[at].label}</dd></>}
      <dt>史实</dt><dd>{seat.historical}</dd>
    </dl>
    <Quotes title={seat.speaker + "原文"} ids={[seat.source]} sources={sources} />
    {at !== null && <p>你这样下令，有你的道理。{seat.options[at].reason}<small>（情境推想）</small></p>}
    {recall && <div className="chaisang-memory"><p>{recall.thought}</p><p><b>实际情形</b>　{recall.record}</p></div>}
  </section>;
}

export function ShuReview({ index, of, answers, onReplay, onEngage }: {
  index: number; of: ShuSeat; answers: Answers; onReplay: (seat: ShuSeat, shot: number) => void; onEngage: () => void;
}) {
  const { seats: keys, blocks } = acts[index];
  const several = keys.length > 1;
  const outcome = shuOutcomes[index];
  return <section className="chaisang-review" aria-label="这一幕的揭晓" onClickCapture={onEngage}>
    <div className="shu-review">{keys.map(key => <SeatReview key={key} of={key} answers={answers} />)}</div>
    {outcome && <PaintedFigure scene={outcome} />}
    {blocks.map(({ title, lines }) => <Fragment key={title}>
      <h3>{title}</h3>
      {lines.map((line, i) => typeof line === "string" ? <p key={i}>{line}</p> : <details key={i}>
        <summary>原文<ChevronDown /></summary>
        {line.cite.map(id => <Source key={id} of={sources[id]} />)}
      </details>)}
    </Fragment>)}
    <h3>下令以前，你没有查问的事</h3>
    {keys.map(key => <LeftAside key={key} weighing={seats[key].weighing} sources={sources} answers={answers}
      prefix={several ? seats[key].name + " · " : ""} />)}
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {keys.map(key => <button type="button" key={key} onClick={() => onReplay(key, 2)}>
        再坐一次{seats[key].name}的位子<ArrowRight />
      </button>)}
    </section>
    <File of={of} stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(of, 0)}><RotateCcw />回看{seats[of].name}的四个镜头</button>
  </section>;
}
