import type { GuanduCursor, GuanduSide } from "./liuBeiItinerary.ts";
import type { Film } from "./guanduFilms.ts";
import { factionById } from "./factions.ts";
import cao from "../../data/person-trajectories/cao-cao.v1.json" with { type: "json" };
import liu from "../../data/person-trajectories/liu-bei.v1.json" with { type: "json" };

// In 200 the controller ID 蜀汉 is displayed as 刘备 on the annual map.
export const guanduColors = {
  cao: factionById("曹操")!.color!,
  yuan: factionById("袁绍")!.color!,
  liu: factionById("蜀汉")!.color!,
};

// At battle zoom the upstream line ends a few pixels before the hand-traced
// Han course begins. Join just the two endpoints in this overlay.
export const guanduRiverJoin: [[number, number], [number, number]] = [[113.666, 34.908], [113.7, 34.92]];

// Leave the east free for the inset and keep the southern theatre visible.
const night: [number, number, number] = [115.25, 34.24, 9.25];
const frames: [number, number, number][] = [
  [115.85, 35.65, 12.8], [114.35, 35.26, 8], [114.35, 35.26, 8],
  [114.3, 34.05, 8.5], night, night,
];
export function guanduFrame(index: number): [number, number, number] {
  return frames[index];
}

// Never project a camp, a night trail or a crossing as a surveyed site.
// The geography and the historical layers used here are in docs/guandu-geography.md.
function station(trajectory: typeof cao | typeof liu, seq: number): [number, number] {
  const { lon, lat } = trajectory.stops.find(stop => stop.seq === seq)!.place.point!;
  return [lon, lat];
}

export const guanduPlaces = {
  guandu: station(cao, 9), xu: station(cao, 8), ye: station(liu, 24),
  pei: station(liu, 22), xiapi: station(liu, 21), pingyuan: station(liu, 23),
  runan: station(liu, 25), liyang: [114.54, 35.74], baima: [114.62, 35.5],
  yanjin: [114.25, 35.3], south: [114.25, 35.15],
} satisfies Record<string, [number, number]>;

type Place = keyof typeof guanduPlaces;
export type GuanduMark = {
  at: Place; label: string; dock: "top" | "bottom" | "left" | "right";
  side?: GuanduSide; town?: boolean; front?: boolean;
};
export function guanduLabelBox({ label, dock, front }: GuanduMark) {
  // Both banners share one nameplate above the approximate point. Their
  // screen positions must never turn into separate geographic locations.
  if (front) return { width: 116, height: 32, dx: 0, dy: -25 };
  const width = label.length * 13 + 14;
  const dx = dock === "left" ? -14 - width / 2 : dock === "right" ? 14 + width / 2 : 0;
  const dy = dock === "top" ? -25 : dock === "bottom" ? 25 : 0;
  return { width, height: 24, dx, dy };
}
export type GuanduMove = {
  side: GuanduSide; from: Place; to: Place; bend: number; letter?: boolean;
};

// Each turn has a separate fog boundary. Never send hidden routes to the SVG.
function guanduSketch({ index, side }: GuanduCursor, revealed: boolean, watchStep?: 0 | 1 | 2) {
  if (index < 4) return null;
  if (watchStep !== undefined) {
    const stages = index === 4 ? ["grain", "report", "raid"] as const : ["alarm", "split", "fall"] as const;
    return stages[watchStep];
  }
  if (revealed) return index === 4 ? "raid" : "fall";
  if (side === "liu") return null;
  if (index === 4) return side === "yuan" ? "grain" : "report";
  return side === "yuan" ? "alarm" : "riders";
}

/** `film` names the seat on stage. Each one shows only the marches its commander has heard of. */
export function guanduSituation(cursor: GuanduCursor, revealed: boolean, watchStep?: 0 | 1 | 2, film?: Film) {
  const marks: GuanduMark[] = [];
  const moves: GuanduMove[] = [];
  const { index } = cursor;
  if (index === 0) {
    marks.push(
      { at: "ye", label: "邺", side: "yuan", dock: "right", town: true },
      { at: "xu", label: "许", side: "cao", dock: "right", town: true },
      { at: "guandu", label: "官渡", side: "cao", dock: "top" },
      { at: "pei", label: "小沛", side: "liu", dock: "bottom" },
      { at: "xiapi", label: "下邳", dock: "bottom", town: true },
    );
    if (revealed || watchStep !== undefined || film === "rear") moves.push({ side: "cao", from: "guandu", to: "pei", bend: -.8 });
    if (revealed) {
      marks.push({ at: "pingyuan", label: "平原", dock: "right" });
      moves.push({ side: "cao", from: "pei", to: "xiapi", bend: -.45 },
        { side: "liu", from: "pei", to: "pingyuan", bend: .85 });
    }
  } else if (index === 1 || index === 2) {
    marks.push(
      { at: "liyang", label: "黎阳", side: "yuan", dock: "left" },
      { at: "baima", label: "白马", dock: "right" },
      { at: "guandu", label: "官渡", dock: "bottom" },
    );
    if (index === 1) {
      marks.push({ at: "yanjin", label: "延津", dock: "left" });
      if (film === "relief") moves.push({ side: "yuan", from: "liyang", to: "baima", bend: -.3 });
      if (!revealed && watchStep === undefined) return { marks, moves, sketch: null };
      moves.push({ side: "cao", from: "guandu", to: "yanjin", bend: -.1 });
      if (watchStep !== 0) moves.push({ side: "yuan", from: "liyang", to: "yanjin", bend: .35 });
      if (revealed) moves.push({ side: "cao", from: "yanjin", to: "baima", bend: .25 });
    } else if (index === 2) {
      marks.push({ at: "south", label: "延津南", dock: "left" });
      moves.push({ side: "cao", from: "baima", to: "south", bend: -.25 });
      if (revealed || watchStep === 1 || film === "slope") moves.push({ side: "yuan", from: "liyang", to: "south", bend: .5 });
      if (revealed) moves.push({ side: "cao", from: "south", to: "guandu", bend: .16 });
    }
  } else if (index === 3) {
    marks.push(
      { at: "guandu", label: "官渡相持", dock: "top", front: true },
      { at: "xu", label: "许", side: "cao", dock: "left", town: true },
    );
    moves.push({ side: "cao", from: "guandu", to: "xu", bend: .4, letter: true });
    if (watchStep === undefined || revealed) {
      marks.push({ at: "runan", label: "汝南一带", side: "liu", dock: "right" });
      moves.push({ side: "liu", from: "guandu", to: "runan", bend: -1.25 });
    }
  } else {
    marks.push({ at: "guandu", label: "官渡前线", dock: "top", front: true });
    if (cursor.side === "liu") {
      marks.push({ at: "xu", label: "许", side: "cao", dock: "right", town: true },
        { at: "runan", label: "汝南一带", side: "liu", dock: "left" });
    }
  }
  return { marks, moves, sketch: guanduSketch(cursor, revealed, watchStep) } as const;
}
