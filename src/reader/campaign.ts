import type { BattleSide } from "./liuBeiItinerary.ts";
import type { Citation } from "./council.ts";
import { chaisangSources } from "./chaisangSources.ts";
import { fireSources } from "./fireSources.ts";
import { jianglingSources } from "./jianglingSources.ts";
import { retreatSources } from "./retreatSources.ts";
import { siegeSources } from "./siegeSources.ts";
import { recallMemory } from "./chaisang.ts";
import { judgment } from "./jiangling.ts";
import { judged } from "./fire.ts";
import { siegeSeats, weighings as siegeWeighings } from "./siege.ts";
import { weighings as retreatWeighings } from "./retreat.ts";
import { foreseen, type Answers } from "./weighing.ts";
import { stages } from "./redCliffs.ts";

// The review of the whole campaign. It repeats what the reader thought and
// ordered beside the record, names the seat, and never scores either one.
const said = (text: string | undefined) => text ?? null;
const views: Record<string, { forecast: (answers: Answers) => string | null; record: string }> = {
  [stages[0].choice!.choiceId]: {
    forecast: answers => said(foreseen(retreatWeighings.dangyang.forecast, answers)?.said),
    record: "曹操丢下辎重，轻装来追，在长坂追上了刘备。",
  },
  [stages[1].choice!.choiceId]: {
    forecast: answers => said(foreseen(retreatWeighings.changban.forecast, answers)?.said),
    record: "孙权派鲁肃来联络。要不要开战，他当时还没有定。",
  },
  [stages[2].choice!.choiceId]: {
    forecast: answers => said(judgment(answers)?.said),
    record: "孙权没有杀刘备，与他合兵抵抗。",
  },
  [stages[3].choice!.choiceId]: {
    forecast: answers => said(recallMemory(answers)?.label),
    record: "孙权召回了周瑜，让他领兵。",
  },
  [stages[4].seats![0].id]: {
    forecast: answers => {
      const picked = judged("south", answers);
      return picked && (picked.trusts ? "曹操会信，让黄盖的船靠近" : "曹操会起疑，不许船靠近");
    },
    record: "曹操许了重赏，也说怕其中有诈。黄盖的船靠近后点了火。",
  },
  [stages[4].seats![1].id]: {
    forecast: answers => {
      const picked = judged("north", answers);
      return picked && "这封信" + picked.label;
    },
    record: "降书是计。船被烧了，曹操退回北方。",
  },
  [siegeSeats[0].id]: {
    forecast: answers => said(foreseen(siegeWeighings.outside.forecast, answers)?.said),
    record: "关羽截断了江陵往北的路，刘备也取了江南四郡。",
  },
  [siegeSeats[1].id]: {
    forecast: answers => said(foreseen(siegeWeighings.inside.forecast, answers)?.said),
    record: "曹仁守了一年多，最后弃城离开。",
  },
};
export function viewOf(id: string, answers: Answers) {
  const { forecast, record } = views[id];
  // At Chaisang the side choice is whether to hear Zhou Yu, not a forecast.
  return { label: id === stages[3].choice!.choiceId ? "你先前" : "你的估计", thought: forecast(answers), record };
}

/** Three times someone had to choose whether to leave people behind. */
export function leftBehind(answers: Answers) {
  const [dangyang] = stages;
  const rows = [
    { id: dangyang.choice!.choiceId, index: 0, side: "liu" as BattleSide, seat: "刘备", people: "跟来的十几万人",
      kept: dangyang.choice!.decision.options.find(option => option.chosen)!.label, yes: "没有丢下他们", no: "选了先走" },
    ...siegeSeats.map(({ id, side, name, options }) => ({
      id, index: 5, side: side as BattleSide, seat: name, people: name === "周瑜" ? "困在夷陵的一千人" : "困在城下的三百人",
      kept: options[0].label as string, yes: "亲自去救", no: "没有去救",
    })),
  ].flatMap(row => {
    const order = answers[row.id];
    return !order || order === "skip" ? [] : [{ ...row, stayed: order === row.kept, did: order === row.kept ? row.yes : row.no }];
  });
  if (rows.length < 2) return null;
  const stayed = rows.filter(row => row.stayed).length;
  const line = stayed === rows.length ? "每一次，你都没有丢下他们。换来的结果却各不相同。"
    : stayed === 0 ? "每一次，你都先顾大局。被留下的人，也就成了代价。"
    : "有时你留下，有时你放手。换了位子，轻重也跟着变了。";
  return { rows, line };
}

export const ledger: { side: BattleSide; before: string; gained: string; paid: string; sources: Citation[] }[] = [
  {
    side: "liu",
    before: "寄居荆州，驻在樊城。",
    gained: "江南四郡和公安，其中三郡的赋税拿来补充军资。刘表的旧部陆续来投，部下后来推他做荆州牧。",
    paid: "长坂丢了人马辎重，两个女儿被俘。立足的地方，也成了日后争执的由头。",
    sources: [retreatSources.guest, retreatSources.spoils, siegeSources.four, siegeSources.taxes, siegeSources.shore, siegeSources.pastor],
  },
  {
    side: "cao",
    before: "刘琮归降，没有打仗就得了荆州和水军。",
    gained: "乐进守着襄阳，北面还在手里。第二年春天，他又在谯县造船练水军。",
    paid: "军中大疫，吏士死了很多。江陵守了一年多，最后放弃。",
    sources: [siegeSources.yuejin, siegeSources.boats, siegeSources.dead, siegeSources.grieving],
  },
  {
    side: "sun",
    before: "在柴桑观望，群臣大多劝他迎曹。",
    gained: "保住江东，又得了江陵。周瑜做南郡太守。",
    paid: "合肥没有打下来，江陵打了一年多，死伤很多。身边多了刘备这个强邻。",
    sources: [retreatSources.undecided, siegeSources.year, siegeSources.hefei, siegeSources.dragon],
  },
];

type Step = { index: number; side: BattleSide; text: string; source: Citation };
export const threads: { name: string; line: string; steps: Step[] }[] = [
  {
    name: "江陵的军需", line: "从第一幕到最后一幕，三方争的都是同一座城。",
    steps: [
      { index: 0, side: "liu", text: "刘备想去江陵，曹操怕他先占，丢下辎重来追。", source: retreatSources.light },
      { index: 2, side: "cao", text: "曹操得了江陵。贾诩劝他先用荆州的物产养兵安民。", source: jianglingSources.advice },
      { index: 5, side: "sun", text: "轮到周瑜来攻。刘备提醒他，城里粮多，曹仁不好对付。", source: siegeSources.bargain },
      { index: 5, side: "cao", text: "曹仁守了一年多才走。", source: siegeSources.year },
    ],
  },
  {
    name: "荆州的人", line: "州郡一夜易主，人却各走各的路。",
    steps: [
      { index: 0, side: "liu", text: "十几万人跟着刘备南下，一天只走十几里。", source: retreatSources.crowd },
      { index: 1, side: "liu", text: "徐庶的母亲被俘，他离开刘备，去了曹营。", source: retreatSources.xushu },
      { index: 2, side: "cao", text: "文聘归降，做了江夏太守，仍旧统领本部兵马。", source: fireSources.wenpin },
      { index: 5, side: "liu", text: "许多归了曹军的刘表旧部，后来又去投刘备。", source: siegeSources.shore },
    ],
  },
  {
    name: "孙刘之间", line: "同盟从一句劝告开始，到分地时已经有了裂痕。",
    steps: [
      { index: 1, side: "liu", text: "鲁肃在长坂劝刘备派人去江东。", source: retreatSources.counsel },
      { index: 3, side: "sun", text: "孙权听完两边的话，决定出兵。", source: chaisangSources.sent },
      { index: 4, side: "sun", text: "刘备去见周瑜，嫌三万人太少。", source: fireSources.tooFew },
      { index: 5, side: "sun", text: "刘备拿张飞和一千人，换走周瑜两千人。", source: siegeSources.bargain },
      { index: 5, side: "liu", text: "周瑜分给刘备江南岸的土地，刘备嫌少。", source: siegeSources.shore },
    ],
  },
];

export const accounts: { text: string; source: Citation }[] = [
  { text: "《武帝纪》写曹操与刘备交战不利，又遇上大疫。没有提周瑜，也没有提火攻。", source: fireSources.retreat },
  { text: "《周瑜传》把火攻写得最细，功劳归周瑜和黄盖。", source: fireSources.gazing },
  { text: "《先主传》说刘备与吴军合力，烧了曹军的船。", source: siegeSources.burned },
  { text: "裴松之说，两国的史官各自夸耀本国的功劳。这几篇却出自同一人之手，说法还互相矛盾，不合写史的体例。他原本是在议论，两家联合究竟是谁的主意。", source: siegeSources.bothSides },
];
