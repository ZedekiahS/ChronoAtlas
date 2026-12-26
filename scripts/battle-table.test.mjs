import assert from "node:assert/strict";
import test from "node:test";
import { tableFor } from "../src/reader/sandTable.ts";
import { tableRoutes } from "../src/reader/tableRoutes.ts";
import { guanduTables, hanzhongTables } from "../src/reader/northSandTables.ts";
import { redCliffsTables, jingzhouTables, yilingTables } from "../src/reader/southSandTables.ts";
import { gaopingTables, shuTables } from "../src/reader/lateSandTables.ts";
import { stages } from "../src/reader/redCliffs.ts";
import { guanduActs } from "../src/reader/guandu.ts";
import { acts as yiling } from "../src/reader/yiling.ts";
import { acts as jingzhou, seatsOf, seats as jing } from "../src/reader/jingzhou.ts";
import { films, acts as gaoping } from "../src/reader/gaoping.ts";
import { acts as hanzhong } from "../src/reader/hanzhong.ts";
import { seats as shu } from "../src/reader/shuFall.ts";
import { hanzhongSeats, shuSeatKeys } from "../src/reader/liuBeiItinerary.ts";

const campaigns = [
  [guanduTables, guanduActs.map(a => a.decisions.map(d => [d.actor, d.options]))],
  [redCliffsTables, stages.map(a => a.choice ? [[a.choice.side, a.choice.decision.options]] : a.seats.map(s => [s.side, s.options]))],
  [yilingTables, yiling.map(a => a.seats.map(s => [s.side, s.order.options]))],
  [jingzhouTables, jingzhou.map((_, i) => seatsOf(i).map(k => [jing[k].side, jing[k].options]))],
  [gaopingTables, gaoping.map(a => a.films.map(k => [films[k].side, films[k].order.options]))],
  [shuTables, shuSeatKeys.map(keys => keys.map(k => [k, shu[k].options]))],
  [hanzhongTables, hanzhong.map((a,i) => [[hanzhongSeats[i], a.options]])],
];
const tables = campaigns.flatMap(([data]) => data.flatMap(act => act.points ? [act] : Object.values(act)));

test("seven campaigns offer a preview for every order at the correct seat", () => {
  for (const [acts, script] of campaigns) {
    assert.equal(acts.length, script.length);
    script.forEach((seats, i) => {
      const act = acts[i];
      if (act.points) assert.equal(seats.length, 1, act.title);
      else assert.deepEqual(Object.keys(act).sort(), seats.map(([side]) => side).sort());
      for (const [side, options] of seats) {
        const table = tableFor(act, side);
        assert.equal(table.plans.length, options.length, table.title);
        assert.equal(new Set(table.plans.map(p => p.name)).size, options.length, table.title);
        assert.equal(new Set(table.plans.map(p => p.path.join())).size, options.length, table.title);
      }
    });
  }
  assert.equal(tables.length, 59);
  assert.equal(tables.flatMap(t => t.plans).length, 121);
});

test("routes, support lines and uncertainties are inspectable on the same field", () => {
  for (const { title, points, plans, mist } of tables) {
    assert.ok(mist && points.length >= 3, title);
    assert.equal(new Set(points.map(([name]) => name)).size, points.length, title);
    for (const [i,[name,,x,y,why]] of points.entries()) {
      assert.ok(why && name.length <= 5 && x >= 12 && x <= 88 && y >= 18 && y <= 84, title + name);
      for (const [other,,u,v] of points.slice(i+1)) {
        assert.ok(Math.abs(x-u) >= 26 || Math.abs(y-v) >= 30, title + name + other);
      }
    }
    for (const plan of plans) {
      assert.ok(plan.supply && plan.intent && plan.risk && points[plan.at], plan.name);
      for (const path of [plan.path, plan.supplyPath]) {
        assert.ok(path.length >= 2 && path.every((id,i) => points[id] && id !== path[i-1]), plan.name);
      }
    }
  }
});

test("no opponent's seat, concealed fire ships or surprise night raid in a preview", () => {
  assert.equal(tableFor(guanduTables[4], "liu"), undefined);
  assert.equal(tableFor(redCliffsTables[4], "liu"), undefined);
  const northBank = JSON.stringify(tableFor(redCliffsTables[4], "cao"));
  assert.doesNotMatch(northBank, /诈降|引火|火攻|火船|周瑜|程普|樊口/);
  assert.match(JSON.stringify(tableFor(redCliffsTables[4], "sun")), /火船/);
  const yuan = JSON.stringify(tableFor(guanduTables[4], "yuan"));
  assert.doesNotMatch(yuan, /许攸|夜袭|夜出|烧粮|曹操亲/);
  assert.notEqual(tableFor(shuTables[1], "jiang-wei"), tableFor(shuTables[1], "zhuge-xu"));
});

test("a road keeps the same geometry across plans, travel directions, layers and comparisons", () => {
  for (const table of tables) {
    const roads = new Map();
    for (const layer of ["path", "supplyPath"]) {
      const compared = tableRoutes(table, layer);
      assert.equal(new Set(compared.map(part => part.key)).size, compared.length, table.title);
      table.plans.forEach((plan, pick) => {
        const single = tableRoutes(table, layer, pick);
        const path = plan[layer];
        path.slice(1).forEach((to, i) => {
          const from = path[i], key = [Math.min(from, to), Math.max(from, to)].join("-");
          const direction = from < to ? "forward" : "reverse";
          for (const batch of [single, compared]) {
            const part = batch.find(leg => leg.key === key);
            assert.ok(part?.[direction].includes(pick), table.title + plan.name + key);
            const geometry = [part.d, part.mx, part.my, part.angle];
            if (!roads.has(key)) roads.set(key, geometry);
            assert.deepEqual(geometry, roads.get(key), table.title + plan.name + key);
          }
        });
      });
    }
  }
});

test("shared supply appears once, with opposite traffic kept distinct", () => {
  const [wagons] = tableRoutes(guanduTables[2].cao, "supplyPath");
  assert.deepEqual(wagons.reverse, [0, 1]);
  assert.deepEqual(wagons.forward, []);
  const couriers = tableRoutes(hanzhongTables[5], "supplyPath");
  assert.equal(couriers.length, 2);
  for (const leg of couriers) {
    assert.deepEqual(leg.forward, [0]);
    assert.deepEqual(leg.reverse, [1]);
  }
});

test("Baima relief and Chibi patrols stay on the bank, and upstream ships stay in the channel", () => {
  // Check the southern bulge of SandTerrain's river (centre near y=200 at x=525).
  function yAt(leg, x) {
    const [ax, ay, , cy, bx, by] = leg.d.slice(1).split(/[Q ]/).map(Number);
    const t = (x - ax) / (bx - ax);
    return ay * (1-t)**2 + 2*cy*t*(1-t) + by*t*t;
  }
  const baima = tableFor(guanduTables[1], "cao");
  for (const layer of ["path", "supplyPath"]) {
    for (const leg of tableRoutes(baima, layer)) {
      if (leg.to === 2) assert.ok(yAt(leg, 525) > 241);
    }
    const watch = tableRoutes(redCliffsTables[4].sun, layer).find(leg => leg.key === "0-4");
    assert.ok(yAt(watch, 525) > 314);
  }
  for (const ship of tableRoutes(redCliffsTables[3].sun, "path")) {
    assert.ok(Math.abs(yAt(ship, 525) - 200) < 40);
  }
});
