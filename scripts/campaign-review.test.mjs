import test from "node:test";
import assert from "node:assert/strict";
import { accounts, leftBehind, ledger, threads, viewOf } from "../src/reader/campaign.ts";
import { recapDecisions, stages } from "../src/reader/redCliffs.ts";
import { sides } from "../src/reader/liuBeiItinerary.ts";
import { weighings as siege, siegeSeats } from "../src/reader/siege.ts";
import { weighings as retreat } from "../src/reader/retreat.ts";
import { judgments } from "../src/reader/fire.ts";
import { judgeChoice } from "../src/reader/jiangling.ts";
import { recallChoice } from "../src/reader/chaisang.ts";

const rows = recapDecisions({});
const thoughts = [retreat.dangyang.forecast, retreat.changban.forecast, judgeChoice, recallChoice,
  judgments.south, judgments.north, siege.outside.forecast, siege.inside.forecast];

test("all eight decisions carry a record, and a thought only when the reader had one", () => {
  assert.equal(rows.length, 8);
  for (const [i, { id }] of rows.entries()) {
    const silent = viewOf(id, {});
    assert.equal(silent.thought, null);
    assert.ok(silent.record);
    const said = thoughts[i].options.map(({ label }) => viewOf(id, { [thoughts[i].id]: label }));
    assert.equal(new Set(said.map(view => view.thought)).size, 2);
    // A thought never bends the record, and belongs to its own row alone.
    for (const view of said) assert.equal(view.record, silent.record);
    for (const [j, other] of rows.entries()) if (j !== i) {
      assert.equal(viewOf(other.id, { [thoughts[i].id]: thoughts[i].options[0].label }).thought, null);
    }
  }
  assert.equal(viewOf(rows[3].id, {}).label, "你先前");
});

test("nothing in the review scores the reader", () => {
  const all = JSON.stringify([ledger, threads, accounts, rows.map(({ id }) => viewOf(id, {}))]);
  assert.doesNotMatch(all, /得分|满分|答对|答错|评分/);
});

test("the people left behind are compared only between orders really given", () => {
  assert.equal(leftBehind({}), null);
  const { choiceId, decision } = stages[0].choice;
  const stay = decision.options.find(option => option.chosen).label, go = decision.options.find(option => !option.chosen).label;
  assert.equal(leftBehind({ [choiceId]: stay }), null);
  assert.equal(leftBehind({ [choiceId]: stay, [siegeSeats[0].id]: "skip" }), null);
  const lines = [[stay, 0], [go, 1], [go, 0]].map(([order, at]) => {
    const { rows: given, line } = leftBehind({ [choiceId]: order, [siegeSeats[0].id]: siegeSeats[0].options[at].label });
    assert.deepEqual(given.map(row => row.seat), ["刘备", "周瑜"]);
    return line;
  });
  assert.equal(new Set(lines).size, 3);
});

test("each side has gains, costs and sources, and the threads run forward through the acts", () => {
  assert.deepEqual(ledger.map(({ side }) => side).sort(), [...sides].sort());
  for (const { gained, paid, sources } of ledger) assert.ok(gained && paid && sources.length > 2 && sources.every(Boolean));
  for (const { steps } of threads) {
    assert.ok(new Set(steps.map(({ index }) => index)).size >= 3);
    for (const [i, { index, source }] of steps.entries()) {
      assert.ok(source.excerpt && source.url);
      if (i) assert.ok(index >= steps[i - 1].index);
    }
  }
  for (const { source } of accounts) assert.ok(source.excerpt);
});
