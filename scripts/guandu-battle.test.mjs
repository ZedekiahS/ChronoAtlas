import assert from "node:assert/strict";
import test from "node:test";
import { guanduSides } from "../src/reader/liuBeiItinerary.ts";
import { guanduActs, guanduBriefing, guanduResult, guanduTitle, hasUnseenGuanduHistory, orderGuandu, revealGuandu } from "../src/reader/guandu.ts";
import { guanduSources } from "../src/reader/guanduSources.ts";

import { guanduWatch } from "../src/reader/guanduWatch.ts";

test("six acts, ten orders, Liu Bei observes without commanding either main army", () => {
  assert.deepEqual(guanduActs.map(a => a.decisions.map(d => d.actor)),
    [["cao", "yuan"], ["cao"], ["yuan", "cao"], ["cao"], ["yuan", "cao"], ["yuan", "cao"]]);
  for (const [i, act] of guanduActs.entries()) {
    assert.equal(new Set(guanduSides.map(s => act.views[s].brief)).size, 3);
    for (const side of guanduSides) {
      const view = guanduBriefing(i, side, {});
      assert.equal(view.revealed, false);
      assert.equal(view.fog, i >= 4);
      assert.equal(view.decision !== null, act.decisions.some(d => d.actor === side));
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

test("Baima lets Cao weigh direct relief against the feint before any account of the result", () => {
  const cao = guanduBriefing(1, "cao", {});
  assert.match(cao.decision.options[0].label, /直赴白马/);
  assert.match(cao.decision.options[1].label, /延津佯渡/);
  for (const side of guanduSides) {
    const view = guanduBriefing(1, side, {});
    assert.equal(view.title, "白马之围");
    assert.doesNotMatch(view.brief, /关羽|先锋|前锋|分兵向西|解围后/);
  }
  const choices = [0, 1].map(pick => guanduResult(1, orderGuandu(1, "cao", pick, {})));
  assert.notEqual(choices[0].choices[0].picked.reasoning, choices[1].choices[0].picked.reasoning);
  assert.equal(choices[0].fact, choices[1].fact);
  assert.match(choices[0].fact, /分兵向西.*轻兵.*关羽斩颜良/);
  assert.match(choices[0].note, /直赴白马.*情境推想/);
});

test("a fresh sixth act warns about the fifth, even when only one side has played", () => {
  for (const side of guanduSides) {
    for (const answers of [{}, { 0: { yuan: 1 } }, { 4: { yuan: 0 } }, { 4: { cao: 1 } }]) {
      assert.equal(guanduBriefing(5, side, answers).offerFifth, true);
    }
    for (const answers of [{ 4: { yuan: 0, cao: 1 } }, { 5: { yuan: 0 } }, revealGuandu(4, {})]) {
      assert.equal(guanduBriefing(5, side, answers).offerFifth, false);
    }
    assert.equal(guanduBriefing(4, side, {}).offerFifth, false);
  }
});

test("battle dispatches separate known circumstances from the later account", () => {
  for (const side of guanduSides) {
    for (let i = 0; i < 4; i++) assert.match(guanduBriefing(i, side, {}).heading, /^(袁绍|曹操|刘备)视角$/);
    for (const i of [4, 5]) {
      if (side === "liu") {
        assert.match(guanduBriefing(i, side, {}).heading, /先主传/);
        assert.match(guanduBriefing(i, side, {}).time, /南线插叙/);
      } else {
        assert.equal(guanduBriefing(i, side, {}).heading, "战争迷雾 · 情境推想");
        assert.match(guanduBriefing(i, side, revealGuandu(i, {})).heading, /视角$/);
      }
    }
  }
  assert.match(guanduActs[4].views.liu.brief, /曹仁.*回到袁绍.*刘表/);
  assert.match(guanduActs[5].views.liu.brief, /汝南.*龚都/);
  assert.doesNotMatch(guanduBriefing(4, "yuan", {}).brief, /夜|动静|偷袭/);
  const yuan = guanduBriefing(5, "yuan", {});
  assert.doesNotMatch([yuan.brief, ...yuan.decision.options.map(o => o.label)].join(""), /曹操亲|曹操离营|曹操回救|轻骑/);
  assert.doesNotMatch(guanduBriefing(5, "cao", {}).brief, /亲自|你已率|你率兵|轻骑|已派/);
});

test("fog seals each commander's order, even when the other side plays first", () => {
  for (const i of [4, 5]) for (const first of ["cao", "yuan"]) {
    const second = first === "cao" ? "yuan" : "cao";
    const other = i === 4 ? 5 : 4;
    for (const pick of [0, 1]) {
      const answers = orderGuandu(i, first, pick, {});
      assert.doesNotMatch(guanduActs[4].time, /出兵|夜袭/);
      assert.doesNotMatch(guanduActs.map((_, j) => guanduTitle(j, answers)).join(""), /乌巢|许攸/);
      const mine = guanduBriefing(i, first, answers);
      assert.equal(mine.picked, pick);
      assert.equal(mine.handoff, second);
      const theirs = guanduBriefing(i, second, answers);
      assert.equal(theirs.picked, undefined);
      assert.deepEqual(theirs, guanduBriefing(i, second, orderGuandu(i, first, 1 - pick, {})));
      assert.equal(guanduResult(other, answers), null);
      for (const side of guanduSides) {
        const night = guanduBriefing(4, side, answers);
        const alarm = guanduBriefing(5, side, answers);
        for (const view of [night, alarm]) {
          assert.equal(view.result, null);
          assert.equal(view.revealed, false);
          assert.doesNotMatch(view.brief, /乌巢失守|攻破粮营|重兵攻曹营|袁军溃散/);
        }
        if (side !== "cao") assert.doesNotMatch(JSON.stringify(night), /乌巢|许攸|夜袭|贾诩/);
        if (side === "liu") assert.doesNotMatch(JSON.stringify(alarm), /乌巢|曹洪|粮营|轻骑/);
        if (side === "yuan") assert.doesNotMatch(alarm.brief, /许攸|荀攸|贾诩/);
      }
      const full = orderGuandu(i, second, 0, answers);
      assert.equal(guanduResult(i, full).choices.find(c => c.actor === first).picked, mine.decision.options[pick]);
      assert.equal(guanduResult(other, full), null);
      assert.equal(guanduResult(i, answers), null);
    }
  }
});

test("each pair has its own outlook, with identical history and no invented order on skip", () => {
  for (const i of [4, 5]) {
    const forecasts = new Set();
    for (const yuan of [0, 1, "skip"]) for (const cao of [0, 1, "skip"]) {
      const answers = { [i]: { yuan, cao } };
      const result = guanduResult(i, answers);
      if (yuan === "skip" || cao === "skip") assert.equal(result.outlook, null);
      else {
        assert.ok(result.outlook.length > 10);
        forecasts.add(result.outlook);
      }
      if (i === 4) assert.match(result.fact, /没有派蒋奇.*留曹洪守营.*亲率步骑五千.*天明/);
      else assert.match(result.fact, /轻骑救淳于琼.*重兵攻曹营.*没有分兵阻援.*曹营未下.*乌巢被攻破/);
      assert.equal(result.fact, guanduActs[i].fact);
      for (const [j, { actor, picked }] of result.choices.entries()) {
        assert.deepEqual(picked, guanduActs[i].decisions[j].options[answers[i][actor]] ?? null);
      }
      for (const side of guanduSides) assert.deepEqual(guanduBriefing(i, side, answers).result, result);
    }
    assert.equal(forecasts.size, 4);
  }
});

test("skipping fills only missing orders in this scene and preserves zero and earlier answers", () => {
  const previous = { 0: { yuan: 1 }, 4: { yuan: 0 } };
  const next = revealGuandu(4, previous);
  assert.deepEqual(next, { 0: { yuan: 1 }, 4: { yuan: 0, cao: "skip" } });
  assert.equal(guanduResult(4, previous), null);
  assert.equal(guanduResult(5, next), null);
  assert.deepEqual(revealGuandu(3, {}), { 3: { cao: "skip" } });
  assert.deepEqual(revealGuandu(5, {}), { 5: { yuan: "skip", cao: "skip" } });
  for (const i of guanduActs.keys()) assert.equal(guanduResult(i, {}), null);
});

test("spectator follows the historical order with a source in every shot and no hypothetical orders", () => {
  assert.equal(guanduWatch.length, guanduActs.length);
  const titles = new Set();
  for (const [index, shots] of guanduWatch.entries()) {
    assert.equal(shots.length, 3);
    const act = guanduActs[index];
    for (const { title, side, source, also = [], text } of shots) {
      assert.ok(guanduSides.includes(side));
      for (const id of [source, ...also]) assert.ok([act.quote, ...act.evidence].includes(id), title + " · " + id);
      assert.ok(guanduSources[source]?.excerpt && title && text);
      assert.doesNotMatch(text, /你|若是|可能|情境推想/);
      titles.add(title);
    }
  }
  assert.equal(titles.size, 18);
  assert.deepEqual(guanduWatch[1].map(s => s.side), ["cao", "yuan", "cao"]);
  assert.match(guanduWatch[4][0].text, /没有采纳/);
  assert.match(guanduWatch[5][2].text, /攻破乌巢/);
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
  assert.match(guanduSources.screen.excerpt, /蒋奇.*支军.*不从/);
  assert.match(guanduSources.riders.excerpt, /贼骑稍近.*请分兵拒之/);
  assert.match(guanduSources.attack.excerpt, /攻其本营/);
  assert.match(guanduSources.rescue.excerpt, /救之/);
});

test("the main Baima excerpt describes the turn east, separately from Xun You's forecast", () => {
  const resolved = guanduResult(1, revealGuandu(1, {}));
  assert.equal(resolved.quote, "turn");
  assert.match(guanduSources[resolved.quote].excerpt, /绍闻兵渡.*即分兵西应之.*趣白马/);
  assert.ok(resolved.evidence.includes("baima"));
  assert.match(guanduSources.baima.excerpt, /绍必西应之/);
});

test("the watch warning covers unvisited acts and partially sealed orders, including a replay", () => {
  let answers = {};
  assert.ok(hasUnseenGuanduHistory(answers));
  for (const i of [5, 3, 0, 1, 2]) answers = revealGuandu(i, answers);
  assert.ok(hasUnseenGuanduHistory(answers));
  answers = orderGuandu(4, "cao", 0, answers);
  assert.ok(hasUnseenGuanduHistory(answers));
  assert.equal(hasUnseenGuanduHistory(orderGuandu(4, "yuan", 0, answers)), false);
  assert.equal(hasUnseenGuanduHistory(revealGuandu(4, answers)), false);
  assert.ok(hasUnseenGuanduHistory(answers));
});

test("the council separates the commanders' information from the historian's disputed troop count", () => {
  const act = guanduActs[3];
  assert.doesNotMatch(act.views.yuan.brief, /[？?]/);
  for (const scene of guanduActs.slice(3)) for (const { options } of scene.decisions) {
    for (const { label } of options) assert.doesNotMatch(label, /听荀彧|听郭图|听张郃|听沮授/);
  }
  assert.equal(guanduSources.stoneCart.layer, "正文");
  assert.equal(guanduSources.xuAdvice.layer, "裴注引习凿齿《汉晋春秋》");
  assert.equal(guanduSources.xuForecast.work, "《三国志·荀彧传》");
  assert.equal(guanduSources.dissent.work, "《三国志·荀攸传》");
  assert.equal(guanduSources.collapse.layer, "裴松之案语");
  for (const view of Object.values(act.views)) assert.doesNotMatch(view.brief, /不足万|不满万|一月|许攸|乌巢/);
  assert.doesNotMatch(act.views.cao.brief, /沮授|贾诩.*同/);
  assert.doesNotMatch(act.views.yuan.brief, /荀彧|贾诩/);
  assert.equal(guanduSources.size.layer, "正文");
  assert.equal(guanduSources.sizeNote.layer, "裴松之案语");
  assert.match(guanduSources.sizeNote.excerpt, /未应如此之少/);
  assert.match(guanduSources.jia.work, /贾诩传/);
  assert.match(guanduSources.stand.excerpt, /先退者势屈/);
  assert.match(guanduSources.wait.excerpt, /北利在於缓搏/);
  assert.match(guanduSources.advance.excerpt, /绍不从.*逼官渡/);
  for (const cao of [0, 1, "skip"]) {
    const result = guanduResult(3, { 3: { cao } });
    assert.equal(result.quote, "stayed");
    assert.equal(result.fact, act.fact);
    assert.equal(guanduResult(4, { 3: { cao } }), null);
  }
});
