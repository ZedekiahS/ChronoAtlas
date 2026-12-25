import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { placePlates, plateWidth } from "../src/reader/battlePlates.ts";
import { mapRivers, riverPaths } from "../src/reader/mapLayers.ts";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const scenes = read("src/reader/battleScenes.ts") + read("src/reader/shuScenes.ts");
const painter = read("scripts/paint/battles.mjs");

test("every painted layer is laid down on the box it was cut from", () => {
  const files = Object.fromEntries(Array.from(scenes.matchAll(/import (\w+) from "\.\.\/assets\/battles\/(\w+)\/(\w+)\.webp"/g), ([, name, plan, sheet]) => [name, { plan, sheet }]));
  const painted = Object.fromEntries(painter.split("export function ").slice(1).map(body => [body.match(/^\w+/)[0],
    Object.fromEntries(Array.from(body.matchAll(/k\.layer\("(\w+)", (\d+), (\d+), (\d+), (\d+)/g), ([, sheet, ...box]) => [sheet, box.map(Number)]))]));
  // The hills of 猇亭 are turned round when they are kept.
  for (const box of Object.values(painted.camps)) box[0] = 1200 - box[0] - box[2];
  const laid = Array.from(scenes.matchAll(/src: (\w+), box: \[([\d, ]+)\]/g), ([, name, box]) => ({ ...files[name], box: box.split(", ").map(Number) }));
  assert.deepEqual(laid.map(({ plan, sheet }) => plan + "/" + sheet).sort(), Object.entries(painted).flatMap(([plan, sheets]) => Object.keys(sheets).map(sheet => plan + "/" + sheet)).sort());
  for (const { plan, sheet, box } of laid) {
    assert.deepEqual(box, painted[plan][sheet], plan + "/" + sheet);
    assert.ok(box[0] >= 0 && box[1] >= 0 && box[0] + box[2] <= 1200 && box[1] + box[3] <= 760, plan + "/" + sheet);
  }
  for (const { plan, sheet } of Object.values(files)) assert.ok(existsSync(new URL(`../src/assets/battles/${plan}/${sheet}.webp`, import.meta.url)));
});

test("a name plate leaves less room for a dot than for a character", () => {
  assert.equal(plateWidth("江陵"), 42);
  assert.equal(plateWidth("江陵 · 曹仁"), 16 + 4 * 13 + 3 * 6);
});

test("plates at the edge move inside, keep clear of others, and go when their place is out of view", () => {
  const frame = { left: 0, right: 300, top: 0, bottom: 200 };
  const box = (x, y, w = 80) => ({ left: x - w / 2, right: x + w / 2, top: y - 12, bottom: y + 12 });
  const place = signs => placePlates(signs, frame).map((step, i) => step && {
    left: signs[i].plate.left + step[0], right: signs[i].plate.right + step[0], top: signs[i].plate.top + step[1], bottom: signs[i].plate.bottom + step[1],
  });
  assert.deepEqual(placePlates([{ dot: [150, 100], plate: box(150, 75) }], frame), [[0, 0]]);
  assert.deepEqual(placePlates([{ dot: [320, 100], plate: box(260, 100) }], frame), [null]);
  const signs = [
    { dot: [280, 100], plate: box(332, 100) }, { dot: [250, 100], plate: box(250, 125) },
    { dot: [20, 195], plate: box(20, 220) }, { dot: [40, 190], plate: box(80, 190) },
  ];
  const placed = place(signs);
  for (const [i, a] of placed.entries()) {
    assert.ok(a.left >= 0 && a.right <= 300 && a.top >= 0 && a.bottom <= 200, String(i));
    for (const b of placed.slice(i + 1)) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, String(i));
  }
});

test("rivers curve through every surveyed point", () => {
  const paths = riverPaths((lon, lat) => [lon, lat]);
  mapRivers.forEach((river, i) => {
    const ends = Array.from(paths[i].d.matchAll(/(?:M|C[^ ]+ [^ ]+ )([-\d.]+),([-\d.]+)/g), match => match.slice(1).map(Number));
    const points = river.lines.flat();
    assert.equal(ends.length, points.length, river.id);
    ends.forEach((end, n) => end.forEach((value, axis) => assert.ok(Math.abs(value - points[n][axis]) < .001, river.id)));
  });
});
