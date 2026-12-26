import { test } from "node:test";
import assert from "node:assert/strict";
import places from "../data/map-layers/china-places.v1.json" with { type: "json" };
import liu from "../data/person-trajectories/liu-bei.v1.json" with { type: "json" };
import { hanzhongFrame, hanzhongScene, hanzhongHolder, locations } from "../src/reader/hanzhongMapData.ts";
import { earlyActs } from "../src/reader/hanzhongEarly.ts";
import { lateActs } from "../src/reader/hanzhongLate.ts";

const acts = [...earlyActs, ...lateActs];
const inside = ([lon, lat, width], [x, y]) => Math.abs(x - lon) * 100 / 47 < width / 2 && Math.abs(y - lat) * 80 / 39 < width * .4;

test("Hanzhong reuses the existing town and journey coordinates, including the approximate anchors", () => {
  for (const [name, point] of Object.entries(locations)) {
    const { lon, lat } = ["dingjun", "mianyang"].includes(name)
      ? liu.stops.find(s => s.id === "liu-bei-stop-" + name + "-219").place.point
      : places.places.find(p => p.id === (name === "yangping" ? "yangpingguan" : name));
    assert.deepEqual(point, [lon, lat]);
  }
});

test("all six default shots fit their endpoints, and each report can focus its place", () => {
  for (const [index, act] of acts.entries()) {
    for (const step of [0, 1, 2, 3]) {
      const scene = hanzhongScene(index, step, step === 3, false);
      assert.ok(scene.frame[2] >= 8);
      assert.ok(inside(scene.frame, locations[act.focus]), act.title);
      for (const mark of scene.marks) assert.ok(inside(scene.frame, locations[mark.at]), act.title + mark.label);
      for (const { from, to } of scene.routes) {
        assert.ok(scene.marks.some(mark => mark.at === from));
        assert.ok(scene.marks.some(mark => mark.at === to));
      }
    }
    for (const { focus } of act.reports) {
      if (!focus) continue;
      const frame = hanzhongFrame(index, 1, false, false, focus);
      const scene = hanzhongScene(index, 1, false, false, focus);
      assert.ok(inside(frame, locations[focus]));
      assert.ok(scene.detail ? ["yangping", "dingjun"].includes(focus) : scene.marks.some(mark => mark.at === focus));
    }
  }
});

test("supply is a conjectural counterflow to the urgent letter, not an observed march or guaranteed delivery", () => {
  assert.deepEqual(hanzhongScene(2, 0, false, false).routes.map(r => r.kind), ["letter"]);
  for (const step of [1, 2, 3]) {
    const scene = hanzhongScene(2, step, step === 3, false);
    assert.match(scene.caption, /情境推想/);
    assert.deepEqual(scene.routes.map(r => [r.kind, r.from, r.to]), [
      ["letter", "yangping", "chengdu"], ["relay", "chengdu", "yangping"],
    ]);
  }
});

test("the commandery changes only after the fifth reveal, independently of the player's order", () => {
  for (let index = 0; index < 4; index++) {
    assert.equal(hanzhongHolder(index, false), "曹操");
    assert.equal(hanzhongHolder(index, true), "曹操");
  }
  assert.equal(hanzhongHolder(4, false), "曹操");
  assert.equal(hanzhongHolder(4, true), "蜀汉");
  assert.equal(hanzhongHolder(5, false), "蜀汉");
  assert.equal(hanzhongHolder(5, true), "蜀汉");
});

test("no advance, withdrawal or eastern dispatch is revealed merely by advancing the shot", () => {
  for (const step of [1, 2, 3]) {
    assert.equal(hanzhongScene(0, step, false, false).routes[0].kind, "plan");
    assert.equal(hanzhongScene(1, step, false, false).routes[0].kind, "plan");
    assert.doesNotMatch(hanzhongScene(3, step, false, false).caption, /出击/);
    assert.equal(hanzhongScene(4, step, false, false).routes[0].to, "yangping");
    assert.equal(hanzhongScene(5, step, false, false).routes.length, 0);
  }
  assert.equal(hanzhongScene(1, 3, true, false).routes[0].kind, "army");
  assert.equal(hanzhongScene(4, 3, true, false).routes[0].to, "changan");
  assert.equal(hanzhongScene(5, 3, true, false).routes[0].to, "jiangling");
  const recap = hanzhongScene(5, 3, true, true);
  assert.deepEqual(recap.routes.map(r => r.kind), ["army", "army", "link"]);
  assert.ok(recap.marks.every(mark => inside(recap.frame, locations[mark.at])));
});
