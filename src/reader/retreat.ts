import { tiesAt, type Card, type Figure, type Tab, type Tie } from "./council.ts";
import type { RetreatSource } from "./retreatSources.ts";
import { entriesHeard, foreseen, probed, type Answers, type NeedingEntry, type Weighing } from "./weighing.ts";

// 赤壁第一、二幕，都坐在刘备的位子上。At Dangyang he cannot know that Cao Cao
// has dropped his baggage. At Changban he cannot know whether Sun Quan will fight.
export type Retreat = "dangyang" | "changban";
export const retreats = {
  dangyang: {
    dateline: "208 年九月 · 当阳南撤",
    shots: [
      { name: "急报", title: "荆州已经降了" },
      { name: "过城", title: "跟来的人越来越多" },
      { name: "掂量", title: "追兵离你有多远" },
      { name: "下令", title: "由你下令" },
    ],
  },
  changban: {
    dateline: "208 年九月 · 长坂问路",
    shots: [
      { name: "断后", title: "只剩几十骑" },
      { name: "失散", title: "谁还在身边" },
      { name: "来客", title: "你打算去哪里" },
      { name: "下令", title: "由你下令" },
    ],
  },
} as const;
export const REVEALED = 4;

export function lastBeat(act: Retreat, shot: number) {
  return { dangyang: [0, 2, 1, 1], changban: [0, 2, 1, 0] }[act][shot];
}

export const cityVoices: Card<RetreatSource>[] = [
  {
    beat: 0, name: "诸葛亮", stance: "劝你攻下襄阳",
    text: "他说，攻打刘琮，荆州就能到手。",
    tie: "你说过，有了他，就像鱼有了水。这一次你没有听他的。",
    sources: ["seize", "water"],
  },
  {
    beat: 0, name: "部下", stance: "劝你劫走刘琮",
    text: "动身以前，你召集部下商量。有人劝你带上刘琮和荆州的官兵，直接南下江陵。你说刘表临终把孤儿托付给你，背弃信义来救自己，死后没脸见他。",
    tie: "裴注只写「或劝」，没有记下是谁。",
    sources: ["kidnap"],
    note: "《先主传》正文只记诸葛亮在襄阳的话。劫持刘琮的提议见于《汉魏春秋》，两件事不在同一个时候。",
  },
];

export const stragglers: Card<RetreatSource>[] = [
  {
    beat: 0, name: "赵云", stance: "有人说他投了北边",
    text: "你把手戟掷向说这话的人。没过多久，赵云回来了，怀里抱着你的幼子，甘夫人也由他护着脱了险。",
    tie: "你说，子龙不会丢下我。",
    sources: ["zilong", "infant"],
    note: "救出母子见于《赵云传》正文，掷手戟见于裴注引《云别传》。",
  },
  {
    beat: 1, name: "徐庶", stance: "向你辞行",
    text: "他指着自己的心口说，本想凭它帮你成就大业。如今母亲落在曹军手里，心已经乱了，留下也没有用处。",
    tie: "他从樊城就跟着你南下。说完这番话，他去了曹营。",
    sources: ["xushu"],
  },
  {
    beat: 2, name: "诸葛亮", stance: "还在你身边",
    text: "他和张飞、赵云等几十骑，跟着你冲了出来。",
    tie: "他是随你从樊城南撤的。",
    sources: ["rout"],
  },
];

/** Lu Su's case for the east, heard by every reader. */
export const luCase = [
  "孙权占着江东六郡，兵精粮多，英才都来归附。",
  "吴巨只是个平常人，又远在边郡，早晚会被人吞并。",
  "不如派一个心腹去江东，两家结好，共同成事。",
];

type Act = "speed" | "city" | "wuju" | "sun";
export type Matter = Act;
export const weighings: { dangyang: Weighing<"speed" | "city", RetreatSource>; changban: Weighing<"wuju" | "sun", RetreatSource> } = {
  dangyang: {
    probe: {
      id: "red-cliffs-dangyang-probe",
      question: "下令以前，你先想清哪一件？",
      options: [
        { label: "曹操会来得多快", probe: "speed" },
        { label: "到了江陵能不能守", probe: "city" },
      ],
    },
    matters: {
      speed: {
        title: "曹操会来得多快",
        points: [
          "八年前你在徐州，料定曹操正与袁绍对峙，抽不开身。",
          "候骑忽然来报，说他亲自来了。你还不信，带几十骑出去看，望见了他的旗帜，只好丢下部众逃走。",
          "这一次，曹操到了宛城，你才得到消息。",
        ],
        weighs: "曹操两次都来得比你料想的快。照这样看，十几万人走不脱。可他这回带着大军，还要去襄阳受降，未必立刻就能分兵追你。",
        note: "徐州那一次见于裴注引《魏书》。由你在路上想起它，是编排。",
        sources: ["scout", "sudden"],
      },
      city: {
        title: "到了江陵能不能守",
        points: [
          "十二年前你在徐州，带兵出去抵挡袁术，吕布趁机来袭下邳。",
          "下邳守将曹豹反叛，把吕布迎了进去。你的妻子儿女被俘，你只好转去海西。",
          "这一次，江陵是刘表的城，刘琮又已经请降。城里的人听谁的，你不知道。",
        ],
        weighs: "城里的人不向着你，城墙再高也守不住。带少数人赶去，未必进得了门。可江陵有军需，又有关羽的船来会合，早到一天，就多一分站稳的把握。",
        note: "下邳的事见于《先主传》正文。谁在守江陵、肯不肯开门，史书都没有写。由你在路上想起它，是编排。",
        sources: ["xiapi", "surrendered"],
      },
    },
    forecast: {
      id: "red-cliffs-dangyang-forecast",
      question: "依你看，曹操到了襄阳会怎么做？",
      options: [
        { label: "先安顿襄阳，再带大军南下", said: "曹操会先安顿襄阳，再带大军南下",
          reason: "刘琮刚降，人心还没有定，大军远来也要休整。可江陵的军需摆在那里，他未必肯等。",
          weighs: "曹操会先停在襄阳。照这样想，你还有时间带着众人走。可要是料错了，追兵会直接撞上百姓。" },
        { label: "丢下辎重，轻装来追", said: "曹操会丢下辎重，轻装来追",
          reason: "江陵的军需，谁先到就归谁。可他刚进荆州，带少数人深入，也要冒险。",
          weighs: "曹操会轻装来追。照这样想，抢先走才有可能赶到江陵。可追兵越快，被你丢下的人就越危险。" },
      ],
    },
  },
  changban: {
    probe: {
      id: "red-cliffs-changban-probe",
      question: "答复鲁肃以前，你先掂量哪一边？",
      options: [
        { label: "吴巨那边靠得住吗", probe: "wuju" },
        { label: "孙权那边靠得住吗", probe: "sun" },
      ],
    },
    matters: {
      wuju: {
        title: "吴巨那边靠得住吗",
        points: [
          "他和你有旧交。",
          "他的苍梧太守，是刘表派去做的。如今刘表死了，荆州也降了，他没有了靠山。",
          "苍梧远在南边，离曹操远，离你也远。",
        ],
        weighs: "吴巨与你有旧，又离曹操很远，去了能喘一口气。可他自己也没了靠山，你只带几十骑去，往后很难再回来。",
        note: "派吴巨去苍梧见于《士燮传》。你当时怎样估量他，史书没有写。由你来掂量，是编排。",
        sources: ["friend", "appointed"],
      },
      sun: {
        title: "孙权那边靠得住吗",
        points: [
          "诸葛亮早就说过，孙权可以引为外援，不能去图谋他。",
          "可今年春天，孙权才攻打过刘表的江夏守将黄祖。你当时正寄居在刘表那里。",
          "鲁肃劝你联手。孙权肯出多少兵，他没有提。",
        ],
        weighs: "孙权有兵有粮，离得也近，联手才有翻身的机会。可他刚和荆州打过仗，肯不肯为你同曹操开战，鲁肃也没有给准话。",
        note: "诸葛亮的话出自隆中对。《鲁肃传》和《江表传》都没有记鲁肃在长坂许诺出兵。由你来对照这几件事，是编排。",
        sources: ["ally", "huangzu", "guest", "strong"],
      },
    },
    forecast: {
      id: "red-cliffs-changban-forecast",
      question: "鲁肃劝你联手。依你看，这是谁的主意？",
      options: [
        { label: "孙权已经拿定了主意", said: "孙权已经拿定主意，要和你联手",
          reason: "他是孙权派来的，说的也是孙权的意思。可派人来吊丧，和派兵来打仗，还差得很远。",
          weighs: "孙权已经拿定主意。照这样想，往东走就有援兵。可他若只是派人来探一探，你就得在江边空等。" },
        { label: "主要是鲁肃自己的主张", said: "这主要是鲁肃自己的主张",
          reason: "他说得恳切，出兵的事却没有准话。可他敢迎着败军赶来，背后总得有人点头。",
          weighs: "主要是鲁肃自己的主张。照这样想，到了江东，还得再说服孙权一次。可有他在里面说话，总比没有门路强。" },
      ],
    },
  },
};

type Item = NeedingEntry<Matter, RetreatSource>;
export const files: Record<Retreat, Item[]> = {
  dangyang: [
    { tab: "军情", label: "曹操", from: 0, source: "told", text: "你得到消息时，他已经到了宛城。" },
    { tab: "军情", label: "刘琮", from: 0, source: "surrendered", text: "他继承荆州以后，派人向曹操请降，没有告诉你。" },
    { tab: "军情", label: "刘琦", from: 0, source: "qi", text: "刘表的长子，在江夏做太守。他手里有多少兵，这时还没有写。" },
    { tab: "军情", label: "孙权", from: 0, source: "huangzu", text: "今年春天，他攻打刘表的江夏守将黄祖。如今他有什么打算，你没有消息。" },
    { tab: "军情", label: "关羽船队", from: 1, source: "crowd", text: "几百艘船走水路，约在江陵会合。走到哪里了，没有消息。" },
    { tab: "军情", label: "下邳旧事", from: 2, needs: "city", source: "xiapi", text: "你领兵在外，守将把吕布迎进了城。" },
    { tab: "军情", label: "徐州旧事", from: 2, needs: "speed", source: "scout", text: "你料定曹操来不了，他却亲自来了。" },

    { tab: "军需", label: "辎重", from: 1, source: "crowd", text: "几千辆车，和十几万人走在一起，一天只能走十几里。" },
    { tab: "军需", label: "口粮", from: 1, grade: "未详", text: "这么多人吃什么，还能吃几天，《先主传》没有写。" },
    { tab: "军需", label: "披甲的兵", from: 1, source: "hurry", text: "人虽然多，披甲能打仗的少。这是劝你先走的人说的，没有数目。" },
    { tab: "军需", label: "江陵军实", from: 0, source: "stores", text: "江陵存着军需。存了多少，史书没有记。" },

    { tab: "文书", label: "宋忠传话", from: 0, source: "told", text: "刘琮派宋忠来说明请降的事。这时曹操已在宛城。" },
    { tab: "文书", label: "旧事 · 刘表", from: 0, source: "guest", text: "刘表厚待你，却没有重用你。" },
  ],
  changban: [
    { tab: "军情", label: "曹军", from: 0, source: "bridge", text: "骑兵追到了长坂。张飞断后，拆了桥，他们没有敢靠近。" },
    { tab: "军情", label: "你的队伍", from: 0, source: "rout", text: "人马辎重都散了，你带着几十骑走脱。" },
    { tab: "军情", label: "关羽船队", from: 0, source: "crowd", text: "几百艘船还在水上。眼下没有消息。" },
    { tab: "军情", label: "刘琦", from: 0, source: "qi", text: "他在江夏做太守，没有随刘琮归降的消息。" },
    { tab: "军情", label: "孙权", from: 2, source: "counsel", text: "鲁肃说他占着六郡，兵精粮多。出不出兵，鲁肃没有说。" },
    { tab: "军情", label: "苍梧", from: 2, source: "friend", text: "太守吴巨与你有旧交，你原想去投奔他。" },

    { tab: "军需", label: "人马辎重", from: 0, grade: "将尽", source: "rout", text: "你身边只有几十骑。这是长坂当时的情形。" },
    { tab: "军需", label: "口粮", from: 0, grade: "未详", text: "逃出来的人带了多少粮，史书没有写。" },
    { tab: "军需", label: "江东军粮", from: 2, source: "counsel", text: "鲁肃说兵精粮多。这是他劝你时的话，不是账目。" },

    { tab: "文书", label: "鲁肃传话", from: 2, source: "strong", text: "他转达孙权的意思，劝你和孙权合力。" },
    { tab: "文书", label: "旧事 · 隆中", from: 2, needs: "sun", source: "ally", text: "诸葛亮说，孙权可以引为外援，不能去图谋。" },
    { tab: "文书", label: "旧事 · 苍梧", from: 2, needs: "wuju", source: "appointed", text: "刘表派吴巨去做苍梧太守。" },
  ],
};
export function entriesFor(act: Retreat, tab: Tab, stage: number, answers: Answers) {
  const heard: Matter | null = act === "dangyang" ? probed(weighings.dangyang.probe, answers) : probed(weighings.changban.probe, answers);
  return entriesHeard(files[act], tab, stage, REVEALED, heard);
}

export type Person = "备" | "亮" | "羽" | "飞" | "云" | "庶" | "琮" | "琦" | "表" | "操" | "肃" | "权" | "巨";
export const people: Record<Retreat, Partial<Record<Person, Figure>>> = {
  dangyang: {
    备: { name: "刘备", role: "你", x: 50, y: 47, from: 0 },
    表: { name: "刘表", role: "已故", x: 50, y: 9, from: 0 },
    琮: { name: "刘琮", role: "已经请降", x: 15, y: 9, from: 0 },
    琦: { name: "刘琦", role: "江夏太守", x: 85, y: 9, from: 0 },
    操: { name: "曹操", role: "从宛城来", x: 15, y: 47, from: 0 },
    亮: { name: "诸葛亮", role: "随你南撤", x: 85, y: 47, from: 0 },
    羽: { name: "关羽", role: "领船队", x: 30, y: 88, from: 0 },
    飞: { name: "张飞", role: "随军", x: 70, y: 88, from: 0 },
  },
  changban: {
    备: { name: "刘备", role: "你", x: 50, y: 47, from: 0 },
    飞: { name: "张飞", role: "断后", x: 15, y: 32, from: 0 },
    云: { name: "赵云", role: "护着幼子", x: 15, y: 66, from: 1 },
    庶: { name: "徐庶", role: "去了曹营", x: 50, y: 88, from: 1 },
    亮: { name: "诸葛亮", role: "在你身边", x: 85, y: 66, from: 0 },
    肃: { name: "鲁肃", role: "孙权使者", x: 85, y: 32, from: 2 },
    权: { name: "孙权", role: "在江东", x: 85, y: 9, from: 2 },
    巨: { name: "吴巨", role: "苍梧太守", x: 15, y: 9, from: 2 },
  },
};
export const ties: Record<Retreat, Tie<Person, RetreatSource>[]> = {
  dangyang: [
    { pair: ["备", "表"], label: "寄居荆州", source: "guest", from: 0, text: "刘表厚待你，却没有重用你。" },
    { pair: ["备", "琮"], label: "瞒着请降", source: "told", from: 0, text: "他向曹操请降，不敢告诉你。你派人去问，他才让宋忠来说。" },
    { pair: ["表", "琮"], label: "立为继承人", source: "heirs", from: 0, text: "刘表听了后妻的话，偏爱小儿子刘琮。" },
    { pair: ["琦", "表"], label: "不受喜爱", source: "heirs", from: 0, text: "刘表不喜欢长子刘琦。他后来离开襄阳，去做江夏太守。" },
    { pair: ["备", "操"], label: "领兵南下", source: "told", from: 0, text: "你得到消息时，他已经到了宛城。" },
    { pair: ["备", "亮"], label: "如鱼得水", source: "water", from: 0, text: "你用这句话安抚关羽和张飞。" },
    { pair: ["备", "羽"], label: "约在江陵", source: "crowd", from: 0, text: "你派他带几百艘船先走，到江陵会合。" },
    { pair: ["羽", "飞"], label: "以兄长相待", source: "brothers", from: 0, text: "关羽年长几岁，张飞把他当兄长。两人少年时就一同跟随你。" },
  ],
  changban: [
    { pair: ["备", "飞"], label: "托付断后", source: "bridge", from: 0, text: "你让他带二十骑挡住追兵。" },
    { pair: ["备", "云"], label: "信他不走", source: "zilong", from: 1, text: "有人说他投了曹操，你不信。" },
    { pair: ["备", "庶"], label: "母亲被俘", source: "xushu", from: 1, text: "他为了母亲离开你，去了曹营。" },
    { pair: ["备", "亮"], label: "同行", source: "rout", from: 0, text: "他和几十骑跟着你走脱。" },
    { pair: ["备", "巨"], label: "旧交", source: "friend", from: 2, text: "你原想去苍梧投奔他。" },
    { pair: ["肃", "权"], label: "奉命出使", source: "strong", from: 2, text: "他向你转达孙权的意思。" },
    { pair: ["肃", "亮"], label: "定交", source: "yours", from: 2, text: "鲁肃对他说，我是子瑜的朋友。子瑜是诸葛亮的兄长诸葛瑾，在孙权那里做事。" },
  ],
};
export function tiesFor(act: Retreat, person: Person, stage: number) {
  return tiesAt(ties[act], person, stage);
}

const STAY = "不丢下跟来的人";
const HURRY = "丢下大队，速行保江陵";
const EAST = "向东联络孙权";

/** The order at Dangyang, taken up again on the field at Changban. The same seat. */
export function dangyangMemory(answers: Answers, orderId: string) {
  return { [STAY]: "在当阳，你选了不丢下跟来的人。追兵到的时候，你们还在路上。",
    [HURRY]: "在当阳，你选了抢先去守江陵。史书里的刘备没有丢下众人，追兵就在长坂赶上了他们。" }[answers[orderId]] ?? null;
}
/** And once more at Jiangling, from Cao Cao's seat. */
export function jianglingRemembers(answers: Answers, orderId: string) {
  return { [STAY]: "在当阳，你坐在刘备的位子上，没有丢下跟来的人，江陵也就没能赶到。这一幕，你是曹操。",
    [HURRY]: "在当阳，你坐在刘备的位子上，选了抢先去守江陵。史书里的刘备没有这样走，江陵到了曹操手里。这一幕，你是曹操。" }[answers[orderId]] ?? null;
}

/** The forecast and the order at Dangyang are set apart from the record. Neither is scored. */
export function pursuitRecall(answers: Answers, orderId: string) {
  const picked = foreseen(weighings.dangyang.forecast, answers);
  const order = answers[orderId];
  if (!picked) return null;
  const waits = picked === weighings.dangyang.forecast.options[0];
  const did = order === STAY || order === HURRY ? order : null;
  const act = !did ? null : waits
    ? did === STAY ? "你以为还有时间，所以带着众人一起走。" : "你以为他会停下来，却还是选了先走。料想和下令，是两回事。"
    : did === STAY ? "你料到追兵会来得很快，仍然没有丢下众人。这不是没算到，是算到了还这样选。" : "你料到追兵会来得很快，所以选了先走。";
  return {
    then: `你估计${picked.said}。`,
    act,
    record: "史书里，曹操怕你先占江陵，丢下辎重轻装赶到襄阳。听说你已经过去，他又亲自带五千精骑急追，一天一夜走了三百多里。",
  };
}

/** The forecast at Changban, answered once Sun Quan's council is over. */
export function envoyRecall(answers: Answers, orderId: string) {
  const picked = foreseen(weighings.changban.forecast, answers);
  if (!picked) return null;
  const decided = picked === weighings.changban.forecast.options[0];
  return {
    then: `在长坂，你坐的是刘备的位子。那时你判断，${picked.said}。`,
    now: decided
      ? "孙权确实点了头，派鲁肃去联络刘备。可要不要和曹操开战，他到柴桑议事时还没有定，在座的人也大多劝他迎曹。"
      : "主意确实是鲁肃先提的。可没有孙权点头，他也来不了。要不要和曹操开战，孙权到柴桑议事时还没有定。",
    aside: answers[orderId] === EAST ? "你还选了往东联络孙权。诸葛亮带去的，正是一个还没有得到答复的请求。" : null,
  };
}
