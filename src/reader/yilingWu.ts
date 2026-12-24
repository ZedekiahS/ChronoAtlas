import type { Seat } from "./yilingScript.ts";

// 孙权的两席，陆逊的三席。None of them hears what Liu Bei decides before the reveal.
export const wuchang: Seat = {
  side: "sun", name: "孙权", self: "权", title: "受不受封", dateline: "221 年秋冬 · 武昌",
  shots: [
    { name: "策命", title: "北面送来一顶王冠" },
    { name: "群臣", title: "满朝都不服气" },
    { name: "掂量", title: "西面的兵已经到了" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["刘备领兵东下，要替关羽报仇。", "你派人去求和，被他拒绝了。", "这时候，曹丕的使者到了武昌。"],
    document: { id: "king", who: "曹丕的策命" },
    text: ["这一幕，你是孙权。曹丕称帝以后，你就派使者称藩，又把于禁等人送了回去。", "现在他要封你做吴王。受了，就是魏的臣子。"],
    quotes: { title: "称藩与策命 · 原文", ids: ["wuchang", "returned", "king"], note: "《文帝纪》把封王记在八月，《吴主传》记在十一月。使者在路上要走一段时间，两处说的可能是出发和到达，史书没有明说。" },
  },
  steps: [
    { text: ["群臣商议了一番，都说不该受。"], voices: ["群臣"] },
    { text: ["使者邢贞进门时，坐在车上不下来。"], speech: "岂以江南寡弱，无方寸之刃故乎", voices: ["张昭"] },
    { text: ["徐盛气得对同列的人说了一番话，一边说一边流泪。"], voices: ["徐盛"], hush: "没有一个人，愿意看你低头。",
      note: "三件事出自不同的传记，没有写明先后。按这个次序来讲，是编排。" },
  ],
  voices: [
    {
      beat: 0, name: "群臣", stance: "自称上将军、九州伯，不受魏封",
      text: "他们认为，你应当自己称上将军、九州伯，不该接受曹丕的封号。",
      tie: "说这话的有哪些人，《江表传》没有写下名字。",
      sources: ["nine"],
    },
    {
      beat: 1, name: "张昭", stance: "不许使者自大",
      text: "他对邢贞说，礼不能不敬，法也不能不行。你这样自高自大，是以为江南弱小，连一把短刀都没有吗？邢贞赶紧下了车。",
      tie: "他是江东老臣，做过你哥哥孙策的长史。",
      sources: ["gate"],
      note: "张昭争的是礼数。他赞不赞成受封，《张昭传》没有写。",
    },
    {
      beat: 2, name: "徐盛", stance: "深以为耻",
      text: "他说，我们这些人不能拼命替国家吞并许都、洛阳和巴蜀，却让主君去和邢贞结盟，这不是耻辱吗？",
      tie: "他是你手下的战将。",
      sources: ["tears"],
    },
  ],
  doubts: {
    text: "名分是一回事，刀兵是另一回事。",
    points: ["受了封，曹丕会不会真的帮你。", "不受封，他会不会同刘备一起来。", "将士们低不低得下这个头。"],
  },
  weighing: {
    probe: {
      id: "yiling-wuchang-probe", question: "下令以前，你先弄清哪一件？",
      options: [{ label: "曹丕图的是什么", probe: "wei" }, { label: "西面吃不吃紧", probe: "west" }],
    },
    matters: {
      wei: {
        title: "曹丕图的是什么",
        points: [
          "他派人来要香料、珍珠、象牙、孔雀，还有会打架的鸭子。",
          "他也一直催你把儿子送去做人质。替你说话的浩周，拿全家性命替你担保。",
        ],
        weighs: "他要的多半是面子和贡物，这些你给得起。可人质这一件你给不起，总有一天要露馅。",
        note: "索要珍玩见于《江表传》，《吴主传》裴注把它放在下一年前后；浩周作保见于《魏略》。放到受封以前来看，是编排。",
        sources: ["pearls", "haozhou"],
      },
      west: {
        title: "西面吃不吃紧",
        points: [
          "刘备已经到了巫山、秭归，派人拿着印信去引诱武陵的部族。",
          "附近几个县和五溪的百姓，都反过来帮蜀。你只好叫步骘领兵上益阳。",
          "你已经让陆逊总督各军，朱然、潘璋都归他管。",
        ],
        weighs: "西面和南面都要用兵，眼下得罪不起曹丕。可你越是着急，他越看得出你有求于他。",
        note: "几件事见于《吴主传》和《步骘传》，月份没有都写明。由你在受封前一并考虑，是编排。",
        sources: ["west", "bujing", "appoint221"],
      },
    },
    forecast: {
      id: "yiling-wuchang-forecast", question: "你受了封，曹丕靠得住多久？",
      options: [
        { label: "打完刘备以前，他不会动", said: "打完刘备以前，曹丕不会动",
          reason: "他刚封了你，立刻来打，面子上过不去。可面子能管多久，谁也说不准。",
          weighs: "打完刘备以前，曹丕不会动。照这样想，江边的兵可以多调一些去西面。可仗一打完，就要赶紧回头。" },
        { label: "他随时会翻脸", said: "曹丕随时会翻脸",
          reason: "一个封号换不来真心。可他若真要动手，未必还肯费这番周折。",
          weighs: "曹丕随时会翻脸。照这样想，北面的兵一个也不能少。可这样一来，陆逊能用的人就不多了。" },
      ],
    },
  },
  summons: "邢贞还等在馆舍里。西面的军报又到了。",
  freeze: [
    ["受封", "少一个敌人，先对付刘备。可从今天起，你要向篡位的曹丕称臣。"],
    ["不受", "将士们会觉得痛快。可刘备在西，曹丕在北，两面都可能打过来。"],
  ],
  order: {
    id: "yiling-wuchang", question: "曹丕的封号，受还是不受？",
    options: [
      { label: "受封做吴王", reason: "弯一弯腰，先避开两面作战。可弯下去容易，往后他要什么，就更难推了。" },
      { label: "不受，自称上将军", reason: "不欠曹丕的情，也留住了将士的心气。可他若因此出兵，你要同时打两场仗。" },
    ],
    historical: "孙权没有听群臣的，受了封。", speaker: "《江表传》", source: "peigong",
  },
  labels: { next: ["听听群臣", "两面掂量", "由你下令"], steps: ["使者进门", "徐盛说了什么"], weigh: "下令前，再弄清一件事" },
  files: [
    { tab: "军情", label: "刘备", from: 0, source: "refused", text: "他在盛怒中，不肯讲和。" },
    { tab: "军情", label: "巫县、秭归", from: 0, source: "west", text: "蜀军已经到了。附近几个县不再听你的。" },
    { tab: "军情", label: "陆逊", from: 0, source: "appoint221", text: "你让他总督朱然、潘璋等人，去挡刘备。" },
    { tab: "军情", label: "益阳", from: 2, needs: "west", source: "bujing", text: "武陵部族动摇，步骘领兵去了。" },
    { tab: "军情", label: "浩周", from: 2, needs: "wei", source: "haozhou", text: "他拿全家性命，替你向曹丕担保。" },
    { tab: "军需", label: "江边的兵", from: 0, grade: "未详", text: "北面留了多少人，史书没有写。" },
    { tab: "军需", label: "贡物", from: 2, needs: "wei", source: "tiles", grade: "足", text: "你说，他要的那些，在我看来不过是瓦石。" },
    { tab: "文书", label: "策命", from: 0, source: "king", text: "封你做吴王，附着玺、绶和策书。" },
    { tab: "文书", label: "诸葛瑾的信", from: 0, source: "letter", text: "他写信劝刘备先对付曹丕。" },
  ],
  people: {
    权: { name: "孙权", role: "你", x: 50, y: 47, from: 0 },
    丕: { name: "曹丕", role: "要封你为王", x: 50, y: 9, from: 0 },
    备: { name: "刘备", role: "正在东下", x: 15, y: 9, from: 0 },
    逊: { name: "陆逊", role: "督西面各军", x: 15, y: 47, from: 0 },
    瑾: { name: "诸葛瑾", role: "南郡太守", x: 28, y: 88, from: 0 },
    昭: { name: "张昭", role: "老臣", x: 85, y: 47, from: 1 },
    盛: { name: "徐盛", role: "战将", x: 72, y: 88, from: 1 },
    贞: { name: "邢贞", role: "魏使", x: 85, y: 9, from: 0 },
  },
  ties: [
    { pair: ["权", "丕"], label: "向他称藩", source: "returned", from: 0, text: "你派使者称藩，又送回了于禁。" },
    { pair: ["丕", "贞"], label: "派来的使者", source: "king", from: 0, text: "他带着玺绶和策书来。" },
    { pair: ["权", "备"], label: "求和不成", source: "refused", from: 0, text: "你派人送信，他不肯答应。" },
    { pair: ["权", "逊"], label: "委以西面", source: "appoint221", from: 0, text: "朱然、潘璋都归他督领。" },
    { pair: ["瑾", "备"], label: "写信相劝", source: "letter", from: 0, text: "他劝刘备想清楚谁才是大敌。" },
    { pair: ["昭", "贞"], label: "当面责备", source: "gate", from: 1, text: "邢贞听完，赶紧下了车。" },
    { pair: ["权", "盛"], label: "为你流泪", source: "tears", from: 1, text: "他认为让你受封，是将士的耻辱。" },
  ],
  start: [114, 32.6, 9], frames: [[113.4, 32.4, 12], [114.6, 30.6, 8], [112.4, 30.8, 9], [113, 31.6, 11]],
};

export const pingdi: Seat = {
  side: "sun", name: "陆逊", self: "逊", title: "平地上的营寨", dateline: "222 年春 · 夷陵",
  shots: [
    { name: "对垒", title: "山谷里都是蜀军" },
    { name: "诸将", title: "谁都想出战" },
    { name: "掂量", title: "太好打的一座营" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["刘备的营寨，从巫峡一路连到夷陵。", "孙权让你做大都督，领五万人挡住他。", "这一年，你在军中还没有多大名声。"],
    document: { id: "forty", who: "孙权写给曹丕的信" },
    text: ["这一幕，你是陆逊。信里说，刘备有四万人，两三千匹马，出了秭归。", "二月，他本人也往猇亭来了。"],
    quotes: { title: "两军对垒 · 原文", ids: ["command", "unknown", "camps"], note: "四万是孙权给曹丕的信里说的，五万见于《陆逊传》。蜀汉一方没有留下数目。" },
  },
  steps: [
    { text: ["帐下的将军，有孙策时的旧将，也有孙家的亲戚。他们各有各的主意，不肯听你调遣。", "你按着剑，说了一番话。"], speech: "仆虽书生，受命主上",
      quotes: { title: "按剑的话 · 原文", ids: ["proud", "scholar"], note: "这番话是在与刘备对垒时说的，没有写明日子。放在这里，是编排。" } },
    { text: ["正月里，宋谦等人攻破过蜀军五座营寨。将领们打得顺手，还想再打。"], voices: ["宋谦等将"] },
    { text: ["刘备派吴班带几千人，在平地上扎了营，天天来挑战。"], voices: ["诸将"], hush: "满帐的人，都看着你。" },
  ],
  voices: [
    {
      beat: 1, name: "宋谦等将", stance: "刚打过胜仗",
      text: "他们攻破五座营寨，还斩了守将。",
      tie: "宋谦归你节制。",
      sources: ["five", "command"],
      note: "这一战见于《吴主传》，《陆逊传》没有写。",
    },
    {
      beat: 2, name: "诸将", stance: "都要出击",
      text: "吴班把营扎在平地上，没有险要可守，他们都想去打。",
      tie: "他们各自仗着资历，不大服你。",
      sources: ["wuban", "proud"],
      note: "各人说了什么，《陆逊传》没有分别写出。",
    },
  ],
  doubts: {
    text: "几千人，平地，没有遮拦。这座营实在太好打了。",
    points: ["刘备为什么把吴班放在那里。", "你不出战，将领们会怎么看你。", "再拖下去，对谁更有利。"],
  },
  weighing: {
    probe: {
      id: "yiling-pingdi-probe", question: "下令以前，你先掂量哪一件？",
      options: [{ label: "山谷里有没有别的兵", probe: "valley" }, { label: "打赢了有多大好处", probe: "gain" }],
    },
    matters: {
      valley: {
        title: "山谷里有没有别的兵",
        points: [
          "吴班的营在平地上，背后就是山谷。",
          "蜀军的营寨从巫峡连过来，有几十座，兵都藏在山里。",
          "谷里看不见动静，也没有人进去查过。",
        ],
        weighs: "把几千人孤零零放在平地上，不合常理。可也许只是蜀军接连得胜，不把你放在眼里。",
        note: "营寨的走向见于《陆逊传》。派没派人查过山谷，史书没有提，这一句是情境推想。",
        sources: ["camps", "wuban"],
      },
      gain: {
        title: "打赢了有多大好处",
        points: [
          "正月里攻破过五座营寨，蜀军照样往前走。",
          "你说过，刘备连曹操都怕他三分，这是个强敌。",
          "诸将肯不肯听你的，也要看你敢不敢打。",
        ],
        weighs: "打赢吴班，能鼓舞士气，也能堵住诸将的嘴。可几千人的营，伤不到刘备的根本；万一吃了亏，军心就更难收拾。",
        note: "五屯见于《吴主传》，强敌的话见于《陆逊传》。这两样放在一起掂量，是编排。",
        sources: ["five", "sword"],
      },
    },
    forecast: {
      id: "yiling-pingdi-forecast", question: "刘备把营扎在平地上，为什么？",
      options: [
        { label: "后面藏着伏兵", said: "平地上的营后面藏着伏兵",
          reason: "便宜得过分的事，多半有诈。可你没有见到一个伏兵，拿什么说服诸将？",
          weighs: "平地上的营后面藏着伏兵。照这样想，等几天就能看出来。可等的这几天，诸将会认定你胆小。" },
        { label: "他看轻你", said: "刘备看轻你",
          reason: "你没有名气，他敢这样摆也不奇怪。可刘备打了一辈子仗，未必会这样大意。",
          weighs: "刘备看轻你。照这样想，正好教训他一次。可就算他轻敌，几十座营寨离得也不远。" },
      ],
    },
  },
  summons: "吴班的人又在营前叫骂。诸将已经披上了甲。",
  freeze: [
    ["出击", "几千人在平地上，看着一鼓就能拿下。可看得见的，只有这几千人。"],
    ["不动", "先看清楚再说。可将领们本来就不服你，这一等，他们更要说你怕了。"],
  ],
  order: {
    id: "yiling-pingdi", question: "吴班的营，打不打？",
    options: [
      { label: "出兵打他", reason: "士气正旺，机会难得。可若中了埋伏，损的就是大势。" },
      { label: "先不动，看他做什么", reason: "真有诈，他自己会露出来。可若没有诈，你就白白放过了几千人。" },
    ],
    historical: "陆逊没有让诸将出击。他说，这里面一定有诈，先看一看。", speaker: "《陆逊传》", source: "trick",
  },
  labels: { next: ["看看诸将", "掂量那座营", "由你下令"], steps: ["正月的胜仗", "吴班来挑战"], weigh: "下令前，再掂量一件事" },
  files: [
    { tab: "军情", label: "蜀军营寨", from: 0, source: "camps", text: "从巫峡连到夷陵界，立了几十座。" },
    { tab: "军情", label: "你的兵", from: 0, source: "command", text: "五万人，朱然、潘璋、韩当、徐盛、孙桓等都归你管。" },
    { tab: "军情", label: "正月小胜", from: 1, source: "five", text: "宋谦等人攻破五座营寨。" },
    { tab: "军情", label: "吴班", from: 1, source: "wuban", text: "带几千人，在平地上立营。" },
    { tab: "军情", label: "山谷", from: 2, needs: "valley", text: "谷里有没有兵，你看不见。" },
    { tab: "军需", label: "蜀军粮草", from: 0, grade: "未详", text: "他从巫峡一路运来，还有多少，你不知道。" },
    { tab: "军需", label: "你的士气", from: 2, needs: "gain", grade: "未详", text: "诸将都想打。他们打完这一仗服不服你，还不知道。" },
    { tab: "文书", label: "按剑的话", from: 1, source: "scholar", text: "你说，我虽是书生，却受命于主上。" },
    { tab: "文书", label: "孙权的信", from: 0, source: "forty", text: "他告诉曹丕，刘备有四万人。" },
  ],
  people: {
    逊: { name: "陆逊", role: "你", x: 50, y: 47, from: 0 },
    权: { name: "孙权", role: "在武昌", x: 50, y: 9, from: 0 },
    备: { name: "刘备", role: "在猇亭", x: 85, y: 9, from: 0 },
    班: { name: "吴班", role: "平地立营", x: 85, y: 47, from: 1 },
    谦: { name: "宋谦", role: "部将", x: 15, y: 47, from: 1 },
    然: { name: "朱然", role: "带五千人来", x: 28, y: 88, from: 0 },
    桓: { name: "孙桓", role: "孙家子弟", x: 72, y: 88, from: 0 },
  },
  ties: [
    { pair: ["权", "逊"], label: "拜为大都督", source: "command", from: 0, text: "他把五万人交给了你。" },
    { pair: ["逊", "备"], label: "两军对垒", source: "camps", from: 0, text: "他的营寨从巫峡一直连到夷陵。" },
    { pair: ["备", "班"], label: "派来挑战", source: "wuban", from: 1, text: "他让吴班带几千人在平地立营。" },
    { pair: ["逊", "谦"], label: "归你节制", source: "command", from: 1, text: "他和朱然、潘璋、韩当等人都听你调遣。" },
    { pair: ["逊", "然"], label: "并力拒敌", source: "ranFive", from: 0, text: "他带来五千人，和你一起挡刘备。" },
    { pair: ["权", "桓"], label: "夸他似颜渊", source: "yanhui", from: 0, text: "孙权常说他是孙家的颜渊。" },
  ],
  start: [110.4, 31, 9], frames: [[111, 30.8, 8], [111.5, 30.6, 8], [111.1, 30.8, 8], [111.2, 30.8, 8.6]],
};

export const yidao: Seat = {
  side: "sun", name: "陆逊", self: "逊", title: "夷道求救", dateline: "222 年春夏 · 夷陵",
  shots: [
    { name: "求救", title: "一座被围的城" },
    { name: "诸将", title: "他是主公的族人" },
    { name: "掂量", title: "城里还能撑多久" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["刘备停在猇亭，往前就是夷陵。", "孙桓另领一支兵，去夷道迎击他的前锋。", "城外，全是蜀军。"],
    document: { id: "besieged", who: "《陆逊传》记孙桓求救" },
    text: ["这一幕，你是陆逊。孙桓被围在夷道，派人来向你求救。"],
    quotes: { title: "孙桓在夷道 · 原文", ids: ["besieged", "young"] },
  },
  steps: [
    { text: ["将领们先开了口。"], speech: "见围已困，奈何不救", voices: ["诸将"] },
    { text: ["被围的人，今年二十五岁。"], voices: ["孙桓"] },
    { text: ["朱然带来的五千人，也在你手下。要救，就得从正面抽兵。", "刘备在猇亭，正看着你怎么动。"], quotes: { title: "手里的兵 · 原文", ids: ["ranFive"] },
      note: "从哪里抽兵，史书没有写，是情境推想。", hush: "求救的人，还在帐外站着。" },
  ],
  voices: [
    {
      beat: 0, name: "诸将", stance: "赶快去救",
      text: "他们说，孙安东是主公的族人，眼看着被困住了，怎么能不救？",
      tie: "他们里面也有孙家的亲戚，本来就不大服你。",
      sources: ["kin", "proud"],
    },
    {
      beat: 1, name: "孙桓", stance: "困在城里",
      text: "蜀军人多，满山满谷。他提着刀，拼了命地打。",
      tie: "孙权夸他是孙家的颜渊。他跟着打过关羽，收编了五千人。",
      sources: ["young", "yanhui"],
    },
  ],
  doubts: {
    text: "一边是主公的族人，一边是全军的正面。",
    points: ["夷道的城，守不守得住。", "你一分兵，刘备会不会趁机压上来。", "孙桓若有闪失，你怎么向孙权交代。"],
  },
  weighing: {
    probe: {
      id: "yiling-yidao-probe", question: "下令以前，你先掂量哪一边？",
      options: [{ label: "夷道城里怎么样", probe: "city" }, { label: "正面能不能分兵", probe: "front" }],
    },
    matters: {
      city: {
        title: "夷道城里怎么样",
        points: [
          "城墙牢固，粮食也充足。",
          "孙桓得人心，将士肯替他出力。",
          "可围城的蜀军很多，他打得很苦。",
        ],
        weighs: "有粮有城，守一阵子不难。可粮食再多也有吃完的一天，他既然来求救，说明城里已经着急了。",
        note: "城牢粮足是陆逊自己的判断，蜀军众多见于《孙桓传》。还剩多少粮，史书没有写。末一句是情境推想。",
        sources: ["walls", "young"],
      },
      front: {
        title: "正面能不能分兵",
        points: [
          "你有五万人，要守住夷陵一带所有的要害。",
          "刘备有几十座营，从山里连过来。",
          "你说过，夷陵丢了，整个荆州都要担心。",
        ],
        weighs: "少几千人，正面也许还撑得住。可刘备等的正是你挪动，夷陵若有闪失，丢的就不只是一座城。",
        note: "夷陵要害的话出自陆逊写给孙权的信。写信的日子没有记明，放在这里是编排。",
        sources: ["command", "camps", "key"],
      },
    },
    forecast: {
      id: "yiling-yidao-forecast", question: "没有援兵，孙桓守得住吗？",
      options: [
        { label: "守得住", said: "孙桓守得住",
          reason: "他能打，也得人心。可你只能猜，城里的情形要他自己知道。",
          weighs: "孙桓守得住。照这样想，这座城反倒替你拖住了蜀军。可若看走了眼，赔的是主公的族人。" },
        { label: "撑不了太久", said: "孙桓撑不了太久",
          reason: "被围的城，一天比一天难。可也没有听说城墙被攻破过。",
          weighs: "孙桓撑不了太久。照这样想，要救就得趁早。可援兵一动，刘备也会跟着动。" },
      ],
    },
  },
  summons: "求救的人又催了一次。诸将等着你点兵。",
  freeze: [
    ["分兵", "孙桓能脱险，诸将也会称快。可正面少了人，刘备不会看不见。"],
    ["不救", "兵都捏在手里，等着用在要紧的地方。可他若没有守住，谁都会说是你见死不救。"],
  ],
  order: {
    id: "yiling-yidao", question: "孙桓求救，救不救？",
    options: [
      { label: "分兵去救", reason: "族人和士气都保住了。可刘备若趁机打夷陵，你拿什么去挡？" },
      { label: "暂不去救，叫他守住", reason: "全军不动，等一个更大的机会。可这个机会什么时候来，你也说不准。" },
    ],
    historical: "陆逊没有派兵。他说，等我的办法施展开，不去救，城围也会自己解开。", speaker: "《陆逊传》", source: "plan",
  },
  labels: { next: ["听诸将说", "掂量两边", "由你下令"], steps: ["困在城里的人", "你手里的兵"], weigh: "下令前，再掂量一件事" },
  files: [
    { tab: "军情", label: "夷道", from: 0, source: "besieged", text: "孙桓被围，派人求救。" },
    { tab: "军情", label: "刘备", from: 0, source: "advance", text: "沿着山岭进军，本人就在猇亭。" },
    { tab: "军情", label: "你的兵", from: 0, source: "command", text: "五万人，朱然、潘璋、韩当、徐盛、孙桓等都归你管。" },
    { tab: "军情", label: "平地上的伏兵", from: 0, source: "ambush", text: "上次诸将要打吴班，后来谷里走出了八千伏兵。" },
    { tab: "军情", label: "朱然", from: 1, source: "ranFive", text: "领五千人，和你一起挡刘备。" },
    { tab: "军情", label: "夷陵", from: 2, needs: "front", source: "key", text: "国家的门户。容易得到，也容易丢掉。" },
    { tab: "军需", label: "夷道的城和粮", from: 2, needs: "city", source: "walls", grade: "足", text: "你判断城牢粮足。" },
    { tab: "军需", label: "你的粮草", from: 0, grade: "未详", text: "大军还有多少粮，史书没有写。" },
    { tab: "文书", label: "孙桓的求救", from: 0, source: "besieged", text: "信里写了什么，没有留下来。" },
  ],
  people: {
    逊: { name: "陆逊", role: "你", x: 50, y: 47, from: 0 },
    桓: { name: "孙桓", role: "困在夷道", x: 85, y: 47, from: 0 },
    权: { name: "孙权", role: "在武昌", x: 50, y: 9, from: 0 },
    备: { name: "刘备", role: "在猇亭", x: 85, y: 88, from: 0 },
    然: { name: "朱然", role: "偏师五千", x: 15, y: 47, from: 1 },
    将: { name: "诸将", role: "要去救人", x: 28, y: 88, from: 1 },
  },
  ties: [
    { pair: ["权", "桓"], label: "同族", source: "kin", from: 0, text: "诸将说，他是主公的族人。" },
    { pair: ["权", "逊"], label: "拜为大都督", source: "command", from: 0, text: "五万人的生死，都在你一句话上。" },
    { pair: ["桓", "逊"], label: "向你求救", source: "besieged", from: 0, text: "他归你节制，如今困在城里。" },
    { pair: ["备", "桓"], label: "围住他", source: "besieged", from: 0, text: "孙桓迎击他的前锋，反被围住。" },
    { pair: ["逊", "将"], label: "不大服你", source: "proud", from: 1, text: "他们各自仗着资历，不肯听从。" },
    { pair: ["逊", "然"], label: "并力拒敌", source: "ranFive", from: 1, text: "他带来五千人。" },
  ],
  start: [111.3, 30.7, 8], frames: [[111.6, 30.4, 8], [111.7, 30.6, 8], [111.2, 30.6, 8], [111.4, 30.5, 8.6]],
};

export const fangong: Seat = {
  side: "sun", name: "陆逊", self: "逊", title: "该动手了吗", dateline: "222 年夏 · 夷陵",
  shots: [
    { name: "上书", title: "半年没有打一场大仗" },
    { name: "试探", title: "先打一座营" },
    { name: "掂量", title: "败了一阵以后" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["从正月到夏天，两军一直僵持着。", "山里越来越热，蜀军的营寨还是老样子。", "有一天，你提笔给孙权写了一封信。"],
    document: { id: "ashore", who: "陆逊写给孙权" },
    text: ["这一幕，你是陆逊。你原先担心刘备水陆一起来。现在他离开船，上了岸，处处扎营。", "你告诉孙权，照他这样摆，不会再有别的变化了。"],
    quotes: { title: "写给孙权的信 · 原文", ids: ["key", "ashore"] },
  },
  steps: [
    { text: ["你说要反攻，诸将又不赞成了。"], speech: "击之必无利矣", voices: ["诸将"] },
    { text: ["你先派兵攻一座营，没有打下来。"], quotes: { title: "先攻一营 · 原文", ids: ["test"] } },
    { text: ["将领们说，这是白白送掉士兵的性命。"], speech: "空杀兵耳", hush: "半年前他们嫌你不敢打。现在，他们嫌你不该打。" },
  ],
  voices: [
    {
      beat: 0, name: "诸将", stance: "已经太晚了",
      text: "他们说，要打刘备，当初就该打。现在让他深入五六百里，相持了七八个月，要害处处都守牢了，再打一定没有好处。",
      tie: "当初要打的是他们，现在劝你不要打的，也是他们。",
      sources: ["early"],
      note: "陆逊进攻以前就听到了这番话。七八个月是诸将的说法，《吴主传》从正月算起。",
    },
  ],
  doubts: {
    text: "试探的一仗已经败了。",
    points: ["蜀军是真的疲惫，还是只看着疲惫。", "几十座营，从哪里下手。", "再败一次，诸将还听不听你的。"],
  },
  weighing: {
    probe: {
      id: "yiling-fangong-probe", question: "下令以前，你先掂量哪一件？",
      options: [{ label: "刘备的营寨", probe: "camps" }, { label: "刘备的兵", probe: "men" }],
    },
    matters: {
      camps: {
        title: "刘备的营寨",
        points: [
          "他离开了船，处处扎营，几十座沿着山连过去。",
          "占着高处，守着险要，强攻很难打下来。",
          "刚才那座营，你就没有攻破。",
        ],
        weighs: "营寨拉得很长，兵一定分散，只要破开一处，别处就会动摇。可每一座都占着险要，头一处怎么破，正是难处。",
        note: "营寨的情形见于《陆逊传》和《吴书》。兵力分散是由营寨的长度推出来的，属于情境推想。",
        sources: ["ashore", "steep", "test"],
      },
      men: {
        title: "刘备的兵",
        points: [
          "你说过，他是个狡猾的老手，刚来的时候想得周到，碰不得。",
          "现在他停得太久，占不到便宜，士兵疲惫，也想不出新办法了。",
          "诸将却说，要害都已经守牢。",
        ],
        weighs: "人累了，心也散了，再等下去他可能就走了。可疲惫只是你的判断，刚才那座营里的蜀兵，还是把你打了回来。",
        note: "兵疲意沮是陆逊自己的话，蜀汉一方没有记载。末两句是情境推想。",
        sources: ["sly", "early", "test"],
      },
    },
    forecast: {
      id: "yiling-fangong-forecast", question: "全军压上去，最难的会是什么？",
      options: [
        { label: "营寨攻不下来", said: "营寨攻不下来",
          reason: "一座营都没打下来，何况几十座。可打不下来，也许只是因为办法不对。",
          weighs: "最难的是攻破营寨。照这样想，没有新办法就不能动。可办法若有了，剩下的就只是快慢。" },
        { label: "攻下来也留不住他", said: "攻下营寨，也留不住刘备",
          reason: "他熟悉山路，见势不好就会走。可退路只有几条，也不是堵不住。",
          weighs: "最难的是留住刘备。照这样想，动手以前就得有人绕到他背后。可绕过去的人若太少，自己先要被吃掉。" },
      ],
    },
  },
  summons: "败下来的兵刚刚回营。你把诸将都叫到了帐前。",
  freeze: [
    ["反攻", "刘备在一个地方停得太久了。可你刚败了一阵，再败，军心就散了。"],
    ["再等", "他越来越疲惫，等下去未必吃亏。可他若想通了，换个打法，机会也就没了。"],
  ],
  order: {
    id: "yiling-fangong", question: "打输了一座营，还要不要全军反攻？",
    options: [
      { label: "全军反攻", reason: "趁他疲惫，一起动手。可几十座营，非得同时打不可，一处失手就会牵动全局。" },
      { label: "收兵，再等等", reason: "先弄清楚输在哪里。可等得太久，北面的曹丕也不会一直看着。" },
    ],
    historical: "陆逊说，我已经知道怎么打破他了。接着就下令全军反攻。", speaker: "《陆逊传》", source: "method",
  },
  labels: { next: ["试探一下", "掂量胜算", "由你下令"], steps: ["先攻一座营", "诸将说什么"], weigh: "下令前，再掂量一件事" },
  files: [
    { tab: "军情", label: "刘备", from: 0, source: "ashore", text: "舍船上岸，处处扎营。" },
    { tab: "军情", label: "试攻", from: 2, source: "test", text: "先攻了一座营，没有得手。" },
    { tab: "军情", label: "蜀军营寨", from: 2, needs: "camps", source: "steep", text: "占着高处和险要，很难强攻。" },
    { tab: "军情", label: "蜀军士气", from: 2, needs: "men", source: "sly", text: "你判断他们已经疲惫，没有新办法了。" },
    { tab: "军需", label: "蜀军粮草", from: 0, grade: "未详", text: "几十座营的粮从哪里来，能吃多久，都没有记载。" },
    { tab: "军需", label: "你的兵", from: 0, source: "command", text: "五万人。这半年没有打过大仗。" },
    { tab: "文书", label: "给孙权的信", from: 0, source: "key", text: "你说，夷陵丢了，整个荆州都要担心。" },
  ],
  people: {
    逊: { name: "陆逊", role: "你", x: 50, y: 47, from: 0 },
    权: { name: "孙权", role: "收信的人", x: 50, y: 9, from: 0 },
    备: { name: "刘备", role: "在山上扎营", x: 85, y: 47, from: 0 },
    将: { name: "诸将", role: "不赞成反攻", x: 15, y: 47, from: 1 },
    然: { name: "朱然", role: "偏师五千", x: 28, y: 88, from: 0 },
    桓: { name: "孙桓", role: "还困在夷道", x: 72, y: 88, from: 0 },
  },
  ties: [
    { pair: ["逊", "权"], label: "写信说明", source: "ashore", from: 0, text: "你告诉他，刘备不会再有别的变化。" },
    { pair: ["逊", "备"], label: "对峙半年", source: "ashore", from: 0, text: "你在信里说，他不会再有别的变化了。" },
    { pair: ["逊", "将"], label: "两次相左", source: "early", from: 1, text: "先前他们要打，你不许。现在你要打，他们说晚了。" },
    { pair: ["逊", "然"], label: "并力拒敌", source: "ranFive", from: 0, text: "他领着五千人。" },
    { pair: ["备", "桓"], label: "围困", source: "besieged", from: 0, text: "孙桓还在夷道城里。" },
  ],
  start: [111.4, 30.8, 8], frames: [[111.1, 30.7, 8], [111.3, 30.6, 8], [110.9, 30.7, 8.6], [111, 30.7, 8]],
};

export const huibing: Seat = {
  side: "sun", name: "孙权", self: "权", title: "追还是不追", dateline: "222 年秋 · 武昌",
  shots: [
    { name: "捷报", title: "刘备退到了白帝" },
    { name: "争论", title: "将领们又吵起来了" },
    { name: "掂量", title: "两头都放心不下" },
    { name: "下令", title: "由你下令" },
  ],
  opening: {
    lines: ["火烧起来以后，刘备连夜往西逃。", "他逃进白帝城，船只、器械和军资几乎丢光了。", "北面的曹丕，也写来了回信。"],
    document: { id: "reply", who: "曹丕的回信" },
    text: ["这一幕，你是孙权。曹丕劝你一鼓作气，把刘备彻底打垮。", "他还想要你的儿子去做人质。你一直推辞。"],
    quotes: { title: "曹丕要什么 · 原文", ids: ["reply", "hostage"], note: "这封回信见于裴注引《魏书》，《吴主传》正文没有记。" },
  },
  steps: [
    { text: ["前线的将军争着上表。"], voices: ["徐盛、潘璋、宋谦"] },
    { text: ["你拿这件事去问陆逊。"], voices: ["陆逊、朱然、骆统"] },
    { text: ["追，还是收兵？"], hush: "两边的人，都刚刚替你打赢了这一仗。" },
  ],
  voices: [
    {
      beat: 0, name: "徐盛、潘璋、宋谦", stance: "一定抓得住刘备",
      text: "他们各自上表，争着说刘备一定能抓到，请求接着打。",
      tie: "徐盛拿下了好几座营，潘璋的部下斩了冯习。",
      sources: ["urge", "xusheng", "fengxi"],
    },
    {
      beat: 1, name: "陆逊、朱然、骆统", stance: "马上回师",
      text: "他们说，曹丕正在大规模集结兵马，嘴上说帮你打刘备，心里另有打算。请你马上决定回师。",
      tie: "陆逊是这一仗的主帅，朱然截断过蜀军的后路。",
      sources: ["against", "behind"],
    },
  ],
  doubts: {
    text: "刘备就在白帝，曹丕就在北面。",
    points: ["白帝城一时打不打得下来。", "曹丕的兵，究竟要往哪里去。", "放刘备回去，他会不会再来。"],
  },
  weighing: {
    probe: {
      id: "yiling-huibing-probe", question: "下令以前，你先弄清哪一头？",
      options: [{ label: "白帝打不打得下来", probe: "baidi" }, { label: "曹丕的兵往哪里去", probe: "wei" }],
    },
    matters: {
      baidi: {
        title: "白帝打不打得下来",
        points: [
          "刘备收拢了散兵，丢下船，走山路回到白帝。",
          "李异、刘阿已经追了过去，驻在南山。",
          "他是逃回去的，器械和军资差不多都丢了。",
        ],
        weighs: "他正是最弱的时候，过了这一阵，就没有这样的机会了。可白帝在峡口里面，你的兵要逆水进山，刘备也还能从蜀地调人。",
        note: "前三条见于《先主传》和《陆逊传》。逆水进山的难处是情境推想。",
        sources: ["gathered", "followed", "night"],
      },
      wei: {
        title: "曹丕的兵往哪里去",
        points: [
          "曹丕说要帮你打刘备，正在集结大军。",
          "他派人来结盟，又要你送儿子去，你没有答应。",
          "他要是翻脸，江边几百里都要有人守。",
        ],
        weighs: "你推掉了人质，他心里明白你不是真心称臣。可兵还没有动，他也许只是做做样子，逼你低头。",
        note: "集结兵马是陆逊等人的判断，人质的事见于《吴主传》。末两句是情境推想。",
        sources: ["against", "hostage"],
      },
    },
    forecast: {
      id: "yiling-huibing-forecast", question: "你若收兵，刘备会怎么做？",
      options: [
        { label: "养好伤，再打回来", said: "刘备养好伤，会再打回来",
          reason: "他为关羽来过一次，就能来第二次。可这一败伤得太重，几年里未必缓得过来。",
          weighs: "刘备养好伤，会再打回来。照这样想，现在不追，将来还要再打一次。可现在追，北面又空了。" },
        { label: "放下这口气，讲和", said: "刘备会放下这口气，和你讲和",
          reason: "两家都怕曹丕，讲和对谁都好。可他去年才把你的使者赶了回去。",
          weighs: "刘备会和你讲和。照这样想，收兵就是给他一个台阶。可你若看走了眼，西面还得留人守着。" },
      ],
    },
  },
  summons: "两份表章都摆在你面前。",
  freeze: [
    ["接着打", "刘备只剩一座城，现在不打，以后更难。可你的兵都在西面，曹丕看得一清二楚。"],
    ["收兵", "先守住江边。可刘备就在眼前，将军们说，再加一把劲就能抓住他。"],
  ],
  order: {
    id: "yiling-huibing", question: "刘备退到白帝，还要不要追？",
    options: [
      { label: "继续攻打白帝", reason: "抓住刘备，西面从此安稳。可万一曹丕动手，来回要走上千里。" },
      { label: "收兵，防备北面", reason: "江边才是根本。可放走一个恨你的人，往后夜里也睡不踏实。" },
    ],
    historical: "孙权听了陆逊等人的话，收兵回防。", speaker: "《陆逊传》", source: "against",
  },
  labels: { next: ["听将军们争论", "掂量两头", "由你下令"], steps: ["问问陆逊", "两边都说完了"], weigh: "下令前，再弄清一件事" },
  files: [
    { tab: "军情", label: "刘备", from: 0, source: "night", text: "连夜逃进白帝城。" },
    { tab: "军情", label: "李异、刘阿", from: 1, source: "followed", text: "跟着追过去，驻在南山。" },
    { tab: "军情", label: "冯习", from: 1, source: "fengxi", text: "潘璋的部下斩了他。" },
    { tab: "军情", label: "曹丕的兵", from: 2, needs: "wei", source: "against", text: "正在集结。陆逊等人断定他另有打算。" },
    { tab: "军需", label: "蜀军军资", from: 0, source: "night", grade: "将尽", text: "船只、器械、水军和步兵的军资，差不多都丢了。" },
    { tab: "军需", label: "白帝的粮", from: 2, needs: "baidi", grade: "未详", text: "城里还能撑多久，没有记载。" },
    { tab: "文书", label: "曹丕的回信", from: 0, source: "reply", text: "他要你一定把刘备彻底打垮。" },
    { tab: "文书", label: "人质", from: 0, source: "hostage", text: "他要你送儿子去。你推辞了。" },
  ],
  people: {
    权: { name: "孙权", role: "你", x: 50, y: 47, from: 0 },
    丕: { name: "曹丕", role: "你名义上的君主", x: 50, y: 9, from: 0 },
    备: { name: "刘备", role: "在白帝", x: 15, y: 9, from: 0 },
    逊: { name: "陆逊", role: "主帅", x: 85, y: 47, from: 1 },
    然: { name: "朱然", role: "劝你回师", x: 85, y: 88, from: 1 },
    盛: { name: "徐盛", role: "请你追击", x: 15, y: 47, from: 1 },
    璋: { name: "潘璋", role: "请你追击", x: 28, y: 88, from: 1 },
  },
  ties: [
    { pair: ["权", "丕"], label: "称臣不真心", source: "hostage", from: 0, text: "他要人质，你不肯给。" },
    { pair: ["备", "权"], label: "拒绝过求和", source: "refused", from: 0, text: "去年你派人求和，他在盛怒中没有答应。" },
    { pair: ["权", "逊"], label: "拿主意时问他", source: "against", from: 1, text: "他劝你马上回师。" },
    { pair: ["逊", "然"], label: "意见一致", source: "against", from: 1, text: "两人都认为曹丕另有打算。" },
    { pair: ["权", "盛"], label: "为你流过泪", source: "tears", from: 1, text: "去年你要受封，他当众哭了。" },
    { pair: ["盛", "璋"], label: "争着上表", source: "urge", from: 1, text: "都说刘备一定抓得到。" },
  ],
  start: [109.8, 31.2, 9], frames: [[111, 31.2, 10], [111.4, 31, 9], [112.6, 32, 12], [112.4, 31.8, 13]],
};
