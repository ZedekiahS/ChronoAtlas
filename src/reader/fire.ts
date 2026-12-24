import { entriesAt, tiesAt, type Card, type Entry, type Figure, type Tab, type Tie } from "./council.ts";
import type { FireSource } from "./fireSources.ts";

// 赤壁第五幕，隔江两席各四个镜头。Zhou Yu sits on the south bank and Cao Cao
// on the north. Each file holds only what its own seat could know: the south
// never sees the reply, and the north never sees how the letter came about.
export type Bank = "south" | "north";
export const banks = {
  south: {
    seat: "周瑜", self: "瑜", dateline: "208 年冬 · 赤壁南岸",
    shots: [
      { name: "隔江", title: "他们退到了对岸" },
      { name: "献计", title: "黄盖来见" },
      { name: "掂量", title: "三件没有把握的事" },
      { name: "下令", title: "由你下令" },
    ],
  },
  north: {
    seat: "曹操", self: "操", dateline: "208 年冬 · 赤壁北岸",
    shots: [
      { name: "来书", title: "南岸送来一封信" },
      { name: "字句", title: "把信再读一遍" },
      { name: "旧事", title: "信，还是不信" },
      { name: "回信", title: "由你答复" },
    ],
  },
} as const;
export const REVEALED = 4;

export function lastBeat(bank: Bank, shot: number) {
  return { south: [0, 2, 1, 0], north: [0, 2, 1, 1] }[bank][shot];
}

export const southVoices: Card<FireSource>[] = [
  {
    beat: 0, name: "黄盖", stance: "主张火攻",
    text: "他说曹军人多，你们人少，对峙下去撑不住。",
    tie: "他从孙坚起兵时就跟着孙家，又跟随孙策、孙权。每次出征，士卒都争着替他冲在前面。",
    sources: ["few", "served", "stern"],
  },
  {
    beat: 2, name: "程普", stance: "没有记载",
    text: "他和你分任左右督。这条计他赞不赞成，史书没有写。",
    tie: "他年纪比你大，曾多次当面轻慢你。你一直忍让，不同他计较。",
    sources: ["generals", "bullied"],
    note: "《江表传》说程普后来对你心服。这件事在哪一年，没有写明。",
  },
  {
    beat: 2, name: "刘备", stance: "嫌你兵少",
    text: "他坐小船来见你，听说只有三万人，说可惜少了些。你答，这些已经够用。",
    tie: "他和你合兵抗曹，却不归你指挥。",
    sources: ["tooFew"],
  },
];

/** Reading the letter against what Cao Cao has at hand. The reading is conjecture. */
export const northVoices: Card<FireSource>[] = [
  {
    beat: 0, name: "厚恩", stance: "孙家待他不薄",
    text: "他自己先说出来，省得你追问。可受了厚恩为什么还要走，信里只用一句「大势」来解释。",
    tie: "他没有说自己受过委屈。",
    sources: ["favour"],
  },
  {
    beat: 0, name: "众寡", stance: "江东挡不住你",
    text: "兵力悬殊是实情。「百万」却是夸大的话，你自己写信给孙权，也只说八十万。",
    tie: "看清了强弱才来投奔，说得通。",
    sources: ["numbers", "threat"],
  },
  {
    beat: 1, name: "人心", stance: "只有周瑜、鲁肃要打",
    text: "照他说，江东的将吏都知道打不过，执意要战的只有两个人。",
    tie: "这话你没有别的消息可以印证。",
    sources: ["minds"],
  },
  {
    beat: 1, name: "前部", stance: "交锋那天，他做前锋",
    text: "前锋倒戈，对周瑜是重重一击。前锋也恰好是最先靠近你的人。",
    tie: "他只说到时候见机行事。",
    sources: ["vanguard"],
  },
];

// Each bank may look into one matter before its order. The other waits for the
// reveal. Neither question changes the letter, the reply or the fire.
export const probes = {
  south: {
    id: "red-cliffs-south-probe",
    question: "下令以前，你先查问哪一件？",
    options: [
      { label: "曹军还能撑多久", probe: "ill" },
      { label: "曹操肯不肯收降将", probe: "takes" },
    ],
  },
  north: {
    id: "red-cliffs-north-probe",
    question: "答复以前，你先细想哪一类旧事？",
    options: [
      { label: "从前真心来投的人", probe: "true" },
      { label: "从前上过的当", probe: "trick" },
    ],
  },
} as const;
export type Probe = "ill" | "takes" | "true" | "trick";

export const cases: Record<Probe, { bank: Bank; title: string; points: string[]; weighs: string; note: string; sources: FireSource[] }> = {
  ill: {
    bank: "south", title: "曹军还能撑多久",
    points: [
      "曹营里已经有人染病。病了多少人，没有数目。",
      "你在柴桑就说过，北方士兵不服水土，一定会生病。天又冷，战马缺草。",
      "可他们背后还有江陵，那里存着军需。",
    ],
    weighs: "曹军已经有人生病，等下去也许对你有利。可他们身后有江陵接济，未必比你先撑不住。何况他们不会一直停在那里等你来烧。",
    note: "《周瑜传》写明曹军当时已有疾病，没有说你是怎么知道的。由你来查问，是编排。",
    sources: ["ill", "illness", "fodder", "stores"],
  },
  takes: {
    bank: "south", title: "曹操肯不肯收降将",
    points: [
      "今年秋天刘琮归降，他让刘表的大将文聘照旧领兵，去守江夏。",
      "官渡那一仗，袁绍的谋士许攸来投。旁边的人都怀疑，曹操还是听了他的话。",
      "张绣降了又反，害死他的长子。后来张绣再来投降，他也收下了。",
    ],
    weighs: "曹操一向肯收降将，黄盖的信有机会打动他。可他吃过降将的亏，也许会先问清虚实，再让船过来。",
    note: "这几件事见于曹操一方的传记。当时有多少传到江东，史书没有写。由你来查问，是编排。",
    sources: ["wenpin", "xuyou", "son", "zhangxiu"],
  },
  true: {
    bank: "north", title: "从前真心来投的人",
    points: [
      "官渡相持时，许攸从袁绍那里来投，劝你去打淳于琼。身边的人都怀疑，你去了，打赢了。",
      "张郃接着来降，曹洪不敢收。荀攸说，他献的计没人听，是负气来的，有什么可疑？",
    ],
    weighs: "许攸和张郃都是真降，当时也都有人怀疑。可两人各有怨气，黄盖却说孙家待他不薄。",
    note: "《江表传》没有写你读信时想起过谁。拿旧事来对照，是编排。",
    sources: ["xuyou", "zhanghe"],
  },
  trick: {
    bank: "north", title: "从前上过的当",
    points: [
      "在濮阳，城中大姓田氏假意做内应，放你进城。你烧了东门，表示不再回头，结果打了败仗。",
      "在宛城，张绣投降后说车少物重，请让士兵披着甲走过你的营地。你答应了，他就此发难，你的长子死在那一仗。",
    ],
    weighs: "两次吃亏，都是离对方太近时才发现有诈，黄盖偏偏要做前锋。可那两回你毫无防备，这一回中间还隔着一条江。",
    note: "《江表传》没有写你读信时想起过谁。拿旧事来对照，是编排。张绣借口移营，见于裴注引《吴书》。",
    sources: ["tian", "armoured", "son"],
  },
};

type Answers = Record<string, string>;
export function probed(bank: Bank, answers: Answers): Probe | null {
  const { id, options } = probes[bank];
  return options.find(option => option.label === answers[id])?.probe ?? null;
}
/** The matters this bank did not look into before its order. */
export function unasked(bank: Bank, answers: Answers): Probe[] {
  const heard = probed(bank, answers);
  return probes[bank].options.map(option => option.probe).filter(probe => probe !== heard);
}

// What the reader expects of the letter, asked on both banks. The review sets
// the two side by side. It is never scored.
export const judgments = {
  south: {
    id: "red-cliffs-south-forecast",
    question: "依你看，曹操读了信会怎样？",
    options: [
      { label: "会信，让黄盖的船靠近", trusts: true, reason: "他兵多，又刚受了刘琮的降，得了荆州水军，再来一个降将，并不稀奇。可人越是得意，身边越会有人提醒他小心。",
        weighs: "曹操会信。照这样想，船能驶到近处，火攻才有成算。可他若只是假装相信，黄盖就是驶进了圈套。" },
      { label: "会起疑，不许船靠近", trusts: false, reason: "隔着江对峙，敌将忽然来投，谁都会多想一层。可他若拒绝，往后江东还有谁敢来降？",
        weighs: "曹操会起疑。照这样想，信送出去也未必管用。可就算他起疑，只要没有当场拒绝，船就还有机会靠近。" },
    ],
  },
  north: {
    id: "red-cliffs-north-judgment",
    question: "依你看，这封信更像哪一种？",
    options: [
      { label: "更像真降", trusts: true, reason: "对方兵少，前锋倒戈又能立功。可一封信能说清来降的好处，却不能证明船上载的是什么。",
        weighs: "更像真降。照这样想，重赏能换来一支倒戈的前锋。可若看错了，靠过来的就是敌人的船。" },
      { label: "更像有诈", trusts: false, reason: "前锋最容易靠近你的船队。可真心来降的人，也只有这时候才有机会，单凭这一点还不能断定。",
        weighs: "更像有诈。照这样想，该先拦住他的船。可若他是真降，这一拦，就可能让他暴露在周瑜面前。" },
    ],
  },
} as const;
export function judged(bank: Bank, answers: Answers) {
  const { id, options } = judgments[bank];
  return options.find(option => option.label === answers[id]) ?? null;
}

type Item = Entry<FireSource> & { needs?: Probe };
export const files: Record<Bank, Item[]> = {
  south: [
    { tab: "军情", label: "初战", from: 0, source: "clash", text: "两军遇上，曹军失利，退到江北。你在南岸。" },
    { tab: "军情", label: "刘备", from: 0, source: "generals", text: "他与你一同进兵。他打算怎样打，你没有把握。" },
    { tab: "军情", label: "曹军战船", from: 1, source: "few", text: "黄盖看见对岸的船首尾相接。一共多少艘，没有数目。" },
    { tab: "军情", label: "风向", from: 2, text: "交战那天刮什么风，你眼下不知道。" },
    { tab: "军情", label: "曹营疫病", from: 2, needs: "ill", source: "ill", text: "曹军中已经有人生病，病得多重没有记载。" },

    { tab: "军需", label: "你的兵力", from: 0, source: "generals", text: "你和程普分任左右督，各领一万人。《江表传》说一共选了三万人。" },
    { tab: "军需", label: "江东船粮", from: 0, grade: "未详", text: "出兵时孙权说船、粮已备齐。相持到现在还剩多少，史书没有写。" },
    { tab: "军需", label: "引火之物", from: 1, source: "load", text: "蒙冲斗舰几十艘，装满柴草，灌上油，外面用帷幕裹住。" },
    { tab: "军需", label: "江陵军实", from: 2, needs: "ill", source: "stores", text: "江陵存着军需，如今在曹操手里。还有多少，史书没有记。" },

    { tab: "文书", label: "请兵之言", from: 0, source: "request", text: "你在柴桑请领精兵三万，向孙权保证击破曹军。" },
    { tab: "文书", label: "孙权的嘱咐", from: 0, source: "trusted", text: "他说能办就果断去办。若不顺利，就回来找他，他亲自与曹操决战。" },
    { tab: "文书", label: "拟写的降书", from: 1, source: "vanguard", text: "黄盖打算自称前锋，说交战时见机投效。" },
    { tab: "文书", label: "旧事 · 降将", from: 2, needs: "takes", source: "wenpin", text: "文聘归降以后，曹操让他照旧领兵。" },
  ],
  north: [
    { tab: "军情", label: "初战", from: 0, source: "clash", text: "两军遇上，你的前军失利，退到江北。周瑜在南岸。" },
    { tab: "军情", label: "军中疫病", from: 0, source: "ill", text: "军中已经有人生病，病了多少没有记载。" },
    { tab: "军情", label: "刘备", from: 0, source: "together", text: "他与周瑜合兵，一同来迎战你。带了多少人，你没有确数。" },
    { tab: "军情", label: "周瑜兵力", from: REVEALED, source: "generals", text: "周瑜、程普分任左右督，各领一万人。史书没有写你当时知不知道这个数目。" },
    { tab: "军情", label: "黄盖", from: 1, text: "他带多少船、哪一天来，信里都没有说。" },

    { tab: "军需", label: "荆州水军", from: 0, source: "fleet", text: "刘表的水军归了你。史书说水陆兵力有数十万，确数不详。" },
    { tab: "军需", label: "大军口粮", from: 0, grade: "未详", text: "全军还有多少粮，这几篇传记都没有写。" },
    { tab: "军需", label: "江陵军实", from: 0, source: "stores", text: "江陵存着军需，已在你手里。存了多少，史书没有记。" },

    { tab: "文书", label: "黄盖来书", from: 0, source: "letter", text: "他说自己受孙家厚恩，但看清了大势，愿在交锋那天投效。" },
    { tab: "文书", label: "致孙权书", from: 0, source: "threat", text: "你写信给孙权，自称水军八十万。" },
    { tab: "文书", label: "旧事 · 官渡", from: 2, needs: "true", source: "xuyou", text: "许攸来投，身边的人怀疑他。荀攸、贾诩劝你听他的。" },
    { tab: "文书", label: "旧事 · 濮阳", from: 2, needs: "trick", source: "tian", text: "田氏假做内应，你进城后战败。" },
  ],
};
export function entriesFor(bank: Bank, tab: Tab, stage: number, heard: Probe | null) {
  return entriesAt(files[bank], tab, stage).filter(({ needs }: Item) => !needs || needs === heard || stage === REVEALED);
}

export const people = {
  south: {
    瑜: { name: "周瑜", role: "你", x: 50, y: 47, from: 0 },
    权: { name: "孙权", role: "在后方", x: 50, y: 9, from: 0 },
    盖: { name: "黄盖", role: "部将", x: 15, y: 32, from: 0 },
    普: { name: "程普", role: "右督", x: 15, y: 72, from: 0 },
    肃: { name: "鲁肃", role: "赞军校尉", x: 50, y: 88, from: 0 },
    备: { name: "刘备", role: "盟军", x: 85, y: 72, from: 0 },
    操: { name: "曹操", role: "在北岸", x: 85, y: 20, from: 0 },
  },
  north: {
    操: { name: "曹操", role: "你", x: 50, y: 47, from: 0 },
    盖: { name: "黄盖", role: "写信的人", x: 50, y: 88, from: 0 },
    瑜: { name: "周瑜", role: "在南岸", x: 15, y: 66, from: 0 },
    肃: { name: "鲁肃", role: "信中提到", x: 15, y: 20, from: 1 },
    权: { name: "孙权", role: "江东之主", x: 85, y: 66, from: 0 },
    备: { name: "刘备", role: "与周瑜合兵", x: 85, y: 20, from: 0 },
  },
} satisfies Record<Bank, Record<string, Figure>>;
export type Person = "操" | "瑜" | "盖" | "权" | "普" | "肃" | "备";
export const ties: Record<Bank, Tie<Person, FireSource>[]> = {
  south: [
    { pair: ["瑜", "权"], label: "事之如兄", source: "elder", from: 0, text: "母亲让他把你当兄长看待。这次他把大军交给了你。" },
    { pair: ["瑜", "盖"], label: "献计的人", source: "few", from: 1, text: "他是你的部将，来向你献计。" },
    { pair: ["盖", "权"], label: "历事孙家", source: "served", from: 0, text: "孙坚死后，他先后跟随孙策和孙权。" },
    { pair: ["瑜", "普"], label: "不睦", source: "discord", from: 0, text: "你待人宽厚，唯独和程普不和。" },
    { pair: ["瑜", "肃"], label: "指囷之交", source: "granary", from: 0, text: "你曾向鲁肃借粮，他指着一仓米全给了你。" },
    { pair: ["瑜", "备"], label: "合兵", source: "tooFew", from: 0, text: "他来见过你，嫌三万人太少。" },
    { pair: ["操", "权"], label: "以兵相胁", source: "threat", from: 0, text: "曹操写信给孙权，自称有水军八十万。" },
  ],
  north: [
    { pair: ["操", "盖"], label: "致书请降", source: "vanguard", from: 0, text: "他说交锋那天会做前锋，见机投效。" },
    { pair: ["盖", "权"], label: "自称受恩", source: "favour", from: 0, text: "他在信里说，孙家待他不薄。" },
    { pair: ["盖", "瑜"], label: "信中贬损", source: "minds", from: 1, text: "他说周瑜见识浅，不明白大势。" },
    { pair: ["盖", "肃"], label: "信中贬损", source: "minds", from: 1, text: "他把鲁肃和周瑜并提，说两人都没有想通。" },
    { pair: ["操", "权"], label: "两家联姻", source: "marriage", from: 0, text: "孙策在世时，你把侄女嫁给他的弟弟，又为儿子娶了孙贲的女儿。" },
    { pair: ["备", "瑜"], label: "合兵", source: "together", from: 0, text: "刘备与周瑜、程普一同进兵。" },
  ],
};
export function tiesFor(bank: Bank, person: Person, stage: number) {
  return tiesAt(ties[bank], person, stage);
}

/** Cao Cao's order at Jiangling, taken up again as his fleet lies on the north bank. */
export function jianglingMemory(answers: Answers, orderId: string) {
  const order = answers[orderId];
  if (!order || order === "skip") return null;
  return order === "顺江东下，继续进兵"
    ? "在江陵，你坐在曹操的位子上，下令东下。如今船队停在赤壁一带的北岸。"
    : "在江陵，你坐在曹操的位子上，选了先安顿荆州。史书里的曹操没有停，如今他的船队停在赤壁一带的北岸。";
}

// Belief and action are separate answers on the north bank, so the comparison
// keeps them apart. Keys: the forecast from the south, the reading, the order.
const comparisons: Record<string, string> = {
  "trust real accept": "两边的想法对得上。你估计曹操会信，自己坐在他的位子上，也信了，也答应了。",
  "trust ruse accept": "你料到了曹操会接受投降。可真坐在他的位子上，你虽然答应了，心里仍然存疑。",
  "trust real hold": "你估计曹操会信，自己坐在他的位子上，也觉得像真降，却没有放船过来。相信他，和放他靠近，是两回事。",
  "trust ruse hold": "你估计曹操会信，也会放行。自己坐在他的位子上，却没有信，也没有放行。",
  "doubt ruse hold": "两边的想法对得上。你估计曹操会起疑，自己坐在他的位子上，也起了疑，也拦住了船。",
  "doubt ruse accept": "你料到了曹操会起疑。可真坐在他的位子上，你虽然怀疑，还是答应了。起了疑，未必就会拒绝。",
  "doubt real hold": "你料到了曹操不会让船靠近，缘由却不一样。自己坐在他的位子上，你觉得像真降，只是不肯冒这个险。",
  "doubt real accept": "你估计曹操会起疑，也会拦船。自己坐在他的位子上，却信了，也答应了。",
};

/** The reader has sat on both banks, in either order. The answers are set side by side, never scored. */
export function bankContrast(answers: Answers, northSeat: { id: string; options: readonly { label: string }[] }) {
  const forecast = judged("south", answers);
  const reading = judged("north", answers);
  const order = northSeat.options.findIndex(option => option.label === answers[northSeat.id]);
  if (!forecast && !reading && order < 0) return null;
  const accepts = order === 0;
  const south = forecast && `坐在周瑜的位子上，你估计曹操${forecast.trusts ? "会信，会让黄盖的船靠近" : "会起疑，不许黄盖的船靠近"}。`;
  const read = reading && `觉得这封信${reading.label}`;
  const did = order < 0 ? null : accepts ? "许了重赏，让他照约来降" : "没有让他的船队靠近";
  const but = reading && order >= 0 && reading.trusts !== accepts ? "却" : "";
  const north = (read || did) && `坐在曹操的位子上，你${[read, did && but + did].filter(Boolean).join("，")}。`;
  const turn = forecast && reading && order >= 0
    ? comparisons[[forecast.trusts ? "trust" : "doubt", reading.trusts ? "real" : "ruse", accepts ? "accept" : "hold"].join(" ")]
    : null;
  return { south, north, turn };
}
