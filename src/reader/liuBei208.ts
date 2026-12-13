import draft from "../../data/person-trajectories/liu-bei.v1.json" with { type: "json" };
import cliffs from "../../data/reader-releases/red-cliffs-208-209.v3.json" with { type: "json" };

export type Reference = {
  sourceId: string;
  locator: string;
  excerpt?: string;
  layer?: string;
  citedWork?: string;
};
export type Decision = {
  question: string;
  options: { label: string; advocates: string; chosen: boolean; sourceRefs: Reference[] }[];
  outcome: string;
  outcomeRefs: Reference[];
  note?: string;
};

// The journey is a chapter, not all events in 208 (and not all places naming Liu Bei).
export const stops = draft.stops.filter(stop => stop.chapterId === "c5");
export const names = ["樊城", "襄阳", "当阳", "长坂", "汉津", "夏口", "樊口", "赤壁", "南郡"];
export const court = draft.offstage.find(scene => scene.id === "liu-bei-offstage-chaisang-208")!;
const seat = draft.otherSeats.find(item => item.id === "liu-bei-seat-sunquan-208")!;
export const xiakou = stops.findIndex(stop => stop.id === seat.relatedStopId);
const council = cliffs.events.find(event => event.id === court.packEvent!.eventId)!;
const sunDecision: Decision = {
  question: seat.question,
  options: seat.voices.map(voice => ({
    label: voice.stance === "迎曹" ? "接受曹操的招降" : "与刘备合兵迎战",
    advocates: voice.who,
    chosen: voice.stance === "联刘抗曹",
    sourceRefs: voice.sourceRefs,
  })),
  outcome: council.summary,
  outcomeRefs: council.sourceRefs.filter(ref => ref.sourceId === "sgz47"),
};

export function citation(ref: Reference, fromPack = false) {
  const source = (fromPack ? cliffs.sources : draft.sources).find(item => item.id === ref.sourceId)!;
  const layer = ref.layer && ref.layer !== "正文" ? " · " + ref.layer : "";
  const work = ref.citedWork ? " · " + ref.citedWork : "";
  return {
    name: "《" + source.title + "》" + source.locator + layer + work,
    url: "libraryUrl" in source ? source.libraryUrl : source.url,
  };
}

export type Progress = {
  index: number;
  atCourt: boolean;
  playing: boolean;
  answers: Record<string, string>;
  focus: number;
};
export function begin(): Progress {
  return { index: 0, atCourt: false, playing: false, answers: {}, focus: 0 };
}
export function scene(state: Progress) {
  const stop = stops[state.index];
  const id = state.atCourt ? court.id : stop.id;
  const decision: Decision | null = state.atCourt ? sunDecision : stop.decision;
  const answer = state.answers[id];
  const waiting = Boolean(decision && !answer);
  return { stop, id, decision, answer, waiting };
}
export function visit(state: Progress, index: number, atCourt = false): Progress {
  return { ...state, index, atCourt: atCourt && index === xiakou, playing: false, focus: state.focus + 1 };
}
export function answerAt(state: Progress, label: string): Progress {
  const { id } = scene(state);
  return { ...state, playing: false, answers: { ...state.answers, [id]: label } };
}
// A manual next step is always available. Automatic playback stops to let the
// reader choose or skip a decision and to offer the optional change of viewpoint.
export function advance(state: Progress): Progress {
  const end = stops.length - 1;
  if (state.index >= end) return { ...state, playing: false };
  const next = visit(state, state.index + 1);
  next.playing = state.playing && !scene(next).waiting && next.index !== xiakou && next.index < end;
  return next;
}

type Project = (lon: number, lat: number) => [number, number];
export function routeThrough(index: number, project: Project) {
  return stops.slice(0, index + 1).flatMap(({ place, id }, i) => {
    const point = place.point;
    return point ? [{ id, index: i, xy: project(point.lon, point.lat) }] : [];
  });
}

// These are camera frames, never marker coordinates. Unlocated scenes show
// the river corridor or commandery, without interpolating a site on the map.
export function camera(state: Progress, project: Project) {
  const { place, seq } = stops[state.index];
  const point = place.point;
  const [x, y] = state.atCourt ? project(115.1, 30.1)
    : point ? project(point.lon, point.lat)
    : seq === 35 ? project(113, 30.95)
    : seq === 38 ? project(113.55, 30.1)
    : project(112.08, 30.36);
  const width = state.atCourt ? 10 : !point ? 12 : 8.5;
  return [x - width / 2, y - width * .4, width, width * .8];
}
