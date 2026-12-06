#!/usr/bin/env python3
# Copyright (c) 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# License: MIT
# Version 0.3 - 2026-12-04
"""Verifica strutturale dei moduli di src/ (regola dei livelli, niente cicli, dimensione, intestazione).

  check_deps.py [--root DIR]

Livelli: L0 puri (poly-math, poly-text, palette, shaders) · L1 kernel, state · L2 moduli di funzione
(mai un altro L2 di un'altra fetta) · L3 main.js (può importare il legacy). src/legacy.js è transitorio: se ne controllano solo
l'esistenza degli import e i cicli, non i livelli, la dimensione e l'intestazione.
Controlli per modulo: import solo nominali (anche su più righe; niente default/namespace), nessun
export default, nessun Proxy, nessun await di primo livello (euristica: istruzione a colonna 0),
dimensione (avviso oltre 30 KB, errore oltre 36 KB), intestazione di contratto (<= 20 righe, campi obbligatori).
Gli import() dinamici (fallback 2D) non contano. Exit 0 = tutto in regola, 1 = violazioni.
"""
import argparse, os, re, sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", newline="\n")
    except Exception:
        pass
os.environ.setdefault("PYTHONUTF8", "1")
os.environ.setdefault("PYTHONIOENCODING", "utf-8")

SOFT_BYTES = 30 * 1024     # oltre: avviso (exit 0); annotare il debito di dimensione nell'ESITO del task
HARD_BYTES = 36 * 1024     # oltre: errore (exit 1); spezzare il modulo
WARNINGS = []
MAX_HEADER_LINES = 20
HEADER_FIELDS = ["Scopo:", "@reads", "@writes", "@emits", "@listens", "@provides", "@uses",
                 "Import:", "Id DOM posseduti", "Export:"]

L0 = {"src/core/poly-math.js", "src/text/poly-text.js", "src/text/readout.js", "src/text/newton.js", "src/shared/palette.js", "src/views/surface3d/shaders.js"}
L1 = {"src/core/kernel.js", "src/core/state.js"}
L3 = {"src/main.js"}
LEGACY = {"src/legacy.js"}
# import ammessi per i moduli L1 (kernel non importa nulla; state solo kernel e L0)
L1_ALLOWED = {"src/core/kernel.js": set(), "src/core/state.js": {"src/core/kernel.js"} | L0}

_CLAUSE = r'(\{[^}]*\}|\*\s*as\s+\w+|\w+(?:\s*,\s*(?:\{[^}]*\}|\*\s*as\s+\w+))?)'
IMPORT_RE = re.compile(r'^[ \t]*import\s*' + _CLAUSE + r'\s*from\s*[\'"]([^\'"]+)[\'"]|^[ \t]*import\s*[\'"]([^\'"]+)[\'"]', re.M)
AWAIT_RE = re.compile(r'^(?:await\b|for\s+await\b|(?:export\s+)?(?:const|let|var)\s+[^=\n]+=\s*await\b)', re.M)
EXPORT_DEFAULT_RE = re.compile(r'^[ \t]*export\s+default\b', re.M)
PROXY_RE = re.compile(r'\bnew\s+Proxy\b|\bProxy\s*\(')
BLOCK_COMMENT_RE = re.compile(r'/\*.*?\*/', re.S)
LINE_COMMENT_RE = re.compile(r'^[ \t]*//.*$', re.M)
HEADER_RE = re.compile(r'\A/\*\*.*?\*/', re.S)


def level(rel):
    if rel in LEGACY:
        return "legacy"
    if rel in L0:
        return "L0"
    if rel in L1:
        return "L1"
    if rel in L3:
        return "L3"
    return "L2"


def slice_of(rel):
    """Fetta di un modulo L2: views/<nome> oppure la cartella sotto src/ (editor, tools, persist, layout)."""
    parts = rel.split("/")[1:]
    if parts[0] == "views" and len(parts) > 2:
        return "views/" + parts[1]
    return parts[0]


def scan(root):
    src = root / "src"
    files = sorted(p for p in src.rglob("*.js") if p.is_file()) if src.is_dir() else []
    return {p.relative_to(root).as_posix(): p for p in files}


def parse_imports(text):
    """-> lista di (specificatore, tipo) con tipo 'named' | 'default' | 'namespace' | 'side-effect'."""
    out = []
    for m in IMPORT_RE.finditer(text):
        if m.group(2) is not None:
            clause = m.group(1).strip()
            kind = "named" if clause.startswith("{") else "namespace" if clause.startswith("*") else "default"
            out.append((m.group(2), kind))
        else:
            out.append((m.group(3), "side-effect"))
    return out


def resolve(rel, spec, root):
    if not spec.startswith("."):
        return None
    return (root / rel).parent.joinpath(spec).resolve()


def check(root):
    errors = []
    WARNINGS.clear()
    mods = scan(root)
    graph = {}
    root = root.resolve()
    for rel, path in mods.items():
        lv, text = level(rel), path.read_text(encoding="utf-8")
        deps = []
        for spec, kind in parse_imports(text):
            if lv != "legacy" and kind != "named":
                errors.append(f"{rel}: import {kind} non ammesso (solo import {{…}} nominali): «{spec}»")
            target = resolve(rel, spec, root)
            if target is None:
                errors.append(f"{rel}: import non relativo «{spec}»")
                continue
            try:
                trel = target.relative_to(root).as_posix()
            except ValueError:
                errors.append(f"{rel}: import fuori dalla soluzione «{spec}»")
                continue
            if trel not in mods:
                errors.append(f"{rel}: import di un file inesistente «{spec}»")
                continue
            deps.append(trel)
            errors.extend(check_rule(rel, lv, trel))
        graph[rel] = deps
        if lv == "legacy":
            continue
        if EXPORT_DEFAULT_RE.search(text):
            errors.append(f"{rel}: export default non ammesso")
        stripped = LINE_COMMENT_RE.sub("", BLOCK_COMMENT_RE.sub("", text))
        if PROXY_RE.search(stripped):
            errors.append(f"{rel}: Proxy non ammesso")
        if AWAIT_RE.search(stripped):
            errors.append(f"{rel}: await di primo livello non ammesso")
        size = path.stat().st_size
        if size > HARD_BYTES:
            errors.append(f"{rel}: {size} byte, oltre il limite di {HARD_BYTES}")
        elif size > SOFT_BYTES:
            WARNINGS.append(f"{rel}: {size} byte, oltre la soglia di avviso di {SOFT_BYTES} (limite {HARD_BYTES})")
        errors.extend(check_header(rel, text))
    errors.extend(find_cycles(graph))
    return mods, errors


def check_rule(rel, lv, trel):
    tl = level(trel)
    if tl == "legacy":                                 # main.js può avviare il legacy durante la migrazione
        return [] if lv in ("legacy", "L3") else [f"{rel}: importa il legacy ({trel})"]
    if lv == "legacy":
        return []
    if lv == "L0":
        return [] if tl == "L0" else [f"{rel}: un modulo L0 importa {tl} ({trel})"]
    if lv == "L1":
        return [] if trel in L1_ALLOWED[rel] else [f"{rel}: import non ammesso per questo modulo L1 ({trel})"]
    if lv == "L2":
        if tl in ("L0", "L1"):
            return []
        if tl == "L2" and slice_of(trel) == slice_of(rel):
            return []
        return [f"{rel}: un modulo L2 importa {tl} ({trel}): parlarsi con eventi e servizi"]
    return []                                          # L3 importa quel che vuole (tranne il legacy, sopra)


def check_header(rel, text):
    m = HEADER_RE.match(text)
    if not m:
        return [f"{rel}: manca l'intestazione di contratto (/** … */ a inizio file)"]
    h = m.group(0)
    errs = []
    n = h.count("\n") + 1
    if n > MAX_HEADER_LINES:
        errs.append(f"{rel}: intestazione di {n} righe (max {MAX_HEADER_LINES})")
    for f in HEADER_FIELDS:
        if f not in h:
            errs.append(f"{rel}: nell'intestazione manca «{f}»")
    return errs


def find_cycles(graph):
    errs, state, stack = [], {}, []

    def dfs(n):
        state[n] = 1
        stack.append(n)
        for d in graph.get(n, []):
            if state.get(d) == 1:
                errs.append("ciclo di import: " + " -> ".join(stack[stack.index(d):] + [d]))
            elif d not in state:
                dfs(d)
        stack.pop()
        state[n] = 2

    for n in graph:
        if n not in state:
            dfs(n)
    return errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent))
    a = ap.parse_args()
    root = Path(a.root)
    mods, errors = check(root)
    if not mods:
        print(f"check_deps: nessun modulo trovato in {root / 'src'}", file=sys.stderr)
        return 1
    if errors:
        print(f"check_deps: {len(errors)} violazioni")
        for e in errors:
            print("  - " + e)
        for w in WARNINGS:
            print("  avviso: " + w)
        return 1
    big = max((p.stat().st_size, r) for r, p in mods.items() if level(r) != "legacy") if any(level(r) != "legacy" for r in mods) else (0, "-")
    print(f"check_deps: OK ({len(mods)} file in src/; più grande tra i moduli: {big[1]} {big[0]} byte)")
    for w in WARNINGS:
        print("  avviso: " + w)
    return 0


if __name__ == "__main__":
    sys.exit(main())
