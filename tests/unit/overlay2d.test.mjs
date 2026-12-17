/**
 * tests/unit/overlay2d.test.mjs — test di views/surface3d/overlay2d.js (drawSurf2D fasi bg/fg, setGL3, caricamento del ripiego, Re f / Im f cumulabili e fascio di sezioni parallele, T1.2) con DOM e canvas finti, e assenza dei blocchi spostati nel legacy (T5.1d).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/overlay2d.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const mkCtx = log => new Proxy({}, {
  get: (t, p) => p in t ? t[p] : p === 'measureText' ? () => ({width: 10}) : (...a) => { log.push([p, a]) },
  set: (t, p, v) => { t[p] = v; log.push(['=' + p, [v]]); return true }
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
const {legacyBridge: S3, beamN, beamStep, beamChord} = await import('../../src/views/surface3d/surface3d.js');
const {rasterDepth, fadeColor, fadeWidth, depthFade, DEPTH_BINS} = await import('../../src/views/surface3d/overlay2d.js');
const {initOverlay2d} = await import('../../src/views/surface3d/overlay2d.js');
const {colorAt} = await import('../../src/shared/basin-color.js');

setPoly({K: [-1, 0, 0, 1, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {history: false, source: 'test'});
Object.assign(state.s3, {R: 1.8, hs: 1, cont: true, lg: true, auto: false, anim: false, upm: 'gh', lv: 1, polar: true, half: false, showR: true, pph: 'att',
  yaw: -.7, pitch: .85, zoom: 1, cx3: 0, cy3: 0, yoff: 0});
Object.assign(state.s3.gfx, {SMO: false, LU: false, LD: false, SXU: false, SXD: false, MAT: 0, LMK: false});
Object.assign(state.pl, {mode: 'dom', IT: 20, probe: [.55, .85], START: [.55, .85], pbs: 'oi', vcx: 0, vcy: 0, vs: 1.8});
const pcx = () => ({K: state.poly.K, KJ: state.poly.KJ, roots: getAnalysis().roots, mode: state.pl.mode, pph: state.s3.pph, pbs: state.pl.pbs});
let surf2d = 0;
let PLANE = {u: [1, 0], d: 0, thetaDeg: 0};
provide('section', {curve3D: () => ({tm: 2, pts: [{re: 1, im: 0, x: .5, y: 0, k: 0}, {re: -1, im: 0, x: .9, y: 0, k: 1}, {re: .5, im: 0, x: 1.2, y: 0, k: 2}]}), plane: () => PLANE});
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

/* ---- T1.2: Re f / Im f cumulabili, fascio di sezioni parallele, depth test ---- */
const strokes = log => { let st, w; const out = []; for (const [n, a] of log) { if (n === '=strokeStyle') st = a[0]; else if (n === '=lineWidth') w = a[0]; else if (n === 'stroke') out.push({st, w}); } return out };
const cnt = (log, st, w) => strokes(log).filter(x => x.st === st && x.w === w).length;
/* v3.3: le curve del fascio sono tracciate a fasce di profondità con stile sfumato. Una curva = quanto sta tra un setLineDash non vuoto e il setLineDash([]) successivo; si riconosce dalla famiglia di stile (colore e spessore di una qualunque fascia) */
const groups = log => { let st, w, cur = null; const out = []; for (const [n, a] of log) { if (n === '=strokeStyle') st = a[0]; else if (n === '=lineWidth') w = a[0]; else if (n === 'setLineDash') { if (!cur && a[0].length) cur = {strokes: []}; else if (cur && !a[0].length) { out.push(cur); cur = null } } else if (n === 'stroke' && cur) cur.strokes.push({st, w}) } return out };
const inFam = (s, c, w) => { for (let b = 0; b < DEPTH_BINS; b++) { const k = depthFade(b); if (s.st === fadeColor(c, k) && s.w === fadeWidth(w, k)) return true } return false };
const cntC = (log, c, w) => groups(log).filter(g => g.strokes.length && g.strokes.every(s => inFam(s, c, w))).length;
const drawFg = () => { reset(); OV.drawSurf2D('fg'); return fgLog.slice() };
const CR = '#d62728', CG = '#2ca02c', CB = '#2f6fd6', BR = '#8b4513', GY = '#808080', HL = 'rgba(255,255,255,.75)';
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('beamN, beamStep: N tra 5 e 40 (default 15), passo Δ = R/(N+1)', () => {
  assert.equal(beamN(15), 15); assert.equal(beamN(5), 5); assert.equal(beamN(0), 5); assert.equal(beamN(2), 5); assert.equal(beamN(99), 40); assert.equal(beamN(40), 40);
  assert.equal(beamN('x'), 15); assert.equal(beamN(undefined), 15); assert.equal(beamN(''), 15); assert.equal(beamN(7.6), 8); assert.equal(beamN('12'), 12);
  assert.ok(near(beamStep(1.8, 5), .3)); assert.ok(near(beamStep(3, 2), 1)); assert.ok(near(beamStep(6, 1), 3)); assert.ok(near(beamStep(1.6, 15), .1));
});

test('beamChord: disco, quadrato, metà piano, retta fuori finestra', () => {
  const p = beamChord(1, 0, .3, 0, 0, 1.8, true, false), w = Math.sqrt(1.8 * 1.8 - .09);
  assert.ok(near(p[0], -w) && near(p[1], w), String(p));
  assert.equal(beamChord(1, 0, 1.8, 0, 0, 1.8, true, false), null); assert.equal(beamChord(1, 0, -2, 0, 0, 1.8, true, false), null);
  const q = beamChord(1, 0, .3, 0, 0, 1.8, false, false); assert.ok(near(q[0], -1.8) && near(q[1], 1.8));
  const r2 = Math.SQRT1_2, d = beamChord(r2, r2, 0, 0, 0, 1.8, false, false); assert.ok(near(d[1], 1.8 * Math.SQRT2) && near(d[0], -1.8 * Math.SQRT2));
  assert.equal(beamChord(1, 0, -.3, 0, 0, 1.8, true, true), null, 'retta sotto Im z = cy: fuori dalla metà piano');
  const h = beamChord(1, 0, .3, 0, 0, 1.8, true, true); assert.ok(h && h[0] < 0 && h[1] > 0);
  const v = beamChord(0, 1, 0, 0, 0, 1.8, true, true); assert.ok(near(v[0], 0) && near(v[1], 1.8), 'retta verticale in metà piano: solo t ≥ 0');
  const c = beamChord(1, 0, .5, .4, .2, 1, true, false); const o = .2 - .5, ww = Math.sqrt(1 - o * o); assert.ok(near(c[0], .4 - ww) && near(c[1], .4 + ww), 'centro spostato');
});

test('curve di sezione nel 3D: |f| blu e Re f rosso come prima, Im f verde puntinato solo se attivo; Re e Im cumulabili', () => {
  Object.assign(state.s3, {re3: undefined, im3: undefined, pbm: false, pbn: 15, hid: false, showSurf: true}); PLANE = {u: [1, 0], d: 0, thetaDeg: 0};
  let l = drawFg(); assert.equal(cnt(l, CB, 2.6), 1); assert.equal(cnt(l, CR, 2.4), 1); assert.equal(cnt(l, CG, 2.6), 0);
  state.s3.im3 = true; l = drawFg(); assert.equal(cnt(l, CR, 2.4), 1, 'Re f resta acceso'); assert.equal(cnt(l, CG, 2.6), 1);
  state.s3.re3 = false; l = drawFg(); assert.equal(cnt(l, CR, 2.4), 0); assert.equal(cnt(l, CG, 2.6), 1); assert.equal(cnt(l, CB, 2.6), 1, '|f| non dipende da Re/Im');
  state.s3.showR = false; l = drawFg(); assert.equal(cnt(l, CG, 2.6) + cnt(l, CB, 2.6) + cnt(l, CR, 2.4), 0, 'il comando «Curve reali» spegne tutte le curve di sezione'); state.s3.showR = true;
  state.s3.re3 = true; l = drawFg(); assert.ok(fgLog.filter(c => c[0] === 'setLineDash').some(c => c[1][0].length === 2 && c[1][0][0] < 1 && c[1][0][1] === 6), 'Im f: punti (tratto ≈ 0, passo 6·u)');
  state.s3.im3 = false;
});

test('fascio, sezione sull\'asse reale: Re f rosso su N piani per lato paralleli alla sezione (senza quello principale), Im f verde sui piani paralleli all\'asse immaginario (compreso quello per t = 0)', () => {
  Object.assign(state.s3, {re3: true, im3: false, pbm: false, pbn: 5, R: 1.8, hid: false}); PLANE = {u: [1, 0], d: 0, thetaDeg: 0};
  assert.equal(cntC(drawFg(), CR, 1.5), 0, 'fascio spento: nessuna traccia');
  state.s3.pbm = true;
  let l = drawFg(); assert.equal(cntC(l, CR, 1.5), 10); assert.equal(cntC(l, CG, 2), 0, 'Im f spento: nessun verde');
  assert.equal(cntC(l, BR, 1.5) + cntC(l, GY, 2) + cntC(l, HL, 1.5 + 2.4), 0, 'né marrone né grigio con la sezione sull\'asse reale');
  Object.assign(state.s3, {re3: false, im3: true}); l = drawFg(); assert.equal(cntC(l, CR, 1.5), 0); assert.equal(cntC(l, CG, 2), 11);
  Object.assign(state.s3, {re3: true, im3: true}); l = drawFg(); assert.equal(cntC(l, CR, 1.5), 10); assert.equal(cntC(l, CG, 2), 11, 'cumulabili');
  state.s3.pbn = 6; l = drawFg(); assert.equal(cntC(l, CR, 1.5), 12); assert.equal(cntC(l, CG, 2), 13);
  state.s3.pbn = 15; l = drawFg(); assert.equal(cntC(l, CR, 1.5), 30, 'N = 15, Δ = R/16: il piano più esterno a 15Δ = 1,69 < R, tutti dentro la finestra'); assert.equal(cntC(l, CG, 2), 31);
  Object.assign(state.s3, {re3: false, im3: false}); l = drawFg(); assert.equal(cntC(l, CR, 1.5) + cntC(l, CG, 2), 0, 'né Re né Im: nessuna traccia');
  Object.assign(state.s3, {re3: true, im3: false, pbn: 5});
});

test('fascio, sezione diversa dall\'asse reale: solo i piani paralleli alla sezione, Re f marrone e Im f grigio con alone bianco; piani fuori finestra saltati', () => {
  Object.assign(state.s3, {re3: true, im3: false, pbm: true, pbn: 5, R: 1.8});
  PLANE = {u: [Math.cos(.5), Math.sin(.5)], d: .2, thetaDeg: 28.6479};
  let l = drawFg(); assert.equal(cntC(l, BR, 1.5), 10); assert.equal(cntC(l, HL, 1.5 + 2.4), 10); assert.equal(cntC(l, CR, 1.5) + cntC(l, CG, 2), 0, 'né rosso né verde');
  Object.assign(state.s3, {re3: false, im3: true}); l = drawFg(); assert.equal(cntC(l, GY, 2), 10, 'Im f: stessi piani, in grigio'); assert.equal(cntC(l, HL, 2 + 2.4), 10); assert.equal(cntC(l, BR, 1.5), 0);
  Object.assign(state.s3, {re3: true, im3: true}); l = drawFg(); assert.equal(cntC(l, BR, 1.5), 10); assert.equal(cntC(l, GY, 2), 10, 'cumulabili');
  PLANE = {u: [1, 0], d: .4, thetaDeg: 0}; Object.assign(state.s3, {re3: true, im3: false}); l = drawFg();
  assert.equal(cntC(l, BR, 1.5), 9, 'd ≠ 0 con θ = 0 non è l\'asse reale; il piano a 0,4 + 5·0,3 = 1,9 > R è fuori finestra');
  PLANE = {u: [1, 0], d: 0, thetaDeg: 360}; l = drawFg(); assert.equal(cntC(l, CR, 1.5), 10, 'θ = 360° con d = 0 è ancora l\'asse reale');
  PLANE = {u: [1, 0], d: 0, thetaDeg: 0}; state.s3.pbm = false;
});

test('fascio: i campioni si ricalcolano al cambio di f(z), della sezione e di R, non a ogni disegno', () => {
  Object.assign(state.s3, {re3: true, im3: false, pbm: true, pbn: 6, R: 1.8});
  const ys = log => { const a = log.filter(c => c[0] === 'lineTo' || c[0] === 'moveTo').map(c => c[1].join(',')); return a.join(';') };
  const a = ys(drawFg()), b = ys(drawFg()); assert.equal(a, b, 'disegni identici');
  state.s3.R = 1.2; const c = ys(drawFg()); assert.notEqual(a, c, 'R diverso: piani e campioni diversi');
  state.s3.R = 1.8; assert.equal(ys(drawFg()), a);
  setPoly({K: [-1, 0, 0, 0, 1, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {history: false, source: 'test'}); assert.notEqual(ys(drawFg()), a, 'f(z) diversa: curve diverse');
  setPoly({K: [-1, 0, 0, 1, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {history: false, source: 'test'}); assert.equal(ys(drawFg()), a);
  state.s3.pbm = false;
});

test('assi: piccolo cono sulla punta positiva di Re, freccia aperta piatta sulla punta di Im, stesso colore degli assi; niente punta se l\'asse è fuori finestra', () => {
  Object.assign(state.s3, {cx3: 0, cy3: 0, half: false});
  reset(); OV.drawSurf2D('bg');
  assert.equal(bgLog.filter(c => c[0] === 'fill').length, 2, 'cono: sagoma + base in ombra');
  assert.equal(cnt(bgLog, '#444', 1.6), 1, 'freccia di Im: un tracciato nel colore degli assi');
  assert.ok(bgLog.some(c => c[0] === '=fillStyle' && c[1][0] === '#d100d1'), 'cono nel colore del piano di sezione (fucsia)');
  /* dimensione: 40% di quella della 3.2 (−60%); sagoma = primo fill, riferimento = cono della 3.2 proiettato con la stessa camera */
  const diag = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) };
  const fi = bgLog.findIndex(c => c[0] === 'fill'), bi = bgLog.slice(0, fi).map(c => c[0]).lastIndexOf('beginPath');
  const cone = bgLog.slice(bi, fi).filter(c => c[0] === 'moveTo' || c[0] === 'lineTo').map(c => c[1]);
  const xO = S3.setCam(), ref = [S3.proj(1.09, 0, 0, xO)]; for (let k = 0; k < 14; k++) { const t = 2 * Math.PI * k / 14; ref.push(S3.proj(1, .028 * Math.cos(t), .028 * Math.sin(t), xO)) }
  const ratio = diag(cone) / diag(ref); assert.ok(ratio > .36 && ratio < .44, 'rapporto con il cono della 3.2: ' + ratio);
  const lbl = bgLog.filter(c => c[0] === 'fillText').map(c => c[1][0]); assert.ok(lbl.includes('Re(z)') && lbl.includes('Im(z)'), 'etichette ancora presenti');
  state.s3.cy3 = 5 * state.s3.R; reset(); OV.drawSurf2D('bg');
  assert.equal(bgLog.filter(c => c[0] === 'fill').length, 0, 'asse Re fuori finestra: niente cono'); assert.equal(cnt(bgLog, '#444', 1.6), 1, 'Im resta');
  state.s3.cy3 = 0; state.s3.cx3 = 5 * state.s3.R; reset(); OV.drawSurf2D('bg');
  assert.equal(cnt(bgLog, '#444', 1.6), 0, 'asse Im fuori finestra: niente freccia'); assert.equal(bgLog.filter(c => c[0] === 'fill').length, 2);
  state.s3.cx3 = 0;
});

test('rasterDepth: profondità minima per pixel, interpolata, Infinity dove non c\'è superficie', () => {
  const W = 8, H = 8, ix = (x, y) => y * W + x;
  /* A = (0,0),(8,0),(0,8) a profondità 1; B = (0,0),(8,0),(8,8) a profondità .5; il pixel (3,1) è in entrambi, (1,3) solo in A, (2,7) in nessuno */
  let z = rasterDepth(W, H, [0, 8, 0, 0, 8, 8], [0, 0, 8, 0, 0, 8], [1, 1, 1, .5, .5, .5], [0, 1, 2, 3, 4, 5]);
  assert.equal(z.length, 64);
  assert.ok(Math.abs(z[ix(3, 1)] - .5) < 1e-6, 'sovrapposizione: vince il più vicino');
  assert.ok(Math.abs(z[ix(1, 3)] - 1) < 1e-6, 'solo A');
  assert.equal(z[ix(2, 7)], Infinity);
  z = rasterDepth(W, H, [0, 8, 0], [0, 0, 8], [0, 8, 0], [0, 1, 2]);
  assert.ok(Math.abs(z[ix(3, 1)] - 3.5) < 1e-5, 'interpolazione lineare: ' + z[ix(3, 1)]);
  assert.equal(rasterDepth(4, 4, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 1, 2]).every(v => v === Infinity), true, 'triangolo degenere ignorato');
});

test('depth test (s3.hid): stesse curve ma segmenti coperti omessi; senza superficie non copre nulla', () => {
  Object.assign(state.s3, {re3: true, im3: true, pbm: true, pbn: 15, R: 1.8, showR: true, hid: false, showSurf: true}); PLANE = {u: [1, 0], d: 0, thetaDeg: 0};
  const n = log => log.filter(c => c[0] === 'lineTo').length;
  const off = drawFg(), nOff = n(off); state.s3.hid = true;
  const nd = log => log.filter(c => c[0] === 'setLineDash').length;
  const on = drawFg(); assert.equal(nd(on), nd(off), 'stesso numero di tracciati (ogni curva apre e chiude un tratteggio, anche se non ha tratti visibili)'); assert.equal(groups(on).length, groups(off).length);
  assert.ok(n(on) <= nOff, 'mai più segmenti con il depth test'); assert.ok(n(on) < nOff, 'con 61 curve almeno un tratto è dietro la superficie: ' + n(on) + ' vs ' + nOff);
  state.s3.showSurf = false; const noSurf = drawFg(); assert.equal(n(noSurf), nOff, 'superficie spenta: nessuna occlusione');
  state.s3.hid = false; state.s3.showSurf = true; assert.equal(n(drawFg()), nOff);
  Object.assign(state.s3, {im3: false, pbm: false});
});

const rd = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('main.js non definisce più disegno 2D sul 3D, setGL3/loadFB, colori e DQ; passa da overlay2d, basin-color e root-tools', () => {
  const s = rd('src/main.js');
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
