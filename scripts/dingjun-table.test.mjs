import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { campToCrest, crestToFoot, deployment } from "../src/reader/dingjun.ts";
import { hanzhongTables } from "../src/reader/northSandTables.ts";
import { acts } from "../src/reader/hanzhong.ts";
import { hanzhongSeats } from "../src/reader/liuBeiItinerary.ts";

const table = hanzhongTables[3];
const attack = [0,1,2].map(stage => deployment(0,stage));
const defend = [0,1,2].map(stage => deployment(1,stage));

test("Dingjun covers Liu Bei's two orders without disclosing the result", () => {
  assert.equal(acts[3].id, "dingjun");
  assert.equal(hanzhongSeats[3], "liu");
  assert.deepEqual(table.plans.map(p => p.name), ["乘高出击", "先固营"]);
  assert.match(acts[3].options[0].label, /黄忠出击/);
  assert.match(acts[3].options[1].label, /先固营/);
  const view = readFileSync(new URL("../src/reader/DingjunTable.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(view + JSON.stringify([attack, defend, table]), /战死|救火|可击矣|分所将兵|斩渊|hanzhongLate|localStorage/);
});

test("the two grades meet at one crest and every bend stays south of the painted river", () => {
  const coordinates = path => path.match(/\d+/g).map(Number);
  const rear = coordinates(campToCrest), front = coordinates(crestToFoot);
  assert.deepEqual(rear.slice(-2), front.slice(0,2));
  for (const road of [front, rear]) {
    for (let i=1; i<road.length; i+=2) assert.ok(road[i] > 180 && road[i] < 1024);
  }
  assert.ok(rear[1] > rear.at(-1));
  assert.ok(front[1] < front.at(-1));
});

test("an uphill return retraces the charge while porters wait, or an escort brings them uphill", () => {
  assert.deepEqual(table.plans.map(p => p.supplyPath), [[2,0],[2,0]]);
  for (const [steps, road] of [[attack,crestToFoot],[defend,campToCrest]]) {
    assert.ok(steps.every(step => step.march === road));
    assert.deepEqual(steps.map(s => s.uphill), [false, false, true]);
    assert.ok(steps.every(step => step.column >= 0 && step.column <= 1 && step.haul >= 0 && step.haul <= 1));
  }
  assert.equal(attack[0].haul, defend[0].haul);
  assert.ok(attack[0].column < attack[1].column && attack[1].column > attack[2].column);
  assert.equal(attack[1].haul, attack[2].haul);
  assert.ok(defend[0].column > defend[1].column && defend[1].column < defend[2].column);
  assert.ok(defend[0].haul < defend[1].haul && defend[1].haul < defend[2].haul);
  assert.ok(defend[1].column - defend[1].haul < .05);
  assert.ok(defend[2].column > defend[2].haul);
});
