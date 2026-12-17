/**
 * tests/unit/overlay2d-depth.test.mjs — funzioni pure di overlay2d.js introdotte nella 3.3 (test di copertura con bias di pendenza, filtro anti-sfarfallio, sfumatura per profondità).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {isCovered, smoothCov, depthBin, depthFade, depthRange, fadeColor, fadeWidth, DEPTH_BINS, SLOPE_K, SLOPE_CAP, rasterDepth} from '../../src/views/surface3d/overlay2d.js';

const flat = (W, H, v) => new Float32Array(W * H).fill(v);
const ramp = (W, H, base, dx) => { const z = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) z[y * W + x] = base + dx * x; return z; };

test('isCovered: superficie piana, tolleranza fissa invariata', () => {
  const z = flat(8, 8, 1);
  assert.equal(isCovered(z, 8, 8, 4, 4, 1.0, .045), false);   // sulla superficie
  assert.equal(isCovered(z, 8, 8, 4, 4, 1.04, .045), false);  // dentro la tolleranza
  assert.equal(isCovered(z, 8, 8, 4, 4, 1.06, .045), true);   // dietro la superficie
});

test('isCovered: fuori buffer o senza superficie non copre', () => {
  const z = flat(4, 4, Infinity);
  assert.equal(isCovered(z, 4, 4, 2, 2, 5, .045), false);
  assert.equal(isCovered(z, 4, 4, -1, 2, 5, .045), false);
  assert.equal(isCovered(z, 4, 4, 4, 2, 5, .045), false);
});

test('isCovered: il bias cresce con la pendenza ma è limitato da SLOPE_CAP', () => {
  const W = 8, H = 8, dx = .03, z = ramp(W, H, 1, dx), s = 1 + dx * 4;
  const e = .045, tol = e + SLOPE_K * dx;
  assert.equal(isCovered(z, W, H, 4, 4, s + tol - .002, e), false); // entro il bias di pendenza
  assert.equal(isCovered(z, W, H, 4, 4, s + tol + .002, e), true);
  assert.equal(isCovered(z, W, H, 4, 4, s + e + .002, e), false);   // con tolleranza fissa sarebbe coperto
  const steep = ramp(W, H, 1, 5), ss = 1 + 5 * 4, tmax = e + SLOPE_K * SLOPE_CAP;
  assert.equal(isCovered(steep, W, H, 4, 4, ss + tmax + .01, e), true);
  assert.equal(isCovered(steep, W, H, 4, 4, ss + tmax - .01, e), false);
});

test('isCovered: i vicini senza superficie non aggiungono bias', () => {
  const W = 4, H = 4, z = flat(W, H, Infinity); z[1 * W + 1] = 1;
  assert.equal(isCovered(z, W, H, 1, 1, 1.05, .045), true);
});

test('smoothCov: elimina i campioni isolati, non i tratti', () => {
  assert.deepEqual(smoothCov([false, true, false, false]), [false, false, false, false]);
  assert.deepEqual(smoothCov([true, false, true, true]), [true, true, true, true]);
  assert.deepEqual(smoothCov([false, true, true, false]), [false, true, true, false]);
  assert.deepEqual(smoothCov([true]), [true]);
  assert.deepEqual(smoothCov([]), []);
  const a = [false, true, false]; smoothCov(a); assert.deepEqual(a, [false, true, false]); // non modifica l'input
});

test('depthBin: monotona, limitata a [0, DEPTH_BINS-1], intervallo degenere → 0', () => {
  assert.equal(depthBin(-5, 0, 1), 0);
  assert.equal(depthBin(0, 0, 1), 0);
  assert.equal(depthBin(1, 0, 1), DEPTH_BINS - 1);
  assert.equal(depthBin(9, 0, 1), DEPTH_BINS - 1);
  let prev = -1; for (let i = 0; i <= 100; i++) { const b = depthBin(i / 100, 0, 1); assert.ok(b >= prev); prev = b; }
  assert.equal(depthBin(.5, 1, 1), 0);
  assert.equal(depthBin(.5, NaN, NaN), 0);
});

test('fadeColor/fadeWidth: fascia 0 invariata, sfondo desaturato, più trasparente e più sottile', () => {
  assert.equal(depthFade(0), 0); assert.equal(depthFade(DEPTH_BINS - 1), 1);
  assert.equal(fadeColor('#d62728', 0), '#d62728');
  assert.equal(fadeWidth(2, 0), 2);
  const far = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(fadeColor('#d62728', 1));
  assert.ok(far);
  const [r, g, b, a] = far.slice(1).map(Number), spread = Math.max(r, g, b) - Math.min(r, g, b);
  assert.ok(spread < (0xd6 - 0x27) * .5, 'saturazione ridotta');
  assert.ok(a < 1 && a > 0, 'opacità ridotta');
  assert.ok(fadeWidth(2, 1) < 2 && fadeWidth(2, 1) > 0);
  const mid = Number(/,([\d.]+)\)$/.exec(fadeColor('#2ca02c', .5))[1]);
  assert.ok(mid < 1 && mid > a, 'gradualità: la fascia intermedia sta tra le due');
  assert.equal(Number(/,([\d.]+)\)$/.exec(fadeColor('rgba(255,255,255,.75)', 1))[1]) < .75, true);
  assert.equal(fadeColor('boh', 1), 'boh');
});

test('rasterDepth invariata: triangolo piano', () => {
  const z = rasterDepth(4, 4, new Float32Array([0, 4, 0]), new Float32Array([0, 0, 4]), new Float32Array([1, 1, 1]), [0, 1, 2]);
  assert.equal(z[0], 1); assert.equal(z[3 * 4 + 3], Infinity);
});

test('depthRange: misurato sui soli campioni visibili; fascia 0 = campione più vicino; span minimo; nessun campione → null', () => {
  const pc1 = {S: [[0, 0, 2], [0, 0, 3], [0, 0, 9]], cv: [false, false, true]}, pc2 = {S: [[0, 0, 2.5], [0, 0, 4]], cv: [false, false]};
  assert.deepEqual(depthRange([pc1, pc2], 0), {dN: 2, dF: 4}, 'il campione coperto (9) non conta');
  assert.deepEqual(depthRange([pc1, pc2], 5), {dN: 2, dF: 7}, 'span minimo');
  assert.equal(depthBin(2, 2, 4), 0, 'il più vicino è in fascia 0, cioè stile pieno');
  assert.equal(depthBin(4, 2, 4), DEPTH_BINS - 1);
  assert.equal(depthRange([{S: [[0, 0, 1]], cv: [true]}], 1), null);
  assert.equal(depthRange([], 1), null);
  assert.deepEqual(depthRange([{S: [[0, 0, 1]], cv: [false]}], NaN), {dN: 1, dF: 1});
});
