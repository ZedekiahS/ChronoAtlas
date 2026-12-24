import test from "node:test";
import assert from "node:assert/strict";
import { jianglingSources } from "../src/reader/jianglingSources.ts";
import { REVEALED, askChoice, asked, chengCase, dossier, entriesFor, forecastRecall, forecastWeighs, judgeChoice, judgment, lastBeat, people, shots, ties, tiesFor, voices } from "../src/reader/jiangling.ts";
import { tabs } from "../src/reader/council.ts";
import { chaisangRoutes, decisionResult, jianglingFrames, jianglingRoutes, jianglingStart, recapDecisions, routesFor, stages } from "../src/reader/redCliffs.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../src/reader/navigation.ts";

const [jiangling, chaisang] = [stages[2].choice, stages[3].choice];
const orders = [jiangling.choiceId, chaisang.choiceId];
const [ask, skipAsking] = askChoice.options.map(option => option.label);
const [kill, keep] = judgeChoice.options.map(option => option.label);
const excerpt = id => jianglingSources[id].excerpt;
const sheets = tabs.filter(tab => tab !== "人物");

test("nothing Cao Cao reads before the order comes from the other side of the river or from hindsight", () => {
  // 非心服 is Zhuge Liang speaking to Sun Quan. 水土 is Zhou Yu.
  const beyond = /心服|水土|鲁肃|诸葛亮|周瑜|柴桑|八十万|赤壁|疾疫|军遂无利|多与备兵/;
  const sealed = ["proved", "outcome", "untimely", "moment", "sick", "decades", "zhangsong", "pride"];
  for (let shot = 0; shot < REVEALED; shot++) {
    for (const { text, source } of sheets.flatMap(tab => entriesFor(tab, shot, true))) {
      assert.doesNotMatch(text + (source ? excerpt(source) : ""), beyond);
      assert.ok(!sealed.includes(source));
    }
  }
  for (const { text, tie, note = "", sources } of voices) {
    assert.doesNotMatch(text + tie + note + sources.map(excerpt).join(""), beyond);
    assert.ok(!sources.some(id => sealed.includes(id)));
  }
  for (const { text, source } of ties) {
    assert.doesNotMatch(text + excerpt(source), beyond);
    assert.ok(!sealed.includes(source));
  }
  assert.doesNotMatch(chengCase.join(""), beyond);
});

test("only a reader who asks hears Cheng Yu before the order", () => {
  const labels = (stage, heard) => sheets.flatMap(tab => entriesFor(tab, stage, heard)).map(item => item.source);
  assert.equal(asked({}), false);
  assert.equal(asked({ [askChoice.id]: skipAsking }), false);
  assert.equal(asked({ [askChoice.id]: ask }), true);
  assert.ok(!labels(3, false).includes("cheng"));
  assert.ok(labels(3, true).includes("cheng"));
  assert.ok(labels(REVEALED, false).includes("cheng"));
  assert.ok(!labels(1, true).includes("cheng"));
});

test("Jia Xu's advice waits for the last shot, and what became of Liu Bei is never filed in this act", () => {
  assert.ok(dossier.filter(item => item.source === "advice").every(item => item.from === 3));
  assert.ok(!dossier.some(item => item.source === "proved"));
  assert.match(dossier.find(item => item.label === "两家往来").text, /没有确切的消息/);
});

test("grades need a source, supplies show once, and the diagram links known people", () => {
  for (const { grade, source } of dossier) if (grade && grade !== "未详") assert.ok(source);
  for (let stage = 0; stage <= REVEALED; stage++) {
    const labels = entriesFor("军需", stage, true).map(item => item.label);
    assert.equal(new Set(labels).size, labels.length);
  }
  for (const { pair, from } of ties) for (const id of pair) assert.ok(people[id].from <= from);
  for (const id of Object.keys(people)) assert.ok(tiesFor(id, REVEALED).length);
  for (const shot of shots.keys()) {
    const beats = voices.filter(() => shot === 1).map(voice => voice.beat);
    assert.ok(beats.every(beat => beat <= lastBeat(shot)));
  }
});

test("the reader's forecast frames both orders, and stays silent when there is none", () => {
  assert.equal(forecastWeighs({}), null);
  const texts = [kill, keep].map(label => forecastWeighs({ [judgeChoice.id]: label }));
  assert.equal(new Set(texts).size, 2);
  for (const text of texts) assert.match(text, /照这样想.*可/);
});

test("the forecast is recalled after Chaisang, names the seat, and answers every pair of choices", () => {
  const order = jiangling.decision.options.map(option => option.label);
  const sun = chaisang.decision.options.map(option => option.label);
  assert.equal(forecastRecall({ [judgeChoice.id]: kill }, ...orders), null);
  assert.equal(forecastRecall({ [orders[1]]: sun[0] }, ...orders), null);
  assert.equal(judgment({ [judgeChoice.id]: "skip" }), null);
  const seen = new Set();
  for (const label of [kill, keep]) {
    for (const s of [...sun, "skip"]) {
      const answers = { [judgeChoice.id]: label, [orders[1]]: s };
      const { then, now, aside } = forecastRecall(answers, ...orders);
      assert.match(then, /你坐的是曹操的位子/);
      assert.match(then, label === kill ? /孙权会杀掉刘备/ : /孙权会留下刘备/);
      assert.equal(aside, null);
      assert.doesNotMatch(then + now, /对了|错了|得分/);
      if (s !== "skip") assert.match(now, /孙权的位子/);
      if (s === "迎曹操，不战") assert.match(now, /史书里的孙权没有杀刘备/);
      seen.add(then + now);
      for (const o of order) assert.ok(forecastRecall({ ...answers, [orders[0]]: o }, ...orders).aside);
    }
  }
  assert.equal(seen.size, 6);
});

test("the side choices change neither the result, the recap nor any route", () => {
  const base = { [orders[0]]: jiangling.decision.options[1].label };
  for (const a of [ask, skipAsking]) for (const j of [kill, keep]) {
    const answers = { ...base, [askChoice.id]: a, [judgeChoice.id]: j };
    assert.deepEqual(decisionResult(2, answers), decisionResult(2, base));
    assert.deepEqual(recapDecisions(answers), recapDecisions(base));
  }
});

test("the map shows Liu Bei's flight only when Cao Cao looks east, and never an envoy", () => {
  assert.equal(jianglingFrames.length, shots.length);
  for (const [lon, lat, width] of [jianglingStart, ...jianglingFrames]) {
    assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
  }
  assert.deepEqual([0, 1, 2, 3].map(shot => jianglingRoutes(shot).some(m => m.party === "liu")), [false, false, true, true]);
  for (const shot of shots.keys()) {
    assert.ok(!jianglingRoutes(shot).some(m => m.envoy || m.to === "reach"));
  }
  assert.ok(routesFor(2, true).some(m => m.party === "cao" && m.to === "reach"));
  assert.ok(chaisangRoutes(0, "away").some(m => m.to === "reach"));
});
