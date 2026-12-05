---
title: Piano Multi-Task Esploratore f(z) 3.0 - Modularizzazione
solution: polinomi-fz
release_target: Esploratore di polinomi 3.0
updated: 2026-12-05
status: IN_PROGRESS
workflow: TDM 1.0
---

## 1. Obbiettivi
- Suddividere `Esploratore_di_Polinomi.html` 2.9 in moduli a basso accoppiamento (16 JS, nessuno oltre ~30 KB), lavorabili uno alla volta in sessioni AI a contesto ridotto.
- Zero regressioni funzionali e visive, verificate da golden e test.
- Pubblicazione su GitHub Pages senza build; generatore facoltativo `tools/make_standalone.py` per `file://`.

## 2. Vincoli
- Invarianti, livelli e regole di verifica: `SOLUTION_GOVERNANCE.md`. Contratto del nucleo: `.ai-context/docs/core-contract.md`.
- Ogni task lascia l'app funzionante e `python tools/capture_golden.py --check` verde.

---

## test 

python -m http.server 8000
python tools/capture_golden.py --check --app http://localhost:8000/Esploratore_di_Polinomi.html

Il server deve restare attivo durante il check.
Da http link_prefix non è confrontabile con il golden, perché il link condiviso usa l’origine corrente invece di SHARE_BASE. Lo script lo neutralizza e lo scrive nel report (json/link_prefix: neutralizzato).
La sezione pure resta saltata, per le funzioni non più globali. Finché non ci sono i test in tests/unit, le funzioni pure non hanno copertura automatica sulla versione modulare.

---

## 3. Milestones and Tasks

## M1 - Baseline e estrazione meccanica

### T1.1 - S0 Baseline e golden dalla 2.9 (R1)
- ok verificati

### T1.1.1 - Riscrittura del piano (R1) - eccezione alla governance
- **Esito**: completato. Piano riscritto in forma autosufficiente (ogni task da T1.1.2 in poi eseguibile con sole governance + info git + task corrente). Tag `<next_task>` spostato su T1.1.2. Nessun altro file toccato.

### T1.1.2 - Riorganizzazione repo: spostamento file documentali in Documentation/ (R1)
- **Rischio**: R1 (meccanico, reversibile con git)
- **Obiettivo**: predisporre la struttura a cartelle della versione 3.0 spostando i file documentali e le immagini dalla root in `Documentation/` con `git mv` (preserva storia). Aggiornare i riferimenti interni e il `README.md` in root. Non toccare il monolite `Esploratore_di_Polinomi.html` né `tests/baseline/`.
- **File toccati**:
  - Nuova cartella `Documentation/` (creata se assente)
  - File da spostare (elenco esatto):
    - Changelog.md
    - Guida_Rapida_Esploratore_polinomi.md
    - appunti_su_radici_complesse_e_polinomi.md
    - applicazioni_dei_polinomi_nel_mondo_reale.md
    - CatSW_2.png
    - CatSW.png
    - RecensioneGemini4Hydogen.md
    - RecensioneGemini4Hydogen.webp
    - KubiMiao.webp
    - Manuale_Esploratore_polinomi.md
    - bordo_3d.jpg
    - bordo_periodico.jpg
    - ConfrontoNewtonHalley.png
    - Cubica.md
    - cubica.png
    - EsempioFrattaleComeNelVideo.png
    - sella_scimmia.png
    - vista_alto.png
  - `README.md` (aggiornamento link relativi verso `Documentation/`)
  - Eventuali path interni ai file `.md` spostati (immagini e riferimenti incrociati)
- **Fuori scope esplicito**:
  - `Esploratore_di_Polinomi.html` (resta in root, storia git intatta; non fare `git mv`)
  - `tests/baseline/` e tutto il contenuto di `tests/`
  - Qualsiasi file sotto `.ai-context/`, `src/`, `css/`, `tools/` (se presenti)
  - Nessuna modifica al codice dell'app, ai golden, al Changelog di prodotto oltre allo spostamento fisico
- **Input da task precedenti**:
  - Baseline 2.9 già presente: `tests/baseline/Esploratore_di_Polinomi-2.9.html` (T1.1)
  - Elenco file documentali da spostare: quello riportato sopra (verificato contro `README.md`)
- **Passi**:
  1. Verificare che tutti i file dell'elenco esistano in root (`ls` o equivalente). Segnalare eventuali assenti prima di procedere.
  2. Creare `Documentation/` se non esiste.
  3. Eseguire `git mv <file> Documentation/` per ciascuno dei file elencati (un comando per file o batch sicuro).
  4. Aprire `README.md` e aggiornare tutti i link relativi che puntavano ai file ora in `Documentation/` (es. `Changelog.md` → `Documentation/Changelog.md`, immagini analoghe).
  5. Aprire ogni `.md` spostato in `Documentation/` e correggere i riferimenti interni a immagini o altri `.md` che sono stati spostati insieme (path relativi aggiornati, es. `./CatSW.png` → `./CatSW.png` se co-locati, o path corretto).
  6. Verificare che `Esploratore_di_Polinomi.html` sia ancora in root e che `tests/baseline/Esploratore_di_Polinomi-2.9.html` non sia stato toccato.
  7. `git status` e `git log --follow -- Documentation/<un-file>` per confermare che la storia è preservata.
- **Comandi di verifica**:
  - `git status --short`
  - `ls Documentation/`
  - `git log --follow --oneline -- Documentation/Changelog.md` (o altro file chiave)
  - Controllo manuale dei link in `README.md` e nei `.md` di `Documentation/`
- **Criteri di «fatto»**:
  - Tutti i file dell'elenco sono in `Documentation/` e non più in root.
  - `README.md` punta correttamente alle risorse in `Documentation/`.
  - Nessun link interno rotto nei file spostati.
  - Storia git dei file spostati preservata (`git log --follow` mostra la catena precedente).
  - Monolite e baseline intatti.
- **Rollback**: `git mv Documentation/<file> .` per ogni file + ripristino manuale dei path in README e md; oppure `git checkout HEAD -- .` se non ancora committato.
- **Extra Startup Files**:
  - README.md

### T1.2 - S1 Estrazione meccanica (R2)
- **Rischio**: R2
- **Obiettivo**: Verificare che il monolite 2.9 funzioni in strict mode. Poi estrarre CSS in `css/`, JS identico in `src/legacy.js` caricato con `type="module"`, mantenere `Esploratore_di_Polinomi.html` come entry point (stesso nome). Aggiungere `tools/make_standalone.py` v0. Zero cambiamenti funzionali/visivi.
- **Precondizione**: T1.1.2 completato (struttura `Documentation/` già presente; monolite ancora in root).
- **File toccati**:
  - `Esploratore_di_Polinomi.html` (ridotto a entry + link CSS + script module)
  - `css/base.css` (nuovo, estratto dal monolite)
  - `src/legacy.js` (nuovo, JS del monolite identico, adattato solo per modulo se necessario)
  - `tools/make_standalone.py` (nuovo, v0)
- **Fuori scope esplicito**:
  - Nessuna modifica a `tests/baseline/`
  - Nessuna modifica funzionale, UI, testi, ottimizzazioni
  - Nessun refactoring logico del JS (solo estrazione meccanica)
  - Non toccare file in `Documentation/`
- **Input da task precedenti**:
  - Monolite sorgente: `Esploratore_di_Polinomi.html` (versione 2.9 in root)
  - Baseline immutabile: `tests/baseline/Esploratore_di_Polinomi-2.9.html`
  - Golden: `tests/golden/golden-2.9.json`
  - Mappa aree: `.ai-context/docs/dependency-map-2.9.md`
- **Passi**:
  1. Caricare il monolite attuale con `<script type="module">` (test di avvio) e verificare assenza di errori console + comportamento identico (strict mode).
  2. Estrarre il blocco `<style>` in `css/base.css`.
  3. Estrarre il blocco `<script>` in `src/legacy.js` (contenuto identico; aggiungere solo quanto strettamente necessario per `type="module"` se richiesto dalla verifica strict).
  4. Aggiornare `Esploratore_di_Polinomi.html` a entry minimale: markup, link a `css/base.css`, `<script type="module" src="src/legacy.js">`.
  5. Implementare `tools/make_standalone.py` v0: legge entry + CSS + legacy e produce un unico HTML funzionante da `file://`.
  6. Verificare golden in modalità modulo (`python -m http.server` + Playwright) e in standalone (`file://`).
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - Test manuale o Playwright: avvio, rotazione 3D, cambio f(z), viste
  - `python tools/make_standalone.py` e apertura del file generato
- **Criteri di «fatto»**:
  - `capture_golden.py --check` verde sia in modulo che in standalone.
  - Nessuna differenza funzionale/visiva rispetto alla baseline 2.9.
  - Strict mode verificato (nessun errore console).
- **Rollback**: ripristinare `Esploratore_di_Polinomi.html` dalla baseline o da git; eliminare `css/`, `src/legacy.js`, `tools/make_standalone.py`.
- **Extra Startup Files**:
  - .ai-context/docs/dependency-map-2.9.md
  - tests/baseline/Esploratore_di_Polinomi-2.9.html (solo riferimento, non modificare)

## M2 - Nucleo e moduli puri

### T2.1 - S2 Moduli puri con test Node (R2)
- **Rischio**: R2
- **Obiettivo**: Estrarre i quattro moduli puri (`core/poly-math.js`, `text/poly-text.js`, `shared/palette.js`, `views/surface3d/shaders.js`). Il legacy li importa. Aggiungere test Node che leggono la sezione `pure` di `tests/golden/golden-2.9.json`.
- **File toccati**:
  - `src/core/poly-math.js`
  - `src/text/poly-text.js`
  - `src/shared/palette.js`
  - `src/views/surface3d/shaders.js`
  - `src/legacy.js` (import dei puri)
  - `tests/unit/*.test.mjs` (nuovi)
- **Fuori scope esplicito**:
  - Nessuna modifica a kernel/state, viste complete, editor, persist, layout
  - Nessun cambiamento al comportamento runtime oltre all'import dei puri
- **Input da task precedenti**:
  - `src/legacy.js` e entry da T1.2
  - Golden pure section: `tests/golden/golden-2.9.json`
  - Aree pure da `.ai-context/docs/dependency-map-2.9.md` (algebra, palette, GLSL)
  - Contratto e mappa: `.ai-context/docs/core-contract.md`, `.ai-context/docs/module-map.md`
- **Passi**:
  1. Identificare nel legacy le funzioni pure indicate in dependency-map e module-map.
  2. Creare i quattro file di modulo con intestazione di contratto (≤ 20 righe) e export nominali.
  3. Far importare i puri da `src/legacy.js` e rimuovere le definizioni duplicate.
  4. Scrivere test Node (`node --test`) che esercitano le API pure confrontando con golden.
  5. Eseguire golden completi.
- **Comandi di verifica**:
  - `node --test tests/unit`
  - `python tools/capture_golden.py --check`
- **Criteri di «fatto»**:
  - `node --test` verde.
  - Golden verdi.
  - Moduli ≤ ~30 KB, solo export nominali, nessun side-effect.
- **Rollback**: rimuovere i nuovi moduli e i test; ripristinare le definizioni dentro `legacy.js`.
- **Extra Startup Files**:
  - .ai-context/docs/module-map.md
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/dependency-map-2.9.md

### T2.2 - S3a Nucleo: kernel e state (R3)
- **Rischio**: R3
- **Obiettivo**: Introdurre `core/kernel.js` e `core/state.js` secondo il contratto (bus, requestDraw, registri, state, setPoly, patch, getAnalysis, history). Il legacy continua a funzionare senza usarle ancora in modo massiccio. Test Node sul nucleo. `tools/check_deps.py` v0 operativo.
- **File toccati**:
  - `src/core/kernel.js`
  - `src/core/state.js`
  - `src/legacy.js` (eventuali import minimi)
  - `tools/check_deps.py` (nuovo o v0)
  - `tests/unit/` (test kernel/state)
- **Fuori scope esplicito**:
  - Nessun codemod sui 465 globali (è T2.3)
  - Nessuna estrazione di viste o funzioni L2
  - Nessuna modifica al formato JSON / `#v=`
- **Input da task precedenti**:
  - Moduli puri da T2.1
  - Contratto completo: `.ai-context/docs/core-contract.md`
  - Mappa moduli: `.ai-context/docs/module-map.md`
- **Passi**:
  1. Implementare `kernel.js` (bus, requestDraw coalescente, registerView/Tool/Persist, provide/use, $, css, dpr, size observer).
  2. Implementare `state.js` (oggetto state, setPoly, patch, getAnalysis memoizzato, history 1 livello) usando `poly-math`.
  3. Aggiungere intestazioni di contratto.
  4. Test Node che verificano le API pubbliche del contratto.
  5. `check_deps.py` v0: livelli L0-L3, no cicli, size ≤ 30 KB, presenza intestazione.
  6. Golden verdi (il legacy non deve rompersi).
- **Comandi di verifica**:
  - `node --test tests/unit`
  - `python tools/check_deps.py`
  - `python tools/capture_golden.py --check`
- **Criteri di «fatto»**:
  - Unit test verdi.
  - `check_deps.py` verde.
  - Golden verdi.
  - Contratto rispettato (nessun Proxy, setPoly unico punto di scrittura poly, ecc.).
- **Rollback**: eliminare kernel/state e test collegati; ripristinare legacy se modificato.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md


### T2.3 - S3b Codemod sui globali (R3)
- **Rischio**: R3
- **Obiettivo**: Codemod AST (acorn + eslint-scope o equivalente) che riscrive i 465 globali di stato verso i percorsi di `state`. `setPoly()` sostituisce `FV++`. Al termine nessun global di stato residuo nel legacy; golden verdi.
- **File toccati**:
  - `src/legacy.js` (riscrittura meccanica)
  - Eventuale script codemod in `tools/` (Node)
  - Test di regressione se necessari
- **Fuori scope esplicito**:
  - Nessuna estrazione di moduli L2
  - Nessuna modifica alle API del contratto già stabilite
  - Non toccare i moduli puri oltre agli import già presenti
- **Input da task precedenti**:
  - `src/core/state.js` e `kernel.js` da T2.2
  - Elenco globali e aree da `.ai-context/docs/dependency-map-2.9.md`
  - Contratto: `.ai-context/docs/core-contract.md`
- **Passi**:
  1. Preparare/verificare il codemod che mappa i nomi globali del monolite ai percorsi `state.*` e alle chiamate `setPoly`/`patch`.
  2. Eseguire il codemod su `src/legacy.js`.
  3. Rimuovere le dichiarazioni globali di stato ora redundant.
  4. Verificare che non restino globali di stato (grep / analisi scope).
  5. Golden completi + unit test.
- **Comandi di verifica**:
  - Analisi statica / grep residuali globali di stato
  - `node --test tests/unit`
  - `python tools/capture_golden.py --check`
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Nessun global di stato nel legacy.
  - Golden verdi.
  - `setPoly` è l'unico percorso di scrittura di `poly`.
- **Rollback**: ripristinare `src/legacy.js` dalla versione pre-codemod (git).
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md
  - .ai-context/docs/dependency-map-2.9.md
  
- **Extra Startup Files**:
.ai-context/docs/parity-checklist.md

## M3 - Viste

### T3.1 - S4 section (R3)
- **Rischio**: R3
- **Obiettivo**: Estrarre `views/section/` (stato, disegno, servizio di lettura per 3D e piano). Golden + e2e sezione verdi.
- **File toccati**:
  - `src/views/section/section.js`
  - `src/views/section/section.html` (frammento)
  - `src/legacy.js` (rimozione della parte section, registrazione vista)
  - Eventuali test e2e sezione
- **Fuori scope esplicito**:
  - Non toccare plane, surface3d, editor, layout, persist
  - Non modificare il contratto del nucleo
- **Input da task precedenti**:
  - Nucleo e state da T2.2/T2.3
  - Contratto servizi: `.ai-context/docs/core-contract.md` (servizio `section`)
  - Mappa: `.ai-context/docs/module-map.md`
  - Area section da dependency-map
- **Passi**:
  1. Creare il modulo section con intestazione contratto, possesso di `state.sec`, draw, resize.
  2. Esporre servizio `section` (`curve3D`, `plane`) in sola lettura.
  3. Registrare la vista via kernel; rimuovere codice equivalente dal legacy.
  4. Verificare golden e scenari e2e della sezione.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - Test e2e sezione (Playwright)
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden + e2e sezione verdi.
  - Nessun import L2→L2.
  - Servizio section disponibile e usato da chi ne ha bisogno senza import diretto.
- **Rollback**: ripristinare codice section nel legacy; eliminare la cartella views/section.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

### T3.2 - S5 plane (R3)
- **Rischio**: R3
- **Obiettivo**: Estrarre `views/plane/` con `addOverlay()` al posto del monkey-patch di `drawPlan`. Golden + e2e piano verdi.
- **File toccati**:
  - `src/views/plane/plane.js`
  - `src/views/plane/plane.html`
  - `src/legacy.js`
- **Fuori scope esplicito**:
  - Non toccare surface3d, section (già estratta), editor, root-tools, layout
- **Input da task precedenti**:
  - Servizio section da T3.1
  - Contratto: `addOverlay`, servizio `plane` in core-contract
  - Mappa moduli
- **Passi**:
  1. Estrarre piano GL, overlay, etichette, pannello radici, gesti.
  2. Sostituire il monkey-patch `drawPlan=...` con `plane.addOverlay(fn)`.
  3. Registrare vista e servizio `plane` (`toComplex`, `fromComplex`, `unitPx`, `addOverlay`).
  4. Golden + e2e piano.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - e2e piano
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden + e2e piano verdi.
  - Nessun monkey-patch residuo.
  - Overlay funzionante per gli strumenti futuri.
- **Rollback**: ripristinare codice piano nel legacy.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md
- Fatto 02/12/2026. Fuori da T3.2 (restano nel legacy): gesti del piano (pointer/touch/rotella), sonda di Newton, pannello Radici (texts), pannello piano (syncPl), markup. Gli strumenti pick/move/delete si agganciano ora con plane.addOverlay; l'hook del puntatore per i gesti si decide in S8.

### T3.3 - S6a surface3d: mesh, camera, pipeline GL (R3)
- **Rischio**: R3
- **Obiettivo**: Estrarre `views/surface3d/surface3d.js` (mesh CPU, camera, WebGL2, luci, pick, offset) e `shaders.js` (già puro). Golden + e2e 3D verdi.
- **File toccati**:
  - `src/views/surface3d/surface3d.js`
  - `src/views/surface3d/shaders.js` (già esistente da T2.1, eventuale aggiustamento)
  - `src/legacy.js`
- **Fuori scope esplicito**:
  - Panel e fallback2d sono T3.4
  - Non toccare le altre viste
- **Input da task precedenti**:
  - shaders puro da T2.1
  - Servizi section/plane
  - Contratto surface3d
- **Passi**:
  1. Estrarre mesh, camera, pipeline GL, luci, pick, offset verticale.
  2. Registrare vista `surface3d` e servizio `pick` / `rebuild`.
  3. Rimuovere dal legacy.
  4. Golden + e2e 3D.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - e2e 3D
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden + e2e 3D verdi.
  - Dimensione canvas a 1400×900 invariata (447 px circa).
- **Rollback**: ripristinare codice 3D nel legacy.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

### T3.4 - S6b surface3d: pannello e fallback 2D (R2)
- **Rischio**: R2
- **Obiettivo**: Aggiungere `panel.js` + `panel.html/css` e `fallback2d.js` caricato con `import()` solo se manca WebGL2. Golden verdi; fallback verificato forzando assenza WebGL2.
- **File toccati**:
  - `src/views/surface3d/panel.js`
  - `src/views/surface3d/panel.html`
  - `src/views/surface3d/panel.css`
  - `src/views/surface3d/fallback2d.js`
  - Eventuale aggiornamento di surface3d.js / legacy
- **Fuori scope esplicito**:
  - Nessuna modifica alle altre viste o al nucleo
- **Input da task precedenti**:
  - surface3d.js da T3.3
  - Contratto e module-map (fallback dinamico)
- **Passi**:
  1. Estrarre pannello a 3 pagine, range pdg, qualità, gesti 3D.
  2. Implementare fallback2d con `import()` condizionale.
  3. Verificare golden e forzare assenza WebGL2 per testare il fallback.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - Test manuale/Playwright con WebGL2 disabilitato
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden verdi.
  - Fallback 2D attivo e funzionante quando WebGL2 assente.
- **Rollback**: rimuovere panel e fallback; ripristinare se necessario.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

## M4 - Funzioni

### T4.1 - S7 editor e storico (R3)
- **Rischio**: R3
- **Obiettivo**: Estrarre `editor/` (bozza, pagine radici, modalità Normale/Radici/Testo, intestazione f(z)). Storico già in state. Golden verdi; Undo/Redo e Ctrl+Z/Y verificati.
- **File toccati**:
  - `src/editor/editor.js`
  - `src/editor/editor.css`
  - `src/legacy.js`
- **Fuori scope esplicito**:
  - root-tools, persist, layout
- **Input da task precedenti**:
  - state/history da T2
  - poly-math / poly-text
  - Contratto servizio `editor`
- **Passi**:
  1. Estrarre editor, bozza privata, modalità, intestazione cliccabile.
  2. Esporre servizio `editor` (`isOpen`, `stageRoot`, `reopen`).
  3. Collegare Undo/Redo e scorciatoie.
  4. Golden + verifica Undo/Redo.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - Test manuale Undo/Redo, Ctrl+Z/Y
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden verdi.
  - Undo/Redo e scorciatoie funzionanti.
- **Rollback**: ripristinare editor nel legacy.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

### T4.2 - S8 root-tools (R2)
- **Rischio**: R2
- **Obiettivo**: Estrarre `tools/root-tools.js` (radice dal piano, sposta, cancella; mutua esclusione). Golden verdi; tre strumenti e mutua esclusione verificati.
- **File toccati**:
  - `src/tools/root-tools.js`
  - `src/legacy.js`
- **Fuori scope esplicito**:
  - Non toccare persist e layout
- **Input da task precedenti**:
  - Servizi plane e editor
  - Contratto registerTool e state.ui.tool
- **Passi**:
  1. Estrarre i tre strumenti con mutua esclusione via registro kernel.
  2. Usare `plane.addOverlay` e servizio editor.
  3. Golden + verifica dei tre strumenti e esclusione reciproca.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - Test manuale dei tre tool
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden verdi.
  - Mutua esclusione e comportamento identico alla 2.9.
- **Rollback**: ripristinare nel legacy.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

### T4.3 - S9 persist (R3)
- **Rischio**: R3
- **Obiettivo**: Estrarre `persist/persist.js` con registro delle fette; aggiungere `data/presets.json` e `data/view-config.schema.json` (formato 2.9 congelato). Round-trip JSON e `#v=` identici ai golden; file 2.x caricabili.
- **File toccati**:
  - `src/persist/persist.js`
  - `data/presets.json`
  - `data/view-config.schema.json`
  - `src/legacy.js`
- **Fuori scope esplicito**:
  - Non modificare il formato JSON esistente (solo additivo se necessario)
  - Non toccare layout
- **Input da task precedenti**:
  - registerPersist da kernel
  - Contratto e schema atteso da core-contract / dependency-map
- **Passi**:
  1. Implementare persist con registro fette.
  2. Creare presets e schema (congelato 2.9).
  3. Verificare export/import, link `#v=`, caricamento file 2.x.
  4. Golden.
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - Test round-trip JSON e hash
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Round-trip e `#v=` identici.
  - File 2.x caricabili (confronto solo major version).
- **Rollback**: ripristinare persistenza nel legacy.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

### T4.4 - S10 layout (R2)
- **Rischio**: R2
- **Obiettivo**: Estrarre `layout/layout.js` e `css/mobile.css` (fullscreen, 50/50, pannelli flottanti, toolbar mobile, scroll lock) e far passare da `layout` la riga dei messaggi del link (`#lkmsg`). Golden di layout e e2e mobile verdi.
- **File toccati**:
  - `src/layout/layout.js`
  - `css/mobile.css`
  - `src/persist/persist.js` (solo: servizio `share()` e messaggi via bus al posto del callback `host.msg`)
  - `src/legacy.js` / entry se necessario (ponte `PS`: tolto il callback `msg`, collegamento di `#shr` e `#mshr` al servizio)
  - `.ai-context/docs/core-contract.md`, `.ai-context/docs/module-map.md` (revisione del contratto, vedi sotto)
- **Fuori scope esplicito**:
  - Nessuna nuova feature UI
  - Nessun cambio al formato JSON/link (resta il 2.9) né alle fette `f`/`view` (le spezza T4.5)
- **Input da task precedenti**:
  - state.ui (fs, mobile, scrollLock)
  - Contratto eventi fs:changed ecc.
  - Changelog 2.9 per comportamento mobile esatto
  - Esito T4.3: Esporta/Condividi/`#v=` vivono in `persist/persist.js`; oggi il legacy li espone con il ponte `PS` e mostra i messaggi in `#lkmsg` con il callback `msg` (id di `layout`, non di `persist`); il bottone `#mshr` della toolbar mobile chiama `PS.shareTop`
- **Passi**:
  1. Estrarre toolbar mobile, pin, scroll lock, fullscreen e 50/50.
  2. Collegare eventi e state.ui.
  3. Revisione del contratto (da scrivere in §8 di `core-contract.md` e nelle righe di `module-map.md` prima del codice):
     - `persist` espone il servizio `share()` (equivale a `shareTop`: con bozza aperta usa il percorso della bozza, altrimenti copia il link della configurazione confermata);
     - `persist` non scrive più in `#lkmsg`: emette `ui:message {text, level:'info'|'error', area:'link'}` (campo `area` additivo); `layout` mostra in `#lkmsg` solo i messaggi con `area:'link'`, così gli errori di disegno del kernel restano in console come oggi (nessun cambiamento visibile).
  4. Collegare `#mshr` (layout) e `#shr` a `use('persist').share()`; eliminare dal legacy il callback `msg`.
  5. Golden layout + e2e mobile; ripetere `tests/e2e/persist_e2e.py` (stesso esito di T4.3: nessuna differenza di messaggi o link rispetto alla baseline).
- **Comandi di verifica**:
  - `python tools/capture_golden.py --check`
  - e2e mobile / layout e `tests/e2e/persist_e2e.py`
  - `node --test tests/unit/*.test.mjs`
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Golden e e2e mobile verdi.
  - Comportamento identico alla 2.9 (criterio hover:none + pointer:coarse).
  - Messaggio, classe (`ed-msg`, `ed-msg err`) e chiusura al click di `#lkmsg` identici alla 2.9.
  - `core-contract.md` e `module-map.md` aggiornati nello stesso commit.
- **Rollback**: ripristinare nel legacy + css; ripristinare il callback `msg` nel ponte `PS`.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

### T4.5 - S10b Fette di persistenza per modulo (R3)
- **Rischio**: R3 — `applyView` pilota il DOM con eventi sintetici e l'ordine di applicazione è rilevante; nessun golden lo copre.
- **Obiettivo**: Togliere dal legacy `viewState`/`applyView` e le fette transitorie `f` e `view` (registrate da `legacy.js` in T4.3): ogni modulo (`surface3d`, `plane`, `section`, `layout`, `editor`) registra la propria fetta con `registerPersist`. Il JSON e il link `#v=` restano identici a quelli della 2.9.
- **File toccati**:
  - `src/views/surface3d/*`, `src/views/plane/*`, `src/views/section/*`, `src/layout/layout.js`, `src/editor/editor.js`
  - `src/persist/persist.js` (applicazione ordinata delle fette)
  - `src/legacy.js` (rimozione di `viewState`, `applyView`, `registerPersist('f'|'view')` e del ponte `PS`)
  - `data/view-config.schema.json` (la mappa `x-state` diventa la mappa per fetta)
  - `tests/unit/`, `tests/e2e/persist_e2e.py`, docs del contratto
- **Fuori scope esplicito**:
  - Nessun cambio di formato, di nomi di chiave o di default.
  - Non correggere qui i bug di T5.2 (neanche quello dei gestori di qualità): la parità con la baseline resta il criterio.
- **Input da task precedenti**:
  - T4.3: `persist` con `normView`/`parseCfg`, `applyConfig`, schema con `x-state`; fette `f`/`view` registrate dal legacy; opzione `set(obj, {partial, rebuild})`.
  - Ordine che `applyView` rispetta oggi e che va preservato (o dimostrato indifferente): Newton spento prima del cambio di R; `plan` azzera `sec.rx` prima di `sectionView`; `build`/`rebuild` prima di livello e camera; `syncPl()` e `full()` una sola volta in fondo.
- **Passi**:
  1. Test di ordine che registrano le chiamate `set` delle fette su una configurazione completa e le confrontano con la sequenza della 2.9 (misurata, non assunta).
  2. Decidere e documentare nel contratto come `persist` ordina le fette (priorità nella registrazione o fase `pre`/`post` ed evento finale unico).
  3. Spostare una fetta per volta, partendo dalla più isolata (`section`), con `persist_e2e.py` e golden verdi a ogni passo.
  4. Rimuovere `PS`, `viewState`, `applyView` dal legacy e le due registrazioni transitorie.
- **Comandi di verifica**:
  - `node --test tests/unit/*.test.mjs`
  - `python tools/capture_golden.py --check`
  - `tests/e2e/persist_e2e.py` (13 casi di parità con la baseline) e gli e2e dei moduli toccati
  - `python tools/check_deps.py`
- **Criteri di «fatto»**:
  - Nel legacy non resta codice di persistenza.
  - Round-trip JSON e `#v=` identici alla baseline su tutti i casi; file 2.x caricabili.
  - Ordine di applicazione verificato da test.
- **Rollback**: ripristinare le fette transitorie nel legacy (T4.3).
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md

## M5 - Chiusura
<next_task>
### T5.1 - S11 Rimozione del legacy e chiusura (R2)
- **Rischio**: R2 (presuppone T4.5: senza di esso nel legacy resta la persistenza)
- **Obiettivo**: Rimuovere `src/legacy.js`, completare lint, standalone finale, documentazione, README/Guida, CHANGELOG 3.0, impostare `APPV = 3.0`. `check_deps.py` verde; 2.9 e 3.0 equivalenti sui golden; piano e governance allineati.
- **File toccati**:
  - `src/legacy.js` (rimozione)
  - `src/main.js` (bootstrap completo)
  - `src/editor/editor.js` e `data/presets.json` (preset con un'unica sorgente, vedi passo 5)
  - `tests/unit/` (test che leggono `legacy.js`, ad es. `plane.test.mjs`, e `persist-presets.test.mjs`)
  - `Changelog.md` (o `Documentation/Changelog.md`) — solo delta 3.0
  - README / Guida (senza riferimenti AI/workflow)
  - Eventuali docs finali
  - `APPV` (oggi `export const APPV` in `persist.js`) / version string nell'entry
- **Fuori scope esplicito**:
  - Nessuna nuova funzionalità
  - Non toccare i golden di riferimento 2.9
- **Input da task precedenti**:
  - Tutti i moduli L0-L3 presenti e funzionanti
  - Contratto e module-map
  - Invarianti di governance (APPV resta 2.9 fino a questo task)
  - Debito T4.3: i preset sono duplicati (`PRE`/`TIP` in `editor.js` e `data/presets.json`); un test li tiene allineati finché non c'è una sola sorgente.
- **Passi**:
  1. Completare `main.js` come unico bootstrap; eliminare legacy.
  2. Lint e `check_deps.py` finali.
  3. Standalone finale funzionante.
  4. Aggiornare o eliminare i test unit che leggono `src/legacy.js`, rimuovendo i riferimenti al legacy.
  5. Preset a sorgente unica: l'editor li legge da `data/presets.json` (nel bootstrap, senza rendere asincrono l'avvio dell'editor), si rimuovono `PRE`/`TIP`, il test di allineamento diventa un test di forma. Se il caricamento di dati non è compatibile con lo standalone, incorporare i preset in fase di `make_standalone.py`.
  6. Aggiornare Changelog con sezione 3.0 («suddivisione interna in moduli, nessuna modifica funzionale»); le correzioni di T5.2 compaiono in una sezione «Correzioni» separata.
  7. Aggiornare README/Guida (solo prodotto, niente AI).
  8. Impostare APPV/version a 3.0.
  9. Verifica golden 3.0 vs baseline 2.9.
  10. Allineamento piano e SOLUTION_GOVERNANCE (a cura utente per marker e status).
- **Comandi di verifica**:
  - `python tools/check_deps.py`
  - `python tools/capture_golden.py --check`
  - `node --test tests/unit`
  - Confronto funzionale 2.9 vs 3.0
- **Criteri di «fatto»**:
  - Nessun legacy residuo.
  - check_deps e golden verdi.
  - 2.9 e 3.0 equivalenti.
  - APPV = 3.0.
  - Preset con una sola sorgente.
  - Documentazione prodotto pulita.
- **Rollback**: non previsto in chiusura; in caso di problemi gravi ripristinare da git prima del commit di chiusura.
- **Extra Startup Files**:
  - .ai-context/docs/core-contract.md
  - .ai-context/docs/module-map.md
</next_task>
---

### T5.2 Fix bug scoperti

Raccolta dei difetti emersi durante la conversione, anche preesistenti nella 2.9. Regola: ogni difetto scoperto in un task si annota qui nello stesso commit del task; la correzione si fa dopo la conversione, con parità baseline come prima (la baseline 2.9 non si tocca: dopo i fix i test di parità vanno aggiornati dove la baseline è la parte sbagliata). Non si corregge un bug dentro un task di estrazione.

#### Bug confermati
- **Gestori di qualità registrati dopo `loadHash()`** (da T3.4). Gli handler di p-sm, p-mt, p-lu, p-ld, p-bu, p-bd, p-*-i, p-lm (oggi `initQuality()` in `src/views/surface3d/panel.js`) vengono registrati dopo `loadHash()` in `legacy.js`. `applyView` li pilota con eventi sintetici (ck/sl), quindi con `graphics` nell'hash all'avvio nessun handler li riceve: i controlli mostrano i valori dell'hash ma `state.s3.gfx` resta di default. Presente nella baseline 2.9.
  - Fix: registrarli prima di `loadHash()` (fondere `initQuality` in `initPanel`, o far sì che `main.js` chiami l'init prima).
  - Test: e2e che carica con `graphics` nell'hash e verifica `state.s3.gfx` e che il 3D cambi.
  - Effetto su T4.3: `tests/e2e/persist_e2e.py` confronta con la baseline; il caso con `graphics` (casi `completo-2.9` e `solo-vista`) dopo il fix non sarà più uguale alla baseline, che continua a esportare `gfx` di default. Aggiornare il test: per quei casi confrontare con il valore atteso (l'hash), non con la baseline.
- **`ticks()` con estremo non finito** (da T4.1/T4.2). Con un estremo non finito il ciclo for fa push senza fine e lancia «RangeError: Invalid array length» durante il disegno della sezione. Con f=z³−1 e editor chiuso, aggiungere dal piano la radice a circa 0.79+0.79i interrompe `applyDraft` prima di `histPush`: f(z) cambia ma Undo non compare. Presente anche nella baseline 2.9.
  - Fix proposto: guard iniziale `if(!isFinite(a)||!isFinite(b)||!(b>a))return[]` (R1).
  - Verifica: lo scenario `sc_known_ticks` di `tests/e2e/editor_tools_e2e.py` passa da XFAIL a XPASS, e va promosso a verifica.

#### Incoerenze minori (T4.3, nessun errore di calcolo)
- Il messaggio «Appunti non disponibili, copia il link: …» di Condividi viene mostrato in `#lkmsg` come messaggio informativo (classe `ed-msg`, non `ed-msg err`) anche se è un fallimento della copia. Presente nella 2.9. Decisione da prendere: lasciarlo (comportamento della 2.9) oppure segnarlo come errore.
- I campi 3 e 4 di ogni elemento di `PRE` (`aux` in `data/presets.json`) vengono destrutturati e mai usati dall'editor: dati morti. Eliminarli insieme alla sorgente unica dei preset (T5.1, passo 5) dopo aver controllato che non servano a nulla.
- `leadOf` e `zeroA` sono definite sia in `editor.js` sia in `persist.js` (due righe ciascuna). Sistemare con una sola definizione in un modulo L0 (`poly-math.js`) quando si tocca di nuovo l'editor.

#### Note di processo
- T4.2 è stato chiuso con `tests/unit/plane.test.mjs` rosso: il test contava tre `use('plane').addOverlay(` in `legacy.js`, che T4.2 aveva spostato in `tools/root-tools.js`. Corretto nel commit di T4.3. Criterio da applicare a ogni task: eseguire tutti gli unit test e riportare l'esito completo (non solo i test del modulo nuovo) prima del commit.
- I test che leggono il testo di `src/legacy.js` (oggi `plane.test.mjs`) vanno aggiornati in T5.1 quando il file sparisce.

### M42 - END OF PLAN

#### T42.1 Guru Meditation

