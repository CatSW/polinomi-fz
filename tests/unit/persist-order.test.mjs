/**
 * tests/unit/persist-order.test.mjs — ordine di applicazione e composizione della vista (T4.5).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Verifica, con fette finte, che persist applichi le fasi nell'ordine di applyView della 2.9 e ricomponga la vista nell'ordine delle chiavi del formato.
 * Le due liste attese sono scritte qui in chiaro (dal sorgente 2.9), NON importate da persist.js: se qualcuno riordina VIEW_SEQ/VIEW_KEYS il test fallisce.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {resetKernel, registerPersist, bus, use} from '../../src/core/kernel.js';
import {initPersist, composeView} from '../../src/persist/persist.js';

const ORDINE_2_9 = ['view.s3:centro', 'view.pl:newton-off', 'view.s3:range', 'view.s3:dominio', 'view.s3:barra', 'view.ui:layout',
  'view.s3:altezza', 'view.pl:newton', 'view.s3:grafica', 'view.sec:visibile', 'view.s3:quota', 'view.pl:piano', 'view.sec:vista',
  'view.pl:sonda', 'view.sec:sezione'];
const CHIAVI_2_9 = ['R', 'level', 'height', 'offset', 'domain', 'halfPlane', 'aboveLevel', 'phasePalette', 'bands', 'logHeight', 'realCurves3D',
  'autoRotate', 'animate', 'layout', 'newton', 'sectionVisible', 'graphics', 'camera', 'center3D', 'plan', 'probe', 'section', 'sectionView'];
const PARTI = {
  'view.s3': ['R', 'level', 'height', 'offset', 'domain', 'halfPlane', 'aboveLevel', 'phasePalette', 'bands', 'logHeight', 'realCurves3D', 'autoRotate', 'animate', 'graphics', 'camera', 'center3D'],
  'view.pl': ['newton', 'plan', 'probe'],
  'view.sec': ['sectionVisible', 'section', 'sectionView'],
  'view.ui': ['layout'],
};
const H = {draft: () => null, draftCfg: () => null, edStatus() {}, textFallback() {}, isZeroF: () => false, autoView() {}};

function setup(parti = PARTI) {
  resetKernel();
  const calls = [], opts = [];
  for (const [key, chiavi] of Object.entries(parti)) {
    registerPersist(key, {version: 2,
      get: () => Object.fromEntries(chiavi.map(k => [k, k])),
      set: (o, op) => { calls.push(key + ':' + op.phase); opts.push(op); }});
  }
  registerPersist('f', {version: 2, get: () => ({formula: 'z', coeffs: [[0, 0], [1, 0]]}), set() {}});
  initPersist(H);
  return {calls, opts};
}

test('applyView: fasi nell\'ordine di applyView della 2.9', () => {
  const {calls} = setup();
  use('persist').applyView({}, true);
  assert.deepEqual(calls, ORDINE_2_9);
});

test('applyView: partial/rebuild passati a ogni fase; view:applied dopo l\'ultima fase', () => {
  const {calls, opts} = setup();
  const ev = [];
  bus.on('view:applied', p => ev.push([calls.length, p]));
  use('persist').applyView({}, true);
  assert.ok(opts.every(o => o.partial === true && o.rebuild === true));
  use('persist').applyView({}, false);
  assert.ok(opts.slice(ORDINE_2_9.length).every(o => o.rebuild === false));
  assert.deepEqual(ev, [[ORDINE_2_9.length, {rebuild: true}], [2 * ORDINE_2_9.length, {rebuild: false}]]);
});

test('viewState: chiavi nell\'ordine del formato 2.9, qualunque sia la fetta che le fornisce', () => {
  setup();
  assert.deepEqual(Object.keys(use('persist').viewState()), CHIAVI_2_9);
});

test('exportConfig: ordine app, version, f, view', () => {
  setup();
  const o = JSON.parse(use('persist').exportConfig());
  assert.deepEqual(Object.keys(o), ['app', 'version', 'f', 'view']);
  assert.deepEqual(Object.keys(o.view), CHIAVI_2_9);
});

test('viewState: chiave mancante, non prevista o doppia = errore', () => {
  setup({...PARTI, 'view.ui': []});
  assert.throws(() => use('persist').viewState(), /mancante.*layout/);
  setup({...PARTI, 'view.ui': ['layout', 'zzz']});
  assert.throws(() => use('persist').viewState(), /non prevista.*zzz/);
  setup({...PARTI, 'view.ui': ['layout', 'R']});
  assert.throws(() => use('persist').viewState(), /più fette.*R/);
});

test('composeView: riordina e rifiuta chiavi estranee', () => {
  const rev = Object.fromEntries([...CHIAVI_2_9].reverse().map(k => [k, 1]));
  assert.deepEqual(Object.keys(composeView(rev)), CHIAVI_2_9);
  assert.throws(() => composeView({...rev, extra: 1}), /non prevista/);
});

test('applyView: un errore di una fase interrompe l\'applicazione e non emette view:applied', () => {
  resetKernel();
  const seen = [];
  for (const [key, chiavi] of Object.entries(PARTI))
    registerPersist(key, {version: 2, get: () => Object.fromEntries(chiavi.map(k => [k, k])),
      set: (o, op) => { seen.push(key + ':' + op.phase); if (key === 'view.pl' && op.phase === 'newton') throw new Error('boom'); }});
  registerPersist('f', {version: 2, get: () => ({}), set() {}});
  initPersist(H);
  let emesso = false;
  bus.on('view:applied', () => { emesso = true; });
  assert.throws(() => use('persist').applyView({}, false), /boom/);
  assert.equal(emesso, false);
  assert.deepEqual(seen, ORDINE_2_9.slice(0, ORDINE_2_9.indexOf('view.pl:newton') + 1));
});
