import test from "node:test";
import assert from "node:assert/strict";
import { trestle, valleyMove, xiegu } from "../src/reader/xieguTerrain.ts";
import { hanzhongTables } from "../src/reader/northSandTables.ts";

const view = (plan, phase, pressure, reserve=false) => ({seat:"cao",plan,phase,pressure,reserve,layer:"move"});

test("斜谷进军和北山运米可查，预演不给出回程和武都结局", () => {
  assert.equal(xiegu.sites.length, hanzhongTables[4].points.length);
  assert.match(xiegu.sources[0].excerpt, /出斜谷/);
  assert.match(xiegu.sources[1].layer, /裴注引《云别传》/);
  assert.match(xiegu.note, /未明言回程/);
  const text=xiegu.sources.map(s=>s.excerpt);
  for(const plan of [0,1]) for(const phase of [0,1,2,3]) for(const pressure of [true,false]) for(const reserve of [true,false]) {
    const v=view(plan,phase,pressure,reserve);
    assert.ok(xiegu.brief(v));
    text.push(xiegu.brief(v));
    const {wagons,front,guard}=valleyMove(v);
    assert.ok(wagons.every((at,i)=>at>=0 && at<=100 && (!i || (plan===1 ? at<wagons[i-1] : at>wagons[i-1]))));
    if(plan===1) assert.ok(guard<wagons[2] && front>wagons[0]);
  }
  assert.doesNotMatch(text.join(""), /五月|遂还长安|取得汉中|徙氐/);
});

test("栈道受阻，运粮停在北面，北撤辎重则积在南段，前军已过而后卫未过", () => {
  const [south,north]=trestle;
  const block=valleyMove(view(1,3,true));
  assert.ok(block.front>north && block.guard<south);
  assert.ok(block.wagons[0]>=south && block.wagons[0]<north && block.wagons[2]<south);
  const clear=valleyMove(view(1,3,false));
  assert.ok(clear.guard>north);
  assert.ok(block.wagons[0]-block.wagons[2]<clear.wagons[0]-clear.wagons[2]);
  assert.ok(valleyMove(view(0,3,true)).wagons.every(at=>at>north));
  assert.ok(valleyMove(view(0,3,false)).wagons[0]<south);
});

test("留粮可从南口接济后卫，不能让堵住的辎重穿过狭段", () => {
  for(const phase of [2,3]) {
    const plain=valleyMove(view(1,phase,true));
    const relay=valleyMove(view(1,phase,true,true));
    assert.equal(plain.aid,null);
    assert.ok(relay.guard<relay.aid && relay.aid<relay.wagons[2] && relay.aid<trestle[0]);
    assert.deepEqual(relay.wagons,plain.wagons);
    assert.ok(valleyMove(view(0,phase,true,true)).aid<trestle[0]);
  }
});
