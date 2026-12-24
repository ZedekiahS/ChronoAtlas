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
  decisions: [Decision] | [Decision, Decision];
  // Yuan's choice selects the row, Cao's the column.
  outlook?: [[string, string], [string, string]];
  fact: string;
  consequence: string;
  quote: GuanduSource;
  evidence: GuanduSource[];
  note?: string;
};

export const commanders = { yuan: "袁绍", cao: "曹操", liu: "刘备" };
export type GuanduPick = 0 | 1 | "skip";
export type GuanduAnswers = Partial<Record<number, Partial<Record<Commander, GuanduPick>>>>;

const wuchao: Scene = {
  title: "乌巢告急", time: "建安五年 · 十月天明",
  views: {
    yuan: { place: "袁军大营", brief: "淳于琼的粮营遭到急攻。你不知道曹营留下多少守军，也不知道淳于琼还能撑多久。" },
    cao: { place: "乌巢一线", brief: "淳于琼已退入营中，营门还没攻破。身后传来马蹄声。你看得见这队骑兵，却不知道后面还有多少人。" },
    liu: { place: "再赴汝南", brief: "袁绍准你带自己的旧部再去汝南。这一次，你与龚都等人合兵，已有数千人。身后是袁绍的军令，手里却有了一支能独自行动的队伍。" },
  },
  decisions: [{
    actor: "yuan", question: "粮营告急，主力往哪里调？",
    options: [
      { label: "主力急救乌巢，保住军粮", reasoning: "你把粮道放在第一位。张郃担心曹营坚固，攻不下来，救兵再回头就来不及了。可把主力调走，也就错过了进攻曹营的机会。" },
      { label: "主力攻曹营，迫使敌军回援", reasoning: "你赌的是围攻曹营的消息能让敌兵回头。若对方坚持攻粮营，淳于琼就得靠少量援军多撑一阵。" },
    ],
  }, {
    actor: "cao", question: "援骑逼近，要从攻营的人里分兵吗？",
    options: [
      { label: "分兵到身后，拦住援骑", reasoning: "有人挡住来骑，攻营的士卒就不用频频回头。可营门前少了一拨人，淳于琼也多了一口喘息的机会。" },
      { label: "不分兵，合力猛攻营门", reasoning: "你把兵力都压在营门上。若能抢先破营，就能腾出手来迎敌。若慢一步，身后的援骑便无人拦截。" },
    ],
  }],
  outlook: [
    ["袁军主力赶来救粮，曹军分兵阻援。即使暂时挡住来骑，营门前的人手也少了，淳于琼更有机会撑到援军赶来。", "袁军主力赶来，曹军却把后背留给了援军。营门若迟迟不破，攻营的人恐怕要两面作战。"],
    ["袁军主攻曹营，粮营方向压力较小。曹军仍分兵设防，可能把抢先破营的机会让给对手。", "两军各押一座营。曹军要赶在援骑到达前破门，袁军要赶在粮营失守前拿下曹营。"],
  ],
  fact: "袁绍派轻骑救淳于琼，重兵攻曹营。曹操没有分兵阻援，曹军继续猛攻。曹营未下，乌巢被攻破。",
  consequence: "袁绍与袁谭渡河北还。张郃、高览转入曹营，河北之争还将继续。",
  quote: "split", evidence: ["blockRiders", "riders", "liunan", "wuchao", "rescue", "attack", "counter", "motive",
    "slander", "defect", "defectYuan", "spurned", "escape", "collapse"],
  note: "《武帝纪》把张郃等人归降写在袁军大溃之前。《张郃传》先写军溃，再写张郃怕郭图进谗而投曹。裴松之指出了两说的出入。",
};

const night: Scene = {
  title: "许攸来投", time: "建安五年 · 十月",
  views: {
    cao: { place: "曹军大营", brief: "袁绍的谋士许攸来投，带来一条粮道上的消息。你手中粮少，派兵去查要花时间，亲自出营又要把后背交给守军。" },
    yuan: { place: "袁军大营", brief: "你已派淳于琼等人接粮。两军在官渡对峙，另派援兵护粮，就要从前线抽走一支兵。" },
    liu: { place: "回到袁营", brief: "曹仁领军来攻，你从汝南回到袁绍军中。你私下已有离意，向袁绍提议南联荆州的刘表。这次，你需要袁绍点头，才能带旧部再度南下。" },
  },
  decisions: [{
    actor: "yuan", question: "粮车有兵接应，还要另设一道外围防线吗？",
    options: [
      { label: "另派蒋奇，在外围护粮", reasoning: "多一支兵在外围，就有机会提前发现来敌。代价是前线少了一支可以随时调用的队伍。" },
      { label: "由淳于琼等接粮，暂不另派兵", reasoning: "你保留了前线兵力。若有敌兵绕过官渡，接粮的队伍就得一边看护粮车，一边应敌。" },
    ],
  }, {
    actor: "cao", question: "许攸的军情，值得你今夜离营吗？",
    options: [
      { label: "留下守军，亲率轻兵夜袭", reasoning: "你押的是来得及。运粮兵正在宿营，一旦起行，许攸说的位置就未必有用了。可你亲自出马，也把自己的大营交到了别人手里。" },
      { label: "留守本营，先查清虚实", reasoning: "你和帐下起疑的人有同样的顾虑。若消息有误，半夜带精兵离营，谁来挡袁绍？可等斥候回来，粮车也许已经入营。" },
    ],
  }],
  outlook: [
    ["袁军在外围多了一道警戒。曹军轻装急行，若被蒋奇截住，粮营就有时间列阵，奇袭可能变成强攻。", "曹军按兵不动，袁军却抽兵护粮。袁军前线一时变薄，但粮车若顺利入营，缺粮的曹军仍然等不起。"],
    ["袁军把兵力留在前线，外围少了一道拦截。曹军有机会直抵粮营，自己的大营却要独自面对袁军。", "两边都把兵留在前线。粮车越接近袁营，许攸的消息就越不值钱，拖下去更考验曹军的余粮。"],
  ],
  fact: "袁绍没有派蒋奇另设支军。曹操听从荀攸、贾诩的劝说，留曹洪守营，亲率步骑五千夜行，天明赶到。",
  consequence: "曹军赶到时，淳于琼先出阵，随后退入营中。袁绍如今要决定主力往哪里去。",
  quote: "raid", evidence: ["screenPlan", "screen", "liureturn", "arrival", "doubt", "dissent", "report", "depot", "wuchao",
    "xuMoney", "xuHouse", "xuAdvice", "xuTalk", "xuForecast"],
  note: "两军议事的先后时刻未详。《武帝纪》记夜行的是曹军，许攸来投的时辰未详。粮营在袁营以北四十里，起算点是袁营。《张郃传》点明乌巢。",
};

export const guanduActs: Scene[] = [
  {
    title: "徐州之隙", time: "建安五年 · 正月",
    views: {
      yuan: { place: "河北", brief: "你准备南下攻打许都。刘备在徐州举兵反曹，派人来和你联手。" },
      cao: { place: "官渡", brief: "先前派去的将领没能拿下刘备。北面的袁绍也准备打过来。你手里的兵，只够先顾一头。" },
      liu: { place: "徐州", brief: "你在徐州举兵，挡住了曹操派来的人，又派孙乾去联络袁绍。你料想曹操要防着北面，抽不出身来。真的是这样吗？" },
    },
    decisions: [{
      actor: "cao", question: "先对付哪一边？",
      options: [
        { label: "亲自东征，先打刘备", reasoning: "趁刘备还没站稳，先除掉身边这个对手。可你一走，官渡就只能靠留守的人顶着，你得赶在袁绍动手以前回来。" },
        { label: "留守官渡，先防袁绍", reasoning: "你守住了正面，袁绍找不到空隙。可刘备在东边一天天壮大，等袁绍真的南下，你就要两面应敌。" },
      ],
    }, {
      actor: "yuan", question: "曹操东去，你现在就出兵吗？",
      options: [
        { label: "趁他不在，立即袭击后方", reasoning: "你抓住了田丰看重的时机。曹操若被刘备缠住，救东就难顾西。风险在于，你不知道徐州多久会分出胜负。" },
        { label: "暂不出兵，等徐州的消息", reasoning: "等一等，能看清徐州的形势。可田丰担心，等到消息传来，曹操也快回来了。" },
      ],
    }],
    fact: "曹操亲自东征，击败刘备，又回到官渡。袁绍以儿子患病为由，没有采纳田丰袭击后方的建议。",
    consequence: "刘备转投袁绍。曹操腾出手来，专心对付北面。",
    quote: "tian", evidence: ["xu", "pei", "refuge", "pingyuan"],
    note: "史书只记袁绍以儿子患病推辞，没有写他别的考虑。《于禁传》说，袁绍趁曹操东征攻打过延津，没有攻下。",
  },
  {
    title: "白马解围", time: "建安五年 · 二月至四月",
    views: {
      yuan: { place: "黎阳", brief: "颜良等人围住白马，你的大军在黎阳。白马以西还有延津渡口。若曹军前来解围，你能把沿河的兵全都调去白马吗？" },
      cao: { place: "黄河南岸", brief: "颜良围住白马，袁绍的大军隔河驻在黎阳。你兵少，白马又等不得。荀攸指着白马以西的延津渡口，建议先在那里摆出渡河的架势。" },
      liu: { place: "袁绍军中", brief: "你从徐州败走，投奔袁绍后，先前失散的将士陆续归队。如今袁军围住白马，你能带多少人上阵？" },
    },
    decisions: [{
      actor: "cao", question: "白马告急，第一程往哪走？",
      options: [
        { label: "直赴白马，抢时间救围", reasoning: "直奔白马能少走一段路。可袁军还没分兵，颜良也能看清援军从哪里来。先到战场，未必能先动手。" },
        { label: "先往延津佯渡，再折向白马", reasoning: "延津在西，白马在东。袁绍若分兵向西，颜良就少了接应。可他若看穿佯动，白马就白等了这一程。" },
      ],
    }],
    fact: "曹操在延津摆出渡河的架势。袁绍分兵向西，曹操随即轻兵急赴白马。关羽斩颜良，白马解围。",
    consequence: "看看延津和白马之间的距离。袁军向西分兵，曹军随即转向东，兼程赶赴白马。解围后，曹军带着白马百姓沿河西撤。",
    note: "延津佯渡是荀攸的建议。直赴白马是供比较的情境推想。",
    quote: "turn", evidence: ["baima", "yanliang", "west", "gather"],
  },
  {
    title: "渡河南下", time: "建安五年 · 白马解围后",
    views: {
      yuan: { place: "黄河岸边", brief: "曹军沿河西撤，辎重和百姓都在路上。沮授劝你把主力留在延津，只分兵去官渡。追兵能过河，败兵能不能顺利回来？" },
      cao: { place: "延津南", brief: "白马的人和车正沿河向西移。袁军若紧追，跑在前面的骑兵会先碰到辎重。你要给跟在后面的人争取时间。" },
      liu: { place: "袁军阵前", brief: "你从徐州败走，如今在袁绍军中。河对面是刚刚救出白马守军的曹操。若要追击，先得渡河。" },
    },
    decisions: [{
      actor: "yuan", question: "追兵过河，主力跟不跟？",
      options: [
        { label: "主力留屯延津，先分兵南下", reasoning: "你给军队留了一条退路。沮授担心大军一旦尽出，吃了败仗就很难一起撤回来。可先渡河的人手也会少些。" },
        { label: "主力渡河，紧追曹军", reasoning: "你想趁曹军带着人和车还没走远，把兵力用在眼前。可河水也会横在自己背后，追得越紧，回撤越难。" },
      ],
    }, {
      actor: "cao", question: "追兵到了，你退不退？",
      options: [
        { label: "收兵回营，据垒防守", reasoning: "营垒在手，骑兵再多也冲不进来。可路上的车队和白马百姓，就留给追兵了。" },
        { label: "留在原地，拿车队作饵", reasoning: "你赌的是追兵会为了财物散开。若他们不散，你这点骑兵就会陷在平地上。" },
      ],
    }],
    fact: "袁绍渡河，驻军延津南。刘备与文丑出战。曹操没有退回营垒，拿车队引诱追兵，再纵骑出击，文丑战死。",
    consequence: "白马、延津两战，袁军接连失去颜良和文丑。曹操退回官渡，袁绍继续进逼。",
    quote: "wenchou", evidence: ["cross", "west", "wagons"],
    note: "沮授劝留主力见裴注引《献帝传》。《袁绍传》说曹军斩文丑，没有指明是谁动的手。",
  },
  {
    title: "官渡相持", time: "建安五年 · 秋",
    views: {
      cao: { place: "曹营军议", brief: "你写信给荀彧，打算退回许县，引袁军追来。现在，他的回信到了。" },
      yuan: { place: "袁营议策", brief: "回到进逼官渡之前。曹操退回官渡，袁绍进驻阳武。袁营里，兵多和粮足给了谋士们两种不同的打算。" },
      liu: { place: "汝南一线", brief: "汝南的刘辟等人起兵响应袁绍。你奉命与他们一道袭扰许县周边。北面两军相持，曹操能抽出多少兵来对付你？" },
    },
    decisions: [{
      actor: "cao", question: "粮食快尽了，要不要退回许县？",
      options: [
        { label: "退回许县，引袁军追来", reasoning: "你想把交战地点引到许县。难处在拔营的一刻。若各营撤得有快有慢，袁军就有机会逐个追击。" },
        { label: "守住官渡，等待战机", reasoning: "你保住了已经筑好的营垒，仍有机会等到袁军露出破绽。可营中每天都要用粮，时间也在帮对手。" },
      ],
    }],
    fact: "袁绍没有采纳沮授缓战的建议，进逼官渡。相持日久，曹操采纳荀彧的意见，留在官渡。",
    consequence: "两军都盯着营垒，营外的粮道却越来越要紧。袁绍又派淳于琼等人接应运粮部队。",
    quote: "stayed", evidence: ["line", "setback", "siege", "arrows", "stoneCart", "shortage", "withdraw", "stand", "xun", "jia",
      "earlyAttack", "yangwu", "wait", "advance", "surround", "runan", "size", "sizeNote", "depot"],
    note: "军报据史书转述。荀彧、贾诩的意见分见本传，先后未详。曹军兵数见《武帝纪》，裴松之质疑其偏少，不据此推算兵力比。",
  },
  night, wuchao,
];

// The historical sequence never branches. Keep orders private within each act.
export function guanduTitle(index: number, answers: GuanduAnswers, side?: GuanduSide) {
  if (!guanduResult(index, answers)) {
    if (index === 1) return "白马之围";
    if (index === 2) return "黄河渡口";
    if (index === 4 && side !== "cao") return "十月军情";
    if (index === 5 && side !== "yuan") return "两营之间";
  }
  return guanduActs[index].title;
}

export function guanduResult(index: number, answers: GuanduAnswers) {
  const act = guanduActs[index];
  const orders = answers[index];
  if (!orders || act.decisions.some(d => orders[d.actor] === undefined)) return null;
  const choices = act.decisions.map(({ actor, options }) => {
    const pick = orders[actor];
    return { actor, picked: typeof pick === "number" ? options[pick] : null };
  });
  const { yuan, cao } = orders;
  const outlook = typeof yuan === "number" && typeof cao === "number" ? act.outlook?.[yuan][cao] : null;
  return { choices, outlook, fact: act.fact, consequence: act.consequence,
    quote: act.quote, evidence: act.evidence, note: act.note };
}

export function guanduBriefing(index: number, side: GuanduSide, answers: GuanduAnswers) {
  const act = guanduActs[index];
  const result = guanduResult(index, answers);
  const fog = Boolean(act.outlook) && !result;
  const decision = act.decisions.find(d => d.actor === side);
  const pending = act.decisions.find(d => answers[index]?.[d.actor] === undefined);
  const picked = decision && answers[index]?.[decision.actor];
  const guest = side === "liu" && index >= 4;
  return {
    title: guanduTitle(index, answers, side), time: guest ? "建安五年 · 南线插叙" : act.time,
    heading: guest ? "刘备视角 · 据《先主传》" : fog ? "战争迷雾 · 情境推想" : commanders[side] + "视角",
    offerFifth: index === 5 && !guanduResult(4, answers) && !answers[5],
    ...act.views[side], fog, result, revealed: result !== null,
    actor: pending?.actor ?? act.decisions[0].actor, decision: decision ?? null, picked,
    handoff: picked !== undefined ? pending?.actor : undefined,
  };
}

/** The other commander, when this one's dispatch would give away an order not yet made. */
export function guanduWaits(index: number, actor: GuanduSide, answers: GuanduAnswers): Commander | null {
  const [first, second] = guanduActs[index].decisions;
  return !guanduActs[index].outlook && second?.actor === actor && answers[index]?.[first.actor] === undefined ? first.actor : null;
}

export function hasUnseenGuanduHistory(answers: GuanduAnswers) {
  return guanduActs.some((_, i) => !guanduResult(i, answers));
}

export function orderGuandu(index: number, actor: Commander, pick: 0 | 1, answers: GuanduAnswers): GuanduAnswers {
  return { ...answers, [index]: { ...answers[index], [actor]: pick } };
}

export function revealGuandu(index: number, answers: GuanduAnswers): GuanduAnswers {
  const orders = { ...answers[index] };
  for (const { actor } of guanduActs[index].decisions) orders[actor] ??= "skip";
  return { ...answers, [index]: orders };
}
