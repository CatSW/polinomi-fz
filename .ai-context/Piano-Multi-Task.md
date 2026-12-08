---
title: Piano Multi-Task Esploratore f(z) 3.0 - Modularizzazione
solution: polinomi-fz
release_target: Esploratore di polinomi 3.0
updated: 2026-12-08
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

### T5.1 - S11 Rimozione del legacy e chiusura (R2, spezzato in sotto-task)

Nota di revisione (2026-12-06): `src/legacy.js` non era solo da svuotare dei moduli già pronti: conteneva ancora logica viva senza proprietario (gesti e sonda del piano, pannello del piano, controlli 3D, `drawSurf2D`/`refCirc`/`DQ`, orchestrazione e loop). T5.1 resta il task-contenitore; il lavoro è suddiviso nei sotto-task qui sotto, ciascuno con commit `[PFZ-T5.1x]` e verifica locale completa (`check_deps`, `node --test` con reporter TAP, golden `--check`, tutti gli `tests/e2e/*.py`). Il criterio di chiusura di T5.1 è quello originale: `src/legacy.js` rimosso, `check_deps.py` verde, 2.9 e 3.0 equivalenti sui golden, standalone, documentazione, `APPV = 3.0`. Le correzioni di T5.2 vengono dopo la chiusura di T5.1f.

**Regole valide per tutti i sotto-task**
- Nessun import tra moduli L2: i moduli si parlano con i servizi del kernel (`use`/`provide`), con gli eventi del bus o con l'host transitorio fornito dal legacy.
- L'host del legacy e il servizio transitorio `legacyView` possono solo restringersi, mai crescere (eccezione: un membro nuovo di host è ammesso se serve a spostare un blocco e sparisce in T5.1e).
- Ogni spostamento è alla lettera: le formule e le sequenze di eventi non cambiano. Dove possibile un test di parità (vecchio vs nuovo) o un test unit con DOM finto.
- Un sotto-task R3 (contratto o comportamento globale) richiede perimetro negativo esplicito, riga in §8 del contratto e rollback `git revert`.

**Stato al 2026-12-06**
| Sotto-task | Contenuto | Rischio | Stato |
|---|---|---|---|
| T5.1a | `text/readout.js` (L0): `tf`, `ticks`, `fmt`, `cP`, `ang1`, `curItems`, `curHTML` | R1 | fatto |
| T5.1b1 | sonda di Newton in `plane`; `text/newton.js` (L0) | R2 | fatto |
| T5.1b2 | gesti sul piano in `plane`; `root-tools` con `addPointerHandler` (regola 7 del contratto) | R3 | fatto |
| T5.1b3 | pannello del piano (`plan-panel`, specchi `pl-*`, pagine, apertura) in `plane` | R2 | fatto |
| T5.1c1 | scala R e quota in `panel.js`, servizio `panel3d`; controlli `r`, `lv`, `fit`, `s1`, `pl-r`/`pl-rn`/`pl-rl` | R3 | fatto |
| T5.1c2 | altri controlli della barra 3D | R2 | fatto |
| T5.1c3 | controlli della modalità Newton | R2 | fatto |
| T5.1c4 | distribuzione solo http: rimozione di make_standalone, controllo del case, `.nojekyll`, istruzioni di esecuzione locale | R1 | fatto |
| T5.1d | disegno 2D sul 3D, qualità dinamica, colori | R2 | fatto |
| T5.1e | `main.js` e rimozione del legacy | R3 | fatto |
| T5.1f | preset a sorgente unica, standalone, test, Changelog 3.0, README/Guida, `APPV` | R2 | da fare |

**Nota di revisione (aggiunta 2026-12-06, distribuzione)**
L'app si distribuisce solo via http: GitHub Pages; in locale `python -m http.server 8000` dalla radice. Lo standalone monolitico non è più un obiettivo. Criterio di chiusura di T5.1: `src/legacy.js` rimosso, `check_deps.py` verde (incluso il controllo del case), 2.9 e 3.0 equivalenti sui golden, documentazione, `APPV = 3.0`.

---

### T5.1c2 - Controlli della barra 3D in `panel.js` (R2)
- **Rischio**: R2 (spostamento di handler; il contratto non cambia).
- **Obiettivo**: i controlli `h`, `dm`, `hf`, `up`, `l`, `a`, `an`, `rc` della barra e `syncHf` passano da `legacy.js` a `panel.js`, che già possiede le copie `p-*`. Il legacy non assegna più handler a questi id.
- **File toccati**: `src/views/surface3d/panel.js` (oggi ~16,5 KB, limite del modulo da rispettare), `src/legacy.js`, `tests/unit/panel3d.test.mjs` (nuovi casi), documenti (`module-map.md`, riga in §8 del contratto).
- **Dettagli da rispettare**:
  - `hf` impone `cy3 = 0`, chiama `cenSync()`, `build()` e `full()` (host); `dm` chiama `build()` e `full()`; `h` ha `oninput` (heights + drawSurf) e `onchange` (build + drawSurf).
  - `syncHf` dipende dai coefficienti non reali (`state.poly.KJ`): resta chiamato dal legacy (avvio, editor, root-tools via host) finché non c'è main.js; in `panel.js` è esposto da `panel3d` (nuovo membro `syncHf`) e l'host `syncHf` del legacy lo inoltra.
  - Le fasi `dominio`, `barra`, `altezza` della fetta `view.s3` continuano a usare `ev/sl/ck/sel` di `legacyView` (spariscono in T5.1e).
- **Fuori scope esplicito**: `bn`, `it`, `pb`, `pp`, `c` (T5.1c3); nessuna modifica a formule o ordine degli eventi.
- **Input da task precedenti**: servizio `panel3d` (T5.1c1); host di `initPanel` ridotto a `full`, `fullLv`, `rebuild`, `resetView`, `touchAge`, `markTouch`, costanti.
- **Verifica**: `FromLlm-T5_1c2-verify.py`; in particolare `panel_e2e.py`, `surface3d_e2e.py`, `fallback2d_e2e.py`, `persist_e2e.py`.

### T5.1c3 - Controlli della modalità Newton (R2)
- **Rischio**: R2 (`bn` chiama `rebuild`, ma via host).
- **Obiettivo**: `bn`, `it`, `pb`, `c` passano a `plane`; `pp` (fase di colore, `state.s3.pph`) a `panel.js` con la sua copia `p-pp` (oggi in `syncPl` e in `$('p-pp').onchange` nel legacy). `capt()`/`tfc()` (didascalie dipendenti dalla modalità) restano in attesa di T5.1e se toccano elementi di altre viste.
- **File toccati**: `src/views/plane/plane.js`, `src/views/surface3d/panel.js`, `src/legacy.js`, test unit, documenti.
- **Dettagli da rispettare**:
  - `bn` onchange: `state.pl.mode`, abilita/disabilita `it`, `pb`, `d1`, `st`, `rs` (attivi solo in modalità Newton), disabilita `pp` e `c` in Newton, poi `rebuild()` (host).
  - `syncPl` del legacy si riduce a `PB.syncPanel()` più l'hook di `root-tools` (resta fino a T5.1e).
  - `plane.js` ha oggi ~27 KB: se lo spostamento supera il limite del modulo, i controlli vanno in `views/plane/controls.js` (stessa fetta, L2) e non in `plane.js`.
- **Verifica**: come T5.1c2, con attenzione a `plane_e2e.py`, `root_tools_e2e.py`, `editor_tools_e2e.py`.

### T5.1c4 - Distribuzione solo http (R1)
- **Prima di scrivere**: nuova sessione con context-request. File da leggere: `tools/check_deps.py`, `Documentation/Changelog.md`, `.gitignore`, `Esploratore_di_Polinomi.html`, `README`, i file della Guida del prodotto, `SOLUTION_GOVERNANCE.md`, `module-map.md`, più `ls.txt` e questo comando da `.turbo-ai`:
  `rg -n -i "make_standalone|standalone|dist/|file://" .. -g "!tests/baseline/**" -g "!tests/golden/**" -g "!.git/**" -g "!.ai-context/Piano-Multi-Task.md" | Set-Clipboard -PassThru`
- **Cosa**:
  - Rimuovere `tools/make_standalone.py` e ogni riferimento: riga di governance, righe di `module-map.md` (strutture, sottoinsieme ES, S1, S11), `dist/` nel `.gitignore`.
  - `check_deps.py`: per ogni import relativo in `src/`, ogni `src`/`href` dell'entry e ogni `fetch`/`import()` con stringa letterale, il percorso deve coincidere **esattamente** (case incluso) con una voce di `git ls-files`; errore anche per due file che differiscono solo per il case. Si confronta con l'indice git e non con il disco: su Windows con `core.ignorecase=true` un rinomino di sole maiuscole non viene registrato, e Pages serve il nome vecchio.
  - Aggiungere `.nojekyll` alla radice, se manca.
  - README: sezione «Eseguire in locale» (se scarichi lo ZIP: estrai mantenendo le cartelle, `python -m http.server 8000` dalla cartella, apri `http://localhost:8000/Esploratore_di_Polinomi.html`, non aprire con doppio clic perché da `file://` non parte). Guida del prodotto: solo se oggi parla di file o uso offline.
  - Governance aggiornata. Il Changelog non si tocca: la sezione 3.0 si scrive in T5.1f.
- **Decisione D1**: messaggio per chi apre da `file://` (oggi pagina bianca). Uno `<script>` classico di poche righe nell'entry lo risolve, ma è una novità visibile. Io lo farei.

### T5.1d - Disegno 2D sul 3D, qualità dinamica e colori (R2)
- **Rischio**: R2.
- **Obiettivo**: fuori dal legacy `drawSurf2D` (fasi bg/fg), `refCirc`, `setGL3`, `loadFB`, `DQ` (qualità dinamica) e gli helper di colore `PALTIP`, `bcols`, `pcol`, `colorAt`.
- **File toccati**: nuovo modulo L2 `src/views/surface3d/overlay2d.js` per `drawSurf2D`/`refCirc` (non va in `surface3d.js`, già a ~30,4 KB); `colorAt`/`pcol`/`bcols` in un modulo L0/L1 puro da decidere nel task (`colorAt` dipende da `state.poly` e da Newton: passare i dati come argomenti, come in `text/newton.js`); `DQ` dove vive già la qualità (`panel.js`) o in un modulo proprio; `src/legacy.js`, host di `surface3d` e di `plane` (`drawSurf2D`, `colorAt`, `setGL3`, `dqOn`), test unit, documenti.
- **Dettagli da rispettare**: `drawSurf2D` legge il cammino e il punto della sonda (`plane`: `legacyBridge.getPath`/`isDot` oggi) e usa le funzioni di proiezione di `surface3d`; le fasi `bg`/`fg` sono comuni a WebGL2 e Canvas 2D (`fallback2d.js`).
- **Verifica**: `surface3d_e2e.py`, `fallback2d_e2e.py` (forzando l'assenza di WebGL2), golden.

### T5.1e - `main.js` e rimozione del legacy (R3)
- **Rischio**: R3 (cambia il flusso di disegno e di avvio; tocca il contratto).
- **Obiettivo**: `src/main.js` diventa l'unico bootstrap; `src/legacy.js` è rimosso; l'entry HTML carica `src/main.js`; spariscono gli host transitori e `legacyView`.
- **Contenuto da portare in `main.js`** (o nei moduli proprietari): `analyze`, `texts`, `full`, `fullLv`, `rebuild` (verso `requestDraw` del kernel dove opportuno), `size`, loop `requestAnimationFrame`, `ResizeObserver`, aggiornamento del tema, didascalie (`capt`, `tfc`), `chip`/`eolFix`/`eolAll`, posizione del pannello dei dati (`fsPos`), tasto Ctrl+R, testi di versione (`rdm`, `vpre`), `bus.on('view:applied')`, cablaggio di editor, layout e root-tools, sequenza di avvio (`initGL` … `loadHash`).
- **`legacyView`**: `ev/sl/ck/sel` e `planViewSet` spariscono; le fette di persist impostano i controlli o lo stato direttamente (decidere nel task: helper condiviso `shared/dom.js` oppure proprietà del modulo che possiede il controllo).
- **Perimetro negativo**: nessun cambio di comportamento osservabile, di formato JSON o di link condivisi; non si toccano i golden 2.9; `APPV` resta 2.9 fino a T5.1f.
- **Rollback**: `git revert` del commit; l'entry torna a `src/legacy.js`.
- **Verifica**: tutti gli e2e e i golden; avvio senza errori di pagina/console; test unit che leggono `legacy.js` aggiornati o rimossi (vedi T5.1f passo 4, anticipato se serve).

### T5.1f - Chiusura di T5.1 (R2)
- **Rischio**: R2.
- **Obiettivo**: lint e `check_deps` finali; test unit che leggono `src/legacy.js` aggiornati o rimossi; preset a sorgente unica; Changelog 3.0; README e Guida (solo prodotto); `APPV` e version string a 3.0.
- **Rimosso**: lo standalone finale e l'estensione di `make_standalone.py`.
- **Decisione D2**: preset in `data/presets.js` con export nominali `PRE`/`TIP` (consigliato: sincrono, nessun `fetch`, rientra nel sottoinsieme ES, importabile da `node --test`) oppure `data/presets.json` letto con `fetch` (avvio asincrono e un caso di errore in più).
- **Testo Changelog 3.0**:
  ## [3.0] — AAAA-MM-GG
  Suddivisione interna in moduli, nessuna modifica funzionale.
  ### Modificato
  - L'applicazione è formata da più file e va servita via http(s): si usa dall'indirizzo pubblicato oppure in locale con un piccolo server (vedi README). Non si apre più con doppio clic da `file://`; l'HTML singolo delle versioni 2.x resta valido.
  - Formato JSON e link condivisi invariati: file e link 2.x si caricano.
  
Documentazione, solo a codice finito: README e Manuale dicono ancora di aprire il file con doppio clic. Va sostituito con «serve http: pagina pubblicata, oppure in locale python -m http.server 8000 dalla radice e http://localhost:8000/Esploratore_di_Polinomi.html». Il resto non cambia.

---

**Debito e note per la sessione successiva**
- `tests/e2e/*.py`: tutti usano `ThreadingTCPServer` (il server a thread singolo causava timeout casuali di avvio pagina). `persist_e2e.py` impiega ~115 s anche così: non è un difetto, ha attese reali.
- Il bundler non segnala file richiesti ma assenti (`src/main.js` non esiste ancora): controllare sempre che ogni percorso richiesto sia nel bundle.
- Procedura per ogni sotto-task: context-request → context-out → ZIP `FromLlm-<id>.zip` con file modificati e script `.turbo-ai/temp/FromLlm-<id>-verify.py` → `ToLlm.txt` → commit `[PFZ-<id>]`.

---

### T5.2 Fix bug scoperti (T5.2a chiuso; ora T5.2b)

Raccolta dei difetti emersi durante la conversione, anche preesistenti nella 2.9. Regola: ogni difetto scoperto in un task si annota qui nello stesso commit del task; la correzione si fa dopo la conversione, con parità baseline come prima (la baseline 2.9 non si tocca: dopo i fix i test di parità vanno aggiornati dove la baseline è la parte sbagliata). Non si corregge un bug dentro un task di estrazione. Le fix si annotano man mano nel Changelog 3.0, sezione «Corretto».

#### Sotto-task
- **T5.2a** (fatto): `ticks()` in `src/text/readout.js`. Causa reale: intervallo più stretto della risoluzione dei valori (passo minore dell'ulp di v, quindi `v+=s` non avanza: ciclo infinito, «Invalid array length»). Gli estremi non finiti davano già `[]` nella formula originale. Fix: guard iniziale non finito/vuoto + uscita al primo passo senza avanzamento (R1). `sc_known_ticks` promosso a `sc_ticks` in `editor_tools_e2e.py`. Se in locale `sc_ticks` fallisce ancora, il chiamante di `ticks()` riceve un intervallo diverso da quello ipotizzato: servono i punti di chiamata (`rg -n "ticks\(" src`).

- **T5.2b** (corrente, R2): gestori di qualità registrati dopo `loadHash()` (da T3.4). Gli handler di p-sm, p-mt, p-lu, p-ld, p-bu, p-bd, p-*-i, p-lm (oggi `initQuality()` in `src/views/surface3d/panel.js`) vengono registrati dopo `loadHash()`. `applyView` li pilota con eventi sintetici (ck/sl), quindi con `graphics` nell'hash all'avvio nessun handler li riceve: i controlli mostrano i valori dell'hash ma `state.s3.gfx` resta di default. Presente nella baseline 2.9.
  - Fix: registrarli prima di `loadHash()` (fondere `initQuality` in `initPanel`, o far sì che `main.js` chiami l'init prima).
  - Test: e2e che carica con `graphics` nell'hash e verifica `state.s3.gfx` e che il 3D cambi.
  - Effetto su T4.3: `tests/e2e/persist_e2e.py` confronta con la baseline; il caso con `graphics` (casi `completo-2.9` e `solo-vista`) dopo il fix non sarà più uguale alla baseline, che continua a esportare `gfx` di default. Aggiornare il test: per quei casi confrontare con il valore atteso (l'hash), non con la baseline.
  - File da richiedere: `src/views/surface3d/panel.js`, `src/main.js`, `src/persist/persist.js`, `tests/e2e/persist_e2e.py`, `tests/unit/panel3d.test.mjs`, `tests/e2e/surface3d_e2e.py`, `Documentation/Changelog.md`.
#### Esito T5.2b
- Fix: `initQuality` fusa in `initPanel` (`panel.js`); `main.js` non la chiama più. I gestori p-sm, p-mt, p-lu, p-ld, p-bu, p-bd, p-*-i, p-lm nascono prima di `loadHash()`: con `graphics` nel link `state.s3.gfx` segue il link.
- Test: `panel3d.test.mjs` (+2), `persist_e2e.py` 1.3.0 (casi con `graphics`: baseline con i controlli azionati a mano; nuovo `gfx_hash_check`: stato e 3D), `capture_golden.py` 1.3 (`link_load_export` atteso = grafica dello stato che ha generato il link). Casi toccati in persist_e2e: completo-2.9, solo-vista, file-2.3 (il task ne citava due).
- Changelog 3.0: voce in «Corretto». Governance: eccezione agli invarianti per i difetti 2.9 e riga sul riferimento dei link con `graphics`.
- Dimensione: panel.js 18,8 KB, nessun debito.
- Verifica: check_deps OK; unit <N> su <N>; golden OK; e2e OK  ← compilare dai numeri di ToLlm.txt.

- **T5.2c** (corrente, R1): incoerenze minori, vedi sotto. File da richiedere: `src/editor/editor.js`, `src/persist/persist.js`, `src/core/poly-math.js`, `src/data/presets.js`, `tests/unit/presets.test.mjs`, `tests/unit/poly.test.mjs`, `tests/unit/persist.test.mjs`, `Documentation/Changelog.md`.

#### Incoerenze minori (T4.3, nessun errore di calcolo)
- Messaggio «Appunti non disponibili, copia il link: …» di Condividi: **deciso, resta informativo** (classe `ed-msg`, come nella 2.9). Nessuna modifica.
- I campi 3 e 4 di ogni elemento di `PRE` (`aux`) vengono destrutturati e mai usati dall'editor: dati morti. Eliminarli insieme alla sorgente unica dei preset (T5.1, passo 5) dopo aver controllato che non servano a nulla; verificare prima se T5.1 l'ha già fatto.
- `leadOf` e `zeroA` sono definite sia in `editor.js` sia in `persist.js` (due righe ciascuna). Una sola definizione in `poly-math.js` (L0).

#### Note di processo
- Criterio per ogni task: eseguire tutti gli unit test e riportare l'esito completo (non solo i test del modulo nuovo) prima del commit.
- I link con `graphics` si confrontano con lo stato atteso, non con la baseline (golden `link_load_export` e `persist_e2e.py`): vedi governance.
- **Chiusura di T5.2 (cioè di T5.2c):** rivedere la frase di intestazione del Changelog 3.0 («Suddivisione interna in moduli, nessuna modifica funzionale.»): ora ci sono due correzioni in «Corretto». Aggiornare anche la stessa frase citata nella sezione «Documentation & Changelog Policy» di `SOLUTION_GOVERNANCE.md`.

#### **Extra Startup Files**:
- src/editor/editor.js
- src/persist/persist.js
- src/core/poly-math.js
- src/data/presets.js
- tests/unit/presets.test.mjs
- tests/unit/poly.test.mjs
- tests/unit/persist.test.mjs
- Documentation/Changelog.md

### M42 - END OF PLAN
<next_task>
#### T42.1 Guru Meditation
</next_task>
