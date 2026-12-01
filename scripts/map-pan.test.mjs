import assert from 'node:assert/strict';
import test from 'node:test';
import { attachMapPan } from '../src/reader/mapPan.ts';

function mapFixture() {
  const browser = new EventTarget();
  const svg = new EventTarget();
  const frames = new Map(), commits = [];
  let view = '0 0 100 80', id = 0;
  browser.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  browser.cancelAnimationFrame = frame => frames.delete(frame);
  svg.ownerDocument = { defaultView: browser };
  svg.getBoundingClientRect = () => ({ width: 1000, height: 800 });
  svg.getAttribute = () => view;
  svg.setAttribute = (_, value) => { view = value; };
  svg.setPointerCapture = () => {};
  const dispose = attachMapPan(svg, () => {}, value => commits.push(value));
  function send(target, type, x, props = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), {
      pointerId: 1, isPrimary: true, clientX: x, clientY: 40, button: 0, buttons: 1, detail: 1, ...props,
    });
    target.dispatchEvent(event);
    return event;
  }
  return { svg, browser, send, frames, commits, dispose, view: () => view };
}

test('a pan continues after capture loss, previews once per frame and commits the pointer-up coordinates once', () => {
  const { svg, browser, send, frames, commits, dispose, view } = mapFixture();
  send(svg, 'pointerdown', 100);
  send(browser, 'pointermove', 106);
  send(svg, 'lostpointercapture', 106);
  send(browser, 'pointermove', 180);
  send(browser, 'pointerup', 600, { pointerId: 2, buttons: 0 });
  assert.equal(frames.size, 1);
  const [frame, paint] = [...frames][0];
  frames.delete(frame);
  paint();
  assert.equal(view(), '-8 0 100 80');
  assert.deepEqual(commits, []);
  send(browser, 'pointermove', 212);
  send(browser, 'pointerup', 220, { buttons: 0 });
  assert.equal(frames.size, 0);
  assert.equal(view(), '-12 0 100 80');
  assert.deepEqual(commits, [view()]);
  assert.ok(send(svg, 'click', 220).defaultPrevented);
  dispose();
});

test('a short click keeps its default action and a cancelled drag leaves no pending preview', () => {
  const { svg, browser, send, frames, commits, dispose } = mapFixture();
  assert.ok(!send(svg, 'pointerdown', 100).defaultPrevented);
  send(browser, 'pointermove', 102);
  send(browser, 'pointerup', 101, { buttons: 0 });
  assert.ok(!send(svg, 'click', 101).defaultPrevented);
  assert.deepEqual(commits, []);
  send(svg, 'pointerdown', 100);
  send(browser, 'pointermove', 130);
  send(browser, 'pointercancel', 0, { buttons: 0 });
  send(browser, 'pointermove', 200);
  assert.equal(frames.size, 0);
  assert.deepEqual(commits, ['-3 0 100 80']);
  dispose();
});
