import { ArrowRight, Check, ChevronDown, RotateCcw } from "lucide-react";
import { fireSources, type FireSource } from "./fireSources";
import { REVEALED, bankContrast, banks, cases, entriesFor, judged, judgments, lastBeat, northVoices, people, probed, probes, southVoices, ties, unasked, type Bank, type Person, type Probe } from "./fire";
import { letterSeats } from "./redCliffsStory";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices as Cards, type FilmProps } from "./CouncilFilm";
import "./fire.css";

type Answers = Record<string, string>;
type BankFilm = FilmProps & { bank: Bank; memory: string | null };

function Source({ id }: { id: FireSource }) {
  return <Cited of={fireSources[id]} />;
}

function File({ bank, stage, answers }: { bank: Bank; stage: number; answers: Answers }) {
  return <Dossier<Person, FireSource> key={bank} stage={stage} entries={tab => entriesFor(bank, tab, stage, probed(bank, answers))}
    people={people[bank] as Record<Person, typeof people.south.瑜>} ties={ties[bank]} self={banks[bank].self} sources={fireSources} />;
}

const ships = Array.from({ length: 11 }, (_, i) => 62 + i * 24);

/** The two banks, drawn without scale. The map is too coarse to show them. */
function River({ scene }: { scene: "facing" | "letter" | "fire" }) {
  const label = {
    facing: "两军隔江相对。曹军的船沿北岸排开，周瑜的船在南岸。",
    letter: "一封信从南岸送往北岸。",
    fire: "十艘船从南岸驶向北岸，在离曹军二里多处一齐点火。东南风吹向北岸。",
  }[scene];
  return <figure className="fire-river" data-scene={scene}>
    <svg viewBox="0 0 360 176" role="img" aria-label={label}>
      <rect width="360" height="176" className="fire-water" />
      <path className="fire-bank" d="M0 0H360V34Q300 42 236 36T112 38T0 32Z" />
      <path className="fire-bank" d="M0 176H360V146Q290 138 214 145T84 142T0 148Z" />
      {[112, 152, 224, 264].map(x => <path key={x} className="fire-camp" d={`M${x} 26l9 -14l9 14z`} />)}
      <text x="10" y="21">北岸 · 曹军</text>
      <text x="10" y="167">南岸 · 周瑜</text>
      <g className="fire-north">{ships.map(x => <path key={x} d={`M${x} 46h22l-4 7h-14z`} />)}</g>
      <g className="fire-south">{[150, 178, 206, 234].map(x => <path key={x} d={`M${x} 128h20l-4 7h-12z`} />)}</g>
      {scene === "letter" && <g className="fire-letter"><path d="M196 124V62" /><path d="M188 88h16v11h-16z" /><path d="M188 88l8 6l8 -6" /></g>}
      {scene === "fire" && <>
        <g className="fire-boats">{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${112 + i * 17} ${i % 2 ? 84 : 78}l5 -10l5 10z`} />)}</g>
        <g className="fire-flames">{ships.map((x, i) => <path key={x} d={`M${x + 4} 46q-3 -9 5 -${15 + i % 3 * 4}q0 7 6 9q4 5 -1 ${10 + i % 3 * 4 - 4}z`} />)}</g>
        <g className="fire-wind"><path d="M338 134L306 102" /><path d="M306 113v-11h11" /><text x="290" y="160">东南风</text></g>
      </>}
    </svg>
    <figcaption>江面示意，不按比例{scene === "fire" && "。十艘船、东南风和二里，依据《江表传》"}</figcaption>
  </figure>;
}

function Points({ items }: { items: string[] }) {
  return <ol className="chaisang-perils">{items.map(text => <li key={text}>{text}</li>)}</ol>;
}

function Case({ of }: { of: Probe }) {
  const { points, note, sources } = cases[of];
  return <>
    <Points items={points} />
    <details>
      <summary>原文<ChevronDown /></summary>
      {sources.map(id => <Source key={id} id={id} />)}
    </details>
    <p className="chaisang-note">{note}</p>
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

function Judge({ bank, answers, onChoose }: Pick<BankFilm, "bank" | "answers" | "onChoose">) {
  return <Choice choice={judgments[bank]} picked={judged(bank, answers)?.label} onChoose={onChoose} />;
}

function Facing({ arrived, onSkipPan, onReplayPan, memory }: BankFilm) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "你领兵离开柴桑，逆江西上。", "刘备在樊口等到了你的船，与你合兵。", "两军在赤壁一带，遇上了曹操。",
  ]} />;
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    <p>这一幕，你是周瑜。头一仗，曹军没有占到便宜。他们退到江北，你停在南岸。</p>
    <River scene="facing" />
    <figure className="chaisang-letter">
      <blockquote>{fireSources.request.excerpt}</blockquote>
      <figcaption>周瑜对孙权说 · <a href={fireSources.request.url} target="_blank" rel="noreferrer">{fireSources.request.work}</a></figcaption>
    </figure>
    <p>出兵以前，你向孙权保证击破曹军。如今对岸的兵马还在，人数也比你多得多。</p>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Plan({ beat }: BankFilm) {
  return <>
    <p className="chaisang-note">《周瑜传》把献计、备船、送信接连写下，没有写你们怎样商量。分成几步来说，是编排。</p>
    <Beat at={0} beat={beat}>
      <p>部将黄盖来见你。</p>
      <blockquote className="chaisang-speech">今寇众我寡，难与持久。</blockquote>
      <Cards at={0} voices={southVoices} sources={fireSources} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>他看见对岸的船首尾相接。</p>
      <blockquote className="chaisang-speech">可烧而走也。</blockquote>
      <p>要烧船，先得靠近。他打算写信给曹操，假称投降。几十艘战船装满柴草，灌上油，外面用帷幕裹住，插上牙旗。</p>
      <details>
        <summary>火攻之计 · 原文<ChevronDown /></summary>
        <Source id="few" /><Source id="load" />
      </details>
    </Beat>
    <Beat at={2} beat={beat}>
      <p>军中还有两个人，你不能不想到。</p>
      <Cards at={2} voices={southVoices} sources={fireSources} />
      <p className="chaisang-hush">史书没有写谁反对，也没有写谁赞成。</p>
    </Beat>
  </>;
}

function Read({ beat }: BankFilm) {
  return <>
    <p className="chaisang-note">下面的读法是情境推想。《江表传》收录了信，没有写你读信时想了什么。</p>
    <Beat at={0} beat={beat}>
      <p>信的开头，他先说自己，再说大势。</p>
      <Cards at={0} voices={northVoices} sources={fireSources} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>接着说江东的人心，最后才说他打算怎么做。</p>
      <Cards at={1} voices={northVoices} sources={fireSources} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>信读完了。</p>
      <p className="chaisang-hush">他没有说哪一天来，也没有说会带多少船。</p>
    </Beat>
  </>;
}

function Weigh({ bank, beat, answers, replay, onChoose }: BankFilm) {
  const probe = probed(bank, answers);
  const picked = judged(bank, answers);
  return <>
    <Beat at={0} beat={beat}>
      {bank === "south" ? <>
        <p>黄盖的计说得通，可有三件事你没有把握。</p>
        <Points items={["曹操读了信，会不会让船靠近。", "交战那天，风往哪边吹。", "就这样对峙下去，哪一边先撑不住。"]} />
      </> : <>
        <p>送信的人还在等你答复。</p>
        <p>来投奔你的人很多。有的真心归附，立了大功。也有的让你吃过大亏。</p>
      </>}
    </Beat>
    <Beat at={1} beat={beat}>
      <section className="journey-question">
        {/* Switching back and forth would read both for free. A replay may choose again. */}
        <Choice choice={probes[bank]} picked={answers[probes[bank].id]} locked={probe !== null && !replay} onChoose={onChoose} />
        <small>{replay ? "第一次下令前只能选一件。现在是回看，可以换一件再试。" : "下令前只能选一件，选定就不能换。另一件，揭晓后再告诉你。"}</small>
      </section>
      {probe && <div className="chaisang-answer" aria-live="polite"><Case of={probe} /></div>}
      {probe && <section className="journey-question">
        <Judge bank={bank} answers={answers} onChoose={onChoose} />
        {picked && <div className="chaisang-answer" aria-live="polite">
          <p><strong>情境推想</strong>　{picked.reason}</p>
        </div>}
      </section>}
    </Beat>
  </>;
}

const freeze = {
  south: [
    ["用计", "船要靠近才能放火，降书正好给了靠近的理由。可信一送出去，黄盖的性命就押在曹操的反应上了。"],
    ["等待", "守在南岸，不必现在就冒险。可你只有三万人，拖得越久，变数越多。"],
  ],
  north: [
    ["答应", "敌军的前锋倒戈，胜过硬攻一场。可到了那天，你得放他的船过来。"],
    ["设限", "先隔开船和人，真假可以慢慢查。可真心来降的人，也许就此错过了机会。"],
  ],
};

function Decide({ bank, beat, answers, order, onChoose, onShot }: BankFilm) {
  const picked = judged(bank, answers);
  const probe = probed(bank, answers);
  const at = lastBeat(bank, 3);
  return <>
    <Beat at={0} beat={beat}>
      {bank === "south" ? <p>船可以备，信也可以写。黄盖等你一句话。</p> : <>
        <p>你把送信的人单独叫来，悄悄问话。</p>
        <p className="chaisang-note">《江表传》只写你「密问之」。问了什么，来人怎样回答，都没有记下来。</p>
      </>}
    </Beat>
    <Beat at={at} beat={beat}>
      {/* The shot tabs lead straight here. Without a judgment, the review would have nothing to set side by side. */}
      {picked ? <>
        <div className="chaisang-freeze">
          {freeze[bank].map(([name, text]) => <p key={name}><b>{name}</b>　{text}</p>)}
          <p><b>你的判断</b>　{picked.weighs}</p>
          {probe && <p><b>{bank === "south" ? "你查到的" : "你想起的"}</b>　{cases[probe].weighs}</p>}
          <p className="chaisang-note">以上利弊是情境推想。</p>
        </div>
        {order}
      </> : <>
        <section className="journey-question">
          <p>下令以前，先答一问。</p>
          <Judge bank={bank} answers={answers} onChoose={onChoose} />
        </section>
        <button type="button" className="chaisang-quiet" onClick={() => onShot(2)}>先去「{banks[bank].shots[2].name}」查问一件事<ArrowRight /></button>
      </>}
    </Beat>
  </>;
}

function Letter({ arrived, onSkipPan, onReplayPan, memory, answers }: BankFilm) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "你的船队离开江陵，顺江东下。", "在赤壁一带遇上了周瑜。头一仗，你的前军失利。", "你把队伍收到北岸。南岸来了一个送信的人。",
  ]} />;
  const crossed = letterSeats[0].options.some(({ label }) => label === answers[letterSeats[0].id]);
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    {crossed && <p className="chaisang-note">你已看过南岸的献计，知道这封信的来历。曹操不知道。请只凭他手里的东西来判断。南岸的选择不会改写这封信。</p>}
    <River scene="letter" />
    <figure className="chaisang-letter fire-longletter">
      <blockquote>{fireSources.letter.excerpt}</blockquote>
      <figcaption>黄盖致曹操书 · <a href={fireSources.letter.url} target="_blank" rel="noreferrer">{fireSources.letter.work}</a>{fireSources.letter.layer}</figcaption>
    </figure>
    <p>这一幕，你是曹操。写信来的，是周瑜的部将黄盖。他说江东挡不住你，打下去只是周瑜、鲁肃的主意。到交锋那天，他会做前锋，见机投效。</p>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

const pace = {
  south: {
    next: ["听听有什么办法", "掂量这条计", "由你下令"],
    beats: [[], ["他想怎么打", "想想军中的人"], ["下令前，再查一件事"], []],
  },
  north: {
    next: ["把信再读一遍", "信，还是不信", "由你答复"],
    beats: [[], ["往下读", "读完"], ["答复前，再想一想"], ["由你答复"]],
  },
};

export function FireFilm(film: BankFilm) {
  const { bank, shot, answers } = film;
  const { dateline, shots } = banks[bank];
  const Shot = [bank === "south" ? Facing : Letter, bank === "south" ? Plan : Read, Weigh, Decide][shot];
  return <CouncilFilm film={film} dateline={dateline} shots={shots} final={lastBeat(bank, shot)}
    nextLabels={pace[bank].next} beatLabels={pace[bank].beats}
    ready={shot !== 2 || Boolean(probed(bank, answers) && judged(bank, answers))}
    dossier={<File bank={bank} stage={shot} answers={answers} />}>
    <Shot {...film} />
  </CouncilFilm>;
}

/** Only once both banks have given their orders. It must not tell how the siege of Jiangling ends. */
export function FireReview({ answers, bank, onReplay, onEngage }: {
  answers: Answers; bank: Bank; onReplay: (bank: Bank, shot: number) => void; onEngage: () => void;
}) {
  const contrast = bankContrast(answers, letterSeats[1]);
  return <section className="chaisang-review" aria-label="赤壁交锋复盘" onClickCapture={onEngage}>
    {contrast && <section className="chaisang-recall" aria-label="你在两岸的判断和做法">
      <h3>你在两岸的判断和做法</h3>
      {contrast.south && <p>{contrast.south}</p>}
      {contrast.north && <p>{contrast.north}</p>}
      {contrast.turn && <p>{contrast.turn}</p>}
    </section>}
    <h3>曹操信了吗？</h3>
    <p>他担心有诈，也许诺了重赏。心里究竟信了几分，《江表传》没有交代，也没有写他下令戒备。</p>
    <Source id="reply" />
    <h3>交战那天</h3>
    <River scene="fire" />
    <ol className="chaisang-perils">
      <li>黄盖取十艘轻快的船，装上干荻枯柴，浇了鱼油，用红幔盖住，插上旗帜。</li>
      <li>那天东南风正急。十艘船走在最前面，到江心升起了帆。</li>
      <li>士兵齐声大喊「降焉」。曹军将士都走出营来，站着看。</li>
      <li>离曹军还有二里多，各船同时点火。大火烧了北岸的船，又烧到岸上的营寨。</li>
    </ol>
    <details>
      <summary>两种记载 · 十艘还是几十艘<ChevronDown /></summary>
      <p>上面的细节出自《江表传》。《周瑜传》正文写的是几十艘，只说当时风很猛，没有说风向。</p>
      <Source id="load" /><Source id="gazing" /><Source id="ten" />
    </details>
    <h3>下令以前，你没有查问的事</h3>
    {(["south", "north"] as const).flatMap(id => unasked(id, answers).map(probe => <details key={probe}>
      <summary>{id === "south" ? "南岸" : "北岸"} · {cases[probe].title}<ChevronDown /></summary>
      <Points items={cases[probe].points} />
      <p>{cases[probe].note}</p>
      {cases[probe].sources.map(source => <Source key={source} id={source} />)}
    </details>))}
    <h3>船是谁烧的？</h3>
    <p>《周瑜传》归功于黄盖。曹操后来写信给孙权，说是自己因为疾病烧船退兵，让周瑜白得了名声。</p>
    <details>
      <summary>各书的说法<ChevronDown /></summary>
      <Source id="excuse" />
      <p>《武帝纪》正文只写与刘备交战不利、军中大疫，没有提火攻，也没有提周瑜。</p>
      <Source id="retreat" />
      <p>裴注引《山阳公载记》说，烧船的是刘备。</p>
      <Source id="shipsByLiu" />
      <p>《吴主传》说，曹操自己烧掉了剩下的船。</p>
      <Source id="remaining" />
      <p>《郭嘉传》也记曹操烧船，地点却在巴丘，起因是疾疫。</p>
      <Source id="baqiu" />
      <p>裴松之把战败归于疾疫和南风。</p>
      <Source id="southWind" />
    </details>
    <details>
      <summary>黄盖后来怎样<ChevronDown /></summary>
      <p>他中箭落水。吴军把他捞上来，却没有认出他，放在厕所的床上。他勉强喊了一声韩当，韩当听出他的声音，才把他救活。</p>
      <Source id="rescued" />
    </details>
    <details>
      <summary>曹操怎样说这场火<ChevronDown /></summary>
      <p>《山阳公载记》说，曹操从华容道步行撤走，脱身以后很高兴，说刘备和自己是一类人，只是计谋来得晚了些。</p>
      <Source id="shipsByLiu" /><Source id="peer" />
    </details>
    <details>
      <summary>苦肉计、连环计、借东风呢？<ChevronDown /></summary>
      <p>这三件事是小说《三国演义》里的情节，《三国志》和裴注都没有记载。史料里能找到的，是一封降书、首尾相接的船和当天的风。</p>
      <p>《资治通鉴》说曹军把船舰连在一起，没有写是谁出的主意。</p>
      <Source id="linked" />
    </details>
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {(["south", "north"] as const).map(id => <button type="button" key={id} onClick={() => onReplay(id, 2)}>
        回到{id === "south" ? "南岸" : "北岸"}，再坐一次{banks[id].seat}的位子<ArrowRight />
      </button>)}
    </section>
    <File bank={bank} stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(bank, 0)}><RotateCcw />回看{banks[bank].seat}的四个镜头</button>
  </section>;
}
