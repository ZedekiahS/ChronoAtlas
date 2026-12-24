import assert from "node:assert/strict";
import { test } from "node:test";
import { jingzhouSources } from "../src/reader/jingzhouSources.ts";
import { REVEALED } from "../src/reader/jingzhouSeat.ts";
import { acts, blockedBy, contrast, echoes, entriesFor, isWaiting, lastBeat, marksFor, memoryFor, movesFor, orderId, picked, places, seatAt, seatIds, seats, seatsOf, waitingFor } from "../src/reader/jingzhou.ts";
import { accounts, heldTowns, ledger, recapRows, threads } from "../src/reader/jingzhouReview.ts";
import { journeyEntry, journeyQuery, journeyTitle, journeyYear, readJourney } from "../src/reader/liuBeiItinerary.ts";
import { checkDossier, checkTiesKeepSecrets, checkWeighing, openBeforeOrder } from "./lib/council-checks.mjs";

const label = (id, kept = true) => seats[id].options[kept ? seats[id].kept : 1 - seats[id].kept].label;
const all = kept => Object.fromEntries(seatIds.map(id => [orderId(id), label(id, kept)]));

test("ten seats fill six acts, one side at most once an act", () => {
  assert.equal(acts.length, 6);
  assert.deepEqual(acts.map((_, i) => seatsOf(i).length), [1, 1, 1, 2, 2, 3]);
  for (const id of seatIds) {
    const { act, side, after, options, kept, steps, paces } = seats[id];
    assert.equal(seatAt(act, side), id);
    assert.equal(options.length, 2);
    assert.ok(options[kept]);
    assert.equal(paces.length, steps.length - 1);
    if (after) assert.ok(seatIds.indexOf(after) < seatIds.indexOf(id) && seats[after].act === act);
  }
  for (const [i, { brief }] of acts.entries()) {
    for (const side of ["liu", "cao", "sun"]) assert.equal(Boolean(brief[side]), seatAt(i, side) === null, i + side);
  }
  // The recorded choice does not always sit in the same place.
  assert.equal(new Set(seatIds.map(id => seats[id].kept)).size, 2);
});

for (const id of seatIds) test("the " + id + " seat keeps the rules of the councils", () => {
  const seat = seats[id];
  checkWeighing(seat.weighing, seat.files, (tab, stage, answers) => entriesFor(id, tab, stage, answers), REVEALED);
  checkTiesKeepSecrets(seat, seat.weighing);
  checkDossier({ ...seat, lastVoice: lastBeat(id, 1) }, id, REVEALED, seat);
  for (const { reason } of seat.options) assert.match(reason, /可|未免/);
  assert.equal(seat.weighing.probe.id, orderId(id) + "-probe");
  assert.equal(seat.weighing.forecast.id, orderId(id) + "-forecast");
});

// What the record tells later. None of it may be read in a seat of that act before its order.
const secrets = {
  seal: /黄忠传.*解之|大感悟|水淹|七军/, fan: /白马|盟誓|徐晃救至|溃围|许都不动/, capital: /装病|陆逊|袭取|公安/,
  rear: /去年|大安|果信|装病|诈|白衣|商人|流涕/, alliance: /果信|撤走了|白衣|麦城|流涕/,
  secret: /犹豫|四冢|摩陂|投降了/, arrow: /犹豫|四冢|果信|白衣|投降了|流涕/,
  gate: /流涕|麋芳城守|以仁示之|麦城|遂降/, hat: /垂涕|震栗|无斗心|麦城|章乡/, chase: /解严|麦城|章乡|象人|家门无恙/,
};
for (const id of seatIds) test("nothing open in the " + id + " seat tells the outcome", () => {
  const seat = seats[id];
  const { text, quotes } = openBeforeOrder(seat, jingzhouSources);
  const { opening, steps, weigh, caption, decide, question } = seat;
  const story = [...caption, ...opening.text, ...opening.then, ...steps.flatMap(step => [...step.text, step.speech ?? "", step.hush ?? "", step.quotes?.note ?? ""]), weigh.text, ...weigh.points, decide, question].join("\n");
  const cited = [opening.letter, ...(opening.quotes?.ids ?? []), ...steps.flatMap(step => step.quotes?.ids ?? [])].map(key => jingzhouSources[key].excerpt).join("\n");
  for (const words of [text, quotes, story, cited]) assert.doesNotMatch(words, secrets[id]);
  assert.ok(!(quotes + cited).includes(jingzhouSources[seat.cite].excerpt));
});

test("a seat that opens on another order waits for it", () => {
  assert.deepEqual(seatIds.filter(id => blockedBy(id, {})), ["alliance", "arrow", "hat", "chase"]);
  assert.equal(blockedBy("arrow", { [orderId("secret")]: "skip" }), null);
  assert.deepEqual(waitingFor(5, {}), ["gate", "hat", "chase"]);
  assert.ok(isWaiting(4, { [orderId("secret")]: label("secret") }));
  assert.ok(!isWaiting(4, { [orderId("secret")]: "skip", [orderId("arrow")]: "skip" }));
});

test("the reveal of Cao Cao's letter does not say what Sun Quan did", () => {
  const { told, folds, effect } = acts[2];
  const words = JSON.stringify([told, folds, effect]) + [...told, ...folds].flatMap(item => item.ids).map(key => jingzhouSources[key].excerpt).join();
  assert.doesNotMatch(words, /袭公安|袭取|吕蒙|陆逊/);
  assert.equal(seats.capital.echo.act, 3);
});

test("forecasts come back by seat, unscored, once their act is open", () => {
  for (const id of seatIds) for (const [i, option] of seats[id].weighing.forecast.options.entries()) {
    const answers = { [seats[id].weighing.forecast.id]: option.label };
    const { act, lines } = seats[id].echo;
    assert.ok(act >= seats[id].act);
    assert.deepEqual(echoes(act, answers), [lines[i]]);
    assert.match(lines[i], new RegExp("坐在" + seats[id].name + "的位子上"));
    assert.doesNotMatch(lines[i], /得分|没错|猜对|猜错|答对|答错/);
  }
  assert.deepEqual(acts.map((_, i) => echoes(i, {})).flat(), []);
});

test("orders of one act stand side by side without assuming who went first", () => {
  for (const act of [3, 4, 5]) {
    const ids = seatsOf(act);
    const seen = new Set();
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const answers = Object.fromEntries(ids.map((id, i) => [orderId(id), label(id, Boolean(mask & 1 << i))]));
      const lines = contrast(act, answers);
      assert.equal(lines.length, ids.length + 1);
      seen.add(lines.at(-1));
    }
    assert.ok(seen.size >= 3);
    assert.deepEqual(contrast(act, Object.fromEntries(ids.map(id => [orderId(id), "skip"]))), []);
  }
  assert.deepEqual(contrast(0, all(true)), []);
});

test("a memory returns only for a choice that was made", () => {
  for (const id of seatIds) assert.equal(memoryFor(id, {}), null);
  for (const id of seatIds) assert.equal(memoryFor(id, Object.fromEntries(seatIds.map(key => [orderId(key), "skip"]))), null);
  assert.match(memoryFor("arrow", { [orderId("secret")]: label("secret", false) }), /史书里/);
  assert.match(memoryFor("hat", { [orderId("gate")]: label("gate", false) }), /死守/);
  assert.equal(memoryFor("chase", { [orderId("gate")]: label("gate") }), null);
  assert.equal(picked("fan", { [orderId("fan")]: "skip" }), null);
});

test("the map keeps the loss of Jing Province until every order is given", () => {
  for (const [i] of acts.entries()) for (const seat of [null, ...seatsOf(i)]) for (const revealed of seat ? [false] : [false, true]) {
    const marks = marksFor(i, seat, revealed);
    assert.equal(new Set(marks.map(mark => mark.at)).size, marks.length);
    for (const shot of [0, 1, 2, 3]) for (const { from, to } of movesFor(i, seat, shot, revealed)) assert.ok(places[from] && places[to] && from !== to);
    const taken = marks.some(({ at, party }) => at === "jiangling" && party === "sun");
    assert.equal(taken, i === 5 && (revealed || seat === "hat" || seat === "chase"), i + String(seat));
  }
  assert.deepEqual(movesFor(5, null, 0, false), []);
});

test("the review keeps an act closed while one of its seats is open", () => {
  const rows = recapRows({ [orderId("secret")]: label("secret") });
  assert.equal(rows.length, 10);
  const secret = rows.find(row => row.id === "secret");
  assert.equal(secret.picked, label("secret"));
  assert.equal(secret.record, null);
  assert.ok(recapRows(all(true)).every(row => row.record && row.picked));
  assert.ok(recapRows(all(false)).every(row => row.picked !== seats[row.id].historical));
  assert.equal(heldTowns({}), null);
  const towns = (fan, gate) => heldTowns({ [orderId("fan")]: seats.fan.options[fan].label, [orderId("gate")]: seats.gate.options[gate].label });
  assert.deepEqual(towns(0, 1).rows.map(row => row.stayed), [true, true]);
  assert.deepEqual(towns(1, 0).rows.map(row => row.stayed), [false, false]);
  assert.equal(new Set([towns(0, 1), towns(1, 0), towns(0, 0)].map(({ line }) => line)).size, 3);
  for (const { ids } of [...ledger, ...acts.flatMap(act => [...act.told, ...act.folds])]) for (const id of ids) assert.ok(jingzhouSources[id], id);
  for (const { id } of [...accounts, ...threads.flatMap(thread => thread.steps)]) assert.ok(jingzhouSources[id], id);
});

test("the campaign has its own address in 219", () => {
  const map = { year: 219, mapMode: null };
  const cursor = { mode: "jingzhou", index: 4, side: "cao" };
  assert.deepEqual(journeyEntry("jingzhou"), { mode: "jingzhou", index: 0, side: "liu" });
  assert.equal(journeyYear(cursor), 219);
  assert.equal(journeyTitle(cursor), "襄樊荆州三方推演");
  assert.deepEqual(readJourney(new URLSearchParams(journeyQuery(cursor)), map), cursor);
  assert.equal(readJourney(new URLSearchParams("journey=jingzhou&stop=7"), map), null);
  assert.equal(readJourney(new URLSearchParams("journey=jingzhou&stop=1"), { ...map, year: 218 }), null);
  assert.equal(readJourney(new URLSearchParams("journey=jingzhou&stop=1&side=yuan"), map), null);
});
