import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import liu from '../data/person-trajectories/liu-bei.v1.json' with { type: 'json' };
import geography from '../data/china-admin-blocks-190-280.json' with { type: 'json' };

const blocks = new Map(geography.blocks.map(block => [block.id, block.geometry]));

// The map draws disjoint parts as separate rings of the same Polygon, with even-odd fill.
function contains({ lon, lat }, block) {
  let inside = false;
  for (const ring of blocks.get(block).coordinates) {
    for (let i = 1; i < ring.length; i++) {
      const [x, y] = ring[i - 1], [x2, y2] = ring[i];
      if ((y > lat) !== (y2 > lat) && lon < x + (x2 - x) * (lat - y) / (y2 - y)) inside = !inside;
    }
  }
  return inside;
}

function checkReference(ref, sources) {
  const source = sources.get(ref.sourceId);
  assert.ok(source, `unknown source ${ref.sourceId}`);
  assert.ok(ref.excerpt?.trim() && !/[【】〔〕\n]/.test(ref.excerpt), ref.excerpt);
  assert.ok(ref.locator && ref.passageId?.includes(':' + source.libraryId + ':'), ref.excerpt);
  assert.equal(Boolean(ref.citedWork), ref.layer === '裴注', ref.excerpt);
  if (source.title === '三国志') assert.ok(['正文', '裴注'].includes(ref.layer), ref.excerpt);
  else if (source.title === '资治通鉴') {
    assert.ok(['正文', '胡注', '考异'].includes(ref.layer), ref.excerpt);
    assert.match(ref.locator, /（\d{3}）$/);
  } else assert.equal(ref.layer, undefined, ref.excerpt);
}

for (const [personId, lastYear] of [['cao-cao', 220], ['sun-quan', 252]]) {
  const read = () => JSON.parse(fs.readFileSync(new URL(`../data/person-trajectories/${personId}.v1.json`, import.meta.url), 'utf8'));

  test(`${personId} has ordered stops, unique ids and dated scenes`, () => {
    const route = read();
    const { stops } = route;
    assert.equal(route.personId, personId);
    assert.equal(stops.at(-1).year, lastYear);
    assert.equal(new Set(stops.map(stop => stop.id)).size, stops.length);
    for (const [i, stop] of stops.entries()) {
      assert.equal(stop.seq, i + 1, stop.id);
      assert.ok(stop.id.startsWith(personId + '-'), stop.id);
      assert.ok(Number.isInteger(stop.year) && stop.year >= (stops[i - 1]?.year ?? 184), stop.id);
      for (const key of ['shortName', 'heading', 'timeLabel', 'timeBasis', 'situation', 'locationNote']) {
        assert.ok(stop[key]?.trim(), `${stop.id} lacks ${key}`);
      }
      assert.ok(stop.place.name && stop.sourceRefs.length, stop.id);
    }
  });

  test(`${personId} uses either a flag in the declared block or a regional frame`, () => {
    for (const stop of read().stops) {
      const { point } = stop.place;
      if (stop.block !== null) assert.ok(blocks.has(stop.block), `${stop.id}: ${stop.block}`);
      if (point === null) {
        const [lon, lat] = stop.frame;
        assert.ok(lon > 89 && lon < 136 && lat > 16 && lat < 55, stop.id);
        continue;
      }
      assert.ok(stop.block && Number.isFinite(point.lon) && Number.isFinite(point.lat), stop.id);
      const drawnIn = point.fallsInBlock ?? stop.block;
      assert.ok(blocks.has(drawnIn) && contains(point, drawnIn), `${stop.id} lies outside ${drawnIn}`);
      if (point.fallsInBlock) assert.ok(!contains(point, stop.block), stop.id);
    }
  });

  test(`${personId} cites the shared library for each scene, proposal and historical outcome`, () => {
    const route = read();
    const sources = new Map(liu.sources.map(source => [source.id, source]));
    for (const source of route.sources) {
      assert.ok(!sources.has(source.id), source.id);
      assert.match(source.libraryUrl, /^https?:\/\//);
      assert.ok(source.title && source.locator && source.libraryId, source.id);
      sources.set(source.id, source);
    }
    assert.ok(route.stops.filter(stop => stop.decision).length >= 5);
    for (const { id, place, timeRef, variants, sourceRefs, decision } of route.stops) {
      const refs = [...sourceRefs, ...(place.adminRefs ?? [])];
      if (timeRef) refs.push(timeRef);
      for (const variant of variants ?? []) {
        assert.ok(variant.versions.length >= 2, id);
        for (const version of variant.versions) {
          assert.ok(version.says && version.sourceRefs.length, id);
          refs.push(...version.sourceRefs);
        }
      }
      if (decision !== null) {
        assert.ok(decision.question && decision.options.length >= 2, id);
        assert.equal(new Set(decision.options.map(o => o.label)).size, decision.options.length, id);
        assert.equal(decision.options.filter(o => o.chosen).length, 1, id);
        for (const option of decision.options) {
          assert.ok(option.label && option.advocates && option.sourceRefs.length, id);
          refs.push(...option.sourceRefs);
        }
        assert.ok(decision.outcome && decision.outcomeRefs.length, id);
        refs.push(...decision.outcomeRefs);
      }
      for (const ref of refs) checkReference(ref, sources);
    }
  });
}
