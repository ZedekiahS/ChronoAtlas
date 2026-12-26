import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { shuSeatKeys, shuYears, journeyEntry, journeyQuery, journeyTitle, journeyYear, readJourney } from "../src/reader/liuBeiItinerary.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../src/reader/navigation.ts";
import { acts, blockedBy, entriesFor, forecastRecall, lastBeat, marksOf, memoryFor, ordered, places, routesOf, seats, waitingFor } from "../src/reader/shuFall.ts";
import { accounts, aftermath, haste, ledger, threads } from "../src/reader/shuRecapData.ts";
import { REVEALED } from "../src/reader/shuSeats.ts";
import { shuSources } from "../src/reader/shuSources.ts";
import { checkTiesKeepSecrets, checkWeighing, openBeforeOrder, sheets } from "./lib/council-checks.mjs";

// The pictures are files for the bundler. Here their paths are enough.
registerHooks({ load: (url, context, next) => url.endsWith(".webp") ? { format: "module", shortCircuit: true, source: `export default ${JSON.stringify(url)}` } : next(url, context) });
const { shuOutcomes, shuScene } = await import("../src/reader/shuScenes.ts");

const keys = shuSeatKeys.flat();
const lines = seat => seat.shots.flatMap(shot => shot.steps.flatMap(step => step.lines));
const cited = seat => lines(seat).flatMap(line => line.cite ?? (line.letter ? [line.letter] : []));
const words = seat => lines(seat).flatMap(line => typeof line === "string" ? [line]
  : [line.say, line.note, line.hush, line.title, line.by, ...line.points ?? []]).filter(Boolean);
/** Everything that a seat can show before its order. */
function before(key) {
  const seat = seats[key];
  const { text, ids } = openBeforeOrder({ ...seat, files: seat.file, options: seat.options }, shuSources);
  const all = [...new Set([...ids, ...cited(seat)])];
  return {
    ids: all, quotes: all.map(id => shuSources[id].excerpt).join("\n"),
    text: [text, ...words(seat), ...seat.opening, ...seat.freeze.flat(), seat.order.title, seat.order.lead, seat.lead ?? "", seat.title, seat.question].join("\n"),
  };
}

test("every act and seat agrees with the map address", () => {
  assert.equal(acts.length, shuYears.length);
  assert.deepEqual(Object.keys(seats).sort(), [...keys].sort());
  const ids = keys.flatMap(key => [seats[key].id, seats[key].weighing.probe.id, seats[key].weighing.forecast.id]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [index, act] of acts.entries()) for (const key of act.seats) {
    assert.equal(seats[key].act, index);
    const cursor = { mode: "shu-fall", index, side: key };
    const year = journeyYear(cursor);
    assert.deepEqual(readJourney(new URLSearchParams(journeyQuery(cursor)), { year }), cursor);
    assert.equal(readJourney(new URLSearchParams(journeyQuery(cursor)), { year: 263 }), null);
  }
  assert.equal(readJourney(new URLSearchParams("journey=shu-fall&stop=1&side=deng-ai"), { year: 262 }), null);
  assert.equal(readJourney(new URLSearchParams("journey=shu-fall&stop=8"), { year: 264 }), null);
  assert.deepEqual(journeyEntry("shu-fall", 263), { mode: "shu-fall", index: 0, side: "liu-shan" });
  assert.equal(journeyTitle(journeyEntry("shu-fall")), "灭蜀之战推演");
});

test("each seat asks one matter, one forecast and one order, evenly argued", () => {
  for (const key of keys) {
    const seat = seats[key];
    checkWeighing(seat.weighing, seat.file, (tab, stage, answers) => entriesFor(key, tab, stage, answers), REVEALED);
    checkTiesKeepSecrets({ files: seat.file, ties: seat.ties, voices: seat.voices }, seat.weighing);
    assert.equal(seat.freeze.length, seat.options.length, key);
    for (const { label, reason } of seat.options) {
      assert.match(reason, /可|未必|也许|不|却|怕/, key + label);
      const lengths = seat.options.map(option => option.reason.length);
      assert.ok(Math.max(...lengths) < Math.min(...lengths) * 1.8, key);
    }
    for (const [, text] of seat.freeze) assert.ok(text.length > 20);
    assert.ok(seat.options[seat.chosen] && seat.historical && seat.record);
  }
});

test("the dossier, the diagram and the cameras hold together", () => {
  for (const key of keys) {
    const { file, ties, people, voices, shots, start, frames, self } = seats[key];
    for (const { grade, source } of file) if (grade && grade !== "未详") assert.ok(source, key);
    for (const tab of sheets) {
      const labels = file.filter(item => item.tab === tab).map(item => item.label);
      assert.ok(labels.length, key + tab);
      assert.equal(new Set(labels).size, labels.length, key);
    }
    for (const { pair, from } of ties) for (const id of pair) assert.ok(people[id]?.from <= from, key + pair);
    for (const id of Object.keys(people)) assert.ok(ties.some(({ pair }) => pair.includes(id)), key + id);
    assert.ok(people[self]);
    const spoken = shots.flatMap(shot => shot.steps.flatMap(({ lines }, at) => lines.some(line => line.voices) ? [at] : []));
    for (const { beat } of voices) assert.ok(spoken.includes(beat), key + beat);
    for (const at of spoken) assert.ok(voices.some(({ beat }) => beat === at), key);
    for (const shot of shots) for (const [i, step] of shot.steps.entries()) assert.equal(Boolean(step.open), i > 0, key);
    assert.deepEqual([0, 1, 2, 3].map(shot => lastBeat(key, shot)), [shots[0].steps.length - 1, shots[1].steps.length - 1, shots[2].steps.length, 0]);
    assert.equal(frames.length, 4);
    for (const [lon, lat, width] of [start, ...frames, acts[seats[key].act].camera]) {
      assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
    }
  }
});

test("nothing before the order tells what came of it", () => {
  const secrets = {
    "liu-shan": /压下|寝其事|三路大军/, "jiang-wei": /三十里|只差一天|一日不及/, "zhuge-xu": /只差一天|从桥头过/,
    "deng-ai": /马邈|裹|鱼贯|诸葛瞻/, "zhuge-zhan": /战死|临陈死|斩瞻|绵竹/, "deng-ai-mianzhu": /斩瞻|战死/,
    "liu-shan-court": /自缚|舆榇|安乐|自杀/, "jiang-wei-jiange": /拔刀砍石|投戈|请降/, "deng-ai-chengdu": /囚车|槛车|谋反/,
    "zhong-hui": /郭太后|大坑|乱兵|鼓噪/, "jiang-wei-chengdu": /郭太后|大坑|乱兵|五万兵/,
  };
  for (const key of keys) {
    const { text, ids, quotes } = before(key);
    assert.doesNotMatch(text, secrets[key], key);
    assert.doesNotMatch(quotes, secrets[key], key + " quote");
    assert.ok(!ids.includes(seats[key].source), key + " shows its own answer");
    assert.doesNotMatch(text, /好感|忠诚度|评分|得分|罗贯中|演义/);
  }
  // The map follows the same rule.
  for (const [index, act] of acts.entries()) for (const key of act.seats) {
    for (const { from, to } of routesOf(index, key, false)) assert.ok(places[from] && places[to]);
    for (const revealed of [false, true]) {
      const at = marksOf(index, key, revealed).map(mark => mark.at);
      assert.equal(new Set(at).size, at.length, key);
    }
    assert.ok(routesOf(index, key, false).length, key);
  }
  assert.ok(!routesOf(2, "deng-ai", false).some(({ to }) => to === "jiangyou"));
  assert.ok(!marksOf(4, "jiang-wei-jiange", false).some(({ at }) => at === "qi" || at === "fu"));
});

test("an act opens only after every seat has ordered, and the second seat waits for the first", () => {
  for (const [index, act] of acts.entries()) {
    assert.deepEqual(waitingFor(index, {}), [...act.seats]);
    assert.deepEqual(act.seats.map(key => blockedBy(key, {})), act.seats.map((_, i) => i ? act.seats[0] : null));
    for (const key of act.seats) assert.equal(blockedBy(key, { [seats[act.seats[0]].id]: "skip" }), null);
    const one = { [seats[act.seats[0]].id]: seats[act.seats[0]].options[0].label };
    assert.deepEqual(waitingFor(index, one), act.seats.slice(1));
    assert.equal(waitingFor(index, Object.fromEntries(act.seats.map(key => [seats[key].id, "skip"]))).length, 0);
  }
  assert.equal(ordered("deng-ai", { [seats["deng-ai"].id]: "skip" }), null);
});

test("an earlier order is recalled by its seat, and only when it was given", () => {
  for (const key of keys) {
    const { memory } = seats[key];
    assert.equal(memoryFor(key, {}), null);
    if (!memory) continue;
    const old = seats[memory.of];
    assert.equal(memory.texts.length, old.options.length, key);
    assert.equal(memoryFor(key, { [old.id]: "skip" }), null);
    for (const [i, { label }] of old.options.entries()) {
      assert.equal(memoryFor(key, { [old.id]: label }), memory.texts[i]);
      assert.doesNotMatch(memory.texts[i], /对了|错了|猜中|得分/);
    }
  }
  for (const key of keys) {
    assert.equal(forecastRecall(key, {}), null);
    for (const { label, said } of seats[key].weighing.forecast.options) {
      const { thought } = forecastRecall(key, { [seats[key].weighing.forecast.id]: label });
      assert.equal(thought, `坐在${seats[key].name}的位子上，你估计${said}。`);
      assert.doesNotMatch(thought + seats[key].record, /对了|错了|猜中|猜错/);
    }
  }
});

test("the review compares only orders really given and scores nothing", () => {
  const give = (key, i) => ({ [seats[key].id]: seats[key].options[i].label });
  assert.equal(haste({}), null);
  assert.equal(haste(give("deng-ai", 0)), null);
  const both = haste({ ...give("deng-ai", 0), ...give("zhuge-zhan", 1) });
  assert.deepEqual(both.rows.map(row => row.moved), [true, false]);
  const skipped = { [seats["liu-shan"].id]: "skip", ...give("deng-ai", 0) };
  assert.equal(haste(skipped), null);
  assert.equal(keys.length, 11);
  assert.deepEqual(ledger.map(item => item.party), ["wei", "shu"]);
  for (const { steps } of threads) {
    assert.ok(steps.every((step, i) => !i || step.index >= steps[i - 1].index));
    assert.ok(steps.every(({ index }) => acts[index]));
  }
  const ids = [...ledger.flatMap(item => item.sources), ...[...threads.flatMap(item => item.steps), ...accounts, ...aftermath].map(item => item.source),
    ...acts.flatMap(act => act.blocks.flatMap(block => block.lines.flatMap(line => line.cite ?? []))), ...keys.map(key => seats[key].source)];
  for (const id of ids) assert.ok(shuSources[id], id);
});

test("text a reader sees stays in plain sentences", () => {
  const prose = [...keys.flatMap(key => [before(key).text, seats[key].historical, seats[key].record]),
    ...acts.flatMap(act => [...Object.values(act.effects), ...act.blocks.flatMap(block => block.lines.filter(line => typeof line === "string"))])].join("\n");
  assert.doesNotMatch(prose, /——|→|undefined/);
});

test("the shared map stays sealed until this battle reveals its act", () => {
  const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
  assert.match(main, /mapSealed = .*journey\.mode === "shu-fall".* && revealedAct !== journey\.index/);
});

test("no picture shows an outcome while a seat is still open", () => {
  const pictures = scene => scene.sheets?.map(({ src }) => src.replace(/.*battles\//, "")) ?? [];
  const open = keys.flatMap(key => [0, 1, 2, 3].flatMap(shot => Array.from({ length: lastBeat(key, shot) + 1 }, (_, beat) => ({ key, shot, beat, scene: shuScene(key, shot, beat) })))).filter(({ scene }) => scene);
  const shown = new Set(open.flatMap(({ scene }) => pictures(scene)));
  const outcome = ["yinping/bridges", "yinping/march", "yinping/roll", "mianzhu/charge", "chengdu/surrender", "chengdu/envoy", "chengdu/storm", "chengdu/blaze"].map(name => name + ".webp");
  for (const name of outcome) assert.ok(!shown.has(name), name);
  // The interactive trial may sketch a temporary crossing, but never show
  // the actual march, completed galleries or descent from the reveal.
  const trial = readFileSync(new URL("../src/reader/ShuPassTable.tsx", import.meta.url), "utf8");
  for (const name of outcome) assert.ok(!trial.includes(name), name);
  assert.doesNotMatch(trial, /shuOutcomes|马邈|裹毡|投降|粮运将匮/);
  const revealed = new Set(Object.values(shuOutcomes).flatMap(pictures));
  for (const name of outcome) assert.ok(revealed.has(name), name);
  for (const { key, scene } of open) {
    const text = [scene.title, scene.description, ...[...scene.labels, ...scene.routes ?? []].flatMap(({ text, note }) => [text, note ?? ""])].join("\n");
    assert.doesNotMatch(text, /战死|投降|卫瓘|使者的车|官署|栈道|毡/, key);
  }
  // The wings are beaten back only once the story has sent them out.
  assert.ok(!pictures(shuScene("deng-ai-mianzhu", 1, 0)).includes("mianzhu/wings.webp"));
  assert.ok(pictures(shuScene("deng-ai-mianzhu", 1, 1)).includes("mianzhu/wings.webp"));
});
