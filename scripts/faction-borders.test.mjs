import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharedMapEdges, annualBorderPath } from '../src/reader/factionBorders.ts';

const shape = (id, points) => ({ id, geometry: { coordinates: [points] } });
const project = (x, y) => [x, y];
const a = shape('a', [[0,0],[1,0],[1,1],[0,1]]);
const b = shape('b', [[2,1],[2,0],[1,0],[1,1],[2,1]]);

test('only the shared segment between different annual controllers is emphasized', () => {
  const edges = sharedMapEdges([a, b], project);
  assert.equal(edges.length, 1);
  const sides = new Map([['a','吴'],['b','魏']]);
  const border = 'M1.00,0.00L1.00,1.00';
  assert.equal(annualBorderPath(edges, sides), border);
  assert.equal(annualBorderPath(edges, sides, '魏'), border);
  assert.equal(annualBorderPath(edges, sides, '晋'), '');
  sides.set('a','魏');
  assert.equal(annualBorderPath(edges, sides), '');
  sides.delete('b');
  assert.equal(annualBorderPath(edges, sides), '');
});

test('point contacts, same-side duplicates and ambiguous three-owner edges never become a frontier', () => {
  const corner = shape('corner', [[1,1],[2,2],[1,2]]);
  const copy = { ...b, id: 'copy' };
  assert.equal(sharedMapEdges([a, corner], project).length, 0);
  assert.equal(sharedMapEdges([b, copy], project).length, 0);
  assert.equal(sharedMapEdges([a, b, copy], project).length, 0);
});
