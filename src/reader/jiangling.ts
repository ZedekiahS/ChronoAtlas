import { entriesAt, tiesAt, type Card, type Entry, type Tab, type Tie } from "./council.ts";
import type { JianglingSource } from "./jianglingSources.ts";

// 赤壁第三幕曹操一席的四个镜头。Every entry carries the first shot in which
// Cao Cao could know it. REVEALED holds what the sources only tell afterwards.
// Whether Sun Quan spares Liu Bei stays sealed here. Act four answers it.
export const shots = [
  { name: "入城", title: "江陵到手" },
  { name: "降人", title: "昨日还是敌人" },
  { name: "东望", title: "孙权会怎么做" },
  { name: "下令", title: "由你下令" },
] as const;
export const REVEALED = shots.length;

export const voices: Card<JianglingSource>[] = [
  {
    beat: 0, name: "文聘", stance: "来得最迟",
    text: "刘琮归降时叫他同来，他不肯，说自己没能保全荆州，只该等着领罪。等你渡过汉水，他才来见你。",
    tie: "他是刘表的大将。你问他为什么来得这样迟，他流着泪回答。你说他是真忠臣，把兵交给了他。",
    sources: ["late", "tears", "loyal", "troops"],
  },
  {
    beat: 1, name: "蒯越", stance: "劝刘琮归降",
    text: "当年他辅佐刘表平定荆州，如今又和韩嵩、傅巽一起，劝刘表的儿子归顺了你。",
    tie: "你说过，得荆州不算喜事，得到他才是。",
    sources: ["founder", "urged", "letter"],
  },
  {
    beat: 1, name: "韩嵩", stance: "早就看好你",
    text: "他出使许都，回来称颂朝廷和你的德望。刘表疑心他有二心，要杀他，后来改为囚禁。",
    tie: "如今你起用他。他先前向着你，正是因此吃了苦头。",
    sources: ["jailed", "entry"],
  },
  {
    beat: 1, name: "王粲", stance: "举杯道贺",
    text: "他说避乱到荆州的都是天下俊杰，刘表却不会用。你一来，就把他们都安排了职位。",
    tie: "他也劝过刘琮归降。酒席上的话，自然是说给你听的。",
    sources: ["persuaded", "toast", "where"],
    note: "《王粲传》说酒席设在汉水边。司马光认为当时你正急行军，应是到江陵以后的事。",
  },
];

/** The precedent everyone has before judging. The sources never link it to Liu Bei. */
export const precedent = [
  "袁尚兄弟兵败，带着几千骑投奔辽东。",
  "有人请你乘势追过去。你没有追，带兵回来了。",
  "辽东的公孙康杀了他们，把首级送给你。",
  "你说，他一向怕袁尚。逼急了，他们会合力。放一放，就会自相残杀。",
];

/** Cheng Yu's case. It is heard before the order only by a reader who asks about Sun Quan. */
export const chengCase = [
  "孙权刚继位不久，天下人还不怕他。",
  "你刚取荆州，威震江东。孙权有谋略，也没法独自抵挡。",
  "刘备有名望，关羽、张飞都能敌万人。孙权一定会借他们来抵抗你。",
  "等危难过去，两家再分开，刘备已经站稳，想杀也杀不成了。",
];

/** What Cao Cao could learn of Jingzhou, for a reader who asks about it instead. */
export const jingCase = [
  "刘备南逃时，追随他的荆楚士人多得像云一样。",
  "也有人往北来投你，刘巴就是一个。",
  "江夏挨着孙权，那里民心不安，你才派文聘去守。",
];

// Two side questions. Neither changes events. The first has a price: only one
// matter can be looked into before the order, and the other waits for the reveal.
export const askChoice = {
  id: "red-cliffs-jiangling-probe",
  question: "下令以前，你先查问哪一件？",
  options: [
    { label: "孙权真会杀刘备吗", probe: "cheng" },
    { label: "荆州人真的归心了吗", probe: "jing" },
  ],
} as const;
export const judgeChoice = {
  id: "red-cliffs-judge-sun-quan",
  question: "依你看，孙权会怎样对待刘备？",
  options: [
    { label: "会杀了他", said: "孙权会杀掉刘备", reason: "刘备兵败来投，孙权除掉他，既少一个隐患，也能向你示好。可这样一来，江东就要独自面对你。" },
    { label: "会留下他，一起抵抗", said: "孙权会留下刘备，一起抵抗曹军", reason: "刘备败了，名望和两员猛将还在。可收留一个你正在追赶的人，也等于向你表明了态度。" },
  ],
} as const;

export type Probe = "cheng" | "jing";
export function probed(answers: Record<string, string>): Probe | null {
  return askChoice.options.find(option => option.label === answers[askChoice.id])?.probe ?? null;
}
export function judgment(answers: Record<string, string>) {
  return judgeChoice.options.find(option => option.label === answers[judgeChoice.id]) ?? null;
}
const killed = (label: string) => label === judgeChoice.options[0].label;

/** Carries the reader's own forecast into the order it bears on. Both readings are conjecture. */
export function forecastWeighs(answers: Record<string, string>) {
  const picked = judgment(answers);
  if (!picked) return null;
  return killed(picked.label)
    ? "孙权会杀掉刘备。照这样想，等一等，江东也许会替你动手。可若判断错了，等待就给了他们联手的时间。"
    : "孙权会留下刘备。照这样想，早些东下，他们还来不及站稳。可大军逼得越紧，两家也越有理由抱在一起。";
}

type Item = Entry<JianglingSource> & { needs?: Probe };
export const dossier: Item[] = [
  { tab: "军情", label: "刘备", from: 0, source: "fled", text: "你在长坂击溃他的队伍，他带着几十骑走脱，去了夏口。" },
  { tab: "军情", label: "关西", from: 0, source: "west", text: "马腾等人分据关中。南征以前，你派张既去劝马腾交出部众，回朝任职。" },
  { tab: "军情", label: "马超", from: 0, source: "hostage", text: "马腾入朝做了卫尉，他的部众交给儿子马超统领。" },
  { tab: "军情", label: "江夏", from: 2, needs: "jing", source: "uneasy", text: "江夏与孙权接壤，民心不安。你派文聘去做太守，把边境交给他。" },
  { tab: "军情", label: "荆州士人", from: 2, needs: "jing", source: "crowd", text: "刘备南逃，追随他的荆楚士人多得像云一样。刘巴没有跟去，往北来投了你。" },
  { tab: "军情", label: "江南三郡", from: REVEALED, source: "south", text: "曹操派刘巴去招抚长沙、零陵、桂阳。裴注引《零陵先贤传》说，这是乌林战败、北还时的事。" },
  { tab: "军情", label: "孙权", from: 2, source: "huangzu", text: "今年春天，他刚攻灭刘表的江夏守将黄祖。刘备过去寄居在刘表那里。" },
  { tab: "军情", label: "两家往来", from: 2, text: "孙权和刘备有没有通使，你眼下没有确切的消息。" },
  { tab: "军情", label: "益州", from: 3, source: "yizhou", text: "益州牧刘璋开始接受征调，派兵补充你的军队。" },

  { tab: "军需", label: "江陵军实", from: 0, source: "stores", text: "城里存有军需，你怕刘备抢先占住，才轻装急追。存了多少，史书没有记。" },
  { tab: "军需", label: "随军辎重", from: 0, source: "baggage", text: "你南下时丢下了自己的辎重，又在长坂缴获了刘备的。" },
  { tab: "军需", label: "大军口粮", from: 0, grade: "未详", text: "全军带了多少粮，还能吃多久，这几篇传记都没有写。" },
  { tab: "军需", label: "追兵", from: 0, source: "chase", text: "五千精骑一日一夜走了三百多里。这说的是轻骑，不是全军。" },
  { tab: "军需", label: "荆州水军", from: 1, source: "fleet", text: "刘琮归降，刘表的水军归了你。史书说水陆兵力有数十万，确数不详。" },
  { tab: "军需", label: "荆州物产", from: 3, grade: "足", source: "advice", text: "贾诩说旧楚之地富饶，可以拿来犒劳将士。这是他的判断，不是账目。" },

  { tab: "文书", label: "致荀彧书", from: 0, source: "letter", text: "你写信给荀彧，谈起蒯越。写信的日子没有记载。" },
  { tab: "文书", label: "旧事 · 南征之策", from: 0, source: "plan", text: "出兵以前，荀彧劝你公开从宛、叶进兵，另走小路轻装疾进，出其不意。" },
  { tab: "文书", label: "安民封侯", from: 0, source: "entry", text: "你下令荆州吏民重新开始，又论归降之功，封了十五个侯。命令原文没有留下。" },
  { tab: "文书", label: "旧事 · 辽东", from: 2, source: "pressed", text: "去年袁尚兄弟逃到辽东，你按兵不追，公孙康就送来他们的首级。你说，逼急了他们会合力，放一放就会自相残杀。" },
  { tab: "文书", label: "程昱的推断", from: 2, needs: "cheng", source: "cheng", text: "孙权没法独自抵挡你，一定会借刘备的力量。" },
  { tab: "文书", label: "贾诩的进言", from: 3, source: "advice", text: "先犒劳将士，安顿百姓，江东可以不战而服。" },
];
export function entriesFor(tab: Tab, stage: number, heard: Probe | null) {
  return entriesAt(dossier, tab, stage).filter(({ needs }: Item) => !needs || needs === heard || stage === REVEALED);
}

export const people = {
  操: { name: "曹操", role: "你", x: 50, y: 47, from: 0 },
  彧: { name: "荀彧", role: "尚书令", x: 50, y: 9, from: 0 },
  备: { name: "刘备", role: "走夏口", x: 85, y: 32, from: 0 },
  越: { name: "蒯越", role: "刘表旧臣", x: 15, y: 32, from: 0 },
  聘: { name: "文聘", role: "江夏太守", x: 15, y: 66, from: 1 },
  表: { name: "刘表", role: "已故", x: 15, y: 9, from: 0 },
  昱: { name: "程昱", role: "旧部", x: 85, y: 66, from: 0 },
  诩: { name: "贾诩", role: "太中大夫", x: 50, y: 88, from: 0 },
  权: { name: "孙权", role: "在江东", x: 85, y: 9, from: 0 },
} as const;
export type Person = keyof typeof people;
export const ties: Tie<Person, JianglingSource>[] = [
  { pair: ["操", "彧"], label: "南征献策", source: "plan", from: 0, text: "南征的走法出自他的建议。如今你写信告诉他得到了蒯越。" },
  { pair: ["操", "越"], label: "喜得其人", source: "letter", from: 0, text: "你在信里说，得到荆州不算喜事，得到他才是。" },
  { pair: ["越", "表"], label: "佐定荆州", source: "founder", from: 0, text: "刘表初到荆州，靠他出力才平定境内。" },
  { pair: ["操", "聘"], label: "委以边事", source: "entry", from: 1, text: "你任他做江夏太守，仍旧统领原来的兵。" },
  { pair: ["聘", "表"], label: "旧主", source: "tears", from: 1, text: "他说自己没能辅佐好刘表，活着只求不辜负刘表的孤儿。" },
  { pair: ["操", "备"], label: "曾来投奔", source: "spared", from: 0, text: "十多年前他失了徐州来投你。有人劝你趁早除掉他，你说不能为杀一人失了天下人心。" },
  { pair: ["昱", "备"], label: "两次提防", source: "regret", from: 0, text: "程昱先劝你除掉刘备，后来又说不该借兵给他，他必有异心。你后悔时，已经追不上了。" },
  { pair: ["操", "昱"], label: "曾劝除刘备", source: "sooner", from: 0, text: "刘备来投奔时，他劝你趁早除掉。你没有听。" },
  { pair: ["操", "诩"], label: "化敌为友", source: "trust", from: 0, text: "他原在张绣军中与你为敌，后来劝张绣归降。你拉着他的手说，让天下人信重我的，就是你。" },
  { pair: ["操", "权"], label: "两家联姻", source: "marriage", from: 0, text: "孙策在世时，你把侄女嫁给他的弟弟孙匡，又为儿子曹彰娶了孙贲的女儿。" },
  { pair: ["备", "表"], label: "寄居荆州", source: "guest", from: 0, text: "刘备投奔刘表，受到厚待，却没有被重用。" },
];
export function tiesFor(person: Person, stage: number) {
  return tiesAt(ties, person, stage);
}

export function lastBeat(shot: number) {
  return [0, 2, 1, 1][shot];
}

/** What the reader looked into bears on the order as well. It cuts both ways, and is conjecture. */
export function probeWeighs(answers: Record<string, string>) {
  const probe = probed(answers);
  return probe && {
    cheng: "程昱若说中了，刘备有孙权接应，拖得越久越难除掉。可孙权要借刘备，正是因为独自挡不住你。大军一动，他更非借不可。",
    jing: "很多士人跟着刘备走了，江夏的民心也不安稳。东下得靠刚归附的人掌船，他们未必尽力。留下可以先安顿人心，可你一停步，观望的人也会多一层犹豫。",
  }[probe];
}

/** The reader's forecast, taken up again once the Chaisang council is over. It is never scored. */
export function forecastRecall(answers: Record<string, string>, jianglingOrder: string, chaisangOrder: string) {
  const picked = judgment(answers);
  const sun = answers[chaisangOrder];
  if (!picked || !sun) return null;
  const kill = killed(picked.label);
  const then = `在江陵，你坐的是曹操的位子。那时你判断，${picked.said}。`;
  const record = "史书里的孙权没有杀刘备，而是派周瑜、程普领兵，与他合力抵抗曹操。";
  const now = sun === "skip" ? record
    : sun === "与刘备合兵迎战"
      ? kill ? "换到孙权的位子上，你却选了与刘备合兵。史书里的孙权也是这样选的。"
        : "换到孙权的位子上，你也选了与刘备合兵。只是在江陵还看不到，柴桑议事的人大多劝他迎曹，鲁肃在座中没有发言。"
      : kill ? "换到孙权的位子上，你选了迎曹，没有与刘备联手。" + record
        : "换到孙权的位子上，你却选了迎曹。" + record;
  const order = answers[jianglingOrder];
  const aside = !order || order === "skip" ? null
    : order === "顺江东下，继续进兵"
      ? "你还下令立即东下。大军压境，柴桑的群臣大多主张迎曹，也让孙权没法再观望。"
      : "你还采纳了贾诩的话，想等江东自己归服。柴桑的群臣确实大多愿意迎曹，只是他们面对的已是东下的大军，不是一个安定下来的荆州。";
  return { then, now, aside };
}
