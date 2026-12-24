import { tiesAt, type Card, type Figure, type Tab, type Tie } from "./council.ts";
import type { SiegeSource } from "./siegeSources.ts";
import { entriesHeard, foreseen, probed, type Answers, type NeedingEntry, type Weighing } from "./weighing.ts";

// 赤壁第六幕，江陵城内外两席。Both seats face the same question: men of their own
// are surrounded and outnumbered. The sources do not say which rescue came first,
// so neither file may tell what happened on the other side.
export type Camp = "outside" | "inside";
export const camps = {
  outside: {
    seat: "周瑜", self: "瑜", where: "城外", dateline: "208 年冬—209 年 · 江陵城外",
    shots: [
      { name: "隔江", title: "曹仁还守着江陵" },
      { name: "夷陵", title: "甘宁孤军在外" },
      { name: "掂量", title: "兵少，怎么分" },
      { name: "下令", title: "由你下令" },
    ],
  },
  inside: {
    seat: "曹仁", self: "仁", where: "城里", dateline: "208 年冬—209 年 · 江陵城里",
    shots: [
      { name: "登城", title: "前锋到了城下" },
      { name: "被围", title: "三百人出城" },
      { name: "掂量", title: "满城的人都看着" },
      { name: "下令", title: "由你下令" },
    ],
  },
} as const;
export const REVEALED = 4;

export function lastBeat(camp: Camp, shot: number) {
  return { outside: [0, 2, 1, 0], inside: [0, 2, 1, 0] }[camp][shot];
}

// The two orders. The recap and the walk's answers share the ids.
export const siegeSeats = [
  {
    side: "sun", name: "周瑜", title: "夷陵告急", id: "red-cliffs-zhou-yiling",
    question: "救不救甘宁？",
    options: [
      { label: "留凌统守营，自己带兵去救", reason: "甘宁那一千人保得住，夷陵也还在手里。可营里留的人少，曹仁若趁机出城，凌统未必挡得住。" },
      { label: "不分兵，让甘宁自己守住夷陵", reason: "大军不动，曹仁就找不到空隙。可甘宁若守不住，往后谁还敢替你领孤军在外？" },
    ],
    historical: "周瑜采用吕蒙的办法，留凌统守住后方，亲自和吕蒙去救甘宁，解了夷陵之围。",
    speaker: "《周瑜传》", source: "relieved",
  },
  {
    side: "cao", name: "曹仁", title: "城下被围", id: "red-cliffs-ren-niujin",
    question: "救不救牛金？",
    options: [
      { label: "披甲上马，带几十骑出城去救", reason: "主将肯冒险救人，守城的人才肯跟你死守。可你若回不来，江陵就没有主将了。" },
      { label: "不出城，守住江陵", reason: "三百人和一座城，轻重分明。可他们是你派出去的，城上的人正看着你怎么做。" },
    ],
    historical: "曹仁带几十名骑兵冲进包围，救出牛金。看见还有人没出来，他又冲了回去。",
    speaker: "《曹仁传》", source: "ditch",
  },
] as const;

export const outsideVoices: Card<SiegeSource>[] = [
  {
    beat: 0, name: "甘宁", stance: "请求先取夷陵",
    text: "江陵一时攻不下来。他提议先直接去取夷陵，一去就得了城，带人守在里面。",
    tie: "他从前在黄祖手下，后来投奔孙权。",
    sources: ["yiling", "father"],
  },
  {
    beat: 0, name: "吕蒙", stance: "不肯吞并降将的兵",
    text: "益州将领袭肃带兵来归附，你想把他的兵分给吕蒙。吕蒙说，人家远道来投，应当给他添兵，不该夺他的兵。",
    tie: "孙权同意他的话，把兵还给了袭肃。",
    sources: ["xisu"],
  },
  {
    beat: 2, name: "诸将", stance: "兵少，分不出来",
    text: "他们认为兵力太少，不能分去夷陵。",
    tie: "《吕蒙传》没有写下他们的姓名。",
    sources: ["short"],
  },
  {
    beat: 2, name: "吕蒙", stance: "你去，留凌统守营",
    text: "他说，留下凌统，自己和你同去，解围不用多久。他担保凌统能守十天。",
    tie: "这是他替凌统说的话。凌统自己怎么说，史书没有写。",
    sources: ["tenDays"],
  },
  {
    beat: 2, name: "凌统", stance: "要替仇人守住营寨",
    text: "甘宁还在黄祖手下时，射死了他的父亲凌操。如今要救的是甘宁，守营的却是他。",
    tie: "孙权后来不许他向甘宁寻仇。",
    sources: ["father", "feud"],
    note: "两人的仇怨见于裴注引《吴书》。凌统当时怎么想，没有记载。",
  },
];

export const insideVoices: Card<SiegeSource>[] = [
  {
    beat: 1, name: "陈矫", stance: "劝你不要去",
    text: "他说敌军人多，挡不住。就算丢掉几百人，又有什么要紧，将军何必亲自去拼命。",
    tie: "他是你的长史。这时他和别人一起拉住了你。",
    sources: ["why", "held", "aide"],
  },
];

export const weighings: { outside: Weighing<"ning" | "ren", SiegeSource>; inside: Weighing<"rally" | "firm", SiegeSource> } = {
  outside: {
    probe: {
      id: "red-cliffs-outside-probe",
      question: "下令以前，你先查问哪一件？",
      options: [
        { label: "夷陵还撑得住吗", probe: "ning" },
        { label: "曹仁会不会趁机出城", probe: "ren" },
      ],
    },
    matters: {
      ning: {
        title: "夷陵还撑得住吗",
        points: [
          "曹军架起高楼，往城里射箭，密得像下雨。",
          "守军都害怕，只有甘宁照样谈笑。",
          "他手下连新得的兵算上，才满一千人。围城的有五六千。",
        ],
        weighs: "甘宁沉得住气，也许还能撑几天，你不必急着动。可他人太少，里面还有刚得来的兵，一旦城破，这支人马就没了。",
        note: "围城的情形见于《甘宁传》。来报急的人怎样向你说，没有记载。由你来查问，是编排。",
        sources: ["towers", "yiling"],
      },
      ren: {
        title: "曹仁会不会趁机出城",
        points: [
          "他分出五六千人去围夷陵，城里的兵也少了。",
          "城中粮多，他不必急着决战。",
          "可他不是只会守城的人。官渡那年，他带骑兵打败过刘备，又击溃过袁绍派来截路的部队。",
        ],
        weighs: "曹仁也分了兵，眼下未必敢出城。可他打仗一向敢冲，吕蒙担保的又只有十天。你回来晚了，营寨就危险。",
        note: "这几件事分别见于《甘宁传》《吴录》和《曹仁传》。你当时知道多少，史书没有写。由你来对照，是编排。",
        sources: ["yiling", "bargain", "routed", "raider"],
      },
    },
    forecast: {
      id: "red-cliffs-outside-forecast",
      question: "刘备要走的那两千人，依你看，他会怎样用？",
      options: [
        { label: "照约定，去截曹仁的后路", said: "刘备会照约定去截曹仁的后路",
          reason: "后路一断，江陵早晚守不住，对他也有好处。可这一路由他去走，走到哪里，你看不见。",
          weighs: "刘备会去截后路。照这样想，曹仁要顾着背后，你就能放手去夷陵。可他要绕远路，眼前这一仗帮不上你。" },
        { label: "先替他自己打算", said: "刘备会先替他自己打算",
          reason: "他还没有立足的地方，总得给自己找一块地。可曹操随时会再来，他也未必敢丢开你。",
          weighs: "刘备会先替自己打算。照这样想，眼前只能靠自己的兵，更不该分出去。可兵越少，甘宁那一千人也越丢不起。" },
      ],
    },
  },
  inside: {
    probe: {
      id: "red-cliffs-inside-probe",
      question: "上马以前，你先想起哪一件旧事？",
      options: [
        { label: "被张绣追上的那一次", probe: "rally" },
        { label: "围攻壶关的那一次", probe: "firm" },
      ],
    },
    matters: {
      rally: {
        title: "被张绣追上的那一次",
        points: [
          "那年你跟曹操征讨张绣，回军时被他追上，打了败仗。",
          "士卒都泄了气。你出来激励他们，又把张绣打败了。",
        ],
        weighs: "泄了的气，主将能拉回来。三百人当着全城的面丢掉，往后更难守。可那一次你身后有大军，这一次出了城，身边只有几十骑。",
        note: "这件事见于《曹仁传》。上马以前你想起过什么，史书没有写。由你来回想，是编排。",
        sources: ["rally"],
      },
      firm: {
        title: "围攻壶关的那一次",
        points: [
          "那年围攻壶关，几个月都没有打下来。",
          "你对曹操说，城池坚固，粮食又多，硬攻会伤士卒，围着又要拖很久。",
        ],
        weighs: "如今守城的是你，城里也有粮。照你自己的道理，守着就能把周瑜拖住。可守得久靠的是人，城上的人正看着你怎样对待那三百人。",
        note: "这件事见于《曹仁传》。上马以前你想起过什么，史书没有写。由你来回想，是编排。",
        sources: ["firm"],
      },
    },
    forecast: {
      id: "red-cliffs-inside-forecast",
      question: "依你看，江陵守得住吗？",
      options: [
        { label: "守得住，周瑜耗不起", said: "江陵守得住，周瑜耗不起",
          reason: "城里有存粮，对方却要顶着城墙来攻。可曹操已经北归，会不会再派大军来，你没有准信。",
          weighs: "江陵守得住。照这样想，主将更不该轻易冒险。可要守得久，先得让城里的人肯跟你守。" },
        { label: "守不住，早晚要放弃", said: "江陵守不住，早晚要放弃",
          reason: "曹操刚打了败仗，江陵孤悬在南面。可襄阳和当阳还有自己人，北去的路眼下也还通着。",
          weighs: "江陵早晚要放弃。照这样想，多保住一些人，日后撤走就多一分力气。可主将若先折在城外，连撤走都难了。" },
      ],
    },
  },
};

export type Matter = "ning" | "ren" | "rally" | "firm";
type Item = NeedingEntry<Matter, SiegeSource>;
export const files: Record<Camp, Item[]> = {
  outside: [
    { tab: "军情", label: "曹仁", from: 0, source: "pursuit", text: "曹操留他和徐晃守江陵，又让乐进守襄阳。" },
    { tab: "军情", label: "刘备", from: 0, source: "lent", text: "他和你一起追到南郡，要走了两千人，说去截曹仁的后路。" },
    { tab: "军情", label: "夷陵", from: 1, source: "yiling", text: "甘宁得了城，又被五六千人围住。" },
    { tab: "军情", label: "高楼与箭雨", from: 2, needs: "ning", source: "towers", text: "守军害怕，只有甘宁照样谈笑。" },
    { tab: "军情", label: "曹仁旧事", from: 2, needs: "ren", source: "raider", text: "官渡那年，他在鸡洛山打垮了袁绍派来截路的部队。" },

    { tab: "军需", label: "江陵存粮", from: 0, grade: "足", source: "bargain", text: "刘备说城中粮多。有多少，没有数目。" },
    { tab: "军需", label: "你的兵力", from: 0, source: "tooFew", text: "出兵时说是三万人。打到现在还剩多少，史书没有写。" },
    { tab: "军需", label: "你的船粮", from: 0, grade: "未详", text: "围城要吃多久的粮，几篇传记都没有写。" },

    { tab: "文书", label: "换兵的约定", from: 0, source: "bargain", text: "刘备让张飞带一千人跟你，换你两千人跟他，从夏水绕到曹仁背后。" },
    { tab: "文书", label: "孙权的嘱咐", from: 0, source: "trusted", text: "出兵时他说，不顺利就回去找他。" },
    { tab: "文书", label: "袭肃来归", from: 1, source: "xisu", text: "他带兵来投。吕蒙劝你们不要夺他的兵。" },
  ],
  inside: [
    { tab: "军情", label: "周瑜", from: 0, source: "wall", text: "领着几万人来攻，前锋几千人先到。" },
    { tab: "军情", label: "刘备", from: 0, source: "pursuit", text: "他和周瑜一起追到了南郡。眼下在哪里，你没有确切消息。" },
    { tab: "军情", label: "夷陵", from: 0, source: "encircled", text: "甘宁先占了夷陵，你分出五六千人去围。" },
    { tab: "军情", label: "襄阳", from: 0, source: "yuejin", text: "乐进留守襄阳，在你北面。" },
    { tab: "军情", label: "当阳", from: 0, source: "dangyang", text: "满宠驻在当阳，也在你北面。" },

    { tab: "军需", label: "江陵军实", from: 0, source: "stores", text: "这里原先就存着军需，曹操南下时怕刘备抢先占去。如今还有多少，没有数目。" },
    { tab: "军需", label: "守城兵力", from: 0, grade: "未详", text: "城里有多少兵，《曹仁传》没有写。" },

    { tab: "文书", label: "留守之命", from: 0, source: "charge", text: "曹操任你为行征南将军，留在江陵抵挡周瑜。" },
    { tab: "文书", label: "旧事 · 张绣", from: 2, needs: "rally", source: "rally", text: "败退时你激励士卒，反过来打败了张绣。" },
    { tab: "文书", label: "旧事 · 壶关", from: 2, needs: "firm", source: "firm", text: "你说过，城坚粮多的地方，硬攻不是好办法。" },
  ],
};
export function entriesFor(camp: Camp, tab: Tab, stage: number, answers: Answers) {
  const heard: Matter | null = camp === "outside" ? probed(weighings.outside.probe, answers) : probed(weighings.inside.probe, answers);
  return entriesHeard(files[camp], tab, stage, REVEALED, heard);
}

export type Person = "瑜" | "普" | "宁" | "蒙" | "统" | "备" | "仁" | "权" | "操" | "矫" | "金" | "晃";
export const people: Record<Camp, Partial<Record<Person, Figure>>> = {
  outside: {
    瑜: { name: "周瑜", role: "你", x: 50, y: 47, from: 0 },
    权: { name: "孙权", role: "在后方", x: 50, y: 9, from: 0 },
    仁: { name: "曹仁", role: "守江陵", x: 85, y: 9, from: 0 },
    备: { name: "刘备", role: "盟军", x: 85, y: 47, from: 0 },
    普: { name: "程普", role: "右督", x: 15, y: 9, from: 0 },
    宁: { name: "甘宁", role: "困在夷陵", x: 15, y: 47, from: 1 },
    蒙: { name: "吕蒙", role: "部将", x: 72, y: 88, from: 1 },
    统: { name: "凌统", role: "部将", x: 28, y: 88, from: 1 },
  },
  inside: {
    仁: { name: "曹仁", role: "你", x: 50, y: 47, from: 0 },
    操: { name: "曹操", role: "已经北归", x: 50, y: 9, from: 0 },
    晃: { name: "徐晃", role: "同守江陵", x: 15, y: 25, from: 0 },
    矫: { name: "陈矫", role: "长史", x: 15, y: 70, from: 0 },
    金: { name: "牛金", role: "部将", x: 50, y: 88, from: 0 },
    瑜: { name: "周瑜", role: "在城外", x: 85, y: 70, from: 0 },
    备: { name: "刘备", role: "周瑜盟军", x: 85, y: 25, from: 0 },
  },
};
export const ties: Record<Camp, Tie<Person, SiegeSource>[]> = {
  outside: [
    { pair: ["瑜", "权"], label: "交付大军", source: "trusted", from: 0, text: "他说，打得顺就放手去办，不顺就回去找他。" },
    { pair: ["瑜", "备"], label: "换兵", source: "bargain", from: 0, text: "他用张飞和一千人，换走你两千人。" },
    { pair: ["瑜", "普"], label: "不睦", source: "discord", from: 0, text: "你待人宽厚，唯独和程普不和。" },
    { pair: ["瑜", "仁"], label: "隔江对峙", source: "facing", from: 0, text: "你在南岸，他在北岸的江陵。" },
    { pair: ["仁", "备"], label: "官渡旧敌", source: "routed", from: 0, text: "刘备曾替袁绍在许都以南活动，被曹仁打跑。" },
    { pair: ["瑜", "宁"], label: "派往夷陵", source: "short", from: 1, text: "你派他先占夷陵。如今他来求救。" },
    { pair: ["瑜", "蒙"], label: "分兵之议", source: "xisu", from: 1, text: "你想给他添兵，他替袭肃推辞了。" },
    { pair: ["宁", "统"], label: "杀父之仇", source: "father", from: 1, text: "甘宁在黄祖手下时，射死了凌统的父亲凌操。" },
  ],
  inside: [
    { pair: ["仁", "操"], label: "同族兄弟", source: "cousin", from: 0, text: "你是曹操的堂弟。他把江陵交给了你。" },
    { pair: ["仁", "矫"], label: "长史", source: "aide", from: 0, text: "他任征南长史，在你手下办事。" },
    { pair: ["仁", "金"], label: "派他出城", source: "wall", from: 0, text: "你招募三百人，让他带出去挑战。" },
    { pair: ["仁", "晃"], label: "同守江陵", source: "pursuit", from: 0, text: "曹操把你们两人留在这里。" },
    { pair: ["仁", "备"], label: "官渡旧敌", source: "routed", from: 0, text: "你曾带骑兵把他打跑。" },
    { pair: ["瑜", "备"], label: "一同追来", source: "pursuit", from: 0, text: "赤壁以后，两人一起追到南郡。" },
  ],
};
export function tiesFor(camp: Camp, person: Person, stage: number) {
  return tiesAt(ties[camp], person, stage);
}

/** Zhou Yu's order at Red Cliffs, taken up again outside Jiangling. The same seat. */
export function planMemory(answers: Answers, seat: { id: string; options: readonly { label: string }[] }) {
  const at = seat.options.findIndex(option => option.label === answers[seat.id]);
  return at < 0 ? null : at === 0
    ? "在赤壁，你坐在周瑜的位子上，用了黄盖的计。曹操退走了，江陵却还在曹仁手里。"
    : "在赤壁，你坐在周瑜的位子上，选了先守住南岸。史书里，火攻之后曹操退走了，江陵却还在曹仁手里。";
}

/** Two rescues, set side by side without a score. No order of play is assumed. */
export function rescueContrast(answers: Answers) {
  const [zhou, ren] = siegeSeats.map(({ id, options }) => options.findIndex(option => option.label === answers[id]));
  const outside = zhou < 0 ? null : `坐在周瑜的位子上，你${zhou === 0 ? "亲自去救甘宁" : "没有分兵去救甘宁"}。`;
  const inside = ren < 0 ? null : `坐在曹仁的位子上，你${ren === 0 ? "亲自出城去救牛金" : "没有出城去救牛金"}。`;
  if (!outside && !inside) return null;
  const turn = zhou < 0 || ren < 0 ? null : [
    ["两处被围，你都选了主将亲自去救。周瑜身后还有凌统守营，曹仁身后只剩一座没有主将的城，冒的险并不一样。",
      "你肯为甘宁分兵，却没有为牛金出城。一边是一千人和一座城，一边是三百人。人数、距离和主将的安危，都会改变这笔账。"],
    ["你没有为甘宁分兵，却肯为牛金出城。夷陵要走远路，牛金就在城下。眼前看得见的人，往往更难丢下。",
      "两处被围，你都选了先稳住大局。这也正是周瑜的诸将和陈矫的主张。他们担心的事，都有道理。"],
  ][zhou][ren];
  return { outside, inside, turn };
}

/** What each forecast looks like against the record. Belief and order stay apart. */
export function troopsRecall(answers: Answers) {
  const picked = foreseen(weighings.outside.forecast, answers);
  if (!picked) return null;
  return `坐在周瑜的位子上，你估计${picked.said}。`;
}
export function cityRecall(answers: Answers) {
  const picked = foreseen(weighings.inside.forecast, answers);
  if (!picked) return null;
  const holds = picked === weighings.inside.forecast.options[0];
  return `坐在曹仁的位子上，你估计${picked.said}。` + (holds
    ? "他守了一年多，最后还是走了。周瑜耗得起。"
    : "他最后确实走了，却先守了一年多。");
}
