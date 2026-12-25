import type { Citation, Tab } from "./council.ts";
import { entriesHeard, foreseen, probed, type Answers } from "./weighing.ts";
import { yilingSeats, yilingYears, type YilingCursor, type YilingSide } from "./liuBeiItinerary.ts";
import type { Act, Camera, Seat } from "./yilingScript.ts";
import type { Question } from "./battleProgress.ts";
import { chengdu, xiaoting, zigui } from "./yilingShu.ts";
import { fangong, huibing, pingdi, wuchang, yidao } from "./yilingWu.ts";
import { yilingSources, type YilingSource } from "./yilingSources.ts";

// 夷陵之战，七幕八道抉择。Text for each seat is in yilingShu.ts and yilingWu.ts.
// This file holds what follows an order, what later acts remember, and the review.
export const REVEALED = 4;
export const lastBeats = [0, 2, 1, 0];

export const acts: readonly Act[] = [
  {
    year: yilingYears[0], time: "221 年夏", title: "议伐", place: "成都", seats: [chengdu],
    reveal: [
      { title: "进言的人后来怎样了", text: [
        "秦宓因为说天时不利，被关进牢里，后来才放出来。",
        "赵云没有跟着东征。刘备把他留在江州。",
      ], ids: ["jailed", "jiangzhou"] },
      { title: "孙权派人来求和", text: ["大军出发以后，孙权送信来求和。刘备在盛怒之下，没有答应。"], ids: ["refused"] },
      { title: "北面有人早就料到了", text: [
        "曹丕问群臣，刘备会不会替关羽报仇。多数人说，蜀是小国，名将只有关羽，他一死，国内害怕，不会再出兵。",
        "只有侍中刘晔说会。他说，蜀虽然弱小，刘备却想靠用兵显出自己强大。再说他和关羽名为君臣，恩情却像父子，不替关羽出兵，有始无终。",
      ], ids: ["guess"] },
      { fold: "诸葛亮劝过没有 · 会提到战事的结局", text: [
        "战前诸葛亮说过什么，史书没有记。他只在大败以后叹息过一句，法正若还在，一定能劝住主上不东行。就算去了，也一定不会败得这样危险。",
      ], ids: ["many", "fazheng"] },
    ],
    effects: { liu: "七月起兵东征，张飞却在出发前被杀。", sun: "求和不成，只好准备迎战。" },
  },
  {
    year: yilingYears[1], time: "221 年秋冬", title: "受封", place: "武昌", seats: [wuchang],
    reveal: [
      { title: "孙权怎样说服群臣", text: [
        "他说，九州伯这个称号，古时候没有听过。当年刘邦也受过项羽的封，做了汉王，这不过是看时势行事，有什么损失呢？",
        "后来他又向群臣解释，当时若不受封，曹丕很可能马上出兵，和刘备一起打过来。两面受敌，对自己最不利。",
      ], ids: ["peigong", "twoFronts"] },
      { title: "曹丕那边，有人劝他打孙权", text: [
        "刘晔说，吴蜀互相攻打，正是老天要灭他们。应当马上渡江，蜀从外面打，魏从里面打，不出一个月吴国就亡了。",
        "曹丕没有听。他说，人家来称臣，反而去打他，天下想来归附的人都会起疑心。",
      ], ids: ["liuye", "pi"] },
      { title: "使者看出了什么", text: [
        "邢贞听到徐盛那番话，对随行的人说，江东的将相是这个样子，不会长久屈居人下。",
        "孙权派赵咨去魏国。曹丕问吴王是怎样的君主，赵咨说，他肯向陛下低头，正是他有谋略的地方。",
      ], ids: ["notLong", "zhaozi"] },
      { fold: "封王在哪个月", text: ["《文帝纪》记在八月，《吴主传》记在十一月。两处相差三个月，史书没有解释。"], ids: ["augustKing", "king"] },
      { fold: "后人不都赞成", text: ["东晋的孙盛批评孙权。他说，要是听了群臣的话，一辈子做汉朝的将军，那才是大义。"], ids: ["sunSheng"] },
    ],
    effects: { liu: "孙权得以专心应付西面，刘备少了一个可以利用的机会。", sun: "北面暂时安静，代价是向魏称臣。" },
  },
  {
    year: yilingYears[2], time: "222 年正月—二月", title: "进军", place: "秭归", seats: [zigui],
    reveal: [
      { title: "黄权去了江北", text: [
        "刘备让黄权做镇北将军，督领江北各军，防备魏军。他自己领着诸将走江南。",
        "他为什么没有采纳，史书没有写理由。",
      ], ids: ["north"] },
      { title: "一路到了猇亭", text: [
        "二月，刘备从秭归进军，沿着山，翻过岭，在夷道的猇亭扎营。",
        "他从佷山打通武陵，派马良去联络五溪各部。黄权在江北，和吴军隔着夷陵道对峙。",
      ], ids: ["advance", "wuling"] },
      { title: "只见于吴国的一场小战", text: ["《吴主传》说，这年正月，陆逊的部将宋谦等人攻破了蜀军五座营寨。《先主传》没有提到这件事。"], ids: ["five"] },
    ],
    effects: { liu: "大军进到猇亭。黄权和他分在大江两岸。", sun: "陆逊让出几百里山路，守在夷陵、夷道一线。" },
  },
  {
    year: yilingYears[3], time: "222 年春", title: "对垒", place: "夷陵", seats: [pingdi],
    reveal: [
      { title: "山谷里走出八千人", text: [
        "刘备见这一计不成，才把藏在谷里的八千伏兵领了出来。",
        "陆逊对诸将说，我不让你们打吴班，就是猜到里面一定有花样。",
      ], ids: ["ambush"] },
      { title: "他还有一层打算", text: [
        "《吴书》多记了几句。陆逊说，刘备刚来，士气正盛，又占着高处和险要，很难一下子打败。万一失利，就伤了大局。",
        "他要等。蜀军沿着山走，兵力摆不开，自己会在木石中间疲惫下来。诸将听不懂，以为他怕了刘备，个个心里不服。",
      ], ids: ["steep", "wait", "afraid"] },
      { fold: "两军各有多少人", text: [
        "《陆逊传》说吴军五万。刘备的四万人，出自孙权写给曹丕的信，而且说的是「支党」，算不算上刘备本人的主力，并不清楚。",
      ], ids: ["command", "forty"] },
    ],
    effects: { liu: "诱敌没有成功，仍旧占着高处和险要。", sun: "避开了伏兵。诸将对陆逊却更不满了。" },
  },
  {
    year: yilingYears[4], time: "222 年春夏", title: "相持", place: "夷道与猇亭", seats: [yidao, xiaoting],
    reveal: [
      { title: "陆逊没有去救孙桓", text: [
        "他说，孙桓得人心，城墙坚固，粮食充足，不必担心。等我的办法施展开，不去救他，围也会自己解开。",
        "是什么办法，他没有告诉诸将。",
      ], ids: ["plan"] },
      { title: "刘备下了船", text: [
        "他让军队离开船，上岸步行，处处扎营。这件事只写在陆逊给孙权的信里。",
        "陆逊在信里说，他起先最担心的，就是刘备水陆两路一起来。",
      ], ids: ["ashore"] },
      { title: "同一段日子，两边各看见什么", text: [
        "陆逊知道孙桓被围，却不知道刘备还要在山里停多久。",
        "刘备知道吴军不肯出来，却不知道陆逊正等着他把兵摆开。",
      ] },
      { fold: "孙桓后来怎么说 · 会提到战事的结局", text: ["仗打完以后，孙桓见到陆逊说，先前确实怨你不来救我。到今天大局定了，才知道你调度得有道理。"], ids: ["sorry"] },
    ],
    effects: { liu: "大军上了岸，沿山连营。围夷道的兵也没有撤。", sun: "陆逊把兵都留在手里，由孙桓独自守城。" },
  },
  {
    year: yilingYears[5], time: "222 年六月—闰六月", title: "反攻", place: "猇亭", seats: [fangong],
    reveal: [
      { title: "每个人拿一把茅草", text: [
        "陆逊让士兵各拿一把茅草，用火攻破了营寨。火势一起，各军同时进攻，斩了张南、冯习和沙摩柯，攻破四十多座营。",
      ], ids: ["method", "fire"] },
      { title: "马鞍山", text: [
        "刘备登上马鞍山，让兵士围着自己列阵。陆逊督促各军从四面压上去，蜀军土崩瓦解，死了上万人。",
        "他趁夜逃走，驿站的人挑来铙和铠甲，烧了堵路，这才进了白帝城。",
      ], ids: ["hill", "night"] },
      { title: "堵在路上的两个人", text: [
        "朱然打破前锋，截断了蜀军的后路。",
        "从夷道脱身的孙桓，抢先卡住要道。刘备翻山越岭，才勉强逃出来。他又气又恨地说，我当年到京口时，孙桓还是个小孩，如今竟把我逼到这个地步。",
      ], ids: ["behind", "pass", "child"] },
      { title: "没有回来的人", text: [
        "傅肜断后，身边的兵都死光了，吴将喊他投降，他骂着战死。程畿坐船往回走，有人劝他丢下重船快跑，他说，我在军中，从来没有为躲避敌人逃跑过。",
        "马良也死在这一仗里。只有向宠的营完整地退了回来。",
        "黄权在江北，退路断了，只好领兵降魏。有人要抓他的妻儿，刘备说，是我对不起黄权，黄权没有对不起我。",
      ], ids: ["ledBy", "fuyong", "chengji", "liangDied", "intact", "surrender", "owed"] },
      { title: "两边的人怎样看陆逊", text: [
        "刘备又羞又恨地说，我竟被陆逊折辱，难道不是天意吗？",
        "吴军诸将这才明白，计策多半出自陆逊。他们从此服了他。",
      ], ids: ["heaven", "convinced"] },
      { fold: "远在北面的曹丕看出了什么", text: ["曹丕听说刘备连营七百多里，对群臣说，他不懂用兵，哪有拿七百里营寨抵挡敌人的？孙权报捷的信就要到了。七天以后，信果然来了。"], ids: ["sevenHundred"] },
      { fold: "数目和月份，各处写得不一样", text: [
        "攻破的营寨，《陆逊传》写四十多座，《吴主传》说蜀军前后有五十多座营。",
        "打败刘备的月份，《先主传》写在六月，《吴主传》写到闰月。",
        "蜀军的损失，《陆逊传》说死了上万，《吴主传》说斩杀和投降的共几万人，《傅子》说有八万多。蜀汉一方没有留下数目。",
      ], ids: ["fifty", "june", "intercalary", "eighty"] },
    ],
    effects: { liu: "主将和水陆军资损失殆尽，刘备逃入白帝城。", sun: "守住夷陵和荆州，陆逊从此有了威信。" },
  },
  {
    year: yilingYears[6], time: "222 年秋", title: "收兵", place: "武昌与白帝", seats: [huibing],
    reveal: [
      { title: "没过多久，魏军果然来了", text: [
        "八月，追到白帝附近的吴军退回巫县。",
        "九月，曹丕派三路大军南下，曹休等人出洞口，曹仁出濡须，曹真等人围南郡。",
      ], ids: ["back", "threeWays", "soon"] },
      { title: "同一个求和，这次答应了", text: [
        "《先主传》说，孙权听说刘备住在白帝，很害怕，入冬以后又派使者来求和。去年刘备在盛怒中拒绝，这一次他答应了，还派宗玮去回话。",
        "史书没有写他为什么改了主意。",
      ], ids: ["refused", "peace"] },
      { title: "两个人还通过信", text: [
        "刘备听说魏军来了，写信给陆逊说，贼兵已经到了江陵，我再往东来，将军觉得行不行？",
        "陆逊回信说，只怕你们刚打了败仗，伤还没有养好，眼下应当自己休养，没有工夫再用兵。",
      ], ids: ["again", "heal"] },
      { title: "各自收拾残局", text: [
        "赵云从江州赶到永安时，吴军已经退了。巴西太守阎芝凑了五千人，补上缺额。",
        "孙权让陆逊做荆州牧，封江陵侯。这一年，夷陵改名叫西陵。",
      ], ids: ["yunCame", "reinforce", "marquis", "xiling"] },
      { fold: "第二年春夏 · 永安托孤", text: [
        "223 年三月，三路魏军都退了。",
        "四月，刘备在永安去世。他对诸葛亮说，我的儿子若值得辅佐，就辅佐他。若没有才能，你可以自己作主。",
        "刘禅即位，诸葛亮主政，和孙权重新结盟。",
      ], ids: ["withdrawn", "entrust", "died", "allied"] },
    ],
    effects: { liu: "留在永安收拢残兵，答应与孙权讲和。", sun: "及时回师，迎上了三路魏军。" },
  },
];

export const seats: readonly { index: number; seat: Seat }[] = acts.flatMap((act, index) => act.seats.map(seat => ({ index, seat })));
export function seatAt(index: number, side: YilingSide): Seat {
  return acts[index].seats.find(seat => seat.side === side) ?? acts[index].seats[0];
}
/** Everything the reader can be asked in this battle. */
export const questions: Question[] = seats.flatMap(({ seat: { order, weighing } }) => [order, weighing.probe, weighing.forecast]);
export function waitingSeats(index: number, answers: Answers) {
  return acts[index].seats.filter(seat => !answers[seat.order.id]);
}
export function entriesFor(seat: Seat, tab: Tab, stage: number, answers: Answers) {
  return entriesHeard(seat.files, tab, stage, REVEALED, probed(seat.weighing.probe, answers));
}
/** The first seat of an act, unless the reader's own side also has one there. */
export function cursorAt(index: number, side: YilingSide): YilingCursor {
  return { mode: "yiling", index, side: yilingSeats[index].find(key => key === side) ?? yilingSeats[index][0] };
}

/* What a later act remembers. It names the seat, and never says who was right. */
const ordered = (seat: Seat, answers: Answers) => {
  const order = answers[seat.order.id];
  return order && order !== "skip" ? seat.order.options.findIndex(option => option.label === order) : -1;
};
const orderMemories: { to: Seat; from: Seat; lines: [string, string] }[] = [
  { to: zigui, from: chengdu, lines: [
    "在成都，你坐在刘备的位子上，决定亲自东征。现在，你已经到了秭归。",
    "在成都，你坐在刘备的位子上，想把兵转向关中。史实里他还是来了东面，推演照史实往下走。",
  ] },
  { to: pingdi, from: wuchang, lines: [
    "在武昌，你坐在孙权的位子上，受了魏的封。北面暂时没有动静，陆逊可以专心对付刘备。",
    "在武昌，你坐在孙权的位子上，没有受封。史实里他受了，推演照史实往下走，北面暂时没有动静。",
  ] },
  { to: xiaoting, from: zigui, lines: [
    "在秭归，你让黄权做先锋。史实里他被派去了江北，推演照史实往下走。",
    "在秭归，你决定亲自领兵。黄权去了江北，现在你身边没有他。",
  ] },
  { to: yidao, from: pingdi, lines: [
    "上一次，诸将要打吴班，你答应了。史实里陆逊没有动，后来谷中走出八千伏兵。这一次，他们又来催你。",
    "上一次，诸将要打吴班，你没有答应。这一次，他们又来催你。",
  ] },
  { to: fangong, from: yidao, lines: [
    "孙桓求救时，你分了兵。史实里陆逊没有派兵，推演照史实往下走，孙桓还困在夷道。",
    "孙桓求救时，你没有分兵。他现在还困在夷道，等着你的办法。",
  ] },
  { to: huibing, from: wuchang, lines: [
    "去年，你受了曹丕的封。现在，他用君主的口气给你写信。",
    "去年，你没有受曹丕的封。史实里孙权受了，所以现在曹丕用君主的口气写信来。",
  ] },
];
export function memoryOf(seat: Seat, answers: Answers): string | null {
  const memory = orderMemories.find(item => item.to === seat);
  const picked = memory ? ordered(memory.from, answers) : -1;
  return picked < 0 ? null : memory!.lines[picked];
}

/** A forecast is answered in the act where the records answer it. */
const forecastRecalls: { seat: Seat; index: number; lines: [string, string] }[] = [
  { seat: chengdu, index: 1, lines: [
    "刘晔正是这样劝曹丕的，只是要打的是孙权，不是刘备。曹丕没有听。",
    "曹丕没有出兵，他封孙权做了吴王。刘晔劝过他趁机渡江，他没有听。",
  ] },
  { seat: zigui, index: 3, lines: ["诸将确实都想出来打，陆逊拦住了他们。", "陆逊正是这样做的。诸将因此很不服气。"] },
  { seat: pingdi, index: 3, lines: ["谷里藏着八千人，正等着吴军来打吴班。", "刘备看不看轻陆逊，史书没有写。谷里却藏着八千伏兵。"] },
  { seat: yidao, index: 5, lines: ["夷道一直没有丢。蜀军大败时，城围也就解了。", "夷道一直没有丢。城里有多难，《陆逊传》没有写，只记下孙桓后来说自己曾经怨过陆逊。"] },
  { seat: xiaoting, index: 5, lines: ["吴军诸将也以为他怕了。他对孙权说的却是另一番话，他在等蜀军疲惫。", "陆逊说，蜀军停得太久，兵疲意沮，不会再有新办法了。他等的就是这个时候。"] },
  { seat: fangong, index: 5, lines: ["先攻的那一营确实没有打下来。后来用火，一口气攻破四十多座。", "朱然断了后路，孙桓卡住要道。刘备翻过山岭，还是进了白帝城。"] },
  { seat: wuchang, index: 6, lines: ["夷陵之战打完以前，魏军没有来。到了九月，三路大军一起南下。", "整个夷陵之战期间，魏军没有来。刘备败退以后，九月，三路大军才南下。"] },
  { seat: huibing, index: 6, lines: ["刘备写信问过陆逊，我再往东来行不行。他最后没有来，两家讲和了。", "刘备答应了求和。他也写信问过陆逊，我再往东来行不行。"] },
];
export function recallsAt(index: number, answers: Answers) {
  return forecastRecalls.flatMap(({ seat, index: at, lines }) => {
    const picked = foreseen(seat.weighing.forecast, answers);
    if (at !== index || !picked) return [];
    return [{ id: seat.weighing.forecast.id, seat: `第 ${seats.find(item => item.seat === seat)!.index + 1} 幕 · ${seat.name}`, said: picked.said, came: lines[seat.weighing.forecast.options.indexOf(picked)] }];
  });
}
export const recallActs = forecastRecalls.map(({ seat, index, lines }) => ({ id: seat.weighing.forecast.id, index, lines }));
export const memoryLines = orderMemories.map(({ to, lines }) => ({ to, lines }));
/** Said at the reveal of an act whose own forecast must still wait. */
export function pendingForecast(index: number, answers: Answers) {
  return acts[index].seats.flatMap(seat => {
    const picked = foreseen(seat.weighing.forecast, answers);
    const answered = forecastRecalls.find(item => item.seat === seat)!.index;
    return picked && answered > index ? [{ name: seat.name, said: picked.said, act: answered }] : [];
  });
}

/* The map. Schematic points only. */
export const places: Record<string, [number, number]> = {
  chengdu: [104.06, 30.66], langzhong: [105.97, 31.55], jiangzhou: [106.55, 29.56], hanzhong: [107.03, 33.07],
  baidi: [109.57, 31.04], wu: [109.88, 31.07], zigui: [110.68, 30.98], yiling: [111.29, 30.7], xiaoting: [111.43, 30.52],
  yidao: [111.5, 30.36], jiangling: [112.19, 30.35], wuling: [111.69, 29.03], hillpass: [110.55, 30.9], north: [111.08, 30.92],
  wuchang: [114.88, 30.38], luoyang: [112.62, 34.72], wan: [112.53, 33], ruxu: [117.85, 31.42], jianye: [118.78, 32.05],
};
export type Move = { party: "liu" | "sun" | "cao"; from: string; to: string; bend: number; envoy?: boolean };
export type Mark = { at: string; label: string; party?: Move["party"]; dock: "left" | "right" | "top" | "bottom" };
export type Scene = { moves: Move[]; marks: Mark[] };

const march: Move = { party: "liu", from: "chengdu", to: "zigui", bend: -.5 };
const front: Mark[] = [
  { at: "zigui", label: "秭归", party: "liu", dock: "top" },
  { at: "yiling", label: "夷陵 · 陆逊", party: "sun", dock: "right" },
];
/** What the map shows in one act. Before the reveal it is drawn from the seat alone. */
export function sceneFor(index: number, side: YilingSide, revealed: boolean): Scene {
  switch (index) {
    case 0: return revealed ? {
      moves: [{ ...march, to: "baidi" }, { party: "sun", from: "wuchang", to: "baidi", bend: .5, envoy: true }],
      marks: [{ at: "chengdu", label: "成都 · 刘备", party: "liu", dock: "top" }, { at: "jiangzhou", label: "江州 · 赵云", party: "liu", dock: "bottom" }, { at: "baidi", label: "白帝", party: "liu", dock: "top" }],
    } : {
      moves: [{ party: "liu", from: "langzhong", to: "jiangzhou", bend: -.3 }],
      marks: [{ at: "chengdu", label: "成都 · 刘备", party: "liu", dock: "bottom" }, { at: "langzhong", label: "阆中 · 张飞", party: "liu", dock: "top" },
        { at: "jiangzhou", label: "江州", party: "liu", dock: "bottom" }, { at: "yiling", label: "夷陵 · 陆逊", party: "sun", dock: "bottom" }],
    };
    case 1: return {
      moves: [{ party: "cao", from: "luoyang", to: "wuchang", bend: -.6, envoy: true }, { party: "liu", from: "baidi", to: "zigui", bend: -.15 }],
      marks: [{ at: "luoyang", label: "洛阳 · 曹丕", party: "cao", dock: "top" }, { at: "wuchang", label: "武昌 · 孙权", party: "sun", dock: "bottom" }, ...front.map(mark => ({ ...mark, dock: mark.at === "zigui" ? "left" as const : "bottom" as const }))],
    };
    case 2: return {
      moves: revealed ? [{ party: "liu", from: "zigui", to: "xiaoting", bend: .22 }, { party: "liu", from: "zigui", to: "north", bend: -.12 }]
        : [{ party: "liu", from: "wu", to: "zigui", bend: -.1 }],
      marks: [{ at: "zigui", label: revealed ? "秭归" : "秭归 · 刘备", party: "liu", dock: revealed ? "left" : "bottom" }, { at: "yiling", label: "夷陵", dock: "right" },
        ...revealed ? [{ at: "xiaoting", label: "猇亭 · 刘备", party: "liu", dock: "bottom" }, { at: "north", label: "黄权", party: "liu", dock: "top" }] as Mark[] : []],
    };
    case 3: return {
      moves: [{ party: "liu", from: "wu", to: "xiaoting", bend: .3 }, { party: "sun", from: "jiangling", to: "yiling", bend: .15 }],
      marks: [{ at: "wu", label: "巫县", party: "liu", dock: "top" }, front[1], { at: "xiaoting", label: "猇亭 · 刘备", party: "liu", dock: "bottom" }],
    };
    case 4: return {
      moves: [{ party: "liu", from: "zigui", to: "xiaoting", bend: .25 }, ...side === "liu" && !revealed ? [{ party: "liu", from: "xiaoting", to: "wuling", bend: .2, envoy: true }] as Move[] : []],
      marks: [front[0], front[1], { at: "xiaoting", label: "猇亭 · 刘备", party: "liu", dock: "left" }, { at: "yidao", label: "夷道 · 孙桓", party: "sun", dock: "bottom" }],
    };
    case 5: return {
      moves: revealed ? [{ party: "sun", from: "yiling", to: "xiaoting", bend: .1 }, { party: "sun", from: "yidao", to: "hillpass", bend: -.25 }, { party: "liu", from: "xiaoting", to: "baidi", bend: .35 }] : [],
      marks: revealed ? [front[1], { at: "xiaoting", label: "猇亭", dock: "bottom" }, { at: "baidi", label: "白帝 · 刘备", party: "liu", dock: "top" }]
        : [front[0], front[1], { at: "xiaoting", label: "猇亭 · 刘备", party: "liu", dock: "left" }, { at: "yidao", label: "夷道 · 孙桓", party: "sun", dock: "bottom" }],
    };
    default: return {
      moves: [{ party: "sun", from: "yiling", to: "baidi", bend: .3 }, ...revealed ? [
        { party: "cao", from: "wan", to: "jiangling", bend: -.3 }, { party: "cao", from: "luoyang", to: "ruxu", bend: -.5 }, { party: "cao", from: "luoyang", to: "jianye", bend: -.7 },
      ] as Move[] : []],
      marks: [{ at: "baidi", label: "白帝 · 刘备", party: "liu", dock: "top" }, { at: "wuchang", label: "武昌 · 孙权", party: "sun", dock: "bottom" },
        { at: "luoyang", label: "洛阳 · 曹丕", party: "cao", dock: "top" },
        ...revealed ? [{ at: "jiangling", label: "南郡", party: "sun", dock: "bottom" }, { at: "ruxu", label: "濡须", party: "sun", dock: "left" }, { at: "jianye", label: "洞口", party: "sun", dock: "bottom" }] as Mark[] : []],
    };
  }
}
export const settled: Camera[] = [
  [107.4, 30.7, 13], [113, 32.2, 11.6], [111, 30.8, 8], [110.9, 30.7, 8], [111, 30.6, 8], [110.6, 30.8, 8], [114.1, 32.3, 18],
];

/* The review of the whole campaign. */
const cite = (id: YilingSource): Citation => yilingSources[id];
export const ledger: { side: Move["party"]; name: string; before: string; gained: string; paid: string; sources: Citation[] }[] = [
  { side: "liu", name: "蜀汉", before: "失了荆州，刚立国，益州和汉中还在手里。", gained: "没有拿回荆州。讲和以后，东面不再打仗。",
    paid: "冯习、张南、傅肜、马良战死，黄权降魏，船只军资几乎丢光。刘备第二年在永安去世。", sources: (["june", "night", "liangDied", "peace"] as const).map(cite) },
  { side: "sun", name: "孙吴", before: "刚夺荆州，西面是刘备，北面是曹丕。", gained: "守住夷陵和荆州，也找到了能挑大梁的陆逊。",
    paid: "先向魏称臣，又得罪了魏。刚打完刘备，就要抵挡三路魏军。", sources: (["marquis", "xiling", "threeWays"] as const).map(cite) },
  { side: "cao", name: "曹魏", before: "刚代汉立国，坐看吴蜀开战。", gained: "孙权名义上称臣，黄权来降。",
    paid: "没有听刘晔的话趁机渡江。等到自己出兵，吴蜀已经不再打了。第二年三月，三路都退了回去。", sources: (["liuye", "surrender", "withdrawn"] as const).map(cite) },
];
/** What the records say came of each historical order. */
export const aftermath: Record<string, string> = {
  [chengdu.order.id]: "孙权两面受压，向魏称臣。刘备一路打到猇亭。",
  [wuchang.order.id]: "夷陵之战打完以前，魏军没有南下。",
  [zigui.order.id]: "兵败时，黄权隔在江北，回不来，只好降魏。",
  [pingdi.order.id]: "谷里的八千伏兵只好自己走了出来。",
  [yidao.order.id]: "夷道没有丢，陆逊反攻以后解了围。",
  [xiaoting.order.id]: "两军又相持下去，直到陆逊用火攻破了营寨。",
  [fangong.order.id]: "攻破四十多座营寨，刘备逃进白帝城。",
  [huibing.order.id]: "九月，三路魏军南下，吴军已经有了准备。",
};
export function recapRows(answers: Answers) {
  return seats.map(({ index, seat }) => {
    const order = answers[seat.order.id];
    const open = waitingSeats(index, answers).length === 0;
    return { id: seat.order.id, index, side: seat.side, name: seat.name, title: seat.title, order: order ?? null,
      thought: foreseen(seat.weighing.forecast, answers)?.said ?? null,
      historical: open ? seat.order.historical : null, came: open ? aftermath[seat.order.id] : null };
  });
}

/** Three times the Wu side was urged to move, and three times it could hold still. */
const restraint: { seat: Seat; urged: string; still: number; did: [string, string] }[] = [
  { seat: pingdi, urged: "诸将要打吴班", still: 1, did: ["出兵打了", "没有动"] },
  { seat: yidao, urged: "诸将要救孙桓", still: 1, did: ["分兵去救了", "没有动"] },
  { seat: huibing, urged: "诸将要追刘备", still: 1, did: ["接着攻打白帝", "收了兵"] },
];
export function restraintRecall(answers: Answers) {
  const rows = restraint.flatMap(({ seat, urged, still, did }) => {
    const picked = ordered(seat, answers);
    return picked < 0 ? [] : [{ id: seat.order.id, seat: seat.name, urged, did: did[picked], stayed: picked === still }];
  });
  if (rows.length < 2) return null;
  const stayed = rows.filter(row => row.stayed).length;
  return { rows, line: stayed === rows.length ? "每一次，你都按住了没有动。史实里，陆逊和孙权也是这样选的。"
    : !stayed ? "每一次，你都动了手。史实里，陆逊和孙权都忍住了。"
    : "有时你动了手，有时你忍住了。史实里，三次都没有动。" };
}

export const threads: { name: string; line: string; steps: { index: number; side: Move["party"]; text: string; id: YilingSource }[] }[] = [
  { name: "谁劝过刘备", line: "劝的话都留了下来，听没听进去是另一回事。", steps: [
    { index: 0, side: "liu", text: "赵云劝他先打曹丕，不要和吴开战。", id: "zhaoyun" },
    { index: 0, side: "liu", text: "秦宓说天时不利，被关进牢里。", id: "jailed" },
    { index: 2, side: "sun", text: "诸葛瑾写信问他，关羽和先帝谁更亲。裴松之觉得，这种空泛的话劝不动一个悲痛的人。", id: "empty" },
    { index: 2, side: "liu", text: "黄权担心水军进易退难，请求替他打头阵。", id: "huangquan" },
    { index: 5, side: "liu", text: "战败后，诸葛亮说，法正若在，一定能劝住他。", id: "fazheng" },
  ] },
  { name: "夹在中间的曹丕", line: "两家开战时他没有动手，等他动手，两家已经讲和。", steps: [
    { index: 1, side: "cao", text: "刘晔劝他趁机渡江，他不肯，封孙权做了吴王。", id: "pi" },
    { index: 5, side: "cao", text: "他看出刘备连营七百里一定会败。", id: "sevenHundred" },
    { index: 6, side: "cao", text: "他要孙权的儿子做人质，没有要到。", id: "hostage" },
    { index: 6, side: "cao", text: "九月，他派三路大军南下。", id: "threeWays" },
  ] },
  { name: "诸将服不服陆逊", line: "从不听调遣，到心服口服，隔了半年。", steps: [
    { index: 3, side: "sun", text: "将领们各仗资历，不肯听从。陆逊按剑说话。", id: "proud" },
    { index: 3, side: "sun", text: "他不打吴班，诸将以为他怕了刘备。", id: "afraid" },
    { index: 4, side: "sun", text: "他不救孙桓，孙桓自己也怨过他。", id: "sorry" },
    { index: 5, side: "sun", text: "他要反攻，诸将又说太晚了。", id: "early" },
    { index: 5, side: "sun", text: "打败刘备以后，诸将才服了。", id: "convinced" },
  ] },
];
export const accounts: { text: string; id: YilingSource }[] = [
  { text: "《先主传》只用一句话写了大败，还把陆逊写成「陆议」，那是他原来的名字。", id: "june" },
  { text: "《吴主传》写得像捷报，说斩杀和投降的有几万人。", id: "intercalary" },
  { text: "《傅子》出自魏晋人之手，把死伤写到八万多。", id: "eighty" },
  { text: "放火的办法见于《陆逊传》，《先主传》没有提到火。", id: "fire" },
  { text: "《杨戏传》收录的赞语，把大祸归到冯习一个人轻敌上。", id: "blame" },
];
