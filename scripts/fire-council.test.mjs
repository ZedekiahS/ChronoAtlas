import test from "node:test";
import assert from "node:assert/strict";
import { fireSources } from "../src/reader/fireSources.ts";
import { REVEALED, bankContrast, banks, cases, entriesFor, files, jianglingMemory, judged, judgments, lastBeat, northVoices, people, probed, probes, southVoices, ties, tiesFor, unasked } from "../src/reader/fire.ts";
import { letterSeats } from "../src/reader/redCliffsStory.ts";
import { tabs } from "../src/reader/council.ts";
import { decisionResult, fireCameras, fireRoutes, recapDecisions, routesFor, stages } from "../src/reader/redCliffs.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../src/reader/navigation.ts";

const both = ["south", "north"];
const voices = { south: southVoices, north: northVoices };
const [zhou, cao] = letterSeats;
const sheets = tabs.filter(tab => tab !== "人物");
const excerpt = id => fireSources[id].excerpt;
const outcome = ["reply", "gazing", "ten", "retreat", "shipsByLiu", "peer", "remaining", "excuse", "baqiu", "southWind", "rescued", "linked"];

/** Everything a reader can open on one bank before its order. */
function open(bank) {
  const texts = [], sources = [];
  for (const { text, tie, note = "", name, stance, sources: ids } of voices[bank]) {
    texts.push(name + stance + text + tie + note);
    sources.push(...ids);
  }
  for (const { options } of [probes[bank], judgments[bank]]) texts.push(JSON.stringify(options));
  for (const [probe, item] of Object.entries(cases)) if (item.bank === bank) {
    texts.push(item.title + item.points.join("") + item.weighs + item.note);
    sources.push(...item.sources);
    for (const tab of sheets) for (const entry of entriesFor(bank, tab, 3, probe)) {
      texts.push(entry.label + entry.text);
      if (entry.source) sources.push(entry.source);
    }
  }
  for (const { label, text, source } of ties[bank]) { texts.push(label + text); sources.push(source); }
  const seat = bank === "south" ? zhou : cao;
  texts.push(seat.question + JSON.stringify(seat.options));
  return { text: texts.join("\n"), sources };
}

test("neither bank can open the reply, the fire or the outcome before its order", () => {
  for (const bank of both) {
    const { text, sources } = open(bank);
    assert.ok(!sources.some(id => outcome.includes(id)));
    assert.doesNotMatch(text, /东南风|华容|大破|但恐|密问|落水|北归|曹仁|公安/);
    assert.doesNotMatch(sources.map(excerpt).join(""), /但恐|同时发火|华容|烧船|大破|引军还/);
  }
});

test("the north bank never learns of the plan, and the south never sees Cao Cao's own files", () => {
  const north = open("north");
  assert.doesNotMatch(north.text, /火攻|放火|柴草|灌上油|诈降|首尾相接/);
  assert.ok(!north.sources.some(id => ["few", "load", "bullied", "tooFew", "trusted", "discord"].includes(id)));
  const south = open("south");
  assert.ok(!south.sources.some(id => ["tian", "armoured", "zhanghe", "letter"].includes(id)));
});

test("a reader who expects acceptance, doubts the letter and still accepts is not told that the two agree", () => {
  const { turn } = bankContrast({ [judgments.south.id]: judgments.south.options[0].label,
    [judgments.north.id]: judgments.north.options[1].label, [cao.id]: cao.options[0].label }, cao);
  assert.match(turn, /接受投降.*仍然存疑/);
});

test("the north bank learns the allied numbers and their gathering place only at the reveal", () => {
  const north = open("north");
  assert.ok(!north.sources.includes("generals"));
  assert.doesNotMatch(north.text + north.sources.map(excerpt).join(""), /各领|三万|樊口|柴桑/);
  assert.ok(entriesFor("north", "军情", REVEALED, null).some(item => item.source === "generals"));
  assert.deepEqual(fireRoutes("cao", false).map(move => move.party), ["cao"]);
  for (const [side, revealed] of [["cao", true], ["sun", false], ["liu", false]]) {
    assert.deepEqual(fireRoutes(side, revealed), routesFor(4, true));
  }
});

test("looking into one matter leaves the other for the reveal", () => {
  for (const bank of both) {
    const { id, options } = probes[bank];
    assert.equal(probed(bank, {}), null);
    assert.equal(unasked(bank, {}).length, 2);
    for (const [i, { label, probe }] of options.entries()) {
      const answers = { [id]: label };
      const other = options[1 - i].probe;
      assert.equal(probed(bank, answers), probe);
      assert.deepEqual(unasked(bank, answers), [other]);
      const shown = stage => sheets.flatMap(tab => entriesFor(bank, tab, stage, probe)).map(item => item.needs).filter(Boolean);
      assert.ok(!shown(3).includes(other));
      assert.ok(shown(REVEALED).includes(other));
    }
  }
  assert.deepEqual(files.south.filter(item => item.label === "曹营疫病").map(item => item.needs), ["ill"]);
});

test("every option, forecast and finding argues both ways", () => {
  for (const bank of both) for (const { reason, weighs } of judgments[bank].options) {
    assert.match(reason, /可/);
    assert.match(weighs, /可|何况/);
  }
  for (const { options } of letterSeats) for (const { reason } of options) assert.match(reason, /可/);
  for (const { weighs, note } of Object.values(cases)) {
    assert.match(weighs, /可|何况/);
    assert.match(note, /编排/);
  }
});

test("the two banks are set side by side for every pair of answers, without a score", () => {
  assert.equal(bankContrast({}, cao), null);
  assert.equal(bankContrast({ [judgments.south.id]: "skip", [cao.id]: "skip" }, cao), null);
  const seen = new Set();
  for (const f of judgments.south.options) for (const j of judgments.north.options) for (const [i, o] of cao.options.entries()) {
    const { south, north, turn } = bankContrast({ [judgments.south.id]: f.label, [judgments.north.id]: j.label, [cao.id]: o.label }, cao);
    assert.match(south, /坐在周瑜的位子上/);
    assert.match(north, /坐在曹操的位子上/);
    assert.equal(/却/.test(north), j.trusts !== (i === 0));
    // Belief and action are compared apart, and neither bank is assumed to come first.
    assert.equal(/对得上/.test(turn), f.trusts === j.trusts && j.trusts === (i === 0));
    assert.doesNotMatch(south + north + turn, /先前|后来|换了位子|坐到/);
    assert.doesNotMatch(south + north + turn, /对了|错了|得分|史实/);
    seen.add(turn);
  }
  assert.equal(seen.size, 8);
  const orderOnly = bankContrast({ [cao.id]: cao.options[1].label }, cao);
  assert.equal(orderOnly.south, null);
  assert.equal(orderOnly.north, "坐在曹操的位子上，你没有让他的船队靠近。");
  assert.equal(orderOnly.turn, null);
});

test("the side choices change neither the recap nor any route", () => {
  const base = { [zhou.id]: zhou.options[1].label, [cao.id]: cao.options[1].label };
  const routes = structuredClone(routesFor(4, true));
  for (const bank of both) for (const { id, options } of [probes[bank], judgments[bank]]) for (const { label } of options) {
    const answers = { ...base, [id]: label };
    assert.deepEqual(recapDecisions(answers), recapDecisions(base));
    assert.equal(decisionResult(4, answers), null);
    assert.ok(judged(bank, answers) || probed(bank, answers));
  }
  assert.deepEqual(routesFor(4, true), routes);
});

test("the Jiangling order is recalled on the north bank and names the seat", () => {
  const { choiceId, decision } = stages[2].choice;
  assert.equal(jianglingMemory({}, choiceId), null);
  assert.equal(jianglingMemory({ [choiceId]: "skip" }, choiceId), null);
  const [stay, go] = [false, true].map(chosen => decision.options.find(option => option.chosen === chosen || (!chosen && !option.chosen)).label);
  assert.match(jianglingMemory({ [choiceId]: go }, choiceId), /曹操的位子上，下令东下/);
  assert.match(jianglingMemory({ [choiceId]: stay }, choiceId), /曹操的位子上，选了先安顿荆州。史书里的曹操没有停/);
});

test("grades need a source, supplies show once, and each diagram links known people", () => {
  for (const bank of both) {
    for (const { grade, source } of files[bank]) if (grade && grade !== "未详") assert.ok(source);
    for (let stage = 0; stage <= REVEALED; stage++) for (const tab of sheets) {
      const labels = entriesFor(bank, tab, stage, null).map(item => item.label);
      assert.equal(new Set(labels).size, labels.length);
    }
    for (const { pair, from } of ties[bank]) for (const id of pair) assert.ok(people[bank][id].from <= from);
    for (const id of Object.keys(people[bank])) assert.ok(tiesFor(bank, id, REVEALED).length);
    assert.equal(banks[bank].shots.length, REVEALED);
    assert.ok(voices[bank].every(({ beat }) => beat <= lastBeat(bank, 1)));
    assert.equal(fireCameras[bank].frames.length, REVEALED);
    for (const [lon, lat, width] of [fireCameras[bank].start, ...fireCameras[bank].frames]) {
      assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
    }
  }
});
