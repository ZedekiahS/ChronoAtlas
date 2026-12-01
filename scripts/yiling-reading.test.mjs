import assert from 'node:assert/strict';
import test from 'node:test';
import release from '../data/reader-releases/yiling-221-222.v1.json' with { type: 'json' };
import { mapPeriodAt } from '../src/reader/publishedMapControl.ts';
import { validateReaderRelease } from './lib/reader-releases.mjs';

test('the Yiling route reaches Zigui twice and opens Yidu and Yufu only in the second year', () => {
  validateReaderRelease(release);
  assert.deepEqual(release.map.featureLinks, [
    { featureId: '建平郡', placeId: 'zigui', years: [221, 222] },
    { featureId: '宜都郡', placeId: 'yidu', years: [222] },
    { featureId: '巴东郡', placeId: 'yufu', years: [222] },
  ]);
  const zigui = release.places.find(place => place.id === 'zigui');
  assert.equal(zigui.name, mapPeriodAt('建平郡', 221).handoverPlace);
  const callsAtZigui = release.events.filter(event => event.placeIds.includes('zigui'));
  assert.deepEqual(callsAtZigui.map(event => [event.startYear, event.id]), [
    [221, 'march-to-zigui'], [222, 'from-zigui-to-xiaoting'], [222, 'return-to-yufu'],
  ]);
  assert.ok(callsAtZigui[0].sourceRefs.some(ref => ref.sourceId === 'song37'));
  assert.ok(callsAtZigui[2].placeIds.includes('yufu'));
});

test('the positions at Yiling and Xiaoting publish no city garrisons, while besieged Yidao retains its Wu garrison', () => {
  const sites = release.places.filter(place => place.kind === 'site').map(place => place.id);
  assert.deepEqual(sites, ['yiling-banks', 'xiaoting']);
  assert.ok(sites.every(id => release.places.find(place => place.id === id).parentId === 'yidu'));
  const battle = release.events.find(event => event.id === 'battle-at-xiaoting');
  assert.ok(battle.placeIds.includes('xiaoting') && battle.placeIds.includes('yidao'));
  assert.ok(battle.sourceRefs.some(ref => ref.sourceId === 'sgz58'));
  const garrisons = id => release.controls.filter(control => control.placeId === id).map(control => control.factionId);
  for (const id of [...sites, 'yidu']) assert.deepEqual(garrisons(id), []);
  assert.deepEqual(garrisons('yidao'), ['sun-quan-force']);
  assert.deepEqual(garrisons('yufu'), ['liu-bei-force']);
  assert.deepEqual(release.map.polygonControls, []);
});
