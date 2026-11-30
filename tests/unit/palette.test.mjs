/**
 * palette.test.mjs — test Node del modulo puro shared/palette.js
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Il golden 2.9 non ha dati puri per la palette: controlli strutturali e di continuità
 * (gli stessi della diagnostica «salto di colore» all'avvio) più i valori fissi noti.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {ok,hsl,stc,A33,PH,MK,MKA,OI} from '../../src/shared/palette.js';

const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));

test('palette · cinque tabelle da 33 colori RGB in [0,1]; go è lo stesso array di gy',()=>{
  assert.deepEqual(Object.keys(PH).sort(),['att','go','gy','iso','lum','rb']);
  for(const [k,P] of Object.entries(PH)){
    assert.equal(P.length,33,k);
    for(const c of P){assert.equal(c.length,3,k);for(const v of c){assert.ok(Number.isFinite(v)&&v>=0&&v<=1,`${k}: ${v}`)}}}
  assert.equal(PH.go,PH.gy)});

test('palette · cicliche (0° = 360°) e senza salti nelle palette rb e gy',()=>{
  for(const k of ['att','iso','lum','rb','gy']){assert.ok(dist(PH[k][32],PH[k][0])<1e-9,`${k}: non ciclica`)}
  for(const k of ['rb','gy']){let j=0;for(let i=0;i<32;i++)j=Math.max(j,dist(PH[k][i+1],PH[k][i]));assert.ok(j<=.3,`${k}: salto ${j}`)}});

test('palette · valori noti',()=>{
  assert.deepEqual(PH.att[0],[244/255,208/255,52/255]);          /* giallo a 0° */
  assert.deepEqual(stc(.25),[58/255,170/255,86/255]);              /* verde a +90° */
  assert.deepEqual(A33(t=>[t,0,0]).map(c=>c[0]),Array.from({length:33},(_,i)=>i/32));
  const w=PH.rb[0];assert.ok(w.every(v=>v>.99),`rb a 0° deve essere bianco: ${w}`);
  assert.deepEqual(PH.gy[0],ok(1,0,0));                            /* grigi: bianco a 0° */
  assert.ok(PH.gy[16].every(v=>v<.01),'gy a ±180° deve essere nero');
  assert.deepEqual(hsl(0,0,.5).map(v=>+v.toFixed(6)),[.5,.5,.5])});

test('palette · marcatori, colori dei bacini, chunk GLSL',()=>{
  assert.deepEqual(MK,{gy:{n:12,c:[1,.8,0]},go:{n:8,c:[1,.45,0]}});
  assert.equal(OI.length,8);assert.deepEqual(OI[0],[0xE6/255,0x9F/255,0]);
  assert.match(MKA,/^uniform float uMk,uMw;uniform vec3 uMc;/);assert.match(MKA,/float mka\(float t\)/);
  assert.ok(!MKA.includes('${'))});
