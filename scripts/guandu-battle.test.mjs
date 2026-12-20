import assert from "node:assert/strict";
import test from "node:test";
import { guanduSides } from "../src/reader/liuBeiItinerary.ts";
import { guanduActs, guanduBriefing, guanduResult, guanduTitle, fogLifted, revealGuandu } from "../src/reader/guandu.ts";
import { guanduSources } from "../src/reader/guanduSources.ts";

test("six acts, five orders, Liu Bei observes without commanding either main army", () => {
  assert.deepEqual(guanduActs.map(act => act.decision?.actor), ["yuan", undefined, "yuan", "cao", "cao", "yuan"]);
  for (const [i, act] of guanduActs.entries()) {
    assert.equal(new Set(guanduSides.map(s => act.views[s].brief)).size, 3);
    for (const side of guanduSides) {
      const view = guanduBriefing(i, side, {});
      assert.equal(view.revealed, i === 1);
      assert.equal(view.fog, i >= 4);
      assert.equal(view.decision !== null, side === act.decision?.actor);
      if (view.decision) {
        assert.equal(view.decision.options.length, 2);
        assert.ok(view.decision.options.every(o => o.reasoning.length && o.label.length));
      }
    }
  }
  assert.match(guanduActs[1].fact, /关羽斩颜良/);
  assert.match(guanduActs[2].fact, /刘备与文丑出战.*文丑战死/);
  assert.doesNotMatch(guanduActs[2].fact, /关羽/);
  assert.match(guanduActs[3].views.liu.brief, /汝南/);
});

test("a fresh sixth act offers the fifth before showing any side's dispatch", () => {
  for (const side of guanduSides) {
    assert.equal(guanduBriefing(5, side, {}).offerFifth, true);
    assert.equal(guanduBriefing(5, side, { 0: 1, 3: 0 }).offerFifth, true);
    for (const answers of [{ 4: 0 }, { 4: 1 }, { 5: 0 }, revealGuandu(4, {})]) {
      assert.equal(guanduBriefing(5, side, answers).offerFifth, false);
    }
    assert.equal(guanduBriefing(4, side, {}).offerFifth, false);
  }
});

test("battle dispatches separate known circumstances from the later account", () => {
  for (const side of guanduSides) {
    for (let i = 0; i < 4; i++) {
      assert.match(guanduBriefing(i, side, {}).heading, /^(袁绍|曹操|刘备)视角$/);
    }
    for (const i of [4, 5]) {
      assert.equal(guanduBriefing(i, side, {}).heading, "战争迷雾 · 情境推想");
      assert.match(guanduBriefing(i, side, { 4: 1, 5: 0 }).heading, /视角$/);
    }
  }
  assert.doesNotMatch(guanduBriefing(1, "liu", {}).brief, /关羽|先锋|前锋/);
  assert.match(guanduResult(1, {}).fact, /关羽斩颜良/);
  assert.doesNotMatch(guanduBriefing(4, "yuan", {}).brief, /夜|动静|偷袭/);
  const yuan = guanduBriefing(5, "yuan", {});
  assert.doesNotMatch([yuan.brief, ...yuan.decision.options.map(o => o.label)].join(""), /曹操亲|曹操离营|曹操回救/);
  assert.doesNotMatch(guanduBriefing(5, "cao", {}).brief, /亲自|你已率|你率兵/);
  assert.match(guanduResult(4, { 4: 1, 5: 0 }).fact, /亲率步骑/);
});

test("fog hides the messenger, the grain depot and all outcomes outside the informed seat", () => {
  for (const answers of [{}, { 4: 0 }, { 5: 1 }, { 4: "skip" }]) {
    assert.equal(fogLifted(answers), false);
    assert.doesNotMatch(guanduActs[4].time, /出兵|夜袭/);
    assert.doesNotMatch(guanduActs[5].views.cao.brief, /轻骑|骑兵正|已派/);
    assert.ok(guanduActs[5].decision.options.every(o => !o.label.includes("轻骑")));
    assert.doesNotMatch(guanduActs.map((_, i) => guanduTitle(i, answers)).join(""), /乌巢|许攸/);
    for (const side of guanduSides) {
      const night = guanduBriefing(4, side, answers);
      const alarm = guanduBriefing(5, side, answers);
      for (const view of [night, alarm]) {
        assert.equal(view.result, null);
        assert.equal(view.revealed, false);
        assert.doesNotMatch(view.brief, /乌巢失守|攻破粮营|重兵攻曹营|袁军溃散/);
      }
      if (side !== "cao") {
        assert.equal(night.picked, undefined);
        assert.doesNotMatch(JSON.stringify(night), /乌巢|许攸|夜袭|贾诩/);
      }
      if (side === "liu") assert.doesNotMatch(JSON.stringify(alarm), /乌巢|曹洪|粮营|轻骑/);
      if (side === "yuan") assert.doesNotMatch(alarm.brief, /许攸|荀攸|贾诩/);
    }
  }
});

test("a pending order in either camp stays sealed, including option zero and jumping back", () => {
  for (const i of [4, 5]) {
    const other = i === 4 ? 5 : 4;
    const answers = { 0: 1, 2: "skip", 3: 0, [i]: 0 };
    assert.equal(guanduBriefing(i, guanduActs[i].decision.actor, answers).otherOrder, other);
    assert.equal(guanduResult(i, answers), null);
    assert.equal(guanduResult(other, answers), null);
    const skipped = revealGuandu(other, answers);
    assert.deepEqual(skipped, { ...answers, [other]: "skip" });
    assert.equal(answers[other], undefined);
    assert.equal(guanduResult(other, skipped).picked, null);
    assert.equal(guanduResult(i, skipped).picked.label, guanduActs[i].decision.options[0].label);
  }
  assert.deepEqual(revealGuandu(4, {}), { 4: "skip", 5: "skip" });
});

test("the historical comparison is unchanged for every pair of orders, including both skips", () => {
  for (const cao of [0, 1, "skip"]) for (const yuan of [0, 1, "skip"]) {
    const answers = { 4: cao, 5: yuan };
    assert.equal(fogLifted(answers), true);
    assert.match(guanduResult(4, answers).fact, /留曹洪守营.*五千.*天明/);
    assert.match(guanduResult(5, answers).fact, /轻骑救淳于琼.*重兵攻曹营.*曹营未下.*乌巢被攻破/);
    for (const i of [4, 5]) {
      const result = guanduResult(i, answers);
      assert.deepEqual(result.picked, guanduActs[i].decision.options[answers[i]] ?? null);
      for (const side of guanduSides) assert.deepEqual(guanduBriefing(i, side, answers).result, result);
    }
  }
});

test("restart and skipping preserve unanswered acts and keep the map independent of hypothetical choices", () => {
  const previous = { 0: 1, 2: 0, 3: 1, 4: 1, 5: 0 };
  assert.ok(guanduActs.every((_, i) => guanduResult(i, previous)));
  for (const i of [0, 2, 3, 4, 5]) assert.equal(guanduResult(i, {}), null);
  assert.deepEqual(revealGuandu(3, {}), { 3: "skip" });
  assert.equal(guanduResult(3, revealGuandu(3, {})).picked, null);
  assert.ok(!fogLifted({}));
});

test("all orders have independent evidence, with source text and commentary kept apart", () => {
  const ids = guanduActs.flatMap(a => [a.quote, ...a.evidence]).concat("regroup", "ye");
  assert.deepEqual(new Set(ids), new Set(Object.keys(guanduSources)));
  for (const id of ids) {
    const { work, excerpt, url, layer, passageId } = guanduSources[id];
    assert.ok(work && excerpt && layer && passageId);
    assert.match(url, /^https:\/\/zh\.wikisource\.org\/wiki\/三國志\/卷\d+$/);
  }
  assert.equal(guanduSources.cross.layer, "裴注引《献帝传》");
  assert.equal(guanduSources.report.layer, "裴注引《曹瞒传》");
  assert.equal(guanduSources.wuchao.layer, "正文");
  assert.equal(guanduSources.collapse.layer, "裴松之案语");
  assert.match(guanduSources.depot.excerpt, /绍营北四十里/);
  assert.match(guanduSources.attack.excerpt, /攻其本营/);
  assert.match(guanduSources.rescue.excerpt, /救之/);
});
