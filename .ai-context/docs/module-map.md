# 3.0 — Fase 1 / 2. Struttura proposta

Principio: **fette verticali**. Ogni vista o funzione possiede il proprio JS, il proprio markup (frammento `.html`) e il proprio CSS, così una sessione a contesto ridotto legge una cartella e `.ai-context/docs/core-contract.md`, non il resto. 16 moduli JS (di cui 4 puri), non una trentina. Stime in KB a ±20%; totale JS ≈ 200 KB (177 KB attuali + codice nuovo del nucleo).

```
Esploratore_di_Polinomi.html      5   entry, STESSO NOME (URL GitHub Pages e link #v= condivisi restano validi)
css/
  base.css                        7   token, griglia, intestazione, figure, didascalie
  mobile.css                      6   toolbar mobile, fullscreen, 50/50, scroll lock
src/
  main.js                         3   bootstrap: carica frammenti, monta i moduli in ordine, applica #v=, primo disegno
  core/
    kernel.js                     5   bus eventi, requestDraw coalescente (1 rAF), registri vista/strumento/persistenza/servizi, $(), css(), dpr, osservatore di dimensioni
    state.js                     10   oggetto stato, setPoly/patch, analisi memoizzata, conferma, undo/redo a 1 livello
    poly-math.js                  9   PURO: F, coList, effDeg, rtsC, groupRoots, expandPages, flatten, scalarMult
  text/
    poly-text.js                  9   PURO: parsePoly, polyText, fmtCoef, normHTML, factStr, ParseErr
    readout.js                    3   PURO: tf, ticks, fmt, cP, ang1, curItems, curHTML (formati numerici e lettura del cursore)
    newton.js                     2   PURO: newtonStep, modF, nearestRoot, newtonPath, polText (passo di Newton, cammino della sonda, testo polare)
  shared/
    palette.js                    6   PURO: angolo→colore, tre palette, chunk GLSL condiviso (MKA)
    basin-color.js                2   PURO: pcol, bcols, colorAt (colore di fase / bacino di Newton in un punto, dati come argomenti), PALTIP (T5.1d)
  views/
    surface3d/
      surface3d.js               26   mesh CPU, camera, pipeline WebGL2, luci, pick, offset verticale
      shaders.js                  9   PURO: sorgenti GLSL (VSM/FSM, VSL/FSL, VSW/FSW)
      panel.js                   16   pannello a 3 pagine, scala R e quota (servizio panel3d), controlli della barra (r/lv/fit/s1, h/dm/hf/up/l/a/an/rc), fase di colore pp/p-pp (T5.1c3), syncHf, syncPp, qualità, gesti 3D (rotazione, pinch, pan)
      panel.html / panel.css      6/5
      fallback2d.js               4   riempimento Canvas 2D della mesh (fillMesh), import() solo senza WebGL2 (dall'overlay2d)
      overlay2d.js               9   drawSurf2D (fasi bg/fg, comuni a WebGL2 e Canvas 2D) + refCirc + tfc, setGL3 e caricamento del ripiego (T5.1d)
    plane/
      plane.js                   17   GL bacini, etichette, overlay, servizio plane (T3.2); sonda di Newton (cammino, #probe, st/rs/d1, tween) dal T5.1b1; gesti (mouse, tocco, rotellina) e `addPointerHandler` dal T5.1b2; pannello del piano (specchio dei controlli, pagine, apertura) dal T5.1b3; controlli della modalità Newton `bn`/`it`/`pb`/`c` dal T5.1c3; resta nel legacy l'orchestrazione di `syncPl` (chiama `panel3d.syncPp()` e `PB.syncPanel()`, più l'hook di root-tools)
      plane.html                  —   non creato: il markup resta nell'HTML di entry fino a main.js (come section)
    section/
      section.js                 21   stato e disegno sezione/asse reale, servizio di lettura per 3D e piano
      section.html                3
  editor/
    editor.js                    14   bozza f(z), pagine radici, modalità Normale/Radici/Testo, intestazione f(z) cliccabile
    editor.css                    2
  tools/
    root-tools.js                16   radice dal piano, sposta, cancella (mutua esclusione, overlay sul piano); qualità dinamica DQ dell'anteprima di «Sposta radice» (dqOn, itEff, itLabel) dal T5.1d
  persist/
    persist.js                   14   JSON, link #v=, Condividi, codec; consuma il registro delle fette (stima iniziale 19)
  layout/
    layout.js                    10   fullscreen, 50/50, pannelli flottanti, toolbar mobile, didascalie, scroll lock
  data/
    presets.json                  1   i 4 esempi (PRE) e i loro suggerimenti (TIP)
data/
  view-config.schema.json         4   schema dell'export JSON (formato 2.9 congelato)
.ai-context/docs/  core-contract.md, module-map.md
tests/       unit/*.test.mjs (Node, moduli puri) · golden/ (da 2.9) · e2e/ (Playwright)
tools/       capture_golden.py · check_deps.py · (codemod in Node)
.ai-context/ (a cura dell'utente: governance e piano multi-step; non creati dalla sessione 3.0)
```

## Responsabilità e dipendenze ammesse

| Modulo | Possiede | Importa | Pubblica |
|---|---|---|---|
| `kernel` | bus, registri, `requestDraw`, `$()` | — | `bus, requestDraw, flushDraw, registerView, mountView/unmountView, registerTool, enterTool/leaveTool, registerPersist, listPersist, provide/use, $, css, dpr` |
| `state` | `state.poly`, analisi, storico | `kernel`, `poly-math` | `state, setPoly, patch, getAnalysis, history` |
| `poly-math` | algebra | — | funzioni pure |
| `poly-text` | testo↔polinomio | `poly-math` | funzioni pure |
| `readout` | formati numerici, lettura del cursore | — | funzioni pure |
| `newton` | passo di Newton, cammino della sonda, testi | `poly-math` | funzioni pure |
| `palette`, `shaders` | colori, GLSL | — | dati/funzioni pure |
| `basin-color` | colore di fase e dei bacini in un punto (`P = {K,KJ,roots,mode,pph,pbs}`) | `poly-math, palette, newton` | funzioni pure `pcol, bcols, colorAt`, `PALTIP` |
| `surface3d` | `state.s3`, GL, mesh | `kernel, state, palette, shaders` | vista `surface3d`, servizio `surface3d` (pick) |
| `panel3d` (panel.js) | `state.s3` (scala, quota, camera, centro) | `kernel, state, surface3d` | servizio `panel3d` (scala R e quota, `syncHf`, `syncPp`), fetta `view.s3` |
| `plane` | `state.pl`; controlli `bn`/`it`/`pb`/`c`; fetta `view.pl` | `kernel, state, palette, basin-color, poly-math, readout, newton` | vista `plane`, `addOverlay`, `toComplex`; fetta `view.pl` |
| `overlay2d` (overlay2d.js) | disegno 2D sul 3D (bg/fg), `refCirc`, `setGL3`, caricamento di `fallback2d` | `kernel, state, readout, newton, surface3d` (stessa fetta) | nessuno; usa il servizio `section`; host transitorio dal legacy (`pre, draw3, getPath, isDot, css, dpr, syncWire`) |
| `section` | `state.sec`; fetta `view.sec` | `kernel, state` | vista `section`, servizio `section` (curva 3D, piano); fetta `view.sec` |
| `editor` | bozza; fetta `f` | `kernel, state, poly-math, poly-text` | servizio `editor` (`isOpen`, `stageRoot`); fetta di persistenza `f` |
| `root-tools` | `state.ui.tool`; `DQ` (qualità dinamica dell'anteprima, T5.1d) | `kernel, state` + servizi `plane` (incl. `addPointerHandler`), `editor` | strumenti `pick/move/delete`; ponte transitorio per il legacy con `dqOn`, `itEff`, `itLabel` |
| `persist` | schema (nessuna chiave di stato: usa le fette `f` e `view.*`) | `kernel, poly-math, poly-text` | servizio `persist` (`exportConfig, applyConfig, share, viewState, applyView, normView, parseCfg, exportCfg, loadHash`); ordine di applicazione `VIEW_SEQ`; evento `view:applied`; messaggi link via `ui:message area:link` |
| `layout` | `state.ui.fs/mobile/scrollLock`; fetta `view.ui` | `kernel, state` | servizio `layout` (`toggleFS, clearSplit`); mostra `#lkmsg` per `area:link`; fetta `view.ui` (usa `legacyView` finché `#gl` è nel legacy) |

**Regola dei livelli** (verificata da `tools/check_deps.py`): L0 puri (`poly-math, poly-text, readout, newton, palette, basin-color, shaders`) non importano nulla di L1/L2; L1 = `kernel, state`; L2 = moduli di funzione, che importano solo L0/L1 e **mai un altro L2** (si parlano con eventi e servizi); L3 = `main.js`. Eccezione: `import()` dinamico del fallback 2D.

## Convenzioni dei moduli

- **Sottoinsieme ES stretto**: solo `import {a,b} from './x.js'`, `export const|function|class`; niente `export default`, niente cicli, niente `await` di primo livello. Rende banale il lint.
- **Intestazione di contratto** (≤ 20 righe) in ogni modulo: scopo, `@reads` / `@writes` (chiavi di stato), `@emits` / `@listens` (eventi), `@provides` / `@uses` (servizi), id DOM posseduti. È ciò che permette di allegare un solo file a una sessione.
- Chiavi di stato scritte solo dal proprietario; gli altri usano `patch()`.
- JS con header di copyright secondo la convenzione TurboAI del progetto; script Python con lo standard header (shebang, copyright, licenza, riga versione).

## Strumenti non-runtime

- Distribuzione solo http: GitHub Pages; in locale `python -m http.server 8000` dalla radice. Da `file://` l'entry mostra un messaggio con rimando al manuale.
- `check_deps.py` — regola dei livelli, niente cicli, moduli <= 36 KB (avviso oltre 30 KB), intestazione di contratto presente.
- `capture_golden.py` — Playwright + SwiftShader: cattura i valori di riferimento dalla 2.9 (vedi prompt).
- Codemod in Node (AST + eslint-scope) per riscrivere in modo meccanico i riferimenti ai 465 globali verso i percorsi di `state`: evita editing manuale di 177 KB.

## Appendice — sequenza di migrazione consigliata (candidata al piano multi-step)

Ogni passo lascia l'app funzionante e i test golden verdi; ogni passo tocca pochi moduli.

| # | Passo | Moduli toccati | Fatto quando |
|---|---|---|---|
| S0 | Baseline: strumenti e golden dalla 2.9, nessuna modifica all'app | `tests/`, `tools/` | golden catturati e ripetibili |
| S1 | Estrazione meccanica: HTML + `css/` + `src/legacy.js` identico, `type="module"` | entry, css | golden verdi in modulo; strict mode verificato |
| S2 | Moduli puri con test Node | `poly-math, poly-text, palette, shaders` | unit test verdi; il legacy li importa |
| S3 | Nucleo + codemod su `state`; `setPoly` sostituisce `FV++` | `kernel, state` | nessun global di stato nel legacy |
| S4 | `section` (21 KB, il più isolato) | `section` | golden + e2e sezione |
| S5 | `plane` (incl. overlay al posto del monkey-patch) | `plane` | idem |
| S6 | `surface3d` + `shaders` + `panel` + `fallback2d` | `views/surface3d` | idem; fallback verificato forzando assenza WebGL2 |
| S7 | `editor` + intestazione f(z) + storico | `editor`, `state` | idem; Undo/Redo, Ctrl+Z/Y |
| S8 | `root-tools` | `tools` | idem; tre strumenti, mutua esclusione |
| S9 | `persist` con registro e schema | `persist`, `data/` | round-trip JSON e `#v=` identici; file 2.x caricabili |
| S10 | `layout` (fullscreen, 50/50, toolbar, scroll lock) | `layout`, `css/mobile.css` | e2e mobile |
| S11 | Rimozione del legacy, lint, docs, changelog 3.0, APPV `3.0` | tutti | `check_deps` verde; 2.9 e 3.0 equivalenti sui golden |

