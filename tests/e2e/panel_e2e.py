#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/panel_e2e.py - e2e del pannello «Controlli Vista 3D» (quattro schede, range pdg, centro, quota, specchi della barra, qualità, sezioni Re f/Im f e fascio di sezioni parallele, T1.2) e dei gesti sul canvas 3D.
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


def count(img, pred):
    return sum(1 for p in img.getdata() if pred(p))


RED = lambda p: p[0] > 190 and p[1] < 90 and p[2] < 90      # rosso di Re f (#d62728)
GRN = lambda p: p[0] < 90 and p[1] > 130 and p[2] < 90      # verde di Im f (#2ca02c)
GRAY = lambda p: 105 <= p[0] <= 150 and max(p) - min(p) <= 10                  # grigio di Im f nel fascio con sezione ruotata (#808080)
BROWN = lambda p: 110 <= p[0] <= 170 and 45 <= p[1] <= 95 and p[2] <= 50   # marrone di Re f nel fascio con sezione ruotata (#8b4513); dalla 3.3 solo le linee in primo piano hanno il colore pieno, le altre sfumano (più chiare e trasparenti)


def open_page(br, url, errors, init_script=None, route_abort=None, viewport=None):
    pg = br.new_page(viewport=viewport or VIEWPORT)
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
        for n in ("2", "3", "4", "1"):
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

        # sezioni nel 3D (T1.2): Re f / Im f cumulabili, fascio di sezioni parallele, passo Δ
        def clean_shot():
            # il pannello è sopra il 3D: lo si chiude per misurare solo il grafico, poi lo si riapre
            pg.evaluate("document.getElementById('close-panel').click()")
            pg.wait_for_timeout(450)
            im = shot(w3)
            pg.evaluate("document.getElementById('toggle-panel').click()")
            pg.wait_for_timeout(300)
            return im

        pg.click('#p-seg button[data-pgb="3"]')
        titles = pg.evaluate("() => [...document.querySelectorAll('#p-seg button')].map(b => [b.textContent.trim(), b.title])")
        check("schede: etichette brevi con il nome esteso nel tooltip", titles == [["Vista", "Vista"], ["Sup.", "Superficie"], ["Sezioni", "Sezioni"], ["Render.", "Rendering"]], str(titles))
        check("scheda Sezioni: Re f acceso, Im f e fascio spenti di default; superficie e piano di quota accesi, depth test spento", pg.evaluate(CHK, "p-re3") and not pg.evaluate(CHK, "p-im3") and not pg.evaluate(CHK, "p-pb") and pg.evaluate(CHK, "p-sv") and pg.evaluate(CHK, "p-qp") and not pg.evaluate(CHK, "p-hid"))
        rl0 = shot(pg.locator("#rl"))
        base = clean_shot()
        r0, g0 = count(base, RED), count(base, GRN)
        # con f a coefficienti reali Im f è nulla sull'asse reale: la sua curva cade sotto la linea viola della sezione (la si verifica più sotto, con la sezione spostata)
        sc("p-re3", False)
        pg.wait_for_timeout(400)
        re_off = clean_shot()
        check("Re f(z) spento: sparisce il rosso della sezione", count(re_off, RED) < r0 - 100, f"rosso {r0} -> {count(re_off, RED)}")
        sc("p-re3", True)
        pg.wait_for_timeout(400)
        check("Re f(z) riacceso: la resa torna identica", not differs(base, clean_shot()))

        n = int(float(pg.evaluate(VAL, "p-pn")))
        rr = float(pg.evaluate(VAL, "r"))
        dl = pg.evaluate(TXT, "p-pd")
        dv = float(dl.split("=")[1].strip().replace(",", "."))
        check("Δ mostrato = R/(N+1), N = 15 di default", n == 15 and abs(dv - rr / (n + 1)) <= 0.005 * rr / (n + 1) + 1e-9, f"{dl}, R={rr}, N={n}")
        sc("p-pb", True)
        pg.wait_for_timeout(500)
        beam_re = clean_shot()
        check("fascio con sezione sull'asse reale: Re f rosso tratteggiato sui piani paralleli", differs(base, beam_re) and count(beam_re, RED) > r0 + 200, f"rosso {r0} -> {count(beam_re, RED)}")
        check("senza Im f il fascio non disegna verde", count(beam_re, GRN) <= g0 + 20, f"verde {g0} -> {count(beam_re, GRN)}")
        sc("p-im3", True)
        pg.wait_for_timeout(500)
        both = clean_shot()
        check("fascio con Re f e Im f: compare il verde dei piani paralleli all'asse immaginario", count(both, GRN) > g0 + 150 and count(both, RED) > count(beam_re, RED) * 0.75, f"verde {g0} -> {count(both, GRN)}")
        sc("p-re3", False)
        pg.wait_for_timeout(500)
        only_im = clean_shot()
        check("declutter: solo Im f, il rosso del fascio sparisce", count(only_im, RED) < count(both, RED) - 200 and count(only_im, GRN) > g0 + 100)
        sc("p-re3", True)
        rl_mid = shot(pg.locator("#rl"))
        check("la vista sezione 2D non cambia con i controlli 3D", not differs(rl0, rl_mid))
        sv("p-pn", 8, "change")
        pg.wait_for_timeout(500)
        n2 = clean_shot()
        dv2 = float(pg.evaluate(TXT, "p-pd").split("=")[1].strip().replace(",", "."))
        check("N = 8: meno piani e Δ = R/9", differs(both, n2) and count(n2, RED) < count(both, RED) and abs(dv2 - rr / 9) <= 0.005 * rr / 9 + 1e-9, f"Δ = {dv2}")
        check("lo slider N mostra il valore corrente", pg.evaluate(TXT, "p-pnv") == "8")
        sv("p-pn", 99, "change")
        check("N oltre 40 si riporta a 40", pg.evaluate(VAL, "p-pn") == "40")
        sv("p-pn", 1, "change")
        check("N sotto 5 si riporta a 5", pg.evaluate(VAL, "p-pn") == "5")
        sv("p-pn", 15, "change")
        sc("p-im3", False)

        # visibilità nel 3D: superficie |f| e piano di quota si spengono separatamente; «nascondi linee coperte» toglie i tratti dietro la superficie
        from PIL import ImageStat
        sc("p-pb", False)
        pg.wait_for_timeout(300)
        v0 = clean_shot()
        sc("p-sv", False)
        pg.wait_for_timeout(400)
        v_nosurf = clean_shot()
        check("«Superficie |f|» spenta: il 3D cambia e perde i colori della mesh", differs(v0, v_nosurf) and ImageStat.Stat(v_nosurf.convert("L")).stddev[0] < ImageStat.Stat(v0.convert("L")).stddev[0])
        sc("p-sv", True)
        pg.wait_for_timeout(400)
        check("superficie riaccesa: la resa torna identica", not differs(v0, clean_shot()))
        sc("p-qp", False)
        pg.wait_for_timeout(400)
        v_noqp = clean_shot()
        check("«Piano di quota |f|» spento: il 3D cambia (piano e curva di livello)", differs(v0, v_noqp))
        sc("p-qp", True)
        pg.wait_for_timeout(400)
        check("piano di quota riacceso: la resa torna identica", not differs(v0, clean_shot()))
        sc("p-re3", True)
        sc("p-im3", True)
        sc("p-pb", True)
        pg.wait_for_timeout(500)
        h0 = clean_shot()
        sc("p-hid", True)
        pg.wait_for_timeout(500)
        h1 = clean_shot()
        check("«Nascondi linee coperte»: il 3D cambia e rosso+verde non aumentano", differs(h0, h1) and count(h1, RED) + count(h1, GRN) <= count(h0, RED) + count(h0, GRN), f"{count(h0, RED) + count(h0, GRN)} -> {count(h1, RED) + count(h1, GRN)}")
        sc("p-sv", False)
        pg.wait_for_timeout(500)
        h_ns = clean_shot()
        # v3.3: le linee del fascio sfumano con la profondità (semitrasparenti), quindi i conteggi di pixel RED/GRN dipendono dallo sfondo: il confronto con h0 (superficie accesa) non vale più.
        # A superficie spenta il depth test non ha nulla da coprire: la resa deve essere identica a quella con il depth test spento.
        sc("p-hid", False)
        pg.wait_for_timeout(500)
        h_ns_off = clean_shot()
        check("con la superficie spenta il depth test non copre nulla (stessa resa con il depth test spento)", not differs(h_ns, h_ns_off))
        sc("p-sv", True)
        sc("p-hid", False)
        pg.wait_for_timeout(500)
        check("depth test spento: la resa torna identica", not differs(h0, clean_shot()))
        sc("p-pb", False)
        sc("p-im3", False)
        pg.wait_for_timeout(300)

        # sezione diversa dall'asse reale: solo i piani paralleli ad essa, Re f marrone e Im f grigio
        sc("p-pb", False)
        sv("sec-d", 0.4)
        pg.wait_for_timeout(700)
        rot_off = clean_shot()
        # Re f e Im f della sezione principale (Im f ≠ 0 fuori dall'asse reale): cumulabili e indipendenti
        ro, go = count(rot_off, RED), count(rot_off, GRN)
        sc("p-im3", True)
        pg.wait_for_timeout(400)
        im_on = clean_shot()
        check("Im f(z) sulla sezione: compare il verde e il rosso di Re f resta (cumulativo)", count(im_on, GRN) > go + 40 and count(im_on, RED) > 0.75 * ro, f"verde {go} -> {count(im_on, GRN)}, rosso {ro} -> {count(im_on, RED)}")
        sc("p-re3", False)
        pg.wait_for_timeout(400)
        re_off2 = clean_shot()
        check("Re f(z) spento con Im f acceso: sparisce il rosso, il verde resta", count(re_off2, RED) < count(im_on, RED) - 100 and count(re_off2, GRN) > go + 40, f"rosso {count(im_on, RED)} -> {count(re_off2, RED)}")
        sc("p-re3", True)
        sc("p-im3", False)
        pg.wait_for_timeout(400)
        check("Re/Im ripristinati sulla sezione: la resa torna identica", not differs(rot_off, clean_shot()))
        sc("p-pb", True)
        pg.wait_for_timeout(500)
        rot_on = clean_shot()
        check("sezione ruotata: il fascio è marrone (e non rosso)", count(rot_on, BROWN) > count(rot_off, BROWN) + 40 and count(rot_on, RED) <= count(rot_off, RED) + 60, f"marrone {count(rot_off, BROWN)} -> {count(rot_on, BROWN)}, rosso {count(rot_off, RED)} -> {count(rot_on, RED)}")
        sc("p-im3", True)
        pg.wait_for_timeout(500)
        rot_im = clean_shot()
        check("sezione ruotata con Im f: il fascio compare in grigio", differs(rot_on, rot_im) and count(rot_im, GRAY) > count(rot_on, GRAY) + 100, f"grigio {count(rot_on, GRAY)} -> {count(rot_im, GRAY)}")
        sc("p-im3", False)
        sc("p-pb", False)
        pg.evaluate("document.getElementById('sec-rs').click()")
        pg.wait_for_timeout(600)
        pg.click('#p-seg button[data-pgb="1"]')

        pg.click("#close-panel")
        pg.wait_for_timeout(300)
        check("✕ chiude il pannello", not pg.evaluate("document.getElementById('surf-panel').classList.contains('open')"))
        # schermo stretto (390 px): le quattro schede restano dentro il pannello (su due righe) e i controlli della scheda Sezioni sono raggiungibili
        mp = open_page(br, url, errors, viewport={"width": 390, "height": 844})
        mp.evaluate("document.getElementById('toggle-panel').click()")
        mp.wait_for_timeout(400)
        pb = mp.locator("#surf-panel").bounding_box()
        geo = mp.evaluate("() => [...document.querySelectorAll('#p-seg button')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width), Math.round(r.height)]; })")
        inside = len(geo) == 4 and all(l >= pb["x"] - 1 and r <= pb["x"] + pb["width"] + 1 and w > 30 and h > 20 for l, r, w, h in geo)
        check("390 px: le 4 schede stanno dentro il pannello", inside, f"pannello x={pb['x']:.0f} w={pb['width']:.0f}, schede {geo}")
        for n in ("2", "3", "4", "1"):
            mp.click(f'#p-seg button[data-pgb="{n}"]')
            vis = mp.evaluate("n => [...document.querySelectorAll('#surf-panel [data-pg]')].map(d => [d.dataset.pg, !d.hidden])", n)
            check(f"390 px, scheda {n}: solo questa visibile", all(v == (k == n) for k, v in vis), str(vis))
        mp.click('#p-seg button[data-pgb="3"]')
        for cid in ("p-re3", "p-im3", "p-pb", "p-pn"):
            bx = mp.locator("#" + cid).bounding_box()
            check(f"390 px, scheda Sezioni: #{cid} visibile e nel pannello", bx is not None and bx["x"] >= pb["x"] - 1 and bx["x"] + bx["width"] <= pb["x"] + pb["width"] + 1, str(bx))
        mp.close()
        check("nessun errore di pagina/console", not errors, " | ".join(errors[:3]))
        br.close()
    srv.shutdown()
    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e del pannello 3D OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
