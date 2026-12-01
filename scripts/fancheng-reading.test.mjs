import assert from 'node:assert/strict';
import test from 'node:test';
import release from '../data/reader-releases/fancheng-jiangling-219.v1.json' with { type: 'json' };
import { changesForMapYear } from '../src/reader/publishedMapControl.ts';
import { validateReaderRelease } from './lib/reader-releases.mjs';

test('the 219 reader distinguishes a relieved garrison from the two cities that changed hands', () => {
  validateReaderRelease(release);
  assert.deepEqual(release.scope.years, [219]);
  const changes = changesForMapYear(219);
  const controllers = place => release.controls.filter(row => row.placeId === place).map(row => row.factionId);
  assert.notEqual(changes.get('襄阳郡')?.kind, 'handover');
  assert.deepEqual(controllers('fancheng'), ['cao-cao-force', 'cao-cao-force']);
  assert.deepEqual(controllers('xiangyang-city'), ['cao-cao-force']);
  assert.equal(changes.get('南郡')?.kind, 'handover');
  for (const place of ['gongan', 'jiangling']) {
    assert.deepEqual(controllers(place), ['liu-bei-force', 'sun-quan-force']);
  }
});

test('both map entrances lead to local cities, and Yu Jin connects captivity with release', () => {
  const places = new Map(release.places.map(place => [place.id, place]));
  for (const [featureId, cities] of [['襄阳郡', ['樊城', '襄阳城']], ['南郡', ['江陵', '公安']]]) {
    const link = release.map.featureLinks.find(row => row.featureId === featureId);
    assert.equal(places.get(link.placeId).name, featureId);
    const children = release.places.filter(place => place.parentId === link.placeId);
    assert.deepEqual(children.map(place => place.name).sort(), cities.sort());
    for (const place of children) {
      assert.ok(place.eventIds.length > 0 && place.personIds.length > 0);
      assert.ok(place.eventIds.every(id => release.events.find(e => e.id === id).placeIds.includes(place.id)));
    }
  }
  const milestones = release.people.find(person => person.id === 'yu-jin').milestones;
  const events = milestones.map(m => release.events.find(event => event.id === m.eventId));
  assert.ok(events[0].placeIds.includes('fancheng') && events[0].placeIds.includes('jiangling'));
  assert.ok(events[1].placeIds.includes('jiangling'));
  assert.ok(milestones[0].sourceRefs.some(ref => ref.excerpt.includes('禁降羽')));
  assert.ok(milestones[1].sourceRefs.some(ref => ref.excerpt.includes('禁之囚')));
});
