#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/plane_e2e.py - e2e della vista «plane» (piano di Gauss): rendering, zoom, overlay di «Sposta radice», assenza di monkey-patch.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/plane_e2e.py [--entry PERCORSO_HTML] [--diag]
#   --entry  pagina da servire, relativa alla root (default: Esploratore_di_Polinomi.html)
#   --diag   solo la sequenza dell'overlay, con le righe di codice che chiamano setLineDash su #plan; esce sempre con 0 (uso: confronto con la baseline)
# Richiede: pip install playwright pillow; playwright install chromium
import argparse
import functools
import http.server
import io
import re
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
results = []

SPY = """
window.__dash = 0; window.__dashLog = [];
const _sd = CanvasRenderingContext2D.prototype.setLineDash;
CanvasRenderingContext2D.prototype.setLineDash = function (a) {
  // firma dell'overlay «Sposta radice»: [4u,3u]; esclusa la linea di sezione ([9u,5u]), disegnata dalla base anche a modalità spenta (come nella 2.9)
  if (a && a.length === 2 && a[0] > 0 && a[0] * 3 === a[1] * 4 && this.canvas && this.canvas.id === 'plan') {
    window.__dash++;
    if (window.__dashLog.length < 12)
      window.__dashLog.push(JSON.stringify(a) + ' @ ' + (new Error().stack || '').split('\\n').slice(2, 5).map(x => x.trim()).join(' <- '));
  }
  return _sd.call(this, a);
};
"""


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


def overlay_sequence(pg, box):
    """Riferimento a modalità spenta, poi accesa, poi di nuovo spenta: restituisce [(conteggio, log)] per le tre fasi."""
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    def dashes(delta):
        pg.evaluate("window.__dash=0; window.__dashLog=[]")
        pg.mouse.move(cx, cy)
        pg.mouse.wheel(0, delta)
        pg.wait_for_timeout(500)
        return pg.evaluate("window.__dash"), pg.evaluate("window.__dashLog")

    pg.click("#toggle-plan", timeout=5000)
    pg.wait_for_timeout(300)
    ref = dashes(-120)
    pg.click("#pl-mv", timeout=5000)
    pg.wait_for_timeout(300)
    on = dashes(120)
    pg.click("#movex", timeout=5000)
    pg.wait_for_timeout(300)
    off = dashes(-120)
    return ref, on, off


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    ap.add_argument("--diag", action="store_true")
    args = ap.parse_args()

    if not args.diag:
        bad = [str(p.relative_to(ROOT)) for p in (ROOT / "src").rglob("*.js")
               if re.search(r"drawPlan\s*=\s*function", p.read_text(encoding="utf-8"))]
        check("nessun monkey-patch di drawPlan in src/", not bad, ", ".join(bad))

    srv = serve()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{args.entry}"
    print(f"INFO pagina: {args.entry}")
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
        wp = pg.locator("#wp")
        box = wp.bounding_box()

        if args.diag:
            try:
                for nome, (n, log) in zip(("riferimento (modalità spenta)", "modalità attiva", "dopo l'uscita"), overlay_sequence(pg, box)):
                    print(f"DIAG {nome}: setLineDash su #plan = {n}")
                    for r in log[:4]:
                        print("     " + r)
            except Exception as e:
                print(f"DIAG sequenza non completata: {type(e).__name__}: {str(e)[:200]}")
            br.close()
            srv.shutdown()
            sys.exit(0)

        check("caricamento senza errori di pagina/console", not errors, " | ".join(errors[:3]))
        gpu = pg.inner_text("#gpuv")
        print(f"INFO #gpuv = {gpu!r}")
        base = shot(wp)
        sd = ImageStat.Stat(base.convert("L")).stddev[0]
        check("piano disegnato (non uniforme)", sd > 3, f"stddev={sd:.1f}, webgl2={'WebGL2' in gpu}")

        pg.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        pg.mouse.wheel(0, -400)
        pg.wait_for_timeout(500)
        check("zoom con rotella ridisegna il piano", differs(base, shot(wp)))
        pg.mouse.wheel(0, 400)
        pg.wait_for_timeout(500)

        (ref, rlog), (on, olog), (off, flog) = overlay_sequence(pg, box)
        check("overlay «Sposta radice» disegnato sul piano", on > ref, f"setLineDash su #plan: riferimento={ref}, modalità attiva={on}")
        check("uscendo dalla modalità l'overlay non viene più disegnato", off <= ref, f"setLineDash su #plan: riferimento={ref}, dopo l'uscita={off}")
        if off > ref:
            for r in flog[:4]:
                print("INFO chiamata residua: " + r)
        check("nessun errore dopo le interazioni", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()

    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e piano OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
