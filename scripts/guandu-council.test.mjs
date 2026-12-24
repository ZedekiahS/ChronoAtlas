import test from "node:test";
import assert from "node:assert/strict";
import { filmSources, ownSources } from "../src/reader/guanduFilmSources.ts";
import { guanduSources } from "../src/reader/guanduSources.ts";
import { REVEALED, entriesFor, files, filmAt, filmIds, films, memoryOf, people, recallOf, ties, voices, weighings } from "../src/reader/guanduFilms.ts";
import { guanduActs, guanduBriefing, guanduResult, guanduTitle, guanduWaits, orderGuandu, revealGuandu } from "../src/reader/guandu.ts";
import { guanduSituation } from "../src/reader/guanduMapData.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../src/reader/navigation.ts";
import { checkTiesKeepSecrets, checkWeighing, openBeforeOrder, sheets } from "./lib/council-checks.mjs";

const decisionOf = id => guanduActs[films[id].index].decisions.find(({ actor }) => actor === films[id].side);
const open = id => openBeforeOrder({
  voices: voices[id], weighing: weighings[id], files: files[id], ties: ties[id], people: people[id], options: decisionOf(id).options,
}, filmSources);

test("each commander who decides in the first three acts has one film, and acts four to six have none", () => {
  for (const [index, { decisions }] of guanduActs.entries()) {
    assert.deepEqual(filmIds.filter(id => films[id].index === index).map(id => films[id].side),
      index < 3 ? decisions.map(({ actor }) => actor) : []);
    assert.equal(filmAt(index, "liu"), null);
  }
  assert.equal(Object.keys(filmSources).length, Object.keys(guanduSources).length + Object.keys(ownSources).length);
});

test("no seat can open what happened next, or what the other side knew", () => {
  const later = ["hero", "slow", "credit", "fled", "captured", "still", "cane", "angry", "sigh", "resigned", "foresaw",
    "unsaddle", "notYet", "charge", "shaken", "smile", "wagons", "wenchou", "pursuers", "enough", "passed", "vanguard", "left", "burned"];
  const hidden = {
    march: [/弃众|儿子|绍卒不出|田丰|必不动/, ["held", "refuge"]],
    rear: [/弃众|婴儿|于禁守住|投奔你|郭嘉/, ["held", "refuge", "guojia", "released"]],
    relief: [/斩良|斩颜良|解围|沮授/, ["turn", "yanliang", "west", "narrow"]],
    crossing: [/文丑|诱|饵|郭嘉/, ["bait", "fallback", "lookout"]],
    slope: [/文丑|解鞍|斩丑|沮授/, ["cross"]],
  };
  for (const id of filmIds) {
    const { text, ids, quotes } = open(id);
    const [words, sources] = hidden[id];
    assert.doesNotMatch(text + quotes, words, id);
    for (const source of [...later, ...sources]) assert.ok(!ids.includes(source), id + " " + source);
  }
});

test("the first commander's order is sealed from the second until it is given or waved through", () => {
  for (const [index, first, second] of [[0, "cao", "yuan"], [2, "yuan", "cao"]]) {
    assert.equal(guanduWaits(index, first, {}), null);
    assert.equal(guanduWaits(index, second, {}), first);
    const answers = orderGuandu(index, first, 0, {});
    assert.equal(guanduWaits(index, second, answers), null);
    assert.equal(guanduResult(index, answers), null);
    assert.equal(guanduBriefing(index, first, answers).handoff, second);
    assert.equal(guanduBriefing(index, first, answers).fog, false);
    assert.ok(guanduResult(index, revealGuandu(index, answers)));
    assert.ok(films[filmAt(index, second)].after);
    assert.equal(films[filmAt(index, first)].after, undefined);
  }
  assert.equal(guanduWaits(1, "cao", {}), null);
  for (const side of ["cao", "yuan"]) assert.equal(guanduWaits(4, side, {}), null);
  assert.doesNotMatch(guanduTitle(2, {}), /南下/);
  assert.doesNotMatch(guanduActs[0].views.liu.brief + guanduActs[0].views.yuan.brief, /亲自来了|离开官渡/);
});

test("one matter is looked into, the other waits, and both cut both ways", () => {
  for (const id of filmIds) {
    checkWeighing(weighings[id], files[id], (tab, stage, answers) => entriesFor(id, tab, stage, answers), REVEALED);
    checkTiesKeepSecrets({ files: files[id], ties: ties[id], voices: voices[id] }, weighings[id]);
    assert.deepEqual(Object.keys(weighings[id].matters).sort(), weighings[id].probe.options.map(({ probe }) => probe).sort());
    for (const { reasoning } of decisionOf(id).options) assert.match(reasoning, /可|若/);
  }
});

test("files, relations and cameras hold together", () => {
  for (const id of filmIds) {
    for (const { grade, source } of files[id]) if (grade && grade !== "未详") assert.ok(source);
    for (const tab of sheets) {
      const labels = files[id].filter(item => item.tab === tab).map(({ label }) => label);
      assert.ok(labels.length, id + tab);
      assert.equal(new Set(labels).size, labels.length, id + tab);
    }
    for (const { pair, from } of ties[id]) for (const key of pair) assert.ok(people[id][key]?.from <= from, id + pair.join());
    for (const key of Object.keys(people[id])) assert.ok(ties[id].some(({ pair }) => pair.includes(key)), id + key);
    const { shots, beats, start, frames } = films[id];
    assert.equal(shots.length, REVEALED);
    assert.equal(Math.max(...voices[id].map(({ beat }) => beat)), beats[1]);
    for (const [lon, lat, width] of [start, ...frames]) {
      assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
    }
  }
});

test("the map shows a seat only the marches it has heard of", () => {
  const moves = (id, film) => guanduSituation({ mode: "guandu", index: films[id].index, side: films[id].side }, false, undefined, film)
    .moves.map(({ side, to }) => side + ":" + to);
  assert.deepEqual(moves("march", "march"), []);
  assert.deepEqual(moves("rear", "rear"), ["cao:pei"]);
  assert.deepEqual(moves("rear"), []);
  assert.deepEqual(moves("relief", "relief"), ["yuan:baima"]);
  assert.deepEqual(moves("crossing", "crossing"), ["cao:south"]);
  assert.deepEqual(moves("slope", "slope"), ["cao:south", "yuan:south"]);
});

test("a later film recalls the earlier seat and order, and an estimate is never scored", () => {
  for (const [id, [index, side]] of Object.entries({ rear: [0, "cao"], relief: [0, "yuan"], crossing: [1, "cao"], slope: [2, "yuan"] })) {
    assert.equal(memoryOf(id, {}), null);
    assert.equal(memoryOf(id, revealGuandu(index, {})), null);
    const lines = [0, 1].map(pick => memoryOf(id, orderGuandu(index, side, pick, {})));
    assert.equal(new Set(lines).size, 2);
    for (const line of lines) assert.match(line, side === "cao" ? /曹操的位子上/ : /袁绍的位子上/);
  }
  assert.equal(memoryOf("march", {}), null);
  for (const id of filmIds) {
    const { forecast } = weighings[id];
    assert.equal(recallOf(id, {}), null);
    for (const { label } of forecast.options) {
      const { thought, record } = recallOf(id, { [forecast.id]: label });
      assert.match(thought, /^你估计/);
      assert.doesNotMatch(thought + record, /对了|错了|得分|猜中/);
    }
  }
});
