import { ArrowRight, Check, ChevronDown, RotateCcw } from "lucide-react";
import { jianglingSources, type JianglingSource } from "./jianglingSources";
import { REVEALED, askChoice, chengCase, entriesFor, forecastRecall, forecastWeighs, jingCase, judgeChoice, judgment, lastBeat, people, precedent, probeWeighs, probed, shots, ties, voices, type Probe } from "./jiangling";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices as Cards, type FilmProps } from "./CouncilFilm";

type Answers = Record<string, string>;

function Source({ id }: { id: JianglingSource }) {
  return <Cited of={jianglingSources[id]} />;
}

function File({ stage, answers }: { stage: number; answers: Answers }) {
  return <Dossier stage={stage} entries={tab => entriesFor(tab, stage, probed(answers))} people={people} ties={ties} self="操" sources={jianglingSources} />;
}

function Voices({ at }: { at: number }) {
  return <Cards at={at} voices={voices} sources={jianglingSources} />;
}

function Entry({ arrived, memory, onSkipPan, onReplayPan }: Pick<FilmProps, "arrived" | "onSkipPan" | "onReplayPan"> & { memory: string | null }) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "建安十三年九月，刘琮举州归降。", "你轻骑南追，在长坂冲散了刘备的队伍。", "他抢先要去的江陵，如今是你的了。",
  ]} />;
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    <figure className="chaisang-letter">
      <blockquote>{jianglingSources.letter.excerpt}</blockquote>
      <figcaption>曹操与荀彧书 · <a href={jianglingSources.letter.url} target="_blank" rel="noreferrer">{jianglingSources.letter.work}</a>{jianglingSources.letter.layer}</figcaption>
    </figure>
    <p>你写信告诉荀彧，得到荆州不算喜事，得到蒯越才是。蒯越字异度，昨天还是刘表的人。</p>
    <p>城里存着军需，江边停着刘表留下的水军。刘备走脱了，往东去了夏口。再往下游，就是孙权。</p>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Newcomers({ beat }: Pick<FilmProps, "beat">) {
  return <>
    <p className="chaisang-note">这几个人并不是同时来见你的。文聘来见，在你渡过汉水的时候。其余各事没有写明日子，先后是编排。</p>
    <Beat at={0} beat={beat}>
      <p>文聘来得最迟。你问他为什么。</p>
      <blockquote className="chaisang-speech">先日不能辅弼刘荆州以奉国家。</blockquote>
      <Voices at={0} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>也有人早就盼着你来。你论功封了十五个侯，又起用荆州的名士。</p>
      <Voices at={1} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>刘表的水军也归了你。要顺江东下，掌船的多半得靠他们。</p>
      <p className="chaisang-hush">他们愿不愿意为你打仗，没有人告诉你。</p>
    </Beat>
  </>;
}

function Points({ items }: { items: string[] }) {
  return <ol className="chaisang-perils">{items.map(text => <li key={text}>{text}</li>)}</ol>;
}

const cases = {
  cheng: { points: chengCase, title: "程昱的话 · 原文", sources: ["cheng"] },
  jing: { points: jingCase, title: "荆州的人心 · 原文", sources: ["crowd", "uneasy"] },
} satisfies Record<Probe, { points: string[]; title: string; sources: JianglingSource[] }>;

function Case({ of }: { of: Probe }) {
  const { points, title, sources } = cases[of];
  return <>
    <Points items={points} />
    <details>
      <summary>{title}<ChevronDown /></summary>
      {sources.map(id => <Source key={id} id={id} />)}
    </details>
  </>;
}

function Choice({ choice, picked, locked = false, onChoose }: {
  choice: { id: string; question: string; options: readonly { label: string }[] };
  picked?: string; locked?: boolean; onChoose: FilmProps["onChoose"];
}) {
  return <>
    <h3>{choice.question}</h3>
    {choice.options.map(({ label }) => <button type="button" key={label} aria-pressed={picked === label} disabled={locked && picked !== label}
      onClick={() => onChoose(choice.id, label)}>{label}{picked === label && <Check />}</button>)}
  </>;
}

function Judge({ answers, onChoose }: Pick<FilmProps, "answers" | "onChoose">) {
  return <Choice choice={judgeChoice} picked={judgment(answers)?.label} onChoose={onChoose} />;
}

function Eastward({ beat, answers, replay, onChoose }: Pick<FilmProps, "beat" | "answers" | "replay" | "onChoose">) {
  const probe = probed(answers);
  const picked = judgment(answers);
  return <>
    <Beat at={0} beat={beat}>
      <p>刘备往东逃，离孙权越来越近。大家议论起他的下场。</p>
      <blockquote className="chaisang-speech">孙权必杀备。</blockquote>
      <p>他们没有留下理由。你却有过一次相似的经历，就在去年。</p>
      <Points items={precedent} />
      <details>
        <summary>众人的看法和去年的事 · 原文<ChevronDown /></summary>
        <Source id="others" /><Source id="liaodong" /><Source id="pressed" />
        <p>书里只写「论者」，没有写姓名和理由。拿辽东的事来对照，是我们的编排，史书没有说当时有人这样联想。</p>
      </details>
    </Beat>
    <Beat at={1} beat={beat}>
      <section className="journey-question">
        {/* Switching back and forth would read both for free. A replay may choose again. */}
        <Choice choice={askChoice} picked={answers[askChoice.id]} locked={probe !== null && !replay} onChoose={onChoose} />
        <small>两件事都关系到要不要东下，{replay ? "第一次下令前只能查问一件。现在是回看，可以换一件再试。" : "下令前只能查问一件，选定就不能换。另一件，揭晓后再告诉你。"}</small>
      </section>
      {probe && <div className="chaisang-answer" aria-live="polite">
        {probe === "cheng" ? <>
          <p>程昱不认同众人的看法。</p>
          <blockquote className="chaisang-speech">权必资之以御我。</blockquote>
        </> : <p>归降的人封了侯，做了官。可别处的人，各有各的去向。</p>}
        <Case of={probe} />
        <p className="chaisang-note">{probe === "cheng"
          ? "《程昱传》记下了这番推断，没有写他是在回答谁，也没有写你怎样回应。由你来问，是编排。"
          : "这几件事分别见于《刘巴传》和《文聘传》。由你来查问，是编排。水军的士卒怎么想，史书没有写。"}</p>
      </div>}
      {probe && <section className="journey-question">
        <Judge answers={answers} onChoose={onChoose} />
        {picked && <div className="chaisang-answer" aria-live="polite">
          <p><strong>情境推想</strong>　{picked.reason}</p>
          <p>先记下这个判断。孙权怎么做，你在江陵还看不到。</p>
        </div>}
      </section>}
    </Beat>
  </>;
}

function Order({ beat, answers, order, onChoose, onShot }: Pick<FilmProps, "beat" | "answers" | "order" | "onChoose" | "onShot">) {
  const weighs = forecastWeighs(answers);
  const found = probeWeighs(answers);
  return <>
    <p className="chaisang-note">{probed(answers) === "cheng"
      ? "贾诩这番话说在取得荆州之后、东下之前，程昱那番话说在刘备奔吴之后。两篇传记都没有写日子，也没有说他们同时在场。"
      : "贾诩这番话说在取得荆州之后、东下之前，传记没有写日子。把它放在众人议论刘备之后，是编排。"}</p>
    <Beat at={0} beat={beat}>
      <p>你打算顺江东下。贾诩劝你先停一停。</p>
      <blockquote className="chaisang-speech">不劳众而江东稽服。</blockquote>
      <p>他说你破袁氏、收荆州，威名已经传得很远。荆州物产富足，不如拿来犒劳将士，让百姓安居乐业。江东自然会来归服。</p>
      <details>
        <summary>贾诩的话 · 原文<ChevronDown /></summary>
        <Source id="wish" /><Source id="advice" />
      </details>
    </Beat>
    <Beat at={1} beat={beat}>
      {/* The shot tabs lead straight here. Without a forecast, act four would have nothing to recall. */}
      {!weighs && <section className="journey-question">
        <p>下令以前，先答一问。众人都说孙权会杀刘备，这关系到你等不等得起。</p>
        <Judge answers={answers} onChoose={onChoose} />
      </section>}
      {!weighs && <button type="button" className="chaisang-quiet" onClick={() => onShot(2)}>先去「东望」听听各方的理由<ArrowRight /></button>}
      {weighs && <><div className="chaisang-freeze">
        <p><b>东下</b>　水军刚到手，刘备还没站稳。可新归附的人肯出几分力，你还不知道。</p>
        <p><b>留下</b>　将士可以休整，荆州可以安顿。可这段时间，刘备和孙权会做什么，你也不知道。</p>
        <p><b>你的判断</b>　{weighs}</p>
        {found && <p><b>你查到的</b>　{found}</p>}
        <p className="chaisang-note">以上利弊是情境推想。</p>
      </div>
      {order}</>}
    </Beat>
  </>;
}

const nextLabels = ["看看归降的人", "往东看", "由你下令"];
const beatLabels = [[], ["还有哪些人", "江边的水军"], ["下令前，再查一件事"], ["听完，下令"]];

export function JianglingFilm(film: FilmProps & { memory: string | null }) {
  const { shot, beat, answers } = film;
  return <CouncilFilm film={film} dateline="208 年秋 · 江陵进退" shots={shots} final={lastBeat(shot)}
    nextLabels={nextLabels} beatLabels={beatLabels} ready={shot !== 2 || Boolean(answers[askChoice.id] && judgment(answers))}
    dossier={<File stage={shot} answers={answers} />}>
    {shot === 0 && <Entry {...film} />}
    {shot === 1 && <Newcomers beat={beat} />}
    {shot === 2 && <Eastward {...film} />}
    {shot === 3 && <Order {...film} />}
  </CouncilFilm>;
}

/** After the order. It must not tell what Sun Quan did with Liu Bei: the next act does. */
export function JianglingReview({ answers, onReplay, onEngage }: {
  answers: Answers; onReplay: (shot: number) => void; onEngage: () => void;
}) {
  const picked = judgment(answers);
  const probe = probed(answers);
  return <section className="chaisang-review" aria-label="江陵进退复盘" onClickCapture={onEngage}>
    <h3>下令以前，你没有查问的事</h3>
    {probe !== "cheng" && <>
      <p>众人都说孙权会杀刘备，程昱的推断正好相反。</p>
      <Case of="cheng" />
    </>}
    {probe !== "jing" && <>
      <p>荆州归降了，人心却不一样。</p>
      <Case of="jing" />
    </>}
    <h3>孙权会怎样对待刘备？</h3>
    <p>{picked ? `你判断${picked.said}。` : "这一问你还没有作答。"}他究竟怎么做，下一幕换到他的位子上去看。</p>
    <h3>贾诩说对了吗？</h3>
    <p>贾诩的传记记下他的劝告，接着写曹操没有听从。给《三国志》作注的裴松之却认为，该责怪的不是东下这个决定。</p>
    <details>
      <summary>两种评价 · 会提到这一仗的胜负<ChevronDown /></summary>
      <p>《贾诩传》的正文写道，曹操不听，出兵没有得到好处。</p>
      <Source id="outcome" />
      <p>裴松之反驳说，关西的马超、韩遂还是后患，曹操没有时间坐在荆州等江东归服。有了刘表的战船和荆州的水手，正是进兵的好时机。</p>
      <Source id="untimely" /><Source id="moment" />
      <p>他把战败归于疾疫和南风，不算作决策的过失。</p>
      <Source id="sick" />
    </details>
    <details>
      <summary>刘巴后来的差事 · 会提到这一仗的胜负<ChevronDown /></summary>
      <p>曹操派刘巴去招抚江南三郡。《刘巴传》正文没有写时间，裴注引《零陵先贤传》说是乌林战败、北还时的事。</p>
      <Source id="south" /><Source id="southLater" />
    </details>
    <details>
      <summary>文聘后来怎样<ChevronDown /></summary>
      <p>文聘后来守江夏几十年，名声让敌国忌惮。</p>
      <Source id="decades" />
    </details>
    <details>
      <summary>你当时怠慢的客人 · 益州张松<ChevronDown /></summary>
      <p>刘璋派张松来见曹操。曹操刚定荆州、赶走刘备，没有把他放在心上，张松因此怀恨。</p>
      <Source id="zhangsong" />
      <p>东晋的习凿齿拿这件事批评曹操，说他一时骄傲，天下就分成了三份。</p>
      <Source id="pride" />
    </details>
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      <button type="button" onClick={() => onReplay(2)}>回到东望{probe === "cheng" ? "，改问荆州人心" : "，改问孙权的打算"}<ArrowRight /></button>
    </section>
    <File stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(0)}><RotateCcw />回看四个镜头</button>
  </section>;
}

/** Shown at the end of the Chaisang act, once the reader has sat in Sun Quan's place. */
export function ForecastRecall({ answers, orders: [jiangling, chaisang] }: { answers: Answers; orders: [string, string] }) {
  const recall = forecastRecall(answers, jiangling, chaisang);
  if (!recall) return null;
  return <section className="chaisang-recall" aria-label="回看江陵的判断">
    <h3>回看江陵的判断</h3>
    <p>{recall.then}</p>
    <p>{recall.now}</p>
    {recall.aside && <p><strong>情境推想</strong>　{recall.aside}</p>}
    <details>
      <summary>当时曹营里有人料到<ChevronDown /></summary>
      <p>程昱推断，孙权一定会借刘备的力量抵抗曹操。《程昱传》接着写了结果。</p>
      <Source id="cheng" /><Source id="proved" />
    </details>
  </section>;
}
