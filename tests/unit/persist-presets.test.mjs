/**
 * tests/unit/persist-presets.test.mjs — data/presets.json e schema allineati alla fonte attuale (editor.js).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Finché l'editor non legge il JSON (debito annotato in T4.3), questo test impedisce la deriva delle due copie.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('presets.json coincide con PRE/TIP di editor.js', () => {
  const src = rd('../../src/editor/editor.js');
  const tip = /^const TIP=(\[.*\]);$/m.exec(src), pre = /^const PRE=(\[.*\]);$/m.exec(src);
  assert.ok(tip && pre, 'PRE/TIP non trovati in editor.js: aggiornare il test se sono stati spostati');
  const {TIP, PRE} = new Function(`const TIP=${tip[1]};const PRE=${pre[1]};return {TIP,PRE}`)();
  const j = JSON.parse(rd('../../data/presets.json'));
  assert.equal(j.presets.length, PRE.length);
  j.presets.forEach((p, i) => {
    assert.equal(p.label, PRE[i][0]); assert.equal(p.tip, TIP[i]);
    assert.deepEqual(p.coeffs, PRE[i][1]); assert.deepEqual(p.aux, [PRE[i][2], PRE[i][3]]);
    assert.deepEqual(p.roots.map(q => [q.a, q.m]), PRE[i][4]);
  });
});

test('view-config.schema.json è JSON valido e dichiara le sezioni f e view', () => {
  const s = JSON.parse(rd('../../data/view-config.schema.json'));
  assert.equal(s.properties.app.const, 'polinomi-fz');
  assert.ok(s.properties.f && s.properties.view && s.properties.view.properties.section);
});
