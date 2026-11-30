#!/usr/bin/env python3
# Copyright (c) 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# License: MIT
# Version 0.1 - 2026-11-30
"""Genera l'Esploratore di polinomi in un unico file HTML che funziona da file://.

  make_standalone.py [--out FILE]

Legge Esploratore_di_Polinomi.html (entry), incorpora i CSS (<link rel="stylesheet" href=...>)
e i moduli (<script type="module" src=...>) referenziati e scrive il risultato
(default: dist/Esploratore_di_Polinomi-standalone.html). v0: un solo livello, senza import
fra moduli; fallisce se trova un riferimento locale che non sa incorporare.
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

ROOT = Path(__file__).resolve().parent.parent
ENTRY = ROOT / "Esploratore_di_Polinomi.html"
OUT = ROOT / "dist" / "Esploratore_di_Polinomi-standalone.html"

LINK_RE = re.compile(r'<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>')
SCRIPT_RE = re.compile(r'<script\b([^>]*)\bsrc="([^"]+)"([^>]*)></script>')
IMPORT_RE = re.compile(r'^\s*import\b[^(\n]*\bfrom\b|^\s*import\s*[\'"]', re.M)


def read(rel):
    p = (ENTRY.parent / rel).resolve()
    if ENTRY.parent.resolve() not in p.parents:
        sys.exit(f"errore: percorso fuori dalla soluzione: {rel}")
    if not p.is_file():
        sys.exit(f"errore: file mancante: {rel}")
    return p.read_text(encoding="utf-8")


def build(html):
    def css(m):
        return "<style>\n" + read(m.group(1)) + "</style>"

    def js(m):
        code = read(m.group(2))
        if IMPORT_RE.search(code):
            sys.exit(f"errore: {m.group(2)} contiene import statici: non supportati dalla v0")
        if "</script" in code.lower():
            sys.exit(f"errore: {m.group(2)} contiene '</script': non incorporabile")
        attrs = (m.group(1) + m.group(3)).strip()
        return "<script" + (" " + attrs if attrs else "") + ">\n" + code + "</script>"

    out = LINK_RE.sub(css, html)
    out = SCRIPT_RE.sub(js, out)
    left = re.findall(r'(?:href|src)="(?!https?:|data:|#)[^"]*"', out)
    if left:
        sys.exit("errore: riferimenti locali non incorporati: " + ", ".join(left))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(OUT))
    a = ap.parse_args()
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(build(ENTRY.read_text(encoding="utf-8")), encoding="utf-8", newline="\n")
    print(f"scritto: {out} ({out.stat().st_size} byte)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
