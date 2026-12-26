import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import relief from "../src/assets/terrain/qishan-hillshade.json" with { type: "json" };
import { earlyActs } from "../src/reader/qishanEarly.ts";
import { lateActs } from "../src/reader/qishanLate.ts";
import { groundAt, groundQuestion, groundSources as source } from "../src/reader/qishanGround.ts";
import { locations, qishanFrame, qishanScene } from "../src/reader/qishanMapData.ts";

const acts = [...earlyActs, ...lateActs];
const local = ["hill", "town", "water"];
const strategic = ["hanzhong", "jieting", "qishan"];
const ids = sites => sites.map(s => s.id).sort();
const evidence = sites => sites.flatMap(s => s.sources);
// Include quoted text, source titles and the risks a player can read before ordering.
const before = (index, side, overview = false) =>
  JSON.stringify([groundQuestion(index, side), groundAt(index, side, false, overview)]);

test("each site's value and risk are separate from its evidence and it is selectable on the current map", () => {
  for (const [i, act] of acts.entries()) {
    const questions = act.seats.map(({ side }) => groundQuestion(i, side));
    assert.equal(new Set(questions).size, questions.length, act.title);
    for (const question of questions) assert.match(question, /.+？$/);
    for (const { side } of act.seats) {
      for (const revealed of [false, true]) {
        const sites = groundAt(i, side, revealed);
        const { marks, detail } = qishanScene(i, revealed ? 3 : 0, side, revealed, false);
        assert.ok(sites.length >= 3 && new Set(ids(sites)).size === sites.length);
        for (const site of sites) {
          assert.ok(site.name && site.value && site.risk && site.value !== site.risk);
          assert.ok(detail ? local.includes(site.id) : marks.some(m => m.at === site.id), site.id);
          assert.equal(Boolean(site.fact), site.sources.length > 0, site.id);
          for (const citation of site.sources) {
            assert.ok(citation.work && citation.layer && citation.excerpt && citation.passageId);
            assert.ok(Object.values(source).includes(citation), "quotation outside the audited pool");
          }
        }
      }
    }
  }
});

test("opening a quotation cannot disclose the two deployments, the Wei command or the appointment", () => {
  // Wei Yan's proposal also mentions 主力. Only the actual deployment must be withheld.
  assert.doesNotMatch(before(0, "liang"), /疑军|主力.{0,6}祁山|祁山.{0,6}主力|亮身率|三郡|街亭/);
  assert.deepEqual(evidence(groundAt(0, "liang", false)), [source.oldGuard, source.depot]);
  const first = evidence(groundAt(0, "liang", true));
  assert.ok(first.includes(source.main) && first.includes(source.diversion));
  for (const side of ["liang", "rui"]) {
    assert.doesNotMatch(before(1, side), /曹真|张郃|真督诸军|军郿|街亭/);
    assert.ok(evidence(groundAt(1, side, true)).includes(source.garrison));
  }
  assert.doesNotMatch(before(1, "rui"), /姜维|上邽/);
  assert.ok(evidence(groundAt(1, "liang", false)).includes(source.shut));
  assert.doesNotMatch(before(2, "liang"), /马谡|谡督|南山|汲道/);
  assert.ok(evidence(groundAt(2, "liang", true)).includes(source.vanguard));
});

test("switching scale keeps the same battle phase and connects the vanguard with the main force and base", () => {
  for (const [index, side, initial, outcome] of [
    [3, "su", "survey", "camp"], [3, "ping", "survey", "camp"],
    [4, "he", "camp", "rally"], [4, "ping", "cut", "rally"],
  ]) {
    for (const revealed of [false, true]) {
      assert.deepEqual(ids(groundAt(index, side, revealed)), local);
      assert.deepEqual(ids(groundAt(index, side, revealed, true)), strategic);
      for (const focus of ["", ...local, ...strategic]) {
        const args = [index, revealed ? 3 : 1, side, revealed, false, focus];
        const wide = qishanScene(...args, true);
        assert.equal(wide.detail, undefined);
        assert.deepEqual(wide.frame, qishanFrame(...args, true));
        assert.ok(strategic.every(id => wide.marks.some(m => m.at === id)));
        assert.deepEqual(wide.routes.map(r => [r.from, r.to]), [["hanzhong", "qishan"], ["hanzhong", "jigu"]]);
        assert.doesNotMatch(JSON.stringify(wide), /汲道|溃散|鸣鼓|败|退军/);
        assert.equal(qishanScene(...args, false).detail, revealed ? outcome : initial);
      }
    }
  }
});

test("Wang Ping learns about the broken water supply before ordering, Zhang He only after ordering", () => {
  for (const wide of [false, true]) {
    for (const side of ["su", "ping"]) {
      assert.doesNotMatch(before(3, side, wide), /依阻南山|不下据城|舍水上山|绝其汲道|断水|大破之|溃散/);
      assert.doesNotMatch(JSON.stringify(groundAt(3, side, true, wide)), /绝其汲道|大破之|众尽星散/);
    }
    assert.doesNotMatch(before(4, "he", wide), /绝其汲道|截断汲道|击破前军|大破之|星散|溃散|收合诸营/);
    assert.ok(evidence(groundAt(4, "ping", false, wide)).includes(source.cut));
    assert.doesNotMatch(before(4, "ping", wide), /徐徐收合|率将士而还|鸣鼓自持|收拢各营/);
    assert.ok(evidence(groundAt(4, "he", true, wide)).includes(source.cut));
  }
  assert.ok(evidence(groundAt(4, "ping", true)).includes(source.rally));
  assert.doesNotMatch(before(5, "liang"), /自贬|斩谡|三郡复归|复三郡/);
});

test("the hillshade matches its linear lon/lat grid and covers each strategic camera and dispatch close-up", () => {
  const { bbox: [west, south, east, north], width, height } = relief;
  const image = readFileSync(new URL("../src/assets/terrain/qishan-hillshade.webp", import.meta.url));
  assert.equal(image.toString("ascii", 8, 16), "WEBPVP8 ");
  assert.equal(image.readUInt16LE(26) & 0x3fff, width);
  assert.equal(image.readUInt16LE(28) & 0x3fff, height);
  assert.equal(width / (east - west), height / (north - south));
  // cmdProject covers 47° × 39° in a 100 × 80 viewBox; the camera keeps that aspect ratio.
  function covered([lon, lat, span]) {
    const dx = span / 2 * 47 / 100, dy = span * .4 * 39 / 80;
    assert.ok(lon - dx >= west && lon + dx <= east && lat - dy >= south && lat + dy <= north,
      `relief ends inside frame ${lon}, ${lat}, ${span}`);
  }
  for (const coords of Object.values(locations)) covered([...coords, 0]);
  for (const [i, act] of acts.entries()) {
    for (const { side, reports } of act.seats) {
      for (const step of [0, 1, 2, 3]) {
        for (const focus of ["", ...reports.map(r => r.focus)]) {
          covered(qishanFrame(i, step, side, step === 3, false, focus, true));
        }
      }
    }
  }
  covered(qishanFrame(5, 3, "liang", true, true, ""));
});
