/**
 * shared/dom.js — modulo L0: impostazione programmatica dei controlli del DOM (valore/stato + evento), usata dalle fette di persistenza.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: ev/sl/ck/sel come erano in main.js (ex servizio «legacyView»): scrivono il valore e emettono l'evento che il proprietario del controllo ascolta. Il DOM è letto solo dentro le funzioni.
 * @reads: DOM (getElementById)  @writes: value/checked dei controlli indicati, più l'evento input/change
 * @emits: nessuno (eventi DOM)  @listens: nessuno
 * @provides: nessuno  @uses: nessuno
 * Import: nessuno
 * Id DOM posseduti: nessuno
 * Export: ev, sl, ck, sel
 * Test: tests/unit/dom.test.mjs
 */
const $ = id => document.getElementById(id);
/** Emette un evento che risale (bubbles) dal controllo `id`. */
export const ev = (id, t) => $(id).dispatchEvent(new Event(t, {bubbles: true}));
/** Slider/campo: scrive il valore ed emette `input`. */
export const sl = (id, v) => { $(id).value = v; ev(id, 'input'); };
/** Casella: se `v` è definito e diverso dallo stato, lo imposta ed emette `change`. */
export const ck = (id, v) => { if (v === undefined || $(id).checked === v) return; $(id).checked = v; ev(id, 'change'); };
/** Select: se `v` è definito e diverso dal valore, lo imposta ed emette `change`. */
export const sel = (id, v) => { if (v === undefined || $(id).value === v) return; $(id).value = v; ev(id, 'change'); };
