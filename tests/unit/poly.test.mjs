/**
 * poly.test.mjs — test Node dei moduli puri core/poly-math.js e text/poly-text.js
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Riferimento: tests/golden/golden-2.9.json, sezione `pure` (catturata dalla 2.9; tolleranza pure_rel).
 * Gli ingressi dei polinomi sono qui sotto (coincidono con i coefficienti del golden); i punti di F
 * sono i tre del golden: 0, 0.5−0.3i, 1.2+2i.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {F,effDeg,leadOf,zeroA,coList,rtsC,groupRoots,expandPages,flatten} from '../../src/core/poly-math.js';
import {ParseErr,parsePoly,polyText,fmtCoef,fnum,normHTML,factStr} from '../../src/text/poly-text.js';

const golden=JSON.parse(readFileSync(new URL('../golden/golden-2.9.json',import.meta.url),'utf8'));
const G=golden.pure, REL=golden.meta.tolerance.pure_rel;
const PTS=[[0,0],[0.5,-0.3],[1.2,2]];
const INPUTS={
  "z4-1": [[-1,0,0,0,1,0,0,0,0],[0,0,0,0,0,0,0,0,0]],
  "z3-z": [[0,-1,0,1,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]],
  "(z-1)^2(z+1)": [[1,-1,-1,1,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]],
  "prova-z6": [[-1.12,4.22,0.28,8.5,-1.75,-3.86,1,0,0],[-4.27,-5.44,-5.2,-2.61,8.96,-1.6,0,0,0]],
  "-0.02z2+z": [[0,1,-0.02,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]],
  "costante-1+i": [[1,0,0,0,0,0,0,0,0],[1,0,0,0,0,0,0,0,0]],
  "z8-complesso": [[0,0,0,0,0,0,0,0.5,1],[-1.73,0,0,0,0,0,0,3.4,0]],
  "scale-estreme": [[3,100000000,1e-05,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]],
  "immaginari": [[0,0,0,0,0,0,0,0,0],[2,-1,1,0,0,0,0,0,0]],
  "z8-1": [[-1,0,0,0,0,0,0,0,1],[0,0,0,0,0,0,0,0,0]],
};

/* confronto numerico ricorsivo: numeri con tolleranza relativa (−0 = 0), il resto per uguaglianza stretta */
function near(a,b,path){
  if(typeof b==='number'&&typeof a==='number'){
    const e=Math.abs(a-b),m=Math.max(Math.abs(a),Math.abs(b));
    assert.ok(e<=REL*m+1e-12,`${path}: ${a} ≠ ${b}`);return}
  if(Array.isArray(b)){assert.ok(Array.isArray(a),`${path}: atteso array`);assert.equal(a.length,b.length,`${path}: lunghezza`);b.forEach((v,i)=>near(a[i],v,`${path}[${i}]`));return}
  if(b&&typeof b==='object'){assert.ok(a&&typeof a==='object',`${path}: atteso oggetto`);assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),`${path}: chiavi`);for(const k of Object.keys(b))near(a[k],b[k],`${path}.${k}`);return}
  assert.equal(a,b,path)}

test('golden pure: ingressi coerenti con i polinomi del golden',()=>{
  assert.deepEqual(Object.keys(INPUTS),Object.keys(G.polys))});

for(const [name,[K,KJ]] of Object.entries(INPUTS)){
  const g=G.polys[name];
  test(`poly-math · ${name}`,()=>{
    assert.equal(effDeg(K,KJ),g.effDeg);
    const co=coList(K,KJ);near(co,g.coList,'coList');
    const roots=rtsC(co);near(roots,g.roots,'roots');
    const groups=groupRoots(roots,K,KJ);near(groups,g.groups,'groups');
    near(flatten(groups),g.flat,'flat');
    const ex=groups.length?expandPages(groups,[K[effDeg(K,KJ)],KJ[effDeg(K,KJ)]]):null;near(ex,g.expand,'expand');
    near(PTS.map(([x,y])=>F(K,KJ,x,y)),g.F,'F')});
  test(`poly-text · ${name}`,()=>{
    const co=coList(K,KJ),groups=groupRoots(rtsC(co),K,KJ),n=effDeg(K,KJ),A=[K[n],KJ[n]];
    assert.equal(polyText(K,KJ),g.polyText);
    assert.equal(normHTML(K,KJ),g.normHTML);
    assert.equal(factStr(A,groups,true),g.factH);
    assert.equal(factStr(A,groups,false),g.factT);
    const [Kr,Ki]=parsePoly(polyText(K,KJ));near({K:Kr,KJ:Ki},g.roundTrip,'roundTrip')})}

test('poly-text · parsePoly (casi del golden, errori con messaggio e posizione)',()=>{
  for(const [src,exp] of Object.entries(G.parse)){
    if(exp.error!==undefined){
      assert.throws(()=>parsePoly(src),e=>{assert.ok(e instanceof ParseErr,src);assert.equal(e.message,exp.error,src);assert.equal(e.pos,exp.pos,src);return true},`«${src}»`)}
    else{const [Kr,Ki]=parsePoly(src);near({K:Kr,KJ:Ki},exp,`parse «${src}»`)}}});

test('poly-text · fmtCoef / fnum (casi del golden)',()=>{
  for(const [k,exp] of Object.entries(G.fmt)){
    const x=Number(k);
    assert.equal(fmtCoef(x,3),exp.d3,`d3 ${k}`);
    assert.equal(fmtCoef(x),exp.d6,`d6 ${k}`);
    assert.equal(fnum(x),exp.fnum,`fnum ${k}`)}});

test('poly-math · leadOf / zeroA',()=>{
  assert.deepEqual(leadOf([-1,0,0,0,1,0,0,0,0],[0,0,0,0,2,0,0,0,0]),[1,2]);
  assert.deepEqual(leadOf([3,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]),[3,0]);
  assert.deepEqual(leadOf([0,0,1e-13,0,0,0,0,0,0],[0,1,0,0,0,0,0,0,0]),[0,1]);
  assert.deepEqual(leadOf(Array(9).fill(0),Array(9).fill(0)),[0,0]);
  assert.equal(zeroA([0,0]),true);assert.equal(zeroA([-0,0]),true);
  assert.equal(zeroA([0,1]),false);assert.equal(zeroA([1e-300,0]),false)});
