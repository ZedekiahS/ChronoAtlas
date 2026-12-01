import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateReaderRelease } from './lib/reader-releases.mjs';

const file = new URL('../data/reader-releases/guandu-200-204.v1.json', import.meta.url);
const release = validateReaderRelease(JSON.parse(readFileSync(file, 'utf8')));

test('the Guandu campaign has local reading stops across all five years', () => {
  const entries = release.map.featureLinks.flatMap(link => link.years.map(year => {
    const place = release.places.find(p => p.id === link.placeId);
    assert.ok(release.events.some(event => event.startYear === year && place.eventIds.includes(event.id)),
      `${year} ${link.featureId} should open a local event`);
    return `${year} ${link.featureId}`;
  }));
  assert.deepEqual(entries.sort(), ['200 河南尹', '201 汝南郡', '202 魏郡', '203 平原郡', '203 魏郡', '204 魏郡']);
  for (const [index, event] of release.events.entries()) {
    assert.equal(event.previousId, release.events[index - 1]?.id ?? null);
    assert.equal(event.nextId, release.events[index + 1]?.id ?? null);
  }
});

test('Guandu and Wuchao are battle sites, and advancing on Ye in 203 does not transfer it', () => {
  for (const placeId of ['guandu', 'wuchao']) {
    assert.equal(release.places.find(p => p.id === placeId).kind, 'site');
    assert.ok(!release.controls.some(c => c.placeId === placeId));
  }
  assert.deepEqual(release.map.polygonControls, []);
  assert.deepEqual(release.controls.filter(c => c.placeId === 'ye').map(c => [c.year, c.factionId]), [
    [202, 'yuan-shang-force'], [204, 'yuan-shang-force'], [204, 'cao-cao-force'],
  ]);
  assert.ok(release.controls.every(c => !c.fullYearEstablished && !c.yearEndEstablished));
  const pingyuan = release.controls.find(c => c.placeId === 'pingyuan-city' && c.year === 203);
  assert.equal(pingyuan.factionId, 'yuan-tan-force');
  assert.ok(pingyuan.sourceRefs.some(ref => ref.sourceId === 'zztj64'));
});
