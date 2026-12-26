import { earlyActs } from "./hanzhongEarly.ts";
import { lateActs } from "./hanzhongLate.ts";
import type { Answers } from "./weighing.ts";
import type { GuanduAnswers } from "./guandu.ts";

export const acts = [...earlyActs, ...lateActs];
export const hanzhongSources = Object.fromEntries(acts.flatMap(act =>
  [...act.reports.flatMap(r => r.source ? [r.source] : []), ...act.proof].map((s, i) => [act.id + "-" + i, s])));

export const concerns = [
  { key: "front", label: "前军" },
  { key: "road", label: "粮道" },
  { key: "homes", label: "民户" },
] as const;
export type Concern = typeof concerns[number]["key"];
export const questions = [...acts, { id: "levy-burden", options: concerns }];

// A concern and an order belong to the same play-through. While trying a
// different approach, keep the last committed pair until the new order.
export function recordOrder(answers: Answers, index: number, label: string, concern: Concern | null): Answers {
  const act = acts[index];
  const next = { ...answers, [act.id]: label };
  if (act.id === "levy") {
    if (label === "skip" || !concern) delete next["levy-burden"];
    else next["levy-burden"] = concerns.find(c => c.key === concern)!.label;
  }
  return next;
}

// What remained exposed under the particular order, never a historical claim.
const levyCosts = {
  front: ["援兵先行，前军能早些补人。若粮队落在后面，新增的人也要吃饭。", "让粮先走，前军等的是人。眼下要靠原班人马多守几日。"],
  road: ["人先往前线去，谁来接下一程的粮？若再征一批脚夫，压力就回到各家。", "先把人派去转运，可以接上粮道。运粮的人转去当兵，下一程还得有人接手。"],
  homes: ["同一户出了兵，再摊上运粮的差事，家里还能留下谁？", "分批调人能错开两趟差事。先运后战，也可能让人在外面待得更久。"],
};
export function levyTradeoff(answers: Answers) {
  const priority = concerns.find(c => c.label === answers["levy-burden"]);
  const order = acts[2].options.findIndex(o => o.label === answers.levy);
  return priority && order >= 0 ? levyCosts[priority.key][order] : null;
}

export function memoryAt(index: number, answers: Answers, redCliffs: Answers = {}, guandu: GuanduAnswers = {}) {
  const east = redCliffs["cao-cao-stop-jiangling-208"];
  if (index === 0 && (east === "顺江东下，继续进兵" || east === "先让将士休息，安顿百姓")) {
    return "七年前在赤壁推演的江陵军议，你替曹操选了「" + east + "」。这次面前是蜀道，身后还隔着秦岭。";
  }
  const hold = guandu[3]?.cao;
  if (index === 4 && (hold === 0 || hold === 1)) {
    const order = hold === 0 ? "退回许县，引袁军追来" : "守住官渡，等待战机";
    return "当年官渡相持，你替曹操选了「" + order + "」。如今守险等待的人换成了刘备。谁更经得起等？";
  }
  const link = [
    null,
    { from: 0, text: "换到刘备这边，你会怎样看曹操留下的空当？" },
    { from: 1, text: "现在，前线催兵的急书到了你手里。" },
    { from: 2, text: "如今坐到前线，你能指望后方把人和粮同时送到吗？" },
    { from: 0, text: "四年前你在南郑权衡要不要进蜀。今天，汉中本身还守得住吗？" },
    { from: 3, text: "定军山这一仗，远在荆州的将领并没有亲眼见到。" },
  ][index];
  if (!link) return null;
  const act = acts[link.from];
  const choice = act.options.find(o => o.label === answers[act.id]);
  if (!choice) return null;
  const concern = link.from === 2 && answers["levy-burden"];
  return "你替" + act.role + "选了「" + choice.label + "」" + (concern ? "，最挂心的是" + concern : "") + "。" + link.text;
}
