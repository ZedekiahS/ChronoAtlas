import { useState } from "react";
import { ArrowRight, Check, ChevronDown, FastForward, RotateCcw, ScrollText, Volume2, VolumeX } from "lucide-react";
import { chaisangSources, type ChaisangSource } from "./chaisangSources";
import { REVEALED, entriesFor, grades, people, perils, recallChoice, recallMemory, shots, tabs, ties, tiesFor, voices,
  type Grade, type Person, type Tab } from "./chaisang";
import "./chaisang.css";

type Answers = Record<string, string>;

function Source({ id }: { id: ChaisangSource }) {
  const { excerpt, work, layer, url } = chaisangSources[id];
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

function Relations({ stage }: { stage: number }) {
  const [person, setPerson] = useState<Person>("权");
  const known = (Object.keys(people) as Person[]).filter(id => people[id].from <= stage);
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
      {tiesFor(person, stage).map(({ pair, label, text, source }) => {
        const other = people[pair[0] === person ? pair[1] : pair[0]];
        return <details key={pair.join("") + label}>
          <summary><b>{other.name}</b><span><strong>{label}</strong>{text}</span><ChevronDown aria-hidden="true" /></summary>
          <Source id={source} />
        </details>;
      })}
    </div>
    <small>连线只记史书写明的亲属、交情和嫌隙，不推断它们左右了谁的主张。</small>
  </>;
}

export function Dossier({ stage }: { stage: number }) {
  const [tab, setTab] = useState<Tab>("军情");
  return <details className="chaisang-dossier">
    <summary><ScrollText />案卷 · 军情 军需 人物 文书<ChevronDown /></summary>
    <div className="chaisang-tabs" role="group" aria-label="查阅案卷">
      {tabs.map(name => <button type="button" key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>{name}</button>)}
    </div>
    <div className="chaisang-sheet" key={tab}>
      {tab === "人物" ? <Relations stage={stage} /> : entriesFor(tab, stage).map(({ label, text, grade, source }) => {
        const line = <><b>{label}</b><span>{grade && <Gauge grade={grade} />}{text}</span></>;
        return source ? <details key={label}>
          <summary>{line}<ChevronDown aria-hidden="true" /></summary><Source id={source} />
        </details> : <div className="chaisang-line" key={label}>{line}</div>;
      })}
      {tab === "军需" && <small>刻度从足、紧、告急到将尽，有记载才标，不随你的选择涨落。</small>}
    </div>
  </details>;
}

type FilmProps = {
  shot: number;
  arrived: boolean;
  answers: Answers;
  sound: boolean;
  replay: boolean;
  onSkipPan: () => void;
  onReplayPan: () => void;
  onShot: (shot: number) => void;
  onRecall: (label: string) => void;
  onSound: () => void;
  onExitReplay: () => void;
  /** The main order. It stays in RedCliffsBattle, which shares it with the walks. */
  order: React.ReactNode;
  footer: React.ReactNode;
};

function Letter({ arrived, onSkipPan, onReplayPan }: Pick<FilmProps, "arrived" | "onSkipPan" | "onReplayPan">) {
  if (!arrived) return <div className="chaisang-caption">
    <p>建安十三年，荆州易主。</p>
    <p>曹操的船队离开江陵，顺江而下。</p>
    <p>江的下游是柴桑，你在这里。</p>
    <button type="button" onClick={onSkipPan}><FastForward />跳过运镜</button>
  </div>;
  return <>
    <figure className="chaisang-letter">
      <blockquote>{chaisangSources.letter.excerpt}</blockquote>
      <figcaption>曹操致孙权书 · <a href={chaisangSources.letter.url} target="_blank" rel="noreferrer">{chaisangSources.letter.work}</a>{chaisangSources.letter.layer}</figcaption>
    </figure>
    <p>他说自己奉朝廷之命南征，刘琮已经束手。如今训练水军八十万，正要与你在吴地「会猎」。</p>
    <p>你把信拿给群臣看，在座的人无不变色。八十万是真是假，你还不知道。</p>
    <button type="button" className="chaisang-quiet" onClick={onReplayPan}><RotateCcw />重看运镜</button>
  </>;
}

function Voices() {
  return <>
    <p>你问众人该怎么办，座中几乎都劝你迎曹。点开一个人，看他说了什么，又与你有什么渊源。</p>
    <div className="chaisang-sheet">
      {voices.map(({ name, stance, text, tie, sources, note }) => <details key={name}>
        <summary><b>{name}</b><span><strong>{stance}</strong>{tie}</span><ChevronDown aria-hidden="true" /></summary>
        <p>{text}</p>
        {note && <p className="chaisang-note">{note}</p>}
        {sources.map(id => <Source key={id} id={id} />)}
      </details>)}
    </div>
  </>;
}

function Eaves({ answers, onRecall }: Pick<FilmProps, "answers" | "onRecall">) {
  const picked = recallMemory(answers);
  return <>
    <p>你起身更衣，鲁肃追到檐下。你握住他的手，问他想说什么。</p>
    <blockquote className="chaisang-speech">今肃可迎操耳，如将军，不可也。</blockquote>
    <p>他说，自己归顺曹操，还能从小官做起，乘牛车，带随从，慢慢升到州郡长官。</p>
    <blockquote className="chaisang-speech">将军迎操，欲安所归？</blockquote>
    <details>
      <summary>鲁肃的话 · 原文<ChevronDown /></summary>
      <Source id="eaves" /><Source id="lusu" /><Source id="office" /><Source id="whither" />
    </details>
    <section className="journey-question">
      <h3>{recallChoice.question}</h3>
      {recallChoice.options.map(({ label }) => <button type="button" key={label} aria-pressed={picked?.label === label}
        onClick={() => onRecall(label)}>{label}{picked?.label === label && <Check />}</button>)}
      {picked && <div className="chaisang-answer" aria-live="polite">
        <p><strong>情境推想</strong>　{picked.reason}</p>
        <p><strong>史料记载</strong>　鲁肃劝孙权追召周瑜，周瑜从鄱阳赶了回来。</p>
        <Source id="recall" />
      </div>}
    </section>
  </>;
}

function Return({ order }: Pick<FilmProps, "order">) {
  return <>
    <p>周瑜从鄱阳回到柴桑，当众反对迎曹。他说曹操此来，犯了用兵的四样忌讳。</p>
    <ol className="chaisang-perils">{perils.map(({ text, source }) => <li key={source}>{text}</li>)}</ol>
    <p>他请你拨给精兵三万，进驻夏口。</p>
    <details>
      <summary>周瑜的话 · 原文<ChevronDown /></summary>
      {perils.map(({ source }) => <Source key={source} id={source} />)}<Source id="request" />
    </details>
    <div className="chaisang-freeze">
      <p><b>主战的人</b>还没说清，曹军究竟有多少。</p>
      <p><b>主迎的人</b>也没有回答，归顺以后，你会被安置在哪里。</p>
    </div>
    {order}
  </>;
}

const nextLabels = ["召群臣议事", "起身更衣", "回到堂上"];

export function ChaisangFilm({ shot, arrived, answers, sound, replay, onSkipPan, onReplayPan, onShot, onRecall, onSound,
  onExitReplay, order, footer }: FilmProps) {
  return <article className="journey-story battle-story chaisang-film" data-shot={shot + 1}>
    <header aria-live="polite">
      <div className="journey-dateline">
        <span>约 208 年秋冬之交 · 柴桑议战</span>
        <button type="button" aria-pressed={sound} onClick={onSound}>
          {sound ? <Volume2 /> : <VolumeX />}声音{sound ? "开" : "关"}
        </button>
      </div>
      <nav aria-label="四个镜头">{shots.map(({ name }, i) =>
        <button type="button" key={name} className={i <= shot ? "lit" : ""} aria-current={i === shot ? "step" : undefined}
          onClick={() => onShot(i)}>{name}</button>)}</nav>
      <h2>{shots[shot].title}</h2>
    </header>
    <div className="chaisang-scene" key={shot + String(arrived)}>
      {shot === 0 && <Letter arrived={arrived} onSkipPan={onSkipPan} onReplayPan={onReplayPan} />}
      {shot === 1 && <Voices />}
      {shot === 2 && <Eaves answers={answers} onRecall={onRecall} />}
      {shot === 3 && <Return order={order} />}
    </div>
    {shot < shots.length - 1 && (shot > 0 || arrived) &&
      <button type="button" className="battle-next" onClick={() => onShot(shot + 1)}>{nextLabels[shot]}<ArrowRight /></button>}
    {replay && <button type="button" className={shot === shots.length - 1 ? "battle-next" : "chaisang-quiet"} onClick={onExitReplay}>回到揭晓<ArrowRight /></button>}
    <Dossier stage={shot} />
    {footer}
  </article>;
}

const counts = [
  { label: "曹操信中", text: "80 万", width: 100 },
  { label: "周瑜估算", text: "22 万至 24 万", width: 29 },
  { label: "孙权选出", text: "3 万", width: 3.75 },
];

export function ChaisangReview({ answers, onReplay }: { answers: Answers; onReplay: () => void }) {
  const recalled = recallMemory(answers);
  return <section className="chaisang-review" aria-label="柴桑议战复盘">
    <p>孙权拔刀砍向面前的奏案，说再有人敢提迎曹，就和这张案一样。</p>
    <Source id="desk" />
    <h3>当夜，周瑜算了一笔账</h3>
    <p>散会后周瑜又来求见。他说众人只看见信上的八十万，没有细算虚实。</p>
    <dl className="chaisang-counts">{counts.map(({ label, text, width }) =>
      <div key={label}><dt>{label}</dt><dd><i style={{ width: width + "%" }} />{text}</dd></div>)}
    </dl>
    <p>他想要五万人。孙权说一时凑不齐，已选好三万，船、粮和战具都备妥了。</p>
    <details>
      <summary>兵力与船粮 · 原文<ChevronDown /></summary>
      <Source id="count" /><Source id="ready" />
      <p>二十二万至二十四万，是把周瑜说的「十五六万」和「七八万」相加。这是他用来说服孙权的估算，不是点验过的名册。</p>
    </details>
    <h3>张昭错了吗？</h3>
    <p>孙权当夜埋怨张昭等人各顾妻小，后来称帝，还当众拿这件事挖苦他。裴松之却替张昭说话，认为他为孙权谋划，既忠且正。</p>
    <details>
      <summary>两种评价和一句遗言<ChevronDown /></summary>
      <Source id="selfish" /><Source id="beggar" /><Source id="loyal" />
      <p>《吴历》还记下孙策临终对张昭说的话。若事情不顺，慢慢西归朝廷，也不必担忧。议战时张昭有没有想起这句话，史书没有写。</p>
      <Source id="west" />
    </details>
    <details>
      <summary>你当时未必知道 · 堂兄孙贲动摇了<ChevronDown /></summary>
      <p>曹操拿下荆州后，豫章太守孙贲害怕，想送儿子去做人质，被朱治劝住。这件事与柴桑议战孰先孰后，史书没有交代。</p>
      <Source id="wavering" />
    </details>
    <details>
      <summary>史料异说 · 是谁说动了孙权？<ChevronDown /></summary>
      <p>《诸葛亮传》写孙权听完诸葛亮的话就派出三万水军，没有提群臣议事。裴松之认为，孙刘合力本是鲁肃的主意。</p>
      <Source id="sent" /><Source id="origin" />
      <p>《资治通鉴》把诸葛亮见孙权排在前面，曹操的信随后才到。</p>
      <Source id="sequence" />
      <p>周瑜当时是否在场，正文两篇传记也不一致。裴松之采用鄱阳召回的说法。</p>
      <Source id="absent" />
      <p>裴注另引一说，鲁肃是用反话激孙权抗曹。孙盛不信，因为鲁肃初见孙权时就主张抗曹。</p>
      <Source id="goad" />
    </details>
    {recalled && <p className="chaisang-note">檐下你选了「{recalled.label}」。史书里，周瑜被召了回来。</p>}
    <Dossier stage={REVEALED} />
    <button type="button" className="chaisang-quiet" onClick={onReplay}><RotateCcw />回看四个镜头</button>
  </section>;
}
