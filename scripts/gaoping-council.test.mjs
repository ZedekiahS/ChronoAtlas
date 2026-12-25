import test from "node:test";
import assert from "node:assert/strict";
import { gaopingSources } from "../src/reader/gaopingSources.ts";
import { REVEALED, accounts, actFilms, acts, aftermath, blockedBy, contrast, entriesFor, filmAt, filmIds, films, forecastRecall, lastBeat, ledger, memoryFor, opening, promiseRecall, recalledIn, reveals, scenes, threads, viewOf, waitingIn } from "../src/reader/gaoping.ts";
import { gaopingSides, gaopingYears, journeyEntry, journeyQuery, journeyTitle, journeyYear, readJourney } from "../src/reader/liuBeiItinerary.ts";
import { checkDossier, checkTiesKeepSecrets, checkWeighing, openBeforeOrder } from "./lib/council-checks.mjs";

const blocks = id => films[id].shots.flatMap(({ beats }) => beats.flat());
/** All a reader can open in one seat before its order. */
function open(id) {
  const film = films[id];
  const { text, ids, quotes } = openBeforeOrder({ ...film, options: film.order.options }, gaopingSources);
  const shown = blocks(id).flatMap(block => [...block.ids ?? [], block.letter ?? []].flat());
  const words = blocks(id).flatMap(({ ids: _ids, letter: _letter, voices: _voices, weigh: _weigh, ...rest }) => Object.values(rest).flat());
  return {
    text: [text, ...film.caption, ...film.shots.map(({ title }) => title), ...film.freeze.flat(), film.order.question, ...words].join("\n"),
    ids: [...ids, ...shown], quotes: quotes + shown.map(key => gaopingSources[key].excerpt).join("\n"),
  };
}
const answer = (id, option) => ({ [films[id].order.id]: films[id].order.options[option].label });
const foresee = (id, option) => ({ [films[id].weighing.forecast.id]: films[id].weighing.forecast.options[option].label });

// What each act keeps for its own reveal, and what only the whole review tells.
const kept = [
  ["alone", "hidden", "wind", "shantao", "weak"],
  ["fled", "tablet", "follow", "asks", "duty", "wangguan"],
  ["dawn", "resign", "rich", "market", "kneel", "unequal"],
  ["verdict", "kin", "refused", "unaware", "broken", "accused", "spared", "released", "jailer", "unlikely", "heir", "widow", "relieved",
    "declined", "gift", "exile", "recalled", "wangling", "poison", "forJudgment", "againstJudgment", "excess", "forsaken", "doubted", "emperorTang", "emperorMing"],
];
test("no seat can open its own act's reveal, or anything told later", () => {
  for (const id of filmIds) {
    const { ids } = open(id);
    assert.deepEqual(ids.filter(key => kept.slice(films[id].act).flat().includes(key)), [], id);
  }
  for (const [index, sections] of reveals.entries()) {
    const later = kept.slice(index + 1).flat();
    assert.ok(!sections.some(({ ids }) => ids.some(key => later.includes(key))), acts[index].title);
  }
});

test("each seat knows only what it could know on the day", () => {
  assert.doesNotMatch(open("tomb").text, /死士|起兵|誓|处死/);
  // Whether the illness is real is the question that this seat asks.
  assert.doesNotMatch(open("tomb").text, /破绽|信以为真|称病/);
  assert.doesNotMatch(open("tomb").quotes, /羸形|不能觉/);
  assert.doesNotMatch(open("feign").text, /死士|洛水|桓范|处死/);
  assert.doesNotMatch(open("gate").text, /许昌|誓|交出兵权|五更|处死/);
  assert.doesNotMatch(open("bridge").text, /许昌|五更|富家翁|处死|人质|鲁芝/);
  assert.doesNotMatch(open("camp").text, /智囊|劣马|富家翁|处死|张当/);
  assert.doesNotMatch(open("trial").text, /王凌|发病|失信|司蕃|三族受/);
  for (const id of filmIds) assert.doesNotMatch(open(id).text, /淮南|九锡|丞相|晋朝/);
  for (const [id, scene] of Object.entries(scenes)) {
    for (const [i, { marks }] of scene.entries()) {
      if (films[id].act === 0) assert.ok(!marks.some(mark => ["closed", "bridgeCamp", "southCamp", "march"].includes(mark)), id + i);
      // The emperor sets out only once both seats have ordered.
      if (i < REVEALED) assert.ok(!marks.includes("train"), id + i);
      if (id === "bridge" && i < 4) assert.ok(!marks.includes("toXuchang") && !marks.includes("messenger"));
      if (id === "gate" && i < 4) assert.ok(!marks.includes("fan") && !marks.includes("luzhi"));
    }
    assert.equal(scene.length, REVEALED + 1);
    // The wide map names the general in the west, which is one of the matters Sima Yi may leave aside.
    if (films[id].side === "yi") assert.ok(!scene.slice(0, REVEALED).some(({ wide }) => wide), id);
  }
});

test("the dawn is told in the third act, so only the fourth may weigh it", () => {
  for (const id of filmIds) assert.equal(open(id).ids.includes("dawn"), id === "trial", id);
});

test("in every seat one matter is looked into, the other waits, and all of it cuts both ways", () => {
  for (const id of filmIds) {
    const film = films[id];
    checkWeighing(film.weighing, film.files, (tab, stage, answers) => entriesFor(id, tab, stage, answers), REVEALED);
    checkTiesKeepSecrets(film, film.weighing);
    checkDossier({ ...film, lastVoice: lastBeat(id, 1) }, id, REVEALED, { start: opening, frames: scenes[id].slice(0, REVEALED).map(({ view }) => view) });
    assert.equal(film.shots.length, REVEALED);
    for (const { reason } of film.order.options) assert.match(reason, /可/);
    for (const [, text] of film.freeze) assert.match(text, /可/);
    for (const { beats, next } of film.shots.slice(0, 3)) assert.equal(next.length, beats.length);
    for (const { beat } of film.voices) assert.ok(film.shots[1].beats[beat].some(block => block.voices), id);
    for (const [key, list] of Object.entries({ ids: blocks(id).flatMap(block => block.ids ?? []), source: film.files.map(file => file.source) })) {
      for (const source of list) assert.ok(!source || gaopingSources[source], key + source);
    }
    // The same people sit apart on the diagram.
    const spots = Object.values(film.people).map(({ x, y }) => x + "," + y);
    assert.equal(new Set(spots).size, spots.length);
  }
});

test("the second seat of an act waits for the first, and a skip opens both", () => {
  assert.equal(blockedBy("feign", {}), "tomb");
  assert.equal(blockedBy("camp", {}), "bridge");
  assert.equal(blockedBy("feign", answer("tomb", 1)), null);
  for (const id of ["tomb", "gate", "bridge", "trial"]) assert.equal(blockedBy(id, {}), null);
  assert.deepEqual(waitingIn(0, answer("tomb", 0)), ["feign"]);
  assert.deepEqual(waitingIn(0, { [films.tomb.order.id]: "skip", [films.feign.order.id]: "skip" }), []);
  for (const side of gaopingSides) {
    assert.equal(filmAt(1, side), "gate");
    assert.equal(filmAt(3, side), "trial");
  }
});

test("earlier orders are recalled from the same seat and never scored", () => {
  const said = [];
  for (const [id, from] of [["camp", "tomb"], ["bridge", "feign"], ["trial", "bridge"]]) {
    assert.equal(memoryFor(id, {}), null);
    assert.equal(films[id].side, films[from].side);
    const lines = [0, 1].map(option => memoryFor(id, answer(from, option)));
    assert.notEqual(...lines);
    for (const line of lines) assert.ok(line.includes(films[from].seat));
    said.push(...lines);
  }
  for (const index of [0, 2]) {
    const [a, b] = actFilms(index);
    assert.equal(contrast(index, {}), null);
    assert.equal(contrast(index, answer(a, 0)).turn, null);
    const turns = [0, 1].flatMap(x => [0, 1].map(y => contrast(index, { ...answer(a, x), ...answer(b, y) })));
    assert.equal(new Set(turns.map(({ turn }) => turn)).size, 4);
    said.push(...turns.flatMap(Object.values));
  }
  assert.equal(contrast(1, answer("gate", 0)), null);
  assert.equal(promiseRecall(answer("bridge", 0)), null);
  said.push(...[0, 1].flatMap(x => [0, 1].map(y => promiseRecall({ ...answer("bridge", x), ...answer("trial", y) }))));
  for (const id of filmIds) for (const option of [0, 1]) {
    const line = forecastRecall(id, foresee(id, option));
    assert.ok(line.includes(films[id].seat) && line.includes(viewOf(id, {}).record));
    said.push(line);
  }
  assert.equal(forecastRecall("tomb", {}), null);
  assert.doesNotMatch(said.join("\n"), /猜对|猜错|答对|答错|正确|得分|满分|应该选/);
});

test("the second act does not say whether Cao Shuang listened", () => {
  assert.equal(recalledIn.gate, 2);
  const told = reveals[1].flatMap(({ paragraphs, ids }) => [...paragraphs, ...ids.map(id => gaopingSources[id].excerpt)]).join("\n");
  assert.doesNotMatch(told, /富家翁|投刀|交出|非太傅之偶/);
  for (const id of filmIds) assert.ok(recalledIn[id] >= films[id].act);
});

test("the review of the whole cites every step and both verdicts on Cao Shuang", () => {
  assert.deepEqual(ledger.map(row => row.side).sort(), [...gaopingSides].sort());
  for (const { sources } of ledger) for (const source of sources) assert.ok(source.excerpt);
  for (const { steps } of threads) for (const { index, side, source } of steps) {
    assert.ok(acts[index] && gaopingSides.includes(side) && source.excerpt);
  }
  const cited = accounts.map(({ source }) => source);
  for (const id of ["forJudgment", "againstJudgment", "excess", "forsaken", "doubted"]) assert.ok(cited.includes(gaopingSources[id]), id);
});

test("every excerpt that was gathered is shown somewhere", () => {
  const shown = new Set([
    ...filmIds.flatMap(id => [...open(id).ids, ...films[id].files.flatMap(({ source }) => source ?? []), films[id].order.source]), ...reveals.flat().flatMap(({ ids }) => ids), ...aftermath.map(({ source }) => source),
  ].map(id => gaopingSources[id]));
  for (const { sources } of ledger) sources.forEach(source => shown.add(source));
  for (const { source } of [...accounts, ...threads.flatMap(({ steps }) => steps)]) shown.add(source);
  assert.deepEqual(Object.keys(gaopingSources).filter(id => !shown.has(gaopingSources[id])), []);
});

test("links keep the act, the year and the seat", () => {
  for (const [index, year] of gaopingYears.entries()) for (const side of gaopingSides) {
    const cursor = { mode: "gaoping", index, side };
    assert.equal(journeyYear(cursor), year);
    const params = new URLSearchParams(journeyQuery(cursor));
    assert.deepEqual(readJourney(params, { year, mapMode: null }), cursor);
    assert.equal(readJourney(params, { year: 208, mapMode: null }), null);
  }
  assert.equal(journeyTitle({ mode: "gaoping" }), "高平陵两方推演");
  assert.deepEqual(journeyEntry("gaoping"), { mode: "gaoping", index: 0, side: "shuang" });
  assert.equal(journeyEntry("gaoping", 249).index, 1);
  assert.equal(acts.length, gaopingYears.length);
});
