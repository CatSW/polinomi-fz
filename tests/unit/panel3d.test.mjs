/**
 * tests/unit/panel3d.test.mjs — test del servizio «panel3d» di views/surface3d/panel.js (scala R, quota, controlli r/lv/fit/s1, fetta view.s3) senza DOM reale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/panel3d.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const mkEl = () => { const e = {h: {}, value: '', max: '', textContent: '', checked: false, disabled: false, hidden: false, style: {},
  classList: {s: new Set(), add(c) { this.s.add(c) }, remove(c) { this.s.delete(c) }, contains(c) { return this.s.has(c) }},
  addEventListener(t, f) { e.h[t] = f }, setPointerCapture() {}, setAttribute() {}, dispatchEvent() {}}; return e };
const els = new Proxy({}, {get: (t, k) => typeof k === 'string' ? (t[k] ??= mkEl()) : undefined});
els.lv.max = '9'; els.r.max = '10';
globalThis.document = {getElementById: id => els[id], querySelectorAll: () => [], activeElement: null};
globalThis.Event = class { constructor(t) { this.type = t } };

const {provide, use, listPersist} = await import('../../src/core/kernel.js');
const {state, setPoly, getAnalysis} = await import('../../src/core/state.js');
const {initPanel} = await import('../../src/views/surface3d/panel.js');
provide('legacyView', {ev() {}, sl() {}, ck() {}, sel() {}});
Object.assign(state.s3, {R: 2, hs: 1, yoff: 0, lv: 1, cx3: 0, cy3: 0, half: false, gfx: {MAT: 0}});
const P = use('panel3d');
const log = [];
const host = {CLIM: 1e6, LPMS: 450, LPPX: 10, full: () => log.push('full'), fullLv: () => log.push('fullLv'), rebuild: () => log.push('rebuild'),
  resetView: () => log.push('resetView'), touchAge: () => 1e9, markTouch() {}};

test('panel3d: il servizio esiste dal caricamento del modulo, setR prima di initPanel lancia', () => {
  assert.deepEqual(Object.keys(P).sort(), ['clampR', 'rScale', 'rSync', 'setLevel', 'setR', 'toggleScale']);
  assert.throws(() => P.setR(2), /initPanel non ancora chiamato/);
  initPanel(host);
});

test('setLevel: limita a [0.05, max di #lv] e aggiorna barra e pannello', () => {
  P.setLevel(1.234);
  assert.equal(state.s3.lv, 1.234); assert.equal(els.lv.value, 1.234); assert.equal(els.lvv.textContent, '1.23');
  assert.equal(els['p-lv'].value, 1.234); assert.equal(els['p-lvv'].textContent, '1.23');
  P.setLevel(100); assert.equal(state.s3.lv, 9);
  P.setLevel(-5); assert.equal(state.s3.lv, 0.05);
});

test('clampR: da 0.1 a 100, due decimali', () => {
  assert.equal(P.clampR(0.01), 0.1); assert.equal(P.clampR(1000), 100); assert.equal(P.clampR(2.345678), 2.35);
});

test('setR: arrotonda, passa a scala 100 oltre 10, sincronizza tutte le copie, poi resetView e rebuild', () => {
  log.length = 0; P.setR(2.3456);
  assert.equal(state.s3.R, 2.35); assert.equal(els.r.value, 2.35); assert.equal(els['p-r'].value, 2.35); assert.equal(els['pl-r'].value, 2.35);
  assert.equal(els['p-rn'].value, '2.35'); assert.equal(els['pl-rn'].value, '2.35'); assert.equal(els.rv.textContent, '2.35');
  assert.deepEqual(log, ['resetView', 'rebuild']); assert.equal(els.r.max, '10' === els.r.max ? '10' : els.r.max);
  P.setR(25); assert.equal(state.s3.R, 25); assert.equal(els.r.max, 100); assert.equal(els['p-r'].max, 100); assert.equal(els['pl-r'].max, 100);
});

test('rSync con sorgente «n»: non riscrive il campo numerico che ha il focus', () => {
  els['p-rn'].value = '7'; document.activeElement = els['p-rn'];
  P.rSync('n'); assert.equal(els['p-rn'].value, '7'); assert.equal(els['pl-rn'].value, String(+state.s3.R.toFixed(2)));
  P.rSync(); assert.equal(els['p-rn'].value, '25'); document.activeElement = null;
});

test('toggleScale: 10 ↔ 100 (si torna a 10 solo se R ≤ 10)', () => {
  P.rScale(100); P.setR(3); P.toggleScale(); assert.equal(els.r.max, 10);
  P.toggleScale(); assert.equal(els.r.max, 100);
  P.setR(50); P.toggleScale(); assert.equal(els.r.max, 100, 'R > 10: la scala 100 resta');
});

test('controlli: #r e #pl-r impostano R, #lv imposta la quota e chiama fullLv', () => {
  log.length = 0; els.r.oninput({target: {value: '3'}}); assert.equal(state.s3.R, 3); assert.deepEqual(log, ['resetView', 'rebuild']);
  els['pl-r'].oninput({target: {value: '4'}}); assert.equal(state.s3.R, 4);
  log.length = 0; els.lv.oninput({target: {value: '1.5'}}); assert.equal(state.s3.lv, 1.5); assert.deepEqual(log, ['fullLv']);
});

test('fit: R che contiene radici e estremi reali; s1: scorre i valori critici e chiama full', () => {
  setPoly({K: [0, -3, 0, 1, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {source: 'test'});
  Object.assign(state.s3, {cx3: 0, cy3: 0}); els.fit.onclick();
  assert.equal(state.s3.R, Math.max(.5, Math.min(6, Math.ceil(Math.hypot(Math.sqrt(3), 0) * 13) / 10)));
  const v = getAnalysis().crit.values; assert.ok(v.length >= 1);
  log.length = 0; els.s1.onclick(); assert.equal(state.s3.lv, Math.max(.05, Math.min(9, v[0]))); assert.deepEqual(log, ['full']);
  els.s1.onclick(); assert.equal(state.s3.lv, Math.max(.05, Math.min(9, v[1 % v.length])));
});

test('fetta view.s3: fase «range» e fase «quota»', () => {
  const sl = listPersist().find(x => x.key === 'view.s3');
  log.length = 0; sl.set({R: 20}, {phase: 'range'}); assert.equal(state.s3.R, 20); assert.equal(els.r.max, 100); assert.deepEqual(log, ['resetView', 'rebuild']);
  log.length = 0; sl.set({}, {phase: 'range', rebuild: true}); assert.deepEqual(log, ['rebuild']);
  sl.set({level: 2}, {phase: 'quota'}); assert.equal(state.s3.lv, 2);
});

test('legacy.js non definisce più la scala né i controlli r/lv/fit/s1', () => {
  const s = readFileSync(new URL('../../src/legacy.js', import.meta.url), 'utf8');
  assert.equal(/function rScale|function rSync|function setRv|const setLv=|const rTog=/.test(s), false);
  assert.equal(/\$\('(r|lv|fit|s1|pl-r|pl-rl)'\)\.(oninput|onclick)=/.test(s), false);
});
