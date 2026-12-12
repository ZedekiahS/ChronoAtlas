import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildCoast, coastUrl } from './build-china-map-coast.mjs';

const asset = fs.readFileSync(coastUrl, 'utf8').replaceAll('\r\n', '\n');

test('the atlas coast matches the regional land data and carries its source license', () => {
  assert.equal(asset, buildCoast(), 'Run node scripts/build-china-map-coast.mjs');
  assert.match(asset, /Copyright 2013-2019 Michael Bostock/);
  assert.match(asset, /<path id="land" vector-effect="non-scaling-stroke"/);
});

test('the regional coast includes Batanes and Andaman islands omitted by the overview', () => {
  const rings = asset.match(/M[0-9.,L-]+Z/g).map(path =>
    path.slice(1, -1).split('L').map(point => point.split(',').map(Number)));
  const islands = (west, south, east, north) =>
    rings.filter(ring => ring.every(([x, y]) => west < x && x < east && south < y && y < north));
  assert.ok(islands(121.7, 20.1, 122.1, 20.9).length >= 2);
  assert.ok(islands(92, 11, 94, 14).length >= 2);
});
