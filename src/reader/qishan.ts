import { hzSource as cite } from "./hanzhongTypes.ts";
import { candidates, earlyActs } from "./qishanEarly.ts";
import { lateActs } from "./qishanLate.ts";
import { appointment, criteria } from "./qishanMemory.ts";
import type { QishanSide } from "./qishanTypes.ts";

export const acts = [...earlyActs, ...lateActs];
export { candidates };
export const officers = {
  liang: { name: "诸葛亮", post: "蜀汉 · 丞相", past: "刘备外出时，你常在成都筹粮调兵。如今你亲自带兵北上。",
    source: cite(35, "诸葛亮传", 2, "先主外出，亮常镇守成都，足食足兵") },
  rui: { name: "曹叡", post: "曹魏 · 皇帝", past: "孙权进攻江夏，朝中议救。那次你判断吴军与文聘相持，不敢久留。",
    source: cite(3, "明帝纪", 1, "今已与聘相持，夫攻守势倍，终不敢久也。") },
  su: { name: "马谡", post: "蜀汉 · 参军", past: "你爱谈军计，诸葛亮也欣赏你的才器。现在由你向各营发令。",
    source: cite(39, "马良传附马谡", 2, "才器过人，好论军计，丞相诸葛亮深加器异") },
  ping: { name: "王平", post: "蜀汉 · 裨将军", past: "你曾随曹操征汉中，后来归了刘备。如今你带着一部人马随前军行动。",
    source: cite(43, "王平传", 2, "从曹公征汉中，因降先主，拜牙门将、裨将军") },
  he: { name: "张郃", post: "曹魏 · 督诸军", past: "夏侯渊阵亡时，你临危接手汉中诸军，重新列阵，稳住了军心。",
    source: cite(17, "张郃传", 3, "遂推郃为军主。郃出，勒兵安陈，诸将皆受郃节度，众心乃定") },
};
export const jiangWei = cite(44, "姜维传", 2, "会马谡败於街亭，亮拔将西县千馀家及维等还，故维遂与母相失。");

type Book = Record<string, string>;
export const orderKey = (index: number, side: QishanSide) => acts[index].id + "-" + side;
export const questions = [
  ...acts.flatMap((act, i) => act.seats.map(s => ({ id: orderKey(i, s.side), options: s.options }))),
  { id: "criterion", options: criteria },
];

// The second dispatch at Jieting contains the historical outcome of the
// first command. Enforce the sequence even when resuming from a shared URL.
export function pendingSeat(i: number, requested: QishanSide, book: Book) {
  const act = acts[i];
  const waiting = act.seats.filter(s => {
    const answer = book[orderKey(i, s.side)];
    if (answer === "skip") return false;
    if (act.id === "vanguard") return !appointment(book);
    return !s.options.some(o => o.label === answer);
  });
  return (act.id === "response" && waiting.find(s => s.side === requested)) || waiting[0];
}

export function recordOrder(book: Book, i: number, side: QishanSide, label: string, criterion: string) {
  const act = acts[i];
  const next = { ...book, [orderKey(i, side)]: label };
  if (act.id === "vanguard") {
    if (label === "skip") delete next.criterion;
    else next.criterion = criterion;
  }
  return next;
}

export function appointmentEcho(book: Book) {
  const picked = appointment(book);
  if (!picked) return null;
  const context = picked.name === "马谡" ? "你也点了马谡。" : "你点了" + picked.name + "，史实中领兵的是马谡。";
  return context + "当时你看重「" + picked.basis + "」。" + picked.revisit;
}

// A reader can pick the same officer for very different reasons. The
// officer's default feedback covers the most direct reading of his record.
export function appointmentTradeoff(book: Book) {
  const picked = appointment(book);
  if (!picked) return null;
  if (picked.name === "马谡") {
    if (picked.basis === "临阵独断") return "南征时他能给你出主意。如今山路上只能由他拿主意，身边谁能替他找出计策里的疏漏？";
    if (picked.basis === "统合诸将") return "你让身边的参军统兵。若宿将们只肯听丞相的命令，马谡凭什么让各营一同进退？";
  }
  if (picked.name === "魏延") {
    if (picked.basis === "领会军意") return "魏延懂得你要取关中，也曾主张分道。若他认定眼下就有机会，你要他先守哪一条军令？";
    if (picked.basis === "统合诸将") return "魏延曾独镇汉中。各营如今要一起上路，熟悉自家部曲的号令，能保证别营也跟得上吗？";
  }
  if (picked.name === "吴壹") {
    if (picked.basis === "领会军意") return "众人推举让你有理由信任吴壹。若前军只能收到你的一封短令，你最怕他误解哪一句？";
    if (picked.basis === "临阵独断") return "在涪领兵、出任都督，都是你能查到的经历。换到陇上，来不及请示时，他可以自行调走哪一营？";
  }
  return acts[2].seats[0].options.find(o => o.label === picked.name)!.feedback;
}

export const qishanSources = Object.fromEntries([
  ...Object.values(officers).map(o => o.source),
  ...candidates.flatMap(c => c.sources),
  ...acts.flatMap(a => [...a.seats.flatMap(s => s.reports.flatMap(r => r.sources)), ...a.proof]),
  jiangWei,
].map((s, i) => ["qishan-" + i, s]));
