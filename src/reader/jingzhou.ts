import type { BattleSide } from "./liuBeiItinerary.ts";
import type { Tab } from "./council.ts";
import type { Question } from "./battleProgress.ts";
import type { JingzhouSource as Id } from "./jingzhouSources.ts";
import { REVEALED, type Seat, type SeatId } from "./jingzhouSeat.ts";
import { capital, fan, seal } from "./jingzhouNorth.ts";
import { alliance, arrow, rear, secret } from "./jingzhouLetters.ts";
import { chase, gate, hat } from "./jingzhouGate.ts";
import { entriesHeard, foreseen, probed, type Answers } from "./weighing.ts";

/** Every seat, in the order in which an act asks for its orders. */
export const seats: Record<SeatId, Seat> = { seal, fan, capital, rear, alliance, secret, arrow, gate, hat, chase };
export const seatIds = Object.keys(seats) as SeatId[];
export const orderId = (seat: SeatId) => "jingzhou-" + seat;

type Told = { title: string; text: string[]; ids: Id[] };
export type Act = {
  title: string; time: string;
  /** For a side without a seat in this act. It is read before the order, so it tells no result. */
  brief: Partial<Record<BattleSide, string>>;
  question: string;
  told: Told[]; folds: Told[];
  effect: Record<BattleSide, string>;
};

export const acts: Act[] = [
  {
    title: "前将军印", time: "219 年秋", question: "一方印，两种心思",
    brief: {
      cao: "曹仁以征南将军的名号屯在樊城，盯着荆州。今年正月，他刚平定宛城的叛乱。",
      sun: "吕蒙守着陆口，与关羽隔江为邻。他对关羽格外殷勤，两边表面上很和睦。",
    },
    told: [
      { title: "刘备早就料到了", text: ["任命黄忠以前，诸葛亮提醒过刘备。马超、张飞就在近处，亲眼见过黄忠的功劳，好说。关羽离得远，恐怕会不高兴。", "刘备说，他自己会去解释。史书没有写他解释了什么，只写了费诗去送印。"], ids: ["displeased", "explain"] },
      { title: "接印以后", text: ["同一年，关羽率军去攻樊城。他在公安和南郡留了兵将，防备身后。"], ids: ["marched", "rearGuards"] },
    ],
    folds: [
      { title: "关羽北上，是谁的主意？", text: ["史书只写他率众攻打曹仁，没有提到刘备下令，也没有提到两人商量过。这件事无法断定。"], ids: ["marched"] },
    ],
    effect: {
      liu: "关羽受了前将军印，领主力北上。江陵和公安留给麋芳、士仁。",
      cao: "曹仁在樊城迎战。曹操还要派兵来援。",
      sun: "关羽的主力离开了江陵，吕蒙在陆口看得很清楚。",
    },
  },
  {
    title: "水围樊城", time: "219 年八月", question: "城快塌了，人没有走",
    brief: {
      liu: "关羽乘着大船围住樊城，又派兵围了襄阳。于禁向他投降，庞德不肯降，被他杀了。",
      sun: "孙权今年攻过合肥。关羽在樊城打了胜仗，消息很快会传到江东。",
    },
    told: [
      { title: "城里怎样守住", text: ["满宠把白马沉进水里，和将士盟誓。曹仁激励众人，表示要死守到底，将士都很感动，没有二心。"], ids: ["oath", "resolved"] },
      { title: "于禁和庞德", text: ["于禁跟随曹操三十年，投降了。庞德从前是马超的部下，归顺没有几年，却宁死不降。曹操听说以后感叹了很久，说没有想到，到了危难关头，于禁反而不如庞德。"], ids: ["yujin", "thirtyYears"] },
    ],
    folds: [
      { title: "这场水，是关羽放的吗？", text: ["《于禁传》说，秋天大雨连绵，汉水漫溢，平地水深几丈。正史没有写关羽筑坝放水。"], ids: ["rains"] },
      { title: "谁提醒过曹操？", text: ["这年大水以前，温恢就担心过曹仁。他说，水正往上涨，曹仁孤军在外，没有防备。关羽骁勇，恐怕要出事。"], ids: ["wenhui"] },
    ],
    effect: {
      liu: "关羽得了几万降兵，声势最盛。樊城还没有打下来。",
      cao: "损失了于禁七军。曹仁守住城，徐晃停在北面等援兵。",
      sun: "关羽越强，孙权越不安。他还没有表态。",
    },
  },
  {
    title: "许都震动", time: "219 年秋冬之间", question: "不迁都，去找孙权",
    brief: {
      liu: "关羽围着樊城。许都以南，有人起兵响应他，接了他的印信。",
      sun: "孙权名义上还是刘备的盟友，两年前又向曹操请过降。他要帮谁，外人看不明白。",
    },
    told: [
      { title: "话说到了孙权心里吗？", text: ["使者带去的条件，是把江南封给孙权。他怎样回答，下一幕再看。"], ids: ["adopted"] },
      { title: "许都周围有多乱", text: ["关羽的一支兵到了郏县一带，许都以南人心不安。陆浑的百姓孙狼起兵，杀了县里的官员，往南归附关羽。关羽给了他印信和兵马。"], ids: ["restless", "sunlang"] },
    ],
    folds: [
      { title: "邺城也出了事", text: ["九月，西曹掾魏讽谋反，牵连很多人，相国钟繇因此被免官。他和关羽有没有联络，《武帝纪》没有写。"], ids: ["weixf"] },
      { title: "是谁劝住了曹操？", text: ["《关羽传》和《蒋济传》都说，司马懿和蒋济一起劝。《晋书》把话记在司马懿一人名下。《晋书》写的是晋朝的先祖，成书也晚得多，这一处要小心看。"], ids: ["notWar", "weakness"] },
    ],
    effect: {
      liu: "关羽名声震动中原。他还没有拿下樊城，也没有拿下襄阳。",
      cao: "都城没有动。曹操派人去劝孙权，自己继续调兵。",
      sun: "孙权手里多了一个选择。",
    },
  },
  {
    title: "陆口换将", time: "219 年秋冬之间", question: "一封客气的信，一封密奏",
    brief: { cao: "曹操还在调兵救樊城。他派去劝孙权的人，能不能说动对方，没有把握。" },
    told: [
      { title: "信是怎样来的", text: ["吕蒙装病回了建业。孙权问他谁能接替，他推荐陆逊，说这个人有远见，又还没有名气，关羽不会提防。", "陆逊一到陆口就写了那封信。关羽读完，放下心来，不再有猜疑。"], ids: ["recommend", "eased"] },
      { title: "守军一批批北上", text: ["关羽信了，陆续把守军调往樊城。麋芳和士仁本来就没有尽力供应军资，又听说他回来要治罪，心里更加害怕。"], ids: ["withdrew", "supplies"] },
    ],
    folds: [
      { title: "是孙权先提的，还是曹操先提的？", text: ["《关羽传》说，曹操听了司马懿、蒋济的话，派人去劝孙权。《蒋济传》接着说，孙权听到以后就带兵西进。", "《吴主传》却说，孙权心里怕关羽，又想拿这件事向曹操表功，主动写信请求讨伐关羽。《吕蒙传》里，他和吕蒙更早就在谋划。几种说法并不完全冲突，先后却理不清楚。"], ids: ["offered", "selfOffer"] },
      { title: "另一种说法 · 孙权先来示好？", text: ["《典略》说，关羽围樊城时，孙权派使者来说愿意帮忙，又故意走得慢。关羽生气，骂了孙权。", "裴松之不相信。他说，关羽没有向孙权求助，孙权要是真想帮忙，又何必隐藏行踪？"], ids: ["brag", "noOffer"] },
      { title: "吕蒙是哪一天回去的？", text: ["《吕蒙传》把装病和撤兵写在于禁投降以前，《陆逊传》里的信却已经提到于禁被俘。这里照信的内容，把两件事放在水淹七军之后。"], ids: ["admiring", "withdrew"] },
      { title: "鲁肃错了吗？", text: ["孙权后来说，鲁肃嘴上看不起关羽，其实是自己拿他没有办法。这句话是在荆州到手以后说的。"], ids: ["luSuBig"] },
    ],
    effect: {
      liu: "前线多了人手，后方少了守军。关羽不知道孙权的打算。",
      cao: "孙权愿意动手，曹操的压力减轻了一半。",
      sun: "吕蒙和陆逊一明一暗。袭取荆州的准备，正在悄悄进行。",
    },
  },
  {
    title: "箭上的信", time: "219 年冬", question: "同一封信，两边都看见了",
    brief: { sun: "孙权请曹操替他保密。他哪一天动手，兵走到了哪里，曹操和关羽都不知道。" },
    told: [
      { title: "信射出去以后", text: ["樊城的人读到信，士气大振。关羽读到信，犹豫着没有走。", "《董昭传》说，信是徐晃射进城和关羽营里的。《吴主传》说，是曹仁用弩射给关羽看。"], ids: ["shot", "stateBetween"] },
      { title: "徐晃破围", text: ["徐晃扬言要打围头的营，暗地里却去攻四冢。关羽见四冢快守不住，亲自带五千人出战，被他击退。徐晃一路追进包围，攻破了营垒。"], ids: ["huangArmy", "fourMounds"] },
      { title: "曹操为什么没有亲自去", text: ["群臣说，魏王再不赶去，就要败了。桓阶却说，曹仁他们身处险地还死守不退，是因为知道大王在远处撑着。大王留着兵马，正显出还有余力。", "曹操觉得有理，停在摩陂。战后他夸徐晃，保全樊城、襄阳，都是将军的功劳。"], ids: ["goSelf", "huanjie", "mopo", "saved"] },
    ],
    folds: [
      { title: "孙权还送来一句奉承", text: ["裴注引《魏略》说，孙权上书称臣，劝曹操当皇帝。曹操把信拿给众人看，说这小子想把我放在炉火上烤。"], ids: ["stove", "luoyang"] },
      { title: "樊城是怎样得救的？", text: ["《曹仁传》说，徐晃到了，水也渐渐退了，徐晃在外面打关羽，曹仁得以突围。《徐晃传》把破围写得更细，功劳也归徐晃。"], ids: ["lateHelp", "fourMounds"] },
    ],
    effect: {
      liu: "围城的营垒被攻破。关羽的船还在汉水上，后方已经危险。",
      cao: "樊城保住了。曹操等着看关羽和孙权相争。",
      sun: "密信走漏了，关羽却没有马上回来。吴军仍然赶在了前面。",
    },
  },
  {
    title: "江陵城门", time: "219 年冬", question: "三个人，各下了一道令",
    brief: {},
    told: [
      { title: "江陵开城", text: ["吕蒙带着士仁到江陵。麋芳守在城上，见到士仁，也投降了。于禁从牢里被放了出来。"], ids: ["fangHolds", "freed"] },
      { title: "家信", text: ["吕蒙早晚派人慰问老人，给病人送药，给挨饿受冻的人送衣粮。关羽一路上几次派人来联络，他都好好招待，让来人在城里走一圈，挨家问候。", "使者回去，将士私下打听，知道家里平安，待遇比平时还好，就没有心思再打了。"], ids: ["trembled", "medicine", "homeLetters", "noFight"] },
      { title: "麦城和临沮", text: ["关羽自知孤立，往西退到麦城。孙权派人诱降，他假装答应，在城头插旗、立草人，趁机逃走。兵都散了，只剩十几个骑兵。", "十二月，潘璋的部下马忠在章乡捉住关羽、他的儿子关平和都督赵累。关羽被杀，荆州归了孙权。"], ids: ["maicheng", "captured"] },
      { title: "陆逊往西走", text: ["陆逊另外领兵取了宜都，占了秭归、枝江、夷道，回来屯在夷陵，守住峡口，防备刘备。"], ids: ["xiling"] },
    ],
    folds: [
      { title: "麋芳是临时投降的吗？", text: ["《吴书》说，麋芳本来守着城，见了士仁才降。《吴录》说，南郡城里失过火，烧了军器，关羽责备他，他害怕，早已和孙权暗中来往。《关羽传》也说，孙权私下诱降了两人。", "他的哥哥麋竺把自己绑起来向刘备请罪。刘备说，兄弟有罪，不牵连他，待他和从前一样。"], ids: ["fangHolds", "fire", "lured", "fangBrother"] },
      { title: "孙权想过留下关羽吗？", text: ["《蜀记》说，孙权想留他一命，用来对付刘备和曹操，左右的人劝住了他。", "裴松之不信。他引《吴书》说，潘璋截断去路，关羽一到就被杀了。临沮离江陵两三百里，哪有工夫先商量他的死活？"], ids: ["spare", "spareDoubted"] },
      { title: "没有投降的人", text: ["孙权得了荆州，将吏都来归附，只有潘濬称病不见。孙权亲自去请，他才出来做事。"], ids: ["panjun"] },
    ],
    effect: {
      liu: "关羽战死，荆州三郡全部丢失。刘备和孙权的同盟也断了。",
      cao: "樊城和襄阳都在。曹操表孙权为骠骑将军，领荆州牧。",
      sun: "得了江陵、公安和峡口，长江上下连成一片。从此要防着刘备报复。",
    },
  },
];

export const seatsOf = (index: number) => seatIds.filter(id => seats[id].act === index);
export const seatAt = (index: number, side: BattleSide) => seatsOf(index).find(id => seats[id].side === side) ?? null;
/** Everything the reader can be asked in this battle. */
export const questions: Question[] = seatIds.flatMap(id => {
  const { options, weighing: { probe, forecast } } = seats[id];
  return [{ id: orderId(id), options }, probe, forecast];
});
export const ordered = (seat: SeatId, answers: Answers) => Boolean(answers[orderId(seat)]);
/** A seat that opens on the result of another one has to wait for that order. */
export function blockedBy(seat: SeatId, answers: Answers): SeatId | null {
  const { after } = seats[seat];
  return after && !ordered(after, answers) ? after : null;
}
export const waitingFor = (index: number, answers: Answers) => seatsOf(index).filter(id => !ordered(id, answers));
export const isWaiting = (index: number, answers: Answers) => waitingFor(index, answers).length > 0;

/** What the reader ordered in one seat, or null when the seat was skipped or is still open. */
export function picked(seat: SeatId, answers: Answers) {
  const index = seats[seat].options.findIndex(option => option.label === answers[orderId(seat)]);
  return index < 0 ? null : { index, label: seats[seat].options[index].label, kept: index === seats[seat].kept };
}

export function entriesFor(seat: SeatId, tab: Tab, stage: number, answers: Answers) {
  return entriesHeard(seats[seat].files, tab, stage, REVEALED, probed(seats[seat].weighing.probe, answers));
}
export const lastBeat = (seat: SeatId, shot: number) => shot === 1 ? seats[seat].steps.length - 1 : shot === 2 ? 1 : 0;

/** Forecasts that this act answers, each named by its seat and never scored. */
export function echoes(index: number, answers: Answers): string[] {
  return seatIds.flatMap(id => {
    const { echo, weighing: { forecast } } = seats[id];
    const said = foreseen(forecast, answers);
    return echo.act === index && said ? [echo.lines[forecast.options.indexOf(said)]] : [];
  });
}

const RED_CLIFFS_CITY = "red-cliffs-ren-niujin";
/** One line at the top of a seat, when an earlier choice of the reader bears on it. */
export function memoryFor(seat: SeatId, answers: Answers): string | null {
  switch (seat) {
    case "seal": {
      const order = answers["hanzhong-rank"];
      if (order !== "擢黄忠为后将军" && order !== "暂留征西将军，先向关羽说明") return null;
      return "在汉中，你替刘备选了「" + order + "」。现在你是接印的关羽。使者传来的任命仍按史实。";
    }
    case "fan": {
      const before = answers[RED_CLIFFS_CITY];
      return before && before !== "skip" ? `十年前在江陵城头，你也坐过曹仁的位子，选了「${before}」。` : null;
    }
    case "rear": {
      const feared = foreseen(seal.weighing.forecast, answers);
      return feared && `接印的时候，你坐在关羽的位子上，觉得${feared.said}。`;
    }
    case "arrow": {
      const kept = picked("secret", answers);
      return kept && !kept.kept ? "坐在曹操的位子上，你选了替孙权保密。史书里，这封信还是射了出去。" : null;
    }
    case "gate": {
      const kept = picked("rear", answers);
      return kept && !kept.kept ? "坐在关羽的位子上，你没有动江陵和公安的守军。史书里，他抽走了一部分。下面按史书接着走。" : null;
    }
    case "hat": case "chase": {
      const opened = picked("gate", answers);
      return opened && !opened.kept ? "坐在士仁的位子上，你选了死守。史书里，公安和江陵都开了城。下面按史书接着走。" : null;
    }
    default: return null;
  }
}

/** An act with several seats sets the orders side by side. No order of play is assumed. */
export function contrast(index: number, answers: Answers): string[] {
  const chosen = seatsOf(index).flatMap(id => {
    const order = picked(id, answers);
    return order ? [{ id, kept: order.kept }] : [];
  });
  if (seatsOf(index).length < 2) return [];
  const lines = chosen.map(({ id }) => `坐在${seats[id].name}的位子上，你选了「${picked(id, answers)!.label}」。`);
  const did = (id: SeatId) => chosen.find(item => item.id === id)?.kept;
  if (chosen.length === seatsOf(index).length) lines.push(pairings[index]!(did));
  return lines;
}
const pairings: Record<number, (did: (id: SeatId) => boolean | undefined) => string> = {
  3: did => did("rear")
    ? did("alliance") ? "一边撤了守军，一边正等着他撤。两道令合在一起，就是史书里的局面。" : "关羽信了东边，东边也没有动手。照这两道令，盟约还在，靠的是两边都守信。"
    : did("alliance") ? "关羽留着守军，孙权却要动手。照这两道令，吴军面对的会是有人守的城。" : "两边都按兵不动。湘水还是一条界线，可樊城也还没有打下来。",
  4: did => did("secret")
    ? did("arrow") ? "信射了出去，关羽没有马上走。史书里也是这样，双方都在等对方先动。" : "信射了出去，关羽立刻回头。照这两道令，樊城解了围，江陵也多了一分希望。"
    : did("arrow") ? "曹操守着秘密，关羽也没有走。照这两道令，樊城的人最难熬，江东最高兴。" : "曹操想瞒着，关羽却相信江陵有危险。同一件事，一个怕泄露，一个怕来不及。",
  5: did => {
    const kept = (["gate", "hat", "chase"] as const).filter(id => did(id)).length;
    return kept === 3 ? "三道令都和史书里的一样。开门、立法、收兵，看起来不相干，合在一起，关羽就没有了退路。"
      : kept === 0 ? "三道令都和史书里的不同。城门守住，军令放宽，追兵出城，每一处都会让后面的事变样。变成什么样，没有人知道。"
      : "三道令里，有的和史书一样，有的不同。史书里，这三件事一件接着一件，才把关羽逼到麦城。";
  },
};

export type Place = "hanzhong" | "luoyang" | "xu" | "jia" | "wan" | "fan" | "xiangyang" | "shangyong" | "maicheng" | "linju" | "yiling" | "jiangling" | "gongan" | "lukou" | "xunyang" | "jianye";
// Estimates for a schematic map. 麦城, 临沮 and 陆口 are approximate.
export const places: Record<Place, [lon: number, lat: number]> = {
  hanzhong: [107.02, 33.07], luoyang: [112.45, 34.62], xu: [113.85, 34.03], jia: [113.2, 33.97], wan: [112.53, 33], fan: [112.13, 32.1], xiangyang: [112.15, 31.98],
  shangyong: [110.2, 32.2], maicheng: [111.85, 30.62], linju: [111.6, 31.1], yiling: [111.29, 30.7], jiangling: [112.19, 30.35],
  gongan: [112.23, 30.05], lukou: [113.72, 29.88], xunyang: [115.9, 29.9], jianye: [118.78, 32.06],
};
export type Move = { party: BattleSide; from: Place; to: Place; bend: number; envoy?: true };
const north: Move = { party: "liu", from: "jiangling", to: "fan", bend: .3 };
const relief: Move = { party: "cao", from: "wan", to: "fan", bend: -.2 };
const raid: Move = { party: "sun", from: "xunyang", to: "gongan", bend: .5 };
const letter: Move = { party: "sun", from: "jianye", to: "luoyang", bend: .8, envoy: true };

/** What each seat knows of the roads, and the shot from which it is drawn. */
const seatMoves: Record<SeatId, [Move, number][]> = {
  seal: [[{ party: "liu", from: "hanzhong", to: "jiangling", bend: -.5, envoy: true }, 0]],
  fan: [[north, 0]],
  capital: [[north, 0], [{ party: "liu", from: "fan", to: "jia", bend: -.25 }, 0]],
  rear: [[{ party: "sun", from: "lukou", to: "fan", bend: .4, envoy: true }, 0], [{ party: "liu", from: "fan", to: "shangyong", bend: .2, envoy: true }, 1], [relief, 1]],
  alliance: [[{ party: "sun", from: "lukou", to: "jianye", bend: -.6, envoy: true }, 0], [north, 0]],
  secret: [[letter, 0], [relief, 0]],
  arrow: [[relief, 0]],
  gate: [[raid, 0]],
  hat: [[{ party: "sun", from: "gongan", to: "jiangling", bend: .12 }, 0], [{ party: "liu", from: "fan", to: "maicheng", bend: .3 }, 2]],
  chase: [[{ party: "liu", from: "fan", to: "maicheng", bend: .3 }, 0], [raid, 0]],
};
const actMoves: Move[][] = [
  [north],
  [north, relief],
  [north, { party: "cao", from: "luoyang", to: "jianye", bend: -.8, envoy: true }],
  [north, relief, { party: "sun", from: "lukou", to: "jianye", bend: -.6, envoy: true }],
  [relief, letter, { party: "sun", from: "jianye", to: "xunyang", bend: .4 }],
  [raid, { party: "liu", from: "fan", to: "maicheng", bend: .3 }, { party: "liu", from: "maicheng", to: "linju", bend: .1 }, { party: "sun", from: "jiangling", to: "yiling", bend: .25 }],
];
export function movesFor(index: number, seat: SeatId | null, shot: number, revealed: boolean): Move[] {
  if (seat) return seatMoves[seat].filter(([, from]) => from <= shot).map(([move]) => move);
  return revealed ? actMoves[index] : [];
}

export type Mark = { at: Place; label: string; party?: BattleSide; dock: "left" | "right" | "top" | "bottom" };
/** Labels say who holds a town. In act six that is the question itself, so each seat has its own. */
export function marksFor(index: number, seat: SeatId | null, revealed: boolean): Mark[] {
  const taken = revealed && !seat;
  const fallen = index === 5 && (taken || seat === "hat" || seat === "chase");
  const marks: Mark[] = [
    { at: "fan", label: "樊城 · 曹仁", party: "cao", dock: "right" },
    { at: "xiangyang", label: "襄阳", party: "cao", dock: "left" },
    { at: "jiangling", label: fallen ? taken ? "江陵 麋芳→吕蒙" : "江陵 · 吕蒙" : "江陵 · 麋芳", party: fallen ? "sun" : "liu", dock: "left" },
    { at: "gongan", label: fallen ? "公安" : "公安 · 士仁", party: fallen ? "sun" : "liu", dock: "bottom" },
  ];
  const known = movesFor(index, seat, 3, revealed).flatMap(({ from, to }) => [from, to]);
  const others: Mark[] = [
    { at: "hanzhong", label: "汉中 · 刘备", party: "liu", dock: "bottom" },
    { at: "luoyang", label: "洛阳", party: "cao", dock: "top" },
    { at: "jia", label: "郏县", dock: "left" },
    { at: "wan", label: "宛", party: "cao", dock: "right" },
    { at: "shangyong", label: "上庸 · 刘封", party: "liu", dock: "bottom" },
    { at: "maicheng", label: "麦城", party: "liu", dock: "left" },
    { at: "linju", label: "临沮", dock: "top" },
    { at: "yiling", label: "夷陵 · 陆逊", party: "sun", dock: "left" },
    { at: "xunyang", label: "寻阳", party: "sun", dock: "bottom" },
    { at: "jianye", label: "建业 · 孙权", party: "sun", dock: "top" },
  ];
  marks.push(...others.filter(({ at }) => known.includes(at) && !(at === "maicheng" && !taken)));
  if (index === 2 && !known.includes("jianye")) marks.push({ at: "jianye", label: "建业 · 孙权", party: "sun", dock: "top" });
  if (index === 2) marks.push({ at: "xu", label: "许都 · 汉帝", party: "cao", dock: "right" });
  if (index < 5) marks.push({ at: "lukou", label: index === 0 ? "陆口 · 吕蒙" : index >= 3 && seat !== "alliance" ? "陆口 · 陆逊" : "陆口", party: "sun", dock: "bottom" });
  return marks;
}
/** The view of an act without a film. */
export const actFrames: Seat["frames"][number][] = [
  [112.5, 31.2, 9.2], [112.4, 31.8, 8.4], [114.6, 32.4, 13], [115, 31.4, 13], [115.2, 32, 15], [112.6, 31, 9],
];
