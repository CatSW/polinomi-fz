# 3.0 — Parità col monolite: voci da verificare

Obiettivo: stesse funzioni della 2.9, nessuna regressione né degrado percepibile. Ogni voce è un punto in cui il nucleo (T2.2) ha ricostruito o assunto un comportamento del monolite senza poterlo confrontare. Righe del legacy riferite a `c15b029`. Una voce si chiude nel task indicato, con verifica (rg sul legacy + test o golden) e aggiornamento di questo file su richiesta esplicita.

| ID | Cosa verificare | Dove nel monolite | Si chiude in |
|---|---|---|---|
| P1 | `root-move` nello storico: azzera solo il Redo (commento riga 803). Confermare con il flusso reale di sposta/cancella/aggiungi e con `restoreMoveSnap`; se la conferma passa da `applyDraft`, la regola è `full` | 801-819, 889 | S8 |
| P2 | Parte di vista dello storico: `snapState().view`, solo le chiavi cambiate, `camera` solo se la conferma l'ha cambiata; `histRestore` → `applyView`. `state.history` salva solo il polinomio. Dopo T2.3 il legacy scrive il polinomio con `setPoly(..., {history:false})` e mantiene `HU`/`HR` propri: `state.history` resta inutilizzato fino a S7 | 805-814 | S7 |
| P3 | Modifica del solo K (`kind:'leading'`): la vista resta ferma, niente auto-range né auto-scala (`AHOLD`, `HOLDV`, `RYH`/`RYL`, `applyHold`). Le viste devono leggere il `kind` da `poly:changed` | 795-799, 811-813 | S4-S6 |
| P5 | Default di `ui`: in T2.3 sono migrati solo `s3`/`pl`/`sec`. `ui.tool` (`pickMode`/`delMode`/`moveMode`, tre booleani da ricondurre a una stringa), `ui.fs` (`SPLIT`) e `ui.draftOpen` (`DR`) restano variabili locali del legacy | `let` a righe 579, 882, 1013 | S8, S10 |
| P6 | `dpr`: il legacy limita a 2 (`size()`: `Math.min(2, devicePixelRatio\|\|1)`), il kernel `dpr()` no. Decidere dove mettere il clamp (kernel o viste) e verificare a DPR 3 | 569; kernel.js 45 | S5 |
| P7 | Osservatore di dimensioni: il legacy osserva `#mn` e salta `size()` durante `DQ.on`; il kernel osserva ogni vista. Verificare 447/447/449 px a 1400×900 e il comportamento durante il trascinamento | 1167 | S5, S10 |
| P8 | Effetti a catena dopo `K=…; FV++`: `syncHf`, `fzText`, `analyze`, `secReset`, `autoView`/`applyView`/`drawSurf`. Diventano listener di `poly:changed` (editor, section, layout) nello stesso ordine | 756, 793-797, 811, 889 | S4-S7 |
| P11 | `patch` ridisegna `'all'` per `s3`/`pl`/`sec`: affinare per vista misurando frame e layout; i percorsi caldi restano senza eventi | contratto §3 | S5-S6 |
| P12 | Sezione obliqua: `drawReal` usa l'override locale `SOV` (sostituisce K/KJ/RT/CX letti da `drawReal0`, `F`, `reFeat`, `autoRange`, `drawPhase`, `hasIm`). Nel modulo section `drawReal0` deve ricevere polinomio e analisi come parametri, senza override globale | 389-391 | S9 |
| P13 | `applyTarget` muta in-place `getAnalysis().groups` durante il trascinamento di una radice (parità col monolite). Root-tools deve passare da `setPoly({kind:'root-move', seed})` senza mutare l'analisi | 900 | S8 |
| P14 | Variabili di stato fuori dal contratto rimaste locali nel legacy: `SBAD`, `SMSG` (sezione), `HOLDV`, `AHOLD`, `RYH`, `RYL`, `FZF`, più le cache. Decidere se entrano in `state.sec`/`pl` o restano private del modulo | 8, 370 | S6-S9 |
| P15 | `setPoly` lancia su coefficienti non finiti o di lunghezza diversa da 9; il monolite li accettava. Nel caricamento da link (`loadHash`) l'eccezione cade nel `try` esistente e diventa messaggio d'errore. Verificare con link malformati | 756 | S7 |

## Chiuse

| ID | Esito | Verifica |
|---|---|---|
| P4 | `SEED` valeva sempre `null` (dichiarazione e 7 scritture, tutte `null`; letto solo in `analyze`): eliminato, il seme è `SEEDP`/`SEEDA` → `opts.seed` di `setPoly` | T2.3: analisi di scope su `legacy.js`; nessun riferimento residuo |
| P5 | Default di `s3`/`pl`/`sec` migrati con `Object.assign(state.*, …)` in `legacy.js`; polinomio iniziale con `setPoly` (versione parte da 1, il monolite da 0: le letture di `FV` sono solo chiavi di cache). Il residuo di `ui` è nella voce P5 sopra | T2.3: golden senza differenze |
| P6 | `$` e `css` (con cache) del legacy identici a quelli del kernel. Il clamp di `dpr` è nella voce P6 sopra | T2.3: confronto di codice |
| P9 | Letture di `RT`/`FACT`/`FA`/`CX`/`CV` → `getAnalysis()` (`.roots`, `.groups`, `.lead`, `.crit.realExtrema`, `.crit.values`); `analyze()` resta wrapper che azzera `RYH` una volta per versione | T2.3: nessun binding residuo, nessuna scrittura diretta su `state.poly` |
| P10 | `getAnalysis()` replica `analyze()` (gruppi con seme, direttivo, CX, CV) | T2.3: golden 2.9 con scarto 0 e differenze 0; confronto A/B col legacy originale a pixel identici su edit coefficienti, sezione obliqua e a 90°, undo/redo, trascinamento radice |
