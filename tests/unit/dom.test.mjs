/**
 * tests/unit/dom.test.mjs — shared/dom.js (ev, sl, ck, sel) con DOM finto: valore, stato ed eventi, nessun evento se il valore è già quello o è undefined.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Esecuzione: node --test tests/unit/dom.test.mjs
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';

const log = [];
const els = {};
const mk = id => ({id, value: '', checked: false, dispatchEvent(e) { log.push([id, e.type, e.bubbles]); }});
globalThis.document = {getElementById: id => (els[id] ??= mk(id))};
globalThis.Event = class { constructor(type, o = {}) { this.type = type; this.bubbles = !!o.bubbles; } };
const {ev, sl, ck, sel} = await import('../../src/shared/dom.js');

test('ev: emette un evento che risale dal controllo', () => {
  log.length = 0; ev('a', 'change'); assert.deepEqual(log, [['a', 'change', true]]);
});

test('sl: scrive il valore (anche non stringa) ed emette input', () => {
  log.length = 0; sl('r', 2.5); assert.equal(els.r.value, 2.5); assert.deepEqual(log, [['r', 'input', true]]);
  log.length = 0; sl('r', 2.5); assert.deepEqual(log, [['r', 'input', true]]);              // sl emette sempre
});

test('ck: imposta ed emette change solo se v è definito e diverso', () => {
  log.length = 0; ck('c1', true); assert.equal(els.c1.checked, true); assert.deepEqual(log, [['c1', 'change', true]]);
  log.length = 0; ck('c1', true); ck('c1', undefined); assert.deepEqual(log, []);
  ck('c1', false); assert.equal(els.c1.checked, false); assert.deepEqual(log, [['c1', 'change', true]]);
});

test('sel: imposta ed emette change solo se v è definito e diverso dal valore', () => {
  log.length = 0; sel('s1', 'att'); assert.equal(els.s1.value, 'att'); assert.deepEqual(log, [['s1', 'change', true]]);
  log.length = 0; sel('s1', 'att'); sel('s1', undefined); assert.deepEqual(log, []);
  sel('s1', 'oi'); assert.equal(els.s1.value, 'oi'); assert.equal(log.length, 1);
});
