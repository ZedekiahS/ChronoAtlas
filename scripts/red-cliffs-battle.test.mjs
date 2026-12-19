import test from "node:test";
import assert from "node:assert/strict";
import { answerAt, begin, citation, scene, visit } from "../src/reader/liuBei208.ts";
import { battleYears, journeyQuery, journeyYear, readJourney, sides } from "../src/reader/liuBeiItinerary.ts";
import { readChinaMapLocation } from "../src/reader/navigation.ts";
import { battleEntry, decisionResult, directionFor, evidenceFor, places, routesFor, stages } from "../src/reader/redCliffs.ts";

const read = search => readJourney(new URLSearchParams(search), readChinaMapLocation(search));

test("six acts open from every side, with only Jiangling framed in 209", () => {
  assert.deepEqual(battleYears, [208, 208, 208, 208, 208, 209]);
  assert.equal(stages[5].time, "208 年冬—209 年");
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

test("the result preserves the reader's choice separately from history across viewpoints", () => {
  for (const [index, { choice }] of stages.entries()) {
    assert.equal(decisionResult(index, {}), null);
    if (!choice) continue;
    const { choiceId, decision } = choice;
    const historical = decision.options.find(option => option.chosen).label;
    const name = ["刘备", "刘备", "曹操", "孙权"][index];
    for (const { label } of decision.options) {
      assert.deepEqual(decisionResult(index, { [choiceId]: label }), { name, picked: label, historical });
    }
    assert.deepEqual(decisionResult(index, { [choiceId]: "skip" }), { name, picked: null, historical });
  }
  const guest = visit(begin("208"), 5, true);
  const { answers } = answerAt(guest, "迎曹操，不战");
  assert.deepEqual(decisionResult(3, answers), { name: "孙权", picked: "迎曹操，不战", historical: "与刘备合兵迎战" });
  assert.equal(decisionResult(2, answers), null);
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

test("Sun Quan learns of the eastward advance only after the Jiangling decision", () => {
  assert.match(directionFor(2, "sun", false), /柴桑.*荆州局势/);
  assert.doesNotMatch(directionFor(2, "sun", false), /来军|东下/);
  assert.match(directionFor(2, "sun", true), /曹军.*东下/);
});

test("Cao Cao's letter to Sun Quan belongs to the aftermath, not the battle briefing", () => {
  const { brief, effect } = stages[4].sides.cao;
  assert.doesNotMatch(brief, /写信|致信|烧船|江表传/);
  assert.match(effect, /江表传.*战后.*孙权.*自称.*烧船.*未提.*黄盖/);
});

test("Liu Bei pursues to the region of Nanjun, without claiming a visit to Jiangling or a direct march to Gongan", () => {
  const pursuit = routesFor(5, true).filter(m => m.party === "liu");
  assert.deepEqual(pursuit.map(m => [m.from, m.to]), [["reach", "nanjun"]]);
  assert.ok(places.nanjun[0] < places.reach[0]);
  assert.notDeepEqual(places.nanjun, places.gongan);
  assert.notDeepEqual(places.nanjun, places.jiangling);
  assert.match(directionFor(5, "cao", true), /曹仁.*撤出.*周瑜/);
  assert.match(directionFor(5, "liu", true), /南郡.*后.*公安/);
});

test("Chaisang separates the two advisers, the Jiangbiao account and Sun Sheng's objection", () => {
  const { sun, liu } = stages[3].sides;
  assert.match(sun.brief, /诸葛亮[^。]*远来疲惫[^。]*不习水战/);
  assert.match(sun.brief, /周瑜[^。]*鞍马[^。]*水土/);
  assert.match(liu.effect, /据《江表传》.*三万.*少/);
  assert.match(stages[4].sides.liu.brief, /孙盛.*观望/);
  assert.ok(evidenceFor(3, "liu").some(({ ref }) => ref.citedWork === "江表传" && ref.excerpt.includes("恨少")));
  const guest = scene(visit(begin("208"), 5, true)).decision;
  assert.match(guest.outcome, /诸葛亮[^。]*不习水战。周瑜[^。]*水土/);
  assert.ok(guest.outcomeRefs.some(ref => ref.sourceId === "sgz35" && ref.excerpt?.includes("不習水戰")));
});

test("Hefei shows the differing chronologies and attributes the preference to Sun Sheng", () => {
  assert.match(stages[5].sides.sun.brief, /吴主传.*赤壁战后.*合肥.*武帝纪.*赤壁之前.*孙盛/);
  const refs = evidenceFor(5, "sun").map(({ ref }) => ref);
  assert.ok(refs.some(r => r.sourceId === "sgz47" && r.excerpt?.includes("权自率众围合肥")));
  assert.ok(refs.some(r => r.sourceId === "sgz01" && r.layer === "正文" && /攻合肥.*至赤壁/.test(r.excerpt)));
  assert.ok(refs.some(r => r.sourceId === "sgz01" && r.layer === "裴注" && r.citedWork === "孙盛异同评" && r.excerpt.includes("吴志为是")));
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
