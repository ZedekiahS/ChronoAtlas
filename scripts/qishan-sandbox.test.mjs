import assert from "node:assert/strict";
import test from "node:test";
import { acts } from "../src/reader/qishan.ts";
import { groundAt } from "../src/reader/qishanGround.ts";
import { closeAt } from "../src/reader/qishanClose.ts";
import { locations, qishanScene } from "../src/reader/qishanMapData.ts";
import { plansAt } from "../src/reader/qishanPlans.ts";
import { fieldAt } from "../src/reader/qishanTactics.ts";

const seats = acts.flatMap((act, i) => act.seats.map(({ side, options }) => ({
  i, side, options, plans: plansAt(i, side), local: i === 3 || i === 4,
})));
const drawing = ({ moves, notes }) => ({ moves, notes });
const routes = (field, kind) => field.moves.filter(m => m.kind === kind).map(m => m.via);

test("all 19 previews correspond to the order at the same seat and focus an inspectable site", () => {
  // Orders are saved by label, while the sand table selects by index.
  const meaning = {
    袭长安: /长安/, 攻祁山: /祁山/, 接应三郡: /接应三郡/, 集中前军: /集中前军/,
    守关中: /守关中/, 分兵迎击: /分兵迎击/, 马谡: /马谡/, 魏延: /魏延/, 吴壹: /吴壹/,
    据城望山: /据城/, 登山护水: /登山/, 留营进谏: /进谏/, 接应取水: /接应取水/,
    抢攻山脚: /抢攻山脚/, 先扼水路: /断取水路/, 分队接应: /分队/, 聚兵鸣鼓: /鸣鼓/,
    撤权留任: /留作谋议/, 军法重处: /军法重处/,
  };
  assert.equal(seats.length, 9);
  assert.equal(seats.flatMap(s => s.plans).length, 19);
  for (const { i, side, plans, options } of seats) {
    assert.equal(plans.length, options.length);
    const sites = groundAt(i, side, false);
    for (const [n, plan] of plans.entries()) {
      assert.match(options[n].label, meaning[plan.name], plan.name);
      assert.ok(sites.some(site => site.id === plan.site), plan.name);
      assert.match(plan.test, /^若.+/);
    }
    for (const key of ["name", "aim", "supply", "test", "risk"]) {
      const values = plans.map(p => p[key].trim());
      assert.ok(values.every(Boolean));
      assert.equal(new Set(values).size, options.length, acts[i].title + side + key);
    }
  }
});

test("the strategic frame covers every pin, route and note in the march, supply and trial views", () => {
  const inside = ([x, y]) => x > 0 && x < 100 && y > 0 && y < 100;
  for (const { i, side, plans } of seats) for (const plan of plans.keys()) {
    for (const [probe, stores, shown, review] of [
      [false, false, false, false], [false, true, false, false],
      [true, false, false, false], [true, true, false, false],
      [false, false, true, false], ...(i === 5 ? [[false, false, true, true]] : []),
    ]) {
      const field = fieldAt(i, side, plan, probe, stores, shown, review);
      const scene = qishanScene(i, shown ? 3 : 0, side, shown, review, "", true);
      for (const mark of scene.marks) assert.ok(inside(field.position(locations[mark.at])), mark.at);
      for (const line of field.moves) assert.ok(line.via.length >= 2 && line.via.every(inside), line.kind);
      for (const note of field.notes) assert.ok(inside(note.at), note.text);
    }
  }
});

test("plans change the strategic question, and testing a risk does not replace the original preview", () => {
  // At Jieting each seat compares local deployments, sharing one strategic overview.
  for (const { i, side, plans, local } of seats) {
    const questions = new Set();
    for (const plan of plans.keys()) {
      const preview = fieldAt(i, side, plan, false, false, false);
      const fog = preview.notes.find(n => n.kind === "fog");
      assert.match(fog.text, /(?:？|未明)$/);
      questions.add(fog.text);
      assert.equal(routes(preview, "risk").length, 0);
      const stores = fieldAt(i, side, plan, false, true, false);
      assert.ok(routes(stores, "supply").length);
      if (!local) {
        for (const supply of [true, false]) {
          const trial = fieldAt(i, side, plan, true, supply, false);
          assert.ok(trial.notes.some(n => n.kind === "danger"));
          assert.ok(routes(trial, "risk").length);
        }
        assert.deepEqual(drawing(fieldAt(i, side, plan, false, false, false)), drawing(preview));
      }
    }
    if (!local) assert.equal(questions.size, plans.length);
  }
});

test("outflanking Chang'an, feinting at Mei and dividing reinforcements have distinct movement and supply lines", () => {
  const east = fieldAt(0, "liang", 0, false, false, false);
  const west = fieldAt(0, "liang", 1, false, false, false);
  assert.equal(routes(east, "feint").length, 0);
  assert.deepEqual(routes(west, "feint")[0][0], west.position(locations.jigu));
  for (const [plan, field] of [east, west].entries()) {
    const march = routes(field, "shu");
    assert.equal(march.length, 2);
    assert.ok(march.every(path => path.at(-1)[1] < path[0][1]));
    assert.deepEqual(march, routes(fieldAt(0, "liang", plan, false, true, false), "supply"));
  }
  for (const [side, kind, count] of [["liang", "shu", [3, 1]], ["rui", "wei", [1, 2]]]) {
    for (const [plan, n] of count.entries()) {
      assert.equal(routes(fieldAt(1, side, plan, false, false, false), kind).length, n);
      assert.equal(routes(fieldAt(1, side, plan, false, true, false), "supply").length, n);
    }
  }
});

test("neither supply lines nor hypothetical risks reveal later orders or the other seat's intelligence", () => {
  function before(i, side) {
    return JSON.stringify(plansAt(i, side).map((p, n) => [
      p, ...[false, true].flatMap(probe => [false, true].map(stores => fieldAt(i, side, n, probe, stores, false))),
    ]));
  }
  assert.doesNotMatch(before(0, "liang"), /三郡响应|赵云|邓芝|街亭/);
  assert.doesNotMatch(before(1, "liang"), /曹真|张郃|街亭/);
  assert.doesNotMatch(before(1, "rui"), /曹真|张郃|姜维|上邽|疑军/);
  assert.doesNotMatch(before(2, "liang"), /违众拔谡|舍水|取水路|南山/);
  for (const side of ["su", "ping"]) assert.doesNotMatch(before(3, side), /路已断|接应散兵|击破|溃散/);
  assert.doesNotMatch(before(4, "he"), /路已断|散兵|溃散|鸣鼓/);
  assert.match(before(4, "ping"), /取水路已断/);
  assert.doesNotMatch(before(5, "liang"), /自贬|物故|诛谡|复归魏/);
});

test("the three candidates change command links, while the position of the vanguard stays fixed", () => {
  const signals = new Set();
  const front = routes(fieldAt(2, "liang", 0, false, false, true), "shu");
  for (const [n, candidate] of plansAt(2, "liang").entries()) {
    const view = fieldAt(2, "liang", n, false, false, false);
    assert.ok(view.notes.some(note => note.text === "拟派" + candidate.name));
    assert.deepEqual(routes(view, "shu"), front);
    const messages = routes(view, "message");
    assert.ok(messages.length);
    signals.add(JSON.stringify(messages));
  }
  assert.equal(signals.size, 3);
});

test("revealing or reviewing restores a fixed record after any plan or trial", () => {
  for (const { i, side, plans } of seats) for (const review of i === 5 ? [false, true] : [false]) {
    const record = drawing(fieldAt(i, side, 0, false, false, true, review));
    assert.ok(!record.notes.some(n => n.kind === "danger" || n.kind === "fog"));
    assert.equal(routes(record, "risk").length, 0);
    for (const plan of plans.keys()) {
      assert.deepEqual(drawing(fieldAt(i, side, plan, true, false, true, review)), record);
    }
  }
  // The retreat predates the disciplinary hearing, even in a speculative preview.
  const retreat = routes(fieldAt(5, "liang", 0, false, false, true), "shu");
  assert.equal(retreat.length, 2);
  for (const plan of [0, 1]) assert.deepEqual(routes(fieldAt(5, "liang", plan, true, false, false), "shu"), retreat);
});

// Jieting uses a separate tactical field. The other four acts share the same
// orders and place cards with the strategic map, but draw their own routes.
const closeSeats = seats.filter(s => !s.local);
const tracks = (view, kind) => view.routes.filter(([k]) => k === kind).map(([, d]) => d);
const hasPiece = (view, kind) => view.pieces.some(([k]) => k === kind);

test("all 11 close plans and their records pin precisely the available place cards", () => {
  assert.equal(closeSeats.length, 5);
  assert.equal(closeSeats.flatMap(s => s.plans).length, 11);
  for (const { i, side, plans } of closeSeats) for (const record of [false, true]) {
    const sites = groundAt(i, side, record).map(p => p.id).sort();
    for (const [n, plan] of plans.entries()) for (const supplies of [false, true]) {
      for (const trial of [false, true]) {
        const view = closeAt(i, side, n, trial, supplies, record);
        assert.deepEqual(view.pins.map(([id]) => id).sort(), sites, plan.name);
        assert.ok(sites.includes(plan.site), plan.name);
      }
    }
  }
});

test("close deployments distinguish a feint, the two sides of Longyou and three command links", () => {
  const march = (i, side, n) => closeAt(i, side, n, false, false, false);
  const raid = march(0, "liang", 0), west = march(0, "liang", 1);
  assert.equal(tracks(raid, "feint").length, 0);
  assert.equal(tracks(west, "feint").length, 1);
  assert.notDeepEqual(tracks(raid, "shu"), tracks(west, "shu"));
  for (const [side, army, counts] of [["liang", "shu", [3, 1]], ["rui", "wei", [1, 2]]]) {
    for (const [n, count] of counts.entries()) {
      const view = march(1, side, n);
      assert.equal(tracks(view, army).length, count);
      assert.equal(tracks(view, army === "shu" ? "wei" : "shu").length, 0);
    }
  }
  const orders = new Set();
  for (const [n, candidate] of plansAt(2, "liang").entries()) {
    const view = march(2, "liang", n);
    assert.ok(view.notes.some(([text]) => text.includes(candidate.name)));
    assert.deepEqual(tracks(view, "shu"), tracks(march(2, "liang", 0), "shu"));
    assert.ok(tracks(view, "order").length);
    orders.add(JSON.stringify(tracks(view, "order")));
  }
  assert.equal(orders.size, 3);
});

test("close fog belongs to the active command and probing a risk preserves the selected supply or march route", () => {
  const questions = new Set();
  for (const { i, side, plans } of closeSeats) for (const [n, plan] of plans.entries()) {
    const preview = supplies => closeAt(i, side, n, false, supplies, false);
    const normal = preview(false);
    assert.ok(normal.mist?.[0], plan.name);
    questions.add(normal.mist[0]);
    for (const supplies of [false, true]) {
      const view = preview(supplies);
      const trial = closeAt(i, side, n, true, supplies, false);
      const route = supplies ? "grain" : side === "rui" ? "wei" : "shu";
      assert.ok(tracks(view, route).length, plan.name);
      assert.deepEqual(tracks(trial, route), tracks(view, route), plan.name);
      assert.equal(view.mist?.[0], normal.mist[0]);
      assert.ok(!view.risk && !tracks(view, "threat").length);
      assert.ok(trial.risk?.[0] && !trial.mist, plan.name);
      if (supplies) {
        assert.ok(hasPiece(view, "grain") || hasPiece(view, "sacks"), plan.name);
        assert.equal(tracks(view, "feint").length, 0);
      }
      if (i !== 5) assert.ok(hasPiece(trial, "block") || tracks(trial, "threat").length, plan.name);
      assert.deepEqual(preview(supplies), view);
    }
  }
  assert.equal(questions.size, 11);
});

test("close views suppress future intelligence and restore the same historical record for every plan", () => {
  const withheld = {
    march: /三郡响应|赵云|邓芝|街亭/,
    response: /曹真|张郃|街亭/,
    vanguard: /违众拔谡|舍水|取水路|南山/,
    return: /自贬|物故|诛谡|复归魏/,
  };
  for (const { i, side, plans } of closeSeats) {
    const record = closeAt(i, side, 0, false, false, true);
    assert.ok(record.result && !record.mist && !record.risk);
    assert.equal(tracks(record, "threat").length, 0);
    for (const n of plans.keys()) for (const trial of [false, true]) for (const supplies of [false, true]) {
      const view = closeAt(i, side, n, trial, supplies, false);
      assert.ok(!view.result, "an unrevealed view must not carry the historical outcome");
      const visible = JSON.stringify(view);
      assert.doesNotMatch(visible, withheld[acts[i].id]);
      if (side === "rui") assert.doesNotMatch(visible, /姜维|上邽|疑军/);
      assert.deepEqual(closeAt(i, side, n, trial, supplies, true), record);
    }
  }
});

test("discipline changes duties at headquarters but cannot redirect the two returning columns", () => {
  const retreat = tracks(closeAt(5, "liang", 0, false, false, true), "shu");
  assert.equal(retreat.length, 2);
  for (const trial of [false, true]) for (const supplies of [false, true]) {
    const views = plansAt(5, "liang").map((_, n) => closeAt(5, "liang", n, trial, supplies, false));
    for (const view of views) {
      assert.deepEqual(tracks(view, supplies ? "grain" : "shu"), retreat);
      assert.ok(hasPiece(view, "family") && hasPiece(view, "grain"));
    }
    assert.notDeepEqual(views[0].pieces, views[1].pieces);
  }
});
