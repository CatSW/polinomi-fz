#!/usr/bin/env node
/**
 * tools/codemod-globals.mjs — PFZ-T2.3: riscrive i globali di stato di src/legacy.js verso state.*, setPoly() e getAnalysis().
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Uso: node tools/codemod-globals.mjs [in=src/legacy.js] [out=in]      Dipendenze (solo per eseguirlo): acorn, eslint-scope.
 * Non idempotente: si ferma se legacy.js importa già core/state.js. Ogni ancora testuale deve essere univoca, altrimenti aborta.
 * Risoluzione dei nomi con analisi di scope (eslint-scope): i locali che oscurano un globale non vengono toccati.
 */
import fs from 'node:fs';
import * as acorn from 'acorn';
import * as escope from 'eslint-scope';

const [, , inPath = 'src/legacy.js', outPath = inPath] = process.argv;
let src = fs.readFileSync(inPath, 'utf8');
const die = m => { console.error('CODEMOD ABORT: ' + m); process.exit(1); };
if (src.includes("from './core/state.js'")) die('già applicato (import di core/state.js presente)');

/* ---------- mappa nomi → percorsi ---------- */
const S3 = ['R', 'hs', 'yoff', 'lv', 'polar', 'half', 'upm', 'pph', 'cont', 'lg', 'showR', 'auto', 'anim', 'yaw', 'pitch', 'zoom', 'cx3', 'cy3'];
const GFX = ['SMO', 'LU', 'LD', 'SXU', 'SXD', 'IU', 'IBU', 'ID', 'IBD', 'LMK', 'MAT'];
const PL = ['vcx', 'vcy', 'vs', 'mode', 'IT', 'pbs', 'START', 'probe'];
const SEC = ['SECV', 'SM', 'SD', 'STH', 'SRE', 'SIM', 'SP', 'rzoom', 'rx'];
const PATH = {K: 'state.poly.K', KJ: 'state.poly.KJ', FV: 'state.poly.version',
  FACT: 'getAnalysis().groups', FA: 'getAnalysis().lead', RT: 'getAnalysis().roots',
  CX: 'getAnalysis().crit.realExtrema', CV: 'getAnalysis().crit.values'};
const GROUP = {}; // nome → gruppo di inizializzazione
for (const n of S3) { PATH[n] = 'state.s3.' + n; GROUP[n] = 's3'; }
for (const n of GFX) { PATH[n] = 'state.s3.gfx.' + n; GROUP[n] = 's3.gfx'; }
for (const n of PL) { PATH[n] = 'state.pl.' + n; GROUP[n] = 'pl'; }
for (const n of SEC) { PATH[n] = 'state.sec.' + n; GROUP[n] = 'sec'; }
const POLY_INIT = new Set(['K', 'KJ']);                        // inizializzati con setPoly
const DROPPED = new Set(['FV', 'SEED', 'SEEDP', 'SEEDA', 'FACT', 'FA', 'RT', 'CX', 'CV']); // dichiarazioni eliminate (versione, seme, analisi)
/* Funzioni raggiungibili da drawReal0 mentre la sezione obliqua sostituisce K/KJ/RT/CX (call graph verificato): leggono l'override SOV */
const OVERRIDE_FN = new Set(['drawReal0', 'F', 'reFeat', 'autoRange', 'drawPhase', 'hasIm']);
const OVR = {K: 'pcur().K', KJ: 'pcur().KJ', RT: 'rtcur()', CX: 'cxcur()'};

/* ---------- passo 0: riscritture ancorate (testo esatto, univoco) ---------- */
function once(old, neu, label) {
  const i = src.indexOf(old);
  if (i < 0) die(label + ': ancora non trovata');
  if (src.indexOf(old, i + 1) >= 0) die(label + ': ancora non univoca');
  src = src.slice(0, i) + neu + src.slice(i + old.length);
}
once("import {VSM,FSM,VSL,FSL,VSW,FSW} from './views/surface3d/shaders.js';\n",
  "import {VSM,FSM,VSL,FSL,VSW,FSW} from './views/surface3d/shaders.js';\n" +
  "import {state,setPoly,getAnalysis} from './core/state.js';\n" +
  "/* T2.3: stato → state.*; poly scritto solo da setPoly; analisi da getAnalysis(). SOV = override transitorio (solo in drawReal) di K/KJ/RT/CX per la sezione obliqua: non scrive state */\n" +
  "let SOV=null;const pcur=()=>SOV||state.poly,rtcur=()=>SOV?SOV.RT:getAnalysis().roots,cxcur=()=>SOV?SOV.CX:getAnalysis().crit.realExtrema;\n", 'import');

/* F: un solo accesso all'override per chiamata (percorso caldo) */
once('const F=(x,y)=>evalF(K,KJ,x,y);', 'const F=(x,y)=>{const p=SOV||state.poly;return evalF(p.K,p.KJ,x,y)};', 'F');

/* analyze(): wrapper — la riazzeramento di RYH una volta per versione resta, il calcolo è di getAnalysis() */
const am = /function analyze\(\)\{if\(AV===FV\)return;[\s\S]*?\.sort\(\(p,q\)=>p-q\)\}/.exec(src);
if (!am) die('analyze: non trovata');
src = src.slice(0, am.index) + 'function analyze(){const v=state.poly.version;if(AV===v)return;AV=v;if(!AHOLD)RYH=null;getAnalysis()}' + src.slice(am.index + am[0].length);

/* scritture del polinomio: K/KJ/FV/SEED* → setPoly (history:false: lo storico resta quello del monolite fino a S7) */
once('K=r.K.slice();KJ=r.KJ.slice();FV++;SEED=null;SEEDP=null;SEEDA=null;',
  "setPoly({K:r.K,KJ:r.KJ},{history:false,source:'legacy:load'});", 'load');
once('K=D.K.slice();KJ=D.KJ.slice();FV++;SEED=null;SEEDP=pg&&clonePages(pg);SEEDA=pg?D.A.slice():null;',
  "setPoly({K:D.K,KJ:D.KJ},{history:false,source:'legacy:draft',seed:pg?{groups:clonePages(pg),lead:D.A.slice()}:null});", 'draft');
once('K=st.K.slice();KJ=st.KJ.slice();FV++;SEED=null;SEEDP=st.pages&&clonePages(st.pages);SEEDA=st.pages&&st.A?st.A.slice():null;',
  "setPoly({K:st.K,KJ:st.KJ},{history:false,source:'legacy:hist',seed:st.pages?{groups:clonePages(st.pages),lead:st.A?st.A.slice():null}:null});", 'hist');
once('K=st.K.slice();KJ=st.KJ.slice();FA=st.A.slice();FACT=st.pages?clonePages(st.pages):null;FV++;SEED=null;SEEDP=FACT?clonePages(FACT):null;SEEDA=FA.slice();',
  "{const pg=st.pages?clonePages(st.pages):null;setPoly({K:st.K,KJ:st.KJ},{history:false,source:'legacy:move-restore',seed:pg?{groups:pg,lead:st.A.slice()}:null})}", 'move-restore');
once('K=Kr;KJ=Ki;FV++;SEED=null;SEEDP=clonePages(FACT);SEEDA=FA.slice();',
  "/* parità col monolite: il trascinamento muta in-place l'analisi corrente (a=FACT[..].a); S8 passerà a root-tools */\n  setPoly({K:Kr,KJ:Ki},{history:false,kind:'root-move',source:'legacy:root-move',seed:{groups:clonePages(FACT),lead:FA.slice()}});", 'root-move');

/* sezione obliqua: override locale SOV al posto dello scambio transitorio di K/KJ/RT/CX */
once('const sv=[K,KJ,RT,CX],[A,B]=secCoef();K=A;KJ=B;RT=secRoots().map(t=>[t,0]);CX=[];RFC={fv:-1,c:null};',
  'const[A,B]=secCoef();SOV={K:A,KJ:B,RT:secRoots().map(t=>[t,0]),CX:[]};RFC={fv:-1,c:null};', 'sec-1');
once('{KJ=B.map(()=>0);const co=coList(K,KJ),n=co.length-1,', '{SOV.KJ=B.map(()=>0);const co=coList(SOV.K,SOV.KJ),n=co.length-1,', 'sec-2');
once('CX=cr.filter(r=>Math.abs(r[1])<=1e-9', 'SOV.CX=cr.filter(r=>Math.abs(r[1])<=1e-9', 'sec-3');
once('finally{[K,KJ,RT,CX]=sv;RFC={fv:-1,c:null}}', 'finally{SOV=null;RFC={fv:-1,c:null}}', 'sec-4');

/* ---------- passo 1: rinomina dei riferimenti (analisi di scope) ---------- */
const parse = s => acorn.parse(s, {ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true});
const analyzeScope = ast => escope.analyze(ast, {ecmaVersion: 2022, sourceType: 'module', ignoreEval: true});
const ast = parse(src), sm = analyzeScope(ast);
const modScope = sm.scopes.find(s => s.type === 'module');

const shorthand = new Set();      // posizioni di Identifier che sono valore di una Property shorthand
const declOf = new Map();         // nodo funzione top-level → nome della variabile che la contiene
(function visit(n, parent) {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'Property' && n.shorthand) shorthand.add(n.value.start);
  for (const k of Object.keys(n)) {
    const c = n[k];
    if (Array.isArray(c)) c.forEach(x => x && typeof x.type === 'string' && visit(x, n));
    else if (c && typeof c.type === 'string') visit(c, n);
  }
})(ast, null);
for (const st of ast.body) if (st.type === 'VariableDeclaration')
  for (const d of st.declarations) if (d.id.type === 'Identifier' && d.init && /Function/.test(d.init.type)) declOf.set(d.init, d.id.name);
function topFn(scope) {
  let s = scope, top = null;
  while (s) { if (s.type === 'function') top = s; s = s.upper; }
  if (!top) return null;
  return top.block.id ? top.block.id.name : (declOf.get(top.block) || null);
}

const edits = [];                  // {start,end,text}
const stats = {};
for (const sc of sm.scopes) for (const ref of sc.references) {
  const v = ref.resolved, nm = ref.identifier.name;
  if (!v || v.scope.type !== 'module' || ref.init) continue;
  if (!(nm in PATH) || !v.defs.some(d => d.type === 'Variable')) continue;
  const inOvr = OVERRIDE_FN.has(topFn(ref.from)) && nm in OVR;
  const repl = inOvr ? OVR[nm] : PATH[nm];
  const id = ref.identifier;
  if (shorthand.has(id.start)) edits.push({start: id.start, end: id.end, text: nm + ':' + repl});
  else edits.push({start: id.start, end: id.end, text: repl});
  stats[nm] = (stats[nm] || 0) + 1;
}

/* dichiarazioni di primo livello: via i nomi migrati, inizializzatori in blocchi espliciti */
const applyIn = (text, base, es) => { // applica edit (coordinate originali) a text che parte da base
  let out = text;
  for (const e of es.slice().sort((a, b) => b.start - a.start)) out = out.slice(0, e.start - base) + e.text + out.slice(e.end - base);
  return out;
};
const missingInit = [];
for (const st of ast.body) {
  if (st.type !== 'VariableDeclaration') continue;
  const kept = [], groups = {}; let polyK = null, polyKJ = null, moved = 0;
  for (const d of st.declarations) {
    const nm = d.id.type === 'Identifier' ? d.id.name : null;
    if (nm && (nm in GROUP || POLY_INIT.has(nm) || DROPPED.has(nm))) {
      moved++;
      if (DROPPED.has(nm)) continue;
      if (!d.init) { missingInit.push(nm); continue; }
      const initText = src.slice(d.init.start, d.init.end);
      if (edits.some(e => e.start >= d.init.start && e.end <= d.init.end)) die('inizializzatore di ' + nm + ' usa nomi migrati: gestire a mano');
      if (nm === 'K') polyK = initText; else if (nm === 'KJ') polyKJ = initText;
      else (groups[GROUP[nm]] ||= []).push(nm + ':' + initText);
    } else kept.push(d);
  }
  if (!moved) continue;
  if ((polyK === null) !== (polyKJ === null)) die('K/KJ non dichiarati insieme');
  const keptText = kept.map(d => {
    const inner = edits.filter(e => e.start >= d.start && e.end <= d.end);
    for (const e of inner) edits.splice(edits.indexOf(e), 1);
    return applyIn(src.slice(d.start, d.end), d.start, inner);
  });
  const parts = [];
  if (keptText.length) parts.push(st.kind + ' ' + keptText.join(',') + ';');
  if (polyK !== null) parts.push(`setPoly({K:${polyK},KJ:${polyKJ}},{history:false,source:'legacy:init'});`);
  for (const g of ['s3', 's3.gfx', 'pl', 'sec']) if (groups[g]) parts.push(`Object.assign(state.${g},{${groups[g].join(',')}});`);
  // nessun edit residuo deve cadere dentro la dichiarazione (i riferimenti nei declarator spostati sono ref.init, già esclusi)
  if (edits.some(e => e.start >= st.start && e.end <= st.end)) die('edit residui dentro una dichiarazione a L' + st.loc.start.line);
  edits.push({start: st.start, end: st.end, text: parts.join('\n')});
}
if (missingInit.length) console.warn('ATTENZIONE: dichiarati senza inizializzatore (restano al default null di state):', missingInit.join(','));

edits.sort((a, b) => a.start - b.start);
for (let i = 1; i < edits.length; i++) if (edits[i].start < edits[i - 1].end) die('edit sovrapposti @' + edits[i].start);
let out = '', pos = 0;
for (const e of edits) { out += src.slice(pos, e.start) + e.text; pos = e.end; }
out += src.slice(pos);

/* ---------- passo 2: verifiche statiche sul risultato ---------- */
let ast2;
try { ast2 = parse(out); } catch (e) { die('output non parsabile: ' + e.message); }
const sm2 = analyzeScope(ast2), ms2 = sm2.scopes.find(s => s.type === 'module');
const left = ms2.variables.filter(v => v.name in PATH || DROPPED.has(v.name)).map(v => v.name);
if (left.length) die('binding di stato ancora dichiarati nel modulo: ' + left.join(','));
const unresolved = [...new Set(ms2.through.map(r => r.identifier.name))].filter(n => !(n in PATH) || true);
const before = new Set(modScope.through.map(r => r.identifier.name));
const newGlobals = unresolved.filter(n => !before.has(n));
if (newGlobals.length) die('nuovi riferimenti non risolti: ' + newGlobals.join(','));
const rootOf = n => { while (n.type === 'MemberExpression') n = n.object; return n; };
const chain = n => { const p = []; while (n.type === 'MemberExpression') { p.unshift(n.property.name ?? ''); n = n.object; } return n.type === 'Identifier' ? [n.name, ...p].join('.') : ''; };
const polyWrites = [];
(function visit(n) {
  if (!n || typeof n.type !== 'string') return;
  const tgt = n.type === 'AssignmentExpression' ? n.left : n.type === 'UpdateExpression' ? n.argument : null;
  if (tgt && tgt.type === 'MemberExpression' && /^state\.poly\./.test(chain(tgt))) polyWrites.push(n.loc.start.line);
  for (const k of Object.keys(n)) { const c = n[k]; if (Array.isArray(c)) c.forEach(visit); else if (c && typeof c.type === 'string') visit(c); }
})(ast2);
if (polyWrites.length) die('scritture dirette su state.poly alle righe: ' + polyWrites.join(','));

fs.writeFileSync(outPath, out);
const tot = Object.values(stats).reduce((a, b) => a + b, 0);
console.log(`OK: ${tot} riferimenti riscritti in ${Object.keys(stats).length} nomi; scritto ${outPath} (${out.length} byte)`);
console.log(Object.entries(stats).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + '×' + v).join(' '));
