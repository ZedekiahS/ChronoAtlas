import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import * as guanduFilms from '../src/reader/guanduFilms.ts';
import * as redCliffs from '../src/reader/redCliffs.ts';
import * as chaisang from '../src/reader/chaisang.ts';
import * as jiangling from '../src/reader/jiangling.ts';
import * as fire from '../src/reader/fire.ts';
import * as retreat from '../src/reader/retreat.ts';
import * as siege from '../src/reader/siege.ts';
import * as jingzhou from '../src/reader/jingzhou.ts';
import * as yiling from '../src/reader/yiling.ts';
import * as gaoping from '../src/reader/gaoping.ts';
import * as shuFall from '../src/reader/shuFall.ts';
import { needsJourneyEntry } from '../src/reader/liuBeiItinerary.ts';
import { keep, keepPlace, leftAt, opening, resettled, resumeLabel, stillOffered, useAnswers } from '../src/reader/battleProgress.ts';

/** Every question with labelled options, wherever it hides in the text of a battle. */
function asked(value, found = new Map(), seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return found;
  seen.add(value);
  const { id, options } = value;
  if (typeof id === 'string' && Array.isArray(options) && options.every(option => option?.label)) {
    found.set(id, options.map(option => option.label));
  }
  Object.values(value).forEach(item => asked(item, found, seen));
  return found;
}

test('no answer of any battle is lost on the way back from storage', () => {
  const redCliffsParts = { ...redCliffs, chaisang, jiangling, fire, retreat, siege };
  for (const [name, module, questions, least] of [
    ['guandu', { films: guanduFilms.weighings }, guanduFilms.questions, 10],
    ['red-cliffs', redCliffsParts, redCliffs.questions, 20],
    ['jingzhou', { seats: Object.fromEntries(jingzhou.seatIds.map(id => [id, { ...jingzhou.seats[id], id: jingzhou.orderId(id) }])) }, jingzhou.questions, 30],
    ['yiling', { acts: yiling.acts }, yiling.questions, 24],
    ['gaoping', { films: gaoping.films }, gaoping.questions, 18],
    ['shu-fall', { seats: shuFall.seats }, shuFall.questions, 33],
  ]) {
    const found = asked(module);
    assert.ok(found.size >= least, `${name}: ${found.size} questions found`);
    assert.equal(new Set(questions.map(item => item.id)).size, questions.length, name);
    for (const [id, labels] of found) for (const label of [...labels, 'skip']) {
      assert.deepEqual(stillOffered(questions, { [id]: label }), { [id]: label }, `${name} ${id} ${label}`);
    }
  }
  const heard = { [chaisang.ZHOU_HEARD]: 'yes' };
  assert.deepEqual(stillOffered(redCliffs.questions, heard), heard);
});

test('an answer that is no longer offered is asked again, and the others stay', () => {
  const questions = [{ id: 'order', options: [{ label: '出兵' }, { label: '守城' }] }, { id: 'probe', options: [{ label: '粮道' }] }];
  assert.deepEqual(stillOffered(questions, { order: '出战', probe: '粮道', gone: 'skip' }), { probe: '粮道' });
  assert.deepEqual(stillOffered(questions, { order: 'skip' }), { order: 'skip' });
});

test('answers brought from a walk join the record of the battle, and its own answers come first', () => {
  const questions = [{ id: 'order', options: [{ label: '出兵' }, { label: '守城' }] }, { id: 'probe', options: [{ label: '粮道' }] }];
  const opened = (mode, brought) => {
    let answers;
    renderToStaticMarkup(createElement(() => { [answers] = useAnswers(mode, 'answers', questions, brought); return null; }));
    return answers;
  };
  const walked = { order: '出兵', probe: '粮道', 'other-stop': '过江' };
  assert.deepEqual(opened('jingzhou', walked), { order: '出兵', probe: '粮道' });
  keep('jingzhou', 'answers', { order: '守城' });
  assert.deepEqual(opened('jingzhou', walked), { order: '守城', probe: '粮道' });
  assert.deepEqual(opened('jingzhou'), { order: '守城' });
});

test('an interrupted opening starts again, a finished one is not repeated, and a new seat starts closed', () => {
  const at = (shot, pan) => ({ shot, pan, beats: [0, 1, 0, 0] });
  assert.deepEqual(resettled({ a: opening, b: opening, c: opening, d: opening }, { a: at(0, 1), b: at(0, 4), c: at(2, 3) }),
    { a: at(0, 0), b: at(0, 3), c: at(2, 3), d: opening });
});

test('Back leads to the act before and then to where the battle was entered, never through seats or stops of a walk', () => {
  const act = (index, side = 'liu', mode = 'yiling') => ({ mode, index, side });
  assert.ok(needsJourneyEntry(null, act(0)));
  assert.ok(needsJourneyEntry(act(0), act(1)));
  assert.ok(needsJourneyEntry(act(5), act(0)));
  assert.ok(needsJourneyEntry(act(3), null));
  assert.ok(needsJourneyEntry({ mode: '208', index: 0 }, act(0, 'liu', 'red-cliffs')));
  assert.ok(needsJourneyEntry(act(0, 'liu', 'red-cliffs'), { mode: '208', index: 0 }));
  assert.ok(!needsJourneyEntry(act(4, 'sun'), act(4, 'liu')));
  assert.ok(!needsJourneyEntry({ mode: 'core', index: 1 }, { mode: 'core', index: 2 }));
  assert.ok(!needsJourneyEntry(null, null));
});

test('the topic takes a battle up again where the reader left it', async () => {
  const stored = new Map();
  globalThis.window = { localStorage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) } };
  stored.set('chronoatlas-battle-guandu', '{broken');
  stored.set('chronoatlas-battle-gaoping', JSON.stringify({ answers: { a: 'b' }, cursor: { mode: 'gaoping', index: 9, side: 'yi' } }));
  assert.equal(leftAt('core'), null);
  assert.equal(leftAt('guandu'), null);
  assert.equal(leftAt('gaoping'), null, 'an act that no longer exists is not opened');

  keepPlace({ mode: 'yiling', index: 4, side: 'sun' });
  assert.equal(leftAt('yiling'), null, 'nothing was answered yet');
  keep('yiling', 'answers', { any: 'skip' });
  assert.deepEqual(leftAt('yiling'), { cursor: { mode: 'yiling', index: 4, side: 'sun' }, reviewing: false });
  assert.equal(resumeLabel('yiling'), '接着第 5 幕');
  assert.equal(JSON.parse(stored.get('chronoatlas-battle-yiling')).cursor.index, 4);

  keepPlace({ mode: 'yiling', index: 6, side: 'sun' });
  keep('yiling', 'reviewing', true);
  assert.equal(resumeLabel('yiling'), '回到复盘');
  keepPlace({ mode: 'yiling', index: 2, side: 'liu' });
  assert.equal(resumeLabel('yiling', false), 'Continue from act 3');

  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    const html = renderToStaticMarkup(createElement(Home, { initialYear: 222, locale: 'zh', geography: null,
      anchors: { china: {}, rome: {} }, readingLinks: null, onOpenReading() {}, onOpen() {}, onBrowseAll() {}, onJourney() {} }));
    assert.match(html, /上次推演<strong>夷陵<\/strong><span>继续第 3 幕 \/ 共 7 幕<\/span>/);
    assert.match(html, /<small id="yiling-hint">接着第 3 幕<\/small>/);
    assert.match(html, /<small id="red-cliffs-hint">208 年 · 长江攻守<\/small>/);
  } finally {
    await server.close();
    delete globalThis.window;
  }
});

test('the most recent playable battle survives reload, changing seats, reviewing and restarting', async t => {
  const stored = new Map();
  globalThis.window = { localStorage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) } };
  t.after(() => { delete globalThis.window; });
  const play = await import('../src/reader/battleProgress.ts?play');
  const guandu = { mode: 'guandu', index: 1, side: 'cao' };
  const yiling = { mode: 'yiling', index: 6, side: 'sun' };
  play.keepPlace(guandu);
  assert.equal(play.latestBattleProgress(), null);
  play.keep('guandu', 'notes', { forecast: 'skip' });
  play.keepPlace(yiling);
  play.keep('yiling', 'answers', {});
  play.keep('yiling', 'stagings', { opening });
  play.keepPlace({ mode: 'core', index: 0 });
  assert.deepEqual(play.latestBattleProgress(), { mode: 'guandu', cursor: guandu, reviewing: false });

  play.keep('yiling', 'answers', { order: 'skip' });
  play.keep('yiling', 'reviewing', true);
  const again = await import('../src/reader/battleProgress.ts?again');
  assert.deepEqual(again.latestBattleProgress(), { mode: 'yiling', cursor: yiling, reviewing: true });
  again.keepPlace({ ...guandu, side: 'yuan' });
  assert.equal(again.latestBattleProgress().cursor.side, 'yuan');
  again.keep('guandu', 'notes', {});
  assert.deepEqual(again.latestBattleProgress(), { mode: 'yiling', cursor: yiling, reviewing: true });
  again.keep('yiling', 'answers', {});
  assert.equal(again.latestBattleProgress(), null);
});

test('an older save can be resumed without guessing the order of several old saves', async t => {
  const stored = new Map();
  globalThis.window = { localStorage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) } };
  t.after(() => { delete globalThis.window; });
  const save = cursor => JSON.stringify({ cursor, answers: { order: 'skip' } });
  const shu = { mode: 'shu-fall', side: 'deng-ai', index: 2 };
  stored.set('chronoatlas-battle-guandu', 'null');
  stored.set('chronoatlas-battle-jingzhou', save({ ...shu, mode: 'unknown' }));
  stored.set('chronoatlas-battle-shu-fall', save(shu));
  const single = await import('../src/reader/battleProgress.ts?single');
  assert.deepEqual(single.latestBattleProgress(), { mode: 'shu-fall', cursor: shu, reviewing: false });
  stored.set('chronoatlas-battle-guandu', save({ mode: 'guandu', index: 0, side: 'cao' }));
  const multiple = await import('../src/reader/battleProgress.ts?multiple');
  assert.equal(multiple.latestBattleProgress(), null);
  assert.equal(multiple.resumeLabel('guandu'), '接着第 1 幕');
  assert.equal(multiple.resumeLabel('shu-fall'), '接着第 3 幕');
  multiple.keepPlace(multiple.leftAt('shu-fall').cursor);
  assert.equal(multiple.latestBattleProgress().mode, 'shu-fall');
});
