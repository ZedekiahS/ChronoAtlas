import { ArrowRight, Check, ChevronDown } from "lucide-react";
import type { Sources } from "./council";
import { foreseen, probed, unasked, type Answers, type Matter, type Weighing } from "./weighing";
import { Source, type FilmProps } from "./CouncilFilm";

export function Points({ items }: { items: readonly string[] }) {
  return <ol className="chaisang-perils">{items.map(text => <li key={text}>{text}</li>)}</ol>;
}

export function Quotes<S extends string>({ title, ids, sources, children }: {
  title: string; ids: readonly S[]; sources: Sources<S>; children?: React.ReactNode;
}) {
  return <details>
    <summary>{title}<ChevronDown /></summary>
    {children}
    {ids.map(id => <Source key={id} of={sources[id]} />)}
  </details>;
}

export function Choice({ choice, picked, locked = false, onChoose }: {
  choice: { id: string; question: string; options: readonly { label: string }[] };
  picked?: string; locked?: boolean; onChoose: FilmProps["onChoose"];
}) {
  return <>
    <h3>{choice.question}</h3>
    {choice.options.map(({ label }) => <button type="button" key={label} aria-pressed={picked === label} disabled={locked && picked !== label}
      onClick={() => onChoose(choice.id, label)}>{label}{picked === label && <Check />}</button>)}
  </>;
}

function Findings<S extends string>({ of: { points, note, sources: ids }, sources }: { of: Matter<S>; sources: Sources<S> }) {
  return <>
    <Points items={points} />
    <Quotes title="原文" ids={ids} sources={sources} />
    <p className="chaisang-note">{note}</p>
  </>;
}

type WeighProps<K extends string, S extends string> = Pick<FilmProps, "answers" | "replay" | "onChoose"> & {
  weighing: Weighing<K, S>; sources: Sources<S>;
};

/** One matter to look into, then the forecast. Both are asked before the order. */
export function WeighQuestions<K extends string, S extends string>({ weighing: { probe, matters, forecast }, sources, answers, replay, onChoose, lead }:
  WeighProps<K, S> & { lead?: React.ReactNode }) {
  const heard = probed(probe, answers);
  const picked = foreseen(forecast, answers);
  return <>
    <section className="journey-question">
      {/* Switching back and forth would read both for free. A replay may choose again. */}
      <Choice choice={probe} picked={answers[probe.id]} locked={heard !== null && !replay} onChoose={onChoose} />
      <small>{replay ? "第一次下令前只能选一件。现在是回看，可以换一件再试。" : "下令前只能选一件，选定就不能换。另一件，揭晓后再告诉你。"}</small>
    </section>
    {heard && <div className="chaisang-answer" aria-live="polite"><Findings of={matters[heard]} sources={sources} /></div>}
    {heard && lead}
    {heard && <section className="journey-question">
      <Choice choice={forecast} picked={picked?.label} onChoose={onChoose} />
      {picked && <div className="chaisang-answer" aria-live="polite">
        <p><strong>情境推想</strong>　{picked.reason}</p>
      </div>}
    </section>}
  </>;
}

/** The pros and cons, then the order. The shot tabs lead straight here, so a missing forecast is asked first. */
export function WeighedOrder<K extends string, S extends string>({ weighing: { probe, matters, forecast }, freeze, answers, order, onChoose, onShot }:
  Omit<WeighProps<K, S>, "sources" | "replay"> & Pick<FilmProps, "order" | "onShot"> & { freeze: string[][] }) {
  const heard = probed(probe, answers);
  const picked = foreseen(forecast, answers);
  if (!picked) return <>
    <section className="journey-question">
      <p>下令以前，先答一问。</p>
      <Choice choice={forecast} onChoose={onChoose} />
    </section>
    <button type="button" className="chaisang-quiet" onClick={() => onShot(2)}>先去「掂量」看看各方的理由<ArrowRight /></button>
  </>;
  return <>
    <div className="chaisang-freeze">
      {freeze.map(([name, text]) => <p key={name}><b>{name}</b>　{text}</p>)}
      <p><b>你的判断</b>　{picked.weighs}</p>
      {heard && <p><b>你查到的</b>　{matters[heard].weighs}</p>}
      <p className="chaisang-note">以上利弊是情境推想。</p>
    </div>
    {order}
  </>;
}

/** After the order: what the reader did not look into. */
export function LeftAside<K extends string, S extends string>({ weighing: { probe, matters }, sources, answers, prefix = "" }:
  Pick<WeighProps<K, S>, "weighing" | "sources"> & { answers: Answers; prefix?: string }) {
  return unasked(probe, answers).map(key => <details key={key}>
    <summary>{prefix + matters[key].title}<ChevronDown /></summary>
    <Points items={matters[key].points} />
    <p>{matters[key].note}</p>
    {matters[key].sources.map(id => <Source key={id} of={sources[id]} />)}
  </details>);
}
