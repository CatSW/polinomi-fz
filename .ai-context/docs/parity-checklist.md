# 3.0 — Parità col monolite: voci da verificare

Obiettivo: stesse funzioni della 2.9, nessuna regressione né degrado percepibile. Ogni voce è un punto in cui il nucleo (T2.2) ha ricostruito o assunto un comportamento del monolite senza poterlo confrontare. Righe del legacy riferite a `c15b029`. Una voce si chiude nel task indicato, con verifica (rg sul legacy + test o golden) e aggiornamento di questo file su richiesta esplicita.

| ID | Cosa verificare | Dove nel monolite | Si chiude in |
|---|---|---|---|
| P1 | `root-move` nello storico: azzera solo il Redo (commento riga 803). Confermare con il flusso reale di sposta/cancella/aggiungi e con `restoreMoveSnap`; se la conferma passa da `applyDraft`, la regola è `full` | 801-819, 889 | S8 |
| P2 | Parte di vista dello storico: `snapState().view`, solo le chiavi cambiate, `camera` solo se la conferma l'ha cambiata; `histRestore` → `applyView`. `state.history` salva solo il polinomio | 805-814 | S7 |
| P3 | Modifica del solo K (`kind:'leading'`): la vista resta ferma, niente auto-range né auto-scala (`AHOLD`, `HOLDV`, `RYH`/`RYL`, `applyHold`). Le viste devono leggere il `kind` da `poly:changed` | 795-799, 811-813 | S4-S6 |
| P4 | `SEED` (solo radici) non è nel contratto: cercare `rg "\bSEED\s*=[^=]"`; se viene mai impostato non nullo, estendere il seme | 569, 756, 793, 811, 889 | T2.3 |
| P5 | Default di `s3`/`pl`/`sec`/`ui`: gli inizializzatori dei globali migrano in `state` nel codemod; nessun valore resta solo nel legacy | `let` iniziali, righe 8-22 | T2.3 |
| P6 | `dpr()` senza clamp e `$`: confrontare con gli usi di `devicePixelRatio` e con la definizione di `$` (righe non lette) | 8, 456, 558 | T2.3 |
| P7 | Osservatore di dimensioni: il legacy osserva `#mn` e salta `size()` durante `DQ.on`; il kernel osserva ogni vista. Verificare 447/447/449 px a 1400×900 e il comportamento durante il trascinamento | 1167 | S5, S10 |
| P8 | Effetti a catena dopo `K=…; FV++`: `syncHf`, `fzText`, `analyze`, `secReset`, `autoView`/`applyView`/`drawSurf`. Diventano listener di `poly:changed` (editor, section, layout) nello stesso ordine | 756, 793-797, 811, 889 | S4-S7 |
| P9 | Analisi pigra: chi legge `RT`/`FACT`/`FA`/`CX`/`CV` deve chiamare `getAnalysis()` (il monolite analizza subito; `fzText` la richiede con `FZF`) | 568-574 | T2.3 |
| P10 | `getAnalysis()` replica `analyze()` (CX, CV, gruppi, direttivo): confronto con il monolite nel browser sui polinomi del golden | 568-572 | T2.3 |
| P11 | `patch` ridisegna `'all'` per `s3`/`pl`/`sec`: affinare per vista misurando frame e layout; i percorsi caldi restano senza eventi | contratto §3 | S5-S6 |
