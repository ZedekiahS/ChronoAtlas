import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { changedFillKeys, mapPlaces, mapRivers, placeBlockIndex, placeReadingBlockIndex, placesAt } from '../src/reader/mapLayers.ts';

const blocks = JSON.parse(fs.readFileSync(new URL('../data/china-admin-blocks-190-280.json', import.meta.url), 'utf8'));
const blockList = (blocks.blocks ?? blocks.features ?? blocks);

test('every capital or seat role is dated inside 184-317 and cites a source', () => {
  for (const place of mapPlaces) {
    assert.ok(place.lon > 89 && place.lon < 136 && place.lat > 16 && place.lat < 55, `${place.id} is outside the map frame`);
    for (const role of place.roles ?? []) {
      assert.ok(role.from >= 184 && role.to <= 317 && role.from <= role.to, `${place.id} ${role.from}-${role.to}`);
      assert.ok(role.source.includes('《'), `${place.id} ${role.from} needs a cited passage`);
    }
    for (const [a, b] of (place.roles ?? []).map((role, index, all) => [role, all[index + 1]]).filter(([, next]) => next)) {
      assert.ok(a.to <= b.from, `${place.id} roles overlap: ${a.from}-${a.to} and ${b.from}-${b.to}`);
    }
  }
});

test('capitals follow the year', () => {
  const imperial = year => placesAt(year).filter(place => place.icon === 'imperial').map(place => place.name).sort();
  assert.deepEqual(imperial(188), ['洛阳']);
  assert.deepEqual(imperial(192), ['长安']);
  assert.deepEqual(imperial(200), ['许']);
  assert.deepEqual(imperial(230), ['建业', '成都', '洛阳'].sort());
  assert.deepEqual(imperial(225), ['成都', '洛阳'].sort());
  assert.deepEqual(imperial(265), ['武昌', '洛阳'].sort());
  assert.deepEqual(imperial(290), ['洛阳']);
  assert.deepEqual(imperial(314), ['平阳', '成都', '长安'].sort());
  assert.equal(placesAt(300).find(place => place.id === 'jianye').name, '建邺');
  assert.equal(placesAt(205).find(place => place.id === 'jianye').name, '秣陵');
  assert.equal(placesAt(230).find(place => place.id === 'xu').name, '许昌');
  assert.equal(placesAt(190).some(place => place.id === 'ruxu'), false, '濡须口 is only drawn once it is fortified');
});

test('every place falls inside a map block, so the block tooltip can name it', () => {
  const index = placeBlockIndex(blockList);
  const missing = mapPlaces.filter(place => !index.has(place.id)).map(place => place.id);
  assert.deepEqual(missing, []);
});

test('Ye opens Wei commandery in 200–204 without moving the city or leaking across years', () => {
  const geometry = placeBlockIndex(blockList);
  assert.equal(geometry.get('ye'), '广平郡');
  const reading = new Map(geometry).set('ye', '魏郡');
  for (const year of [200, 201, 202, 203, 204, 205, 199]) {
    assert.deepEqual(placeReadingBlockIndex(blockList, year), year >= 200 && year <= 204 ? reading : geometry);
  }
  assert.deepEqual(placeBlockIndex(blockList), geometry);
});

test('the Nanyang estimate distinguishes Liu Bei at Xinye from Cao Cao’s regional influence', () => {
  const audit = JSON.parse(fs.readFileSync(new URL('../data/china-control-audit-han.v1.json', import.meta.url), 'utf8'));
  const hold = audit.factions.find(row => row.featureIds.includes('南阳郡') && row.startYear === 200);
  assert.equal(hold.endYear, 207);
  assert.equal(hold.controller, '曹操');
  assert.equal(hold.status, 'regional-influence');
  assert.match(hold.note, /201.*刘备.*刘表.*新野/);
  assert.ok(hold.citations.some(row => row.sourceId === 'han-audit-xianzhu' && row.locator.includes('使屯新野')));
});

test('river lines are drawable and stay near the map frame', () => {
  assert.ok(mapRivers.some(river => river.id === 'huang') && mapRivers.some(river => river.id === 'jiang'));
  for (const river of mapRivers) {
    assert.ok([1, 2, 3].includes(river.tier));
    for (const line of river.lines) {
      assert.ok(line.length >= 2, river.id);
      for (const [lon, lat] of line) assert.ok(lon > 80 && lon < 146 && lat > 8 && lat < 60, `${river.id} ${lon},${lat}`);
    }
  }
});

test('only blocks whose holder changed flash', () => {
  const before = new Map([['a', '曹操'], ['b', '孙权'], ['c', '']]);
  const after = new Map([['a', '曹操'], ['b', '刘备'], ['c', '孙权'], ['d', '刘璋']]);
  assert.deepEqual(changedFillKeys(before, after), ['b', 'c']);
  assert.deepEqual(changedFillKeys(null, after), []);
});
