import { ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import type { Sources } from "./council";
import { jingzhouSources, type JingzhouSource } from "./jingzhouSources";
import { REVEALED, type SeatId, type Step } from "./jingzhouSeat";
import { acts, contrast, echoes, entriesFor, lastBeat, seats, seatsOf } from "./jingzhou";
import { foreseen, probed, type Answers } from "./weighing";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Voices, type FilmProps } from "./CouncilFilm";
import { LeftAside, Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";

type SeatFilm = FilmProps & { seat: SeatId; memory: string | null };
const sources: Sources<JingzhouSource> = jingzhouSources;

function File({ seat, stage, answers }: { seat: SeatId; stage: number; answers: Answers }) {
  const { people, ties, self } = seats[seat];
  return <Dossier<string, JingzhouSource> key={seat} stage={stage} entries={tab => entriesFor(seat, tab, stage, answers)}
    people={people} ties={ties} self={self} sources={sources} />;
}

function Passages({ of }: { of: Step["quotes"] }) {
  return of && <Quotes title={of.title} ids={of.ids} sources={sources}>{of.note && <p>{of.note}</p>}</Quotes>;
}

function Opening({ seat, memory, arrived, onSkipPan, onReplayPan }: SeatFilm) {
  const { caption, opening: { text, letter, from, quotes, then } } = seats[seat];
  if (!arrived) return <OpeningCaption lines={[...caption]} onSkip={onSkipPan} />;
  const { excerpt, url, work, layer } = sources[letter];
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    {text.map(line => <p key={line}>{line}</p>)}
    <figure className="chaisang-letter fire-longletter">
      <blockquote>{excerpt}</blockquote>
      <figcaption>{from} · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer}</figcaption>
    </figure>
    {then.map(line => <p key={line}>{line}</p>)}
    <Passages of={quotes} />
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Hearing({ seat, beat }: SeatFilm) {
  const { steps, voices } = seats[seat];
  return steps.map(({ text, speech, quotes, hush }, at) => <Beat key={at} at={at} beat={beat}>
    {text.map(line => <p key={line}>{line}</p>)}
    {speech && <blockquote className="chaisang-speech">{speech}</blockquote>}
    <Passages of={quotes} />
    {voices.some(voice => voice.beat === at) && <Voices at={at} voices={voices} sources={sources} />}
    {hush && <p className="chaisang-hush">{hush}</p>}
    {at === 0 && <p className="chaisang-note">说话的先后由我们编排。</p>}
  </Beat>);
}

function Weighed({ seat, beat, ...film }: SeatFilm) {
  const { weigh, weighing } = seats[seat];
  return <>
    <Beat at={0} beat={beat}>
      <p>{weigh.text}</p>
      <Points items={weigh.points} />
      <p className="chaisang-note">{weigh.note}</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighQuestions weighing={weighing} sources={sources} {...film} />
    </Beat>
  </>;
}

function Decide({ seat, answers, order, onChoose, onShot }: SeatFilm) {
  const { decide, options, weighing } = seats[seat];
  return <>
    <p>{decide}</p>
    <WeighedOrder weighing={weighing} freeze={options.map(({ label, reason }) => [label, reason])}
      answers={answers} order={order} onChoose={onChoose} onShot={onShot} />
  </>;
}
const scenes = [Opening, Hearing, Weighed, Decide];

/** One seat in four shots. All ten seats are played by this film. */
export function JingzhouFilm(film: SeatFilm) {
  const { seat, shot, answers } = film;
  const { dateline, shots, next, paces, weighing: { probe, forecast } } = seats[seat];
  const Shot = scenes[shot];
  return <CouncilFilm film={film} dateline={dateline} shots={shots} final={lastBeat(seat, shot)}
    nextLabels={[...next]} beatLabels={[[], paces, ["下令前，再查一件事"], []]}
    ready={shot !== 2 || Boolean(probed(probe, answers) && foreseen(forecast, answers))}
    dossier={<File seat={seat} stage={shot} answers={answers} />}>
    <Shot {...film} />
  </CouncilFilm>;
}

/** Opens only once every seat of the act has ordered. */
export function JingzhouReview({ index, seat, answers, onReplay, onEngage }: {
  index: number; seat: SeatId | null; answers: Answers; onReplay: (seat: SeatId, shot: number) => void; onEngage: () => void;
}) {
  const { told, folds, question } = acts[index];
  const here = seatsOf(index);
  const several = here.length > 1;
  const recalled = echoes(index, answers);
  const compared = contrast(index, answers);
  const shown = seat ?? here[0];
  return <section className="chaisang-review" aria-label={acts[index].title + "揭晓"} onClickCapture={onEngage}>
    <h3>{question}</h3>
    {here.map(id => {
      const { name, title, options, historical, cite } = seats[id];
      const mine = options.find(option => option.label === answers["jingzhou-" + id]);
      return <div key={id}>
        {several && <h4>{name} · {title}</h4>}
        <dl className="battle-result">
          {mine && <><dt>你的选择</dt><dd>{mine.label}</dd></>}
          <dt>史实 · {name}</dt><dd>{historical}</dd>
        </dl>
        <Quotes title={name + "一事 · 原文"} ids={[cite]} sources={sources} />
      </div>;
    })}
    {compared.length > 0 && <section className="chaisang-recall" aria-label="你下的几道令">
      {compared.map(line => <p key={line}>{line}</p>)}
      {compared.length > here.length && <p className="chaisang-note">照你的选择推下去的部分，是情境推想。</p>}
    </section>}
    {recalled.length > 0 && <section className="chaisang-recall" aria-label="你先前的估计">
      {recalled.map(line => <p key={line}>{line}</p>)}
    </section>}
    {told.map(({ title, text, ids }) => <div key={title}>
      <h3>{title}</h3>
      {text.map(line => <p key={line}>{line}</p>)}
      <Quotes title="原文" ids={ids} sources={sources} />
    </div>)}
    {folds.map(({ title, text, ids }) => <details key={title}>
      <summary>{title}<ChevronDown /></summary>
      {text.map(line => <p key={line}>{line}</p>)}
      <Quotes title="原文" ids={ids} sources={sources} />
    </details>)}
    <h3>下令以前，你没有查问的事</h3>
    {here.map(id => <LeftAside key={id} weighing={seats[id].weighing} sources={sources} answers={answers}
      prefix={several ? seats[id].name + " · " : ""} />)}
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {here.map(id => <button type="button" key={id} onClick={() => onReplay(id, 2)}>再坐一次{seats[id].name}的位子<ArrowRight /></button>)}
    </section>
    <File seat={shown} stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(shown, 0)}><RotateCcw />回看{seats[shown].name}的四个镜头</button>
  </section>;
}
