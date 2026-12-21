import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { guanduSides } from "../src/reader/liuBeiItinerary.ts";
import { guanduColors, guanduFrame, guanduLabelBox, guanduPlaces, guanduRiverJoin, guanduSituation } from "../src/reader/guanduMapData.ts";
import { factionColors, factionDisplayName } from "../src/reader/factions.ts";
import { mapRivers } from "../src/reader/mapLayers.ts";
import { normalizeMapView, DEFAULT_MAP_VIEW } from "../src/reader/navigation.ts";

const scene = (index, side, revealed = false) => guanduSituation({ mode: "guandu", index, side }, revealed);
const watch = (index, watchStep) => guanduSituation({ mode: "guandu", index, side: "cao" }, watchStep === 2, watchStep);

test("Guandu uses the annual controller palette for all three sides", () => {
  const palette = factionColors();
  assert.equal(factionDisplayName("蜀汉", 200), "刘备");
  assert.deepEqual(guanduColors, { cao: palette.get("曹操"), yuan: palette.get("袁绍"), liu: palette.get("蜀汉") });
});

test("both candidate destinations are visible without hinting at the Baima feint", () => {
  for (const side of guanduSides) {
    const { marks, moves } = scene(1, side);
    assert.deepEqual(moves, []);
    assert.deepEqual(marks.map(mark => mark.at), ["liyang", "baima", "guandu", "yanjin"]);
  }
});

test("spectator steps reveal each move in the historical sequence", () => {
  const views = index => [0, 1, 2].map(step => watch(index, step));
  assert.deepEqual(views(1).map(s => s.moves.map(m => m.to)), [
    ["yanjin"], ["yanjin", "yanjin"], ["yanjin", "yanjin", "baima"],
  ]);
  assert.deepEqual(views(2).map(s => s.moves.map(m => m.to)), [
    ["south"], ["south", "south"], ["south", "south", "guandu"],
  ]);
  assert.deepEqual(views(3).map(s => s.moves.map(m => m.to)), [["xu"], ["xu"], ["xu", "runan"]]);
  assert.deepEqual(views(4).map(s => s.sketch), ["grain", "report", "raid"]);
  assert.deepEqual(views(5).map(s => s.sketch), ["alarm", "split", "fall"]);
  for (let index = 0; index < 6; index++) {
    assert.deepEqual(watch(index, 2), scene(index, "cao", true));
  }
});

test("the night map keeps each commander's reports private until both orders are in", () => {
  assert.deepEqual(guanduFrame(4), guanduFrame(5));
  assert.ok(!("wuchao" in guanduPlaces));
  assert.equal(scene(4, "yuan").sketch, "grain");
  assert.equal(scene(4, "cao").sketch, "report");
  assert.equal(scene(5, "yuan").sketch, "alarm");
  assert.equal(scene(5, "cao").sketch, "riders");
  assert.equal(scene(4, "liu").sketch, null);
  assert.equal(scene(5, "liu").sketch, null);
  for (const side of guanduSides) {
    assert.equal(scene(4, side, true).sketch, "raid");
    assert.equal(scene(5, side, true).sketch, "fall");
    for (const index of [4, 5]) for (const revealed of [false, true]) {
      const { marks, moves } = scene(index, side, revealed);
      assert.deepEqual(marks.map(mark => mark.at), side === "liu" ? ["guandu", "xu", "runan"] : ["guandu"]);
      assert.deepEqual(moves, []);
    }
  }
});

test("spectator shots 13–18 move to the camp board and add only the actions in each dispatch", async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { WatchCamps } = await server.ssrLoadModule("/src/reader/GuanduMap.tsx");
    const frames = [4, 5].flatMap(index => [0, 1, 2].map(step => {
      const { sketch } = watch(index, step);
      const html = renderToStaticMarkup(createElement(WatchCamps, { sketch }));
      assert.match(html, /近营示意.*不按比例/);
      assert.match(html, /查看郡图/);
      assert.match(html, /乌巢粮营.*袁军大营.*曹军大营/);
      return html;
    }));
    assert.deepEqual(frames.map(html => Array.from(html.matchAll(/data-action="([^"]+)"/g), match => match[1])), [
      ["接应粮车"], ["许攸来投"], ["轻兵夜行"], ["猛攻粮营"],
      ["猛攻粮营", "轻骑救粮", "重兵攻营"], ["猛攻粮营", "轻骑救粮", "重兵攻营"],
    ]);
    assert.doesNotMatch(frames.slice(0, 5).join(""), /失守|破营/);
    assert.match(frames[5], /曹军破营.*曹营未下/);
  } finally { await server.close(); }
});

test("the confrontation gets one joint banner at Guandu and no invented camp coordinates", () => {
  for (let i = 3; i < 6; i++) for (const side of guanduSides) {
    const fronts = scene(i, side).marks.filter(m => m.front);
    assert.deepEqual(fronts.map(m => m.at), ["guandu"]);
    const box = guanduLabelBox(fronts[0]);
    assert.ok(box.width >= 110 && box.height >= 30);
    assert.equal(box.dx, 0);
    assert.ok(box.dy + box.height / 2 < 0);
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
    for (const [w, h] of [[280, 212], [280, 265], [335, 310], [720, 360], [900, 450]]) {
      const scale = Math.min(w / width, h / (width * .8));
      const boxes = [];
      for (const mark of scene(index, "liu", true).marks) {
        const [a, b] = guanduPlaces[mark.at];
        const { width: labelWidth, height, dx, dy } = guanduLabelBox(mark);
        const x = (a - lon) * 100 / 47 * scale + dx;
        const y = (lat - b) * 80 / 39 * scale + dy;
        assert.ok(Math.abs(x) + labelWidth / 2 < w / 2 && Math.abs(y) + height / 2 < h / 2, mark.label);
        if (index >= 4) assert.ok(x + labelWidth / 2 < w / 2 - Math.min(.43 * w, 188) - 7, mark.label);
        for (const box of boxes) {
          assert.ok(Math.abs(box.x - x) > (box.width + labelWidth) / 2 || Math.abs(box.y - y) > (box.height + height) / 2, mark.label);
        }
        boxes.push({ x, y, width: labelWidth, height });
      }
    }
  }
});
