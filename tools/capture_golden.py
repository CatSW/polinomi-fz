#!/usr/bin/env python3
# Copyright (c) 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# License: MIT
# Version 1.3 - 2026-12-08
"""Cattura e verifica dei golden dell'Esploratore di polinomi (S0 della 3.0).

  capture_golden.py                       cattura dalla baseline 2.9 -> tests/golden/golden-2.9.json
  capture_golden.py --app URL --golden F  cattura dall'app indicata (es. http://127.0.0.1:8000/Esploratore_di_Polinomi.html) -> F
  capture_golden.py --check [--app FILE|URL]  confronta l'app (default: Esploratore_di_Polinomi.html) col golden;
                                          con URL http(s) (es. python -m http.server) prova la versione modulare
  capture_golden.py --repeat              cattura due volte e misura la ripetibilita' (nessuna scrittura)

Sezioni: pure (funzioni pure, solo app con i globali del monolite), json (export/import/link #v=),
layout (misure a 1400x900 e 390x844 touch), fingerprints (impronte dei tre canvas, legate al browser),
console (errori e avvisi).
T5.2b: con l'app modulare, link_load_export si confronta con la grafica attesa dal link (nella baseline 2.9 il link caricato all'avvio ignora «graphics»: difetto corretto), non con la baseline. Requisiti: pip install playwright pillow; playwright install chromium.
"""
import argparse, base64, copy, io, json, os, platform, re, sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", newline="\n")
    except Exception:
        pass
os.environ.setdefault("PYTHONUTF8", "1")
os.environ.setdefault("PYTHONIOENCODING", "utf-8")

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BASELINE = ROOT / "tests" / "baseline" / "Esploratore_di_Polinomi-2.9.html"
GOLDEN = ROOT / "tests" / "golden" / "golden-2.9.json"
APP = ROOT / "Esploratore_di_Polinomi.html"
TOLLM = Path.home() / "Downloads" / "ToLlm.txt"

CHROME_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
               "--ignore-gpu-blocklist", "--force-device-scale-factor=1"]
FP_GRID = 16                       # impronta: griglia 16x16 di luminanza + media RGB
TOL = {"pure_rel": 1e-9, "fp_cell": 6, "fp_mean": 1.5, "fp_rgb": 3}

# ---------------------------------------------------------------- vettori per le funzioni pure
def P(*cs):
    """coefficienti c0..c8 come coppie (re, im); cs in ordine c0, c1, ..."""
    cs = [c if isinstance(c, (tuple, list)) else (c, 0) for c in cs]
    return [list(map(float, c)) for c in cs] + [[0.0, 0.0]] * (9 - len(cs))

POLYS = {
    "z4-1": P(-1, 0, 0, 0, 1),
    "z3-z": P(0, -1, 0, 1),
    "(z-1)^2(z+1)": P(1, -1, -1, 1),
    "prova-z6": P((-1.12, -4.27), (4.22, -5.44), (0.28, -5.2), (8.5, -2.61), (-1.75, 8.96), (-3.86, -1.6), 1),
    "-0.02z2+z": P(0, 1, -0.02),
    "costante-1+i": P((1, 1)),
    "z8-complesso": P((0, -1.73), 0, 0, 0, 0, 0, 0, (0.5, 3.4), 1),
    "scale-estreme": P(3, 1e8, 1e-5),
    "immaginari": P((0, 2), (0, -1), (0, 1)),
    "z8-1": P(-1, 0, 0, 0, 0, 0, 0, 0, 1),
}
PARSE = ["z^4 - 1", "f(z) = z^2 - 1", "2z^3-1", "(z-1)(z+1)", "z8 + (0.5 + 3.4i)·z7 − 1.73i", "z²+1",
         "z^2.5", "z^-1", "z^9", "1/z", "", "   ", "1e999*z", "(1+i)z + 2", "3", "i", "z*z*z", "−z³ + 2z − 1",
         "z^2 + ", "z^(", "2zz", "0", "z^1e1"]
FMT = [0, 1, -2.5, 1 / 3, 1e-5, 12345678, 1e-300, 123456.789, 0.00012345, 1e7]

PURE_JS = r"""(a) => {
 const enc=x=>typeof x==='number'&&!isFinite(x)?String(x):Array.isArray(x)?x.map(enc):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,enc(v)])):x;
 const T=f=>{try{return f()}catch(e){return{error:String(e.message),pos:e.pos==null?null:e.pos}}};
 const o={polys:{},parse:{},fmt:{}},sK=K.slice(),sJ=KJ.slice();
 try{
  for(const [name,p] of Object.entries(a.polys)){
   const Kr=p.map(c=>c[0]),Ki=p.map(c=>c[1]);K=Kr.slice();KJ=Ki.slice();
   const r={};r.effDeg=T(()=>effDeg(Kr,Ki));r.coList=T(()=>coList(Kr,Ki));
   const n=r.effDeg;r.roots=T(()=>rtsC(coList(Kr,Ki)));
   r.groups=T(()=>n<1?[]:groupRoots(rtsC(coList(Kr,Ki)),Kr,Ki));
   r.flat=T(()=>flatten(r.groups));
   r.polyText=T(()=>polyText(Kr,Ki));r.normHTML=T(()=>normHTML());
   const lead=[Kr[n],Ki[n]];
   r.factH=T(()=>factStr(lead,r.groups,true));r.factT=T(()=>factStr(lead,r.groups,false));
   r.expand=T(()=>n<1?null:expandPages(r.groups,lead));
   r.F=T(()=>[[0,0],[.5,-.3],[1.2,2]].map(([x,y])=>F(x,y)));
   r.roundTrip=T(()=>{const [a1,b1]=parsePoly(polyText(Kr,Ki));return{K:a1,KJ:b1}});
   o.polys[name]=r}
 }finally{K=sK;KJ=sJ}
 for(const s of a.parse)o.parse[s]=T(()=>{const [a1,b1]=parsePoly(s);return{K:a1,KJ:b1}});
 for(const v of a.fmt)o.fmt[String(v)]={d3:T(()=>fmtCoef(v,3)),d6:T(()=>fmtCoef(v)),fnum:T(()=>fnum(v))};
 return enc(o)}"""

# ---------------------------------------------------------------- pilotaggio dell'app
class Sess:
    """Una pagina dell'app con raccolta degli errori di console."""
    def __init__(self, browser, url, viewport=(1400, 900), touch=False, wait=1.2):
        self.ctx = browser.new_context(viewport={"width": viewport[0], "height": viewport[1]},
                                       device_scale_factor=1, has_touch=touch, is_mobile=touch,
                                       permissions=["clipboard-read", "clipboard-write"])
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on("console", lambda m: self.errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.page.goto(url)
        self.page.wait_for_timeout(int(wait * 1000))

    def js(self, code, arg=None):
        return self.page.evaluate(code, arg) if arg is not None else self.page.evaluate(code)

    def click(self, sel):
        self.js("s=>document.querySelector(s).click()", sel)
        self.page.wait_for_timeout(250)

    def editor_open(self):
        return self.js("()=>document.getElementById('coeffs-panel').classList.contains('open')")

    def open_editor(self):
        if not self.editor_open():
            # #fzo o #toggle-coeffs aprono lo stesso pannello coeffs
            try:
                self.click("#fzo")
            except Exception:
                self.click("#toggle-coeffs")
            self.page.wait_for_timeout(400)
        # attende che i controlli dell'editor siano nel DOM (evita null su #ed-exp)
        self.page.wait_for_function("()=>document.getElementById('ed-exp')!==null", timeout=3000)

    def clip(self):
        try:
            return self.js("()=>navigator.clipboard.readText()")
        except Exception:
            return self.js("()=>document.getElementById('ed-txt').value")

    def export_json(self):
        self.open_editor()
        self.click("#ed-exp")
        self.page.wait_for_timeout(250)
        return self.clip()

    def import_json(self, text):
        """Incolla in modalita' Testo, interpreta, conferma. Ritorna (messaggio, confermato)."""
        self.open_editor()
        self.js("()=>{const e=document.getElementById('ed-mode');e.value='text';e.dispatchEvent(new Event('change',{bubbles:true}))}")
        self.page.wait_for_timeout(200)
        self.page.fill("#ed-txt", text)
        self.click("#ed-parse")
        msg = self.js("()=>document.getElementById('ed-msg').textContent")
        self.click("#ed-ok")
        self.page.wait_for_timeout(500)
        return msg, not self.editor_open()

    def share_link(self):
        self.click("#shr")
        self.page.wait_for_timeout(250)
        return self.clip()

    def close(self):
        self.ctx.close()


def norm_json(txt):
    """JSON parsato con `version` neutralizzata (cambia con APPV)."""
    try:
        o = json.loads(txt)
    except Exception:
        return {"_unparsable": txt}
    if isinstance(o, dict) and "version" in o:
        o["version"] = "<APPV>"
    return o


def expected_link_load(gj):
    """T5.2b: la baseline 2.9 ignora «graphics» nel link caricato all'avvio (gestori registrati dopo loadHash), quindi il golden ha la grafica predefinita.
    Atteso dall'app corretta: la grafica dello stato che ha generato il link (import_h1), misurata sulla stessa baseline."""
    exp = copy.deepcopy(gj["link_load_export"])
    g = ((gj.get("import_h1") or {}).get("export") or {}).get("view", {}).get("graphics")
    if g is not None and isinstance(exp, dict) and isinstance(exp.get("view"), dict):
        exp["view"]["graphics"] = g
    return exp


def key_diff(a, b, p=""):
    if isinstance(a, dict) and isinstance(b, dict):
        return [x for k in sorted(set(a) | set(b)) for x in key_diff(a.get(k), b.get(k), f"{p}/{k}")]
    return [] if a == b else [f"{p}: atteso {json.dumps(a)[:80]} / ottenuto {json.dumps(b)[:80]}"]


def unhash(url):
    tok = url.split("#v=")[1]
    tok += "=" * (-len(tok) % 4)
    return json.loads(base64.urlsafe_b64decode(tok).decode("utf-8"))


TIME_KEYS = ("autoRotate", "animate")   # animazioni: la vista cambierebbe nel tempo, non sono deterministiche


def mutate_view(view):
    """Porta ogni parametro della vista lontano dal predefinito (numeri x1.25+0.1, booleani invertiti, ricorsivo)."""
    out = {}
    for k, v in view.items():
        if k in TIME_KEYS:
            out[k] = v
        elif isinstance(v, bool):
            out[k] = not v
        elif isinstance(v, (int, float)):
            out[k] = round(v * 1.25 + 0.1, 4) if v else 0.5
        elif isinstance(v, dict):
            out[k] = mutate_view(v)
        else:
            out[k] = v
    return out


# ---------------------------------------------------------------- sezioni
def sec_pure(browser, url, results):
    s = Sess(browser, url)
    legacy = s.js("()=>typeof parsePoly==='function'&&typeof rtsC==='function'")
    out = None
    if legacy:
        out = s.js(PURE_JS, {"polys": POLYS, "parse": PARSE, "fmt": FMT})
    results.extend(s.errors)
    s.close()
    return out


def sec_json(browser, url, results):
    out = {}
    s = Sess(browser, url)
    j0 = s.export_json()
    out["export_default"] = norm_json(j0)
    base = json.loads(j0)
    h1 = {"app": "polinomi-fz", "version": "2.0", "f": {"formula": "z^3 - (1.5 + 0.5i)z + 2"},
          "view": mutate_view(base.get("view", {}))}
    s.close()
    # import di un JSON con vista non predefinita -> export -> reimport -> export (idempotenza)
    s = Sess(browser, url)
    msg, ok = s.import_json(json.dumps(h1))
    j1 = s.export_json()
    link = s.share_link()
    s.close()
    out["import_h1"] = {"msg": msg, "confirmed": ok, "export": norm_json(j1)}
    s = Sess(browser, url)
    s.import_json(j1)
    j2 = s.export_json()
    s.close()
    out["roundtrip_idempotent"] = norm_json(j1) == norm_json(j2)
    out["roundtrip_export"] = norm_json(j2)
    # link #v=
    out["link_prefix"] = link.split("#v=")[0]
    out["link_payload"] = norm_json(json.dumps(unhash(link)))
    s = Sess(browser, url + "#v=" + link.split("#v=")[1])
    out["link_load_msg"] = s.js("()=>{const m=document.getElementById('lkmsg');return m.hidden?'':m.textContent}")
    out["link_load_export"] = norm_json(s.export_json())
    results.extend(s.errors)
    s.close()
    for bad in ("@@@", "AAAA", "e30"):
        s = Sess(browser, url + "#v=" + bad)
        out["link_bad_" + bad] = s.js("()=>{const m=document.getElementById('lkmsg');return m.hidden?'':m.textContent}")
        results.extend(s.errors)
        s.close()
    # compatibilita' 2.x e casi limite
    cases = {
        "v1.3-formula": {"app": "polinomi-fz", "version": "1.3", "f": {"formula": "z^2 - 1"}},
        "senza-versione": {"app": "polinomi-fz", "f": {"coeffs": [[-1, 0], [0, 0], [1, 0]]}},
        "solo-vista": {"app": "polinomi-fz", "version": "2.5", "view": h1["view"]},
        "app-errata": {"app": "altro", "version": "2.0", "f": {"formula": "z"}},
        "10-coeff": {"app": "polinomi-fz", "version": "2.0", "f": {"coeffs": [[0, 0]] * 10}},
        "senza-f-view": {"app": "polinomi-fz", "version": "2.0"},
        "funzione-nulla": {"app": "polinomi-fz", "version": "2.0", "f": {"coeffs": [[0, 0]]}},
        "radici": {"app": "polinomi-fz", "version": "2.7", "f": {"coeffs": [[-1, 0], [0, 0], [1, 0]],
                   "ap": [1, 0], "roots": [{"a": [1, 0], "m": 1}, {"a": [-1, 0], "m": 1}]}},
        "vers-maggiore-successiva": {"app": "polinomi-fz", "version": "9.0", "f": {"formula": "z"}},
    }
    comp = {}
    for name, o in cases.items():
        s = Sess(browser, url)
        msg, ok = s.import_json(json.dumps(o))
        comp[name] = {"msg": msg, "confirmed": ok, "export": norm_json(s.export_json()) if ok else None}
        results.extend(s.errors)
        s.close()
    s = Sess(browser, url)
    msg, ok = s.import_json("{non json")
    comp["json-invalido"] = {"msg": msg, "confirmed": ok}
    s.close()
    out["compat"] = comp
    return out


MEASURE_JS = r"""()=>{const r=id=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();
 return{w:Math.round(b.width),h:Math.round(b.height),cw:e.width,ch:e.height}};
 const ids=['w3','wp','wr','surfBG','surfGL','surf','planGL','plan','rl'];const o={};ids.forEach(i=>o[i]=r(i));
 o.mobile=matchMedia('(hover:none) and (pointer:coarse)').matches;o.scrollW=document.documentElement.scrollWidth;
 o.innerW=innerWidth;o.innerH=innerHeight;o.guide=document.getElementById('rdm').textContent;
 o.shareVisible=!!document.getElementById('shr').offsetParent;return o}"""


def sec_layout(browser, url, results):
    out = {}
    for name, vp, touch in (("desktop-1400x900", (1400, 900), False), ("touch-390x844", (390, 844), True)):
        s = Sess(browser, url, vp, touch, wait=1.8)
        out[name] = s.js(MEASURE_JS)
        results.extend(s.errors)
        s.close()
    return out


def fingerprint(png):
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGB")
    g = im.convert("L").resize((FP_GRID, FP_GRID), Image.BOX)
    rgb = im.resize((1, 1), Image.BOX).getpixel((0, 0))
    return {"size": list(im.size), "lum": list(g.tobytes()), "rgb": list(rgb)}


def sec_fingerprints(browser, url, results):
    out = {}
    s0 = Sess(browser, url)
    n = s0.js("()=>{document.getElementById('fzo').click();return document.querySelectorAll('#ed-ex button').length}")
    s0.close()
    for i in range(n):
        s = Sess(browser, url, wait=1.0)
        s.open_editor()
        s.js("i=>document.querySelectorAll('#ed-ex button')[i].click()", i)
        s.click("#ed-ok")
        s.page.wait_for_timeout(1500)
        out[f"esempio{i + 1}"] = {fid: fingerprint(s.page.locator("#" + fid).screenshot()) for fid in ("w3", "wp", "wr")}
        results.extend(s.errors)
        s.close()
    return out


def capture(app_path, only=None):
    url = str(app_path) if str(app_path).startswith(("http://", "https://")) else Path(app_path).resolve().as_uri()
    errors = []
    with sync_playwright() as p:
        br = p.chromium.launch(args=CHROME_ARGS)
        ver = br.version
        g = {"meta": {"app": Path(str(app_path)).name, "browser": ver, "platform": platform.system(),
                      "script": "capture_golden.py 1.0", "tolerance": TOL}}
        for name, fn in (("pure", sec_pure), ("json", sec_json), ("layout", sec_layout),
                         ("fingerprints", sec_fingerprints)):
            if only and name not in only:
                continue
            g[name] = fn(br, url, errors)
        br.close()
    g["console"] = sorted(set(errors))
    return g

# ---------------------------------------------------------------- confronto
def close(a, b, rel):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return abs(a - b) <= rel * max(1.0, abs(a), abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(close(x, y, rel) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(close(a[k], b[k], rel) for k in a)
    return a == b


def sort_roots(r):
    return sorted(r, key=lambda c: (round(c[0], 6), round(c[1], 6))) if isinstance(r, list) else r


def diff_pure(a, b, rel):
    bad = []
    for name, ra in a["polys"].items():
        rb = b["polys"][name]
        for k, v in ra.items():
            w = rb.get(k)
            ok = close(sort_roots(v), sort_roots(w), 1e-6) if k in ("roots", "flat") else close(v, w, rel)
            if k == "groups" and not ok:      # i gruppi si confrontano ordinati per radice
                ok = close(sorted(v, key=lambda q: (round(q["a"][0], 6), round(q["a"][1], 6))) if isinstance(v, list) else v,
                           sorted(w, key=lambda q: (round(q["a"][0], 6), round(q["a"][1], 6))) if isinstance(w, list) else w, 1e-6)
            if not ok:
                bad.append(f"pure/{name}/{k}")
    for sec in ("parse", "fmt"):
        for k, v in a[sec].items():
            if not close(v, b[sec].get(k), rel):
                bad.append(f"pure/{sec}/{k!r}")
    return bad


def nmsg(m):
    """Neutralizza nei messaggi il numero di versione massima (dipende da APPV)."""
    return re.sub(r"massima \d+\.x", "massima <M>.x", m or "")


def diff_json(a, b):
    bad = []
    for k, v in a.items():
        if k == "compat":
            for name, cv in v.items():
                cb = b[k].get(name, {})
                for f in ("confirmed", "export"):
                    if cv.get(f) != cb.get(f):
                        bad.append(f"json/compat/{name}/{f}")
                if nmsg(cv.get("msg")) != nmsg(cb.get("msg")):
                    bad.append(f"json/compat/{name}/msg")
        elif isinstance(v, str):
            if nmsg(v) != nmsg(b.get(k)):
                bad.append(f"json/{k}")
        elif v != b.get(k):
            bad.append(f"json/{k}")
    return bad


def diff_fp(a, b):
    bad, worst = [], 0
    for ex, views in a.items():
        for vid, fa in views.items():
            fb = b.get(ex, {}).get(vid)
            if not fb or fa["size"] != fb["size"]:
                bad.append(f"fp/{ex}/{vid}/size")
                continue
            dc = max(abs(x - y) for x, y in zip(fa["lum"], fb["lum"]))
            dm = abs(sum(fa["lum"]) - sum(fb["lum"])) / len(fa["lum"])
            dr = max(abs(x - y) for x, y in zip(fa["rgb"], fb["rgb"]))
            worst = max(worst, dc)
            if dc > TOL["fp_cell"] or dm > TOL["fp_mean"] or dr > TOL["fp_rgb"]:
                bad.append(f"fp/{ex}/{vid} (cella {dc}, media {dm:.2f}, rgb {dr})")
    return bad, worst


def report(lines):
    text = "\n".join(lines) + "\n"
    print(text)
    try:
        TOLLM.parent.mkdir(parents=True, exist_ok=True)
        TOLLM.write_text(text, encoding="utf-8", newline="\n")
    except Exception as e:
        print("ToLlm.txt non scritto:", e)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--repeat", action="store_true")
    ap.add_argument("--app", default=None)
    ap.add_argument("--golden", default=str(GOLDEN))
    a = ap.parse_args()
    L = []
    if a.repeat:
        g1, g2 = capture(BASELINE), capture(BASELINE)
        bad = diff_pure(g1["pure"], g2["pure"], 0.0) + diff_json(g1["json"], g2["json"])
        bad += ["layout"] if g1["layout"] != g2["layout"] else []
        fb, worst = diff_fp(g1["fingerprints"], g2["fingerprints"])
        L += ["RIPETIBILITA' baseline 2.9 (due catture)", f"browser: {g1['meta']['browser']}",
              f"differenze: {bad + fb or 'nessuna'}", f"scarto massimo impronte: {worst}",
              f"console: {g1['console'] or 'pulita'}", "OK" if not (bad or fb or g1["console"]) else "NON RIPETIBILE"]
        report(L)
        return 0 if len(L) and L[-1] == "OK" else 1
    if not a.check:
        # T1.1: con --app il golden si cattura dall'app indicata (URL http per la versione modulare); senza --app, dalla baseline 2.9
        src = BASELINE if not a.app else (a.app if a.app.startswith(("http://", "https://")) else Path(a.app))
        g = capture(src)
        Path(a.golden).parent.mkdir(parents=True, exist_ok=True)
        Path(a.golden).write_text(json.dumps(g, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        L += [f"golden scritto: {a.golden}", f"browser: {g['meta']['browser']}", f"console: {g['console'] or 'pulita'}"]
        report(L)
        return 0
    is_url = bool(a.app) and a.app.startswith(("http://", "https://"))
    app = a.app if is_url else (Path(a.app) if a.app else APP)
    app_name = Path(a.app).name if is_url else app.name
    gold = json.loads(Path(a.golden).read_text(encoding="utf-8"))
    cur = capture(app)
    bad = []
    if is_url:      # da http il link condiviso usa l'origine corrente invece di SHARE_BASE: non confrontabile
        cur["json"]["link_prefix"] = gold["json"]["link_prefix"]
        L.append("json/link_prefix: neutralizzato (app servita via http)")
    if app_name != BASELINE.name:
        gold["json"]["link_load_export"] = expected_link_load(gold["json"])
        L.append("json/link_load_export: atteso = grafica dello stato che ha generato il link (T5.2b), ricavato dal golden")
    if cur["pure"] is None:
        L.append("pure: SALTATA (app senza i globali del monolite: la copre tests/unit)")
    else:
        bad += diff_pure(gold["pure"], cur["pure"], TOL["pure_rel"])
    bad += diff_json(gold["json"], cur["json"])
    if "json/link_load_export" in bad:
        bad += ["   dettaglio link_load_export " + d for d in key_diff(gold["json"]["link_load_export"], cur["json"]["link_load_export"])]
    ref_layout, ref_fp, ref_console = gold["layout"], gold["fingerprints"], set(gold["console"])
    if gold["meta"]["browser"] != cur["meta"]["browser"] or gold["meta"]["platform"] != cur["meta"]["platform"]:
        L.append(f"layout, impronte, console: browser diverso dal golden ({gold['meta']['browser']} / {cur['meta']['browser']}): riferimento ricatturato dalla baseline 2.9")
        rb = capture(BASELINE)
        ref_layout, ref_fp, ref_console = rb["layout"], rb["fingerprints"], set(rb["console"])
    for k, v in ref_layout.items():
        v = {x: y for x, y in v.items() if x != "guide"}          # la didascalia «Guida - Ver. X» cambia con APPV
        cv = {x: y for x, y in cur["layout"][k].items() if x != "guide"}
        if v != cv:
            bad.append(f"layout/{k}: {json.dumps(v)} != {json.dumps(cv)}")
    fb, worst = diff_fp(ref_fp, cur["fingerprints"])
    bad += fb
    nc = lambda e: re.sub(r"0x[0-9a-fA-F]+", "0x?", e)          # gli indirizzi del contesto GL cambiano a ogni esecuzione
    known = {nc(e) for e in ref_console}
    bad += ["console: " + e for e in cur["console"] if nc(e) not in known]
    L += [f"CHECK {app_name} contro {Path(a.golden).name}", f"scarto massimo impronte: {worst}",
          f"differenze: {len(bad)}"] + bad + ["OK" if not bad else "FALLITO"]
    report(L)
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())

