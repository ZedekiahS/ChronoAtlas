import type { GuanduCursor, GuanduSide } from "./liuBeiItinerary.ts";
import cao from "../../data/person-trajectories/cao-cao.v1.json" with { type: "json" };
import liu from "../../data/person-trajectories/liu-bei.v1.json" with { type: "json" };

export const guanduColors = { cao: "#ff896a", yuan: "#9edcff", liu: "#ffcf60" };

// At battle zoom the upstream line ends a few pixels before the hand-traced
// Han course begins. Join just the two endpoints in this overlay.
export const guanduRiverJoin: [[number, number], [number, number]] = [[113.666, 34.908], [113.7, 34.92]];

// Keep both night scenes on the same frame, even for a side that has no
// intelligence. The eastern half has room for a non-geographic camp sketch.
const night: [number, number, number] = [115.03, 34.89, 8.5];
const frames: [number, number, number][] = [
  [115.85, 35.65, 12.8], [114.35, 35.32, 8.4], [114.35, 35.32, 8.4],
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
  side?: GuanduSide; town?: boolean;
};
export function guanduLabelBox({ label, dock }: GuanduMark) {
  const width = label.length * 13 + 14;
  const dx = dock === "left" ? -14 - width / 2 : dock === "right" ? 14 + width / 2 : 0;
  const dy = dock === "top" ? -25 : dock === "bottom" ? 25 : 0;
  return { width, dx, dy };
}
export type GuanduMove = {
  side: GuanduSide; from: Place; to: Place; bend: number; letter?: boolean;
};

// The two adjacent field camps and the grain depot are positions on the
// inset only. The panel can reveal the alarm without revealing the response.
export function guanduSketch({ index, side }: GuanduCursor, revealed: boolean) {
  if (index < 4) return null;
  const alarm = index === 5;
  if (!revealed && (side === "liu" || (!alarm && side === "yuan"))) {
    return { status: "两军相持", messenger: false, raid: false, relief: false };
  }
  return {
    status: alarm && revealed ? "乌巢失守" : alarm || revealed ? "乌巢告急" : "乌巢粮营",
    messenger: !alarm,
    raid: revealed,
    relief: revealed && alarm,
  };
}

export function guanduSituation(cursor: GuanduCursor, revealed: boolean) {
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
    moves.push({ side: "cao", from: "guandu", to: "pei", bend: -.8 });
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
      moves.push({ side: "cao", from: "guandu", to: "yanjin", bend: -.1 },
        { side: "yuan", from: "liyang", to: "yanjin", bend: .35 },
        { side: "cao", from: "yanjin", to: "baima", bend: .25 });
    } else {
      marks.push({ at: "south", label: "延津南", dock: "left" });
      moves.push({ side: "cao", from: "baima", to: "south", bend: -.25 });
      if (revealed) moves.push({ side: "yuan", from: "liyang", to: "south", bend: .5 },
        { side: "cao", from: "south", to: "guandu", bend: .16 });
    }
  } else if (index === 3) {
    marks.push(
      { at: "guandu", label: "官渡相持", dock: "right" },
      { at: "xu", label: "许", side: "cao", dock: "left", town: true },
      { at: "runan", label: "汝南一带", side: "liu", dock: "right" },
    );
    moves.push({ side: "cao", from: "guandu", to: "xu", bend: .4, letter: true },
      { side: "liu", from: "guandu", to: "runan", bend: -1.25 });
  } else {
    marks.push({ at: "guandu", label: "官渡", dock: "bottom" });
  }
  return { marks, moves, sketch: guanduSketch(cursor, revealed) };
}
