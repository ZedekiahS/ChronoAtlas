import test from "node:test";
import assert from "node:assert/strict";
import { chaisangSources } from "../src/reader/chaisangSources.ts";
import { REVEALED, ZHOU_HEARD, chaisangMemory, dossier, entriesFor, heardZhou, knowledgeAt, lastBeat, people, perils, recallChoice, recallMemory, shots, ties, tiesFor, voices } from "../src/reader/chaisang.ts";
import { tabs } from "../src/reader/council.ts";
import { chaisangFrames, chaisangRoutes, panStart, recapDecisions, routesFor, stages } from "../src/reader/redCliffs.ts";
import { normalizeMapView, DEFAULT_MAP_VIEW } from "../src/reader/navigation.ts";

const choiceId = stages[3].choice.choiceId;
const later = /十五六万|七八万|十六万|斫|砍案|乞食|赤壁|火攻|大破/;

test("nothing shown before the order tells Sun Quan what only the night or the battle revealed", () => {
  const sealed = ["count", "ready", "desk", "selfish", "beggar", "west", "loyal", "wavering", "sent"];
  for (let shot = 0; shot < REVEALED; shot++) {
    const entries = tabs.filter(tab => tab !== "人物").flatMap(tab => entriesFor(tab, shot));
    for (const { text, source } of entries) {
      assert.doesNotMatch(text + (source ? chaisangSources[source].excerpt : ""), later);
      assert.ok(!sealed.includes(source));
    }
  }
  for (const { text, tie, note = "", sources } of voices) {
    assert.doesNotMatch(text + tie + note + sources.map(id => chaisangSources[id].excerpt).join(""), later);
    assert.ok(!sources.some(id => sealed.includes(id)));
  }
  for (const { source, from } of ties) {
    assert.ok(!sealed.includes(source));
    // 建安二十年 is 215, long after the council.
    if (from < REVEALED) assert.doesNotMatch(chaisangSources[source].excerpt, /建安(十[四五六七八九]|二十)年/);
  }
  // Only Lu Su's advice under the eaves tells Sun Quan to send for Zhou Yu.
  assert.ok(!voices.some(({ sources }) => sources.some(id => /追召/.test(chaisangSources[id].excerpt))));
  assert.ok(entriesFor("军情", REVEALED).some(item => item.source === "count"));
});

test("Zhou Yu's arguments and Cheng Pu wait until he is back from Poyang", () => {
  for (const { source } of perils) {
    assert.ok(!dossier.some(item => item.source === source && item.from < 3));
  }
  assert.ok(tiesFor("瑜", 2).every(({ pair }) => !pair.includes("普")));
  assert.ok(tiesFor("瑜", 3).some(({ pair }) => pair.includes("普")));
});

test("only a reader who waits hears Zhou Yu before giving the order", () => {
  const known = waited => {
    const stage = knowledgeAt(3, lastBeat(3, waited), waited);
    return [...tabs.filter(tab => tab !== "人物").flatMap(tab => entriesFor(tab, stage)), ...ties.filter(tie => tie.from <= stage)]
      .map(item => item.source);
  };
  for (const id of ["rear", "fodder", "request", "discord"]) {
    assert.ok(known(true).includes(id));
    assert.ok(!known(false).includes(id));
  }
  // While the messenger is on the road, nothing new is known either.
  assert.equal(knowledgeAt(3, 0, true), 2);
  assert.equal(knowledgeAt(1, 0, false), 1);
  // Every voice belongs to a beat the council reaches.
  assert.deepEqual([...new Set(voices.map(voice => voice.beat))], [0, 1, 2, 3]);
  assert.equal(lastBeat(1, false), 3);
});

test("sending for Zhou Yu does not count as hearing him", () => {
  const [wait, go] = recallChoice.options.map(option => option.label);
  assert.equal(heardZhou({ [recallChoice.id]: wait }), false);
  assert.equal(heardZhou({ [recallChoice.id]: wait, [ZHOU_HEARD]: "yes" }), true);
  // A later attempt without him leaves the earlier mark behind.
  assert.equal(heardZhou({ [recallChoice.id]: go, [ZHOU_HEARD]: "yes" }), false);
});

test("the three hundred li belong to the light horse, not the whole army", () => {
  assert.match(dossier.find(item => item.source === "weary").text, /轻骑.*三百多里/);
});

test("every grade other than 未详 has a source, and each supply shows once at any moment", () => {
  for (const { grade, source } of dossier) if (grade && grade !== "未详") assert.ok(source);
  for (let stage = 0; stage <= REVEALED; stage++) {
    const labels = entriesFor("军需", stage).map(item => item.label);
    assert.equal(new Set(labels).size, labels.length);
  }
  const boats = stage => entriesFor("军需", stage).find(item => item.label === "江东船粮").grade;
  assert.deepEqual([boats(0), boats(3), boats(REVEALED)], ["未详", "未详", "足"]);
});

test("Zhang Zhao is named only on the authority of the Tongjian and Pei's notes", () => {
  const zhang = voices.find(voice => voice.name === "张昭");
  assert.match(chaisangSources[zhang.sources[0]].work, /资治通鉴/);
  assert.match(zhang.note, /《周瑜传》正文只写「议者」/);
});

test("the relation diagram links known people, each line with a source", () => {
  for (const { pair, source, from } of ties) {
    assert.ok(chaisangSources[source].excerpt);
    for (const id of pair) assert.ok(people[id].from <= from);
  }
  for (const id of Object.keys(people)) assert.ok(tiesFor(id, REVEALED).length);
});

test("choices are remembered in act five without changing history or the recap", () => {
  const [wait, go] = recallChoice.options.map(option => option.label);
  assert.equal(chaisangMemory({}, choiceId), null);
  assert.equal(chaisangMemory({ [choiceId]: "skip", [recallChoice.id]: wait }, choiceId), null);
  assert.equal(recallMemory({}), null);
  const texts = new Set();
  for (const { label } of stages[3].choice.decision.options) {
    for (const recall of [undefined, wait, go]) {
      const answers = { [choiceId]: label, ...(recall && { [recallChoice.id]: recall }) };
      const text = chaisangMemory(answers, choiceId);
      assert.match(text, label === "与刘备合兵迎战" ? /你选了迎战/ : /你选了迎曹.*另一条路/);
      assert.match(text, /周瑜.*程普/);
      texts.add(text);
      assert.deepEqual(recapDecisions(answers), recapDecisions({ [choiceId]: label }));
    }
  }
  assert.equal(texts.size, 6);
});

test("the camera frames are valid views, and Zhou Yu's return appears only once recalled", () => {
  assert.equal(chaisangFrames.length, shots.length);
  for (const [lon, lat, width] of [panStart, ...chaisangFrames]) {
    assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
  }
  const back = m => m.from === "poyang";
  assert.deepEqual(["away", "summoned", "back"].map(zhou => chaisangRoutes(3, zhou).some(back)), [false, false, true]);
  assert.ok(chaisangRoutes(2, "summoned").some(m => m.to === "poyang"));
  for (const shot of shots.keys()) assert.ok(!chaisangRoutes(shot, "back").some(m => m.to === "fankou"));
  assert.ok(!routesFor(3, true).some(back));
});
