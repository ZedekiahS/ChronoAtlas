import type { ChinaMapLocation } from "./navigation";
import type { QishanSide } from "./qishanTypes";

// Keep the map URL usable before the narrative and source texts are loaded.
// One year can contain several stops. Dates here are the map frame, e.g.
// Jiameng is dated to the decision in 212, not to the arrival in 211.
export const coreYears = [
  184, 191, 194, 199, 200, 201, 207, 208, 208, 208,
  209, 210, 211, 212, 214, 219, 219, 221, 222, 223,
];
export const mainRoutes = ["core", "cao-cao", "sun-quan"] as const;
export type MainRoute = typeof mainRoutes[number];
export type JourneyMode = MainRoute | "208";
export type JourneyCursor = { mode: JourneyMode; index: number };
export const battleYears = [208, 208, 208, 208, 208, 209];
export const sides = ["liu", "cao", "sun"] as const;
export type BattleSide = typeof sides[number];
export type BattleCursor = { mode: "red-cliffs"; index: number; side: BattleSide };
export const guanduSides = ["yuan", "cao", "liu"] as const;
export type GuanduSide = typeof guanduSides[number];
export type GuanduCursor = { mode: "guandu"; index: number; side: GuanduSide };
// Each act of 夷陵 belongs to whoever decides in it. Only the fifth has two seats.
export const yilingYears = [221, 221, 222, 222, 222, 222, 222];
export type YilingSide = "liu" | "sun";
export const yilingSeats: readonly YilingSide[][] = [["liu"], ["sun"], ["liu"], ["sun"], ["sun", "liu"], ["sun"], ["sun"]];
export type YilingCursor = { mode: "yiling"; index: number; side: YilingSide };
// 襄樊与荆州. All six acts fall within one year.
export type JingzhouCursor = { mode: "jingzhou"; index: number; side: BattleSide };
export const hanzhongYears = [215, 217, 218, 219, 219, 219];
export const hanzhongSeats = ["cao", "liu", "liang", "liu", "cao", "liu"] as const;
export type HanzhongCursor = { mode: "hanzhong"; index: number; side: typeof hanzhongSeats[number] };
export const hanzhongAt = (index: number): HanzhongCursor => ({ mode: "hanzhong", index, side: hanzhongSeats[index] });
export const qishanSeats: readonly QishanSide[][] = [["liang"], ["liang", "rui"], ["liang"], ["su", "ping"], ["he", "ping"], ["liang"]];
export type QishanCursor = { mode: "qishan"; index: number; side: QishanSide };
export const qishanAt = (index: number, side = qishanSeats[index][0]): QishanCursor => ({ mode: "qishan", index, side });
// The first act opens before the new year of 249, when the emperor had not yet left the city.
export const gaopingYears = [248, 249, 249, 249];
export const gaopingSides = ["shuang", "yi"] as const;
export type GaopingSide = typeof gaopingSides[number];
export type GaopingCursor = { mode: "gaoping"; index: number; side: GaopingSide };
// 263 on the map already shows the handover, so the first five acts are drawn on the year before the war.
export const shuYears = [262, 262, 262, 262, 262, 264, 264];
export const shuSeatKeys = [
  ["liu-shan"], ["jiang-wei", "zhuge-xu"], ["deng-ai"], ["zhuge-zhan", "deng-ai-mianzhu"],
  ["liu-shan-court", "jiang-wei-jiange"], ["deng-ai-chengdu"], ["zhong-hui", "jiang-wei-chengdu"],
] as const satisfies readonly (readonly string[])[];
export type ShuSeat = typeof shuSeatKeys[number][number];
export type ShuCursor = { mode: "shu-fall"; index: number; side: ShuSeat };
export const battleActs = {
  guandu: 6, "red-cliffs": battleYears.length, jingzhou: 6, yiling: yilingYears.length,
  gaoping: gaopingYears.length, "shu-fall": shuYears.length, hanzhong: hanzhongYears.length,
  qishan: qishanSeats.length,
};
export type MapJourney = JourneyCursor | BattleCursor | GuanduCursor | JingzhouCursor | YilingCursor | GaopingCursor | ShuCursor | HanzhongCursor | QishanCursor;
export type JourneyEntry = MainRoute | keyof typeof battleActs;

export const journeys = {
  core: { name: "刘备", slug: "liu-bei-core", years: coreYears },
  "208": { name: "刘备", slug: "liu-bei", years: Array<number>(9).fill(208) },
  "cao-cao": { name: "曹操", slug: "cao-cao", years: [
    189, 190, 192, 194, 196, 197, 198, 199, 200, 204,
    207, 208, 208, 208, 211, 213, 215, 216, 219, 220,
  ] },
  "sun-quan": { name: "孙权", slug: "sun-quan", years: [
    200, 203, 208, 208, 210, 211, 213, 214, 215, 215,
    219, 221, 222, 228, 229, 229, 233, 234, 250, 252,
  ] },
};

// The topic opens a complete biography. From the map, start at the first
// recorded stop in that year, never interpolate a location between stops.
export function journeyEntry(mode: JourneyEntry, year?: number): MapJourney {
  if (mode === "qishan") return qishanAt(0);
  if (mode === "hanzhong") return hanzhongAt(year == null ? 0 : Math.max(0, hanzhongYears.indexOf(year)));
  if (mode === "guandu") return { mode, index: 0, side: "cao" };
  if (mode === "jingzhou") return { mode, index: 0, side: "liu" };
  if (mode === "gaoping") return { mode, index: year == null ? 0 : Math.max(0, gaopingYears.indexOf(year)), side: "shuang" };
  if (mode === "shu-fall") return { mode, index: 0, side: "liu-shan" };
  if (mode === "red-cliffs") return { mode, index: year == null ? 0 : Math.max(0, battleYears.indexOf(year)), side: "liu" };
  if (mode === "yiling") {
    const index = year == null ? 0 : Math.max(0, yilingYears.indexOf(year));
    return { mode, index, side: yilingSeats[index][0] };
  }
  if (mode === "core" && year === 208) return { mode: "208", index: 0 };
  return { mode, index: year == null ? 0 : Math.max(0, journeys[mode].years.indexOf(year)) };
}

// Both biographies have one 200 stop, at Ye and Guandu respectively.
export function guanduFromWalk(cursor: JourneyCursor): GuanduCursor | null {
  if ((cursor.mode !== "core" && cursor.mode !== "cao-cao") || journeyYear(cursor) !== 200) return null;
  return { mode: "guandu", index: 0, side: cursor.mode === "core" ? "liu" : "cao" };
}

// The last walks of both sides pass through the campaign in 221 and 222.
export function yilingFromWalk(cursor: JourneyCursor): YilingCursor | null {
  const year = journeyYear(cursor);
  if ((cursor.mode !== "core" && cursor.mode !== "sun-quan") || !yilingYears.includes(year)) return null;
  const side = cursor.mode === "core" ? "liu" : "sun";
  const index = yilingYears.findIndex((at, i) => at === year && yilingSeats[i].includes(side));
  return { mode: "yiling", index, side };
}

// Dingjun is the spring battle, not the autumn investiture. Cao Cao has a
// second link at his last Hanzhong stop because his account continues at Fan.
export function hanzhongFromWalk({ mode, index }: JourneyCursor): HanzhongCursor | null {
  if (mode === "core" && index === 15) return hanzhongAt(3);
  if (mode === "cao-cao" && index === 16) return hanzhongAt(0);
  if (mode === "cao-cao" && index === 18) return hanzhongAt(4);
  return null;
}

// 襄樊 begins in the autumn of 219. Liu Bei's walk reaches it at Mianyang, where he became king, and not at
// Dingjun in the spring. Sun Quan takes his seat in the fourth act, where he decides about the alliance.
export function jingzhouFromWalk({ mode, index }: JourneyCursor): JingzhouCursor | null {
  if (mode === "core" && index === 16) return { mode: "jingzhou", index: 0, side: "liu" };
  if (mode === "cao-cao" && index === 18) return { mode: "jingzhou", index: 1, side: "cao" };
  if (mode === "sun-quan" && index === 10) return { mode: "jingzhou", index: 3, side: "sun" };
  return null;
}

export function journeyYear({ mode, index }: MapJourney) {
  if (mode === "qishan") return 228;
  if (mode === "hanzhong") return hanzhongYears[index];
  if (mode === "yiling") return yilingYears[index];
  if (mode === "guandu") return 200;
  if (mode === "jingzhou") return 219;
  if (mode === "gaoping") return gaopingYears[index];
  if (mode === "shu-fall") return shuYears[index];
  return (mode === "red-cliffs" ? battleYears : journeys[mode].years)[index];
}

export function journeyTitle({ mode }: MapJourney) {
  if (mode === "qishan") return "第一次北伐推演";
  if (mode === "hanzhong") return "汉中之战推演";
  if (mode === "guandu") return "官渡曹袁推演";
  if (mode === "yiling") return "夷陵吴蜀推演";
  if (mode === "jingzhou") return "襄樊荆州三方推演";
  if (mode === "gaoping") return "高平陵两方推演";
  if (mode === "shu-fall") return "灭蜀之战推演";
  return mode === "red-cliffs" ? "赤壁三方推演" : journeys[mode].name + "行迹";
}

export function readJourney(params: URLSearchParams, location: Pick<ChinaMapLocation, "year" | "mapMode"> | null): MapJourney | null {
  if (!location || location.mapMode) return null;
  const journey = params.get("journey");
  const index = Number(params.get("stop") ?? 1) - 1;
  if (!Number.isInteger(index) || index < 0) return null;
  if (journey === "qishan") {
    const side = qishanSeats[index]?.find(key => key === (params.get("side") ?? qishanSeats[index][0]));
    return side && location.year === 228 ? qishanAt(index, side) : null;
  }
  if (journey === "hanzhong") {
    const side = hanzhongSeats[index];
    return side && (params.get("side") ?? side) === side && hanzhongYears[index] === location.year ? hanzhongAt(index) : null;
  }
  if (journey === "guandu") {
    const side = guanduSides.find(key => key === (params.get("side") ?? "cao"));
    return side && index < battleActs.guandu && location.year === 200 ? { mode: journey, index, side } : null;
  }
  if (journey === "jingzhou") {
    const side = sides.find(key => key === (params.get("side") ?? "liu"));
    return side && index < battleActs.jingzhou && location.year === 219 ? { mode: journey, index, side } : null;
  }
  if (journey === "gaoping") {
    const side = gaopingSides.find(key => key === (params.get("side") ?? "shuang"));
    return side && gaopingYears[index] === location.year ? { mode: journey, index, side } : null;
  }
  if (journey === "red-cliffs") {
    const side = sides.find(key => key === (params.get("side") ?? "liu"));
    return side && battleYears[index] === location.year ? { mode: journey, index, side } : null;
  }
  if (journey === "yiling") {
    const side = yilingSeats[index]?.find(key => key === (params.get("side") ?? yilingSeats[index][0]));
    return side && yilingYears[index] === location.year ? { mode: journey, index, side } : null;
  }
  if (journey === "shu-fall") {
    const keys: readonly ShuSeat[] = shuSeatKeys[index] ?? [];
    const side = keys.find(key => key === (params.get("side") ?? keys[0]));
    return side && shuYears[index] === location.year ? { mode: journey, index, side } : null;
  }
  const mode = journey === "liu-bei" ? "208" : mainRoutes.find(key => journeys[key].slug === journey);
  if (!mode) return null;
  if (index >= journeys[mode].years.length) return null;
  return journeyYear({ mode, index }) === location.year ? { mode, index } : null;
}

/** Back returns to the act before, and from the first act to where the reader came from. A walk stays one entry. */
export function needsJourneyEntry(from: MapJourney | null, to: MapJourney | null): boolean {
  if (!from || !to) return from !== to;
  return ("side" in from || "side" in to) && (from.mode !== to.mode || from.index !== to.index);
}

export function journeyQuery(cursor: MapJourney) {
  if ("side" in cursor) return "&journey=" + cursor.mode + "&stop=" + (cursor.index + 1) + "&side=" + cursor.side;
  const { mode, index } = cursor;
  if (mode === "208" && !index) return "&journey=liu-bei";
  return "&journey=" + journeys[mode].slug + "&stop=" + (index + 1);
}
