#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/editor_e2e.py - e2e del modulo editor: riga f(z), apertura/chiusura del pannello, conferma, Undo/Redo (pulsanti e Ctrl+Z/Y), doppia chiusura con bozza sporca.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/editor_e2e.py [--entry PERCORSO_HTML]
# Richiede: pip install playwright; playwright install chromium
import argparse, functools, http.server, socketserver, sys, threading
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("OK   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    socketserver.ThreadingTCPServer.daemon_threads = True; srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    args = ap.parse_args()
    srv = serve()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{args.entry}"
    errors = []
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = br.new_page(viewport={"width": 1280, "height": 800})
        pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
        pg.goto(url)
        pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
        pg.wait_for_timeout(600)
        fz = lambda: pg.inner_text("#fz")
        panel_open = lambda: pg.evaluate("document.getElementById('coeffs-panel').classList.contains('open')")
        hidden = lambda i: pg.evaluate(f"document.getElementById('{i}').hidden")

        check("caricamento senza errori di pagina/console", not errors, " | ".join(errors[:3]))
        f0 = fz()
        check("riga f(z) disegnata", "f(z)" in f0 and len(f0) > 8, repr(f0[:60]))
        check("Undo e Redo nascosti all'avvio", hidden("fz-undo") and hidden("fz-redo"))

        pg.click("#fzf")
        pg.wait_for_timeout(200)
        f1 = fz()
        check("clic sulla formula alterna forma normale e fattorizzata", f1 != f0)
        pg.click("#fzf")
        pg.wait_for_timeout(200)
        check("secondo clic ripristina la forma normale", fz() == f0)

        pg.click("#fzo")
        pg.wait_for_timeout(300)
        check("«f(z)» in riga apre il pannello", panel_open())
        pg.click("#fzo")
        pg.wait_for_timeout(300)
        check("secondo clic lo chiude (bozza pulita)", not panel_open())

        pg.click("#toggle-coeffs")
        pg.wait_for_timeout(300)
        check("pulsante f(z) del 3D apre il pannello", panel_open())
        pg.evaluate("(()=>{const m=document.getElementById('ed-mode');m.value='text';m.dispatchEvent(new Event('change',{bubbles:true}))})()")
        pg.wait_for_timeout(200)
        txt = pg.input_value("#ed-txt")
        pg.fill("#ed-txt", txt + " + 1")
        pg.click("#ed-parse")
        pg.wait_for_timeout(200)
        msg = pg.evaluate("document.getElementById('ed-msg')?document.getElementById('ed-msg').className:''")
        check("testo modificato accettato dal parser", "err" not in msg, msg)

        pg.click("#close-coeffs")
        pg.wait_for_timeout(200)
        check("prima chiusura con modifiche: il pannello resta aperto", panel_open())
        pg.click("#ed-ok")
        pg.wait_for_timeout(600)
        f2 = fz()
        check("conferma: pannello chiuso e f(z) cambiata", (not panel_open()) and f2 != f0, repr(f2[:60]))
        check("dopo la conferma Undo è visibile, Redo no", (not hidden("fz-undo")) and hidden("fz-redo"))

        pg.click("#fz-undo")
        pg.wait_for_timeout(600)
        check("Undo ripristina la f(z) precedente", fz() == f0)
        check("dopo Undo: Redo visibile, Undo nascosto", (not hidden("fz-redo")) and hidden("fz-undo"))
        pg.click("#fz-redo")
        pg.wait_for_timeout(600)
        check("Redo riapplica la modifica", fz() == f2)

        pg.keyboard.press("Control+z")
        pg.wait_for_timeout(600)
        check("Ctrl+Z annulla", fz() == f0)
        pg.keyboard.press("Control+y")
        pg.wait_for_timeout(600)
        check("Ctrl+Y ripristina", fz() == f2)

        pg.click("#toggle-coeffs")
        pg.wait_for_timeout(300)
        dis = pg.evaluate("document.getElementById('fz-undo').disabled")
        check("a pannello aperto Undo è disabilitato", dis)
        pg.click("#close-coeffs")
        pg.wait_for_timeout(300)
        check("chiusura con bozza pulita", not panel_open())
        check("nessun errore dopo le interazioni", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()
    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e editor OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
