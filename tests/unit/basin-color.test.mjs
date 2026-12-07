/**
 * tests/unit/basin-color.test.mjs — test di shared/basin-color.js (L0 puro): parità con le funzioni che stavano nel legacy (pcol, bcols, colorAt) e purezza del modulo.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/basin-color.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {F} from '../../src/core/poly-math.js';
import {newtonStep, modF, nearestRoot} from '../../src/text/newton.js';
import {ok, hsl, PH, OI} from '../../src/shared/palette.js';
import {PALTIP, pcol, bcols, colorAt} from '../../src/shared/basin-color.js';

const TAU = Math.PI * 2;
/* ---- copia letterale delle funzioni del legacy (T5.1c4), con lo stato passato in S e le radici in roots ---- */
const oldBcols = (S, roots) => { const n = Math.max(roots.length, 1); return Array.from({length: 8}, (_, k) => S.pl.pbs === 'oi' ? OI[k % 8] : S.pl.pbs === 'iso' ? ok(.72, .14, TAU * k / n + .5) : hsl((k / n + .3) % 1, .72, .55)) };
const oldPcol = (S, t) => { const x = (t - Math.floor(t)) * 32, i = Math.floor(x), u = x - i, a = PH[S.s3.pph][i], b = PH[S.s3.pph][Math.min(i + 1, 32)]; return a.map((v, k) => v + (b[k] - v) * u) };
function oldColorAt(S, roots, x, y) {
  if (S.pl.mode === 'dom') { const f = F(S.poly.K, S.poly.KJ, x, y); return oldPcol(S, Math.atan2(f[1], f[0]) / TAU) }
  let px = x, py = y; for (let i = 0; i < 30; i++) { const p = newtonStep(S.poly.K, S.poly.KJ, px, py); if (!p) break; px = p[0]; py = p[1]; if (modF(S.poly.K, S.poly.KJ, px, py) < 1e-7) break }
  return roots.length ? oldBcols(S, roots)[nearestRoot(roots, px, py)] : [.2, .2, .25];
}

const s3 = Math.sqrt(3) / 2;
const CASES = [
  {K: [-1, 0, 0, 1, 0, 0, 0, 0, 0], KJ: Array(9).fill(0), roots: [[1, 0], [-.5, s3], [-.5, -s3]]},
  {K: [-1, 0, 1, 0, 0, 0, 0, 0, 0], KJ: [0, 0, 0, 0, 0, 0, 0, 0, 0], roots: [[1, 0], [-1, 0]]},
  {K: [0, 1, 0, 0, 0, 0, 0, 0, 0], KJ: [1, 0, 1, 0, 0, 0, 0, 0, 0], roots: [[0, -1], [0, 1]]},    // radici fornite a mano: conta solo la parità
  {K: [1, 0, 0, 0, 0, 0, 0, 0, 0], KJ: Array(9).fill(0), roots: []}                                  // costante: nessuna radice, passo di Newton nullo
];
const grid = []; for (let x = -2; x <= 2.001; x += .37) for (let y = -2; y <= 2.001; y += .41) grid.push([x, y]);

test('colorAt: identico alla versione del legacy su 6 palette di fase × 2 modalità × 3 palette dei bacini × 4 polinomi', () => {
  let n = 0;
  for (const c of CASES) for (const mode of ['dom', 'new']) for (const pph of Object.keys(PH)) for (const pbs of ['oi', 'iso', 'att']) {
    const S = {poly: {K: c.K, KJ: c.KJ}, pl: {mode, pbs}, s3: {pph}}, P = {K: c.K, KJ: c.KJ, roots: c.roots, mode, pph, pbs};
    if (mode === 'dom' && pbs !== 'oi') continue;      // in «dom» pbs non conta
    for (const [x, y] of grid) { assert.deepEqual(colorAt(P, x, y), oldColorAt(S, c.roots, x, y), `${mode} ${pph} ${pbs} ${x},${y}`); n++ }
  }
  assert.ok(n > 3000);
});

test('pcol: identico a prima, ciclico (t e t+1 danno lo stesso colore) e dentro [0,1]', () => {
  for (const pph of Object.keys(PH)) for (let t = -1.3; t < 2.4; t += .0173) {
    const c = pcol(pph, t); assert.deepEqual(c, oldPcol({s3: {pph}}, t));
    assert.ok(c.every(v => v >= -1e-9 && v <= 1 + 1e-9));
  }
  for (const pph of Object.keys(PH)) for (const t of [0, .25, .5, .8]) for (let k = 0; k < 3; k++) assert.ok(Math.abs(pcol(pph, t)[k] - pcol(pph, t + 1)[k]) < 1e-9);
});

test('bcols: otto colori; «oi» = palette Okabe-Ito; con 0 radici si comporta come con 1; identico a prima', () => {
  for (const pbs of ['oi', 'iso', 'att']) for (const n of [0, 1, 2, 3, 5, 8]) {
    const c = bcols(pbs, n); assert.equal(c.length, 8); assert.deepEqual(c, oldBcols({pl: {pbs}}, Array(n).fill([0, 0])));
  }
  assert.deepEqual(bcols('oi', 3), OI);
  assert.deepEqual(bcols('iso', 0), bcols('iso', 1));
});

test('colorAt: Newton senza radici = grigio-blu; con radici = colore del bacino della radice a cui converge', () => {
  const c = CASES[0], P = {K: c.K, KJ: c.KJ, roots: c.roots, mode: 'new', pph: 'att', pbs: 'oi'};
  assert.deepEqual(colorAt({...P, roots: []}, 1.1, .1), [.2, .2, .25]);
  assert.deepEqual(colorAt(P, 1.1, .1), OI[0]);
  assert.deepEqual(colorAt(P, -.9, .8), OI[1]);
  assert.deepEqual(colorAt(P, -.9, -.8), OI[2]);
});

test('PALTIP è una stringa di legenda; il modulo è puro (nessuno stato, nessun DOM)', () => {
  assert.equal(typeof PALTIP, 'string'); assert.ok(PALTIP.startsWith('Angolo → colore'));
  const s = readFileSync(new URL('../../src/shared/basin-color.js', import.meta.url), 'utf8');
  assert.equal(/core\/(state|kernel)\.js|document\.|window\.|getElementById/.test(s), false);
});
