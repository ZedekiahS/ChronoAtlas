import type { Card, Figure, Tab, Tie } from "./council.ts";
import type { GuanduSide } from "./liuBeiItinerary.ts";
import type { FilmSource } from "./guanduFilmSources.ts";
import type { GuanduAnswers } from "./guandu.ts";
import type { Question } from "./battleProgress.ts";
import { entriesHeard, foreseen, probed, type Answers, type Matter as Finding, type NeedingEntry, type Weighing } from "./weighing.ts";

// 官渡前三幕，五席各四个镜头。Acts one and three seat both commanders in turn:
// the second one's dispatch already tells what the first one did, so the first orders first.
export type Film = "march" | "rear" | "relief" | "crossing" | "slope";
type Seat = Exclude<GuanduSide, "liu">;
type Camera = [number, number, number];
export type FilmPlan = {
  index: number; side: Seat; self: Person; dateline: string;
  shots: { name: string; title: string }[];
  /** The last beat of each shot. */
  beats: [number, number, number, number];
  start: Camera; frames: [Camera, Camera, Camera, Camera];
  /** Why this seat should wait for the other one's order. */
  after?: string;
};
export const REVEALED = 4;

export const films: Record<Film, FilmPlan> = {
  march: {
    index: 0, side: "cao", self: "操", dateline: "200 年正月 · 官渡",
    shots: [
      { name: "来报", title: "刘备在徐州举兵" },
      { name: "众议", title: "袁绍也要来了" },
      { name: "掂量", title: "两边都是敌人" },
      { name: "下令", title: "由你下令" },
    ],
    beats: [0, 2, 1, 0], start: [115, 34.7, 8],
    frames: [[116.6, 34.7, 8], [115.8, 35.2, 10.6], [115.8, 35.2, 10.6], [115.8, 35.2, 10.6]],
  },
  rear: {
    index: 0, side: "yuan", self: "绍", dateline: "200 年正月 · 河北",
    shots: [
      { name: "急报", title: "曹操往东去了" },
      { name: "旧议", title: "快打，还是慢打" },
      { name: "掂量", title: "孩子还病着" },
      { name: "下令", title: "由你下令" },
    ],
    beats: [0, 2, 1, 0], start: [116.6, 34.7, 8],
    frames: [[114.9, 35.2, 8.6], [114.7, 35.5, 8.6], [115.6, 35.2, 10.2], [115.4, 35.2, 10.2]],
    after: "袁绍收到的军报，会说出曹操去了哪里。想先自己判断，就从曹操的位子开始。",
  },
  relief: {
    index: 1, side: "cao", self: "操", dateline: "200 年四月 · 官渡",
    shots: [
      { name: "告急", title: "白马被围两个月" },
      { name: "问计", title: "兵少，怎么救" },
      { name: "掂量", title: "一个假动作" },
      { name: "下令", title: "由你下令" },
    ],
    beats: [0, 2, 1, 0], start: [114.2, 34.8, 8],
    frames: [[114.5, 35.5, 8], [114.35, 35.26, 8], [114.35, 35.3, 8], [114.35, 35.26, 8]],
  },
  crossing: {
    index: 2, side: "yuan", self: "绍", dateline: "200 年四月 · 黄河北岸",
    shots: [
      { name: "败报", title: "颜良死了" },
      { name: "渡口", title: "沮授又来劝你" },
      { name: "掂量", title: "河在前面，也会在背后" },
      { name: "下令", title: "由你下令" },
    ],
    beats: [0, 2, 1, 0], start: [114.7, 35.7, 8],
    frames: [[114.5, 35.5, 8], [114.35, 35.4, 8], [114.35, 35.3, 8], [114.35, 35.26, 8]],
  },
  slope: {
    index: 2, side: "cao", self: "操", dateline: "200 年四月 · 延津南",
    shots: [
      { name: "南阪", title: "骑兵越来越多" },
      { name: "众议", title: "诸将想回营" },
      { name: "掂量", title: "路上的车队" },
      { name: "下令", title: "由你下令" },
    ],
    beats: [0, 1, 1, 0], start: [114.6, 35.5, 8],
    frames: [[114.3, 35.2, 8], [114.3, 35.2, 8], [114.35, 35.2, 8], [114.35, 35.26, 8]],
    after: "曹操一登上高处，就看得见袁军过没过河。想先自己判断，就从袁绍的位子开始。",
  },
};
export const filmIds = Object.keys(films) as Film[];
export function filmAt(index: number, side: GuanduSide) {
  return filmIds.find(id => films[id].index === index && films[id].side === side) ?? null;
}

export const voices: Record<Film, Card<FilmSource>[]> = {
  march: [
    {
      beat: 0, name: "诸将", stance: "袁绍才是大敌",
      text: "他们说，同你争天下的人是袁绍。他正要打过来，你却丢下他往东走。他要是从背后来攻，怎么办？",
      tie: "《武帝纪》写的是「诸将皆曰」，没有记下姓名。",
      sources: ["generals", "stranded"],
    },
    {
      beat: 1, name: "郭嘉", stance: "先打刘备，动作要快",
      text: "他说，袁绍迟缓多疑，就算来也快不了。刘备刚刚起兵，众人还没有真心归附，马上去打，一定能赢。",
      tie: "他早年见过袁绍，觉得跟着他成不了大事，就离开了。",
      sources: ["guojia", "leftYuan"],
      note: "这番话见于裴注引《傅子》。裴松之认为，《武帝纪》把主意归给曹操自己，两处说法不同。",
    },
    {
      beat: 2, name: "程昱、郭嘉", stance: "早就说过放不得",
      text: "你派刘备去徐州截击袁术时，他们赶来说，不能放他走。你后悔了，派人去追，没有追上。",
      tie: "这是去年的事。",
      sources: ["released"],
    },
  ],
  rear: [
    {
      beat: 0, name: "审配、郭图", stance: "趁兵强，早点打",
      text: "他们说，你有河北的强兵，打曹操就像翻一翻手掌。现在不取，以后就难了。",
      tie: "这是商议南下时说的话，那时曹操还没有东去。",
      sources: ["earlyAttack"],
    },
    {
      beat: 1, name: "沮授、田丰", stance: "先休养，慢慢逼他",
      text: "他们说，连年出兵，百姓疲惫，仓里没有存粮。不如先驻进黎阳，造船修械，派骑兵轮番去骚扰。三年之内，大局可定。",
      tie: "这也是商议南下时说的话。",
      sources: ["weary", "patient"],
    },
    {
      beat: 2, name: "田丰", stance: "这一次，要快",
      text: "从前劝你慢慢来的人，现在催你马上出兵。他说，曹操和刘备一旦打起来，不会很快分出胜负。这时去攻他的后方，一去就能成功。",
      tie: "他是你的别驾。逢纪忌惮他刚直，几次在你面前说他的坏话。",
      sources: ["strike", "disliked"],
    },
  ],
  relief: [
    {
      beat: 0, name: "荀攸", stance: "先去延津，再折回来",
      text: "他说，你兵少，硬拼不是对手，要先让袁军分兵。你到延津装作要渡河，去抄袁绍的后路，他一定会向西来应付。这时再带轻兵突袭白马，颜良就能擒住。",
      tie: "两年前围攻下邳，他和郭嘉献计，引水灌城，捉住了吕布。",
      sources: ["few", "baima", "flood"],
    },
    {
      beat: 1, name: "程昱", stance: "兵少，也能让他不来",
      text: "他只有七百人守鄄城，你要给他添兵，他不肯。他说，袁绍见他兵少，不屑来攻。兵一多，反倒非攻不可。",
      tie: "他说这话时，袁绍正在黎阳，准备南渡。",
      sources: ["chengyu"],
    },
    {
      beat: 2, name: "直赴白马", stance: "少走一段路",
      text: "也可以不绕路，直接去白马。早到一天，城里就少熬一天。",
      tie: "史书没有记下谁这样主张。",
      sources: ["besieged"],
      note: "这个选项是供比较的情境推想。",
    },
  ],
  crossing: [
    {
      beat: 0, name: "沮授", stance: "大军留在延津",
      text: "他说，胜负难料，要多想一步。大军先留在延津，分一支兵去官渡。打赢了，再回来接大军也不晚。万一失利，全军都过了河，就回不来了。",
      tie: "你派颜良去白马时，他说过颜良不能独当一面。你没有听。",
      sources: ["cross", "narrow"],
    },
    {
      beat: 1, name: "郭图等人", stance: "沮授只求稳妥",
      text: "他们早先就说，沮授的办法只图稳当，不懂得看准时机变通。他们还说，沮授统领内外，威势太重，往后怎么制得住？",
      tie: "你听了起疑，把沮授统领的军队分成三份，郭图和淳于琼各领一份。",
      sources: ["cautious", "slandered", "threefold"],
      note: "这些话是商议南下时说的。这一次渡河，郭图有没有开口，没有记载。",
    },
    {
      beat: 2, name: "刘备", stance: "已经归到你帐下",
      text: "他在徐州打了败仗来投奔你，你们父子待他很敬重。走散的部下，也慢慢聚了回来。",
      tie: "阵前斩了颜良的关羽，正是他的旧部。",
      sources: ["welcomed", "gather", "yanliang"],
      note: "你有没有为这件事责问刘备，《三国志》没有写。",
    },
  ],
  slope: [
    {
      beat: 0, name: "诸将", stance: "退回营垒",
      text: "敌人的骑兵太多，不如回去守住营垒。",
      tie: "《武帝纪》和《荀攸传》都写了，没有记下姓名。",
      sources: ["fallback", "met"],
    },
    {
      beat: 1, name: "荀攸", stance: "留在这里，车队就是饵",
      text: "他说，这正是用来引诱敌人的，怎么能走？",
      tie: "刚才去白马的那条计，也是他出的。",
      sources: ["bait"],
    },
  ],
};

export type Matter = "tardy" | "roots" | "hold" | "camp" | "yanjin" | "guanyu" | "jushou" | "convoy" | "order" | "horse";
type Pair = Omit<Weighing<Matter, FilmSource>, "matters"> & { matters: Partial<Record<Matter, Finding<FilmSource>>> };
export const weighings: Record<Film, Pair> = {
  march: {
    probe: {
      id: "guandu-march-probe", question: "下令以前，你先查问哪一件？",
      options: [
        { label: "延津那边，挡得住袁绍吗", probe: "hold" },
        { label: "刘备在徐州，站稳了没有", probe: "roots" },
      ],
    },
    matters: {
      hold: {
        title: "延津那边，挡得住袁绍吗",
        points: [
          "于禁请求打先锋，你拨给他两千步兵，让他守延津。",
          "官渡也留着兵。",
          "袁绍有四个州，兵有十几万。",
        ],
        weighs: "延津有人守，袁绍来了也得先打一仗，你能争到几天。可两千人对十几万，要是你在东边耽搁久了，他们撑不住。",
        note: "这几件事见于《于禁传》和《武帝纪》。由你来查问，是编排。",
        sources: ["guard", "host"],
      },
      roots: {
        title: "刘备在徐州，站稳了没有",
        points: [
          "东海的昌霸反了，许多郡县跟着投向刘备，他手下已有几万人。",
          "他派孙乾去联络袁绍。",
          "你派刘岱和王忠去打他，没有打赢。",
        ],
        weighs: "几个月工夫，他就有了几万人，还搭上了袁绍，越往后越难对付。可正因为人多，你这一去也未必能很快打完。",
        note: "这几件事见于《先主传》和《武帝纪》。由你来查问，是编排。",
        sources: ["join", "revolt"],
      },
    },
    forecast: {
      id: "guandu-march-forecast", question: "你若往东去，袁绍会马上打过来吗？",
      options: [
        { label: "会，他等的就是这个机会", said: "袁绍会趁你东去马上打过来",
          reason: "他手下不缺有眼光的人，总会有人劝他出兵。可劝的人多，他听不听又是另一回事。",
          weighs: "袁绍会马上来。照这样想，丢下官渡太冒险。可刘备若和他前后夹攻，你守在这里，处境也只会更难。" },
        { label: "不会，他拿主意太慢", said: "袁绍拿不定主意，不会马上打过来",
          reason: "荀彧也对你说过，袁绍迟疑寡断，常常错过时机。可他这一次兵力占尽上风，也许不用多想。",
          weighs: "袁绍一时不会来。照这样想，趁这段时间打掉刘备，回头还来得及。可你押上的，是你对他性子的判断。" },
      ],
    },
  },
  rear: {
    probe: {
      id: "guandu-rear-probe", question: "下令以前，你先查问哪一件？",
      options: [
        { label: "曹操留下了多少防备", probe: "camp" },
        { label: "自己的兵马，能不能马上动", probe: "tardy" },
      ],
    },
    matters: {
      camp: {
        title: "曹操留下了多少防备",
        points: [
          "他把一些将领留在官渡，自己带精兵走了。",
          "于禁带两千步兵守着延津。",
        ],
        weighs: "精兵跟着他往东去，后方比平时空虚。可延津和官渡都有人守，过了河也还得打。守的人拖住你几天，他也许就回来了。",
        note: "这两件事见于《魏书》和《于禁传》。你当时知道多少，史书没有写。由你来查问，是编排。",
        sources: ["camped", "guard"],
      },
      tardy: {
        title: "自己的兵马，能不能马上动",
        points: [
          "你挑出了十万精兵、一万匹战马，准备去打许都。",
          "沮授和田丰说过，连年出兵，百姓疲惫，仓里没有存粮。",
        ],
        weighs: "人马已经选好，要动就能动。可粮草要是跟不上，大军过了河，拖不了多久。",
        note: "十万是《袁绍传》的数字，《世语》说步兵五万、骑兵八千。把兵数和存粮放在一起想，是编排。",
        sources: ["select", "numbers", "weary"],
      },
    },
    forecast: {
      id: "guandu-rear-forecast", question: "依你看，刘备拖得住曹操吗？",
      options: [
        { label: "拖得住，他有几万人", said: "刘备拖得住曹操",
          reason: "徐州有几万人跟着他，曹操先前派去的人也没能打赢。可这一回，曹操是自己去的。",
          weighs: "刘备拖得住。照这样想，你有时间从容出兵。可既然有时间，你也会觉得，再等几天也不迟。" },
        { label: "拖不住，他败过太多次", said: "刘备拖不住曹操",
          reason: "他和吕布交手就败过，丢了地盘去投奔曹操。可他这次人多，徐州也不是一两天能走完的。",
          weighs: "刘备拖不住。照这样想，要动手就在今天。可大军才走到半路，曹操也许已经回头了。" },
      ],
    },
  },
  relief: {
    probe: {
      id: "guandu-relief-probe", question: "下令以前，你先查问哪一件？",
      options: [
        { label: "延津那一头，像不像真要渡河", probe: "yanjin" },
        { label: "关羽肯不肯替你出力", probe: "guanyu" },
      ],
    },
    matters: {
      yanjin: {
        title: "延津那一头，像不像真要渡河",
        points: [
          "于禁带两千步兵，一直守着延津。",
          "你东征刘备时，袁绍来攻过他，没有攻下。",
          "从延津过河，就能绕到袁绍的背后。",
        ],
        weighs: "延津本来就有你的兵，你再赶过去，像是真要渡河。可袁绍在那里碰过壁，也许会想，你只是来加固防守。",
        note: "于禁守延津见于《于禁传》。拿它来推测袁绍怎么想，是情境推想。",
        sources: ["guard", "held", "baima"],
      },
      guanyu: {
        title: "关羽肯不肯替你出力",
        points: [
          "你在徐州擒住关羽，拜他为偏将军，待他很厚。",
          "你让张辽去探他的口气。他说，受过刘备的厚恩，终究不会留下，但一定要先立功报答你再走。",
        ],
        weighs: "他急着立功报答你，打硬仗正用得着。可刘备就在袁绍军中，两边阵前相见，他会怎样做，你心里没有底。",
        note: "这段问答见于《关羽传》，没有写明日期。放在救白马以前由你想起，是编排。",
        sources: ["received", "zhangliao", "repay"],
      },
    },
    forecast: {
      id: "guandu-relief-forecast", question: "你在延津摆出渡河的样子，袁绍会怎么办？",
      options: [
        { label: "分兵往西，来挡你", said: "袁绍会分兵往西去挡",
          reason: "谁都怕背后被人抄了。他兵又多，分得出来。可他只要派一小支兵盯着你，白马那边就还是老样子。",
          weighs: "袁绍会分兵。照这样想，绕一段路是值得的。可你自己也要两头跑，路上慢了，颜良就会得到消息。" },
        { label: "不理会，继续围白马", said: "袁绍不会理会，继续围住白马",
          reason: "他也许看得出你兵少，不敢真的渡河。可万一看错了，他的后路就断了，他敢赌吗？",
          weighs: "袁绍不会上当。照这样想，去延津只是白走一趟。可直接去白马，你就要用少数人，正面去碰围城的军队。" },
      ],
    },
  },
  crossing: {
    probe: {
      id: "guandu-crossing-probe", question: "下令以前，你先查问哪一件？",
      options: [
        { label: "沮授的话，该不该信", probe: "jushou" },
        { label: "对岸的曹军走得多快", probe: "convoy" },
      ],
    },
    matters: {
      jushou: {
        title: "沮授的话，该不该信",
        points: [
          "他说颜良不能独当一面，颜良果然战死。",
          "他早先劝你别急着南下，要用三年慢慢拖垮曹操。",
          "郭图他们说，他威势太重，你已经分走了他的兵。",
        ],
        weighs: "他刚刚说中了一次。可他从一开始就不赞成这一仗，事事都劝你慢，你分不清哪一句是看准了，哪一句只是谨慎。",
        note: "几件事都见于《袁绍传》和裴注。史书没有写你拒绝他的理由。由你来回想，是编排。",
        sources: ["narrow", "patient", "slandered"],
      },
      convoy: {
        title: "对岸的曹军走得多快",
        points: [
          "曹操带着白马的百姓，沿黄河往西走。",
          "他赶去救白马时，走得很急。",
        ],
        weighs: "带着百姓走不快，现在过河，还追得上。可曹军刚打了胜仗，士气正高，你追得越急，队伍拉得越长。",
        note: "行军的方向见于《武帝纪》。你当时探到了什么，没有记载。快慢和士气是情境推想。",
        sources: ["west", "turn"],
      },
    },
    forecast: {
      id: "guandu-crossing-forecast", question: "依你看，曹军见到追兵，会怎么办？",
      options: [
        { label: "丢下百姓，赶回官渡", said: "曹军会丢下百姓赶回官渡",
          reason: "他兵少，不会愿意在河边和大军硬拼。可他刚斩了颜良，也许正想再打一仗。",
          weighs: "曹军会跑。照这样想，追得快，缴获就多。可为了追一支急着逃跑的队伍，值不值得把主力都带过河？" },
        { label: "停下来，回头打一仗", said: "曹军会停下来回头打一仗",
          reason: "带着百姓走不脱，不如挑一个地方迎战。可他能用的人不多，未必敢等你的主力到齐。",
          weighs: "曹军会停下来打。照这样想，过河的人要多，才不会吃亏。可真要在对岸决战，河就在你的背后。" },
      ],
    },
  },
  slope: {
    probe: {
      id: "guandu-slope-probe", question: "下令以前，你先想哪一件？",
      options: [
        { label: "追兵听不听号令", probe: "order" },
        { label: "手里还有多少骑兵", probe: "horse" },
      ],
    },
    matters: {
      order: {
        title: "追兵听不听号令",
        points: [
          "去年你对诸将说过，袁绍兵多，却分派不清，将领骄横，号令也不统一。",
          "瞭望的人说，先看见的是骑兵，步兵还在后面。",
        ],
        weighs: "号令不齐的军队，见了财物容易乱。可这是你去年对袁绍的判断，眼前这一支带兵的是谁，你还不清楚。",
        note: "这番话见于《武帝纪》建安四年。拿它来估量眼前的追兵，是编排。",
        sources: ["disorder", "lookout"],
      },
      horse: {
        title: "手里还有多少骑兵",
        points: [
          "你的骑兵不到六百。",
          "瞭望的人先报五六百骑，不久又说更多，后面的步兵多得数不清。",
        ],
        weighs: "人这么少，正面打不过，要打就得等对方先乱。可他们若不乱，你连退回营垒都来不及。",
        note: "不到六百骑是《武帝纪》写到出击时给的数字。由你先清点，是编排。",
        sources: ["sixhundred", "lookout"],
      },
    },
    forecast: {
      id: "guandu-slope-forecast", question: "追来的骑兵看见路上的车队，会怎么办？",
      options: [
        { label: "散开去抢", said: "追兵会散开去抢车队",
          reason: "满路的辎重没有几个人守着，谁见了都会动心。可带兵的人若压得住，他们就不会散。",
          weighs: "追兵会去抢车队。照这样想，等他们散开就能打。可车队也是你的家当，还有百姓跟在路上。" },
        { label: "先来攻你的营", said: "追兵会先来攻营",
          reason: "打垮了你，车队自然归他们。可他们未必看得清你在哪里，有多少人。",
          weighs: "追兵会先来攻营。照这样想，早点关上营门才稳当。可营门一关，路上的车队和百姓就没有人管了。" },
      ],
    },
  },
};
// Each seat has only the two matters its own probe names, and the shared parts look up no others.
export const weighingOf = (film: Film) => weighings[film] as Weighing<Matter, FilmSource>;
/** What the reader is asked beside the orders of the first three acts. */
export const questions: Question[] = filmIds.flatMap(id => [weighingOf(id).probe, weighingOf(id).forecast]);

type Item = NeedingEntry<Matter, FilmSource>;
export const files: Record<Film, Item[]> = {
  march: [
    { tab: "军情", label: "刘备", from: 0, source: "revolt", text: "杀了徐州刺史车胄，在沛县举兵。刘岱、王忠去打，没有打赢。" },
    { tab: "军情", label: "袁绍", from: 0, source: "host", text: "吞并公孙瓒以后有了四个州，兵有十几万，准备来攻许都。" },
    { tab: "军情", label: "延津", from: 2, needs: "hold", source: "guard", text: "于禁带两千步兵守着。" },
    { tab: "军情", label: "徐州郡县", from: 2, needs: "roots", source: "join", text: "许多郡县投向刘备，他派孙乾去联络袁绍。" },
    { tab: "军需", label: "许下屯田", from: 0, source: "granary", text: "几年前在许下招人屯田，收了一百万斛谷。眼下还存多少，没有数目。" },
    { tab: "军需", label: "官渡存粮", from: 0, grade: "未详", text: "这个正月营里有多少粮，史书没有写。" },
    { tab: "文书", label: "刘备的话", from: 0, source: "dare", text: "他对刘岱说，你们来一百个也奈何不了我。曹公亲自来，就难说了。" },
    { tab: "文书", label: "荀彧论袁绍", from: 2, source: "delay", text: "他说袁绍迟疑寡断，常常错过时机。" },
    { tab: "文书", label: "董承一案", from: 0, source: "plot", text: "董承等人的密谋泄露，都被处死。刘备也是同谋。" },
  ],
  rear: [
    { tab: "军情", label: "曹操", from: 0, source: "xu", text: "建安五年，亲自往东打刘备。" },
    { tab: "军情", label: "刘备", from: 0, source: "helpers", text: "你派过骑兵去帮他。刘岱、王忠没能打赢他。" },
    { tab: "军情", label: "刘备旧事", from: 2, source: "beaten", text: "他曾被吕布打败，去投奔曹操。" },
    { tab: "军情", label: "官渡和延津", from: 2, needs: "camp", source: "camped", text: "曹操把一些将领留在官渡，自己带走了精兵。" },
    { tab: "军需", label: "仓里存粮", from: 1, grade: "紧", source: "weary", text: "沮授、田丰说仓里没有存粮。这是他们劝你缓战时的话。" },
    { tab: "军需", label: "选出的兵马", from: 2, needs: "tardy", source: "select", text: "十万精兵，一万匹战马。《世语》的数字少一些。" },
    { tab: "文书", label: "沮授、田丰的三年之计", from: 1, source: "patient", text: "先驻黎阳，造船修械，派骑兵轮番骚扰。" },
    { tab: "文书", label: "刘备的使者", from: 0, source: "join", text: "孙乾来过，要同你联手。" },
  ],
  relief: [
    { tab: "军情", label: "白马", from: 0, source: "besieged", text: "东郡太守刘延守在城里，从二月被围到四月。" },
    { tab: "军情", label: "袁绍", from: 0, source: "besieged", text: "带大军到了黎阳，准备渡河。" },
    { tab: "军情", label: "鄄城", from: 1, source: "chengyu", text: "程昱带七百人守着，不肯要援兵。" },
    { tab: "军情", label: "延津", from: 2, needs: "yanjin", source: "held", text: "于禁守住了袁绍的一次进攻。" },
    { tab: "军需", label: "你的兵力", from: 1, source: "few", text: "荀攸说兵少，打不过。有多少，他没有说。" },
    { tab: "军需", label: "白马城里的粮", from: 0, grade: "未详", text: "被围了两个月，还能吃多久，没有记载。" },
    { tab: "文书", label: "袁绍的檄文", from: 0, source: "edict", text: "他把这篇文章发到各州郡，说有百万长戟、上千队胡骑。" },
    { tab: "文书", label: "关羽的话", from: 2, needs: "guanyu", source: "repay", text: "他要立功报答你，然后离开。" },
  ],
  crossing: [
    { tab: "军情", label: "白马", from: 0, source: "yanliang", text: "关羽在万人之中斩了颜良，围解了。" },
    { tab: "军情", label: "曹军", from: 0, source: "west", text: "迁走白马的百姓，沿黄河往西走。" },
    { tab: "军情", label: "曹军来路", from: 2, needs: "convoy", source: "turn", text: "他们从延津那边急忙赶去白马。" },
    { tab: "军需", label: "你的军粮", from: 0, grade: "未详", text: "大军在黎阳带了多少粮，史书没有写。" },
    { tab: "文书", label: "沮授论颜良", from: 1, source: "narrow", text: "他说颜良性子急躁狭隘，不能独当一面。" },
    { tab: "文书", label: "分军为三", from: 1, source: "threefold", text: "沮授、郭图、淳于琼各领一军。" },
    { tab: "文书", label: "旧议 · 三年之计", from: 2, needs: "jushou", source: "patient", text: "他劝你先驻黎阳，慢慢逼曹操。" },
  ],
  slope: [
    { tab: "军情", label: "袁军", from: 0, source: "lookout", text: "先看见五六百骑，随后越来越多，步兵数不清。" },
    { tab: "军情", label: "白马百姓", from: 0, source: "west", text: "跟着你沿河往西走。" },
    { tab: "军情", label: "袁军旧评", from: 2, needs: "order", source: "disorder", text: "去年你说，他们兵多却分派不清，号令也不统一。" },
    { tab: "军需", label: "车队", from: 0, source: "west", text: "从白马撤出来的军需还在路上。有多少辆车，没有数目。" },
    { tab: "军需", label: "你的骑兵", from: 2, needs: "horse", source: "sixhundred", text: "不到六百。" },
    { tab: "文书", label: "去白马的计策", from: 1, source: "baima", text: "荀攸让你先到延津虚张声势，再去突袭白马。" },
  ],
};
export function entriesFor(film: Film, tab: Tab, stage: number, answers: Answers) {
  return entriesHeard(files[film], tab, stage, REVEALED, probed(weighingOf(film).probe, answers));
}

export type Person = "操" | "绍" | "备" | "将" | "嘉" | "昱" | "禁" | "承" | "丰" | "授" | "图" | "配" | "攸" | "羽" | "辽" | "良" | "延";
type Cast = Partial<Record<Person, Figure>>;
export const people: Record<Film, Cast> = {
  march: {
    操: { name: "曹操", role: "你", x: 50, y: 47, from: 0 },
    备: { name: "刘备", role: "在徐州举兵", x: 85, y: 25, from: 0 },
    绍: { name: "袁绍", role: "在河北", x: 15, y: 9, from: 0 },
    承: { name: "董承", role: "已被处死", x: 85, y: 72, from: 0 },
    嘉: { name: "郭嘉", role: "谋士", x: 15, y: 47, from: 1 },
    昱: { name: "程昱", role: "谋士", x: 30, y: 88, from: 1 },
  },
  rear: {
    绍: { name: "袁绍", role: "你", x: 50, y: 47, from: 0 },
    备: { name: "刘备", role: "在徐州", x: 85, y: 9, from: 0 },
    操: { name: "曹操", role: "东征途中", x: 50, y: 9, from: 0 },
    丰: { name: "田丰", role: "别驾", x: 15, y: 25, from: 0 },
    授: { name: "沮授", role: "监军", x: 15, y: 70, from: 1 },
    图: { name: "郭图", role: "谋士", x: 50, y: 88, from: 1 },
    配: { name: "审配", role: "统领军事", x: 85, y: 60, from: 1 },
  },
  relief: {
    操: { name: "曹操", role: "你", x: 50, y: 47, from: 0 },
    延: { name: "刘延", role: "困在白马", x: 85, y: 25, from: 0 },
    良: { name: "颜良", role: "围攻白马", x: 85, y: 70, from: 0 },
    绍: { name: "袁绍", role: "在黎阳", x: 50, y: 9, from: 0 },
    攸: { name: "荀攸", role: "谋士", x: 15, y: 25, from: 1 },
    昱: { name: "程昱", role: "守鄄城", x: 15, y: 70, from: 1 },
  },
  crossing: {
    绍: { name: "袁绍", role: "你", x: 50, y: 47, from: 0 },
    良: { name: "颜良", role: "战死", x: 85, y: 9, from: 0 },
    羽: { name: "关羽", role: "在曹军中", x: 85, y: 47, from: 0 },
    备: { name: "刘备", role: "投奔了你", x: 70, y: 88, from: 0 },
    授: { name: "沮授", role: "兵权被分走", x: 15, y: 25, from: 1 },
    图: { name: "郭图", role: "分领一军", x: 25, y: 80, from: 1 },
  },
  slope: {
    操: { name: "曹操", role: "你", x: 50, y: 47, from: 0 },
    绍: { name: "袁绍", role: "大军渡河", x: 85, y: 15, from: 0 },
    羽: { name: "关羽", role: "刚斩颜良", x: 85, y: 75, from: 0 },
    攸: { name: "荀攸", role: "谋士", x: 15, y: 47, from: 1 },
  },
};
export const ties: Record<Film, Tie<Person, FilmSource>[]> = {
  march: [
    { pair: ["操", "备"], label: "曾经厚待", source: "honored", from: 0, text: "你表他做左将军，出门同车，坐则同席。" },
    { pair: ["备", "承"], label: "同谋", source: "revolt", from: 0, text: "他去徐州以前，暗中和董承等人商量除掉你。" },
    { pair: ["操", "绍"], label: "他要来攻", source: "host", from: 0, text: "他准备进军许都，诸将都觉得敌不过。" },
    { pair: ["嘉", "操"], label: "劝阻过你", source: "released", from: 1, text: "你放刘备去徐州，他赶来说不可以。" },
    { pair: ["昱", "操"], label: "劝阻过你", source: "released", from: 1, text: "他和郭嘉一同来劝，可是已经晚了。" },
  ],
  rear: [
    { pair: ["绍", "备"], label: "派骑兵相助", source: "helpers", from: 0, text: "他在沛县起兵，你派了骑兵去帮他。" },
    { pair: ["操", "备"], label: "正在交战", source: "xu", from: 0, text: "曹操亲自去打他。" },
    { pair: ["绍", "丰"], label: "你的谋主", source: "strike", from: 0, text: "他催你趁曹操不在，去攻他的后方。" },
    { pair: ["图", "授"], label: "进言排挤", source: "slandered", from: 1, text: "郭图等人说沮授威势太重，难以控制。" },
    { pair: ["授", "丰"], label: "主张相近", source: "patient", from: 1, text: "商议南下时，两人都劝你先休养。" },
    { pair: ["配", "图"], label: "主张相近", source: "earlyAttack", from: 1, text: "两人都说应该趁兵强早打。" },
  ],
  relief: [
    { pair: ["良", "延"], label: "围城", source: "besieged", from: 0, text: "颜良和郭图、淳于琼一起围攻他。" },
    { pair: ["绍", "良"], label: "派去攻城", source: "besieged", from: 0, text: "袁绍让他先过河，自己带大军到了黎阳。" },
    { pair: ["操", "攸"], label: "献计", source: "few", from: 1, text: "他说兵少，要先让袁军分兵。" },
    { pair: ["操", "昱"], label: "谢绝援兵", source: "chengyu", from: 1, text: "你要给他添兵，他说不用。" },
  ],
  crossing: [
    { pair: ["羽", "良"], label: "阵前斩杀", source: "yanliang", from: 0, text: "关羽策马冲进万人之中，取了他的首级。" },
    { pair: ["绍", "备"], label: "以礼相待", source: "welcomed", from: 0, text: "你们父子都很敬重他。" },
    { pair: ["绍", "授"], label: "起了疑心", source: "threefold", from: 1, text: "你把他统领的军队分成了三份。" },
    { pair: ["图", "授"], label: "进言排挤", source: "slandered", from: 1, text: "他说沮授威势太重，难以控制。" },
  ],
  slope: [
    { pair: ["操", "绍"], label: "隔着车队", source: "lookout", from: 0, text: "他的骑兵已经到了，步兵还在后面。" },
    { pair: ["操", "羽"], label: "厚待", source: "received", from: 0, text: "你擒住他以后，拜他为偏将军。" },
    { pair: ["操", "攸"], label: "献计", source: "baima", from: 1, text: "去延津虚张声势，就是他的主意。" },
  ],
};

/** The record that answers each forecast. */
export const records: Record<Film, string> = {
  march: "《武帝纪》写，你打完刘备回到官渡，袁绍始终没有出兵。《于禁传》却写，袁绍趁你东征攻打过延津，没有攻下。",
  rear: "刘备没有拖住曹操。《魏书》说，他望见曹操的旗号，就丢下众人走了。",
  relief: "袁绍一听说曹军要渡河，立即分兵往西去挡。",
  crossing: "曹操停了下来，还把车队留在路上引诱追兵。",
  slope: "追兵越来越多，有一部分人散开，奔着车队去了。",
};
/** What the reader expected in one seat, set beside the record. Never scored. */
export function recallOf(film: Film, notes: Answers) {
  const picked = foreseen(weighingOf(film).forecast, notes);
  return picked && { thought: `你估计${picked.said}。`, record: records[film] };
}

type Memory = [string, string];
const memories: Partial<Record<Film, { from: Film; lines: Memory }>> = {
  rear: { from: "march", lines: [
    "刚才你坐在曹操的位子上，选了亲自东征。这一席，你是袁绍，看着他离开。",
    "刚才你坐在曹操的位子上，选了留守官渡。史书里的曹操还是往东去了。这一席，你是袁绍，故事从他动身讲起。",
  ] },
  relief: { from: "rear", lines: [
    "上一幕，你坐在袁绍的位子上，选了趁曹操不在就出兵。史书里的袁绍没有这样做，曹操从容回到了官渡。这一幕，你是曹操。",
    "上一幕，你坐在袁绍的位子上，选了等一等。曹操打完刘备，已经回到官渡。这一幕，你是曹操。",
  ] },
  crossing: { from: "relief", lines: [
    "上一幕，你坐在曹操的位子上，选了直奔白马。史书里的曹操先去了延津，把袁军引开。这一幕，你是袁绍，刚刚吃了这个亏。",
    "上一幕，你坐在曹操的位子上，用延津的假动作引开了袁军。这一幕，你是袁绍，刚刚吃了这个亏。",
  ] },
  slope: { from: "crossing", lines: [
    "刚才你坐在袁绍的位子上，选了把主力留在延津。史书里的袁绍还是渡了河。这一席，你是曹操。",
    "刚才你坐在袁绍的位子上，选了全军渡河追击。这一席，你是曹操，正看着他们过来。",
  ] },
};
export function memoryOf(film: Film, answers: GuanduAnswers) {
  const memory = memories[film];
  if (!memory) return null;
  const { index, side } = films[memory.from];
  const pick = answers[index]?.[side];
  return typeof pick === "number" ? memory.lines[pick] : null;
}
