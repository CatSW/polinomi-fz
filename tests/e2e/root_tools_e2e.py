#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/root_tools_e2e.py - e2e degli strumenti sul piano (tools/root-tools.js): mutua esclusione, uscita con Esc, aggiunta radice dal piano, overlay.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/root_tools_e2e.py [--entry PERCORSO_HTML]
# Richiede: pip install playwright; playwright install chromium
import argparse
import functools
import http.server
import socketserver
import sys
import threading
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
results = []

SPY = """
window.__dash = 0;
const _sd = CanvasRenderingContext2D.prototype.setLineDash;
CanvasRenderingContext2D.prototype.setLineDash = function (a) {
  if (a && a.length === 2 && a[0] > 0 && a[0] * 3 === a[1] * 4 && this.canvas && this.canvas.id === 'plan') window.__dash++;
  return _sd.call(this, a);
};
"""


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("OK   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    args = ap.parse_args()
    socketserver.ThreadingTCPServer.daemon_threads = True; srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{args.entry}"
    errors = []
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = br.new_page(viewport={"width": 1280, "height": 800})
        pg.add_init_script(SPY)
        pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
        pg.goto(url)
        pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
        pg.wait_for_timeout(600)

        def hid(i):
            return pg.evaluate(f"document.getElementById('{i}').hidden")

        def panel():
            pg.click("#toggle-plan", timeout=5000)
            pg.wait_for_timeout(250)

        def clk(i):
            pg.click(i, timeout=5000)
            pg.wait_for_timeout(250)

        panel()
        clk("#pl-mv")
        check("Sposta: barra visibile", not hid("movebar"))
        d0 = pg.evaluate("window.__dash"); pg.mouse.wheel(0, 120); pg.wait_for_timeout(400)
        check("Sposta: overlay disegnato", pg.evaluate("window.__dash") > d0)
        panel()
        clk("#pl-pick")
        check("Radice dal piano chiude Sposta (mutua esclusione)", hid("movebar") and not hid("pickbar"))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(250)
        check("Esc esce da Radice dal piano", hid("pickbar"))
        panel()
        clk("#pl-del")
        check("Cancella: barra visibile", not hid("delbar"))
        check("Cancella: Conferma disabilitato senza selezione", pg.evaluate("document.getElementById('delok').disabled"))
        panel()
        clk("#pl-mv")
        check("Sposta chiude Cancella (mutua esclusione)", hid("delbar") and not hid("movebar"))
        clk("#movex")
        check("Annulla esce da Sposta", hid("movebar"))
        before = pg.inner_text("#fz")
        panel()
        clk("#pl-pick")
        box = pg.locator("#plan").bounding_box()
        pg.mouse.click(box["x"] + box["width"] * 0.8, box["y"] + box["height"] * 0.3)
        pg.wait_for_timeout(300)
        check("Radice dal piano: Conferma disponibile dopo il clic", not hid("pickok"))
        clk("#pickok")
        pg.wait_for_timeout(500)
        check("Radice dal piano: f(z) cambia e la scelta termina", pg.inner_text("#fz") != before and hid("pickbar"))
        check("nessun errore di pagina/console", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()
    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e strumenti piano OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
