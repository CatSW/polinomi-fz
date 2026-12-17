/**
 * tests/unit/layout-zoom.test.mjs — resetPageZoom di layout.js (v3.3): ripristino della scala della pagina dopo lo schermo intero.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {resetPageZoom} from '../../src/layout/layout.js';

const mk = (scale, content = 'width=device-width, initial-scale=1, viewport-fit=cover') => {
  const attrs = {content}, log = [], timers = [];
  const meta = {getAttribute: k => attrs[k], setAttribute: (k, v) => { attrs[k] = v; log.push(v); }};
  const doc = {querySelector: q => q === 'meta[name="viewport"]' ? meta : null};
  const win = {visualViewport: scale === undefined ? undefined : {scale}, setTimeout: f => { timers.push(f); return timers.length; }};
  return {doc, win, attrs, log, timers};
};

test('scala 1: nessuna azione', () => {
  const t = mk(1);
  assert.equal(resetPageZoom(t.win, t.doc), false);
  assert.equal(t.log.length, 0);
});

test('pagina ingrandita: blocca la scala poi ripristina il meta originale', () => {
  const t = mk(1.07), orig = t.attrs.content;
  assert.equal(resetPageZoom(t.win, t.doc), true);
  assert.match(t.attrs.content, /maximum-scale=1$/);
  assert.equal(resetPageZoom(t.win, t.doc), false, 'un ripristino alla volta');
  t.timers[0]();
  assert.equal(t.attrs.content, orig);
  assert.equal(resetPageZoom(t.win, t.doc), true, 'di nuovo possibile dopo il ripristino');
  t.timers[1]();
  assert.equal(t.attrs.content, orig);
});

test('visualViewport assente: tenta comunque il ripristino', () => {
  const t = mk(undefined), orig = t.attrs.content;
  assert.equal(resetPageZoom(t.win, t.doc), true);
  t.timers[0]();
  assert.equal(t.attrs.content, orig);
});

test('senza meta viewport: nessuna azione', () => {
  const t = mk(1.2);
  assert.equal(resetPageZoom(t.win, {querySelector: () => null}), false);
});
