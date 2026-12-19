/**
 * tests/unit/persist.test.mjs — test Node di persist/persist.js (codec, fette, applyConfig).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Nessun DOM: normView/parseCfg ricevono optOK e vista corrente; le fette sono finte.
 * T4.5: la vista è composta da quattro sotto-fette (view.s3/pl/sec/ui); l'ordine delle fasi è in persist-order.test.mjs.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {APPV, VIEW_KEYS, VIEW_SLICES, JS_, sig, b64u, unb64u, fPart, normView, parseCfg, initPersist} from '../../src/persist/persist.js';
import {registerPersist, use, bus, resetKernel} from '../../src/core/kernel.js';
import {ParseErr} from '../../src/text/poly-text.js';

const optOK = (id, v) => typeof v === 'string' && ['gh', 'att', 'oi', 'gl'].includes(v);
const CUR = {camera: {yaw: -.7, pitch: .85, zoom: 1}, newton: {on: false, iterations: 20, basinPalette: 'att'}, section: {mode: 'A', offset: 0, angleDeg: 0}};
const env = {cur: () => CUR, optOK};
const z2m1 = {coeffs: [[-1, 0], [0, 0], [1, 0]], roots: [{a: [1, 0], m: 1}, {a: [-1, 0], m: 1}], ap: [1, 0]};

test('APPV è 3.4 (formato JSON invariato: i file 2.x, 3.0, 3.1, 3.2 e 3.3 si caricano)', () => assert.equal(APPV, '3.4'));

test('b64u / unb64u: round-trip con Unicode e alfabeto URL-safe', () => {
  const t = JSON.stringify({s: 'z⁴ − 1 ≥ π', k: '???>>>~~~'});
  const e = b64u(t);
  assert.match(e, /^[A-Za-z0-9_-]+$/);
  assert.equal(unb64u(e), t);
});

test('unb64u: byte non UTF-8 → errore', () => {
  assert.throws(() => unb64u('_w'));
});

test('sig: 5 cifre significative, ricorsivo', () => {
  assert.deepEqual(sig({a: 1.234567891, b: [0.000123456789, 2], c: {d: -3.14159265}, e: 'x'}), {a: 1.2346, b: [0.00012346, 2], c: {d: -3.1416}, e: 'x'});
});

test('JS_: indentazione a 2 livelli, array su una riga, undefined omesso', () => {
  const s = JS_({app: 'p', n: {a: [1, 2], b: {c: 1}, u: undefined}});
  assert.equal(s, '{\n  "app": "p",\n  "n": {\n    "a": [1,2],\n    "b": {"c":1}\n  }\n}');
});

test('fPart: radici e fattore globale solo se rOK e grado ≥ 1', () => {
  const K = [-1, 0, 1, 0, 0, 0, 0, 0, 0], KJ = Array(9).fill(0), pages = z2m1.roots.map(q => ({a: q.a.slice(), m: q.m}));
  const f = fPart(K, KJ, pages, [1, 0], true);
  assert.deepEqual(Object.keys(f), ['formula', 'coeffs', 'ap', 'roots']);
  assert.deepEqual(f.ap, [1, 0]);
  assert.deepEqual(f.roots, z2m1.roots);
  assert.equal(f.coeffs.length, 9);
  assert.deepEqual(Object.keys(fPart(K, KJ, pages, [1, 0], false)), ['formula', 'coeffs']);
  assert.deepEqual(Object.keys(fPart(K, KJ, [], [1, 0], true)), ['formula', 'coeffs']);
  assert.deepEqual(Object.keys(fPart([3, 0, 0, 0, 0, 0, 0, 0, 0], KJ, [{a: [0, 0], m: 0}], [3, 0], true)), ['formula', 'coeffs']);
});

test('normView: limiti, chiavi ignote, ripieghi sulla vista corrente', () => {
  const o = normView({R: 500, level: 0, height: 5, offset: -9, domain: 'x', halfPlane: 1, aboveLevel: 'gh', phasePalette: 'zz', layout: 'gl',
    bands: true, logHeight: 'no', newton: {on: true, iterations: 100, basinPalette: 'oi'},
    graphics: {superSaiyan: true, material: 'gloss', intensity: {spotUpper: 140, softboxLower: -3}, patchPx: 4},
    camera: {zoom: 9}, center3D: {re: 1e9, im: -1e9}, plan: {cx: 1, cy: 2, scale: 0},
    section: {angleDeg: -10, points: [{root: 1, re: 0, im: 0}]}, sectionView: {mode: 'range', center: 1, halfWidth: 1000}, probe: [1, 'a']}, CUR, optOK);
  assert.equal(o.R, 100); assert.equal(o.level, 0); assert.equal(normView({level: -3}, CUR, optOK).level, 0, 'quota negativa: limite a 0'); assert.equal(o.height, 2); assert.equal(o.offset, -.5);
  assert.equal(o.domain, undefined); assert.equal(o.halfPlane, undefined); assert.equal(o.aboveLevel, 'gh'); assert.equal(o.phasePalette, undefined); assert.equal(o.layout, 'gl');
  assert.equal(o.bands, true); assert.equal(o.logHeight, undefined);
  assert.deepEqual(o.newton, {on: true, iterations: 40, basinPalette: 'oi'});
  assert.deepEqual(o.graphics, {smooth: true, intensity: {spotUpper: 100, softboxLower: 0}, material: 'gloss'});
  assert.deepEqual(o.camera, {yaw: -.7, pitch: .85, zoom: 3});
  assert.deepEqual(o.center3D, {re: 1e6, im: -1e6});
  assert.equal(o.plan, undefined);
  assert.deepEqual(o.section, {mode: 'A', offset: 0, angleDeg: 350, showRe: true, showIm: true});
  assert.deepEqual(o.sectionView, {mode: 'range', center: 1, halfWidth: 100});
  assert.equal(o.probe, undefined);
  assert.deepEqual(normView(null, CUR, optOK), {});
});

const perr = (txt, re) => assert.throws(() => parseCfg(txt, env), e => e instanceof ParseErr && re.test(e.message));

test('parseCfg: errori e note di versione', () => {
  perr('{', /JSON non valido/);
  perr('[]', /atteso un oggetto/);
  perr('{"app":"altro","f":{}}', /"app"/);
  perr('{"app":"polinomi-fz","version":"4.0","f":{"coeffs":[[1,0]]}}', /non supportata \(massima 3\.x\)/);
  perr('{"version":"2.9"}', /mancano le sezioni/);
  perr('{"f":{"coeffs":[]}}', /da 1 a 9 coppie/);
  perr('{"f":{"coeffs":[[1,0,0]]}}', /da 1 a 9 coppie/);
  perr('{"f":{}}', /"coeffs" o "formula"/);
  assert.match(parseCfg('{"f":{"coeffs":[[1,0]]}}', env).note, /versione assente/);
  assert.match(parseCfg('{"version":"3.99","f":{"coeffs":[[1,0]]}}', env).note, /più recente: campi sconosciuti ignorati/);
  assert.equal(parseCfg('{"version":"2.99","f":{"coeffs":[[1,0]]}}', env).note, '');   // una 2.x, anche «futura», con APPV 3.4 non è più recente
  assert.equal(parseCfg('{"version":"3.0","f":{"coeffs":[[1,0]]}}', env).note, '');
  assert.equal(parseCfg('{"version":"3.1","f":{"coeffs":[[1,0]]}}', env).note, '');
  assert.equal(parseCfg('{"version":"3.2","f":{"coeffs":[[1,0]]}}', env).note, '');
  assert.equal(parseCfg('{"version":"3.3","f":{"coeffs":[[1,0]]}}', env).note, '');
  assert.equal(parseCfg('{"version":"3.4","f":{"coeffs":[[1,0]]}}', env).note, '');
  assert.equal(parseCfg('{"version":"2.3","f":{"coeffs":[[1,0]]}}', env).note, '');
});

test('parseCfg: coefficienti, radici coerenti e incoerenti, vista di default', () => {
  const ok = parseCfg(JSON.stringify({app: 'polinomi-fz', version: '2.9', f: z2m1}), env);
  assert.equal(ok.K.length, 9); assert.equal(ok.K[2], 1); assert.equal(ok.K[0], -1);
  assert.deepEqual(ok.pages, z2m1.roots); assert.deepEqual(ok.A, [1, 0]); assert.equal(ok.view, null);
  const bad = parseCfg(JSON.stringify({f: {...z2m1, ap: [2, 0]}}), env);
  assert.equal(bad.pages, null); assert.match(bad.note, /radici del file ignorate/);
  const v = parseCfg(JSON.stringify({view: {R: 2}}), env);
  assert.equal(v.K, null); assert.deepEqual(v.view, {R: 2, section: {mode: 'A', offset: 0, angleDeg: 0}});
});

/* ---- fette e applyConfig ---- */
function setup(host = {}) {
  resetKernel();
  const calls = [], events = [];
  registerPersist('f', {version: 2, get: () => fPart([-1, 0, 1, 0, 0, 0, 0, 0, 0], Array(9).fill(0), [{a: [1, 0], m: 1}, {a: [-1, 0], m: 1}], [1, 0], true), set: (o, op) => calls.push(['f', o.K.length, op])});
  /* vista finta: R e level veri, le altre chiavi segnaposto; set() registra una sola chiamata per applicazione (alla prima fase, 'centro') */
  const parti = {'view.s3': ['R', 'level', 'height', 'offset', 'domain', 'halfPlane', 'aboveLevel', 'phasePalette', 'bands', 'logHeight', 'realCurves3D', 'autoRotate', 'animate', 'graphics', 'camera', 'center3D'],
    'view.pl': ['newton', 'plan', 'probe'], 'view.sec': ['sectionVisible', 'section', 'sectionView'], 'view.ui': ['layout']};
  for (const [key, chiavi] of Object.entries(parti))
    registerPersist(key, {version: 2, get: () => Object.fromEntries(chiavi.map(k => [k, k === 'R' ? 1.8 : k === 'level' ? 2 : null])),
      set: (o, op) => { if (key === 'view.s3' && op.phase === 'centro') calls.push(['view', o.R, {partial: op.partial, rebuild: op.rebuild}]); }});
  const H = {isZeroF: (a, b) => a.every(x => !x) && b.every(x => !x), autoView: () => calls.push(['auto']), msg: () => {}, draft: () => null, ...host};
  const off = bus.on('config:applied', p => events.push(p));
  return {PS: initPersist(H), calls, events, off};
}

test('applyConfig: f prima della vista, rebuild se cambia f, evento config:applied', () => {
  const {PS, calls, events} = setup();
  const r = PS.applyConfig(JSON.stringify({version: '2.9', f: z2m1, view: {R: 2}}), {source: 'hash'});
  assert.deepEqual(r, {ok: true, note: ''});
  assert.deepEqual(calls, [['f', 9, {partial: true}], ['view', 2, {partial: true, rebuild: true}]]);
  assert.deepEqual(events, [{source: 'hash'}]);
});

test('applyConfig: solo vista → rebuild false; solo f → autoView; oggetto accettato', () => {
  let s = setup();
  assert.equal(s.PS.applyConfig({view: {R: 3}}).ok, true);
  assert.deepEqual(s.calls, [['view', 3, {partial: true, rebuild: false}]]);
  s = setup();
  assert.equal(s.PS.applyConfig('{"f":{"coeffs":[[1,0],[1,0]]}}').ok, true);
  assert.deepEqual(s.calls, [['f', 9, {partial: true}], ['auto']]);
});

test('applyConfig: errori restituiti come {ok:false, note}, nessuna applicazione', () => {
  const s = setup();
  assert.deepEqual(s.PS.applyConfig('{"f":{"coeffs":[[0,0]]}}'), {ok: false, note: 'la funzione è nulla'});
  assert.match(s.PS.applyConfig('xx').note, /JSON non valido/);
  assert.equal(s.PS.applyConfig('{"version":"9.0","f":{"coeffs":[[1,0]]}}').ok, false);
  assert.deepEqual(s.calls, []); assert.deepEqual(s.events, []);
  s.off();
});

test('exportConfig: ordine app, version, f, view; servizio persist registrato', () => {
  const {PS} = setup();
  const o = JSON.parse(PS.exportConfig());
  assert.deepEqual(Object.keys(o), ['app', 'version', 'f', 'view']);
  assert.equal(o.app, 'polinomi-fz'); assert.equal(o.version, '3.4');
  assert.deepEqual(Object.keys(o.view), VIEW_KEYS); assert.equal(o.view.R, 1.8); assert.equal(o.view.level, 2);
  assert.equal(typeof use('persist').exportConfig, 'function');
  assert.equal(PS.exportConfig(), use('persist').exportConfig());
});

test('round-trip: export → applyConfig riapplica gli stessi dati', () => {
  const {PS, calls} = setup();
  assert.equal(PS.applyConfig(PS.exportConfig()).ok, true);
  assert.deepEqual(calls, [['f', 9, {partial: true}], ['view', 1.8, {partial: true, rebuild: true}]]);
});

test('sotto-fette di vista: le quattro attese, in ordine', () => assert.deepEqual(VIEW_SLICES, ['view.s3', 'view.pl', 'view.sec', 'view.ui']));

test('fetta mancante: errore di programmazione, non silenzio', () => {
  resetKernel();
  const PS = initPersist({isZeroF: () => false, autoView() {}, msg() {}, draft: () => null});
  assert.throws(() => PS.viewState(), /fetta non registrata: view/);
  assert.throws(() => PS.exportConfig(), /fetta non registrata/);
});
