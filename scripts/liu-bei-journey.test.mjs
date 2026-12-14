import test from "node:test";
import assert from "node:assert/strict";
import { advance, answerAt, begin, camera, citation, coreNames, coreStops, court, names, routeThrough, scene,
  mapPosition, stops, switchRoute, visit } from "../src/reader/liuBei208.ts";
import { coreYears, journeyQuery, journeyYear, readJourney } from "../src/reader/liuBeiItinerary.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView, readChinaMapLocation } from "../src/reader/navigation.ts";

const project = (x, y) => [(x - 89) * 100 / 47, (55 - y) * 80 / 39];
const read = search => readJourney(new URLSearchParams(search), readChinaMapLocation(search));

test("the core walk has twenty dated stops, using the decision year at Jiameng", () => {
  assert.deepEqual(coreStops.map(s => s.seq), [3, 8, 11, 20, 24, 28, 30, 33, 36, 38, 40, 41, 45, 46, 50, 55, 56, 58, 62, 65]);
  assert.deepEqual(coreNames, ["涿郡", "平原", "小沛", "许", "邺", "新野", "隆中", "当阳", "夏口", "赤壁",
    "公安", "京口", "涪", "葭萌", "成都", "定军山", "沔阳", "成都", "猇亭", "白帝城"]);
  assert.deepEqual(coreYears, coreStops.map(s => s.seq === 46 ? s.yearEnd : s.year));
  assert.equal(coreYears[13], 212);
  assert.equal(coreYears[19], 223);
  assert.match(coreStops[19].situation, /222 年.*鱼复.*白帝城.*223 年.*永安宫/);
  assert.match(coreStops[0].place.adminRefs[0].excerpt, /范陽郡/);
});

test("map links distinguish stops sharing a year and preserve old 208 links", () => {
  for (const [mode, list] of [["core", coreStops], ["208", stops]]) {
    for (const [index] of list.entries()) {
      const cursor = { mode, index };
      const search = "?page=china&year=" + journeyYear(cursor) + journeyQuery(cursor);
      assert.deepEqual(read(search), cursor);
    }
  }
  assert.deepEqual(read("?page=china&year=208&journey=liu-bei"), { mode: "208", index: 0 });
  for (const tail of ["&stop=0", "&stop=3.5", "&stop=21", "&stop=3", "&stop=1&mapMode=terrain"]) {
    assert.equal(read("?page=china&year=184&journey=liu-bei-core" + tail), null);
  }
  assert.equal(read("?page=china&year=208&journey=liu-bei&stop=10"), null);
  assert.equal(read("?page=china&year=219&journey=liu-bei-core&stop=16").index, 15);
  assert.equal(read("?page=china&year=219&journey=liu-bei-core&stop=17").index, 16);
});

test("automatic playback pauses for seven choices, four optional perspectives and the ending", () => {
  let state = begin("core");
  const paused = [], choices = [], seats = [];
  while (state.index < 19) {
    const previous = state.index;
    state = advance({ ...state, playing: true });
    assert.equal(state.index, previous + 1);
    const { stop, waiting, seat, decision } = scene(state);
    if (!state.playing) paused.push(stop.seq);
    if (waiting) {
      choices.push(stop.seq);
      assert.equal(decision.options.filter(o => o.chosen).length, 1);
      const other = decision.options.find(o => !o.chosen);
      state = answerAt(state, other.label);
      assert.equal(scene(state).waiting, false);
      assert.equal(scene(state).answer, other.label);
      assert.notEqual(scene(state).decision.options.find(o => o.chosen).label, other.label);
    }
    if (seat) seats.push([stop.seq, seat.author]);
  }
  assert.deepEqual(paused, [11, 20, 30, 33, 36, 41, 45, 46, 50, 58, 65]);
  assert.deepEqual(choices, [11, 33, 41, 45, 46, 50, 58]);
  assert.deepEqual(seats, [[20, "曹操"], [30, "刘表"], [36, "孙权"], [41, "孙权"]]);
  assert.equal(advance({ ...state, playing: true }).playing, false);
  assert.equal(advance(state).index, 19);
  assert.equal(Object.keys(state.answers).length, 7);
});

test("Xiangyang distinguishes the earlier council and both routes defer Cao Cao's pursuit until the outcome", () => {
  const xiangyang = scene(begin("208", 1)).decision;
  const earlier = xiangyang.options[0].sourceRefs.find(ref => ref.citedWork === "汉魏春秋");
  assert.match(earlier.excerpt, /^遣忠去，乃呼部曲议/);
  assert.match(xiangyang.note, /南撤之前/);
  for (const state of [begin("core", 7), begin("208", 2)]) {
    const { stop, decision, waiting } = scene(state);
    assert.ok(waiting);
    assert.match(stop.situation, /刘琮向曹操投降/);
    assert.ok(stop.sourceRefs.some(ref => ref.excerpt.includes("刘琮乞降")));
    assert.doesNotMatch(stop.situation + decision.question, /五千|精骑|在后面追|急追|长坂/);
    assert.match(decision.outcome, /五千精骑.*长坂/);
    assert.ok(decision.outcomeRefs.some(ref => ref.excerpt.includes("江陵有军实")));
  }
});

test("the Jingkou decision stays in 210 at Gong'an until either answer or the reveal", () => {
  const state = begin("core", 11);
  const pending = mapPosition(state);
  const end = position => routeThrough(position.index, project, position.mode).at(-1).seq;
  assert.equal(journeyYear(state), 210);
  assert.equal(scene(state).stop.seq, 41);
  assert.equal(end(pending), 40);
  assert.equal(pending.flag, 40);
  assert.deepEqual(camera(pending, project), camera(begin("core", 10), project));
  for (const label of ["去", "不去", "skip"]) {
    const answered = answerAt(state, label);
    const position = mapPosition(answered);
    assert.equal(position.flag, 41);
    assert.equal(end(position), 41);
    assert.deepEqual(camera(position, project), camera(state, project));
    assert.equal(mapPosition(visit(advance(answered), 11)).flag, 41);
    assert.equal(journeyYear(answered), 210);
  }
});

test("alternate viewpoints release the map's city labels without extending Liu Bei's trail", () => {
  for (const [index, seq] of [[3, 20], [6, 30], [8, 36], [11, 41]]) {
    const state = begin("core", index);
    const main = scene(state).waiting ? answerAt(state, "skip") : state;
    const other = visit(main, index, true);
    assert.equal(mapPosition(main).flag, seq);
    assert.equal(mapPosition(other).flag, undefined);
    assert.equal(mapPosition(other).index, index);
    assert.equal(mapPosition(visit(other, index)).flag, seq);
  }
  assert.equal(mapPosition(visit(begin(), 5, true)).flag, undefined);
});

test("the two sides at Jingkou have independent answers and historical evidence", () => {
  const liu = answerAt(begin("core", 11), "不去");
  const sun = visit(liu, 11, true);
  assert.equal(scene(sun).waiting, true);
  assert.equal(scene(sun).perspective.author, "孙权");
  assert.equal(scene(sun).decision.options[0].sourceRefs.length, 2);
  const result = answerAt(sun, "skip");
  assert.match(scene(result).decision.outcome, /没有扣留/);
  assert.equal(scene(visit(result, 11)).answer, "不去");
  assert.equal(scene(advance(result)).stop.seq, 45);
  assert.equal(advance(result).atCourt, false);
  assert.equal(visit(liu, 14, true).atCourt, false);
});

test("208 detours preserve shared choices and return to the originating stop", () => {
  const main = answerAt(begin("core", 7), "不丢下跟来的人");
  const chapter = switchRoute(main);
  assert.equal(names[chapter.index], "当阳");
  assert.equal(scene(chapter).answer, scene(main).answer);
  const embassy = answerAt(visit(chapter, 5, true), "迎曹操，不战");
  const returned = switchRoute(advance(embassy), main.index);
  assert.equal(returned.index, main.index);
  assert.equal(returned.mode, "core");
  assert.equal(returned.playing, false);
  const council = visit(returned, 8, true);
  assert.equal(scene(council).id, court.id);
  assert.equal(scene(council).answer, "迎曹操，不战");
  assert.equal(scene(advance(council)).stop.seq, 38);
  assert.equal(switchRoute(begin("core")).index, 0);
  assert.equal(switchRoute(begin()).index, 0);
});

test("the camera follows the map without inventing a point at Chibi or an envoy's destination", () => {
  const track = routeThrough(19, project, "core");
  assert.equal(track.length, 19);
  assert.equal(new Set(track.map(p => p.xy.join(","))).size, 18);
  assert.ok(!track.some(p => p.seq === 38));
  for (const [index, stop] of coreStops.entries()) {
    const state = begin("core", index);
    const [x, y, width, height] = camera(state, project);
    assert.notEqual(normalizeMapView([x, y, width, height].join(" ")), DEFAULT_MAP_VIEW);
    const points = routeThrough(index, project, "core");
    if (stop.place.point) {
      const [cx, cy] = points.at(-1).xy;
      assert.equal(points.at(-1).id, stop.id);
      assert.ok(Math.abs(cx - x - width / 2) < 1e-6 && Math.abs(cy - y - height / 2) < 1e-6);
    }
    const seat = scene(state).seat;
    if (!seat) continue;
    const alt = visit(state, index, true);
    assert.equal(scene(alt).stop.id, stop.id);
    assert.equal(journeyYear(alt), journeyYear(state));
    if (seat.id !== court.id) assert.deepEqual(camera(alt, project), camera(state, project));
  }
});

test("the sources behind every stop, variant and choice resolve in the correct collection", () => {
  for (const [index, stop] of coreStops.entries()) {
    const { seat } = scene(begin("core", index));
    const refs = [...stop.sourceRefs, ...(stop.place.adminRefs ?? []), ...(stop.timeRef ? [stop.timeRef] : []),
      ...(stop.variants?.flatMap(v => v.versions.flatMap(version => version.sourceRefs)) ?? [])];
    for (const ref of refs) assert.match(citation(ref).url, /^https?:\/\//);
    for (const decision of [stop.decision, seat?.decision].filter(Boolean)) {
      assert.equal(decision.options.filter(o => o.chosen).length, 1);
      assert.ok(decision.outcomeRefs.length);
      for (const option of decision.options) {
        assert.ok(option.sourceRefs.length);
        for (const ref of option.sourceRefs) assert.match(citation(ref).url, /^https?:\/\//);
      }
      for (const ref of decision.outcomeRefs) {
        assert.match(citation(ref, seat?.id === court.id).url, /^https?:\/\//);
      }
    }
  }
});
