import test from "node:test";
import assert from "node:assert/strict";
import { siegeSources } from "../src/reader/siegeSources.ts";
import { REVEALED, camps, cityRecall, entriesFor, files, insideVoices, lastBeat, outsideVoices, people, planMemory, rescueContrast, siegeSeats, ties, troopsRecall, weighings } from "../src/reader/siege.ts";
import { letterSeats } from "../src/reader/redCliffsStory.ts";
import { directionFor, recapDecisions, routesFor, siegeRoutes, stages, waitingForDecision } from "../src/reader/redCliffs.ts";
import { sides } from "../src/reader/liuBeiItinerary.ts";
import { checkDossier, checkTiesKeepSecrets, checkWeighing, openBeforeOrder } from "./lib/council-checks.mjs";

const both = ["outside", "inside"];
const voices = { outside: outsideVoices, inside: insideVoices };
const seats = { outside: siegeSeats[0], inside: siegeSeats[1] };
const open = camp => openBeforeOrder({
  voices: voices[camp], weighing: weighings[camp], files: files[camp], ties: ties[camp], people: people[camp], options: seats[camp].options,
}, siegeSources);
const after = ["relieved", "horses", "ditch", "marvel", "north", "four", "arrow", "year", "shore", "pastor", "dragon", "lend", "borrowed", "toil", "hefei"];

test("neither seat can open the rescue, the end of the siege or the later quarrel", () => {
  for (const camp of both) {
    const { text, ids, quotes } = open(camp);
    assert.ok(!ids.some(id => after.includes(id)));
    assert.doesNotMatch(text + quotes, /四郡|公安|委城|弃城|流矢|三百匹|天人|绝北道/);
  }
});

test("Cao Ren never hears of the bargain, nor of the camp outside", () => {
  const { text, ids } = open("inside");
  for (const id of ["bargain", "lent", "short", "tenDays", "towers", "xisu", "tooFew"]) assert.ok(!ids.includes(id), id);
  assert.doesNotMatch(text, /两千人|凌统|吕蒙|夏水/);
  assert.deepEqual(siegeRoutes("inside").map(({ party }) => party), ["sun"]);
  assert.ok(!open("outside").ids.some(id => ["why", "held", "firm", "rally", "trapped"].includes(id)));
});

test("until both seats have ordered, the briefings, directions and routes hide who took the south", () => {
  for (const side of sides) {
    assert.doesNotMatch(stages[5].sides[side].brief + directionFor(5, side, false), /四郡|公安|撤出|弃城|进驻/);
  }
  assert.ok(!routesFor(5, false).some(({ to }) => to === "yiling"));
  assert.ok(routesFor(5, true).some(({ party, to }) => party === "sun" && to === "yiling"));
  const [zhou, ren] = siegeSeats;
  for (const [first, other] of [[zhou, ren], [ren, zhou]]) {
    const answers = { [first.id]: first.options[0].label };
    assert.ok(waitingForDecision(5, answers));
    assert.equal(recapDecisions(answers).find(row => row.id === first.id).result.historical, null);
    assert.equal(waitingForDecision(5, { ...answers, [other.id]: "skip" }), false);
  }
});

test("in both seats one matter is looked into, the other waits, and all of it cuts both ways", () => {
  for (const camp of both) {
    checkWeighing(weighings[camp], files[camp], (tab, stage, answers) => entriesFor(camp, tab, stage, answers), REVEALED);
    checkTiesKeepSecrets({ files: files[camp], ties: ties[camp], voices: voices[camp] }, weighings[camp]);
    checkDossier({ files: files[camp], ties: ties[camp], people: people[camp], voices: voices[camp], lastVoice: lastBeat(camp, 1) }, camp, REVEALED);
    assert.equal(camps[camp].shots.length, REVEALED);
    for (const { reason } of seats[camp].options) assert.match(reason, /可/);
    assert.ok(siegeSources[seats[camp].source]);
  }
});

test("the two rescues are set side by side without a score or an assumed order of play", () => {
  assert.equal(rescueContrast({}), null);
  assert.equal(rescueContrast({ [siegeSeats[0].id]: "skip", [siegeSeats[1].id]: "skip" }), null);
  const seen = new Set();
  for (const a of siegeSeats[0].options) for (const b of siegeSeats[1].options) {
    const { outside, inside, turn } = rescueContrast({ [siegeSeats[0].id]: a.label, [siegeSeats[1].id]: b.label });
    assert.match(outside, /周瑜的位子上/);
    assert.match(inside, /曹仁的位子上/);
    assert.doesNotMatch(outside + inside + turn, /先前|后来|换了位子|对了|错了|得分/);
    seen.add(turn);
  }
  assert.equal(seen.size, 4);
  const one = rescueContrast({ [siegeSeats[0].id]: siegeSeats[0].options[0].label, [siegeSeats[1].id]: "skip" });
  assert.equal(one.inside, null);
  assert.equal(one.turn, null);
});

test("forecasts name their seat, and the plan at Red Cliffs is recalled only when it was given", () => {
  assert.equal(troopsRecall({}), null);
  assert.equal(cityRecall({}), null);
  for (const { label } of weighings.outside.forecast.options) assert.match(troopsRecall({ [weighings.outside.forecast.id]: label }), /周瑜的位子上/);
  const city = weighings.inside.forecast.options.map(({ label }) => cityRecall({ [weighings.inside.forecast.id]: label }));
  assert.equal(new Set(city).size, 2);
  for (const text of city) assert.match(text, /曹仁的位子上.*一年多/);
  const [zhou] = letterSeats;
  assert.equal(planMemory({}, zhou), null);
  assert.equal(planMemory({ [zhou.id]: "skip" }, zhou), null);
  assert.match(planMemory({ [zhou.id]: zhou.options[1].label }, zhou), /史书里/);
});

test("曹仁's file mentions the men sent to Yiling only at the reveal, since the order of the two fights is unknown", () => {
  const entries = files.inside.filter(({ source }) => source === "encircled");
  assert.equal(entries.length, 1);
  assert.equal(entries[0].from, REVEALED);
  assert.match(entries[0].text, /谁先谁后，史书没有写/);
});
