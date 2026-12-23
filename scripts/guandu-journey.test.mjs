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
    const headlines = [...brief.matchAll(/<summary>(.*?)<\/summary>/g)].map(m => m[1].replace(/<[^>]*>/g, ''));
    assert.deepEqual(headlines.map(s => s.slice(0, 2)), ['阵线', '营防', '反击', '后方', '军粮']);
    assert.match(headlines[0], /袁军连营.*曹军交锋不利/);
    assert.match(headlines[1], /土山.*箭如雨下.*举盾/);
    assert.match(headlines[2], /发石车.*高橹/);
    assert.match(headlines[3], /汝南刘辟.*刘备.*许县/);
    assert.match(headlines[4], /余量不明/);
    assert.doesNotMatch(headlines.join(''), /史书未详|先后未详|听荀彧/);
    assert.match(brief, /击绍楼，皆破.*致书荀彧的先后未详.*略许下.*史书未详/);
    assert.match(brief, /合战不利.*行者皆蒙楯.*军粮方尽/);
    assert.doesNotMatch(brief, /太祖乃住|绍不从|沮授|许攸|裴松之/);
    const review = (concern, pick) => renderToStaticMarkup(createElement(CouncilReview, { concern, pick }));
    const combinations = [];
    for (const concern of ['pursuit', 'food', 'opening']) {
      for (const pick of [0, 1]) {
        const html = review(concern, pick);
        assert.match(html, /你的顾虑.*情境推想/);
        assert.match(html, /双视角复盘.*曹营.*荀彧传.*袁营.*袁绍传.*裴松之案语/);
        assert.match(html, /荀彧和沮授都说等.*等一个战机.*等粮财优势显现/);
        assert.doesNotMatch(html, /继续承受.*箭/);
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
    assert.match(brief, /本幕在曹营下令/);
    assert.doesNotMatch(brief, /绍不从|吾要当先围取之|荀彧|贾诩/);
    const review = renderToStaticMarkup(createElement(CouncilReview, { concern: null }));
    assert.match(review, /没写他拒绝沮授的理由.*吾要当先围取之.*裴注引习凿齿《汉晋春秋》/);
  } finally { await server.close(); }
});

test('sealed counsel never mounts enemy dispatches or retrospective quotations, even inside details', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { FieldCounsel, XuYouReview, ZhangHeReview } = await server.ssrLoadModule('/src/reader/GuanduPerspectives.tsx');
    const field = (index, side, inquiry = null) =>
      renderToStaticMarkup(createElement(FieldCounsel, { index, side, inquiry }));
    for (const i of [4, 5]) {
      assert.equal(field(i, 'liu', 'camp'), '');
      for (const side of ['cao', 'yuan']) {
        assert.doesNotMatch(field(i, side), /绍复不从|轻骑救|大破琼|贼在背后|绍众大溃|图惭|郃惧|无所归|谮郃/);
      }
    }
    assert.match(field(4, 'yuan'), /沮授.*蒋奇/);
    assert.doesNotMatch(field(4, 'yuan', 'time'), /许攸|出兵时机|贾诩|乌巢/);
    assert.match(field(4, 'cao'), /将骄卒惰.*左右疑之.*荀攸、贾诩劝公/);
    assert.match(field(4, 'cao'), /<summary>[^]*?帐下[^]*?两传都没写众人怀疑的理由[^]*?<\/summary>/);
    assert.match(field(5, 'yuan'), /张郃.*曹公营固.*郭图.*势必还/);
    assert.doesNotMatch(field(5, 'yuan'), /曹洪|亲率/);
    assert.match(field(5, 'cao'), /贼骑稍近，请分兵拒之/);
    assert.doesNotMatch(field(5, 'cao'), /张郃|郭图|投曹/);
    const review = (inquiry, pick) => renderToStaticMarkup(createElement(XuYouReview, { inquiry, pick }));
    const feedback = new Set();
    for (const inquiry of ['trust', 'time', 'camp']) {
      const before = field(4, 'cao', inquiry);
      assert.match(before, /aria-pressed="true"/);
      assert.doesNotMatch(before, /蒋奇|贪财|妻儿|许攸家|孔融|攸怒|攸必为变|公乃留|天明/);
      for (const pick of [0, 1]) feedback.add(review(inquiry, pick));
      assert.doesNotMatch(review(inquiry, 'skip'), /你在意的是/);
    }
    assert.equal(feedback.size, 6);
    const xu = review(null, 0);
    assert.doesNotMatch(xu, /你在意的是|潜在动机|郭图|张郃/);
    assert.match(xu, /史料异说.*收其妻子.*贪财.*未说他因此投曹.*攸怒/);
    assert.match(xu, /孔融谓彧.*若攸家犯其法.*曹操当时是否听过.*未详/);
    const zhang = renderToStaticMarkup(createElement(ZhangHeReview));
    assert.match(zhang, /势必还.*彼固无所归.*史料异说.*先降.*遂来降。绍众大溃.*先溃.*图惭.*裴松之案语/);
    assert.match(zhang, /情境推想.*换位看败责.*张郃.*郭图.*袁绍.*按《张郃传》.*留下申辩.*无法断定郭图献策时/);
    assert.match(zhang, /先溃.*图惭.*计不用.*《荀攸传》.*烧攻橹降.*郃计不用，怒而来/);
    assert.match(zhang, /<details><summary>同样是攻曹营，图的是什么？/);
    assert.doesNotMatch(zhang, /<details open/);
  } finally { await server.close(); }
});
