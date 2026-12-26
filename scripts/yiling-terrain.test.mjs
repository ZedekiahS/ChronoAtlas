import assert from "node:assert/strict";
import test from "node:test";
import { tableFor } from "../src/reader/sandTable.ts";
import { yilingTables } from "../src/reader/southSandTables.ts";
import { acts } from "../src/reader/yiling.ts";
import { fieldFor, fields, isSupport, tents } from "../src/reader/yilingTerrain.ts";

const seats = [
  [2, "liu", "zigui", "gorge", /猇亭|降魏|舍船|伏兵/],
  [4, "sun", "yidao", "ferry", /舍船|上岸|解围|城牢粮足|粮食充足|城墙牢固|得人心/],
  [4, "liu", "xiaoting", "camps", /伏兵|兵疲|守得住孙桓|城牢粮足/],
  [5, "sun", "fangong", "assault", /茅|马鞍山|破四十|截断后路/],
];
const lane = (scheme, unit) => scheme.lanes.find(route => route.unit === unit);
// Only the ends matter here. Bends can change with the terrain painting.
const end = route => route.path.match(/-?[\d.]+/g).slice(-2).map(Number);

test("only the four intended Yiling seats have custom fields, with two orders and no revealed outcomes", () => {
  for (const index of acts.keys()) for (const side of ["liu", "sun", "cao"]) {
    const expected = seats.find(([i, s]) => i === index && side === s);
    assert.equal(fieldFor(index, side), expected?.[3]);
  }
  for (const [index, side, id, key, hidden] of seats) {
    const { order } = acts[index].seats.find(seat => seat.side === side);
    const table = tableFor(yilingTables[index], side);
    const field = fields[key];
    assert.equal(order.id, "yiling-" + id);
    assert.equal(field.places.length, table.points.length);
    assert.equal(field.schemes.length, 2);
    assert.equal(field.schemes.length, order.options.length);
    assert.match(field.basis, /《.+传》/);
    const preview = JSON.stringify([field, table]);
    assert.doesNotMatch(preview, hidden);
    assert.doesNotMatch(preview, /火攻|火烧|放火|白帝|正确答案/);
    assert.ok(!preview.includes(order.historical));
  }
});

test("every rehearsal keeps movement and support visible across three phases", () => {
  for (const field of Object.values(fields)) {
    assert.equal(field.steps.length, 3);
    assert.equal(field.actions.length, field.steps.length - 1);
    assert.ok(field.places.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100));
    for (const { lanes, reports, risk: [x, y] } of field.schemes) {
      assert.ok(x >= 0 && x <= 1536 && y >= 0 && y <= 1024);
      assert.equal(reports.length, field.steps.length);
      assert.ok(reports.every(Boolean));
      assert.ok(lanes.some(route => isSupport(route.unit)));
      assert.ok(lanes.some(route => !isSupport(route.unit)));
      for (const route of lanes) {
        assert.equal(isSupport(route.unit), ["barge", "porter", "evac"].includes(route.unit));
        assert.equal(route.status.length, field.steps.length);
        assert.ok(route.status.every(Boolean));
        assert.equal(route.at.length, field.steps.length);
        assert.ok(route.at.every(t => t >= 0 && t <= 1));
        assert.ok(new Set(route.at).size > 1, route.name);
      }
    }
  }
});

test("at Zigui the same boats turn back farther when the grain convoy gives way", () => {
  const [probe, press] = fields.gorge.schemes;
  for (const unit of ["fleet", "barge"]) assert.equal(lane(probe, unit).path, lane(press, unit).path);
  for (const scheme of [probe, press]) {
    const [start, out, back] = lane(scheme, "fleet").at;
    assert.ok(start < out && back < out);
  }
  const held = lane(probe, "barge").at, moving = lane(press, "barge").at;
  assert.equal(held[1], held[2]);
  assert.ok(held[2] < moving[1] && moving[1] < moving[2]);
  assert.ok(lane(probe, "fleet").at[2] < lane(press, "fleet").at[2]);
  assert.ok(lane(press, "foot"));
});

test("Yidao relief crosses the river with supplies diverted, holding keeps troops on the front bank", () => {
  const [relief, hold] = fields.ferry.schemes;
  const south = end(lane(relief, "barge"))[1], north = end(lane(hold, "barge"))[1];
  assert.ok(end(lane(hold, "foot"))[1] < north && north < south && south < end(lane(relief, "foot"))[1]);
  assert.ok(lane(relief, "barge").at[2] < 1);
  assert.ok(lane(relief, "foot").at[2] < 1);
});

test("the same land column can take grain from porters climbing inland or meet boats downstream", () => {
  const [hill, river] = fields.camps.schemes;
  assert.equal(lane(hill, "foot").path, lane(river, "foot").path);
  assert.ok(end(lane(hill, "barge"))[0] < end(lane(river, "barge"))[0]);
  const boat = lane(hill, "barge").at, porter = lane(hill, "porter").at;
  assert.ok(boat[0] < boat[1] && boat[1] === boat[2]);
  assert.ok(porter[0] === porter[1] && porter[1] < porter[2]);
  const receiver = lane(river, "porter").at;
  assert.ok(receiver[1] > receiver[2]);
});

test("at Xiaoting a blocked flank leaves the front alone, while withdrawal leads back to evacuation", () => {
  const [attack, withdraw] = fields.assault.schemes;
  const [flank, front] = attack.lanes.filter(r => r.unit === "foot").sort((a, b) => end(a)[1] - end(b)[1]);
  const closestCamp = route => {
    const [x, y] = end(route);
    return tents.reduce((a, b) => Math.hypot(x-a[0], y-a[1]) < Math.hypot(x-b[0], y-b[1]) ? a : b);
  };
  assert.notEqual(closestCamp(flank), closestCamp(front));
  assert.ok(front.at[0] < front.at[1] && front.at[1] === front.at[2]);
  assert.ok(flank.at[0] < flank.at[2] && flank.at[2] < flank.at[1]);
  assert.ok(lane(attack, "porter"));
  const retreat = lane(withdraw, "foot"), evac = lane(withdraw, "evac");
  assert.ok(end(retreat)[0] > end(front)[0]);
  assert.ok(evac.at[0] < evac.at[1] && evac.at[1] === evac.at[2]);
});
