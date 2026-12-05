import test from 'node:test';
import assert from 'node:assert/strict';
import { romePlaces, romePlacesAt, romeRivers } from '../src/reader/romeMapLayers.ts';
import { romeProjection, romeMapWidth, romeMapHeight } from '../src/reader/romeProjection.ts';

test('Rome places cite a source for every seat and sit inside the map frame', () => {
  for (const place of romePlaces) {
    const [x, y] = romeProjection([place.lon, place.lat]);
    assert.ok(x > 0 && x < romeMapWidth && y > 0 && y < romeMapHeight, place.id);
    for (const role of place.roles ?? []) assert.ok(role.from >= 193 && role.to <= 284 && role.source, `${place.id} ${role.from}`);
  }
});

test('seats follow the year', () => {
  const seats = year => romePlacesAt(year).filter(place => place.role).map(place => place.id).sort();
  assert.deepEqual(seats(193), ['antiochia', 'ctesiphon', 'roma']);
  assert.deepEqual(seats(200), ['ctesiphon', 'roma']);
  assert.deepEqual(seats(265), ['colonia', 'ctesiphon', 'palmyra', 'roma']);
  assert.deepEqual(seats(273), ['ctesiphon', 'roma', 'treveri']);
  assert.equal(romePlacesAt(257).some(place => place.id === 'dura'), false, 'Dura-Europos is gone after 256');
  assert.equal(romePlacesAt(220).find(place => place.id === 'ctesiphon').role.zh, '帕提亚王都');
  assert.equal(romePlacesAt(230).find(place => place.id === 'ctesiphon').role.zh, '萨珊王都');
});

test('Rome rivers include the frontier rivers', () => {
  for (const id of ['rhenus', 'danuvius', 'nilus', 'euphrates', 'tigris']) assert.ok(romeRivers.some(river => river.id === id), id);
});
