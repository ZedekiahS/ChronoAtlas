import assert from "node:assert/strict";
import test from "node:test";
import { acts, appointmentEcho, appointmentTradeoff, candidates, officers, orderKey, pendingSeat, qishanSources, questions, recordOrder } from "../src/reader/qishan.ts";
import { appointment, criteria, hanzhongEcho, memorialEcho } from "../src/reader/qishanMemory.ts";
import { acts as hanzhong } from "../src/reader/hanzhong.ts";
import { journeyEntry, journeyQuery, journeyYear, qishanAt, qishanSeats, readJourney } from "../src/reader/liuBeiItinerary.ts";
import { battleInYear, topicBattleInYear, playbackDelay } from "../src/reader/battleSignposts.ts";
import { stillOffered } from "../src/reader/battleProgress.ts";

test("228 belongs to the topic without changing ordinary map flags or playback", () => {
  assert.equal(battleInYear(228), undefined);
  assert.equal(playbackDelay(228, 227), 1500);
  assert.equal(topicBattleInYear(228).mode, "qishan");
  assert.equal(topicBattleInYear(219).mode, "jingzhou");
  assert.deepEqual(journeyEntry("qishan"), qishanAt(0));
  assert.deepEqual(acts.map(a => a.seats.map(s => s.side)), qishanSeats);
  assert.deepEqual(acts.map(a => a.id), ["march", "response", "vanguard", "camp", "water", "return"]);
  for (const [i, act] of acts.entries()) for (const { side } of act.seats) {
    const cursor = qishanAt(i, side);
    const query = new URLSearchParams(journeyQuery(cursor));
    assert.equal(journeyYear(cursor), 228);
    assert.deepEqual(readJourney(query, { year: 228 }), cursor);
    assert.equal(readJourney(query, { year: 227 }), null);
    query.set("side", "cao");
    assert.equal(readJourney(query, { year: 228 }), null);
  }
  assert.equal(readJourney(new URLSearchParams("journey=qishan&stop=7"), { year: 228 }), null);
});

test("both perspectives are required before disclosure, Wang Ping cannot jump ahead of the historical decision", () => {
  assert.equal(pendingSeat(1, "rui", {}).side, "rui");
  for (const i of [3, 4]) {
    const first = i === 3 ? "su" : "he";
    assert.equal(pendingSeat(i, "ping", {}).side, first);
    const outdated = { [orderKey(i, first)]: "old" };
    assert.equal(pendingSeat(i, "ping", outdated).side, first);
    const after = recordOrder({}, i, first, acts[i].seats[0].options[1].label, "");
    assert.equal(pendingSeat(i, first, after).side, "ping");
    assert.equal(pendingSeat(i, "ping", recordOrder(after, i, "ping", "skip", "")), undefined);
  }
  assert.doesNotMatch(JSON.stringify(acts[4].seats[0]), /鸣鼓|收合诸营|疑其伏兵/);
  assert.doesNotMatch(JSON.stringify(acts[4].seats[1].reports), /疑其伏兵|收合诸营/);
  assert.doesNotMatch(JSON.stringify([candidates, acts[2].seats]), /违众拔谡|大败|诛谡|物故/);
  assert.doesNotMatch(JSON.stringify(acts[5].seats), /诛谡|物故|自贬三等/);
});

test("a complete expedition saves nine separate orders and one selection criterion", () => {
  let book = {};
  for (const [i, act] of acts.entries()) {
    for (const seat of act.seats) {
      assert.equal(pendingSeat(i, seat.side, book).side, seat.side);
      book = recordOrder(book, i, seat.side, seat.options[0].label, criteria[0].label);
    }
    assert.equal(pendingSeat(i, act.seats[0].side, book), undefined);
  }
  assert.equal(Object.keys(book).length, 10);
  assert.deepEqual(stillOffered(questions, book), book);
  assert.notEqual(book["camp-ping"], book["water-ping"]);
  const changed = recordOrder(book, 2, "liang", "魏延", criteria[1].label);
  assert.equal(book["vanguard-liang"], "马谡");
  assert.match(appointmentEcho(changed), /魏延.*史实.*马谡.*临阵独断/);
  assert.equal(changed["return-liang"], book["return-liang"]);
});

test("three dossiers, all nine combinations and only committed choices echo in 263", () => {
  assert.deepEqual(candidates.map(c => c.name), ["马谡", "魏延", "吴壹"]);
  assert.deepEqual(acts[2].seats[0].options.map(o => o.label), candidates.map(c => c.name));
  const tradeoffs = new Set();
  for (const c of candidates) for (const basis of criteria) {
    const book = recordOrder({}, 2, "liang", c.name, basis.label);
    const response = appointmentTradeoff(book);
    assert.ok(response);
    tradeoffs.add(response);
    assert.equal(appointment(book).name, c.name);
    assert.ok(appointmentEcho(book).includes(basis.revisit));
    assert.ok(memorialEcho(book).includes(c.name) && memorialEcho(book).includes(basis.label));
    const skipped = recordOrder(book, 2, "liang", "skip", basis.label);
    assert.ok(!("criterion" in skipped));
    assert.equal(memorialEcho(skipped), null);
    assert.equal(memorialEcho({ ...book, criterion: "skip" }), null);
    assert.equal(memorialEcho({ ...book, "vanguard-liang": "旧选项" }), null);
  }
  assert.equal(tradeoffs.size, 9);
});

test("Hanzhong echoes are tied to valid orders and the right role", () => {
  for (const [i, side, id] of [[0, "liang", "levy"], [2, "liang", "rank"], [4, "he", "dingjun"]]) {
    for (const {label} of hanzhong.find(a => a.id === id).options) {
      assert.ok(hanzhongEcho(i, side, { [id]: label }).includes(label));
      assert.equal(hanzhongEcho(i, side, { [id]: "skip" }), null);
      assert.equal(hanzhongEcho(i, side, { [id]: "old" }), null);
      if (i === 4) assert.equal(hanzhongEcho(i, "ping", { [id]: label }), null);
    }
  }
});

test("records, variant accounts, and speculative reports retain separate labels and evidence", () => {
  const kinds = new Set();
  for (const act of acts) {
    assert.ok(act.proof.length && act.limit && act.why);
    for (const seat of act.seats) {
      assert.ok(officers[seat.side].source && seat.unknown);
      for (const report of seat.reports) {
        kinds.add(report.kind);
        if (report.kind !== "情境推想") assert.ok(report.sources.length);
      }
      for (const order of seat.options) assert.ok(order.cost && order.feedback);
    }
  }
  assert.deepEqual(kinds, new Set(["史料记载", "史料异说", "情境推想"]));
  for (const c of candidates) assert.ok(c.record && c.strength && c.doubt && c.sources.length);
  for (const s of Object.values(qishanSources)) {
    assert.match(s.passageId, /^ctext:sgz:sanguozhi-guoxue123-\d{3}:\d{4}$/);
    assert.ok(s.excerpt && s.work && s.layer && s.url);
  }
});
