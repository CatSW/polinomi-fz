/* T3.1: servizio `section` (plane, curve3D) e geometria della sezione. Solo Node, nessun DOM: il disegno è coperto da golden e dagli scenari e2e. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {state, setPoly} from '../../src/core/state.js';
import {use} from '../../src/core/kernel.js';
import '../../src/views/section/section.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≉ ${b}`);
const z = n => Array(n).fill(0);

function setup(sec) {
  setPoly({K: [-1, 0, 0, 1, 0, 0, 0, 0, 0], KJ: z(9)}, {history: false, source: 'test'});      // z³ − 1
  Object.assign(state.s3, {R: 1.8, cx3: 0, cy3: 0});
  Object.assign(state.sec, {SECV: true, SRE: true, SIM: true, SM: 'A', SD: 0, STH: 0, rzoom: false, rx: null,
    SP: [{k: null, n: 0, x: -1, y: 0}, {k: null, n: 0, x: 1, y: 0}]}, sec);
}

test('il servizio section è fornito dal modulo, senza import da parte di chi lo usa', () => {
  const s = use('section');
  assert.equal(typeof s.plane, 'function');
  assert.equal(typeof s.curve3D, 'function');
});

test('plane(): asse reale e piano obliquo', () => {
  setup({});
  assert.deepEqual(use('section').plane(), {u: [1, 0], d: 0, thetaDeg: 0});
  setup({SD: 0.7, STH: 90});
  const p = use('section').plane();
  near(p.u[0], 0); near(p.u[1], 1); assert.equal(p.d, 0.7); assert.equal(p.thetaDeg, 90);
});

test('curve3D() sull\'asse reale: 161 campioni uniformi più le radici sulla retta, ordinati per t', () => {
  setup({});
  const c = use('section').curve3D();
  assert.equal(c.t0, 0); near(c.tm, 1.8);
  const nroots = c.roots.length;
  assert.equal(c.pts.length, 161 + nroots);
  assert.equal(nroots, 1);                                   // z³ − 1 ha una sola radice reale, z = 1
  near(c.roots[0], 1, 1e-6);
  for (let i = 1; i < c.pts.length; i++) assert.ok(c.pts[i].t >= c.pts[i - 1].t);
  assert.deepEqual(c.pts.filter(q => q.k >= 0).map(q => q.k), Array.from({length: 161}, (_, k) => k));
  assert.equal(c.pts.filter(q => q.k < 0).length, nroots);
  near(c.pts[0].t, -1.8); near(c.pts[c.pts.length - 1].t, 1.8);
});

test('curve3D(): i punti stanno sulla retta z(t)=u·(t+i·d) e portano f(z)', () => {
  setup({SD: 0.7, STH: 30});
  const c = use('section').curve3D(), a = 30 * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  near(c.tm, Math.sqrt(1.8 * 1.8 - 0.7 * 0.7));
  for (const q of c.pts) {
    near(q.x, q.t * cs - 0.7 * sn); near(q.y, q.t * sn + 0.7 * cs);
    const x = q.x, y = q.y;                                   // f = z³ − 1
    near(q.re, x * x * x - 3 * x * y * y - 1, 1e-9); near(q.im, 3 * x * x * y - y * y * y, 1e-9);
  }
});

test('curve3D(): retta fuori dal disco di raggio R → semilunghezza 0, nessuna radice, 161 campioni coincidenti', () => {
  setup({SD: 9, STH: 10});
  const c = use('section').curve3D();
  assert.equal(c.tm, 0); assert.equal(c.roots.length, 0); assert.equal(c.pts.length, 161);
  assert.ok(c.pts.every(q => q.t === c.t0));
});

test('curve3D(): il centro della vista sposta t0 lungo la retta', () => {
  setup({}); state.s3.cx3 = 0.5;
  const c = use('section').curve3D();
  near(c.t0, 0.5); near(c.pts[0].t, 0.5 - c.tm);
});
