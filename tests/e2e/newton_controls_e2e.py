#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/newton_controls_e2e.py - e2e dei controlli della modalità Newton (bn, it, pb, c) e della fase di colore (pp, p-pp), T5.1c3.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/newton_controls_e2e.py [--entry PERCORSO_HTML]
#   --entry  pagina da servire, relativa alla root (default: Esploratore_di_Polinomi.html); funziona anche sulla baseline 2.9
# Richiede: pip install playwright pillow; playwright install chromium
import argparse
import functools
import http.server
import io
import socketserver
import sys
import threading
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
results = []
NEWTON = ["#it", "#pb", "#d1", "#st", "#rs"]


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("OK   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=str(ROOT))
    socketserver.ThreadingTCPServer.daemon_threads = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def shot(loc):
    return Image.open(io.BytesIO(loc.screenshot())).convert("RGB")


def differs(a, b):
    return a.size != b.size or ImageChops.difference(a, b).getbbox() is not None


def set_checked(pg, sel, v):
    pg.evaluate("([s,v])=>{const e=document.querySelector(s);e.checked=v;e.dispatchEvent(new Event('change',{bubbles:true}))}", [sel, v])
    pg.wait_for_timeout(400)


def set_value(pg, sel, v, ev="change"):
    pg.evaluate("([s,v,t])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event(t,{bubbles:true}))}", [sel, v, ev])
    pg.wait_for_timeout(400)


def prop(pg, sel, name):
    return pg.evaluate("([s,n])=>document.querySelector(s)[n]", [sel, name])


def other_option(pg, sel):
    return pg.evaluate("s=>{const e=document.querySelector(s);const o=[...e.options].map(x=>x.value).filter(v=>v!==e.value);return o.length?o[0]:null}", sel)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    args = ap.parse_args()
    srv = serve()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{args.entry}"
    print(f"INFO pagina: {args.entry}")
    errors = []
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = br.new_page(viewport={"width": 1280, "height": 800})
        pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
        pg.goto(url)
        pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
        pg.wait_for_timeout(600)
        wp = pg.locator("#wp")
        check("caricamento senza errori di pagina/console", not errors, " | ".join(errors[:3]))

        # fase di colore (modalità fase): pp e p-pp
        base = shot(wp)
        alt = other_option(pg, "#pp")
        check("pp ha almeno due valori", alt is not None)
        if alt is not None:
            set_value(pg, "#pp", alt)
            check("pp: cambiare la palette di fase ridisegna il piano", differs(base, shot(wp)))
            alt2 = other_option(pg, "#p-pp")
            set_value(pg, "#p-pp", alt2)
            check("p-pp: inoltra il valore a pp", prop(pg, "#pp", "value") == alt2, f"pp={prop(pg, '#pp', 'value')!r}, atteso {alt2!r}")
            check("p-pp: lo specchio #pl-pp del pannello del piano si allinea", prop(pg, "#pl-pp", "value") == alt2)

        # bande di |f| (c)
        ref = shot(wp)
        set_checked(pg, "#c", not prop(pg, "#c", "checked"))
        check("c: le bande di |f| cambiano il piano", differs(ref, shot(wp)))
        set_checked(pg, "#c", not prop(pg, "#c", "checked"))

        # modalità Newton
        ref = shot(wp)
        set_checked(pg, "#bn", True)
        check("bn acceso: it, pb, d1, st, rs abilitati", all(not prop(pg, s, "disabled") for s in NEWTON), str([prop(pg, s, "disabled") for s in NEWTON]))
        check("bn acceso: pp e c disabilitati", prop(pg, "#pp", "disabled") and prop(pg, "#c", "disabled"))
        check("bn acceso: il piano mostra i bacini (cambia)", differs(ref, shot(wp)))
        pg.click("#toggle-plan", timeout=5000)
        pg.wait_for_timeout(500)
        check("pannello del piano aperto: p-pp segue lo stato disabilitato di pp", prop(pg, "#p-pp", "disabled") == prop(pg, "#pp", "disabled"))
        newton_img = shot(wp)

        alt = other_option(pg, "#pb")
        if alt is not None:
            set_value(pg, "#pb", alt)
            check("pb: la palette dei bacini ridisegna il piano", differs(newton_img, shot(wp)))
        lo, hi = pg.evaluate("()=>{const e=document.querySelector('#it');return [+e.min,+e.max]}")
        cur = int(prop(pg, "#it", "value"))
        new = lo if cur != lo else hi
        set_value(pg, "#it", str(new), "input")
        check("it: l'etichetta #itv mostra le iterazioni", pg.inner_text("#itv").strip() == str(new), f"#itv={pg.inner_text('#itv').strip()!r}, atteso {new}")

        set_checked(pg, "#bn", False)
        check("bn spento: it, pb, d1, st, rs disabilitati", all(prop(pg, s, "disabled") for s in NEWTON))
        check("bn spento: pp e c riabilitati", not prop(pg, "#pp", "disabled") and not prop(pg, "#c", "disabled"))
        pg.wait_for_timeout(300)
        check("pannello del piano aperto: p-pp riabilitato", not prop(pg, "#p-pp", "disabled"))
        check("nessun errore dopo le interazioni", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()

    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e controlli Newton OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
