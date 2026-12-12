import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../data/china-map-influence-215-219.v1.json' with { type: 'json' };
import { factionById } from '../src/reader/factions.ts';
import { changedFillKeys } from '../src/reader/mapLayers.ts';
import { controlChanges } from '../src/reader/provinces.ts';
import { mapDisplayLabel, mapDisplayPaint, mapInfluenceAt } from '../src/reader/mapInfluence.ts';
import { changesForMapYear, mapControlAt, mapFactionLabel, mapFactionPaint, mapPeriodAt } from '../src/reader/publishedMapControl.ts';
import { chinaMapControlDatasets } from './lib/china-map-control-inputs.mjs';

const paint = (id, year) => mapDisplayPaint(mapPeriodAt(id, year), year, id);
const label = (id, year) => mapDisplayLabel(mapPeriodAt(id, year), year, id);

test('218 separates the two Lujiang areas and shows both sides of the Jiangxia frontier', () => {
  assert.deepEqual(paint('庐江郡', 218), { kind: 'influence', controllers: ['孙吴'] });
  assert.deepEqual(paint('庐江郡-补片', 218), { kind: 'influence', controllers: ['曹操'] });
  assert.deepEqual(paint('江夏郡-补片', 218), { kind: 'influence', controllers: ['曹操', '孙吴'] });
  assert.match(label('江夏郡-补片', 218), /曹操、孙权交界地带（推定）/);
  assert.equal(paint('江夏郡', 218).kind, 'single');
  for (const id of ['蕲春郡', '安丰郡', '弋阳郡', '新城郡']) assert.match(label(id, 218), /曹操.*推定/);
  assert.equal(paint('庐江郡', 214).kind, 'handover');
  assert.equal(paint('庐江郡-补片', 214).kind, 'unverified');
  assert.equal(paint('安丰郡', 217).kind, 'unverified');
  assert.equal(paint('新城郡', 219).kind, 'handover');
});

test('218 unrest retains regional colour without creating a transfer or a new annual controller', () => {
  const changes = changesForMapYear(218);
  for (const id of ['犍为郡', '东广汉郡', '越嶲郡', '汉嘉郡', '建宁郡', '云南郡', '兴古郡']) {
    assert.deepEqual(paint(id, 218), { kind: 'influence', controllers: ['蜀汉'] });
    assert.match(label(id, 218), /刘备.*推定/);
    assert.equal(mapControlAt(id, 218), null);
    assert.notEqual(changes.get(id)?.kind, 'handover');
  }
  assert.match(label('犍为郡', 218), /年内局势有变/);
  assert.equal(paint('阴平郡', 218).kind, 'unverified');
  assert.deepEqual(paint('汉中郡', 218), { kind: 'influence', controllers: ['曹操'] });
  assert.deepEqual(paint('汉中郡', 219), { kind: 'handover', controllers: ['曹操'] });
  assert.equal(changesForMapYear(219).get('汉中郡').kind, 'handover');
});

test('influence alone never flashes on playback, but Hanzhong still flashes in 219', () => {
  const keys = year => new Map(['犍为郡', '安丰郡', '汉中郡', '新城郡'].map(id => {
    const { kind, controllers } = paint(id, year);
    return [id, kind + ':' + controllers.join('/')];
  }));
  assert.deepEqual(changedFillKeys(keys(217), keys(218)), []);
  assert.deepEqual(changedFillKeys(keys(218), keys(219)), ['汉中郡', '新城郡']);
});

test('influence annotations are sourced, dated and limited to reviewed gaps without a site transfer', () => {
  const expected = new Set();
  for (const row of data.records) {
    assert.ok(row.note && row.sourceIds.length && row.startYear <= row.endYear);
    for (const source of row.sourceIds) assert.ok(controlChanges.sources.some(s => s.id === source && s.url), source);
    for (const controller of row.controllers) assert.ok(factionById(controller), controller);
    for (let year = row.startYear; year <= row.endYear; year++) {
      const key = year + '/' + row.featureId;
      assert.ok(!expected.has(key), key);
      expected.add(key);
    }
  }
  for (const { startYear, endYear, blocks } of chinaMapControlDatasets()) {
    for (let year = startYear; year <= endYear; year++) for (const { id } of blocks) {
      const period = mapPeriodAt(id, year);
      const key = year + '/' + id;
      if (expected.delete(key)) {
        assert.ok(!period.handoverPlace && ['changing', 'unresolved'].includes(period.type), key);
        assert.equal(paint(id, year).kind, 'influence', key);
        assert.match(label(id, year), /推定/, key);
        for (const type of ['template', 'evidence', 'shared']) {
          assert.equal(mapInfluenceAt({ ...period, type }, year, id), undefined, key);
        }
        assert.equal(mapInfluenceAt({ ...period, handoverPlace: '城' }, year, id), undefined, key);
      } else {
        assert.deepEqual(paint(id, year), mapFactionPaint(period), key);
        assert.equal(label(id, year), mapFactionLabel(period, year, id), key);
      }
    }
  }
  assert.equal(expected.size, 0);
});
