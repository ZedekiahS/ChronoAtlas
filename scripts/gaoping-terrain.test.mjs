import test from "node:test";
import assert from "node:assert/strict";
import { gaopingTables } from "../src/reader/lateSandTables.ts";
import { gaoping, gaopingMove } from "../src/reader/gaopingTerrain.ts";

const view = (seat, plan, pressure, phase = 3) => ({seat, plan, pressure, phase, layer: "move"});

test("高平陵三席的沙盘与抉择同序，史料只叙下令前的处境", () => {
  for (const [seat, table] of Object.entries({fan: gaopingTables[1], ...gaopingTables[2]})) {
    const scene = gaoping[seat];
    assert.equal(scene.sites.length, table.points.length);
    for (const [x, y] of scene.sites) assert.ok(x > 0 && x < 100 && y > 0 && y < 100);
    assert.equal(scene.steps.length, 4);
    const copy = scene.sources.map(source => source.excerpt);
    for (const plan of [0,1]) for (const pressure of [false,true]) {
      let last = 0;
      for (const phase of [0,1,2,3]) {
        const v = view(seat, plan, pressure, phase);
        const state = gaopingMove(v);
        assert.ok(state.main.at >= last && state.main.at <= 100);
        last = state.main.at;
        assert.ok(scene.brief(v));
        copy.push(scene.brief(v));
        if (phase === 0) assert.equal(state.main.at, 0);
      }
    }
    assert.doesNotMatch(copy.join(""), /矫诏|南奔爽|洛水为誓|投刀|富家翁|夷三族/);
  }
});

test("桓范向北接兵与向南出城各有一道关口，查验未过不得越界", () => {
  for (const plan of [0, 1]) {
    const free = gaopingMove(view("fan", plan, false));
    const hold = gaopingMove(view("fan", plan, true));
    assert.equal(free.main.at, 100);
    assert.equal(free.barrier, null);
    assert.equal(hold.main.at, gaopingMove(view("fan", plan, true, 2)).main.at);
    assert.ok(hold.main.at < 100);
    assert.deepEqual(hold.barrier, plan ? [605,354] : [515,210]);
  }
});

test("洛水只通使者时，帐幔车马仍在桥北，单传奏章不绕蒋济处", () => {
  const stalled = gaopingMove(view("yi", 0, true));
  const pass = gaopingMove(view("yi", 0, false));
  assert.equal(stalled.main.at, pass.main.at);
  assert.ok(stalled.aid.at < pass.aid.at);
  assert.deepEqual(stalled.barrier, [540,414]);
  assert.match(pass.main.d, /587 387/);
  assert.doesNotMatch(gaopingMove(view("yi", 1, false)).main.d, /587 387/);
});

test("曹爽赴许不经过洛水浮桥，接应迟到时车驾仍能向东；北归则停在南岸", () => {
  const east = gaopingMove(view("shuang", 0, true));
  const north = gaopingMove(view("shuang", 1, true));
  assert.equal(east.main.at, 100);
  assert.ok(east.aid.at < 100);
  assert.doesNotMatch(east.main.d, /540 468/);
  assert.match(north.main.d, /540 468/);
  assert.ok(north.main.at < 100);
  assert.equal(gaopingMove(view("shuang", 1, false)).main.at, 100);
  assert.deepEqual(north.barrier, [540,467]);
});
