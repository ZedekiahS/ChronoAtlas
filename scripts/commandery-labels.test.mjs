import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { layoutPlaceLabels, selectCommanderyLabels } from '../src/reader/commanderyLabels.ts';
import { placesAt } from '../src/reader/mapLayers.ts';
import { commanderyLabelAnchor } from '../src/reader/commanderyLabelAnchor.ts';
import { provinceForFeature } from '../src/reader/provinces.ts';
import { chinaMapControlDatasets } from './lib/china-map-control-inputs.mjs';
import { loadReaderReleases } from './lib/reader-releases.mjs';

const datasets = chinaMapControlDatasets();
const mapLinks = loadReaderReleases(fileURLToPath(new URL('../data/reader-releases/', import.meta.url))).mapLinks();
const wholeMap = { left: -42, right: 118, top: -12, bottom: 116 };

test('capital labels and city gates stay clear of each other on narrow and wide maps, including both courts in 220', () => {
  for (const [width, height, viewWidth] of [[888, 371, 100], [320, 285, 100], [320, 285, 160], [888, 371, 41]]) {
    const unit = Math.max(viewWidth / width, viewWidth * .8 / height);
    const size = (width >= 640 ? 4.2 : 3.6) * unit;
    const font = (width >= 640 ? 13 : 12) * unit;
    for (const year of [190, 220, 229, 313]) {
      const places = placesAt(year).filter(place => place.role || viewWidth <= 55).map(place => {
        const [lon, lat] = place.lonLat;
        return { ...place, point: [(lon - 89) * 100 / 47, (55 - lat) * 80 / 39] };
      });
      const { placeMarkers, placeBounds } = layoutPlaceLabels(places, size, font, []);
      const capitals = places.filter(p => p.icon === 'imperial');
      if (year === 220) assert.deepEqual(capitals.map(p => p.name).sort(), ['洛阳', '许'].sort());
      for (const capital of capitals) {
        const marker = placeMarkers.find(p => p.id === capital.id);
        assert.ok(marker?.label, year + ' ' + capital.name);
        assert.deepEqual(marker.point, capital.point);
      }
      assert.equal(placeBounds.length, placeMarkers.length + placeMarkers.filter(p => p.label).length);
      for (const [i, a] of placeBounds.entries()) {
        for (const b of placeBounds.slice(i + 1)) {
          assert.ok(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom,
            year + ' at ' + width + 'px and view width ' + viewWidth);
        }
      }
    }
  }
});

function candidate(canonicalId, year) {
  const dataset = datasets.find(row => row.startYear <= year && year <= row.endYear);
  const block = dataset.blocks.find(row => (row.canonicalBlockId ?? row.id) === canonicalId);
  const province = provinceForFeature(block.id, year);
  const [lon, lat] = commanderyLabelAnchor(block.center, block.geometry.coordinates);
  return {
    id: block.id, canonicalId, name: province.displayName ?? block.name,
    x: (lon - 89) * 100 / 47, y: (55 - lat) * 80 / 39,
    isFrontier: false, laterNameOnly: province.laterNameOnly,
  };
}

function layout(candidates, options = {}) {
  return selectCommanderyLabels(candidates, {
    bounds: wholeMap, fontSize: 1.4, zoomedIn: false, selectedId: null,
    readingIds: new Set(), reserved: [], ...options,
  });
}

test('overview labels keep a capital district and omit a large ordinary commandery on both base maps', () => {
  for (const year of [184, 207, 279, 280, 317]) {
    const capital = candidate('河南尹', year);
    const ordinary = candidate('郁林郡', year);
    assert.equal(capital.id, year >= 280 ? 'jin-280-317:河南尹' : '河南尹');
    assert.deepEqual(layout([ordinary, capital]).map(row => row.id), [capital.id]);
    assert.ok(layout([ordinary, capital], { selectedId: ordinary.id }).some(row => row.id === ordinary.id));
  }
});

test('Xia Pi and Lujiang become overview labels in the years of their published readings', () => {
  for (const [id, year, expected] of [
    ['下邳郡', 198, false], ['下邳郡', 199, true], ['下邳郡', 200, true], ['下邳郡', 201, false],
    ['庐江郡', 213, false], ['庐江郡', 214, true], ['庐江郡', 215, false],
  ]) {
    const readingIds = new Set(mapLinks.filter(link => link.year === year).map(link => link.featureId));
    const result = layout([candidate(id, year)], { readingIds });
    assert.equal(result.some(row => row.id === id), expected, year + ' ' + id);
  }
});

test('the wide 207 overview has space for the four close northern landmarks', () => {
  const districts = ['河南尹', '京兆郡', '魏郡', '颍川郡'];
  const rows = districts.map(id => candidate(id, 207));
  // At the widest zoom 128 map units span the 518-pixel-high desktop map.
  const fontSize = 12 * 128 / 518;
  const labels = layout(rows, { fontSize });
  assert.deepEqual(new Set(labels.map(row => row.id)), new Set(districts));
  for (const [i, a] of labels.entries()) {
    for (const b of labels.slice(i + 1)) {
      assert.ok(Math.abs(a.x - b.x) >= (a.name.length + b.name.length) * fontSize / 2 ||
        Math.abs(a.y - b.y) >= fontSize, a.name + ' / ' + b.name);
    }
  }
});

test('small-scale landmarks yield to existing labels while readings and selected districts still get callouts', () => {
  const capital = candidate('河南尹', 218);
  const { x, y, id } = capital;
  const space = { compact: true, fontSize: 2, reserved: [{ left: x - 1, right: x + 1, top: y - 1, bottom: y + 1 }] };
  assert.deepEqual(layout([capital], space), []);
  for (const priority of [{ selectedId: id }, { readingIds: new Set([id]) }]) {
    const [label] = layout([capital], { ...space, ...priority });
    assert.equal(label.id, id);
    assert.notDeepEqual([label.x, label.y], [x, y]);
  }
});

test('zoom adds strategic labels inside the current viewport and panning discards offscreen anchors', () => {
  const strategic = candidate('江夏郡', 207);
  const capital = candidate('河南尹', 207);
  const ordinary = candidate('郁林郡', 207);
  const bounds = { left: strategic.x - 5, right: strategic.x + 5, top: strategic.y - 3, bottom: strategic.y + 3 };
  assert.ok(!layout([strategic]).length);
  const zoom = layout([ordinary, capital, strategic], { bounds, zoomedIn: true, selectedId: capital.id });
  assert.deepEqual(zoom.map(row => row.id), [strategic.id]);
  const south = { left: ordinary.x - 5, right: ordinary.x + 5, top: ordinary.y - 3, bottom: ordinary.y + 3 };
  assert.deepEqual(layout([ordinary, strategic], { bounds: south, zoomedIn: true }), []);
  assert.deepEqual(layout([ordinary, strategic], { bounds: south, zoomedIn: true, selectedId: ordinary.id }).map(row => row.id), [ordinary.id]);
});

test('Chenliu uses its dated administrative name across both maps, independent of royal titles', () => {
  for (let year = 184; year <= 317; year++) {
    const block = candidate('陈留国', year);
    const name = year < 222 || (year >= 224 && year < 232) ? '陈留郡' : '陈留国';
    assert.equal(block.id, year < 280 ? '陈留国' : 'jin-280-317:陈留国', String(year));
    assert.equal(block.name, name, String(year));
    assert.equal(layout([block], { selectedId: block.id })[0].name, name, String(year));
    const place = provinceForFeature(block.id, year);
    assert.equal(place.displayName, name, String(year));
    assert.ok(place.nameSources.length && place.nameSources.every(s => s.url), String(year));
  }
  const reign = provinceForFeature('陈留国', 189);
  assert.match(reign.nameNote, /刘协.*陈留王.*即位/);
  assert.ok(reign.nameSources.some(s => s.id === 'm208-h9'));
  assert.match(provinceForFeature('陈留国', 224).nameNote, /曹峻.*襄邑/);
});

test('labels use the name for the year and omit a later name in the ordinary label layer', () => {
  const renamed = candidate('陈留国', 214);
  const future = candidate('建安郡', 214);
  assert.equal(renamed.name, '陈留郡');
  assert.equal(future.laterNameOnly, true);
  assert.equal(layout([renamed], { selectedId: renamed.id })[0].name, '陈留郡');
  assert.deepEqual(layout([future], { zoomedIn: true }), []);
  assert.equal(layout([future], { selectedId: future.id })[0].name, future.name);
});

test('a frontier keeps its own name, and a main polygon and its supplement do not repeat one name', () => {
  const frontier = { ...candidate('鲜卑', 207), isFrontier: true, name: '鲜卑诸部' };
  assert.equal(layout([frontier])[0].name, '鲜卑诸部');
  const both = ['庐江郡', '庐江郡-补片'].map(id => candidate(id, 214));
  for (const selectedId of [null, both[1].id]) {
    const shown = layout(both, { selectedId, readingIds: new Set([both[0].id]) });
    assert.deepEqual(shown.map(row => row.id), [selectedId ?? both[0].id]);
  }
});

test('crowded labels give precedence to selection and reading, and avoid occupied locations', () => {
  const selection = candidate('郁林郡', 214);
  const reading = candidate('庐江郡', 214);
  const core = candidate('河南尹', 214);
  const crowded = [core, reading, selection].map(row => ({ ...row, x: 50, y: 40 }));
  const options = { readingIds: new Set([reading.id]), selectedId: selection.id };
  const tight = { left: 47.6, right: 52.4, top: 39, bottom: 41 };
  assert.deepEqual(layout(crowded, { ...options, bounds: tight }).map(row => row.id), [selection.id]);
  assert.deepEqual(layout(crowded, { ...options, bounds: tight, selectedId: null }).map(row => row.id), [reading.id]);
  const occupied = { left: 49, right: 51, top: 39.6, bottom: 40.4 };
  const visible = layout(crowded, { ...options, reserved: [occupied] });
  assert.ok(visible.some(row => row.id === selection.id));
  assert.ok(visible.some(row => row.id === reading.id));
  for (const label of visible) {
    assert.equal(label.anchorX, 50);
    assert.equal(label.anchorY, 40);
    assert.ok(label.x < occupied.left || label.x > occupied.right || label.y < occupied.top || label.y > occupied.bottom);
  }
  const points = visible.map(row => row.x + ',' + row.y);
  assert.equal(new Set(points).size, points.length);
});
