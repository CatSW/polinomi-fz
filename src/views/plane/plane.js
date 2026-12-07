/**
 * views/plane/plane.js — vista «plane»: piano di Gauss (bacini/colori di fase in WebGL2, griglia, etichette, radici) e servizio di conversione/overlay.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: disegna la base del piano (GL + canvas 2D) e, dopo di essa nello stesso frame, gli overlay registrati con addOverlay(); sostituisce il monkey-patch di drawPlan.
 *   Transitorio (finché surface3d, root-tools e main.js non sono estratti): legacyBridge e host (css, itEff, pre, section, drawSurf, renderPlan, syncPl, vistaIntera, chip, markTouch, più build, full, rebuild per i controlli, T5.1c3; spariscono in T5.1e);
 *   il pannello Radici e l'orchestrazione di syncPl restano nel legacy; qui sono il pannello del piano (specchio dei controlli, pagine, apertura), la sonda di Newton (cammino, #probe, st/rs/d1, tween) i gesti sul canvas (mouse, tocco, rotellina) e, dal T5.1c3, i controlli della modalità Newton bn, it, pb, c (pp è di panel.js); draw() è vuoto perché il legacy disegna ancora con renderPlan/drawPlan.
 * @reads: poly.K, poly.KJ, analisi (radici), s3.R/lv/polar/half/cont/pph, pl.vcx/vcy/vs/mode/probe  @writes: sec.rx (azzerato al cambio di vista del piano, fase «piano»), pl.probe, pl.START, pl.vcx/vcy/vs (sonda, pan, zoom, tween), pl.mode/IT/pbs, s3.cont (controlli)
 * @emits: nessuno  @listens: DOM (pointer*, wheel, contextmenu sul canvas #plan)
 * @provides: plane {toComplex, fromComplex, unitPx, addOverlay, addPointerHandler, touches, cancelLongPress, longPressMs, longPressPx}  @uses: shared/dom (ev, sl, ck, sel)
 * Persistenza (T4.5): registra la fetta «view.pl» (chiavi newton, plan, probe); fasi: newton-off, newton, piano, sonda.
 * Import: kernel (registerView, provide, $), state (state, getAnalysis), shared/dom (ev, sl, ck, sel), poly-math (F), palette (PH, MK, MKA), basin-color (bcols), readout (tf, ticks, fmt), newton (newtonPath, modF, nearestRoot, polText)
 * Id DOM posseduti: wp, plan, planGL (canvas), probe, st, rs, d1, bn, it, itv, pb, c, plan-panel, toggle-plan, close-plan, pl-* (tranne quelli di root-tools: pl-pick, pl-mv, pl-del, pl-delnote); gli altri id del piano restano nel legacy fino a main.js
 * Export: legacyBridge (transitorio)
 * Test: tests/unit/plane.test.mjs, tests/unit/plane-controls.test.mjs, tests/e2e/plane_e2e.py, tests/e2e/newton_controls_e2e.py
 */
import {$, registerView, provide, registerPersist} from '../../core/kernel.js';
import {state, getAnalysis} from '../../core/state.js';
import {ev, sl, ck, sel} from '../../shared/dom.js';
import {F as evalF} from '../../core/poly-math.js';
import {tf, ticks, fmt} from '../../text/readout.js';
import {newtonPath, modF, nearestRoot, polText} from '../../text/newton.js';
import {PH, MK, MKA} from '../../shared/palette.js';
import {bcols} from '../../shared/basin-color.js';

/* ---- ponte transitorio verso il legacy: host (iniettato al mount), dpr (lo fissa il legacy in size()), canvas ---- */
let H=null,pc=null,glc=null,pg=null,dpr=1;
const TAU=Math.PI*2,RED='#ff1a1a',OV=[];
const css=v=>H.css(v);
const F=(x,y)=>{const p=state.poly;return evalF(p.K,p.KJ,x,y)};
const PMK=()=>state.pl.mode==='dom'&&MK[state.s3.pph]||null;

/* ---- sonda di Newton (T5.1b1): cammino, pannello #probe, tween di zoom; i gesti che la spostano sono ancora del legacy (setPT) ---- */
let path=[],pdot=false,tw=null;
function calc(){
 if(state.pl.mode!=='new'){
  $('probe').innerHTML='<span style="color:var(--mut);"><b id="nwon" role="button" tabindex="0" title="Attiva i bacini di Newton" style="color:#3b82f6;cursor:pointer">Attiva la spunta</b> &quot;Bacini di Newton&quot; per selezionare un punto e visualizzare il percorso.</span>';
  return;
 }
 const K=state.poly.K,KJ=state.poly.KJ,pr=state.pl.probe,f=evalF(K,KJ,pr[0],pr[1]),r=newtonPath(K,KJ,pr),n=r.n,cv=r.cv,l=r.last;path=r.path;
 $('probe').innerHTML=`<div>z = ${fmt(state.pl.probe)}</div><div>${polText(state.pl.probe[0],state.pl.probe[1])}</div><div>f(z) = ${fmt(f)}</div><div>|f(z)| = ${Math.hypot(f[0],f[1]).toFixed(4)}, arg f = ${(Math.atan2(f[1],f[0])*180/Math.PI).toFixed(1)}°</div>`+(getAnalysis().roots.length?`<div style="color:var(--mut);margin-top:4px">${cv?`Newton converge verso z<sub>${nearestRoot(getAnalysis().roots,l[0],l[1])}</sub> in ${n} passi.`:`Newton non converge entro ${n} passi (|f| = ${modF(K,KJ,l[0],l[1]).toPrecision(3)}).`}</div>`:'')+`<div style="margin-top:6px"><b id="phon" role="button" tabindex="0" title="Disattiva i bacini di Newton e torna alla modalità fase" style="color:#3b82f6;cursor:pointer">Modalità fase</b></div>`}
const probeUpdate=()=>{calc();drawPlan();H.drawSurf()};
const nwOn=()=>{const b=$('bn');if(b.checked)return;b.checked=true;b.dispatchEvent(new Event('change',{bubbles:true}));H.syncPl()};
const nwOff=()=>{const b=$('bn');if(!b.checked)return;b.checked=false;b.dispatchEvent(new Event('change',{bubbles:true}));H.syncPl()};
const dive=(x,y,v1,ms)=>{tw={t0:-1,ms,x,y,x0:state.pl.vcx,y0:state.pl.vcy,v0:state.pl.vs,v1}};
/* un passo dell'animazione di zoom (chiamato dal loop del legacy a ogni frame) */
function tweenStep(ts){if(!tw)return;if(tw.t0<0)tw.t0=ts;const k=Math.min(1,(ts-tw.t0)/tw.ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
 state.pl.vs=Math.exp(Math.log(tw.v0)+(Math.log(tw.v1)-Math.log(tw.v0))*e);state.pl.vcx=tw.x+(tw.x0-tw.x)*state.pl.vs/tw.v0;state.pl.vcy=tw.y+(tw.y0-tw.y)*state.pl.vs/tw.v0;H.renderPlan();if(k>=1)tw=null}
function bindProbe(){const on=(id,t,fn)=>{const e=$(id);if(e)e.addEventListener(t,fn)};
 on('probe','click',e=>{if(e.target.closest('#nwon'))nwOn();else if(e.target.closest('#phon'))nwOff()});
 on('probe','keydown',e=>{if((e.key==='Enter'||e.key===' ')&&(e.target.id==='nwon'||e.target.id==='phon')){e.preventDefault();e.target.id==='nwon'?nwOn():nwOff()}});
 on('st','click',()=>{if(path.length>1){state.pl.probe=path[1];probeUpdate()}});
 on('rs','click',()=>{state.pl.probe=state.pl.START.slice();probeUpdate()});
 on('d1','click',()=>dive(state.pl.probe[0],state.pl.probe[1],1.5e-3,6000))}

const FS=`#version 300 es
precision highp float;
uniform vec2 uRes,uC;uniform float uS,uL,uK[9],uKJ[9];uniform vec2 uR[8];uniform vec3 uP[33],uB[8];uniform int uMode,uIter,uBands,uNR;
${MKA}
out vec4 o;
vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
/* s = sum |c_k||z|^k (Horner sui moduli): scala del rumore di arrotondamento fp32 di f(z) */
void fd(vec2 z,out vec2 f,out vec2 d,out float s){f=vec2(uK[8],uKJ[8]);d=vec2(0.);float az=length(z);s=length(f);for(int k=7;k>=0;k--){d=cm(d,z)+f;f=cm(f,z)+vec2(uK[k],uKJ[k]);s=s*az+length(vec2(uK[k],uKJ[k]));}}
vec3 pc(float t){float x=fract(t)*32.;int i=int(x);return mix(uP[i],uP[min(i+1,32)],fract(x));}
void main(){
 vec2 z0=uC+(gl_FragCoord.xy/uRes*2.-1.)*(uRes/min(uRes.x,uRes.y))*uS,f0,d0;float s0;fd(z0,f0,d0,s0);float m=length(f0);vec3 col;
 if(uMode==0){float tp=atan(f0.y,f0.x)/6.2831853;col=pc(tp);if(uMk>.5)col=mix(col,uMc,mka(tp));if(uBands==1&&length(d0)>1e-9){float g=max(length(d0),1e-12)*2.*uS/min(uRes.x,uRes.y),lg=log2(m+1e-30)*.30103,e=floor(lg),x=exp2((lg-e)*3.321928),p=exp2(e*3.321928),lo=x<2.?1.:x<5.?2.:5.,hi=x<2.?2.:x<5.?5.:10.;
 if((hi-lo)*p/g<10.){lo=1.;hi=10.;}
 float a=smoothstep(4.,10.,(hi-lo)*p/g),u=log(x/lo)/log(hi/lo),dp=min(m-lo*p,hi*p-m)/g;
 col*=mix(1.,.6+.4*u,a);col=mix(col,vec3(1.),a*.5*(1.-smoothstep(1.2,2.6,dp)));col=mix(col,vec3(.08),a*.85*(1.-smoothstep(.5,1.3,dp)));}}
 else{vec2 w=z0,f,d;float it=0.,sn;bool good=false;
  for(int i=0;i<1000;i++){if(i>=uIter)break;fd(w,f,d,sn);float mm=max(length(f),1e-30);
   float th=max(1e-5,4e-7*sn),lt=log(th);
   if(mm<th){good=true;it=float(i)+1.-(lt<-.01?log2(max(log(mm)/lt,1.)):0.);break;}
   float dd=dot(d,d);if(dd<1e-30)break;w-=vec2(f.x*d.x+f.y*d.y,f.y*d.x-f.x*d.y)/dd;}
  col=vec3(.04,.04,.06);
  if(good&&uNR>0){int bk=0;float bd=1e9;for(int k=0;k<8;k++){if(k>=uNR)break;float dk=length(w-uR[k]);if(dk<bd){bd=dk;bk=k;}}col=uB[bk]*clamp(1.1-.035*it,.35,1.);}}
 float dl=abs(m-uL)/max(length(d0),1e-9)/(2.*uS/min(uRes.x,uRes.y));
 col=mix(col,vec3(1.),1.-smoothstep(1.8,3.4,dl));col=mix(col,vec3(.07),1.-smoothstep(.7,1.5,dl));o=vec4(col,1.);}`;
let gl=null,U={},glErr='';
function initGL(){try{gl=glc.getContext('webgl2',{antialias:false});if(!gl){glErr='WebGL2 non disponibile';return}
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
 const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const k of['uRes','uC','uS','uL','uKJ','uK','uR','uP','uB','uMode','uIter','uBands','uNR','uMk','uMc','uMw'])U[k]=gl.getUniformLocation(p,k)}catch(e){console.error(e);glErr='shader non compilato';gl=null}}
function glDraw(){const r=new Float32Array(16);getAnalysis().roots.slice(0,8).forEach((z,k)=>{r[2*k]=z[0];r[2*k+1]=z[1]});
 gl.viewport(0,0,glc.width,glc.height);gl.uniform2f(U.uRes,glc.width,glc.height);gl.uniform2f(U.uC,state.pl.vcx,state.pl.vcy);gl.uniform1f(U.uS,state.pl.vs);gl.uniform1f(U.uL,state.s3.lv);gl.uniform1fv(U.uKJ,new Float32Array(state.poly.KJ));gl.uniform1fv(U.uK,new Float32Array(state.poly.K));gl.uniform2fv(U.uR,r);
 gl.uniform3fv(U.uP,new Float32Array(PH[state.s3.pph].flat()));gl.uniform3fv(U.uB,new Float32Array(bcols(state.pl.pbs,getAnalysis().roots.length).flat()));gl.uniform1i(U.uMode,state.pl.mode==='dom'?0:1);gl.uniform1i(U.uIter,H.itEff());gl.uniform1i(U.uBands,state.s3.cont?1:0);gl.uniform1i(U.uNR,Math.min(getAnalysis().roots.length,8));{const mk=PMK();gl.uniform1f(U.uMk,mk?mk.n:0);gl.uniform1f(U.uMw,dpr*glc.width/pc.width);gl.uniform3fv(U.uMc,new Float32Array(mk?mk.c:[0,0,0]))}gl.drawArrays(gl.TRIANGLES,0,3)}
function planLabels(w,h,u,X,Y){const T=(s,x,y,f,k)=>{pg.lineWidth=3.2*u;pg.strokeStyle=k;pg.strokeText(s,x,y);pg.fillStyle=f;pg.fillText(s,x,y)},WH='#fff',HD='rgba(0,0,0,.7)';
 pg.font=`600 ${11*u}px system-ui`;pg.textAlign='center';pg.textBaseline='middle';pg.lineJoin='round';
 if(!state.s3.polar){for(const t of ticks(state.pl.vcx-state.pl.vs,state.pl.vcx+state.pl.vs))T(tf(t),X(t),h-9*u,WH,HD);for(const t of ticks(state.pl.vcy-state.pl.vs,state.pl.vcy+state.pl.vs))T(tf(t),20*u,Y(t),WH,HD)}
 else{const mr=Math.hypot(Math.abs(state.pl.vcx)+state.pl.vs,Math.abs(state.pl.vcy)+state.pl.vs),ph=Math.hypot(state.pl.vcx,state.pl.vcy)<1e-9?Math.PI/4:Math.atan2(state.pl.vcy,state.pl.vcx),ca=Math.cos(ph),sa=Math.sin(ph),ox=X(0),oy=Y(0);
  for(const t of ticks(0,mr)){if(t<=0)continue;const x=X(t*ca),y=Y(t*sa);if(x>14*u&&x<w-14*u&&y>8*u&&y<h-8*u)T(tf(t),x,y,WH,HD)}
  for(let k=0;k<12;k++){const dx=Math.cos(k*Math.PI/6),dy=-Math.sin(k*Math.PI/6);let a=-1e9,b=1e9;
   for(const[o,d,L]of[[ox,dx,w],[oy,dy,h]]){if(Math.abs(d)<1e-9){if(o<0||o>L)b=-1e9}else{const p=-o/d,q=(L-o)/d;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}}
   const e=b-18*u;if(e>Math.max(a,0)+4*u)T(k*30+'°',ox+dx*e,oy+dy*e,WH,HD)}}
 if(state.pl.mode!=='dom'||!state.s3.cont)return;
 const G=96,Gx=Math.min(240,Math.round(G*Math.max(1,w/h))),Gy=Math.min(240,Math.round(G*Math.max(1,h/w))),nx=Gx+1,ny=Gy+1,pp=Math.min(w,h)/(2*state.pl.vs),hx=w/2/pp,hy=h/2/pp,M=new Float64Array(nx*ny),Gd=new Float64Array(nx*ny),Kk=new Int32Array(nx*ny),pz=1/pp,K3=m=>{const l=Math.log10(m+1e-300),e=Math.floor(l),x=10**(l-e);return 3*e+(x>=5?2:x>=2?1:0)},LVv=k=>{const e=Math.floor(k/3);return[1,2,5][k-3*e]*10**e};
 for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const f=F(state.pl.vcx+(j/Gx*2-1)*hx,state.pl.vcy+(1-i/Gy*2)*hy),q=i*nx+j;M[q]=Math.hypot(f[0],f[1]);Gd[q]=Math.hypot(f[2],f[3])*pz;Kk[q]=K3(M[q])}
 const lab=[],add=(x,y,k)=>{if(x<24*u||x>w-24*u||y<10*u||y>h-10*u)return;for(const q of lab)if(Math.hypot(q[0]-x,q[1]-y)<(q[2]===k?170*u:40*u))return;lab.push([x,y,k])},
 ed=(a,b,x1,y1,x2,y2)=>{const ka=Kk[a],kb=Kk[b];if(ka===kb)return;const lo=Math.min(ka,kb),hi=Math.max(ka,kb);for(let k=hi;k>lo&&k>hi-3;k--){const v=LVv(k),t=(v-M[a])/(M[b]-M[a]),g=Gd[a]+(Gd[b]-Gd[a])*t;if([.9,.5,.6][k-3*Math.floor(k/3)]*v>=12*g)add(x1+(x2-x1)*t,y1+(y2-y1)*t,k)}};
 for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const q=i*nx+j,x=j/Gx*w,y=i/Gy*h;if(j<Gx)ed(q,q+1,x,y,x+w/Gx,y);if(i<Gy)ed(q,q+nx,x,y,x,y+h/Gy)}
 for(const q of lab)T(tf(LVv(q[2])),q[0],q[1],'#111','rgba(255,255,255,.9)')}
/* ===== 2.3: etichette dei marcatori di fase sul piano (automatiche, nessun controllo) =====
   Ogni linea arg f = k·Δ nasce da una radice. La traiettoria si integra con dz/ds = (f/f′)/|f/f′| (|f| cresce, arg f resta costante) correggendo l’angolo a ogni passo;
   si ferma a un punto critico (f′≈0) o fuori dalla finestra allargata. L’etichetta sta a metà del tratto visibile fra la radice e l’estremità (se la radice è fuori vista, a metà del tratto visibile). */
let _pt={k:'',v:null};
function phaseLines(w,h,u,pp,hx,hy){const mk=MK[state.s3.pph],n=mk.n,key=[state.poly.K.join(),state.poly.KJ.join(),getAnalysis().roots.map(r=>r[0]+','+r[1]).join(';'),state.pl.vcx,state.pl.vcy,state.pl.vs,w,h,state.s3.pph].join('|');if(_pt.k===key)return _pt.v;
 const R0=[];for(const r of getAnalysis().roots){const q=R0.find(p=>p.x===r[0]&&p.y===r[1]);if(q)q.m++;else R0.push({x:r[0],y:r[1],m:1})}
 const out=[],step=3*u/pp,maxN=Math.ceil(Math.hypot(w,h)*1.6/(3*u)),bx=hx*1.6,by=hy*1.6,TW=2*Math.PI,wr=e=>e-TW*Math.round(e/TW),cd=(a,b,c,d)=>{const q=c*c+d*d||1e-300;return[(a*c+b*d)/q,(b*c-a*d)/q]};
 for(const r of R0){let dm=1e9;for(const p of R0)if(p!==r)dm=Math.min(dm,Math.hypot(p.x-r.x,p.y-r.y));
  const eps=Math.min(.04*state.pl.vs,.3*dm),S=64*r.m,A=[];for(let i=0;i<S;i++){const p=TW*i/S,f=F(r.x+eps*Math.cos(p),r.y+eps*Math.sin(p));A.push(Math.atan2(f[1],f[0]))}
  for(let j=0;j<n;j++){const th=TW*j/n;for(let i=0;i<S;i++){const e0=wr(A[i]-th),e1=wr(A[(i+1)%S]-th);if(!(e0<0&&e1>=0)||e1-e0>Math.PI)continue;
   const p=TW*(i-e0/(e1-e0))/S;let x=r.x+eps*Math.cos(p),y=r.y+eps*Math.sin(p);const P=[[x,y]];
   for(let s=0;s<maxN;s++){const f=F(x,y),w1=cd(f[0],f[1],f[2],f[3]),l=Math.hypot(w1[0],w1[1]);if(!(l>0)||l>8*state.pl.vs)break;
    const f2=F(x+w1[0]/l*step/2,y+w1[1]/l*step/2),w2=cd(f2[0],f2[1],f2[2],f2[3]),l2=Math.hypot(w2[0],w2[1]);if(!(l2>0))break;
    x+=w2[0]/l2*step;y+=w2[1]/l2*step;const f3=F(x,y),e=wr(Math.atan2(f3[1],f3[0])-th),w3=cd(f3[0],f3[1],f3[2],f3[3]),cx=e*w3[1],cy=-e*w3[0];if(Math.hypot(cx,cy)<step){x+=cx;y+=cy}
    P.push([x,y]);if(Math.abs(x-state.pl.vcx)>bx||Math.abs(y-state.pl.vcy)>by)break}
   out.push({j,P})}}}
 _pt={k:key,v:out};return out}
function phaseLabels(w,h,u,X,Y){if(state.pl.mode!=='dom'||!MK[state.s3.pph])return;const pp=Math.min(w,h)/(2*state.pl.vs),hx=w/2/pp,hy=h/2/pp,mk=MK[state.s3.pph],LN=phaseLines(w,h,u,pp,hx,hy);
 pg.save();pg.font=`600 ${11*u}px system-ui`;const col=mk.c.map(v=>Math.round(v*255)),lab=[],rs=getAnalysis().roots.map(r=>[X(r[0]),Y(r[1])]);
 for(const ln of LN){const S=ln.P.map(p=>[X(p[0]),Y(p[1])]),vis=(s,p)=>s[0]>-2&&s[0]<w+2&&s[1]>-2&&s[1]<h+2&&!(state.s3.half&&p[1]<-1e-9);let i0=-1;for(let i=0;i<S.length;i++)if(vis(S[i],ln.P[i])){i0=i;break}if(i0<0)continue;
  let i1=i0;while(i1+1<S.length&&vis(S[i1+1],ln.P[i1+1]))i1++;let tot=0;const cum=[0];for(let i=i0+1;i<=i1;i++){tot+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);cum.push(tot)}
  const txt=Math.round(ln.j*360/mk.n)+'°',tw=pg.measureText(txt).width;if(tot<tw*1.3+16*u)continue;
  const hf=tot/2;let q=0;while(q<cum.length-2&&cum[q+1]<hf)q++;const t=(hf-cum[q])/((cum[q+1]-cum[q])||1),a=S[i0+q],b=S[i0+q+1],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
  if(x<tw/2+3*u||x>w-tw/2-3*u||y<8*u||y>h-8*u||rs.some(s=>Math.hypot(s[0]-x,s[1]-y)<14*u))continue;lab.push({x,y,j:ln.j,tot,txt,tw})}
 const bw=l=>l.tw+6*u,hit=(a,b)=>Math.abs(a.x-b.x)<(bw(a)+bw(b))/2&&Math.abs(a.y-b.y)<13*u;let keep=null;
 for(const s of mk.n===12?[1,2,3,4,6,12]:[1,2,4,8]){const set=lab.filter(l=>l.j%s===0);let bad=false;for(let i=0;i<set.length&&!bad;i++)for(let k=i+1;k<set.length;k++)if(hit(set[i],set[k])){bad=true;break}if(!bad){keep=set;break}}
 if(!keep){keep=[];for(const l of lab.filter(l=>l.j===0).sort((a,b)=>b.tot-a.tot))if(!keep.some(k=>hit(k,l)))keep.push(l)}
 pg.textAlign='center';pg.textBaseline='middle';pg.lineJoin='round';for(const l of keep){pg.lineWidth=3.4*u;pg.strokeStyle='rgba(0,0,0,.8)';pg.strokeText(l.txt,l.x,l.y);pg.fillStyle=`rgb(${col})`;pg.fillText(l.txt,l.x,l.y)}pg.restore()}
function drawPlan(){H.pre();const w=pc.width,h=pc.height,u=dpr,pp=Math.min(w,h)/(2*state.pl.vs),hx=w/2/pp,hy=h/2/pp,X=x=>w/2+(x-state.pl.vcx)*pp,Y=y=>h/2-(y-state.pl.vcy)*pp;pg.clearRect(0,0,w,h);pg.lineWidth=u;pg.strokeStyle='rgba(255,255,255,.3)';pg.beginPath();
 if(!state.s3.polar){for(const t of ticks(state.pl.vcx-hx,state.pl.vcx+hx)){pg.moveTo(X(t),0);pg.lineTo(X(t),h)}for(const t of ticks(state.pl.vcy-hy,state.pl.vcy+hy)){pg.moveTo(0,Y(t));pg.lineTo(w,Y(t))}}
 else{const mr=Math.hypot(Math.abs(state.pl.vcx)+hx,Math.abs(state.pl.vcy)+hy);for(const t of ticks(0,mr)){if(t<=0)continue;pg.moveTo(X(0),Y(0));pg.arc(X(0),Y(0),t*pp,0,TAU)}for(let k=0;k<12;k++){pg.moveTo(X(0),Y(0));pg.lineTo(X(0)+Math.cos(k*Math.PI/6)*mr*pp,Y(0)-Math.sin(k*Math.PI/6)*mr*pp)}}
 pg.stroke();pg.strokeStyle='rgba(255,255,255,.7)';pg.beginPath();pg.moveTo(0,Y(0));pg.lineTo(w,Y(0));pg.moveTo(X(0),0);pg.lineTo(X(0),h);pg.stroke();
 if(state.s3.half){const y0=Y(0),yc=Math.max(0,y0);if(yc<h){pg.save();pg.beginPath();pg.rect(0,yc,w,h-yc);pg.clip();pg.globalAlpha=.82;pg.fillStyle=css('--bg');pg.fillRect(0,yc,w,h-yc);pg.globalAlpha=.4;pg.strokeStyle=css('--mut');pg.lineWidth=u;pg.beginPath();for(let x=-h;x<w;x+=12*u){pg.moveTo(x,h);pg.lineTo(x+h,0)}pg.stroke();if(y0>=0&&y0<=h){pg.globalAlpha=.85;pg.strokeStyle=css('--fg');pg.lineWidth=1.5*u;pg.beginPath();pg.moveTo(0,y0);pg.lineTo(w,y0);pg.stroke()}pg.restore()}}
 H.section(pg,pc,X,Y,u);planLabels(w,h,u,X,Y);phaseLabels(w,h,u,X,Y);
 
 if(state.pl.mode==='new'||pdot){
  if(state.pl.mode==='new'){pg.strokeStyle='#fff';pg.lineWidth=2*u;pg.lineJoin='round';pg.beginPath();path.forEach((p,i)=>i?pg.lineTo(X(p[0]),Y(p[1])):pg.moveTo(X(p[0]),Y(p[1])));pg.stroke();
  path.slice(1).forEach(p=>{pg.fillStyle='#fff';pg.beginPath();pg.arc(X(p[0]),Y(p[1]),2.5*u,0,TAU);pg.fill()})}
  pg.fillStyle='#ffd400';pg.strokeStyle='#111';pg.lineWidth=1.5*u;pg.beginPath();pg.arc(X(state.pl.probe[0]),Y(state.pl.probe[1]),6*u,0,TAU);pg.fill();pg.stroke();
 }

 getAnalysis().roots.forEach((r,k)=>{if(k>0&&getAnalysis().roots[k-1][0]===r[0]&&getAnalysis().roots[k-1][1]===r[1])return;let e=k;while(e+1<getAnalysis().roots.length&&getAnalysis().roots[e+1][0]===r[0]&&getAnalysis().roots[e+1][1]===r[1])e++;const lab=e>k?k+'–'+e:''+k,x=X(r[0]),y=Y(r[1]);if(x<-20||y<-20||x>w+20||y>h+20)return;pg.fillStyle=RED;pg.strokeStyle='#fff';pg.lineWidth=2*u;pg.beginPath();pg.arc(x,y,(e>k?10:7)*u,0,TAU);pg.fill();pg.stroke();pg.strokeStyle='#000';pg.lineWidth=u;pg.beginPath();pg.arc(x,y,(e>k?11.2:8.2)*u,0,TAU);pg.stroke();pg.fillStyle='#fff';pg.font=`600 ${(e>k?8:9)*u}px system-ui`;pg.textAlign='center';pg.textBaseline='middle';pg.fillText(lab,x,y+.5*u)});
 for(const o of OV.slice())o(pg,{w,h,u,pp,X,Y});
}

/* ---- gesti sul piano (T5.1b2, regola 7 del contratto): mouse (sposta, sonda, hover, rotellina) e tocco (un dito sposta, due dita zoom, pressione lunga = sonda) ---- */
const LPMS=450,LPPX=10,TP=new Map(),HS=[],HK=['mouseDown','mouseMove','mouseUp','touchDown','touchMove','touchUp','blocksProbe'];
let pan=null,probing=false,hv=null,tLP=null,tProbe=false,tMid=null;
const fire=(k,e)=>{for(const h of HS.slice())if(h[k]&&h[k](e))return true;return false};     /* il primo handler che risponde true consuma l'evento */
const each=(k,e)=>{for(const h of HS.slice())if(h[k])h[k](e)};                                  /* osservatori: risposta ignorata */
const blocked=()=>HS.some(h=>h.blocksProbe&&h.blocksProbe());
const setPT=e=>{state.pl.probe=service.toComplex(e.clientX,e.clientY);state.pl.START=state.pl.probe.slice();pdot=true;probeUpdate();H.chip()};
const zoomAt=(cx,cy,f)=>{const[px,py]=service.toComplex(cx,cy),nv=Math.min(Math.max(8,state.s3.R/.225),Math.max(2e-4,state.pl.vs*f));state.pl.vcx=px-(px-state.pl.vcx)*nv/state.pl.vs;state.pl.vcy=py-(py-state.pl.vcy)*nv/state.pl.vs;state.pl.vs=nv;tw=null};
const panBy=(dx,dy)=>{const k=unit(pc.getBoundingClientRect());state.pl.vcx-=dx/k;state.pl.vcy+=dy/k;tw=null};
const tMD=()=>{const[a,b]=[...TP.values()];return[(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)||1]};
function tpDown(e){H.markTouch();TP.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,moved:false});clearTimeout(tLP);tProbe=false;hv=null;
 if(TP.size===1){tLP=setTimeout(()=>{const p=TP.size===1&&[...TP.values()][0];if(p&&!p.moved&&!blocked()){tProbe=true;if(navigator.vibrate)navigator.vibrate(12);setPT({clientX:p.x,clientY:p.y})}},LPMS)}
 else if(TP.size===2){tProbe=false;tMid=tMD()}}
function tpMove(e){const p=TP.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;
 if(TP.size>=2){const m=tMD();panBy(m[0]-tMid[0],m[1]-tMid[1]);zoomAt(m[0],m[1],tMid[2]/m[2]);tMid=m;H.renderPlan();return}
 if(tProbe){setPT(e);return}
 let dx,dy;if(!p.moved){if(Math.hypot(p.x-p.x0,p.y-p.y0)<LPPX)return;p.moved=true;clearTimeout(tLP);dx=p.x-p.x0;dy=p.y-p.y0}else{dx=p.x-ox;dy=p.y-oy}
 panBy(dx,dy);H.renderPlan()}
function tpUp(e){TP.delete(e.pointerId);clearTimeout(tLP);if(TP.size===0)tProbe=false;else if(TP.size===1){const p=[...TP.values()][0];p.x0=p.x;p.y0=p.y;p.moved=true}}
function bindGestures(){
 pc.addEventListener('contextmenu',e=>e.preventDefault());
 pc.addEventListener('pointerdown',e=>{try{pc.setPointerCapture(e.pointerId)}catch(_){}
  if(e.pointerType==='touch'){tpDown(e);each('touchDown',e);return}
  if(fire('mouseDown',e))return;
  if(e.button===0&&!e.shiftKey){probing=true;setPT(e)}else pan=[e.clientX,e.clientY]});
 pc.addEventListener('pointerleave',()=>{hv=null;H.chip()});
 pc.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'){if(fire('touchMove',e))return;tpMove(e);return}
  if(fire('mouseMove',e))return;
  hv=pan?null:service.toComplex(e.clientX,e.clientY);H.chip();
  if(probing)setPT(e);else if(pan){panBy(e.clientX-pan[0],e.clientY-pan[1]);pan=[e.clientX,e.clientY];H.renderPlan()}});
 const up=e=>{if(e.pointerType==='touch'){each('touchUp',e);tpUp(e);return}if(fire('mouseUp',e))return;probing=false;pan=null};
 pc.addEventListener('pointerup',up);pc.addEventListener('pointercancel',up);
 pc.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(e.deltaY*.0015));H.renderPlan()},{passive:false})}

/* ---- pannello del piano (T5.1b3): specchio dei controlli principali, pagine «Generale»/«Newton», apertura e chiusura ---- */
const PLM=[['bn'],['it','itv'],['pb'],['pp'],['c'],['lv','lvv']],PLB=['s1','st','rs','d1','fit'];
function syncPanel(){for(const[k,b]of PLM){const o=$(k),p=$('pl-'+k);if(o.type==='range'&&p.max!==o.max)p.max=o.max;
  if(o.type==='checkbox'){if(p.checked!==o.checked)p.checked=o.checked}else if(p.value!==o.value)p.value=o.value;
  if(p.disabled!==o.disabled)p.disabled=o.disabled;if(b&&$('pl-'+b).textContent!==$(b).textContent)$('pl-'+b).textContent=$(b).textContent}
 for(const k of PLB){const o=$(k),p=$('pl-'+k);if(p.disabled!==o.disabled)p.disabled=o.disabled}}
function plPage(n){document.querySelectorAll('#pl-seg button').forEach(x=>x.setAttribute('aria-checked',x.dataset.plb===String(n)));document.querySelectorAll('#plan-panel [data-plp]').forEach(d=>d.hidden=d.dataset.plp!==String(n))}
function bindPanel(){if(!$('plan-panel'))return;
 for(const[k]of PLM){const o=$(k),p=$('pl-'+k);for(const t of['input','change'])p.addEventListener(t,()=>{if(o.type==='checkbox')o.checked=p.checked;else o.value=p.value;o.dispatchEvent(new Event(t,{bubbles:true}));H.syncPl()})}
 for(const k of PLB)$('pl-'+k).onclick=()=>{$(k).click();H.syncPl()};
 /* 2.4: «Vista intera» in entrambe le pagine del pannello: stessa funzione condivisa, mai disabilitata */
 for(const i of['pl-vi','pl-vi2'])$(i).onclick=()=>{H.vistaIntera();H.syncPl()};
 document.querySelectorAll('#pl-seg button').forEach(b=>b.onclick=()=>plPage(b.dataset.plb));
 $('toggle-plan').onclick=()=>{const p=$('plan-panel');if(p.classList.contains('open'))p.classList.remove('open');else{plPage($('bn').checked?2:1);p.classList.add('open');H.syncPl()}};
 $('close-plan').onclick=()=>$('plan-panel').classList.remove('open')}

/* ---- servizio (contratto, §6): coordinate client (clientX/clientY) <-> numero complesso; unitPx = px CSS per unità; overlay dopo il disegno base ---- */
const unit=r=>Math.min(r.width,r.height)/(2*state.pl.vs);
const service={
 toComplex(cx,cy){const r=pc.getBoundingClientRect(),k=unit(r);return[state.pl.vcx+(cx-r.left-r.width/2)/k,state.pl.vcy-(cy-r.top-r.height/2)/k]},
 fromComplex(re,im){const r=pc.getBoundingClientRect(),k=unit(r);return[r.left+r.width/2+(re-state.pl.vcx)*k,r.top+r.height/2-(im-state.pl.vcy)*k]},
 unitPx(){return unit(pc.getBoundingClientRect())},
 /* fn(ctx, {w,h,u,pp,X,Y}): ctx = canvas 2D del piano, w/h in px canvas, u = dpr, pp = px per unità, X/Y = conversioni Re/Im -> px canvas. Ordine di registrazione = ordine di disegno. */
 addOverlay(fn){if(typeof fn!=='function')throw new TypeError('addOverlay: fn non è una funzione');OV.push(fn);return()=>{const i=OV.indexOf(fn);if(i>=0)OV.splice(i,1)}},
 /* regola 7 del contratto: h = {mouseDown, mouseMove, mouseUp, touchMove (true = consumato), touchDown, touchUp (osservatori), blocksProbe}; tutte facoltative */
 addPointerHandler(h){if(!h||typeof h!=='object')throw new TypeError('addPointerHandler: h non è un oggetto');
  for(const k of Object.keys(h)){if(!HK.includes(k))throw new Error('addPointerHandler: chiave sconosciuta: '+k);if(typeof h[k]!=='function')throw new TypeError('addPointerHandler: '+k+' non è una funzione')}
  HS.push(h);return()=>{const i=HS.indexOf(h);if(i>=0)HS.splice(i,1)}},
 touches(){return TP},cancelLongPress(){clearTimeout(tLP)},longPressMs(){return LPMS},longPressPx(){return LPPX}
};

/* ---- controlli della modalità Newton (T5.1c3): bn (modalità), it (iterazioni), pb (palette dei bacini), c (bande di |f|); pp (palette di fase) è di panel.js.
   Assegnati al mount come le vecchie righe del legacy (prima di capt, che il legacy aggancia a bn con addEventListener) ---- */
function bindControls(){const on=(id,t,fn)=>{const e=$(id);if(e)e[t]=fn};
 on('bn','onchange',e=>{state.pl.mode=e.target.checked?'new':'dom';const nw=state.pl.mode==='new';for(const i of['it','pb','d1','st','rs'])$(i).disabled=!nw;$('pp').disabled=nw;$('c').disabled=nw;H.rebuild()});
 on('pb','onchange',e=>{state.pl.pbs=e.target.value;H.build();H.full()});
 on('c','onchange',e=>{state.s3.cont=e.target.checked;H.renderPlan()});
 on('it','oninput',e=>{state.pl.IT=+e.target.value;$('itv').textContent=state.pl.IT;H.renderPlan()})}

function mount(ctx){H=ctx.host;pc=$('plan');glc=$('planGL');pg=pc.getContext('2d');bindProbe();bindGestures();bindPanel();bindControls()}


/* ---- persistenza (T4.5): fetta «view.pl»; i controlli di Newton si impostano con gli helper di shared/dom; tween e cammino della sonda sono di questo modulo ---- */
registerPersist('view.pl',{version:2,
 get:()=>({newton:{on:state.pl.mode==='new',iterations:state.pl.IT,basinPalette:state.pl.pbs},plan:{cx:state.pl.vcx,cy:state.pl.vcy,scale:state.pl.vs},probe:state.pl.probe.slice()}),
 set:(o,opt)=>{const ph=opt&&opt.phase;
  switch(ph){
   case 'newton-off':if(o.newton&&state.pl.mode==='new'){$('bn').checked=false;ev('bn','change')}break;
   case 'newton':if(o.newton){const n=o.newton;sl('it',n.iterations);sel('pb',n.basinPalette);ck('bn',n.on)}break;
   case 'piano':if(o.plan){state.pl.vcx=o.plan.cx;state.pl.vcy=o.plan.cy;state.pl.vs=o.plan.scale;tw=null;state.sec.rx=null}break;
   case 'sonda':if(o.probe){state.pl.probe=o.probe.slice();state.pl.START=state.pl.probe.slice();path=[]}break;
   default:throw new Error('view.pl: fase sconosciuta: '+ph)}}});

registerView('plane',{mount,resize(){},draw(){}});
provide('plane',service);

export const legacyBridge={syncPanel,hover:()=>hv,clearHover:()=>{hv=null},calc,probeUpdate,getPath:()=>path,isDot:()=>pdot,setDot:v=>{pdot=!!v},stopTween:()=>{tw=null},dive,tweenStep,drawPlan,glDraw:()=>{if(gl)glDraw()},initGL,hasGL:()=>!!gl,glErr:()=>glErr,setDpr:v=>{dpr=v}};
