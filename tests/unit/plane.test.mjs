/**
 * tests/unit/plane.test.mjs — test di views/plane/plane.js (servizio plane, overlay, ordine di disegno, ponte transitorio) senza DOM reale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/plane.test.mjs
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const calls = [];
const ctx2d = new Proxy({}, {
  get: (t, p) => p in t ? t[p] : p === 'measureText' ? () => ({width: 10}) : (...a) => { calls.push([p, a]); },
  set: (t, p, v) => { t[p] = v; return true; }
});
const rect = {left: 100, top: 50, width: 400, height: 300};
const mkCanvas = (gl2d) => ({width: 800, height: 600, getBoundingClientRect: () => rect, getContext: t => t === '2d' ? gl2d : null});
const mkBtn = () => { const b = {h: {}, addEventListener(t, f) { b.h[t] = f }}; return b };
const els = {wp: {}, plan: mkCanvas(ctx2d), planGL: mkCanvas(null), probe: Object.assign(mkBtn(), {innerHTML: ''}), st: mkBtn(), rs: mkBtn(), d1: mkBtn(),
  bn: {checked: false, dispatchEvent: () => {}}};
globalThis.Event = class { constructor(t) { this.type = t } };
globalThis.document = {getElementById: id => els[id] ?? null};

const {mountView, use} = await import('../../src/core/kernel.js');
const {state, setPoly} = await import('../../src/core/state.js');
const {legacyBridge} = await import('../../src/views/plane/plane.js');

const order = [], seen = {surf: 0, render: 0, sync: 0};
const host = {
  css: v => '#123456', itEff: () => 10, bcols: () => [[1, 0, 0]],
  drawSurf: () => { seen.surf++ }, renderPlan: () => { seen.render++ }, syncPl: () => { seen.sync++ },
  pre: () => order.push('pre'), section: (c, p, X, Y, u) => order.push(['section', c === ctx2d, p === els.plan, typeof X, u])
};
setPoly({K: [-1, 1, 0, 0, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {source: 'test'});
Object.assign(state.pl, {vcx: 0, vcy: 0, vs: 2, mode: 'dom', probe: [0, 0]});
Object.assign(state.s3, {polar: false, half: false, cont: false, pph: null});
mountView('plane', els.wp, {state, host});
legacyBridge.setDpr(1);
const plane = use('plane');

test('toComplex/fromComplex: centro del canvas = (vcx,vcy) e sono l’una l’inversa dell’altra', () => {
  const c = plane.toComplex(rect.left + rect.width / 2, rect.top + rect.height / 2);
  assert.ok(Math.abs(c[0]) < 1e-12 && Math.abs(c[1]) < 1e-12);
  const [x, y] = plane.fromComplex(0.7, -0.3), back = plane.toComplex(x, y);
  assert.ok(Math.abs(back[0] - 0.7) < 1e-12 && Math.abs(back[1] + 0.3) < 1e-12);
  assert.equal(plane.unitPx(), Math.min(rect.width, rect.height) / (2 * state.pl.vs));
});

test('addOverlay: rifiuta non-funzioni, rispetta l’ordine di registrazione e restituisce il rimuovi', () => {
  assert.throws(() => plane.addOverlay(null), TypeError);
  const log = [], r1 = plane.addOverlay(() => log.push(1)), r2 = plane.addOverlay(() => log.push(2));
  legacyBridge.drawPlan();
  assert.deepEqual(log, [1, 2]);
  r1(); log.length = 0; legacyBridge.drawPlan();
  assert.deepEqual(log, [2]);
  r2(); r2(); log.length = 0; legacyBridge.drawPlan();
  assert.deepEqual(log, []);
});

test('drawPlan: pre() per primo, sezione con (ctx, canvas, X, Y, u), poi gli overlay con (ctx, {w,h,u,pp,X,Y})', () => {
  order.length = 0; calls.length = 0;
  let arg = null;
  const rm = plane.addOverlay((c, h) => { order.push('overlay'); arg = [c, h]; });
  legacyBridge.drawPlan();
  rm();
  assert.equal(order[0], 'pre');
  assert.deepEqual(order[1], ['section', true, true, 'function', 1]);
  assert.equal(order[2], 'overlay');
  assert.equal(arg[0], ctx2d);
  const h = arg[1];
  assert.equal(h.w, 800); assert.equal(h.h, 600); assert.equal(h.u, 1);
  assert.equal(h.pp, 600 / (2 * state.pl.vs));
  assert.equal(h.X(0), 400); assert.equal(h.Y(0), 300);
  const arc = calls.filter(c => c[0] === 'arc' && c[1][2] === 7);    // marcatore radice (raggio 7·u): z = 1
  assert.equal(arc.length, 1);
  assert.ok(Math.abs(arc[0][1][0] - h.X(1)) < 1e-6 && Math.abs(arc[0][1][1] - h.Y(0)) < 1e-6);
});

test('ponte: senza WebGL2 initGL imposta l’errore, glDraw è un no-op e lo stato GL è coerente', () => {
  assert.equal(legacyBridge.hasGL(), false);
  legacyBridge.initGL();
  assert.equal(legacyBridge.hasGL(), false);
  assert.match(legacyBridge.glErr(), /WebGL2/);
  assert.doesNotThrow(() => legacyBridge.glDraw());
});

test('legacy.js non contiene monkey-patch di drawPlan né overlay propri (dal T4.2 stanno in tools/root-tools.js)', () => {
  const s = readFileSync(new URL('../../src/legacy.js', import.meta.url), 'utf8');
  assert.equal(/drawPlan\s*=\s*function/.test(s), false);
  assert.equal((s.match(/use\('plane'\)\.addOverlay\(/g) || []).length, 0);
  const t = readFileSync(new URL('../../src/tools/root-tools.js', import.meta.url), 'utf8');
  assert.ok(/addOverlay\(/.test(t), 'root-tools.js deve usare plane.addOverlay');
});

test('sonda: in modalità dominio #probe invita ad attivare i bacini e il cammino non cambia', () => {
  state.pl.mode = 'dom'; legacyBridge.calc();
  assert.match(els.probe.innerHTML, /id="nwon"/);
  assert.deepEqual(legacyBridge.getPath(), []);
});

test('sonda: in modalità Newton calcola cammino e testo (z − 1 da 0 converge verso la radice 0 in 1 passo)', () => {
  state.pl.mode = 'new'; state.pl.probe = [0, 0]; legacyBridge.calc();
  assert.deepEqual(legacyBridge.getPath(), [[0, 0], [1, 0]]);
  assert.match(els.probe.innerHTML, /converge verso z<sub>0<\/sub> in 1 passi/);
});

test('sonda: «st» porta il punto al passo successivo, «rs» a START, entrambi ridisegnano la superficie', () => {
  state.pl.probe = [0, 0]; state.pl.START = [0.25, 0.5]; legacyBridge.calc(); seen.surf = 0;
  els.st.h.click(); assert.deepEqual(state.pl.probe, [1, 0]); assert.equal(seen.surf, 1);
  els.rs.h.click(); assert.deepEqual(state.pl.probe, [0.25, 0.5]); assert.equal(seen.surf, 2);
});

test('sonda: setDot/isDot', () => {
  assert.equal(legacyBridge.isDot(), false);
  legacyBridge.setDot(true); assert.equal(legacyBridge.isDot(), true);
  legacyBridge.setDot(false);
});

test('tween: dive porta la scala a v1 e il centro su x + (x0 − x)·v1/v0, tweenStep ridisegna il piano, stopTween lo ferma', () => {
  Object.assign(state.pl, {vcx: 0, vcy: 0, vs: 2}); seen.render = 0;
  legacyBridge.dive(1, 1, 0.5, 100);
  legacyBridge.tweenStep(0); legacyBridge.tweenStep(50);
  assert.ok(state.pl.vs < 2 && state.pl.vs > 0.5);
  legacyBridge.tweenStep(100);
  assert.ok(Math.abs(state.pl.vs - 0.5) < 1e-12);
  assert.ok(Math.abs(state.pl.vcx - 0.75) < 1e-12 && Math.abs(state.pl.vcy - 0.75) < 1e-12);   // centro = x + (x0 − x)·v1/v0
  const n = seen.render; legacyBridge.tweenStep(200); assert.equal(seen.render, n);
  legacyBridge.dive(0, 0, 1, 100); legacyBridge.tweenStep(0); legacyBridge.stopTween();
  const vs = state.pl.vs; legacyBridge.tweenStep(500); assert.equal(state.pl.vs, vs);
});
