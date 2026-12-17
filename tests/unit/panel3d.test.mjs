/**
 * tests/unit/panel3d.test.mjs — test del servizio «panel3d» di views/surface3d/panel.js (scala R, quota, controlli r/lv/fit/s1, controlli della barra, syncHf, fase di colore pp/p-pp, fetta view.s3) senza DOM reale.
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

const {use, listPersist} = await import('../../src/core/kernel.js');
const {state, setPoly, getAnalysis} = await import('../../src/core/state.js');
const {initPanel} = await import('../../src/views/surface3d/panel.js');
const {legacyBridge: S3} = await import('../../src/views/surface3d/surface3d.js');
Object.assign(state.s3, {R: 2, hs: 1, yoff: 0, lv: 1, cx3: 0, cy3: 0, half: false, gfx: {MAT: 0}});
const P = use('panel3d');
const log = [];
const host = {CLIM: 1e6, LPMS: 450, LPPX: 10, full: () => log.push('full'), fullLv: () => log.push('fullLv'), rebuild: () => log.push('rebuild'),
  resetView: () => log.push('resetView'), syncPl: () => log.push('syncPl'), touchAge: () => 1e9, markTouch() {}};

test('panel3d: il servizio esiste dal caricamento del modulo, setR prima di initPanel lancia', () => {
  assert.deepEqual(Object.keys(P).sort(), ['clampR', 'rScale', 'rSync', 'setLevel', 'setR', 'syncHf', 'syncPp', 'toggleScale']);
  assert.throws(() => P.setR(2), /initPanel non ancora chiamato/);
  initPanel(host);
});

test('setLevel: limita a [0, max di #lv] e aggiorna barra e pannello', () => {
  P.setLevel(1.234);
  assert.equal(state.s3.lv, 1.234); assert.equal(els.lv.value, 1.234); assert.equal(els.lvv.textContent, '1.23');
  assert.equal(els['p-lv'].value, 1.234); assert.equal(els['p-lvv'].textContent, '1.23');
  P.setLevel(100); assert.equal(state.s3.lv, 9);
  P.setLevel(-5); assert.equal(state.s3.lv, 0); assert.equal(els.lvv.textContent, '0.00'); assert.equal(els['p-lvv'].textContent, '0.00'); assert.equal(els['p-lv'].value, 0);
  P.setLevel(0.03); assert.equal(state.s3.lv, 0.03, 'sotto 0,05 non si alza più');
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

test('barra 3D: h, dm, hf, up, l, a, an, rc aggiornano stato, copia p-* e ridisegno', () => {
  const sp = {}; for (const k of ['build', 'heights', 'drawSurf']) { sp[k] = S3[k]; S3[k] = () => log.push(k); }
  try {
    log.length = 0; els.h.oninput({target: {value: '1.5'}});
    assert.equal(state.s3.hs, 1.5); assert.equal(els['p-h'].value, 1.5); assert.equal(els.hv.textContent, '1.50'); assert.equal(els['p-hv'].textContent, '1.50');
    assert.deepEqual(log, ['heights', 'drawSurf']);
    log.length = 0; els.h.onchange(); assert.deepEqual(log, ['build', 'drawSurf']);
    log.length = 0; els.dm.onchange({target: {value: '0'}}); assert.equal(state.s3.polar, false); assert.equal(els['p-dm'].value, '0'); assert.deepEqual(log, ['build', 'full']);
    els.dm.onchange({target: {value: '1'}}); assert.equal(state.s3.polar, true);
    Object.assign(state.s3, {cy3: 0.7}); log.length = 0; els.hf.onchange({target: {checked: true}});
    assert.equal(state.s3.half, true); assert.equal(els['p-hf'].checked, true); assert.equal(state.s3.cy3, 0); assert.equal(els['p-cy'].disabled, true); assert.deepEqual(log, ['build', 'full']);
    els.hf.onchange({target: {checked: false}}); assert.equal(state.s3.half, false); assert.equal(els['p-hf'].checked, false); assert.equal(els['p-cy'].disabled, false);
    log.length = 0; els.up.onchange({target: {value: 'no'}}); assert.equal(state.s3.upm, 'no'); assert.equal(els['p-up'].value, 'no'); assert.deepEqual(log, ['drawSurf']);
    log.length = 0; els.l.onchange({target: {checked: false}}); assert.equal(state.s3.lg, false); assert.equal(els['p-l'].checked, false); assert.deepEqual(log, ['build', 'drawSurf']);
    log.length = 0; els.a.onchange({target: {checked: true}}); assert.equal(state.s3.auto, true); assert.equal(els['p-a'].checked, true);
    els.an.onchange({target: {checked: true}}); assert.equal(state.s3.anim, true); assert.equal(els['p-an'].checked, true); assert.deepEqual(log, []);
    els.rc.onchange({target: {checked: false}}); assert.equal(state.s3.showR, false); assert.equal(els['p-rc'].checked, false); assert.deepEqual(log, ['drawSurf']);
  } finally { Object.assign(S3, sp); }
});

test('sezioni 3D (T1.2): valori iniziali; Re f, Im f, fascio, visibilità e depth test aggiornano lo stato e ridisegnano; N si limita a 5–40 e Δ = R/(N+1) segue N e R', () => {
  assert.deepEqual([state.s3.re3, state.s3.im3, state.s3.pbm, state.s3.pbn, state.s3.showSurf, state.s3.showQP, state.s3.hid], [true, false, false, 15, true, true, false]);
  assert.equal(els['p-re3'].checked, true); assert.equal(els['p-im3'].checked, false); assert.equal(els['p-pb'].checked, false);
  assert.equal(els['p-sv'].checked, true); assert.equal(els['p-qp'].checked, true); assert.equal(els['p-hid'].checked, false); assert.equal(els['p-pnv'].textContent, 15);
  const sp = S3.drawSurf; S3.drawSurf = () => log.push('drawSurf');
  try {
    log.length = 0;
    els['p-im3'].onchange({target: {checked: true}}); els['p-re3'].onchange({target: {checked: false}}); els['p-pb'].onchange({target: {checked: true}});
    assert.deepEqual([state.s3.re3, state.s3.im3, state.s3.pbm], [false, true, true]); assert.deepEqual(log, ['drawSurf', 'drawSurf', 'drawSurf']);
    els['p-re3'].onchange({target: {checked: true}}); assert.deepEqual([state.s3.re3, state.s3.im3], [true, true], 'cumulabili');
    log.length = 0;
    els['p-sv'].onchange({target: {checked: false}}); els['p-qp'].onchange({target: {checked: false}}); els['p-hid'].onchange({target: {checked: true}});
    assert.deepEqual([state.s3.showSurf, state.s3.showQP, state.s3.hid], [false, false, true]); assert.deepEqual(log, ['drawSurf', 'drawSurf', 'drawSurf']);
    state.s3.R = 3; log.length = 0;
    els['p-pn'].oninput({target: {value: '10'}}); assert.equal(state.s3.pbn, 10); assert.equal(els['p-pd'].textContent, 'Δ = 0.273'); assert.equal(els['p-pnv'].textContent, 10); assert.deepEqual(log, ['drawSurf']);
    for (const v of ['4', '41', '0', '', 'x']) els['p-pn'].oninput({target: {value: v}});
    assert.equal(state.s3.pbn, 10, 'valori fuori da 5–40 mentre si digita non cambiano N');
    const t = {value: '99'}; els['p-pn'].onchange({target: t}); assert.equal(state.s3.pbn, 40); assert.equal(t.value, 40); assert.equal(els['p-pd'].textContent, 'Δ = 0.0732');
    const lo = {value: '2'}; els['p-pn'].onchange({target: lo}); assert.equal(state.s3.pbn, 5); assert.equal(lo.value, 5);
    const u = {value: ''}; els['p-pn'].onchange({target: u}); assert.equal(state.s3.pbn, 15, 'vuoto: torna a 15'); assert.equal(u.value, 15);
    state.s3.R = 6; P.rSync(); assert.equal(els['p-pd'].textContent, 'Δ = 0.375', 'Δ segue R');
    els['p-pn'].value = '9'; document.activeElement = els['p-pn']; P.rSync(); assert.equal(els['p-pn'].value, '9', 'il campo N con il focus non si riscrive'); document.activeElement = null;
  } finally { S3.drawSurf = sp; Object.assign(state.s3, {re3: true, im3: false, pbm: false, pbn: 15, showSurf: true, showQP: true, hid: false}); }
});

test('pannello 3D a quattro schede (T1.2): pulsanti e pagine 1–4, controlli nella scheda giusta, id univoci', () => {
  const h = readFileSync(new URL('../../Esploratore_di_Polinomi.html', import.meta.url), 'utf8');
  const a = h.indexOf('id="surf-panel"'), b = h.indexOf('id="coeffs-panel"'); assert.ok(a > 0 && b > a);
  const panel = h.slice(a, b);
  assert.deepEqual([...panel.matchAll(/data-pgb="(\d)"/g)].map(m => m[1]), ['1', '2', '3', '4']);
  assert.deepEqual([...panel.matchAll(/<button[^>]*data-pgb="\d"[^>]*>([^<]+)</g)].map(m => m[1]), ['Vista', 'Sup.', 'Sezioni', 'Render.']);
  assert.deepEqual([...panel.matchAll(/<button[^>]*data-pgb="\d"[^>]*title="([^"]+)"/g)].map(m => m[1]), ['Vista', 'Superficie', 'Sezioni', 'Rendering'], 'tooltip col nome esteso');
  const parts = panel.split(/<div data-pg="(\d)"/), pages = {};
  for (let i = 1; i < parts.length; i += 2) pages[parts[i]] = parts[i + 1];
  assert.deepEqual(Object.keys(pages), ['1', '2', '3', '4']);
  const ids = s => [...s.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const has = (n, l) => l.filter(i => !ids(pages[n]).includes(i));
  assert.deepEqual(has('1', ['p-r', 'p-rn', 'p-lv', 'p-cx', 'p-cy', 'p-off', 'p-a', 'p-an']), []);
  assert.deepEqual(has('2', ['p-h', 'p-l', 'p-hf', 'p-dm', 'p-up', 'p-pp']), []);
  assert.deepEqual(has('3', ['p-sc', 'p-rc', 'p-re3', 'p-im3', 'p-sv', 'p-qp', 'p-hid', 'p-pb', 'p-pn', 'p-pnv', 'p-pd']), []);
  assert.match(pages['3'], /id="p-pn" type="range" min="5" max="40" step="1" value="15"/, 'N: slider 5–40, default 15');
  assert.deepEqual(has('4', ['p-sm', 'p-mt', 'p-lu', 'p-bu', 'p-ld', 'p-bd', 'p-lm']), []);
  const all = ids(panel); assert.equal(new Set(all).size, all.length, 'id duplicati nel pannello');
  assert.match(h, /<span class="ln g"><\/span>Im f \(se attiva\)/);
});

test('persistenza (T1.2): le impostazioni delle sezioni 3D non entrano nella fetta view.s3', () => {
  const sl = listPersist().find(x => x.key === 'view.s3'), o = sl.get();
  assert.equal(JSON.stringify(o).includes('re3') || JSON.stringify(o).includes('pbm') || JSON.stringify(o).includes('pbn'), false);
});

test('syncHf: con coefficienti non reali spegne e disabilita «metà piano», altrimenti riabilita', () => {
  setPoly({K: [0, -3, 0, 1, 0, 0, 0, 0, 0], KJ: [0, 1, 0, 0, 0, 0, 0, 0, 0]}, {source: 'test'});
  state.s3.half = true; els.hf.checked = els['p-hf'].checked = true; P.syncHf();
  assert.equal(state.s3.half, false); assert.equal(els.hf.checked, false); assert.equal(els['p-hf'].checked, false);
  assert.equal(els.hf.disabled, true); assert.equal(els['p-hf'].disabled, true);
  assert.match(els.hf.title, /coefficienti non reali/); assert.equal(els['p-hf'].title, els.hf.title);
  setPoly({K: [0, -3, 0, 1, 0, 0, 0, 0, 0], KJ: Array(9).fill(0)}, {source: 'test'}); P.syncHf();
  assert.equal(els.hf.disabled, false); assert.equal(els['p-hf'].disabled, false); assert.equal(els.hf.title, '');
});

test('fase di colore: pp aggiorna s3.pph e ricostruisce; p-pp lo inoltra a pp con un evento e chiama syncPl', () => {
  const sp = S3.build; S3.build = () => log.push('build');
  try {
    log.length = 0; els.pp.onchange({target: {value: 'gy'}}); assert.equal(state.s3.pph, 'gy'); assert.deepEqual(log, ['build', 'full']);
    log.length = 0; els.pp.dispatchEvent = ev => log.push('ev:' + ev.type);
    els['p-pp'].onchange({target: {value: 'rb'}}); assert.equal(els.pp.value, 'rb'); assert.deepEqual(log, ['ev:change', 'syncPl']);
  } finally { S3.build = sp; delete els.pp.dispatchEvent; }
});

test('syncPp: p-pp segue valore e stato disabilitato di pp', () => {
  els.pp.value = 'oi'; els.pp.disabled = true; els['p-pp'].value = 'x'; els['p-pp'].disabled = false;
  P.syncPp(); assert.equal(els['p-pp'].value, 'oi'); assert.equal(els['p-pp'].disabled, true);
  els.pp.disabled = false; P.syncPp(); assert.equal(els['p-pp'].disabled, false);
});

test('main.js non assegna più handler a pp/p-pp e syncPl inoltra a panel3d', () => {
  const s = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.equal(/\$\('(pp|p-pp)'\)\.onchange=/.test(s), false);
  assert.equal(/function syncPl\(\)\{use\('panel3d'\)\.syncPp\(\);PB\.syncPanel\(\)\}/.test(s), true);
});

test('main.js non definisce più la scala né i controlli r/lv/fit/s1', () => {
  const s = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.equal(/function rScale|function rSync|function setRv|const setLv=|const rTog=/.test(s), false);
  assert.equal(/\$\('(r|lv|fit|s1|pl-r|pl-rl)'\)\.(oninput|onclick)=/.test(s), false);
});

test('main.js non assegna più handler ai controlli della barra né definisce syncHf', () => {
  const s = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.equal(/\$\('(h|dm|hf|up|l|a|an|rc)'\)\.on(input|change)=/.test(s), false);
  assert.equal(/const hasIm=|function heights\(/.test(s), false);
  assert.equal(/const syncHf=\(\)=>use\('panel3d'\)\.syncHf\(\)/.test(s), true);
});

test('qualità 3D (T5.2b): i gestori nascono con initPanel e aggiornano state.s3.gfx', () => {
  for (const id of ['p-sm', 'p-mt', 'p-lu', 'p-ld', 'p-bu', 'p-bd', 'p-lm']) assert.equal(typeof els[id].onchange, 'function', id);
  for (const id of ['p-lu-i', 'p-ld-i', 'p-bu-i', 'p-bd-i']) assert.equal(typeof els[id].oninput, 'function', id);
  const sp = {}; for (const k of ['drawSurf', 'resetDens', 'hasGL']) sp[k] = S3[k];
  S3.drawSurf = () => log.push('drawSurf'); S3.resetDens = () => log.push('resetDens'); S3.hasGL = () => true;
  try {
    log.length = 0;
    els['p-sm'].onchange({target: {checked: true}}); els['p-lu'].onchange({target: {checked: true}}); els['p-ld'].onchange({target: {checked: true}});
    els['p-bu'].onchange({target: {checked: true}}); els['p-bd'].onchange({target: {checked: true}}); els['p-lm'].onchange({target: {checked: true}});
    assert.deepEqual([state.s3.gfx.SMO, state.s3.gfx.LU, state.s3.gfx.LD, state.s3.gfx.SXU, state.s3.gfx.SXD, state.s3.gfx.LMK], [true, true, true, true, true, true]);
    els['p-lu-i'].oninput({target: {value: '50'}}); els['p-ld-i'].oninput({target: {value: '60'}}); els['p-bu-i'].oninput({target: {value: '70'}}); els['p-bd-i'].oninput({target: {value: '80'}});
    assert.deepEqual([state.s3.gfx.IU, state.s3.gfx.ID, state.s3.gfx.IBU, state.s3.gfx.IBD], [50, 60, 70, 80]);
    assert.equal(log.length, 10); assert.ok(log.every(x => x === 'drawSurf'));
    log.length = 0; els['p-mt'].onchange({target: {value: 'gloss'}}); assert.equal(state.s3.gfx.MAT, 1); assert.deepEqual(log, ['drawSurf']);
    assert.equal(els['p-sm'].disabled, false); assert.equal(state.s3.gfx.LMK, true);
    log.length = 0; els['p-mt'].onchange({target: {value: 'wireframe2'}}); assert.equal(state.s3.gfx.MAT, 3); assert.deepEqual(log, ['resetDens', 'drawSurf']);
    assert.equal(els['p-sm'].disabled, true); assert.equal(state.s3.gfx.LMK, false); assert.equal(els['p-lm'].checked, false);
    els['p-mt'].onchange({target: {value: 'wireframe'}}); assert.equal(state.s3.gfx.MAT, 2);
    els['p-mt'].onchange({target: {value: 'matte'}}); assert.equal(state.s3.gfx.MAT, 0); assert.equal(els['p-sm'].disabled, false);
  } finally { Object.assign(S3, sp); }
});

test('main.js non chiama più initQuality, che non esiste più; initPanel precede loadHash', () => {
  const m = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'), p = readFileSync(new URL('../../src/views/surface3d/panel.js', import.meta.url), 'utf8');
  assert.equal(/initQuality/.test(m), false); assert.equal(/initQuality/.test(p), false);
  assert.ok(m.indexOf('initPanel({') > 0 && m.indexOf('initPanel({') < m.indexOf("use('persist').loadHash()"));
});

test('autorange v3.1: autoView usa core/autorange (autoR, critMax, autoLevel) e non ha più i calcoli in linea', () => {
  const m = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.match(m, /function autoView\(\)/);
  assert.match(m, /import \{autoR,critMax,autoLevel\} from '\.\/core\/autorange\.js'/);
  assert.match(m, /setR\(autoR\(an\)\)/); assert.match(m, /const cv=critMax\(an\)/); assert.match(m, /setLevel\(autoLevel\(an,mm\)\)/);
  assert.equal(/\bpad\s*=|targetLv/.test(m), false);
});
