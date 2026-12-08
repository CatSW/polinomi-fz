/**
 * tests/unit/readout.test.mjs — test del modulo puro text/readout.js (formati numerici e lettura del cursore).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: congelare i testi prodotti da cP, tf, ang1, ticks, fmt, curItems e curHTML (identici alla 2.9).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {TINY, ticks, tf, cP, ang1, curItems, curHTML, fmt} from '../../src/text/readout.js';

test('cP: 5 cifre al massimo, ≈0 sotto TINY, notazione scientifica da 1e5', () => {
  assert.equal(TINY, 1e-4);
  for (const [v, s] of [[0, '0'], [1e-5, '≈0'], [-1e-5, '≈0'], [0.5, '0.5000'], [1.2345, '1.2345'], [12.345, '12.345'],
    [99999, '99999'], [99999.5, '1.00e5'], [1e5, '1.00e5'], [-1.53e32, '-1.53e32'], [123456, '1.23e5']])
    assert.equal(cP(v), s, String(v));
});

test('tf: 3 cifre significative e segno meno tipografico', () => {
  assert.equal(tf(-3.14159), '−3.14');
  assert.equal(tf(0), '0');
  assert.equal(tf(1234.5), '1230');
});

test('ang1: un decimale, mai «-0.0»', () => {
  assert.equal(ang1(0), '0.0');
  assert.equal(ang1(-0.04), '0.0');
  assert.equal(ang1(12.34), '12.3');
});

test('ticks: passi 1-2-5, zero esatto', () => {
  const close = (a, b) => { assert.equal(a.length, b.length); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-12, `${x} ≠ ${b[i]}`)) };
  close(ticks(-1, 1), [-1, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1]);
  close(ticks(-10, 10), [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10]);
  close(ticks(-123, 456), [-100, 0, 100, 200, 300, 400]);
  assert.ok(Object.is(ticks(-1, 1)[5], 0));
});

test('ticks: estremi non finiti o intervallo vuoto danno nessuna tacca (T5.2a)', () => {
  for (const [a, b] of [[-Infinity, 5], [0, Infinity], [-Infinity, Infinity], [NaN, 1], [1, NaN], [5, 5], [3, 1]])
    assert.deepEqual(ticks(a, b), [], `${a}, ${b}`);
});

test('ticks: intervallo più stretto della risoluzione dei valori termina (T5.2a)', () => {
  for (const [a, b] of [[1e16, 1e16 + 2], [1e16, 1e16 + 4], [1e20, 1e20 + 2e4]]) {
    const t = ticks(a, b);
    assert.ok(Array.isArray(t) && t.length <= 1, `${a}, ${b}: ${t.length} tacche`);
  }
});

test('ticks: stessi valori della formula originale 2.9 sugli intervalli normali (T5.2a)', () => {
  const orig = (a, b) => { const r = (b - a) / 5, m = Math.pow(10, Math.floor(Math.log10(r))), s = (r / m < 2 ? 1 : r / m < 5 ? 2 : 5) * m, o = []; for (let v = Math.ceil(a / s) * s; v <= b + s * 1e-9; v += s) o.push(Math.abs(v) < s * 1e-9 ? 0 : v); return o };
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 2000; i++) {
    const a = (rnd() - .5) * Math.pow(10, Math.floor(rnd() * 12 - 4)), w = rnd() * Math.pow(10, Math.floor(rnd() * 10 - 4)) + 1e-9;
    assert.deepEqual(ticks(a, a + w), orig(a, a + w), `${a}, ${a + w}`);
  }
});

test('fmt: parte immaginaria omessa se nulla', () => {
  assert.equal(fmt([1, 0]), '1.000');
  assert.equal(fmt([1, -2]), '1.000 − 2.000i');
  assert.equal(fmt([-1.23456, 5.5]), '-1.235 + 5.500i');
});

test('curItems: sette voci, «non definita» se |f| ≤ tz, null se |f| non finito', () => {
  assert.deepEqual(curItems(1, -2, [3, -4], 0), ['z = 1.0000 − 2.0000i', '|z| = 2.2361', 'arg z = -63.4°', 'Re f(z) = 3.0000', 'Im f(z) = -4.0000', '|f(z)| = 5.0000', 'arg f(z) = 306.9°']);
  assert.deepEqual(curItems(0, 0, [0, 0], 1e-3), ['z = 0 + 0i', '|z| = 0', 'arg z = 0.0°', 'Re f(z) = 0', 'Im f(z) = 0', '|f(z)| = 0', 'arg f(z) = non definita']);
  assert.equal(curItems(1, 1, [NaN, 0], 0), null);
  assert.equal(curItems(-1, -1e-5, [1, 1e-5], .5)[0], 'z = -1.0000 + ≈0i');
});

test('curHTML: prefisso e separatori tra le voci', () => {
  assert.equal(curHTML(['a', 'b']), 'Cursore: <span class="it">a<span class="sp">&nbsp;·</span></span> <span class="it">b</span>');
});
