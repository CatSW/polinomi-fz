#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# tests/e2e/editor_tools_e2e.py - e2e del ponte editor <-> strumenti sul piano: «Radice dal piano» (a editor chiuso e aperto), «Cancella radice»,
# «Sposta radice» (conferma e annulla), Undo dopo ciascuna, divieto di cancellare con bozza aperta, frecce tra le radici nel pannello.
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# Licensed under the MIT License. See LICENSE file in the project root for full license information.
# Uso: python tests/e2e/editor_tools_e2e.py [--entry PERCORSO_HTML]   (es. --entry tests/baseline/Esploratore_di_Polinomi-2.9.html per il confronto)
# Richiede: pip install playwright; playwright install chromium
# Ogni scenario parte da una pagina nuova e un suo errore non ferma gli altri. Nessuna coordinata assunta: la radice z=1 di f(z)=z^3-1 si trova
# esplorando l'asse reale in modalità «Cancella» (il messaggio cambia alla selezione).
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
IDS = ["toggle-plan", "plan-panel", "pl-pick", "pl-del", "pl-mv", "pickbar", "pickok", "pickx", "delbar", "delok", "delx", "delmsg",
       "movebar", "moveok", "movex", "plan", "toggle-coeffs", "coeffs-panel", "ed-mode", "ed-pick", "ed-ok", "ed-info", "close-coeffs", "fz", "fz-undo", "fz-redo"]


def check(name, ok, detail=""):
    results.append((name, bool(ok)))
    print(("OK   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    socketserver.ThreadingTCPServer.daemon_threads = True  # il browser apre connessioni parallele/inattive: un server a thread singolo si blocca
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


class Page:
    def __init__(self, br, url):
        self.errors = []
        self.pg = br.new_page(viewport={"width": 1280, "height": 800})
        self.pg.set_default_timeout(8000)
        self.pg.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)[:200]))
        self.pg.on("console", lambda m: self.errors.append("console.error: " + m.text[:200]) if m.type == "error" else None)
        self.pg.goto(url)
        self.pg.wait_for_function("document.querySelector('#gpuv') && document.querySelector('#gpuv').textContent.trim().length>0", timeout=20000)
        self.pg.wait_for_timeout(600)

    def err(self):
        return " | ".join(self.errors[:3])

    def wait(self, ms):
        self.pg.wait_for_timeout(ms)

    def fz(self):
        return self.pg.inner_text("#fz")

    def hidden(self, i):
        return self.pg.evaluate(f"document.getElementById('{i}').hidden")

    def disabled(self, i):
        return self.pg.evaluate(f"document.getElementById('{i}').disabled")

    def has_class(self, i, c):
        return self.pg.evaluate(f"document.getElementById('{i}').classList.contains('{c}')")

    def click(self, i):
        self.pg.click("#" + i, timeout=5000)

    def js_click(self, i):
        self.pg.evaluate(f"document.getElementById('{i}').click()")

    def open_plan(self):
        if not self.has_class("plan-panel", "open"):
            self.click("toggle-plan")
            self.wait(300)

    def plan_box(self):
        self.wait(900)   # lo scorrimento morbido verso il piano deve finire prima di leggere le coordinate
        return self.pg.locator("#plan").bounding_box()

    def click_plan(self, fx, fy):
        b = self.plan_box()
        self.pg.mouse.click(b["x"] + b["width"] * fx, b["y"] + b["height"] * fy)
        self.wait(400)

    def set_mode(self, mode):
        self.pg.evaluate(f"(()=>{{const m=document.getElementById('ed-mode');m.value='{mode}';m.dispatchEvent(new Event('change',{{bubbles:true}}))}})()")
        self.wait(300)

    def undo_if_visible(self):
        """Clic su Undo solo se visibile: restituisce True se l'ha premuto."""
        if self.hidden("fz-undo"):
            return False
        self.click("fz-undo")
        self.wait(600)
        return True

    def find_root_dx(self):
        """In modalità «Cancella» esplora l'asse reale: restituisce lo scarto x (dal bordo sinistro del piano) della radice z=1, o None. Lascia la modalità."""
        self.open_plan()
        self.click("pl-del")
        self.wait(300)
        b = self.plan_box()
        cx, cy = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
        x, found = cx + 25, None
        while x < b["x"] + b["width"] - 4:
            self.pg.mouse.click(x, cy)
            if "Confermi" in self.pg.inner_text("#delmsg"):
                found = x
                break
            x += 3
        return found, b


def sc_ids(p):
    missing = [i for i in IDS if not p.pg.evaluate(f"!!document.getElementById('{i}')")]
    check("id attesi presenti nel markup", not missing, ", ".join(missing))
    f0 = p.fz()
    check("f(z) di partenza = z³ − 1", "z3" in f0 or "z³" in f0, repr(f0))
    check("caricamento senza errori di pagina/console", not p.errors, p.err())


def sc_pick_closed(p):
    f0 = p.fz()
    p.open_plan()
    p.click("pl-pick")
    p.wait(300)
    check("«Radice dal piano»: barra di scelta visibile, conferma nascosta", (not p.hidden("pickbar")) and p.hidden("pickok"))
    p.click_plan(0.28, 0.72)
    check("clic sul piano: appare «Conferma»", not p.hidden("pickok"))
    p.click("pickok")
    p.wait(900)
    f1 = p.fz()
    check("scelta confermata: f(z) cambia, nessun pannello aperto, barra chiusa", f1 != f0 and (not p.has_class("coeffs-panel", "open")) and p.hidden("pickbar"), repr(f1[:50]))
    vis = not p.hidden("fz-undo")
    check("dopo la scelta Undo è visibile", vis, "errori pagina: " + (p.err() or "nessuno"))
    if vis:
        p.undo_if_visible()
        check("Undo ripristina f(z) dopo «Radice dal piano»", p.fz() == f0)


def sc_known_ticks(p):
    """Difetto noto della 2.9 (presente anche nella baseline): aggiungere dal piano la radice nel punto (0.72, 0.28) del piano fa lanciare a ticks()
    «RangeError: Invalid array length» (intervallo non finito?) durante il disegno della sezione; l'eccezione interrompe applyDraft prima di histPush
    e Undo non compare. Non conteggiato: XFAIL finché il difetto esiste, XPASS quando viene corretto (allora promuovere a verifica)."""
    p.open_plan()
    p.click("pl-pick")
    p.wait(300)
    p.click_plan(0.72, 0.28)
    p.click("pickok")
    p.wait(900)
    broken = bool(p.errors) or p.hidden("fz-undo")
    print(("XFAIL difetto noto 2.9 (ticks, sezione)" if broken else "XPASS difetto risolto: promuovere a verifica")
          + f"  [Undo nascosto={p.hidden('fz-undo')}; {p.err() or 'nessun errore'}]")


def sc_pick_open(p):
    f0 = p.fz()
    p.click("toggle-coeffs")
    p.wait(300)
    p.set_mode("root")
    ok_btn = p.pg.evaluate("(()=>{const b=document.getElementById('ed-pick');return !!b&&!b.hidden&&!b.disabled})()")
    check("in modalità radici il pulsante di scelta dal piano è attivo", ok_btn)
    p.js_click("ed-pick")
    p.wait(300)
    check("scelta dall'editor: pannello nascosto, barra di scelta visibile", (not p.has_class("coeffs-panel", "open")) and not p.hidden("pickbar"))
    p.click_plan(0.28, 0.72)
    p.click("pickok")
    p.wait(700)
    check("conferma della scelta: il pannello torna aperto e f(z) non è ancora cambiata", p.has_class("coeffs-panel", "open") and p.fz() == f0)
    p.click("ed-ok")
    p.wait(900)
    f2 = p.fz()
    check("«Conferma» dell'editor applica la radice aggiunta", f2 != f0 and not p.has_class("coeffs-panel", "open"), repr(f2[:50]))
    vis = not p.hidden("fz-undo")
    check("dopo la conferma Undo è visibile", vis, "errori pagina: " + (p.err() or "nessuno"))
    if vis:
        p.undo_if_visible()
        check("Undo ripristina f(z) dopo la radice aggiunta dall'editor", p.fz() == f0)


def sc_delete_blocked(p):
    p.click("toggle-coeffs")
    p.wait(300)
    p.open_plan()
    p.js_click("pl-del")
    p.wait(300)
    check("con la bozza aperta «Cancella radice» non si avvia", p.hidden("delbar"))
    p.js_click("close-coeffs")
    p.wait(300)
    check("bozza pulita: il pannello si chiude al primo clic", not p.has_class("coeffs-panel", "open"))


def sc_delete(p):
    f0 = p.fz()
    p.open_plan()
    p.click("pl-del")
    p.wait(300)
    check("«Cancella radice»: barra visibile, conferma disabilitata", (not p.hidden("delbar")) and p.disabled("delok"))
    p.pg.mouse.move(0, 0)
    p.js_click("delx")
    p.wait(300)
    x_first, b = p.find_root_dx()
    check("una radice sull'asse reale è selezionabile", x_first is not None, p.pg.inner_text("#delmsg"))
    if x_first is None:
        return
    check("selezionata: «Conferma» abilitata", not p.disabled("delok"))
    p.click("delok")
    p.wait(900)
    f3 = p.fz()
    check("cancellazione: f(z) cambia e la barra si chiude", f3 != f0 and p.hidden("delbar"), repr(f3[:50]))
    vis = not p.hidden("fz-undo")
    check("dopo la cancellazione Undo è visibile", vis, "errori pagina: " + (p.err() or "nessuno"))
    if vis:
        p.undo_if_visible()
        check("Undo ripristina f(z) dopo la cancellazione", p.fz() == f0)


def sc_move(p):
    f0 = p.fz()
    x_first, b0 = p.find_root_dx()
    check("(preparazione) radice individuata sul piano", x_first is not None)
    if x_first is None:
        return
    root_dx = x_first + 18.5 - b0["x"]
    p.js_click("delx")
    p.wait(300)

    def drag(dx, dy):
        bb = p.plan_box()
        px, py = bb["x"] + root_dx, bb["y"] + bb["height"] / 2
        p.pg.mouse.move(px, py)
        p.pg.mouse.down()
        p.pg.mouse.move(px + dx, py + dy, steps=10)
        p.wait(500)
        p.pg.mouse.up()
        p.wait(400)

    p.open_plan()
    p.click("pl-mv")
    p.wait(300)
    check("«Sposta radice»: barra visibile", not p.hidden("movebar"))
    drag(40, 35)
    check("dopo il trascinamento compare «Conferma»", not p.hidden("moveok"))
    p.click("moveok")
    p.wait(900)
    f4 = p.fz()
    vis = not p.hidden("fz-undo")
    check("conferma dello spostamento: f(z) cambia, barra chiusa, Undo visibile", f4 != f0 and p.hidden("movebar") and vis, repr(f4[:50]) + " | errori pagina: " + (p.err() or "nessuno"))
    if vis:
        p.undo_if_visible()
        check("Undo ripristina f(z) dopo lo spostamento", p.fz() == f0)
    p.open_plan()
    p.click("pl-mv")
    p.wait(300)
    drag(-40, -35)
    p.click("movex")
    p.wait(600)
    check("«Annulla» dello spostamento ripristina f(z) e chiude la barra", p.fz() == f0 and p.hidden("movebar"))


def sc_arrows(p):
    f0 = p.fz()
    p.click("toggle-coeffs")
    p.wait(300)
    p.set_mode("root")
    i0 = p.pg.inner_text("#ed-info")
    p.pg.keyboard.press("ArrowRight")
    p.wait(200)
    i1 = p.pg.inner_text("#ed-info")
    p.pg.keyboard.press("ArrowLeft")
    p.wait(200)
    i2 = p.pg.inner_text("#ed-info")
    check("freccia destra passa alla radice successiva", i1 != i0 and "Pagina 2/" in i1, f"{i0!r} -> {i1!r}")
    check("freccia sinistra torna alla precedente", i2 == i0, repr(i2))
    p.js_click("close-coeffs")
    p.wait(300)
    check("pannello chiuso senza modifiche", not p.has_class("coeffs-panel", "open") and p.fz() == f0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entry", default="Esploratore_di_Polinomi.html")
    args = ap.parse_args()
    srv = serve()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{args.entry}"
    print(f"INFO pagina: {args.entry}")
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for name, fn in [("markup", sc_ids), ("radice dal piano (editor chiuso)", sc_pick_closed), ("radice dal piano (editor aperto)", sc_pick_open),
                         ("cancella con bozza aperta", sc_delete_blocked), ("cancella radice", sc_delete), ("sposta radice", sc_move), ("frecce nel pannello", sc_arrows)]:
            p = None
            try:
                p = Page(br, url)
                fn(p)
                check(f"{name}: nessun errore di pagina/console", not p.errors, p.err())
            except Exception as e:
                check(f"{name}: scenario interrotto", False, f"{type(e).__name__}: {str(e).splitlines()[0][:160]}" + (f" | errori pagina: {p.err()}" if p and p.errors else ""))
            finally:
                if p:
                    p.pg.close()
        p = None
        try:
            p = Page(br, url)
            sc_known_ticks(p)
        except Exception as e:
            print(f"INFO difetto noto: scenario non eseguibile ({type(e).__name__}: {str(e).splitlines()[0][:120]})")
        finally:
            if p:
                p.pg.close()
        br.close()
    srv.shutdown()
    fails = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(fails)}/{len(results)} verifiche e2e editor-strumenti OK")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
