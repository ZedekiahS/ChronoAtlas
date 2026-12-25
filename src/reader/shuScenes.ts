import type { ShuSeat } from "./liuBeiItinerary";
import type { Scene, SceneLabel, Sheet } from "./PaintedScene";

// Painted by scripts/paint-battles.mjs. The boxes below are the ones the layers are cut to there.
import passGround from "../assets/battles/jiange/ground.webp";
import passAssault from "../assets/battles/jiange/assault.webp";
import trailGround from "../assets/battles/yinping/ground.webp";
import trailBridges from "../assets/battles/yinping/bridges.webp";
import trailMarch from "../assets/battles/yinping/march.webp";
import trailRoll from "../assets/battles/yinping/roll.webp";
import fuGround from "../assets/battles/fucheng/ground.webp";
import plainGround from "../assets/battles/mianzhu/ground.webp";
import plainLines from "../assets/battles/mianzhu/lines.webp";
import plainWings from "../assets/battles/mianzhu/wings.webp";
import plainCharge from "../assets/battles/mianzhu/charge.webp";
import cityGround from "../assets/battles/chengdu/ground.webp";
import cityShu from "../assets/battles/chengdu/shu.webp";
import cityWei from "../assets/battles/chengdu/wei.webp";
import cityFlight from "../assets/battles/chengdu/flight.webp";
import citySurrender from "../assets/battles/chengdu/surrender.webp";
import cityEnvoy from "../assets/battles/chengdu/envoy.webp";
import cityStorm from "../assets/battles/chengdu/storm.webp";
import cityBlaze from "../assets/battles/chengdu/blaze.webp";

const pass = { id: "jiange", kind: "关口图", ground: passGround, note: "山形、营数和人数不按图计算" };
const holding: SceneLabel = { at: [596, 252], text: "姜维 · 扎营守险", side: "liu" };
const outside: SceneLabel = { at: [270, 612], text: "钟会 · 关外", side: "cao" };

const trail = { id: "yinping", kind: "山路图", ground: trailGround, note: "小路的走法没有定论，山形是想象的" };
const untrodden: SceneLabel[] = [
  { at: [300, 420], text: "崖边窄路" }, { at: [193, 596], text: "深谷", note: "没有桥" }, { at: [668, 500], text: "路断了" },
];

const fu = { id: "fucheng", kind: "涪县图", ground: fuGround, note: "城、营和山口的位置只取大概" };
const halted: SceneLabel[] = [
  { at: [440, 398], text: "涪县" }, { at: [262, 594], text: "诸葛瞻 · 停在这里", side: "liu" }, { at: [656, 160], text: "山口", note: "通往江油" },
];

const plain = { id: "mianzhu", kind: "阵前图", ground: plainGround, note: "阵形和人数不按图计算" };
const lines: Sheet = { src: plainLines, box: [270, 190, 760, 420] };
const armies: SceneLabel[] = [
  { at: [366, 372], text: "诸葛瞻", side: "liu" }, { at: [894, 372], text: "邓艾", side: "cao" }, { at: [122, 372], text: "绵竹" },
];

const city = { id: "chengdu", kind: "城图", ground: cityGround, note: "城墙、宫殿和官署的位置只取大概" };
const shu: Sheet = { src: cityShu, box: [40, 420, 1120, 70] };
const wei: Sheet = { src: cityWei, box: [40, 420, 1120, 70] };
const palace: SceneLabel = { at: [600, 104], text: "成都宫殿" };
const gate: SceneLabel = { at: [600, 562], text: "北门" };
// Nearer to the palace, the gate is out of the picture.
const inside = (shot: number) => shot % 3 ? { focus: [600, 260], zoom: 1.42 } as const : { focus: [600, 330], zoom: 1 } as const;

/** What a seat sees while the act is still open. Null leaves the map, for the shots that speak of distances.
 *  Nothing here may show more than the story has told that seat by this beat. */
export function shuScene(seat: ShuSeat, shot: number, beat: number): Scene | null {
  const close = shot % 3 > 0;
  switch (seat) {
    case "deng-ai":
      if (shot === 1) return null;
      return shot ? {
        ...trail, title: "没有人走的山路", labels: untrodden, focus: shot === 2 ? [380, 470] : [600, 420], zoom: shot === 2 ? 1.3 : 1,
        description: "崖壁上只有一条窄路，被两道深谷切断，谷上没有桥。窄路的尽头是陡坡，坡下有河。",
      } : {
        ...pass, title: "剑阁走不通", sheets: [{ src: passAssault, box: [440, 420, 330, 250] }], labels: [holding, outside], focus: [600, 400],
        description: "两边是陡崖，中间一条窄路。姜维的营寨一层层堵在路上，钟会的兵挤在关外，攻不上去。",
      };
    case "zhuge-zhan":
      return {
        ...fu, title: "停在涪县", labels: halted, focus: close ? [560, 300] : [600, 380], zoom: close ? 1.24 : 1,
        routes: shot === 1 ? [{ d: "M470 384 Q600 340 632 262", text: "黄崇：赶快占住险要", at: [560, 330], side: "liu", dashed: true }] : [],
        description: "涪县在平地上，诸葛瞻的营寨扎在城外。北边是山，山口通往江油。",
      };
    case "deng-ai-mianzhu": {
      const back = shot > 1 || shot === 1 && beat > 0;
      return {
        ...plain, title: back ? "两路都退了回来" : "两军对阵", focus: close ? [620, 410] : [600, 380], zoom: close ? 1.16 : 1,
        sheets: back ? [lines, { src: plainWings, box: [420, 200, 420, 420] }] : [lines],
        labels: back ? [...armies, { at: [676, 212], text: "师纂 · 退回", side: "cao" }, { at: [676, 616], text: "邓忠 · 退回", side: "cao" }] : armies,
        routes: shot ? [] : [{ d: "M838 432 H520", text: "邓艾的信", at: [680, 402], side: "cao", dashed: true }],
        description: "诸葛瞻在绵竹城外列阵，邓艾的军队在对面，背后是山。" + (back ? "邓忠和师纂攻打两翼，都没有打赢，正在往回退。" : ""),
      };
    }
    case "liu-shan-court":
      return {
        ...city, title: shot ? "成都朝堂" : "百姓往山里逃", ...inside(shot),
        sheets: [shu, { src: cityFlight, box: [380, 540, 440, 214] }],
        labels: close ? [palace] : [palace, gate, { at: [838, 660], text: "逃难的百姓" }],
        description: "成都城里是宫殿和民房，还没有做守城的准备。百姓带着东西出城，往山里逃。",
      };
    case "jiang-wei-jiange":
      // The rumours are about places far off, so they stay on the map.
      return shot === 1 || shot === 2 ? null : {
        ...pass, title: "守在剑阁", labels: [holding, outside], focus: [600, 400],
        routes: shot ? [] : [{ d: "M592 650 V424", text: "钟会的信", at: [592, 560], side: "cao", dashed: true }],
        description: "两边是陡崖，中间一条窄路。姜维的营寨一层层堵在路上，钟会的营寨在关外。",
      };
    case "deng-ai-chengdu":
      return shot === 2 ? null : {
        ...city, title: "魏军进了成都", ...inside(shot), sheets: [wei], labels: close ? [palace] : [palace, gate, { at: [230, 446], text: "邓艾的兵", side: "cao" }],
        description: "成都的城墙上换成了魏军的旗子。城里的宫殿和民房都还完好。",
      };
    case "zhong-hui":
      return close ? {
        ...city, title: "钟会在成都", ...inside(shot), sheets: [wei], labels: [palace],
        description: "成都城里，宫殿和民房都还完好，城墙上是魏军的旗子。",
      } : null;
    case "jiang-wei-chengdu":
      return {
        ...city, title: "姜维回到成都", ...inside(shot), sheets: [wei], labels: close ? [{ ...palace, note: "刘禅还住在旧宫" }] : [palace, gate, { at: [230, 446], text: "钟会的兵", side: "cao" }],
        description: "成都的城墙上是魏军的旗子。刘禅还住在旧宫里。",
      };
    default:
      return null;
  }
}

/** What happened, by act. Shown only after every seat has ordered. */
export const shuOutcomes: Partial<Record<number, Scene>> = {
  2: {
    ...trail, title: "鱼贯而进", focus: [560, 440], zoom: 1.08,
    sheets: [{ src: trailBridges, box: [140, 440, 320, 80] }, { src: trailMarch, box: [0, 400, 700, 300] }, { src: trailRoll, box: [620, 500, 120, 170] }],
    labels: [{ at: [300, 416], text: "一个跟着一个走", side: "cao" }, { at: [398, 556], text: "新架的栈道" }, { at: [496, 640], text: "攀着树往下爬" }, { at: [822, 604], text: "邓艾", note: "裹着毡子滚下去", side: "cao" }],
    description: "魏军在深谷上架起栈道，沿着崖边一个跟着一个走。到了路的尽头，将士攀着树木往下爬，邓艾用毛毡裹住自己，滚下陡坡。",
  },
  3: {
    ...plain, title: "第二仗", focus: [560, 420], zoom: 1.08, sheets: [{ src: plainCharge, box: [250, 220, 610, 420] }],
    labels: [{ at: [330, 236], text: "诸葛瞻 · 战死", side: "liu" }, { at: [700, 236], text: "邓忠、师纂再战", side: "cao" }, armies[2]],
    description: "邓忠和师纂带兵再冲上去，蜀军的阵被冲散，旗子倒在地上。诸葛瞻战死。",
  },
  4: {
    ...city, title: "刘禅出城", focus: [600, 560], zoom: 1.2, sheets: [shu, { src: citySurrender, box: [260, 550, 680, 204] }],
    labels: [gate, { at: [716, 610], text: "刘禅", note: "绑着自己，抬着棺材", side: "liu" }, { at: [420, 640], text: "邓艾的军营", side: "cao" }],
    description: "刘禅把自己绑起来，走出成都北门，身后的人抬着棺材，群臣跟在后面。邓艾的军队列在两边。",
  },
  5: {
    ...city, title: "天亮以前", light: "dawn", focus: [560, 270], zoom: 1.5, sheets: [wei, { src: cityEnvoy, box: [380, 250, 230, 90] }],
    labels: [{ at: [494, 356], text: "卫瓘", note: "乘使者的车", side: "cao" }, { at: [600, 168], text: "殿里 · 邓艾还没有起床", side: "cao" }],
    description: "天还没亮，卫瓘乘着使者的车，直接进到成都殿前。邓艾还没有起床。",
  },
  6: {
    ...city, title: "乱兵进城", focus: [600, 420], zoom: 1.06, sheets: [{ src: cityBlaze, box: [100, 200, 1000, 260] }, { src: cityStorm, box: [60, 400, 1080, 354] }],
    labels: [{ at: [214, 268], text: "官署", note: "众将被关在里面" }, { at: [600, 700], text: "城外的魏军", note: "冲进城来", side: "cao" }, { at: [600, 204], text: "钟会、姜维", note: "死在城中" }],
    description: "城外的魏军架起梯子翻过城墙，又从城门冲进去，城里几处房屋起了火。众将被关在官署里，钟会和姜维死在城中。",
    note: "登城和烧屋依据《钟会传》。各处位置只取大概",
  },
};
