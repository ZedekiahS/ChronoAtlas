import type { GuanduSide } from "./liuBeiItinerary.ts";
import type { guanduSources } from "./guanduSources.ts";

export type GuanduSource = keyof typeof guanduSources;
type Commander = Exclude<GuanduSide, "liu">;
type Option = { label: string; reasoning: string };
type Decision = { actor: Commander; question: string; options: [Option, Option] };
type Scene = {
  title: string;
  time: string;
  views: Record<GuanduSide, { place: string; brief: string }>;
  decision?: Decision;
  fact: string;
  consequence: string;
  quote: GuanduSource;
  evidence: GuanduSource[];
  note?: string;
};

export const commanders = { yuan: "袁绍", cao: "曹操", liu: "刘备" };
export type GuanduPick = 0 | 1 | "skip";
export type GuanduAnswers = Partial<Record<number, GuanduPick>>;

// The two orders are separate exercises. Whichever is played first, the other
// commander faces the documented situation, never a generated counterfactual.
const wuchao: Scene = {
  title: "乌巢告急", time: "建安五年 · 十月天明",
  views: {
    yuan: { place: "袁军大营", brief: "淳于琼的粮营遭到急攻。张郃催你赶快去救，郭图却指向对面的曹营。曹营还留了多少守军？粮营能撑到你攻下曹营吗？" },
    cao: { place: "乌巢一线", brief: "淳于琼已经退入营中，曹军还没攻破营门。袁绍若派兵来救，攻营的将士就要腹背受敌。若他径直去打你的大营，守军撑得住吗？" },
    liu: { place: "汝南一线", brief: "你手里还有跟随自己的旧部。北边两营隔得近，消息到这里却要走很远。眼下还看不出谁能腾出兵来南下。" },
  },
  decision: {
    actor: "yuan", question: "粮营告急，主力往哪里调？",
    options: [
      { label: "听张郃，主力急救乌巢", reasoning: "你把粮道放在第一位。张郃担心曹营坚固，攻不下来，救兵再回头就来不及了。可把主力调走，也就放过了曹操离营的时机。" },
      { label: "听郭图，主力攻曹营，迫使敌军回援", reasoning: "你赌的是两边谁先破营。郭图想逼曹操回救，袁绍还想到另一层，拿下曹营，曹操就无处可归。代价是淳于琼得靠少量援军多撑一阵。" },
    ],
  },
  fact: "袁绍派轻骑救淳于琼，重兵攻曹营。曹营未下，乌巢被攻破。",
  consequence: "袁绍与袁谭渡河北还。张郃等人归曹，袁军溃散。这两件事谁先谁后，两传记法不同。",
  quote: "split", evidence: ["wuchao", "rescue", "attack", "motive", "escape", "collapse"],
  note: "《武帝纪》把张郃等人归降写在袁军大溃之前。《张郃传》先写军溃，再写张郃怕郭图进谗而投曹。裴松之指出了两说的出入。",
};

const night: Scene = {
  title: "许攸来投", time: "建安五年 · 十月",
  views: {
    cao: { place: "曹军大营", brief: "袁绍的谋士许攸来投，说淳于琼领兵接粮，守备松懈。帐下有人疑心，荀攸、贾诩却劝你出击。粮车会走，这个机会能等到明天吗？" },
    yuan: { place: "袁军大营", brief: "你已派淳于琼等人接应粮车。两军在官渡相持，前线每天都在耗粮。下一批粮车几时能进大营？" },
    liu: { place: "汝南一线", brief: "你正设法在南边与当地人马合兵。袁绍盼你从背后牵制曹操。至于两军主帅今夜各有什么打算，你手边没有消息。" },
  },
  decision: {
    actor: "cao", question: "只凭新降之人的消息，今夜出不出兵？",
    options: [
      { label: "留下守军，亲率轻兵夜袭", reasoning: "你押的是来得及。运粮兵正在宿营，一旦起行，许攸说的位置就未必有用了。可你亲自出马，也把自己的大营交到了别人手里。" },
      { label: "留守本营，先查清虚实", reasoning: "你和帐下起疑的人有同样的顾虑。若消息有误，半夜带精兵离营，谁来挡袁绍？可等斥候回来，粮车也许已经入营。" },
    ],
  },
  fact: "曹操听从荀攸、贾诩的劝说，留曹洪守营，亲率步骑五千夜行，天明赶到。",
  consequence: "曹军赶到时，淳于琼先出阵，随后退入营中。袁绍如今要决定主力往哪里去。",
  quote: "raid", evidence: ["arrival", "doubt", "report", "depot", "wuchao"],
  note: "《武帝纪》记夜行的是曹军，许攸来投的时辰未详。粮营在袁营以北四十里，起算点是袁营。《张郃传》点明乌巢。",
};

export const guanduActs: Scene[] = [
  {
    title: "徐州之隙", time: "建安五年 · 正月",
    views: {
      yuan: { place: "河北", brief: "曹操离开官渡，亲自去打徐州的刘备。田丰催你趁机袭击曹操后方。眼下你有多少时间，全看刘备能撑多久。" },
      cao: { place: "东征途中", brief: "先前派去的将领没能拿下刘备。你亲自东去，留下身后的袁绍。要在他动手前赶回官渡，东边这一仗就不能拖。" },
      liu: { place: "徐州", brief: "你在徐州举兵，挡住了曹操先前派来的人。现在他亲自来了。袁绍若从北面出兵，曹操还能在这里留多久？" },
    },
    decision: {
      actor: "yuan", question: "曹操东去，你现在就出兵吗？",
      options: [
        { label: "趁他不在，立即袭击后方", reasoning: "你抓住了田丰看重的时机。曹操若被刘备缠住，救东就难顾西。风险在于，你不知道徐州多久会分出胜负。" },
        { label: "暂不出兵，等徐州的消息", reasoning: "等一等，能看清徐州的形势。可田丰担心，等到消息传来，曹操也快回来了。史书只记袁绍以儿子患病推辞，这些权衡是推想。" },
      ],
    },
    fact: "袁绍以儿子患病为由，没有采纳田丰的建议。曹操击败刘备，回到官渡。",
    consequence: "刘备转投袁绍。曹操回师时，袁军还没有乘虚出击。",
    quote: "tian", evidence: ["xu", "refuge"],
  },
  {
    title: "白马解围", time: "建安五年 · 二月至四月",
    views: {
      yuan: { place: "黎阳", brief: "颜良等人围住白马，你的大军在黎阳。西面延津却传来曹军要渡河的消息。若让曹操绕到身后，前面的围城军怎么办？" },
      cao: { place: "延津至白马", brief: "白马在东。荀攸却建议先往西边的延津去。要赶在颜良反应过来之前救下白马，得先让袁绍把兵分出去。" },
      liu: { place: "袁绍军中", brief: "你从徐州败走，投奔了袁绍。如今袁军围住白马，你还在河北收拢旧部。先前失散的将士，能有多少人归队？" },
    },
    fact: "曹操在延津摆出渡河的架势。袁绍分兵向西，曹操随即轻兵急赴白马。关羽斩颜良，白马解围。",
    consequence: "看看延津和白马之间的距离。袁军向西分兵时，曹军已经转头向东。解围后，曹军带着白马百姓沿河西撤。",
    quote: "baima", evidence: ["yanliang", "west"],
  },
  {
    title: "渡河南下", time: "建安五年 · 白马解围后",
    views: {
      yuan: { place: "黄河岸边", brief: "曹军沿河西撤，辎重和百姓都在路上。沮授劝你把主力留在延津，只分兵去官渡。追兵能过河，败兵能不能顺利回来？" },
      cao: { place: "延津南", brief: "白马的人和车正沿河向西移。袁军若紧追，跑在前面的骑兵会先碰到辎重。你要给跟在后面的人争取时间。" },
      liu: { place: "袁军阵前", brief: "你从徐州败走，如今在袁绍军中。河对面是刚刚救出白马守军的曹操。若要追击，先得渡河。" },
    },
    decision: {
      actor: "yuan", question: "追兵过河，主力跟不跟？",
      options: [
        { label: "主力留屯延津，先分兵南下", reasoning: "你给军队留了一条退路。沮授担心大军一旦尽出，吃了败仗就很难一起撤回来。可先渡河的人手也会少些。" },
        { label: "主力渡河，紧追曹军", reasoning: "你想趁曹军带着人和车还没走远，把兵力用在眼前。河水也会横在自己背后，追得越紧，回撤越难。" },
      ],
    },
    fact: "袁绍渡河，驻军延津南。刘备与文丑出战，曹军击破追兵，文丑战死。",
    consequence: "白马、延津两战，袁军接连失去颜良和文丑。曹操退回官渡，袁绍继续进逼。",
    quote: "wenchou", evidence: ["cross"],
    note: "沮授劝留主力见裴注引《献帝传》。《袁绍传》说曹军斩文丑，没有指明是谁动的手。",
  },
  {
    title: "官渡相持", time: "建安五年 · 秋",
    views: {
      cao: { place: "官渡", brief: "挡住追兵已是几个月前的事。如今袁军的营垒一步步逼近，箭落如雨。军粮快尽了，你写信给荀彧，商量退回许县。" },
      yuan: { place: "官渡前线", brief: "沮授算的是粮账。北方储备较足，拖下去对你有利。可把营垒一步步推近，眼看就能压住对面，还要再等多久？" },
      liu: { place: "汝南一线", brief: "汝南的刘辟等人起兵响应袁绍。你奉命与他们一道袭扰许县附近，把曹军的目光从北边引回来。" },
    },
    decision: {
      actor: "cao", question: "粮食快尽了，要不要退回许县？",
      options: [
        { label: "退回许县，引袁军追来", reasoning: "你想换个地方再战，这也是曹操写信时考虑过的办法。难处是拔营的一刻。袁军就在对面，很可能趁乱追击。" },
        { label: "听荀彧，守住官渡", reasoning: "你愿意再撑一阵，等袁军露出破绽。荀彧担心一退就被对手乘虚而入。可留在这里，每一天都要消耗余粮。" },
      ],
    },
    fact: "曹操采纳荀彧的意见，留在官渡。袁绍也没有按沮授的建议慢慢消耗曹军，仍向前推进。",
    consequence: "两军都盯着营垒，营外的粮道却越来越要紧。袁绍又派淳于琼等人接应运粮部队。",
    quote: "withdraw", evidence: ["xun", "wait", "runan", "depot"],
  },
  night, wuchao,
];

// The final two acts have one reveal. Keep the result, reasoning and even
// future map captions out of the visible scene until both orders are in.
export function fogLifted(answers: GuanduAnswers) {
  return answers[4] !== undefined && answers[5] !== undefined;
}

export function guanduTitle(index: number, answers: GuanduAnswers, side?: GuanduSide) {
  if (!fogLifted(answers)) {
    if (index === 4 && side !== "cao") return "十月军情";
    if (index === 5 && side !== "yuan") return "两营之间";
  }
  return guanduActs[index].title;
}

export function guanduResult(index: number, answers: GuanduAnswers) {
  const act = guanduActs[index];
  const answer = answers[index];
  if (index >= 4 && !fogLifted(answers)) return null;
  if (act.decision && answer === undefined) return null;
  return {
    picked: answer === undefined || answer === "skip" ? null : act.decision?.options[answer],
    fact: act.fact, consequence: act.consequence, quote: act.quote, evidence: act.evidence, note: act.note,
  };
}

export function guanduBriefing(index: number, side: GuanduSide, answers: GuanduAnswers) {
  const act = guanduActs[index];
  const fog = index >= 4 && !fogLifted(answers);
  const result = guanduResult(index, answers);
  return {
    title: guanduTitle(index, answers, side), time: act.time,
    heading: fog ? "战争迷雾 · 情境推想" : commanders[side] + "视角",
    offerFifth: index === 5 && answers[4] === undefined && answers[5] === undefined,
    ...act.views[side], fog, result, revealed: result !== null,
    actor: act.decision?.actor,
    decision: act.decision?.actor === side ? act.decision : null,
    picked: act.decision?.actor === side ? answers[index] : undefined,
    otherOrder: fog && answers[index] !== undefined ? (index === 4 ? 5 : 4) : null,
  };
}

export function revealGuandu(index: number, answers: GuanduAnswers): GuanduAnswers {
  if (index >= 4) return { ...answers, 4: answers[4] ?? "skip", 5: answers[5] ?? "skip" };
  return { ...answers, [index]: answers[index] ?? "skip" };
}
