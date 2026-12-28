import assert from "node:assert/strict";
import test from "node:test";
import { baima, baimaMove } from "../src/reader/baimaTerrain.ts";
import { guanduTables } from "../src/reader/northSandTables.ts";
import { filmSources as f } from "../src/reader/guanduFilmSources.ts";

const view=(plan,phase,pressure=false)=>({seat:"cao",plan,phase,pressure,layer:"move"});

test("白马下令前只引围城军情与荀攸的预判，不引用袁军实际动向",()=>{
  const table=guanduTables[1].cao;
  assert.deepEqual(table.plans.map(p=>p.name),["直救白马","佯渡再折东"]);
  assert.equal(baima.sites.length,table.points.length);
  assert.deepEqual(baima.sources.map(s=>s.excerpt),[f.besieged.excerpt,f.baima.excerpt]);
  assert.match(baima.sources[1].layer,/荀攸献策/);
  assert.match(baima.note,/情境推想/);
  for(const plan of [0,1]) for(const pressure of [true,false]) {
    const text=baima.steps.map((_,phase)=>baima.brief(view(plan,phase,pressure)));
    assert.equal(new Set(text).size,4);
    assert.doesNotMatch(JSON.stringify(baima)+text.join(""),/绍闻兵渡|绍即分兵|兼行趣白马|斩良|斩颜良|遂解白马围|徙其民/);
  }
});

test("延津只作出渡河之势，轻兵随后东进而辎重停在渡口，直救则先到城外",()=>{
  const march=[0,1,2,3].map(phase=>baimaMove(view(1,phase)));
  const direct=[0,1,2,3].map(phase=>baimaMove(view(0,phase)));
  assert.deepEqual(march.map(v=>v.showBoats),[false,true,false,false]);
  assert.equal(march[1].approach,1);
  assert.equal(march[1].east,0);
  assert.ok(march[2].east>0 && march[2].east<1);
  assert.equal(march[3].east,1);
  assert.equal(march[2].wagons,1);
  assert.equal(march[3].wagons,1);
  assert.ok(direct.every(v=>!v.showBoats && !v.east));
  assert.equal(direct[2].approach,1);
  assert.ok(direct[3].wagons>direct[2].wagons && direct[3].wagons<1);
});

test("佯渡有可能落空，切换北岸反应只改变假设中的袁军调动",()=>{
  for (const plan of [0,1]) for (const phase of [0,1,2,3]) {
    const {west,...own}=baimaMove(view(plan,phase));
    const {west:stay,...other}=baimaMove(view(plan,phase,true));
    assert.deepEqual(own,other);
    assert.equal(stay,0);
    if (phase<2) assert.equal(west,0);
  }
  assert.ok(baimaMove(view(1,3)).west>baimaMove(view(0,3)).west);
});
