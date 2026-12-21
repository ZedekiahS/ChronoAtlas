import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { guanduFromWalk, journeyEntry, journeyQuery, journeyTitle, journeyYear, readJourney } from '../src/reader/liuBeiItinerary.ts';
import { begin, itinerary } from '../src/reader/liuBei208.ts';
import { readChinaMapLocation } from '../src/reader/navigation.ts';

const read = search => readJourney(new URLSearchParams(search), readChinaMapLocation(search));
const base = '?page=china&year=200&journey=guandu';

test('Guandu opens with Yuan Shao and keeps only scene and perspective in a shared link', () => {
  const first = { mode: 'guandu', index: 0, side: 'yuan' };
  assert.deepEqual(journeyEntry('guandu'), first);
  assert.deepEqual(journeyEntry('guandu', 200), first);
  assert.deepEqual(read(base), first);
  assert.equal(journeyTitle(first), '官渡曹袁推演');
  for (let index = 0; index < 6; index++) {
    for (const side of ['yuan', 'cao', 'liu']) {
      const cursor = { mode: 'guandu', index, side };
      const search = '?page=china&year=200' + journeyQuery({ ...cursor, answers: { raid: 'skip' } });
      assert.equal(journeyYear(cursor), 200);
      assert.equal(search, base + '&stop=' + (index + 1) + '&side=' + side);
      assert.deepEqual(read(search), cursor);
    }
  }
});

test('Guandu and Red Cliffs reject each other’s dates, actors and incompatible map modes', () => {
  for (const invalid of ['side=sun', 'side=bad', 'stop=0', 'stop=7', 'stop=3.5', 'stop=bad', 'mapMode=terrain', 'mapMode=three-d']) {
    assert.equal(read(base + '&' + invalid), null);
  }
  for (const year of [199, 201, 208]) assert.equal(read('?page=china&year=' + year + '&journey=guandu'), null);
  assert.equal(read('?page=china&year=208&journey=red-cliffs&side=yuan'), null);
  assert.deepEqual(journeyEntry('red-cliffs', 209), { mode: 'red-cliffs', index: 5, side: 'liu' });
  assert.deepEqual(journeyEntry('red-cliffs'), { mode: 'red-cliffs', index: 0, side: 'liu' });
});

test('only the Guandu and Ye stops open the battle from their own side', () => {
  const links = [];
  for (const mode of ['core', '208', 'cao-cao', 'sun-quan']) {
    for (const [index, stop] of itinerary(mode).stops.entries()) {
      const entry = guanduFromWalk(begin(mode, index));
      if (entry) links.push([mode, stop.seq, entry]);
    }
  }
  assert.deepEqual(links, [
    ['core', 24, { mode: 'guandu', index: 0, side: 'liu' }],
    ['cao-cao', 9, { mode: 'guandu', index: 0, side: 'cao' }],
  ]);
});

test('the topic keeps both battles accessible while the separate reading links load', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    for (const initialYear of [200, 208, 263]) {
      const html = renderToStaticMarkup(createElement(Home, {
        initialYear, locale: 'zh', readingLinks: null, geography: null, anchors: { china: {}, rome: {} },
      }));
      assert.equal(html.match(/官渡 · 曹袁推演/g)?.length, 1);
      assert.equal(html.match(/赤壁 · 三方推演/g)?.length, 1);
      assert.doesNotMatch(html, /读官渡之战/);
    }
  } finally { await server.close(); }
});

test('the Cao council shows reports first, then compares the two camps without inventing choices', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { CouncilBriefing, CouncilReview } = await server.ssrLoadModule('/src/reader/GuanduCouncil.tsx');
    const brief = renderToStaticMarkup(createElement(CouncilBriefing, { concern: null }));
    assert.match(brief, /军报.*谋士进言.*未知情报/);
    assert.equal((brief.match(/<summary>/g) ?? []).length, 5);
    assert.match(brief, /阵线.*交锋.*营防.*箭雨.*军粮/);
    assert.match(brief, /合战不利.*行者皆蒙楯.*军粮方尽/);
    assert.doesNotMatch(brief, /太祖乃住|绍不从|沮授|许攸|裴松之/);
    const review = (concern, pick) => renderToStaticMarkup(createElement(CouncilReview, { concern, pick }));
    const combinations = [];
    for (const concern of ['pursuit', 'food', 'opening']) {
      for (const pick of [0, 1]) {
        const html = review(concern, pick);
        assert.match(html, /你的顾虑.*情境推想/);
        assert.match(html, /双视角复盘.*曹营.*荀彧传.*袁营.*袁绍传.*裴松之案语/);
        assert.doesNotMatch(html, /许攸|乌巢/);
        combinations.push(html);
      }
      assert.doesNotMatch(review(concern, 'skip'), /你的顾虑/);
    }
    assert.equal(new Set(combinations).size, 6);
    assert.doesNotMatch(review(null, 0), /你的顾虑/);
  } finally { await server.close(); }
});

test('the Yuan council dates the earlier proposal separately and keeps the decision out of the briefing', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { YuanCounsel, CouncilReview } = await server.ssrLoadModule('/src/reader/GuanduCouncil.tsx');
    const brief = renderToStaticMarkup(createElement(YuanCounsel));
    assert.match(brief, /南征前.*审配、郭图.*裴注引《献帝传》.*进逼前.*沮授.*北利在於缓搏.*进保阳武/);
    assert.doesNotMatch(brief, /绍不从|吾要当先围取之|荀彧|贾诩/);
    const review = renderToStaticMarkup(createElement(CouncilReview, { concern: null }));
    assert.match(review, /没写他拒绝沮授的理由.*吾要当先围取之.*裴注引习凿齿《汉晋春秋》/);
  } finally { await server.close(); }
});
