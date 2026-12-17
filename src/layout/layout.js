/**
 * layout/layout.js — modulo L2: fullscreen, 50/50, toolbar mobile, pin, scroll lock, messaggi link.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: gestisce state.ui.fs / mobile / scrollLock; mostra #lkmsg solo per area:'link';
 *   collega toolbar mobile e bottoni fullscreen/50/50.
 * @reads: state.ui.fs, state.ui.mobile, state.ui.scrollLock
 * @writes: state.ui.fs, state.ui.mobile, state.ui.scrollLock (via patch)
 * @emits: fs:changed  @listens: ui:message, fullscreenchange, resize, orientationchange
 * @provides: layout (toggleFS, clearSplit, isSplit, sizeHint)
 * @uses: kernel ($, bus, provide, registerPersist), state (patch), shared/dom (sel)
 * Persistenza (T4.5): registra la fetta «view.ui» (chiave layout = #gl); fase: layout.
 * Id DOM posseduti: #mtb, #mpin, #mslk, #mshr, #msg, #mss, #lkmsg, bottoni fs*
 * Import: ../core/kernel.js, ../core/state.js, ../shared/dom.js (sel)
 * Export: initLayout(host) -> ponte {toggleFS, clearSplit, isSplit, size}; resetPageZoom (v3.3)
 * v3.3: all'uscita dallo schermo intero (anche da gesto di sistema) sblocca l'orientamento e riporta la pagina al 100% (resetPageZoom).
 * Test: tests/unit/layout-zoom.test.mjs
 */

import {$, bus, provide, registerPersist} from '../core/kernel.js';
import {state, patch} from '../core/state.js';
import {sel} from '../shared/dom.js';

/* v3.3: dopo lo schermo intero (viste 3D + Gauss / 3D + Sezione) il browser mobile può lasciare la pagina con un piccolo ingrandimento.
 * Se visualViewport.scale ≠ 1 (o non è disponibile) si blocca per un attimo il viewport a scala 1 e poi si ripristina il valore originale del meta; restituisce true se ha agito. */
let zoomReset = null;
export function resetPageZoom(win = window, doc = document) {
  if (zoomReset) return false;
  const m = doc.querySelector('meta[name="viewport"]');
  if (!m) return false;
  const vv = win.visualViewport;
  if (vv && Math.abs(vv.scale - 1) < 0.01) return false;
  const orig = m.getAttribute('content') || '';
  m.setAttribute('content', orig + ', maximum-scale=1');
  zoomReset = win.setTimeout(() => { m.setAttribute('content', orig); zoomReset = null; }, 80);
  return true;
}

/**
 * host = {
 *   size: () => void,           // ridimensiona i canvas
 *   share: () => Promise|void,  // use('persist').share()
 * }
 */
export function initLayout(host) {
  const H = host || {};
  let SPLIT = null;                                 // null | 'g' | 's'
  let fsDown = !!(window.matchMedia && matchMedia('(any-hover:hover)').matches);

  /* ---- persistenza (T4.5): fetta «view.ui»; il gestore di #gl è di main.js: la fase imposta il select ed emette change ---- */
  registerPersist('view.ui', {
    version: 2,
    get: () => ({layout: $('gl').value}),
    set: (o, opt) => {
      const ph = opt && opt.phase;
      if (ph !== 'layout') throw new Error('view.ui: fase sconosciuta: ' + ph);
      sel('gl', o.layout);
    },
  });

  /* ---- messaggi link (#lkmsg) ---- */
  bus.on('ui:message', ev => {
    if (!ev || ev.area !== 'link') return;
    const m = $('lkmsg');
    if (!m) return;
    m.textContent = ev.text || '';
    m.className = 'ed-msg' + (ev.level === 'error' ? ' err' : '');
    m.hidden = false;
    m.onclick = () => { m.hidden = true; };
  });

  /* ---- Fullscreen / 50/50 ---- */
  function clearSplit() {
    const g = $('gr');
    if (!g) return;
    g.classList.remove('split-fs', 'sp-g', 'sp-s');
    SPLIT = null;
    patch('ui', {fs: null}, {source: 'layout'});
    bus.emit('fs:changed', {mode: null});
    if (typeof H.size === 'function') setTimeout(H.size, 60);
  }

  function toggleFS(el) {
    if (SPLIT && el !== document.documentElement) el = $('gr');
    const isFS = document.fullscreenElement === el || (el && el.classList.contains('is-fullscreen'));
    const isMobile = window.innerWidth <= 900 || ('ontouchstart' in window);
    if (!isFS) {
      if (el && el.requestFullscreen) {
        el.requestFullscreen().then(() => {
          if (isMobile && screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
          }
        }).catch(() => {
          el.classList.add('is-fullscreen');
          if (typeof H.size === 'function') setTimeout(H.size, 60);
        });
      } else if (el) {
        el.classList.add('is-fullscreen');
        if (typeof H.size === 'function') setTimeout(H.size, 60);
      }
      const mode = SPLIT || (el === document.documentElement ? 'page' : (el && el.id) || 'fs');
      patch('ui', {fs: mode}, {source: 'layout'});
      bus.emit('fs:changed', {mode});
    } else {
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      if (el && el.classList.contains('is-fullscreen')) {
        el.classList.remove('is-fullscreen');
        if (SPLIT) clearSplit();
        else if (typeof H.size === 'function') setTimeout(H.size, 60);
        setTimeout(() => resetPageZoom(), 150);
      }
      if (screen.orientation && screen.orientation.unlock) {
        try { screen.orientation.unlock(); } catch (_) {}
      }
      if (!SPLIT) {
        patch('ui', {fs: null}, {source: 'layout'});
        bus.emit('fs:changed', {mode: null});
      }
    }
  }

  /* uscita dal 50/50 da gesto di sistema */
  /* uscita dallo schermo intero (qualunque via): orientamento sbloccato e zoom della pagina riportato al 100% */
  const afterFSExit = () => {
    if (screen.orientation && screen.orientation.unlock) {
      try { screen.orientation.unlock(); } catch (_) {}
    }
    setTimeout(() => resetPageZoom(), 150);
  };
  document.addEventListener('fullscreenchange', () => {
    if (SPLIT && document.fullscreenElement !== $('gr') && !$('gr')?.classList.contains('is-fullscreen')) {
      clearSplit();
    }
    if (typeof H.size === 'function') setTimeout(H.size, 60);
    if (!document.fullscreenElement) afterFSExit();
  });
  window.addEventListener('resize', () => {
    if (SPLIT && typeof H.size === 'function') setTimeout(H.size, 80);
  });
  window.addEventListener('orientationchange', () => {
    if (typeof H.size === 'function') setTimeout(H.size, 60);
  });

  /* bottoni fullscreen singoli e pagina */
  const bindFS = (id, target) => {
    const b = $(id);
    if (b) b.onclick = () => toggleFS(typeof target === 'function' ? target() : target);
  };
  bindFS('fs3', () => $('w3'));
  bindFS('fs', () => document.documentElement);
  bindFS('fsp', () => $('wp'));
  bindFS('fsr', () => $('wr'));

  /* posizione pannello dati in FS (solo PC) */
  function fsPos() {
    const t = fsDown ? 'Sposta il pannello dei dati in alto' : 'Sposta il pannello dei dati in basso';
    const b = $('rfs-pos');
    if (!b) return;
    $('rfs')?.classList.toggle('dn', fsDown);
    b.title = t;
    b.setAttribute('aria-label', t);
    if (b.firstElementChild) b.firstElementChild.style.transform = fsDown ? 'rotate(180deg)' : '';
  }
  const rfsPos = $('rfs-pos');
  if (rfsPos) {
    rfsPos.onclick = () => { fsDown = !fsDown; fsPos(); /* SB.fsLay() resta nel legacy/sezione finché non migrato */ };
    fsPos();
  }

  /* ---- Toolbar mobile (criterio: hover:none + pointer:coarse) ---- */
  const isMobileUI = () => !!(window.matchMedia && matchMedia('(hover:none) and (pointer:coarse)').matches);
  patch('ui', {mobile: isMobileUI()}, {source: 'layout'});

  {
    const tb = $('mtb'), pin = $('mpin'), slk = $('mslk');
    const on = b => b && b.getAttribute('aria-pressed') === 'true';
    const set = (b, v) => b && b.setAttribute('aria-pressed', v ? 'true' : 'false');

    if (pin) {
      pin.onclick = () => {
        const v = !on(pin);
        set(pin, v);
        tb?.classList.toggle('unpinned', !v);
        pin.title = v
          ? 'Toolbar fissata in cima: tocca per sbloccarla (resta visibile solo quando la pagina è scorsa in cima)'
          : 'Toolbar sbloccata: scorre con la pagina. Tocca per fissarla in cima';
        pin.setAttribute('aria-label', v ? 'Toolbar fissata (tocca per sbloccare)' : 'Toolbar sbloccata (tocca per fissare)');
        pin.blur();
      };
    }

    if (slk) {
      slk.onclick = () => {
        const v = !on(slk);
        set(slk, v);
        document.body.classList.toggle('slock', v);
        patch('ui', {scrollLock: v}, {source: 'layout'});
        slk.blur();
      };
    }

    const mshr = $('mshr');
    if (mshr && typeof H.share === 'function') mshr.onclick = () => H.share();

    const split = k => {
      if (SPLIT) return;
      SPLIT = k;
      const g = $('gr');
      if (g) g.classList.add('split-fs', 'sp-' + k);
      patch('ui', {fs: 'split-' + k}, {source: 'layout'});
      bus.emit('fs:changed', {mode: 'split-' + k});
      toggleFS(g);
    };
    const msg = $('msg'), mss = $('mss');
    if (msg) msg.onclick = () => { split('g'); msg.blur(); };
    if (mss) mss.onclick = () => { split('s'); mss.blur(); };
  }

  /* versione mobile prefisso */
  const vpre = $('vpre');
  if (vpre && !vpre.textContent.trim()) {
    /* APPV arriva da persist; legacy lo imposta se necessario */
  }

  provide('layout', {
    toggleFS,
    clearSplit,
    isSplit: () => !!SPLIT,
    getSplit: () => SPLIT,
  });

  return {
    toggleFS,
    clearSplit,
    isSplit: () => !!SPLIT,
    size: H.size,
  };
}
