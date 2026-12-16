/**
 * views/surface3d/surface3d.js — vista «surface3d»: mesh di |f(z)|, camera, pipeline WebGL2, luci, pick sulla superficie, offset verticale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: costruisce la mesh (build/heights/contour), la proietta (setCam/proj) e la disegna in WebGL2 tra lo sfondo 2D e il primo piano 2D (host.drawSurf2D).
 *   Transitorio: legacyBridge e host (drawSurf2D, colorAt, setLv, size, setGL3, probeUpdate, dqOn, holdv); il ripiego Canvas 2D (fallback2d.js) e il pannello coi gesti (panel.js) sono nella stessa cartella;
 *   drawSurf2D (fasi bg/fg) e refCirc restano nel legacy; draw() è vuoto perché il legacy disegna ancora con drawSurf().
 * @reads: poly.K, poly.KJ, analisi (radici, punti critici), s3.R/cx3/cy3/yaw/pitch/zoom/yoff/hs/lg/lv/polar/half/cont/pph/gfx/showR/showSurf/showQP, pl.mode  @writes: s3.yoff, pl.probe, pl.START (solo via legacyBridge)
 * @emits: nessuno  @listens: nessuno (contesto WebGL del canvas surfGL: perso/ripristinato)
 * @provides: surface3d {pick, rebuild}  @uses: nessuno
 * Import: kernel (registerView, provide, $), state (state, getAnalysis), poly-math (F), palette (PH, MK), shaders (VSM, FSM, VSL, FSL, VSW, FSW)
 * Id DOM posseduti: surf, surfGL (canvas); lv, p-lv, p-off, p-offv sono del pannello (panel.js) e qui solo letti/scritti
 * Export: legacyBridge (transitorio); beamN, beamStep, beamChord (T1.2: geometria pura del fascio di sezioni parallele, senza stato)
 * Test: tests/e2e/surface3d_e2e.py
 */
import {$, registerView, provide} from '../../core/kernel.js';
import {state, getAnalysis} from '../../core/state.js';
import {F as evalF} from '../../core/poly-math.js';
import {PH, MK} from '../../shared/palette.js';
import {VSM, FSM, VSL, FSL, VSW, FSW} from './shaders.js';

/* ---- ponte transitorio verso il legacy: host (iniettato al mount), dpr (lo fissa il legacy in size()), canvas ---- */
let H=null,sc=null,sf=null,sgl=null,dpr=1,CW=1,CH=1,cyw=1,syw=0,cpt=1,spt=0,SS=1;
const TAU=Math.PI*2;
let XN,YN,MV,CL,PV=[],QD=[],HT=[],BD=[],PX,PY,PD,mmax=1;
const F=(x,y)=>{const p=state.poly;return evalF(p.K,p.KJ,x,y)};
const mod=(x,y)=>{const f=F(x,y);return Math.hypot(f[0],f[1])};
const mxA=(a,m=1e-9)=>{for(let i=0;i<a.length;i++)if(a[i]>m)m=a[i];return m};
const PMK=()=>state.pl.mode==='dom'&&MK[state.s3.pph]||null;
/* 2.3: nuovo shading (superficie liscia e/o luci e/o lucido), solo WebGL2. Quattro controlli indipendenti: Superficie liscia, Materiale, Luce superiore, Luce inferiore. Tutto spento: resa e mesh identiche alla 2.2 */
const /* fp32 in GPU: niente percorso liscio se f(z) o la posizione del piano uscirebbero dalla precisione/dal range di un float */
 pixOK=()=>{let s=0;const a=Math.hypot(state.s3.cx3,state.s3.cy3)+1.5*state.s3.R;for(let k=0;k<9;k++)s+=Math.hypot(state.poly.K[k],state.poly.KJ[k])*a**k;return isFinite(s)&&s<1e30},
 /* Luci nel riferimento della geometria (X=(Re z−cx)/R, Y=(Im z−cy)/R, Z=altezza, Re(z) = X, Im(z) = Y; azimut antiorario da Re(z)+): ruotano con la superficie, non con la camera.
    Inferiore: faretto laterale a livello del piano di Gauss (Z=0), azimut 210°, raggio Rl=max(1,6; .9·quota superiore); punta al centro in pianta, a quota Z=Rl, cioè 45° verso l’alto (un bersaglio sul piano non darebbe 45°).
    Superiore: sopra la quota superiore visualizzata (quota+max(.5; .35·quota)), azimut 120°, orientato a 50° verso il centro della conca (X=Y=0, metà quota del piano |f|=quota); la distanza orizzontale ne segue (≈.84·dislivello). */
 lights=()=>{const zt=hm(mmax),zc=Math.max(.05,.5*hm(state.s3.lv)),rad=a=>a*Math.PI/180,Rl=Math.max(1.6,.9*zt),Zs=zt+Math.max(.5,.35*zt),off=(Zs-zc)/Math.tan(rad(50)),sph=(r,az,el)=>[r*Math.cos(rad(el))*Math.cos(rad(az)),r*Math.cos(rad(el))*Math.sin(rad(az)),r*Math.sin(rad(el))],Du=Math.max(2.2,1.1*zt+.9),Dl=Math.max(2,zt+.8);
  return{sp:[off*Math.cos(rad(120)),off*Math.sin(rad(120)),Zs],st:[0,0,zc],dp:[Rl*Math.cos(rad(210)),Rl*Math.sin(rad(210)),0],dt:[0,0,Rl],bp:sph(Du,300,62),bt:[0,0,0],ep:sph(Dl,30,-40),et:[0,0,0]}},
 dim=p=>(Math.pow(30,p/100)-1)/(Math.pow(30,81/100)-1);
const LV=8,CAP=42000;let SR=[],LF=[];
function build(){const nu=state.s3.polar?28:84,nv=state.s3.polar?(state.s3.half?48:96):(state.s3.half?42:84),NU=nu*LV,NV=nv*LV,key=(U,V)=>U*(NV+1)+V,
 pos=(U,V)=>{const u=U/LV,v=V/LV;if(state.s3.polar){const r=u/nu,t=(state.s3.half?Math.PI:TAU)*v/nv;return[r*Math.cos(t),r*Math.sin(t)]}return[u/nu*2-1,state.s3.half?v/nv:v/nv*2-1]},
 fix=(U,V)=>state.s3.polar?U===NU:(U===0||U===NU||V===NV||(!state.s3.half&&V===0)),ax=(U,V)=>state.s3.half&&(state.s3.polar?(V===0||V===NV):V===0);
 SR=[];const done=[];
 for(const r of getAnalysis().roots){const rx=(r[0]-state.s3.cx3)/state.s3.R,ry=(r[1]-state.s3.cy3)/state.s3.R;if(Math.max(Math.abs(rx),Math.abs(ry))>.9||(state.s3.polar&&Math.hypot(rx,ry)>.9)||(state.s3.half&&ry<-1e-9)||done.some(q=>Math.hypot(q[0]-rx,q[1]-ry)<.02))continue;done.push([rx,ry]);
  let bi=0,bj=0,bd=1e9;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=pos(i*LV,j*LV),d=(p[0]-rx)**2+(p[1]-ry)**2;if(d<bd){bd=d;bi=i;bj=j}}
  if(state.s3.polar&&bi===0)continue;const p0=pos(bi*LV,bj*LV),nb=[];if(bj>0)nb.push([bi,bj-1]);if(bj<nv)nb.push([bi,bj+1]);if(bi>0)nb.push([bi-1,bj]);if(bi<nu)nb.push([bi+1,bj]);
  const h=Math.max(...nb.map(([i,j])=>{const q=pos(i*LV,j*LV);return Math.hypot(q[0]-p0[0],q[1]-p0[1])}));SR.push({x0:p0[0],y0:p0[1],dx:rx-p0[0],dy:ry-p0[1],p:2.2*h})}
 const warp=(U,V)=>{const p=pos(U,V);if(fix(U,V))return p;let dx=0,dy=0;for(const s of SR){const e=Math.hypot(p[0]-s.x0,p[1]-s.y0);if(e<s.p){const w=Math.cos(Math.PI/2*e/s.p)**2;dx+=s.dx*w;dy+=s.dy*w}}return[p[0]+dx,p[1]+(ax(U,V)?0:dy)]};
 const VM=new Map(),SN=[];XN=[];YN=[];MV=[];CL=[];PV=[];
 const vid=(U,V)=>{const kk=key(U,V);let id=VM.get(kk);if(id===undefined){id=XN.length;VM.set(kk,id);const p=warp(U,V),o=pos(U,V);const sn=SR.some(s=>Math.hypot(o[0]-s.x0,o[1]-s.y0)<1e-9);XN.push(p[0]);YN.push(p[1]);MV.push(mod(state.s3.cx3+p[0]*state.s3.R,state.s3.cy3+p[1]*state.s3.R));CL.push(null);SN.push(sn);
  {const f=F(state.s3.cx3+p[0]*state.s3.R+(sn?1e-4*state.s3.R:0),state.s3.cy3+p[1]*state.s3.R),m=Math.hypot(f[0],f[1])||1;PV.push(f[0]/m,f[1]/m)}}return id};
 const col=id=>CL[id]||(CL[id]=H.colorAt(state.s3.cx3+XN[id]*state.s3.R+(SN[id]?1e-4*state.s3.R:0),state.s3.cy3+YN[id]*state.s3.R)),mk=(U,V,s)=>({U,V,s,a:vid(U,V),b:vid(U+s,V),c:vid(U+s,V+s),d:vid(U,V+s)});
 let L=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)L.push(mk(i*LV,j*LV,LV));
 if(!H.holdv())mmax=mxA(MV);const tol=.5/Math.max(200,Math.min(sc.width,sc.height)*.36),hh=(U,V)=>{const p=warp(U,V);return hm(mod(state.s3.cx3+p[0]*state.s3.R,state.s3.cy3+p[1]*state.s3.R))};
 const bad=c=>{const{U,V,s}=c;
  const H=[c.a,c.b,c.c,c.d].map(k=>hm(MV[k])),hRange=Math.max(...H)-Math.min(...H),spike=hRange>0.12;
  /* densità: sugli spilli (grande Δaltezza) raffina fino a ~1% dominio; zone piatte restano grosse */
  {const p0=warp(U,V),p1=warp(U+s,V),p2=warp(U,V+s),p3=warp(U+s,V+s);
   const d=Math.max(Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),Math.hypot(p2[0]-p0[0],p2[1]-p0[1]),Math.hypot(p3[0]-p0[0],p3[1]-p0[1]));
   const cx=(p0[0]+p1[0]+p2[0]+p3[0])/4,cy=(p0[1]+p1[1]+p2[1]+p3[1])/4;
   let near=false;for(const sr of SR){if(Math.hypot(cx-(sr.x0+sr.dx),cy-(sr.y0+sr.dy))<0.16){near=true;break}}
   const minD=spike?0.009:(near?0.014:0.042);
   if(d<minD)return false}
  const h=s/2,e=Math.max(Math.abs(hh(U+h,V+h)-(H[0]+H[1]+H[2]+H[3])/4),Math.abs(hh(U+h,V)-(H[0]+H[1])/2),Math.abs(hh(U+s,V+h)-(H[1]+H[2])/2),Math.abs(hh(U+h,V+s)-(H[2]+H[3])/2),Math.abs(hh(U,V+h)-(H[3]+H[0])/2));
  if(e>(spike?tol*0.55:tol))return true;const C=[c.a,c.b,c.c,c.d].map(col);let m=0;for(let t=0;t<4;t++)for(let u=t+1;u<4;u++)m=Math.max(m,Math.abs(C[t][0]-C[u][0])+Math.abs(C[t][1]-C[u][1])+Math.abs(C[t][2]-C[u][2]));return m>.3};
 for(let d=0;d<(H.dqOn()?1:3);d++){const N=[];let ex=0;for(const c of L){if(c.s>1&&L.length+ex<CAP&&bad(c)){const s=c.s/2;N.push(mk(c.U,c.V,s),mk(c.U+s,c.V,s),mk(c.U+s,c.V+s,s),mk(c.U,c.V+s,s));ex+=3}else N.push(c)}L=N}
 for(let k=0;k<XN.length;k++)col(k);
 const g=(U,V)=>VM.get(key(U,V)),poly=c=>{const{U,V,s}=c,P=[];for(let t=0;t<s;t++){const i=g(U+t,V);if(i!==undefined)P.push(i)}for(let t=0;t<s;t++){const i=g(U+s,V+t);if(i!==undefined)P.push(i)}for(let t=0;t<s;t++){const i=g(U+s-t,V+s);if(i!==undefined)P.push(i)}for(let t=0;t<s;t++){const i=g(U,V+s-t);if(i!==undefined)P.push(i)}return P};
 LF=L.map(c=>({a:c.a,b:c.b,c:c.c,d:c.d,P:poly(c)}));PX=new Float32Array(XN.length);PY=new Float32Array(XN.length);PD=new Float32Array(XN.length);
 BD=state.s3.polar?Array.from({length:97},(_,k)=>{const t=(state.s3.half?Math.PI:TAU)*k/96;return[Math.cos(t),Math.sin(t)]}):(state.s3.half?[[-1,0],[1,0],[1,1],[-1,1]]:[[-1,-1],[1,-1],[1,1],[-1,1]]);heights()}
const hm=m=>state.s3.lg?.9*state.s3.hs*Math.log1p(m)/Math.log1p(mmax):.9*state.s3.hs*m/mmax;
function heights(){const tm=mxA(MV);if(!H.holdv())mmax=tm;let lm=Math.max(.1,+(.8*tm).toPrecision(3));if(H.holdv())lm=Math.max(lm,state.s3.lv);$('lv').max=lm;$('p-lv').max=lm;if(state.s3.lv>lm)H.setLv(lm);HT=Array.from(MV,hm);QD=[];const L=[-.42,-.5,.76],Ln=Math.hypot(...L);
 for(const{a,b,c:c2,d,P}of LF){
  const d1=[XN[c2]-XN[a],YN[c2]-YN[a],HT[c2]-HT[a]],d2=[XN[d]-XN[b],YN[d]-YN[b],HT[d]-HT[b]];let nx=d1[1]*d2[2]-d1[2]*d2[1],ny=d1[2]*d2[0]-d1[0]*d2[2],nz=d1[0]*d2[1]-d1[1]*d2[0];const nn=Math.hypot(nx,ny,nz)||1;if(nz<0){nx=-nx;ny=-ny;nz=-nz}
  const sh=.62+.38*Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/(nn*Ln)),k=[0,1,2].map(t=>Math.round((CL[a][t]+CL[b][t]+CL[c2][t]+CL[d][t])/4*255*sh));
  const q={a,b,c:c2,d,P,k,sh,n:[nx/nn,ny/nn,nz/nn]};if(!g3){q.mn=Math.min(...P.map(t=>MV[t]));q.mx=Math.max(...P.map(t=>MV[t]));q.col=`rgb(${k})`;q.gh=`rgba(${k},.3)`}QD.push(q)}M3.dirty=true}
let _cc=null,_cq=null,_cl=null;
function contour(){if(_cc&&_cq===QD&&_cl===state.s3.lv)return _cc;const o=[];for(const q of QD){const V=q.P,E=[];for(let e=0;e<V.length;e++){const p=V[e],r=V[(e+1)%V.length],A=MV[p],B=MV[r];if((A<state.s3.lv)!==(B<state.s3.lv)){const t=(state.s3.lv-A)/(B-A);E.push([XN[p]+t*(XN[r]-XN[p]),YN[p]+t*(YN[r]-YN[p])])}}
 for(let t=0;t+1<E.length;t+=2)o.push(E[t],E[t+1])}_cc=o;_cq=QD;_cl=state.s3.lv;return o}
function setCam(){
 CW=sc.width;CH=sc.height;cyw=Math.cos(state.s3.yaw);syw=Math.sin(state.s3.yaw);cpt=Math.cos(state.s3.pitch);spt=Math.sin(state.s3.pitch);
 const isFS = document.fullscreenElement===$('w3') || $('w3').classList.contains('is-fullscreen');
 const isMobile = window.innerWidth <= 900 || ('ontouchstart' in window);
 const pOpen = $('surf-panel').classList.contains('open') || $('coeffs-panel').classList.contains('open');
  const xOffset = (isFS && isMobile && pOpen && CW > CH) ? CW * 0.22 : 0;
 SS=state.s3.zoom*Math.min(CW,CH)*.36;
 return xOffset;
}
function proj(X,Y,Z, xOff=0){const x1=X*cyw-Y*syw,y1=X*syw+Y*cyw,z=Z-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,p=9/(9+d);return[CW/2 + xOff + (x1*p+.1)*SS,CH*.54-state.s3.yoff*CH-v*p*SS,d]}
let g3=null,P3={},B3={},M3={dirty:true,cs:null,n:0,np:0,nc:0,tl:[]},sgErr='',surfDirty=false;
const CU=['uCam','uScr','uYo','uDz','uBias'];
function initSG(){sgErr='';try{
 const g=sgl.getContext('webgl2',{antialias:true,alpha:true,depth:true,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true});
 if(!g){sgErr='WebGL2 non disponibile o solo software';return false}
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(x));return x},
  pr=(v,f,us)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p));const o={p};for(const k of us)o[k]=g.getUniformLocation(p,k);return o},
  vao=(st,at)=>{const b=g.createBuffer(),v=g.createVertexArray();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,b);at.forEach(([i,n,t,nm,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,nm,st,o)});return[b,v]};
 P3.m=pr(VSM,FSM,[...CU,'uLv','uA','uPass','uCol','uMk','uMc','uMw','uSm','uBase','uLU','uLD','uBU','uBD','uMat','uC3','uR3','uHs','uMm','uLg','uK','uKJ','uP','uVw','uRt','uUp','uSP','uST','uDP','uDT','uBP','uBT','uEP','uET','uIn','uWire','uWw']);P3.l=pr(VSL,FSL,[...CU,'uHw','uCol']);P3.w=pr(VSW,FSW,[...CU]);
 const mA=[[0,3,g.FLOAT,false,0],[1,1,g.FLOAT,false,12],[2,4,g.UNSIGNED_BYTE,true,16]],mB=[...mA,[3,2,g.SHORT,true,20],[4,4,g.SHORT,true,24]];
 [B3.m,B3.vm]=vao(32,mB);[B3.p,B3.vp]=vao(20,mA);[B3.c,B3.vc]=vao(32,[[0,3,g.FLOAT,false,0],[1,3,g.FLOAT,false,12],[2,2,g.FLOAT,false,24]]);
 [B3.w,B3.vw]=vao(24,[[0,3,g.FLOAT,false,0],[1,3,g.FLOAT,false,12]]);[B3.wd,B3.vwd]=vao(24,[[0,3,g.FLOAT,false,0],[1,3,g.FLOAT,false,12]]);
 g.bindVertexArray(null);g3=g;M3.dirty=true;M3.cs=null;M3.nw=0;M3.nwd=0;M3.densKey='';return true}
 catch(e){console.error(e);sgErr='shader 3D non compilato';g3=null;return false}}
/* poligono P (anche concavo: vicino alle radici la mesh è deformata) -> triangoli. Ventaglio da P[0] se tutti i triangoli hanno lo stesso verso, altrimenti ear clipping nel piano (X,Y). */
function triQ(P,out){const n=P.length,a0=P[0];let A=0;
 for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=XN[a]*YN[b]-XN[b]*YN[a]}
 const sg=A>=0?1:-1,cr=(a,b,c)=>((XN[b]-XN[a])*(YN[c]-YN[a])-(XN[c]-XN[a])*(YN[b]-YN[a]))*sg;
 let ok=true;for(let j=1;j<n-1;j++)if(cr(a0,P[j],P[j+1])<-1e-18){ok=false;break}
 if(ok){for(let j=1;j<n-1;j++)out.push(a0,P[j],P[j+1]);return}
 const I=P.slice();
 while(I.length>3){const m=I.length;let e=-1;
  for(let i=0;i<m&&e<0;i++){const a=I[(i+m-1)%m],b=I[i],c=I[(i+1)%m];if(cr(a,b,c)<=1e-18)continue;
   let f=true;for(let k=0;k<m;k++){const p=I[k];if(p===a||p===b||p===c)continue;if(cr(a,b,p)>=-1e-18&&cr(b,c,p)>=-1e-18&&cr(c,a,p)>=-1e-18){f=false;break}}
   if(f)e=i}
  if(e<0){let bv=-Infinity;for(let i=0;i<m;i++){const v=cr(I[(i+m-1)%m],I[i],I[(i+1)%m]);if(v>bv){bv=v;e=i}}}
  out.push(I[(e+m-1)%m],I[e],I[(e+1)%m]);I.splice(e,1)}
 out.push(I[0],I[1],I[2])}
/* mesh -> buffer GPU: triangoli del poligono P del quad (include i nodi sospesi, mesh senza crepe); vertici non condivisi perché il colore è piatto per quad come nel vecchio disegno.
   I triangoli sono raggruppati in 8x8 tessere in (X,Y): servono solo a ordinare da lontano a vicino la passata trasparente. */
function glMesh(){M3.dirty=false;const n=QD.length,TN=8,T2=TN*TN,tri=M3.tra||(M3.tra=[]);tri.length=0;
 if(!M3.qn||M3.qn.length<n)M3.qn=new Int32Array(Math.ceil(n*1.3)+16);
 const qn=M3.qn;for(let i=0;i<n;i++){const s0=tri.length;triQ(QD[i].P,tri);qn[i]=(tri.length-s0)/3}
 const nt=tri.length/3;
 if(!M3.qt||M3.qt.length<n)M3.qt=new Uint8Array(Math.ceil(n*1.3)+16);
 const qt=M3.qt,cnt=new Int32Array(T2),zs=new Float64Array(T2),zn=new Int32Array(T2),tc=v=>Math.min(TN-1,Math.max(0,Math.floor((v+1)/2*TN)));
 for(let i=0;i<n;i++){const q=QD[i],t=tc(XN[q.a]/2+XN[q.c]/2)+TN*tc(YN[q.a]/2+YN[q.c]/2);qt[i]=t;cnt[t]+=qn[i];zs[t]+=HT[q.a];zn[t]++}
 const pw=new Int32Array(T2);let s=0;M3.tl=[];
 for(let t=0;t<T2;t++){pw[t]=s*3;if(cnt[t])M3.tl.push({f:s*3,c:cnt[t]*3,x:((t%TN)+.5)/TN*2-1,y:(Math.floor(t/TN)+.5)/TN*2-1,z:zs[t]/zn[t],d:0});s+=cnt[t]}
 const nv=nt*3,need=nv*32;if(!M3.ab||M3.ab.byteLength<need)M3.ab=new ArrayBuffer((Math.ceil(need*1.25/4)+5)*4);
 const f=new Float32Array(M3.ab),u=new Uint8Array(M3.ab),s16=new Int16Array(M3.ab),q15=v=>Math.round(Math.max(-1,Math.min(1,v))*32767);let o=0,k,ti=0,shq=0,nq=[0,0,0];
 /* 32 byte/vertice: x,y,z,|f| (float) · RGBA8 piatto per quad · direzione di fase unitaria (int16) · normale piatta del quad e fattore d’ombra del quad (int16) */
 const put=id=>{const b=o*8,c=o*32+16,s=o*16+10;f[b]=XN[id];f[b+1]=YN[id];f[b+2]=HT[id];f[b+3]=MV[id];u[c]=k[0];u[c+1]=k[1];u[c+2]=k[2];u[c+3]=255;
  s16[s]=q15(PV[2*id]);s16[s+1]=q15(PV[2*id+1]);s16[s+2]=nq[0];s16[s+3]=nq[1];s16[s+4]=nq[2];s16[s+5]=shq;o++};
 for(let i=0;i<n;i++){const t=qt[i],e=ti+qn[i]*3;k=QD[i].k;shq=q15(QD[i].sh);nq=QD[i].n.map(q15);o=pw[t];for(;ti<e;ti++)put(tri[ti]);pw[t]=o}
 g3.bindBuffer(g3.ARRAY_BUFFER,B3.m);g3.bufferData(g3.ARRAY_BUFFER,u.subarray(0,need),g3.DYNAMIC_DRAW);M3.n=nv;
 const pf=new Float32Array(BD.length*5);BD.forEach((p,i)=>{pf[i*5]=p[0];pf[i*5+1]=p[1]});
 g3.bindBuffer(g3.ARRAY_BUFFER,B3.p);g3.bufferData(g3.ARRAY_BUFFER,pf,g3.STATIC_DRAW);M3.np=BD.length;
 /* spigoli unici per wireframe a linee (stile Three.js MeshBasic wireframe) */
 {const seen=new Set(),edges=[],minL2=0.0025*0.0025;
  for(let t=0;t<nt;t++){const a=tri[t*3],b=tri[t*3+1],cc=tri[t*3+2];
   for(const[i,j]of[[a,b],[b,cc],[cc,a]]){const k=i<j?i+','+j:j+','+i;if(seen.has(k))continue;seen.add(k);
    const dx=XN[i]-XN[j],dy=YN[i]-YN[j],dz=HT[i]-HT[j];if(dx*dx+dy*dy+dz*dz*0.25<minL2)continue;edges.push(i,j)}}
  const ne=edges.length,need=ne*6;if(!M3.wb||M3.wb.length<need)M3.wb=new Float32Array(Math.ceil(need*1.25)+24);
  const w=M3.wb,P=PH[state.s3.pph];let o=0;
  for(let e=0;e<ne;e++){const id=edges[e];
   w[o++]=XN[id];w[o++]=YN[id];w[o++]=HT[id];
   const px=PV[2*id],py=PV[2*id+1],ph=((Math.atan2(py,px)/TAU)+1)%1,x=ph*32,i0=Math.min(32,x|0),i1=Math.min(32,i0+1),f=x-i0,c0=P[i0],c1=P[i1];
   w[o++]=c0[0]+(c1[0]-c0[0])*f;w[o++]=c0[1]+(c1[1]-c0[1])*f;w[o++]=c0[2]+(c1[2]-c0[2])*f}
  g3.bindBuffer(g3.ARRAY_BUFFER,B3.w);g3.bufferData(g3.ARRAY_BUFFER,w.subarray(0,need),g3.DYNAMIC_DRAW);M3.nw=ne}
}
/* curva di livello |f| = quota: segmenti allargati nel vertex shader (6 vertici per segmento); ricaricata solo se cambia contour() */
function glCont(cs){M3.cs=cs;const n=cs.length>>1,need=n*48;if(!M3.cf||M3.cf.length<need)M3.cf=new Float32Array(Math.ceil(need*1.25)+48);
 const f=M3.cf,SD=[[-1,0],[1,0],[-1,1],[1,0],[1,1],[-1,1]];let o=0;
 for(let i=0;i<n;i++){const A=cs[2*i],B=cs[2*i+1];for(const s of SD){f[o++]=A[0];f[o++]=A[1];f[o++]=0;f[o++]=B[0];f[o++]=B[1];f[o++]=0;f[o++]=s[0];f[o++]=s[1]}}
 g3.bindBuffer(g3.ARRAY_BUFFER,B3.c);g3.bufferData(g3.ARRAY_BUFFER,f.subarray(0,need),g3.DYNAMIC_DRAW);M3.nc=n*6}

/* Wireframe denso (stile POC): griglia polare triangolata + raggi/anelli passanti per ogni radice */
function densWire(){
 const g=g3,NR0=80,NA0=160;
 /* angoli e raggi obbligatori: radici nel dominio (rispetto al centro della vista) */
 const angs=new Set(),rads=new Set([0,1]);
 for(let k=0;k<=NA0;k++)angs.add(k/NA0);
 for(let k=0;k<=NR0;k++)rads.add(k/NR0);
 if(typeof getAnalysis().roots!=='undefined'&&getAnalysis().roots)for(const r of getAnalysis().roots){
  const dx=r[0]-state.s3.cx3,dy=r[1]-state.s3.cy3,rr=Math.hypot(dx,dy)/state.s3.R;
  if(!(rr>=0)||!isFinite(rr))continue;
  if(rr<=1.001){rads.add(Math.min(1,Math.max(0,rr)));angs.add(((Math.atan2(dy,dx)/TAU)+1)%1)}
 }
 const A=[...angs].sort((a,b)=>a-b),Rd=[...rads].sort((a,b)=>a-b);
 /* chiudi l'anello angolare */
 if(A.length<2||A[0]>1e-12)A.unshift(0);if(A[A.length-1]<1-1e-12)A.push(1);
 const NA=A.length-1,NR=Rd.length-1,stride=NA+1,nV=(NR+1)*stride;
 const pos=new Float32Array(nV*3),col=new Float32Array(nV*3),P=PH[state.s3.pph];
 for(let i=0;i<=NR;i++){
  const s=Rd[i];
  for(let a=0;a<=NA;a++){
   const th=A[a]*TAU,rr=s*state.s3.R,x=state.s3.cx3+rr*Math.cos(th),y=state.s3.cy3+rr*Math.sin(th);
   const f=F(x,y),mag=Math.hypot(f[0],f[1]),h=hm(mag);
   const b=(i*stride+a)*3;
   pos[b]=(x-state.s3.cx3)/state.s3.R;pos[b+1]=state.s3.half?Math.max(0,(y-state.s3.cy3)/state.s3.R):(y-state.s3.cy3)/state.s3.R;pos[b+2]=h;
   const ph=((Math.atan2(f[1],f[0])/TAU)+1)%1,xx=ph*32,i0=Math.min(32,xx|0),i1=Math.min(32,i0+1),fr=xx-i0,c0=P[i0],c1=P[i1];
   let rc=c0[0]+(c1[0]-c0[0])*fr,gc=c0[1]+(c1[1]-c0[1])*fr,bc=c0[2]+(c1[2]-c0[2])*fr;
   rc=Math.min(1,rc*1.12+.04);gc=Math.min(1,gc*1.12+.04);bc=Math.min(1,bc*1.12+.04);
   col[b]=rc;col[b+1]=gc;col[b+2]=bc;
  }
 }
 /* 3 spigoli per cella triangolata: radiale, angolare, diagonale (come wireframe Three.js su due triangoli) */
 const need=NR*NA*3*12+NA*12;if(!M3.db||M3.db.length<need)M3.db=new Float32Array(Math.ceil(need*1.25)+64);
 const w=M3.db;let o=0;
 const push=(i,j)=>{const bi=i*3,bj=j*3;
  w[o++]=pos[bi];w[o++]=pos[bi+1];w[o++]=pos[bi+2];w[o++]=col[bi];w[o++]=col[bi+1];w[o++]=col[bi+2];
  w[o++]=pos[bj];w[o++]=pos[bj+1];w[o++]=pos[bj+2];w[o++]=col[bj];w[o++]=col[bj+1];w[o++]=col[bj+2]};
 for(let i=0;i<NR;i++)for(let a=0;a<NA;a++){
  const v00=i*stride+a,v10=(i+1)*stride+a,v01=i*stride+(a+1),v11=(i+1)*stride+(a+1);
  push(v00,v10);push(v00,v01);push(v00,v11); /* diagonale → aspetto a triangoli del POC */
 }
 for(let a=0;a<NA;a++)push(NR*stride+a,NR*stride+(a+1));
 g.bindBuffer(g.ARRAY_BUFFER,B3.wd);g.bufferData(g.ARRAY_BUFFER,w.subarray(0,o),g.DYNAMIC_DRAW);M3.nwd=o/6;
 M3.densKey=state.poly.version+'|'+state.s3.R+'|'+state.s3.cx3+'|'+state.s3.cy3+'|'+state.s3.pph+'|'+state.s3.hs+'|'+state.s3.lg+'|'+mmax+'|'+state.s3.half+'|'+(getAnalysis().roots?getAnalysis().roots.length:0);
}

function glSurf(xOff){const g=g3;if(M3.dirty)glMesh();const cs=contour();if(cs!==M3.cs)glCont(cs);
 const zc=hm(state.s3.lv),cam=P=>{g.uniform4f(P.uCam,cyw,syw,cpt,spt);g.uniform4f(P.uScr,CW,CH,SS,xOff);g.uniform1f(P.uYo,state.s3.yoff)};
 g.viewport(0,0,sgl.width,sgl.height);g.depthMask(true);if(state.s3.gfx.MAT===2||state.s3.gfx.MAT===3){g.clearColor(0.04,0.05,0.08,1);}else{g.clearColor(0,0,0,0);}g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.depthMask(true);
 let m=P3.m;g.useProgram(m.p);cam(m);g.uniform1f(m.uLv,state.s3.lv);g.uniform1f(m.uA,1);g.uniform1f(m.uDz,0);g.uniform1f(m.uBias,0);
 {const mk=PMK();g.uniform1f(m.uMk,mk?mk.n:0);g.uniform1f(m.uMw,dpr);g.uniform3fv(m.uMc,mk?mk.c:[0,0,0]);
  const wf=state.s3.gfx.MAT===2||state.s3.gfx.MAT===3,sm=!wf&&state.s3.gfx.SMO&&pixOK(),eU=!wf&&!!state.s3.gfx.LU,eD=!wf&&!!state.s3.gfx.LD,eBU=!wf&&!!state.s3.gfx.SXU,eBD=!wf&&!!state.s3.gfx.SXD,lit=!wf&&(eU||eD||eBU||eBD||state.s3.gfx.MAT===1);
  g.uniform1i(m.uWire,wf?1:0);g.uniform1f(m.uWw,1.25*dpr);
  g.uniform1i(m.uSm,sm?1:0);g.uniform1i(m.uLU,eU?1:0);g.uniform1i(m.uLD,eD?1:0);g.uniform1i(m.uBU,eBU?1:0);g.uniform1i(m.uBD,eBD?1:0);g.uniform1i(m.uMat,state.s3.gfx.MAT===1?1:0);
  g.uniform4f(m.uIn,dim(state.s3.gfx.IU),dim(state.s3.gfx.ID),dim(state.s3.gfx.IBU),dim(state.s3.gfx.IBD));
  if(sm||lit){g.uniform1i(m.uBase,state.pl.mode==='dom'?0:1);g.uniform2f(m.uC3,state.s3.cx3,state.s3.cy3);g.uniform1f(m.uR3,state.s3.R);g.uniform1f(m.uHs,state.s3.hs);g.uniform1f(m.uMm,mmax);g.uniform1f(m.uLg,state.s3.lg?1:0);
   g.uniform1fv(m.uK,new Float32Array(state.poly.K));g.uniform1fv(m.uKJ,new Float32Array(state.poly.KJ));g.uniform3fv(m.uP,new Float32Array(PH[state.s3.pph].flat()));
   g.uniform3f(m.uVw,-syw*cpt,-cyw*cpt,spt);g.uniform3f(m.uRt,cyw,-syw,0);g.uniform3f(m.uUp,spt*syw,spt*cyw,cpt);
   if(eU||eD||eBU||eBD){const l=lights();g.uniform3fv(m.uSP,l.sp);g.uniform3fv(m.uST,l.st);g.uniform3fv(m.uDP,l.dp);g.uniform3fv(m.uDT,l.dt);g.uniform3fv(m.uBP,l.bp);g.uniform3fv(m.uBT,l.bt);g.uniform3fv(m.uEP,l.ep);g.uniform3fv(m.uET,l.et)}}}
 /* 1) opaca / wireframe linee (T1.2: spenta con s3.showSurf=false) */
 if(state.s3.showSurf!==false){if(state.s3.gfx.MAT===2||state.s3.gfx.MAT===3){
  if(state.s3.gfx.MAT===3){const key=state.poly.version+'|'+state.s3.R+'|'+state.s3.cx3+'|'+state.s3.cy3+'|'+state.s3.pph+'|'+state.s3.hs+'|'+state.s3.lg+'|'+mmax+'|'+state.s3.half+'|'+(getAnalysis().roots?getAnalysis().roots.length:0);if(M3.densKey!==key||!M3.nwd)densWire();
   m=P3.w;g.useProgram(m.p);cam(m);g.bindVertexArray(B3.vwd);g.drawArrays(g.LINES,0,M3.nwd)}
  else{m=P3.w;g.useProgram(m.p);cam(m);g.bindVertexArray(B3.vw);g.drawArrays(g.LINES,0,M3.nw)}
  m=P3.m;g.useProgram(m.p);cam(m)}
 else{g.bindVertexArray(B3.vm);g.uniform1i(m.uPass,state.s3.upm==='full'?2:0);g.drawArrays(g.TRIANGLES,0,M3.n)}}
 /* 2) piano a quota |f| (grigio .26) e suo contorno, senza scrivere la profondità */
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
 if(state.s3.showQP!==false){g.bindVertexArray(B3.vp);g.uniform1i(m.uPass,3);g.uniform1f(m.uDz,zc);g.uniform4f(m.uCol,.5,.5,.5,.26);g.drawArrays(g.TRIANGLE_FAN,0,M3.np);
 g.uniform4f(m.uCol,.431,.424,.408,.9);g.drawArrays(g.LINE_LOOP,0,M3.np)}
 /* 3) curva di livello: bordo bianco 4.5 px + nucleo scuro 2.4 px, con leggero bias di profondità verso la camera */
 if(M3.nc&&state.s3.showQP!==false){m=P3.l;g.useProgram(m.p);cam(m);g.uniform1f(m.uDz,zc);g.uniform1f(m.uBias,.004);g.bindVertexArray(B3.vc);
  for(const[w,c]of[[4.5,1],[2.4,.067]]){g.uniform1f(m.uHw,w*dpr/2);g.uniform4f(m.uCol,c,c,c,1);g.drawArrays(g.TRIANGLES,0,M3.nc)}}
 /* 4) sopra quota trasparente (alpha .3): tessere ordinate da lontano a vicino, test di profondità contro la parte opaca */
 if(state.s3.showSurf!==false&&state.s3.upm==='gh'&&state.s3.gfx.MAT!==2&&state.s3.gfx.MAT!==3){m=P3.m;g.useProgram(m.p);g.uniform1i(m.uPass,1);g.uniform1f(m.uA,.3);g.uniform1f(m.uDz,0);g.bindVertexArray(B3.vm);
  const T=M3.tl;for(const t of T){const y1=t.x*syw+t.y*cyw;t.d=y1*cpt-(t.z-.5)*spt}T.sort((a,b)=>b.d-a.d);for(const t of T)g.drawArrays(g.TRIANGLES,t.f,t.c)}
 g.bindVertexArray(null)}
function drawSurf(){surfDirty=false;if(!g3){H.drawSurf2D();return}const xOff=setCam();H.drawSurf2D('bg');glSurf(xOff);H.drawSurf2D('fg');if(state.s3.gfx.LMK)lightMark(xOff)}
function lightMark(xOff){const L=lights(),u=dpr,Vw=[-syw*cpt,-cyw*cpt,spt],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]],nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),
 items=[[0,L.sp,L.st,state.s3.gfx.LU&&state.s3.gfx.IU>0,'#ffe08a'],[1,L.bp,L.bt,state.s3.gfx.SXU&&state.s3.gfx.IBU>0,'#ffe08a'],[0,L.dp,L.dt,state.s3.gfx.LD&&state.s3.gfx.ID>0,'#8ec8ff'],[1,L.ep,L.et,state.s3.gfx.SXD&&state.s3.gfx.IBD>0,'#8ec8ff']].map(it=>({it,z:proj(it[1][0],it[1][1],it[1][2],xOff)[2]})).sort((a,b)=>b.z-a.z);
 sf.save();sf.lineJoin='round';
 for(const{it:[kind,S,T,on,col],z}of items){const d=nrm(add(T,S,-1)),ref=Math.abs(d[2])>.9?[1,0,0]:[0,0,1],e1=nrm(crs(d,ref)),e2=crs(d,e1),k=u/(SS*9/(9+z)),c=rgb(col);
  const faces=[];/* {pts, n, base?} */
  if(kind===0){const Lc=15*k,r=6.5*k,N=14,A=add(S,d,-Lc/2),C=add(S,d,Lc/2),B=[];for(let i=0;i<N;i++){const t=2*Math.PI*i/N;B.push(add(add(C,e1,r*Math.cos(t)),e2,r*Math.sin(t)))}
   for(let i=0;i<N;i++){const tm=2*Math.PI*(i+.5)/N,rad=add([0,0,0],e1,Math.cos(tm));faces.push({p:[A,B[i],B[(i+1)%N]],n:nrm(add(add([0,0,0],add(rad,e2,Math.sin(tm)),Lc),d,-r))})}
   faces.push({p:B,n:d,w:1})}
  else{const D=12*k,hf=8*k,hb=4*k,Cf=add(S,d,D/2),Cb=add(S,d,-D/2),sg=[[-1,-1],[1,-1],[1,1],[-1,1]],F=sg.map(([a,b])=>add(add(Cf,e1,a*hf),e2,b*hf)),Kb=sg.map(([a,b])=>add(add(Cb,e1,a*hb),e2,b*hb));
   for(let i=0;i<4;i++){const j=(i+1)%4,o=add(add([0,0,0],e1,(sg[i][0]+sg[j][0])/2),e2,(sg[i][1]+sg[j][1])/2);faces.push({p:[Kb[i],Kb[j],F[j],F[i]],n:nrm(add(add([0,0,0],o,D),d,-(hf-hb)))})}
   faces.push({p:F,n:d,w:1});faces.push({p:Kb,n:add([0,0,0],d,-1),b:1})}
  sf.globalAlpha=on?1:.4;
  for(const f of faces){if(dot(f.n,Vw)<=0)continue;const sh=.55+.45*Math.max(0,dot(f.n,Vw)),fc=f.w?[255,255,255]:c.map(v=>Math.round(v*(f.b?.6:1)*sh));
   sf.beginPath();f.p.forEach((q,i)=>{const a=proj(q[0],q[1],q[2],xOff);i?sf.lineTo(a[0],a[1]):sf.moveTo(a[0],a[1])});sf.closePath();sf.fillStyle=`rgb(${fc[0]},${fc[1]},${fc[2]})`;sf.fill();sf.strokeStyle='rgba(0,0,0,.6)';sf.lineWidth=u;sf.stroke()}}
 sf.restore()}
/* proiezione CPU di tutti i vertici: serve solo a pick() (tasto destro / pressione lunga) */
function projAll(){const xOff=setCam();for(let k=0;k<XN.length;k++){const X=XN[k],Y=YN[k],x1=X*cyw-Y*syw,y1=X*syw+Y*cyw,z=HT[k]-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,p=9/(9+d);PX[k]=CW/2+xOff+(x1*p+.1)*SS;PY[k]=CH*.54-state.s3.yoff*CH-v*p*SS;PD[k]=d}}
function calibOff(){if(typeof HT==='undefined'||!HT||!HT.length)return 0;setCam();let c=1e9,e=-1e9,top=0,zl=0;
 const add=(X,Y,Z)=>{const y1=X*syw+Y*cyw,z=Z-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,ww=-v*9/(9+d);if(ww<c)c=ww;if(ww>e)e=ww};
 for(let k=0;k<HT.length;k++){if(HT[k]>top)top=HT[k];add(XN[k],YN[k],HT[k])}
 for(const p of BD)add(p[0],p[1],0);
 if(state.s3.showR&&Math.abs(state.s3.cy3)<=state.s3.R)for(let k=0;k<=40;k++){const x=-1+k/20,f=F(state.s3.cx3+x*state.s3.R,0)[0],h=f<0?-hm(-f):hm(f);if(h<zl)zl=h;add(x,-state.s3.cy3/state.s3.R,h)}
 add(-1.18,0,zl);add(-1.18,0,top+.14);
 return Math.round(Math.max(-.5,Math.min(.5,.04+(c+e)/2*SS/CH))*100)/100}
function setOff(v){state.s3.yoff=Math.max(-.5,Math.min(.5,v));$('p-off').value=state.s3.yoff;$('p-offv').textContent=state.s3.yoff.toFixed(2);drawSurf()}
function scr2n(cx,cy){const xo=setCam(),r=sc.getBoundingClientRect(),sx=(cx-r.left)*sc.width/r.width,sy=(cy-r.top)*sc.height/r.height,zz=-.5,a=(sx-CW/2-xo)/SS-.1,b=(CH*.54-state.s3.yoff*CH-sy)/SS,den=b*cpt/9-spt;if(Math.abs(den)<1e-4)return null;const y1=(zz*cpt+b*zz*spt/9-b)/den,w=1+(y1*cpt-zz*spt)/9;if(!(w>.05))return null;const x1=a*w;return[x1*cyw+y1*syw,-x1*syw+y1*cyw]}
function pick(cx,cy){if(g3)projAll();const r=sc.getBoundingClientRect(),mx=(cx-r.left)*sc.width/r.width,my=(cy-r.top)*sc.height/r.height;let best=1e9,hit=null;
 for(const q of QD)for(let t=1;t<q.P.length-1;t++){const i=q.P[0],j=q.P[t],k=q.P[t+1],x1=PX[i],y1=PY[i],x2=PX[j],y2=PY[j],x3=PX[k],y3=PY[k],den=(y2-y3)*(x1-x3)+(x3-x2)*(y1-y3);if(!den)continue;
  const l1=((y2-y3)*(mx-x3)+(x3-x2)*(my-y3))/den,l2=((y3-y1)*(mx-x3)+(x1-x3)*(my-y3))/den,l3=1-l1-l2;if(l1<-1e-9||l2<-1e-9||l3<-1e-9)continue;
  const d=l1*PD[i]+l2*PD[j]+l3*PD[k];if(d<best){best=d;hit=[state.s3.cx3+(l1*XN[i]+l2*XN[j]+l3*XN[k])*state.s3.R,state.s3.cy3+(l1*YN[i]+l2*YN[j]+l3*YN[k])*state.s3.R]}}
 return hit}

/* ---- vista e servizio (contratto, §6): pick(clientX, clientY) -> [re, im] sulla superficie o null; rebuild() ricostruisce mesh e ridisegna ---- */
function mount(ctx){H=ctx.host;sc=$('surf');sf=sc.getContext('2d');sgl=$('surfGL');
 sgl.addEventListener('webglcontextlost',e=>{e.preventDefault();g3=null;H.setGL3(false,'contesto WebGL perso');if(XN){heights();H.size()}});
 sgl.addEventListener('webglcontextrestored',()=>{if(initSG()){H.setGL3(true);if(XN){heights();H.size()}}})}
registerView('surface3d',{mount,resize(){},draw(){}});
provide('surface3d',{pick,rebuild(){build();drawSurf()}});

/* T1.2: fascio di sezioni parallele al piano di sezione. N piani per lato (5–40, default 15) a passo Δ = R/(N+1): il più esterno (a N·Δ) resta dentro la finestra. */
export const beamN=v=>{const n=Math.round(parseFloat(v));return isFinite(n)?Math.max(5,Math.min(40,n)):15};
export const beamStep=(R,N)=>R/(N+1);
/* tratto [ta,tb] della retta z(t)=u·(t+i·d), u=(c,s), dentro la finestra 3D di centro (cx,cy) e raggio/semilato R: disco (polar) o quadrato; con half solo Im z ≥ cy. null se non la attraversa. */
export function beamChord(c,s,d,cx,cy,R,polar,half){let a=-Infinity,b=Infinity;
 if(polar){const o=-cx*s+cy*c-d;if(!(Math.abs(o)<R))return null;const w=Math.sqrt(R*R-o*o),t0=cx*c+cy*s;a=t0-w;b=t0+w}
 else for(const[o,v,lo,hi]of[[-d*s,c,cx-R,cx+R],[d*c,s,cy-R,cy+R]]){if(Math.abs(v)<1e-12){if(o<lo||o>hi)return null}else{const p=(lo-o)/v,q=(hi-o)/v;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}}
 if(half){const o=d*c;if(Math.abs(s)<1e-12){if(o<cy)return null}else{const p=(cy-o)/s;if(s>0)a=Math.max(a,p);else b=Math.min(b,p)}}
 return a<b?[a,b]:null}

export const legacyBridge={build,heights,drawSurf,hm,contour,setCam,proj,initSG,hasGL:()=>!!g3,glErr:()=>sgErr,hasMesh:()=>!!XN,setDpr:v=>{dpr=v},
 geo:()=>({XN,YN,HT,MV,QD,BD,PX,PY,PD,mmax}),cam:()=>({CW,CH,cyw,syw,cpt,spt,SS}),mmax:()=>mmax,
 markDirty:()=>{surfDirty=true},isDirty:()=>surfDirty,resetDens:()=>{M3.densKey=''},
 pickProbe:e=>{if(state.pl.mode!=='new')return;const h=pick(e.clientX,e.clientY);if(h){state.pl.probe=h;state.pl.START=h.slice();H.probeUpdate()}},scr2n,setOff,calibOff};
