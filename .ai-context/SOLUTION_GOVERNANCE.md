---
title: SOLUTION_GOVERNANCE - polinomi-fz
solution: polinomi-fz
updated: 2026-12-03
workflow: TDM 1.6
---
# Esploratore di polinomi f(z) - Solution Governance

## Identity
- Solution: polinomi-fz (app a file singolo 2.9 → versione modulare >= 3.0)
- EntryFile: `Esploratore_di_Polinomi.html` (nome invariabile: URL GitHub Pages e link `#v=` già condivisi). Dal T1.2 è solo entry (markup + `css/base.css` + `<script type="module" src="src/main.js">`): serve http, non parte da `file://`.
- DefaultChangeLogPath: `Documentation/Changelog.md`

## Active Plan
- File: `.ai-context/Piano-Multi-Task.md`
- Alias: CubicPlusPlus

## ContextBundler Output Configuration
- `ContextBundler_output_base64: false`
- Precedenza di risoluzione: Env `TURBOAI_CONTEXTBUNDLER_OUTPUT_BASE64` > questo valore di governance > default `false`.
- Missing setting defaults to `false`.

## Documentation & Changelog Policy
- Changelog: Keep a Changelog, solo il delta nuovo, storico intatto.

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