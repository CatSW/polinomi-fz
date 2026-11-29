---
title: Piano Multi-Task Esploratore f(z) 3.0 - Modularizzazione
solution: polinomi-fz
release_target: Esploratore di polinomi 3.0
updated: 2026-11-29
status: IN_PROGRESS
workflow: TDM 1.0
---

<next_task>
T1.1 - S0 Baseline e golden dalla 2.9 (R1)
Obiettivo: strumenti di riferimento senza toccare l'app. `tools/capture_golden.py` cattura dalla 2.9 (Playwright + SwiftShader): funzioni pure, export/import JSON, link `#v=`, misure a 1400×900 e 390×844 touch, impronte dei tre canvas sui 4 esempi, console. Baseline congelata in `tests/baseline/`.
Tocca: `tools/`, `tests/baseline/`, `tests/golden/`, `docs/` (contratto e mappa della Fase 1), `.ai-context/`. Nessuna modifica a `Esploratore_di_Polinomi.html`.
Fatto quando: `--repeat` senza differenze; `--check` sulla baseline verde; un mutante di logica, uno di layout e uno di aspetto vengono rilevati.
</next_task>

## 1. Obbiettivi
- Suddividere `Esploratore_di_Polinomi.html` 2.9 in moduli a basso accoppiamento (16 JS, nessuno oltre ~30 KB), lavorabili uno alla volta in sessioni AI a contesto ridotto.
- Zero regressioni funzionali e visive, verificate da golden e test.
- Pubblicazione su GitHub Pages senza build; generatore facoltativo `tools/make_standalone.py` per `file://`.

## 2. Vincoli
- Invarianti, livelli e regole di verifica: `SOLUTION_GOVERNANCE.md`. Contratto del nucleo: `docs/core-contract.md`.
- Ogni task lascia l'app funzionante e `capture_golden.py --check` verde.

## 3. Milestones and Tasks

## M1 - Baseline e estrazione meccanica

### T1.1 - S0 Baseline e golden dalla 2.9 (R1)
- Contratto: vedi `<next_task>`.

### T1.2 - S1 Estrazione meccanica (R2)
- Obiettivo: prima verificare lo strict mode (correggere solo ciò che lo impedisce, senza cambiare comportamento). Poi HTML + `css/` + `src/legacy.js` identico, caricato con `type="module"`; `tools/make_standalone.py` v0.
- Tocca: entry, `css/`, `src/legacy.js`, `tools/`.
- Fatto quando: golden verdi in modulo (`http.server`) e in standalone (`file://`).

## M2 - Nucleo e moduli puri

### T2.1 - S2 Moduli puri con test Node (R2)
- Obiettivo: `core/poly-math.js`, `text/poly-text.js`, `shared/palette.js`, `views/surface3d/shaders.js`; il legacy li importa. I test Node leggono `tests/golden/golden-2.9.json` (sezione `pure`).
- Tocca: i 4 moduli, `tests/unit/`, `src/legacy.js`.
- Fatto quando: `node --test` verde e golden verdi.

### T2.2 - S3a Nucleo: kernel e state (R3)
- Obiettivo: `core/kernel.js` e `core/state.js` secondo `docs/core-contract.md`, con test Node. Il legacy non cambia.
- Fatto quando: unit test verdi; `check_deps.py` v0 operativo.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T2.3 - S3b Codemod sui globali (R3)
- Obiettivo: codemod AST (acorn + eslint-scope) che riscrive i 465 globali verso `state`; `setPoly()` sostituisce `FV++`.
- Fatto quando: nessun global di stato nel legacy; golden verdi.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

## M3 - Viste

### T3.1 - S4 section (R3)
- Obiettivo: `views/section/` (stato, disegno, servizio di lettura per 3D e piano).
- Fatto quando: golden + e2e sezione verdi.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T3.2 - S5 plane (R3)
- Obiettivo: `views/plane/` con `addOverlay()` al posto del monkey-patch di `drawPlan`.
- Fatto quando: golden + e2e piano verdi.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T3.3 - S6a surface3d: mesh, camera, pipeline GL (R3)
- Obiettivo: `views/surface3d/surface3d.js` (mesh CPU, camera, WebGL2, luci, pick, offset) e `shaders.js`.
- Fatto quando: golden + e2e 3D verdi.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T3.4 - S6b surface3d: pannello e fallback 2D (R2)
- Obiettivo: `panel.js`, `panel.html/css`, `fallback2d.js` con `import()` solo senza WebGL2.
- Fatto quando: golden verdi; fallback verificato forzando l'assenza di WebGL2.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

## M4 - Funzioni

### T4.1 - S7 editor e storico (R3)
- Obiettivo: `editor/` (bozza, pagine radici, modalità, intestazione f(z)) e storico in `state`.
- Fatto quando: golden verdi; Undo/Redo e Ctrl+Z/Y verificati.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T4.2 - S8 root-tools (R2)
- Obiettivo: `tools/root-tools.js` (radice dal piano, sposta, cancella; mutua esclusione).
- Fatto quando: golden verdi; tre strumenti e mutua esclusione verificati.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T4.3 - S9 persist (R3)
- Obiettivo: `persist/persist.js` con registro delle fette; `data/presets.json`, `data/view-config.schema.json` (formato 2.9 congelato).
- Fatto quando: round-trip JSON e `#v=` identici ai golden; file 2.x caricabili.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

### T4.4 - S10 layout (R2)
- Obiettivo: `layout/layout.js` e `css/mobile.css` (fullscreen, 50/50, pannelli flottanti, toolbar mobile, scroll lock).
- Fatto quando: golden di layout e e2e mobile verdi.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

## M5 - Chiusura

### T5.1 - S11 Rimozione del legacy e chiusura (R2)
- Obiettivo: rimuovere `src/legacy.js`, lint, standalone finale, `docs/`, README/Guida, CHANGELOG 3.0, `APPV` = `3.0`.
- Fatto quando: `check_deps.py` verde; 2.9 e 3.0 equivalenti sui golden; piano e governance allineati.
##### Extra Startup Files
 - docs/core-contract.md
 - docs/module-map.md

---


### M42 - END OF PLAN

#### T42.1 Guru Meditation
