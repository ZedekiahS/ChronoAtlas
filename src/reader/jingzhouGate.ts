import type { Seat } from "./jingzhouSeat.ts";

// Act six. Shi Ren orders first; the other two seats open on what followed in the record.
export const gate: Seat = {
  act: 5, side: "liu", name: "士仁", title: "公安的城门", dateline: "219 年冬 · 公安",
  shots: [
    { name: "城下", title: "江东的兵到了" }, { name: "来信", title: "虞翻写来一封信" },
    { name: "掂量", title: "开门，还是守下去" }, { name: "下令", title: "由你下令" },
  ],
  caption: ["关羽还在北边。", "江边的哨兵一个也没有回来，烽火也没有点。", "吕蒙的兵，忽然就到了公安城下。"],
  opening: {
    text: ["这一幕，你是士仁，替关羽守着公安。城外有人喊话，说要见你。你没有出去。"],
    letter: "beacon", from: "虞翻写给你的信",
    quotes: { title: "城门口的喊话 · 原文", ids: ["atGate"], note: "来人叫虞翻，随吕蒙的军队同来。" },
    then: ["他说，大军来得哨兵、烽火都赶不及报信，一定有内应。"],
  },
  steps: [
    { text: ["你往下读。信里先说你已经没有退路，再说死守的下场。"] },
    { text: ["可城门还关着，兵也还在城上。"] },
    { text: ["送信的人在城外等。"], hush: "关羽离这里还有几百里。" },
  ],
  voices: [
    { beat: 0, name: "虞翻", stance: "你跑不掉", text: "他说，吕蒙要直取南郡，截断陆路。你像站在簸箕口上，跑也跑不脱。投降算失义，他替你不安。",
      tie: "他是来劝降的，话自然往重里说。", sources: ["basket"] },
    { beat: 0, name: "虞翻", stance: "死战只会灭门", text: "他说，守着这一圈小城不降，战死了，家族祭祀都要断绝，还要被天下人笑话。", tie: "他说有内应，没有说是谁。", sources: ["ruin"] },
    { beat: 1, name: "你的职责", stance: "关羽把公安交给你", text: "你是将军，归关羽统属。城丢了，江陵就少了一面屏障，北边的大军也回不了家。",
      tie: "守城的人有没有劝过你，史书没有写。这段话是情境推想。", sources: ["shiren", "rearGuards"] },
  ],
  weigh: {
    text: "开门，城里的人能活。关着门，也许能等到关羽回来。",
    points: ["虞翻说的内应，是真是假。", "关羽知不知道后方出了事。", "江陵的麋芳，会不会和你一样守着。"],
    note: "这三个疑问是情境推想。",
  },
  weighing: {
    probe: { id: "jingzhou-gate-probe", question: "回信以前，你先想哪一件？", options: [
      { label: "关羽会怎样待你", probe: "master" }, { label: "孤城守不守得住", probe: "alone" },
    ] },
    matters: {
      master: { title: "关羽会怎样待你", points: ["他一向看轻你和麋芳。", "他出兵以后，你们供应军资没有尽力。", "他说过，回去就要治你们的罪。"],
        weighs: "等他回来，你也许先要受罚。可守住了公安就是大功，从前的过失也许能抵掉。",
        note: "这几件事见于《关羽传》。你收到信时想起过什么，史书没有写。由你来回想，是编排。", sources: ["punish", "slighted"] },
      alone: { title: "孤城守不守得住", points: ["刘备的部将霍峻，守过葭萌城。", "他手下只有几百人，一万多敌军围了将近一年，也没有攻下来。", "有人劝降，他说头可以拿去，城不能给。"],
        weighs: "几百人也守得住一座城，何况你有守军。可公安有多少兵粮，史书没有写，关羽又抽走过一批人。",
        note: "霍峻的事见于《霍峻传》。你当时有没有想起他，没有记载。由你来回想，是编排。", sources: ["huojun", "huojunHead"] },
    },
    forecast: { id: "jingzhou-gate-forecast", question: "依你看，江陵的麋芳会怎么做？", options: [
      { label: "他会守住江陵", said: "麋芳会守住江陵", reason: "他跟随刘备多年，哥哥麋竺更是刘备的旧臣。可他和你一样，也怕关羽回来治罪。",
        weighs: "麋芳会守住江陵。照这样想，两座城能互相支撑，多守一天是一天。可吕蒙若先来打你，江陵未必肯出兵。" },
      { label: "他也撑不住", said: "麋芳也撑不住", reason: "关羽同样说过要治他的罪。可江陵城坚，又是关羽的根本，他未必敢轻易交出去。",
        weighs: "麋芳也撑不住。照这样想，你一个人守着就没有意义。可你若先开了门，江陵就更守不住。" },
    ] },
  },
  next: ["把信读完", "掂量城里和城外", "由你下令"], paces: ["想想你的职责", "回到城门"],
  decide: "城上的人都在看你。",
  question: "公安的城门，你开不开？",
  options: [
    { label: "开城投降", reason: "城里免了一场血战，也不用等关羽来治罪。可从此就是叛将，江陵也暴露在吕蒙面前。" },
    { label: "关门死守，等关羽回来", reason: "守住一天，关羽就多一天回师。可你不知道他几时能回，城破了就没有活路。" },
  ],
  kept: 0, historical: "士仁读了信，流着泪投降。吕蒙带着他到江陵，给守城的麋芳看。麋芳跟着也开了城。", cite: "wept",
  later: "关羽失去江陵和公安。他的家眷和将士的家眷，都落在吕蒙手里。",
  echo: { act: 5, lines: [
    "坐在士仁的位子上，你估计麋芳会守住江陵。《吴书》说他起初也在守城，见到士仁以后才投降。",
    "坐在士仁的位子上，你估计麋芳也撑不住。他后来也开了城。",
  ] },
  files: [
    { tab: "军情", label: "江边哨所", from: 0, source: "beacon", text: "没有报警。虞翻说哨兵和烽火都来不及。" },
    { tab: "军情", label: "吕蒙", from: 0, source: "basket", text: "兵到城下，还要去取南郡，截断陆路。" },
    { tab: "军情", label: "关羽", from: 0, source: "crumbling", text: "领着主力在樊城。" },
    { tab: "军情", label: "葭萌旧事", from: 2, needs: "alone", source: "huojun", text: "霍峻用几百人守了将近一年。" },
    { tab: "军需", label: "公安的兵粮", from: 0, grade: "未详", text: "城里有多少兵、多少粮，史书没有写。" },
    { tab: "文书", label: "虞翻的信", from: 1, source: "ruin", text: "说死守只会断送全家。" },
    { tab: "文书", label: "关羽的狠话", from: 2, needs: "master", source: "punish", text: "「还当治之」，回去要治你的罪。" },
  ],
  self: "士",
  people: {
    士: { name: "士仁", role: "你", x: 50, y: 47, from: 0 }, 羽: { name: "关羽", role: "你的上司", x: 50, y: 9, from: 0 },
    芳: { name: "麋芳", role: "守江陵", x: 15, y: 47, from: 0 }, 蒙: { name: "吕蒙", role: "兵临城下", x: 85, y: 47, from: 0 },
    翻: { name: "虞翻", role: "来劝降", x: 72, y: 88, from: 0 },
  },
  ties: [
    { pair: ["士", "羽"], label: "统属", source: "shiren", from: 0, text: "你驻在公安，归他统属。" },
    { pair: ["士", "芳"], label: "一起留守", source: "rearGuards", from: 0, text: "你守公安，他守江陵。关羽北上时，把后方留给了你们。" },
    { pair: ["士", "翻"], label: "劝降", source: "atGate", from: 0, text: "你不肯见他，他就写了这封信。" },
    { pair: ["翻", "蒙"], label: "同来", source: "basket", from: 0, text: "他在信里替吕蒙的大军说话。" },
    { pair: ["士", "蒙"], label: "攻守", source: "basket", from: 0, text: "他的兵已经到了城下。" },
  ],
  start: [113.8, 30.3, 9], frames: [[112.4, 30.2, 8], [112.4, 30.2, 8], [112.4, 30.8, 8.8], [112.4, 30.8, 8.8]],
};

export const hat: Seat = {
  act: 5, side: "sun", name: "吕蒙", title: "一顶斗笠", dateline: "219 年冬 · 江陵", after: "gate",
  shots: [
    { name: "进城", title: "城里都是关羽军的家人" }, { name: "斗笠", title: "犯令的是你的同乡" },
    { name: "掂量", title: "法和情，都有人看着" }, { name: "下令", title: "由你下令" },
  ],
  caption: ["史书里，公安和江陵先后开了城。", "你带兵进了江陵。", "关羽和他手下将士的家眷，都在城里。"],
  opening: {
    text: ["这一幕，你是吕蒙。你一进城就下令，不许进百姓家，不许拿百姓的东西。"],
    letter: "noTaking", from: "你下的军令",
    then: ["关羽还在北边，迟早会听到消息。他手下的人，都惦记着城里的家。"],
  },
  steps: [
    { text: ["命令刚下，就有人犯了。你帐下一个士兵，拿了百姓家一顶斗笠，去遮官家的铠甲。"], quotes: { title: "一顶斗笠 · 原文", ids: ["hat"], note: "他是汝南人。你也是汝南人。" } },
    { text: ["有人会说，他护的是公家的东西，不是为了自己。"] },
    { text: ["全军都在等你怎么处置。"], hush: "城里的百姓，也在看。" },
  ],
  voices: [
    { beat: 0, name: "军令", stance: "拿一件也是拿", text: "命令是你下的，刚刚传遍全军。第一个犯令的人放过了，后面的就管不住。", tie: "这段道理是情境推想。", sources: ["noTaking"] },
    { beat: 1, name: "替他说话的理由", stance: "罪不至死", text: "斗笠是用来遮官铠的。他没有抢财物，也没有伤人。为一顶斗笠杀自己人，将士会不会寒心？",
      tie: "有没有人出面求情，史书没有写。这段话是情境推想。", sources: ["hat"] },
    { beat: 1, name: "同乡", stance: "你和他都是汝南人", text: "你从轻发落，别人会说你护着老乡。你从重处置，家乡的人会说你无情。", tie: "你是汝南富陂人。旁人会怎样说，是情境推想。", sources: ["runan"] },
  ],
  weigh: {
    text: "一顶斗笠不值什么。可满城的人，都在看你的军令算不算数。",
    points: ["城里的人信不信你。", "自己的将士服不服你。", "北边的关羽军，会从家信里听到什么。"],
    note: "这三条是情境推想。",
  },
  weighing: {
    probe: { id: "jingzhou-hat-probe", question: "处置以前，你先查哪一件？", options: [
      { label: "城里安分不安分", probe: "city" }, { label: "自己的将士累不累", probe: "men" },
    ] },
    matters: {
      city: { title: "城里安分不安分", points: ["你还在城外时，虞翻提醒你，真心归附的只有麋芳一个。", "他劝你赶快控制城门的钥匙。", "城里确实有人暗中设下埋伏，因为他的提醒才没有得手。"],
        weighs: "人心还没有归附，军令松一寸，百姓就多一分怕。可外头还不安稳，这时更要靠自己的将士出力。",
        note: "这件事见于《虞翻传》。放在处置士兵之前来查，是编排。", sources: ["plot", "plotFailed"] },
      men: { title: "自己的将士累不累", points: ["这一路，精兵藏在大船里，摇橹的人扮成商人。", "他们昼夜赶路，把江边的哨兵一个个收捕。", "关羽若赶回来，还要靠他们打一场。"],
        weighs: "将士刚立了大功，为一顶斗笠要人的命，他们难免寒心。可军纪一散，再强的兵也守不住这座城。",
        note: "行军的情形见于《吕蒙传》。将士怎样想，史书没有写。由你来查问，是编排。", sources: ["whiteClothes"] },
    },
    forecast: { id: "jingzhou-hat-forecast", question: "依你看，关羽的将士听到消息，会怎样？", options: [
      { label: "急着打回来，救家里人", said: "关羽的将士会急着打回来", reason: "家人落在敌人手里，谁不拼命。可他们若听说家人平安，那股劲也许就没有了。",
        weighs: "他们会急着打回来。照这样想，城里一定要管得严，不能给他们添仇恨。可眼看要打仗，你也得留住自己人的心。" },
      { label: "没有心思再打", said: "关羽的将士会没有心思再打", reason: "围城几个月，已经很累。可万一传出吴军欺负百姓，他们就会回来拼命。",
        weighs: "他们没有心思再打。照这样想，只要城里安稳，仗就赢了大半。可这份安稳，要看今天这件事怎么收场。" },
    ] },
  },
  next: ["有人犯了军令", "掂量法和情", "由你下令"], paces: ["替他想想", "该你说话了"],
  decide: "那顶斗笠，就放在你面前。",
  question: "这个拿了斗笠的同乡，怎么处置？",
  options: [
    { label: "按军令处斩", reason: "军令从此没有人敢犯。可为一顶斗笠要了同乡的命，未免太重。" },
    { label: "责罚一顿，留他性命", reason: "他护的是官铠，罪不至死，也留住了将士的心。可军令头一次就打了折扣。" },
  ],
  kept: 0, historical: "吕蒙认为，官铠虽然是公家的，也还是犯了军令，不能因为同乡就废了法。他流着泪把人斩了。", cite: "officialArmor",
  later: "军中震动，路上掉了东西也没有人捡。关羽的将士听说家里平安，不想再打。",
  echo: { act: 5, lines: [
    "坐在吕蒙的位子上，你估计关羽的将士会急着打回来。史书里，他们听说家里平安，没有了斗志。",
    "坐在吕蒙的位子上，你估计关羽的将士没有心思再打。《吕蒙传》正是这样写的。它把原因归到吕蒙善待他们的家人。",
  ] },
  files: [
    { tab: "军情", label: "江陵", from: 0, source: "noTaking", text: "你已进城，关羽和将士的家属都在。" },
    { tab: "军情", label: "关羽", from: 0, source: "southward", text: "辎重丢了，听到消息就会往南赶。" },
    { tab: "军情", label: "城中埋伏", from: 2, needs: "city", source: "plotFailed", text: "有人设伏，没有得手。" },
    { tab: "军情", label: "江边哨所", from: 2, needs: "men", source: "whiteClothes", text: "关羽设在江边的哨兵，都被你们收捕了。" },
    { tab: "军需", label: "关羽的府库", from: 0, source: "sealedStore", text: "财宝全部封存，等孙权来处置。" },
    { tab: "文书", label: "你的军令", from: 0, source: "noTaking", text: "不许进百姓家，不许索取东西。" },
  ],
  self: "蒙",
  people: {
    蒙: { name: "吕蒙", role: "你", x: 50, y: 47, from: 0 }, 兵: { name: "帐下士兵", role: "汝南同乡", x: 50, y: 88, from: 1 },
    芳: { name: "麋芳", role: "已投降", x: 15, y: 25, from: 0 }, 翻: { name: "虞翻", role: "随军", x: 15, y: 70, from: 0 },
    羽: { name: "关羽", role: "在北边", x: 85, y: 25, from: 0 }, 权: { name: "孙权", role: "随后就到", x: 50, y: 9, from: 0 },
  },
  ties: [
    { pair: ["蒙", "兵"], label: "同乡", source: "hat", from: 1, text: "他是汝南人，在你帐下。" },
    { pair: ["蒙", "芳"], label: "受降", source: "fangHolds", from: 0, text: "他见到士仁以后开了城。" },
    { pair: ["蒙", "羽"], label: "对手", source: "noTaking", from: 0, text: "他和将士的家属，现在由你看管。" },
    { pair: ["蒙", "权"], label: "奉命先行", source: "sealedStore", from: 0, text: "你封好府库，等他来。" },
    { pair: ["蒙", "翻"], label: "随军出力", source: "atGate", from: 0, text: "他到公安城下劝过士仁。" },
  ],
  start: [112.4, 31.6, 9], frames: [[112.3, 30.4, 8], [112.3, 30.4, 8], [112.3, 31, 8.8], [112.3, 31, 8.8]],
};

export const chase: Seat = {
  act: 5, side: "cao", name: "曹仁", title: "追不追", dateline: "219 年冬 · 樊城", after: "gate",
  shots: [
    { name: "解围", title: "关羽撤走了" }, { name: "会商", title: "将领们都说该追" },
    { name: "掂量", title: "追上了，对谁有利" }, { name: "下令", title: "由你下令" },
  ],
  caption: ["徐晃攻破围屯，樊城得救。", "孙权取了江陵，夺走关羽的辎重。", "关羽听到消息，马上往南走。"],
  opening: {
    text: ["这一幕，你又是曹仁。被困了几个月，现在轮到你做选择。"],
    letter: "southward", from: "关羽的动向",
    then: ["你把将领们召来商量。"],
  },
  steps: [
    { text: ["大家都说，趁关羽惊慌，一定能追上捉住他。"] },
    { text: ["参军事的赵俨不同意。"] },
    { text: ["两边都说完了。洛阳还没有命令来。"], hush: "再不追，就追不上了。" },
  ],
  voices: [
    { beat: 0, name: "诸将", stance: "趁他害怕，追上去", text: "他们说，关羽正在惊慌，一定可以追上捉住。", tie: "他们围困里熬过几个月。《赵俨传》没有记下他们的姓名。", sources: ["chase"] },
    { beat: 1, name: "赵俨", stance: "留着他，牵制孙权", text: "他说，关羽已经势单力孤，更应该留着他，让孙权头疼。你追得太深，孙权就不再担心关羽，回头来给你们添祸患。",
      tie: "他以议郎的身份参与你的军事。", sources: ["yanAdvice", "yanAide"] },
    { beat: 1, name: "赵俨", stance: "魏王也会这样想", text: "他说，魏王一定会把这件事看得很重。", tie: "这是他的推测，洛阳的命令还没有到。", sources: ["yanKing"] },
  ],
  weigh: {
    text: "追上去，也许就能除掉一个大敌。不追，他还能不能翻身，谁也说不准。",
    points: ["关羽逃回去，会不会卷土重来。", "孙权真的会和他打到底吗。", "没有魏王的命令，你能不能自己拿主意。"],
    note: "这三个疑问是情境推想。",
  },
  weighing: {
    probe: { id: "jingzhou-chase-probe", question: "下令以前，你先查哪一件？", options: [
      { label: "自己的人还追得动吗", probe: "tired" }, { label: "孙权打的是什么主意", probe: "quan" },
    ] },
    matters: {
      tired: { title: "自己的人还追得动吗", points: ["城里的人被围了几个月，粮食快吃完了。", "徐晃和后来的十二营，还有力气。", "关羽的战船，仍然控制着汉水。"],
        weighs: "城里的人追不动，徐晃的人能追。可关羽还有船，隔着汉水，未必追得上。",
        note: "这几件事分别见于《曹仁传》《赵俨传》和《徐晃传》。由你来清点，是编排。", sources: ["starving", "twelve", "boats"] },
      quan: { title: "孙权打的是什么主意", points: ["赵俨说，孙权是趁关羽同你们交战，才从背后下手。", "他怕你们等两家都疲惫了再出手，所以才好言好语来效力。", "他只是看准时机，想占便宜。"],
        weighs: "孙权不是真心来帮忙，替他除掉关羽，未必对你有利。可放走关羽，也可能让两家重新讲和。",
        note: "这番分析见于《赵俨传》。单独拿出来细问，是编排。", sources: ["quanGame"] },
    },
    forecast: { id: "jingzhou-chase-forecast", question: "你若不追，依你看，关羽和孙权会怎样？", options: [
      { label: "两边咬住，互相消耗", said: "关羽和孙权会互相消耗", reason: "关羽还有兵，又急着夺回江陵。可他的将士连着打了几个月，未必还能拼。",
        weighs: "两边会互相消耗。照这样想，你坐着看就行。可若有一边很快垮了，你就白白错过了机会。" },
      { label: "孙权很快独占荆州", said: "孙权会很快独占荆州", reason: "江陵、公安已经在他手里。可关羽是老将，刘备也可能派兵来救。",
        weighs: "孙权会很快独占荆州。照这样想，你也该去抢一份。可一追进去，先和你打起来的也许就是孙权。" },
    ] },
  },
  next: ["听听将领们的话", "掂量追和不追", "由你下令"], paces: ["赵俨有不同的看法", "回到你面前"],
  decide: "追兵已经整好队。",
  question: "关羽往南走了，你追不追？",
  options: [
    { label: "全力追击", reason: "关羽正弱，也许能一举除掉他。可你会替孙权出力，还可能同他撞上。" },
    { label: "解除戒备，不追", reason: "留着关羽和孙权相争。可若关羽逃出去，日后还会再来。" },
  ],
  kept: 1, historical: "曹仁听了赵俨的话，解除戒备，没有追。曹操怕将领们去追，果然急忙派人下令，和赵俨想的一样。", cite: "standDown",
  later: "关羽没能和孙权相持多久。十二月，他被吴军捉住，孙权得了荆州。",
  echo: { act: 5, lines: [
    "坐在曹仁的位子上，你估计关羽和孙权会互相消耗。史书里，关羽的兵很快散去，孙权没有费多少力气就平定了荆州。",
    "坐在曹仁的位子上，你估计孙权会很快独占荆州。关羽的兵很快散去，十二月，孙权平定荆州。",
  ] },
  files: [
    { tab: "军情", label: "关羽", from: 0, source: "southward", text: "辎重被夺，正往南走。" },
    { tab: "军情", label: "沔水", from: 0, source: "boats", text: "樊城解围时，他的船还控制着水面。" },
    { tab: "军情", label: "孙权", from: 0, source: "southward", text: "已经袭取关羽的后方。" },
    { tab: "军情", label: "援军", from: 2, needs: "tired", source: "twelve", text: "先后有十二营来到徐晃这里。" },
    { tab: "军需", label: "樊城存粮", from: 0, grade: "将尽", source: "starving", text: "被围的时候，粮食已经快要吃完。" },
    { tab: "文书", label: "洛阳", from: 1, grade: "未详", text: "追还是不追，还没有命令来。" },
    { tab: "文书", label: "赵俨的判断", from: 2, needs: "quan", source: "quanGame", text: "孙权是在等机会，看谁占上风。" },
  ],
  self: "仁",
  people: {
    仁: { name: "曹仁", role: "你", x: 50, y: 47, from: 0 }, 俨: { name: "赵俨", role: "议郎，参军事", x: 15, y: 47, from: 1 },
    晃: { name: "徐晃", role: "破围的主将", x: 28, y: 9, from: 0 }, 操: { name: "曹操", role: "在北方", x: 72, y: 9, from: 0 },
    羽: { name: "关羽", role: "正往南走", x: 72, y: 88, from: 0 }, 权: { name: "孙权", role: "已取江陵", x: 85, y: 47, from: 0 },
  },
  ties: [
    { pair: ["仁", "俨"], label: "参军事", source: "yanAide", from: 1, text: "他随你南下，参与军事。" },
    { pair: ["仁", "晃"], label: "来救你", source: "huangSent", from: 0, text: "他奉命来帮你，攻破了围屯。" },
    { pair: ["仁", "羽"], label: "攻守换了位", source: "southward", from: 0, text: "围你的人，现在正往回赶。" },
    { pair: ["权", "羽"], label: "背后下手", source: "southward", from: 0, text: "孙权夺走了他的辎重。" },
    { pair: ["操", "晃"], label: "派来救援", source: "huangSent", from: 0, text: "他派徐晃来帮你，又陆续增兵。" },
  ],
  start: [112.4, 30.8, 9.6], frames: [[112.2, 31.6, 8.4], [112.2, 31.6, 8.4], [112.6, 31.2, 10], [112.6, 31.2, 10]],
};
