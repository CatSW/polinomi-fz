---
title: SOLUTION_GOVERNANCE - polinomi-fz
solution: polinomi-fz
updated: 2026-12-08
workflow: TDM 1.0
---
# Esploratore di polinomi f(z) - Solution Governance

## Identity
- Solution: polinomi-fz (app a file singolo 2.9 → versione modulare 3.0)
- EntryFile: `Esploratore_di_Polinomi.html` (nome invariabile: URL GitHub Pages e link `#v=` già condivisi). Dal T1.2 è solo entry (markup + `css/base.css` + `<script type="module" src="src/main.js">`): serve http, non parte da `file://`.
- DefaultChangeLogPath: `Documentation/Changelog.md`

## Active Plan
- File: `.ai-context/Piano-Multi-Task.md`
- Alias: Esploratore-3.0-Modulare

## ContextBundler Output Configuration
- `ContextBundler_output_base64: false`
- Precedenza di risoluzione: Env `TURBOAI_CONTEXTBUNDLER_OUTPUT_BASE64` > questo valore di governance > default `false`.
- Missing setting defaults to `false`.

## Documentation & Changelog Policy
- Skill Section 11 si applica senza override: README, Guida e Changelog del prodotto non citano AI, prompt o workflow agentico. Il contesto agentico sta solo in `.ai-context`.
- Changelog: Keep a Changelog, solo il delta nuovo, storico intatto. La 3.0 dichiara «suddivisione interna in moduli, nessuna modifica funzionale».

## Invarianti (valgono fino alla chiusura del piano)
- Zero regressioni funzionali e visive: nessuna funzione, UI, testo o ottimizzazione nuova. Eccezione: i difetti già presenti nella 2.9 corretti in T5.2* (voci «Corretto» del Changelog 3.0); il riferimento è il comportamento atteso, non la baseline.
- JSON (`app:'polinomi-fz'`, `version`, `f`, `view`) e link `#v=<Base64url>` invariati; i file 2.x si caricano; `version` si confronta solo sul maggiore.
- `APPV` vale `3.0`.
- Mobile: criterio `(hover:none) and (pointer:coarse)`. PC 1400×900: canvas 3D/piano/sezione 447/447/449 px (clientWidth).
- WebGL2 invariato; fallback 2D in modulo caricato con `import()` solo se manca WebGL2.

## Architettura
- Contratto del nucleo: `.ai-context/docs/core-contract.md`; mappa dei moduli: `.ai-context/docs/module-map.md`. Ogni modulo ha l'intestazione di contratto (≤ 20 righe).
- Livelli: L0 puri · L1 `kernel`,`state` · L2 moduli di funzione (non importano mai un altro L2: eventi, stato, servizi) · L3 `main.js`.
- Sottoinsieme ES stretto: solo `import {…}`/`export` nominali, niente default export, cicli, `await` di primo livello, `Proxy`. Dimensione modulo: avviso oltre 30 KB, errore oltre 36 KB (check_deps.py); oltre 30 KB annotare il debito nell'ESITO del task e spezzare quando il file ha due responsabilità distinte, non per la sola dimensione. Percorsi caldi (mesh, sezione, `F`) senza eventi.
- I moduli puri non leggono globali: `F(Kr,Ki,x,y)` e `normHTML(Kr,Ki)` ricevono i coefficienti; 
- Verifica strutturale: `tools/check_deps.py` (livelli, dimensione, intestazioni, case dei percorsi contro `git ls-files`).

## Verifica e consegna
- Baseline immutabile: `tests/baseline/Esploratore_di_Polinomi-2.9.html`. Golden: `tests/golden/golden-2.9.json`. `.gitattributes` li protegge (`-text`): ricatturare senza conversioni di fine riga.
- Prima di ogni consegna: `python tools/check_deps.py` verde; `node --test "tests/unit/*.test.mjs"` per i moduli puri; `python tools/capture_golden.py --check` verde (richiede `pip install playwright pillow` e `playwright install chromium`; con l'app modulare serve il comando con `--app` qui sotto).
- Link con `graphics` (difetto 2.9 corretto in T5.2b): `capture_golden.py` (`link_load_export`) e `persist_e2e.py` confrontano con lo stato atteso dal link, non con la baseline; un rosso solo lì indica un errore del test, non della baseline. Golden e baseline restano immutati.
- Le impronte dei canvas sono legate al browser: con browser diverso dal golden il riferimento si ricattura dalla baseline (automatico).
- Test in sandbox (server locale + Playwright) prima di consegnare. Script in Python; header standard del progetto in JS e Python.
- I ZIP di consegna non toccano `.ai-context` salvo richiesta esplicita dell'utente.
- Server locale per ogni prova: `python -m http.server 8000` dalla root. Check modulare: `python tools/capture_golden.py --check --app http://localhost:8000/Esploratore_di_Polinomi.html` (sezione pure saltata: la coprono tests/unit; con browser diverso dal golden layout, impronte e console si ricatturano dalla baseline).
- Distribuzione solo http: GitHub Pages; in locale `python -m http.server 8000` dalla radice. Da `file://` l'entry mostra un messaggio con rimando al manuale. Nessun HTML standalone.

## Token Discipline (skills & governance)
- Skills carry zero explanatory prose: only what the LLM needs to work with
  the user and operate TurboAI tools/workflow efficiently. Every line is
  paid on every roundtrip.
- This file stays synthetic for the same reason (loaded at every session
  start). No plan/task status here — status comes only from `info_git.txt`
  + `info_next_task.md` at session start.
- The active plan (`Piano-Multi-Task.md`) is user-owned. The LLM never
  reads or edits it directly — cost-prohibitive at its size. Moving
  `<next_task>` and other plan edits: manual, or via a future dedicated
  script.
  
## Verifica locale: come si esegue (appreso in T3.2)

- Claude non può eseguire il repo: nel suo sandbox mancano sorgenti, Playwright e GPU. Non dichiarare mai di aver eseguito golden o e2e. Verifica solo in sandbox cosa è possibile (`node --check`, eslint `no-undef`, test unit con stub) e dichiaralo.
- Si verifica lato utente con uno script `.turbo-ai/temp/FromLlm-<descrizione>.py` dentro lo ZIP. Ordine fisso, fail-fast: `tools/check_deps.py` → `node --test tests/unit/*.test.mjs` → `tools/capture_golden.py --check --app http://127.0.0.1:<porta>/Esploratore_di_Polinomi.html` (server http.server su porta libera dentro lo script) → e2e in `tests/e2e/*.py`. Output in `Downloads\ToLlm.txt` (UTF-8, LF), ultima riga `RISULTATO: TUTTO VERDE | FALLITO | INCOMPLETO`.
- Ambiente dell'utente: Python 3.14 (`C:\Python314`), Node in `C:\Program Files\nodejs\node.exe`. Mai lanciare `node` per nome: risolverlo con `shutil.which` più le cartelle di installazione usuali; se manca, segnare INCOMPLETO e proseguire.
- Il golden ricattura layout/impronte dalla baseline se il Chromium è diverso: normale, non è un errore.
- e2e: Playwright sync + Pillow, Chromium con `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, server locale in-script, uscita ≠ 0 se una verifica fallisce. Esiste `tests/e2e/plane_e2e.py` come modello.
- Regole per scrivere un e2e: nessun valore assunto a priori (misura prima un riferimento a modalità spenta e confronta); le spie su prototipi globali (es. `setLineDash`) vanno limitate al canvas interessato (`this.canvas.id`); verificare gli id nel markup, non ricordarli. le spie sui prototipi globali si filtrano per firma dell’elemento sotto test (es. pattern [4u,3u]), non per categoria generica. Nel dubbio, confrontare con la baseline 2.9 con --diag --entry tests/baseline/...
- Prima di consegnare, dire all'utente quali comandi verranno eseguiti e che cosa non è stato eseguito da Claude.