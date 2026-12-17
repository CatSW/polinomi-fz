/**
 * views/surface3d/overlay2d.js — disegno 2D sul 3D (fasi bg/fg), cerchi di riferimento, passaggio WebGL2 ↔ Canvas 2D.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: drawSurf2D(ph) disegna sui canvas #surfBG (ph 'bg': contorno del dominio, assi, scala |f|) e #surf (ph 'fg'; senza ph anche la mesh del ripiego): curve reali, freccia della quota, cammino e sonda di Newton,
 *   sezione viola (via host draw3), cerchi di riferimento (refCirc) e radici. setGL3(on, why) mostra/nasconde la vista 3D accelerata e, senza WebGL2, carica con import() il ripiego fallback2d.js (fillMesh) e ridisegna.
 *   Dal T5.1d è qui (prima: legacy.js).
 *   Dal v3.3: cono sull'asse Re più piccolo (−60%) e color fucsia del piano di sezione; le linee del fascio sfumano con la profondità (spessore, opacità e saturazione calano gradualmente dal primo piano allo sfondo); il test «linee coperte» usa un bias proporzionale alla pendenza della superficie e un filtro sui campioni isolati (niente sfarfallio dove la curva sfiora o giace sulla superficie). Le fasi bg/fg sono comuni a WebGL2 e Canvas 2D. Stessa fetta di surface3d (importa il suo ponte, come panel.js).
 *   Dal T1.2 le curve di sezione hanno Re f (tratteggio rosso) e Im f (puntinato verde) indipendenti e cumulabili (s3.re3, s3.im3), e il fascio di sezioni parallele (s3.pbm, s3.pbn, passo Δ=R/(N+1)):
 *   con la sezione sull'asse reale (d=0, θ=0°) Re f sui ±N piani paralleli alla sezione (rosso) e Im f sui piani paralleli all'asse immaginario (verde); con un'altra sezione solo i piani paralleli ad essa: Re f marrone e Im f grigio, con alone bianco.
 *   Con s3.hid=true le parti di curva coperte dalla superficie non si disegnano (z-buffer CPU a bassa risoluzione sui quadrilateri della mesh); s3.showSurf=false salta la mesh del ripiego Canvas 2D.
 * @reads: poly.K/KJ/version, analisi (radici), s3.R/cx3/cy3/lv/lg/half/polar/showR/re3/im3/pbm/pbn/hid/showSurf, pl.mode/probe, geometria e camera del ponte surface3d  @writes: nessuna chiave di stato (solo i canvas 2D)
 * @emits: nessuno  @listens: nessuno
 * @provides: nessuno  @uses: section (curve3D, plane); host transitorio dal legacy (pre, draw3, getPath, isDot, css, dpr, syncWire), tolto in T5.1e
 * Import: kernel ($, use), state (state, getAnalysis), poly-math (F), readout (tf, ticks), newton (modF), surface3d (legacyBridge, beamN, beamStep, beamChord)
 * Id DOM posseduti: nessuno (disegna sui canvas surf e surfBG; setGL3 tocca w3, cap3g e i controlli p-sm, p-mt, p-lu, p-ld, p-bu, p-bd, p-*-i, p-lm, di panel.js)
 *   Sugli assi del piano (fondo) una piccola punta indica il verso positivo: cono su Re, freccia aperta piatta su Im.
 * Export: initOverlay2d(host) -> {drawSurf2D, setGL3}; rasterDepth (z-buffer CPU a bassa risoluzione per nascondere le curve coperte); funzioni pure isCovered, smoothCov, depthBin, depthFade, depthRange, fadeColor, fadeWidth, costanti SLOPE_K, SLOPE_CAP, DEPTH_BINS, FADE (v3.3)
 * Test: tests/unit/overlay2d.test.mjs, tests/unit/overlay2d-depth.test.mjs, tests/e2e/surface3d_e2e.py, tests/e2e/fallback2d_e2e.py
 */
import {$, use} from '../../core/kernel.js';
import {state, getAnalysis} from '../../core/state.js';
import {F as evalF} from '../../core/poly-math.js';
import {tf, ticks} from '../../text/readout.js';
import {modF} from '../../text/newton.js';
import {legacyBridge as S3, beamN, beamStep, beamChord} from './surface3d.js';

const TAU=Math.PI*2,RED='#ff1a1a',CRED='#d62728',CBLUE='#2f6fd6',CGRN='#2ca02c',BRN='#8b4513',GRY='#808080',HALO='rgba(255,255,255,.75)';
/* v3.3: SECC = colore del piano di sezione (stesso valore di section.js, costante duplicata come le altre); CONE_K = scala del cono sull'asse Re rispetto alla 3.2 (−60%) */
const SECC='#d100d1',CONE_K=.4;
const GLIDS=['p-sm','p-mt','p-lu','p-ld','p-bu','p-bd','p-lu-i','p-ld-i','p-bu-i','p-bd-i','p-lm'];

/* inviluppo convesso (catena monotona) di punti [x,y]: sagoma dei solidi proiettati */
function hull2(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),L=[],U=[];
 for(const p of P){while(L.length>1&&cr(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(U.length>1&&cr(U[U.length-2],U[U.length-1],p)<=0)U.pop();U.push(p)}
 L.pop();U.pop();return L.concat(U)}
/* ---- v3.3: funzioni pure (testate in tests/unit/overlay2d-depth.test.mjs) ---- */
/* test di copertura con bias proporzionale alla pendenza locale (come il polygon offset slope-scaled): z = buffer di rasterDepth W×H, (x,y) pixel del buffer, d profondità del campione, e tolleranza di base.
   Il campione è coperto se la superficie lo precede di più di e + SLOPE_K·(massima differenza di profondità coi 4 vicini, limitata a SLOPE_CAP): dove la superficie è ripida (pareti, picchi) o la curva giace sulla superficie stessa, l'errore di campionamento cresce con la pendenza e una tolleranza fissa dà lo sfarfallio (z-fighting). */
export const SLOPE_K=1.5,SLOPE_CAP=.12;
export function isCovered(z,W,H,x,y,d,e){if(x<0||y<0||x>=W||y>=H)return false;const i=y*W+x,s=z[i];if(!(s<Infinity))return false;let g=0;
 const nb=j=>{const v=z[j];if(v<Infinity){const q=Math.abs(v-s);if(q>g)g=q}};
 if(x>0)nb(i-1);if(x<W-1)nb(i+1);if(y>0)nb(i-W);if(y<H-1)nb(i+W);
 return s<d-(e+SLOPE_K*Math.min(g,SLOPE_CAP))}
/* filtro anti-sfarfallio: un campione isolato con stato opposto a quello dei due vicini (uguali tra loro) lo prende; lavora sull'array originale, senza cascata */
export const smoothCov=c=>{const o=c.slice();for(let k=1;k<c.length-1;k++)if(c[k-1]===c[k+1]&&c[k]!==c[k-1])o[k]=c[k-1];return o};
/* profondità dei piani del fascio: DEPTH_BINS fasce dal primo piano (0) allo sfondo; d maggiore = più lontano. Fascia 0 = stile della 3.2 */
export const DEPTH_BINS=10,FADE={w:.55,a:.6,s:.75,span:.5};
export const depthBin=(d,dN,dF)=>{if(!(dF>dN))return 0;return Math.max(0,Math.min(DEPTH_BINS-1,Math.floor((d-dN)/(dF-dN)*DEPTH_BINS)))};
export const depthFade=b=>b/(DEPTH_BINS-1);
/* intervallo [dN, dF] della sfumatura, misurato sui campioni visibili del fascio (pcs = [{S, cv}]): dN è il campione più vicino (fascia 0 = stile pieno), dF almeno dN + minSpan così un fascio visto quasi dall'alto non si sfuma tutto; null senza campioni visibili */
export function depthRange(pcs,minSpan){let dN=Infinity,dF=-Infinity;for(const{S,cv}of pcs)for(let k=0;k<S.length;k++){if(cv[k])continue;const d=S[k][2];if(d<dN)dN=d;if(d>dF)dF=d}
 return dN===Infinity?null:{dN,dF:Math.max(dF,dN+(minSpan>0?minSpan:0))}}
export const fadeWidth=(w,k)=>w*(1-FADE.w*k);
const COLC=new Map();
function parseCol(c){let m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);if(m)return[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16),1];
 m=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null}
/* colore sfumato per la fascia di profondità k∈[0,1]: desatura verso il grigio di pari luminanza e abbassa l'opacità; k=0 restituisce il colore invariato */
export function fadeColor(c,k){if(!(k>0))return c;const key=c+'|'+k;let r=COLC.get(key);if(r)return r;const q=parseCol(c);if(!q)return c;
 const L=.299*q[0]+.587*q[1]+.114*q[2],s=FADE.s*k,ch=v=>Math.round(v+(L-v)*s);
 r=`rgba(${ch(q[0])},${ch(q[1])},${ch(q[2])},${+(q[3]*(1-FADE.a*k)).toFixed(3)})`;COLC.set(key,r);return r}

/* z-buffer a bassa risoluzione: vx, vy (pixel del buffer) e vd (profondità) per vertice, tri = terne di indici; restituisce Float32Array W×H con la profondità minima (Infinity dove non c'è superficie). Serve a nascondere le curve coperte dalla superficie. */
export function rasterDepth(W,H,vx,vy,vd,tri){const z=new Float32Array(W*H).fill(Infinity);
 for(let t=0;t<tri.length;t+=3){const i=tri[t],j=tri[t+1],k=tri[t+2],x0=vx[i],y0=vy[i],x1=vx[j],y1=vy[j],x2=vx[k],y2=vy[k],den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(!den)continue;
  const xa=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xb=Math.min(W-1,Math.ceil(Math.max(x0,x1,x2))),ya=Math.max(0,Math.floor(Math.min(y0,y1,y2))),yb=Math.min(H-1,Math.ceil(Math.max(y0,y1,y2)));
  for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const px=x+.5,py=y+.5,a=((y1-y2)*(px-x2)+(x2-x1)*(py-y2))/den,b=((y2-y0)*(px-x2)+(x0-x2)*(py-y2))/den,c=1-a-b;if(a<-1e-3||b<-1e-3||c<-1e-3)continue;const d=a*vd[i]+b*vd[j]+c*vd[k];if(d<z[y*W+x])z[y*W+x]=d}}
 return z}
export function initOverlay2d(h){
const sf=$('surf').getContext('2d'),bg=$('surfBG').getContext('2d');let sg=sf,FB=null,fbP=null;
const proj=(...a)=>S3.proj(...a),hm=m=>S3.hm(m),css=v=>h.css(v),mod=(x,y)=>modF(state.poly.K,state.poly.KJ,x,y);
const mxA=(a,m=1e-9)=>{for(let i=0;i<a.length;i++)if(a[i]>m)m=a[i];return m};
/* T1.2: altezza di un campione di curva: 'm' = |f|, 'r' = Re f e 'i' = Im f con segno (stessa scala logaritmica/lineare della superficie) */
const hq=(kd,x)=>{if(kd==='m')return hm(Math.hypot(x.re,x.im));const v=kd==='r'?x.re:x.im;return(v<0?-1:1)*hm(Math.abs(v))};
/* verso positivo degli assi (T1.2), stesso colore degli assi e piccoli: cono sulla punta dell'asse Re (solido 3D con la base in ombra), freccia aperta piatta sul piano di Gauss sulla punta dell'asse Im */
const coneRe=(Ya,u,xOff,col,ink)=>{const N=14,rb=.028*CONE_K,base=[];for(let k=0;k<N;k++){const t=TAU*k/N;base.push(proj(1,Ya+rb*Math.cos(t),rb*Math.sin(t),xOff))}
 const tip=proj(1+.09*CONE_K,Ya,0,xOff);sg.save();sg.fillStyle=col;sg.beginPath();hull2([tip,...base]).forEach((p,i)=>i?sg.lineTo(p[0],p[1]):sg.moveTo(p[0],p[1]));sg.closePath();sg.fill();
 sg.globalAlpha=.35;sg.fillStyle=ink;sg.beginPath();base.forEach((p,i)=>i?sg.lineTo(p[0],p[1]):sg.moveTo(p[0],p[1]));sg.closePath();sg.fill();sg.restore()};
const arrowIm=(Xa,u,xOff,col)=>{const w=.035,S=proj(Xa,1,0,xOff),A=proj(Xa-w,1,0,xOff),B=proj(Xa,1.07,0,xOff),C=proj(Xa+w,1,0,xOff);
 sg.save();sg.strokeStyle=col;sg.lineWidth=1.6*u;sg.lineJoin='round';sg.lineCap='round';sg.beginPath();sg.moveTo(S[0],S[1]);sg.lineTo(B[0],B[1]);sg.moveTo(A[0],A[1]);sg.lineTo(B[0],B[1]);sg.lineTo(C[0],C[1]);sg.stroke();sg.restore()};
/* depth test (s3.hid): z-buffer CPU dei quadrilateri della mesh, ricalcolato solo se cambiano camera o geometria; un campione è coperto se la superficie lo precede di più di una tolleranza (maggiore per |f|, che giace sulla superficie) */
let OCC=null,ZB=null;
function occBuild(xOff){if(!state.s3.hid||state.s3.showSurf===false||!S3.hasMesh())return null;const g=S3.geo(),cm=S3.cam();if(!g.QD||!g.QD.length||!g.XN||!g.HT)return null;
 const sc=g.QD.length>40000?.33:.5,W=Math.max(1,Math.ceil(cm.CW*sc)),Hh=Math.max(1,Math.ceil(cm.CH*sc)),gh=state.s3.upm==='gh',nums=[cm.CW,cm.CH,cm.cyw,cm.syw,cm.cpt,cm.spt,cm.SS,xOff,state.s3.yoff,state.s3.lv,state.s3.upm,sc];
 if(ZB&&ZB.HT===g.HT&&ZB.QD===g.QD&&ZB.nums.every((v,i)=>v===nums[i]))return ZB;
 const n=g.XN.length,vx=new Float32Array(n),vy=new Float32Array(n),vd=new Float32Array(n),tri=[];
 for(let k=0;k<n;k++){const s=proj(g.XN[k],g.YN[k],g.HT[k],xOff);vx[k]=s[0]*sc;vy[k]=s[1]*sc;vd[k]=s[2]}
 for(const q of g.QD){const Q=q.P;if(gh&&Q.every(i=>g.MV[i]>state.s3.lv))continue;for(let t=1;t<Q.length-1;t++)tri.push(Q[0],Q[t],Q[t+1])}
 ZB={HT:g.HT,QD:g.QD,nums,sc,W,H:Hh,z:rasterDepth(W,Hh,vx,vy,vd,tri)};return ZB}
const covered=(s,e)=>{if(!OCC)return false;return isCovered(OCC.z,OCC.W,OCC.H,(s[0]*OCC.sc)|0,(s[1]*OCC.sc)|0,s[2],e)};
/* campioni proiettati di una curva e stato coperto/visibile (con filtro anti-sfarfallio): calcolati una volta e usati sia per l'alone sia per il tratto */
const prepCurve=(P,kd,xOff)=>{const e=kd==='m'?.07:.045,S=new Array(P.length),cv=new Array(P.length);for(let k=0;k<P.length;k++){const x=P[k];S[k]=proj((x.x-state.s3.cx3)/state.s3.R,(x.y-state.s3.cy3)/state.s3.R,hq(kd,x),xOff);cv[k]=covered(S[k],e)}return{S,cv:smoothCov(cv)}};
/* senza dep: un solo tracciato (come nella 3.2). Con dep={dN,dF} (fascio, v3.3): i segmenti sono raggruppati in DEPTH_BINS fasce di profondità e tracciati dal fondo al primo piano, con spessore, opacità e saturazione che calano gradualmente con la distanza; la fascia più vicina ha lo stile pieno. */
const strokePrep=(pc,col,dash,w,u,dep)=>{const{S,cv}=pc,n=S.length;
 if(!dep){sg.beginPath();sg.setLineDash(dash);let pen=false;for(let k=0;k<n;k++){if(cv[k]){pen=false;continue}pen?sg.lineTo(S[k][0],S[k][1]):sg.moveTo(S[k][0],S[k][1]);pen=true}sg.strokeStyle=col;sg.lineWidth=w*u;sg.stroke();sg.setLineDash([]);return}
 const bk=Array.from({length:DEPTH_BINS},()=>[]);
 for(let k=1;k<n;k++)if(!cv[k-1]&&!cv[k])bk[depthBin((S[k-1][2]+S[k][2])/2,dep.dN,dep.dF)].push(k);
 sg.setLineDash(dash);
 for(let b=DEPTH_BINS-1;b>=0;b--){const L=bk[b];if(!L.length)continue;const f=depthFade(b);sg.beginPath();let pv=-2;for(const k of L){if(k!==pv+1)sg.moveTo(S[k-1][0],S[k-1][1]);sg.lineTo(S[k][0],S[k][1]);pv=k}sg.strokeStyle=fadeColor(col,f);sg.lineWidth=fadeWidth(w,f)*u;sg.stroke()}
 sg.setLineDash([])};
const strokeCurve=(P,kd,col,dash,w,u,xOff)=>strokePrep(prepCurve(P,kd,xOff),col,dash,w,u,null);
/* estensione in profondità del dominio (contorno a quota 0): è il minimo, in proporzione, dell'intervallo della sfumatura */
function bdSpan(xOff){let a=Infinity,b=-Infinity;for(const p of S3.geo().BD){const d=proj(p[0],p[1],0,xOff)[2];if(d<a)a=d;if(d>b)b=d}return b>a?b-a:0}
/* fascio di sezioni parallele: due famiglie di piani verticali. A: paralleli alla sezione corrente (d_k = d + k·Δ, k≠0; il piano k=0 è la sezione principale). B: perpendicolari alla sezione, cioè paralleli alla sezione del piano immaginario (t_k = k·Δ, k da −N a N; il piano k=0 passa per t=0).
   Campioni ricalcolati solo se cambiano f(z), finestra, sezione o N (le altezze si calcolano al disegno). */
let BC=null;
function beamData(pl,N){const key=[state.poly.version,state.s3.R,state.s3.cx3,state.s3.cy3,state.s3.polar,state.s3.half,pl.u[0],pl.u[1],pl.d,N].join('|');if(BC&&BC.key===key)return BC.v;
 const st=beamStep(state.s3.R,N),c=pl.u[0],s=pl.u[1],K=state.poly.K,KJ=state.poly.KJ,A=[],B=[];
 const line=(cc,ss,d,out)=>{const ch=beamChord(cc,ss,d,state.s3.cx3,state.s3.cy3,state.s3.R,state.s3.polar,state.s3.half);if(!ch)return;
  const P=[];for(let j=0;j<=160;j++){const t=ch[0]+(ch[1]-ch[0])*j/160,x=t*cc-d*ss,y=t*ss+d*cc,f=evalF(K,KJ,x,y);P.push({x,y,re:f[0],im:f[1]})}out.push(P)};
 for(let k=-N;k<=N;k++){if(k)line(c,s,pl.d+k*st,A);line(-s,c,-k*st,B)}
 BC={key,v:{A,B}};return BC.v}
/* con la sezione sull'asse reale (d=0, θ=0°): Re f rosso tratteggiato sulla famiglia A, Im f verde puntinato sulla famiglia B. Con un'altra sezione: solo la famiglia A, Re f marrone tratteggiato e Im f grigio puntinato, con alone bianco. */
function drawBeam(u,xOff){if(!state.s3.pbm)return;const re=state.s3.re3!==false,im=!!state.s3.im3;if(!re&&!im)return;
 const pl=use('section').plane(),rot=!(pl.d===0&&pl.thetaDeg%360===0),V=beamData(pl,beamN(state.s3.pbn)),dR=[6*u,5*u],dI=[.1*u,6*u],jb=[];
 if(rot){if(re)jb.push([V.A,'r',BRN,dR,1.5]);if(im)jb.push([V.A,'i',GRY,dI,2])}
 else{if(re)jb.push([V.A,'r',CRED,dR,1.5]);if(im)jb.push([V.B,'i',CGRN,dI,2])}
 const it=[];for(const[fam,kd,col,dash,wd]of jb)for(const P of fam)it.push({pc:prepCurve(P,kd,xOff),col,dash,wd});
 const dep=depthRange(it.map(x=>x.pc),FADE.span*bdSpan(xOff))||{dN:0,dF:0};
 for(const x of it){if(rot)strokePrep(x.pc,HALO,x.dash,x.wd+2.4,u,dep);strokePrep(x.pc,x.col,x.dash,x.wd,u,dep)}}
function drawSurf2D(ph){h.pre();sg=ph==='bg'?bg:sf;const xOff=S3.setCam(),{CW,CH}=S3.cam(),{HT,BD,mmax}=S3.geo();const cv=use('section').curve3D(),tm=cv.tm,XS=ph==='bg'?null:cv.pts;const u=h.dpr(),zc=hm(state.s3.lv),ink=css('--fg'),mut=css('--mut');sg.clearRect(0,0,CW,CH);sg.lineJoin='round';sg.lineCap='round';sg.font=`${12*u}px system-ui`;sg.textBaseline='middle';
 const ln=(P,Q,col,w,dash)=>{const a=proj(...P,xOff),b=proj(...Q,xOff);sg.beginPath();sg.setLineDash(dash||[]);sg.moveTo(a[0],a[1]);sg.lineTo(b[0],b[1]);sg.strokeStyle=col;sg.lineWidth=w*u;sg.stroke();sg.setLineDash([])};
 const tx=(P,s,col,al)=>{const a=proj(...P,xOff);sg.fillStyle=col;sg.textAlign=al||'center';sg.fillText(s,a[0],a[1])};
 if(ph!=='fg'){sg.beginPath();BD.forEach((p,k)=>{const s=proj(p[0],p[1],0,xOff);k?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])});sg.closePath();sg.strokeStyle=mut;sg.lineWidth=u;sg.stroke();
 {const Ya=-state.s3.cy3/state.s3.R,Xa=-state.s3.cx3/state.s3.R;if(Math.abs(Ya)<=1){ln([-1,Ya,0],[1,Ya,0],mut,1,[4*u,4*u]);coneRe(Ya,u,xOff,SECC,ink);tx([1.22,Ya,0],'Re(z)',ink)}if(Math.abs(Xa)<=1){ln([Xa,state.s3.half?0:-1,0],[Xa,1,0],mut,1,[4*u,4*u]);arrowIm(Xa,u,xOff,mut);tx([Xa,1.2,0],'Im(z)',ink)}}
 if(state.s3.cx3||state.s3.cy3){sg.save();sg.font=`${12*u}px system-ui`;sg.textAlign='right';sg.textBaseline='bottom';sg.fillStyle=mut;sg.fillText('Centro '+tfc(state.s3.cx3,state.s3.cy3),CW-10*u,CH-8*u);sg.restore()}
 {const XA=-1.18,top=mxA(HT,-Infinity),hl=(P,s,col,al)=>{const a=proj(...P,xOff);sg.lineWidth=3.5*u;sg.strokeStyle=css('--card');sg.textAlign=al;sg.strokeText(s,a[0],a[1]);sg.fillStyle=col;sg.fillText(s,a[0],a[1])};let fmn=0;if(state.s3.showR)for(const q of cv.pts)if(q.k>=0&&q.k%2===0)fmn=Math.min(fmn,q.re);
  const cand=state.s3.lg?Array.from({length:30},(_,k)=>[1,2,5][k%3]*10**(Math.floor(k/3)-1)).filter(v=>hm(v)<=top):ticks(0,mmax).filter(v=>v>0&&hm(v)<=top+1e-9),tk=[[0,0]],ng=[];let last=0;
  for(const v of cand){const h=hm(v);if(h-last>.07){tk.push([v,h]);last=h}}last=0;if(fmn<0)for(const v of cand){const h=hm(v);if(v<=-fmn&&h-last>.07){ng.push([-v,-h]);last=h}}
  const lo=ng.length?ng[ng.length-1][1]:0;ln([XA,0,lo],[XA,0,top],mut,1);for(const[v,h]of[...ng,...tk]){ln([XA,0,h],[XA-.04,0,h],mut,1);hl([XA-.07,0,h],tf(v),v===0?ink:mut,'right')}hl([XA,0,top+.09],'|f(z)|',ink,'center')}
 }
 if(ph==='bg'){sg=sf;return}
 if(!ph&&FB&&state.s3.showSurf!==false)FB.fillMesh(sg,u,xOff,S3);
 OCC=occBuild(xOff);
 drawBeam(u,xOff);
 if(state.s3.showR&&tm>0)for(const[kd,col,dash,wd]of[['m',CBLUE,[],2.6],...(state.s3.re3!==false?[['r',CRED,[6*u,5*u],2.4]]:[]),...(state.s3.im3?[['i',CGRN,[.1*u,6*u],2.6]]:[])])strokeCurve(XS,kd,col,dash,wd,u,xOff);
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
