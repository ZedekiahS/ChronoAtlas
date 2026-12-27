import assert from "node:assert/strict";
import test from "node:test";
import { shuTables } from "../src/reader/lateSandTables.ts";
import { tableFor } from "../src/reader/sandTable.ts";
import { acts, seats } from "../src/reader/shuFall.ts";
import { fieldFor, fields, preview } from "../src/reader/shuTerrain.ts";

const boards = [
  [1, "jiang-wei", "return", "bridge", /三十里|只差一天|一日不及/],
  [1, "zhuge-xu", "block", "bridge", /只差一天|从桥头过|一日不及/],
  [3, "zhuge-zhan", "mouth", "fucheng", /战死|斩瞻|绵竹/],
  [3, "deng-ai-mianzhu", "wings", "mianzhu", /斩瞻|战死/],
  [4, "liu-shan-court", "court", "chengdu", /自缚|舆榇|安乐|自杀/],
  [4, "jiang-wei-jiange", "pass", "jiange", /投戈|请降|拔刀砍石|郪县|涪县/],
];
const routes = (plan, side) => plan.lanes.filter(r => r.side === side);
const movements = (plan, side) => routes(plan, side).map(({ d, progress }) => [d, progress]);
const variations = (key, p) => p === 0 || key === "block"
  ? Array.from({ length: Math.max(1, fields[key].options.length) }, (_, i) => i) : [0];

test("the six Shu fields match their seats only and keep results out of previews", () => {
  for (const index of acts.keys()) for (const side of Object.keys(seats)) {
    const expected = boards.find(([i, id]) => i === index && id === side);
    assert.equal(fieldFor(index, side), expected?.[2]);
  }
  for (const [index, side, key, ground, hidden] of boards) {
    assert.ok(acts[index].seats.includes(side));
    const field = fields[key], table = tableFor(shuTables[index], side);
    assert.equal(field.ground, ground);
    assert.equal(field.sites.length, table.points.length);
    assert.equal(field.plans.length, table.plans.length);
    assert.equal(field.plans.length, seats[side].options.length);
    assert.match(field.basis, /《.+》/);
    const variants = field.plans.flatMap((_, p) => variations(key, p).map(v => preview(key, p, v)));
    const text = JSON.stringify([field, variants, table.mist, table.points, table.plans.map(p => [p.name, p.supply, p.risk])]);
    assert.doesNotMatch(text, hidden, side);
    assert.ok(!text.includes(seats[side].historical), side);
  }
});

test("all fourteen rehearsals keep a separate supply route through three steps", () => {
  let total = 0;
  for (const [, , key] of boards) {
    const field = fields[key];
    assert.equal(field.steps.length, 3);
    assert.equal(field.actions.length, 2);
    for (const p of field.plans.keys()) {
      total++;
      for (const v of variations(key, p)) {
        const { reports, lanes } = preview(key, p, v);
        assert.equal(reports.length, field.steps.length);
        assert.ok(reports.every(Boolean));
        assert.ok(lanes.some(r => r.side === "grain"), key);
        assert.ok(lanes.some(r => r.side !== "grain" && new Set(r.progress).size > 1), key);
        for (const { d, name, progress } of lanes) {
          assert.match(d, /^M/);
          assert.equal(progress.length, field.steps.length, name);
          assert.ok(progress.every(t => t >= 0 && t <= 1), name);
        }
      }
    }
  }
  assert.equal(total, 14);
});

test("the same bridge can be held or vacated and Jiang Wei can turn back or continue north", () => {
  for (const [key, side, opponent] of [["return", "shu", "wei"], ["block", "wei", "shu"]]) {
    const a = preview(key, 0, 0), b = preview(key, 1, 0);
    assert.notDeepEqual(movements(a, side), movements(b, side));
    assert.ok(fields[key].options.length >= 2);
    assert.notDeepEqual(movements(a, opponent), movements(preview(key, 0, 1), opponent));
    if (key === "block") assert.notDeepEqual(movements(b, opponent), movements(preview(key, 1, 1), opponent));
  }
  // A turn back must reach the SAME bank as in Jiang Wei's view, even though the northbound path stops short.
  for (const [move, response] of [[0,0],[1,1]]) {
    const retreat = routes(preview("block",move,1),"shu")[0];
    assert.equal(retreat.d, routes(preview("return",0,response),"shu")[0].turn);
    assert.equal(retreat.progress[2], 1);
  }
});

test("at the pass mouth delaying changes the enemy deployment, not just the scout's road", () => {
  const seize = preview("mouth", 0, 0), wait = preview("mouth", 1, 0);
  assert.notDeepEqual(movements(seize, "shu"), movements(wait, "shu"));
  assert.notDeepEqual(movements(seize, "wei"), movements(wait, "wei"));
  assert.ok(new Set(routes(wait, "wei").map(r => r.d)).size >= 3);
});

test("Mianzhu sends both flanks forward together, separately from the grain", () => {
  const attack = preview("wings", 0, 0);
  const flank = name => routes(attack, "wei").find(r => r.name.includes(name));
  const left = flank("师纂"), right = flank("邓忠");
  assert.ok(left && right);
  assert.notEqual(left.d, right.d);
  for (const { progress: [start, advance] } of [left, right]) assert.notEqual(start, advance);
  const variationsOfAttack = variations("wings", 0).map(v => JSON.stringify(movements(preview("wings", 0, v), "wei")));
  assert.ok(new Set(variationsOfAttack).size >= 2);
  assert.notDeepEqual(movements(attack, "wei"), movements(preview("wings", 1, 0), "wei"));
});

test("Chengdu offers four distinct courses while the Jiange garrison controls passage", () => {
  const approaches = fields.court.plans.map((_, i) => JSON.stringify(movements(preview("court", i, 0), "shu")));
  assert.equal(new Set(approaches).size, 4);
  const leave = preview("pass", 0, 0), hold = preview("pass", 1, 0);
  for (const side of ["shu", "wei", "grain"]) {
    assert.notDeepEqual(movements(leave, side), movements(hold, side), side);
  }
});
