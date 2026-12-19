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
window.__planArcs = [];
const _cr = CanvasRenderingContext2D.prototype.clearRect;
CanvasRenderingContext2D.prototype.clearRect = function (...args) {
  if (this.canvas && this.canvas.id === 'plan') window.__planArcs = [];
  return _cr.apply(this, args);
};
const _arc = CanvasRenderingContext2D.prototype.arc;
CanvasRenderingContext2D.prototype.arc = function (x, y, r, s, e, ccw) {
  if (this.canvas && this.canvas.id === 'plan') {
    window.__planArcs.push({
      x, y, r,
      fill: String(this.fillStyle || ''),
      stroke: String(this.strokeStyle || ''),
      dash: this.getLineDash ? Array.from(this.getLineDash()) : []
    });
  }
  return _arc.call(this, x, y, r, s, e, ccw);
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


def plan_snapshot(pg):
    return pg.evaluate("""() => {
      const c = document.getElementById('plan');
      const g = document.getElementById('planGL');
      const b = c.getBoundingClientRect();
      return {
        canvas: {w: c.width, h: c.height, bx: b.left, by: b.top, cw: b.width, ch: b.height},
        gl: {w: g.width, h: g.height},
        arcs: window.__planArcs || []
      };
    }""")


def split_plan_arcs(arcs):
    roots = [a for a in arcs if a["fill"] == "#ff1a1a" and a["stroke"] == "#ffffff" and len(a["dash"]) == 0]
    rings = [
        a for a in arcs
        if (a["stroke"] == "#ffffff" and len(a["dash"]) == 2 and a["dash"][0] > 0 and a["dash"][0] * 3 == a["dash"][1] * 4)
        or (a["stroke"] == "#ffd400" and len(a["dash"]) == 0)
    ]
    return roots, rings


def check_move_alignment(pg, label):
    snap = plan_snapshot(pg)
    roots, rings = split_plan_arcs(snap["arcs"])
    if not roots or len(rings) != len(roots):
        check(label, False, f"radici={len(roots)}, indicatori={len(rings)}")
        return snap, roots
    max_err = 0.0
    for r in roots:
        d = min(((r["x"] - k["x"]) ** 2 + (r["y"] - k["y"]) ** 2) ** 0.5 for k in rings)
        if d > max_err:
            max_err = d
    check(label, max_err <= 1.5, f"max_err={max_err:.2f}px (n={len(roots)}, canvas={snap['canvas']['w']}x{snap['canvas']['h']})")
    return snap, roots


def verify_fullscreen_move(pg, wp_box, vp_w, vp_h, tag):
    pg.set_viewport_size({"width": vp_w, "height": vp_h})
    pg.wait_for_timeout(400)
    # riferimento con modalità spenta: nessun indicatore «Sposta radice»
    _, rings_off = split_plan_arcs(plan_snapshot(pg)["arcs"])
    check(f"({tag}) riferimento a modalità spenta: 0 indicatori", len(rings_off) == 0, f"trovati={len(rings_off)}")

    pg.click("#toggle-plan", timeout=5000)
    pg.wait_for_timeout(300)
    pg.click("#pl-mv", timeout=5000)
    pg.wait_for_timeout(300)
    pg.click("#fsp", timeout=5000)
    pg.wait_for_timeout(500)

    snap, roots = check_move_alignment(pg, f"({tag}) fullscreen non quadrato: indicatori centrati prima del drag")
    if roots:
        # prende la radice più a destra (in z^3 - 1 è z=1) e la trascina verso la zona periferica destra del piano
        c = snap["canvas"]
        target = max(roots, key=lambda a: a["x"])
        sx = c["bx"] + target["x"] * (c["cw"] / c["w"])
        sy = c["by"] + target["y"] * (c["ch"] / c["h"])
        dest_x = c["bx"] + c["cw"] * 0.85
        dest_y = c["by"] + c["ch"] * 0.25
        pg.mouse.move(sx, sy)
        pg.mouse.down()
        pg.mouse.move((sx + dest_x) / 2, (sy + dest_y) / 2, steps=6)
        pg.wait_for_timeout(150)
        check_move_alignment(pg, f"({tag}) fullscreen: indicatore giallo centrato durante il drag")
        pg.mouse.move(dest_x, dest_y, steps=6)
        pg.wait_for_timeout(150)
        pg.mouse.up()
        pg.wait_for_timeout(450)
        after, _ = check_move_alignment(pg, f"({tag}) fullscreen: indicatori centrati dopo il drag in periferia")
        check(f"({tag}) fullscreen: #planGL mantiene le dimensioni di #plan dopo endDrag", after["gl"]["w"] == after["canvas"]["w"] and after["gl"]["h"] == after["canvas"]["h"], f"gl={after['gl']}, canvas={after['canvas']['w']}x{after['canvas']['h']}")

    pg.click("#fsp", timeout=5000)
    pg.wait_for_timeout(400)
    pg.click("#movex", timeout=5000)
    pg.wait_for_timeout(300)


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

        verify_fullscreen_move(pg, box, 1280, 800, "landscape")
        verify_fullscreen_move(pg, box, 500, 900, "portrait")
        pg.set_viewport_size({"width": 1280, "height": 800})
        pg.wait_for_timeout(300)

        check("nessun errore dopo le interazioni", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()

    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e piano OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
