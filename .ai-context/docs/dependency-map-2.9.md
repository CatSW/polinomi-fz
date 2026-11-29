# 3.0 — Fase 1 / 1. Mappa delle dipendenze del monolite 2.9

Base: `Esploratore_di_Polinomi.html` 2.9 (229 KB: JS 177 KB in 1434 righe, CSS 20 KB, markup 26 KB). Misure ottenute parsando il JS (AST + analisi di scope): 487 istruzioni di primo livello, **465 nomi globali**, nessun handler inline `on*=` nel markup. Le aree sono intervalli di righe del JS: ai confini i conteggi sono approssimati. Le dimensioni sono stime a ±20%.

## 1. Aree del monolite

| Area | Righe JS | KB | Contenuto | Destinazione 3.0 |
|---|---|---|---|---|
| Stato e costanti | 1–22 | 3 | `K,KJ,FV…` (poly), ~50 parametri di vista, riferimenti DOM/canvas, `F(x,y)` | `core/state.js`, `core/poly-math.js` |
| Palette di fase | 23–60 | 5 | angolo→colore JS + chunk GLSL (`MKA`) | `shared/palette.js` |
| Piano GL (bacini di Newton) | 61–100 | 5 | `FS`, `initGL`, `glDraw` | `views/plane` |
| Mesh CPU, camera, fallback 2D | 101–207 | 15 | `build`, `heights`, `contour`, `setCam`; `drawSurf2D`+`refCirc` (7 KB) | `views/surface3d` (+ `fallback2d.js` caricato con `import()`) |
| Superficie 3D WebGL2 | 208–500 | 25 | `FSM`+vertex shader (~9 KB di GLSL), `initSG`, `glMesh`, `glSurf`, `lightMark`, pick | `views/surface3d` (+ `shaders.js`) |
| Sezione / asse reale | 501–626 | 21 | stato `SRE,SIM,SD,STH,SM,SP…`, `drawReal`, `autoRange`, `drawPhase` | `views/section` |
| Piano: overlay e pannello radici | 627–693 | 10 | `planLabels`, `phaseLines`, `drawPlan`, `texts`, `calc` | `views/plane` |
| Algebra | 694–761 | 9 | `coList`, `rtsC`, `groupRoots`, `analyze`, `fmtCoef`, `normHTML`, `factStr`, `fzText` | `core/poly-math.js`, `text/poly-text.js`, parte DOM in `editor` |
| Editor f(z) + parser | 762–871 | 15 | HTML template, `edRender`, `parsePoly` (5,5 KB, puro) | `editor`, `text/poly-text.js` |
| JSON / link / condividi | 872–1005 | 19 | `viewState`, `normView`, `applyView`, `parseCfg`, `exportCfg`, `loadHash`, `shareTop` | `persist` |
| Conferma + Undo/Redo | 1006–1036 | 4 | `applyDraft`, `histRestore` | `core/state.js` |
| Strumenti sul piano | 1037–1181 | 18 | `PKS` (radice dal piano), `RD` (sposta), `DEL` (cancella), offset 3D (1 KB) | `tools`, offset → `surface3d` |
| Controlli, gesti, pannelli | 1182–1425 | 24 | sync pannello 3D, range pdg, fullscreen+split, pannelli flottanti, gesti touch, pannello piano, centro vista, 2.x extra | ripartiti: `surface3d/panel`, `plane`, `layout` |
| Toolbar mobile | 1426–1434 | 1 | pin, Scroll, 50/50 | `layout` |

## 2. Accoppiamenti misurati

Riferimenti distinti tra aree (da area utente > area che definisce). Totale: **80 coppie accoppiate su 182 possibili, 687 riferimenti incrociati**.

Maggiori: `controlli>stato` 64 · `3D>stato` 54 · `mesh>stato` 53 · `json>stato` 50 · `strumenti>stato` 39 · `piano>stato` 33 · `sezione>stato` 31 · `json>algebra` 23 · `piano GL>stato` 21 · `controlli>sezione` 19 · `editor>algebra` 15 · `strumenti>algebra` 12 · `controlli>3D` 9 · `json>sezione` 9 · `mesh>sezione` 7.

Fan-in: **tutte e 13 le aree leggono lo stato** (20–64 nomi ciascuna); la regione di stato (3 KB) è il vero hub. Per le altre aree il fan-in è 2–9.

## 3. Accoppiamenti critici da sciogliere

1. **Stato globale mutabile non incapsulato.** `K`,`KJ` hanno 6 punti di scrittura; la cache di analisi si invalida a mano con `FV++` (protocollo implicito, `AV`/`FV`); `cx3,cy3,vcx,vcy,vs,probe` hanno 5–7 scrittori. → `state` unico + `setPoly()`/`patch()`.
2. **Hub di disegno chiamati direttamente.** `drawSurf` (37 utilizzatori), `build` (21), `drawPlan` (15), `size` (12), `drawReal` (9): chi cambia un parametro ridisegna a mano le viste. → `requestDraw(view)` coalescente + eventi `poly:changed` / `view:changed`.
3. **Monkey-patch di funzione.** `drawPlan=function(){dp();…}` (riga 1141) disegna la croce di «Radice dal piano» sopra al piano. → `plane.addOverlay(fn)`.
4. **Stato della sezione esposto a 4 aree.** `SRE,SIM,SD,STH,SM,SBAD,SMSG,SP,secP` letti da controlli, JSON, 3D (linea viola) e piano. → il modulo `section` possiede lo stato; espone un servizio di sola lettura per 3D e piano.
5. **Persistenza che tocca tutto.** `viewState()` elenca ~35 chiavi di 6 aree e `applyView` le riscrive. → registro `registerPersist(key,{get,set})`: ogni modulo serializza la propria fetta; schema JSON congelato.
6. **Flag di modalità sparsi.** `pickMode`, `delMode`, `moveMode`, `SPLIT`, `DR` letti da 9–16 istruzioni ciascuno; `DR` (bozza editor) ha 43 utilizzatori. → `state.ui.tool` con mutua esclusione nel registro; la bozza resta privata dell'editor con un servizio `editor`.
7. **DOM per id globale.** `$()` in 189 istruzioni, ~170 id nel markup, creazione dei pannelli dispersa (HTML, JS, CSS in tre punti lontani). → ogni modulo possiede i propri id e il proprio markup (frammento `.html` + CSS accanto al JS).
8. **Funzioni pure mescolate a DOM.** `fzText` scrive nel DOM dentro l'algebra; `analyze` muta lo stato. → separare `poly-math`/`poly-text` (puri, testabili in Node) da scrittura DOM e stato.

## 4. Cosa NON separare (accoppiamento forte reale)

- **Mesh CPU + pipeline GL 3D**: legami bidirezionali (3D>mesh 6 nomi, mesh>3D 4). Restano in un solo modulo; si estraggono solo i GLSL (puri, ~9 KB) e il fallback 2D (usato solo senza WebGL2).
- **Le tre viste della sezione** (`drawReal`, `secDrawPlan`, linea 3D) condividono geometria e stato: un solo modulo.
- **Strumenti pick/sposta/cancella**: condividono barra di stato e mutua esclusione: un solo modulo.
- **`analyze` e cache dell'analisi**: restano con lo stato (dipendono da `poly.version`).

## 5. Rischi tecnici emersi

- Passando da `<script>` classico a modulo il codice diventa **strict mode**. Verificato: la 2.9 caricata con `<script type="module">` parte senza errori in console e le viste misurano come prima (test di avvio, rotazione, cambio forma di f(z)). La copertura è parziale: S1 deve rieseguirla con i golden completi.
- Un modulo ES con `import` relativi **non parte da `file://`** (origine `null`): l'invio del file per mail al cellulare non funzionerebbe più. Serve il generatore `make_standalone.py` (vedi 02).
- Percorsi caldi (`build`, `drawReal`, `snap`): lo stato deve essere un oggetto semplice, senza `Proxy`/getter; gli eventi non devono entrare nei cicli per vertice.
- Regressione segnalata sul semilavorato Gemini della 2.9: viste su PC più piccole. La 2.9 misura 447/447/449 px (3D/piano/sezione) a 1400×900: la misura va nei test di layout.
