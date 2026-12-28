import assert from "node:assert/strict";
import test from "node:test";

import { filmSources as f } from "../src/reader/guanduFilmSources.ts";
import { guanduTables } from "../src/reader/northSandTables.ts";
import { crossing, landing, slope, yanjin } from "../src/reader/yanjinTerrain.ts";

test("延津两席的地名、方案顺序和下令前史料对应原推演", () => {
  const act = guanduTables[2];
  assert.deepEqual(Object.keys(yanjin).sort(), ["cao", "yuan"]);
  assert.deepEqual(act.cao.plans.map(p=>p.name), ["收兵入垒", "守坡待机"]);
  assert.deepEqual(act.yuan.plans.map(p=>p.name), ["分兵南下", "大军紧追"]);
  assert.deepEqual(yanjin.cao.sources, [f.lookout, f.fallback, f.bait]);
  assert.deepEqual(yanjin.yuan.sources, [f.west, f.cross]);
  const spoilers = /文丑|斩丑|大破之|骑不满六百|陈乱|未也/;
  for (const [seat,s] of Object.entries(yanjin)) {
    assert.equal(s.sites.length,act[seat].points.length);
    assert.equal(s.steps.length,4);
    assert.doesNotMatch(JSON.stringify(s),spoilers);
    for (const plan of [0,1]) for (const pressure of [false,true]) {
      const frames = s.steps.map((_,phase)=>s.brief({seat,phase,plan,pressure,layer:"move"}));
      assert.ok(frames.every(Boolean));
      assert.equal(new Set(frames).size,4);
      assert.doesNotMatch(frames.join(""),spoilers);
    }
  }
});

test("坡下驻兵等追骑分散才出动，收兵入垒时车队仍在营外", () => {
  for (const pressure of [true,false]) {
    const waiting = [0,1,2,3].map(phase=>slope({phase,plan:1,pressure}));
    assert.deepEqual(waiting.map(s=>s.ride),[0,0,0,pressure ? 0:1]);
    assert.equal(waiting[1].scatter,false);
    assert.equal(waiting[2].scatter,!pressure);
    const withdrawn = slope({phase:2,plan:0,pressure});
    assert.equal(withdrawn.ride,1);
    assert.ok(withdrawn.convoy>0 && withdrawn.convoy<1);
    assert.equal(withdrawn.convoy,waiting[2].convoy);
  }
});

test("延津前队折返时，主力北留可以接渡，南进时则堵在渡头", () => {
  for (const plan of [0,1]) {
    const ferry = (phase,pressure=true)=>crossing({phase,plan,pressure});
    const first = ferry(1), second = ferry(2), back = ferry(3), clear = ferry(3,false);
    assert.ok(first.lead>0 && first.lead<landing);
    assert.equal(first.army,0);
    assert.ok(second.lead>landing && clear.lead>second.lead);
    assert.ok(back.lead<second.lead);
    if (plan===0) {
      assert.equal(second.army,0);
      assert.equal(back.army,0);
      assert.ok(back.lead<landing);
    } else {
      assert.ok(second.army>0 && second.army<landing);
      assert.ok(back.army>0 && back.army<landing);
      assert.ok(back.lead>landing && clear.army>landing);
      assert.equal(back.grain,second.grain);
      assert.ok(back.grain<clear.grain);
    }
  }
});
