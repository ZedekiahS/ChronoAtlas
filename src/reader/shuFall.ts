import type { NeedingEntry } from "./weighing.ts";
import type { Tab } from "./council.ts";
import type { Question } from "./battleProgress.ts";
import { shuSeatKeys, type ShuSeat } from "./liuBeiItinerary.ts";
import { borderSeats } from "./shuActsBorder.ts";
import { fallSeats } from "./shuActsFall.ts";
import { afterSeats } from "./shuActsAfter.ts";
import { REVEALED, type Seat, type ShuParty } from "./shuSeats.ts";
import type { ShuSource } from "./shuSources.ts";
import { entriesHeard, foreseen, probed, type Answers } from "./weighing.ts";

export const seats: Record<ShuSeat, Seat> = { ...borderSeats, ...fallSeats, ...afterSeats };
export const seatName = (key: ShuSeat) => seats[key].name;

/** A block of the review. Text and quotes alternate in reading order. */
export type Block = { title: string; lines: (string | { cite: ShuSource[] })[] };

export const places = {
  chengdu: [104.06, 30.66], hanzhong: [107.02, 33.07], guankou: [106.62, 33.17], tazhong: [104, 33.9],
  yinping: [104.68, 32.94], qiaotou: [105.1, 32.75], beidao: [105, 33.4], jiange: [105.52, 32.12],
  jiangyou: [104.83, 32.2], fu: [104.73, 31.47], mianzhu: [104.35, 31.25], luo: [104.28, 30.98],
  changan: [108.88, 34.3], didao: [103.86, 35.37], wujie: [105.7, 33.75], qi: [105.13, 30.88], ba: [106.7, 31.8],
} satisfies Record<string, [number, number]>;
export type Place = keyof typeof places;

/** `when` holds a route back until the act is revealed, or drops it then. `seat` shows it to one seat only. */
type Shown = { when?: "before" | "after"; seat?: ShuSeat };
export type Route = Shown & { party: ShuParty; from: Place; to: Place; bend: number; envoy?: boolean };
export type Mark = Shown & { at: Place; label: string; party?: ShuParty; dock: "left" | "right" | "top" | "bottom"; area?: boolean };

export type Act = {
  title: string; time: string; question: string;
  /** The first seat is the one that opens the act. */
  seats: readonly ShuSeat[];
  effects: Record<ShuParty, string>;
  blocks: Block[];
  camera: [number, number, number];
  routes: Route[]; marks: Mark[]; mapNote?: string;
};

const act = (index: number) => shuSeatKeys[index];
export const acts: Act[] = [
  {
    title: "姜维上表", time: "263 年春夏", question: "边报来了，信谁？", seats: act(0),
    effects: {
      wei: "三路大军出发。邓艾拖住姜维，诸葛绪断他的归路，钟会直取汉中。",
      shu: "援兵派了出去，却晚了一步。桥头没有人守，关口的援兵还在路上。",
    },
    blocks: [
      { title: "那些船是造给谁看的", lines: ["司马昭让六个州造船，对外做出要打吴国的样子。唐咨造的海船，也是做给人看的。", { cite: ["sham"] }] },
      { title: "真正的打算", lines: ["他的计划是把姜维拖在沓中，不让他往东回救，大军直指骆谷，趁空虚取下汉中。姜维在表里担心的，正是这几处地方。", { cite: ["plan"] }] },
      { title: "魏国自己也吵过", lines: ["邓艾几次说时机没有到。司马昭很头疼，派师纂去说服他。将军邓敦说蜀国打不得，被斩首示众。满朝只有钟会和司马昭想的一样。", { cite: ["doubts", "beheaded", "onlyHui"] }] },
      { title: "援兵去了哪里", lines: ["魏军快要进山时，成都才派廖化去沓中接应姜维，派张翼、董厥去阳安关口。姜维原先想守的桥头，没有写进这道命令。", { cite: ["tooLate"] }] },
    ],
    camera: [106.6, 32.6, 13.4], routes: [
      { party: "shu", from: "tazhong", to: "chengdu", bend: 1, envoy: true, when: "before" },
      { party: "wei", from: "changan", to: "hanzhong", bend: .5, when: "after" },
      { party: "wei", from: "didao", to: "tazhong", bend: .4, when: "after" },
      { party: "wei", from: "wujie", to: "qiaotou", bend: -.3, when: "after" },
      { party: "shu", from: "chengdu", to: "guankou", bend: -.8, when: "after" },
    ],
    marks: [
      { at: "chengdu", label: "成都 · 刘禅", party: "shu", dock: "bottom" }, { at: "tazhong", label: "沓中 · 姜维", party: "shu", dock: "right" },
      { at: "guankou", label: "阳安关口", party: "shu", dock: "right" }, { at: "qiaotou", label: "阴平桥头", dock: "bottom" },
      { at: "changan", label: "关中 · 钟会", party: "wei", dock: "top" },
    ],
  },
  {
    title: "沓中脱身", time: "263 年秋", question: "一座桥，两边都在猜", seats: act(1),
    effects: {
      wei: "汉中到手，关口也破了。可两路人马合起来，还是放走了姜维。",
      shu: "姜维的兵保住了，和廖化、张翼、董厥一起退守剑阁。汉中只剩下两座孤城。",
    },
    blocks: [
      { title: "只差一天", lines: ["诸葛绪退开以后，姜维掉头冲过桥头。诸葛绪赶回来拦截，晚了一天。", { cite: ["oneDay"] }] },
      { title: "关口怎样丢的", lines: ["同一座关口，几处写法不一样。《钟会传》说胡烈攻破关城，得了库里存的粮食。《姜维传》说蒋舒开城投降，傅佥战死。", { cite: ["gateFell", "jiangShu"] }, "裴注里还有一段对话。蒋舒骗傅佥说要出城迎战，傅佥说自己受命守城，守住才是功劳。蒋舒带人出去就投降了，胡烈趁虚攻进城里。", { cite: ["fuQian"] }] },
      { title: "绕过去的两座城", lines: ["乐城和汉城各有五千守兵。钟会分兵围住两城，自己从旁边过去，还派人去祭诸葛亮的墓。", { cite: ["twoTowns", "passedBy"] }] },
      { title: "退到剑阁", lines: ["廖化先到阴平，听说诸葛绪正往建威去，就停下来等他。姜维回来以后收拢人马，想赶去救关口，半路听说关口已破，只好退守剑阁。", { cite: ["liaoWaits", "gathered"] }] },
    ],
    camera: [105.4, 33.1, 9.6], mapNote: "北道和桥头的位置只取大概。阳安关口的位置有不同说法。", routes: [
      { party: "wei", from: "didao", to: "tazhong", bend: .4 },
      { party: "wei", from: "wujie", to: "qiaotou", bend: -.3, when: "before" },
      { party: "wei", from: "hanzhong", to: "guankou", bend: .2, seat: "jiang-wei", when: "before" },
      { party: "shu", from: "tazhong", to: "yinping", bend: .3, when: "before" },
      { party: "shu", from: "yinping", to: "beidao", bend: .25, seat: "zhuge-xu", when: "before" },
      { party: "shu", from: "yinping", to: "beidao", bend: .35, when: "after" },
      { party: "shu", from: "beidao", to: "qiaotou", bend: .3, when: "after" },
      { party: "shu", from: "qiaotou", to: "jiange", bend: .2, when: "after" },
      { party: "wei", from: "hanzhong", to: "guankou", bend: .2, when: "after" },
    ],
    marks: [
      { at: "tazhong", label: "沓中", dock: "left" }, { at: "yinping", label: "阴平", party: "shu", dock: "left" },
      { at: "qiaotou", label: "桥头 · 诸葛绪", party: "wei", dock: "bottom", when: "before" }, { at: "qiaotou", label: "桥头", dock: "right", when: "after" },
      { at: "beidao", label: "北道一带", dock: "right", area: true }, { at: "jiange", label: "剑阁", party: "shu", dock: "bottom" },
      { at: "hanzhong", label: "汉中 · 钟会", party: "wei", dock: "right" },
    ],
  },
  {
    title: "阴平小道", time: "263 年冬十月", question: "没有人走的山路，走不走", seats: act(2),
    effects: {
      wei: "一支精兵到了剑阁背后。粮食快断了，后面也没有援军。",
      shu: "剑阁还在，江油已经丢了。成都和邓艾之间，要靠诸葛瞻去挡。",
    },
    blocks: [
      { title: "他怎样说服朝廷", lines: ["邓艾说，从小路出去，离剑阁百里，离成都三百多里。剑阁的守军若回头来救，钟会就能从大路进兵。守军若不回来，前面能应战的兵就很少。", { cite: ["raidPlan", "either"] }] },
      { title: "山是怎样过去的", lines: ["路险的地方，邓艾用毛毡裹住自己，让人推着滚下去。将士攀着树，贴着崖，一个跟着一个走。", { cite: ["felt"] }, "部将田续不肯往前走，邓艾要杀他，后来又放过了。", { cite: ["tianxu"] }] },
      { title: "谁先到的江油", lines: ["《邓艾传》把头功记在邓艾这一路。《钟会传》说，钟会派田章从剑阁西边直奔江油，路上先打败了三支伏兵，邓艾就让田章走在最前。两传各写各的功劳。", { cite: ["tianzhang"] }] },
      { title: "剑阁那边", lines: ["钟会攻不下剑阁，粮食又要从远处运来，已经在商量退兵。", { cite: ["goHome"] }, "诸葛绪不肯跟邓艾走小路，去和钟会会合。钟会密告他怯懦不前，把他装进囚车送走，他的兵都归了钟会。", { cite: ["notMyOrder", "cage"] }] },
    ],
    camera: [105.2, 32, 9.8], mapNote: "小路的具体走法没有定论，箭头只示方向。", routes: [
      { party: "wei", from: "guankou", to: "jiange", bend: .3 },
      { party: "wei", from: "tazhong", to: "yinping", bend: .3, when: "before" },
      { party: "wei", from: "yinping", to: "jiangyou", bend: -.25, when: "after" },
    ],
    marks: [
      { at: "yinping", label: "阴平 · 邓艾", party: "wei", dock: "left" }, { at: "jiange", label: "剑阁 · 姜维", party: "shu", dock: "right" },
      { at: "guankou", label: "关口 · 钟会", party: "wei", dock: "top" }, { at: "jiangyou", label: "江油", party: "shu", dock: "left", when: "before" },
      { at: "jiangyou", label: "江油 · 马邈降", party: "wei", dock: "left", when: "after" }, { at: "chengdu", label: "成都", party: "shu", dock: "bottom" },
      { at: "fu", label: "涪县", dock: "right" },
    ],
  },
  {
    title: "绵竹", time: "263 年冬", question: "停下，还是往前", seats: act(3),
    effects: {
      wei: "邓艾打败了成都派来的大军，进到雒县，离成都只剩最后一段路。",
      shu: "诸葛瞻、诸葛尚、张遵、黄崇都战死了。成都没有第二支大军可派。",
    },
    blocks: [
      { title: "第二仗", lines: ["邓忠和师纂赶回去再战，大破蜀军。诸葛瞻死在阵上，三十七岁。", { cite: ["won", "died"] }] },
      { title: "一起战死的人", lines: ["黄崇激励将士，抱着必死的心上阵，被杀。他劝过诸葛瞻快走。张飞的孙子张遵也死在这里。", { cite: ["chongDied", "zhangzun"] }, "诸葛瞻的儿子诸葛尚说，父子受国家厚恩，没有早些除掉黄皓，才败到这一步，活着还有什么用。他冲进敌阵战死。", { cite: ["shang"] }] },
      { title: "怎样看诸葛瞻", lines: ["他停在涪县，《诸葛瞻传》只写了「停住」两个字，没有写原因。《黄权传》说黄崇劝到流泪，他还是犹豫。", { cite: ["tears"] }, "晋朝的干宝说，他的智谋不够扶住危局，勇力不够挡住敌人，但对外没有背叛国家，对内没有改变父亲的志向，忠孝都在。", { cite: ["ganbao"] }] },
    ],
    camera: [104.6, 31.6, 8], routes: [
      { party: "wei", from: "yinping", to: "jiangyou", bend: -.25 },
      { party: "shu", from: "chengdu", to: "fu", bend: -.25, seat: "zhuge-zhan", when: "before" },
      { party: "wei", from: "jiangyou", to: "fu", bend: .2, seat: "deng-ai-mianzhu", when: "before" },
      { party: "wei", from: "fu", to: "mianzhu", bend: .15, seat: "deng-ai-mianzhu", when: "before" },
      { party: "wei", from: "jiangyou", to: "fu", bend: .2, when: "after" },
      { party: "wei", from: "fu", to: "mianzhu", bend: .15, when: "after" },
      { party: "wei", from: "mianzhu", to: "luo", bend: .1, when: "after" },
    ],
    marks: [
      { at: "jiangyou", label: "江油 · 邓艾", party: "wei", dock: "right", seat: "zhuge-zhan", when: "before" },
      { at: "jiangyou", label: "江油", party: "wei", dock: "right", seat: "deng-ai-mianzhu" },
      { at: "fu", label: "涪县 · 诸葛瞻", party: "shu", dock: "right", seat: "zhuge-zhan", when: "before" }, { at: "fu", label: "涪县", dock: "right", seat: "deng-ai-mianzhu" },
      { at: "mianzhu", label: "绵竹", dock: "left", seat: "zhuge-zhan" }, { at: "mianzhu", label: "绵竹 · 诸葛瞻", party: "shu", dock: "left", seat: "deng-ai-mianzhu", when: "before" },
      { at: "mianzhu", label: "绵竹", party: "wei", dock: "left", seat: "deng-ai-mianzhu", when: "after" },
      { at: "luo", label: "雒县", party: "wei", dock: "right", when: "after" },
      { at: "chengdu", label: "成都", party: "shu", dock: "bottom" }, { at: "jiange", label: "剑阁", party: "shu", dock: "right" },
    ],
  },
  {
    title: "成都与剑阁", time: "263 年十一月", question: "守、走、降，来不来得及", seats: act(4),
    effects: {
      wei: "邓艾进了成都，钟会在涪县收下姜维的兵。功劳有了，人也分成了两处。",
      shu: "刘禅出降，国家亡了。姜维带着几万人放下武器，心里不服。",
    },
    blocks: [
      { title: "出城", lines: ["刘禅把自己绑起来，抬着棺材去见邓艾。邓艾解开绳索，烧掉棺材。", { cite: ["coffin"] }, "他交出的册子上，有二十八万户，将士十万二千人，米四十多万斛。", { cite: ["register"] }] },
      { title: "有人不肯降", lines: ["刘禅的儿子北地王刘谌主张背城一战，没有被采纳。投降那天，他在刘备庙里痛哭，先杀了妻儿，然后自杀。", { cite: ["chen", "temple"] }] },
      { title: "剑阁的兵", lines: ["将士接到命令，气得拔刀砍石头。钟会问姜维怎么来迟了，姜维流着泪说，今天到这里，已经算快了。", { cite: ["probeWay", "late"] }] },
      { title: "姜维该不该离开剑阁", lines: ["孙盛怪他没有去绵竹拼命，也没有带兵保住刘禅。裴松之不同意。他说姜维若回头救成都，钟会就会从背后打来，两头不可能都顾上。", { cite: ["blame", "defend", "behind"] }] },
      { title: "谯周说得对吗", lines: ["陈寿写《三国志》，说刘家没有遭祸，全蜀得到平安，都是谯周的功劳。孙盛反对，说蜀国还没有垮，就算守不住，也可以退到东边再想办法。", { cite: ["praise", "sunsheng"] }, "陈寿认识谯周，还去向他告过别。读他的评语时，要把这层关系想进去。", { cite: ["pupil"] }] },
      { title: "若再撑几天", lines: ["袁准在《袁子》里说，邓艾虽然打赢了，钟会却还困在剑阁，三军都在挨饿。刘禅若晚几天投降，两支魏军恐怕很难回去。", { cite: ["yuanzi"] }, "吴国的救兵也动身了，分头去寿春、南郡和沔水。听说刘禅已经投降，才停下来。", { cite: ["wuHelp", "lawful"] }] },
    ],
    camera: [104.8, 31.5, 9], routes: [
      { party: "wei", from: "mianzhu", to: "luo", bend: .1, seat: "liu-shan-court", when: "before" },
      { party: "wei", from: "jiangyou", to: "mianzhu", bend: .3, seat: "jiang-wei-jiange", when: "before" },
      { party: "wei", from: "guankou", to: "jiange", bend: .3, seat: "jiang-wei-jiange", when: "before" },
      { party: "shu", from: "chengdu", to: "luo", bend: .15, envoy: true, when: "after" },
      { party: "wei", from: "mianzhu", to: "luo", bend: .15, when: "after" },
      { party: "shu", from: "jiange", to: "ba", bend: .3, when: "after" },
      { party: "shu", from: "ba", to: "qi", bend: .4, when: "after" },
      { party: "wei", from: "jiange", to: "fu", bend: .2, when: "after" },
    ],
    marks: [
      { at: "chengdu", label: "成都 · 刘禅", party: "shu", dock: "bottom" }, { at: "luo", label: "雒县 · 邓艾", party: "wei", dock: "left", seat: "liu-shan-court" }, { at: "mianzhu", label: "绵竹", party: "wei", dock: "left", seat: "jiang-wei-jiange", when: "before" },
      { at: "luo", label: "雒县 · 邓艾", party: "wei", dock: "left", seat: "jiang-wei-jiange", when: "after" },
      { at: "jiange", label: "剑阁 · 姜维", party: "shu", dock: "top", when: "before" }, { at: "jiange", label: "剑阁", party: "wei", dock: "right", when: "after" },
      { at: "qi", label: "郪县 · 姜维", party: "shu", dock: "right", when: "after" }, { at: "fu", label: "涪县 · 钟会", party: "wei", dock: "left", when: "after" },
      { at: "ba", label: "巴地", dock: "bottom", area: true, when: "after" },
    ],
  },
  {
    title: "功成之后", time: "263 年十二月", question: "打赢了，听谁的", seats: act(5),
    effects: {
      wei: "邓艾和钟会一同立了大功，如今一个被捕，一个独自统领全军。",
      shu: "刘禅还住在旧宫，等着被送走。蜀国的旧臣旧将，都看着魏国人自己争斗。",
    },
    blocks: [
      { title: "他为什么不肯等", lines: ["邓艾说，要是事事等命令，来回路远，会拖掉时间。他还说，吴国没有降，不能死守常规，错过机会。", { cite: ["delay"] }] },
      { title: "谁告了他", lines: ["钟会、胡烈和师纂都说他要造反。师纂是他刚刚任命的益州刺史。", { cite: ["accused"] }, "裴注引《世语》说，钟会会模仿别人的笔迹，在剑阁截住邓艾的奏章，改成傲慢的口气。这件事只见于这一处。", { cite: ["forged"] }] },
      { title: "天亮以前", lines: ["卫瓘手里只有一千人。他乘着使者的车，直接进到成都殿前。邓艾还没有起床，父子两人一同被捉。", { cite: ["dawn"] }] },
      { title: "他冤不冤", lines: ["邓艾仰天长叹，说自己是忠臣，白起受过的苦，今天又见到了。", { cite: ["baiqi"] }, "后来段灼上书替他申冤，说他一个七十岁的老人，造反图什么。段灼也承认，他性子刚急，得罪了人，所以没有人肯替他说话。", { cite: ["old", "rash"] }] },
    ],
    camera: [106.6, 32.6, 13.4], routes: [{ party: "wei", from: "changan", to: "chengdu", bend: 1, envoy: true }],
    marks: [
      { at: "chengdu", label: "成都 · 邓艾", party: "wei", dock: "bottom", when: "before" }, { at: "chengdu", label: "成都 · 邓艾被捕", party: "wei", dock: "bottom", when: "after" },
      { at: "fu", label: "涪县 · 钟会、姜维", party: "wei", dock: "right" }, { at: "changan", label: "长安", party: "wei", dock: "bottom" },
    ],
  },
  {
    title: "成都之乱", time: "264 年正月", question: "没有回头路的人", seats: act(6),
    effects: {
      wei: "钟会、邓艾都死了，将士又死了几百人。蜀地保住了，灭蜀的两位主将一个也没有回来。",
      shu: "姜维、张翼和太子刘璿死在乱兵手里。复国的念头，到这里断了。",
    },
    blocks: [
      { title: "三天", lines: ["钟会读完信，对亲信说，只捉邓艾，用不着来这么多人，一定是看出他有别的心思了。", { cite: ["startled"] }, "十六日，他把众将请来，关进官署，城门宫门都闭上。", { cite: ["locked"] }, "胡烈骗送饭的亲兵，说钟会挖了大坑，准备把外面的兵一个个骗进去打死。一夜之间，消息传遍全军。有人劝钟会把众将都杀掉，他拿不定主意。", { cite: ["pit", "wavered"] }, "十八日中午，士兵自己打着鼓冲进城来。姜维带人迎战，亲手杀了五六人，战死。钟会接着被杀。", { cite: ["storm"] }] },
      { title: "姜维想的是什么", lines: ["《三国志》正文只说，钟会要给他五万兵做前锋。", { cite: ["fifty"] }, "《华阳国志》说，他给刘禅写过密信，请他再忍几天。孙盛后来到蜀地，也听老人们这样说。这几条都在裴注里。", { cite: ["secretLetter", "elders"] }, "孙盛觉得这是糊涂的妄想。裴松之说，魏将若都死了，兵权在姜维手里，杀钟会、复蜀国并不难。不能因为事情没有成，就说他糊涂。", { cite: ["notHard"] }] },
      { title: "早有人料到", lines: ["出兵以前，就有人提醒司马昭，不该让钟会一个人领大军。司马昭笑着说，北来的将士只想回家，不会跟他走，他要作恶，只会害了自己全族。", { cite: ["foreseen"] }, "钟会的哥哥钟毓，也曾悄悄说过弟弟不可专任。", { cite: ["yu"] }] },
      { title: "邓艾和田续", lines: ["钟会死后，邓艾的部下追上囚车，把他接了回来。卫瓘派田续去截杀，在绵竹西边斩了邓艾父子。", { cite: ["aiDead"] }, "派田续时，卫瓘对他说，你可以报江油的仇了。这句话见于裴注。", { cite: ["revenge"] }] },
      { title: "成都城里", lines: ["乱兵到处抢掠，死了很多人，过了几天才平静。太子刘璿和张翼也死在乱兵手里。", { cite: ["looted", "crown", "yiDead"] }] },
    ],
    camera: [106.6, 32.6, 13.4], routes: [
      { party: "wei", from: "changan", to: "hanzhong", bend: .5 },
      { party: "wei", from: "fu", to: "chengdu", bend: .2, when: "before" },
    ],
    marks: [
      { at: "chengdu", label: "成都 · 钟会、姜维", party: "wei", dock: "bottom", when: "before" }, { at: "chengdu", label: "成都", party: "wei", dock: "bottom", when: "after" },
      { at: "hanzhong", label: "汉中 · 贾充", party: "wei", dock: "bottom" }, { at: "changan", label: "长安 · 司马昭", party: "wei", dock: "top" },
      { at: "mianzhu", label: "绵竹西 · 邓艾", party: "wei", dock: "right", when: "after" },
    ],
  },
];

const shown = (item: Shown, seat: ShuSeat, revealed: boolean) =>
  (!item.when || (item.when === "after") === revealed) && (!item.seat || item.seat === seat);
export function routesOf(index: number, seat: ShuSeat, revealed: boolean) {
  return acts[index].routes.filter(item => shown(item, seat, revealed));
}
export function marksOf(index: number, seat: ShuSeat, revealed: boolean) {
  return acts[index].marks.filter(item => shown(item, seat, revealed));
}

/** Everything the reader can be asked in this battle. */
export const questions: Question[] = Object.values(seats).flatMap(seat => [seat, seat.weighing.probe, seat.weighing.forecast]);
export const waitingFor = (index: number, answers: Answers) => acts[index].seats.filter(key => !answers[seats[key].id]);
/** The second seat opens on what the first one did, so it waits for that order. */
export function blockedBy(key: ShuSeat, answers: Answers): ShuSeat | null {
  const [first] = acts[seats[key].act].seats;
  return first !== key && !answers[seats[first].id] ? first : null;
}
/** The order given in a seat. A skipped seat gave none. */
export function ordered(key: ShuSeat, answers: Answers) {
  const at = seats[key].options.findIndex(item => item.label === answers[seats[key].id]);
  return at < 0 ? null : at;
}

/** The last step of a shot. The weighing adds its questions, the order is one page. */
export function lastBeat(key: ShuSeat, shot: number) {
  if (shot === 3) return 0;
  const { length } = seats[key].shots[shot].steps;
  return shot === 2 ? length : length - 1;
}

export function memoryFor(key: ShuSeat, answers: Answers) {
  const { memory } = seats[key];
  const at = memory ? ordered(memory.of as ShuSeat, answers) : null;
  return at === null ? null : memory!.texts[at];
}

type File = NeedingEntry<"a" | "b", ShuSource>;
export function entriesFor(key: ShuSeat, tab: Tab, stage: number, answers: Answers): File[] {
  const { file, weighing } = seats[key];
  return entriesHeard(file, tab, stage, REVEALED, probed(weighing.probe, answers));
}

/** What the reader expected in a seat, beside what happened. It names the seat and passes no verdict. */
export function forecastRecall(key: ShuSeat, answers: Answers) {
  const { name, weighing, record } = seats[key];
  const picked = foreseen(weighing.forecast, answers);
  return picked && { thought: `坐在${name}的位子上，你估计${picked.said}。`, record };
}
