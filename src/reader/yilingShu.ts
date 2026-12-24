import type { Seat } from "./yilingScript.ts";

// 刘备的三席。He never hears what Lu Xun plans, nor what Cao Pi has decided.
export const chengdu: Seat = {
  side: "liu", name: "刘备", self: "备", title: "成都议伐", dateline: "221 年夏 · 成都",
  shots: [
    { name: "登基", title: "汉朝由你接续" },
    { name: "进言", title: "劝你的人不少" },
    { name: "掂量", title: "先打哪一边" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["孙权袭取荆州，关羽兵败被杀。", "第二年，曹丕逼汉帝让位，自己做了皇帝。", "又过了一年，你在成都登基，国号仍叫汉。"],
    document: { id: "oath", who: "你登基时的祭天文" },
    text: ["这一幕，你是刘备。祭天文里写的敌人，是曹丕。", "可你心里放不下的，是孙权。你已经打算东征。"],
    quotes: { title: "要打孙权 · 原文", ids: ["anger"] },
  },
  steps: [
    { text: ["赵云先来劝你。"], speech: "国贼是曹操，非孙权也", voices: ["赵云"] },
    { text: ["劝你的不止他一个。"], voices: ["秦宓", "群臣"],
      note: "几个人的话出自不同的传记，没有写明先后。按这个次序来讲，是编排。" },
    { text: ["你早就约好，张飞带一万人从阆中出发，到江州会合。", "六月，张飞营里的都督送来一道表章。你还没有拆开，就明白了。"], speech: "噫！飞死矣。", voices: ["张飞"],
      hush: "两个兄弟，都不在了。" },
  ],
  voices: [
    {
      beat: 0, name: "赵云", stance: "先打曹丕，不要和吴开战",
      text: "他说，灭了魏，吴自然会服。曹操虽然死了，儿子曹丕篡了位，正该顺着人心早取关中。放着魏不管，先和吴交手，仗一打起来，就不能马上收场。",
      tie: "他从长坂护着你的幼子突围，在汉中又守过一座空营。你说过，子龙一身都是胆。",
      sources: ["zhaoyun", "daring"],
      note: "这番话见于裴注引《云别传》，《赵云传》正文没有记。",
    },
    {
      beat: 1, name: "秦宓", stance: "天时不利",
      text: "他说，照天时来看，这一仗一定没有好处。",
      tie: "他是广汉的读书人，以才学知名。",
      sources: ["qinmi"],
    },
    {
      beat: 1, name: "群臣", stance: "很多人都劝你不要去",
      text: "你要替关羽雪耻，许多臣子出来劝阻。",
      tie: "《法正传》只说「群臣多谏」，没有写下他们的名字和理由。",
      sources: ["many"],
    },
    {
      beat: 2, name: "张飞", stance: "临出发时被部下杀害",
      text: "帐下将领张达、范强杀了他，带着他的首级，顺江投奔孙权去了。",
      tie: "你和关羽、张飞同床而睡，情同兄弟。",
      sources: ["join", "sigh", "brothers"],
    },
  ],
  doubts: {
    text: "两边都有非打不可的理由，兵却只有一份。",
    points: ["荆州丢了一年多，还拿不拿得回来。", "曹丕刚刚篡位，这样的时机以后还有没有。", "你往一边去，另一边会不会来打你。"],
  },
  weighing: {
    probe: {
      id: "yiling-chengdu-probe", question: "下令以前，你先想清哪一件？",
      options: [{ label: "荆州还有没有人向着你", probe: "jing" }, { label: "关中打不打得动", probe: "guan" }],
    },
    matters: {
      jing: {
        title: "荆州还有没有人向着你",
        points: [
          "秭归的大姓文布、邓凯，聚起几千夷兵响应你，后来被陆逊打散，两人逃到了你这边。",
          "可你的宜都太守樊友弃城逃走，各城的长官和部族首领都降了吴。",
        ],
        weighs: "荆州还有人肯跟你，拖得越久，人心散得越快。可他们已经败过一次，单靠人心，未必夺得回城池。",
        note: "两件事都见于《陆逊传》，那是吴国一方的记载。由你在出兵前想起它们，是编排。",
        sources: ["wenbu", "fanyou"],
      },
      guan: {
        title: "关中打不打得动",
        points: [
          "两年前你在汉中打败了夏侯渊，曹操亲自来救，也没有夺回去。",
          "可你只得到了地，没有得到那里的百姓。",
          "去年孟达和刘封不和，又怕你怪他不救关羽，带着部众降了魏。",
        ],
        weighs: "汉中在你手里，曹丕名分又不正，往北打，师出有名。可汉中人口少，孟达又投了魏，这条路也不好走。",
        note: "汉中的得失见于《先主传》和《周群传》，孟达的事见于《刘封传》。由你来对照这几件事，是编排。",
        sources: ["hanzhong", "people", "mengda"],
      },
    },
    forecast: {
      id: "yiling-chengdu-forecast", question: "你若东征，曹丕会怎么做？",
      options: [
        { label: "趁机动手", said: "曹丕会趁机动手",
          reason: "你和孙权都把兵调到了江边，北面就空了。可他刚坐上皇位，自己家里也要先安顿。",
          weighs: "曹丕会趁机动手。照这样想，东征拖不得，也得留人防着北面。可他要打的，也可能是孙权。" },
        { label: "坐看你们打", said: "曹丕会坐看你和孙权打",
          reason: "两家相斗，他不出一兵一卒就能得利。可等到一家快撑不住时，他未必还坐得住。",
          weighs: "曹丕会坐在一旁看。照这样想，你可以放手东征。可打得越久，得好处的就越是他。" },
      ],
    },
  },
  summons: "大军已经集合。张飞那一万人，没有来。",
  freeze: [
    ["东征", "关羽的仇要报，荆州也是你起家的地方。可这一去，篡汉的曹丕就放在了背后。"],
    ["转向", "先讨曹丕，合你登基时说过的话。可荆州在孙权手里一天，你的东大门就开着一天。"],
  ],
  order: {
    id: "yiling-chengdu", question: "要不要照原来的打算，亲自东征？",
    options: [
      { label: "照原来的打算，亲自东征", reason: "关羽死了，荆州丢了，不打这一仗，人心也难安。可赵云说得对，仗一开打就收不了场。" },
      { label: "停下东征，把兵转向关中", reason: "先打曹丕，名正言顺。可孙权夺了荆州没有付出代价，往后他还敢不敢再来？" },
    ],
    historical: "刘备没有听劝，七月亲自领兵东征。", speaker: "《先主传》", source: "march",
  },
  labels: { next: ["听听臣下的话", "两边掂量", "由你下令"], steps: ["还有谁来劝", "阆中来了表章"], weigh: "下令前，再想一件事" },
  files: [
    { tab: "军情", label: "孙权", from: 0, source: "seized", text: "他夺了荆州，陆逊守着夷陵和峡口，防的就是你。" },
    { tab: "军情", label: "曹丕", from: 0, source: "oath", text: "去年逼汉帝让位。你在祭天文里说他窃居神器。" },
    { tab: "军情", label: "张飞", from: 1, source: "join", text: "他带的一万人，原定从阆中到江州会师。" },
    { tab: "军情", label: "文布和邓凯", from: 2, needs: "jing", source: "wenbu", text: "秭归大姓，聚兵响应你，被陆逊打散。" },
    { tab: "军情", label: "孟达", from: 2, needs: "guan", source: "mengda", text: "去年带着部众降了魏。" },
    { tab: "军需", label: "东征兵力", from: 0, grade: "未详", text: "《先主传》只说「诸军」，没有写数目。" },
    { tab: "军需", label: "粮草", from: 0, grade: "未详", text: "备了多少粮，蜀汉一方的记载没有提。" },
    { tab: "文书", label: "祭天文", from: 0, source: "oath", text: "你说曹丕篡夺皇位，自己要承续汉朝，替天讨伐。" },
    { tab: "文书", label: "赵云的话", from: 1, source: "zhaoyun", text: "国贼是曹操，不是孙权。" },
  ],
  people: {
    备: { name: "刘备", role: "你", x: 50, y: 47, from: 0 },
    羽: { name: "关羽", role: "前年被杀", x: 15, y: 9, from: 0 },
    飞: { name: "张飞", role: "驻阆中", x: 50, y: 9, from: 0 },
    权: { name: "孙权", role: "占着荆州", x: 85, y: 9, from: 0 },
    云: { name: "赵云", role: "翊军将军", x: 85, y: 47, from: 1 },
    宓: { name: "秦宓", role: "学士", x: 28, y: 88, from: 1 },
    正: { name: "法正", role: "去年病逝", x: 15, y: 47, from: 0 },
    逊: { name: "陆逊", role: "守夷陵", x: 85, y: 88, from: 0 },
  },
  ties: [
    { pair: ["备", "羽"], label: "情同兄弟", source: "brothers", from: 0, text: "你和关羽、张飞同床而睡，恩若兄弟。" },
    { pair: ["羽", "飞"], label: "以兄长相待", source: "elder", from: 0, text: "关羽年长几岁，张飞把他当兄长。" },
    { pair: ["备", "飞"], label: "约在江州", source: "join", from: 1, text: "你约他带一万人来会师。" },
    { pair: ["备", "权"], label: "夺地杀将", source: "anger", from: 0, text: "你恨他袭击关羽。" },
    { pair: ["备", "云"], label: "一身是胆", source: "daring", from: 1, text: "汉中一战以后，你这样夸他。" },
    { pair: ["备", "宓"], label: "进言天时", source: "qinmi", from: 1, text: "他说这一仗没有好处。" },
    { pair: ["备", "正"], label: "为他落泪", source: "weeping", from: 0, text: "他去世时，你流了好几天眼泪。" },
    { pair: ["权", "逊"], label: "守住峡口", source: "seized", from: 0, text: "陆逊替他取了宜都，屯兵夷陵防你。" },
  ],
  start: [104.6, 30.7, 8], frames: [[105.4, 30.6, 8.6], [106, 30.8, 9], [107.6, 31.4, 12], [108.7, 31, 13]],
};

export const zigui: Seat = {
  side: "liu", name: "刘备", self: "备", title: "谁打头阵", dateline: "222 年正月—二月 · 秭归",
  shots: [
    { name: "屯兵", title: "前面就是夷陵" },
    { name: "帐下", title: "有人来投，有人来劝" },
    { name: "掂量", title: "往前容易，回头难" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["去年秋天，吴班、冯习攻破巫县的吴军，进到秭归。", "孙权派人来求和，你在盛怒中拒绝了。", "他的南郡太守诸葛瑾，也给你写过一封信。"],
    document: { id: "letter", who: "诸葛瑾写给刘备" },
    text: ["这一幕，你是刘备。信里问你，关羽和先帝比，谁更亲？荆州和天下比，哪个更大？", "你没有理会。正月，大军在秭归集结，吴班、陈式的水军已经开到夷陵，在江两岸扎营。"],
    quotes: { title: "求和与进军 · 原文", ids: ["refused", "zigui", "navy"], note: "诸葛瑾是诸葛亮的哥哥，在孙权手下做事。信里说「旗鼓来至白帝」，写在去年你刚出兵的时候。" },
  },
  steps: [
    { text: ["秭归来了一个人，带着老母亲，白天黑夜往西赶路。"], voices: ["廖化"] },
    { text: ["武陵五溪的部族也派了人来，请你出兵。", "越往前走，来投的人越多。"], quotes: { title: "五溪来使 · 原文", ids: ["zigui"] } },
    { text: ["黄权却劝你留在后面。"], speech: "水军顺流，进易退难", voices: ["黄权"], hush: "他说，让他先去试一试。",
      note: "《黄权传》把这番话写在出兵前后，没有记地点。放在秭归，是编排。" },
  ],
  voices: [
    {
      beat: 0, name: "廖化", stance: "诈死逃回来的",
      text: "荆州丢了以后，他落在吴国。他想回到你这边，就装死，人人都信了，他才带着母亲逃出来。你非常高兴，让他做宜都太守。",
      tie: "他原是关羽的主簿。宜都还在吴军手里。",
      sources: ["liaohua"],
    },
    {
      beat: 2, name: "黄权", stance: "他做先锋，你在后面压阵",
      text: "他说，吴人剽悍善战，水军又是顺流而下，前进容易，后退就难了。请让他先去试探敌人，你坐镇后方。",
      tie: "你打益州时，他闭城坚守，等刘璋降了才肯归附。取汉中，也是他最先提的主意。",
      sources: ["huangquan", "shut", "bazhong"],
    },
  ],
  doubts: {
    text: "从秭归往东，江水出了峡口，就是夷陵。",
    points: ["吴军会在哪里拦你。", "顺流下去，万一不利，怎么退回来。", "你在前面和你在后面，将士打起仗来一不一样。"],
  },
  weighing: {
    probe: {
      id: "yiling-zigui-probe", question: "下令以前，你先想起哪一件旧事？",
      options: [{ label: "汉中那一仗", probe: "self" }, { label: "詹晏、陈凤那一仗", probe: "river" }],
    },
    matters: {
      self: {
        title: "汉中那一仗",
        points: [
          "三年前你亲自领兵，占住险要，不和曹操交锋，他耗了几个月只好退走。",
          "可有一次形势不利，你大怒不肯退，没有人敢劝。箭像下雨一样，是法正挡在你身前，才把你劝走的。",
          "法正前年已经去世了。",
        ],
        weighs: "你亲自上阵，将士肯拼命，汉中就是这样打下来的。可当年拉得住你的人，如今不在了。",
        note: "挡箭的故事附在《法正传》后面的裴注里，没有写出处。由你在秭归想起它，是编排。",
        sources: ["mybank", "arrows"],
      },
      river: {
        title: "詹晏、陈凤那一仗",
        points: [
          "荆州刚丢的时候，吴将李异领水军、谢旌领步兵来攻你的部将詹晏、陈凤。",
          "他们先截断险要，詹晏当场败了，陈凤被活捉。",
          "李异去年守在巫县一带，被你的前锋打败了。",
        ],
        weighs: "吴军惯会水陆并用，专挑险要下手，主将不该轻易走到最前面。可李异刚刚败在你手下，趁着士气往前压，也正是时候。",
        note: "詹晏的败仗见于《陆逊传》，李异去年败走见于《先主传》。由你来对照，是编排。",
        sources: ["liyi", "zigui"],
      },
    },
    forecast: {
      id: "yiling-zigui-forecast", question: "你亲自压上去，吴军会怎样应对？",
      options: [
        { label: "出来和你决战", said: "吴军会出来决战",
          reason: "他们刚丢了巫县和秭归，不会眼看着你走进夷陵。可领兵的若沉得住气，也未必肯在你气势正盛时动手。",
          weighs: "吴军会出来决战。照这样想，你亲自到场最能鼓舞士气。可一战若不利，你也在最险的地方。" },
        { label: "守住要害，不出来", said: "吴军会守着不出来",
          reason: "峡口险要，他们守着就占便宜。可守得太久，将领们自己先会吵起来。",
          weighs: "吴军会守着不出来。照这样想，这一仗要耗很久，皇帝不必顶在前面。可耗着的时候，最要紧的就是有人能镇住全军。" },
      ],
    },
  },
  summons: "黄权还在等你回话。水军已经在前面了。",
  freeze: [
    ["黄权先行", "先摸清吴军的虚实，败了也还有退路。可士气正高，你却停在后面，来投的人会怎么看？"],
    ["亲自进军", "皇帝到了阵前，全军都会往前。可水军顺流下去容易，要退就难了。"],
  ],
  order: {
    id: "yiling-zigui", question: "谁来打头阵？",
    options: [
      { label: "让黄权做先锋，你在后面压阵", reason: "先试一试，再决定要不要全军压上。可这样打得慢，吴军也有工夫调兵。" },
      { label: "你亲自率诸将进军", reason: "气势正盛，一鼓作气。可黄权担心的退路，还没有着落。" },
    ],
    historical: "刘备没有听黄权的。他派黄权去督江北各军，防备魏军，自己从江南进兵。", speaker: "《黄权传》", source: "north",
  },
  labels: { next: ["谁来投奔", "掂量进退", "由你下令"], steps: ["还有谁来", "黄权求见"], weigh: "下令前，再想一件旧事" },
  files: [
    { tab: "军情", label: "水军", from: 0, source: "navy", text: "吴班、陈式屯在夷陵，夹江两岸。" },
    { tab: "军情", label: "吴军", from: 0, source: "seized", text: "陆逊前年夺了宜都，屯兵夷陵，守住峡口。" },
    { tab: "军情", label: "五溪", from: 1, source: "zigui", text: "武陵的部族派使者来请兵。" },
    { tab: "军情", label: "李异", from: 2, needs: "river", source: "liyi", text: "他领过水军，和谢旌一起截断险要，打败詹晏。" },
    { tab: "军需", label: "你的兵力", from: 0, grade: "未详", text: "蜀汉一方没有留下数目。" },
    { tab: "军需", label: "船只", from: 0, source: "navy", text: "水军先到夷陵。有多少船，没有数目。" },
    { tab: "文书", label: "诸葛瑾的信", from: 0, source: "letter", text: "他劝你分清轻重，先对付曹丕。" },
    { tab: "文书", label: "黄权的话", from: 1, source: "huangquan", text: "请让他先去试探敌人。" },
    { tab: "文书", label: "旧事 · 法正", from: 2, needs: "self", source: "arrows", text: "你不肯退兵，他就站到箭雨里去。" },
  ],
  people: {
    备: { name: "刘备", role: "你", x: 50, y: 47, from: 0 },
    权: { name: "黄权", role: "随军", x: 85, y: 47, from: 1 },
    化: { name: "廖化", role: "刚刚归来", x: 15, y: 47, from: 1 },
    羽: { name: "关羽", role: "已故", x: 15, y: 9, from: 0 },
    班: { name: "吴班", role: "水军", x: 28, y: 88, from: 0 },
    式: { name: "陈式", role: "水军", x: 72, y: 88, from: 0 },
    瑾: { name: "诸葛瑾", role: "吴南郡太守", x: 85, y: 9, from: 0 },
  },
  ties: [
    { pair: ["备", "羽"], label: "为他出兵", source: "anger", from: 0, text: "你恨孙权袭击关羽，这才东征。" },
    { pair: ["化", "羽"], label: "旧日主簿", source: "liaohua", from: 1, text: "关羽兵败后，他落在吴国。" },
    { pair: ["备", "化"], label: "宜都太守", source: "liaohua", from: 1, text: "他一到，你就把还没拿回来的宜都交给他。" },
    { pair: ["备", "权"], label: "归附的益州人", source: "shut", from: 1, text: "他等到刘璋降了，才来归附你。" },
    { pair: ["备", "瑾"], label: "来信劝和", source: "letter", from: 0, text: "他说，想清楚轻重，做决定易如反掌。" },
    { pair: ["备", "班"], label: "打到秭归", source: "zigui", from: 0, text: "他和冯习攻破巫县，进到秭归。" },
    { pair: ["班", "式"], label: "同领水军", source: "navy", from: 0, text: "两人屯在夷陵，夹江扎营。" },
  ],
  start: [109.4, 31, 8], frames: [[110.7, 30.9, 8], [110.7, 30.8, 8], [111, 30.7, 8], [111, 30.7, 8.6]],
};

export const xiaoting: Seat = {
  side: "liu", name: "刘备", self: "备", title: "船上还是岸上", dateline: "222 年春夏 · 猇亭",
  shots: [
    { name: "扎营", title: "吴军就是不出来" },
    { name: "诸军", title: "前后几百里" },
    { name: "掂量", title: "江上，还是山上" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["二月，你从秭归出发，翻山越岭往东走。", "在夷道的猇亭，你停下来扎了营。", "吴军守着要害，几个月都不肯出来决战。"],
    document: { id: "wuling", who: "《先主传》记你的布置" },
    text: ["这一幕，你是刘备。南面的佷山通着武陵，马良去联络五溪。江北有黄权，和吴军隔着夷陵道对峙。", "大军和船队，一直是水陆两路往前走的。"],
    quotes: { title: "进兵猇亭 · 原文", ids: ["advance", "wuling"] },
  },
  steps: [
    { text: ["营里的将领各领一军。"], voices: ["冯习", "张南"] },
    { text: ["马良那边传来好消息。"], voices: ["马良"] },
    { text: ["前锋把吴将孙桓围在了夷道城里。", "天气一天比一天热。船停在江上，营扎在山里。"], quotes: { title: "围住夷道 · 原文", ids: ["besieged"] },
      note: "几件事没有写明先后。按这个次序来讲，是编排。", hush: "船队和大军，不能一直这样摆着。" },
  ],
  voices: [
    {
      beat: 0, name: "冯习", stance: "大督，统领诸军",
      text: "你让他总领各军。",
      tie: "他是南郡人，从荆州随你入蜀。",
      sources: ["staff"],
    },
    {
      beat: 0, name: "张南", stance: "前部，走在最前面",
      text: "他领着前部，后面还有辅匡、赵融、廖化、傅肜几路别督。",
      tie: "他也是从荆州随你入蜀的。",
      sources: ["staff"],
      note: "廖化本名廖淳，《陆逊传》写的是本名。",
    },
    {
      beat: 1, name: "马良", stance: "五溪都响应了",
      text: "他到武陵去，部族的首领都接受了你的印和封号。",
      tie: "他是襄阳人，兄弟五人都有才名。",
      sources: ["maliang"],
    },
  ],
  doubts: {
    text: "从巫峡到夷陵，几十座营寨一路排过来。",
    points: ["吴军的水军会不会从江上来。", "上了岸，粮食和伤兵怎么运。", "再等下去，将士还耐不耐得住。"],
  },
  weighing: {
    probe: {
      id: "yiling-xiaoting-probe", question: "下令以前，你先掂量哪一边？",
      options: [{ label: "江面还靠不靠得住", probe: "water" }, { label: "岸上守不守得过来", probe: "land" }],
    },
    matters: {
      water: {
        title: "江面还靠不靠得住",
        points: [
          "黄权说过，水军顺流下去容易，退回来难。",
          "三年前，李异的水军和谢旌的步兵截断险要，詹晏、陈凤就败了。",
          "可水军和大军的军资器械，也有一部分在船上。",
        ],
        weighs: "船队若被截断，进退都不由你，上岸更稳当。可军资也在船上，丢开江面，吴军的船就能自由来去。",
        note: "刘备当时怎样估量江面，没有记载。由你来对照这几件事，是编排。",
        sources: ["huangquan", "liyi"],
      },
      land: {
        title: "岸上守不守得过来",
        points: [
          "营寨从巫峡、建平一路连到夷陵界，有几十座。",
          "山高路险，吴军不好攻。",
          "可兵分到几十座营里，每一座都不会太多。",
        ],
        weighs: "处处有营，粮道和退路都有人看着，吴军也不好攻。可营寨越连越长，一处被打穿，别处未必来得及救。",
        note: "营寨的数目见于《陆逊传》。每座营有多少兵，没有记载。后两条利弊是情境推想。",
        sources: ["camps", "advance"],
      },
    },
    forecast: {
      id: "yiling-xiaoting-forecast", question: "依你看，陆逊为什么不出来？",
      options: [
        { label: "他怕了，也管不住诸将", said: "陆逊怕了，也管不住诸将",
          reason: "他没有什么名气，手下却尽是老将。可一个害怕的人，也未必守得住这么久。",
          weighs: "陆逊是怕了。照这样想，安稳扎营，慢慢逼他就行。可他若真怕，更该趁早压上去。" },
        { label: "他在等你露出破绽", said: "陆逊在等你露出破绽",
          reason: "守着不动，也可能是早就想好了。可你占着高处，他想动手也不容易。",
          weighs: "陆逊在等你出错。照这样想，更要扎稳营寨，不给他机会。可拖得越久，将士也越疲惫。" },
      ],
    },
  },
  summons: "各营都等着你的号令。",
  freeze: [
    ["上岸", "营寨稳固，不怕水军被截断。可离开了船，要走就只剩山路。"],
    ["水陆并进", "两路互相照应，吴军要分兵来防。可船在江上，正是吴人最拿手的地方。"],
  ],
  order: {
    id: "yiling-xiaoting", question: "船队和大军，接下来怎么摆？",
    options: [
      { label: "舍船上岸，沿山扎营", reason: "守得稳，等吴军自己先乱。可吴军若一直不乱，先累的就是你。" },
      { label: "仍然水陆并进，往前压", reason: "不给吴军喘息的工夫。可江面打输了，山上的大军也会断了接应。" },
    ],
    historical: "刘备让军队舍船上岸，处处扎营。这件事只见于陆逊写给孙权的信，蜀汉一方没有记下理由。", speaker: "《陆逊传》", source: "ashore",
  },
  labels: { next: ["看看各营", "掂量水陆", "由你下令"], steps: ["武陵来信", "夷道那边"], weigh: "下令前，再想一件事" },
  files: [
    { tab: "军情", label: "吴军", from: 0, source: "command", text: "陆逊做大都督，朱然、潘璋、韩当等都归他节制。他有多少兵，你未必清楚。" },
    { tab: "军情", label: "江北", from: 0, source: "wuling", text: "黄权督江北各军，与吴军在夷陵道对峙。" },
    { tab: "军情", label: "五溪", from: 1, source: "maliang", text: "首领们都接受了你的印和封号。" },
    { tab: "军情", label: "夷道", from: 1, source: "besieged", text: "前锋围住了孙桓。城还没有打下来。" },
    { tab: "军情", label: "詹晏旧事", from: 2, needs: "water", source: "liyi", text: "吴军水陆并用，先截断险要。" },
    { tab: "军情", label: "你的营寨", from: 2, needs: "land", source: "camps", text: "从巫峡连到夷陵界，几十座。" },
    { tab: "军需", label: "粮草", from: 0, grade: "未详", text: "蜀军还有多少粮，史书没有写。" },
    { tab: "军需", label: "士卒", from: 1, grade: "未详", text: "相持几个月，将士疲不疲惫，蜀汉一方没有记载。" },
    { tab: "文书", label: "封号和印", from: 1, source: "maliang", text: "马良带去武陵，部族首领都收下了。" },
  ],
  people: {
    备: { name: "刘备", role: "你", x: 50, y: 47, from: 0 },
    权: { name: "黄权", role: "督江北军", x: 50, y: 9, from: 0 },
    良: { name: "马良", role: "去了武陵", x: 28, y: 88, from: 1 },
    习: { name: "冯习", role: "大督", x: 15, y: 32, from: 1 },
    南: { name: "张南", role: "前部", x: 15, y: 62, from: 1 },
    逊: { name: "陆逊", role: "吴大都督", x: 85, y: 47, from: 0 },
    桓: { name: "孙桓", role: "困在夷道", x: 85, y: 88, from: 1 },
  },
  ties: [
    { pair: ["备", "权"], label: "没有听他的", source: "north", from: 0, text: "他劝你留在后面。你让他去了江北。" },
    { pair: ["备", "逊"], label: "两军相持", source: "wuling", from: 0, text: "你在猇亭，他守着夷陵一带的要害。" },
    { pair: ["备", "良"], label: "派往武陵", source: "maliang", from: 1, text: "他替你招纳五溪各部。" },
    { pair: ["备", "习"], label: "委为大督", source: "staff", from: 1, text: "各军都由他统领。" },
    { pair: ["习", "南"], label: "同在前线", source: "staff", from: 1, text: "一个是大督，一个领前部。" },
    { pair: ["逊", "桓"], label: "同在一军", source: "command", from: 1, text: "孙桓归陆逊节制。" },
  ],
  start: [110.4, 31, 8], frames: [[111.3, 30.5, 8], [111.2, 30.3, 8], [111, 30.6, 8], [111.1, 30.6, 8.6]],
};
