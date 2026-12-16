#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/surface3d_e2e.py - e2e della vista «surface3d» (grafico 3D): rendering WebGL2, rotazione, zoom, offset verticale, fascio di sezioni parallele (anche nel ripiego Canvas 2D), perdita/ripristino del contesto, servizio pick/rebuild, dimensione del canvas.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/surface3d_e2e.py [--entry PERCORSO_HTML]
#   --entry  pagina da servire, relativa alla root (default: Esploratore_di_Polinomi.html)
# Il riferimento per la dimensione del canvas è la baseline tests/baseline/Esploratore_di_Polinomi-2.9.html (se presente), misurata nello stesso run.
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
BASELINE = "tests/baseline/Esploratore_di_Polinomi-2.9.html"
VIEWPORT = {"width": 1400, "height": 900}
results = []

GEOM = """(() => {
  const c = document.getElementById('surf'), r = c.getBoundingClientRect();
  return {w: c.width, h: c.height, cw: Math.round(r.width), ch: Math.round(r.height)};
})()"""

SERVICE = """async () => {
  const k = await import('/src/core/kernel.js');
  const s = k.use('surface3d');
  const c = document.getElementById('surf'), r = c.getBoundingClientRect();
  let hit = null;
  for (const fy of [.5, .45, .55, .4, .6, .35, .65]) for (const fx of [.5, .45, .55, .4, .6, .35, .65]) {
    const h = s.pick(r.left + r.width * fx, r.top + r.height * fy);
    if (h) { hit = h; break; }
  }
  return {pick: typeof s.pick, rebuild: typeof s.rebuild, hit};
}"""

SETC = """([id, v]) => { const e = document.getElementById(id); e.checked = v; e.dispatchEvent(new Event('change', {bubbles: true})); }"""

LOSE = """(() => {
  const g = document.getElementById('surfGL').getContext('webgl2');
  const x = g && g.getExtension('WEBGL_lose_context');
  if (!x) return false;
  window.__lose = x; x.loseContext(); return true;
})()"""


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


def open_page(br, url, errors):
    pg = br.new_page(viewport=VIEWPORT)
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    pg.goto(url)
    pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
    pg.wait_for_timeout(800)
    return pg


def set_off(pg, v):
    pg.evaluate("v => { const e = document.getElementById('p-off'); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); }", v)
    pg.wait_for_timeout(400)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    args = ap.parse_args()

    legacy = (ROOT / "src" / "main.js").read_text(encoding="utf-8")
    left = sorted(set(re.findall(r"\bfunction\s+(glSurf|glMesh|glCont|densWire|initSG|lightMark|projAll|triQ|setCam|proj|hm|heights|contour|build|pick|scr2n|setOff|calibOff|drawSurf)\b", legacy)))
    wrappers = {"build", "heights", "drawSurf", "pick", "scr2n", "setOff", "calibOff"}
    check("nel legacy restano solo i ponti sottili del 3D (nessuna implementazione)", not (set(left) - wrappers), ", ".join(sorted(set(left) - wrappers)))
    check("nessun riferimento a WebGL 3D nel legacy (shader, buffer)", not re.search(r"VSM|FSM|createVertexArray|bufferData", legacy))

    srv = serve()
    base_url = f"http://127.0.0.1:{srv.server_address[1]}/"
    print(f"INFO pagina: {args.entry}")
    errors = []
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = open_page(br, base_url + args.entry, errors)
        w3 = pg.locator("#w3")

        check("caricamento senza errori di pagina/console", not errors, " | ".join(errors[:3]))
        nogl = pg.evaluate("document.getElementById('w3').classList.contains('nogl3d')")
        check("3D in WebGL2 (nessun ripiego su Canvas 2D)", not nogl, f"#gpuv = {pg.inner_text('#gpuv')!r}")
        base = shot(w3)
        sd = ImageStat.Stat(base.convert("L")).stddev[0]
        check("grafico 3D disegnato (non uniforme)", sd > 3, f"stddev={sd:.1f}")

        geom = pg.evaluate(GEOM)
        print(f"INFO canvas #surf a {VIEWPORT['width']}x{VIEWPORT['height']}: {geom}")
        if (ROOT / BASELINE).is_file():
            bp = open_page(br, base_url + BASELINE, [])
            ref = bp.evaluate(GEOM)
            bp.close()
            print(f"INFO canvas #surf baseline 2.9: {ref}")
            check("dimensione del canvas 3D invariata rispetto alla baseline",
                  abs(geom["cw"] - ref["cw"]) <= 1 and abs(geom["ch"] - ref["ch"]) <= 1 and geom["w"] == ref["w"] and geom["h"] == ref["h"],
                  f"modulare {geom['cw']}x{geom['ch']} (buffer {geom['w']}x{geom['h']}), baseline {ref['cw']}x{ref['ch']} (buffer {ref['w']}x{ref['h']})")
        else:
            print("INFO baseline non trovata: confronto delle dimensioni saltato")

        # servizio surface3d (solo pagina modulare): pick sulla superficie e rebuild
        if pg.evaluate("!!document.querySelector('script[type=module]')"):
            try:
                svc = pg.evaluate(SERVICE)
            except Exception as e:
                svc = {"pick": "errore", "rebuild": "errore", "hit": None, "err": str(e)[:160]}
            check("servizio surface3d registrato (pick, rebuild)", svc["pick"] == "function" and svc["rebuild"] == "function", svc.get("err", ""))
            hit = svc["hit"]
            check("pick restituisce coordinate complesse finite sulla superficie",
                  isinstance(hit, list) and len(hit) == 2 and all(isinstance(v, (int, float)) and abs(v) < 1e9 for v in hit), f"hit={hit}")
            before = shot(w3)
            try:
                pg.evaluate("async () => { const k = await import('/src/core/kernel.js'); k.use('surface3d').rebuild(); }")
            except Exception as e:
                print("INFO rebuild non eseguito: " + str(e)[:160])
            pg.wait_for_timeout(500)
            check("rebuild ridisegna la stessa immagine (stesso polinomio e stessi parametri)", not differs(before, shot(w3)))
        else:
            print("INFO pagina senza moduli (baseline): verifica del servizio saltata")

        # offset verticale: lo slider sposta il grafico; riportandolo al valore iniziale l'immagine torna identica
        v0 = float(pg.evaluate("document.getElementById('p-off').value"))
        v1 = v0 - 0.2 if v0 > 0 else v0 + 0.2
        ref0 = shot(w3)
        set_off(pg, v1)
        check("lo slider dell'offset verticale sposta il grafico", differs(ref0, shot(w3)), f"{v0:.2f} -> {v1:.2f}")
        set_off(pg, v0)
        check("riportando l'offset al valore iniziale l'immagine torna identica", not differs(ref0, shot(w3)))
        pg.evaluate("document.getElementById('p-off').dispatchEvent(new MouseEvent('dblclick', {bubbles: true}))")
        pg.wait_for_timeout(400)
        cal = float(pg.evaluate("document.getElementById('p-off').value"))
        txt = pg.inner_text("#p-offv").strip().replace(",", ".")
        check("doppio clic: l'offset si ricalibra entro i limiti e l'etichetta concorda",
              -0.5 <= cal <= 0.5 and abs(float(txt) - cal) <= 0.006, f"valore={cal:.2f}, etichetta={txt}")
        set_off(pg, v0)

        # camera: zoom con rotella e rotazione con trascinamento sul canvas 3D
        sbox = pg.locator("#surf").bounding_box()
        cx, cy = sbox["x"] + sbox["width"] / 2, sbox["y"] + sbox["height"] / 2
        ref1 = shot(w3)
        pg.mouse.move(cx, cy)
        pg.mouse.wheel(0, -400)
        pg.wait_for_timeout(500)
        zoomed = shot(w3)
        check("zoom con rotella ridisegna il 3D", differs(ref1, zoomed))
        pg.mouse.down()
        pg.mouse.move(cx + 90, cy + 30, steps=6)
        pg.mouse.up()
        pg.wait_for_timeout(500)
        check("trascinamento ruota il 3D", differs(zoomed, shot(w3)))

        # fascio di sezioni parallele (T1.2): con il pannello chiuso il 3D cambia e, spento, torna identico; Im f si aggiunge a Re f
        b0 = shot(w3)
        pg.evaluate(SETC, ["p-pb", True])
        pg.wait_for_timeout(500)
        check("fascio di sezioni parallele: ridisegna il 3D", differs(b0, shot(w3)))
        pg.evaluate(SETC, ["p-im3", True])
        pg.wait_for_timeout(500)
        b_im = shot(w3)
        check("Im f(z) nel fascio: il 3D cambia ancora", differs(b0, b_im))
        pg.evaluate(SETC, ["p-im3", False])
        pg.evaluate(SETC, ["p-pb", False])
        pg.wait_for_timeout(500)
        check("fascio spento: l'immagine torna identica", not differs(b0, shot(w3)))
        pg.evaluate(SETC, ["p-pb", True])
        pg.wait_for_timeout(500)
        b_on = shot(w3)

        # perdita e ripristino del contesto WebGL
        n_err = len(errors)
        if pg.evaluate(LOSE):
            pg.wait_for_timeout(500)
            cap = (pg.text_content("#cap3g") or "")
            check("contesto WebGL perso: il 3D passa al Canvas 2D", "perso" in cap.lower(), f"#cap3g = {cap.strip()[:80]!r}")
            check("con il contesto perso il grafico resta disegnato", ImageStat.Stat(shot(w3).convert("L")).stddev[0] > 3)
            lost_on = shot(w3)
            pg.evaluate(SETC, ["p-pb", False])
            pg.wait_for_timeout(500)
            check("ripiego Canvas 2D: anche il fascio di sezioni parallele viene disegnato", differs(lost_on, shot(w3)))
            pg.evaluate(SETC, ["p-pb", True])
            pg.wait_for_timeout(300)
            pg.evaluate("window.__lose.restoreContext()")
            pg.wait_for_timeout(1200)
            cap = (pg.text_content("#cap3g") or "").strip()
            nogl = pg.evaluate("document.getElementById('w3').classList.contains('nogl3d')")
            check("contesto WebGL ripristinato: il 3D torna accelerato", cap == "" and not nogl, f"#cap3g = {cap[:80]!r}, nogl3d={nogl}")
        else:
            print("INFO estensione WEBGL_lose_context non disponibile: prova saltata")
        pg.evaluate(SETC, ["p-pb", False])
        new = [e for e in errors[n_err:] if "CONTEXT_LOST" not in e.upper()]
        check("nessun errore dopo le interazioni", not errors[:n_err] and not new, " | ".join((errors[:n_err] + new)[:3]))
        br.close()
    srv.shutdown()

    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e 3D OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
