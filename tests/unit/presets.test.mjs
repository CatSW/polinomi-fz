/**
 * tests/unit/presets.test.mjs — data/presets.js (sorgente unica dei preset): parità con la baseline 2.9 (senza i campi R2 e L2, mai letti) e coerenza interna.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * La baseline 2.9 è immutabile: se PRE/TIP cambiano di proposito, questo test va aggiornato insieme al Changelog.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRE, TIP} from '../../src/data/presets.js';

const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('PRE/TIP identici a quelli della baseline 2.9 (PRE senza i campi R2 e L2)', () => {
  const src = rd('../baseline/Esploratore_di_Polinomi-2.9.html');
  const tip = /^const TIP=(\[.*\]);\s*$/m.exec(src), pre = /^const PRE=(\[.*\]);\s*$/m.exec(src);
  assert.ok(tip && pre, 'PRE/TIP non trovati nella baseline 2.9');
  const base = new Function(`const TIP=${tip[1]};const PRE=${pre[1]};return {TIP,PRE}`)();
  assert.deepEqual(TIP, base.TIP);
  assert.deepEqual(PRE, base.PRE.map(([label, v, , , rt]) => [label, v, rt]));
});

test('struttura: quattro preset con etichetta, suggerimento, cinque coefficienti e radici', () => {
  assert.equal(PRE.length, 4); assert.equal(TIP.length, PRE.length);
  PRE.forEach(([label, v, rt, ...extra], i) => {
    assert.equal(extra.length, 0, label);
    assert.equal(typeof label, 'string'); assert.equal(typeof TIP[i], 'string'); assert.ok(TIP[i].length > 0);
    assert.equal(v.length, 5); assert.ok(v.every(Number.isFinite));
    assert.ok(rt.every(([a, m]) => a.length === 2 && a.every(Number.isFinite) && Number.isInteger(m) && m >= 1));
  });
});

test('coerenza: ogni radice annulla il polinomio e la somma delle molteplicità è il grado', () => {
  PRE.forEach(([label, v, rt]) => {                 // v = [c4, c3, c2, c1, c0]
    const deg = 4 - v.findIndex(c => c !== 0);
    assert.equal(rt.reduce((s, [, m]) => s + m, 0), deg, label);
    for (const [[re, im]] of rt) {
      let pr = 0, pi = 0;
      for (const c of v) { const nr = pr * re - pi * im + c; pi = pr * im + pi * re; pr = nr; }   // Horner complesso
      assert.ok(Math.hypot(pr, pi) < 1e-9, `${label}: p(${re}${im >= 0 ? '+' : ''}${im}i) = ${pr}${pi >= 0 ? '+' : ''}${pi}i`);
    }
  });
});

test('view-config.schema.json è JSON valido e dichiara le sezioni f e view', () => {
  const s = JSON.parse(rd('../../data/view-config.schema.json'));
  assert.equal(s.properties.app.const, 'polinomi-fz');
  assert.ok(s.properties.f && s.properties.view && s.properties.view.properties.section);
});
