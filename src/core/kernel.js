/**
 * core/kernel.js — nucleo L1: bus eventi, disegno coalescente, registri, servizi, utilità DOM.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: infrastruttura senza stato di dominio; non conosce il polinomio né le viste concrete.
 * @reads: nessuna chiave di stato  @writes: nessuna
 * @emits: size:changed, tool:changed, ui:message (solo errori di disegno)  @listens: nessuno
 * @provides / @uses: registro dei servizi (provide, use)
 * Import: nessuno
 * Id DOM posseduti: nessuno
 * Export: bus, requestDraw, flushDraw, registerView, mountView, unmountView, registerTool, enterTool,
 *   leaveTool, registerPersist, listPersist, provide, use, $, css, dpr, resetKernel
 * Test: resetKernel() svuota tutti i registri (solo per i test Node).
 */

/* ---- bus: sincrono; un listener che lancia non ferma gli altri ---- */
const listeners = new Map();
export const bus = {
  on(name, fn) {
    if (typeof fn !== 'function') throw new TypeError(`bus.on(${name}): il listener non è una funzione`);
    let s = listeners.get(name);
    if (!s) { s = new Set(); listeners.set(name, s); }
    const rec = {fn};
    s.add(rec);
    return () => { s.delete(rec); };
  },
  emit(name, payload) {
    const s = listeners.get(name);
    if (!s) return;
    for (const rec of [...s]) {
      if (!s.has(rec)) continue;                 // rimosso da un listener precedente nello stesso emit
      try { rec.fn(payload); } catch (e) { console.error(`[kernel] listener di ${name}:`, e); }
    }
  },
};

function fail(where, e) {
  console.error(`[kernel] ${where}:`, e);
  bus.emit('ui:message', {text: `${where}: ${(e && e.message) || e}`, level: 'error'});
}

/* ---- utilità DOM (risolte alla chiamata: il modulo si importa anche senza DOM) ---- */
export const $ = id => document.getElementById(id);
let CC = {};
export const css = v => CC[v] || (CC[v] = getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#777');
export const dpr = () => globalThis.devicePixelRatio || 1;

/* ---- registro viste, montaggio e osservatore di dimensioni ---- */
const views = new Map();          // nome -> {def, mounted, ro, w, h, d}

export function registerView(name, def) {
  if (typeof name !== 'string' || !name) throw new TypeError('registerView: nome mancante');
  if (views.has(name)) throw new Error(`vista già registrata: ${name}`);
  for (const m of ['mount', 'resize', 'draw'])
    if (!def || typeof def[m] !== 'function') throw new TypeError(`vista ${name}: manca ${m}()`);
  if (def.dispose !== undefined && typeof def.dispose !== 'function') throw new TypeError(`vista ${name}: dispose non è una funzione`);
  views.set(name, {def, mounted: false, ro: null, w: -1, h: -1, d: -1});
}

/* extra = campi aggiuntivi del ctx che il kernel non conosce (main.js passa {state}) */
export function mountView(name, el, extra) {
  const v = views.get(name);
  if (!v) throw new Error(`vista sconosciuta: ${name}`);
  if (v.mounted) throw new Error(`vista già montata: ${name}`);
  v.def.mount({...extra, el, bus, $, registerPersist});
  v.mounted = true;
  observeSize(name, v, el);
}

export function unmountView(name) {
  const v = views.get(name);
  if (!v || !v.mounted) return;
  if (v.ro) { v.ro.disconnect(); v.ro = null; }
  v.mounted = false;
  if (typeof v.def.dispose === 'function') v.def.dispose();
}

function observeSize(name, v, el) {
  const RO = globalThis.ResizeObserver;
  if (typeof RO !== 'function') return;
  v.ro = new RO(() => {
    const w = el.clientWidth, h = el.clientHeight, d = dpr();
    if (w === v.w && h === v.h && d === v.d) return;
    v.w = w; v.h = h; v.d = d;
    if (!v.mounted) return;
    try { v.def.resize(w, h, d); } catch (e) { fail(`resize ${name}`, e); }
    bus.emit('size:changed', {view: name, w, h, dpr: d});
    requestDraw(name, {reason: 'size'});
  });
  v.ro.observe(el);
}

/* ---- disegno coalescente: al più un draw per vista per frame ---- */
let pend = null;                  // Map target -> {rebuild, reason}
let scheduled = false;

export function requestDraw(target, opts) {
  if (typeof target !== 'string' || !target) throw new TypeError('requestDraw: target mancante');
  const o = opts || {};
  if (!pend) pend = new Map();
  const slot = pend.get(target) || {rebuild: false, reason: undefined};
  slot.rebuild = slot.rebuild || !!o.rebuild;
  if (o.reason !== undefined) slot.reason = o.reason;
  pend.set(target, slot);
  schedule();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  const run = () => { scheduled = false; flushDraw(); };
  const raf = globalThis.requestAnimationFrame;
  if (typeof raf === 'function') raf.call(globalThis, run); else setTimeout(run, 0);
}

/* esegue subito i disegni in attesa (il frame pianificato, poi, non trova nulla da fare) */
export function flushDraw() {
  const p = pend;
  pend = null;
  if (!p) return;
  const all = p.get('all');
  for (const [name, v] of views) {
    if (!v.mounted) continue;
    const a = p.get(name);
    if (!a && !all) continue;
    const rebuild = !!((a && a.rebuild) || (all && all.rebuild));
    const reason = a && a.reason !== undefined ? a.reason : (all ? all.reason : undefined);
    try { v.def.draw(reason, {rebuild}); } catch (e) { fail(`draw ${name}`, e); }
  }
}

/* ---- strumenti: al più uno attivo ---- */
const tools = new Map();
let active = null;

export function registerTool(name, def) {
  if (typeof name !== 'string' || !name) throw new TypeError('registerTool: nome mancante');
  if (tools.has(name)) throw new Error(`strumento già registrato: ${name}`);
  for (const m of ['canEnter', 'enter', 'leave'])
    if (!def || typeof def[m] !== 'function') throw new TypeError(`strumento ${name}: manca ${m}()`);
  tools.set(name, def);
}

/* true se lo strumento è attivo dopo la chiamata; false se canEnter() lo rifiuta (l'attivo resta) */
export function enterTool(name, args) {
  const t = tools.get(name);
  if (!t) throw new Error(`strumento sconosciuto: ${name}`);
  if (active === name) return true;
  if (!t.canEnter()) return false;
  const from = active;
  if (from) { active = null; tools.get(from).leave(); }
  active = name;
  try { t.enter(args); } catch (e) {
    active = null;
    if (from) bus.emit('tool:changed', {from, to: null});
    throw e;
  }
  bus.emit('tool:changed', {from, to: name});
  return true;
}

export function leaveTool() {
  if (!active) return false;
  const from = active;
  active = null;
  try { tools.get(from).leave(); } finally { bus.emit('tool:changed', {from, to: null}); }
  return true;
}

/* ---- registro della persistenza (lo consuma il modulo persist) ---- */
const persist = new Map();

export function registerPersist(key, def) {
  if (typeof key !== 'string' || !key) throw new TypeError('registerPersist: chiave mancante');
  if (persist.has(key)) throw new Error(`fetta di persistenza già registrata: ${key}`);
  if (!def || !Number.isInteger(def.version)) throw new TypeError(`persist ${key}: version deve essere intero`);
  for (const m of ['get', 'set'])
    if (typeof def[m] !== 'function') throw new TypeError(`persist ${key}: manca ${m}()`);
  persist.set(key, def);
}
export const listPersist = () => [...persist].map(([key, d]) => ({key, version: d.version, get: d.get, set: d.set}));

/* ---- servizi tra moduli L2 ---- */
const services = new Map();
export function provide(name, api) {
  if (typeof name !== 'string' || !name) throw new TypeError('provide: nome mancante');
  if (services.has(name)) throw new Error(`servizio già fornito: ${name}`);
  services.set(name, api);
}
export function use(name) {
  if (!services.has(name)) throw new Error(`servizio non disponibile: ${name}`);
  return services.get(name);
}

/* ---- solo test ---- */
export function resetKernel() {
  for (const v of views.values()) if (v.ro) v.ro.disconnect();
  views.clear(); tools.clear(); persist.clear(); services.clear(); listeners.clear();
  pend = null; scheduled = false; active = null; CC = {};
}
