---
title: Piano Multi-Task CubicPlusPlus - Evoluzione 3D & Rendering
solution: polinomi-fz
alias: CubicPlusPlus
updated: 2026-12-13
status: IN_PROGRESS
workflow: TDM 1.6
---

## M1 — Miglioramenti funzionali su vista 3D [DETTAGLIATA]

### 1.1 Audit e ottimizzazione autorange (RPG e quota |f|) — v3.1
<task tid="1.1">
Title: Audit e ottimizzazione autorange (RPG e quota |f|) — v3.1
Objective: Individuare la logica attuale di autorange al cambio/definizione di f(z) (verificando se aggiorna già la quota |f|) e aggiornarla affinché RPG e quota |f| risultino equilibrati e leggibili su z³ - 1, z² - 1 (curva chiusa e contenuta nel dominio) e polinomi di grado 5–8 senza esplosione ai bordi.
Risk: R2 · Dependencies: none · Doc impact: note
Target Paths / Actions:
- Audit preliminare e modifica in: `src/views/surface3d/panel.js`, `src/main.js`, `src/core/state.js` (con eventuale verifica di `src/views/surface3d/surface3d.js`).
- Aggiornare i casi di test in `tests/unit/panel3d.test.mjs` e `tests/unit/state.test.mjs` (ed eventuale verifica in `tests/e2e/surface3d_e2e.py`).
- Aggiornare la nota doc in `.ai-context/doc-notes/1.1.md`.
- Mantenere invariati i casi intenzionali in cui oggi l'autorange non deve scattare.
Acceptance criteria:
- Verificato e documentato se l'autorange esistente modifica già la quota |f| oppure no.
- L'RPG include un margine di respiro dipendente dal grado del polinomio (polinomi di grado basso come z² - 1 ricevono un dominio proporzionalmente più ampio).
- La quota |f| calcolata dall'autorange genera un'intersezione chiusa/leggibile ben contenuta nel dominio per z² - 1 e coerente per z³ - 1 e gradi 5–8.
- `node --test tests/unit/*.test.mjs`, `tools/check_deps.py` e gli e2e pertinenti risultano verdi.
- PROPAGATE TO 1.2: confermare i moduli esatti di stato/pannello 3D toccati e l'eventuale impatto sulla persistenza.
Out of scope:
- Riorganizzazione schede UI 3D (1.2).
- Modifiche a `tests/baseline/` o ai golden 2.9.
Rollback: `git revert` del commit di `1.1`.
##### Extra Startup Files
- src/views/surface3d/panel.js
- src/main.js
- src/core/state.js
- src/views/surface3d/surface3d.js
- tests/unit/panel3d.test.mjs
</task>

### 1.2 Sezioni Re/Im cumulative, wireframe parallelo e 4 schede 3D — v3.2
<task tid="1.2">
Title: Sezioni Re/Im cumulative, wireframe parallelo e 4 schede 3D — v3.2
Objective: Aggiungere la commutazione cumulativa Re/Im nella vista 3D, la modalità fasci di sezioni parallele (con calcolo automatico del passo Δ in base a RPG per ±N piani, default ±5) e riorganizzare il pannello `Controlli Vista 3D` su 4 schede brevi senza modificare la vista 2D.
Risk: R3 · Dependencies: 1.1 · Doc impact: note
Target Paths / Actions:
- Modificare `src/views/surface3d/overlay2d.js`, `src/views/surface3d/surface3d.js`, `src/views/surface3d/panel.js`, `css/base.css`, `css/mobile.css`, `Esploratore_di_Polinomi.html` (markup 4 schede).
- Gestire le due casistiche delle sezioni parallele:
  1. Sezione di default (asse reale): sezioni parallele all'asse reale (tratteggiate rosse) e ortogonali al piano immaginario (punteggiate verdi) coerenti con la vista 2D, con checkbox di declutter (solo reale, solo immaginaria, entrambe).
  2. Sezione diversa dall'asse reale: sole sezioni parallele al piano selezionato in colore nero.
- Controllo per il numero N di piani (±N rispetto alla sezione principale, default ±5) con ricalcolo automatico di Δ in base a RPG.
- Riorganizzare il pannello 3D su 4 schede (es. Vista, Superficie, Sezioni, Rendering).
- Aggiornare `tests/unit/overlay2d.test.mjs`, `tests/unit/panel3d.test.mjs` e `tests/e2e/panel_e2e.py` / `tests/e2e/surface3d_e2e.py`.
- Scrivere `.ai-context/doc-notes/1.2.md`.
Acceptance criteria:
- Commutazione Re/Im in 3D cumulativa e coerente stilisticamente con la vista sezione 2D.
- Modalità sezioni parallele funzionante in entrambi i casi (default asse reale wireframe + declutter; sezione ruotata in nero).
- Vista 2D (`src/views/section/section.js`) invariata.
- Pannello 3D usabile su 4 schede anche su mobile.
- Unit test, `tools/check_deps.py` ed e2e 3D/panel verdi.
Out of scope:
- Illuminazione euristica (1.3), ray tracing (1.4), export video (1.5).
- Modifiche alla vista sezione 2D.
Rollback: `git revert` del commit di `1.2`.
##### Extra Startup Files
- src/views/surface3d/overlay2d.js
- src/views/surface3d/surface3d.js
- src/views/surface3d/panel.js
- css/base.css
- css/mobile.css
- Esploratore_di_Polinomi.html
- tests/unit/overlay2d.test.mjs
</task>

### 1.2.1 Perfezionamento Fascio di piani — v3.3
<task tid="1.2.1">
Title: Perfezionamento Fascio di piani — v3.3
Objective: alcuni aggiustamenti minori e perfezionamento Fascio di piani
Risk: R3
Actions:
- il piccolo cono su asse reale fallo più piccolo il 60% dell'attuale e dello stesso colore del piano di sezione (fucsia?)
- Parametro "quota modulo f" nel pane "Vista" dei Controlli Vista 3D: se lo slider viene messo tutto a sinistra, il valore deve scendere a 0.
- In modalità mobile: Controlla anche quando ad esempio sulla barra mobile si preme uno dei due pulsanti con le viste 3d + gauss oppure 3d + sezione, quando si esce da tale modalità la pagina rimane come se fosse stato applicato un piccolo zoom. Dovrebbe essere al 100%. riesci a correggerlo?
- Implementa una differenziazione delle linee del fascio di piani, se sono in primo piano vanno renderizzate come ora ma se sono in secondo piano o  in terzo piano dovrebbero essere desaturate/assottigliate per farlo capire per dare maggior profondità. Il passaggio dovrebbe essere graduale e scegli tu la tecnica che ritieni più efficace.
- Si nota un pesante z Fighting in prossimità delle intersezioni tra il modulo della funzione ed i fasci di piani quando si attiva nascondi linee coperte. puoi valutare se applicare depth peeling e/o stencile buffer per migliorare il risultato?
- se il golden fallisce percè deve essere adeguato, generarne una v3.3 ma solo dopo essersi accertati che l'applicazione è corretta e che il golden deve essere aggiornato per allinearsi ai cambiamenti eseguiti e non per mascherare errori effettivi.
- Aggiornare la versione a v3.3
</task>

### 1.3 Sistema di illuminazione euristico e dinamico — v3.3
<task tid="1.3">
Title: Sistema di illuminazione euristico e dinamico — v3.3
Objective: Implementare l'accensione automatica bilanciata delle luci con materiale lucido, il posizionamento euristico di 4 punti luce (2 superiori, 2 inferiori) fino all'8° grado, l'override manuale delle coordinate e la persistenza in URL/JSON.
Risk: R3 · Dependencies: 1.2 · Doc impact: note
Target Paths / Actions:
- Modificare `src/views/surface3d/shaders.js`, `src/views/surface3d/surface3d.js`, `src/views/surface3d/panel.js`, `src/persist/persist.js`, `data/view-config.schema.json`.
- Aggiornare unit test (`tests/unit/shaders.test.mjs`, `tests/unit/panel3d.test.mjs`, `tests/unit/persist.test.mjs`) e `tests/e2e/persist_e2e.py`.
- Scrivere `.ai-context/doc-notes/1.3.md`.
Acceptance criteria:
- Attivando il materiale lucido le luci si attivano con preset euristico bilanciato (4 luci calcolate da geometria e radici).
- Override manuale posizione/orientamento disponibile nel pannello 3D.
- Stato luci (modalità euristica vs custom) serializzato in JSON e hash URL `#v=`, mantenendo compatibilità retroattiva con file/link 2.x–3.0.
- Test unit, `tools/check_deps.py` ed e2e verdi.
Out of scope:
- Ray tracing offline (1.4) e video turntable (1.5).
Rollback: `git revert` del commit di `1.3`.
##### Extra Startup Files
- src/views/surface3d/shaders.js
- src/views/surface3d/surface3d.js
- src/views/surface3d/panel.js
- src/persist/persist.js
- data/view-config.schema.json
</task>

### 1.4 Rendering offline in ray tracing (alta definizione) — v3.4
<task tid="1.4">
Title: Rendering offline in ray tracing (alta definizione) — v3.4
Objective: Introdurre il workflow ibrido (anteprima WebGL2 + comando "Genera" offline con export PNG HD), selettore aspect ratio/risoluzione, materiali PBR mappati sulla palette, scena studio/sfondo neutro, profondità di campo (DoF/Bokeh) e salvataggio parametri in URL/JSON.
Risk: R3 · Dependencies: 1.3 · Doc impact: note
Target Paths / Actions:
- Aggiungere un nuovo modulo dedicato sotto `src/views/surface3d/` (es. `raytracer.js` + eventuale pannello UI collegato da `panel.js`).
- Estendere `src/persist/persist.js` e `data/view-config.schema.json` per includere i parametri della scena ray tracing.
- Aggiornare test unitari di persistenza e verificare con test smoke/e2e.
- Scrivere `.ai-context/doc-notes/1.4.md`.
Acceptance criteria:
- Anteprima letterbox coerente con l'aspect ratio selezionato (es. 16:9, nativo).
- Comando "Genera" produce PNG ad alta definizione con materiali PBR, studio/sfondo e DoF configurabile (Off / Leggera / Intensa o Tutto a fuoco).
- Parametri salvati e ricaricati correttamente tramite JSON e URL `#v=`.
- `tools/check_deps.py` verde e nessun impatto sulle prestazioni dell'anteprima real-time.
Out of scope:
- Esportazione video MP4 turntable (1.5).
Rollback: `git revert` del commit di `1.4`.
##### Extra Startup Files
- src/views/surface3d/surface3d.js
- src/views/surface3d/panel.js
- src/persist/persist.js
- data/view-config.schema.json
</task>

### 1.5 Esportazione video turntable 360° (loop MP4) — v3.5
<task tid="1.5">
Title: Esportazione video turntable 360° (loop MP4) — v3.5
Objective: Implementare la generazione di clip turntable 360° seamless loop (MP4 30 fps) con modalità camera fissa o dinamica sottile, audio opzionale, salvataggio parametri in URL/JSON e chiusura/allineamento della milestone M1 con `Documentation/Changelog.md`.
Risk: R3 · Dependencies: 1.4 · Doc impact: note
Target Paths / Actions:
- Aggiungere modulo di esportazione video dedicato sotto `src/views/surface3d/` e integrarlo in `src/views/surface3d/panel.js`.
- Aggiornare `src/persist/persist.js`, `data/view-config.schema.json` e `Documentation/Changelog.md`.
- Scrivere `.ai-context/doc-notes/1.5.md`.
Acceptance criteria:
- Generazione clip 360° con loop continuo (ultimo frame coincidente col primo) in modalità camera fissa e dinamica armonica.
- Supporto opzionale traccia audio in export.
- Parametri turntable inclusi in JSON e URL `#v=`.
- `Documentation/Changelog.md` aggiornato per M1 e `tools/check_deps.py` + test verdi.
Out of scope:
- Gamification (M2, da definire al raggiungimento di `2.0`).
Rollback: `git revert` del commit di `1.5`.
##### Extra Startup Files
- src/views/surface3d/panel.js
- src/persist/persist.js
- data/view-config.schema.json
- Documentation/Changelog.md
</task>

## M2 — Gamification [BOZZA]

### 2.0 Definizione dei task di M2
<task tid="2.0">
Title: Definizione dei task di M2
Objective: Produrre l'handoff che definisce i task `2.1`...`2.n` della milestone M2 (Gamification — v4.0) quando la milestone M1 è completata. Non modifica codice né piano.
Risk: R1 · Dependencies: 1.5 · Doc impact: none
Target Paths / Actions:
- Nessuna modifica al codice o al piano.
- Raccogliere i requisiti aggiornati con l'utente e produrre l'handoff per `plan-updater`.
Draft verbatim:
# M2 - Gamification

## T2.N - release da rilasciare v4.0 (Bozza / Idee Future) — Gamification & Percorso Esplorativo Guidato
* Obiettivo: Trasformare l'esplorazione matematica e visiva in un percorso graduale e stimolante per gli studenti, premiando la sperimentazione, l'intuizione geometrica e la padronanza degli strumenti.
* Sistema di Livelli e Sblocco Progressivo:
  * Partenza da un livello base con quest guidate semplici (es. osservare l'effetto del grado sul numero di radici, esplorare z^k - 1, provare palette cromatiche e bacini di Newton).
  * Sblocco progressivo dei livelli superiori al completamento delle sfide precedenti (es. radici multiple/simmetrie, configurazioni di luce efficaci, fino a sfide avanzate su polinomi di grado superiore e composizioni di rendering/clip).
* Quest, Punti e Medaglie (Badge):
  * Punti (XP): Assegnati completando le quest, sperimentando nuove configurazioni o risolvendo sfide mirate.
  * Medaglie / Traguardi: Riconoscimenti simbolici per traguardi specifici (es. esplorazione di diversi gradi polinomiali, uso consapevole di luci/materiali, creazione e condivisione di scene o clip).
* Sfide Condivisibili e Salvataggio Locale:
  * Possibilità di condividere una sfida/preset tramite URL o JSON (coerente con la modalità offline/locale) e tenere traccia dei progressi dello studente senza appesantire la modalità libera/sandbox.
Acceptance criteria:
- Handoff prodotto per `plan-updater` al termine di M1.
Out of scope:
- Modifiche a codice, test o piano durante `2.0`.
##### Extra Startup Files
- .ai-context/CubicPlusPlus/Bozza_piano_polinomi_3d.md
</task>
