import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compileRomeControl, romeRecordAt, validateRomeControl } from '../src/reader/romeMapControl.ts';
import { compiledControlAt, mapYearChanges } from '../src/reader/mapControlAnnual.ts';
import { focusRange } from '../src/reader/threeKingdomsPeriod.ts';
import { romeMapRange, romeProvinces } from '../src/reader/romeMapOverview.ts';

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const geometry = read('../data/rome-provinces-200.v1.json');
const control = read('../data/rome-control-193-284.v1.json');
const ids = geometry.provinces.map((province) => province.id);
const table = compileRomeControl(control, ids);
const at = (id, year) => compiledControlAt(table, id, year);

test('world overview keeps the exact Roman province geometry and playback dates', () => {
  assert.deepEqual(romeMapRange, table.years);
  assert.deepEqual(romeProvinces, geometry.provinces);
});

test('province geometry is licensed, named and complete', () => {
  assert.equal(geometry.license, 'ODbL-1.0');
  assert.match(geometry.attribution, /Ancient World Mapping Center/);
  assert.equal(new Set(ids).size, ids.length);
  for (const required of ['italia', 'aegyptus', 'syria-coele', 'syria-phoenice', 'mesopotamia', 'osrhoene', 'cappadocia', 'thracia', 'raetia', 'noricum', 'dacia', 'britannia-inferior', 'arabia']) {
    assert.ok(ids.includes(required), required);
  }
  for (const province of geometry.provinces) {
    assert.ok(province.zh && province.name, province.id);
    assert.ok(province.rings.length && province.rings.every((ring) => ring.length >= 4), province.id);
  }
  const lons = geometry.provinces.flatMap((province) => province.rings.flat().map(([lon]) => lon));
  assert.ok(Math.max(...lons) > 42, 'the eastern provinces reach the Tigris');
});

test('control records validate and the table covers the comparison range', () => {
  assert.doesNotThrow(() => validateRomeControl(control, ids));
  assert.deepEqual(table.years, [focusRange.start, focusRange.end]);
  for (const id of ids) {
    for (let year = focusRange.start; year <= focusRange.end; year++) assert.ok(at(id, year), `${id}/${year}`);
  }
});

test('overlapping records and unknown references are rejected', () => {
  const twice = { ...control, records: [...control.records, { ...control.records[0] }] };
  assert.throws(() => validateRomeControl(twice, ids), /overlaps/);
  const unknown = { ...control, records: [{ ...control.records[0], sources: ['nowhere'] }] };
  assert.throws(() => validateRomeControl(unknown, ids), /unknown source/);
});

test('the checked-in compiled table is up to date', () => {
  assert.deepEqual(read('../data/generated/rome-map-control-annual.v1.json'), JSON.parse(JSON.stringify(table)));
});

test('key turning points are drawn', () => {
  assert.equal(at('aegyptus', 193).controllers[0], 'niger');
  assert.equal(at('britannia-superior', 196).controllers[0], 'albinus');
  assert.equal(at('lugdunensis', 197).controllers[0], 'rome');
  assert.equal(at('mesopotamia', 240).controllers[0], 'persia');
  assert.equal(at('mesopotamia', 240).confidence, 'low');
  assert.equal(at('lugdunensis', 265).controllers[0], 'gallic');
  assert.equal(at('tarraconensis', 270).controllers[0], 'rome');
  assert.equal(at('aegyptus', 270).controllers[0], 'palmyra');
  assert.equal(at('dacia', 280).status, 'abandoned');
  assert.equal(at('belgica', 274).status, 'contested');
  for (const id of ids) assert.notEqual(at(id, 275).controllers[0], 'gallic', id);
});

test('Palmyra is not drawn before Odaenathus or west of the Taurus', () => {
  for (const id of ids) assert.notEqual(at(id, 260).controllers[0], 'palmyra', id);
  for (const id of ['creta-cyrenaica', 'asia', 'bithynia', 'lycia-pamphylia', 'cyprus', 'achaia', 'macedonia']) {
    for (let year = focusRange.start; year <= focusRange.end; year++) assert.notEqual(at(id, year).controllers[0], 'palmyra', `${id}/${year}`);
  }
  assert.equal(at('aegyptus', 268).controllers[0], 'rome');
});

test('years without a record fall back to ordinary rule and say so', () => {
  assert.equal(romeRecordAt(control, 'sicilia', 220), undefined);
  const period = at('sicilia', 220);
  assert.equal(period.type, 'template');
  assert.equal(table.notes[period.note], control.baseline.note);
  assert.equal(at('aegyptus', 270).type, 'evidence');
});

test('year comparison finds the 274 reunification', () => {
  const changes = mapYearChanges(table, 274);
  for (const id of ['britannia-superior', 'lugdunensis', 'germania-inferior']) {
    assert.equal(changes.get(id)?.before.controllers[0], 'gallic', id);
    assert.equal(changes.get(id)?.now.controllers[0], 'rome', id);
  }
});
