#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/fallback2d_e2e.py - e2e del ripiego Canvas 2D del 3D: fallback2d.js si carica con import() solo senza WebGL2, il 3D resta disegnato e interattivo.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/fallback2d_e2e.py [--entry PERCORSO_HTML]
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
    class Srv(socketserver.ThreadingMixIn, socketserver.TCPServer):
        daemon_threads = True
        allow_reuse_address = True
    srv = Srv(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def shot(loc):
    return Image.open(io.BytesIO(loc.screenshot())).convert("RGB")


def differs(a, b):
    return a.size != b.size or ImageChops.difference(a, b).getbbox() is not None


def open_page(br, url, errors, init_script=None, route_abort=None, reqs=None):
    pg = br.new_page(viewport=VIEWPORT)
    failed = []
    if init_script:
        pg.add_init_script(init_script)
    if route_abort:
        pg.route(route_abort, lambda r: r.abort())
    if reqs is not None:
        pg.on("request", lambda r: reqs.append(r.url))
    pg.on("requestfailed", lambda r: failed.append(r.url))
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    pg.goto(url)
    try:
        pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
    except Exception:
        try:
            st = pg.evaluate("({rs: document.readyState, gpuv: (document.getElementById('gpuv') || {}).textContent, w3: !!document.getElementById('w3'), nogl3d: !!(document.getElementById('w3') && document.getElementById('w3').classList.contains('nogl3d'))})")
        except Exception as e:
            st = f"evaluate fallita: {e}"
        print("DIAG timeout #gpuv:", st)
        print("DIAG errori pagina/console:", errors[:8])
        print("DIAG richieste fallite:", failed[:8])
        print("DIAG ultime richieste:", (reqs or [])[-8:])
        raise
    pg.wait_for_timeout(1200)
    return pg


# Simula l'assenza di WebGL2 solo sul canvas del 3D (#surfGL): il piano di Gauss non è toccato.
NO_GL3 = """(() => {
  const g = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    if (this.id === 'surfGL' && /webgl/.test(String(t))) return null;
    return g.call(this, t, ...a);
  };
})();"""
FB = "**/views/surface3d/fallback2d.js"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    args = ap.parse_args()
    srv = serve()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{args.entry}"
    print(f"INFO pagina: {args.entry}")
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])

        # A) con WebGL2: il ripiego non deve nemmeno essere richiesto
        errA, reqA = [], []
        pgA = open_page(br, url, errA, reqs=reqA)
        check("con WebGL2 il 3D non usa il ripiego (nessuna classe nogl3d)", not pgA.evaluate("document.getElementById('w3').classList.contains('nogl3d')"))
        check("con WebGL2 fallback2d.js non viene richiesto", not any("fallback2d.js" in u for u in reqA), ", ".join(u for u in reqA if "fallback2d" in u))
        check("con WebGL2 nessun errore di pagina", not errA, " | ".join(errA[:3]))
        pgA.close()

        # B) senza WebGL2: il ripiego si carica e disegna
        errB, reqB = [], []
        pgB = open_page(br, url, errB, init_script=NO_GL3, reqs=reqB)
        pgB.wait_for_timeout(400)
        w3 = pgB.locator("#w3")
        check("senza WebGL2 il 3D passa al Canvas 2D (classe nogl3d)", pgB.evaluate("document.getElementById('w3').classList.contains('nogl3d')"))
        cap = (pgB.text_content("#cap3g") or "").strip()
        check("didascalia del ripiego presente", "Canvas 2D" in cap, f"#cap3g = {cap[:70]!r}")
        check("fallback2d.js viene richiesto (import dinamico)", any("fallback2d.js" in u for u in reqB))
        dis = pgB.evaluate("['p-sm','p-mt','p-lu','p-ld','p-bu','p-bd','p-lm'].every(i => document.getElementById(i).disabled)")
        check("controlli di qualità (liscia, materiale, luci) disabilitati", dis)
        withfb = shot(w3)
        sd = ImageStat.Stat(withfb.convert("L")).stddev[0]
        check("grafico 3D disegnato su Canvas 2D (non uniforme)", sd > 3, f"stddev={sd:.1f}")

        box = pgB.locator("#surf").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        pgB.mouse.move(cx, cy)
        pgB.mouse.wheel(0, -400)
        pgB.wait_for_timeout(500)
        z = shot(w3)
        check("zoom con rotella ridisegna il 3D nel ripiego", differs(withfb, z))
        pgB.mouse.down()
        pgB.mouse.move(cx + 90, cy + 30, steps=6)
        pgB.mouse.up()
        pgB.wait_for_timeout(500)
        check("trascinamento ruota il 3D nel ripiego", differs(z, shot(w3)))
        check("nessun errore nel ripiego", not errB, " | ".join(errB[:3]))
        pgB.close()

        # C) senza WebGL2 e con fallback2d.js bloccato: manca la mesh (l'immagine deve differire da B)
        errC = []
        pgC = open_page(br, url, errC, init_script=NO_GL3, route_abort=FB)
        noMesh = shot(pgC.locator("#w3"))
        check("senza il modulo di ripiego la mesh non viene disegnata (immagine diversa)", differs(withfb, noMesh))
        check("il caricamento fallito è segnalato in console, senza eccezioni di pagina", any("fallback 2D" in e for e in errC) and not any(e.startswith("pageerror") for e in errC), " | ".join(errC[:2]))
        pgC.close()
        br.close()
    srv.shutdown()
    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e del ripiego 2D OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
