import assert from "node:assert/strict";
import test from "node:test";
import { guanduSides } from "../src/reader/liuBeiItinerary.ts";
import { guanduFrame, guanduLabelBox, guanduPlaces, guanduRiverJoin, guanduSituation } from "../src/reader/guanduMapData.ts";
import { mapRivers } from "../src/reader/mapLayers.ts";
import { normalizeMapView, DEFAULT_MAP_VIEW } from "../src/reader/navigation.ts";

const scene = (index, side, revealed = false) => guanduSituation({ mode: "guandu", index, side }, revealed);

test("the night map keeps each commander's reports private until both orders are in", () => {
  assert.deepEqual(guanduFrame(4), guanduFrame(5));
  assert.ok(!("wuchao" in guanduPlaces));
  const waiting = scene(4, "yuan");
  assert.deepEqual(waiting.sketch, { status: "两军相持", messenger: false, raid: false, relief: false });
  assert.deepEqual(scene(4, "liu"), waiting);
  assert.deepEqual(scene(5, "liu"), waiting);
  assert.deepEqual(scene(4, "cao").sketch, { status: "乌巢粮营", messenger: true, raid: false, relief: false });
  for (const side of ["cao", "yuan"]) {
    assert.deepEqual(scene(5, side).sketch, { status: "乌巢告急", messenger: false, raid: false, relief: false });
  }
  for (const side of guanduSides) {
    assert.deepEqual(scene(4, side, true).sketch, { status: "乌巢告急", messenger: true, raid: true, relief: false });
    assert.deepEqual(scene(5, side, true).sketch, { status: "乌巢失守", messenger: false, raid: true, relief: true });
    for (const index of [4, 5]) for (const revealed of [false, true]) {
      const { marks, moves } = scene(index, side, revealed);
      assert.deepEqual(marks.map(mark => mark.at), ["guandu"]);
      assert.deepEqual(moves, []);
    }
  }
});

test("the Han river passes through Yanjin with Liyang north and Baima south of the channel", () => {
  const { lines } = mapRivers.find(r => r.id === "huang");
  assert.ok(lines.some(line => line.at(-1).every((v, i) => v === guanduRiverJoin[0][i])));
  const lower = lines.find(line => line[0].every((v, i) => v === guanduRiverJoin[1][i]));
  function bank([lon, lat]) {
    const i = lower.findIndex(point => point[0] >= lon);
    const [x, y] = lower[i - 1], [u, v] = lower[i];
    return lat - (y + (v - y) * (lon - x) / (u - x));
  }
  assert.ok(Math.abs(bank(guanduPlaces.yanjin)) < .001);
  assert.ok(bank(guanduPlaces.liyang) > 0);
  assert.ok(bank(guanduPlaces.baima) < 0);
  assert.ok(bank(guanduPlaces.south) < 0);
});

test("Guandu distinguishes the western feint, the pursuit south of the river and the letter to Xu", () => {
  const moves = (index, revealed) => scene(index, "yuan", revealed).moves;
  assert.deepEqual(moves(0, false).map(m => m.to), ["pei"]);
  assert.ok(moves(0, true).some(m => m.side === "liu" && m.to === "pingyuan"));
  assert.ok(guanduPlaces.yanjin[0] < guanduPlaces.baima[0]);
  assert.ok(guanduPlaces.liyang[1] > guanduPlaces.baima[1]);
  assert.ok(guanduPlaces.south[1] < guanduPlaces.yanjin[1]);
  assert.deepEqual(moves(1, true).map(m => [m.from, m.to]), [
    ["guandu", "yanjin"], ["liyang", "yanjin"], ["yanjin", "baima"],
  ]);
  assert.deepEqual(moves(2, false).map(m => m.side), ["cao"]);
  assert.ok(moves(2, true).some(m => m.side === "yuan" && m.to === "south"));
  assert.deepEqual(moves(3, false).map(m => [m.side, m.to, !!m.letter]), [
    ["cao", "xu", true], ["liu", "runan", false],
  ]);
});

test("the six Guandu views fit map navigation and projected labels remain distinct on narrow displays", () => {
  // Same linear scale and xMidYMid meet as the commandery map.
  for (let index = 0; index < 6; index++) {
    const [lon, lat, width] = guanduFrame(index);
    assert.notEqual(normalizeMapView(`0 0 ${width} ${width * .8}`), DEFAULT_MAP_VIEW);
    for (const [w, h] of [[280, 265], [335, 310], [720, 360], [900, 450]]) {
      const scale = Math.min(w / width, h / (width * .8));
      const boxes = [];
      for (const mark of scene(index, "cao", true).marks) {
        const [a, b] = guanduPlaces[mark.at];
        const { width: labelWidth, dx, dy } = guanduLabelBox(mark);
        const x = (a - lon) * 100 / 47 * scale + dx;
        const y = (lat - b) * 80 / 39 * scale + dy;
        assert.ok(Math.abs(x) + labelWidth / 2 < w / 2 && Math.abs(y) + 12 < h / 2, mark.label);
        for (const box of boxes) {
          assert.ok(Math.abs(box.x - x) > (box.width + labelWidth) / 2 || Math.abs(box.y - y) > 24, mark.label);
        }
        boxes.push({ x, y, width: labelWidth });
      }
    }
  }
});
