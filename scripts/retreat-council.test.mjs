import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { retreatSources } from "../src/reader/retreatSources.ts";
import { REVEALED, cityVoices, dangyangMemory, entriesFor, envoyRecall, files, jianglingRemembers, lastBeat, luCase, people, pursuitRecall, retreats, stragglers, ties, weighings } from "../src/reader/retreat.ts";
import { councils, dangyangRoutes, changbanRoutes, decisionResult, recapDecisions, routesFor, stages } from "../src/reader/redCliffs.ts";
import { checkDossier, checkTiesKeepSecrets, checkWeighing, openBeforeOrder } from "./lib/council-checks.mjs";

const acts = ["dangyang", "changban"];
const voices = { dangyang: cityVoices, changban: stragglers };
const open = act => openBeforeOrder({
  voices: voices[act], weighing: weighings[act], files: files[act], ties: ties[act], people: people[act],
  options: stages[councils[act].index].choice.decision.options.map(({ label }) => ({ label })), luCase: act === "changban" ? luCase.flat() : [],
}, retreatSources);
const [dangyang, changban] = stages.map(stage => stage.choice);

test("Liu Bei cannot learn of the chase before he orders at Dangyang", () => {
  const { text, ids, quotes } = open("dangyang");
  for (const id of ["light", "praise", "ambush", "entrusted", "doubted", "rout", "people"]) assert.ok(!ids.includes(id), id);
  assert.doesNotMatch(text + quotes, /五千|三百馀里|三百多里|长坂|长阪|鲁肃|王威|赤壁/);
  for (let shot = 0; shot < 4; shot++) {
    const moves = dangyangRoutes(shot);
    assert.ok(!moves.some(({ party }) => party === "sun"));
    assert.ok(!moves.some(({ party, to }) => party === "cao" && to === "dangyang"));
  }
});

test("at Changban neither the meeting at Hanjin nor Sun Quan's hesitation is known", () => {
  const { text, ids, quotes } = open("changban");
  for (const id of ["ford", "spoils", "begged", "sent", "rough", "slain", "hunt", "recalled", "mission", "undecided", "origin"]) assert.ok(!ids.includes(id), id);
  assert.doesNotMatch(text + quotes, /汉津|观望|周瑜|赤壁|步骘|二女/);
  assert.ok(!changbanRoutes(1).some(({ party }) => party === "sun"));
  assert.ok(changbanRoutes(2).some(({ party, envoy }) => party === "sun" && envoy));
  assert.ok(!changbanRoutes(3).some(({ party }) => party === "liu"));
});

test("the debrief at Changban leaves Sun Quan's mind to the act at Chaisang", () => {
  const code = readFileSync(new URL("../src/reader/RetreatCouncil.tsx", import.meta.url), "utf8");
  const review = code.slice(code.indexOf("export function ChangbanReview"), code.indexOf("export function EnvoyRecall"));
  assert.ok(review.length > 500);
  assert.doesNotMatch(review, /"undecided"|"mission"|"approved"|还没有定|观望/);
});

test("in both acts one matter is looked into, the other waits, and all of it cuts both ways", () => {
  for (const act of acts) {
    checkWeighing(weighings[act], files[act], (tab, stage, answers) => entriesFor(act, tab, stage, answers), REVEALED);
    checkTiesKeepSecrets({ files: files[act], ties: ties[act], voices: voices[act] }, weighings[act]);
    checkDossier({ files: files[act], ties: ties[act], people: people[act], voices: voices[act], lastVoice: lastBeat(act, 1) }, act, REVEALED);
    assert.equal(retreats[act].shots.length, REVEALED);
  }
});

test("the forecast and the order at Dangyang are told apart, and never scored", () => {
  assert.equal(pursuitRecall({}, dangyang.choiceId), null);
  const seen = new Set();
  for (const { label } of weighings.dangyang.forecast.options) {
    for (const order of [...dangyang.decision.options.map(o => o.label), "skip"]) {
      const recall = pursuitRecall({ [weighings.dangyang.forecast.id]: label, [dangyang.choiceId]: order }, dangyang.choiceId);
      assert.equal(recall.act === null, order === "skip");
      assert.doesNotMatch(recall.then + recall.act, /对了|错了|得分/);
      if (recall.act) seen.add(recall.act);
    }
  }
  assert.equal(seen.size, 4);
});

test("later acts recall the choice, name the seat, and stay silent after a skip", () => {
  for (const recall of [dangyangMemory, jianglingRemembers]) {
    assert.equal(recall({}, dangyang.choiceId), null);
    assert.equal(recall({ [dangyang.choiceId]: "skip" }, dangyang.choiceId), null);
    assert.equal(new Set(dangyang.decision.options.map(({ label }) => recall({ [dangyang.choiceId]: label }, dangyang.choiceId))).size, 2);
  }
  for (const { label } of dangyang.decision.options) {
    assert.match(jianglingRemembers({ [dangyang.choiceId]: label }, dangyang.choiceId), /刘备的位子上.*你是曹操/);
  }
  assert.equal(envoyRecall({}, changban.choiceId), null);
  for (const { label } of weighings.changban.forecast.options) {
    const answers = { [weighings.changban.forecast.id]: label };
    const { then, now, aside } = envoyRecall(answers, changban.choiceId);
    assert.match(then, /刘备的位子/);
    assert.match(now, /还没有定/);
    assert.equal(aside, null);
    assert.match(envoyRecall({ ...answers, [changban.choiceId]: "向东联络孙权" }, changban.choiceId).aside, /诸葛亮/);
  }
});

test("the side choices change neither the recap nor any route", () => {
  for (const [index, act] of acts.entries()) {
    const { choiceId, decision } = stages[index].choice;
    const base = { [choiceId]: decision.options[0].label };
    const routes = structuredClone(routesFor(index, true));
    for (const { id, options } of [weighings[act].probe, weighings[act].forecast]) for (const { label } of options) {
      assert.deepEqual(recapDecisions({ ...base, [id]: label }), recapDecisions(base));
      assert.equal(decisionResult(index, { [id]: label }), null);
    }
    assert.deepEqual(routesFor(index, true), routes);
  }
});
