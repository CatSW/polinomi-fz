/**
 * views/surface3d/fallback2d.js — ripiego Canvas 2D del 3D: proiezione dei vertici e riempimento di mesh, piano di quota e contorno.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: disegna sul contesto 2D la superficie che con WebGL2 disegna la pipeline GPU (tessere ordinate, parte sotto/sopra la quota, piano, contorno).
 *   Caricato con import() dinamico solo se manca WebGL2 (o il contesto è perso): con la GPU questo file non viene nemmeno richiesto.
 *   Assi, etichette, sezione, sonda, radici e cerchi di riferimento restano in drawSurf2D (fasi bg/fg, comuni ai due percorsi).
 * @reads: s3.lv, s3.upm, s3.yoff, geometria e camera del ponte surface3d (XN, YN, HT, MV, QD, BD, PX, PY, PD, CW, CH, cyw, syw, cpt, spt, SS)  @writes: PX, PY, PD (proiezione dei vertici)
 * @emits: nessuno  @listens: nessuno
 * @provides: nessuno  @uses: nessuno (il ponte surface3d, con proj, hm, contour, geo, cam, arriva come argomento)
 * Import: state (state)
 * Id DOM posseduti: nessuno (disegna sul contesto 2D ricevuto)
 * Export: fillMesh(sg, u, xOff, S3)
 * Test: tests/e2e/fallback2d_e2e.py
 */
import {state} from '../../core/state.js';

const clipPoly=(V,c,below,hm)=>{const o=[],zc=hm(c);for(let k=0;k<V.length;k++){const P=V[k],Q=V[(k+1)%V.length],iP=below?P[3]<=c:P[3]>=c,iQ=below?Q[3]<=c:Q[3]>=c;if(iP)o.push(P);if(iP!==iQ){const t=(c-P[3])/(Q[3]-P[3]);o.push([P[0]+t*(Q[0]-P[0]),P[1]+t*(Q[1]-P[1]),zc,c])}}return o};

export function fillMesh(sg,u,xOff,S3){
 const proj=(...a)=>S3.proj(...a),hm=m=>S3.hm(m),{CW,CH,cyw,syw,cpt,spt,SS}=S3.cam(),{XN,YN,HT,MV,QD,BD,PX,PY,PD}=S3.geo(),zc=hm(state.s3.lv);
 const toPoly=(P,q)=>{const pts=[];let d=0;for(const p of P){const s=proj(p[0],p[1],p[2],xOff);pts.push(s[0],s[1]);d+=s[2]}return{pts,d:d/P.length*4,q}},
  fillQ=(q,f,s)=>{const P=q.P;sg.beginPath();sg.moveTo(PX[P[0]],PY[P[0]]);for(let k=1;k<P.length;k++)sg.lineTo(PX[P[k]],PY[P[k]]);sg.closePath();sg.fillStyle=f;sg.fill();if(s){sg.strokeStyle=f;sg.lineWidth=.6*u;sg.stroke()}},
  fillPoly=(p,f,s)=>{sg.beginPath();sg.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)sg.lineTo(p[k],p[k+1]);sg.closePath();sg.fillStyle=f;sg.fill();if(s){sg.strokeStyle=f;sg.lineWidth=.6*u;sg.stroke()}};
 for(let k=0;k<XN.length;k++){const X=XN[k],Y=YN[k],x1=X*cyw-Y*syw,y1=X*syw+Y*cyw,z=HT[k]-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,p=9/(9+d);PX[k]=CW/2+xOff+(x1*p+.1)*SS;PY[k]=CH*.54-state.s3.yoff*CH-v*p*SS;PD[k]=d}
 const lo=[],hi=[],Dq=q=>PD[q.a]+PD[q.b]+PD[q.c]+PD[q.d];
 for(const q of QD){if(q.mx<=state.s3.lv)lo.push({pts:null,d:Dq(q),q});else if(q.mn>=state.s3.lv){if(state.s3.upm!=='no')hi.push({pts:null,d:Dq(q),q})}
  else{const V=q.P.map(k=>[XN[k],YN[k],HT[k],MV[k]]),A=clipPoly(V,state.s3.lv,true,hm);if(A.length>2)lo.push(toPoly(A,q));if(state.s3.upm!=='no'){const B=clipPoly(V,state.s3.lv,false,hm);if(B.length>2)hi.push(toPoly(B,q))}}}
 lo.sort((x,y)=>y.d-x.d);hi.sort((x,y)=>y.d-x.d);for(const p of lo)p.pts?fillPoly(p.pts,p.q.col,true):fillQ(p.q,p.q.col,true);
 const pl=toPoly(BD.map(p=>[p[0],p[1],zc]),null).pts;fillPoly(pl,'rgba(128,128,128,.26)');sg.strokeStyle='rgba(110,108,104,.9)';sg.lineWidth=u;sg.stroke();
 const cs=S3.contour();for(const[wd,col]of[[4.5,'#fff'],[2.4,'#111']]){sg.beginPath();for(let k=0;k<cs.length;k+=2){const a=proj(cs[k][0],cs[k][1],zc,xOff),b=proj(cs[k+1][0],cs[k+1][1],zc,xOff);sg.moveTo(a[0],a[1]);sg.lineTo(b[0],b[1])}sg.lineWidth=wd*u;sg.strokeStyle=col;sg.stroke()}
 for(const p of hi){const f=state.s3.upm==='gh'?p.q.gh:p.q.col,st=state.s3.upm!=='gh';p.pts?fillPoly(p.pts,f,st):fillQ(p.q,f,st)}
}
