#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/panel_e2e.py - e2e del pannello «Controlli Vista 3D» (pagine, range pdg, centro, quota, specchi della barra, qualità) e dei gesti sul canvas 3D.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/panel_e2e.py [--entry PERCORSO_HTML]
#   --entry  pagina da servire, relativa alla root (default: Esploratore_di_Polinomi.html)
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

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
VIEWPORT = {"width": 1400, "height": 900}
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("OK   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=str(ROOT))
    socketserver.ThreadingTCPServer.daemon_threads = True; srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def shot(loc):
    return Image.open(io.BytesIO(loc.screenshot())).convert("RGB")


def differs(a, b):
    return a.size != b.size or ImageChops.difference(a, b).getbbox() is not None


def open_page(br, url, errors, init_script=None, route_abort=None):
    pg = br.new_page(viewport=VIEWPORT)
    if init_script:
        pg.add_init_script(init_script)
    if route_abort:
        pg.route(route_abort, lambda r: r.abort())
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    pg.goto(url)
    pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
    pg.wait_for_timeout(1200)
    return pg


SETV = """([id, v, ev]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(ev, {bubbles: true})); }"""
SETC = """([id, v]) => { const e = document.getElementById(id); e.checked = v; e.dispatchEvent(new Event('change', {bubbles: true})); }"""
VAL = "(id) => document.getElementById(id).value"
CHK = "(id) => document.getElementById(id).checked"
DIS = "(id) => document.getElementById(id).disabled"
TXT = "(id) => document.getElementById(id).textContent.trim()"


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
        pg = open_page(br, url, errors)
        w3 = pg.locator("#w3")
        sv = lambda i, v, ev="input": pg.evaluate(SETV, [i, str(v), ev])
        sc = lambda i, v: pg.evaluate(SETC, [i, v])

        # apertura/chiusura e pagine
        pg.click("#toggle-panel")
        pg.wait_for_timeout(300)
        check("il pulsante apre il pannello", pg.evaluate("document.getElementById('surf-panel').classList.contains('open')"))
        for n in ("2", "3", "1"):
            pg.click(f'#p-seg button[data-pgb="{n}"]')
            vis = pg.evaluate("n => [...document.querySelectorAll('#surf-panel [data-pg]')].map(d => [d.dataset.pg, !d.hidden])", n)
            ok = all(v == (k == n) for k, v in vis) and pg.evaluate("n => document.querySelector(`#p-seg button[data-pgb=\"${n}\"]`).getAttribute('aria-checked') === 'true'", n)
            check(f"pagina {n} del pannello: solo questa visibile e selezionata", ok, str(vis))

        # copie della barra
        h0 = pg.evaluate(VAL, "p-h")
        sv("p-h", 1.5)
        check("p-h: specchio su #h e etichette", pg.evaluate(VAL, "h") == "1.5" and pg.evaluate(TXT, "hv") == "1.50" and pg.evaluate(TXT, "p-hv") == "1.50")
        sv("p-h", h0)
        for pid, bid, a, b in (("p-dm", "dm", "0", "1"),):
            sv(pid, a, "change")
            check("p-dm: specchio su #dm", pg.evaluate(VAL, bid) == a)
            sv(pid, b, "change")
        sc("p-hf", True)
        check("p-hf: specchio su #hf e Im(centro) bloccato", pg.evaluate(CHK, "hf") and pg.evaluate(DIS, "p-cy"))
        sc("p-hf", False)
        check("p-hf spento: Im(centro) di nuovo modificabile", not pg.evaluate(DIS, "p-cy"))
        sv("p-up", "no", "change")
        check("p-up: specchio su #up", pg.evaluate(VAL, "up") == "no")
        sv("p-up", "gh", "change")
        for pid, bid in (("p-l", "l"), ("p-a", "a"), ("p-an", "an"), ("p-rc", "rc")):
            v0 = pg.evaluate(CHK, pid)
            sc(pid, not v0)
            check(f"{pid}: specchio su #{bid}", pg.evaluate(CHK, bid) == (not v0))
            sc(pid, v0)
        pg.wait_for_timeout(300)

        # quota
        lo, hi = pg.evaluate("[+document.getElementById('p-lv').min, +document.getElementById('p-lv').max]")
        mid = round(lo + (hi - lo) / 2, 2)
        sv("p-lv", mid)
        check("p-lv: specchio su #lv e sulle etichette", abs(float(pg.evaluate(VAL, "lv")) - mid) < 0.02 and pg.evaluate(TXT, "lvv") == pg.evaluate(TXT, "p-lvv"), f"{mid}")

        # range pdg
        r0 = pg.evaluate(VAL, "r")
        sv("p-rn", 3)
        pg.wait_for_timeout(300)
        check("p-rn: aggiorna R su barra, slider ed etichetta", pg.evaluate(VAL, "r") == "3" and pg.evaluate(VAL, "p-r") == "3" and pg.evaluate(TXT, "rv") == "3", f"r={pg.evaluate(VAL, 'r')}")
        m0 = pg.evaluate("document.getElementById('p-r').max")
        pg.evaluate("document.getElementById('p-rl').click()")
        m1 = pg.evaluate("document.getElementById('p-r').max")
        pg.evaluate("document.getElementById('p-rl').click()")
        m2 = pg.evaluate("document.getElementById('p-r').max")
        check("p-rl: alterna la scala 10/100 dello slider", m0 != m1 and m0 == m2, f"{m0} -> {m1} -> {m2}")
        sv("p-r", r0)
        pg.wait_for_timeout(300)
        check("p-r: riporta R al valore iniziale", pg.evaluate(VAL, "r") == r0, f"{r0}")

        # centro
        before = shot(w3)
        sv("p-cx", 0.5)
        pg.wait_for_timeout(500)
        check("p-cx: sposta il centro e ridisegna", differs(before, shot(w3)) and not pg.evaluate(DIS, "p-c0"))
        pg.evaluate("document.getElementById('p-c0').click()")
        pg.wait_for_timeout(500)
        check("p-c0: riporta il centro a 0 e si disabilita", pg.evaluate("+document.getElementById('p-cx').value") == 0 and pg.evaluate(DIS, "p-c0"))
        check("ripristinato il centro l'immagine torna identica", not differs(before, shot(w3)))

        # gesti
        box = pg.locator("#surf").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        ref = shot(w3)
        pg.mouse.move(cx, cy)
        pg.mouse.wheel(0, -300)
        pg.wait_for_timeout(500)
        check("rotella: zoom del 3D", differs(ref, shot(w3)))
        pg.mouse.wheel(0, 300)
        pg.wait_for_timeout(500)
        ref = shot(w3)
        pg.mouse.down()
        pg.mouse.move(cx + 80, cy + 20, steps=6)
        pg.mouse.up()
        pg.wait_for_timeout(500)
        check("trascinamento: rotazione del 3D", differs(ref, shot(w3)))
        cen = lambda: pg.evaluate("document.getElementById('p-cx').value + '|' + document.getElementById('p-cy').value")
        cx0 = cen()
        pg.keyboard.down("Shift")
        pg.mouse.move(cx, cy)
        pg.mouse.down()
        pg.mouse.move(cx + 60, cy + 10, steps=6)
        pg.mouse.up()
        pg.keyboard.up("Shift")
        pg.wait_for_timeout(600)
        check("Maiusc + trascina: sposta il centro", cen() != cx0, f"{cx0} -> {cen()}")
        pg.evaluate("document.getElementById('p-c0').click()")
        pg.wait_for_timeout(300)
        cx1 = cen()
        pg.mouse.move(cx, cy)
        pg.mouse.down(button="right")
        pg.mouse.move(cx - 60, cy + 10, steps=6)
        pg.mouse.up(button="right")
        pg.wait_for_timeout(600)
        check("tasto destro + trascina: sposta il centro", cen() != cx1, f"{cx1} -> {cen()}")
        pg.evaluate("document.getElementById('p-c0').click()")
        pg.wait_for_timeout(300)

        # qualità: wireframe disattiva luci e superficie liscia, tornando opaco le riattiva
        first = pg.evaluate("document.getElementById('p-mt').options[0].value")
        sv("p-mt", "wireframe", "change")
        check("materiale wireframe: luci e superficie liscia disabilitate", all(pg.evaluate(DIS, i) for i in ("p-sm", "p-lu", "p-ld", "p-bu", "p-bd", "p-lm")))
        sv("p-mt", first, "change")
        check("materiale opaco: controlli di qualità di nuovo attivi (WebGL2 presente)", not any(pg.evaluate(DIS, i) for i in ("p-sm", "p-lu", "p-ld", "p-bu", "p-bd", "p-lm")))
        before = shot(w3)
        sc("p-sm", True)
        pg.wait_for_timeout(500)
        check("superficie liscia: ridisegna il 3D", differs(before, shot(w3)))
        sc("p-sm", False)

        pg.click("#close-panel")
        pg.wait_for_timeout(300)
        check("✕ chiude il pannello", not pg.evaluate("document.getElementById('surf-panel').classList.contains('open')"))
        check("nessun errore di pagina/console", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()
    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e del pannello 3D OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
