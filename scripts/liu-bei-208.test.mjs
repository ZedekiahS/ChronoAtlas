import test from "node:test";
import assert from "node:assert/strict";
import { advance, answerAt, begin, camera, citation, court, names, routeThrough, scene, stops, visit, xiakou } from "../src/reader/liuBei208.ts";
import { normalizeMapView, DEFAULT_MAP_VIEW } from "../src/reader/navigation.ts";

const project = (x, y) => [(x - 89) * 100 / 47, (55 - y) * 80 / 39];
const play = state => ({ ...state, playing: true });

test("only chapter five appears, with distinct stops even when coordinates coincide", () => {
  assert.deepEqual(stops.map(s => s.seq), [31, 32, 33, 34, 35, 36, 37, 38, 39]);
  assert.equal(names.length, stops.length);
  assert.deepEqual(routeThrough(8, project).map(p => p.index), [0, 1, 2, 3, 5, 6]);
  assert.deepEqual(routeThrough(3, project)[3].xy, routeThrough(2, project)[2].xy);
  for (const [index, stop] of stops.entries()) {
    const view = camera(visit(begin(), index), project);
    assert.notEqual(normalizeMapView(view.join(" ")), DEFAULT_MAP_VIEW);
    const route = routeThrough(index, project);
    assert.equal(route.at(-1).index === index, Boolean(stop.place.point));
    assert.ok(route.every(p => p.index <= index));
  }
});

test("autoplay pauses at the three decisions, at the embassy and at the end", () => {
  let state = begin();
  const paused = [];
  for (let i = 1; i < stops.length; i++) {
    state = advance(play(state));
    assert.equal(state.index, i);
    if (!state.playing) paused.push(names[i]);
  }
  assert.deepEqual(paused, ["襄阳", "当阳", "长坂", "夏口", "南郡"]);
  assert.equal(advance(play(state)).playing, false);
  assert.equal(advance(play(state)).index, 8);
});

test("the reader's choice never rewrites the record and revisiting preserves it", () => {
  const state = visit(begin(), 1);
  const alternative = scene(state).decision.options.find(o => !o.chosen);
  const selected = answerAt(state, alternative.label);
  assert.equal(scene(state).waiting, true);
  assert.equal(scene(selected).waiting, false);
  assert.equal(scene(selected).decision.options.find(o => o.chosen).label, "不攻");
  assert.equal(scene(visit(advance(selected), 1)).answer, alternative.label);
  assert.equal(scene(visit(selected, 2)).answer, undefined);
});

test("Sun Quan at Chaisang is an optional perspective, never a Liu Bei stop", () => {
  assert.equal(xiakou, 5);
  const state = visit(begin(), xiakou, true);
  const { id, decision } = scene(state);
  assert.equal(id, court.id);
  assert.ok(!stops.some(stop => stop.place.name.includes("柴桑")));
  assert.equal(scene(visit(state, xiakou)).decision, null);
  assert.equal(decision.options.find(o => !o.chosen).label, "迎曹操，不战");
  assert.equal(decision.options.find(o => o.chosen).label, "与刘备合兵迎战");
  assert.match(decision.options.find(o => !o.chosen).sourceRefs[0].excerpt, /不如迎之/);
  assert.ok(decision.options.find(o => o.chosen).sourceRefs.some(r => r.excerpt.includes("欲安所归")));
  assert.ok(citation(decision.outcomeRefs[0], true).name.includes("吴主传"));
  const next = advance(answerAt(state, "skip"));
  assert.equal(next.atCourt, false);
  assert.equal(names[next.index], "樊口");
  assert.equal(visit(begin(), 1, true).atCourt, false);
});

test("all displayed primary texts, notes and variant accounts resolve to a source", () => {
  for (const stop of [...stops, court]) {
    const refs = [...stop.sourceRefs, ...(stop.place?.adminRefs ?? []), ...(stop.timeRef ? [stop.timeRef] : []),
      ...(stop.decision?.options.flatMap(o => o.sourceRefs) ?? []), ...(stop.decision?.outcomeRefs ?? []),
      ...(stop.variants?.flatMap(v => v.versions.flatMap(item => item.sourceRefs)) ?? [])];
    for (const ref of refs) assert.match(citation(ref).url, /^https?:\/\//);
  }
});
