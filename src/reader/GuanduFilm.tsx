import { ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import type { Figure, Sources } from "./council";
import { filmSources, type FilmSource } from "./guanduFilmSources";
import { REVEALED, entriesFor, filmIds, films, people, recallOf, ties, voices, weighingOf, type Film, type Person } from "./guanduFilms";
import { commanders } from "./guandu";
import { foreseen, probed, type Answers } from "./weighing";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices, type FilmProps } from "./CouncilFilm";
import { LeftAside, Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";
import "./fire.css";

type StageProps = FilmProps & { id: Film; memory: string | null };
const sources: Sources<FilmSource> = filmSources;

function Source({ id }: { id: FilmSource }) {
  return <Cited of={sources[id]} />;
}

function File({ film, stage, notes }: { film: Film; stage: number; notes: Answers }) {
  return <Dossier<Person, FilmSource> key={film} stage={stage} entries={tab => entriesFor(film, tab, stage, notes)}
    people={people[film] as Record<Person, Figure>} ties={ties[film]} self={films[film].self} sources={sources} />;
}

function Letter({ id, from }: { id: FilmSource; from: string }) {
  const { excerpt, url, work, layer } = sources[id];
  return <figure className="chaisang-letter fire-longletter">
    <blockquote>{excerpt}</blockquote>
    <figcaption>{from} · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer !== "正文" && layer}</figcaption>
  </figure>;
}

const captions: Record<Film, string[]> = {
  march: ["建安五年正月，你在官渡防备袁绍。", "派去徐州的刘岱和王忠，没能打赢刘备。", "刘备对他们说了一句话。"],
  rear: ["建安五年正月，曹操离开官渡，往东去了。", "他要去打徐州的刘备。", "田丰赶来见你。"],
  relief: ["二月，颜良他们渡过黄河，围住了白马。", "袁绍的大军到了黎阳。", "到四月，白马还在等你去救。"],
  crossing: ["白马的围解了，颜良死在阵前。", "曹操带着白马的百姓，沿黄河往西走。", "你的大军，还在北岸。"],
  slope: ["你从白马往西撤，军需还在路上。", "袁绍的大军渡过黄河，追了上来。", "你在南阪下扎营，派人登上高处瞭望。"],
};

function Opening({ id, arrived, memory, onSkipPan, onReplayPan }: StageProps) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={captions[id]} />;
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    <Dispatch id={id} />
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Dispatch({ id }: { id: Film }) {
  switch (id) {
    case "march": return <>
      <p>这一席，你是曹操。去年你派刘备去徐州截击袁术，他却杀了徐州刺史车胄，在沛县举兵反你。</p>
      <Letter id="dare" from="刘备对刘岱等人说" />
      <p>他说，像你们这样的，来一百个也奈何不了我。曹公亲自来，那就难说了。</p>
      <Quotes title="举兵和密谋 · 原文" ids={["revolt", "plot"]} sources={sources}>
        <p>这个正月，董承等人的密谋也泄露了，参与的人都被处死。刘备去徐州以前，和他们是同谋。</p>
      </Quotes>
    </>;
    case "rear": return <>
      <p>这一席，你是袁绍。你选出精兵，正准备南下攻打许都，曹操自己先动了。</p>
      <Letter id="strike" from="田丰对袁绍说" />
      <p>他说，曹操和刘备打起来，一时分不出胜负。你带全军去攻他的后方，一去就能成功。</p>
      <Quotes title="东征 · 原文" ids={["xu"]} sources={sources} />
    </>;
    case "relief": return <>
      <p>这一幕，你是曹操。袁绍出兵以前，已经把檄文发到了各州郡。</p>
      <Letter id="edict" from="袁绍的檄文" />
      <p>檄文说，他有百万长戟、上千队胡骑，还有天下的勇士和强弓。</p>
      <p>现在，白马城里只有刘延。围城的是颜良、郭图和淳于琼。</p>
      <Quotes title="白马被围 · 原文" ids={["besieged"]} sources={sources}>
        <p>檄文是用来壮声势的，兵数不能当真。《三国志》别处说他选出十万精兵、一万匹战马。</p>
      </Quotes>
    </>;
    case "crossing": return <>
      <p>这一幕，你是袁绍。曹军在延津装作要渡河，你分兵往西去挡。他们却掉头赶到白马，杀了颜良。</p>
      <Letter id="yanliang" from="关羽斩颜良" />
      <p>关羽望见颜良的车盖，策马冲进万人之中，斩下他的首级，又冲了出来。你的将领没有一个挡得住。</p>
      <Quotes title="分兵和西撤 · 原文" ids={["turn", "west"]} sources={sources} />
    </>;
    case "slope": return <>
      <p>这一席，你是曹操。瞭望的人不断报来消息。</p>
      <Letter id="lookout" from="南阪下的瞭望" />
      <p>他先说，大约五六百骑。过了一会儿又说，骑兵多了一些，步兵多得数不清。</p>
      <Quotes title="袁军渡河 · 原文" ids={["met"]} sources={sources} />
    </>;
  }
}

/** What happens between the voices. The cards themselves come from the data. */
const councilLines: Record<Film, [string, string?][]> = {
  march: [
    ["你想亲自去打刘备。诸将都不赞成。"],
    ["郭嘉却劝你去。"],
    ["当初刘备要走，也有人劝过你。", "放走他的，是你自己。"],
  ],
  rear: [
    ["要不要快打，你的帐下早就吵过一回。审配和郭图说，该打。"],
    ["沮授和田丰说，该等。"],
    ["可是现在，田丰换了说法。", "催你快的，正是劝你慢的那个人。"],
  ],
  relief: [
    ["荀攸在地图上指的不是白马，是它西边的延津。"],
    ["兵少这件事，程昱另有看法。"],
    ["还有一条路，离白马最近。", "城里的人，已经等了两个月。"],
  ],
  crossing: [
    ["大军要过河了，沮授来劝你。"],
    ["他的话，帐下有人早就听不惯。"],
    ["营里还有一个人，你得想一想。", "杀了颜良的，是刘备的旧部。"],
  ],
  slope: [
    ["骑兵越来越近，身边的将领沉不住气了。"],
    ["只有荀攸不想走。", "白马的军需，还在大路上。"],
  ],
};

function CouncilShot({ id, beat }: StageProps) {
  return councilLines[id].map(([line, hush], at) => <Beat key={line} at={at} beat={beat}>
    <p>{line}</p>
    <Voices at={at} voices={voices[id]} sources={sources} />
    {hush && <p className="chaisang-hush">{hush}</p>}
  </Beat>);
}

const doubts: Record<Film, { lead: string; points: string[]; note: string }> = {
  march: {
    lead: "东边和北面，你只能先顾一头。",
    points: ["你走以后，袁绍要多久才会知道，又要多久才会动。", "刘备会同你硬拼，还是拖着你。", "你若不去，徐州还会有多少人跟着他。"],
    note: "这三个疑问是情境推想。",
  },
  rear: {
    lead: "你的儿子病了。田丰还在等你的回答。",
    points: ["曹操这一去，要几天才能回来。", "大军过了黄河，粮草跟不跟得上。", "孩子病着，你走不走得开。"],
    note: "儿子患病见于《袁绍传》，没有写是哪一个，也没有写病情。其余是情境推想。",
  },
  relief: {
    lead: "荀攸的办法，要靠袁绍配合才行。",
    points: ["他要相信，你真的打算渡河。", "他派去西边的人，要多到让白马空出来。", "颜良要到最后一刻，才知道你来了。"],
    note: "这三个条件是情境推想。",
  },
  crossing: {
    lead: "追，还是等，都要先想好退路。",
    points: ["全军过了河，打败了怎么回来。", "只派一支兵过去，会不会又像颜良那样折在对岸。", "曹操刚骗过你一次，这一次他是真的在撤吗？"],
    note: "这三个疑问是情境推想。第一个，沮授当面说过。",
  },
  slope: {
    lead: "车队上装着从白马撤出来的军需。",
    points: ["退回营垒，车队就落到追兵手里。", "留在这里，你的人太少。", "追兵先看见的，会是你，还是车队？"],
    note: "这三个疑问是情境推想。",
  },
};

function WeighShot({ id, beat, ...film }: StageProps) {
  const { lead, points, note } = doubts[id];
  return <>
    <Beat at={0} beat={beat}>
      <p>{lead}</p>
      <Points items={points} />
      <p className="chaisang-note">{note}</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighQuestions weighing={weighingOf(id)} sources={sources} {...film} />
    </Beat>
  </>;
}

const freeze: Record<Film, { lead: string; sides: string[][] }> = {
  march: {
    lead: "诸将还等着你的决定。",
    sides: [
      ["东征", "刘备刚起兵，现在打最省力。可你带走精兵，官渡和延津就要靠留守的人撑着。"],
      ["留守", "正面守得稳，袁绍找不到空隙。可刘备会越来越强，还可能和袁绍前后夹攻。"],
    ],
  },
  rear: {
    lead: "田丰还站在帐中。",
    sides: [
      ["出兵", "曹操不在，后方正空。可仓里没有存粮，徐州那边若很快打完，你就要在河对岸碰上他。"],
      ["等一等", "看清了徐州的形势再动，走得更稳。可机会不等人，曹操一回来，这个空隙就没有了。"],
    ],
  },
  relief: {
    lead: "白马还在等你的消息。",
    sides: [
      ["直赴白马", "路近，早到一天是一天。可袁军没有分开，你要用少数人硬碰颜良。"],
      ["先去延津", "袁绍若往西去，颜良就落了单。可他若看穿了，白马又白白多等了几天。"],
    ],
  },
  crossing: {
    lead: "沮授还在等你的回答。",
    sides: [
      ["留在延津", "打败了还有退路。可先过河的人少，曹操也许会先吃掉他们。"],
      ["全军渡河", "人多，追得上就能一战压住他。可河在背后，败了就很难收拾。"],
    ],
  },
  slope: {
    lead: "追兵已经看得见了。",
    sides: [
      ["回营", "关上营门，人就保住了。可路上的军需和白马百姓，都要丢给袁军。"],
      ["留下", "拿车队引开他们，也许能赢一仗。可他们若不上当，你就要拿少数骑兵硬拼。"],
    ],
  },
};
const staged: Partial<Record<Film, string>> = {
  crossing: "沮授劝阻见于裴注引《献帝传》。渡口的场面是编排。",
};

function Decide({ id, answers, order, onChoose, onShot }: StageProps) {
  const { lead, sides } = freeze[id];
  return <>
    <p>{lead}</p>
    <WeighedOrder weighing={weighingOf(id)} freeze={sides} answers={answers} order={order} onChoose={onChoose} onShot={onShot} />
    {staged[id] && <p className="chaisang-note">{staged[id]}</p>}
  </>;
}

const pace: Record<Film, { next: string[]; beats: string[][] }> = {
  march: {
    next: ["听听众人的意见", "掂量两头", "由你下令"],
    beats: [[], ["再听郭嘉", "想起去年的事"], ["下令前，再查一件事"], []],
  },
  rear: {
    next: ["想起从前的争论", "掂量时机", "由你下令"],
    beats: [[], ["听沮授和田丰", "再听田丰"], ["下令前，再查一件事"], []],
  },
  relief: {
    next: ["问问谋士", "掂量这个假动作", "由你下令"],
    beats: [[], ["程昱怎么看", "还有一条路"], ["下令前，再查一件事"], []],
  },
  crossing: {
    next: ["来到渡口", "掂量退路", "由你下令"],
    beats: [[], ["别人怎么说他", "再想想刘备"], ["下令前，再查一件事"], []],
  },
  slope: {
    next: ["听听诸将", "看看车队", "由你下令"],
    beats: [[], ["再听荀攸"], ["下令前，再想一件事"], []],
  },
};
const scenes = [Opening, CouncilShot, WeighShot, Decide];

export function GuanduFilm(film: StageProps) {
  const { id, shot, answers } = film;
  const { probe, forecast } = weighingOf(id);
  const { dateline, shots, beats } = films[id];
  const Shot = scenes[shot];
  return <CouncilFilm film={film} dateline={dateline} shots={shots} final={beats[shot]}
    nextLabels={pace[id].next} beatLabels={pace[id].beats}
    ready={shot !== 2 || Boolean(probed(probe, answers) && foreseen(forecast, answers))}
    dossier={<File film={id} stage={shot} notes={answers} />}>
    <Shot {...film} />
  </CouncilFilm>;
}

const aftermath = [
  <>
    <h3>袁绍真的没有动吗？</h3>
    <p>田丰听到袁绍推辞，举起手杖敲着地说，遇上这样难得的机会，却因为小孩子生病错过了，可惜啊！《后汉书》说，袁绍听了很生气，从此疏远了他。</p>
    <Source id="cane" /><Source id="angry" />
    <p>《武帝纪》写，曹操回到官渡，袁绍始终没有出兵。《于禁传》却写，袁绍趁曹操东征，攻打过延津，于禁守住了。两处说法对不上，也许是一次没有成功的试探。这是推想。</p>
    <Source id="still" /><Source id="held" />
    <h3>刘备为什么败得这样快？</h3>
    <p>《魏书》说，刘备以为曹操脱不开身，听说他来了还不信，亲自带几十骑出去看。一望见曹操的旗号，他就丢下众人走了。《魏书》是魏国官修的史书，写刘备的狼狈，读时要留意。</p>
    <Source id="fled" />
    <p>曹操收编了他的部众，俘虏了他的妻子儿女，又擒住关羽，一起带了回来。</p>
    <Source id="captured" />
    <h3>东征是谁的主意？</h3>
    <p>《武帝纪》写，曹操自己说，刘备是人中豪杰，现在不打，必成后患。袁绍志向虽大，看事情却迟，一定不会动。郭嘉也劝他去。</p>
    <Source id="hero" /><Source id="slow" />
    <p>《傅子》却说，曹操先有犹豫，问了郭嘉才决定。裴松之看出了这处不同，把它记了下来。</p>
    <Source id="credit" />
  </>,
  <>
    <h3>颜良什么时候才发觉？</h3>
    <p>曹军赶到离白马只剩十几里的地方，颜良才大吃一惊，出来迎战。曹操让张辽和关羽先上，斩了颜良。</p>
    <Source id="vanguard" />
    <h3>程昱说中了吗？</h3>
    <p>袁绍听说鄄城兵少，果然没有去。七百人守住了一座城。</p>
    <Source id="passed" />
    <details>
      <summary>关羽和于禁，后来的事<ChevronDown /></summary>
      <p>关羽立了功，把曹操的赏赐全部封好，留下一封告辞的信，到袁绍军中找刘备去了。左右想追，曹操说，各为其主，不用追。</p>
      <Source id="left" />
      <p>《于禁传》还写，他和乐进领兵袭击袁绍的别营，从延津西南沿河一直打到汲县和获嘉，烧了三十多处营垒。这件事和白马解围谁先谁后，没有写清楚。</p>
      <Source id="burned" />
    </details>
  </>,
  <>
    <h3>沮授为什么不走了？</h3>
    <p>大军渡河，沮授在岸边叹息，主上志得意满，部下只想立功，悠悠黄河，我还回得来吗？他称病请辞。袁绍恨他，把他手下剩的兵也交给了郭图。</p>
    <Source id="sigh" /><Source id="resigned" />
    <p>出兵以前，他就对弟弟说过，打败公孙瓒以后，军队其实已经疲惫，这一仗会输。</p>
    <Source id="foresaw" />
    <h3>你下令以前，没有告诉你的事</h3>
    <p>瞭望的人第二次来报，曹操说，不用再报了。他让骑兵解下马鞍，放开战马。为了不提前说出他的打算，这件事放到了现在。</p>
    <Source id="enough" /><Source id="unsaddle" />
    <p>文丑和刘备带着五六千骑，前后赶到。诸将说，可以上马了。曹操说，还不行。又过了一会儿，骑兵更多了，有人散开奔向车队。曹操说，可以了。不到六百骑一起冲出去，斩了文丑。</p>
    <Source id="pursuers" /><Source id="notYet" /><Source id="wagons" /><Source id="charge" />
    <h3>是早有安排，还是碰巧遇上？</h3>
    <p>《武帝纪》的写法，像是曹操一早布好了局。《荀攸传》却说，曹操是突然碰上追兵，诸将都害怕。荀攸说出诱敌的想法，曹操看着他笑了。</p>
    <Source id="met" /><Source id="smile" />
    <p>颜良和文丑都是河北名将，两仗都没了，袁军大为震动。</p>
    <Source id="shaken" />
  </>,
];

/** Shown once every seat of the act has ordered. Estimates stand beside the record, without a score. */
export function FilmReview({ index, notes, onReplay, onEngage }: {
  index: number; notes: Answers; onReplay: (film: Film, shot: number) => void; onEngage: () => void;
}) {
  const seats = filmIds.filter(id => films[id].index === index);
  const recalls = seats.map(id => ({ id, recall: recallOf(id, notes) })).filter(({ recall }) => recall);
  const name = (id: Film) => commanders[films[id].side];
  return <section className="chaisang-review" aria-label="本幕复盘" onClickCapture={onEngage}>
    {recalls.length > 0 && <section className="chaisang-recall" aria-label="你的估计">
      {recalls.map(({ id, recall }) => <div key={id}>
        <p><b>在{name(id)}的位子上</b>　{recall!.thought}</p>
        <p><b>史书里</b>　{recall!.record}</p>
      </div>)}
    </section>}
    {aftermath[index]}
    <h3>下令以前，你没有查问的事</h3>
    {seats.map(id => <LeftAside key={id} weighing={weighingOf(id)} sources={sources} answers={notes}
      prefix={seats.length > 1 ? name(id) + " · " : ""} />)}
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {seats.map(id => <button type="button" key={id} onClick={() => onReplay(id, 2)}>
        再坐一次{name(id)}的位子<ArrowRight />
      </button>)}
    </section>
    {seats.map(id => <button type="button" className="chaisang-quiet" key={id} onClick={() => onReplay(id, 0)}>
      <RotateCcw />回看{name(id)}的四个镜头
    </button>)}
  </section>;
}
