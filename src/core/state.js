/**
 * core/state.js — nucleo L1: stato condiviso, scrittura del polinomio, analisi memoizzata, storico a 1 livello.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: unico punto di scrittura di state.poly (setPoly); patch() per le fette altrui; getAnalysis() memoizzato.
 * @reads: poly.K, poly.KJ, poly.version  @writes: poly.* (solo setPoly/history), s3/pl/sec/ui (solo patch), ui.tool (da tool:changed)
 * @emits: poly:changed, view:changed, history:changed  @listens: tool:changed
 * @provides / @uses: nessuno
 * Import: ./kernel.js (bus, requestDraw), ./poly-math.js (F, coList, rtsC, groupRoots, flatten, scalarMult)
 * Id DOM posseduti: nessuno
 * Export: state, setPoly, patch, getAnalysis, history, resetState
 * Valori iniziali delle fette s3/pl/sec: null; li impostano i proprietari (default del monolite: T2.3 e passi di vista).
 * L'analisi legge il polinomio corrente; il seme (opts.seed) vale solo per la chiamata che lo fornisce.
 */
import {bus, requestDraw} from './kernel.js';
import {F as evalF, coList, rtsC, groupRoots, flatten, scalarMult} from './poly-math.js';

const SLICES = {
  s3: ['R', 'hs', 'yoff', 'lv', 'polar', 'half', 'upm', 'pph', 'cont', 'lg', 'showR', 'auto', 'anim', 'yaw', 'pitch', 'zoom', 'cx3', 'cy3', 'gfx'],
  pl: ['vcx', 'vcy', 'vs', 'mode', 'IT', 'pbs', 'START', 'probe'],
  sec: ['SECV', 'SM', 'SD', 'STH', 'SRE', 'SIM', 'SP', 'rzoom', 'rx'],
  ui: ['tool', 'fs', 'layout', 'mobile', 'scrollLock', 'draftOpen'],
};
const GFX = ['SMO', 'LU', 'LD', 'SXU', 'SXD', 'IU', 'IBU', 'ID', 'IBD', 'LMK', 'MAT'];
const KINDS = ['full', 'leading', 'root-move', 'preview'];

const nulls = keys => Object.fromEntries(keys.map(k => [k, null]));
const zeros = () => Array(9).fill(0);
function fresh() {
  return {
    poly: {K: zeros(), KJ: zeros(), version: 0},
    s3: {...nulls(SLICES.s3.filter(k => k !== 'gfx')), gfx: nulls(GFX)},
    pl: nulls(SLICES.pl),
    sec: nulls(SLICES.sec),
    ui: {tool: null, fs: null, layout: '', mobile: false, scrollLock: false, draftOpen: false},
  };
}
export const state = fresh();

/* ---- helper ---- */
const clonePages = g => g.map(q => ({a: q.a.slice(), m: q.m}));
const cloneSeed = s => s ? {groups: clonePages(s.groups), lead: s.lead ? s.lead.slice() : null} : null;
const sameCo = (a, b, c, d) => a.every((v, k) => v === c[k] && b[k] === d[k]);
const seedKey = s => JSON.stringify([s.groups, s.lead]);

function checkCo(a, name) {
  if (!Array.isArray(a) || a.length !== 9) throw new TypeError(`setPoly: ${name} deve essere un array di 9 numeri`);
  for (const v of a) if (typeof v !== 'number' || !Number.isFinite(v)) throw new RangeError(`setPoly: ${name} contiene un valore non finito`);
  return a.slice();
}

/* ---- analisi memoizzata su poly.version ---- */
let analysis = null, analysisVersion = -1;
let seed = null;                                     // seme in attesa (SEEDP/SEEDA): consumato dal primo getAnalysis
let base = {K: zeros(), KJ: zeros(), seed: null, version: 0};   // ultimo polinomio non-preview: ciò che lo storico salva

export function getAnalysis() {
  const {K, KJ, version} = state.poly;
  if (analysis && analysisVersion === version) return analysis;
  const co = coList(K, KJ), n = co.length - 1;
  const sd = seed;
  seed = null;
  const groups = sd ? sd.groups : groupRoots(rtsC(co), K, KJ);
  const lead = sd && sd.lead ? sd.lead : [K[n], KJ[n]];
  /* punti critici: radici di f' (stessa logica del monolite) */
  const cr = n > 1 ? rtsC(co.slice(0, -1).map((c, k) => [c[0] * (n - k), c[1] * (n - k)])) : [];
  const F0 = x => evalF(K, KJ, x, 0)[0];
  const real = !KJ.some(v => v !== 0);
  const realExtrema = real ? cr.filter(r => r[1] === 0).map(r => {
    const x = r[0], h = 1e-3, s = F0(x - h) + F0(x + h) - 2 * F0(x);
    return {x, y: F0(x), t: s < -1e-9 ? 'max' : s > 1e-9 ? 'min' : 'flesso'};
  }) : [];
  const values = [...new Set(cr.map(r => {const f = evalF(K, KJ, r[0], r[1]); return Math.hypot(f[0], f[1]).toFixed(4);}))]
    .map(Number).filter(v => v > 1e-6).sort((p, q) => p - q);
  analysis = {degree: n, roots: flatten(groups), groups, lead, crit: {values, realExtrema}};
  analysisVersion = version;
  if (base.version === version && !base.seed) base.seed = {groups: clonePages(groups), lead: lead.slice()};
  return analysis;
}

/* ---- storico a 1 livello: HU = stato che Undo ripristina, HR = stato che Redo ripristina ---- */
let HU = null, HR = null;
const flags = () => ({u: !!HU, r: !!HR});
function emitHist(before) {
  const a = flags();
  if (a.u !== before.u || a.r !== before.r) bus.emit('history:changed', {canUndo: a.u, canRedo: a.r});
}
const snapBase = () => ({K: base.K.slice(), KJ: base.KJ.slice(), seed: cloneSeed(base.seed)});

/* scrive il polinomio (unico punto) e notifica; non tocca lo storico */
function commit(K, KJ, sd, kind, source, before) {
  state.poly.K = K;
  state.poly.KJ = KJ;
  state.poly.version++;
  analysis = null;
  seed = sd;
  if (kind !== 'preview') base = {K: K.slice(), KJ: KJ.slice(), seed: cloneSeed(sd), version: state.poly.version};
  bus.emit('poly:changed', {kind, source});
  emitHist(before);
  requestDraw('all', {rebuild: true, reason: `poly:${kind}`});
}

export function setPoly(p, opts) {
  const o = opts || {};
  const kind = o.kind === undefined ? 'full' : o.kind, source = o.source === undefined ? 'unknown' : o.source;
  if (!KINDS.includes(kind)) throw new RangeError(`setPoly: kind sconosciuto «${kind}»`);
  const K = checkCo(p && p.K, 'K'), KJ = checkCo(p && p.KJ, 'KJ');
  if (o.seed != null && !Array.isArray(o.seed.groups)) throw new TypeError('setPoly: seed deve avere groups[]');
  const sd = o.seed ? cloneSeed(o.seed) : null;
  const before = flags();
  if (o.history !== false && kind !== 'preview') {
    if (kind === 'root-move') HR = null;             // come il monolite: trascinare una radice azzera solo Redo
    else {
      const same = sameCo(base.K, base.KJ, K, KJ) && (!sd || (base.seed && seedKey(base.seed) === seedKey(sd)));
      if (!same) { HU = snapBase(); HR = null; }
    }
  }
  commit(K, KJ, sd, kind, source, before);
}

function step(dir) {
  const st = dir < 0 ? HU : HR;
  if (!st) return false;
  const cur = snapBase(), before = flags();
  const fch = !sameCo(cur.K, cur.KJ, st.K, st.KJ) || (!!cur.seed && !!st.seed && seedKey(cur.seed) !== seedKey(st.seed));
  if (dir < 0) { HU = null; HR = cur; } else { HR = null; HU = cur; }
  if (fch) commit(st.K.slice(), st.KJ.slice(), cloneSeed(st.seed), scalarMult(cur.K, cur.KJ, st.K, st.KJ) ? 'leading' : 'full', dir < 0 ? 'undo' : 'redo', before);
  else emitHist(before);
  return true;
}
export const history = {undo: () => step(-1), redo: () => step(1), canUndo: () => !!HU, canRedo: () => !!HR};

/* ---- modifica di una fetta altrui ---- */
export function patch(slice, partial, opts) {
  const allowed = SLICES[slice];
  if (!allowed) throw new RangeError(`patch: fetta sconosciuta «${slice}»`);
  if (!partial || typeof partial !== 'object' || Array.isArray(partial)) throw new TypeError('patch: partial deve essere un oggetto');
  const keys = Object.keys(partial);
  for (const k of keys) if (!allowed.includes(k)) throw new RangeError(`patch: chiave sconosciuta ${slice}.${k}`);
  if (partial.gfx !== undefined) {
    if (!partial.gfx || typeof partial.gfx !== 'object') throw new TypeError('patch: s3.gfx deve essere un oggetto');
    for (const k of Object.keys(partial.gfx)) if (!GFX.includes(k)) throw new RangeError(`patch: chiave sconosciuta s3.gfx.${k}`);
  }
  if (!keys.length) return;
  const t = state[slice];
  for (const k of keys) { if (k === 'gfx') Object.assign(t.gfx, partial.gfx); else t[k] = partial[k]; }
  bus.emit('view:changed', {slice, keys, source: (opts && opts.source) || 'patch'});
  if (slice !== 'ui') requestDraw('all', {reason: `view:${slice}`});   // prudente: sovra-disegna, mai sotto-disegna
}

/* ---- ui.tool rispecchia il registro strumenti del kernel ---- */
let offTool = null;
function listenTool() {
  if (offTool) offTool();
  offTool = bus.on('tool:changed', e => patch('ui', {tool: e.to}, {source: 'kernel'}));
}
listenTool();

/* solo test: riporta stato, analisi e storico alle condizioni iniziali (dopo resetKernel) */
export function resetState() {
  Object.assign(state, fresh());
  analysis = null; analysisVersion = -1; seed = null;
  base = {K: zeros(), KJ: zeros(), seed: null, version: 0};
  HU = null; HR = null;
  listenTool();
}
