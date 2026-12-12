import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../data/china-map-influence-215-219.v1.json' with { type: 'json' };
import additions from '../data/china-map-influence-184-280.v1.json' with { type: 'json' };
import { frontierAreaAt } from '../src/reader/frontierAreas.ts';
import { isNortheastBlock } from '../src/reader/northeastPeoples.ts';
import { factionById } from '../src/reader/factions.ts';
import { changedFillKeys } from '../src/reader/mapLayers.ts';
import { controlChanges, controlChangeForFeature } from '../src/reader/provinces.ts';
import { influenceDotColor, mapDisplayLabel, mapDisplayPaint, mapInfluenceAt } from '../src/reader/mapInfluence.ts';
import { changesForMapYear, mapControlAt, mapFactionLabel, mapFactionPaint, mapPeriodAt } from '../src/reader/publishedMapControl.ts';
import { chinaMapControlDatasets } from './lib/china-map-control-inputs.mjs';

const paint = (id, year) => mapDisplayPaint(mapPeriodAt(id, year), year, id);
const label = (id, year) => mapDisplayLabel(mapPeriodAt(id, year), year, id);

test('single-faction stippling contrasts with the dark Cao and green Sun fills and the light Liu fill', () => {
  for (const id of ['曹操', '孙吴']) assert.equal(influenceDotColor(factionById(id).color), '#fff0ce', id);
  assert.equal(influenceDotColor(factionById('蜀汉').color), '#352e28');
});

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

test('Chenliu follows Zhang Miao’s prefecture through the opening of 194, with a transfer only at Yongqiu in 195', () => {
  const id = '陈留国';
  for (let year = 190; year <= 193; year++) {
    const period = mapPeriodAt(id, year);
    assert.equal(period.type, 'evidence');
    assert.equal(period.status, 'nominal-control');
    assert.deepEqual(paint(id, year), { kind: 'single', controllers: ['张邈'] });
    assert.notEqual(changesForMapYear(year).get(id)?.kind, 'handover');
  }
  assert.deepEqual(paint(id, 194), { kind: 'influence', controllers: ['张邈'] });
  assert.equal(changesForMapYear(194).get(id).kind, 'basis');
  assert.deepEqual(paint(id, 195), { kind: 'handover', controllers: ['张邈'] });
  assert.equal(mapPeriodAt(id, 195).handoverPlace, '雍丘');
  assert.equal(mapControlAt(id, 196).controller, '曹操');
});

test('Qichun follows the succession in 220 without dating Jin Zong’s appointment or moving the 223 transfer', () => {
  const id = '蕲春郡';
  assert.deepEqual(paint(id, 219).controllers, ['曹操']);
  assert.deepEqual(paint(id, 220), { kind: 'influence', controllers: ['曹操'] });
  assert.match(label(id, 220), /年初属曹操.*年内局势有变/);
  assert.equal(changesForMapYear(220).get(id).kind, 'basis');
  assert.equal(mapControlAt(id, 220), null);
  assert.match(controlChangeForFeature(id, 220).phases.map(p => p.summary).join(''), /晋宗.*未详/);
  for (const year of [221, 222]) assert.deepEqual(paint(id, year), { kind: 'single', controllers: ['曹魏'] });
  assert.deepEqual(paint(id, 223), { kind: 'handover', controllers: ['曹魏'] });
  assert.equal(mapPeriodAt(id, 223).handoverPlace, '蕲春郡治');
});

test('political transitions preserve the opening side without manufacturing local transfers', () => {
  // Qichun now follows the other 59 opening-year estimates in 220.
  for (const [year, count, side] of [[220, 60, '曹操'], [263, 19, '蜀汉'], [265, 116, '曹魏'], [280, 27, '孙吴']]) {
    const { blocks } = chinaMapControlDatasets().find(d => d.startYear <= year && year <= d.endYear);
    const changes = changesForMapYear(year);
    let seen = 0;
    for (const { id } of blocks) {
      const period = mapPeriodAt(id, year);
      if (period.handoverPlace) {
        assert.equal(paint(id, year).kind, 'handover');
        continue;
      }
      if (period.type !== 'changing') continue;
      const expected = year === 220 && id === '新城郡' ? '蜀汉' : side;
      assert.deepEqual(paint(id, year), { kind: 'influence', controllers: [expected] }, year + '/' + id);
      assert.match(label(id, year), /年初.*推定.*年内局势有变/);
      assert.notEqual(changes.get(id)?.kind, 'handover');
      assert.equal(mapControlAt(id, year), null);
      seen++;
    }
    assert.equal(seen, count);
  }
  assert.match(label('新城郡', 220), /年初属刘备/);
  assert.match(controlChangeForFeature('新城郡', 220).phases[0].summary, /219 年/);
  assert.match(label('jin-280-317:朱崖郡', 280), /年初属孙吴/);
  assert.equal(paint('jin-280-317:朱崖洲', 280).kind, 'unverified');
});

test('sieges and unrest keep local accounts separate from the inferred regional palette', () => {
  for (const [year, id, controller] of [[187, '桂阳郡', '东汉'], [200, '豫章郡', '孙策'], [216, '鄱阳郡', '孙吴'],
    [231, '武陵郡', '孙吴'], [248, '涪陵郡', '蜀汉'], [255, '淮南郡', '曹魏'], [264, '蜀郡', '曹魏']]) {
    assert.deepEqual(paint(id, year), { kind: 'influence', controllers: [controller] });
    assert.match(label(id, year), /年内局势有变/);
  }
  assert.deepEqual(paint('梓潼郡', 213).controllers, ['蜀汉', '刘璋']);
  assert.deepEqual(paint('江夏郡-补片', 226).controllers, ['曹魏', '孙吴']);
  assert.notEqual(changesForMapYear(226).get('江夏郡-补片')?.kind, 'handover');
  assert.equal(paint('江夏郡', 226).kind, 'single');
  assert.equal(paint('江夏郡-补片', 234).kind, 'single');
  assert.equal(paint('庐江郡-补片', 200).kind, 'changing');
  assert.equal(paint('庐江郡', 200).controllers[0], '孙策');
});

test('surrounding colours alone do not resolve sandbars, mountain strongholds or revolts', () => {
  for (const [year, id] of [[184, '扬州-吴'], [189, '汝南郡'], [205, '新都郡'], [205, '西河郡'],
    [240, '临贺郡'], [279, '武威郡']]) {
    assert.deepEqual(paint(id, year), mapFactionPaint(mapPeriodAt(id, year)));
    assert.equal(paint(id, year).controllers.length, 0);
  }
  assert.match(label('临川郡', 208), /孙权.*推定/);
  assert.match(label('乐平郡', 209), /曹操.*推定/);
});

test('influence annotations are sourced, dated and limited to reviewed gaps without a site transfer', () => {
  const expected = new Set();
  const rows = [...data.records, ...additions.records.flatMap(row =>
    row.featureIds.map(featureId => ({ ...row, featureId })))];
  for (const row of rows) {
    assert.ok(row.controllers.length === 1 || row.controllers.length === 2);
    assert.ok(row.note && row.sourceIds.length && row.startYear <= row.endYear);
    for (const source of row.sourceIds) assert.ok(controlChanges.sources.some(s => s.id === source && s.url), source);
    for (const controller of row.controllers) assert.ok(factionById(controller)?.color, controller);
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
        assert.equal(frontierAreaAt(id, year, period), undefined, key);
        assert.equal(isNortheastBlock(id, year), false, key);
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
