import assert from "node:assert/strict";
import test from "node:test";
import { acts, concerns, hanzhongSources, levyTradeoff, memoryAt, questions, recordOrder } from "../src/reader/hanzhong.ts";
import { hanzhongAt, hanzhongFromWalk, journeyEntry, journeyQuery, journeyYear, readJourney } from "../src/reader/liuBeiItinerary.ts";
import { battleInYear, entranceOf } from "../src/reader/battleSignposts.ts";
import { stillOffered } from "../src/reader/battleProgress.ts";
import { memoryFor } from "../src/reader/jingzhou.ts";
import { guanduActs } from "../src/reader/guandu.ts";
import { stages } from "../src/reader/redCliffs.ts";

test("Hanzhong has six dated seats, direct links and three walk connections without replacing Fan", () => {
  assert.deepEqual(acts.map(a => a.role), ["曹操", "刘备", "诸葛亮", "刘备", "曹操", "刘备"]);
  assert.equal(entranceOf("hanzhong").from, 215);
  assert.equal(battleInYear(215), undefined);
  assert.equal(battleInYear(219).mode, "jingzhou");
  assert.deepEqual(journeyEntry("hanzhong"), hanzhongAt(0));
  for (const [i, year] of [215, 217, 218, 219, 219, 219].entries()) {
    const cursor = hanzhongAt(i);
    assert.equal(journeyYear(cursor), year);
    const query = new URLSearchParams(journeyQuery(cursor));
    assert.deepEqual(readJourney(query, { year }), cursor);
    assert.equal(readJourney(query, { year: year - 1 }), null);
    query.set("side", cursor.side === "liu" ? "cao" : "liu");
    assert.equal(readJourney(query, { year }), null);
  }
  assert.equal(readJourney(new URLSearchParams("journey=hanzhong&stop=7"), { year: 219 }), null);
  assert.deepEqual(hanzhongFromWalk({ mode: "cao-cao", index: 16 }), hanzhongAt(0));
  assert.deepEqual(hanzhongFromWalk({ mode: "cao-cao", index: 18 }), hanzhongAt(4));
  assert.deepEqual(hanzhongFromWalk({ mode: "core", index: 15 }), hanzhongAt(3));
  assert.equal(hanzhongFromWalk({ mode: "core", index: 19 }), null);
});

test("each order has a cost and each historical dispatch is traceable apart from the staged logistics", () => {
  assert.equal(Object.keys(hanzhongSources).length, 44);
  for (const s of Object.values(hanzhongSources)) {
    assert.match(s.passageId, /guoxue123-\d{3}:\d{4}$/);
    assert.match(s.url, /三國志\/卷\d{2}$/);
    assert.ok(s.excerpt && s.layer);
  }
  for (const a of acts) {
    assert.ok(a.proof.length && a.limit && a.unknown && a.outcome);
    assert.equal(a.options.length, 2);
    for (const o of a.options) assert.ok(o.cost && o.feedback);
    for (const r of a.reports) if (r.kind !== "情境推想") assert.ok(r.source);
  }
  assert.match(acts[2].date, /编排/);
  assert.match(acts[2].limit, /推想/);
  assert.doesNotMatch(acts[3].opening, /斩|战死/);
  assert.doesNotMatch(acts[4].opening, /北还|撤退/);
  assert.doesNotMatch(acts[5].outcome, /老兵|不肯受拜/);
});

test("levy priority and order travel together, with six separate tradeoffs and no invented choice after skipping", () => {
  const outcomes = new Set();
  for (const { key, label } of concerns) for (const o of acts[2].options) {
    const saved = recordOrder({}, 2, o.label, key);
    assert.deepEqual(stillOffered(questions, saved), saved);
    assert.ok(memoryAt(3, saved).includes(label) && memoryAt(3, saved).includes(o.label));
    assert.ok(levyTradeoff(saved));
    outcomes.add(levyTradeoff(saved));
    const skipped = recordOrder(saved, 2, "skip", null);
    assert.deepEqual(skipped, { levy: "skip" });
    assert.equal(levyTradeoff(skipped), null);
    assert.equal(memoryAt(3, skipped), null);
  }
  assert.equal(outcomes.size, 6);
});

test("prior Guandu and Red Cliffs decisions are recalled only in Cao's own seats", () => {
  const { choiceId, decision } = stages[2].choice;
  for (const o of decision.options) {
    const previous = { [choiceId]: o.label };
    assert.ok(memoryAt(0, {}, previous).includes(o.label));
    assert.equal(memoryAt(1, {}, previous), null);
  }
  for (const [pick, o] of guanduActs[3].decisions[0].options.entries()) {
    const previous = { 3: { cao: pick } };
    assert.ok(memoryAt(4, {}, {}, previous).includes(o.label));
    assert.equal(memoryAt(3, {}, {}, previous), null);
  }
  assert.equal(memoryAt(4, {}, {}, { 3: { cao: "skip" } }), null);
  assert.equal(memoryAt(0, {}, { [choiceId]: "skip" }), null);
});

test("the envoy recalls the actual Hanzhong choice without writing a choice in Fan", () => {
  let saved = {};
  for (const o of acts[5].options) {
    saved = recordOrder(saved, 5, o.label, null);
    const message = memoryFor("seal", { "hanzhong-rank": saved.rank });
    assert.ok(message.includes(o.label));
    assert.match(message, /按史实/);
  }
  for (const rank of [undefined, "skip", "未知命令"]) assert.equal(memoryFor("seal", { "hanzhong-rank": rank }), null);
});
