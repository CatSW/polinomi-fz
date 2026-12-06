/**
 * tests/unit/plane-controls.test.mjs — controlli della modalità Newton in views/plane/plane.js (bn, it, pb, c) con DOM finto, e assenza dei loro handler nel legacy (T5.1c3).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/plane-controls.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const mkEl = () => { const e = {h: {}, value: '', max: '', textContent: '', checked: false, disabled: false, hidden: false, style: {},
  classList: {s: new Set(), add(c) { this.s.add(c) }, remove(c) { this.s.delete(c) }, contains(c) { return this.s.has(c) }},
  addEventListener(t, f) { e.h[t] = f }, setAttribute() {}, dispatchEvent() {}, click() {}, getContext: () => ({}),
  getBoundingClientRect: () => ({left: 0, top: 0, width: 100, height: 100})}; return e };
const els = new Proxy({}, {get: (t, k) => typeof k === 'string' ? (t[k] ??= mkEl()) : undefined});
globalThis.document = {getElementById: id => els[id], querySelectorAll: () => [], activeElement: null};
globalThis.Event = class { constructor(t) { this.type = t } };

const {mountView} = await import('../../src/core/kernel.js');
const {state} = await import('../../src/core/state.js');
await import('../../src/views/plane/plane.js');
const log = [];
const host = {css: () => '#777', itEff: () => 10, bcols: () => [], pre() {}, section() {}, vistaIntera() {}, chip() {}, markTouch() {},
  drawSurf: () => log.push('drawSurf'), renderPlan: () => log.push('renderPlan'), syncPl: () => log.push('syncPl'),
  build: () => log.push('build'), full: () => log.push('full'), rebuild: () => log.push('rebuild')};
mountView('plane', els.wp, {state, host});

test('bn: imposta la modalità, abilita i controlli Newton, disabilita pp e c, poi rebuild', () => {
  for (const id of ['it', 'pb', 'd1', 'st', 'rs']) els[id].disabled = true;
  els.pp.disabled = false; els.c.disabled = false;
  log.length = 0; els.bn.onchange({target: {checked: true}});
  assert.equal(state.pl.mode, 'new');
  for (const id of ['it', 'pb', 'd1', 'st', 'rs']) assert.equal(els[id].disabled, false, id);
  assert.equal(els.pp.disabled, true); assert.equal(els.c.disabled, true); assert.deepEqual(log, ['rebuild']);
  log.length = 0; els.bn.onchange({target: {checked: false}});
  assert.equal(state.pl.mode, 'dom');
  for (const id of ['it', 'pb', 'd1', 'st', 'rs']) assert.equal(els[id].disabled, true, id);
  assert.equal(els.pp.disabled, false); assert.equal(els.c.disabled, false); assert.deepEqual(log, ['rebuild']);
});

test('pb: palette dei bacini, poi build e full', () => {
  log.length = 0; els.pb.onchange({target: {value: 'iso'}});
  assert.equal(state.pl.pbs, 'iso'); assert.deepEqual(log, ['build', 'full']);
});

test('c: bande di |f| in s3.cont, poi renderPlan', () => {
  log.length = 0; els.c.onchange({target: {checked: true}});
  assert.equal(state.s3.cont, true); assert.deepEqual(log, ['renderPlan']);
  els.c.onchange({target: {checked: false}}); assert.equal(state.s3.cont, false);
});

test('it: iterazioni, etichetta itv, poi renderPlan', () => {
  log.length = 0; els.it.oninput({target: {value: '30'}});
  assert.equal(state.pl.IT, 30); assert.equal(els.itv.textContent, 30); assert.deepEqual(log, ['renderPlan']);
});

test('legacy.js non assegna più handler a bn/pb/c/it; capt resta agganciata a bn dopo il mount del piano', () => {
  const s = readFileSync(new URL('../../src/legacy.js', import.meta.url), 'utf8');
  assert.equal(/\$\('(bn|pb|c)'\)\.onchange=/.test(s), false);
  assert.equal(/\$\('it'\)\.oninput=/.test(s), false);
  const iMount = s.indexOf("mountView('plane'"), iCapt = s.indexOf("$('bn').addEventListener('change',capt)");
  assert.ok(iMount >= 0 && iCapt > iMount, 'ordine dei listener di bn: handler del piano prima di capt');
  assert.match(s, /host:\{build:\(\)=>build\(\),full:\(\)=>full\(\),rebuild:\(\)=>rebuild\(\)/);
});
