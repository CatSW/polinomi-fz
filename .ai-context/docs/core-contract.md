# 3.0 — Fase 1 / 3. Contratto del Nucleo (core-contract)

Il nucleo è `core/kernel.js` + `core/state.js`. Il contratto è l'unico punto che i moduli di funzione (L2) devono conoscere: leggere questo file e il proprio modulo basta per lavorare. Il formato dell'export JSON della 2.9 (`app:'polinomi-fz'`, `version`, `f`, `view`) resta congelato; le chiavi nuove sono solo additive.

## 1. Stato condiviso

Oggetto semplice (niente `Proxy`/getter: i cicli caldi leggono direttamente). Una fetta = un solo proprietario che la scrive; gli altri leggono, oppure chiedono la modifica con `patch()`.

```js
state = {
  poly: { K:number[9], KJ:number[9], version:int },        // proprietario: state.js (solo via setPoly)
  s3:   { R, hs, yoff, lv, polar, half, upm, pph, cont, lg, showR, auto, anim,
          yaw, pitch, zoom, cx3, cy3,
          gfx:{ SMO, LU, LD, SXU, SXD, IU, IBU, ID, IBD, LMK, MAT } },   // proprietario: surface3d
  pl:   { vcx, vcy, vs, mode:'dom'|'new', IT, pbs, START:[x,y], probe:[x,y] },   // proprietario: plane
  sec:  { SECV, SM, SD, STH, SRE, SIM, SP:[{k,x,y}], rzoom, rx },    // proprietario: section
  ui:   { tool:null|'pick'|'move'|'delete', fs:null|'w3'|'wp'|'wr'|'split-g'|'split-s',
          layout:string, mobile:boolean, scrollLock:boolean, draftOpen:boolean } // layout / root-tools / editor per chiave
}
```
Valori iniziali: `poly` a zero (versione 0), `ui` con i default tipizzati, ogni chiave di `s3`/`pl`/`sec` a `null`; li imposta il proprietario al mount (i default del monolite entrano con il codemod). `ui.tool` lo scrive `state` seguendo `tool:changed`.

I nomi corti sono quelli del monolite (`R`, `hs`, `lv`, …) per rendere meccanico il codemod; l'export JSON continua a usare i nomi estesi di `viewState()` (`level`→`lv`, `height`→`hs`, `offset`→`yoff`, `domain`→`polar`, …): la mappa è nello schema.

**Cache di analisi** (non è stato scrivibile): `getAnalysis()` restituisce, memoizzato su `poly.version`:
```js
{ degree:int, roots:[[re,im],…],          // RT, con ripetizioni
  groups:[{a:[re,im], m:int},…],          // FACT
  lead:[re,im],                           // FA
  crit:{ values:number[],                 // CV, valori critici di |f|
         realExtrema:[{x,y,t:'max'|'min'|'flesso'}] } }   // CX, vuoto se coefficienti non reali
```
Calcolata come `analyze()` del monolite (punti critici = radici di f′), pigra: la prima `getAnalysis()` dopo un `setPoly` la produce. Un `seed` vale per una sola analisi ed è copiato. Gli oggetti restituiti sono di sola lettura.

## 2. Scrittura del polinomio (sostituisce `FV++`)

```js
setPoly({K, KJ}, opts?) -> void
// opts: { source:string,                       // 'editor' | 'tool:move' | 'load' | 'undo' | …
//         kind:'full'|'leading'|'root-move'|'preview',   // 'leading' = cambia solo il coefficiente globale: la vista resta ferma
//         seed?:{ groups, lead },              // suggerimento per l'analisi (SEEDP/SEEDA)
//         history:boolean }                    // default true; false per anteprime e per undo/redo
```
Effetti, in ordine: valida (array di 9 numeri finiti, altrimenti lancia senza cambiare nulla), copia i coefficienti, `poly.version++`, invalida l'analisi, `emit('poly:changed', {kind, source})`, `emit('history:changed')` se cambiano `canUndo`/`canRedo`, `requestDraw('all', {rebuild:true, reason:'poly:'+kind})`. Invarianti: **mai mutare `K`/`KJ` sul posto**; un solo `poly:changed` per chiamata.

Storico a 1 livello (come 2.9): `history.undo()`, `history.redo()`, `history.canUndo()`, `history.canRedo()`; evento `history:changed` (solo se cambiano i flag). Conserva coefficienti e pagine radice dell'ultimo polinomio non-anteprima. Regole: `preview` e `history:false` non lo toccano né lo contaminano; `root-move` azzera solo il Redo; una scrittura identica non entra; ogni altra scrittura sostituisce lo slot Undo e azzera il Redo. Undo/redo scambiano gli slot, non entrano nello storico e fanno un solo `poly:changed` (`source:'undo'|'redo'`; `kind:'leading'` se il polinomio differisce solo per un fattore scalare, così la vista non salta; altrimenti `'full'`). La parte di vista dello storico del monolite (R, quota, offset…) è dell'editor (S7).

## 3. Modifica di una fetta altrui

```js
patch(slice:'s3'|'pl'|'sec'|'ui', partial:object, opts?:{source:string}) -> void
// valida le chiavi, applica, emit('view:changed', {slice, keys, source}), requestDraw(viste interessate)
```
Il proprietario della fetta può scrivere direttamente nel proprio codice caldo, ma deve poi emettere `view:changed`.
Fetta o chiave sconosciuta: lancia, senza applicazioni parziali. `s3.gfx` si fonde chiave per chiave. Fetta vuota: nessun effetto. `source` di default `'patch'`. Redisegno: `'all'` per `s3`/`pl`/`sec` (prudente, si affina per vista), nessuno per `ui`.

## 4. Eventi (bus)

`bus.on(name, fn) -> off` · `bus.emit(name, payload)`. Sincroni; i listener non devono scrivere lo stato in modo ricorsivo (usare `requestDraw`).

| Evento | Payload | Emesso da | Tipici ascoltatori |
|---|---|---|---|
| `poly:changed` | `{kind, source}` | `state` | viste (ricostruzione mesh/grafici), editor, layout (didascalie) |
| `view:changed` | `{slice, keys[], source}` | proprietario o `patch` | viste, layout, pannelli |
| `probe:changed` | `{x, y, source}` | plane / surface3d | section (lettura cursore), viste |
| `size:changed` | `{view, w, h, dpr}` | kernel | viste |
| `tool:changed` | `{from, to}` | kernel (registro strumenti) | plane, layout |
| `fs:changed` | `{mode}` | layout | viste (`size`), tools (es. `startPick` esce dal 50/50) |
| `history:changed` | `{canUndo, canRedo}` | state | editor, layout |
| `config:applied` | `{source:'json'|'hash'|'file'}` | persist | viste, editor |
| `view:applied` | `{rebuild}` | persist (a fine `applyView`) | legacy (`syncPl` + ridisegno completo); in futuro le viste |
| `ui:message` | `{text, level}` | qualsiasi | layout (riga di stato, `lkmsg`) |

## 4b. Disegno

```js
requestDraw(target:'all'|'surface3d'|'plane'|'section', opts?:{rebuild?:boolean, reason?:string}) -> void
```
Coalescente: al più un disegno per vista per frame (`requestAnimationFrame`, `setTimeout` se manca); `reason` = l'ultima richiesta, `rebuild` = OR. Si disegnano solo le viste montate, nell'ordine di registrazione; un `draw` che lancia non ferma le altre (errore su console e `ui:message`). `view.draw(reason, {rebuild})` non muta lo stato. `flushDraw()` esegue subito i disegni in attesa (test). Il disegno non è mai chiamato direttamente da altri moduli; sostituisce `drawSurf`, `drawPlan`, `drawReal`, `build`, `size`.

## 5. Registri

```js
registerView(name, {
  mount(ctx),              // ctx = { el, state, bus, $ , registerPersist }; crea/aggancia DOM e risorse GPU
  resize(w, h, dpr),       // chiamato da kernel su size:changed
  draw(reason, {rebuild}), // idempotente
  dispose?()
})

registerTool(name, {
  canEnter() -> boolean,   // es. «Radice dal piano» richiede grado totale < 8
  enter(args), leave(),    // il kernel garantisce che al più uno strumento sia attivo: enter() chiama prima leave() dell'attivo
})

registerPersist(key, {
  version:int,
  get() -> object,         // fetta serializzabile (JSON puro)
  set(obj, {partial:boolean, rebuild?:boolean}) -> void,   // tollerante: chiavi mancanti = default; chiavi ignote = ignorate; rebuild (additivo, T4.3): true se la stessa configurazione ha cambiato f(z), la fetta di vista ricostruisce mesh e finestra
})

provide(name, api)  /  use(name) -> api      // servizi tra moduli L2, senza import reciproci
```
- `mountView(name, el, extra?)` chiama `mount(ctx)` con `ctx = {...extra, el, bus, $, registerPersist}` (`main.js` passa `{state}`: il kernel non importa `state`) e avvia l'osservatore di dimensioni: a ogni variazione di `clientWidth`/`clientHeight`/`dpr` chiama `resize(w,h,dpr)`, emette `size:changed` e chiede `requestDraw(name, {reason:'size'})`. `unmountView(name)` ferma l'osservatore e chiama `dispose()`.
- `enterTool(name, args) -> boolean`: stesso strumento = no-op (true); `canEnter()` falso = false e l'attivo resta; altrimenti `leave()` dell'attivo, `enter(args)` e un solo `tool:changed {from,to}`. `leaveTool()` chiude l'attivo.
- `listPersist() -> [{key, version, get, set}]` in ordine di registrazione (lo usa `persist`).
- Fette di formato (T4.3, spezzate in T4.5): `persist` esporta e applica solo `f` e la vista (ordine fisso `app, version, f, view`; altre chiavi registrate da altri moduli non entrano nel file). `f` (la registra `editor`): `get()` → `{formula, coeffs, ap?, roots?}`, `set({K,KJ})` sostituisce f(z) senza storico. La vista è composta da quattro sotto-fette, una per modulo proprietario: `view.s3` (panel), `view.pl` (plane), `view.sec` (section), `view.ui` (layout). `get()` di ciascuna restituisce le sole chiavi proprie; `persist` le ricompone nell'ordine del formato 2.9 (`VIEW_KEYS`) e rifiuta chiavi mancanti, non previste o fornite da più fette. `set(view, {partial, rebuild, phase})` è chiamata **una volta per fase**, nell'ordine di `VIEW_SEQ` (identico ad `applyView` della 2.9: centro 3D → Newton spento → R → dominio/metà piano → barra → layout → altezza → Newton → grafica → sezione visibile → quota/offset/camera → piano → vista sezione → sonda → sezione); ogni fetta gestisce solo le proprie fasi e lancia su una fase sconosciuta. L'ordine è significativo (Newton spento prima di R; `plan` azzera `sec.rx` prima di `sectionView`; `level` dipende dalla mesh costruita da R/dominio) e non si cambia senza un test che dimostri l'indifferenza (`tests/unit/persist-order.test.mjs`). A fine applicazione `persist` emette `view:applied`; il legacy esegue `syncPl()` e il ridisegno completo, una sola volta.

## 6. Servizi (superficie minima per modulo)

| Servizio | Fornito da | API |
|---|---|---|
| `plane` | plane | `toComplex(clientX,clientY)->[re,im]`, `fromComplex(re,im)->[clientX,clientY]` (coordinate client, come `getBoundingClientRect`), `unitPx()` (px CSS per unità), `addOverlay(fn(ctx,h)) -> remove` con `h={w,h,u,pp,X,Y}`: `ctx` è il canvas 2D del piano, `w`/`h` in px canvas, `u` = dpr, `pp` = px per unità, `X`/`Y` convertono Re/Im in px canvas; chiamato dopo il disegno base nello stesso frame, in ordine di registrazione: sostituisce il monkey-patch di `drawPlan`; `addPointerHandler(h) -> remove` (T5.1b2, regola 7 di §7) con `h = {mouseDown?(e), mouseMove?(e), mouseUp?(e), touchMove?(e): boolean; touchDown?(e), touchUp?(e): void; blocksProbe?(): boolean}`; `touches() -> Map<pointerId,{x,y,x0,y0,moved}>` (tocchi attivi: mappa viva, **sola lettura**); `cancelLongPress()` (annulla la pressione lunga che imposta la sonda); `longPressMs()` (450) e `longPressPx()` (10: soglia di movimento oltre la quale il tocco è un trascinamento). `addPointerHandler` lancia su chiavi sconosciute o non funzioni (regola 6) |
| `surface3d` | surface3d | `pick(clientX,clientY)->[re,im]|null` (tasto destro / pressione lunga), `rebuild()` |
| `panel3d` | `panel.js` (surface3d) | disponibile dal caricamento del modulo; `setR(v, src?)` (limita a 0.1–100, passa alla scala 100 oltre 10, sincronizza le copie `r`/`p-r`/`pl-r`/`p-rn`/`pl-rn`/`rv`, poi `resetView` e `rebuild` via host: **richiede `initPanel`**, altrimenti lancia), `setLevel(v)` (quota `s3.lv` limitata a [0.05, max di `#lv`] e copie `p-lv`), `rScale(m)`, `rSync(src?)`, `toggleScale()`, `clampR(v)`, `syncHf()` (T5.1c2: disattiva e disabilita «Metà Im z ≥ 0» e le sue copie `hf`/`p-hf` se i coefficienti non sono reali), `syncPp()` (T5.1c3: allinea la copia `p-pp` a `pp`, valore e stato disabilitato). Lo usano persist (fetta `view.s3`, dentro `panel.js`), root-tools (via host `setLv`), il loop e `autoView` del legacy; `syncHf` anche editor e root-tools (via host del legacy); `syncPp` solo `syncPl` del legacy |
| `section` | section | `curve3D()->{pts, roots}` e `plane()->{u,d,thetaDeg}` in sola lettura (il 3D disegna la linea viola da sé) |
| `editor` | editor | `isOpen()`, `stageRoot([re,im]) -> boolean` (aggiunge alla bozza), `reopen()` |
| `persist` | persist | `exportConfig()->string` (dalle fette `f` e `view.*`, senza bozza), `applyConfig(textOrObj, {source})->{ok, note}` (non lancia), `share()`, `exportCfg()` (Esporta dalla bozza), `loadHash()`, e per l'editor `viewState()`, `applyView(view, rebuild)`, `normView(v)`, `parseCfg(txt)` (T4.5: il ponte `PS` del legacy non esiste più) |
| `legacyView` | legacy (**transitorio**, fino a S10/S11) | ponte per le fette dei moduli: `ev/sl/ck/sel` (pilotano i controlli ancora cablati dal legacy con eventi sintetici), `planViewSet()` (azzera `sec.rx`; tween e cammino della sonda sono di `plane` dal T5.1b1). Lo usano panel, plane, section e layout solo dentro `set()` delle loro fette; sparisce quando i moduli possiedono i controlli |

## 7. Regole d'uso

1. Un modulo L2 non importa un altro L2: eventi, stato, servizi. Lo verifica `check_deps.py`.
2. Percorsi caldi (mesh per vertice, polilinee della sezione, `F`) non emettono eventi e non passano da `patch`: leggono `state` in locale per frame.
3. DOM: ogni modulo possiede un prefisso di id e il proprio frammento `.html`; non tocca id altrui.
4. Persistenza: ogni fetta si registra con `registerPersist`; aggiungere una chiave = aggiungere al proprio `get/set` e allo schema (additivo). I file 2.x devono continuare a caricarsi (`version` si confronta solo sul maggiore).
5. Sottoinsieme ES stretto (niente default export, niente cicli, niente await di primo livello).
6. Gli errori di programmazione (chiave o fetta sconosciuta, registrazioni duplicate, firme errate) lanciano: non si ignorano in silenzio.
7. Puntatori sul piano (T5.1b2). `plane` possiede il canvas `#plan` e tutti i suoi eventi `pointer*`/`wheel`, la cattura del puntatore e la mappa dei tocchi. Gli altri moduli non assegnano `onpointer*` né aggiungono listener al canvas: si registrano con `plane.addPointerHandler(h)`. Gli handler ricevono il `PointerEvent` originale, in ordine di registrazione, **prima** del comportamento base di `plane` (pan, sonda, hover, zoom):
   - `mouseDown`, `mouseMove`, `mouseUp` (`pointerType !== 'touch'`; `mouseUp` vale anche per `pointercancel`) e `touchMove`: se un handler restituisce `true` l'evento è consumato (né gli handler successivi né il comportamento base lo vedono).
   - `touchDown`: `plane` aggiorna prima `touches()`, poi chiama gli handler come osservatori (il valore restituito è ignorato). `touchUp`: gli osservatori sono chiamati **prima** che `plane` tolga il tocco da `touches()`, quindi dentro `touchUp` il tocco c'è ancora.
   - `blocksProbe()`: se almeno un handler risponde `true` la pressione lunga non imposta la sonda (oggi: «Radice dal piano» e «Cancella radice» attivi; «Sposta radice» no, e usa `cancelLongPress()` quando la pressione lunga su una radice è sua).
   - `mouseMove` e `touchMove` sono percorsi caldi (regola 2): niente eventi del bus né `patch`. Un handler non cattura le eccezioni (regola 6).
   - Coordinate: `plane.toComplex(e.clientX, e.clientY)` e `plane.unitPx()` sostituiscono gli host `hz` e `pxu` del legacy.

## 8. Tabella di conversione dal monolite

| Monolite | 3.0 |
|---|---|
| `K`, `KJ`, `FV++` | `state.poly`, `setPoly()` |
| `analyze()`, `FACT`, `FA`, `RT`, `CX`, `CV` | `getAnalysis()` |
| `drawSurf()`, `build()` | `requestDraw('surface3d', {rebuild})` |
| `drawPlan()` | `requestDraw('plane')` |
| `drawReal()` | `requestDraw('section')` |
| `size()` | `size:changed` / `resize()` |
| `drawPlan=function(){dp();…}` | `plane.addOverlay(fn)` |
| `pickMode`, `delMode`, `moveMode` | `state.ui.tool` + `registerTool` |
| `SPLIT`, `toggleFS` | `state.ui.fs` + `fs:changed` (layout) |
| `DR` (bozza) | privata a `editor`; da fuori `use('editor')` |
| `viewState()` / `applyView()` | sotto-fette `view.s3/pl/sec/ui` + `use('persist').viewState()/applyView()` (T4.5; vedi «Fette di formato») |
| `$('id')` | `$` di `kernel` |

## 8. Revisioni del contratto

| Task | Revisione |
|---|---|
| T4.3 | `registerPersist.set(obj, {partial, rebuild?})`: opzione `rebuild` additiva. Fette di formato `f` e `view` e semantica di `applyConfig` (non lancia). `persist` non importa `state`: legge e scrive solo tramite le fette. |

| T4.4 | `persist` espone `share()` (equivale a shareTop: bozza aperta → percorso bozza, altrimenti link config confermata). `persist` non scrive più in `#lkmsg`: emette `ui:message {text, level:'info'|'error', area:'link'}`. `layout` mostra in `#lkmsg` solo i messaggi con `area:'link'`. Bottoni `#shr` / `#mshr` chiamano `use('persist').share()`. |
| T4.5 | La fetta `view` si spezza in `view.s3`, `view.pl`, `view.sec`, `view.ui`; `set(obj, {partial, rebuild, phase})` per fase, ordine in `VIEW_SEQ`, chiavi in `VIEW_KEYS` (persist). Nuovo evento `view:applied`. `persist` espone anche `viewState/applyView/normView/parseCfg/exportCfg/loadHash`; il ponte `PS` del legacy è rimosso. Nuovo servizio transitorio `legacyView` (legacy). La fetta `f` passa all'editor. Nessun cambio al formato 2.9 (schema: solo la mappa additiva `x-slices`). Differenza voluta: un errore nel ridisegno finale (`syncPl`/`full`) è ora un errore di listener del bus (loggato in console) e non più un'eccezione di `applyView`. |
| T5.1b1 | La sonda di Newton (cammino, `#probe`, `st`/`rs`/`d1`, tween) passa a `plane`; passi di Newton e testi in `text/newton.js` (L0). `legacyView`: `planViewSet()` azzera solo `sec.rx`, `clearPath()` rimosso. Nessun cambio ai servizi. |
| T5.1b2 (R3) | Servizio `plane`: nuovi `addPointerHandler`, `touches`, `cancelLongPress`, `longPressMs`, `longPressPx`. Nuova regola 7 di §7 (intercettazione dei puntatori sul piano): `root-tools` si registra con un handler al posto del dispatch `RT.*` del legacy e non usa più gli host `TP`, `lpms`, `cancelLP`, `hz`, `pxu`. Il legacy non assegna più `onpointer*`/`wheel` sul piano e perde `setP` (codice morto), `zoomAt`, `panBy`, `p2z`; `hover()`/`clearHover()` restano un ponte di `plane` per `chip()`. `blocksProbe()` sostituisce `pickActive()/delActive()` nel calcolo della pressione lunga. Il comportamento osservabile non cambia (stessi e2e). |
| T5.1b3 | Il pannello del piano (`plan-panel`, specchi `pl-*` dei controlli principali, pagine Generale/Newton, `toggle-plan`/`close-plan`) passa a `plane`; il legacy conserva solo l'orchestrazione di `syncPl` (specchio `p-pp` del pannello 3D e hook di `root-tools`). Nessun cambio ai servizi né agli eventi. |
| T5.1c1 (R3) | Nuovo servizio `panel3d` (da `panel.js`, §6): scala R e quota passano dal legacy a `panel.js` insieme ai controlli `r`, `lv`, `fit`, `s1` e alle copie `pl-r`/`pl-rn`/`pl-rl` del piano. `legacyView` perde `rScale`, `setRv`, `setLv`, `rebuild` (la fetta `view.s3` usa le funzioni interne e l'host `rebuild`). Host di `initPanel`: tolti `setLv`, `setRv`, `rTog`, `rSync`, `clR`; aggiunti `rebuild`, `resetView`. Il legacy non cambia il comportamento osservabile. |
| T5.1c2 | I controlli della barra 3D `h`, `dm`, `hf`, `up`, `l`, `a`, `an`, `rc` passano da `legacy.js` a `panel.js` (ognuno aggiorna la propria copia `p-*`); `syncHf` passa a `panel.js` ed è un nuovo membro del servizio `panel3d`. L'host `syncHf` del legacy resta come semplice inoltro a `use('panel3d').syncHf()` (editor, root-tools, avvio) e sparisce in T5.1e. Il legacy perde anche `hasIm` e `heights`. Host di `initPanel` invariato; le fasi `dominio`, `barra`, `altezza` di `view.s3` usano ancora `legacyView`. Nessun cambio al comportamento osservabile. |
| T5.1c3 | I controlli della modalità Newton `bn`, `it`, `pb`, `c` passano da `legacy.js` a `plane.js`; la fase di colore `pp` e la copia `p-pp` passano a `panel.js`, con il nuovo membro `syncPp` del servizio `panel3d` (§6). `syncPl` del legacy si riduce a `panel3d.syncPp()` più `PB.syncPanel()` (e l'hook di root-tools) e sparisce in T5.1e. Host nuovi, transitori, tolti in T5.1e: di `plane` `build`, `full`, `rebuild`; di `initPanel` `syncPl`. `capt` resta nel legacy (didascalie di più viste) agganciata a `bn` dopo il mount del piano: l'ordine dei listener non cambia. Nessun cambio al comportamento osservabile. |
| T5.1d | `drawSurf2D` (fasi bg/fg), `refCirc`, `tfc`, `setGL3` e il caricamento di `fallback2d` passano da `legacy.js` al nuovo `views/surface3d/overlay2d.js` (`initOverlay2d(host)`, stessa fetta di `surface3d`, come `panel.js`). Host transitorio di overlay2d, tolto in T5.1e: `pre`, `draw3`, `getPath`, `isDot`, `css`, `dpr`, `syncWire`. `pcol`, `bcols`, `colorAt` e `PALTIP` passano al nuovo modulo L0 `shared/basin-color.js` (stato e radici come argomenti: `{K,KJ,roots,mode,pph,pbs}`); `plane` lo importa e perde l'host `bcols`; nel legacy restano due inoltri (`bcols`, `colorAt`) finché `texts()` e l'host di `surface3d` non escono (T5.1e). `DQ` (qualità dinamica dell'anteprima di «Sposta radice») passa a `root-tools`, che è l'unico a scriverlo: l'host `DQ` di `initRootTools` sparisce e il ponte restituito aggiunge `dqOn`, `itEff`, `itLabel` (usati dagli host `itEff` di `plane` e `dqOn` di `surface3d` e da `chip()`). Nessun servizio nuovo né cambio di evento; comportamento osservabile invariato. |
