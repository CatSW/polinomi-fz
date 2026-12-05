/**
 * views/section/section.js — vista «section»: piano di sezione z(t)=u·(t+i·d) e grafico lungo la sezione (asse reale se d=0, θ=0°).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: possiede state.sec; disegna Re f, Im f, |f| e arg f lungo la retta, cursore, zoom/pan e pannello di configurazione; serve 3D e piano in sola lettura.
 *   Transitorio (finché plane, surface3d e main.js non sono estratti): legacyBridge e host (css, tf, ticks, fmt, curItems, curHTML, eolFix, drawPlan, drawSurf);
 *   resize() è vuoto perché la dimensione dei canvas la fissa ancora il legacy; draw() resta sincrono come drawReal().
 * @reads: poly.K, poly.KJ, poly.version, analisi (radici, estremi reali), s3.R/cx3/cy3, pl.vcx/vcy/vs  @writes: sec.* (SECV, SM, SD, STH, SRE, SIM, SP, rzoom, rx)
 * @emits: nessuno  @listens: nessuno
 * @provides: section {plane, curve3D}  @uses: legacyView (ponte transitorio: checkbox #p-sc)
 * Persistenza (T4.5): registra la fetta «view.sec» (chiavi sectionVisible, section, sectionView); fasi: visibile, vista, sezione.
 * Import: kernel (registerView, provide, $), state (state, getAnalysis), poly-math (F, coList, rtsC)
 * Id DOM posseduti: wr, rl, rz, rcur, rcur2, ranote, toggle-sec, close-sec, sec-* (sec-panel, sec-A, sec-B, sec-d, sec-dv, sec-th, sec-thv, sec-rs, sec-re, sec-im, sec-mode, sec-tt, sec-msg), sp0-1, sx0-1, sy0-1, vx0-1, vy0-1
 * Export: legacyBridge (transitorio)
 * Test: tests/unit/section.test.mjs
 */
import {$, registerView, provide, registerPersist, use} from '../../core/kernel.js';
import {state, getAnalysis} from '../../core/state.js';
import {F as evalF, coList, rtsC} from '../../core/poly-math.js';

let SOV=null;
const pcur=()=>SOV||state.poly,rtcur=()=>SOV?SOV.RT:getAnalysis().roots,cxcur=()=>SOV?SOV.CX:getAnalysis().crit.realExtrema;

/* ---- ponte transitorio verso il legacy: host (iniettato al mount), dpr (lo fissa il legacy in size()), costanti duplicate da unificare in shared/palette ---- */
let H=null,rl=null,rg=null,dpr=1;
const TAU=Math.PI*2,RED='#ff1a1a',CRED='#d62728',CBLUE='#2f6fd6',CGRN='#2ca02c';
const css=v=>H.css(v),tf=v=>H.tf(v),ticks=(a,b)=>H.ticks(a,b),fmt=c=>H.fmt(c),curItems=(x,y,f,tz)=>H.curItems(x,y,f,tz),curHTML=a=>H.curHTML(a),eolFix=e=>H.eolFix(e);
const F=(x,y)=>{const p=SOV||state.poly;return evalF(p.K,p.KJ,x,y)};
let RG=null,RTZ=0,RCP=null,RMB=.75,_modb='',RH2=0;


/* ---- Asse reale: caratteristiche (zeri di Re f, estremi di |f|), intervallo automatico, frecce sugli zeri della sola parte reale (1.3) ---- */
const RKAPPA=6,SECC='#d100d1';
let SBAD=false,SMSG='';

/* ---- Piano di sezione (1.4): retta z(t)=u·(t+i·d), u=exp(iθ). d=0, θ=0° = asse reale ---- */
const secId=()=>state.sec.SD===0&&state.sec.STH%360===0,secCS=()=>{const a=state.sec.STH*Math.PI/180;return[Math.cos(a),Math.sin(a)]},secP=t=>{const[c,s]=secCS();return[t*c-state.sec.SD*s,t*s+state.sec.SD*c]},secF=t=>{const p=secP(t);return F(p[0],p[1])},secT0=()=>{const[c,s]=secCS();return state.s3.cx3*c+state.s3.cy3*s},secTm=()=>{const[c,s]=secCS(),o=-state.s3.cx3*s+state.s3.cy3*c-state.sec.SD;return Math.abs(o)<state.s3.R?Math.sqrt(state.s3.R*state.s3.R-o*o):0};

function secClip(x0,x1,y0,y1){const[c,s]=secCS();let a=-1e9,b=1e9;for(const[o,d,lo,hi]of[[-state.sec.SD*s,c,x0,x1],[state.sec.SD*c,s,y0,y1]]){if(Math.abs(d)<1e-12){if(o<lo||o>hi)return null}else{const p=(lo-o)/d,q=(hi-o)/d;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}}return a<b?[a,b]:null}

function secRoots(){const[c,s]=secCS(),o=[];for(const r of getAnalysis().roots){const n=-r[0]*s+r[1]*c-state.sec.SD;if(Math.abs(n)<=1e-9*(1+Math.hypot(r[0],r[1])))o.push(r[0]*c+r[1]*s)}return o}

function secCoef(){const[c,s]=secCS(),wx=-state.sec.SD*s,wy=state.sec.SD*c,A=state.poly.K.slice(),B=state.poly.KJ.slice();for(let i=0;i<8;i++)for(let k=7;k>=i;k--){A[k]+=wx*A[k+1]-wy*B[k+1];B[k]+=wx*B[k+1]+wy*A[k+1]}
 let pr=1,pi=0;for(let k=0;k<9;k++){const a=A[k],b=B[k];A[k]=a*pr-b*pi;B[k]=a*pi+b*pr;const q=pr*c-pi*s;pi=pr*s+pi*c;pr=q}return[A,B]}

function secDrawPlan(pg,pc,X,Y,u){if(!state.sec.SECV)return;secBad(pg,u,8*u,8*u);const pp=Math.min(pc.width,pc.height)/(2*state.pl.vs),hx=pc.width/2/pp,hy=pc.height/2/pp,P=secClip(state.pl.vcx-hx,state.pl.vcx+hx,state.pl.vcy-hy,state.pl.vcy+hy);if(!P)return;const a=secP(P[0]),b=secP(P[1]),[c,s]=secCS();pg.save();pg.lineCap='round';
 for(const[w,col,d]of[[4.5,'rgba(0,0,0,.55)',[]],[2.4,SECC,[9*u,5*u]]]){pg.setLineDash(d);pg.lineWidth=w*u;pg.strokeStyle=col;pg.beginPath();pg.moveTo(X(a[0]),Y(a[1]));pg.lineTo(X(b[0]),Y(b[1]));pg.stroke()}
 pg.setLineDash([]);const zx=-state.sec.SD*s,zy=state.sec.SD*c,tl=9*u/pp;if(zx>=state.pl.vcx-hx&&zx<=state.pl.vcx+hx&&zy>=state.pl.vcy-hy&&zy<=state.pl.vcy+hy){pg.beginPath();pg.moveTo(X(zx+s*tl),Y(zy-c*tl));pg.lineTo(X(zx-s*tl),Y(zy+c*tl));pg.lineWidth=3.2*u;pg.strokeStyle=SECC;pg.stroke();
  pg.font=`600 ${11*u}px system-ui`;pg.textAlign='center';pg.textBaseline='middle';const lx=X(zx-s*tl*2.6),ly=Y(zy+c*tl*2.6);pg.lineWidth=3.2*u;pg.strokeStyle='rgba(0,0,0,.7)';pg.strokeText('t=0',lx,ly);pg.fillStyle='#fff';pg.fillText('t=0',lx,ly)}pg.restore()}

function secDraw3(sg,ln,tx,zc,u){if(!state.sec.SECV)return;secBad(sg,u,8*u,8*u);const P=secClip(state.s3.cx3-state.s3.R,state.s3.cx3+state.s3.R,state.s3.cy3-state.s3.R,state.s3.cy3+state.s3.R);if(!P)return;const nz=p=>[(p[0]-state.s3.cx3)/state.s3.R,(p[1]-state.s3.cy3)/state.s3.R],A=nz(secP(P[0])),B=nz(secP(P[1])),D=[4*u,4*u];
 ln([A[0],A[1],0],[B[0],B[1],0],'rgba(255,255,255,.85)',4);ln([A[0],A[1],0],[B[0],B[1],0],SECC,2.2);
 ln([A[0],A[1],zc],[B[0],B[1],zc],SECC,1.2,D);ln([A[0],A[1],0],[A[0],A[1],zc],SECC,1.2,D);ln([B[0],B[1],0],[B[0],B[1],zc],SECC,1.2,D);
 const[c,s]=secCS(),zx=(-state.sec.SD*s-state.s3.cx3)/state.s3.R,zy=(state.sec.SD*c-state.s3.cy3)/state.s3.R;if(Math.abs(zx)<=1&&Math.abs(zy)<=1){ln([zx+s*.035,zy-c*.035,0],[zx-s*.035,zy+c*.035,0],SECC,3.2);tx([zx-s*.09,zy+c*.09,0],'t=0',SECC)}}

function secRes(){let ch=false;state.sec.SP.forEach((p,i)=>{if(p.k!==null){if(getAnalysis().roots.length!==p.n||!getAnalysis().roots[p.k]){p.k=null;SMSG+=`Punto ${i+1}: la radice collegata non esiste più o è cambiata; il punto resta libero nelle ultime coordinate. `;ch=true}else if(getAnalysis().roots[p.k][0]!==p.x||getAnalysis().roots[p.k][1]!==p.y){p.x=getAnalysis().roots[p.k][0];p.y=getAnalysis().roots[p.k][1];ch=true}}});return ch}

function secDer(){const dx=state.sec.SP[1].x-state.sec.SP[0].x,dy=state.sec.SP[1].y-state.sec.SP[0].y,L=Math.hypot(dx,dy),tol=1e-9*(1+Math.max(Math.hypot(state.sec.SP[0].x,state.sec.SP[0].y),Math.hypot(state.sec.SP[1].x,state.sec.SP[1].y)));if(!(L>tol)||!isFinite(L))return null;const c=dx/L,s=dy/L;return{d:c*state.sec.SP[0].y-s*state.sec.SP[0].x,th:((Math.atan2(s,c)*180/Math.PI)%360+360)%360,c,s}}

function secPre(){if(state.sec.SM!=='B')return;let ch=secRes();const D=secDer(),bad=!D;if(bad!==SBAD){SBAD=bad;ch=true}if(D&&(D.d!==state.sec.SD||D.th!==state.sec.STH)){state.sec.SD=D.d;state.sec.STH=D.th;ch=true}if(ch)secSync()}

function secBad(c,u,x,y){if(!SBAD)return;c.save();c.font=`600 ${11*u}px system-ui`;c.textAlign='left';c.textBaseline='top';c.fillStyle='#d62728';c.fillText('Servono due punti distinti: sezione precedente',x,y);c.restore()}

function secLbl(){secBad(rg,dpr,58*dpr,40*dpr);const u=dpr;rg.save();rg.font=`600 ${11*u}px system-ui`;rg.textAlign='left';rg.textBaseline='top';const t='t — coordinata lungo la sezione';rg.lineWidth=3.2*u;rg.strokeStyle=css('--card');rg.strokeText(t,58*u,14*u);rg.fillStyle=css('--mut');rg.fillText(t,58*u,14*u);if(!secId()){const q=`d = ${tf(state.sec.SD)}, θ = ${tf(state.sec.STH)}°`;rg.strokeText(q,58*u,27*u);rg.fillText(q,58*u,27*u)}rg.restore()}

function drawReal(){secPre();if(secId()){drawReal0();secLbl();rcur();return}const[A,B]=secCoef();SOV={K:A,KJ:B,RT:secRoots().map(t=>[t,0]),CX:[]};RFC={fv:-1,c:null};{const sc=Math.max(1e-300,...A.map(Math.abs),...B.map(Math.abs));if(B.every(v=>Math.abs(v)<=1e-9*sc)){SOV.KJ=B.map(()=>0);const co=coList(SOV.K,SOV.KJ),n=co.length-1,cr=n>1?rtsC(co.slice(0,-1).map((c,k)=>[c[0]*(n-k),c[1]*(n-k)])):[];SOV.CX=cr.filter(r=>Math.abs(r[1])<=1e-9*(1+Math.abs(r[0]))).map(r=>{const x=r[0],h=1e-3,q=F(x-h,0)[0]+F(x+h,0)[0]-2*F(x,0)[0];return{x,y:F(x,0)[0],t:q<-1e-9?'max':q>1e-9?'min':'flesso'}})}}
 try{drawReal0()}finally{SOV=null;RFC={fv:-1,c:null}}secLbl();rcur()}

function realZerosOf(ca){let sc=0;for(const v of ca)sc=Math.max(sc,Math.abs(v));let n=ca.length-1;while(n>0&&Math.abs(ca[n])<1e-12*sc)n--;if(n<1||!sc)return[];
 const P=x=>{let a=0;for(let k=n;k>=0;k--)a=a*x+ca[k];return a},D=x=>{let a=0;for(let k=n;k>=1;k--)a=a*x+k*ca[k];return a},co=[];for(let k=n;k>=0;k--)co.push([ca[k],0]);
 const o=[];for(const r of rtsC(co)){if(Math.abs(r[1])>1e-6*(1+Math.abs(r[0])))continue;let x=r[0];for(let i=0;i<4;i++){const d=D(x);if(!d)break;const t=x-P(x)/d;if(Math.abs(P(t))<=Math.abs(P(x)))x=t;else break}o.push(x)}
 o.sort((a,b)=>a-b);return o.filter((x,i)=>!i||x-o[i-1]>1e-7*(1+Math.abs(x)))}

const pmul=(a,b)=>{const c=Array(a.length+b.length-1).fill(0);a.forEach((u,i)=>b.forEach((v,j)=>{c[i+j]+=u*v}));return c},pder=a=>a.slice(1).map((v,k)=>v*(k+1));

let RFC={fv:-1,c:null};

/* 1.7: bordo inferiore dell'area del modulo (px CSS dall'alto del contenitore) per la posizione «in basso» del pannello a schermo intero */
function fsLay(){const v=Math.round(RMB*rl.clientHeight)+'px';if(v!==_modb){_modb=v;$('wr').style.setProperty('--modb',v)}}

function rcur(){const el=$('rcur');if(!el)return;let s='Cursore: ?';
 if(RCP&&RV&&RG){const b=rl.getBoundingClientRect(),px=(RCP.x-b.left)*rl.width/b.width,py=(RCP.y-b.top)*rl.height/b.height;
  if(px>=RG[0]&&px<=RG[0]+RG[1]&&py>=RG[2]&&py<=RG[3]){const t=RV[0]+(px-RG[0])/RG[1]*(RV[1]-RV[0]),p=secP(t),a=curItems(p[0],p[1],F(p[0],p[1]),RTZ);if(a)s=curHTML(a)}}
 el.innerHTML=s;const e2=$('rcur2');if(e2){/* pannello a schermo intero: senza dati mantiene l'ultima altezza, così il pulsante non si sposta sotto il puntatore */const k=e2.parentNode,nd=s==='Cursore: ?';k.style.minHeight=nd&&RH2?RH2+'px':'';e2.innerHTML=s;eolFix(e2);if(!nd&&k.offsetParent!==null)RH2=k.offsetHeight}eolFix(el)}

/* coefficienti non tutti reali: zeri di Re f(z(t)) (radici vere se anche Im f = 0, altrimenti «incroci») ed estremi di |f(z(t))|; calcolati una volta per versione di f */
function reFeat(){if(RFC.fv===state.poly.version&&RFC.c)return RFC.c;const Pr=pcur().K.slice(),Pi=pcur().KJ.slice(),cross=[],roots=[],ext=[];
 for(const x of realZerosOf(Pr)){const q=F(x,0);let s=0;for(let k=0;k<9;k++)s+=Math.hypot(pcur().K[k],pcur().KJ[k])*Math.abs(x)**k;if(Math.hypot(q[0],q[1])<=1e-9*s)roots.push(x);else cross.push({x,im:q[1]})}
 const g1=pmul(Pr,pder(Pr)),g2=pmul(Pi,pder(Pi)),g=g1.map((v,k)=>v+g2[k]);
 for(const x of realZerosOf(g)){const q=F(x,0);ext.push({x,h:Math.hypot(q[0],q[1])})}
 return RFC={fv:state.poly.version,c:{cross,roots,ext}}.c}

/* Intervallo x automatico: parte da [x0,x1] e, se |f| vi diventa molto più grande degli estremi significativi (> RKAPPA volte il più alto),
   sceglie la finestra contigua di caratteristiche (radici, estremi, incroci) che ne contiene di più con max|f| ≤ RKAPPA·H. I valori non sono alterati;
   ciò che resta fuori viene elencato nella didascalia. Se la finestra di partenza è già leggibile non cambia nulla. */
function autoRange(x0,x1){const M=480,hv=[];for(let k=0;k<=M;k++){const q=F(x0+(x1-x0)*k/M,0);hv.push(Math.hypot(q[0],q[1]))}
 let fe=[];if(hasIm()){const c=reFeat();fe=[...c.roots.map(x=>({x,k:'r',h:0})),...c.ext.map(p=>({x:p.x,k:'e',h:p.h})),...c.cross.map(p=>({x:p.x,k:'c',h:Math.abs(p.im)}))]}
 else fe=[...rtcur().filter(r=>r[1]===0).map(r=>({x:r[0],k:'r',h:0})),...cxcur().filter(p=>p.t!=='flesso').map(p=>({x:p.x,k:'e',h:Math.abs(p.y)}))];
 fe=fe.filter(p=>p.x>=x0&&p.x<=x1).sort((p,q)=>p.x-q.x);const ex=fe.filter(p=>p.k==='e');if(!ex.length)return null;
 const H=Math.max(...ex.map(p=>p.h)),cap=RKAPPA*H,mx0=Math.max(...hv);if(mx0<=cap)return null;
 const W=x1-x0,ix=x=>Math.max(0,Math.min(M,Math.round((x-x0)/W*M))),wmax=(a,b)=>{let m=0;for(let k=ix(a);k<=ix(b);k++)m=Math.max(m,hv[k]);return m},wt={r:1,e:2,c:1};
 let best=null;for(let i=0;i<fe.length;i++)for(let j=i;j<fe.length;j++){const sp=fe[j].x-fe[i].x,m=Math.max(.1*sp,.01*W),st=W/M;let a=Math.max(x0,fe[i].x-m),b=Math.min(x1,fe[j].x+m);while(a<fe[i].x&&hv[ix(a)]>cap)a+=st;while(b>fe[j].x&&hv[ix(b)]>cap)b-=st;a=Math.min(a,fe[i].x);b=Math.max(b,fe[j].x);const ym=wmax(a,b);if(ym>cap)continue;
  let sc=0;for(const p of fe)if(p.x>=a&&p.x<=b)sc+=wt[p.k];if(!best||sc>best.sc||(sc===best.sc&&ym<best.ym))best={a,b,sc,ym}}
 if(!best)return null;const pd=.025*(best.b-best.a);best.a=Math.max(x0,best.a-pd);best.b=Math.min(x1,best.b+pd);const out=fe.filter(p=>p.x<best.a||p.x>best.b);return{a:best.a,b:best.b,out,mx0}}

const rdesc=p=>p.k==='c'?`Re f = 0 in x = ${tf(p.x)} (Im f = ${tf(p.im!==undefined?p.im:p.h)})`:p.k==='e'?`estremo di |f| in x = ${tf(p.x)} (|f| = ${tf(p.h)})`:`radice reale x = ${tf(p.x)}`;

/* grafico inferiore: arg f(z(t)) in [0°,360°); polilinea interrotta ai salti 360°↔0° (con raccordo ai bordi), agli zeri noti e dove |f| ≤ 1e-9·max|f| */
function drawPhase(xs,ms,ys,zi,xa,xb,X,ml,pw,top,ph,u,ink,mut,bd){const Y=a=>top+ph*(1-a/360),mx=Math.max(...ms.filter(isFinite),0),tz=1e-9*mx;RTZ=tz;const rt=[...rtcur().filter(r=>r[1]===0).map(r=>r[0]),...(hasIm()?reFeat().roots:[])];
 rg.font=`${11*u}px system-ui`;rg.textBaseline='middle';
 for(const a of[0,90,180,270,360]){rg.beginPath();rg.moveTo(ml,Y(a));rg.lineTo(ml+pw,Y(a));rg.strokeStyle=bd;rg.lineWidth=u;rg.stroke();rg.fillStyle=mut;rg.textAlign='right';rg.fillText(a+'°',ml-6*u,Y(a))}
 for(const t of ticks(xa,xb)){rg.beginPath();rg.moveTo(X(t),top);rg.lineTo(X(t),top+ph);rg.strokeStyle=t===0?ink:bd;rg.stroke();rg.fillStyle=mut;rg.textAlign='center';rg.fillText(tf(t),X(t),top+ph+11*u)}
 rg.textAlign='left';rg.fillStyle=mut;rg.fillText('arg f(z)',ml+6*u,top+9*u);
 rg.save();rg.beginPath();rg.rect(ml,top,pw,ph);rg.clip();rg.strokeStyle=CBLUE;rg.lineWidth=2.2*u;rg.lineJoin='round';rg.beginPath();let pa=null,px=0;
 const mv=(x,a)=>rg.moveTo(X(x),Y(a)),lt=(x,a)=>rg.lineTo(X(x),Y(a));
 for(let k=0;k<xs.length;k++){const z=ms[k]>tz&&isFinite(ms[k])&&isFinite(zi[k])&&isFinite(ys[k]);if(!z){pa=null;continue}let a=Math.atan2(zi[k],ys[k])*180/Math.PI;if(a<0)a+=360;if(a>=360)a=0;
  if(pa!==null&&rt.some(r=>r>Math.min(px,xs[k])&&r<=Math.max(px,xs[k])))pa=null;
  if(pa===null)mv(xs[k],a);else if(Math.abs(a-pa)>180){const b=a>pa?a-360:a+360,e=a>pa?0:360,f=(e-pa)/(b-pa),xm=px+(xs[k]-px)*f;lt(xm,e);mv(xm,360-e);lt(xs[k],a)}else lt(xs[k],a);pa=a;px=xs[k]}
 rg.stroke();rg.setLineDash([2*u,4*u]);rg.strokeStyle=RED;rg.lineWidth=1.6*u;for(const r of rt){if(r<xa||r>xb)continue;rg.beginPath();rg.moveTo(X(r),top);rg.lineTo(X(r),top+ph);rg.stroke()}rg.setLineDash([]);rg.restore()}

function drawReal0(){const w=rl.width,h=rl.height,u=dpr,ink=css('--fg'),mut=css('--mut'),bd=css('--bd'),N=400,xs=[],ys=[],zi=[];rg.clearRect(0,0,w,h);let xa=-state.s3.R,xb=state.s3.R,lo=0,hi=0,zy=null,zd=false,au=null;if(state.sec.rzoom){const f=[...rtcur().filter(r=>r[1]===0).map(r=>[r[0],0]),...cxcur().filter(p=>p.t!=='flesso').map(p=>[p.x,p.y])];if(f.length){zd=true;const fx=f.map(p=>p[0]),fy=f.map(p=>p[1]),m=Math.max(.3,(Math.max(...fx)-Math.min(...fx))*.12);xa=Math.min(...fx)-m;xb=Math.max(...fx)+m;zy=[Math.min(...fy),Math.max(...f.map(p=>{const q=F(p[0],0);return Math.hypot(q[0],q[1])}))]}}
 if(!zd&&!state.sec.rx&&rauto){au=autoRange(-state.s3.R,state.s3.R);if(au){xa=au.a;xb=au.b}}
 if(state.sec.rx){xa=state.sec.rx[0]-state.sec.rx[1];xb=state.sec.rx[0]+state.sec.rx[1];zy=null}RV=[xa,xb];const ms=[];for(let k=0;k<=N;k++){const x=xa+(xb-xa)*k/N,q=F(x,0),y=q[0],m=Math.hypot(q[0],q[1]);xs.push(x);ys.push(y);ms.push(m);zi.push(q[1]);lo=Math.min(lo,y,q[1]);hi=Math.max(hi,m)}
 if(zy){lo=zy[0];hi=zy[1]}{const key=[xa,xb,state.sec.SM,state.sec.SD,state.sec.STH].join();if(RYH){if(RYH.key===key){lo=RYH.lo;hi=RYH.hi}else RYH=null}RYL={key,lo,hi}}if(hi-lo<1e-9){lo-=1;hi+=1}const pd=(hi-lo)*.08;lo-=pd;hi+=pd;const ml=52*u,mb=22*u,mt=10*u,mr=10*u,GP=12*u,pw=w-ml-mr,HV=h-mt-mb-GP,ph=HV*.75,pf=HV*.25,X=x=>ml+(x-xa)/(xb-xa)*pw,Y=y=>mt+(hi-y)/(hi-lo)*ph;RG=[ml,pw,mt,h-mb];{const y0=mt+ph+GP/2;rg.fillStyle=css('--phbg');rg.fillRect(0,y0,w,h-y0)}RMB=(mt+ph)/h;fsLay();
 rg.font=`${11*u}px system-ui`;rg.textBaseline='middle';
 for(const t of ticks(lo,hi)){rg.beginPath();rg.moveTo(ml,Y(t));rg.lineTo(ml+pw,Y(t));rg.strokeStyle=t===0?ink:bd;rg.lineWidth=u;rg.stroke();rg.fillStyle=mut;rg.textAlign='right';rg.fillText(tf(t),ml-6*u,Y(t))}
 for(const t of ticks(xa,xb)){rg.beginPath();rg.moveTo(X(t),mt);rg.lineTo(X(t),mt+ph);rg.strokeStyle=t===0?ink:bd;rg.stroke();rg.fillStyle=mut;rg.textAlign='center';}
 rg.save();rg.beginPath();rg.rect(ml,mt,pw,ph);rg.clip();
 rg.beginPath();xs.forEach((x,k)=>{k?rg.lineTo(X(x),Y(ms[k])):rg.moveTo(X(x),Y(ms[k]))});rg.strokeStyle=CBLUE;rg.lineWidth=2.6*u;rg.lineJoin='round';rg.stroke();
 if(state.sec.SRE){rg.beginPath();xs.forEach((x,k)=>{k?rg.lineTo(X(x),Y(ys[k])):rg.moveTo(X(x),Y(ys[k]))});rg.setLineDash([7*u,5*u]);rg.strokeStyle=CRED;rg.lineWidth=2.4*u;rg.stroke();rg.setLineDash([])}
  if(state.sec.SIM){rg.save();rg.beginPath();zi.forEach((v,k)=>{k?rg.lineTo(X(xs[k]),Y(v)):rg.moveTo(X(xs[k]),Y(v))});rg.setLineDash([.1*u,6*u]);rg.lineCap='round';rg.strokeStyle=CGRN;rg.lineWidth=2.6*u;rg.stroke();rg.restore()}
  rg.restore();
 for(const p of cxcur()){if(!state.sec.SRE||p.x<xa||p.x>xb||p.t==='flesso')continue;rg.beginPath();rg.arc(X(p.x),Y(p.y),5*u,0,TAU);rg.fillStyle=css('--card');rg.fill();rg.lineWidth=2*u;rg.strokeStyle=ink;rg.stroke();rg.fillStyle=ink;rg.textAlign='center';rg.fillText(`${p.t} ${tf(p.y)}`,X(p.x),Y(p.y)+(p.t==='max'?-14*u:14*u))}
 for(const r of rtcur()){if(r[1]!==0||r[0]<xa||r[0]>xb)continue;rg.beginPath();rg.arc(X(r[0]),Y(0),5.5*u,0,TAU);rg.fillStyle=RED;rg.fill();rg.lineWidth=2*u;rg.strokeStyle='#fff';rg.stroke()}
 if(hasIm()){const c=reFeat(),dot=x=>{rg.beginPath();rg.arc(X(x),Y(0),5.5*u,0,TAU);rg.fillStyle=RED;rg.fill();rg.lineWidth=2*u;rg.strokeStyle='#fff';rg.stroke()};
  for(const x of c.roots)if(x>=xa&&x<=xb)dot(x);/* vere radici reali: Re f = Im f = 0 */
  const AO='#f28c00',L0=24*u,fs=11*u,bx=[],hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];rg.font=`600 ${fs}px system-ui`;rg.textBaseline='middle';rg.textAlign='center';
  for(const p of c.cross){if(p.x<xa||p.x>xb)continue;const x=X(p.x),y0=Y(0),txt=`Im f(z) = ${tf(p.im)}`,tw2=rg.measureText(txt).width,lx=Math.max(ml+tw2/2+2*u,Math.min(ml+pw-tw2/2-2*u,x));
   const sides=p.im>=0?[-1,1]:[1,-1];let pick=null;
   for(const d of sides){for(const ex of[0,16*u,32*u]){const ty=y0+d*(L0+ex),ly=ty+d*(fs*.8),r=[lx-tw2/2-2*u,ly-fs*.65,lx+tw2/2+2*u,ly+fs*.65];if(ly-fs<mt||ly+fs>mt+ph)continue;if(bx.some(b=>hit(r,b)))continue;if(!pick)pick={d,ty,ly,r}}if(pick)break}
   if(!pick){const d=sides[0],ty=y0+d*L0;pick={d,ty,ly:ty+d*fs*.8,r:[lx-tw2/2,ty,lx+tw2/2,ty+fs]}}
   bx.push(pick.r,[x-3*u,Math.min(y0,pick.ty),x+3*u,Math.max(y0,pick.ty)]);
   rg.strokeStyle=AO;rg.fillStyle=AO;rg.lineWidth=2.6*u;rg.lineCap='round';rg.beginPath();rg.moveTo(x,pick.ty);rg.lineTo(x,y0+pick.d*8*u);rg.stroke();
   rg.beginPath();rg.moveTo(x,y0);rg.lineTo(x-5*u,y0+pick.d*9*u);rg.lineTo(x+5*u,y0+pick.d*9*u);rg.closePath();rg.fill();
   rg.lineWidth=3.2*u;rg.lineJoin='round';rg.strokeStyle=css('--card');rg.strokeText(txt,lx,pick.ly);rg.fillStyle=ink;rg.fillText(txt,lx,pick.ly)}}
 drawPhase(xs,ms,ys,zi,xa,xb,X,ml,pw,mt+ph+GP,pf,u,ink,mut,bd);
 {const el=$('ranote');if(el)el.textContent=au?`Intervallo x automatico: da ${tf(au.a)} a ${tf(au.b)} (su [−R, R] |f| arriva a ${tf(au.mx0)} e schiaccerebbe i dettagli).`+(au.out.length?' Fuori intervallo: '+au.out.slice(0,4).map(rdesc).join('; ')+(au.out.length>4?'; …':'')+'. «Auto» li mostra tutti, disattivandolo.':''):''}}

let RV=null,rd=null,rauto=true;


const rset=(c,h)=>{state.sec.rx=[c,Math.max(1e-6,Math.min(100,h))];state.sec.rzoom=false;$('rz').style.borderColor='';drawReal()},rpx=e=>{const b=rl.getBoundingClientRect();return Math.max(0,Math.min(1,((e.clientX-b.left)*rl.width/b.width-52*dpr)/(rl.width-62*dpr)))};

function secSync(){const m=Math.max(10,Math.ceil(Math.abs(state.sec.SD))),e=$('sec-d');e.min=-m;e.max=m;e.value=state.sec.SD;$('sec-dv').textContent=state.sec.SD.toFixed(2);$('sec-th').value=state.sec.STH;$('sec-thv').textContent=+state.sec.STH.toFixed(2)+'°';
 $('sec-mode').value=state.sec.SM;$('sec-A').hidden=state.sec.SM!=='A';$('sec-B').hidden=state.sec.SM!=='B';$('sec-A').style.display=state.sec.SM==='A'?'contents':'none';$('sec-B').style.display=state.sec.SM==='B'?'contents':'none';
 state.sec.SP.forEach((p,i)=>{const sl=$('sp'+i);if(sl.options.length!==getAnalysis().roots.length+1){sl.innerHTML='';sl.add(new Option('Punto libero','f'));getAnalysis().roots.forEach((r,k)=>sl.add(new Option('',k)))}
  getAnalysis().roots.forEach((r,k)=>sl.options[k+1].textContent=`Radice ${k}: ${fmt(r)}`);sl.value=p.k===null?'f':p.k;
  for(const[c,v]of[['x',p.x],['y',p.y]]){const e=$('s'+c+i),mm=Math.max(10,Math.ceil(Math.abs(v)));e.min=-mm;e.max=mm;e.value=v;e.disabled=p.k!==null;$('v'+c+i).textContent=v.toFixed(3)}});
 const D=secDer(),c=Math.cos(state.sec.STH*Math.PI/180),s=Math.sin(state.sec.STH*Math.PI/180);$('sec-tt').textContent=state.sec.SM==='B'&&D?`t₁ = ${tf(c*state.sec.SP[0].x+s*state.sec.SP[0].y)}, t₂ = ${tf(c*state.sec.SP[1].x+s*state.sec.SP[1].y)}; d = ${tf(state.sec.SD)}, θ = ${tf(state.sec.STH)}°`:'';
 $('sec-msg').textContent=SBAD?'Servono due punti distinti. Mostrata e conservata l’ultima sezione valida.':SMSG;$('sec-msg').className='ed-msg'+(SBAD?' err':'')}

/* 1.7: ritorno all'asse reale (d=0, θ=0°) alla sostituzione completa di f(z): modalità «Offset e angolo», punti liberi sull'asse reale, nessun legame con radici della funzione precedente. Non tocca Re/Im visibili. */
function secReset(){state.sec.SM='A';state.sec.SD=0;state.sec.STH=0;SBAD=false;SMSG='';state.sec.SP=[{k:null,n:0,x:-1,y:0},{k:null,n:0,x:1,y:0}];secSync()}

let secRaf=0;
const secUp=()=>{if(secRaf)return;secRaf=requestAnimationFrame(()=>{secRaf=0;H.drawPlan();H.drawSurf();drawReal()})};
let RYH=null,RYL=null;
const hasIm=()=>pcur().KJ.some(v=>v!==0);

function mount(ctx){H=ctx.host;rl=$('rl');rg=rl.getContext('2d');
Object.assign(state.sec,{SECV:true});
Object.assign(state.sec,{SRE:true,SIM:true,SD:0,STH:0,SM:'A',SP:[{k:null,n:0,x:-1,y:0},{k:null,n:0,x:1,y:0}]});
Object.assign(state.sec,{rzoom:false,rx:null});
$('rz').onclick=()=>{state.sec.rzoom=!state.sec.rzoom;state.sec.rx=null;$('rz').style.borderColor=state.sec.rzoom?'var(--ac)':'';drawReal()};

rl.addEventListener('wheel',e=>{e.preventDefault();if(!RV)return;const f=rpx(e),w=RV[1]-RV[0],x0=RV[0]+f*w,w2=Math.max(2e-6,Math.min(200,w*Math.exp(e.deltaY*.0015)));rset(x0-f*w2+w2/2,w2/2)},{passive:false});

rl.onpointerdown=e=>{if(e.button!==0)return;rl.setPointerCapture(e.pointerId);rd=e.clientX};

rl.onpointerup=rl.onpointercancel=()=>{rd=null};

rl.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;RCP={x:e.clientX,y:e.clientY};rcur()});
rl.addEventListener('pointerleave',()=>{RCP=null;rcur()});
rl.addEventListener('pointercancel',()=>{RCP=null;rcur()});

rl.onpointermove=e=>{if(rd===null||!RV)return;const b=rl.getBoundingClientRect(),w=RV[1]-RV[0],dx=(e.clientX-rd)*rl.width/b.width/(rl.width-62*dpr)*w;rd=e.clientX;rset((RV[0]+RV[1])/2-dx,w/2)};

$('sec-B').innerHTML=[0,1].map(i=>`<div style="display:contents"><b style="font-size:12.5px">Punto ${i+1}</b><label><span>Sorgente</span><select id="sp${i}" aria-label="Sorgente del punto ${i+1}"></select></label><label><span>Re</span><input id="sx${i}" type="range" min="-10" max="10" step="0.01"><b><span id="vx${i}"></span></b></label><label><span>Im</span><input id="sy${i}" type="range" min="-10" max="10" step="0.01"><b><span id="vy${i}"></span></b></label></div>`).join('')+'<div class="ed-info" id="sec-tt"></div>';

$('sec-d').oninput=e=>{SMSG='';state.sec.SD=+e.target.value;secSync();secUp()};
$('sec-th').oninput=e=>{state.sec.STH=+e.target.value;secSync();secUp()};
$('sec-rs').onclick=()=>{SMSG='';state.sec.SD=0;state.sec.STH=0;secSync();secUp()};
$('sec-re').onchange=e=>{state.sec.SRE=e.target.checked;drawReal()};
$('sec-im').onchange=e=>{state.sec.SIM=e.target.checked;drawReal()};

$('sec-mode').onchange=e=>{const m=e.target.value;if(m===state.sec.SM)return;SMSG='';
 if(m==='B'){secRes();const D=secDer();if(!D||Math.abs(D.d-state.sec.SD)>1e-9*(1+Math.abs(state.sec.SD))||Math.abs(((D.th-state.sec.STH+540)%360)-180)>1e-7){const a=secP(-state.s3.R/2),b=secP(state.s3.R/2);state.sec.SP=[{k:null,n:0,x:a[0],y:a[1]},{k:null,n:0,x:b[0],y:b[1]}]}}else SBAD=false;
 state.sec.SM=m;secPre();secSync();secUp()};

state.sec.SP.forEach((p,i)=>{const q=()=>state.sec.SP[i];$('sp'+i).onchange=e=>{SMSG='';const v=e.target.value;if(v==='f')q().k=null;else{q().k=+v;q().n=getAnalysis().roots.length}secPre();secSync();secUp()};
 for(const c of['x','y'])$('s'+c+i).oninput=e=>{SMSG='';q()[c]=+e.target.value;secPre();secSync();secUp()}});

$('toggle-sec').onclick=()=>$('sec-panel').classList.toggle('open');
$('close-sec').onclick=()=>$('sec-panel').classList.remove('open');
}

/* ---- servizio di sola lettura (contratto, §6) ---- */
const plane=()=>{const[c,s]=secCS();return{u:[c,s],d:state.sec.SD,thetaDeg:state.sec.STH}};
/* pts: campioni ordinati per t sulla porzione di retta nel disco di raggio s3.R (161 uniformi, k=0..160, più le radici sulla retta, k=-1) con z, Re f, Im f; t0, tm: centro e semilunghezza */
function curve3D(){const tm=secTm(),t0=secT0(),ts=Array.from({length:161},(_,k)=>({t:t0+(-1+k/80)*tm,k})).concat(secRoots().filter(t=>Math.abs(t-t0)<=tm).map(t=>({t,k:-1}))).sort((a,b)=>a.t-b.t);
 const pts=ts.map(o=>{const p=secP(o.t),f=F(p[0],p[1]);return{t:o.t,x:p[0],y:p[1],re:f[0],im:f[1],k:o.k}});
 return{pts,roots:ts.filter(o=>o.k<0).map(o=>o.t),t0,tm}}


/* ---- persistenza (T4.5): fetta «view.sec»; #p-sc (visibilità del grafico) è ancora cablato dal legacy ---- */
registerPersist('view.sec',{version:2,
 get:()=>({sectionVisible:state.sec.SECV,section:{mode:state.sec.SM,offset:state.sec.SD,angleDeg:state.sec.STH,showRe:state.sec.SRE,showIm:state.sec.SIM,points:state.sec.SP.map(p=>({root:p.k,re:p.x,im:p.y}))},sectionView:state.sec.rzoom?{mode:'roots'}:state.sec.rx?{mode:'range',center:state.sec.rx[0],halfWidth:state.sec.rx[1]}:{mode:'auto'}}),
 set:(o,opt)=>{const ph=opt&&opt.phase;
  switch(ph){
   case 'visibile':if(o.sectionVisible!==undefined)use('legacyView').ck('p-sc',o.sectionVisible);break;
   case 'vista':if(o.sectionView){const q=o.sectionView;state.sec.rzoom=q.mode==='roots';state.sec.rx=q.mode==='range'?[q.center,q.halfWidth]:null;$('rz').style.borderColor=state.sec.rzoom?'var(--ac)':''}break;
   case 'sezione':if(o.section){const q=o.section;state.sec.SM=q.mode;state.sec.SD=q.offset;state.sec.STH=q.angleDeg;state.sec.SRE=q.showRe!==false;state.sec.SIM=q.showIm!==false;$('sec-re').checked=state.sec.SRE;$('sec-im').checked=state.sec.SIM;SBAD=false;SMSG='';if(q.points)state.sec.SP=q.points.map(p=>({k:p.root!==null&&p.root<getAnalysis().roots.length?p.root:null,n:getAnalysis().roots.length,x:p.re,y:p.im}));secPre();secSync()}break;
   default:throw new Error('view.sec: fase sconosciuta: '+ph)}}});

registerView('section',{mount,resize(){},draw(){drawReal()}});
provide('section',{plane,curve3D});

export const legacyBridge={draw:drawReal,pre:secPre,sync:secSync,reset:secReset,rcur,fsLay,drawPlan:secDrawPlan,draw3:secDraw3,
 setDpr:v=>{dpr=v},clearCursor:()=>{RCP=null},clearMsg:()=>{SBAD=false;SMSG=''},yForget:()=>{RYH=null},yHold:()=>{RYH=RYL?Object.assign({},RYL):null}};
