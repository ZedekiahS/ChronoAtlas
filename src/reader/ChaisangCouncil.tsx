import { ArrowRight, Check, ChevronDown, RotateCcw } from "lucide-react";
import { chaisangSources, type ChaisangSource } from "./chaisangSources";
import { REVEALED, entriesFor, heardZhou, knowledgeAt, lastBeat, people, perils, recallChoice, recallMemory, shots, ties, voices, waitedForZhou } from "./chaisang";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices as Cards, type FilmProps } from "./CouncilFilm";

type Answers = Record<string, string>;

function Source({ id }: { id: ChaisangSource }) {
  return <Cited of={chaisangSources[id]} />;
}

function File({ stage }: { stage: number }) {
  return <Dossier stage={stage} entries={tab => entriesFor(tab, stage)} people={people} ties={ties} self="权" sources={chaisangSources} />;
}

function Letter({ arrived, onSkipPan, onReplayPan }: Pick<FilmProps, "arrived" | "onSkipPan" | "onReplayPan">) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "建安十三年，荆州易主。", "曹操的船队离开江陵，顺江而下。", "江的下游是柴桑，你在这里。",
  ]} />;
  return <>
    <figure className="chaisang-letter">
      <blockquote>{chaisangSources.letter.excerpt}</blockquote>
      <figcaption>曹操致孙权书 · <a href={chaisangSources.letter.url} target="_blank" rel="noreferrer">{chaisangSources.letter.work}</a>{chaisangSources.letter.layer}</figcaption>
    </figure>
    <p>他说自己奉朝廷之命南征，刘琮已经束手。如今训练水军八十万，正要与你在吴地「会猎」。</p>
    <p>你把信拿给群臣看，在座的人无不变色。八十万是真是假，你还不知道。</p>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Voices({ at }: { at: number }) {
  return <Cards at={at} voices={voices} sources={chaisangSources} />;
}

function Council({ beat }: Pick<FilmProps, "beat">) {
  return <>
    <p className="chaisang-note">《资治通鉴》只写「长史张昭等曰」，没有写明谁先发言。下面的先后次序是编排。</p>
    <Beat at={0} beat={beat}>
      <p>你问众人该怎么办。张昭先开口。</p>
      <blockquote className="chaisang-speech">今日拒之，事更不顺。</blockquote>
      <Voices at={0} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>座中的人接着说下去，说的都是同一个意思。</p>
      <blockquote className="chaisang-speech">愚谓大计不如迎之。</blockquote>
      <Voices at={1} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>满座都在劝你迎曹。</p>
      <p className="chaisang-hush">只有鲁肃，一句话也没有说。</p>
      <Voices at={2} />
    </Beat>
    <Beat at={3} beat={beat}>
      <p>还有两个人，你不能不想到。一个替刘备来求援，一个还在鄱阳。</p>
      <Voices at={3} />
    </Beat>
  </>;
}

function Eaves({ beat, answers, onChoose }: Pick<FilmProps, "beat" | "answers" | "onChoose">) {
  const picked = recallMemory(answers);
  return <>
    <Beat at={0} beat={beat}>
      <p>你起身更衣，鲁肃追到檐下。你握住他的手，问他想说什么。</p>
      <blockquote className="chaisang-speech">今肃可迎操耳，如将军，不可也。</blockquote>
      <p>他说，自己归顺曹操，还能从小官做起，乘牛车，带随从，慢慢升到州郡长官。</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <blockquote className="chaisang-speech">将军迎操，欲安所归？</blockquote>
      <details>
        <summary>鲁肃的话 · 原文<ChevronDown /></summary>
        <Source id="eaves" /><Source id="lusu" /><Source id="office" /><Source id="whither" /><Source id="recall" />
      </details>
      <section className="journey-question">
        <h3>{recallChoice.question}</h3>
        {recallChoice.options.map(({ label }) => <button type="button" key={label} aria-pressed={picked?.label === label}
          onClick={() => onChoose(recallChoice.id, label)}>{label}{picked?.label === label && <Check />}</button>)}
        {picked && <div className="chaisang-answer" aria-live="polite">
          <p><strong>情境推想</strong>　{picked.reason}</p>
        </div>}
      </section>
    </Beat>
  </>;
}

function Perils() {
  return <>
    <ol className="chaisang-perils">{perils.map(({ text, source }) => <li key={source}>{text}</li>)}</ol>
    <p>他请你拨给精兵三万，进驻夏口。</p>
    <details>
      <summary>周瑜的话 · 原文<ChevronDown /></summary>
      {perils.map(({ source }) => <Source key={source} id={source} />)}<Source id="request" />
    </details>
  </>;
}

function Return({ beat, answers, order }: Pick<FilmProps, "beat" | "answers" | "order">) {
  const freeze = <div className="chaisang-freeze">
    <p><b>主战的人</b>还没说清，曹军究竟有多少。</p>
    <p><b>主迎的人</b>也没有回答，归顺以后，你会被安置在哪里。</p>
  </div>;
  if (!waitedForZhou(answers)) return <Beat at={0} beat={beat}>
    <p>你回到堂上。周瑜还在鄱阳，他会怎么说，你不知道。</p>
    <p>说过曹军有弱处的，只有诸葛亮。他是刘备派来的人。</p>
    {freeze}{order}
  </Beat>;
  return <>
    <Beat at={0} beat={beat}>
      <p>你派人去鄱阳追召周瑜。他几天能到，史书没有写。</p>
      <p>你在等，曹军也在往下游来。走到了哪里，你不知道。</p>
      <p>劝你迎曹的那些话，还没有人当众驳倒。</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <p>周瑜回来了。他当众反对迎曹，说曹操此来，犯了用兵的四样忌讳。</p>
      <Perils />
    </Beat>
    <Beat at={2} beat={beat}>{freeze}{order}</Beat>
  </>;
}

const nextLabels = ["召群臣议事", "起身更衣", "回到堂上"];
const beatLabels = [[], ["听众人怎么说", "看看谁没有开口", "想想不在座的人"], ["听他说完"], ["周瑜到了", "由你下令"]];

export function ChaisangFilm(film: FilmProps) {
  const { shot, beat, answers } = film;
  const waited = waitedForZhou(answers);
  return <CouncilFilm film={film} dateline="约 208 年秋冬之交 · 柴桑议战" shots={shots} final={lastBeat(shot, waited)}
    nextLabels={nextLabels} beatLabels={beatLabels} ready={shot !== 2 || recallMemory(answers) !== null}
    dossier={<File stage={knowledgeAt(shot, beat, waited)} />}>
    {shot === 0 && <Letter {...film} />}
    {shot === 1 && <Council beat={beat} />}
    {shot === 2 && <Eaves {...film} />}
    {shot === 3 && <Return {...film} />}
  </CouncilFilm>;
}

const counts = [
  { label: "曹操信中", text: "80 万", width: 100 },
  { label: "周瑜估算", text: "22 万至 24 万", width: 29 },
  { label: "孙权选出", text: "3 万", width: 3.75 },
];

export function ChaisangReview({ answers, onReplay, onEngage }: {
  answers: Answers; onReplay: (shot: number) => void; onEngage: () => void;
}) {
  const recalled = recallMemory(answers);
  const waited = waitedForZhou(answers);
  return <section className="chaisang-review" aria-label="柴桑议战复盘" onClickCapture={onEngage}>
    {!heardZhou(answers) && <>
      <h3>下令以前，你没有听到的话</h3>
      <p>史书里，鲁肃劝孙权追召周瑜。周瑜从鄱阳赶回来，说曹操犯了用兵的四样忌讳。</p>
      <Perils />
    </>}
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
    <section className="journey-question">
      <h3>换一种选法，你会下同一道令吗？</h3>
      <p>{recalled ? `檐下你选了「${recalled.label}」。` : "檐下那一问，你没有选。"}史书里，周瑜被召了回来。</p>
      <Source id="recall" />
      <button type="button" onClick={() => onReplay(2)}>回到檐下{waited ? "，试试不等周瑜" : "，试试等周瑜回来"}<ArrowRight /></button>
    </section>
    <File stage={REVEALED} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(0)}><RotateCcw />回看四个镜头</button>
  </section>;
}
