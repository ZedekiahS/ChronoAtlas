import assert from "node:assert/strict";
import test from "node:test";
import { journeyEntry, journeyQuery, journeyTitle, journeyYear, journeys, readJourney, yilingFromWalk, yilingSeats, yilingYears } from "../src/reader/liuBeiItinerary.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../src/reader/navigation.ts";
import { REVEALED, accounts, acts, aftermath, cursorAt, entriesFor, lastBeats, ledger, memoryLines, memoryOf, pendingForecast, places, recallActs, recallsAt, recapRows,
  restraintRecall, sceneFor, seatAt, seats, settled, threads, waitingSeats } from "../src/reader/yiling.ts";
import { yilingSources } from "../src/reader/yilingSources.ts";
import { checkDossier, checkTiesKeepSecrets, checkWeighing, openBeforeOrder } from "./lib/council-checks.mjs";

const label = ({ index, seat }) => `${index + 1} ${seat.name}`;
const all = seats.map(({ index, seat }) => ({ index, seat }));
const historical = seat => seat.order.options.findIndex(option => option.label === {
  "yiling-chengdu": "照原来的打算，亲自东征", "yiling-wuchang": "受封做吴王", "yiling-zigui": "你亲自率诸将进军",
  "yiling-pingdi": "先不动，看他做什么", "yiling-yidao": "暂不去救，叫他守住", "yiling-xiaoting": "舍船上岸，沿山扎营",
  "yiling-fangong": "全军反攻", "yiling-huibing": "收兵，防备北面",
}[seat.order.id]);
const text = value => typeof value === "string" ? value : Array.isArray(value) ? value.map(text).join("\n")
  : value && typeof value === "object" ? Object.values(value).map(text).join("\n") : "";

/** Everything the film itself shows before its order, on top of what the shared check collects. */
function openText(seat) {
  const { opening, steps, doubts, freeze, summons, lead, shots, labels, title } = seat;
  const shared = openBeforeOrder({ ...seat, options: seat.order.options }, yilingSources);
  const quoted = [opening.document.id, ...opening.quotes.ids, ...steps.flatMap(step => step.quotes?.ids ?? [])];
  return { text: [shared.text, text([title, shots, labels, opening.lines, opening.text, opening.document.who, opening.quotes.title, opening.quotes.note, steps, doubts, freeze, summons, lead ?? "", seat.order.question])].join("\n"),
    ids: [...shared.ids, ...quoted] };
}

test("seven acts give Liu Bei three orders, Lu Xun three and Sun Quan two", () => {
  assert.equal(acts.length, 7);
  assert.deepEqual(acts.map(act => act.year), yilingYears);
  assert.deepEqual(acts.map(act => act.seats.map(seat => seat.side)), yilingSeats);
  const count = name => seats.filter(({ seat }) => seat.name === name).length;
  assert.deepEqual(["刘备", "陆逊", "孙权"].map(count), [3, 3, 2]);
  assert.equal(new Set(seats.map(({ seat }) => seat.order.id)).size, 8);
});

for (const item of all) test(`${label(item)}: the seat is complete and its arguments cut both ways`, () => {
  const { seat } = item;
  checkWeighing(seat.weighing, seat.files, (tab, stage, answers) => entriesFor(seat, tab, stage, answers), REVEALED);
  checkTiesKeepSecrets(seat, seat.weighing);
  checkDossier({ ...seat, lastVoice: lastBeats[1] }, seat.title, REVEALED, seat);
  assert.equal(seat.shots.length, 4);
  assert.equal(seat.steps.length, lastBeats[1] + 1);
  assert.equal(seat.labels.steps.length, lastBeats[1]);
  assert.equal(seat.freeze.length, 2);
  assert.ok(seat.people[seat.self].role === "你");
  for (const { reason } of seat.order.options) assert.match(reason, /可|？/);
  for (const [, reason] of seat.freeze) assert.match(reason, /可/);
  // Every adviser speaks in a step that calls him.
  for (const card of seat.voices) assert.ok(seat.steps[card.beat].voices, card.name);
  for (const [beat, step] of seat.steps.entries()) for (const id of step.quotes?.ids ?? []) assert.ok(yilingSources[id], `${beat} ${id}`);
  // A short speech is a quotation, never our own words in someone's mouth.
  const cited = Object.values(yilingSources).map(source => source.excerpt.replace(/[，。？！、"]/g, "")).join("\n");
  for (const { speech } of seat.steps) if (speech) assert.ok(cited.includes(speech.replace(/[，。？！、]/g, "")), speech);
  assert.ok(historical(seat) >= 0);
});

// What each seat could not know. The record of it opens with the reveal.
const secrets = {
  "yiling-chengdu": { words: /夷陵之战|白帝城|求和|下狱|江州留守|火攻|猇亭/, ids: ["jailed", "jiangzhou", "refused", "march", "fazheng", "guess", "pi"] },
  "yiling-wuchang": { words: /刘晔|三路|沛公|两面受敌|猇亭|火攻/, ids: ["liuye", "pi", "peigong", "twoFronts", "notLong", "threeWays", "sunSheng"] },
  "yiling-zigui": { words: /猇亭|降魏|火攻|马鞍山|舍船|伏兵/, ids: ["north", "advance", "surrender", "five", "owed"] },
  "yiling-pingdi": { words: /八千|木石|火攻|舍船/, ids: ["ambush", "trick", "steep", "wait", "afraid", "ashore"] },
  "yiling-yidao": { words: /舍船|上岸|火攻|白帝|解围|城牢粮足|粮食充足|城墙牢固|得人心/, ids: ["plan", "sorry", "ashore", "fire", "pass"] },
  "yiling-xiaoting": { words: /伏兵|火攻|白帝|兵疲|守得住孙桓/, ids: ["ashore", "plan", "sorry", "sly", "fire", "june", "steep", "wait"] },
  "yiling-fangong": { words: /茅|火攻|火烧|放火|马鞍山|白帝/, ids: ["method", "fire", "hill", "night", "behind", "pass", "sevenHundred", "camps"] },
  "yiling-huibing": { words: /九月|三路|洞口|濡须|回巫|讲和了|托孤|西陵/, ids: ["threeWays", "soon", "back", "peace", "again", "heal", "xiling", "withdrawn"] },
};
for (const item of all) test(`${label(item)}: nothing gives the outcome away before the order`, () => {
  const { seat, index } = item;
  const { words, ids } = secrets[seat.order.id];
  const open = openText(seat);
  assert.doesNotMatch(open.text, words);
  // 八千伏兵 is old news to Lu Xun one act later, and may be cited there.
  for (const id of ids) assert.ok(!open.ids.includes(id), id);
  assert.ok(!open.text.includes(seat.order.historical));
  assert.doesNotMatch(open.text, /猜对|猜错|答对|答错|得分|正确/);
  const scene = sceneFor(index, seat.side, false);
  assert.doesNotMatch(text(scene.marks), words);
});

test("the two seats of the fifth act stay sealed from each other", () => {
  const [lu, liu] = acts[4].seats;
  const answers = { [lu.order.id]: lu.order.options[0].label };
  assert.deepEqual(waitingSeats(4, answers), [liu]);
  assert.ok(recapRows(answers).filter(row => row.index === 4).every(row => row.historical === null && row.came === null));
  const both = { ...answers, [liu.order.id]: "skip" };
  assert.deepEqual(waitingSeats(4, both), []);
  assert.ok(recapRows(both).filter(row => row.index === 4).every(row => row.historical && row.came));
  // Only Liu Bei's own map shows his envoy to Wuling.
  assert.ok(sceneFor(4, "liu", false).moves.some(move => move.to === "wuling"));
  assert.ok(!sceneFor(4, "sun", false).moves.some(move => move.to === "wuling"));
});

test("later acts remember an order and answer each forecast once, without a score", () => {
  assert.equal(recallActs.length, 8);
  for (const { index, seat } of all) {
    const { forecast } = seat.weighing;
    for (const option of forecast.options) {
      const answers = { [forecast.id]: option.label };
      const told = acts.flatMap((_, at) => recallsAt(at, answers).map(recall => ({ at, ...recall })));
      assert.equal(told.length, 1);
      assert.ok(told[0].at >= index);
      assert.match(told[0].seat, new RegExp(seat.name));
      assert.equal(pendingForecast(index, answers).length, told[0].at > index ? 1 : 0);
    }
  }
  for (const { to, lines } of memoryLines) {
    assert.equal(memoryOf(to, {}), null);
    // A memory that contradicts the record says so.
    assert.ok(lines.some(line => line.includes("史实")), lines[0]);
  }
  const said = text([memoryLines.map(item => item.lines), recallActs.map(item => item.lines)]);
  assert.doesNotMatch(said, /猜对|猜错|答对|答错|得分|正确|没猜/);
});

test("memories never tell what the next seat may not know", () => {
  for (const { to, lines } of memoryLines) for (const line of lines) assert.doesNotMatch(line, secrets[to.order.id].words);
});

test("every passage after an order cites a source and later events wait in a fold", () => {
  for (const [index, { reveal, seats: own }] of acts.entries()) {
    for (const { title, fold, text: lines, ids } of reveal) {
      assert.ok(Boolean(title) !== Boolean(fold));
      assert.ok(lines.length);
      for (const id of ids ?? []) assert.ok(yilingSources[id], id);
    }
    const open = text(reveal.filter(item => !item.fold));
    if (index < 5) assert.doesNotMatch(open, /大败|白帝|火攻|茅草/);
    if (index < 6) assert.doesNotMatch(open, /三路|讲和|永安/);
    for (const { order } of own) assert.ok(yilingSources[order.source]);
  }
});

test("the review sets estimate, order, record and aftermath apart", () => {
  const answers = Object.fromEntries(seats.map(({ seat }) => [seat.order.id, seat.order.options[historical(seat)].label]));
  for (const row of recapRows(answers)) assert.ok(row.order && row.historical && row.came);
  assert.equal(Object.keys(aftermath).length, 8);
  assert.equal(recapRows({})[0].order, null);
  assert.equal(restraintRecall({}), null);
  assert.equal(restraintRecall(answers).rows.length, 3);
  assert.ok(restraintRecall(answers).rows.every(row => row.stayed));
  for (const step of threads.flatMap(thread => thread.steps)) assert.ok(yilingSources[step.id], step.id);
  for (const { id } of accounts) assert.ok(yilingSources[id]);
  assert.deepEqual(ledger.map(item => item.side), ["liu", "sun", "cao"]);
  assert.ok(ledger.every(item => item.sources.every(Boolean)));
});

test("every source is used, and every map point is known", () => {
  const used = new Set();
  const collect = value => {
    if (typeof value === "string" && value in yilingSources) used.add(value);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  };
  collect([acts, threads, accounts]);
  const cited = new Set(ledger.flatMap(item => item.sources.map(source => source.excerpt)));
  assert.deepEqual(Object.keys(yilingSources).filter(id => !used.has(id) && !cited.has(yilingSources[id].excerpt)), []);
  assert.equal(settled.length, 7);
  for (const [lon, lat, width] of settled) assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
  for (const [index, sides] of yilingSeats.entries()) for (const side of sides) for (const revealed of [false, true]) {
    const { moves, marks } = sceneFor(index, side, revealed);
    for (const { from, to } of moves) assert.ok(places[from] && places[to]);
    for (const { at } of marks) assert.ok(places[at]);
    assert.equal(new Set(marks.map(mark => mark.at)).size, marks.length);
  }
});

test("links, map years and walks lead into the right act and seat", () => {
  for (const [index, sides] of yilingSeats.entries()) for (const side of sides) {
    const cursor = { mode: "yiling", index, side };
    const params = new URLSearchParams(journeyQuery(cursor).slice(1));
    assert.deepEqual(readJourney(params, { year: journeyYear(cursor) }), cursor);
    assert.equal(readJourney(params, { year: 220 }), null);
    assert.equal(seatAt(index, side).side, side);
  }
  const read = query => readJourney(new URLSearchParams(query), { year: 221 });
  assert.equal(read("journey=yiling&stop=1&side=sun"), null);
  assert.equal(read("journey=yiling&stop=8"), null);
  assert.equal(read("journey=yiling&stop=2").side, "sun");
  assert.deepEqual(journeyEntry("yiling"), { mode: "yiling", index: 0, side: "liu" });
  assert.deepEqual(journeyEntry("yiling", 222), { mode: "yiling", index: 2, side: "liu" });
  assert.equal(journeyTitle(journeyEntry("yiling")), "夷陵吴蜀推演");
  assert.deepEqual(cursorAt(4, "liu").side, "liu");
  assert.deepEqual(cursorAt(5, "liu").side, "sun");
  const from = (mode, year) => yilingFromWalk({ mode, index: journeys[mode].years.indexOf(year) });
  assert.deepEqual(from("core", 222), { mode: "yiling", index: 2, side: "liu" });
  assert.deepEqual(from("sun-quan", 221), { mode: "yiling", index: 1, side: "sun" });
  assert.deepEqual(from("sun-quan", 222), { mode: "yiling", index: 3, side: "sun" });
  assert.equal(from("core", 219), null);
  assert.equal(from("cao-cao", 219), null);
});
