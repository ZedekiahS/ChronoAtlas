import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, FastForward, RotateCcw, ScrollText, Volume2, VolumeX } from "lucide-react";
import { grades, tabs, tiesAt, type Card, type Citation, type Entry, type Figure, type Grade, type Sources, type Tab, type Tie } from "./council";
import "./chaisang.css";

// The staged councils share this frame. chaisang.css is named after the first one.

export function Source({ of: { excerpt, work, layer, url } }: { of: Citation }) {
  return <figure>
    <blockquote>{excerpt}</blockquote>
    <figcaption><a href={url} target="_blank" rel="noreferrer">{work}</a> · {layer}</figcaption>
  </figure>;
}

function Gauge({ grade }: { grade: Grade }) {
  const level = grades.indexOf(grade);
  return <span className="chaisang-gauge" data-grade={grade}>
    <span aria-hidden="true">{grades.map((name, i) => <i key={name} className={i === level ? "lit" : ""} />)}</span>{grade}
  </span>;
}

type CastProps<P extends string, S extends string> = {
  people: Record<P, Figure>; ties: Tie<P, S>[]; self: P; sources: Sources<S>;
};

function Relations<P extends string, S extends string>({ stage, people, ties, self, sources }: CastProps<P, S> & { stage: number }) {
  const [person, setPerson] = useState<P>(self);
  const known = (Object.keys(people) as P[]).filter(id => people[id].from <= stage);
  const lines = ties.filter(tie => tie.from <= stage);
  return <>
    <div className="chaisang-web" role="group" aria-label="人物关系图，点选人物">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {lines.map(({ pair: [a, b], label }) =>
          <line key={a + b + label} className={a === person || b === person ? "lit" : ""}
            x1={people[a].x} y1={people[a].y} x2={people[b].x} y2={people[b].y} />)}
      </svg>
      {known.map(id => <button type="button" key={id} aria-pressed={id === person} onClick={() => setPerson(id)}
        style={{ left: people[id].x + "%", top: people[id].y + "%" }}>
        <b>{people[id].name}</b><small>{people[id].role}</small>
      </button>)}
    </div>
    <div aria-live="polite">
      {tiesAt(ties, person, stage).map(({ pair, label, text, source }) => {
        const other = people[pair[0] === person ? pair[1] : pair[0]];
        return <details key={pair.join("") + label}>
          <summary><b>{other.name}</b><span><strong>{label}</strong>{text}</span><ChevronDown aria-hidden="true" /></summary>
          <Source of={sources[source]} />
        </details>;
      })}
    </div>
    <small>连线只记史书写明的亲属、交情和嫌隙，不推断它们左右了谁的主张。</small>
  </>;
}

export function Dossier<P extends string, S extends string>({ stage, entries, ...cast }: CastProps<P, S> & {
  stage: number; entries: (tab: Tab) => Entry<S>[];
}) {
  const [tab, setTab] = useState<Tab>("军情");
  return <details className="chaisang-dossier">
    <summary><ScrollText />案卷 · 军情 军需 人物 文书<ChevronDown /></summary>
    <div className="chaisang-tabs" role="group" aria-label="查阅案卷">
      {tabs.map(name => <button type="button" key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>{name}</button>)}
    </div>
    <div className="chaisang-sheet" key={tab}>
      {tab === "人物" ? <Relations stage={stage} {...cast} /> : entries(tab).map(({ label, text, grade, source }) => {
        const line = <><b>{label}</b><span>{grade && <Gauge grade={grade} />}{text}</span></>;
        return source ? <details key={label}>
          <summary>{line}<ChevronDown aria-hidden="true" /></summary><Source of={cast.sources[source]} />
        </details> : <div className="chaisang-line" key={label}>{line}</div>;
      })}
      {tab === "军需" && <small>刻度从足、紧、告急到将尽，有记载才标，不随你的选择涨落。</small>}
    </div>
  </details>;
}

// Each step enters below the last one. The reader sets the pace.
export function Beat({ at, beat, children }: { at: number; beat: number; children: React.ReactNode }) {
  return at <= beat && <div className="chaisang-beat" data-beat={at}>{children}</div>;
}

export function Voices<S extends string>({ at, voices, sources: cited }: { at: number; voices: Card<S>[]; sources: Sources<S> }) {
  return <div className="chaisang-sheet">
    {voices.filter(voice => voice.beat === at).map(({ name, stance, text, tie, sources, note }) => <details key={name + stance}>
      <summary><b>{name}</b><span><strong>{stance}</strong>{tie}</span><ChevronDown aria-hidden="true" /></summary>
      <p>{text}</p>
      {note && <p className="chaisang-note">{note}</p>}
      {sources.map(id => <Source key={id} of={cited[id]} />)}
    </details>)}
  </div>;
}

/** What RedCliffsBattle hands to whichever council is on stage. */
export type FilmProps = {
  shot: number;
  beat: number;
  arrived: boolean;
  answers: Record<string, string>;
  sound: boolean;
  replay: boolean;
  redrafted: boolean;
  onSkipPan: () => void;
  onReplayPan: () => void;
  onShot: (shot: number) => void;
  onBeat: (beat: number) => void;
  /** A side choice of the council. It never changes events. */
  onChoose: (id: string, label: string) => void;
  onSound: () => void;
  onExitReplay: () => void;
  /** The main order. It stays in RedCliffsBattle, which shares it with the walks. */
  order: React.ReactNode;
  footer: React.ReactNode;
};

/** The black screen text while the camera moves, before the opening document. */
export function OpeningCaption({ lines, onSkip }: { lines: string[]; onSkip: () => void }) {
  return <div className="chaisang-caption">
    {lines.map(line => <p key={line}>{line}</p>)}
    <button type="button" onClick={onSkip}><FastForward />跳过运镜</button>
  </div>;
}

export function ReplayPan({ onReplay }: { onReplay: () => void }) {
  return <button type="button" className="chaisang-quiet" onClick={onReplay}><RotateCcw />重看运镜</button>;
}

export function CouncilFilm({ film, dateline, shots, final, nextLabels, beatLabels, ready, dossier, children }: {
  film: FilmProps;
  dateline: string;
  shots: readonly { name: string; title: string }[];
  /** The last beat of the current shot. */
  final: number;
  nextLabels: string[];
  beatLabels: string[][];
  /** False while the shot still waits for a side choice. */
  ready: boolean;
  dossier: React.ReactNode;
  children: React.ReactNode;
}) {
  const { shot, beat, arrived, sound, replay, redrafted, onShot, onBeat, onSound, onExitReplay, footer } = film;
  const scene = useRef<HTMLDivElement>(null);
  const seen = useRef({ shot, beat });
  useEffect(() => {
    // Bring a newly opened step into view. Changing shots scrolls on its own.
    if (seen.current.shot === shot && beat > seen.current.beat) {
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scene.current?.querySelector(`[data-beat="${seen.current.beat + 1}"]`)
        ?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    }
    seen.current = { shot, beat };
  }, [shot, beat]);
  return <article className="journey-story battle-story chaisang-film" data-shot={shot + 1}>
    <header aria-live="polite">
      <div className="journey-dateline">
        <span>{dateline}</span>
        <button type="button" aria-pressed={sound} onClick={onSound}>
          {sound ? <Volume2 /> : <VolumeX />}声音{sound ? "开" : "关"}
        </button>
      </div>
      <nav aria-label="四个镜头">{shots.map(({ name }, i) =>
        <button type="button" key={name} className={i <= shot ? "lit" : ""} aria-current={i === shot ? "step" : undefined}
          onClick={() => onShot(i)}>{name}</button>)}</nav>
      <h2>{shots[shot].title}</h2>
    </header>
    <div className="chaisang-scene" ref={scene} aria-live="polite" key={shot + String(arrived)}>
      {children}
    </div>
    {beat < final && <div className="chaisang-pace">
      <button type="button" className="battle-next" onClick={() => onBeat(beat + 1)}>{beatLabels[shot][beat]}<ArrowRight /></button>
      {beat + 1 < final && <button type="button" className="chaisang-quiet" onClick={() => onBeat(final)}><FastForward />全部显示</button>}
    </div>}
    {beat === final && shot < shots.length - 1 && (shot > 0 || arrived) && ready &&
      <button type="button" className="battle-next" onClick={() => onShot(shot + 1)}>{nextLabels[shot]}<ArrowRight /></button>}
    {replay && <button type="button" className={shot === shots.length - 1 && !redrafted ? "battle-next" : "chaisang-quiet"} onClick={onExitReplay}>{redrafted ? "保留原来的选择，回到揭晓" : "回到揭晓"}<ArrowRight /></button>}
    {dossier}
    {footer}
  </article>;
}
