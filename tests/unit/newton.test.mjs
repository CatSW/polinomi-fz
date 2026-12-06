/**
 * tests/unit/newton.test.mjs — test del modulo puro text/newton.js (passo di Newton, cammino della sonda, testi).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: congelare newtonStep, modF, nearestRoot, newtonPath e polText (identici alla 2.9).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {newtonStep, modF, nearestRoot, newtonPath, polText} from '../../src/text/newton.js';

const K = (...c) => Array.from({length: 9}, (_, i) => c[i] || 0), Z = K();
const close = (a, b, e = 1e-12) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('newtonStep: z² − 1 da z = 2 dà 1.25; derivata nulla → null', () => {
  const s = newtonStep(K(-1, 0, 1), Z, 2, 0);
  close(s[0], 1.25); close(s[1], 0);
  assert.equal(newtonStep(K(1, 0, 1), Z, 0, 0), null);
});

test('newtonStep: passo complesso su f = z² + 1 da z = i·2', () => {
  const s = newtonStep(K(1, 0, 1), Z, 0, 2);
  close(s[0], 0); close(s[1], 1.25);
});

test('modF: |f| in un punto', () => {
  close(modF(K(-1, 0, 1), Z, 2, 0), 3);
  close(modF(K(-1, 1), Z, 0, 0), 1);
});

test('nearestRoot: indice della più vicina, 0 senza radici', () => {
  assert.equal(nearestRoot([[1, 0], [-1, 0], [0, 2]], -0.9, 0.1), 1);
  assert.equal(nearestRoot([[1, 0], [-1, 0], [0, 2]], 0.1, 1.9), 2);
  assert.equal(nearestRoot([], 3, 3), 0);
});

test('newtonPath: z − 1 da z = 0 converge in un passo', () => {
  const r = newtonPath(K(-1, 1), Z, [0, 0]);
  assert.equal(r.cv, true); assert.equal(r.n, 1);
  assert.equal(r.path.length, 2);
  close(r.last[0], 1); close(r.last[1], 0);
});

test('newtonPath: punto di partenza già sulla radice, e start non modificato', () => {
  const st = [1, 0], r = newtonPath(K(-1, 1), Z, st);
  assert.equal(r.cv, true); assert.equal(r.n, 0); assert.equal(r.path.length, 1);
  assert.notEqual(r.path[0], st); assert.deepEqual(st, [1, 0]);
});

test('newtonPath: derivata nulla ferma il cammino senza convergenza', () => {
  const r = newtonPath(K(1, 0, 1), Z, [0, 0]);
  assert.equal(r.cv, false); assert.equal(r.n, 0); assert.equal(r.path.length, 1);
});

test('newtonPath: il cammino conserva al massimo 40 passi ma n continua fino a 200', () => {
  const r = newtonPath(K(0, 0, 0, 0, 0, 0, 0, 0, 1), Z, [100, 0]);
  assert.equal(r.path.length, 41);
  assert.ok(r.n > 40 && r.n < 200 && r.cv);
});

test('polText: forma polare con gradi e multipli di π', () => {
  assert.equal(polText(1, 1), 'r = 1.4142, θ = 45.00° (0.2500π)');
  assert.equal(polText(-2, 0), 'r = 2.0000, θ = 180.00° (1.0000π)');
});
