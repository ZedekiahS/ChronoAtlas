import type { BattleSide } from "./liuBeiItinerary.ts";
import type { JingzhouSource as Id } from "./jingzhouSources.ts";
import { orderId, picked, seatIds, seats, isWaiting } from "./jingzhou.ts";
import { foreseen, type Answers } from "./weighing.ts";

// The review of the whole campaign. It sets what the reader thought and ordered
// beside the record, names the seat, and never scores either one.
export function recapRows(answers: Answers) {
  return seatIds.map(id => {
    const { act, side, name, title, weighing, historical, later } = seats[id];
    const answered = Boolean(answers[orderId(id)]);
    return {
      id, act, side, name, title, answered,
      thought: foreseen(weighing.forecast, answers)?.said ?? null,
      picked: picked(id, answers)?.label ?? null,
      // An act keeps its record until every seat in it has ordered.
      record: answered && !isWaiting(act, answers) ? { historical, later } : null,
    };
  });
}

/** Three orders about holding a town, seen from two sides. */
export function heldTowns(answers: Answers) {
  const rows = ([["fan", "樊城"], ["gate", "公安"]] as const).flatMap(([id, town]) => {
    const order = picked(id, answers);
    if (!order) return [];
    const stayed = seats[id].options[order.index].label.includes("守");
    return [{ id, side: seats[id].side, name: seats[id].name, stayed, text: `守着${town}，你选了「${order.label}」。` }];
  });
  if (rows.length < 2) return null;
  const [fan, gate] = rows;
  const line = fan.stayed && gate.stayed ? "两座城，你都选了守。史书里，樊城等到了援兵，公安没有守。"
    : !fan.stayed && !gate.stayed ? "两座城，你都没有守到底。孤城里的人，先想到的往往是活下去。"
    : "同样是孤城，换了一个位子，你的选择也变了。城墙之外，还要看守城的人信不信有人会来。";
  return { rows, line };
}

export const ledger: { side: BattleSide; before: string; gained: string; paid: string; ids: Id[] }[] = [
  {
    side: "liu",
    before: "刚得汉中，刘备称王。关羽守着荆州三郡。",
    gained: "水淹七军，俘虏几万人。关羽的名声一度震动中原。",
    paid: "关羽战死，荆州三郡全丢，和孙权的同盟也断了。上庸的孟达随后投降了魏国。",
    ids: ["seal", "captives", "captured", "mengda"],
  },
  {
    side: "cao",
    before: "汉中刚丢，荆州只剩樊城和襄阳一带。",
    gained: "守住了樊城和襄阳。孙权和刘备从此反目。",
    paid: "于禁七军覆没，庞德战死。曹操在第二年正月去世。",
    ids: ["saved", "yujin", "governor", "caoDies"],
  },
  {
    side: "sun",
    before: "和关羽隔着湘水。上游握在别人手里。",
    gained: "得了荆州，长江上下连成一片。",
    paid: "多了刘备这个仇敌，还要向曹操低头。吕蒙还没有等到封爵，就病倒去世了。",
    ids: ["captured", "xiling", "governor", "mengDies"],
  },
];

type Step = { act: number; side: BattleSide; text: string; id: Id };
export const threads: { name: string; line: string; steps: Step[] }[] = [
  {
    name: "几封信", line: "改变战局的，常常是一封信。",
    steps: [
      { act: 2, side: "cao", text: "曹操派人劝孙权抄关羽的后路，许给他江南。", id: "adopted" },
      { act: 3, side: "sun", text: "吕蒙密奏孙权，要装病骗关羽撤走守军。", id: "feign" },
      { act: 3, side: "liu", text: "陆逊写信恭维关羽，关羽放下了心。", id: "eased" },
      { act: 4, side: "cao", text: "孙权的密信被射进樊城，也射进关羽的营。", id: "shot" },
      { act: 5, side: "liu", text: "士仁读了虞翻的信，流着泪投降。", id: "wept" },
      { act: 5, side: "sun", text: "江陵捎出的消息，让关羽的将士没有了斗志。", id: "noFight" },
    ],
  },
  {
    name: "关羽的后方", line: "他防过东边，也骂过自己人。两处后来都出了事。",
    steps: [
      { act: 0, side: "liu", text: "出兵以前，他在公安和南郡留了兵将。", id: "rearGuards" },
      { act: 3, side: "liu", text: "军资供应不上，他说回去要治麋芳和士仁的罪。", id: "supplies" },
      { act: 3, side: "liu", text: "他相信了陆逊，陆续抽走守军。", id: "withdrew" },
      { act: 5, side: "sun", text: "江边的哨兵全被收捕，他没有得到警报。", id: "whiteClothes" },
      { act: 5, side: "liu", text: "麋芳见到士仁，也开了城。", id: "fangHolds" },
    ],
  },
  {
    name: "什么时候收手", line: "同样是停下来，得失各不相同。",
    steps: [
      { act: 1, side: "cao", text: "有人劝曹仁趁夜离开，他留了下来。", id: "slipAway" },
      { act: 4, side: "cao", text: "曹操停在摩陂，没有亲自上前线。", id: "mopo" },
      { act: 4, side: "liu", text: "关羽看了箭上的信，犹豫着没有走。", id: "stateBetween" },
      { act: 5, side: "cao", text: "曹仁解除戒备，没有去追关羽。", id: "standDown" },
    ],
  },
];

export const accounts: { text: string; id: Id }[] = [
  { text: "《廖立传》记下廖立的批评。他说关羽依仗勇名，带兵没有章法，只凭自己的意思冲杀，所以前后几次损兵折将。", id: "rash" },
  { text: "《关羽传》把失败归到几件事上，孙权翻脸，麋芳、士仁投降，徐晃来救。", id: "lured" },
  { text: "《吴主传》说，孙权怕关羽，又想拿这件事向曹操表功。", id: "selfOffer" },
  { text: "《诸葛瑾传》注里，裴松之批评孙权，说他包藏祸心，帮助魏国。", id: "peiGrand" },
  { text: "孙权后来对吕范说，早听你的话，就没有今天的辛苦。他指的是吕范曾劝他扣留刘备。", id: "earlier" },
  { text: "吕蒙常被当作头功，《孙皎传》却说，捉关羽、定荆州，孙皎也出了力。", id: "secondSun" },
];

export const aftermath: Record<BattleSide, string> = {
  liu: "失去荆州，两年后领兵东征。",
  cao: "守住襄樊。曹操病逝，曹丕继位。",
  sun: "得了荆州，陆逊守在峡口。",
};
