import assert from "node:assert/strict";
import test from "node:test";
import { acts, seatAt, seats } from "../src/reader/jingzhou.ts";
import { jingzhouSources } from "../src/reader/jingzhouSources.ts";
import { fieldFor, fields, preview } from "../src/reader/jingzhouTerrain.ts";
import { floodMoves, floodReport } from "../src/reader/fanWater.ts";
import { tableFor } from "../src/reader/sandTable.ts";
import { jingzhouTables } from "../src/reader/southSandTables.ts";

// Passages that disclose the decision or the other side's next move belong in the reveal.
const boards = [
  [0, "liu", "seal", "jianghan", ["accepted", "marched"], /关羽受了印|马上受拜/],
  [1, "cao", "fan", "flood", ["oath", "resolved", "lateHelp"], /沉白马|盟誓|徐晃救至/],
  [3, "liu", "rear", "jianghan", ["eased", "withdrew", "feign"], /诈病|装病|白衣渡江/],
  [3, "sun", "alliance", "upstream", ["eased", "withdrew"], /守军已撤|已抽空|羽果信之/],
  [4, "liu", "arrow", "jianghan", ["shot", "stateBetween", "lateHelp"], /关羽犹豫|攻破围屯|江陵已失/],
  [5, "liu", "gate", "gongan", ["wept", "lured", "homeLetters"], /流涕而降|麋芳已降|江陵已降/],
  [5, "cao", "chase", "jianghan", ["standDown", "maicheng", "captured"], /曹仁解严|退守麦城|败走麦城/],
];
const phases = [0, 1, 2];
const conditions = key => fields[key].conditions?.map((_,i) => i) ?? [0];

test("Jingzhou maps only the seven terrain decisions, keeping later testimony out of the previews", () => {
  for (const index of acts.keys()) for (const side of ["liu", "sun", "cao"]) {
    assert.equal(fieldFor(index, side), boards.find(([i, s]) => index === i && side === s)?.[2]);
  }
  for (const [index, side, key, ground, hidden, spoiler] of boards) {
    assert.equal(seatAt(index, side), key);
    const field = fields[key];
    const table = tableFor(jingzhouTables[index], side);
    assert.equal(field.ground, ground);
    assert.equal(field.sites.length, table.points.length);
    assert.ok(field.sites.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100));
    assert.equal(field.steps.length, 3);
    assert.equal(field.actions.length, 2);
    assert.ok([field.title, ...field.steps, ...field.actions].every(text => text.trim()));
    assert.equal(table.plans.length, 2);
    assert.equal(table.plans.length, seats[key].options.length);
    assert.ok(field.sources.length);
    for (const source of field.sources) {
      assert.ok(jingzhouSources[source]?.excerpt, source);
      assert.ok(!hidden.includes(source), key + " discloses " + source);
    }
    const trials = conditions(key).flatMap(c => [0, 1].flatMap(p => phases.map(t => preview(key, p, t, c))));
    const visible = JSON.stringify([field, table, trials]);
    assert.doesNotMatch(visible, spoiler);
    assert.doesNotMatch(visible, /关羽被擒|斩关羽|正确答案/);
    assert.ok(!visible.includes(seats[key].historical));
  }
});

test("all fourteen Jingzhou plans rehearse orders and provisions in three steps for each condition", () => {
  for (const [, , key] of boards) for (const c of conditions(key)) {
    const runs = [0, 1].map(plan => phases.map(phase => preview(key, plan, phase, c)));
    assert.notDeepEqual(runs[0], runs[1], key);
    for (const run of runs) for (const { report, lanes, guard } of run) {
      assert.ok(report.trim(), key);
      if (key !== "rear") assert.equal(guard, undefined, key);
      if (key === "fan") {
        assert.deepEqual(lanes, []);
        continue;
      }
      assert.ok(lanes.some(lane => lane.side === "grain"), key);
      assert.ok(lanes.some(lane => ["liu", "sun", "cao"].includes(lane.side)), key);
      for (const lane of lanes) {
        assert.ok(lane.name.trim());
        assert.match(lane.d, /^M/);
        assert.doesNotMatch(lane.d, /NaN|undefined|Infinity/);
        assert.ok(lane.at >= 0 && lane.at <= 1, lane.name);
      }
    }
  }
});

test("Fan keeps the water-dependent boat exit separate from the land routes", () => {
  for (const plan of [0, 1]) for (const phase of phases) for (const water of [0, 1, 2]) {
    assert.equal(preview("fan", plan, phase, water).report, floodReport(plan, phase, water));
    const move = floodMoves(plan, phase, water);
    assert.equal(move.cut, water === 2);
    assert.equal(move.sailing, plan === 1 && phase === 2 && !move.cut);
  }
  assert.notEqual(floodMoves(1, 2, 0).sail, floodMoves(1, 2, 1).sail);
});

test("only Guan Yu can rehearse shifting guards from both rear towns without gaining troops", () => {
  for (const c of conditions("rear")) {
    const distribution = plan => phases.map(phase => preview("rear", plan, phase, c).guard);
    const [start, moving, end] = distribution(0);
    const total = g => g.front + g.jiangling + g.gongan;
    assert.equal(total(start), total(moving));
    assert.equal(total(start), total(end));
    assert.ok(start.front <= moving.front && moving.front <= end.front && start.front < end.front);
    for (const town of ["jiangling", "gongan"]) {
      assert.ok(start[town] > end[town] && end[town] >= 0, town);
    }
    assert.deepEqual(distribution(1), [start, start, start]);
    const firstWave = preview("rear", 0, 1, c).lanes;
    assert.equal(firstWave.find(l => l.unit === "boat").at, 0);
    assert.ok(firstWave.some(l => l.awaitingLanding));
    assert.ok(preview("rear", 0, 2, c).lanes.every(l => !l.awaitingLanding));
  }
});

test("patrols delay the westbound boats and a blocked Han crossing keeps Cao Ren on the north bank", () => {
  const west = c => preview("alliance", 1, 2, c);
  assert.ok(west(1).signal && !west(0).signal);
  for (const boat of west(0).lanes) {
    assert.ok(west(1).lanes.find(l => l.name === boat.name).at < boat.at);
  }
  assert.deepEqual(preview("alliance", 0, 2, 1), preview("alliance", 0, 2, 0));
  for (const c of [0, 1]) {
    const [mid, end] = [1, 2].map(phase => preview("chase", 0, phase, c).lanes.filter(l => l.side === "cao"));
    assert.equal(mid.length, 1);
    assert.equal(end.length, 1);
    assert.equal(mid[0].d, end[0].d);
    assert.equal(mid[0].at === end[0].at, c === 1);
    assert.deepEqual(preview("chase", 1, 2, c), preview("chase", 1, 2, 0));
  }
});
