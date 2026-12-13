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

const rings = asset.match(/M[0-9.,L-]+Z/g).map(path =>
  path.slice(1, -1).split('L').map(point => point.split(',').map(Number)));
test('the regional coast includes Batanes and Andaman islands omitted by the overview', () => {
  const islands = (west, south, east, north) =>
    rings.filter(ring => ring.every(([x, y]) => west < x && x < east && south < y && y < north));
  assert.ok(islands(121.7, 20.1, 122.1, 20.9).length >= 2);
  assert.ok(islands(92, 11, 94, 14).length >= 2);
});

test('dateline islands and the Siberian mainland have no edges across the atlas', () => {
  for (const ring of rings) {
    for (const [i, [lon, lat]] of ring.entries()) {
      const [x, y] = ring[(i + 1) % ring.length];
      if (lat === -30 && y === -30) continue; // southern edge of the crop
      assert.ok(Math.abs(lon - x) < 10, [lon, lat, x, y].join(', '));
    }
  }
  const onLand = (x, y) => rings.some(ring => ring.reduce((inside, [a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length];
    return inside !== ((b > y) !== (d > y) && x < a + (c - a) * (y - b) / (d - b));
  }, false));
  assert.equal(onLand(134, 66), true);
  assert.equal(onLand(179.5, 71.2), true);
  assert.equal(onLand(184, 67), true); // Far side of 180°, still on the peninsula
  assert.equal(onLand(160, 71.2), false);
  assert.equal(onLand(95, -16.52), false);
});
