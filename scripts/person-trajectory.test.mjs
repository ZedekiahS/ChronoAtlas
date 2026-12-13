import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import trajectory from '../data/person-trajectories/liu-bei.v1.json' with { type: 'json' };
import lifeEvents from '../data/china-person-life-events.json' with { type: 'json' };
import control from '../data/generated/china-map-control-annual.v1.json' with { type: 'json' };
import factions from '../data/china-factions.v1.json' with { type: 'json' };
import { mapPlaces, placeBlockIndex } from '../src/reader/mapLayers.ts';

const readJson = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const blocks = readJson('../data/china-admin-blocks-190-280.json').blocks;
const blockById = new Map(blocks.map(block => [block.id, block]));
const releaseDir = new URL('../data/reader-releases/', import.meta.url);
const releases = new Map(fs.readdirSync(releaseDir).filter(name => name.endsWith('.json') && name !== 'index.json')
  .map(name => readJson(`../data/reader-releases/${name}`)).map(release => [release.id, release]));

const { stops, offstage, otherSeats } = trajectory;
const stopById = new Map(stops.map(stop => [stop.id, stop]));
const sourceById = new Map(trajectory.sources.map(source => [source.id, source]));

/** Every quoted passage in a part of the file, wherever it sits (stop, option, variant, note). */
function quotedPassages(node, found = []) {
  if (Array.isArray(node)) node.forEach(item => quotedPassages(item, found));
  else if (node && typeof node === 'object') {
    if (typeof node.sourceId === 'string' && 'excerpt' in node) found.push(node);
    else Object.values(node).forEach(value => quotedPassages(value, found));
  }
  return found;
}

function inRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// Even-odd over all rings: several blocks keep their separate parts as rings of one Polygon.
const inPolygon = (point, rings) => rings.filter(ring => inRing(point, ring)).length % 2 === 1;
function inBlock(point, blockId) {
  const { type, coordinates } = blockById.get(blockId).geometry;
  return type === 'MultiPolygon' ? coordinates.some(rings => inPolygon(point, rings)) : inPolygon(point, coordinates);
}

test('the stops run in order from 161 to 223 and twenty of them form the core walk', () => {
  assert.equal(trajectory.format, 'chronoatlas-person-trajectory-draft/1');
  assert.equal(trajectory.personId, 'liu-bei');
  assert.equal(stopById.size, stops.length, 'stop ids repeat');
  const chapters = new Map(trajectory.chapters.map(chapter => [chapter.id, chapter]));
  stops.forEach((stop, index) => {
    assert.equal(stop.seq, index + 1, stop.id);
    assert.ok(stop.id.startsWith('liu-bei-stop-'), stop.id);
    assert.ok(['core', 'more', 'pass'].includes(stop.tier), stop.id);
    assert.ok(index === 0 || stop.year >= stops[index - 1].year, `${stop.id} goes back in time`);
    assert.ok(stop.yearEnd === undefined || stop.yearEnd >= stop.year, stop.id);
    const [from, to] = chapters.get(stop.chapterId).years;
    assert.ok(stop.year >= from && stop.year <= to, `${stop.id} lies outside chapter ${stop.chapterId}`);
  });
  assert.deepEqual([stops[0].year, stops.at(-1).year], [161, 223]);
  assert.equal(stops.filter(stop => stop.tier === 'core').length, 20);
});

test('year-by-year playback never has to guess: some stop covers every year from 184 to 223', () => {
  const [first, last] = [control.years[0], stops.at(-1).year];
  const uncovered = [];
  for (let year = first; year <= last; year += 1) {
    if (!stops.some(stop => stop.year <= year && year <= (stop.yearEnd ?? stop.year))) uncovered.push(year);
  }
  assert.deepEqual(uncovered, []);
});

test('only the stops from 184 onward go on the map', () => {
  for (const stop of stops) assert.equal(stop.onMap, stop.year >= control.years[0], stop.id);
  assert.deepEqual(stops.filter(stop => !stop.onMap).map(stop => stop.year), [161, 175]);
});

test('every stop gives the nine items: time, order, place, block, standing, situation, decision, sources, confidence', () => {
  const confidence = { exact: '确切地点', approximate: '大致范围', inferred: '推定', disputed: '位置有争议', unstated: '史料未记地点' };
  for (const stop of stops) {
    for (const key of ['timeLabel', 'timeBasis', 'orderNote', 'office', 'situation', 'locationNote']) {
      assert.ok(typeof stop[key] === 'string' && stop[key].length > 0, `${stop.id} lacks ${key}`);
    }
    assert.ok(stop.place.name, stop.id);
    assert.ok('block' in stop && 'decision' in stop, stop.id);
    assert.equal(stop.locationConfidenceLabel, confidence[stop.locationConfidence], stop.id);
    assert.ok(stop.sourceRefs.length > 0, `${stop.id} cites nothing`);
  }
});

test('every quoted passage names its source and says whether it is main text or commentary', () => {
  const passages = quotedPassages(trajectory);
  assert.ok(passages.length > 300);
  for (const passage of passages) {
    const source = sourceById.get(passage.sourceId);
    assert.ok(source, `unknown source ${passage.sourceId}`);
    assert.ok(passage.excerpt.length >= 4 && !/[【】〔〕\n]/.test(passage.excerpt), passage.excerpt);
    assert.ok(passage.passageId.includes(source.libraryId), `${passage.excerpt} points outside ${source.libraryId}`);
    if (source.title === '三国志') {
      assert.ok(['正文', '裴注'].includes(passage.layer), passage.excerpt);
      assert.equal(Boolean(passage.citedWork), passage.layer === '裴注', passage.excerpt);
    } else if (source.title === '资治通鉴') {
      assert.ok(['正文', '胡注', '考异'].includes(passage.layer), passage.excerpt);
      assert.match(passage.locator, /（\d{3}）$/, passage.excerpt);
    } else assert.equal(passage.layer, undefined, passage.excerpt);
  }
  assert.deepEqual([...new Set(passages.map(passage => passage.sourceId))].sort(), [...sourceById.keys()].sort());
});

test('each stop sits in a real map block and its point falls inside that block', () => {
  const layerBlock = placeBlockIndex(blocks);
  for (const stop of stops) {
    const { point } = stop.place;
    if (stop.block === null) { assert.equal(point, null, `${stop.id} has a point but no block`); continue; }
    assert.ok(control.blocks[stop.block] && blockById.has(stop.block), `${stop.id}: ${stop.block}`);
    assert.ok(!['disputed', 'unstated'].includes(stop.locationConfidence), stop.id);
    if (!point) continue;
    const drawnIn = point.fallsInBlock ?? stop.block;
    assert.ok(inBlock([point.lon, point.lat], drawnIn), `${stop.id} lies outside ${drawnIn}`);
    if (point.fallsInBlock) assert.ok(!inBlock([point.lon, point.lat], stop.block), stop.id);
    if (point.source === 'approx') continue;
    const [, placeId] = point.source.match(/^places-layer:(.+)$/);
    const place = mapPlaces.find(row => row.id === placeId);
    assert.deepEqual([point.lon, point.lat], [place.lon, place.lat], stop.id);
    assert.equal(layerBlock.get(placeId), drawnIn, stop.id);
  }
});

test('a decision offers only options someone argued for and marks the one he took', () => {
  const decisions = stops.filter(stop => stop.decision);
  assert.equal(decisions.length, 14);
  for (const { id, decision } of decisions) {
    assert.ok(decision.options.length >= 2, id);
    assert.equal(decision.options.filter(option => option.chosen).length, 1, id);
    for (const option of decision.options) assert.ok(option.advocates && option.sourceRefs.length > 0, `${id}: ${option.label}`);
    assert.ok(decision.outcome && decision.outcomeRefs.length > 0, id);
  }
  for (const stop of stops) for (const variant of stop.variants ?? []) {
    assert.ok(variant.versions.length >= 2 && variant.versions.every(version => version.sourceRefs.length > 0), `${stop.id}: ${variant.point}`);
  }
});

test('the route takes in every Liu Bei life event and reading-pack milestone already published', () => {
  const linked = key => new Set(stops.flatMap(stop => stop.links[key] ?? []).map(item => typeof item === 'string' ? item : JSON.stringify(item)));
  const published = lifeEvents.filter(event => event.personId === 'liu-bei').map(event => event.id);
  assert.equal(published.length, 12);
  assert.deepEqual([...linked('lifeEventIds')].sort(), [...published].sort());

  const milestones = [];
  for (const release of releases.values()) for (const person of release.people ?? []) {
    if (person.id === 'liu-bei') for (const milestone of person.milestones ?? []) milestones.push(JSON.stringify({ pack: release.id, milestoneId: milestone.id }));
  }
  assert.equal(milestones.length, 8);
  assert.deepEqual([...linked('packMilestones')].sort(), milestones.sort());
  for (const stop of stops) for (const { pack, eventId } of stop.links.packEvents ?? []) {
    assert.ok(releases.get(pack)?.events.some(event => event.id === eventId), `${stop.id}: ${pack} ${eventId}`);
  }
});

test('events he had a part in but did not attend stay off his own route', () => {
  assert.deepEqual(offstage.map(item => item.id), ['liu-bei-offstage-chaisang-208', 'liu-bei-offstage-jingzhou-219']);
  const pointedAt = new Set(stops.flatMap(stop => stop.links.offstageIds ?? []));
  for (const item of offstage) {
    assert.ok(pointedAt.has(item.id), item.id);
    assert.ok(item.whereLiuBeiWas.stopIds.length > 0 && item.whereLiuBeiWas.stopIds.every(id => stopById.has(id)), item.id);
    const release = releases.get(item.packEvent.pack);
    assert.ok(release, item.id);
    if (item.packEvent.eventId) assert.ok(release.events.some(event => event.id === item.packEvent.eventId), item.id);
    assert.ok(item.sourceRefs.length > 0, item.id);
  }
  assert.ok(stops.every(stop => !stop.place.name.includes('柴桑')), 'Zhuge Liang went to Chaisang, Liu Bei did not');
});

test('each change of seat points back to a stop, and the faction pointer matches the map table', () => {
  for (const seat of otherSeats) {
    assert.ok(stopById.has(seat.relatedStopId), seat.id);
    assert.ok(seat.voices.length > 0 ? seat.voices.every(voice => voice.sourceRefs.length > 0) : Boolean(seat.note), seat.id);
  }
  const faction = factions.factions.find(row => row.id === trajectory.faction.mapFactionId);
  assert.equal(faction.readerFactionId, trajectory.faction.readerFactionId);
});
