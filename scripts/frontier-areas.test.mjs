import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { frontierAreaAt, frontierAreaFill } from '../src/reader/frontierAreas.ts';
import { changesForMapYear, mapFactionLabel, mapPeriodAt } from '../src/reader/publishedMapControl.ts';
import { chinaMapControlDatasets } from './lib/china-map-control-inputs.mjs';

const areaIds = ['西域长史府', '夷洲', '鲜卑', '乌孙', '羌胡', '羌、马儿敢、邓麻、象', '濊貊', '马韩', '辰韩', '弁辰', '州胡', '对马、一支', '倭（九州）', '倭（本州西部、四国）'];

test('each frontier polygon has its own activity color on every map from 184 through the Jin map of 280', () => {
  const years = [];
  for (const { blocks, startYear, endYear } of chinaMapControlDatasets()) {
    for (let year = startYear; year <= Math.min(endYear, 280); year++) {
      years.push(year);
      const changes = changesForMapYear(year);
      const colors = new Map();
      for (const block of blocks) {
        const period = mapPeriodAt(block.id, year);
        const area = frontierAreaAt(block.id, year, period);
        if (!area) continue;

        const id = block.canonicalBlockId ?? block.id;
        assert.equal(area.featureId, id, `${year} ${block.id}`);
        assert.equal(block.id, year === 280 ? 'jin-280-317:' + id : id);
        assert.ok(['Polygon', 'MultiPolygon'].includes(block.geometry.type));
        assert.match(area.color, /^#[0-9a-f]{6}$/i);
        assert.match(mapFactionLabel(period, year, block.id), /活动地域/);
        assert.deepEqual(period.controllers, []);
        assert.notEqual(changes.get(block.id)?.kind, 'handover');
        colors.set(id, area.color);
      }
      assert.deepEqual(new Set(colors.keys()), new Set(areaIds), String(year));
      assert.equal(new Set(colors.values()).size, areaIds.length, String(year));
    }
  }
  assert.deepEqual(years, Array.from({ length: 97 }, (_, index) => 184 + index));
});

test('Wei envoys and the Wu voyage add dated readings without political control of the whole region', () => {
  for (const [id, year, event] of [['西域长史府', 222, /龟兹/], ['夷洲', 230, /卫温/]]) {
    const period = mapPeriodAt(id, year);
    const area = frontierAreaAt(id, year, period);
    assert.deepEqual(period.controllers, []);
    assert.match(area.periods.find(row => row.startYear === year && row.endYear === year).note, event);
    assert.notEqual(changesForMapYear(year).get(id)?.kind, 'handover');
  }
});

test('an activity tint yields to recorded control, shared control, base-map estimates and in-year changes', () => {
  for (const [blockId, year, type] of [
    ['辽西郡', 206, 'evidence'], ['右北平郡', 207, 'evidence'],
    ['长沙郡', 211, 'shared'], ['朱崖郡', 190, 'template'], ['下邳郡', 199, 'changing'],
  ]) {
    const period = mapPeriodAt(blockId, year);
    assert.equal(period.type, type);
    // Apply a real political record to a registered activity polygon to exercise precedence.
    assert.equal(frontierAreaAt('鲜卑', year, period), undefined);
    assert.equal(mapFactionLabel(period, year, '鲜卑'), mapFactionLabel(period, year));
  }
  assert.deepEqual(mapPeriodAt('辽西郡', 206).controllers, ['三郡乌桓']);
  assert.deepEqual(mapPeriodAt('右北平郡', 207).controllers, ['曹操']);
  const transfer = changesForMapYear(199).get('下邳郡');
  assert.equal(transfer.kind, 'handover');
  assert.equal(transfer.now.handoverPlace, '下邳城');
});

test('the Northeast combined region, ordinary unresolved blocks and years outside the range keep their own treatment', () => {
  for (const year of [184, 279, 280]) {
    const id = (year === 280 ? 'jin-280-317:' : '') + '扶余、高句丽、挹娄、';
    const period = mapPeriodAt(id, year);
    assert.equal(frontierAreaAt(id, year, period), undefined);
    assert.match(mapFactionLabel(period, year, id), /活动地域/);
  }
  const lujiang = mapPeriodAt('庐江郡', 215);
  assert.equal(lujiang.type, 'unresolved');
  assert.equal(frontierAreaAt('庐江郡', 215, lujiang), undefined);
  assert.equal(mapFactionLabel(lujiang, 215, '庐江郡'), '全年归属待核实');
  const unresolved = { type: 'unresolved' };
  assert.equal(frontierAreaAt('鲜卑', 183, unresolved), undefined);
  assert.equal(frontierAreaAt('jin-280-317:鲜卑', 281, unresolved), undefined);
  assert.equal(frontierAreaAt('乌孙', 200, undefined), undefined);
});

test('the map defines each frontier fill and the selected area links to its sources and dated reading', async t => {
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null },
  });
  t.after(() => server.close());
  const { default: Fills } = await server.ssrLoadModule('/src/reader/FrontierMapFills.tsx');
  const { default: Notes } = await server.ssrLoadModule('/src/reader/MapControlNotes.tsx');
  const defs = renderToStaticMarkup(createElement('svg', null, createElement('defs', null, createElement(Fills))));
  for (const id of areaIds) {
    const area = frontierAreaAt(id, 235, mapPeriodAt(id, 235));
    const fill = frontierAreaFill(area);
    if (fill !== area.color) {
      const paint = /^url\(#([\w-]+)\)$/.exec(fill);
      assert.ok(paint && defs.includes(`id="${paint[1]}"`), id);
      assert.ok(defs.includes(`stop-color="${area.color}"`), id);
    }
    const notes = renderToStaticMarkup(createElement(Notes, { blockId: id, year: 235 }));
    assert.ok(notes.includes(area.label), id);
    assert.ok(area.sources.length > 0, id);
    for (const source of area.sources) {
      assert.ok(source.locator && notes.includes(source.locator), id);
      assert.ok(notes.includes(source.url.replaceAll('&', '&amp;')), id);
    }
  }
  const notesFor = year => renderToStaticMarkup(createElement(Notes, { blockId: '鲜卑', year }));
  const yearNote = frontierAreaAt('鲜卑', 235, mapPeriodAt('鲜卑', 235)).periods.find(row => row.startYear === 235);
  assert.ok(notesFor(235).includes(yearNote.note));
  assert.ok(!notesFor(236).includes(yearNote.note));
});
