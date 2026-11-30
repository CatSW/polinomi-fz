/**
 * shaders.test.mjs — test Node del modulo puro views/surface3d/shaders.js
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Controlli statici sui sorgenti GLSL (la compilazione vera avviene in browser: la coprono i golden completi).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as S from '../../src/views/surface3d/shaders.js';
import {MKA} from '../../src/shared/palette.js';

test('shaders · sei sorgenti GLSL ES 3.00, nessuna interpolazione rimasta',()=>{
  assert.deepEqual(Object.keys(S).sort(),['FSL','FSM','FSW','VSL','VSM','VSW']);
  for(const [k,v] of Object.entries(S)){
    assert.equal(typeof v,'string',k);
    assert.ok(v.startsWith('#version 300 es\nprecision highp float;'),k);
    assert.ok(!v.includes('${'),`${k}: interpolazione non risolta`)}});

test('shaders · chunk condivisi inclusi dove servono',()=>{
  const cam='vec4 cp(vec3 p)';
  for(const k of ['VSM','VSL','VSW'])assert.ok(S[k].includes(cam),`${k}: manca la camera condivisa`);
  assert.ok(S.FSM.includes(MKA),'FSM: manca il chunk dei marcatori');
  for(const k of ['FSL','FSW'])assert.ok(!S[k].includes(cam),k)});

/* sha256 dei sorgenti come erano nella 2.9 (testo dopo l'interpolazione di SCAM e MKA): qualsiasi modifica va fatta di proposito */
const SHA={
  VSM:'acd5a38238772933fc9ceb1b9e7a9f345c73ba96b86afc851463bce9942f33a5',
  FSM:'ba2e05a8ddfe8ab66a457b5db98ac93d6da4c42b0028133f57d2462069c9646e',
  VSL:'a99657d66d05b5e05c29c273643d1d911219fed8698d1db32a5863dd33fdcca1',
  FSL:'345de2d73690cc43e8307fd2592761231c2f3c7f9ef0d07b72b4b9faf0ca46c1',
  VSW:'f401ffb8fa5cdb32fa40e7c59158ff5ff5dd52b1d46ee4c21eb25ff017d334f8',
  FSW:'a4ac5e2f8fa9b1b879370e678fe2e301655fa1f14b1036b8ff4f8d1c0772b227',
};
test('shaders · identici alla 2.9 (sha256)',()=>{
  for(const [k,h] of Object.entries(SHA))assert.equal(createHash('sha256').update(S[k],'utf8').digest('hex'),h,k)});
