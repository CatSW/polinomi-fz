/**
 * tests/unit/overlay2d.test.mjs — test di views/surface3d/overlay2d.js (drawSurf2D fasi bg/fg, setGL3, caricamento del ripiego) con DOM e canvas finti, e assenza dei blocchi spostati nel legacy (T5.1d).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/overlay2d.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const mkCtx = log => new Proxy({}, {
  get: (t, p) => p in t ? t[p] : p === 'measureText' ? () => ({width: 10}) : (...a) => { log.push([p, a]) },
  set: (t, p, v) => { t[p] = v; return true }
});
const fgLog = [], bgLog = [], ctxFg = mkCtx(fgLog), ctxBg = mkCtx(bgLog);
const mkEl = (o = {}) => { const e = Object.assign({h: {}, value: '', max: '', textContent: '', checked: false, disabled: false, hidden: false, style: {}, width: 800, height: 600,
  classList: {s: new Set(), add(c) { this.s.add(c) }, remove(c) { this.s.delete(c) }, contains(c) { return this.s.has(c) }, toggle(c, on) { on ? this.s.add(c) : this.s.delete(c) }},
  addEventListener(t, f) { e.h[t] = f }, setAttribute() {}, getBoundingClientRect: () => ({left: 0, top: 0, width: 800, height: 600})}, o); return e };
const els = new Proxy({surf: mkEl({getContext: () => ctxFg}), surfBG: mkEl({getContext: () => ctxBg}), surfGL: mkEl({getContext: () => null})},
  {get: (t, k) => typeof k === 'string' ? (t[k] ??= mkEl()) : undefined});
globalThis.document = {getElementById: id => els[id], fullscreenElement: null};
globalThis.window = {innerWidth: 1280};
globalThis.Event = class { constructor(t) { this.type = t } };

const {mountView, provide} = await import('../../src/core/kernel.js');
const {state, setPoly, getAnalysis} = await import('../../src/core/state.js');
const {legacyBridge: S3} = await import('../../src/views/surface3d/surface3d.js');
const {initOverlay2d} = await import('../../src/views/surface3d/overlay2d.js');
const {colorAt} = await import('../../src/shared/basin-color.js');

setPoly({K: [-1, 0, 0, 1, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {history: false, source: 'test'});
Object.assign(state.s3, {R: 1.8, hs: 1, cont: true, lg: true, auto: false, anim: false, upm: 'gh', lv: 1, polar: true, half: false, showR: true, pph: 'att',
  yaw: -.7, pitch: .85, zoom: 1, cx3: 0, cy3: 0, yoff: 0});
Object.assign(state.s3.gfx, {SMO: false, LU: false, LD: false, SXU: false, SXD: false, MAT: 0, LMK: false});
Object.assign(state.pl, {mode: 'dom', IT: 20, probe: [.55, .85], START: [.55, .85], pbs: 'oi', vcx: 0, vcy: 0, vs: 1.8});
const pcx = () => ({K: state.poly.K, KJ: state.poly.KJ, roots: getAnalysis().roots, mode: state.pl.mode, pph: state.s3.pph, pbs: state.pl.pbs});
let surf2d = 0;
provide('section', {curve3D: () => ({tm: 2, pts: [{re: 1, im: 0, x: .5, y: 0, k: 0}, {re: -1, im: 0, x: .9, y: 0, k: 1}, {re: .5, im: 0, x: 1.2, y: 0, k: 2}]})});
mountView('surface3d', els.w3, {state, host: {drawSurf2D: () => { surf2d++ }, colorAt: (x, y) => colorAt(pcx(), x, y), setLv: () => {}, size: () => {}, setGL3: () => {}, probeUpdate: () => {}, dqOn: () => false, holdv: () => false}});
S3.setDpr(1); S3.build();

const calls = {pre: 0, draw3: [], sw: 0};
let dot = true;
const OV = initOverlay2d({pre: () => { calls.pre++ }, draw3: (...a) => { calls.draw3.push(a) }, getPath: () => [[.1, .2], [.3, .1], [.4, 0]], isDot: () => dot, css: v => '#444', dpr: () => 1, syncWire: () => { calls.sw++ }});
const names = log => log.map(c => c[0]);
const reset = () => { fgLog.length = 0; bgLog.length = 0; calls.pre = 0; calls.draw3.length = 0 };

test('drawSurf2D «bg»: pre(), contorno, assi Re/Im e scala |f| sul canvas di sfondo; il primo piano non si tocca', () => {
  reset(); OV.drawSurf2D('bg');
  assert.equal(calls.pre, 1); assert.equal(calls.draw3.length, 0); assert.equal(fgLog.length, 0);
  const txt = bgLog.filter(c => c[0] === 'fillText').map(c => c[1][0]);
  assert.ok(txt.includes('Re(z)') && txt.includes('Im(z)') && txt.includes('|f(z)|'), txt.join('|'));
  assert.ok(names(bgLog).includes('clearRect') && names(bgLog).includes('stroke'));
});

test('drawSurf2D «fg»: curve reali, freccia della quota, sonda, sezione (draw3 con ctx, ln, tx, zc, u) e una radice disegnata per ciascuna delle tre', () => {
  reset(); OV.drawSurf2D('fg');
  assert.equal(calls.pre, 1); assert.equal(bgLog.length, 0);
  assert.equal(calls.draw3.length, 1);
  const [c, ln, tx, zc, u] = calls.draw3[0];
  assert.equal(c, ctxFg); assert.equal(typeof ln, 'function'); assert.equal(typeof tx, 'function'); assert.equal(typeof zc, 'number'); assert.equal(u, 1);
  const roots = fgLog.filter(c => c[0] === 'arc' && c[1][2] === 5.5);
  assert.equal(roots.length, getAnalysis().roots.length); assert.equal(roots.length, 3);
  assert.ok(fgLog.some(c => c[0] === 'arc' && c[1][2] === 6), 'punto della sonda (raggio 6·u)');
  assert.ok(fgLog.some(c => c[0] === 'fillText' && c[1][0] === state.s3.lv.toFixed(2)), 'etichetta della quota');
});

test('drawSurf2D senza fase: disegna sul primo piano anche il fondo; in modalità Newton traccia il cammino; con isDot falso niente sonda in «dom»', () => {
  reset(); OV.drawSurf2D();
  assert.equal(calls.pre, 1); assert.equal(bgLog.length, 0); assert.equal(calls.draw3.length, 1);
  assert.ok(fgLog.some(c => c[0] === 'fillText' && c[1][0] === 'Re(z)'));
  reset(); state.pl.mode = 'new'; OV.drawSurf2D('fg');
  const lt = fgLog.filter(c => c[0] === 'lineTo').length;
  state.pl.mode = 'dom'; dot = false; reset(); OV.drawSurf2D('fg'); dot = true;
  assert.ok(lt > fgLog.filter(c => c[0] === 'lineTo').length, 'il cammino di Newton aggiunge segmenti');
  assert.equal(fgLog.some(c => c[0] === 'arc' && c[1][2] === 6), false);
});

test('drawSurf2D: centro spostato e metà piano non lanciano e mostrano «Centro …»', () => {
  Object.assign(state.s3, {cx3: .3, cy3: -.2}); reset(); OV.drawSurf2D('bg');
  assert.ok(bgLog.some(c => c[0] === 'fillText' && /^Centro /.test(c[1][0])));
  Object.assign(state.s3, {cx3: 0, cy3: 0, half: true}); S3.build(); reset();
  assert.doesNotThrow(() => { OV.drawSurf2D('bg'); OV.drawSurf2D('fg') });
  Object.assign(state.s3, {half: false}); S3.build();
});

test('setGL3: senza WebGL2 segna #w3, scrive la didascalia, disabilita i controlli di grafica e carica il ripiego (poi ridisegna e lo usa); con WebGL2 li riabilita e chiama syncWire', async () => {
  const ids = ['p-sm', 'p-mt', 'p-lu', 'p-ld', 'p-bu', 'p-bd', 'p-lu-i', 'p-ld-i', 'p-bu-i', 'p-bd-i', 'p-lm'];
  OV.setGL3(false, 'prova');
  assert.equal(els.w3.classList.contains('nogl3d'), true);
  assert.ok(els.cap3g.textContent.includes('Canvas 2D (prova)'));
  assert.ok(ids.every(id => els[id].disabled === true));
  assert.equal(calls.sw, 0);
  surf2d = 0; await new Promise(r => setTimeout(r, 200));
  assert.equal(surf2d, 1, 'a caricamento finito il ripiego ridisegna (S3.drawSurf → host.drawSurf2D)');
  reset(); OV.drawSurf2D();
  assert.ok(fgLog.some(c => c[0] === 'fill'), 'fillMesh del ripiego usato (drawSurf2D senza fase)');
  OV.setGL3(false, 'ancora'); await new Promise(r => setTimeout(r, 20)); assert.equal(surf2d, 1, 'ripiego già caricato: nessun secondo import');
  OV.setGL3(true);
  assert.equal(els.w3.classList.contains('nogl3d'), false); assert.equal(els.cap3g.textContent, '');
  assert.ok(ids.every(id => els[id].disabled === false)); assert.equal(calls.sw, 1);
});

const rd = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('legacy.js non definisce più disegno 2D sul 3D, setGL3/loadFB, colori e DQ; passa da overlay2d, basin-color e root-tools', () => {
  const s = rd('src/legacy.js');
  assert.equal(/function drawSurf2D|function refCirc|const setGL3=|function loadFB|function tfc|const mxA=/.test(s), false);
  assert.equal(/function pcol|const nearest=|function newton\(|const mod=|const PALTIP=/.test(s), false);
  assert.equal(/var DQ=|function ITeff|function itLabel|\bDQ\.on\b|dpr:\(\)=>dpr,DQ,/.test(s), false);
  assert.equal(/\bFB\b|\bfbP\b|let sg=/.test(s), false);
  assert.equal(/import \{initOverlay2d\} from '\.\/views\/surface3d\/overlay2d\.js'/.test(s), true);
  assert.equal(/from '\.\/shared\/basin-color\.js'/.test(s), true);
  assert.equal(/itEff:\(\)=>RT\.itEff\(\)/.test(s) && /dqOn:\(\)=>RT\.dqOn\(\)/.test(s) && /RT\.itLabel\(\)/.test(s), true);
  assert.equal(/bcols:\(\)=>bcols\(\)/.test(s), false);
});

test('root-tools possiede DQ (nessun H.DQ) e lo espone con dqOn/itEff/itLabel; plane importa bcols e non usa più H.bcols', () => {
  const r = rd('src/tools/root-tools.js'), p = rd('src/views/plane/plane.js');
  assert.equal(/\bH\.DQ\b/.test(r), false);
  assert.equal(/const DQ=\{on:false,scale:RDQ\.scale0,iter:RDQ\.iter,ms:0,ema:0,n:0\}/.test(r), true);
  assert.equal(/dqOn:\(\)=>DQ\.on,itEff,itLabel\}\}/.test(r), true);
  assert.equal(/\bH\.bcols\b/.test(p), false);
  assert.equal(/import \{bcols\} from '\.\.\/\.\.\/shared\/basin-color\.js'/.test(p), true);
});
