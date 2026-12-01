/**
 * kernel.test.mjs — test Node di core/kernel.js (bus, disegno coalescente, registri, servizi, utilità DOM)
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Riferimento: .ai-context/docs/core-contract.md (§4 eventi, §4b disegno, §5 registri).
 * DOM, ResizeObserver e requestAnimationFrame sono finti: il kernel li legge da globalThis alla chiamata.
 */
import test, {beforeEach, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {bus, requestDraw, flushDraw, registerView, mountView, unmountView, registerTool, enterTool, leaveTool,
  registerPersist, listPersist, provide, use, $, css, dpr, resetKernel} from '../../src/core/kernel.js';

const saved = {};
let queue, errors;
beforeEach(() => {
  for (const k of ['requestAnimationFrame', 'ResizeObserver', 'document', 'getComputedStyle', 'devicePixelRatio']) saved[k] = globalThis[k];
  resetKernel();
  queue = [];
  globalThis.requestAnimationFrame = f => { queue.push(f); return queue.length; };
  errors = [];
  saved.error = console.error;
  console.error = (...a) => errors.push(a);
});
afterEach(() => {
  console.error = saved.error;
  for (const k of ['requestAnimationFrame', 'ResizeObserver', 'document', 'getComputedStyle', 'devicePixelRatio']) {
    if (saved[k] === undefined) delete globalThis[k]; else globalThis[k] = saved[k];
  }
  resetKernel();
});
const frame = () => queue.splice(0).forEach(f => f());
const EL = {clientWidth: 400, clientHeight: 300};
function mk(log, name) {
  return {
    mount: c => log.push(['mount', name, c]),
    resize: (w, h, d) => log.push(['resize', name, w, h, d]),
    draw: (r, o) => log.push(['draw', name, r, o]),
    dispose: () => log.push(['dispose', name]),
  };
}
function mounted(log, ...names) { for (const n of names) { registerView(n, mk(log, n)); mountView(n, EL); } log.length = 0; }

test('bus · on/emit/off, ordine di registrazione e payload', () => {
  const got = [];
  const off1 = bus.on('x', p => got.push(['a', p]));
  bus.on('x', p => got.push(['b', p]));
  bus.emit('x', {n: 1});
  assert.deepEqual(got, [['a', {n: 1}], ['b', {n: 1}]]);
  off1(); off1();
  got.length = 0;
  bus.emit('x', 2);
  assert.deepEqual(got, [['b', 2]]);
  bus.emit('nessuno', 1);
  assert.throws(() => bus.on('x', 5), TypeError);
});

test('bus · la stessa funzione registrata due volte ha due sottoscrizioni indipendenti', () => {
  let n = 0;
  const f = () => n++;
  const o1 = bus.on('x', f); bus.on('x', f);
  bus.emit('x'); assert.equal(n, 2);
  o1(); bus.emit('x'); assert.equal(n, 3);
});

test('bus · un listener che lancia non ferma gli altri; uno rimosso durante emit non viene chiamato', () => {
  const got = [];
  let offB;
  bus.on('x', () => { got.push('a'); offB(); });
  offB = bus.on('x', () => got.push('b'));
  bus.on('y', () => { throw new Error('boom'); });
  bus.on('y', () => got.push('dopo-errore'));
  bus.emit('x'); bus.emit('y');
  assert.deepEqual(got, ['a', 'dopo-errore']);
  assert.equal(errors.length, 1);
});

test('requestDraw · coalesce: un solo draw per vista per frame; reason = ultima, rebuild = OR', () => {
  const log = []; mounted(log, 'plane', 'section');
  requestDraw('plane', {reason: 'a'}); requestDraw('plane', {rebuild: true, reason: 'b'}); requestDraw('plane', {reason: 'c'});
  assert.equal(queue.length, 1, 'un solo frame pianificato');
  assert.deepEqual(log, [], 'nulla prima del frame');
  frame();
  assert.deepEqual(log, [['draw', 'plane', 'c', {rebuild: true}]]);
  frame();
  assert.equal(log.length, 1);
});

test('requestDraw · all disegna tutte le viste montate, nell’ordine di registrazione; le non montate no', () => {
  const log = [];
  registerView('b', mk(log, 'b')); registerView('a', mk(log, 'a')); registerView('c', mk(log, 'c'));
  mountView('b', EL); mountView('a', EL); log.length = 0;
  requestDraw('all', {rebuild: true, reason: 'poly:full'});
  requestDraw('a', {reason: 'solo-a'});
  frame();
  assert.deepEqual(log, [['draw', 'b', 'poly:full', {rebuild: true}], ['draw', 'a', 'solo-a', {rebuild: true}]]);
});

test('requestDraw · una richiesta fatta durante il disegno va al frame successivo', () => {
  const log = [];
  let once = true;
  registerView('v', {mount() {}, resize() {}, draw(r) { log.push(r); if (once) { once = false; requestDraw('v', {reason: 'secondo'}); } }});
  mountView('v', EL);
  requestDraw('v', {reason: 'primo'});
  frame();
  assert.deepEqual(log, ['primo']);
  assert.equal(queue.length, 1);
  frame();
  assert.deepEqual(log, ['primo', 'secondo']);
});

test('requestDraw · flushDraw esegue subito; il frame già pianificato non ridisegna', () => {
  const log = []; mounted(log, 'v');
  requestDraw('v', {reason: 'x'});
  flushDraw();
  assert.equal(log.length, 1);
  frame();
  assert.equal(log.length, 1);
  flushDraw();                                  // nulla in attesa: no-op
  assert.equal(log.length, 1);
});

test('requestDraw · un draw che lancia non ferma le altre viste; errore su console e ui:message', () => {
  const log = [], msgs = [];
  registerView('rotta', {mount() {}, resize() {}, draw() { throw new Error('GL perso'); }});
  registerView('ok', mk(log, 'ok'));
  mountView('rotta', EL); mountView('ok', EL); log.length = 0;
  bus.on('ui:message', m => msgs.push(m));
  requestDraw('all'); frame();
  assert.equal(log.length, 1);
  assert.equal(errors.length, 1);
  assert.deepEqual(msgs, [{text: 'draw rotta: GL perso', level: 'error'}]);
});

test('requestDraw · target non valido lancia; senza requestAnimationFrame usa setTimeout', async () => {
  assert.throws(() => requestDraw(''), TypeError);
  assert.throws(() => requestDraw(undefined), TypeError);
  delete globalThis.requestAnimationFrame;
  const log = []; mounted(log, 'v');
  requestDraw('v');
  assert.equal(log.length, 0);
  await new Promise(r => setTimeout(r, 15));
  assert.equal(log.length, 1);
});

test('registerView · validazione e duplicati', () => {
  assert.throws(() => registerView('', mk([], 'x')), TypeError);
  assert.throws(() => registerView('v', {mount() {}, resize() {}}), /draw/);
  assert.throws(() => registerView('v', {mount() {}, resize() {}, draw() {}, dispose: 3}), /dispose/);
  registerView('v', mk([], 'v'));
  assert.throws(() => registerView('v', mk([], 'v')), /già registrata/);
});

test('mountView · ctx con el, bus, $, registerPersist più i campi extra; errori su vista ignota o già montata', () => {
  const log = [];
  registerView('v', mk(log, 'v'));
  const extra = {state: {s: 1}};
  mountView('v', EL, extra);
  const ctx = log[0][2];
  assert.equal(ctx.el, EL); assert.equal(ctx.bus, bus); assert.equal(ctx.$, $); assert.equal(ctx.state, extra.state);
  assert.equal(typeof ctx.registerPersist, 'function');
  ctx.registerPersist('v', {version: 1, get: () => ({}), set() {}});
  assert.deepEqual(listPersist().map(e => e.key), ['v']);
  assert.throws(() => mountView('v', EL), /già montata/);
  assert.throws(() => mountView('zzz', EL), /sconosciuta/);
});

test('unmountView · chiama dispose e la vista non viene più disegnata', () => {
  const log = []; mounted(log, 'v');
  unmountView('v');
  assert.deepEqual(log, [['dispose', 'v']]);
  requestDraw('v'); frame();
  assert.equal(log.length, 1);
  unmountView('v'); unmountView('zzz');          // idempotenti
  assert.equal(log.length, 1);
});

test('osservatore di dimensioni · resize + size:changed + redisegno; nessun evento se le misure non cambiano', () => {
  const made = [];
  globalThis.ResizeObserver = class { constructor(cb) { this.cb = cb; this.off = false; made.push(this); } observe(el) { this.el = el; } disconnect() { this.off = true; } };
  globalThis.devicePixelRatio = 2;
  const log = [], ev = [];
  bus.on('size:changed', e => ev.push(e));
  const el = {clientWidth: 447, clientHeight: 447};
  registerView('plane', mk(log, 'plane'));
  mountView('plane', el); log.length = 0;
  assert.equal(made.length, 1); assert.equal(made[0].el, el);
  made[0].cb();
  assert.deepEqual(log, [['resize', 'plane', 447, 447, 2]]);
  assert.deepEqual(ev, [{view: 'plane', w: 447, h: 447, dpr: 2}]);
  frame();
  assert.deepEqual(log[1], ['draw', 'plane', 'size', {rebuild: false}]);
  made[0].cb(); frame();
  assert.equal(ev.length, 1, 'stesse misure: niente di nuovo');
  el.clientWidth = 500; made[0].cb();
  assert.equal(ev.length, 2);
  globalThis.devicePixelRatio = 1; made[0].cb();
  assert.equal(ev.length, 3, 'cambia solo il dpr');
  unmountView('plane');
  assert.equal(made[0].off, true);
});

test('osservatore di dimensioni · senza ResizeObserver il montaggio funziona lo stesso', () => {
  delete globalThis.ResizeObserver;
  const log = []; mounted(log, 'v');
  requestDraw('v'); frame();
  assert.equal(log.length, 1);
});

test('strumenti · mutua esclusione: enter chiama prima leave dell’attivo; un solo tool:changed per passaggio', () => {
  const log = [], ev = [];
  const T = n => ({canEnter: () => true, enter: a => log.push(['enter', n, a]), leave: () => log.push(['leave', n])});
  registerTool('pick', T('pick')); registerTool('move', T('move'));
  bus.on('tool:changed', e => ev.push(e));
  assert.equal(enterTool('pick', {x: 1}), true);
  assert.equal(enterTool('move'), true);
  assert.deepEqual(log, [['enter', 'pick', {x: 1}], ['leave', 'pick'], ['enter', 'move', undefined]]);
  assert.deepEqual(ev, [{from: null, to: 'pick'}, {from: 'pick', to: 'move'}]);
  assert.equal(leaveTool(), true);
  assert.equal(leaveTool(), false);
  assert.deepEqual(ev[2], {from: 'move', to: null});
});

test('strumenti · stesso strumento = no-op; canEnter false lascia attivo l’altro; errori', () => {
  const log = [], ev = [];
  registerTool('a', {canEnter: () => true, enter: () => log.push('enter a'), leave: () => log.push('leave a')});
  let ok = false;
  registerTool('b', {canEnter: () => ok, enter: () => log.push('enter b'), leave() {}});
  bus.on('tool:changed', e => ev.push(e));
  enterTool('a'); enterTool('a');
  assert.deepEqual(log, ['enter a']);
  assert.equal(enterTool('b'), false);
  assert.deepEqual(log, ['enter a'], 'a resta attivo');
  assert.equal(ev.length, 1);
  assert.throws(() => enterTool('zzz'), /sconosciuto/);
  assert.throws(() => registerTool('a', {canEnter() {}, enter() {}, leave() {}}), /già registrato/);
  assert.throws(() => registerTool('c', {canEnter() {}, enter() {}}), /leave/);
});

test('strumenti · se enter() lancia, nessuno strumento risulta attivo', () => {
  const ev = [];
  registerTool('a', {canEnter: () => true, enter() {}, leave() {}});
  registerTool('rotto', {canEnter: () => true, enter() { throw new Error('no'); }, leave() {}});
  bus.on('tool:changed', e => ev.push(e));
  enterTool('a');
  assert.throws(() => enterTool('rotto'), /no/);
  assert.deepEqual(ev, [{from: null, to: 'a'}, {from: 'a', to: null}]);
  assert.equal(leaveTool(), false);
});

test('registerPersist · validazione, duplicati, ordine di registrazione', () => {
  const g = () => ({}), s = () => {};
  registerPersist('s3', {version: 1, get: g, set: s});
  registerPersist('pl', {version: 2, get: g, set: s});
  assert.deepEqual(listPersist().map(e => [e.key, e.version]), [['s3', 1], ['pl', 2]]);
  assert.throws(() => registerPersist('s3', {version: 1, get: g, set: s}), /già registrata/);
  assert.throws(() => registerPersist('x', {version: 1.5, get: g, set: s}), /version/);
  assert.throws(() => registerPersist('x', {version: 1, get: g}), /set/);
  assert.throws(() => registerPersist('', {version: 1, get: g, set: s}), TypeError);
});

test('provide / use · servizi tra moduli', () => {
  const api = {toComplex: () => [0, 0]};
  provide('plane', api);
  assert.equal(use('plane'), api);
  assert.throws(() => provide('plane', {}), /già fornito/);
  assert.throws(() => use('editor'), /non disponibile/);
});

test('$, css, dpr · risolti alla chiamata; css è in cache e ricade su #777', () => {
  const ids = {mn: {id: 'mn'}};
  globalThis.document = {getElementById: id => ids[id] || null, documentElement: {}};
  assert.equal($('mn'), ids.mn); assert.equal($('zz'), null);
  let calls = 0;
  const vars = {'--ac': ' #1e90ff '};
  globalThis.getComputedStyle = () => { calls++; return {getPropertyValue: v => vars[v] || ''}; };
  assert.equal(css('--ac'), '#1e90ff');
  assert.equal(css('--ac'), '#1e90ff');
  assert.equal(calls, 1, 'seconda lettura dalla cache');
  assert.equal(css('--manca'), '#777');
  delete globalThis.devicePixelRatio;
  assert.equal(dpr(), 1);
  globalThis.devicePixelRatio = 1.5;
  assert.equal(dpr(), 1.5);
});

test('resetKernel · svuota registri e coda', () => {
  const log = []; mounted(log, 'v');
  provide('s', {}); registerPersist('k', {version: 1, get() {}, set() {}});
  registerTool('t', {canEnter: () => true, enter() {}, leave() {}}); enterTool('t');
  bus.on('x', () => log.push('x'));
  requestDraw('v');
  resetKernel();
  assert.throws(() => use('s')); assert.deepEqual(listPersist(), []);
  assert.throws(() => enterTool('t'));
  bus.emit('x'); frame();
  assert.deepEqual(log, []);
  registerView('v', mk(log, 'v'));                // di nuovo registrabile
});
