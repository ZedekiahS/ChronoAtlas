import test from "node:test";
import assert from "node:assert/strict";
import { jianglingSources } from "../src/reader/jianglingSources.ts";
import { REVEALED, askChoice, chengCase, dossier, entriesFor, forecastRecall, forecastWeighs, jingCase, judgeChoice, judgment, lastBeat, people, precedent, probeWeighs, probed, shots, ties, tiesFor, voices } from "../src/reader/jiangling.ts";
import { tabs } from "../src/reader/council.ts";
import { chaisangRoutes, decisionResult, jianglingFrames, jianglingRoutes, jianglingStart, recapDecisions, routesFor, stages } from "../src/reader/redCliffs.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../src/reader/navigation.ts";

const [jiangling, chaisang] = [stages[2].choice, stages[3].choice];
const orders = [jiangling.choiceId, chaisang.choiceId];
const [askSun, askJing] = askChoice.options.map(option => option.label);
const [kill, keep] = judgeChoice.options.map(option => option.label);
const excerpt = id => jianglingSources[id].excerpt;
const sheets = tabs.filter(tab => tab !== "人物");

test("nothing Cao Cao reads before the order comes from the other side of the river or from hindsight", () => {
  // 非心服 is Zhuge Liang speaking to Sun Quan. 水土 is Zhou Yu.
  const beyond = /心服|水土|鲁肃|诸葛亮|周瑜|柴桑|八十万|赤壁|疾疫|军遂无利|多与备兵/;
  const sealed = ["proved", "outcome", "untimely", "moment", "sick", "decades", "zhangsong", "pride"];
  for (let shot = 0; shot < REVEALED; shot++) {
    for (const { text, source } of sheets.flatMap(tab => ["cheng", "jing"].flatMap(probe => entriesFor(tab, shot, probe)))) {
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
  assert.doesNotMatch([...chengCase, ...jingCase, ...precedent].join(""), beyond);
});

test("looking into one matter before the order leaves the other for the reveal", () => {
  const known = (stage, probe) => sheets.flatMap(tab => entriesFor(tab, stage, probe)).map(item => item.source);
  assert.equal(probed({}), null);
  assert.equal(probed({ [askChoice.id]: askSun }), "cheng");
  assert.equal(probed({ [askChoice.id]: askJing }), "jing");
  for (const [probe, own, other] of [["cheng", ["cheng"], ["crowd", "uneasy"]], ["jing", ["crowd", "uneasy"], ["cheng"]]]) {
    for (const id of own) assert.ok(known(3, probe).includes(id));
    for (const id of other) assert.ok(!known(3, probe).includes(id));
  }
  for (const id of ["cheng", "crowd", "uneasy"]) {
    assert.ok(!known(3, null).includes(id));
    assert.ok(known(REVEALED, null).includes(id));
    // No card or line of the diagram may give away what was not looked into.
    assert.ok(!voices.some(({ sources }) => sources.includes(id)) && !ties.some(({ source }) => source === id));
  }
});

test("Jia Xu's advice waits for the last shot, and what became of Liu Bei is never filed in this act", () => {
  assert.ok(dossier.filter(item => item.source === "advice").every(item => item.from === 3));
  assert.ok(!dossier.some(item => item.source === "proved"));
  assert.match(dossier.find(item => item.label === "两家往来").text, /没有确切的消息/);
});

test("grades need a source, supplies show once, and the diagram links known people", () => {
  for (const { grade, source } of dossier) if (grade && grade !== "未详") assert.ok(source);
  for (let stage = 0; stage <= REVEALED; stage++) {
    const labels = entriesFor("军需", stage, null).map(item => item.label);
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

test("what was looked into weighs on the order, and the file never tells how the battle ended", () => {
  assert.equal(probeWeighs({}), null);
  const [sun, jing] = [askSun, askJing].map(label => probeWeighs({ [askChoice.id]: label }));
  assert.match(sun, /程昱.*可/);
  assert.match(jing, /东下.*留下.*可/);
  assert.doesNotMatch(jing, /程昱/);
  // The open file must not tell how the battle ended, even after the order.
  for (const { text, source } of dossier) assert.doesNotMatch(text + (source ? excerpt(source) : ""), /乌林|战败|北还/);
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
      if (label === keep && s === "与刘备合兵迎战") assert.match(now, /大多劝他迎曹，鲁肃.*没有发言/);
      assert.doesNotMatch(now, /满座/);
      seen.add(then + now);
      for (const o of order) assert.ok(forecastRecall({ ...answers, [orders[0]]: o }, ...orders).aside);
    }
  }
  assert.equal(seen.size, 6);
});

test("the side choices change neither the result, the recap nor any route", () => {
  const base = { [orders[0]]: jiangling.decision.options[1].label };
  for (const a of [askSun, askJing]) for (const j of [kill, keep]) {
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
