import { test } from "node:test";
import assert from "node:assert/strict";
import places from "../data/map-layers/china-places.v1.json" with { type: "json" };
import { locations, qishanFrame, qishanScene } from "../src/reader/qishanMapData.ts";
import { earlyActs } from "../src/reader/qishanEarly.ts";
import { lateActs } from "../src/reader/qishanLate.ts";

const inside = ([lon, lat, width], [x, y]) =>
  Math.abs(x - lon) * 100 / 47 < width / 2 && Math.abs(y - lat) * 80 / 39 < width * .4;

test("Qishan preserves the existing city anchors and shows all six acts and their dispatch locations", () => {
  for (const [key, id] of [["hanzhong", "nanzheng"], ["changan", "changan"]]) {
    const { lon, lat } = places.places.find(p => p.id === id);
    assert.deepEqual(locations[key], [lon, lat]);
  }
  for (const [i, act] of [...earlyActs, ...lateActs].entries()) {
    for (const { side, reports } of act.seats) {
      for (const step of [0, 1, 2, 3]) {
        const { frame, marks, routes } = qishanScene(i, step, side, step === 3, false);
        assert.ok(frame[2] >= 8);
        for (const { at } of marks) assert.ok(inside(frame, locations[at]), act.title + at);
        for (const { from, to } of routes) {
          assert.ok(marks.some(m => m.at === from) && marks.some(m => m.at === to));
        }
      }
      for (const { focus } of reports) {
        if (!focus) continue;
        const shot = qishanScene(i, 1, side, false, false, focus);
        const frame = qishanFrame(i, 1, side, false, false, focus);
        if (shot.detail) {
          assert.ok(["hill", "water", "town", "jieting"].includes(focus));
          assert.ok(inside(frame, locations.jieting));
        } else {
          assert.ok(shot.marks.some(m => m.at === focus), act.title + focus);
          assert.ok(inside(frame, locations[focus]), act.title + focus);
        }
      }
    }
  }
});

test("the opening cannot disclose the deployments, the Wei order or the vanguard appointee", () => {
  for (const step of [0, 1, 2, 3]) {
    const start = qishanScene(0, step, "liang", false, false);
    assert.equal(start.routes.length, 0);
    assert.doesNotMatch(JSON.stringify(start), /疑军|主力/);
    assert.doesNotMatch(JSON.stringify(qishanScene(1, step, "rui", false, false)), /张郃|曹真/);
    assert.doesNotMatch(JSON.stringify(qishanScene(2, step, "liang", false, false)), /马谡/);
  }
  assert.deepEqual(qishanScene(0, 3, "liang", true, false).routes.map(r => r.to), ["qishan", "jigu"]);
  assert.match(qishanScene(1, 3, "rui", true, false).caption, /曹真.*张郃/);
  assert.match(JSON.stringify(qishanScene(2, 3, "liang", true, false)), /马谡/);
});

test("Jieting advances only with the seat's knowledge, never a focus or step alone", () => {
  for (const focus of ["", "hill", "water", "town", "jieting"]) {
    for (const step of [0, 1, 2, 3]) {
      for (const side of ["su", "ping"]) {
        assert.equal(qishanScene(3, step, side, false, false, focus).detail, "survey");
        assert.equal(qishanScene(3, step, side, true, false, focus).detail, "camp");
      }
      assert.equal(qishanScene(4, step, "he", false, false, focus).detail, "camp");
      assert.equal(qishanScene(4, step, "ping", false, false, focus).detail, "cut");
      assert.equal(qishanScene(4, step, "ping", true, false, focus).detail, "rally");
    }
  }
});

test("district responses are not Shu conquests and the map waits for the sixth reveal to show the restoration", () => {
  const districts = scene => scene.marks.filter(mark => mark.district);
  assert.equal(districts(qishanScene(0, 3, "liang", true, false)).length, 0);
  for (const side of ["rui", "liang"]) {
    const pins = districts(qishanScene(1, 2, side, false, false));
    assert.deepEqual(pins.map(m => m.at), ["nanan", "tianshui", "anding"]);
    assert.ok(pins.every(m => !m.party));
  }
  assert.equal(districts(qishanScene(5, 2, "liang", false, false)).length, 0);
  for (const review of [false, true]) {
    const scene = qishanScene(5, 3, "liang", true, review);
    assert.deepEqual(districts(scene).map(m => m.party), ["cao", "cao", "cao"]);
    assert.ok(scene.routes.some(r => r.to === "hanzhong"));
    assert.ok(scene.marks.every(m => inside(scene.frame, locations[m.at])));
  }
});
