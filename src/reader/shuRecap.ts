import type { ShuSeat } from "./liuBeiItinerary.ts";
import { ordered } from "./shuFall.ts";
import type { ShuParty } from "./shuSeats.ts";
import type { ShuSource } from "./shuSources.ts";
import type { Answers } from "./weighing.ts";

// The review of the whole campaign. It sets things side by side and scores nothing.
export const ledger: { party: ShuParty; before: string; gained: string; paid: string; sources: ShuSource[] }[] = [
  {
    party: "wei", before: "满朝只有钟会赞成出兵。邓艾几次反对。",
    gained: "几个月里拿下蜀地。随后把益州分出一个梁州，又让百姓五年里只交一半租税。",
    paid: "邓艾、钟会都死了，成都乱了好几天。袁准说，打完这几仗，百姓穷了，粮仓也空了。",
    sources: ["onlyHui", "liang", "taxes", "cost"],
  },
  {
    party: "shu", before: "连年用兵，百姓疲惫。守边的大将不敢回成都。",
    gained: "刘禅封了安乐县公，刘家没有被灭族。",
    paid: "国家亡了。诸葛瞻、黄崇、刘谌、姜维、张翼、刘璿都死在这几个月里。",
    sources: ["toil", "anle", "praise", "died", "chen", "crown"],
  },
];

type Step = { index: number; party: ShuParty; text: string; source: ShuSource };
export const threads: { name: string; line: string; steps: Step[] }[] = [
  { name: "粮食", line: "两边都在和粮食赛跑。", steps: [
    { index: 1, party: "wei", text: "胡烈攻下关口，得了蜀军存在那里的粮食。", source: "gateFell" },
    { index: 2, party: "wei", text: "钟会的粮要从远处运来，剑阁又打不下，他想过退兵。", source: "goHome" },
    { index: 3, party: "wei", text: "邓艾翻过山时，粮食已经快断了。", source: "hungry" },
    { index: 4, party: "shu", text: "成都交出的册子上，还有米四十多万斛。", source: "register" },
  ] },
  { name: "邓艾和钟会", line: "一起灭蜀的两个人，没有一个回到洛阳。", steps: [
    { index: 0, party: "wei", text: "一个反对出兵，一个最早赞成。", source: "doubts" },
    { index: 2, party: "wei", text: "钟会告倒诸葛绪，把他的兵收到自己手下。", source: "cage" },
    { index: 5, party: "wei", text: "钟会又告邓艾有谋反的样子。", source: "secret" },
    { index: 6, party: "wei", text: "钟会死在乱兵手里。随后，卫瓘派人杀了邓艾。", source: "aiDead" },
  ] },
  { name: "降，还是不降", line: "同一个时候，有人投降，有人战死，有人假装投降。", steps: [
    { index: 1, party: "shu", text: "守关口的蒋舒投降，傅佥战死。", source: "jiangShu" },
    { index: 3, party: "shu", text: "邓艾写信劝降，许诺封诸葛瞻做琅邪王。诸葛瞻杀了使者。", source: "king" },
    { index: 4, party: "shu", text: "刘禅听谯周的话投降，刘谌自杀。", source: "chen" },
    { index: 4, party: "shu", text: "南中的霍弋不马上投降。他说要先知道刘禅有没有受到礼遇，再作决定。", source: "luoxian" },
    { index: 6, party: "shu", text: "姜维投降以后，据裴注说，还在谋划复国。", source: "secretLetter" },
  ] },
];

export const accounts: { text: string; source: ShuSource }[] = [
  { text: "陈寿怎样写诸葛瞻，后人有疑问。孙盛记下一种说法，说陈寿在诸葛瞻手下做过小吏，受过他的羞辱，所以把坏事归给黄皓，又说诸葛瞻没能纠正。", source: "grudge" },
  { text: "谁先到江油，《邓艾传》和《钟会传》写得不一样，各把功劳记在自己的传主名下。", source: "tianzhang" },
  { text: "姜维复国的计划，陈寿的正文没有写，只见于裴注引的几部书。写密信的事见于《华阳国志》。", source: "secretLetter" },
  { text: "钟会改邓艾奏章的事，只见于裴注引《世语》。", source: "forged" },
  { text: "灭蜀前朝中怎样争论，多见于唐朝人编的《晋书·文帝纪》，离当时已经很远。", source: "plan" },
];

export const aftermath: { text: string; source: ShuSource }[] = [
  { text: "刘禅全家搬到洛阳，封安乐县公。", source: "anle" },
  { text: "有一天司马昭设宴，奏起蜀地的音乐，旁人都难过，刘禅照样说笑。司马昭问他想不想蜀国，他说，这里很快乐，不想蜀国。", source: "happy" },
  { text: "吴国的救兵没有救成蜀国，转头去打守永安的罗宪。", source: "siege" },
];

/** Five seats had to choose between acting now and waiting. */
const pauses: { key: ShuSeat; moment: string; moved: number; act: string; wait: string }[] = [
  { key: "liu-shan", moment: "姜维请求派兵", moved: 0, act: "马上派兵", wait: "等消息确实" },
  { key: "deng-ai", moment: "剑阁打不下来", moved: 0, act: "走没有人的小路", wait: "去和大军会合" },
  { key: "zhuge-zhan", moment: "邓艾出了山", moved: 0, act: "马上抢占险要", wait: "先探明敌情" },
  { key: "deng-ai-mianzhu", moment: "头一阵输了", moved: 0, act: "立刻再战", wait: "先收兵歇息" },
  { key: "deng-ai-chengdu", moment: "司马昭要你先报告", moved: 0, act: "再上书力争", wait: "停下来等回话" },
];
/** Only orders the reader really gave, and only when there are two to compare. */
export function haste(answers: Answers) {
  const rows = pauses.flatMap(({ key, moment, moved, act, wait }) => {
    const picked = ordered(key, answers);
    return picked === null ? [] : [{ key, moment, moved: picked === moved, did: picked === moved ? act : wait }];
  });
  if (rows.length < 2) return null;
  const moves = rows.filter(row => row.moved).length;
  return { rows, line: moves === rows.length ? "每一次你都选了马上动手。催你的理由，每次都一样吗？"
    : moves === 0 ? "每一次你都选了等一等。你等的，每次都是同一样东西吗？"
    : "有时你动手，有时你等。是什么让你改了主意？" };
}
