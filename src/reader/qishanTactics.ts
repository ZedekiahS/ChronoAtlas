import { locations } from "./qishanMapData.ts";
import type { QishanSide } from "./qishanTypes.ts";

// Pins use the atlas coordinates. Bends and question marks are illustrations
// in the frame, not additional locations, roads, depots or reported positions.
type Point = [number, number];
type End = keyof typeof locations | Point;
type Line = "shu" | "wei" | "feint" | "supply" | "risk" | "message";
type Note = "land" | "order" | "fog" | "danger" | "logistics";
export type Movement = { kind: Line; via: Point[] };
export type Inscription = { kind: Note; at: Point; text: string };

export function fieldAt(index: number, side: QishanSide, plan: number, probe: boolean, stores: boolean, revealed: boolean, review = false) {
  const [west, north, east, south] = [
    [104.52, 34.94, 109.65, 32.62],
    [103.62, 36.17, 109.62, 33.28],
    [104.6, 35.65, 108.52, 32.48],
    [104.6, 35.65, 108.52, 32.48],
    [104.6, 35.65, 108.52, 32.48],
    [103.66, 36.17, 108.55, 32.38],
  ][index];
  const position = ([x, y]: number[]): Point => [100 * (x - west) / (east - west), 100 * (north - y) / (north - south)];
  const point = (end: End) => typeof end === "string" ? position(locations[end]) : end;
  const moves: Movement[] = [], notes: Inscription[] = [];
  const draw = (kind: Line, ...via: End[]) => moves.push({ kind, via: via.map(point) });
  const say = (kind: Note, x: number, y: number, text: string) => notes.push({ kind, at: [x, y], text });
  // Only the current seat can run a what-if, never the historical layer.
  const trial = probe && !revealed;
  const first = plan === 0;
  const shan = "qishan", valley = "jigu", base = "hanzhong", front = "jieting";
  const path = stores ? "supply" : "shu";

  if (index === 0) {
    say("land", 17, 7, "陇 右");
    say("land", 76, 7, "关 中");
    say("land", 36, 48, "秦　岭");
    if (!revealed && first) {
      draw(path, base, [48, 60], [60, 33], [69, 29], [81, 28]);
      draw(path, base, [75, 77], [85, 60], [85, trial ? 46 : 33]);
      say("order", 51, 61, stores ? "接应后队" : "主力出斜谷");
      say("order", 81, 68, stores ? "随身口粮" : "偏师走子午");
      say(trial ? "danger" : "fog", 83, 44, trial ? "城门紧闭" : "城粮可取？");
      if (trial) draw("risk", [78, 37], [91, 37]);
    } else {
      draw(path, base, [30, 75], [16, 53], [16, 36]);
      draw(path, base, [54, 60], [54.6, 47]);
      if (!stores) draw("feint", valley, [55, 32], [60, 29]);
      say("order", 24, 66, stores ? "山路运粮" : "主力西进");
      say("order", 72, 57, stores ? "分路运粮" : "声称取郿");
      if (!revealed) {
        if (trial) draw("risk", [59, 24], [42, 9], [21, 27]);
        say(trial ? "danger" : "fog", 39, 18, trial ? "魏军西援" : "援军去向？");
      }
    }
  } else if (index === 1) {
    const wei = side === "rui";
    say("land", 32, 8, "陇　右");
    say("land", 85, 46, "关 中");
    if (revealed) {
      say("order", 75, 35, "张郃奉命迎击");
      if (stores) draw("supply", shan, [30, 55]);
    } else if (wei) {
      draw(stores ? "supply" : "wei", "changan", [74, 66]);
      if (!first) draw(stores ? "supply" : "wei", [79, 62], [63, 45], [42, 47]);
      say("order", 75, 27, first ? "留兵关中" : stores ? "分粮向西" : "分兵西援");
      say(trial ? "danger" : "fog", first ? 32 : 43, first ? 32 : 91,
        trial ? first ? "西线告急" : "谷口增兵" : first ? "守军能撑多久？" : "谷中虚实？");
      if (trial && !first) draw("risk", [56, 86], [62, 76], [67, 70]);
      if (trial && first) draw("risk", shan, [21, 50], [15, 32]);
    } else {
      if (first) {
        draw(path, shan, [16, 48], [14, 31]);
        draw(path, shan, [30, 55]);
        draw(path, shan, [46, 50], [54, 33]);
      } else draw(path, shan, [40, 59], [46, 52]);
      say("order", 21, 90, first ? stores ? "分路送粮" : "三路接应" : stores ? "军粮集中" : "合兵待援");
      say(trial ? "danger" : "fog", 76, 30,
        trial ? first ? "城门未开" : "魏军绕行" : first ? "谁肯开城？" : "援军从何来？");
      if (trial) {
        if (first) draw("risk", [25, 44], [35, 44]);
        else draw("risk", [80, 50], [74, 33], [59, 27]);
      }
    }
  } else if (index <= 4) {
    say("land", 40, 69, "秦　岭");
    // The appointment record concerns only the vanguard. The hypothetical
    // rear supply link is not a second troop movement on that record.
    if (!revealed) draw("supply", base, [33, 73], [19, 51]);
    else if (index > 2) draw("shu", base, [33, 73], [19, 51]);
    const broken = index === 4 && (side === "ping" || revealed);
    if (broken) draw("shu", front, [30, 32], [23, 41]);
    else draw(stores ? "supply" : "shu", shan, [28, 37], [34, 26]);
    if (index === 2 && !revealed) {
      const officer = ["马谡", "魏延", "吴壹"][plan];
      say("order", 13, 12, "拟派" + officer);
      if (first) draw("message", [18, 40], [17, 21], [30, 21]);
      if (plan === 1) draw("message", front, [52, 24], [56, 30]);
      if (plan === 2) {
        draw("message", [53, 39], [41, 23]);
        draw("message", [13, 26], [30, 21]);
      }
      say(trial ? "danger" : "fog", 69, 19, (trial
        ? ["军令迟到", "前将追出", "各营失联"]
        : ["回令几时到？", "追到何处？", "能否会齐？"])[plan]);
      if (trial) {
        if (first) draw("risk", [12, 30], [23, 30]);
        if (plan === 1) draw("risk", [55, 30], [66, 37]);
        if (plan === 2) draw("risk", [42, 38], [52, 30]);
      }
      say("order", 61, 51, stores ? "前军接粮" : ["传令往返", "追击界限", "诸营会合"][plan]);
    } else {
      say("order", 58, 32, broken ? "接应散兵" : index === 2 ? "前军出迎" : "前军屏护");
      if (index > 2) draw(path, base, [66, 68], [69, 56]);
      if (!revealed) say("fog", 71, 14, side === "he" ? "蜀援未明" : broken ? "追兵未明" : "魏军动向？");
    }
  } else {
    // The sixth order is about command responsibility after the retreat.
    // No personnel decision may reroute the column or restore lost territory.
    draw(path, shan, [41, 69], [63, 81]);
    draw(path, valley, [74, 73], [70, 78]);
    say("land", 46, 62, "秦　岭");
    say("order", 35, 79, stores ? "安置家口" : "主力南还");
    if (review) {
      draw("message", base, [19, 73], [32, 53]);
      draw("message", shan, [46, 43], [47, 35]);
      draw("message", base, [86, 76], [78, 60]);
    } else if (!revealed) {
      draw("message", front, [58, 44], [66, 76]);
      say("order", 46, 92, first ? "撤权留任" : "移交军务");
      say(trial ? "danger" : "fog", 72, 23, trial ? first ? "诸将不服" : "幕府缺人" : first ? "军令有信？" : "谁来接手？");
      if (trial) draw("risk", [55, 60], [66, 54]);
    }
  }
  return { moves, notes, position };
}
