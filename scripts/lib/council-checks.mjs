import assert from "node:assert/strict";
import { tabs } from "../../src/reader/council.ts";
import { councils } from "../../src/reader/redCliffs.ts";
import { DEFAULT_MAP_VIEW, normalizeMapView } from "../../src/reader/navigation.ts";
import { foreseen, probed, unasked } from "../../src/reader/weighing.ts";

export const sheets = tabs.filter(tab => tab !== "人物");

/** Everything a reader can open in one seat before its order, whichever matter was looked into. */
export function openBeforeOrder({ voices, weighing, files, ties, people, options, luCase = [] }, sources) {
  const texts = [...luCase], ids = [];
  for (const card of voices) {
    texts.push(card.name, card.stance, card.text, card.tie, card.note ?? "");
    ids.push(...card.sources);
  }
  for (const matter of Object.values(weighing.matters)) {
    texts.push(matter.title, ...matter.points, matter.weighs, matter.note);
    ids.push(...matter.sources);
  }
  for (const { label, reason, weighs } of weighing.forecast.options) texts.push(label, reason, weighs);
  for (const list of [files, ties]) for (const { from, label, text, source } of list) if (from < 4) {
    texts.push(label, text);
    if (source) ids.push(source);
  }
  for (const { name, role } of Object.values(people)) texts.push(name + role);
  for (const { label, reason } of options) texts.push(label, reason ?? "");
  for (const id of ids) assert.ok(sources[id], id);
  return { text: texts.join("\n"), ids, quotes: [...new Set(ids)].map(id => sources[id].excerpt).join("\n") };
}

/** One matter costs the other, both cut both ways, and nothing is settled for the reader. */
export function checkWeighing({ probe, matters, forecast }, files, entries, revealed) {
  assert.equal(probed(probe, {}), null);
  assert.equal(unasked(probe, {}).length, 2);
  for (const [i, { label, probe: key }] of probe.options.entries()) {
    const answers = { [probe.id]: label };
    const other = probe.options[1 - i].probe;
    assert.equal(probed(probe, answers), key);
    assert.deepEqual(unasked(probe, answers), [other]);
    const needs = stage => sheets.flatMap(tab => entries(tab, stage, answers)).map(item => item.needs).filter(Boolean);
    assert.ok(!needs(revealed - 1).includes(other));
    assert.deepEqual(needs(revealed), sheets.flatMap(tab => files.filter(item => item.tab === tab && item.needs)).map(item => item.needs));
    assert.match(matters[key].weighs, /可/);
    assert.match(matters[key].note, /编排|情境推想/);
  }
  for (const option of forecast.options) {
    assert.equal(foreseen(forecast, { [forecast.id]: option.label }), option);
    assert.match(option.reason, /可/);
    assert.match(option.weighs, /可/);
  }
}

/** The diagram is open to every reader, so it must not carry evidence that belongs to one matter. */
export function checkTiesKeepSecrets({ files, ties, voices }, { matters }) {
  const open = new Set([...files.filter(item => !item.needs).map(item => item.source), ...voices.flatMap(card => card.sources)]);
  const secret = Object.values(matters).flatMap(matter => matter.sources).filter(id => !open.has(id));
  for (const { source, label } of ties) assert.ok(!secret.includes(source), label);
}

export function checkDossier({ files, ties, people, voices, lastVoice }, council, revealed) {
  for (const { grade, source } of files) if (grade && grade !== "未详") assert.ok(source);
  for (const tab of sheets) {
    const labels = files.filter(item => item.tab === tab).map(item => item.label);
    assert.equal(new Set(labels).size, labels.length);
  }
  for (const { pair, from } of ties) for (const id of pair) assert.ok(people[id] && people[id].from <= from, pair.join());
  for (const id of Object.keys(people)) assert.ok(ties.some(({ pair }) => pair.includes(id)), id);
  assert.ok(voices.every(({ beat }) => beat <= lastVoice));
  // A battle outside the Red Cliffs campaign passes its own cameras.
  const { start, frames } = typeof council === "string" ? councils[council] : council;
  assert.equal(frames.length, revealed);
  for (const [lon, lat, width] of [start, ...frames]) {
    assert.notEqual(normalizeMapView([lon - width / 2, lat - 30, width, width * .8].join(" ")), DEFAULT_MAP_VIEW);
  }
}
