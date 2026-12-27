import assert from "node:assert/strict";
import test from "node:test";
import { briefing, crossing, fieldFor, fields, gateMove, reliefMove } from "../src/reader/chibiTerrain.ts";
import { fireSources as fire } from "../src/reader/fireSources.ts";
import { siegeSources as siege } from "../src/reader/siegeSources.ts";
import { tableFor } from "../src/reader/sandTable.ts";
import { redCliffsTables } from "../src/reader/southSandTables.ts";

const seats = [
  [4, "sun", "south", [fire.clash, fire.few], /东南风|曹军大败|延烧岸上/],
  [4, "cao", "north", [fire.ill, fire.vanguard], /诈降|火船|火攻|引火|走舸|东南风|樊口|各领万人/],
  [5, "sun", "relief", [siege.facing, siege.short], /牛金|获马|得马|夷陵围解/],
  [5, "cao", "gate", [siege.wall, siege.trapped], /夷陵|甘宁|吕蒙|凌统|夏水|天人也/],
];
const flags = [false, true];
const currents = flags.flatMap(along => flags.map(fast => ({ along, fast })));

test("only the two commanding seats in each final Chibi act rehearse their own orders and evidence", () => {
  for (const index of redCliffsTables.keys()) for (const side of ["sun", "cao", "liu"]) {
    assert.equal(fieldFor(index, side), seats.find(([i, s]) => i === index && s === side)?.[2]);
  }
  for (const [index, side, key, evidence, hidden] of seats) {
    const field = fields[key];
    const table = tableFor(redCliffsTables[index], side);
    assert.equal(table.plans.length, 2);
    assert.equal(field.steps.length, 4);
    assert.equal(field.sites.length, table.points.length);
    assert.ok(field.sites.every(point => point.every(n => n >= 0 && n <= 100)));
    assert.deepEqual(field.sources, evidence);
    assert.ok(field.sources.every(s => s.excerpt.trim()));
    for (const weather of currents) for (const pressure of flags) {
      const runs = table.plans.map((_, plan) =>
        field.steps.map((_, phase) => briefing(key, plan, phase, { ...weather, pressure })));
      assert.ok(runs.flat().every(text => text.trim()));
      assert.notDeepEqual(runs[0], runs[1], key);
      assert.doesNotMatch(JSON.stringify([field, table, runs]), hidden);
    }
  }
});

test("both banks see the same crossing until the outer picket stops or admits the approaching ship", () => {
  for (const weather of currents) {
    const run = (bank, plan, pressure) => crossing(bank, plan, { ...weather, pressure });
    const admitted = run("south", 0, false);
    const stopped = run("south", 0, true);
    assert.deepEqual(admitted.main, run("north", 0, false).main);
    assert.deepEqual(stopped.main, run("north", 1, false).main);
    assert.deepEqual(stopped.main.slice(0, -1), admitted.main.slice(0, -1));
    assert.ok(stopped.stopped && !admitted.stopped);
    assert.deepEqual(stopped.main.at(-1), stopped.limit);
    assert.ok(admitted.main.at(-1)[1] < admitted.limit[1]);
    for (const route of [admitted, stopped]) {
      assert.ok(route.pickup[1] > route.main.at(-1)[1]);
      assert.ok(route.pickup[1] < route.support.at(-2)[1]);
    }
    assert.ok(stopped.pickup[1] > admitted.pickup[1]);
    assert.equal(run("north", 0, false).pickup, undefined);
    const rush = run("north", 1, true);
    assert.deepEqual(rush.main, admitted.main);
    assert.notDeepEqual(rush.support, run("north", 1, false).support);
    assert.ok(rush.support.at(-1)[1] > run("north", 0, true).support.at(-1)[1]);
    assert.ok(run("south", 1, false).main.every(([, y]) => y > admitted.limit[1]));
  }
});

test("sending relief leaves fewer banners until the lead ship returns, provisions follow behind", () => {
  const outbound = reliefMove(0, 1, false);
  assert.ok(outbound.reduced && outbound.load < outbound.at);
  assert.deepEqual(outbound, reliefMove(0, 1, true));
  const delayed = reliefMove(0, 3, true);
  const safe = reliefMove(0, 3, false);
  assert.ok(delayed.returning && delayed.reduced && delayed.at > safe.at);
  assert.ok(delayed.load > delayed.at && !safe.reduced);
  for (const phase of [0, 1, 2, 3]) assert.equal(reliefMove(1, phase, true).reduced, false);
});

test("riders reverse on the sortie route and a cut crossing strands both them and their followers", () => {
  const ditch = gateMove(0, 1, false).position;
  const safe = gateMove(0, 3, false);
  const blocked = gateMove(0, 3, true);
  assert.deepEqual(gateMove(0, 2, true), gateMove(0, 2, false));
  assert.ok(safe.returning && safe.position < ditch && safe.followers < ditch);
  assert.ok(blocked.threat && blocked.position > ditch && blocked.followers > blocked.position);
  assert.ok(blocked.followers < gateMove(0, 2, true).position);
  for (const phase of [0, 1, 2, 3]) assert.equal(gateMove(1, phase, true).riding, false);
});

test("a crosswind shifts the approach downstream and fast water moves the recovery point", () => {
  const trip = (along, fast) => crossing("south", 0, { along, fast, pressure: false });
  for (const fast of flags) {
    assert.ok(trip(true, fast).main.at(-1)[0] > trip(false, fast).main.at(-1)[0]);
  }
  for (const along of flags) {
    const slow = trip(along, false);
    const swift = trip(along, true);
    assert.ok(swift.limit[0] > slow.limit[0]);
    assert.deepEqual(swift.watch, slow.watch);
    assert.ok(swift.support.at(-1)[0] > slow.support.at(-1)[0]);
    assert.ok(swift.support.at(-1)[1] > swift.support.at(-2)[1]);
  }
});
