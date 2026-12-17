import test from "node:test";
import assert from "node:assert/strict";
import { answerAt, begin, citation, scene, visit } from "../src/reader/liuBei208.ts";
import { battleYears, journeyQuery, journeyYear, readJourney, sides } from "../src/reader/liuBeiItinerary.ts";
import { readChinaMapLocation } from "../src/reader/navigation.ts";
import { battleEntry, directionFor, evidenceFor, places, routesFor, stages } from "../src/reader/redCliffs.ts";

const read = search => readJourney(new URLSearchParams(search), readChinaMapLocation(search));

test("six acts open from every side, with only Jiangling framed in 209", () => {
  assert.deepEqual(battleYears, [208, 208, 208, 208, 208, 209]);
  assert.equal(stages.length, battleYears.length);
  for (const [index, year] of battleYears.entries()) {
    for (const side of sides) {
      const cursor = { mode: "red-cliffs", side, index };
      const search = "?page=china&year=" + year + journeyQuery(cursor);
      assert.equal(journeyYear(cursor), year);
      assert.deepEqual(read(search), cursor);
      assert.equal(read(search + "&mapMode=terrain"), null);
      assert.equal(read(search.replace("year=" + year, "year=" + (year === 208 ? 209 : 208))), null);
    }
  }
  for (const invalid of ["side=zhou", "stop=0", "stop=2.5", "stop=7", "stop=foo"]) {
    assert.equal(read("?page=china&year=208&journey=red-cliffs&" + invalid), null);
  }
});

test("all four decisions use the walk's actual answers, including the Chaisang guest seat", () => {
  const walks = [begin("208", 2), begin("208", 3), begin("cao-cao", 12), begin("sun-quan", 2)];
  for (const [index, walk] of walks.entries()) {
    const choice = stages[index].choice;
    assert.deepEqual(battleEntry(walk), { mode: "red-cliffs", index, side: choice.side });
    assert.equal(choice.choiceId, scene(walk).choiceId);
    assert.deepEqual(choice.decision, scene(walk).decision);
    assert.equal(choice.decision.options.filter(o => o.chosen).length, 1);
    const alternative = choice.decision.options.find(o => !o.chosen).label;
    assert.equal(answerAt(walk, alternative).answers[choice.choiceId], alternative);
  }
  const guest = visit(begin("core"), 8, true);
  assert.deepEqual(battleEntry(guest), battleEntry(walks[3]));
  assert.equal(scene(guest).choiceId, stages[3].choice.choiceId);
  assert.deepEqual(battleEntry(begin("core", 7)), battleEntry(walks[0]));
  assert.equal(battleEntry(begin("cao-cao", 13)).index, 4);
  assert.equal(battleEntry(begin("sun-quan", 3)).index, 5);
  assert.equal(battleEntry(begin("core", 10)).index, 5);
  assert.equal(battleEntry(begin("core", 11)), null);
  assert.equal(stages[4].choice, null);
  assert.equal(stages[5].choice, null);
});

test("the map withholds future movements and distinguishes envoys from field armies", () => {
  const later = [
    ["cao", "xiangyang", "dangyang"], ["liu", "dangyang", "xiakou"],
    ["cao", "jiangling", "reach"], ["sun", "chaisang", "fankou"],
  ];
  for (const [index, [party, from, to]] of later.entries()) {
    const draws = m => m.party === party && m.from === from && m.to === to;
    assert.ok(!routesFor(index, false).some(draws));
    assert.ok(routesFor(index, true).some(draws));
  }
  assert.ok(routesFor(1, false).some(m => m.party === "sun" && m.envoy && m.to === "dangyang"));
  assert.ok(routesFor(3, false).some(m => m.party === "liu" && m.envoy && m.to === "chaisang"));
  const encounter = routesFor(4, true).filter(m => m.to === "reach");
  assert.deepEqual(encounter.map(m => m.party).sort(), [...sides].sort());
  for (const move of encounter) {
    assert.equal(places[move.from][0] < places.reach[0], move.party === "cao");
  }
  for (const index of stages.keys()) {
    assert.ok(!routesFor(index, true).some(m => m.party === "liu" && m.to === "jiangling"));
  }
  assert.match(stages[5].sides.sun.effect, /江陵.*南郡.*待考/);
});

test("all 18 perspectives link to published evidence including competing fire accounts", () => {
  for (const [index, stage] of stages.entries()) {
    assert.equal(new Set(sides.map(side => stage.sides[side].brief)).size, 3);
    for (const side of sides) {
      assert.ok(stage.sides[side].effect && directionFor(index, side, false));
      const refs = evidenceFor(index, side);
      assert.ok(refs.length);
      for (const { ref, fromPack } of refs) assert.match(citation(ref, fromPack).url, /^https?:\/\//);
    }
  }
  const variants = evidenceFor(4, "cao").map(e => e.ref.excerpt).join("");
  assert.match(variants, /蓋放諸船|盖放诸船/);
  assert.match(variants, /孤烧船自退/);
});
