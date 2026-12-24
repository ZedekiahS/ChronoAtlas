import type { Sources, Tab } from "./council";
import { gaopingSources, type GaopingSource } from "./gaopingSources";
import { entriesFor, films, lastBeat, memoryFor, type Block, type FilmId } from "./gaoping";
import { foreseen, probed, type Answers } from "./weighing";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Voices, type FilmProps } from "./CouncilFilm";
import { Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";
import "./fire.css";

export const sources: Sources<GaopingSource> = gaopingSources;

export function File({ id, stage, answers }: { id: FilmId; stage: number; answers: Answers }) {
  const { people, ties, self } = films[id];
  return <Dossier<string, GaopingSource> key={id} stage={stage} entries={(tab: Tab) => entriesFor(id, tab, stage, answers)}
    people={people} ties={ties} self={self} sources={sources} />;
}

type Props = FilmProps & { id: FilmId };

function Show({ block, at, film }: { block: Block; at: number; film: Props }) {
  const { voices, weighing, freeze } = films[film.id];
  if ("p" in block) return <p>{block.p}</p>;
  if ("hush" in block) return <p className="chaisang-hush">{block.hush}</p>;
  if ("speech" in block) return <blockquote className="chaisang-speech">{block.speech}</blockquote>;
  if ("note" in block) return <p className="chaisang-note">{block.note}</p>;
  if ("points" in block) return <Points items={block.points} />;
  if ("letter" in block) {
    const { excerpt, url, work, layer } = sources[block.letter];
    return <figure className={"chaisang-letter" + (excerpt.length > 30 ? " fire-longletter" : "")}>
      <blockquote>{excerpt}</blockquote>
      <figcaption>{block.by} · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer}</figcaption>
    </figure>;
  }
  if ("quote" in block) return <Quotes title={block.quote} ids={block.ids} sources={sources}>{block.say && <p>{block.say}</p>}</Quotes>;
  if ("voices" in block) return <Voices at={at} voices={voices} sources={sources} />;
  return film.shot === 3 ? <WeighedOrder weighing={weighing} freeze={freeze} answers={film.answers} order={film.order}
    onChoose={film.onChoose} onShot={film.onShot} /> : <WeighQuestions weighing={weighing} sources={sources} {...film} />;
}

export function GaopingFilm(film: Props) {
  const { id, shot, beat, arrived, answers, onSkipPan, onReplayPan } = film;
  const { dateline, shots, caption, weighing: { probe, forecast } } = films[id];
  const memory = shot === 0 && memoryFor(id, answers);
  return <CouncilFilm film={film} dateline={dateline} shots={shots} final={lastBeat(id, shot)}
    nextLabels={shots.map(({ next }) => next.at(-1) ?? "")} beatLabels={shots.map(({ next }) => next)}
    ready={shot !== 2 || Boolean(probed(probe, answers) && foreseen(forecast, answers))}
    dossier={<File id={id} stage={shot} answers={answers} />}>
    {shot === 0 && !arrived ? <OpeningCaption lines={caption} onSkip={onSkipPan} /> : <>
      {memory && <p className="chaisang-memory">{memory}</p>}
      {shots[shot].beats.map((blocks, at) => <Beat key={at} at={at} beat={beat}>
        {blocks.map((block, i) => <Show key={i} block={block} at={at} film={film} />)}
      </Beat>)}
      {shot === 0 && <ReplayPan onReplay={onReplayPan} />}
    </>}
  </CouncilFilm>;
}
