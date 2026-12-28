import assert from "node:assert/strict";
import test from "node:test";
import { guanduSources as s } from "../src/reader/guanduSources.ts";
import { guanduTables } from "../src/reader/northSandTables.ts";
import {
  atGate, gate, nightPatrol, nightRaid, patrol, reinforce, relief, sortie,
} from "../src/reader/wuchaoTerrain.ts";

const phases = [0, 1, 2, 3];
const run = (move, plan, pressure = false, reserve = false) =>
  phases.map(phase => move({ plan, phase, pressure, reserve }));

test("乌巢四席沿用各自下令前的史料，四步推想与展开的引文都不泄露他方军令或结果", () => {
  const cases = [
    [4, "yuan", nightPatrol, [s.depot, s.screenPlan], /许攸|荀攸|贾诩|乌巢|夜袭/],
    [4, "cao", nightRaid, [s.arrival, s.doubt], /沮授|蒋奇|支军|绍营北四十里/],
    [5, "yuan", relief, [s.rescue, s.attack, s.counter], /曹洪|曹操亲|轻骑|许攸|贼骑稍近/],
    [5, "cao", gate, [s.blockRiders], /张郃|郭图|主力救粮|重兵攻|轻骑救/],
  ];
  for (const [index, seat, scene, sources, hidden] of cases) {
    const table = guanduTables[index][seat];
    assert.deepEqual(scene.sources, sources);
    assert.equal(scene.sites.length, table.points.length);
    assert.equal(scene.steps.length, phases.length);
    assert.equal(Boolean(scene.reserve), index === 4);
    const text = [JSON.stringify(scene), JSON.stringify(table)];
    for (const plan of [0, 1]) for (const pressure of [false, true]) {
      for (const reserve of scene.reserve ? [false, true] : [false]) {
        const frames = phases.map(phase => scene.brief({ seat, plan, phase, pressure, reserve, layer:"move" }));
        assert.ok(frames.every(line => line.trim().length > 0));
        text.push(...frames);
      }
    }
    const exposed = text.join("\n");
    assert.doesNotMatch(exposed, hidden);
    assert.doesNotMatch(exposed, /绍复不从|留曹洪守|步骑五千|会明至|贼在背后|大破琼|乌巢失守|攻破乌巢|绍众大溃|投曹/);
  }
});

test("袁军另派护兵能提早示警，代价是前线少了后备，粮车仍沿同一条路走", () => {
  const outer = run(patrol, 0, true);
  const front = run(patrol, 1, true);
  for (const i of phases) {
    assert.equal(outer[i].outer, true);
    assert.equal(front[i].outer, false);
    assert.equal(outer[i].frontCovered, i === 0);
    assert.equal(front[i].frontCovered, true);
    assert.equal(outer[i].cart, front[i].cart);
    if (i > 0) {
      assert.ok(outer[i].cart > outer[i-1].cart);
      assert.ok(outer[i].watch > outer[i-1].watch);
    }
  }
  assert.ok(outer.findIndex(p => p.alarm) < front.findIndex(p => p.alarm));
  assert.equal(front.at(-1).alarm, true);
});

test("夜间举火使巡哨和行军双方更早察觉人影，平静时不会凭空报敌", () => {
  for (const [move, plan, detected] of [[patrol, 0, "alarm"], [sortie, 0, "contact"], [sortie, 1, "contact"]]) {
    const lit = run(move, plan, true, true).findIndex(p => p[detected]);
    const dim = run(move, plan, true, false).findIndex(p => p[detected]);
    assert.ok(lit > 0 && lit < dim);
    for (const lamp of [true, false]) assert.ok(run(move, plan, false, lamp).every(p => !p[detected]));
  }
  assert.deepEqual(run(patrol, 1, true, true), run(patrol, 1, true, false));
});

test("曹军轻兵遇哨会沿侧路回撤，斥候探路往返时主力留营", () => {
  const open = run(sortie, 0);
  const checked = run(sortie, 0, true);
  assert.equal(checked[0].home, true);
  assert.equal(checked[0].at, 0);
  assert.ok(checked.slice(1).every(p => !p.home));
  assert.ok(open[3].at > open[2].at && !open[3].returning);
  assert.ok(checked[3].at < checked[2].at && checked[3].returning);
  for (const pressure of [false, true]) {
    const scouts = run(sortie, 1, pressure);
    assert.ok(scouts.every(p => p.home && !p.raid));
    assert.ok(scouts[3].returning && scouts[3].at < scouts[2].at);
  }
});

test("袁军主力只能选一个方向，粮道受阻时北路停步，南路仍能前进", () => {
  for (const plan of [0, 1]) {
    const clear = run(reinforce, plan);
    const jam = run(reinforce, plan, true);
    for (const i of phases) {
      assert.equal(jam[i].north, plan === 0);
      assert.equal(jam[i].departed, i > 0);
      assert.equal(jam[i].southAt, clear[i].southAt);
      assert.equal(clear[i].stalled, false);
    }
    assert.equal(jam[3].stalled, true);
    assert.equal(jam[3].northAt, jam[2].northAt);
    assert.ok(jam[3].northAt < clear[3].northAt);
    assert.ok(jam[3].southAt > jam[2].southAt);
  }
});

test("曹军抽兵才能护住后路，合兵时来骑越近越危险，预演不判定破营", () => {
  const split = run(atGate, 0, true);
  const all = run(atGate, 1, true);
  const far = run(atGate, 1);
  for (const i of phases) {
    assert.equal(split[i].behind, i > 0);
    assert.equal(all[i].behind, false);
    assert.equal(split[i].riders, all[i].riders);
    assert.equal(split[i].threatened, false);
    assert.equal(far[i].threatened, false);
    if (i > 0) {
      assert.ok(split[i].detachment > split[i-1].detachment);
      assert.ok(all[i].attackers > all[i-1].attackers);
      assert.ok(all[i].riders > far[i].riders);
    }
  }
  assert.equal(all[0].threatened, false);
  assert.equal(all[3].threatened, true);
});
