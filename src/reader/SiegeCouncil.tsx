import { ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import type { Sources } from "./council";
import { siegeSources, type SiegeSource } from "./siegeSources";
import { REVEALED, camps, cityRecall, entriesFor, insideVoices, lastBeat, outsideVoices, people, rescueContrast, siegeSeats, ties, troopsRecall, weighings, type Camp, type Matter, type Person } from "./siege";
import { foreseen, probed, type Answers, type Weighing } from "./weighing";
import { Beat, CouncilFilm, Dossier, OpeningCaption, ReplayPan, Source as Cited, Voices, type FilmProps } from "./CouncilFilm";
import { LeftAside, Points, Quotes, WeighQuestions, WeighedOrder } from "./CouncilWeigh";
import "./fire.css";
import "./siege.css";

type CampFilm = FilmProps & { camp: Camp; memory: string | null };
const sources: Sources<SiegeSource> = siegeSources;
const weighingOf = (camp: Camp) => weighings[camp] as Weighing<Matter, SiegeSource>;

function Source({ id }: { id: SiegeSource }) {
  return <Cited of={sources[id]} />;
}

function File({ camp, stage, answers }: { camp: Camp; stage: number; answers: Answers }) {
  return <Dossier<Person, SiegeSource> key={camp} stage={stage} entries={tab => entriesFor(camp, tab, stage, answers)}
    people={people[camp] as Record<Person, NonNullable<typeof people.outside.瑜>>} ties={ties[camp]} self={camps[camp].self} sources={sources} />;
}

const crowd = Array.from({ length: 22 }, (_, i) => {
  const turn = i / 22 * Math.PI * 2;
  return [250 + Math.cos(turn) * 62, 90 + Math.sin(turn) * 46];
});

/** The wall, the ditch and the ring of soldiers, drawn without scale. */
function Field({ ride = false }: { ride?: boolean }) {
  return <figure className="fire-river siege-field">
    <svg viewBox="0 0 360 176" role="img" aria-label={ride
      ? "曹仁带几十名骑兵从江陵城冲过壕沟，冲进围住牛金的人群。" : "江陵城外有一道壕沟。沟外，牛金的人被周瑜的前锋围在中间。"}>
      <rect width="360" height="176" className="siege-ground" />
      <path className="siege-wall" d="M0 18h64v12h10v14h-10v12h10v14h-10v12h10v14h-10v12h10v14h-10v12h10v14h-10v14H0z" />
      <path className="siege-ditch" d="M128 0q-14 44 0 88t0 88" />
      <g className="siege-ring">{crowd.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" />)}</g>
      <g className="siege-few">{[[240, 82], [254, 80], [246, 94], [260, 95], [250, 106], [236, 98]].map(([x, y]) => <circle key={x + "-" + y} cx={x} cy={y} r="4.5" />)}</g>
      {ride && <g className="siege-ride">
        <path d="M80 92H222" /><path d="M212 84l12 8l-12 8" />
        {[92, 106, 120].map(x => <circle key={x} cx={x} cy={x === 106 ? 84 : 100} r="4.5" />)}
      </g>}
      <text x="8" y="14">江陵</text><text x="138" y="168">壕沟</text><text x="222" y="30">周瑜前锋</text>
    </svg>
    <figcaption>城下示意，不按比例。人数不按点数计算</figcaption>
  </figure>;
}

function Across({ arrived, onSkipPan, onReplayPan, memory }: CampFilm) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "曹操往北退走，留下曹仁守江陵。", "你和程普领兵进到南郡，与他隔着大江。", "刘备也追到了这里。他有话对你说。",
  ]} />;
  const { excerpt, url, work, layer } = sources.bargain;
  return <>
    {memory && <p className="chaisang-memory">{memory}</p>}
    <p>这一幕，你是周瑜。仗还没有开打，刘备先来同你商量换兵。</p>
    <figure className="chaisang-letter fire-longletter">
      <blockquote>{excerpt}</blockquote>
      <figcaption>刘备对周瑜说 · <a href={url} target="_blank" rel="noreferrer">{work}</a>{layer}</figcaption>
    </figure>
    <p>他说城里粮多，不好打。他让张飞带一千人跟你，要你拨两千人给他，从夏水绕到曹仁背后。</p>
    <p>你给了他两千人。</p>
    <Quotes title="借兵 · 原文" ids={["facing", "lent"]} sources={sources}>
      <p>这件事只见于《吴录》，《周瑜传》正文没有提。你当时怎样想，没有记载。</p>
    </Quotes>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Yiling({ beat }: CampFilm) {
  return <>
    <Beat at={0} beat={beat}>
      <p>江陵一时打不下来。甘宁想先取上游的夷陵，你派他去了。他一到就得了城。</p>
      <Voices at={0} voices={outsideVoices} sources={sources} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>曹仁马上分兵，把夷陵围了起来。甘宁手下，连新得的兵算上才满一千，围城的有五六千人。</p>
      <p>他派人来求救。</p>
      <Quotes title="夷陵被围 · 原文" ids={["yiling"]} sources={sources} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>帐下的意见分成两边。</p>
      <Voices at={2} voices={outsideVoices} sources={sources} />
      <p className="chaisang-hush">要救甘宁，得让凌统守营。</p>
    </Beat>
  </>;
}

function Split({ beat, ...film }: CampFilm) {
  return <>
    <Beat at={0} beat={beat}>
      <p>人只有这么多，两头都要用。</p>
      <Points items={["夷陵的一千人还能撑多久。", "你带兵离开，曹仁会不会打你的营寨。", "拨给刘备的两千人，眼下指望不上。"]} />
      <p className="chaisang-note">把刘备借走的兵和「兵少」放在一起想，是情境推想。史书没有把两件事连起来。</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighQuestions weighing={weighingOf("outside")} sources={sources} {...film}
        lead={<p>诸将都说兵少。你想起了拨给刘备的那两千人。</p>} />
    </Beat>
  </>;
}

function Wall({ arrived, onSkipPan, onReplayPan }: CampFilm) {
  if (!arrived) return <OpeningCaption onSkip={onSkipPan} lines={[
    "曹操往北退走，把江陵交给了你。", "周瑜领着几万人来攻。", "头一拨几千人，已经到了城下。",
  ]} />;
  return <>
    <p>这一幕，你是曹仁。你登上城头看了看，招募了三百人，让部将牛金带出城去挑战。</p>
    <Field />
    <p>对方人多，牛金人少，很快就被围住了。</p>
    <Quotes title="登城和出战 · 原文" ids={["wall"]} sources={sources}>
      <p>《曹仁传》没有写这一仗在哪个月，也没有写它和夷陵之战谁先谁后。</p>
    </Quotes>
    <ReplayPan onReplay={onReplayPan} />
  </>;
}

function Trapped({ beat }: CampFilm) {
  return <>
    <Beat at={0} beat={beat}>
      <p>从城头望过去，牛金他们快要撑不住了。左右的人都变了脸色。</p>
      <Quotes title="城上所见 · 原文" ids={["trapped"]} sources={sources} />
    </Beat>
    <Beat at={1} beat={beat}>
      <p>你又急又怒，叫人牵马来。长史陈矫和旁人一起拉住了你。</p>
      <blockquote className="chaisang-speech">假使弃数百人何苦，而将军以身赴之！</blockquote>
      <Voices at={1} voices={insideVoices} sources={sources} />
    </Beat>
    <Beat at={2} beat={beat}>
      <p>马已经牵来了。</p>
      <p className="chaisang-hush">那三百人，是你招募来的。</p>
    </Beat>
  </>;
}

function Watch({ beat, ...film }: CampFilm) {
  return <>
    <Beat at={0} beat={beat}>
      <p>陈矫说得有道理。守住江陵，才是曹操交给你的事。</p>
      <Points items={["几十骑冲出去，能不能冲得进、出得来。", "你若有闪失，江陵由谁来守。", "你若不去，城里的人会怎么想。"]} />
      <p className="chaisang-note">这三个疑问是情境推想。</p>
    </Beat>
    <Beat at={1} beat={beat}>
      <WeighQuestions weighing={weighingOf("inside")} sources={sources} {...film} />
    </Beat>
  </>;
}

const freeze = {
  outside: [
    ["去救", "趁甘宁还守着，解了围，夷陵和这支人马都能保住。可营里只剩凌统，你得在十天里赶回来。"],
    ["不分", "大军不动，曹仁找不到空隙。可甘宁若败了，派出去的人和刚得的城，就一起丢了。"],
  ],
  inside: [
    ["出城", "带的人少，动作才快，城里也还有兵守着。可你这一去，押上的是整座城的主将。"],
    ["守城", "江陵不会因为三百人就丢。可从今往后，再要招募人出城，谁还肯应？"],
  ],
};

function Decide({ camp, answers, order, onChoose, onShot }: CampFilm) {
  return <>
    <p>{camp === "outside" ? "夷陵的使者还等着回话。" : "陈矫还拦着你。城外的人撑不了多久。"}</p>
    <WeighedOrder weighing={weighingOf(camp)} freeze={freeze[camp]} answers={answers} order={order} onChoose={onChoose} onShot={onShot} />
  </>;
}

const pace = {
  outside: {
    next: ["看看夷陵", "掂量兵力", "由你下令"],
    beats: [[], ["曹仁动了", "听听各人的意见"], ["下令前，再查一件事"], []],
  },
  inside: {
    next: ["再看城外", "去，还是不去", "由你下令"],
    beats: [[], ["牵马来", "上马以前"], ["上马前，再想一件事"], []],
  },
};
const scenes = { outside: [Across, Yiling, Split, Decide], inside: [Wall, Trapped, Watch, Decide] };

export function SiegeFilm(film: CampFilm) {
  const { camp, shot, answers } = film;
  const { probe, forecast } = weighingOf(camp);
  const { dateline, shots } = camps[camp];
  const Shot = scenes[camp][shot];
  return <CouncilFilm film={film} dateline={dateline} shots={shots} final={lastBeat(camp, shot)}
    nextLabels={pace[camp].next} beatLabels={pace[camp].beats}
    ready={shot !== 2 || Boolean(probed(probe, answers) && foreseen(forecast, answers))}
    dossier={<File camp={camp} stage={shot} answers={answers} />}>
    <Shot {...film} />
  </CouncilFilm>;
}

/** Only once both orders are given. */
export function SiegeReview({ answers, camp, onReplay, onEngage }: {
  answers: Answers; camp: Camp; onReplay: (camp: Camp, shot: number) => void; onEngage: () => void;
}) {
  const contrast = rescueContrast(answers);
  const troops = troopsRecall(answers);
  const city = cityRecall(answers);
  return <section className="chaisang-review" aria-label="江陵攻守复盘" onClickCapture={onEngage}>
    <h3>两处被围，两次去救</h3>
    {contrast && <section className="chaisang-recall" aria-label="你在城内外的选择">
      {contrast.outside && <p>{contrast.outside}</p>}
      {contrast.inside && <p>{contrast.inside}</p>}
      {contrast.turn && <p>{contrast.turn}</p>}
    </section>}
    <ul className="chaisang-perils">
      {siegeSeats.map(({ id, name, historical, speaker, source }) => <li key={id}>
        <p><b>史实 · {name}</b>　{historical}</p>
        <Quotes title={speaker + "原文"} ids={[source]} sources={sources} />
      </li>)}
    </ul>
    <h3>江陵城下</h3>
    <Field ride />
    <p>陈矫他们以为，曹仁会停在壕沟边上，远远声援。他却直接冲过壕沟，杀进包围。回来以后，众人感叹说，将军真是天上的人。</p>
    <Source id="marvel" />
    <h3>夷陵解围</h3>
    <p>吕蒙还让人砍柴堵住险路。曹军夜里退走，遇上柴堆，骑兵只好丢下马步行。周瑜得了三百匹马，士气大振，随后渡江，在北岸扎营。</p>
    <Source id="horses" />
    <h3>刘备用那两千人做了什么？</h3>
    {troops && <p>{troops}</p>}
    <p>史书没有写这两千人去了哪里，只留下两件事。关羽奉命截断了江陵往北的路。刘备又南征武陵、长沙、桂阳、零陵，四郡太守都投降了。曹操一方的李通从北面打进来接应曹仁，后来病死在路上。</p>
    <Source id="north" /><Source id="four" />
    <p>截后路和占地盘，他都做了。两件事谁先谁后，各用了多少兵，没有记载。</p>
    <h3>江陵守了多久？</h3>
    {city && <p>{city}</p>}
    <p>周瑜亲自上阵，被流矢射中右肋。曹仁听说他起不来，带兵逼到阵前。周瑜硬撑着起身巡营，激励将士，曹仁才退走。双方相持一年多，死伤很多，曹仁最后弃城离开。</p>
    <Source id="arrow" /><Source id="year" />
    <h3>盟友分到了什么？</h3>
    <p>周瑜做了南郡太守，驻守江陵。刘备在江南岸立营，改名公安。这块地该算谁的，从此说不清了。</p>
    <details>
      <summary>两本账 · 会提到以后几年的事<ChevronDown /></summary>
      <p>《江表传》说，南岸的地是周瑜分给刘备的，刘备还嫌少。《先主传》正文却写，四郡是刘备自己打下来的。</p>
      <Source id="shore" />
      <p>周瑜后来上疏给孙权，说割地给刘备，又让关羽、张飞聚在边境，恐怕像蛟龙得了云雨。鲁肃却主张把荆州借给刘备，让他一起抵挡曹操。</p>
      <Source id="dragon" /><Source id="lend" />
      <p>再往后争荆州，鲁肃说这些地是借的，关羽说刘备在乌林也出了力，怎么能一块地都没有。</p>
      <Source id="borrowed" /><Source id="toil" />
    </details>
    <details>
      <summary>孙权在哪里 · 合肥之围<ChevronDown /></summary>
      <p>孙权自己领兵去围合肥，一个多月没有打下来。《吴主传》把这件事写在赤壁之后，《武帝纪》写在赤壁之前。孙盛比较以后，采用吴国一方的次序。</p>
      <Source id="hefei" /><Source id="before" /><Source id="sunSheng" />
      <p>曹操只派了张喜带一千骑兵，路过汝南时再接上当地的兵，一起去解围。汝南兵有多少，没有记载，路上又有不少人染病。蒋济让人假称四万援军快到，信使故意分成三路，两路被孙权截获。孙权信了，烧营退走。</p>
      <Source id="zhangxi" /><Source id="forged" />
    </details>
    <h3>下令以前，你没有查问的事</h3>
    <LeftAside weighing={weighingOf("outside")} sources={sources} answers={answers} prefix="城外 · " />
    <LeftAside weighing={weighingOf("inside")} sources={sources} answers={answers} prefix="城里 · " />
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {(["outside", "inside"] as const).map(id => <button type="button" key={id} onClick={() => onReplay(id, 2)}>
        回到{camps[id].where}，再坐一次{camps[id].seat}的位子<ArrowRight />
      </button>)}
    </section>
    <File camp={camp} stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(camp, 0)}><RotateCcw />回看{camps[camp].seat}的四个镜头</button>
  </section>;
}
