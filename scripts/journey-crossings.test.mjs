import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyEntry, journeyQuery, journeyYear, mainRoutes, readJourney } from '../src/reader/liuBeiItinerary.ts';
import { advance, answerAt, begin, camera, citation, companions, follow, itinerary, mapPosition,
  resumeJourney, routeThrough, scene, visit } from '../src/reader/liuBei208.ts';
import { readChinaMapLocation } from '../src/reader/navigation.ts';

const project = (lon, lat) => [(lon - 89) * 100 / 47, (55 - lat) * 80 / 39];
const read = search => readJourney(new URLSearchParams(search), readChinaMapLocation(search));

for (const mode of ['cao-cao', 'sun-quan']) {
  test(mode + ' opens every stop by year and URL, including multiple stops in one year', () => {
    const { stops, names } = itinerary(mode);
    assert.equal(stops.length, 20);
    for (const [index, stop] of stops.entries()) {
      const cursor = { mode, index };
      assert.equal(names[index], stop.shortName);
      assert.equal(journeyYear(cursor), stop.year);
      const url = '?page=china&year=' + stop.year + journeyQuery(cursor);
      assert.deepEqual(read(url), cursor);
      assert.equal(read(url + '&mapMode=terrain'), null);
      assert.equal(read(url.replace('year=' + stop.year, 'year=280')), null);
      assert.equal(journeyEntry(mode, stop.year).index, stops.findIndex(s => s.year === stop.year));
      for (const ref of stop.sourceRefs) assert.match(citation(ref).url, /^https?:\/\//);
    }
    for (const stop of ['0', '21', '-1', 'abc', '2.5']) {
      assert.equal(read('?page=china&year=208&journey=' + mode + '&stop=' + stop), null);
    }
  });

  test(mode + ' never inherits a Liu Bei scene or puts a flag at a regional frame', () => {
    let state = begin(mode);
    for (const [index, stop] of itinerary(mode).stops.entries()) {
      assert.equal(state.index, index);
      assert.equal(scene(state).seat, undefined);
      assert.equal(visit(state, index, true).atCourt, false);
      const position = mapPosition(state);
      const [x, y, w, h] = camera(position, project);
      const point = stop.place.point;
      assert.equal(position.flag, point ? stop.seq : undefined);
      const [cx, cy] = point ? project(point.lon, point.lat) : project(...stop.frame);
      assert.ok(Math.hypot(x + w / 2 - cx, y + h / 2 - cy) < 1e-7);
      const points = routeThrough(index, project, mode);
      assert.equal(points.some(p => p.id === stop.id), Boolean(point));
      assert.ok(points.every(p => p.id.startsWith(mode + '-') && p.index <= index));
      if (stop.decision) {
        assert.equal(state.playing, false);
        assert.equal(scene(state).waiting, true);
        const alternative = stop.decision.options.find(o => !o.chosen);
        state = answerAt(state, alternative.label);
        assert.equal(scene(state).waiting, false);
        assert.equal(scene(state).answer, alternative.label);
      }
      state = advance({ ...state, playing: true });
    }
    assert.equal(state.index, 19);
    assert.equal(state.playing, false);
  });
}

test('only the map enters an in-year chapter, and a gap opens the start of a walk', () => {
  assert.deepEqual(journeyEntry('core', 208), { mode: '208', index: 0 });
  assert.deepEqual(journeyEntry('cao-cao', 208), { mode: 'cao-cao', index: 11 });
  assert.deepEqual(journeyEntry('sun-quan', 208), { mode: 'sun-quan', index: 2 });
  for (const mode of mainRoutes) {
    assert.deepEqual(journeyEntry(mode), { mode, index: 0 });
    assert.deepEqual(journeyEntry(mode, 218), { mode, index: 0 });
  }
});

test('Wancheng and Yiling withhold the answer and distinguish Lu Xun’s report from an order', () => {
  const wan = scene(begin('sun-quan', 7));
  assert.doesNotMatch(wan.stop.heading, /趁水未退|立即攻城/);
  const yiling = scene(begin('sun-quan', 12));
  assert.doesNotMatch(yiling.stop.situation, /曹丕|魏军|回师/);
  assert.equal(yiling.stop.place.point, null);
  assert.equal(yiling.decision.outcomeLabel, '陆逊等人的答复');
  assert.match(yiling.decision.outcome, /曹丕/);
  assert.match(yiling.decision.note, /未载孙权下令/);
});

test('all twelve historical crossings are reciprocal, keep the year and return to the exact departure', () => {
  const stories = new Set();
  for (const mode of [...mainRoutes, '208']) {
    for (const [index, stop] of itinerary(mode).stops.entries()) {
      const state = begin(mode, index);
      for (const target of companions(state)) {
        stories.add(target.title);
        const next = follow({ ...state, playing: true }, target);
        assert.equal(next.playing, false);
        assert.equal(journeyYear(next), journeyYear(state), target.title);
        assert.ok(companions(next).some(t => itinerary(t.mode).stops[t.index].id === stop.id));
        const back = resumeJourney(advance(next));
        assert.equal(back.mode, mode);
        assert.equal(back.index, index);
        assert.equal(back.returnTo, undefined);
      }
    }
  }
  assert.equal(stories.size, 12);
  const riverside = companions(begin('208', 5));
  assert.deepEqual(riverside.map(link => link.place), ['江陵', '柴桑']);
  assert.equal(companions(begin('cao-cao', 15))[0].mode, 'sun-quan');
  assert.equal(companions(begin('sun-quan', 12))[0].place, '猇亭');
});

test('Xu, Chaisang and Jingkou share a guest answer only with the corresponding owner', () => {
  for (const [mode, index, target] of [['core', 3, 'cao-cao'], ['208', 5, 'sun-quan'], ['core', 11, 'sun-quan']]) {
    const start = begin(mode, index);
    const guest = visit(scene(start).waiting ? answerAt(start, 'skip') : start, index, true);
    const choice = scene(guest).decision.options.find(o => !o.chosen).label;
    const destination = companions(guest).find(link => link.mode === target);
    const own = follow(answerAt(guest, choice), destination);
    assert.equal(scene(own).answer, choice);
    assert.equal(scene(own).waiting, false);
    const options = s => scene(s).decision.options.map(o => [o.label, o.chosen]).sort();
    assert.deepEqual(options(own), options(guest));
    const returned = resumeJourney(own);
    assert.equal(returned.atCourt, true);
    assert.equal(scene(returned).answer, choice);
    assert.equal(scene(visit(returned, index)).answer, scene(start).waiting ? 'skip' : undefined);
    assert.equal(mapPosition(returned).flag, undefined);
  }
});
