import { begin, itinerary, scene, type Progress, type Reference } from "./liuBei208.ts";
import type { BattleCursor, BattleSide, JourneyMode } from "./liuBeiItinerary.ts";
import { redCliffsStory } from "./redCliffsStory.ts";
import { ZHOU_HEARD, recallChoice } from "./chaisang.ts";
import { askChoice, judgeChoice } from "./jiangling.ts";
import { weighings as retreatWeighings, type Retreat } from "./retreat.ts";
import { judgments, probes, type Bank } from "./fire.ts";
import { weighings as siegeWeighings, type Camp } from "./siege.ts";
import type { Question } from "./battleProgress.ts";
import pack from "../../data/reader-releases/red-cliffs-208-209.v3.json" with { type: "json" };

export const parties = {
  liu: { name: "刘备", color: "#ffcf60", mode: "208" },
  cao: { name: "曹操", color: "#ff896a", mode: "cao-cao" },
  sun: { name: "孙权", color: "#59ebcd", mode: "sun-quan" },
} as const;

// The first four questions and answers are shared with the personal journeys.
// Neither the selected viewpoint nor the stop in the URL carries a user's answer.
const entries: Record<BattleSide, Record<number, number>> = {
  liu: { 31: 0, 32: 0, 33: 0, 34: 1, 35: 1, 36: 3, 37: 3, 38: 4, 39: 5, 40: 5 },
  cao: { 12: 0, 13: 2, 14: 4 },
  sun: { 3: 3, 4: 5 },
};

export function battleEntry(state: Progress): BattleCursor | null {
  const { mode, index } = state;
  const side = mode === "cao-cao" ? "cao" : mode === "sun-quan" ? "sun" : "liu";
  const stage = entries[side][itinerary(mode).stops[index].seq];
  if (stage == null) return null;
  return { mode: "red-cliffs", index: stage, side: state.atCourt ? "sun" : side };
}

function station(mode: JourneyMode, seq: number) {
  if (mode === "208" && seq === 40) mode = "core"; // 公安 belongs to the 209 main route.
  const index = itinerary(mode).stops.findIndex(stop => stop.seq === seq);
  return scene(begin(mode, index));
}

function choice(side: BattleSide, seq: number) {
  const { choiceId, decision } = station(parties[side].mode, seq);
  return { side, choiceId, decision: decision! };
}
const choices = [choice("liu", 33), choice("liu", 34), choice("cao", 13), choice("sun", 3)];
type Seat = {
  side: BattleSide; name: string; title: string; id: string; question: string;
  options: readonly { label: string; reason: string }[]; historical: string; speaker: string;
};
export const stages = redCliffsStory.map(({ seats, ...story }, index) => ({
  ...story, seats: seats as readonly Seat[] | undefined, choice: index < choices.length ? choices[index] : null,
}));

/** Everything the reader can be asked in this battle. */
export const questions: Question[] = [
  ...stages.flatMap(({ choice, seats }) => [...choice ? [{ id: choice.choiceId, options: choice.decision.options }] : [], ...seats ?? []]),
  recallChoice, { id: ZHOU_HEARD, options: [{ label: "yes" }] }, askChoice, judgeChoice,
  ...Object.values(probes), ...Object.values(judgments),
  ...[...Object.values(retreatWeighings), ...Object.values(siegeWeighings)].flatMap(({ probe, forecast }) => [probe, forecast]),
];

export function waitingForDecision(index: number, answers: Progress["answers"]) {
  const { choice, seats } = stages[index];
  return choice ? !answers[choice.choiceId] : Boolean(seats?.some(seat => !answers[seat.id]));
}

// A choice belongs to the decision maker even when another side is selected.
export function decisionResult(index: number, answers: Progress["answers"]) {
  const choice = stages[index].choice;
  if (!choice || !answers[choice.choiceId]) return null;
  const answer = answers[choice.choiceId];
  return {
    name: parties[choice.side].name,
    picked: answer === "skip" ? null : answer,
    historical: choice.decision.options.find(option => option.chosen)!.label,
  };
}

// A link into 209 can reach the ending without any decisions. Keep both
// banks' evidence sealed even when only one of the two decisions is pending.
export function recapDecisions(answers: Progress["answers"]) {
  return stages.flatMap<{
    index: number; id: string; title: string; side: BattleSide; name: string;
    result: { name: string; picked: string | null; historical: string | null } | null;
  }>(({ title, choice, seats }, index) => {
    if (choice) return [{ index, id: choice.choiceId, title, side: choice.side, name: parties[choice.side].name, result: decisionResult(index, answers) }];
    return (seats ?? []).map(({ id, name, side, title, historical }) => ({
      index, id, title, side, name,
      result: answers[id] ? {
        name, picked: answers[id] === "skip" ? null : answers[id],
        historical: waitingForDecision(index, answers) ? null : historical,
      } : null,
    }));
  });
}

export function quoteSource(index: number, side: BattleSide, excerpt: string) {
  const matches = evidenceFor(index, side).filter(({ ref, fromPack }) => !fromPack && ref.excerpt?.includes(excerpt));
  if (matches.length !== 1) throw new Error(`Expected one passage for act ${index + 1}, ${side}: ${excerpt}`);
  return matches[0].ref;
}

export function choiceReason(index: number, answers: Progress["answers"]) {
  const { choice, reason } = stages[index];
  const result = decisionResult(index, answers);
  if (!choice || !reason || !result) return null;
  const text = result.picked === null ? reason.skipped
    : result.picked === result.historical ? reason.historical : reason.alternative;
  // A short quote must occur in the decision maker's published evidence,
  // even after the reader switches viewpoints.
  const quotes = reason.quotes.map(({ speaker, excerpt }) =>
    ({ speaker, excerpt, ref: quoteSource(index, choice.side, excerpt) }));
  return { text, quotes };
}

export function evidenceFor(index: number, side: BattleSide) {
  return stages[index].sides[side].refs.flatMap<{ ref: Reference; fromPack: boolean }>(source => {
    if (typeof source === "string") {
      return pack.events.find(event => event.id === source)!.sourceRefs.map(ref => ({ ref, fromPack: true }));
    }
    const { stop, decision } = station(parties[source.side].mode, source.seq);
    const evidence = [
      ...stop.sourceRefs,
      ...(decision?.options.flatMap(o => o.sourceRefs) ?? []),
      ...(decision?.outcomeRefs ?? []),
      ...(stop.variants?.flatMap(v => v.versions.flatMap(version => version.sourceRefs)) ?? []),
    ];
    return source.starts.map(start => {
      const matches = evidence.filter(r => r.excerpt?.startsWith(start));
      if (matches.length !== 1) throw new Error(`Expected one passage in ${stop.id} starting with ${start}`);
      return { ref: matches[0], fromPack: false };
    });
  });
}

// Reuse the point estimates from the walks. The river reach and commandery
// are area symbols only. Neither is a stop in a personal itinerary.
function point(side: BattleSide, seq: number): [number, number] {
  const { lon, lat } = station(parties[side].mode, seq).stop.place.point!;
  return [lon, lat];
}
export const places = {
  xinye: point("cao", 12), xiangyang: point("liu", 32), dangyang: point("liu", 33),
  jiangling: point("cao", 13), xiakou: point("liu", 36), chaisang: point("sun", 3),
  fankou: point("liu", 37), gongan: point("liu", 40), reach: [113.65, 29.88],
  nanjun: [112.94, 29.78],
  // 《鲁肃传》只说周瑜受使至鄱阳。这里示意鄱阳县一带。
  poyang: [116.67, 29],
  // Estimates near 南阳 and 宜昌. Each is drawn only when its scene needs it.
  wan: [112.53, 33], yiling: [111.29, 30.7],
} satisfies Record<string, [number, number]>;
type Place = keyof typeof places;
export type Movement = {
  party: BattleSide; from: Place; to: Place; bend: number; envoy?: boolean;
  after?: boolean;
};
const advanceEast: Movement = { party: "cao", from: "jiangling", to: "reach", bend: .55 };
const embassy: Movement = { party: "liu", from: "xiakou", to: "chaisang", bend: -.33, envoy: true };
const relief: Movement = { party: "sun", from: "chaisang", to: "fankou", bend: .32 };
const movements: Movement[][] = [
  [
    { party: "liu", from: "xiangyang", to: "dangyang", bend: .35 },
    { party: "cao", from: "xinye", to: "xiangyang", bend: -.18 },
    { party: "sun", from: "xiakou", to: "dangyang", bend: .6, envoy: true, after: true },
    { party: "cao", from: "xiangyang", to: "dangyang", bend: -.38, after: true },
  ],
  [
    { party: "cao", from: "xiangyang", to: "dangyang", bend: -.38 },
    { party: "sun", from: "xiakou", to: "dangyang", bend: .58, envoy: true },
    { party: "liu", from: "dangyang", to: "xiakou", bend: .6, after: true },
  ],
  [
    { party: "cao", from: "dangyang", to: "jiangling", bend: .11 },
    { party: "liu", from: "dangyang", to: "xiakou", bend: .6 },
    embassy, { ...advanceEast, after: true },
  ],
  [advanceEast, embassy, { ...relief, after: true }],
  [
    advanceEast, relief,
    { party: "liu", from: "fankou", to: "reach", bend: .23 },
    { party: "sun", from: "fankou", to: "reach", bend: -.4 },
  ],
  [
    { party: "cao", from: "reach", to: "jiangling", bend: .34 },
    { party: "sun", from: "reach", to: "jiangling", bend: -.36 },
    // 《先主传》只记追至南郡。另立公安营在后，不能用它代替追击终点。
    { party: "liu", from: "reach", to: "nanjun", bend: -.47 },
    { party: "sun", from: "jiangling", to: "yiling", bend: .3, after: true },
  ],
];

const summons: Movement = { party: "sun", from: "chaisang", to: "poyang", bend: -.2, envoy: true };
const homecoming: Movement = { party: "sun", from: "poyang", to: "chaisang", bend: .2, envoy: true };
// The four Chaisang shots add one party at a time, as Sun Quan learns of it.
export function chaisangRoutes(shot: number, zhou: "away" | "summoned" | "back"): Movement[] {
  return [
    advanceEast,
    ...(shot > 0 ? [embassy] : []),
    ...(zhou === "summoned" ? [summons] : zhou === "back" ? [homecoming] : []),
  ];
}
// Longitude, latitude and width of the map view for each shot. The first pans
// downstream from Jiangling before it settles on Chaisang. A shared view is at least 8 wide.
export const panStart: [number, number, number] = [112.5, 30.3, 8];
export const chaisangFrames: [number, number, number][] = [
  [115.1, 30.15, 8], [114.95, 30.1, 9.8], [116.5, 30, 8], [114.95, 30.1, 9.8],
];


const south: Movement = { party: "cao", from: "xiangyang", to: "dangyang", bend: -.38 };
const seizure: Movement = { party: "cao", from: "dangyang", to: "jiangling", bend: .11 };
const flight: Movement = { party: "liu", from: "dangyang", to: "xiakou", bend: .6 };
// At Jiangling Cao Cao knows that Liu Bei fled east. He has no word yet of any envoy.
export function jianglingRoutes(shot: number): Movement[] {
  return [seizure, ...(shot === 0 ? [south] : []), ...(shot > 1 ? [flight] : [])];
}
// The opening follows the chase south from Xiangyang.
export const jianglingStart: [number, number, number] = [112.2, 31.7, 8];
export const jianglingFrames: [number, number, number][] = [
  [112.7, 30.5, 8], [112.7, 30.75, 8.6], [114, 30.2, 9.8], [113.5, 30.3, 9.8],
];

// Act five has a film for each bank. The south sails up from Chaisang, the north down from Jiangling.
export const fireCameras: Record<"south" | "north", { start: [number, number, number]; frames: [number, number, number][] }> = {
  south: { start: [115.3, 30.1, 8], frames: [[113.9, 30.05, 8], [113.7, 29.95, 8], [113.7, 29.95, 8], [113.9, 30.1, 9.8]] },
  north: { start: [112.5, 30.3, 8], frames: [[113.5, 30.05, 8], [113.6, 29.95, 8], [113.6, 29.95, 8], [113.5, 30.1, 9.8]] },
};

// Cao Cao knows his own march. Where the allies gathered downstream waits for the reveal.
export function fireRoutes(side: BattleSide, revealed: boolean): Movement[] {
  return side === "cao" && !revealed ? [advanceEast] : movements[4];
}

const news: Movement = { party: "cao", from: "wan", to: "xinye", bend: -.18 };
// At Dangyang Liu Bei has only heard that Cao Cao reached 宛.
export function dangyangRoutes(shot: number): Movement[] {
  return shot === 0 ? [news] : [news, movements[0][0]];
}
export function changbanRoutes(shot: number): Movement[] {
  return shot < 2 ? [south] : [south, movements[1][1]];
}
const [retreat, assault, pursuit] = movements[5];
// The relief of 夷陵 waits for the reveal. Before it, the map shows only the town.
export function siegeRoutes(camp: Camp): Movement[] {
  return camp === "outside" ? [retreat, assault, pursuit] : [assault];
}

type Camera = [number, number, number];
export type Council = Retreat | "jiangling" | "chaisang" | Bank | Camp;
/** Every seat with a film: its act, its side, and the camera for the opening and each shot. */
export const councils: Record<Council, { index: number; side: BattleSide; start: Camera; frames: Camera[] }> = {
  dangyang: { index: 0, side: "liu", start: [112.5, 32.6, 8], frames: [[112.3, 31.8, 8], [112.2, 31.4, 8], [112.3, 31, 8.6], [112.5, 31.2, 9.8]] },
  changban: { index: 1, side: "liu", start: [112.1, 31.9, 8], frames: [[112.2, 30.9, 8], [112.3, 30.9, 8], [113.2, 30.8, 9.8], [113, 30.6, 9.8]] },
  jiangling: { index: 2, side: "cao", start: jianglingStart, frames: jianglingFrames },
  chaisang: { index: 3, side: "sun", start: panStart, frames: chaisangFrames },
  south: { index: 4, side: "sun", ...fireCameras.south },
  north: { index: 4, side: "cao", ...fireCameras.north },
  outside: { index: 5, side: "sun", start: [113.6, 30, 8], frames: [[112.5, 30.2, 8], [111.9, 30.4, 8], [112.2, 30.3, 8], [112.6, 30.2, 8.8]] },
  inside: { index: 5, side: "cao", start: [113.6, 30, 8], frames: [[112.4, 30.3, 8], [112.4, 30.3, 8], [112.4, 30.3, 8], [112.5, 30.2, 8.6]] },
};
export function councilAt(index: number, side: BattleSide) {
  return (Object.keys(councils) as Council[]).find(id => councils[id].index === index && councils[id].side === side) ?? null;
}

/** `zhou` tells the Chaisang council where Zhou Yu is. */
export type BattleFilm = { council: Council; shot: number; skipped: boolean; zhou: "away" | "summoned" | "back" };
export function filmRoutes({ council, shot, zhou }: BattleFilm): Movement[] {
  switch (council) {
    case "dangyang": return dangyangRoutes(shot);
    case "changban": return changbanRoutes(shot);
    case "jiangling": return jianglingRoutes(shot);
    case "chaisang": return chaisangRoutes(shot, zhou);
    case "outside": case "inside": return siegeRoutes(council);
    default: return fireRoutes(councils[council].side, false);
  }
}

export function routesFor(index: number, revealed: boolean) {
  return movements[index].filter(m => !m.after || revealed);
}

export function directionFor(index: number, side: BattleSide, revealed: boolean) {
  const lines = [
    { liu: "刘备出襄阳，向南撤至当阳", cao: revealed ? "曹操轻骑追至长坂" : "曹军自新野南下襄阳", sun: revealed ? "鲁肃从夏口西迎刘备" : "鲁肃奉命西行，探问荆州" },
    { liu: revealed ? "刘备转向汉津，会军至夏口" : "长坂兵败，去向未定", cao: "曹军从襄阳追至长坂", sun: "鲁肃从夏口西迎刘备" },
    { liu: "诸葛亮东赴柴桑，刘备留在江夏", cao: revealed ? "曹军从江陵顺江东下" : "曹操进占江陵，去留未定", sun: revealed ? "孙权在柴桑，曹军正顺江东下" : "孙权坐镇柴桑，关注荆州局势" },
    { liu: "诸葛亮出使，刘备在樊口候船", cao: "曹军从江陵向东进兵", sun: revealed ? "周瑜、程普领水军西迎" : "孙权在柴桑听取战和两议" },
    { liu: "刘备与吴军并进，西迎曹军", cao: "曹军东下，初战后退至北岸", sun: "周瑜、程普率军西进，孙权未亲征赤壁" },
    { liu: revealed ? "刘备追到南郡，后在公安立营" : "刘备追到南郡，与周瑜会合", cao: revealed ? "曹仁先守江陵，撤出后周瑜进驻" : "曹操北还，曹仁留守江陵", sun: "周瑜向西攻江陵，孙权另围合肥" },
  ];
  return lines[index][side];
}
