/**
 * tests/unit/plane.test.mjs — test di views/plane/plane.js (servizio plane, overlay, ordine di disegno, ponte transitorio) senza DOM reale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/plane.test.mjs
 */
import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const calls = [];
const ctx2d = new Proxy({}, {
  get: (t, p) => p in t ? t[p] : p === 'measureText' ? () => ({width: 10}) : (...a) => { calls.push([p, a]); },
  set: (t, p, v) => { t[p] = v; return true; }
});
const rect = {left: 100, top: 50, width: 400, height: 300};
const mkCanvas = (gl2d) => { const c = {width: 800, height: 600, h: {}, getBoundingClientRect: () => rect, getContext: t => t === '2d' ? gl2d : null,
  addEventListener(t, f) { c.h[t] = f }, setPointerCapture() {}, style: {}}; return c };
const mkBtn = () => { const b = {h: {}, addEventListener(t, f) { b.h[t] = f }}; return b };
const mkEl = (o = {}) => { const e = Object.assign({h: {}, disabled: false, hidden: false, textContent: '', dispatched: [], attrs: {},
  addEventListener(t, f) { e.h[t] = f }, dispatchEvent(ev) { e.dispatched.push(ev.type) }, click() { if (e.onclick) e.onclick() },
  classList: {s: new Set(), add(c) { this.s.add(c) }, remove(c) { this.s.delete(c) }, contains(c) { return this.s.has(c) }},
  setAttribute(k, v) { e.attrs[k] = v }}, o); return e };
const els = {wp: {}, plan: mkCanvas(ctx2d), planGL: mkCanvas(null), probe: Object.assign(mkBtn(), {innerHTML: ''}),
  st: mkEl(), rs: mkEl(), d1: mkEl(), fit: mkEl(), s1: mkEl(), bn: mkEl({type: 'checkbox', checked: false}),
  it: mkEl({type: 'range', value: '20', max: '40'}), itv: mkEl({textContent: '20'}), pb: mkEl({type: 'checkbox', checked: true}),
  pp: mkEl({type: 'select-one', value: 'a'}), c: mkEl({type: 'checkbox', checked: false}), lv: mkEl({type: 'range', value: '3', max: '9'}), lvv: mkEl({textContent: '3'}),
  'plan-panel': mkEl(), 'toggle-plan': mkEl(), 'close-plan': mkEl()};
for (const k of ['bn', 'it', 'itv', 'pb', 'pp', 'c', 'lv', 'lvv', 's1', 'st', 'rs', 'd1', 'fit'])
  els['pl-' + k] = mkEl({type: els[k].type, value: '', max: '0', checked: false, textContent: ''});
els['pl-vi'] = mkEl(); els['pl-vi2'] = mkEl();
const segs = [mkEl({dataset: {plb: '1'}}), mkEl({dataset: {plb: '2'}})], pages = [mkEl({dataset: {plp: '1'}}), mkEl({dataset: {plp: '2'}})];
globalThis.Event = class { constructor(t) { this.type = t } };
globalThis.document = {getElementById: id => els[id] ?? null,
  querySelectorAll: sel => sel === '#pl-seg button' ? segs : sel === '#plan-panel [data-plp]' ? pages : []};

const {mountView, use} = await import('../../src/core/kernel.js');
const {state, setPoly} = await import('../../src/core/state.js');
const {legacyBridge} = await import('../../src/views/plane/plane.js');

const order = [], seen = {surf: 0, render: 0, sync: 0, chip: 0, touch: 0, vi: 0};
const host = {
  css: v => '#123456', itEff: () => 10, bcols: () => [[1, 0, 0]],
  drawSurf: () => { seen.surf++ }, renderPlan: () => { seen.render++ }, syncPl: () => { seen.sync++ }, vistaIntera: () => { seen.vi++ }, chip: () => { seen.chip++ }, markTouch: () => { seen.touch++ },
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

/* ---------- gesti sul piano e intercettazione dei puntatori (T5.1b2, regola 7) ---------- */
const ev = (o) => Object.assign({pointerId: 1, pointerType: 'mouse', button: 0, shiftKey: false, clientX: 300, clientY: 200, preventDefault() {}}, o);
const cv = () => els.plan.h;
const reset = () => { Object.assign(state.pl, {vcx: 0, vcy: 0, vs: 2, mode: 'new', probe: [0, 0], START: [0, 0]}); state.s3.R = 2; legacyBridge.setDot(false); legacyBridge.clearHover(); };

test('addPointerHandler: valida l’oggetto e le chiavi, restituisce il rimuovi', () => {
  assert.throws(() => plane.addPointerHandler(null), TypeError);
  assert.throws(() => plane.addPointerHandler({mouseDwon() {}}), /chiave sconosciuta/);
  assert.throws(() => plane.addPointerHandler({mouseDown: 1}), TypeError);
  const rm = plane.addPointerHandler({}); rm(); rm();
  assert.equal(plane.longPressMs(), 450); assert.equal(plane.longPressPx(), 10);
});

test('mouse: tasto sinistro imposta la sonda (e il punto compare), con shift si sposta il piano', () => {
  reset(); seen.surf = 0;
  cv().pointerdown(ev({clientX: 400, clientY: 125}));   // rect 400×300, vs = 2 → 75 px/unità: (400−300)/75, −(125−200)/75
  assert.ok(Math.abs(state.pl.probe[0] - 4 / 3) < 1e-9 && Math.abs(state.pl.probe[1] - 1) < 1e-9, String(state.pl.probe));
  assert.equal(legacyBridge.isDot(), true); assert.equal(seen.surf, 1);
  cv().pointerup(ev({}));
  reset(); const vcx0 = state.pl.vcx;
  cv().pointerdown(ev({shiftKey: true, clientX: 300, clientY: 200}));
  cv().pointermove(ev({clientX: 330, clientY: 200}));
  assert.ok(state.pl.vcx < vcx0, 'trascinando a destra il centro si sposta a sinistra');
  assert.equal(legacyBridge.hover(), null, 'durante il pan non c’è hover');
  cv().pointerup(ev({}));
  cv().pointermove(ev({clientX: 300, clientY: 200}));
  assert.ok(Array.isArray(legacyBridge.hover()), 'senza pan l’hover segue il mouse');
  cv().pointerleave(); assert.equal(legacyBridge.hover(), null);
});

test('mouse: un handler che risponde true consuma l’evento (né sonda né pan), gli altri non vengono chiamati', () => {
  reset(); const log = [];
  const r1 = plane.addPointerHandler({mouseDown: e => { log.push('a'); return true }, mouseMove: () => true, mouseUp: e => { log.push('up'); return true }});
  const r2 = plane.addPointerHandler({mouseDown: () => { log.push('b'); return false }});
  cv().pointerdown(ev({})); cv().pointermove(ev({clientX: 350})); cv().pointerup(ev({}));
  assert.deepEqual(log, ['a', 'up']); assert.equal(legacyBridge.isDot(), false); assert.equal(legacyBridge.hover(), null);
  r1(); log.length = 0;
  cv().pointerdown(ev({})); assert.deepEqual(log, ['b']); assert.equal(legacyBridge.isDot(), true);
  cv().pointerup(ev({})); r2();
});

test('rotellina: zoom sul punto e ridisegno del piano', () => {
  reset(); seen.render = 0; let prevented = false;
  cv().wheel(ev({deltaY: -100, preventDefault() { prevented = true }}));
  assert.ok(prevented); assert.ok(state.pl.vs < 2); assert.equal(seen.render, 1);
});

test('tocco: down aggiorna touches() prima degli osservatori, up li chiama prima di togliere il tocco', () => {
  reset(); const seenIn = {};
  const rm = plane.addPointerHandler({touchDown: e => { seenIn.down = plane.touches().has(e.pointerId) }, touchUp: e => { seenIn.up = plane.touches().has(e.pointerId) }});
  seen.touch = 0;
  cv().pointerdown(ev({pointerType: 'touch'}));
  assert.equal(seen.touch, 1); assert.equal(seenIn.down, true); assert.equal(plane.touches().size, 1);
  cv().pointerup(ev({pointerType: 'touch'}));
  assert.equal(seenIn.up, true); assert.equal(plane.touches().size, 0); rm();
});

test('tocco: un dito sposta il piano oltre 10 px, touchMove true lo impedisce', () => {
  reset(); const vcx0 = state.pl.vcx;
  cv().pointerdown(ev({pointerType: 'touch', clientX: 300}));
  cv().pointermove(ev({pointerType: 'touch', clientX: 305}));
  assert.equal(state.pl.vcx, vcx0, 'sotto soglia non si muove');
  cv().pointermove(ev({pointerType: 'touch', clientX: 330}));
  assert.ok(state.pl.vcx < vcx0);
  const v1 = state.pl.vcx, rm = plane.addPointerHandler({touchMove: () => true});
  cv().pointermove(ev({pointerType: 'touch', clientX: 360}));
  assert.equal(state.pl.vcx, v1); rm();
  cv().pointerup(ev({pointerType: 'touch'}));
});

test('tocco: due dita fanno zoom', () => {
  reset();
  cv().pointerdown(ev({pointerType: 'touch', pointerId: 1, clientX: 250}));
  cv().pointerdown(ev({pointerType: 'touch', pointerId: 2, clientX: 350}));
  cv().pointermove(ev({pointerType: 'touch', pointerId: 2, clientX: 450}));
  assert.ok(state.pl.vs < 2, 'le dita si allontanano: zoom in');
  cv().pointerup(ev({pointerType: 'touch', pointerId: 1})); cv().pointerup(ev({pointerType: 'touch', pointerId: 2}));
  assert.equal(plane.touches().size, 0);
});

test('pressione lunga: dopo 450 ms imposta la sonda, annullata da blocksProbe o cancelLongPress', () => {
  mock.timers.enable({apis: ['setTimeout']});
  try {
    reset(); cv().pointerdown(ev({pointerType: 'touch'})); mock.timers.tick(449); assert.equal(legacyBridge.isDot(), false);
    mock.timers.tick(1); assert.equal(legacyBridge.isDot(), true); cv().pointerup(ev({pointerType: 'touch'}));
    reset(); let blocks = true; const rm = plane.addPointerHandler({blocksProbe: () => blocks});
    cv().pointerdown(ev({pointerType: 'touch'})); mock.timers.tick(500); assert.equal(legacyBridge.isDot(), false); cv().pointerup(ev({pointerType: 'touch'}));
    blocks = false; cv().pointerdown(ev({pointerType: 'touch'})); plane.cancelLongPress(); mock.timers.tick(500);
    assert.equal(legacyBridge.isDot(), false); cv().pointerup(ev({pointerType: 'touch'})); rm();
  } finally { mock.timers.reset() }
});

test('legacy.js e root-tools.js non assegnano puntatori sul piano né usano più gli host TP/hz/pxu', () => {
  const s = readFileSync(new URL('../../src/legacy.js', import.meta.url), 'utf8');
  assert.equal(/pc\.onpointer|pc\.addEventListener\('(pointer|wheel)/.test(s), false);
  assert.equal(/RT\.(mouse|t)(Down|Move|Up)\b/.test(s), false);
  const t = readFileSync(new URL('../../src/tools/root-tools.js', import.meta.url), 'utf8');
  assert.equal(/H\.(TP|hz|pxu|lpms|cancelLP)\b/.test(t), false);
  assert.ok(/addPointerHandler\(/.test(t));
});

/* ---------- pannello del piano (T5.1b3) ---------- */
test('pannello piano: syncPanel copia valori, massimi, testi e disabilitazioni dai controlli principali', () => {
  els.it.disabled = true; els.st.disabled = true; els.pb.checked = true; els.bn.checked = false;
  legacyBridge.syncPanel();
  assert.equal(els['pl-it'].value, '20'); assert.equal(els['pl-it'].max, '40'); assert.equal(els['pl-itv'].textContent, '20');
  assert.equal(els['pl-pb'].checked, true); assert.equal(els['pl-bn'].checked, false); assert.equal(els['pl-pp'].value, 'a');
  assert.equal(els['pl-lv'].max, '9'); assert.equal(els['pl-lvv'].textContent, '3');
  assert.equal(els['pl-it'].disabled, true); assert.equal(els['pl-st'].disabled, true); assert.equal(els['pl-rs'].disabled, false);
  els.it.disabled = false; els.st.disabled = false;
});

test('pannello piano: modificare la copia aggiorna il controllo originale, lancia l’evento e risincronizza', () => {
  seen.sync = 0; els.it.dispatched.length = 0;
  els['pl-it'].value = '7'; els['pl-it'].h.input();
  assert.equal(els.it.value, '7'); assert.deepEqual(els.it.dispatched, ['input']); assert.equal(seen.sync, 1);
  els['pl-pb'].checked = false; els['pl-pb'].h.change();
  assert.equal(els.pb.checked, false); assert.deepEqual(els.pb.dispatched, ['change']); assert.equal(seen.sync, 2);
  els.pb.checked = true; els.it.value = '20';
});

test('pannello piano: i pulsanti copia inoltrano il clic, «Vista intera» usa la funzione condivisa', () => {
  seen.sync = 0; seen.vi = 0; let n = 0; els.fit.click = () => { n++ };
  els['pl-fit'].onclick(); assert.equal(n, 1); assert.equal(seen.sync, 1);
  els['pl-vi'].onclick(); els['pl-vi2'].onclick(); assert.equal(seen.vi, 2); assert.equal(seen.sync, 3);
});

test('pannello piano: apertura sulla pagina «Newton» se i bacini sono attivi, altrimenti «Generale»; chiusura', () => {
  const panel = els['plan-panel'];
  els.bn.checked = false; els['toggle-plan'].onclick();
  assert.equal(panel.classList.contains('open'), true); assert.deepEqual(pages.map(d => d.hidden), [false, true]);
  assert.deepEqual(segs.map(b => b.attrs['aria-checked']), [true, false]);
  els['toggle-plan'].onclick(); assert.equal(panel.classList.contains('open'), false);
  els.bn.checked = true; els['toggle-plan'].onclick();
  assert.deepEqual(pages.map(d => d.hidden), [true, false]); assert.deepEqual(segs.map(b => b.attrs['aria-checked']), [false, true]);
  segs[0].onclick(); assert.deepEqual(pages.map(d => d.hidden), [false, true]);
  els['close-plan'].onclick(); assert.equal(panel.classList.contains('open'), false);
  els.bn.checked = false;
});
