/**
 * views/surface3d/overlay2d.js — disegno 2D sul 3D (fasi bg/fg), cerchi di riferimento, passaggio WebGL2 ↔ Canvas 2D.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: drawSurf2D(ph) disegna sui canvas #surfBG (ph 'bg': contorno del dominio, assi, scala |f|) e #surf (ph 'fg'; senza ph anche la mesh del ripiego): curve reali, freccia della quota, cammino e sonda di Newton,
 *   sezione viola (via host draw3), cerchi di riferimento (refCirc) e radici. setGL3(on, why) mostra/nasconde la vista 3D accelerata e, senza WebGL2, carica con import() il ripiego fallback2d.js (fillMesh) e ridisegna.
 *   Dal T5.1d è qui (prima: legacy.js). Le fasi bg/fg sono comuni a WebGL2 e Canvas 2D. Stessa fetta di surface3d (importa il suo ponte, come panel.js).
 * @reads: poly.K/KJ, analisi (radici), s3.R/cx3/cy3/lv/lg/half/polar/showR, pl.mode/probe, geometria e camera del ponte surface3d  @writes: nessuna chiave di stato (solo i canvas 2D)
 * @emits: nessuno  @listens: nessuno
 * @provides: nessuno  @uses: section (curve3D); host transitorio dal legacy (pre, draw3, getPath, isDot, css, dpr, syncWire), tolto in T5.1e
 * Import: kernel ($, use), state (state, getAnalysis), readout (tf, ticks), newton (modF), surface3d (legacyBridge)
 * Id DOM posseduti: nessuno (disegna sui canvas surf e surfBG; setGL3 tocca w3, cap3g e i controlli p-sm, p-mt, p-lu, p-ld, p-bu, p-bd, p-*-i, p-lm, di panel.js)
 * Export: initOverlay2d(host) -> {drawSurf2D, setGL3}
 * Test: tests/unit/overlay2d.test.mjs, tests/e2e/surface3d_e2e.py, tests/e2e/fallback2d_e2e.py
 */
import {$, use} from '../../core/kernel.js';
import {state, getAnalysis} from '../../core/state.js';
import {tf, ticks} from '../../text/readout.js';
import {modF} from '../../text/newton.js';
import {legacyBridge as S3} from './surface3d.js';

const TAU=Math.PI*2,RED='#ff1a1a',CRED='#d62728',CBLUE='#2f6fd6';
const GLIDS=['p-sm','p-mt','p-lu','p-ld','p-bu','p-bd','p-lu-i','p-ld-i','p-bu-i','p-bd-i','p-lm'];

export function initOverlay2d(h){
const sf=$('surf').getContext('2d'),bg=$('surfBG').getContext('2d');let sg=sf,FB=null,fbP=null;
const proj=(...a)=>S3.proj(...a),hm=m=>S3.hm(m),css=v=>h.css(v),mod=(x,y)=>modF(state.poly.K,state.poly.KJ,x,y);
const mxA=(a,m=1e-9)=>{for(let i=0;i<a.length;i++)if(a[i]>m)m=a[i];return m};
function drawSurf2D(ph){h.pre();sg=ph==='bg'?bg:sf;const xOff=S3.setCam(),{CW,CH}=S3.cam(),{HT,BD,mmax}=S3.geo();const cv=use('section').curve3D(),tm=cv.tm,XS=ph==='bg'?null:cv.pts;const u=h.dpr(),zc=hm(state.s3.lv),ink=css('--fg'),mut=css('--mut');sg.clearRect(0,0,CW,CH);sg.lineJoin='round';sg.lineCap='round';sg.font=`${12*u}px system-ui`;sg.textBaseline='middle';
 const ln=(P,Q,col,w,dash)=>{const a=proj(...P,xOff),b=proj(...Q,xOff);sg.beginPath();sg.setLineDash(dash||[]);sg.moveTo(a[0],a[1]);sg.lineTo(b[0],b[1]);sg.strokeStyle=col;sg.lineWidth=w*u;sg.stroke();sg.setLineDash([])};
 const tx=(P,s,col,al)=>{const a=proj(...P,xOff);sg.fillStyle=col;sg.textAlign=al||'center';sg.fillText(s,a[0],a[1])};
 if(ph!=='fg'){sg.beginPath();BD.forEach((p,k)=>{const s=proj(p[0],p[1],0,xOff);k?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])});sg.closePath();sg.strokeStyle=mut;sg.lineWidth=u;sg.stroke();
 {const Ya=-state.s3.cy3/state.s3.R,Xa=-state.s3.cx3/state.s3.R;if(Math.abs(Ya)<=1){ln([-1,Ya,0],[1,Ya,0],mut,1,[4*u,4*u]);tx([1.14,Ya,0],'Re(z)',ink)}if(Math.abs(Xa)<=1){ln([Xa,state.s3.half?0:-1,0],[Xa,1,0],mut,1,[4*u,4*u]);tx([Xa,1.12,0],'Im(z)',ink)}}
 if(state.s3.cx3||state.s3.cy3){sg.save();sg.font=`${12*u}px system-ui`;sg.textAlign='right';sg.textBaseline='bottom';sg.fillStyle=mut;sg.fillText('Centro '+tfc(state.s3.cx3,state.s3.cy3),CW-10*u,CH-8*u);sg.restore()}
 {const XA=-1.18,top=mxA(HT,-Infinity),hl=(P,s,col,al)=>{const a=proj(...P,xOff);sg.lineWidth=3.5*u;sg.strokeStyle=css('--card');sg.textAlign=al;sg.strokeText(s,a[0],a[1]);sg.fillStyle=col;sg.fillText(s,a[0],a[1])};let fmn=0;if(state.s3.showR)for(const q of cv.pts)if(q.k>=0&&q.k%2===0)fmn=Math.min(fmn,q.re);
  const cand=state.s3.lg?Array.from({length:30},(_,k)=>[1,2,5][k%3]*10**(Math.floor(k/3)-1)).filter(v=>hm(v)<=top):ticks(0,mmax).filter(v=>v>0&&hm(v)<=top+1e-9),tk=[[0,0]],ng=[];let last=0;
  for(const v of cand){const h=hm(v);if(h-last>.07){tk.push([v,h]);last=h}}last=0;if(fmn<0)for(const v of cand){const h=hm(v);if(v<=-fmn&&h-last>.07){ng.push([-v,-h]);last=h}}
  const lo=ng.length?ng[ng.length-1][1]:0;ln([XA,0,lo],[XA,0,top],mut,1);for(const[v,h]of[...ng,...tk]){ln([XA,0,h],[XA-.04,0,h],mut,1);hl([XA-.07,0,h],tf(v),v===0?ink:mut,'right')}hl([XA,0,top+.09],'|f(z)|',ink,'center')}
 }
 if(ph==='bg'){sg=sf;return}
 if(!ph&&FB)FB.fillMesh(sg,u,xOff,S3);
 if(state.s3.showR&&tm>0)for(let[sgn,col,dash,wd]of[[0,CBLUE,[],2.6],[1,CRED,[6*u,5*u],2.4]]){sg.beginPath();sg.setLineDash(dash);for(let k=0;k<XS.length;k++){const x=XS[k],f=[x.re,x.im],pp=[x.x,x.y],v=f[0],h=sgn?(v<0?-1:1)*hm(Math.abs(v)):hm(Math.hypot(f[0],f[1])),s=proj((pp[0]-state.s3.cx3)/state.s3.R,(pp[1]-state.s3.cy3)/state.s3.R,h,xOff);k?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])}sg.strokeStyle=col;sg.lineWidth=wd*u;sg.stroke();sg.setLineDash([])}
 {const XA=-1.18,a=proj(XA+.015,0,zc,xOff),t=proj(XA+.10,0,zc,xOff),sd=t[0]>=a[0]?1:-1,lb=state.s3.lv.toFixed(2),dx=a[0]-t[0],dy=a[1]-t[1],Ln=Math.hypot(dx,dy)||1,ux=dx/Ln,uy=dy/Ln,hd=6*u;
  sg.beginPath();sg.moveTo(t[0],t[1]);sg.lineTo(a[0],a[1]);sg.strokeStyle=ink;sg.lineWidth=1.5*u;sg.stroke();
  sg.beginPath();sg.moveTo(a[0],a[1]);sg.lineTo(a[0]-ux*hd-uy*hd*.5,a[1]-uy*hd+ux*hd*.5);sg.lineTo(a[0]-ux*hd+uy*hd*.5,a[1]-uy*hd-ux*hd*.5);sg.closePath();sg.fillStyle=ink;sg.fill();
  sg.textAlign='center';const mx=(a[0]+2*t[0])/3,my=(a[1]+t[1])/2-9*u;sg.fillStyle=ink;sg.fillText(lb,mx,my)}
 
 if(state.pl.mode==='new'||h.isDot()){
  if(state.pl.mode==='new'){sg.strokeStyle='#fff';sg.lineWidth=2*u;sg.beginPath();h.getPath().forEach((p,i)=>{const s=proj((p[0]-state.s3.cx3)/state.s3.R,(p[1]-state.s3.cy3)/state.s3.R,hm(mod(p[0],p[1])),xOff);i?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])});sg.stroke()}
  const pn=[(state.pl.probe[0]-state.s3.cx3)/state.s3.R,(state.pl.probe[1]-state.s3.cy3)/state.s3.R],b=proj(pn[0],pn[1],0,xOff),t=proj(pn[0],pn[1],hm(mod(state.pl.probe[0],state.pl.probe[1])),xOff);sg.strokeStyle='#ffd400';sg.lineWidth=1.5*u;sg.beginPath();sg.moveTo(b[0],b[1]);sg.lineTo(t[0],t[1]);sg.stroke();
  sg.fillStyle='#ffd400';sg.strokeStyle='#111';sg.beginPath();sg.arc(t[0],t[1],6*u,0,TAU);sg.fill();sg.stroke();
 }

 h.draw3(sg,ln,tx,zc,u);refCirc(u,ink,xOff);
 for(const r of getAnalysis().roots){if(Math.hypot(r[0]-state.s3.cx3,r[1]-state.s3.cy3)>state.s3.R||(state.s3.half&&r[1]<-1e-9))continue;const s=proj((r[0]-state.s3.cx3)/state.s3.R,(r[1]-state.s3.cy3)/state.s3.R,0,xOff);sg.fillStyle=RED;sg.strokeStyle='#fff';sg.lineWidth=2*u;sg.beginPath();sg.arc(s[0],s[1],5.5*u,0,TAU);sg.fill();sg.stroke();sg.strokeStyle='#000';sg.lineWidth=u;sg.beginPath();sg.arc(s[0],s[1],6.8*u,0,TAU);sg.stroke()}
sg=sf}
function refCirc(u,ink,xOff=0){const s=[1,2,5].flatMap(c=>[-2,-1,0,1].map(e=>c*10**e)).filter(v=>v<=state.s3.R/1.65).reduce((a,b)=>Math.max(a,b),.1),t1=state.s3.half?Math.PI:TAU,ox=-state.s3.cx3/state.s3.R,oy=-state.s3.cy3/state.s3.R,inW=(X,Y)=>state.s3.polar?X*X+Y*Y<=1.0001:(Math.abs(X)<=1.0001&&Y<=1.0001&&Y>=(state.s3.half?-1e-9:-1.0001));
 /* centro in origine: s e 2s come prima. Centro spostato (2.0): multipli del passo s i cui cerchi (centrati sull'origine) attraversano la finestra, al massimo 6 (altrimenti il passo cresce nella serie 1-2-5) */
 let V;const cm=Math.hypot(state.s3.cx3,state.s3.cy3),lf=v=>String(+v.toPrecision(6));
 if(!cm)V=2*s<=.9*state.s3.R?[s,2*s]:[s];
 else{const NS=[1,2,5].flatMap(c=>Array.from({length:10},(_,i)=>c*10**(i-2))).sort((a,b)=>a-b),lo=Math.max(0,cm-state.s3.R),hi=cm+state.s3.R;let st=s;
  for(let g=0;g<40;g++){V=[];for(let k=Math.max(1,Math.ceil(lo/st-1e-9));k*st<=hi&&V.length<=6;k++)V.push(k*st);if(V.length<=6)break;st=NS.find(v=>v>st*1.0001)||st*2}}
 for(const v of V){const r=v/state.s3.R;sg.beginPath();let pen=false,bk=-1,bd=1e9;for(let k=0;k<=96;k++){const t=t1*k/96,X=ox+r*Math.cos(t),Y=oy+r*Math.sin(t);if(!inW(X,Y)){pen=false;continue}const p=proj(X,Y,0,xOff);pen?sg.lineTo(p[0],p[1]):sg.moveTo(p[0],p[1]);pen=true;const d=state.s3.half?t:Math.min(t,TAU-t);if(d<bd){bd=d;bk=k}}
  for(const[w,c,d]of[[3.2,'rgba(255,255,255,.5)',[]],[1.3,'rgba(15,15,15,.8)',[5*u,4*u]]]){sg.setLineDash(d);sg.lineWidth=w*u;sg.strokeStyle=c;sg.stroke()}sg.setLineDash([]);
  if(bk<0)continue;const tb=t1*bk/96,a=proj(ox+r*Math.cos(tb),oy+r*Math.sin(tb),0,xOff);sg.fillStyle=ink;sg.beginPath();sg.arc(a[0],a[1],2.5*u,0,TAU);sg.fill();sg.textAlign='left';sg.lineWidth=3.5*u;sg.strokeStyle=css('--card');sg.strokeText(lf(v),a[0]+6*u,a[1]-8*u);sg.fillText(lf(v),a[0]+6*u,a[1]-8*u)}}
function tfc(x,y){const f=v=>String(+v.toFixed(3)).replace('-','−');return f(x)+' '+(y<0?'−':'+')+' '+f(Math.abs(y))+'i'}
/* Vista 3D accelerata (WebGL2): vedi surface3d.js. Senza WebGL2 (o a contesto perso) si disattivano i controlli di grafica avanzata e si carica il ripiego Canvas 2D. */
const setGL3=(on,why)=>{$('w3').classList.toggle('nogl3d',!on);$('cap3g').textContent=on?'':` Vista 3D su Canvas 2D (${why}): funziona, ma è più lenta; superficie liscia, luci, materiale lucido e marcatori di fase non sono disponibili.`;for(const id of GLIDS)$(id).disabled=!on;if(on)h.syncWire();if(!on)loadFB()};
/* import() del ripiego Canvas 2D solo se manca WebGL2 (o il contesto è perso); a caricamento finito ridisegna */
function loadFB(){if(FB||fbP)return;fbP=import('./fallback2d.js').then(m=>{FB=m;fbP=null;S3.drawSurf()}).catch(e=>{fbP=null;console.error('fallback 2D non caricato',e)})}
return{drawSurf2D,setGL3}}
