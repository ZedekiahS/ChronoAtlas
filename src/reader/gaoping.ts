import type { Card, Citation, Figure, Tab, Tie } from "./council.ts";
import { gaopingSources, type GaopingSource as S } from "./gaopingSources.ts";
import { entriesHeard, foreseen, probed, type Answers, type NeedingEntry, type Weighing } from "./weighing.ts";
import type { GaopingSide } from "./liuBeiItinerary.ts";
import type { Question } from "./battleProgress.ts";

// 高平陵之变, 248 to 249. Four acts and six seats. Each seat is a film of four shots.
// In an act with two seats the second opens after the first, because it either
// shows what the first could not see, or happens because of the first.
export const REVEALED = 4;
export const parties = {
  shuang: { name: "曹爽", color: "#d0553a" },
  yi: { name: "司马懿", color: "#4f86b8" },
} as const;

/** What a shot shows. All text a reader can open before an order lives here, so the tests can read it. */
export type Block =
  | { p: string } | { hush: string } | { speech: string } | { note: string } | { points: string[] }
  | { letter: S; by: string }
  | { quote: string; ids: S[]; say?: string }
  | { voices: true } | { weigh: true };
export type FilmId = "tomb" | "feign" | "gate" | "bridge" | "camp" | "trial";
export type Order = {
  id: string; question: string;
  options: readonly [{ label: string; reason: string }, { label: string; reason: string }];
  /** Which option the records report. */
  chosen: 0 | 1;
  historical: string; source: S;
};
export type Film = {
  act: number; side: GaopingSide; seat: string; self: string; title: string; dateline: string;
  caption: string[];
  shots: readonly { name: string; title: string; beats: Block[][]; next: string[] }[];
  voices: Card<S>[];
  weighing: Weighing<string, S>;
  freeze: [string, string][];
  order: Order;
  files: NeedingEntry<string, S>[];
  people: Record<string, Figure>;
  ties: Tie<string, S>[];
};

const tomb: Film = {
  act: 0, side: "shuang", seat: "曹爽", self: "爽", title: "谒陵", dateline: "248 年冬—249 年正月 · 洛阳",
  caption: ["你是大将军曹爽，兄弟几人都掌着兵。", "太傅司马懿已经病了一年多。", "李胜去向他辞行，刚刚回来。"],
  shots: [
    { name: "回报", title: "太傅快不行了", next: ["听听旁人的话"], beats: [[
      { p: "这一幕，你是曹爽。李胜是你的旧友，就要去荆州上任。他从太傅府出来，把看到的都告诉了你。" },
      { letter: "report", by: "李胜回来说" },
      { p: "他说，太傅说话颠三倒四，嘴里接不住杯子。明明是荆州，太傅偏要听成并州。" },
      { quote: "李胜还说过 · 原文", ids: ["pity", "corpse"], say: "《魏末传》里，他对你们流着泪说，太傅的病好不了了，看着叫人难过。《晋书》里，他说得更直接，说太傅只剩一口气，不用再担心了。" },
    ]] },
    { name: "旧话", title: "谁敢关城门", next: ["另一边的话", "想一想城里", "掂量掂量"], beats: [
      [
        { p: "正月里，天子要去祭拜明帝的高平陵。陵在洛水南边的大石山，离城九十里。" },
        { p: "你们兄弟要不要都跟去？这件事，早就有人提醒过你。" },
        { voices: true },
      ],
      [
        { p: "也有人让你防着太傅。可李胜刚看过他。" },
        { voices: true },
      ],
      [{ hush: "眼下，京城的禁兵就在你们兄弟手里。" }],
    ] },
    { name: "掂量", title: "跟去，还是留人", next: ["动身前，再查一件事", "由你下令"], beats: [
      [
        { p: "陪天子祭陵，兄弟同去，是敬重先帝，也能护住车驾。可九十里路，当天未必回得来。" },
        { points: ["天子离开京城，身边要有可靠的兵。", "城里要不要留自己人，留谁。", "太傅这场病，是真是假。"] },
        { note: "这三个疑问是情境推想。曹爽动身前有没有商量过，史书没有写。" },
      ],
      [{ weigh: true }],
    ] },
    { name: "下令", title: "由你下令", next: [], beats: [[{ p: "车驾就要出城了。" }, { weigh: true }]] },
  ],
  voices: [
    { beat: 0, name: "桓范", stance: "兄弟几人不该一起出城", tie: "大司农，和你同是沛国人。",
      text: "他说，你总揽朝政，又掌着禁兵，兄弟几人不该一起出城。万一有人关上城门，谁能放你们进去？",
      sources: ["gate", "dare"], note: "《世语》写你回答「谁敢」，可从那以后，兄弟们就不再一同出门了。这一次还照不照办，由你来定。" },
    { beat: 0, name: "曹羲", stance: "劝你收敛一些", tie: "你的弟弟，任中领军。",
      text: "他看你饮宴无度，一直很担心，劝过你好几次。你不听，他有时哭着起身离开。",
      sources: ["weep"], note: "史书没有写他对这次谒陵说过什么。" },
    { beat: 1, name: "丁谧毕轨", stance: "太傅有大志，要防着他", tie: "一个是尚书，一个是司隶校尉，都是你提拔的。",
      text: "他们说过好几次，太傅有大志，又很得人心，不能真心把事情托付给他。",
      sources: ["warned"], note: "他们说这些话，是在你开始疏远太傅的时候，不是为了这次谒陵。" },
    { beat: 1, name: "李胜", stance: "太傅好不起来了", tie: "刚从太傅府回来，就要去荆州。",
      text: "他亲眼看着太傅喝粥，粥流了一胸口。", sources: ["pity"] },
  ],
  weighing: {
    probe: { id: "gaoping-tomb-probe", question: "动身以前，你先查问哪一件？", options: [
      { label: "城里的兵都在谁手上", probe: "troops" }, { label: "太傅这几年争过什么", probe: "quarrels" },
    ] },
    matters: {
      troops: {
        title: "城里的兵都在谁手上",
        points: ["曹羲是中领军，曹训是武卫将军，禁兵归你们兄弟管。", "你撤了中垒、中坚两营，把兵也并给了曹羲。", "中护军却是司马师。他是太傅的长子，管着武官的选用。"],
        weighs: "禁兵归你们兄弟管，旁人很难一下子调动。可兄弟都走了，留下的兵听谁的？城里还有一个司马师。",
        note: "这些官职见于《曹爽传》《晋书·宣帝纪》和《魏略》。你动身前有没有清点过，没有记载。由你来查问，是编排。",
        sources: ["guards", "camps", "protector"],
      },
      quarrels: {
        title: "太傅这几年争过什么",
        points: ["你要伐蜀，他劝你不要去。你没有听，结果白跑一趟，关中的牛马死了许多。", "你合并禁军两营，他搬出先帝的旧制来拦，也没有拦住。", "后来他就告病回家，不再过问政事。"],
        weighs: "他争不过就告病，看着像是认了。可一个事事都要争的人，忽然一句话也不说，也许是在等。",
        note: "这几件事分别见于《曹爽传》和《晋书·宣帝纪》。由你来把它们连起来想，是编排。",
        sources: ["shu", "hauling", "camps", "retired"],
      },
    },
    forecast: { id: "gaoping-tomb-forecast", question: "依你看，太傅这场病是真是假？", options: [
      { label: "是真的，他撑不了多久", said: "太傅是真病", reason: "李胜亲眼看见，他连粥都咽不下去。可李胜只去了一次，看见的都是太傅让他看的。",
        weighs: "太傅病得起不了身。照这样想，兄弟同去也没有什么。可病的是他，他的两个儿子都没有病。" },
      { label: "是装的，他在防着你", said: "太傅在装病", reason: "他告病以前，正和你争得厉害。可他已经七十岁，又有旧病，真的病倒也不奇怪。",
        weighs: "他在装病。照这样想，城里一定要留人。可你摆出防备的样子，也等于告诉他，你看穿了。" },
    ] },
  },
  freeze: [
    ["都去", "兄弟都在天子身边，礼数周全，路上也安全。可城里就没有自家人了。"],
    ["留人", "城门和禁兵有人看着。可天子谒陵，中领军却不去，朝中会有人问，你在防谁。"],
  ],
  order: {
    id: "gaoping-tomb", question: "正月谒陵，兄弟几人都去吗？",
    options: [
      { label: "兄弟一同随驾", reason: "天子出城，掌兵的人都护在身边。可城门一关，你们就全在外面了。" },
      { label: "留曹羲带兵守城", reason: "京城有自家人看着，心里踏实。可身边少了一支兵，还要落人口实。" },
    ],
    chosen: 0, historical: "曹爽兄弟都跟着天子出了城。《世语》说，他们听过桓范的话，平时不再一同出门，到这一次才全都去了。", source: "dare",
  },
  files: [
    { tab: "军情", label: "高平陵", from: 0, source: "distance", text: "在洛水南边的大石山，离洛阳九十里。" },
    { tab: "军情", label: "太傅府", from: 0, source: "pity", text: "李胜说，太傅病得很重，治不好了。" },
    { tab: "军情", label: "太傅的病", from: REVEALED, source: "weak", text: "他自称病重，故意装出虚弱的样子。李胜没有看出来，信以为真。" },
    { tab: "军情", label: "禁兵", from: 1, source: "guards", text: "曹羲任中领军，曹训任武卫将军。" },
    { tab: "军情", label: "中护军", from: 2, needs: "troops", source: "protector", text: "司马师接了夏侯玄的位子，管武官选用。" },
    { tab: "军需", label: "宫里器物", from: 0, source: "lavish", text: "你的饮食车服和天子差不多，家里堆满尚方的珍玩。" },
    { tab: "军需", label: "伐蜀损耗", from: 2, needs: "quarrels", source: "hauling", text: "五年前那一仗，运粮的牛马死了许多，百姓在路上哭喊。" },
    { tab: "军需", label: "随驾人马", from: 1, grade: "未详", text: "跟着天子出城的兵有多少，史书没有写。" },
    { tab: "文书", label: "先帝遗命", from: 0, source: "trust", text: "明帝把太子托付给司马懿，要他和你一同辅佐。" },
    { tab: "文书", label: "改任太傅", from: 0, source: "tutor", text: "丁谧出的主意。名号更尊，尚书奏事却先送到你这里。" },
  ],
  people: {
    爽: { name: "曹爽", role: "你", x: 50, y: 47, from: 0 },
    懿: { name: "司马懿", role: "太傅，在家养病", x: 50, y: 9, from: 0 },
    胜: { name: "李胜", role: "将去荆州", x: 85, y: 9, from: 0 },
    羲: { name: "曹羲", role: "弟弟", x: 15, y: 47, from: 0 },
    范: { name: "桓范", role: "大司农", x: 15, y: 88, from: 1 },
    谧: { name: "丁谧", role: "尚书", x: 85, y: 47, from: 0 },
    晏: { name: "何晏", role: "尚书", x: 85, y: 88, from: 0 },
    玄: { name: "夏侯玄", role: "在关中", x: 50, y: 88, from: 0 },
  },
  ties: [
    { pair: ["爽", "懿"], label: "同受托孤", source: "father", from: 0, text: "起初你把他当父亲一样敬重，不敢自己做主。" },
    { pair: ["爽", "羲"], label: "兄弟", source: "weep", from: 0, text: "他劝你收敛，你不听。" },
    { pair: ["爽", "谧"], label: "出谋划策", source: "tutor", from: 0, text: "让司马懿改任太傅，是他的主意。" },
    { pair: ["爽", "晏"], label: "一同饮宴", source: "posts", from: 0, text: "你用他做尚书，掌管选官。" },
    { pair: ["爽", "玄"], label: "姑表兄弟", source: "cousin", from: 0, text: "他的母亲是你的姑母。" },
    { pair: ["胜", "懿"], label: "上门辞行", source: "pity", from: 0, text: "他去看过太傅，回来说太傅病得很重。" },
    { pair: ["爽", "范"], label: "同乡长辈", source: "kinsman", from: 1, text: "你对他格外客气，却不怎么亲近。" },
  ],
};

const feign: Film = {
  act: 0, side: "yi", seat: "司马懿", self: "懿", title: "定计", dateline: "248 年冬 · 洛阳太傅府",
  caption: ["把日子往回拨一点，换到太傅府里。", "将近十年前，明帝临终，把八岁的太子托给两个人。", "一个是曹爽，一个是你。"],
  shots: [
    { name: "托孤", title: "先帝拉着你的手", next: ["有客人来"], beats: [[
      { letter: "endure", by: "明帝临终时对司马懿说" },
      { p: "这一幕，你是司马懿。明帝说，他强忍着不死，就是为了等你来。你要和曹爽一起，辅佐这个孩子。" },
      { p: "起初，曹爽像对父亲一样待你。后来他奏请天子，让你改任太傅。名号更高了，尚书奏事却先送到他那里。你争不过，就称病回了家。" },
      { quote: "托孤和称病 · 原文", ids: ["trust", "father", "tutor", "illness"], say: "《明帝纪》正文里的遗言，说法稍有不同。" },
    ]] },
    { name: "来客", title: "两位客人", next: ["第二位客人", "客人走了", "掂量掂量"], beats: [
      [
        { p: "孙礼要去做并州刺史，上任前来看你，脸上带着怒气。你问他，是不是嫌并州小。" },
        { voices: true },
        { p: "你只对他说了一句话。" },
        { speech: "且止，忍不可忍。" },
        { quote: "回答孙礼 · 原文", ids: ["bear"], say: "这句话可以读作「忍住那不能忍的事」。你当时是不是已经打定主意，史书没有说。" },
      ],
      [
        { p: "李胜要去荆州，也来辞行。他是曹爽的旧友。" },
        { p: "你让两个婢女在旁边扶着。衣服拿不住，掉在地上。粥端到嘴边，流了一胸口。他说荆州，你偏听成并州。他看着看着，掉了眼泪。" },
        { voices: true },
      ],
      [{ hush: "看样子，他信了。" }],
    ] },
    { name: "掂量", title: "该告诉谁", next: ["定计前，再想一件事", "由你定计"], beats: [
      [
        { p: "禁兵在曹爽兄弟手里。你手边最得力的，是做中护军的长子司马师。" },
        { points: ["动手要有兵，也要有名义。", "城里的老臣，有谁肯跟你。", "走漏一句话，全家都保不住。"] },
        { note: "这三个疑问是情境推想。" },
      ],
      [{ weigh: true }],
    ] },
    { name: "定计", title: "由你定计", next: [], beats: [[{ p: "天子正月要去谒陵。" }, { weigh: true }]] },
  ],
  voices: [
    { beat: 0, name: "孙礼", stance: "国家快要出事了", tie: "他和曹爽争过清河、平原的地界，为此受过罚。",
      text: "他说，本以为你会像伊尹、吕尚那样匡扶魏室。如今国家危急，他是为这个难过。说着就哭了。",
      sources: ["tears", "punished"] },
    { beat: 1, name: "李胜", stance: "来辞行，也来看病", tie: "《魏末传》说，是曹爽他们让他来的。",
      text: "他劝你保重，又说荆州是他的本州。", sources: ["scout", "gruel"],
      note: "喝粥、听错州名的情形，见于《魏末传》和《晋书》。《曹爽传》正文只说你自称病重，李胜没有看出来。" },
  ],
  weighing: {
    probe: { id: "gaoping-feign-probe", question: "定计以前，你先想清楚哪一件？", options: [
      { label: "哪些老臣对曹爽不满", probe: "old" }, { label: "曹爽防你防到什么程度", probe: "wary" },
    ] },
    matters: {
      old: {
        title: "哪些老臣对曹爽不满",
        points: ["太尉蒋济借着日食上书说，国家法度不是中等以下的官吏该改的。", "王观做少府时，把曹爽拿去私用的东西没收归公，后来被调去做太仆。", "尚书令司马孚是你的弟弟。他不管日常事务，只求避开祸患。"],
        weighs: "老臣心里有怨气，先说定了，动手时就有人出面。可有怨气的人，未必肯担灭族的风险。",
        note: "这些事分别见于《蒋济传》《王观传》和《晋书·司马孚传》。他们私下有没有向你表过态，没有记载。由你来逐个想起，是编排。",
        sources: ["eclipse", "confiscate", "moved", "aside"],
      },
      wary: {
        title: "曹爽防你防到什么程度",
        points: ["他撤了中垒、中坚两营，把兵并给弟弟曹羲。你拿先帝的旧制去拦，没有拦住。", "何晏、邓飏、丁谧做了尚书，毕轨做司隶校尉，朝里的要职都有他的人。", "李胜这次来，也是替他看看你的病。"],
        weighs: "他还派人来看你，说明没有全放心。四处联络，风声很容易传过去。可只靠一家人，城门和武库未必守得住。",
        note: "这些事见于《晋书·宣帝纪》《曹爽传》和《魏末传》。由你来盘算，是编排。",
        sources: ["camps", "posts", "scout"],
      },
    },
    forecast: { id: "gaoping-feign-forecast", question: "依你看，曹爽兄弟会不会一起出城？", options: [
      { label: "会，他们已经放心了", said: "曹爽兄弟会一起出城", reason: "李胜回去会说你快不行了。可兄弟几人都掌着兵，总有人会想到留个人看家。",
        weighs: "他们会一起出城。照这样想，机会说来就来，人手要早些备下。可备得越早，走漏的机会也越多。" },
      { label: "不会，总要留人看住禁兵", said: "曹爽兄弟不会一起出城", reason: "禁兵是他们的命根子，留下一个人，就够你为难。可李胜刚看过你的病，他们也许已经大意了。",
        weighs: "总会有人留守。照这样想，要有老臣出面，才压得住场面。可人一多，也许等不到那天就先漏了风声。" },
    ] },
  },
  freeze: [
    ["只告诉长子", "知道的人少，消息就漏不出去。可老臣们那天才被叫来，跟不跟，全凭一时。"],
    ["联络老臣", "有名望的人先站到你这边，事后也好向天下交代。可只要有一个人害怕，你就没有第二次机会。"],
  ],
  order: {
    id: "gaoping-feign", question: "动手以前，把计划告诉谁？",
    options: [
      { label: "只和长子司马师商量", reason: "消息捂得住，那天就能打他们一个措手不及。可老臣们临时肯不肯跟，你心里没有底。" },
      { label: "先联络蒋济这些老臣", reason: "事先约好，那天就不用赌。可多一个人知道，就多一分灭族的风险。" },
    ],
    chosen: 0, historical: "司马懿只和司马师暗中谋划，连次子司马昭也瞒着，动手的前一晚才告诉他。", source: "alone",
  },
  files: [
    { tab: "军情", label: "禁兵", from: 0, source: "guards", text: "曹羲任中领军，曹训任武卫将军，诸弟出入宫禁。" },
    { tab: "军情", label: "长子师", from: 0, source: "protector", text: "任中护军，管武官选用。" },
    { tab: "军情", label: "李胜", from: 1, source: "scout", text: "他来辞行，也替曹爽他们察看你的病。" },
    { tab: "军情", label: "谒陵", from: 3, source: "visit", text: "天子正月甲午这天去高平陵。" },
    { tab: "军需", label: "可用兵力", from: 0, grade: "未详", text: "你手里能动用多少兵，正史没有给出数目。" },
    { tab: "军需", label: "没收官物", from: 2, needs: "old", source: "confiscate", text: "王观查到曹爽私用的木材器物，全部收归官府。" },
    { tab: "文书", label: "先帝遗命", from: 0, source: "trust", text: "要你和曹爽一同辅佐少主。" },
    { tab: "文书", label: "洛阳歌谣", from: 0, source: "ditty", text: "时人唱，何、邓、丁，乱京城。" },
    { tab: "文书", label: "蒋济上书", from: 2, needs: "old", source: "eclipse", text: "他劝文武各守本职，不要轻易改动法度。" },
  ],
  people: {
    懿: { name: "司马懿", role: "你", x: 50, y: 47, from: 0 },
    师: { name: "司马师", role: "长子", x: 15, y: 47, from: 0 },
    孚: { name: "司马孚", role: "弟弟", x: 15, y: 9, from: 0 },
    爽: { name: "曹爽", role: "大将军", x: 85, y: 47, from: 0 },
    羲: { name: "曹羲", role: "曹爽之弟", x: 85, y: 9, from: 0 },
    礼: { name: "孙礼", role: "将去并州", x: 15, y: 88, from: 1 },
    济: { name: "蒋济", role: "太尉", x: 50, y: 88, from: 0 },
    胜: { name: "李胜", role: "将去荆州", x: 85, y: 88, from: 1 },
  },
  ties: [
    { pair: ["懿", "爽"], label: "从敬重到疏远", source: "father", from: 0, text: "他从前把你当父亲一样敬重。" },
    { pair: ["懿", "师"], label: "父子", source: "protector", from: 0, text: "他任中护军，是你手边最得力的人。" },
    { pair: ["懿", "孚"], label: "兄弟", source: "ministers", from: 0, text: "他任尚书令。" },
    { pair: ["懿", "济"], label: "故交", source: "joke", from: 0, text: "你拿买官的歌谣问他，他也拿来说笑，两人笑成一片。" },
    { pair: ["爽", "羲"], label: "兄弟", source: "guards", from: 0, text: "曹羲替他掌着禁兵。" },
    { pair: ["懿", "礼"], label: "上门诉苦", source: "tears", from: 1, text: "他盼你出来匡扶魏室。" },
    { pair: ["爽", "胜"], label: "旧友", source: "scout", from: 1, text: "李胜一向和曹爽要好。" },
  ],
};

const gate: Film = {
  act: 1, side: "shuang", seat: "桓范", self: "范", title: "两道门", dateline: "249 年正月初三 · 洛阳城里",
  caption: ["正月初三，天子出城谒陵，曹爽兄弟都跟去了。", "城门忽然全都关上。", "病了一年多的太傅，带着兵出来了。"],
  shots: [
    { name: "闭门", title: "城门真的关了", next: ["太后的令到了"], beats: [[
      { p: "这一幕，你是大司农桓范。你早就对曹爽说过这句话。" },
      { letter: "gate", by: "桓范从前劝曹爽" },
      { p: "他回答，谁敢。今天，有人敢了。" },
      { p: "太傅的兵先占了武库，又往城南的洛水浮桥去。" },
      { quote: "起兵 · 原文", ids: ["armory"], say: "你在城里看见了多少，史书没有写。" },
    ]] },
    { name: "召令", title: "太后召你", next: ["家里人怎么说", "时候不多了", "掂量掂量"], beats: [
      [
        { p: "太后的令送到了，召你去代领中领军。那是曹羲的位子，管着禁兵。" },
        { voices: true },
      ],
      [
        { p: "你本想应召。儿子拦住了你，属吏却拦着你出城。" },
        { voices: true },
      ],
      [{ hush: "你犹豫了一会儿，儿子又催了一遍。" }],
    ] },
    { name: "掂量", title: "往北，还是往南", next: ["动身前，再想一件事", "由你决定"], beats: [
      [
        { p: "应召，今天就站在太傅一边。出城，就和曹爽绑在一起。" },
        { points: ["你和曹爽，到底有多近。", "奉太后的令，算不算名正言顺。", "你走了，家里人怎么办。"] },
        { note: "这三个疑问是情境推想。" },
      ],
      [{ weigh: true }],
    ] },
    { name: "去留", title: "由你决定", next: [], beats: [[{ p: "平昌门在城南，守门的司蕃是你从前举荐的人。" }, { weigh: true }]] },
  ],
  voices: [
    { beat: 0, name: "太傅", stance: "召你去管禁兵", tie: "奉的是太后的令。",
      text: "他起兵的时候，觉得你是明白事理的人，指名召你，想让你去代领中领军。", sources: ["summon"] },
    { beat: 1, name: "儿子", stance: "车驾在外，不如往南去", tie: "《魏略》没有写他的名字。",
      text: "他劝你，天子在城外，不如出城去找天子。", sources: ["son"] },
    { beat: 1, name: "属吏", stance: "都劝你别走", tie: "大司农衙门里的丞和吏。",
      text: "他们全都拦着你，不让你出城。理由是什么，史书没有写。", sources: ["clerks"],
      note: "《魏略》里，他们是在你动身时才拦的。这里先让他们开口，是编排。" },
  ],
  weighing: {
    probe: { id: "gaoping-gate-probe", question: "动身以前，你先想哪一件？", options: [
      { label: "你和曹爽有多近", probe: "near" }, { label: "太傅手里有什么", probe: "grip" },
    ] },
    matters: {
      near: {
        title: "你和曹爽有多近",
        points: ["你们同乡。九卿里他对你格外敬重，却不怎么亲近。", "你劝他兄弟不要一起出城，他听过一阵。这一次，还是都去了。", "你脾气硬。从前和徐州刺史争房子，闹到要杀人，丢了官。"],
        weighs: "他敬你，却不亲近你，你的话他未必肯听。可眼下，他身边最缺的就是主意。",
        note: "这几件事见于《魏略》和《世语》。临走前你想起过什么，史书没有写。由你来回想，是编排。",
        sources: ["kinsman", "dare", "temper"],
      },
      grip: {
        title: "太傅手里有什么",
        points: ["武库被他先占了，兵器都在里面。", "太后站在他这边。少帝在位的时候，大事都要先问过太后。", "司徒高柔奉太后的召，去接管曹爽的营了。"],
        weighs: "武库、太后、曹爽的营，他都占了先。可天子不在他手里。他说是奉令，别人也可以说他造反。",
        note: "这几件事见于《曹爽传》《郭后传》和《高柔传》。你当时知道多少，史书没有写。由你来打听，是编排。",
        sources: ["armory", "dowager", "gaorou"],
      },
    },
    forecast: { id: "gaoping-gate-forecast", question: "你若到了城南，曹爽会听你的吗？", options: [
      { label: "会听，他正缺主意", said: "曹爽会听你的", reason: "城门关了，家回不去，他总得有个主意。可他敬你，不等于信你。",
        weighs: "他会听你的。照这样想，出城还有得一争。可万一他不动，你就成了自己送上门的罪人。" },
      { label: "不会听，他拿不定主意", said: "曹爽不会听你的", reason: "你从前的提醒，他只听了一阵。可到了生死关头，人也可能变。",
        weighs: "他不会听。照这样想，出城多半白费力气。可你应了召，就要替太傅管住曹羲的兵。" },
    ] },
  },
  freeze: [
    ["应召", "有太后的令，家里人也平安。可天子还在外面，今天站的这一边，日后不一定说得清。"],
    ["出城", "天子在哪里，名分就在哪里，你还能替曹爽出主意。可这一去就回不来了，家里人都还在城里。"],
  ],
  order: {
    id: "gaoping-gate", question: "应召，还是出城？",
    options: [
      { label: "应召，去代领中领军", reason: "顺着太后的令走，眼前最稳当。可这等于接过曹羲的兵，和曹爽做了对头。" },
      { label: "出城，去找曹爽", reason: "你有计策，也有大司农的印，也许能替他翻过来。可你要先骗开城门，这一步就没有回头路。" },
    ],
    chosen: 1, historical: "桓范没有应召。他假称有诏书，叫开平昌门，往南投奔曹爽。", source: "fled",
  },
  files: [
    { tab: "军情", label: "武库", from: 0, source: "armory", text: "太傅的兵先占了武库，再去洛水浮桥。" },
    { tab: "军情", label: "曹爽府", from: 0, source: "house", text: "就在武库南边。后来杨骏也住过这里。" },
    { tab: "军情", label: "平昌门", from: 0, source: "thirdGate", text: "洛阳城南，从西数第三座门。" },
    { tab: "军情", label: "曹爽的营", from: 2, needs: "grip", source: "gaorou", text: "司徒高柔奉召去接管了。" },
    { tab: "军需", label: "大司农印", from: 0, source: "sensible", text: "你掌管钱粮，为官清省。" },
    { tab: "军需", label: "车驾粮食", from: 0, grade: "未详", text: "天子随行带了多少粮，史书没有写。" },
    { tab: "文书", label: "太后召令", from: 1, source: "summon", text: "召你去代领中领军。" },
    { tab: "文书", label: "旧日提醒", from: 0, source: "gate", text: "你说过，兄弟几人不该一起出城。" },
    { tab: "文书", label: "徐州旧事", from: 2, needs: "near", source: "temper", text: "你和郑岐争房子，被他上奏，免了官。" },
  ],
  people: {
    范: { name: "桓范", role: "你", x: 50, y: 47, from: 0 },
    爽: { name: "曹爽", role: "在城外", x: 50, y: 88, from: 0 },
    懿: { name: "司马懿", role: "太傅", x: 50, y: 9, from: 0 },
    羲: { name: "曹羲", role: "中领军", x: 85, y: 88, from: 0 },
    济: { name: "蒋济", role: "太尉", x: 15, y: 9, from: 0 },
    蕃: { name: "司蕃", role: "平昌门候", x: 15, y: 88, from: 3 },
  },
  ties: [
    { pair: ["范", "爽"], label: "同朝为官", source: "sensible", from: 0, text: "他当权的时候，你做了大司农，名声清省。" },
    { pair: ["范", "懿"], label: "指名召你", source: "summon", from: 0, text: "他觉得你明白事理，要你去管禁兵。" },
    { pair: ["爽", "羲"], label: "兄弟", source: "guards", from: 0, text: "两人都跟着天子出了城。" },
    { pair: ["范", "济"], label: "旧怨", source: "grudge", from: 0, text: "你想把自己的书给他看，他不肯看，你一直记恨。" },
    { pair: ["范", "蕃"], label: "旧吏", source: "former", from: 3, text: "他从前由你举荐，如今守平昌门。" },
  ],
};

const bridge: Film = {
  act: 2, side: "yi", seat: "司马懿", self: "懿", title: "传话", dateline: "249 年正月初三 · 洛水浮桥",
  caption: ["城门关上了，武库也占了。", "你带兵到了洛水边，守住浮桥。", "天子和曹爽兄弟，都在河的南边。"],
  shots: [
    { name: "列阵", title: "守住浮桥", next: ["有人出城了"], beats: [[
      { p: "这一幕，你是司马懿。你把奏章送过河去，要天子免掉曹爽兄弟的兵权。" },
      { letter: "ministers", by: "司马懿给天子的奏章" },
      { p: "奏章里说，太尉蒋济、尚书令司马孚都这样看，太后也准了。" },
      { p: "你又对司马孚说，天子在外不能露宿，赶快把帐幔和餐具送过去。" },
      { quote: "奏章和帐幔 · 原文", ids: ["memorial", "tents"] },
    ]] },
    { name: "智囊", title: "桓范跑了", next: ["问问蒋济", "河那边还没有动静", "掂量掂量"], beats: [
      [
        { p: "大司农桓范没有应召。他叫开平昌门，往南去了。" },
        { speech: "智囊往矣。" },
        { note: "干宝《晋书》写这句话是你说的，唐人修的《晋书》写是蒋济说的。两本书都写到一问一答，只是换了人。" },
      ],
      [{ voices: true }],
      [{ hush: "奏章送过去了，曹爽一直没有回话。" }],
    ] },
    { name: "掂量", title: "怎样开口", next: ["传话前，再想一件事", "由你传话"], beats: [
      [
        { p: "天子在曹爽那边，他身边还有几千兵。城池和太后的令，在你这边。" },
        { points: ["他若带天子走，你追还是不追。", "怎样开口，他才肯回来。", "说出去的话，日后要不要算数。"] },
        { note: "这三个疑问是情境推想。" },
      ],
      [{ weigh: true }],
    ] },
    { name: "传话", title: "由你传话", next: [], beats: [[{ p: "天色晚了，要派人过河。" }, { weigh: true }]] },
  ],
  voices: [
    { beat: 1, name: "蒋济", stance: "曹爽用不了桓范的计", tie: "太尉，和你一起带兵到了浮桥。",
      text: "他说，桓范是聪明，可劣马舍不得马槽里的豆子，曹爽一定用不了他。", sources: ["manger", "gone", "beside"],
      note: "唐修《晋书》里，这个判断是你说的。" },
    { beat: 1, name: "高柔", stance: "已经进了曹爽的营", tie: "司徒，奉太后的召，代行大将军事。",
      text: "你对他说，你就是周勃。周勃当年夺下北军，除掉了吕氏。", sources: ["gaorou"] },
  ],
  weighing: {
    probe: { id: "gaoping-bridge-probe", question: "传话以前，你先想哪一件？", options: [
      { label: "桓范会给他出什么主意", probe: "schemes" }, { label: "曹爽最舍不得什么", probe: "fears" },
    ] },
    matters: {
      schemes: {
        title: "桓范会给他出什么主意",
        points: ["桓范在朝里出了名的明白事理。", "天子就在曹爽身边。车驾走到哪里，号令就能从哪里发出来。", "关中各军归夏侯玄都督，他的母亲是曹爽的姑母。"],
        weighs: "桓范多半会劝他带天子走。你得快些给他一条退路。可曹爽和桓范并不亲近，也许用不着你许诺，他自己就走不成。",
        note: "桓范和夏侯玄的事见于《魏略》《夏侯玄传》。他会怎样劝，是你的猜测，属于情境推想。",
        sources: ["sensible", "frontier", "cousin", "kinsman"],
      },
      fears: {
        title: "曹爽最舍不得什么",
        points: ["他的家小都在城里。你的兵经过他家门前时，楼上有人张了弩，到底没有放。", "他父亲曹真肯和将士同甘共苦，士卒都愿意出力。", "他自己带兵伐蜀，却白跑了一趟。"],
        weighs: "他惦记着家，又没有打过胜仗，给个台阶也许就下来了。可话说得太硬，也会把他推到桓范那边去。",
        note: "弩箭的事见于《世语》，另外两件见于《曹真传》《曹爽传》。由你来揣摩他的心思，是编排。",
        sources: ["crossbow", "generous", "shu"],
      },
    },
    forecast: { id: "gaoping-bridge-forecast", question: "依你看，曹爽会听桓范的吗？", options: [
      { label: "不会，他舍不得城里的家", said: "曹爽不会听桓范的", reason: "蒋济也这样看。可天子在他手里，一夜之间，什么都可能变。",
        weighs: "他不会走。照这样想，话不必说得太满。可他迟迟不回，天子就一直在河那边。" },
      { label: "会，他没有别的退路", said: "曹爽会听桓范的", reason: "交出兵权，就等于把性命交给你。可真要走，他得先舍下城里一家老小。",
        weighs: "他会走。照这样想，要赶快给他一个肯回来的理由。可话说得越重，日后越难收回。" },
    ] },
  },
  freeze: [
    ["作保证", "有了台阶，也许不用打仗，天子今夜就能回来。可当着众人起了誓，日后想追究，就得先食言。"],
    ["不作保证", "将来怎样处置，你都不算失信。可他摸不到底，说不定真跟着桓范走了。"],
  ],
  order: {
    id: "gaoping-bridge", question: "派人过河，怎样对曹爽说？",
    options: [
      { label: "指着洛水起誓，只免他的官", reason: "再请蒋济写信作保，他也许就肯回来。可这话满朝都会听见，日后要由你来守。" },
      { label: "只让他照奏章认罪，不作保证", reason: "奏章已经写明白了，用不着讨价还价。可他要是横下心来，就只能打了。" },
    ],
    chosen: 0, historical: "司马懿派人告诉曹爽，只免官而已，还指着洛水起了誓。蒋济也写信，转达了他的意思。", source: "oath",
  },
  files: [
    { tab: "军情", label: "曹爽的营", from: 0, source: "antlers", text: "扎在伊水南边，砍树做了鹿角，有几千兵守着。" },
    { tab: "军情", label: "洛水浮桥", from: 0, source: "bridgeRoad", text: "出宣阳门一直往南，就到浮桥。" },
    { tab: "军情", label: "桓范", from: 1, source: "fled", text: "假称有诏书，叫开平昌门，往南去了。" },
    { tab: "军情", label: "关中", from: 2, needs: "schemes", source: "frontier", text: "夏侯玄都督雍州、凉州各军。" },
    { tab: "军情", label: "曹爽府", from: 2, needs: "fears", source: "crossbow", text: "楼上有人三次张弩，都被孙谦拉住了。" },
    { tab: "军需", label: "武库", from: 0, source: "armory", text: "先占了武库，兵器在你手里。" },
    { tab: "军需", label: "天子营帐", from: 0, source: "tents", text: "你让司马孚送去帐幔和餐具。" },
    { tab: "军需", label: "南岸存粮", from: 0, grade: "未详", text: "曹爽那边有多少粮，史书没有写。" },
    { tab: "文书", label: "免官之令", from: 0, source: "dismissal", text: "曹爽兄弟交出兵权，以侯爵身份回家。敢拖住车驾的，按军法处置。" },
  ],
  people: {
    懿: { name: "司马懿", role: "你", x: 50, y: 47, from: 0 },
    济: { name: "蒋济", role: "太尉", x: 15, y: 47, from: 0 },
    柔: { name: "高柔", role: "司徒", x: 15, y: 9, from: 0 },
    孚: { name: "司马孚", role: "弟弟", x: 50, y: 9, from: 0 },
    师: { name: "司马师", role: "长子", x: 85, y: 9, from: 0 },
    爽: { name: "曹爽", role: "在南岸", x: 50, y: 88, from: 0 },
    范: { name: "桓范", role: "出了城", x: 85, y: 88, from: 1 },
  },
  ties: [
    { pair: ["懿", "济"], label: "一同列名", source: "ministers", from: 0, text: "奏章里写着他的名字。" },
    { pair: ["懿", "柔"], label: "代行大将军事", source: "gaorou", from: 0, text: "你拿周勃来勉励他。" },
    { pair: ["懿", "孚"], label: "兄弟", source: "tents", from: 0, text: "你让他给天子送帐幔。" },
    { pair: ["懿", "师"], label: "父子", source: "stand", from: 0, text: "他领兵守在司马门。" },
    { pair: ["懿", "爽"], label: "同受托孤", source: "trust", from: 0, text: "先帝把同一个孩子托给你们两人。" },
    { pair: ["爽", "范"], label: "投奔", source: "fled", from: 1, text: "桓范往南去找他。" },
  ],
};

const camp: Film = {
  act: 2, side: "shuang", seat: "曹爽", self: "爽", title: "五更", dateline: "249 年正月初三夜 · 伊水南",
  caption: ["太傅的奏章送到了车驾前。", "城门关着，浮桥上是他的兵。", "天黑了，天子和你们都回不了城。"],
  shots: [
    { name: "奏章", title: "太傅要你交兵权", next: ["有人从城里来"], beats: [[
      { p: "这一幕，你是曹爽。奏章是写给天子的，先到了你手里。" },
      { letter: "dismissal", by: "司马懿的奏章" },
      { p: "他说你辜负了先帝的托付，要你们兄弟交出兵权，以侯爵身份回家。你把奏章扣了下来，没有给天子看。" },
      { p: "你让人在伊水南边扎营，砍树做成鹿角，调来几千兵守着。" },
      { quote: "奏章和扎营 · 原文", ids: ["memorial", "stunned", "antlers"] },
    ]] },
    { name: "来人", title: "两边都来了人", next: ["河北边也来了人", "问问曹羲", "掂量掂量"], beats: [
      [
        { p: "桓范从城里逃了出来。你的司马鲁芝，也带着骑兵砍开津门赶到。" },
        { voices: true },
      ],
      [
        { p: "太傅那边的话，也送到了。" },
        { voices: true },
        { note: "史书在这里说法不一。《曹爽传》写许允、陈泰先劝你，再替你去见太傅。《世语》写他们是太傅派来的。《晋书》写你夜里派他们去探口风。" },
      ],
      [
        { hush: "你看向曹羲。他一句话也没有说。" },
        { quote: "曹羲 · 原文", ids: ["silent"] },
      ],
    ] },
    { name: "掂量", title: "从入夜到五更", next: ["天亮前，再问清一件事", "由你下令"], beats: [
      [
        { p: "桓范说，天子在你手里，谁敢不听。蒋济说，只是免官而已。" },
        { points: ["去许昌，就是和城里开战。", "回洛阳，就要把兵权交出去。", "一家老小，都还在城里。"] },
        { note: "这三条利害是情境推想。" },
      ],
      [{ weigh: true }],
    ] },
    { name: "下令", title: "由你下令", next: [], beats: [[{ p: "五更鼓快要响了。" }, { weigh: true }]] },
  ],
  voices: [
    { beat: 0, name: "桓范", stance: "带天子去许昌，召各地的兵", tie: "大司农，刚从平昌门出来。",
      text: "他说，去许昌，路上只隔一夜，那里另有武库。只愁粮食，可大司农的印就在他身上。普通人劫了一个人质，还想求活。你和天子在一起，下令给天下，谁敢不应？",
      sources: ["plan", "hostage"] },
    { beat: 0, name: "鲁芝", stance: "据守许昌，发檄文召兵", tie: "你的司马，原先留守在府里。",
      text: "他劝你带天子守住许昌，用檄文召四方的兵，谁敢不来？", sources: ["banner", "luzhi"] },
    { beat: 1, name: "许允陈泰", stance: "早些回去认罪", tie: "一个是侍中，一个是尚书。",
      text: "他们劝你主动回去认罪。", sources: ["yield", "feelers"] },
    { beat: 1, name: "蒋济", stance: "写信来说，只免官", tie: "太尉，也在奏章上列了名。",
      text: "他的信转达了太傅的意思，只是免官而已。", sources: ["oath"] },
    { beat: 1, name: "尹大目", stance: "说太傅对着洛水起了誓", tie: "殿中校尉，你一向信得过他。",
      text: "他说，太傅指着洛水发誓，只免你的官。", sources: ["river"] },
  ],
  weighing: {
    probe: { id: "gaoping-camp-probe", question: "天亮以前，你先问清哪一件？", options: [
      { label: "许昌那边靠得住吗", probe: "xuchang" }, { label: "太傅的誓言靠得住吗", probe: "vow" },
    ] },
    matters: {
      xuchang: {
        title: "许昌那边靠得住吗",
        points: ["路不远，有武库，桓范说粮食也能调。", "关中各军归夏侯玄都督，他的母亲是你的姑母。", "可你当年伐蜀，关中的牛马死了许多，百姓在路上哭喊。"],
        weighs: "天子、粮印、外面的将领，你手里都有牌。可那些将领肯不肯来，还没有人给过你准信。",
        note: "这几件事见于《魏略》《夏侯玄传》和《曹爽传》。当夜有没有人替你算过，没有记载。由你来追问，是编排。",
        sources: ["plan", "frontier", "hauling"],
      },
      vow: {
        title: "太傅的誓言靠得住吗",
        points: ["蒋济是老臣，肯写信替他作保。", "从前你们互相谦让，当时的人都称赞。", "可他病了一年多，今天忽然带着兵站在洛水边。"],
        weighs: "誓言有这么多人听见，太傅要反悔，也得顾着蒋济的脸面。可你交出兵权以后，还能拿什么逼他守信？",
        note: "这几件事见于《世语》《曹爽传》和裴注。由你来对照，是编排。",
        sources: ["oath", "defer", "illness", "armory"],
      },
    },
    forecast: { id: "gaoping-camp-forecast", question: "你若交出兵权，太傅会怎样待你？", options: [
      { label: "会照约定，只免你的官", said: "太傅只会免你的官", reason: "他对着洛水起了誓，蒋济也作了保。可起誓容易，往后的事都由他说了算。",
        weighs: "他只要兵权。照这样想，交出去，一家人都能保住。可你这一交，手里就再也没有本钱了。" },
      { label: "不会就此停手", said: "太傅不会就此停手", reason: "你当权这些年，把他挤到一边，他未必肯算了。可他真要你的命，何必派这么多人来许诺？",
        weighs: "他不会停手。照这样想，回去只是把命交给他。可去许昌就要打仗，天子和随行的人都要跟着你冒险。" },
    ] },
  },
  freeze: [
    ["去许昌", "天子在手，还能一争。可这一走就成了内战，城里的家人先要遭殃。"],
    ["交兵权", "有誓言，有蒋济作保，不用打仗。可从此是生是死，都握在太傅手里。"],
  ],
  order: {
    id: "gaoping-camp", question: "去许昌，还是交出兵权？",
    options: [
      { label: "带天子去许昌，召各地的兵", reason: "桓范和鲁芝都这样劝，天子和印信也都在。可外面的将领会不会来，谁也不敢担保。" },
      { label: "交出兵权，回洛阳", reason: "不用打仗，也许还能保住一家人。可太傅肯不肯守信，只能由他。" },
    ],
    chosen: 1, historical: "从入夜想到五更，曹爽把刀扔在地上，请天子下诏免去自己的官。", source: "dawn",
  },
  files: [
    { tab: "军情", label: "洛水浮桥", from: 0, source: "armory", text: "太傅占了武库，屯兵在浮桥。" },
    { tab: "军情", label: "你的营", from: 0, source: "antlers", text: "扎在伊水南，有鹿角，有几千兵。" },
    { tab: "军情", label: "津门", from: 1, source: "luzhi", text: "鲁芝砍开津门，带骑兵出来找你。" },
    { tab: "军情", label: "关中", from: 2, needs: "xuchang", source: "frontier", text: "夏侯玄都督雍州、凉州各军。" },
    { tab: "军需", label: "许昌武库", from: 1, source: "plan", text: "桓范说那里另有武库，兵器够用。" },
    { tab: "军需", label: "粮食", from: 1, grade: "紧", source: "plan", text: "桓范自己也说，愁的是粮食，要靠大司农的印去调。" },
    { tab: "文书", label: "太傅奏章", from: 0, source: "dismissal", text: "要你们交出兵权，不许拖住车驾。" },
    { tab: "文书", label: "蒋济的信", from: 1, source: "oath", text: "说太傅的意思，只是免官。" },
    { tab: "文书", label: "旧日情分", from: 2, needs: "vow", source: "defer", text: "起初他处处让你，你也放低身段待他。" },
  ],
  people: {
    爽: { name: "曹爽", role: "你", x: 50, y: 47, from: 0 },
    羲: { name: "曹羲", role: "弟弟", x: 15, y: 47, from: 0 },
    懿: { name: "司马懿", role: "在浮桥", x: 50, y: 9, from: 0 },
    范: { name: "桓范", role: "大司农", x: 15, y: 88, from: 1 },
    芝: { name: "鲁芝", role: "司马", x: 50, y: 88, from: 1 },
    济: { name: "蒋济", role: "太尉", x: 85, y: 9, from: 0 },
    目: { name: "尹大目", role: "殿中校尉", x: 85, y: 47, from: 1 },
    玄: { name: "夏侯玄", role: "在关中", x: 85, y: 88, from: 0 },
  },
  ties: [
    { pair: ["爽", "懿"], label: "同受托孤", source: "father", from: 0, text: "从前你把他当父亲一样敬重。" },
    { pair: ["爽", "羲"], label: "兄弟", source: "guards", from: 0, text: "他的中领军之职，也在奏章要免的名单里。" },
    { pair: ["懿", "济"], label: "一同列名", source: "ministers", from: 0, text: "奏章里写着他的名字。" },
    { pair: ["爽", "玄"], label: "姑表兄弟", source: "cousin", from: 0, text: "他的母亲是你的姑母。" },
    { pair: ["爽", "范"], label: "同乡长辈", source: "kinsman", from: 1, text: "你敬重他，却不怎么亲近。" },
    { pair: ["爽", "芝"], label: "司马", source: "luzhi", from: 1, text: "他留守你的府第，听到变故就赶来了。" },
    { pair: ["爽", "目"], label: "信得过", source: "river", from: 1, text: "太傅专门挑了你信任的人来传话。" },
  ],
};

const trial: Film = {
  act: 3, side: "yi", seat: "司马懿", self: "懿", title: "誓言", dateline: "249 年正月初三之后 · 洛阳",
  caption: ["曹爽兄弟交出兵权，回了家。", "天子也回了宫。", "洛水边说过的话，许多人都听见了。"],
  shots: [
    { name: "归第", title: "他写信来借粮", next: ["有人被告发"], beats: [[
      { letter: "grain", by: "曹爽写给司马懿的信" },
      { p: "这一幕，你是司马懿。曹爽说，派出去运粮的家人还没有回来，家里断粮好几天了。" },
      { p: "你回信说，先前不知道你缺粮。随后送去一百斛米，还有肉脯、盐豉和大豆。" },
      { p: "你也派了八百人围住他的家，四角搭起高楼，有人在上面看着他们兄弟的动静。" },
      { quote: "送粮和高楼 · 原文", ids: ["beans", "towers"], say: "这些细节只见于《魏末传》。《曹爽传》正文没有提。" },
    ]] },
    { name: "供词", title: "张当开了口", next: ["听听各人的意见", "想起一个人", "掂量掂量"], beats: [
      [
        { p: "正月初七，有司上奏，黄门张当曾经私自把宫里的才人送给曹爽。" },
        { p: "张当受审时供出，曹爽和何晏等人暗中谋反，已经先练了兵，打算三月里动手。" },
        { quote: "张当 · 原文", ids: ["eunuch", "confess", "fourth"] },
      ],
      [{ voices: true }],
      [
        { hush: "当年受文帝托孤的，有你，也有曹爽的父亲曹真。" },
        { quote: "文帝托孤 · 原文", ids: ["regents"] },
      ],
    ] },
    { name: "掂量", title: "誓言和供词", next: ["定罪前，再想一件事", "由你决定"], beats: [
      [
        { p: "只免官，你就守住了自己的话。可供词摆在面前，朝臣也都看着。" },
        { points: ["张当的供词，有没有旁证。", "放过曹爽，日后会不会有人借他的名字起事。", "食了言，往后谁还信你。"] },
        { note: "这三个疑问是情境推想。" },
      ],
      [{ weigh: true }],
    ] },
    { name: "定罪", title: "由你决定", next: [], beats: [[{ p: "谋反是灭族的罪。" }, { weigh: true }]] },
  ],
  voices: [
    { beat: 1, name: "公卿廷议", stance: "该按大逆不道论处", tie: "《曹爽传》没有写下他们的姓名。",
      text: "他们引《春秋》的话说，对君主起了念头，就该诛杀。曹爽受先帝托付，却包藏祸心。", sources: ["court"] },
    { beat: 1, name: "蒋济", stance: "曹真有功，不能绝了后", tie: "太尉。他在洛水边替你写过信。",
      text: "他说，曹真立过大功，不能让他没有人祭祀。", sources: ["merit"],
      note: "《晋书》把这句话写在处置以后。这里提前让他开口，是编排。" },
  ],
  weighing: {
    probe: { id: "gaoping-trial-probe", question: "定罪以前，你先想哪一件？", options: [
      { label: "张当的供词站得住吗", probe: "words" }, { label: "曹爽的人还剩多少", probe: "faction" },
    ] },
    matters: {
      words: {
        title: "张当的供词站得住吗",
        points: ["他说曹爽先练了兵，打算三月动手，日子和人名都有。", "可初三那夜，天子和几千兵都在曹爽手里，他自己交了出来。"],
        weighs: "供词有名有日子，足够拿去定罪。可一个真要谋反的人，怎么会把天子和兵都交还给你？",
        note: "《曹爽传》只记下供词的大意。当时朝中有没有人质疑，没有记载。由你来对照，是编排。",
        sources: ["confess", "dawn"],
      },
      faction: {
        title: "曹爽的人还剩多少",
        points: ["何晏、邓飏、丁谧是尚书，毕轨是司隶校尉。", "夏侯玄还在关中带兵。夏侯霸也在那边，曹爽一向厚待他。"],
        weighs: "他的人占着要职，外面还有兵，留下来总是隐患。可逼得太紧，外面的人也可能走投无路。",
        note: "这些官职见于《曹爽传》《夏侯玄传》和《夏侯霸传》。由你来逐个清点，是编排。",
        sources: ["posts", "frontier", "favored"],
      },
    },
    forecast: { id: "gaoping-trial-forecast", question: "依你看，只免官，事情会就此平息吗？", options: [
      { label: "会，他已经没有本钱了", said: "只免曹爽的官，事情就会平息", reason: "兵权交了，家也被围着，他翻不起浪。可他姓曹，别人随时能借他的名字。",
        weighs: "事情会平息。照这样想，守住誓言，朝野都看得见。可万一看错，后果要你全家来担。" },
      { label: "不会，他的人早晚要反扑", said: "曹爽的人早晚要反扑", reason: "他当权这么久，提拔了许多人，总有人不甘心。可领头的人都没有动手，底下的人又能怎样？",
        weighs: "他们会反扑。照这样想，留着他就是留着祸根。可杀的人越多，恨你的人也越多。" },
    ] },
  },
  freeze: [
    ["守誓", "蒋济和许多人都听见了，你说到做到。可日后若有变故，没有人替你担着。"],
    ["定罪", "供词有了，公卿也议了，往后少一个对手。可你在洛水边说过，只是免官。"],
  ],
  order: {
    id: "gaoping-trial", question: "洛水边的话，还算不算数？",
    options: [
      { label: "算数，只免官，不再追究", reason: "守住这句话，蒋济不为难，曹真也有人祭祀。可廷议说他谋反，你要担下纵容的名声。" },
      { label: "不算数了，按谋反定罪", reason: "有供词，有廷议，名目都齐了。可谋反要灭族，牵连的人就多了。" },
    ],
    chosen: 1, historical: "曹爽兄弟和何晏、邓飏、丁谧、毕轨、李胜、桓范、张当都被处死，灭三族。", source: "verdict",
  },
  files: [
    { tab: "军情", label: "曹爽府", from: 0, source: "towers", text: "八百人围着，四角有高楼。" },
    { tab: "军情", label: "张当", from: 1, source: "eunuch", text: "私自把才人送给曹爽，已经收押审问。" },
    { tab: "军情", label: "陇右", from: 2, needs: "faction", source: "favored", text: "夏侯霸任讨蜀护军、右将军，曹爽一向厚待他。" },
    { tab: "军需", label: "送去的粮", from: 0, source: "beans", text: "一百斛米，还有肉脯、盐豉、大豆。" },
    { tab: "军需", label: "曹爽家粮", from: 0, grade: "告急", source: "grain", text: "他在信里说，已经断了好几天。" },
    { tab: "文书", label: "洛水誓言", from: 0, source: "oath", text: "你派人传话，只免官，指着洛水为誓。" },
    { tab: "文书", label: "张当供词", from: 1, source: "confess", text: "说曹爽、何晏等人打算三月里起事。" },
    { tab: "文书", label: "交权那夜", from: 2, needs: "words", source: "dawn", text: "曹爽想了一夜，扔下刀，说你不过是要他低头。" },
  ],
  people: {
    懿: { name: "司马懿", role: "你", x: 50, y: 47, from: 0 },
    爽: { name: "曹爽", role: "困在家里", x: 85, y: 47, from: 0 },
    真: { name: "曹真", role: "曹爽亡父", x: 85, y: 9, from: 0 },
    济: { name: "蒋济", role: "太尉", x: 15, y: 47, from: 0 },
    当: { name: "张当", role: "黄门", x: 50, y: 88, from: 1 },
    晏: { name: "何晏", role: "尚书", x: 85, y: 88, from: 0 },
  },
  ties: [
    { pair: ["懿", "爽"], label: "洛水誓言", source: "oath", from: 0, text: "你说过，只免他的官。" },
    { pair: ["懿", "济"], label: "替你作保", source: "oath", from: 0, text: "他写信给曹爽，转达了你的意思。" },
    { pair: ["懿", "真"], label: "同受遗诏", source: "regents", from: 0, text: "文帝临终时，你们都受过托付。" },
    { pair: ["爽", "真"], label: "父子", source: "generous", from: 0, text: "曹真肯和将士同甘苦，名声很好。" },
    { pair: ["爽", "晏"], label: "一同掌权", source: "ditty", from: 0, text: "洛阳歌谣里，头一个就是他的姓。" },
    { pair: ["当", "爽"], label: "私送才人", source: "eunuch", from: 1, text: "事情就是从这里查起的。" },
  ],
};

export const films: Record<FilmId, Film> = { tomb, feign, gate, bridge, camp, trial };
export const filmIds = Object.keys(films) as FilmId[];

export const acts = [
  { title: "太傅病重", time: "248 年冬—249 年正月", films: ["tomb", "feign"] },
  { title: "城门关上", time: "249 年正月初三", films: ["gate"] },
  { title: "洛水两岸", time: "249 年正月初三", films: ["bridge", "camp"] },
  { title: "归第以后", time: "249 年正月初七", films: ["trial"] },
] as const satisfies readonly { title: string; time: string; films: readonly FilmId[] }[];

export const actFilms = (index: number) => acts[index].films as readonly FilmId[];
/** An act with a single seat has only that one, whichever side the link names. */
export function filmAt(index: number, side: GaopingSide): FilmId {
  return actFilms(index).find(id => films[id].side === side) ?? actFilms(index)[0];
}
/** Everything the reader can be asked in this battle. */
export const questions: Question[] = filmIds.flatMap(id => [films[id].order, films[id].weighing.probe, films[id].weighing.forecast]);
export const ordered = (id: FilmId, answers: Answers) => Boolean(answers[films[id].order.id]);
export const waitingIn = (index: number, answers: Answers) => actFilms(index).filter(id => !ordered(id, answers));
/** The second seat waits for the first. */
export function blockedBy(id: FilmId, answers: Answers): FilmId | null {
  const [first] = actFilms(films[id].act);
  return first !== id && !ordered(first, answers) ? first : null;
}
export function picked(id: FilmId, answers: Answers) {
  const { options } = films[id].order;
  const at = options.findIndex(option => option.label === answers[films[id].order.id]);
  return at < 0 ? null : at as 0 | 1;
}
export function lastBeat(id: FilmId, shot: number) {
  return films[id].shots[shot].beats.length - 1;
}
export function heardIn(id: FilmId, answers: Answers) {
  return probed(films[id].weighing.probe, answers);
}
export function entriesFor(id: FilmId, tab: Tab, stage: number, answers: Answers) {
  return entriesHeard(films[id].files, tab, stage, REVEALED, heardIn(id, answers));
}
const thought = (id: FilmId, answers: Answers) => foreseen(films[id].weighing.forecast, answers);

/** An earlier order, taken up again from the same seat. */
export function memoryFor(id: FilmId, answers: Answers): string | null {
  const [from, lines] = ({
    camp: ["tomb", ["谒陵以前，你坐在曹爽的位子上，让兄弟一同随驾。如今城门关了，你们都在外面。",
      "谒陵以前，你坐在曹爽的位子上，想留曹羲守城。史书里，兄弟几人都出了城。这一夜，你们都在外面。"]],
    bridge: ["feign", ["定计时，你坐在司马懿的位子上，只和长子商量。如今蒋济就站在你身边，这件事他事先并不知道。",
      "定计时，你坐在司马懿的位子上，想先联络老臣。史书里，他只和长子商量，蒋济事先并不知道。"]],
    trial: ["bridge", ["在浮桥上，你坐在司马懿的位子上，指着洛水起了誓。",
      "在浮桥上，你坐在司马懿的位子上，没有作保证。史书里，他起了誓，蒋济也写了信。这一幕，就从那句誓言说起。"]],
  } as Partial<Record<FilmId, [FilmId, [string, string]]>>)[id] ?? [null, null];
  const at = from && picked(from, answers);
  return at === null || at === undefined || !lines ? null : lines[at];
}

/** What was thought, beside what the records tell. Never a score. */
const records: Record<FilmId, string> = {
  tomb: "司马懿的病是装出来的。",
  feign: "曹爽兄弟都跟着天子出了城。",
  gate: "曹爽想了一夜，没有用桓范的计。",
  bridge: "曹爽想了一夜，没有用桓范的计。",
  camp: "四天以后，曹爽兄弟下狱，随后被处死。",
  trial: "曹爽死后，王凌在淮南谋立新君，夏侯霸逃去了蜀国。",
};
export function viewOf(id: FilmId, answers: Answers) {
  return { thought: thought(id, answers)?.said ?? null, record: records[id] };
}
export function forecastRecall(id: FilmId, answers: Answers) {
  const { thought: said, record } = viewOf(id, answers);
  return said && `坐在${films[id].seat}的位子上，你估计${said}。史书里，${record}`;
}

/** Two seats side by side. The turn needs both orders. */
export function contrast(index: number, answers: Answers) {
  const [a, b] = actFilms(index);
  if (!b) return null;
  const x = picked(a, answers), y = picked(b, answers);
  if (x === null && y === null) return null;
  const did: Partial<Record<FilmId, [string, string]>> = {
    tomb: ["你让兄弟几人一同随驾", "你留下曹羲守城"],
    feign: ["你只把计划告诉了长子", "你先去联络老臣"],
    bridge: ["你起誓只免曹爽的官", "你只让曹爽认罪，没有作保证"],
    camp: ["你带着天子去许昌", "你交出兵权，回了洛阳"],
  };
  const line = (id: FilmId, at: 0 | 1 | null) => at === null ? null : `坐在${films[id].seat}的位子上，${did[id]![at]}。`;
  const turns: Record<number, [[string, string], [string, string]]> = {
    0: [
      ["一边把城空了出来，一边把消息捂住了。你下的两道令，和史书里走的是同一条路。",
        "城空了出来，消息却多了几个人知道。机会有了，能不能等到那一天，就要看那几位老臣。"],
      ["城里留了人，太傅又没有帮手。真到了那天，先碰上的就是曹羲的兵。",
        "一边留人守城，一边联络老臣，两边都在加小心。谁先走漏风声，谁就先输。"],
    ],
    2: [
      ["你在北岸起了誓，在南岸却没有相信它。换了位子，同一句话听起来就不一样了。",
        "你在北岸起了誓，在南岸也信了它。话说出去以后，守不守，要到下一幕才知道。"],
      ["北岸不肯作保证，南岸就往许昌去了。没有台阶，双方都只剩下打。",
        "北岸没有作保证，南岸还是交了兵权。这样回去，曹爽手里连一句誓言都没有。"],
    ],
  };
  return { first: line(a, x), second: line(b, y), turn: x === null || y === null ? null : turns[index][x][y] };
}

/** The word given on the river, and what the same seat did with it. */
export function promiseRecall(answers: Answers) {
  const vow = picked("bridge", answers), kept = picked("trial", answers);
  if (vow === null || kept === null) return null;
  return [
    ["在浮桥上，你起了誓。到了定罪的时候，你守住了它。司马懿起了同样的誓，四天以后走了另一条路。",
      "在浮桥上，你起了誓。四天以后，你改了主意。司马懿也是这样做的，蒋济的信就成了空话。"],
    ["在浮桥上，你不肯作保证。到了定罪的时候，你却只免了他的官。没有许过的事，你反而做到了。",
      "在浮桥上，你没有作保证，后来也没有放过他。你不算食言。司马懿起过誓，他就不一样了。"],
  ][vow][kept];
}

export const ledger: { side: GaopingSide; before: string; gained: string; paid: string; sources: Citation[] }[] = [
  {
    side: "yi",
    before: "名义上是太傅，实际上插不上手，称病在家。",
    gained: "除掉了曹爽，朝政归到自己手里。天子要他做丞相，又加九锡，他都推辞了。",
    paid: "失信于曹爽，也失信于蒋济。淮南的王凌起了废立的念头，他七十多岁还要带兵东征。",
    sources: [gaopingSources.illness, gaopingSources.declined, gaopingSources.gift, gaopingSources.broken, gaopingSources.wangling],
  },
  {
    side: "shuang",
    before: "大将军，兄弟掌着禁兵，亲信占着要职。",
    gained: "交出兵权，换来四天的安稳，还有一百斛米。",
    paid: "兄弟和党羽被处死，三族受牵连。后来朝廷另找曹真的族孙，承续他的香火。",
    sources: [gaopingSources.guards, gaopingSources.beans, gaopingSources.verdict, gaopingSources.kin, gaopingSources.heir],
  },
];

type Step = { index: number; side: GaopingSide; text: string; source: Citation };
export const threads: { name: string; line: string; steps: Step[] }[] = [
  {
    name: "一道城门", line: "桓范早就说过的话，一步一步成了真。",
    steps: [
      { index: 0, side: "shuang", text: "桓范问，有人关上城门，谁放你们进去？曹爽说，谁敢。", source: gaopingSources.dare },
      { index: 1, side: "shuang", text: "城门关了。桓范叫开平昌门，往南去找曹爽。", source: gaopingSources.fled },
      { index: 2, side: "shuang", text: "鲁芝砍开津门，也赶去了。曹爽却交出了兵权。", source: gaopingSources.luzhi },
      { index: 3, side: "yi", text: "司蕃自首，说出桓范出城时的话。桓范因此下狱。", source: gaopingSources.accused },
    ],
  },
  {
    name: "一句誓言", line: "说的人、传话的人、听的人，各自付了代价。",
    steps: [
      { index: 2, side: "yi", text: "司马懿指着洛水起誓，只免官。蒋济写信转达。", source: gaopingSources.oath },
      { index: 2, side: "shuang", text: "曹爽说，自己还能做个富家翁。", source: gaopingSources.rich },
      { index: 3, side: "shuang", text: "曹爽写信借粮，收到米以后，以为自己死不了。", source: gaopingSources.relieved },
      { index: 3, side: "yi", text: "曹爽被杀。蒋济恨自己失信，发病去世。", source: gaopingSources.broken },
    ],
  },
  {
    name: "托付", line: "托孤的话，两边都拿来当理由。",
    steps: [
      { index: 0, side: "yi", text: "明帝把太子托给司马懿和曹爽。", source: gaopingSources.trust },
      { index: 2, side: "yi", text: "司马懿在奏章里说，曹爽辜负了先帝的托付。", source: gaopingSources.memorial },
      { index: 3, side: "yi", text: "廷议也说，曹爽亲受遗诏，却包藏祸心。", source: gaopingSources.court },
      { index: 3, side: "yi", text: "唐人修《晋书》，反过来问司马懿，这算得上忠臣吗？", source: gaopingSources.emperorTang },
    ],
  },
];

export const accounts: { text: string; source: Citation }[] = [
  { text: "曹爽的罪状，许多出自司马懿自己的奏章。陈寿写《三国志》时，天下已经姓司马。", source: gaopingSources.memorial },
  { text: "蜀国的费祎把两种看法写在一起。甲说，曹爽骄奢乱国，司马懿除掉他，正合众人的期望。", source: gaopingSources.forJudgment },
  { text: "乙说，曹爽真要谋反，司马懿怎么会在起兵那天，把天子留在他手里？可见他没有大恶。", source: gaopingSources.againstJudgment },
  { text: "乙又说，就算曹爽奢侈越礼，免官、处罚都可以，灭他全家就太过了。", source: gaopingSources.excess },
  { text: "《汉晋春秋》借王凌儿子的口说，曹爽失了民心，所以他死了，百姓也不难过。", source: gaopingSources.forsaken },
  { text: "裴松之不信上面这段话。他说前代史书都没有，文风也不像，怀疑是习凿齿自己编的。", source: gaopingSources.doubted },
  { text: "东晋明帝听王导讲起祖上怎样得天下，把脸埋在床上说，照你这么说，晋朝哪里还能长久？", source: gaopingSources.emperorMing },
];

export const aftermath: { text: string; source: S }[] = [
  { text: "249 年，夏侯玄被召回京城，兵权交了出去。", source: "recalled" },
  { text: "同一年，夏侯霸怕祸事牵连到自己，逃去了蜀国。", source: "exile" },
  { text: "王凌和外甥令狐愚商量，想另立楚王曹彪，迁都许昌。桓范没能走成的那条路，又有人想走。", source: "wangling" },
  { text: "251 年，司马懿带兵突然赶到。王凌投降，在押送路上服毒自尽。", source: "poison" },
];

// The painted plan of Luoyang and its southern outskirts, 1200 by 768 of its own units.
// scripts/paint-luoyang.mjs paints it. Its middle is pinned to `anchor` on the map.
export type Mark = "guards" | "armory" | "house" | "tombRoad" | "train" | "closed" | "march" | "bridgeCamp" | "southCamp" | "fan" | "luzhi" | "toXuchang" | "towers" | "messenger" | "sima";
export type View = [lon: number, lat: number, width: number];
export const plan = { width: 1200, height: 768, scale: .02, anchor: [112.9, 34.3] } as const;
/** The camera over a point of the plan. The width is in map units, and the map allows no closer look than 8. */
function over(x: number, y: number, width: number): View {
  const [lon, lat] = plan.anchor;
  // The two factors undo cmdProject.
  return [lon + (x - plan.width / 2) * plan.scale * .47, lat - (y - plan.height / 2) * plan.scale * .4875, width];
}
export const opening: View = [112.5, 34, 20];
export const wideView: View = [112.9, 33.9, 21];
const city = over(570, 226, 8.8), outskirts = over(650, 440, 14);
export type Light = "day" | "dusk" | "night" | "dawn" | "cold";
/** `wide` pulls back to the real map, where 许昌 and the armies outside can be seen. */
export type Scene = { wide?: true; view: View; light?: Light; marks: Mark[] };
export const scenes: Record<FilmId, readonly [Scene, Scene, Scene, Scene, Scene]> = {
  tomb: [
    { view: city, marks: ["house"] },
    { view: outskirts, marks: ["house", "guards", "tombRoad"] },
    { view: over(565, 270, 10), marks: ["house", "guards", "armory", "tombRoad"] },
    { view: outskirts, marks: ["house", "guards", "armory", "tombRoad"] },
    { view: over(660, 470, 11.5), marks: ["house", "train"] },
  ],
  feign: [
    { view: city, light: "cold", marks: ["house"] },
    { view: city, light: "cold", marks: ["house", "guards"] },
    { view: over(565, 270, 10), light: "cold", marks: ["house", "guards", "armory"] },
    { view: outskirts, light: "cold", marks: ["house", "guards", "armory", "tombRoad"] },
    { view: over(660, 470, 11.5), marks: ["house", "train"] },
  ],
  gate: [
    { view: over(570, 290, 9.6), marks: ["closed", "armory", "house", "march"] },
    { view: city, marks: ["closed", "armory", "house"] },
    { view: over(570, 306, 10), marks: ["closed", "armory", "house", "bridgeCamp"] },
    { view: over(560, 400, 8.4), marks: ["closed", "armory", "bridgeCamp"] },
    { view: over(570, 400, 12), marks: ["closed", "armory", "house", "bridgeCamp", "fan", "luzhi", "sima"] },
  ],
  bridge: [
    { view: over(550, 440, 8.4), light: "dusk", marks: ["closed", "armory", "bridgeCamp", "southCamp"] },
    { view: over(590, 520, 10.5), light: "dusk", marks: ["closed", "bridgeCamp", "southCamp", "fan"] },
    { view: over(590, 520, 10.5), light: "night", marks: ["closed", "armory", "bridgeCamp", "southCamp"] },
    { view: over(560, 500, 9), light: "night", marks: ["closed", "bridgeCamp", "southCamp"] },
    { view: over(580, 540, 9.6), light: "night", marks: ["closed", "bridgeCamp", "southCamp", "messenger"] },
  ],
  camp: [
    { view: over(605, 590, 8.4), light: "night", marks: ["closed", "bridgeCamp", "southCamp"] },
    { view: over(575, 520, 10.5), light: "night", marks: ["closed", "bridgeCamp", "southCamp", "fan", "luzhi"] },
    { wide: true, view: wideView, marks: ["toXuchang"] },
    { view: over(648, 580, 9.6), light: "night", marks: ["closed", "bridgeCamp", "southCamp", "toXuchang"] },
    { view: over(580, 540, 9.6), light: "dawn", marks: ["closed", "bridgeCamp", "southCamp", "messenger"] },
  ],
  trial: [
    { view: city, light: "cold", marks: ["house", "towers"] },
    { view: city, light: "cold", marks: ["house", "towers"] },
    { view: over(565, 270, 10), light: "cold", marks: ["house", "towers"] },
    { view: city, light: "cold", marks: ["house", "towers"] },
    { wide: true, view: wideView, marks: [] },
  ],
};

/** What a reveal tells. Each act stops short of the next one's order. */
export const reveals: readonly { title: string; paragraphs: string[]; ids: S[] }[][] = [
  [
    {
      title: "知道的人有几个", ids: ["alone", "hidden"],
      paragraphs: [
        "司马懿只和司马师密谋。动手的前一晚，他才告诉司马昭，还派人去看两个儿子睡得怎样。司马师和平常一样睡着，司马昭翻来覆去睡不着。",
        "司马师暗中养了三千死士，散在民间，一个早上就聚齐了。《晋书》说，没有人知道他们从哪里来。司马懿事先知不知道，书里没有明说。",
      ],
    },
    {
      title: "也有人看出来了", ids: ["shantao"],
      paragraphs: ["起兵前不到两年，山涛夜里把同住的石鉴踢醒，问他，现在是什么时候，你还睡得着？太傅躺着不起，你知道是什么意思吗？石鉴觉得他多虑了。"],
    },
    {
      title: "正月的头三天", ids: ["wind", "visit"],
      paragraphs: ["《晋书》记着，正月初一刮起西北大风，掀了屋顶，折了树木。到了初三，车驾出城。初三这个日子，是按正月壬辰朔推算出来的。"],
    },
  ],
  [
    {
      title: "桓范怎样出的城", ids: ["tablet", "follow"],
      paragraphs: [
        "平昌门已经关了。守门的司蕃是桓范举荐过的人。桓范举起手里的版牍，说有诏书召他，要司蕃赶快开门。司蕃想看诏书，桓范喝住了他。",
        "出城以后，他回头对司蕃说，太傅要造反，你跟我走。司蕃步行追不上，就躲到了路边。",
      ],
    },
    {
      title: "城里的人，各选各的", ids: ["luzhi", "firstGate", "asks", "duty"],
      paragraphs: [
        "鲁芝留守曹爽的府第，带着骑兵砍开津门，出城去找他。津门在城南，从西数第一座。",
        "辛敞也在曹爽手下。他问姐姐辛宪英该怎么办。姐姐说，尽自己的职分是大义，叫他去。",
      ],
    },
    {
      title: "太傅这边，也有人接手", ids: ["crossbow", "gaorou", "wangguan"],
      paragraphs: [
        "太傅的兵经过曹爽家门前，有人上楼张弩要射。孙谦在背后拉住他，说天下的事还不知道会怎样。拉了三次，太傅才过去。",
        "高柔接管了曹爽的营，王观代行中领军，接管了曹羲的营。桓范没有接的位子，由王观接了。",
      ],
    },
  ],
  [
    {
      title: "从入夜到五更", ids: ["dawn", "resign"],
      paragraphs: ["曹羲兄弟一直沉默。五更时，曹爽把刀扔在地上，说太傅不过是要我们兄弟低头。他把太傅的奏章呈给天子，请天子下诏免了自己。"],
    },
    {
      title: "桓范哭了", ids: ["rich", "market"],
      paragraphs: [
        "曹爽说，我还能做个富家翁。桓范哭着说，曹子丹是个人物，怎么生了你们这群小牛犊。今天要跟着你们灭族了。",
        "曹爽解下印绶时，主簿杨综拦他说，您手里有天子，有大权，丢下这些，是要去东市吗？东市是行刑的地方。",
      ],
    },
    {
      title: "浮桥北边", ids: ["kneel", "unequal"],
      paragraphs: ["桓范跟着车驾回来，在浮桥北边望见太傅，下车叩头，没有说话。太傅喊他，桓大夫何必这样。"],
    },
    {
      title: "如果真去了许昌", ids: ["plan", "frontier", "hauling"],
      paragraphs: ["谁也不知道结果。桓范算过武库和粮食，曹爽也有夏侯玄在关中。可伐蜀伤过关中的民力，外面的将领肯不肯来，没有记载。这一段是情境推想。"],
    },
  ],
  [
    {
      title: "四天以后", ids: ["verdict", "kin"],
      paragraphs: ["曹爽兄弟、何晏、邓飏、丁谧、毕轨、李胜、桓范、张当都被处死，灭三族。《晋书》写，已经出嫁的姑母、姐妹和女儿也没有放过。"],
    },
    {
      title: "蒋济", ids: ["refused", "unaware", "broken"],
      paragraphs: ["蒋济替曹真求情，司马懿没有听。朝廷封他为都乡侯，他上书推辞，说谋划的时候我不知道，打仗也不是我带的兵。朝廷没有准。他恨自己在信里失了信用，发病去世。"],
    },
    {
      title: "桓范本来还有机会", ids: ["accused"],
      paragraphs: ["回城以后，本来有诏书让桓范官复原职。司蕃却去自首，说出他出城时讲过「太傅图逆」。司马懿问诬人谋反该当何罪，主管的人说，反受其罪。桓范这才下狱。"],
    },
    {
      title: "有人被放过", ids: ["spared", "released"],
      paragraphs: ["有司要治鲁芝和杨综的罪。司马懿说，他们是各为其主，把人放了。"],
    },
    {
      title: "何晏审过曹爽吗", ids: ["jailer", "unlikely"],
      paragraphs: ["《魏氏春秋》说，司马懿让何晏参与审案，何晏卖力追查，想求活命，最后自己也在名单里。《通鉴考异》不信，说司马懿正在惩治曹爽一党，怎么肯让何晏来管？"],
    },
    {
      title: "曹家剩下的人", ids: ["heir", "widow"],
      paragraphs: [
        "几年以后，朝廷找了曹真的族孙曹熙，封他为侯，承续曹真的祭祀。",
        "曹爽的堂弟曹文叔早死，留下妻子夏侯令女。曹家被灭以后，娘家劝她改嫁。她说，曹家兴盛时我尚且要守到底，如今衰亡了，怎么忍心离开？",
      ],
    },
  ],
];

/** Where each forecast is taken up again. The gate's waits for the act that answers it. */
export const recalledIn: Record<FilmId, number> = { tomb: 0, feign: 0, gate: 2, bridge: 2, camp: 3, trial: 3 };
