import { ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import type { Sources } from "./council";
import { retreatSources, type RetreatSource } from "./retreatSources";
import { REVEALED, cityVoices, entriesFor, envoyRecall, lastBeat, luCase, people, pursuitRecall, retreats, stragglers, ties, weighings, type Matter, type Person, type Retreat } from "./retreat";
import { foreseen, probed, type Answers, type Weighing } from "./weighing";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices, type FilmProps } from "./CouncilFilm";
import { LeftAside, Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";

type RetreatFilmProps = FilmProps & { act: Retreat; memory: string | null };
const sources: Sources<RetreatSource> = retreatSources;
// Each act keeps its own pair of matters. The shared parts only read them.
const weighingOf = (act: Retreat) => weighings[act] as Weighing<Matter, RetreatSource>;

function Source({ id }: { id: RetreatSource }) {
  return <Cited of={sources[id]} />;
}

function File({ act, stage, answers }: { act: Retreat; stage: number; answers: Answers }) {
  return <Dossier<Person, RetreatSource> key={act} stage={stage} entries={tab => entriesFor(act, tab, stage, answers)}
    people={people[act] as Record<Person, NonNullable<typeof people.dangyang.备>>} ties={ties[act]} self="备" sources={sources} />;
}

function Speech({ id, who }: { id: RetreatSource; who: string }) {
  const { excerpt, url, work, layer } = sources[id];
  return <figure className="chaisang-letter">
    <blockquote>{excerpt}</blockquote>
    <figcaption>{who} · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer !== "正文" && layer}</figcaption>
  </figure>;
}

function News({ arrived, onSkipPan, onReplayPan }: RetreatFilmProps) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "建安十三年秋，荆州牧刘表病死，小儿子刘琮接了位。", "你驻在樊城，替荆州挡着北面。", "曹操的大军南下，刘琮却一直没有告诉你实情。",
  ]} />;
  return <>
    <p>这一幕，你是刘备。你觉得不对，派人去问。刘琮这才让宋忠来说，荆州已经向曹操请降。这时，曹操到了宛城。</p>
    <Speech id="late" who="刘备对宋忠说" />
    <p>你拔刀指着他，最后还是放他走了。樊城守不住，你带着部众往南撤。</p>
    <p>南面有一座江陵城，那里存着军需。</p>
    <Quotes title="请降和南撤 · 原文" ids={["sudden", "told", "spared"]} sources={sources}>
      <p>宋忠传话和拔刀见于《汉魏春秋》。《先主传》正文只说你不知道曹操突然到来，到了宛城才听说。</p>
    </Quotes>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function City({ beat }: RetreatFilmProps) {
  return <>
    <Beat at={0} beat={beat}>
      <p>路过襄阳，刘琮就在城里。诸葛亮劝你攻城。</p>
      <blockquote className="chaisang-speech">吾不忍也。</blockquote>
      <Voices at={0} voices={cityVoices} sources={sources} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>你在城下停住马，喊刘琮出来说话。他害怕，站不起来。</p>
      <p>他身边的人，还有荆州的许多百姓，却跟着你走了。你去刘表墓前辞别，流着泪离开。</p>
      <Quotes title="城下和墓前 · 原文" ids={["called", "grave"]} sources={sources} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>到当阳时，跟来的已有十几万人，辎重几千辆，一天只能走十几里。你派关羽带几百艘船走水路，约在江陵会合。</p>
      <Quotes title="十几万人 · 原文" ids={["crowd"]} sources={sources} />
      <p className="chaisang-hush">人虽然多，披甲能打仗的很少。</p>
    </Beat>
  </>;
}

function Pursuit({ beat, ...film }: RetreatFilmProps) {
  return <>
    <Beat at={0} beat={beat}>
      <p>照这样走，什么时候能到江陵，谁也说不准。</p>
      <Points items={["曹操知不知道你已经过了襄阳。", "他会停下来受降，还是接着追。", "江陵城里的人，还会不会给你开门。"]} />
      <p className="chaisang-note">这三个疑问是情境推想。</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighQuestions weighing={weighingOf("dangyang")} sources={sources} {...film} />
    </Beat>
  </>;
}

function Leave({ beat, answers, order, onChoose, onShot }: RetreatFilmProps) {
  return <>
    <Beat at={0} beat={beat}>
      <p>有人来劝你，快走，去守江陵。</p>
      <blockquote className="chaisang-speech">若曹公兵至，何以拒之？</blockquote>
      <Quotes title="劝你先走的话 · 原文" ids={["hurry"]} sources={sources}>
        <p>《先主传》只写「或谓先主」，没有记下是谁。</p>
      </Quotes>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighedOrder weighing={weighingOf("dangyang")} answers={answers} order={order} onChoose={onChoose} onShot={onShot} freeze={[
        ["先走", "抢到江陵，就有城池和军需，也能和关羽的船队会合。可跟来的人会落在后面，他们是冲着你来的。"],
        ["同行", "不丢下投奔你的人，往后才有人肯跟随你。可一天十几里，追兵一到，你拿什么挡？"],
      ]} />
    </Beat>
  </>;
}

function Rearguard({ arrived, onSkipPan, onReplayPan, memory }: RetreatFilmProps) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "曹操的骑兵，一天一夜走了三百多里。", "在当阳长坂，他们冲散了你的队伍。", "妻子和孩子都没能带上，你只领着几十骑逃了出来。",
  ]} />;
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    <Speech id="duel" who="张飞断后时喊" />
    <p>你让张飞带二十骑断后。他守着河，拆了桥，瞪着眼横过长矛。曹军没有人敢靠近。</p>
    <Quotes title="长坂断后 · 原文" ids={["bridge"]} sources={sources} />
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Scattered({ beat }: RetreatFilmProps) {
  return <>
    <p className="chaisang-note">下面几件事出自不同的传记，没有写明先后。按这个次序来讲，是编排。</p>
    <Beat at={0} beat={beat}>
      <p>赵云不见了。有人说，他往北投曹操去了。</p>
      <blockquote className="chaisang-speech">子龙不弃我走也。</blockquote>
      <Voices at={0} voices={stragglers} sources={sources} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>徐庶也来见你。他的母亲被曹军抓走了。</p>
      <blockquote className="chaisang-speech">今已失老母，方寸乱矣。</blockquote>
      <Voices at={1} voices={stragglers} sources={sources} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>关羽的船队还在水上，没有消息。曹军已经追到眼前，江陵怕是去不成了。</p>
      <Voices at={2} voices={stragglers} sources={sources} />
      <p className="chaisang-hush">几十个人，往哪里走？</p>
    </Beat>
  </>;
}

function Envoy({ beat, ...film }: RetreatFilmProps) {
  return <>
    <Beat at={0} beat={beat}>
      <p>有人迎着败军赶来。他叫鲁肃，是孙权派来给刘表吊丧的。</p>
      <blockquote className="chaisang-speech">{sources.whither.excerpt}</blockquote>
      <p>你当过豫州牧，他这样称呼你。你说，苍梧太守吴巨是旧交，打算去投奔他。</p>
      <p>鲁肃不赞成。</p>
      <Points items={luCase} />
      <Quotes title="鲁肃的话 · 原文" ids={["friend", "counsel", "ordinary"]} sources={sources}>
        <p>这番问答见于《江表传》。《鲁肃传》正文只写他转达孙权的意思，劝你和孙权合力。</p>
      </Quotes>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighQuestions weighing={weighingOf("changban")} sources={sources} {...film} />
    </Beat>
  </>;
}

function Road({ answers, order, onChoose, onShot }: RetreatFilmProps) {
  return <>
    <p>鲁肃等着你回答。北面是曹军，南面有旧友，东面是孙权。</p>
    <WeighedOrder weighing={weighingOf("changban")} answers={answers} order={order} onChoose={onChoose} onShot={onShot} freeze={[
      ["往南", "离曹操远，又是投奔熟人。可一走就离开了荆州，关羽和刘琦也还留在这边。"],
      ["往东", "关羽的船和刘琦的兵都在东面，还能再聚起来。可这样一来，成败就要看孙权肯不肯出兵。"],
    ]} />
  </>;
}

const pace = {
  dangyang: {
    next: ["往南走", "停下来想一想", "由你下令"],
    beats: [[], ["在城下", "到了当阳"], ["下令前，再想清一件事"], ["听完，下令"]],
  },
  changban: {
    next: ["看看谁还在", "有人来了", "由你下令"],
    beats: [[], ["又有人来", "清点剩下的人"], ["答复前，再掂量一件事"], []],
  },
};
const scenes = { dangyang: [News, City, Pursuit, Leave], changban: [Rearguard, Scattered, Envoy, Road] };

export function RetreatFilm(film: RetreatFilmProps) {
  const { act, shot, answers } = film;
  const { probe, forecast } = weighingOf(act);
  const { dateline, shots } = retreats[act];
  const Shot = scenes[act][shot];
  return <CouncilFilm film={film} dateline={dateline} shots={shots} final={lastBeat(act, shot)}
    nextLabels={pace[act].next} beatLabels={pace[act].beats}
    ready={shot !== 2 || Boolean(probed(probe, answers) && foreseen(forecast, answers))}
    dossier={<File act={act} stage={shot} answers={answers} />}>
    <Shot {...film} />
  </CouncilFilm>;
}

type ReviewProps = { answers: Answers; orderId: string; onReplay: (shot: number) => void; onEngage: () => void };

function ReplayLinks({ act, back, onReplay }: { act: Retreat; back: string } & Pick<ReviewProps, "onReplay">) {
  return <>
    <section className="journey-question">
      <h3>换一件事想，你会下同一道令吗？</h3>
      <button type="button" onClick={() => onReplay(2)}>{back}<ArrowRight /></button>
    </section>
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(0)}><RotateCcw />回看{act === "dangyang" ? "当阳" : "长坂"}的四个镜头</button>
  </>;
}

export function DangyangReview({ answers, orderId, onReplay, onEngage }: ReviewProps) {
  const recall = pursuitRecall(answers, orderId);
  return <section className="chaisang-review" aria-label="当阳南撤复盘" onClickCapture={onEngage}>
    {recall && <section className="chaisang-recall" aria-label="你对追兵的估计">
      <h3>你对追兵的估计</h3>
      <p>{recall.then}</p>
      {recall.act && <p>{recall.act}</p>}
      <p>{recall.record}</p>
    </section>}
    <h3>他来得有多快</h3>
    <Source id="light" />
    <h3>先走，就赶得到吗？</h3>
    <p>史书没有答案。轻装的几十骑，也许跑得赢追兵。可江陵肯不肯开门，关羽的船队到了没有，都没有记载。</p>
    <p className="chaisang-note">这一段是情境推想。</p>
    <h3>人心，算不算本钱？</h3>
    <p>东晋的习凿齿赞赏这个决定。他说，你留恋赶来投奔的人，宁愿和他们一同失败，最后能成大事，也是应该的。他写下这话时，早已知道后来的事。</p>
    <Source id="people" /><Source id="praise" />
    <h3>你没有想到的那一件</h3>
    <LeftAside weighing={weighingOf("dangyang")} sources={sources} answers={answers} />
    <details>
      <summary>你当时不会知道 · 有人劝刘琮打曹操<ChevronDown /></summary>
      <p>刘琮的部将王威说，曹操以为你走了、荆州也降了，一定松懈，轻装独进。给他几千人，在险要处拦截，就能抓住曹操。刘琮没有答应。</p>
      <Source id="ambush" />
    </details>
    <details>
      <summary>史料异说 · 刘表把荆州托付给你？<ChevronDown /></summary>
      <p>《魏书》说，刘表病重时对你说，自己死后请你代管荆州。裴松之不信，他认为刘表夫妇早就决定立刘琮，没有理由临终把荆州交给你。</p>
      <Source id="entrusted" /><Source id="doubted" />
    </details>
    <File act="dangyang" stage={REVEALED} answers={answers} />
    <ReplayLinks act="dangyang" back="回到掂量，换一件事想" onReplay={onReplay} />
  </section>;
}

/** It must not tell whether Sun Quan had made up his mind. The act at Chaisang does. */
export function ChangbanReview({ answers, onReplay, onEngage }: ReviewProps) {
  const picked = foreseen(weighings.changban.forecast, answers);
  return <section className="chaisang-review" aria-label="长坂问路复盘" onClickCapture={onEngage}>
    <h3>往东走，遇见了谁</h3>
    <p>你抄近路去汉津，正好碰上关羽的船队。渡过沔水，又遇到刘琦和他的一万多人，一同到了夏口。</p>
    <Source id="ford" />
    <h3>这是谁的主意？</h3>
    <p>{picked ? `你判断，${picked.said}。` : "这一问你还没有作答。"}孙权究竟怎么想，等坐到柴桑的位子上再看。</p>
    <h3>你没有掂量的那一边</h3>
    <LeftAside weighing={weighingOf("changban")} sources={sources} answers={answers} />
    <details>
      <summary>史料异说 · 谁提出去求孙权<ChevronDown /></summary>
      <p>《江表传》说，你听了鲁肃的劝告，随即派诸葛亮同去。《诸葛亮传》说，到了夏口，诸葛亮自己请命去求救。</p>
      <Source id="sent" /><Source id="begged" />
    </details>
    <details>
      <summary>长坂丢下了什么<ChevronDown /></summary>
      <p>曹操的部将曹纯抓走了你的两个女儿，夺了辎重，又收编了你的散兵。她们后来怎样，这篇传记没有写。</p>
      <Source id="spoils" />
    </details>
    <details>
      <summary>关羽的埋怨<ChevronDown /></summary>
      <p>《蜀记》说，在夏口漂泊时，关羽提起从前打猎，他劝你杀曹操，你没有听，不然不会有今天的困境。你说，当时是为国家爱惜他。裴松之认为，那不过是事后说得好听。</p>
      <Source id="hunt" /><Source id="excuse" />
    </details>
    <details>
      <summary>吴巨后来怎样 · 会提到几年以后的事<ChevronDown /></summary>
      <p>他和一同赴任的赖恭不和，把赖恭赶走了。后来孙权派步骘南下，步骘请他见面，当场把他杀了。</p>
      <Source id="rough" /><Source id="slain" />
    </details>
    <details>
      <summary>鲁肃后来怎样说这次相遇 · 会提到几年以后的事<ChevronDown /></summary>
      <p>他和关羽争荆州时说，在长坂见到你，你的兵连一校人都抵不过，只想往远处逃。这是争地时的话，说的人有他的立场。</p>
      <Source id="recalled" />
    </details>
    <File act="changban" stage={REVEALED} answers={answers} />
    <ReplayLinks act="changban" back="回到来客，换一边掂量" onReplay={onReplay} />
  </section>;
}

/** Shown at the end of the Chaisang act, beside the forecast made at Jiangling. */
export function EnvoyRecall({ answers, orderId }: { answers: Answers; orderId: string }) {
  const recall = envoyRecall(answers, orderId);
  if (!recall) return null;
  return <section className="chaisang-recall" aria-label="回看长坂的判断">
    <h3>回看长坂的判断</h3>
    <p>{recall.then}</p>
    <p>{recall.now}</p>
    {recall.aside && <p>{recall.aside}</p>}
    <Quotes title="鲁肃出使以前 · 原文" ids={["mission", "approved", "undecided", "origin"]} sources={sources}>
      <p>鲁肃请求出使，说要劝刘备安抚刘表的部众，一起对付曹操，孙权就派他去了。裴松之因此认为，两家合力本是鲁肃的主意。</p>
    </Quotes>
  </section>;
}
