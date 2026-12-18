import { journeys, type JourneyCursor, type JourneyMode, type MainRoute } from "./liuBeiItinerary.ts";
import draft from "../../data/person-trajectories/liu-bei.v1.json" with { type: "json" };
import cao from "../../data/person-trajectories/cao-cao.v1.json" with { type: "json" };
import sun from "../../data/person-trajectories/sun-quan.v1.json" with { type: "json" };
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
  outcomeLabel?: string;
  outcomeRefs: Reference[];
  note?: string;
};

// The nine-stop chapter and the main route share three historical scenes.
export const stops = draft.stops.filter(stop => stop.chapterId === "c5");
export const names = ["樊城", "襄阳", "当阳", "长坂", "汉津", "夏口", "樊口", "赤壁", "南郡"];
export const coreStops = draft.stops.filter(stop => stop.tier === "core");
export const coreNames = ["涿郡", "平原", "小沛", "许", "邺", "新野", "隆中", "当阳", "夏口", "赤壁",
  "公安", "京口", "涪", "葭萌", "成都", "定军山", "沔阳", "成都", "猇亭", "白帝城"];

type JourneyStop = {
  id: string; seq: number; year: number; timeLabel: string; timeBasis: string; timeRef?: Reference;
  heading?: string; situation: string; decision: Decision | null; sourceRefs: Reference[];
  locationNote: string; frame?: number[];
  place: {
    point: { lon: number; lat: number; source: string } | null;
    adminThen: string | null; modern: string | null; adminNote?: string; adminRefs?: Reference[];
  };
  variants?: { point: string; versions: { says: string; sourceRefs: Reference[] }[] }[];
};

const routes: Record<JourneyMode, { stops: JourneyStop[]; names: string[] }> = {
  core: { stops: coreStops, names: coreNames },
  "208": { stops, names },
  "cao-cao": { stops: cao.stops, names: cao.stops.map(stop => stop.shortName) },
  "sun-quan": { stops: sun.stops, names: sun.stops.map(stop => stop.shortName) },
};
export function itinerary(mode: JourneyMode) { return routes[mode]; }

// Deliberate narrative links, keyed by the source sequence within each
// biography. Being in the same year does not imply a meeting or a shared site.
const crossings: { title: string; seq: Partial<Record<MainRoute, number>> }[] = [
  { title: "徐州之争", seq: { core: 11, "cao-cao": 4 } },
  { title: "刘备离许", seq: { core: 20, "cao-cao": 8 } },
  { title: "官渡前后", seq: { core: 24, "cao-cao": 9 } },
  { title: "北征与袭许之议", seq: { core: 30, "cao-cao": 11 } },
  { title: "曹军南下", seq: { core: 33, "cao-cao": 12 } },
  { title: "江东议战", seq: { core: 36, "cao-cao": 13, "sun-quan": 3 } },
  { title: "赤壁交锋", seq: { core: 38, "cao-cao": 14 } },
  { title: "京口相会", seq: { core: 41, "sun-quan": 5 } },
  { title: "濡须相持", seq: { "cao-cao": 16, "sun-quan": 7 } },
  { title: "汉中战事与荆州议和", seq: { "cao-cao": 17, "sun-quan": 9 } },
  { title: "汉中之争", seq: { core: 55, "cao-cao": 19 } },
  { title: "夷陵之后", seq: { core: 62, "sun-quan": 13 } },
];

export function companions({ mode, index }: JourneyCursor) {
  const from = mode === "208" ? "core" : mode;
  const seq = routes[mode].stops[index].seq;
  const link = crossings.find(row => row.seq[from] === seq);
  if (!link) return [];
  return (Object.keys(link.seq) as MainRoute[]).filter(key => key !== from).map(key => {
    const target = routes[key].stops.findIndex(stop => stop.seq === link.seq[key]);
    return { mode: key, index: target, title: link.title, place: routes[key].names[target] };
  });
}

export const court = draft.offstage.find(scene => scene.id === "liu-bei-offstage-chaisang-208")!;
const council = cliffs.events.find(event => event.id === court.packEvent!.eventId)!;
export const xiakou = stops.findIndex(stop => stop.seq === 36);

type Viewpoint = {
  id: string;
  author: string;
  where: string;
  heading: string;
  situation: string;
  decision: Decision;
};

function viewpoint(seq: number, heading: string, situation: string, labels: [string, string], chosen: number): Viewpoint {
  const stop = coreStops.find(item => item.seq === seq)!;
  const seat = draft.otherSeats.find(item => item.relatedStopId === stop.id)!;
  // In Xu and Jingkou two voices favor the same course. Keep all their evidence.
  const groups = [seat.voices.slice(0, -1), seat.voices.slice(-1)];
  return {
    id: seq === 36 ? court.id : seat.id, author: seat.seat, where: seat.where, heading, situation,
    decision: {
      question: seat.question,
      options: groups.map((group, i) => ({
        label: labels[i],
        advocates: seq === 30 && i === 1 ? "郭嘉对刘表的预判" : group.map(voice => voice.who).join("、"),
        chosen: i === chosen,
        sourceRefs: group.flatMap(voice => voice.sourceRefs),
      })),
      outcome: seq === 36 ? council.summary : seat.outcome,
      // The guest's voices already cite Zhou Yu and Lu Su. Keep the dispatch
      // first, then show the two arguments Zhuge Liang made to Sun Quan.
      outcomeRefs: seq === 36 ? [
        ...council.sourceRefs.filter(ref => ref.sourceId === "sgz47"),
        ...council.sourceRefs.filter(ref => ref.sourceId === "sgz35"),
      ] : seat.noteRefs ?? [],
      note: seq === 30 ? "郭嘉在曹操一方预判刘表不会出兵，并非当面劝谏刘表。刘表事后悔恨一说见裴注引《汉晋春秋》。" : seat.note,
    },
  };
}

const viewpoints = new Map([
  [20, viewpoint(20, "去留之议", "截击袁术的命令已下，军队也交给了刘备。程昱、郭嘉这时才听到消息，担心刘备从此脱离控制。", ["派人追回刘备", "照原命放行"], 0)],
  [30, viewpoint(30, "北方的空隙", "刘备驻在新野，向刘表献上一计。此时曹操的主力远在北方。", ["听从刘备，出兵袭许", "留守荆州"], 1)],
  [36, viewpoint(36, "江东议战", "诸葛亮随鲁肃前来。刘备仍在江夏，等候江东的消息。曹操得到荆州水军，江东的长江之险还能倚靠吗？", ["迎曹操，不战", "与刘备合兵迎战"], 1)],
  [41, viewpoint(41, "江东的客人", "刘备到了京口。周瑜担心他不会久居人下，鲁肃却看重与他联手牵制曹操的机会。", ["把刘备留在吴地", "不扣留，继续联手"], 1)],
]);

const bibliography = [...draft.sources, ...cao.sources, ...sun.sources];
export function citation(ref: Reference, fromPack = false) {
  const source = (fromPack ? cliffs.sources : bibliography).find(item => item.id === ref.sourceId)!;
  const layer = ref.layer && ref.layer !== "正文" ? " · " + ref.layer : "";
  const work = ref.citedWork ? " · " + ref.citedWork : "";
  return {
    name: "《" + source.title + "》" + source.locator + layer + work,
    url: "libraryUrl" in source ? source.libraryUrl : source.url,
  };
}

export type Progress = JourneyCursor & {
  atCourt: boolean;
  playing: boolean;
  answers: Record<string, string>;
  focus: number;
  returnTo?: JourneyCursor & { atCourt: boolean };
};
export function begin(mode: JourneyMode = "208", index = 0): Progress {
  return { mode, index, atCourt: false, playing: false, answers: {}, focus: 0 };
}
export const isLiu = (mode: JourneyMode) => mode === "core" || mode === "208";

export function scene(state: Progress) {
  const stop = itinerary(state.mode).stops[state.index];
  const seat = isLiu(state.mode) ? viewpoints.get(stop.seq) : undefined;
  const perspective = state.atCourt ? seat : undefined;
  const id = perspective?.id ?? stop.id;
  const decision: Decision | null = perspective?.decision ?? stop.decision;
  // Xu, Chaisang and Jingkou share choices with the guest's own walk.
  const guest = perspective && companions(state).find(link => journeys[link.mode].name === perspective.author);
  const choiceId = guest ? routes[guest.mode].stops[guest.index].id : id;
  const answer = state.answers[choiceId];
  const waiting = Boolean(decision && !answer);
  return { stop, id, choiceId, decision, answer, waiting, seat, perspective };
}
export function visit(state: Progress, index: number, atCourt = false): Progress {
  const stop = itinerary(state.mode).stops[index];
  return { ...state, index, atCourt: atCourt && isLiu(state.mode) && viewpoints.has(stop.seq), playing: false, focus: state.focus + 1 };
}

// Save the exact stop, including a chapter or a guest seat. Only the
// destination's trail is drawn, even if both parties were in the same city.
export function follow(state: Progress, to: JourneyCursor): Progress {
  const { mode, index, atCourt } = state;
  return visit({ ...state, mode: to.mode, returnTo: { mode, index, atCourt } }, to.index);
}
export function resumeJourney(state: Progress): Progress {
  const to = state.returnTo;
  if (!to) return state;
  return visit({ ...state, mode: to.mode, returnTo: undefined }, to.index, to.atCourt);
}

// Keep shared choices across routes. Every detour returns to the stop where
// the reader left the main route, even if the chapter was read to the end.
export function switchRoute(state: Progress, returnIndex?: number): Progress {
  const current = scene(state).stop;
  const mode = state.mode === "208" ? "core" : "208";
  const match = itinerary(mode).stops.findIndex(s => s.id === current.id);
  const index = mode === "core" && returnIndex != null ? returnIndex : Math.max(0, match);
  return visit({ ...state, mode }, index);
}
export function answerAt(state: Progress, label: string): Progress {
  const { choiceId } = scene(state);
  return { ...state, playing: false, answers: { ...state.answers, [choiceId]: label } };
}

// The reader is considering a trip to Jingkou. Keep the last known position
// until the historical outcome is revealed, regardless of the reader's choice.
export function mapPosition(state: Progress) {
  const { stop, waiting } = scene(state);
  const beforeVisit = state.mode === "core" && stop.seq === 41 && !state.atCourt && waiting;
  const index = beforeVisit ? state.index - 1 : state.index;
  const shown = itinerary(state.mode).stops[index];
  return {
    index, mode: state.mode, atCourt: state.atCourt,
    flag: !state.atCourt && shown.place.point ? shown.seq : undefined,
  };
}

// A manual next step is always available. Automatic playback stops to let the
// reader choose or skip a decision and to offer the optional change of viewpoint.
export function advance(state: Progress): Progress {
  const end = itinerary(state.mode).stops.length - 1;
  if (state.index >= end) return { ...state, playing: false };
  const next = visit(state, state.index + 1);
  const { waiting, seat } = scene(next);
  next.playing = state.playing && !waiting && !seat && next.index < end;
  return next;
}

type Project = (lon: number, lat: number) => [number, number];
export function routeThrough(index: number, project: Project, mode: JourneyMode = "208") {
  return itinerary(mode).stops.slice(0, index + 1).flatMap(({ place, id, seq }, i) => {
    const point = place.point;
    return point ? [{ id, seq, index: i, xy: project(point.lon, point.lat) }] : [];
  });
}

// These are camera frames, never marker coordinates. Unlocated scenes show
// the river corridor or commandery, without interpolating a site on the map.
export function camera(state: JourneyCursor & { atCourt: boolean }, project: Project) {
  const { place, seq, frame } = itinerary(state.mode).stops[state.index];
  const chaisang = state.atCourt && seq === 36;
  const point = place.point;
  const [x, y] = chaisang ? project(115.1, 30.1)
    : point ? project(point.lon, point.lat)
    : frame ? project(frame[0], frame[1])
    : seq === 35 ? project(113, 30.95)
    : seq === 38 ? project(113.55, 30.1)
    : project(112.08, 30.36);
  const width = chaisang ? 10 : !point ? 12 : 8.5;
  return [x - width / 2, y - width * .4, width, width * .8];
}
