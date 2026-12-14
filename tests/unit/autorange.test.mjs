/**
 * autorange.test.mjs — R e quota |f| iniziali (T1.1, v3.1): funzioni pure di core/autorange.js su analisi reali di getAnalysis().
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Verifiche numeriche, non sul testo del sorgente: radici dentro R con margine, quota sopra tutti i valori critici (curva unica e chiusa)
 * e sotto il minimo di |f| sul bordo del dominio (curva contenuta).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const {setPoly, getAnalysis} = await import('../../src/core/state.js');
const {F: evalF} = await import('../../src/core/poly-math.js');
const {autoPad, autoR, critMax, autoLevel} = await import('../../src/core/autorange.js');

const mono = (n, c0 = -1) => { const K = Array(9).fill(0); K[0] = c0; K[n] = 1; return {K, KJ: Array(9).fill(0)}; };
/* monico dalle radici complesse [re, im]: moltiplica per (z - r) */
const fromRoots = rs => {
  let c = [[1, 0]];
  for (const [a, b] of rs) {
    const n = Array.from({length: c.length + 1}, () => [0, 0]);
    c.forEach(([x, y], k) => { n[k + 1][0] += x; n[k + 1][1] += y; n[k][0] -= x * a - y * b; n[k][1] -= x * b + y * a; });
    c = n;
  }
  const K = Array(9).fill(0), KJ = Array(9).fill(0);
  c.forEach(([x, y], k) => { K[k] = x; KJ[k] = y; });
  return {K, KJ};
};
/* minimo e massimo di |f| sulla circonferenza |z| = R (il massimo su tutto il disco è sul bordo) */
const ring = (p, R, n = 720) => {
  let lo = Infinity, hi = 0;
  for (let i = 0; i < n; i++) {
    const t = 2 * Math.PI * i / n, f = evalF(p.K, p.KJ, R * Math.cos(t), R * Math.sin(t)), a = Math.hypot(f[0], f[1]);
    lo = Math.min(lo, a); hi = Math.max(hi, a);
  }
  return {lo, hi};
};
const run = p => {
  setPoly(p, {source: 'test'});
  const an = getAnalysis(), R = autoR(an), {lo, hi} = ring(p, R), cv = critMax(an), lv = autoLevel(an, Math.max(.1, hi));
  const m = Math.max(0, ...an.roots.map(r => Math.hypot(r[0], r[1])), ...an.crit.realExtrema.map(e => Math.abs(e.x)));
  return {an, R, lo, hi, cv, lv, m};
};
const CASES = {
  'z^2-1': mono(2), 'z^3-1': mono(3), 'z^4-1': mono(4), 'z^5-1': mono(5), 'z^6-1': mono(6), 'z^8-1': mono(8),
  '(z-1)^2(z+1)': fromRoots([[1, 0], [1, 0], [-1, 0]]),
  'radici 1..5': fromRoots([[1, 0], [2, 0], [3, 0], [4, 0], [5, 0]]),
  'grado 6, scale miste': fromRoots([[.1, 0], [0, .1], [-.1, 0], [1, 0], [5, 0], [-5, 0]]),
  'grado 7': fromRoots([[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [.5, 0]]),
  'grado 8 asimmetrico': fromRoots([[3, 0], [-2, 0], [1, 2], [1, -2], [-1, 1], [-1, -1], [.5, 0], [0, 4]]),
};

test('autoPad: 2.0 al grado 2, cala di 0.12 per grado fino a 1.25, 1.6 sotto il grado 2', () => {
  assert.equal(autoPad(2), 2.0);
  assert.ok(Math.abs(autoPad(3) - 1.88) < 1e-12 && Math.abs(autoPad(8) - 1.28) < 1e-12);
  assert.equal(autoPad(20), 1.25);
  assert.equal(autoPad(1), 1.6); assert.equal(autoPad(0), 1.6);
});

for (const [name, p] of Object.entries(CASES)) {
  test(`autorange · ${name}: radici dentro R con margine, quota sopra i valori critici e curva contenuta nel dominio`, () => {
    const {R, lo, cv, lv, m} = run(p);
    assert.ok(R >= .5 && R <= 10, 'R in [0.5, 10]');
    assert.ok(R >= m * 1.25, `margine: R ${R} < 1.25 · ${m}`);
    assert.ok(cv > 0, 'ci sono valori critici non nulli');
    assert.ok(lv >= cv * 1.05, `quota ${lv} non sopra i valori critici (${cv}): curva non unica`);
    assert.ok(lv < lo, `curva non contenuta: quota ${lv} ≥ minimo di |f| sul bordo (${lo})`);
  });
}

test('autorange · z^2-1 e z^3-1: valori attesi (quota = 1.5 e 1.35 volte il valore critico) e margine maggiore per il grado minore', () => {
  const a = run(CASES['z^2-1']), b = run(CASES['z^3-1']), c = run(CASES['z^8-1']);
  assert.ok(Math.abs(a.lv / a.cv - 1.5) < 1e-6 && a.R >= 2 && a.R <= 2.11, `z^2-1: R ${a.R}, quota ${a.lv}`);
  assert.ok(Math.abs(b.lv / b.cv - 1.35) < 1e-6 && b.R >= 1.88 && b.R <= 2, `z^3-1: R ${b.R}, quota ${b.lv}`);
  assert.ok(a.R / a.m > b.R / b.m && b.R / b.m > c.R / c.m, 'il margine cala con il grado');
});

test('autoLevel: senza punti critici, tetto al 65% del massimo con punti critici, valori limite', () => {
  setPoly(mono(1), {source: 'test'});
  const an1 = getAnalysis();
  assert.equal(critMax(an1), 0);
  assert.ok(Math.abs(autoLevel(an1, 10) - 3.5) < 1e-12, 'min(0.45·mm, max(0.5, 0.35·mm))');
  assert.ok(Math.abs(autoLevel(an1, .1) - .045) < 1e-12);
  setPoly(mono(2), {source: 'test'});
  assert.ok(Math.abs(autoLevel(getAnalysis(), 1) - .65) < 1e-12, 'tetto 0.65·mm');
});

test('autoR: costante → 1.6; senza radici né estremi non esce mai da [0.5, 10]', () => {
  setPoly({K: [3, 0, 0, 0, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {source: 'test'});
  assert.equal(autoR(getAnalysis()), 1.6);
  setPoly(fromRoots([[30, 0], [-40, 0]]), {source: 'test'});
  assert.equal(autoR(getAnalysis()), 10);
});
