import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { commanderyLabelAnchor } from '../src/reader/commanderyLabelAnchor.ts';

const { blocks } = JSON.parse(readFileSync(new URL('../data/china-admin-blocks-190-280.json', import.meta.url), 'utf8'));

test('Hanzhong and Yanmen labels land inside the wider of their two strips at the recorded latitude', () => {
  for (const [id, longitude] of [['汉中郡', 107.882], ['雁门郡', 113.575]]) {
    const { center, geometry } = blocks.find(block => block.id === id);
    const [x, y] = commanderyLabelAnchor(center, geometry.coordinates);
    assert.ok(Math.abs(x - longitude) < 0.001, id);
    assert.equal(y, center[1]);
  }
});

test('Xiapi retains its recorded center inside the outline', () => {
  const { center, geometry } = blocks.find(block => block.id === '下邳郡');
  assert.deepEqual(commanderyLabelAnchor(center, geometry.coordinates), center);
});

test('a center missing the entire polygon latitude range still anchors on land', () => {
  const outline = [[2, 0], [6, 0], [6, 2], [2, 2], [2, 0]];
  assert.deepEqual(commanderyLabelAnchor([9, 8], [outline]), [4, 1]);
});
