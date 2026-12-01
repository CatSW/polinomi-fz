/**
 * state.test.mjs — test Node di core/state.js (stato, setPoly, patch, getAnalysis, storico a 1 livello)
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Riferimento: .ai-context/docs/core-contract.md (§1 stato, §2 setPoly e storico, §3 patch).
 * Valori attesi calcolati a mano: z³−z (estremi in ±1/√3, valore critico 2/(3√3)) e (z−1)²(z+1).
 */
import test, {beforeEach, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {types} from 'node:util';
import {bus, registerView, mountView, flushDraw, registerTool, enterTool, leaveTool, resetKernel} from '../../src/core/kernel.js';
import {state, setPoly, patch, getAnalysis, history, resetState} from '../../src/core/state.js';
import {effDeg, coList, rtsC, groupRoots, flatten} from '../../src/core/poly-math.js';

const co = o => { const a = Array(9).fill(0); for (const [k, v] of Object.entries(o)) a[k] = v; return a; };
const Z = () => co({});
const A = {K: co({0: -1, 2: 1}), KJ: Z()};                 // z² − 1
const B = {K: co({0: -2, 2: 2}), KJ: Z()};                 // 2(z² − 1): B = 2·A
const C = {K: co({0: 3, 3: 1}), KJ: Z()};                  // z³ + 3
const D = {K: co({1: -1, 3: 1}), KJ: Z()};                 // z³ − z
const E = {K: co({0: 1, 1: -1, 2: -1, 3: 1}), KJ: Z()};    // (z−1)²(z+1)
const load = p => setPoly(p, {history: false, source: 'load'});

const saved = {};
let queue, drawLog, events;
beforeEach(() => {
  saved.raf = globalThis.requestAnimationFrame;
  resetKernel(); resetState();
  queue = [];
  globalThis.requestAnimationFrame = f => { queue.push(f); return queue.length; };
  drawLog = [];
  registerView('v', {mount() {}, resize() {}, draw: (r, o) => drawLog.push([r, o])});
  mountView('v', {clientWidth: 1, clientHeight: 1});
  events = [];
  for (const n of ['poly:changed', 'view:changed', 'history:changed']) bus.on(n, p => events.push([n, p]));
});
afterEach(() => {
  if (saved.raf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = saved.raf;
  resetKernel(); resetState();
});
const names = () => events.map(e => e[0]);
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} ≠ ${b}`);

test('state · forma iniziale secondo il contratto; oggetti semplici, nessun Proxy', () => {
  assert.deepEqual(Object.keys(state), ['poly', 's3', 'pl', 'sec', 'ui']);
  assert.equal(state.poly.K.length, 9); assert.equal(state.poly.KJ.length, 9); assert.equal(state.poly.version, 0);
  assert.deepEqual(Object.keys(state.pl), ['vcx', 'vcy', 'vs', 'mode', 'IT', 'pbs', 'START', 'probe']);
  assert.deepEqual(Object.keys(state.sec), ['SECV', 'SM', 'SD', 'STH', 'SRE', 'SIM', 'SP', 'rzoom', 'rx']);
  assert.deepEqual(Object.keys(state.s3.gfx), ['SMO', 'LU', 'LD', 'SXU', 'SXD', 'IU', 'IBU', 'ID', 'IBD', 'LMK', 'MAT']);
  assert.deepEqual(state.ui, {tool: null, fs: null, layout: '', mobile: false, scrollLock: false, draftOpen: false});
  for (const o of [state, state.poly, state.s3, state.s3.gfx, state.pl, state.sec, state.ui]) assert.equal(types.isProxy(o), false);
});

test('setPoly · copia i coefficienti, non muta mai gli array precedenti, version++', () => {
  const inK = D.K.slice(), inKJ = D.KJ.slice();
  const oldK = state.poly.K, oldSnap = oldK.slice();
  setPoly({K: inK, KJ: inKJ}, {history: false});
  assert.notEqual(state.poly.K, inK);
  assert.deepEqual(state.poly.K, D.K);
  inK[1] = 99;
  assert.deepEqual(state.poly.K, D.K, 'una modifica dell’array del chiamante non entra nello stato');
  assert.deepEqual(oldK, oldSnap, 'l’array precedente non è stato mutato sul posto');
  assert.equal(state.poly.version, 1);
  load(C); assert.equal(state.poly.version, 2);
});

test('setPoly · un solo poly:changed per chiamata con {kind, source}; poi un solo redisegno completo con rebuild', () => {
  setPoly(D, {kind: 'leading', source: 'editor', history: false});
  assert.deepEqual(events, [['poly:changed', {kind: 'leading', source: 'editor'}]]);
  assert.deepEqual(drawLog, []);
  flushDraw();
  assert.deepEqual(drawLog, [['poly:leading', {rebuild: true}]]);
  events.length = 0;
  setPoly(C, {history: false});
  assert.deepEqual(events, [['poly:changed', {kind: 'full', source: 'unknown'}]]);
});

test('setPoly · ingressi non validi lanciano e non cambiano nulla', () => {
  load(D); events.length = 0;
  const v = state.poly.version;
  assert.throws(() => setPoly({K: [1, 2, 3], KJ: Z()}), /9 numeri/);
  assert.throws(() => setPoly({K: Z()}), TypeError);
  assert.throws(() => setPoly(undefined), TypeError);
  assert.throws(() => setPoly({K: co({2: NaN}), KJ: Z()}), /non finito/);
  assert.throws(() => setPoly({K: Z(), KJ: co({0: Infinity})}), RangeError);
  assert.throws(() => setPoly(D, {kind: 'boh'}), /kind/);
  assert.throws(() => setPoly(D, {seed: {lead: [1, 0]}}), /groups/);
  assert.equal(state.poly.version, v);
  assert.deepEqual(events, []);
  assert.deepEqual(state.poly.K, D.K);
});

test('getAnalysis · z³−z: radici, gruppi, direttivo, estremi reali e valore critico calcolati a mano', () => {
  load(D);
  const a = getAnalysis();
  assert.equal(a.degree, 3);
  assert.deepEqual(a.roots.map(r => +r[0].toFixed(9)), [-1, 0, 1]);
  assert.deepEqual(a.groups.map(g => g.m), [1, 1, 1]);
  assert.deepEqual(a.lead, [1, 0]);
  const s = 1 / Math.sqrt(3), y = 2 / (3 * Math.sqrt(3));
  assert.equal(a.crit.realExtrema.length, 2);
  const [mx, mn] = a.crit.realExtrema;
  near(mx.x, -s, 'x max'); near(mx.y, y, 'y max'); assert.equal(mx.t, 'max');
  near(mn.x, s, 'x min'); near(mn.y, -y, 'y min'); assert.equal(mn.t, 'min');
  assert.deepEqual(a.crit.values, [0.3849]);
});

test('getAnalysis · (z−1)²(z+1): radice doppia in un gruppo, valore critico 32/27, minimo in z=1', () => {
  load(E);
  const a = getAnalysis();
  assert.deepEqual(a.groups.map(g => g.m), [1, 2]);
  assert.equal(a.roots.length, 3);
  assert.deepEqual(a.crit.values, [1.1852]);
  const [mx, mn] = a.crit.realExtrema;
  near(mx.x, -1 / 3, 'x max'); near(mx.y, 32 / 27, 'y max'); assert.equal(mx.t, 'max');
  near(mn.x, 1, 'x min'); near(mn.y, 0, 'y min'); assert.equal(mn.t, 'min');
});

test('getAnalysis · coefficienti non reali: nessun estremo reale ma valori critici; gradi 0 e 1: nessun punto critico', () => {
  load({K: co({2: 1}), KJ: co({0: 1})});                       // z² + i
  let a = getAnalysis();
  assert.deepEqual(a.crit.realExtrema, []);
  assert.deepEqual(a.crit.values, [1]);
  load({K: co({0: 5}), KJ: Z()});
  a = getAnalysis();
  assert.equal(a.degree, 0); assert.deepEqual(a.roots, []); assert.deepEqual(a.groups, []);
  assert.deepEqual(a.lead, [5, 0]); assert.deepEqual(a.crit, {values: [], realExtrema: []});
  load({K: co({1: 2}), KJ: Z()});
  a = getAnalysis();
  assert.equal(a.degree, 1); assert.deepEqual(a.crit, {values: [], realExtrema: []});
});

test('getAnalysis · coincide con poly-math su polinomi del golden (radici, gruppi, grado, direttivo)', () => {
  const polys = [
    [co({0: -1.12, 1: 4.22, 2: 0.28, 3: 8.5, 4: -1.75, 5: -3.86, 6: 1}), co({0: -4.27, 1: -5.44, 2: -5.2, 3: -2.61, 4: 8.96, 5: -1.6})],
    [co({7: 0.5, 8: 1}), co({0: -1.73, 7: 3.4})],
    [Z(), co({0: 2, 1: -1, 2: 1})],
    [co({0: -1, 8: 1}), Z()],
  ];
  for (const [K, KJ] of polys) {
    load({K, KJ});
    const a = getAnalysis(), exp = groupRoots(rtsC(coList(K, KJ)), K, KJ), n = effDeg(K, KJ);
    assert.deepEqual(a.groups, exp);
    assert.deepEqual(a.roots, flatten(exp));
    assert.equal(a.degree, n);
    assert.deepEqual(a.lead, [K[n], KJ[n]]);
  }
});

test('getAnalysis · memoizzata su poly.version: stessa istanza finché il polinomio non cambia; patch non la invalida', () => {
  load(D);
  const a1 = getAnalysis();
  assert.equal(getAnalysis(), a1);
  patch('pl', {vcx: 1});
  assert.equal(getAnalysis(), a1);
  load(C);
  const a2 = getAnalysis();
  assert.notEqual(a2, a1);
  assert.equal(a2.degree, 3);
  assert.equal(getAnalysis(), a2);
});

test('getAnalysis · il seme (SEEDP/SEEDA) vale per una sola analisi, viene copiato e non tocca le radici automatiche', () => {
  const sd = {groups: [{a: [1, 0], m: 2}, {a: [-1, 0], m: 1}], lead: [7, 0]};
  setPoly(E, {seed: sd, history: false});
  const a = getAnalysis();
  assert.deepEqual(a.groups, sd.groups);
  assert.notEqual(a.groups, sd.groups); assert.notEqual(a.groups[0].a, sd.groups[0].a);
  assert.deepEqual(a.lead, [7, 0]);
  assert.deepEqual(a.roots, [[1, 0], [1, 0], [-1, 0]]);
  sd.groups[0].m = 9;
  assert.equal(getAnalysis().groups[0].m, 2, 'la modifica del seme originale non entra');
  setPoly(E, {history: false});                                 // stesso polinomio, senza seme
  const b = getAnalysis();
  assert.notEqual(b.groups[1].a[0], 1, 'radici automatiche (1.0000000011…), non quelle del seme');
  assert.deepEqual(b.lead, [1, 0]);
});

test('storico · undo/redo a 1 livello, eventi history:changed solo quando cambiano canUndo/canRedo', () => {
  load(A);
  assert.equal(history.canUndo(), false); assert.equal(history.canRedo(), false);
  assert.equal(history.undo(), false); assert.equal(history.redo(), false);
  events.length = 0;
  setPoly(C, {source: 'editor'});
  assert.deepEqual(names(), ['poly:changed', 'history:changed']);
  assert.deepEqual(events[1][1], {canUndo: true, canRedo: false});
  events.length = 0;
  setPoly(D, {source: 'editor'});                               // sostituisce lo slot: nessuna variazione dei flag
  assert.deepEqual(names(), ['poly:changed']);
  assert.equal(history.undo(), true);
  assert.deepEqual(state.poly.K, C.K);                          // 1 livello: torna a C, non ad A
  assert.deepEqual(events.at(-1), ['history:changed', {canUndo: false, canRedo: true}]);
  assert.deepEqual(events.find(e => e[0] === 'poly:changed' && e[1].source === 'undo')[1], {kind: 'full', source: 'undo'});
  assert.equal(history.undo(), false);
  assert.equal(history.redo(), true);
  assert.deepEqual(state.poly.K, D.K);
  assert.equal(history.canUndo(), true); assert.equal(history.canRedo(), false);
});

test('storico · undo e redo non entrano nello storico e fanno un solo poly:changed', () => {
  load(A); setPoly(C); events.length = 0;
  history.undo();
  assert.equal(names().filter(n => n === 'poly:changed').length, 1);
  assert.equal(history.canUndo(), false);
  assert.equal(history.canRedo(), true);
});

test('storico · una nuova scrittura azzera il Redo; una scrittura identica non entra nello storico', () => {
  load(A); setPoly(C); history.undo();
  assert.equal(history.canRedo(), true);
  setPoly(D);
  assert.equal(history.canRedo(), false);
  assert.equal(history.canUndo(), true);
  history.undo(); history.redo();
  events.length = 0;
  setPoly({K: D.K.slice(), KJ: D.KJ.slice()});                  // stessi coefficienti, nessun seme
  assert.equal(history.canUndo(), true, 'lo slot Undo resta quello di prima');
  assert.deepEqual(state.poly.K, D.K);
  load(A); history.undo();                                      // nessuno slot: no-op
  const slot = [history.canUndo(), history.canRedo()];
  setPoly(A);
  assert.deepEqual([history.canUndo(), history.canRedo()], slot, 'A su A: né Undo né Redo cambiano');
});

test('storico · undo di una sola moltiplicazione scalare è kind "leading" (la vista resta ferma)', () => {
  load(A);
  setPoly(B, {kind: 'leading', source: 'editor'});              // B = 2·A
  events.length = 0;
  history.undo();
  assert.deepEqual(events[0], ['poly:changed', {kind: 'leading', source: 'undo'}]);
  history.redo();
  assert.deepEqual(events.filter(e => e[0] === 'poly:changed').at(-1)[1], {kind: 'leading', source: 'redo'});
  setPoly(C);
  history.undo();
  assert.equal(events.filter(e => e[0] === 'poly:changed').at(-1)[1].kind, 'full', 'A↔C non è scalare');
});

test('storico · preview e history:false non entrano nello storico e non lo contaminano', () => {
  load(A);
  setPoly(C, {kind: 'preview', source: 'editor'});
  setPoly(D, {kind: 'preview', source: 'editor'});
  assert.equal(history.canUndo(), false);
  setPoly(E, {source: 'editor'});                               // conferma: l’undo deve tornare ad A, non all’anteprima
  assert.equal(history.canUndo(), true);
  history.undo();
  assert.deepEqual(state.poly.K, A.K);
  load(C);                                                      // history:false
  assert.equal(history.canUndo(), false);
  assert.equal(history.canRedo(), true, 'load non tocca lo slot Redo');
});

test('storico · root-move azzera solo il Redo (come il monolite) e non sostituisce lo slot Undo', () => {
  load(A); setPoly(C);
  setPoly(D, {kind: 'root-move', source: 'tool:move'});
  assert.equal(history.canUndo(), true);
  history.undo();
  assert.deepEqual(state.poly.K, A.K, 'l’Undo ripristina lo stato prima della conferma, non prima del trascinamento');
  assert.equal(history.canRedo(), true);
  setPoly(C, {kind: 'root-move'});
  assert.equal(history.canRedo(), false);
  assert.equal(history.canUndo(), false);
});

test('storico · il seme (pagine radice scelte dall’utente) sopravvive a undo e redo', () => {
  const sd = {groups: [{a: [1, 0], m: 2}, {a: [-1, 0], m: 1}], lead: [1, 0]};
  setPoly(E, {seed: sd, history: false});
  setPoly(C);                                                   // l’analisi di E non è mai stata calcolata
  history.undo();
  assert.deepEqual(getAnalysis().groups, sd.groups);            // esatte: non 1.0000000011 dell’analisi automatica
  history.redo();
  assert.equal(getAnalysis().degree, 3);
  assert.deepEqual(state.poly.K, C.K);
});

test('storico · il seme calcolato dall’analisi viene conservato anche dopo un’anteprima', () => {
  load(E);
  const g = getAnalysis().groups;
  setPoly(C, {kind: 'preview'});
  getAnalysis();
  setPoly(D);
  history.undo();
  assert.deepEqual(state.poly.K, E.K);
  assert.deepEqual(getAnalysis().groups, g);
});

test('patch · applica, valida le chiavi (senza applicazioni parziali), emette view:changed e chiede il disegno', () => {
  patch('pl', {vcx: 0.5, probe: [1, 2]}, {source: 'plane'});
  assert.equal(state.pl.vcx, 0.5); assert.deepEqual(state.pl.probe, [1, 2]);
  assert.deepEqual(events, [['view:changed', {slice: 'pl', keys: ['vcx', 'probe'], source: 'plane'}]]);
  flushDraw();
  assert.deepEqual(drawLog, [['view:pl', {rebuild: false}]]);
  assert.throws(() => patch('zz', {a: 1}), /fetta sconosciuta/);
  assert.throws(() => patch('pl', {vcx: 9, nope: 1}), /pl\.nope/);
  assert.equal(state.pl.vcx, 0.5, 'nessuna applicazione parziale');
  assert.throws(() => patch('pl', [1]), TypeError);
  assert.throws(() => patch('pl', null), TypeError);
});

test('patch · source di default, fetta vuota senza eventi, ui senza redisegno, gfx fuso chiave per chiave', () => {
  events.length = 0;
  patch('sec', {SM: 3});
  assert.equal(events[0][1].source, 'patch');
  events.length = 0;
  patch('sec', {});
  assert.deepEqual(events, []);
  flushDraw(); drawLog.length = 0;                              // smaltisce il disegno chiesto dal patch di sec
  patch('ui', {mobile: true, layout: 'g3'});
  flushDraw();
  assert.deepEqual(drawLog, [], 'la fetta ui non ridisegna');
  assert.equal(state.ui.mobile, true);
  patch('s3', {gfx: {SMO: true}});
  patch('s3', {gfx: {LU: 1}});
  assert.equal(state.s3.gfx.SMO, true); assert.equal(state.s3.gfx.LU, 1); assert.equal(state.s3.gfx.LD, null);
  assert.throws(() => patch('s3', {gfx: {XX: 1}}), /gfx\.XX/);
  assert.throws(() => patch('s3', {gfx: 5}), TypeError);
  assert.throws(() => patch('ui', {gfx: {}}), /ui\.gfx/);
});

test('state · ui.tool rispecchia il registro strumenti del kernel', () => {
  const T = () => ({canEnter: () => true, enter() {}, leave() {}});
  registerTool('pick', T()); registerTool('move', T());
  enterTool('pick');
  assert.equal(state.ui.tool, 'pick');
  enterTool('move');
  assert.equal(state.ui.tool, 'move');
  leaveTool();
  assert.equal(state.ui.tool, null);
  assert.deepEqual(events.filter(e => e[0] === 'view:changed').at(-1)[1], {slice: 'ui', keys: ['tool'], source: 'kernel'});
});

test('state · resetState riporta tutto alle condizioni iniziali', () => {
  load(D); setPoly(C); patch('pl', {vcx: 1});
  resetKernel(); resetState();
  assert.equal(state.poly.version, 0); assert.equal(state.pl.vcx, null);
  assert.equal(history.canUndo(), false);
  assert.equal(getAnalysis().degree, 0);
});
