import type { ChaisangSource } from "./chaisangSources.ts";

// 赤壁第四幕孙权一席的四个镜头。Every entry carries the first shot in which
// Sun Quan could know it. REVEALED holds what the sources only tell afterwards.
export const shots = [
  { name: "来信", title: "上游来信" },
  { name: "议事", title: "谁值得相信" },
  { name: "私谈", title: "檐下私谈" },
  { name: "下令", title: "由你下令" },
] as const;
export const REVEALED = shots.length;

type Card = {
  name: string; stance: string; text: string; tie: string;
  sources: ChaisangSource[]; note?: string;
};
export const voices: Card[] = [
  {
    name: "张昭", stance: "迎曹",
    text: "曹操挟天子之名，抵抗他名分上更不顺。长江天险，如今曹军也有战船。兵力又相差太远。",
    tie: "八年前兄长去世，把你托付给他。你悲伤得无法理事，是他扶你上马，让众人知道该追随谁。",
    sources: ["zhang", "ships", "odds", "horse"],
    note: "领头的人是张昭，这依据《资治通鉴》和裴注。《周瑜传》正文只写「议者」，《鲁肃传》写「诸将」，都没有点名。",
  },
  {
    name: "鲁肃", stance: "一言不发",
    text: "满座都劝你迎曹，只有他没有开口。",
    tie: "他早就劝过你立足江东、静观天下。张昭却嫌他年少粗疏，说他不可用。",
    sources: ["silent", "tripod", "slight"],
  },
  {
    name: "诸葛亮", stance: "联刘抗曹",
    text: "曹军远来疲惫，北方人不习水战，荆州人也未必真心归附。请你派猛将领兵数万，与刘备合力。",
    tie: "他替刘备求援，自有立场。他的兄长诸葛瑾，正在你的帐下。",
    sources: ["together", "weary", "unwilling", "friend"],
    note: "他见你是在群臣议事之前还是之后，各书写法不同。《资治通鉴》排在曹操来信之前。",
  },
  {
    name: "周瑜", stance: "不在座中",
    text: "他奉命去了鄱阳，还不知道会上说了什么。",
    tie: "他是兄长孙策的同年挚友。母亲让你把他当兄长看待。",
    sources: ["recall", "comrade", "elder"],
    note: "《周瑜传》正文没有提他当时外出。《鲁肃传》写明他在鄱阳，裴松之也采信这一说。",
  },
];

export const perils: { text: string; source: ChaisangSource }[] = [
  { text: "北方还没安定，马超、韩遂仍在关西，是曹操的后患。", source: "rear" },
  { text: "放下鞍马，改用舟船，不是中原人的长处。", source: "boats" },
  { text: "正当严寒，战马缺少草料。", source: "fodder" },
  { text: "士兵远道而来，水土不服，一定会生病。", source: "illness" },
];

// A side choice. Like every answer here, it is recalled and never changes events.
export const recallChoice = {
  id: "red-cliffs-recall-zhou-yu",
  question: "鲁肃劝你追回周瑜。等不等他？",
  options: [
    { label: "派人追召，等他回来再议", reason: "多等一个人，就多一种判断。可你等待的时候，曹军也在往下游来。" },
    { label: "不等了，凭眼前的人定夺", reason: "早一天定下来，就早一天准备。可座中公开说话的人，几乎都劝你迎曹。" },
  ],
} as const;

export type Grade = "足" | "紧" | "告急" | "将尽" | "未详";
export const grades: Grade[] = ["足", "紧", "告急", "将尽"];
export const tabs = ["军情", "军需", "人物", "文书"] as const;
export type Tab = typeof tabs[number];
type Entry = {
  tab: Exclude<Tab, "人物">; label: string; text: string; from: number; until?: number;
  source?: ChaisangSource; grade?: Grade;
};
export const dossier: Entry[] = [
  { tab: "军情", label: "曹军", from: 0, source: "fleet", text: "刘琮已降，荆州水军归了曹操。来信自称水军八十万，虚实不明。" },
  { tab: "军情", label: "长江", from: 1, source: "ships", text: "群臣说，曹军水陆并进，长江天险已由两家共有。" },
  { tab: "军情", label: "刘备", from: 1, source: "allies", text: "诸葛亮自报，关羽水军等有精甲万人，刘琦的江夏兵也不下万人。" },
  { tab: "军情", label: "关西", from: 3, source: "rear", text: "周瑜提醒，马超、韩遂还在曹操背后。" },
  { tab: "军情", label: "兵力", from: REVEALED, source: "count", text: "周瑜当夜估算，北方兵十五六万，荆州降兵七八万。" },

  { tab: "军需", label: "江东船粮", from: 0, until: REVEALED, grade: "未详", text: "议战以前备了多少船和粮，史书没有记载。" },
  { tab: "军需", label: "江东船粮", from: REVEALED, grade: "足", source: "ready", text: "孙权当夜说，三万人已经选好，船、粮和战具都已备齐。" },
  { tab: "军需", label: "曹军粮食", from: 0, grade: "未详", text: "曹军带了多少粮，还能吃多久，这几篇传记都没有写。" },
  { tab: "军需", label: "曹军草料", from: 0, until: 3, grade: "未详", text: "眼下没有人说起。" },
  { tab: "军需", label: "曹军草料", from: 3, grade: "紧", source: "fodder", text: "周瑜判断，严寒时节战马缺草。这是他的估计，不是曹营的账目。" },
  { tab: "军需", label: "曹军战船", from: 1, source: "ships", text: "群臣说，刘表留下的蒙冲斗舰数以千计，都到了曹操手里。" },
  { tab: "军需", label: "曹军士卒", from: 1, source: "weary", text: "诸葛亮说他们远来疲惫，曾一日一夜追赶三百多里。" },

  { tab: "文书", label: "曹操来信", from: 0, source: "letter", text: "你拿给群臣看，在座的人无不变色。" },
  { tab: "文书", label: "旧事 · 索要人质", from: 1, source: "hostage", text: "六年前，曹操来书要你送人质。张昭、秦松等犹豫不决，周瑜劝你不送。" },
  { tab: "文书", label: "诸葛亮请命", from: 1, source: "envoy", text: "刘备到夏口后，诸葛亮自请来江东求援。" },
  { tab: "文书", label: "周瑜请兵", from: 3, source: "request", text: "他请领精兵三万，进驻夏口。" },
  { tab: "文书", label: "斫案之令", from: REVEALED, source: "desk", text: "孙权拔刀砍案，不许再有人说迎曹。" },
];
export function entriesFor(tab: Tab, stage: number) {
  return dossier.filter(item => item.tab === tab && item.from <= stage && stage < (item.until ?? Infinity));
}

// Positions are percentages of the diagram. Kinship and old quarrels are
// recorded facts. No line here claims to explain how somebody voted.
export const people = {
  权: { name: "孙权", role: "你", x: 50, y: 47, from: 0 },
  操: { name: "曹操", role: "来信的人", x: 50, y: 9, from: 0 },
  昭: { name: "张昭", role: "长史", x: 15, y: 32, from: 1 },
  肃: { name: "鲁肃", role: "宾客", x: 15, y: 66, from: 1 },
  瑜: { name: "周瑜", role: "中护军", x: 50, y: 88, from: 1 },
  亮: { name: "诸葛亮", role: "刘备使者", x: 85, y: 72, from: 1 },
  瑾: { name: "诸葛瑾", role: "亮之兄", x: 85, y: 47, from: 1 },
  贲: { name: "孙贲", role: "豫章太守", x: 85, y: 20, from: 1 },
  普: { name: "程普", role: "老将", x: 15, y: 88, from: 3 },
} as const;
export type Person = keyof typeof people;
export const ties: { pair: [Person, Person]; label: string; text: string; source: ChaisangSource; from: number }[] = [
  { pair: ["权", "操"], label: "两家联姻", source: "marriage", from: 0, text: "孙策在世时，曹操把侄女嫁给你的弟弟孙匡，又为儿子曹彰娶了孙贲的女儿。" },
  { pair: ["权", "昭"], label: "兄长所托", source: "entrust", from: 1, text: "孙策临终把你托付给张昭，他率群臣拥立你。" },
  { pair: ["权", "瑜"], label: "事之如兄", source: "elder", from: 1, text: "周瑜与孙策同年相友，母亲让你以兄长之礼待他。" },
  { pair: ["权", "肃"], label: "周瑜所荐", source: "recommend", from: 1, text: "周瑜把鲁肃推荐给你，劝你不要放他离开。" },
  { pair: ["昭", "肃"], label: "旧有嫌隙", source: "slight", from: 1, text: "张昭嫌鲁肃不够谦逊，屡次说他年少粗疏，不可任用。" },
  { pair: ["瑜", "肃"], label: "指囷之交", source: "granary", from: 1, text: "周瑜曾向鲁肃借粮。鲁肃家有两仓米，指着其中一仓全给了他。" },
  { pair: ["肃", "瑾"], label: "朋友", source: "friend", from: 1, text: "鲁肃见到诸葛亮，先说自己是他兄长子瑜的朋友，两人就此定交。" },
  { pair: ["亮", "瑾"], label: "兄弟异主", source: "brother", from: 1, text: "诸葛瑾早已投到你的帐下，弟弟却为刘备而来。兄弟关系见后来诸葛瑾出使的记载。" },
  { pair: ["权", "瑾"], label: "帐下宾客", source: "jin", from: 1, text: "孙策去世后，诸葛瑾经人推荐来投，与鲁肃等人同受礼遇。" },
  { pair: ["权", "贲"], label: "堂兄", source: "ben", from: 1, text: "孙贲是你的堂兄，镇守豫章，柴桑就在他的郡内。" },
  { pair: ["操", "贲"], label: "儿女亲家", source: "ben", from: 1, text: "孙贲的女儿嫁给了曹操的儿子。" },
  { pair: ["瑜", "普"], label: "不睦", source: "discord", from: 3, text: "诸将中程普年纪最长，史书说周瑜待人宽厚，唯独与程普不和。" },
];
export function tiesFor(person: Person, stage: number) {
  return ties.filter(({ pair, from }) => from <= stage && pair.includes(person));
}

export function recallMemory(answers: Record<string, string>) {
  const picked = answers[recallChoice.id];
  return recallChoice.options.find(option => option.label === picked) ?? null;
}

// Act five looks back at what the reader picked, and says plainly that the
// fleet on the river comes from the record. Skipped questions stay silent.
export function chaisangMemory(answers: Record<string, string>, choiceId: string) {
  const order = answers[choiceId];
  if (!order || order === "skip") return null;
  const war = order === "与刘备合兵迎战";
  const waited = answers[recallChoice.id] === recallChoice.options[0].label;
  const recalled = recallMemory(answers)
    ? waited ? "你等回来的周瑜，" : "你没打算等周瑜。如今领军的正是他，他" : "周瑜";
  return war ? `在柴桑，你选了迎战。${recalled}与程普率水军逆江迎战。`
    : `在柴桑，你选了迎曹。史书里的孙权走了另一条路，${recalled}与程普率水军逆江迎战。`;
}
