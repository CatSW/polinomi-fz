#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
# persist_e2e.py 1.2.0 — parità della persistenza (T4.3, T4.5) tra app modulare e baseline 2.9.
# T5.1f: APPV = 3.0. Il numero di versione è neutralizzato nei confronti (messaggi, link, export); i casi «versione-*» confrontano l'app modulare con la baseline su un file equivalente (BASE_VERSION).
# Per ogni link #v=: messaggio di caricamento (lkmsg), link «Condividi» a pannello chiuso ed export JSON
# a pannello aperto devono essere identici tra baseline e app modulare. Nessun valore assunto a priori.
# T4.5: i casi «ord-*» sono sensibili all'ORDINE di applicazione delle fette di vista (Newton/R/quota/piano/sezione): se le fasi si scambiano, l'export differisce.
import base64, http.server, json, re, socketserver, sys, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = 'tests/baseline/Esploratore_di_Polinomi-2.9.html'
APP = 'Esploratore_di_Polinomi.html'
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

def b64u(o):
    s = o if isinstance(o, str) else json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    return base64.urlsafe_b64encode(s.encode('utf-8')).decode().rstrip('=')

Z2M1 = {'coeffs': [[-1, 0], [0, 0], [1, 0]], 'roots': [{'a': [1, 0], 'm': 1}, {'a': [-1, 0], 'm': 1}], 'ap': [1, 0]}
VIEW = {'R': 2.5, 'level': 1.1, 'height': 1.3, 'offset': 0.1, 'domain': 'cartesian', 'bands': False, 'logHeight': False,
        'camera': {'yaw': -0.4, 'pitch': 0.6, 'zoom': 1.5}, 'center3D': {'re': 0.2, 'im': -0.1},
        'plan': {'cx': 0.3, 'cy': 0.2, 'scale': 2.2}, 'probe': [0.4, 0.7],
        'graphics': {'smooth': True, 'upperLight': True, 'intensity': {'spotUpper': 50}, 'material': 'gloss'},
        'section': {'mode': 'A', 'offset': 0.2, 'angleDeg': 30, 'showRe': True, 'showIm': False},
        'sectionView': {'mode': 'range', 'center': 0.1, 'halfWidth': 2}}
CASES = {
    'completo-2.9': {'app': 'polinomi-fz', 'version': '2.9', 'f': Z2M1, 'view': VIEW},
    'solo-f': {'app': 'polinomi-fz', 'version': '2.9', 'f': {'coeffs': [[1, 0], [0, 0], [0, 0], [1, 0]]}},
    'solo-vista': {'app': 'polinomi-fz', 'version': '2.9', 'view': VIEW},
    'senza-version': {'f': {'coeffs': [[-1, 0], [0, 0], [1, 0]]}},
    'versione-2.99': {'version': '2.99', 'f': {'coeffs': [[-1, 0], [0, 0], [1, 0]]}},        # con APPV 3.0 è una 2.x qualunque: nessuna nota
    'file-2.3': {'version': '2.3', 'f': {'coeffs': [[-1, 0], [0, 0], [1, 0]]}, 'view': {'graphics': {'superSaiyan': True}, 'R': 3}},
    'radici-incoerenti': {'version': '2.9', 'f': {**Z2M1, 'ap': [2, 0]}},
    'funzione-nulla': {'version': '2.9', 'f': {'coeffs': [[0, 0]]}},
    'versione-3.0': {'version': '3.0', 'f': {'coeffs': [[1, 0]]}},
    'versione-3.1': {'version': '3.1', 'f': {'coeffs': [[1, 0]]}},
    'versione-4.0': {'version': '4.0', 'f': {'coeffs': [[1, 0]]}},
    'app-errata': {'app': 'altro', 'f': {'coeffs': [[1, 0]]}},
    'senza-sezioni': {'version': '2.9'},
    'ord-newton-R-piano': {'app': 'polinomi-fz', 'version': '2.9', 'f': {'coeffs': [[-1, 0], [0, 0], [0, 0], [1, 0]]},
                           'view': {'R': 5, 'newton': {'on': True, 'iterations': 40}, 'plan': {'cx': 0.5, 'cy': -0.3, 'scale': 3}, 'probe': [0.6, 0.2],
                                    'sectionView': {'mode': 'range', 'center': 0.2, 'halfWidth': 1.5}}},
    'ord-quota-oltre-R': {'app': 'polinomi-fz', 'version': '2.9', 'f': Z2M1, 'view': {'R': 0.5, 'level': 3.0, 'offset': -0.2, 'height': 0.8}},
    'ord-polare-meta-centro': {'app': 'polinomi-fz', 'version': '2.9', 'f': Z2M1, 'view': {'R': 100, 'domain': 'polar', 'halfPlane': True, 'center3D': {'re': 0.5, 'im': 0.3}, 'camera': {'yaw': 1, 'pitch': 0.3, 'zoom': 2}}},
    'ord-sezione-radici': {'app': 'polinomi-fz', 'version': '2.9', 'f': Z2M1, 'view': {'R': 3, 'sectionVisible': True, 'section': {'mode': 'A', 'offset': 0.4, 'angleDeg': 15, 'points': [{'root': 0, 're': -1, 'im': 0}, {'root': 1, 're': 1, 'im': 0}]}, 'sectionView': {'mode': 'roots'}, 'plan': {'cx': 0, 'cy': 0, 'scale': 2}}},
    'ord-f-nuova-senza-vista': {'app': 'polinomi-fz', 'version': '2.9', 'f': {'coeffs': [[1, 0], [0, 0], [0, 0], [0, 0], [1, 0]]}},
    'json-rotto': '{"f":',
    'base64-rotto': None,
}

# Casi la cui versione dipende da APPV: per la baseline 2.9 si usa un file equivalente (stesso esito atteso dall'app 3.0).
BASE_VERSION = {'versione-2.99': '2.9', 'versione-3.0': '2.9', 'versione-3.1': '2.99', 'versione-4.0': '3.0'}

def nv(s):
    """Neutralizza il numero di versione (e la versione massima) nei testi che lo contengono."""
    if not isinstance(s, str): return s
    s = re.sub(r'("version"\s*:\s*")[0-9.]+(")', r'\1<V>\2', s)
    s = re.sub(r'(?i)(versione )[0-9.]+', r'\1<V>', s)
    return re.sub(r'massima \d+\.x', 'massima N.x', s)

def tok_text(tok):
    try: return base64.urlsafe_b64decode(tok + '=' * (-len(tok) % 4)).decode('utf-8')
    except Exception: return tok

def norm(o):
    o = dict(o)
    if o['load_msg']: o['load_msg'] = [nv(o['load_msg'][0]), o['load_msg'][1]]
    o['share_msg'] = nv(o['share_msg']); o['export_clip'] = nv(o['export_clip']); o['share_tok'] = nv(tok_text(o['share_tok']))
    return o

def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
        def log_message(s, *a): pass
    socketserver.ThreadingTCPServer.daemon_threads = True; srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); srv.allow_reuse_address = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

def snap(ctx, url, tag):
    p = ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(url); p.wait_for_function("document.getElementById('shr')!==null"); p.wait_for_timeout(1500)
    out = {'load_msg': p.evaluate("(()=>{const e=document.getElementById('lkmsg');return e&&!e.hidden?[e.textContent,e.className]:null})()")}
    p.click('#shr'); p.wait_for_timeout(400)
    out['share_msg'] = p.evaluate("(()=>{const e=document.getElementById('lkmsg');return e&&!e.hidden?e.textContent:null})()")
    url = p.evaluate("navigator.clipboard.readText()"); pre, _, tok = url.partition('#v=')
    out['share_tok'] = tok                      # l'URL base differisce (baseline vs app): si confronta il payload e la lunghezza netta
    m = re.search(r'\((\d+) caratteri\)', out['share_msg'] or '')
    out['share_len'] = int(m.group(1)) - len(pre) if m else None
    out['share_msg'] = re.sub(r'\d+ caratteri', 'N caratteri', out['share_msg'] or '')
    p.click('#toggle-coeffs'); p.wait_for_timeout(400)
    p.click('#ed-exp'); p.wait_for_timeout(400)
    out['export_clip'] = p.evaluate("navigator.clipboard.readText()")
    out['errors'] = errs
    p.close(); return out

def main():
    from playwright.sync_api import sync_playwright
    srv, port = serve(); base = f'http://127.0.0.1:{port}/'
    fails = []
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=ARGS)
        ctx = br.new_context(viewport={'width': 1280, 'height': 800}, permissions=['clipboard-read', 'clipboard-write'])
        for name, cfg in CASES.items():
            tok = '@@@non-base64@@@' if cfg is None else b64u(cfg)
            h = '#v=' + tok
            hb = '#v=' + b64u(dict(cfg, version=BASE_VERSION[name])) if name in BASE_VERSION else h
            a = norm(snap(ctx, base + BASE + hb, 'base')); b = norm(snap(ctx, base + APP + h, 'app'))
            diffs = [k for k in a if a[k] != b[k]]
            if a['errors'] or b['errors']: diffs.append('pageerror')
            if not any(a[k] for k in ('share_tok', 'export_clip')) : diffs.append('baseline-senza-clipboard')
            print(('OK   ' if not diffs else 'FAIL ') + name, '' if not diffs else diffs)
            if diffs:
                fails.append(name)
                for k in diffs:
                    if k in a: print('   baseline:', k, repr(a[k])[:160]); print('   modulare:', k, repr(b[k])[:160])
        br.close()
    srv.shutdown()
    print('RISULTATO e2e persist:', 'VERDE' if not fails else 'FALLITO (' + ', '.join(fails) + ')')
    return 1 if fails else 0

if __name__ == '__main__':
    sys.exit(main())
