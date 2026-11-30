var DQ={on:false,scale:.5,iter:10,ms:0,ema:0,n:0};function ITeff(){return DQ.on?Math.min(IT,DQ.iter):IT}function itLabel(){return DQ.on?`anteprima ${Math.round(DQ.scale*100)}% · ${ITeff()} iter · ${DQ.ms.toFixed(0)} ms/frame`:`${IT} iterazioni`}
const $=id=>document.getElementById(id),TAU=Math.PI*2,RED='#ff1a1a',CRED='#d62728',CBLUE='#2f6fd6',CGRN='#2ca02c',ZM=1.26;
const LS0=81;/* 2.6: posizione iniziale (0–100) degli slider di intensità: corrisponde all'intensità fissa della 2.5 */
let K=[-1,0,0,1,0,0,0,0,0],KJ=[0,0,0,0,0,0,0,0,0],FV=0,AV=-1,SEED=null,SEEDP=null,SEEDA=null,FACT=null,FA=[1,0],START=[.55,.85],HOLDV=false,AHOLD=false,RYH=null,RYL=null,FZF=false,R=1.8,hs=1,mode='dom',cont=true,lg=true,auto=false,anim=false,upm='gh',lv=2,IT=20,polar=true,half=false,showR=true,pph='att',pbs='att',SMO=false,LU=false,LD=false,SXU=false,SXD=false,IU=LS0,ID=LS0,IBU=LS0,IBD=LS0,LMK=false,MAT=0,SECV=true;
const CLIM=1e6;
let yaw=-.7,pitch=.85,zoom=1,cx3=0,cy3=0,panDirty=false,pan3=null,rcSeen=false,probe=[.55,.85],pdot=false,path=[],dpr=1,yoff=0,vcx=0,vcy=0,vs=1.8,tw=null,drag=null,CW=1,CH=1,cyw=1,syw=0,cpt=1,spt=0,SS=1;
let RT=[],CX=[],CV=[],XN,YN,MV,CL,PV=[],Q4,QD=[],HT=[],BD=[],PX,PY,PD,mmax=1,ci=0;
const pc=$('plan'),glc=$('planGL'),sc=$('surf'),rl=$('rl'),pg=pc.getContext('2d'),sf=sc.getContext('2d'),sb=$('surfBG'),bg=sb.getContext('2d'),sgl=$('surfGL'),rg=rl.getContext('2d');let sg=sf;
const CC={},css=v=>CC[v]||(CC[v]=getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#777');
const tr=a=>{a=a.slice();while(a.length>1&&Math.abs(a[0])<1e-12)a.shift();return a};
const F=(x,y)=>{let fr=K[8],fi=KJ[8],dr=0,di=0;for(let k=7;k>=0;k--){const a=dr*x-di*y+fr,b=dr*y+di*x+fi;dr=a;di=b;const p=fr*x-fi*y+K[k],q=fr*y+fi*x+KJ[k];fr=p;fi=q}return[fr,fi,dr,di]};
const mod=(x,y)=>{const f=F(x,y);return Math.hypot(f[0],f[1])};
function newton(x,y){const f=F(x,y),d=f[2]*f[2]+f[3]*f[3];if(d<1e-18)return null;return[x-(f[0]*f[2]+f[1]*f[3])/d,y-(f[1]*f[2]-f[0]*f[3])/d]}
function ok(L,C,h){const a=C*Math.cos(h),b=C*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055};
 return[e(4.0767416621*l-3.3077115913*m+.2309699292*s),e(-1.2684380046*l+2.6097574011*m-.3413193965*s),e(-.0041960863*l-.7034186147*m+1.707614701*s)]}
const hsl=(h,s,l)=>{const a=s*Math.min(l,1-l),f=k=>{const t=(k+h*12)%12;return l-a*Math.max(-1,Math.min(t-3,9-t,1))};return[f(0),f(8),f(4)]};
const ST=[[0,[244,208,52]],[.25,[58,170,86]],[.5,[28,140,200]],[.75,[84,60,168]],[.875,[170,150,205]],[1,[244,208,52]]];
const stc=t=>{for(let i=1;i<ST.length;i++)if(t<=ST[i][0]){const a=ST[i-1],b=ST[i],u=(t-a[0])/(b[0]-a[0]);return a[1].map((v,k)=>(v+(b[1][k]-v)*u)/255)}};
const A33=f=>Array.from({length:33},(_,i)=>f(i/32));
const PH={att:A33(stc),iso:A33(t=>ok(.74,.12,TAU*t+.9)),lum:A33(t=>ok(.66+.14*Math.cos(TAU*t+.5),.13,TAU*t+.9))};
/* ===== 2.3 — Palette fase: associazione angolo → colore =====
   x = arg f / 2π (mod 1): 0° → x=0, +90° → .25, ±180° → .5, −90° → .75, 360° → x=1 (stesso colore di x=0: palette ciclica, verificato al caricamento).
   Attuale (invariata): giallo 0°, verde +90°, blu 180°, viola −90°.
   Rosso/blu: arg>0 (Im f>0) rosso, arg<0 blu. Percorso in OKLCH con chroma ridotta al massimo dentro sRGB (come CSS Color 4, senza clipping dei canali): bianco a 0°,
              rosso L≈.64 a +90° e blu L≈.52 a −90° (massima saturazione), poi entrambi convergono a ±180° nello stesso viola-magenta (L≈.50), senza salti e senza nero.
   Grigi: bianco a 0°, grigio medio a ±90°, nero a ±180° (luminosità OKLab lineare nell’angolo); la scala è simmetrica, quindi θ e −θ hanno lo stesso grigio.
   Marcatori (solo GPU, larghezza ≈ 2 px costante sullo schermo): giallo ogni 30° (12 per giro, 0° compreso) o arancione ogni 45° (8 per giro). */
const mxA=(a,m=1e-9)=>{for(let i=0;i<a.length;i++)if(a[i]>m)m=a[i];return m},okMaxC=(L,h)=>{let lo=0,hi=.4;for(let i=0;i<24;i++){const c=(lo+hi)/2,a=c*Math.cos(h),b=c*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3,r=4.0767416621*l-3.3077115913*m+.2309699292*s,g=-1.2684380046*l+2.6097574011*m-.3413193965*s,bb=-.0041960863*l-.7034186147*m+1.707614701*s,e=1e-6;if(r>=-e&&r<=1+e&&g>=-e&&g<=1+e&&bb>=-e&&bb<=1+e)lo=c;else hi=c}return lo},
 sst=t=>t*t*(3-2*t),mx=(a,b,t)=>a+(b-a)*t,
 rbc=x=>{const t=x>.5?x-1:x,u=Math.abs(t)*2,red=t>=0,Lp=red?.64:.52,Hp=red?.5073:4.6077,He=5.67,e=u<=.5?sst(u/.5):sst((u-.5)/.5),
  L=u<=.5?mx(1,Lp,e):mx(Lp,.50,e),h=u<=.5?Hp:mx(Hp,red?He-TAU:He,e),C=u<=.5?.27*Math.pow(sst(u/.5),.8):mx(.27,.20,e);return ok(L,Math.min(C,.97*okMaxC(L,h)),h)},
 gyc=x=>ok(Math.abs(1-2*x),0,0);
PH.rb=A33(rbc);PH.gy=A33(gyc);PH.go=PH.gy;
const MK={gy:{n:12,c:[1,.8,0]},go:{n:8,c:[1,.45,0]}},PMK=()=>mode==='dom'&&MK[pph]||null;
/* 2.3: nuovo shading (superficie liscia e/o luci e/o lucido), solo WebGL2. Quattro controlli indipendenti: Superficie liscia, Materiale, Luce superiore, Luce inferiore. Tutto spento: resa e mesh identiche alla 2.2 */
const /* fp32 in GPU: niente percorso liscio se f(z) o la posizione del piano uscirebbero dalla precisione/dal range di un float */
 pixOK=()=>{let s=0;const a=Math.hypot(cx3,cy3)+1.5*R;for(let k=0;k<9;k++)s+=Math.hypot(K[k],KJ[k])*a**k;return isFinite(s)&&s<1e30},
 /* Luci nel riferimento della geometria (X=(Re z−cx)/R, Y=(Im z−cy)/R, Z=altezza, Re(z) = X, Im(z) = Y; azimut antiorario da Re(z)+): ruotano con la superficie, non con la camera.
    Inferiore: faretto laterale a livello del piano di Gauss (Z=0), azimut 210°, raggio Rl=max(1,6; .9·quota superiore); punta al centro in pianta, a quota Z=Rl, cioè 45° verso l’alto (un bersaglio sul piano non darebbe 45°).
    Superiore: sopra la quota superiore visualizzata (quota+max(.5; .35·quota)), azimut 120°, orientato a 50° verso il centro della conca (X=Y=0, metà quota del piano |f|=quota); la distanza orizzontale ne segue (≈.84·dislivello). */
 lights=()=>{const zt=hm(mmax),zc=Math.max(.05,.5*hm(lv)),rad=a=>a*Math.PI/180,Rl=Math.max(1.6,.9*zt),Zs=zt+Math.max(.5,.35*zt),off=(Zs-zc)/Math.tan(rad(50)),sph=(r,az,el)=>[r*Math.cos(rad(el))*Math.cos(rad(az)),r*Math.cos(rad(el))*Math.sin(rad(az)),r*Math.sin(rad(el))],Du=Math.max(2.2,1.1*zt+.9),Dl=Math.max(2,zt+.8);
  return{sp:[off*Math.cos(rad(120)),off*Math.sin(rad(120)),Zs],st:[0,0,zc],dp:[Rl*Math.cos(rad(210)),Rl*Math.sin(rad(210)),0],dt:[0,0,Rl],bp:sph(Du,300,62),bt:[0,0,0],ep:sph(Dl,30,-40),et:[0,0,0]}},
 dim=p=>(Math.pow(30,p/100)-1)/(Math.pow(30,81/100)-1);

const PALTIP='Angolo → colore (arg f). Attuale: giallo 0°, verde +90°, blu 180°, viola −90°. Rosso/blu: rosso arg>0, blu arg<0; bianco a 0°, viola-magenta a ±180°. Grigi: bianco 0°, grigio ±90°, nero ±180°; marcatori gialli ogni 30° o arancioni ogni 45° (solo con WebGL2).';
for(const id of['pp','p-pp','pl-pp'])$(id).title=PALTIP;
/* continuità 0°/360° e assenza di salti nelle tre nuove palette (diagnostica in console, nessun effetto sui calcoli) */
for(const k of['rb','gy']){const P=PH[k];let j=0;for(let i=0;i<32;i++)j=Math.max(j,Math.hypot(...P[i+1].map((v,c)=>v-P[i][c])));if(Math.hypot(...P[32].map((v,c)=>v-P[0][c]))>1e-9||j>.3)console.warn('Palette '+k+': salto di colore',j)}
const MKA=`uniform float uMk,uMw;uniform vec3 uMc;
/* copertura del marcatore: distanza dal multiplo più vicino di 1/uMk giro, divisa per il gradiente schermo (derivata ripiegata sul periodo: nessun artefatto sul taglio ±180°) */
float mka(float t){float m=t*uMk,d=abs(fract(m+.5)-.5);vec2 g=vec2(dFdx(m),dFdy(m));g-=uMk*floor(g/uMk+.5);return 1.-smoothstep(.5*uMw,1.5*uMw,d/max(length(g),1e-6));}`;
const OI=['#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7','#999999'].map(h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255));
const bcols=()=>{const n=Math.max(RT.length,1);return Array.from({length:8},(_,k)=>pbs==='oi'?OI[k%8]:pbs==='iso'?ok(.72,.14,TAU*k/n+.5):hsl((k/n+.3)%1,.72,.55))};
function pcol(t){const x=(t-Math.floor(t))*32,i=Math.floor(x),u=x-i,a=PH[pph][i],b=PH[pph][Math.min(i+1,32)];return a.map((v,k)=>v+(b[k]-v)*u)}
const nearest=(x,y)=>{let b=0,bd=1e9;RT.forEach((r,k)=>{const d=Math.hypot(x-r[0],y-r[1]);if(d<bd){bd=d;b=k}});return b};
function colorAt(x,y){if(mode==='dom'){const f=F(x,y);return pcol(Math.atan2(f[1],f[0])/TAU)}
 let px=x,py=y;for(let i=0;i<30;i++){const p=newton(px,py);if(!p)break;px=p[0];py=p[1];if(mod(px,py)<1e-7)break}
 return RT.length?bcols()[nearest(px,py)]:[.2,.2,.25]}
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
function glDraw(){const r=new Float32Array(16);RT.slice(0,8).forEach((z,k)=>{r[2*k]=z[0];r[2*k+1]=z[1]});
 gl.viewport(0,0,glc.width,glc.height);gl.uniform2f(U.uRes,glc.width,glc.height);gl.uniform2f(U.uC,vcx,vcy);gl.uniform1f(U.uS,vs);gl.uniform1f(U.uL,lv);gl.uniform1fv(U.uKJ,new Float32Array(KJ));gl.uniform1fv(U.uK,new Float32Array(K));gl.uniform2fv(U.uR,r);
 gl.uniform3fv(U.uP,new Float32Array(PH[pph].flat()));gl.uniform3fv(U.uB,new Float32Array(bcols().flat()));gl.uniform1i(U.uMode,mode==='dom'?0:1);gl.uniform1i(U.uIter,ITeff());gl.uniform1i(U.uBands,cont?1:0);gl.uniform1i(U.uNR,Math.min(RT.length,8));{const mk=PMK();gl.uniform1f(U.uMk,mk?mk.n:0);gl.uniform1f(U.uMw,dpr*glc.width/pc.width);gl.uniform3fv(U.uMc,new Float32Array(mk?mk.c:[0,0,0]))}gl.drawArrays(gl.TRIANGLES,0,3)}
function renderPlan(){if(gl)glDraw();drawPlan();chip()}
/* 1.9: il piano non è più necessariamente quadrato (schermo intero): vs = semi-estensione del lato corto; px per unità = lato corto/(2·vs) */
const pxu=r=>Math.min(r.width,r.height)/(2*vs),p2z=(cx,cy)=>{const r=pc.getBoundingClientRect(),k=pxu(r);return[vcx+(cx-r.left-r.width/2)/k,vcy-(cy-r.top-r.height/2)/k]};
let hv=null;const hz=e=>p2z(e.clientX,e.clientY);const hasMouse=()=>!!(window.matchMedia&&matchMedia('(any-hover:hover)').matches);
function chip(){const z=R/vs;$('gpuv').textContent=(gl?'GPU WebGL2':glErr)+` · zoom ×${z.toFixed(z<100?1:0)} · ${itLabel()}`;
 let s='Cursore: ?';const q=hv||(pdot&&!hasMouse()?probe:null);$('curp').classList.toggle('on',!!q&&!hv);if(q){const a=curItems(q[0],q[1],F(q[0],q[1]),0);if(a)s=curHTML(a)}$('chipv').innerHTML=s;eolFix($('chipv'))}
let SN;
function snap(nu,nv,W){const n=XN.length,X0=XN.slice(),Y0=YN.slice(),DX=new Float64Array(n),DY=new Float64Array(n),done=[];SN=new Uint8Array(n);
 for(const r of RT){const rx=(r[0]-cx3)/R,ry=(r[1]-cy3)/R;if(Math.max(Math.abs(rx),Math.abs(ry))>.9||(polar&&Math.hypot(rx,ry)>.9)||(half&&ry<-1e-9)||done.some(q=>Math.hypot(q[0]-rx,q[1]-ry)<.02))continue;done.push([rx,ry]);
  let b=0,bd=1e9;for(let k=0;k<n;k++){const d=(X0[k]-rx)**2+(Y0[k]-ry)**2;if(d<bd){bd=d;b=k}}
  const i=Math.floor(b/W),j=b%W;if(polar&&i===0)continue;const nb=[];if(j>0)nb.push(b-1);if(j<nv)nb.push(b+1);if(i>0)nb.push(b-W);if(i<nu)nb.push(b+W);
  const h=Math.max(...nb.map(m=>Math.hypot(X0[m]-X0[b],Y0[m]-Y0[b]))),p=2.5*h,x0=X0[b],y0=Y0[b];
  for(let k=0;k<n;k++){const e=Math.hypot(X0[k]-x0,Y0[k]-y0);if(e<1e-9)SN[k]=1;if(e<p){const w=Math.cos(Math.PI/2*e/p)**2;DX[k]+=(rx-x0)*w;DY[k]+=(ry-y0)*w}}}
 for(let k=0;k<n;k++){const i=Math.floor(k/W),j=k%W;if(polar?i===nu:(i===0||i===nu||j===nv||(!half&&j===0)))continue;XN[k]=X0[k]+DX[k];YN[k]=Y0[k]+(half&&(polar?(j===0||j===nv):j===0)?0:DY[k])}}
const LV=8,CAP=42000;let SR=[],LF=[];
function build(){const nu=polar?28:84,nv=polar?(half?48:96):(half?42:84),NU=nu*LV,NV=nv*LV,key=(U,V)=>U*(NV+1)+V,
 pos=(U,V)=>{const u=U/LV,v=V/LV;if(polar){const r=u/nu,t=(half?Math.PI:TAU)*v/nv;return[r*Math.cos(t),r*Math.sin(t)]}return[u/nu*2-1,half?v/nv:v/nv*2-1]},
 fix=(U,V)=>polar?U===NU:(U===0||U===NU||V===NV||(!half&&V===0)),ax=(U,V)=>half&&(polar?(V===0||V===NV):V===0);
 SR=[];const done=[];
 for(const r of RT){const rx=(r[0]-cx3)/R,ry=(r[1]-cy3)/R;if(Math.max(Math.abs(rx),Math.abs(ry))>.9||(polar&&Math.hypot(rx,ry)>.9)||(half&&ry<-1e-9)||done.some(q=>Math.hypot(q[0]-rx,q[1]-ry)<.02))continue;done.push([rx,ry]);
  let bi=0,bj=0,bd=1e9;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=pos(i*LV,j*LV),d=(p[0]-rx)**2+(p[1]-ry)**2;if(d<bd){bd=d;bi=i;bj=j}}
  if(polar&&bi===0)continue;const p0=pos(bi*LV,bj*LV),nb=[];if(bj>0)nb.push([bi,bj-1]);if(bj<nv)nb.push([bi,bj+1]);if(bi>0)nb.push([bi-1,bj]);if(bi<nu)nb.push([bi+1,bj]);
  const h=Math.max(...nb.map(([i,j])=>{const q=pos(i*LV,j*LV);return Math.hypot(q[0]-p0[0],q[1]-p0[1])}));SR.push({x0:p0[0],y0:p0[1],dx:rx-p0[0],dy:ry-p0[1],p:2.2*h})}
 const warp=(U,V)=>{const p=pos(U,V);if(fix(U,V))return p;let dx=0,dy=0;for(const s of SR){const e=Math.hypot(p[0]-s.x0,p[1]-s.y0);if(e<s.p){const w=Math.cos(Math.PI/2*e/s.p)**2;dx+=s.dx*w;dy+=s.dy*w}}return[p[0]+dx,p[1]+(ax(U,V)?0:dy)]};
 const VM=new Map(),SN=[];XN=[];YN=[];MV=[];CL=[];PV=[];
 const vid=(U,V)=>{const kk=key(U,V);let id=VM.get(kk);if(id===undefined){id=XN.length;VM.set(kk,id);const p=warp(U,V),o=pos(U,V);const sn=SR.some(s=>Math.hypot(o[0]-s.x0,o[1]-s.y0)<1e-9);XN.push(p[0]);YN.push(p[1]);MV.push(mod(cx3+p[0]*R,cy3+p[1]*R));CL.push(null);SN.push(sn);
  {const f=F(cx3+p[0]*R+(sn?1e-4*R:0),cy3+p[1]*R),m=Math.hypot(f[0],f[1])||1;PV.push(f[0]/m,f[1]/m)}}return id};
 const col=id=>CL[id]||(CL[id]=colorAt(cx3+XN[id]*R+(SN[id]?1e-4*R:0),cy3+YN[id]*R)),mk=(U,V,s)=>({U,V,s,a:vid(U,V),b:vid(U+s,V),c:vid(U+s,V+s),d:vid(U,V+s)});
 let L=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)L.push(mk(i*LV,j*LV,LV));
 if(!HOLDV)mmax=mxA(MV);const tol=.5/Math.max(200,Math.min(sc.width,sc.height)*.36),hh=(U,V)=>{const p=warp(U,V);return hm(mod(cx3+p[0]*R,cy3+p[1]*R))};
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
 for(let d=0;d<(DQ.on?1:3);d++){const N=[];let ex=0;for(const c of L){if(c.s>1&&L.length+ex<CAP&&bad(c)){const s=c.s/2;N.push(mk(c.U,c.V,s),mk(c.U+s,c.V,s),mk(c.U+s,c.V+s,s),mk(c.U,c.V+s,s));ex+=3}else N.push(c)}L=N}
 for(let k=0;k<XN.length;k++)col(k);
 const g=(U,V)=>VM.get(key(U,V)),poly=c=>{const{U,V,s}=c,P=[];for(let t=0;t<s;t++){const i=g(U+t,V);if(i!==undefined)P.push(i)}for(let t=0;t<s;t++){const i=g(U+s,V+t);if(i!==undefined)P.push(i)}for(let t=0;t<s;t++){const i=g(U+s-t,V+s);if(i!==undefined)P.push(i)}for(let t=0;t<s;t++){const i=g(U,V+s-t);if(i!==undefined)P.push(i)}return P};
 LF=L.map(c=>({a:c.a,b:c.b,c:c.c,d:c.d,P:poly(c)}));PX=new Float32Array(XN.length);PY=new Float32Array(XN.length);PD=new Float32Array(XN.length);
 BD=polar?Array.from({length:97},(_,k)=>{const t=(half?Math.PI:TAU)*k/96;return[Math.cos(t),Math.sin(t)]}):(half?[[-1,0],[1,0],[1,1],[-1,1]]:[[-1,-1],[1,-1],[1,1],[-1,1]]);heights()}
const hm=m=>lg?.9*hs*Math.log1p(m)/Math.log1p(mmax):.9*hs*m/mmax;
function heights(){const tm=mxA(MV);if(!HOLDV)mmax=tm;let lm=Math.max(.1,+(.8*tm).toPrecision(3));if(HOLDV)lm=Math.max(lm,lv);$('lv').max=lm;$('p-lv').max=lm;if(lv>lm)setLv(lm);HT=Array.from(MV,hm);QD=[];const L=[-.42,-.5,.76],Ln=Math.hypot(...L);
 for(const{a,b,c:c2,d,P}of LF){
  const d1=[XN[c2]-XN[a],YN[c2]-YN[a],HT[c2]-HT[a]],d2=[XN[d]-XN[b],YN[d]-YN[b],HT[d]-HT[b]];let nx=d1[1]*d2[2]-d1[2]*d2[1],ny=d1[2]*d2[0]-d1[0]*d2[2],nz=d1[0]*d2[1]-d1[1]*d2[0];const nn=Math.hypot(nx,ny,nz)||1;if(nz<0){nx=-nx;ny=-ny;nz=-nz}
  const sh=.62+.38*Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/(nn*Ln)),k=[0,1,2].map(t=>Math.round((CL[a][t]+CL[b][t]+CL[c2][t]+CL[d][t])/4*255*sh));
  const q={a,b,c:c2,d,P,k,sh,n:[nx/nn,ny/nn,nz/nn]};if(!g3){q.mn=Math.min(...P.map(t=>MV[t]));q.mx=Math.max(...P.map(t=>MV[t]));q.col=`rgb(${k})`;q.gh=`rgba(${k},.3)`}QD.push(q)}M3.dirty=true}
let _cc=null,_cq=null,_cl=null;
function contour(){if(_cc&&_cq===QD&&_cl===lv)return _cc;const o=[];for(const q of QD){const V=q.P,E=[];for(let e=0;e<V.length;e++){const p=V[e],r=V[(e+1)%V.length],A=MV[p],B=MV[r];if((A<lv)!==(B<lv)){const t=(lv-A)/(B-A);E.push([XN[p]+t*(XN[r]-XN[p]),YN[p]+t*(YN[r]-YN[p])])}}
 for(let t=0;t+1<E.length;t+=2)o.push(E[t],E[t+1])}_cc=o;_cq=QD;_cl=lv;return o}
function setCam(){
 CW=sc.width;CH=sc.height;cyw=Math.cos(yaw);syw=Math.sin(yaw);cpt=Math.cos(pitch);spt=Math.sin(pitch);
 const isFS = document.fullscreenElement===$('w3') || $('w3').classList.contains('is-fullscreen');
 const isMobile = window.innerWidth <= 900 || ('ontouchstart' in window);
 const pOpen = $('surf-panel').classList.contains('open') || $('coeffs-panel').classList.contains('open');
  const xOffset = (isFS && isMobile && pOpen && CW > CH) ? CW * 0.22 : 0;
 SS=zoom*Math.min(CW,CH)*.36;
 return xOffset;
}
function proj(X,Y,Z, xOff=0){const x1=X*cyw-Y*syw,y1=X*syw+Y*cyw,z=Z-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,p=9/(9+d);return[CW/2 + xOff + (x1*p+.1)*SS,CH*.54-yoff*CH-v*p*SS,d]}
function clipPoly(V,c,below){const o=[],zc=hm(c);for(let k=0;k<V.length;k++){const P=V[k],Q=V[(k+1)%V.length],iP=below?P[3]<=c:P[3]>=c,iQ=below?Q[3]<=c:Q[3]>=c;if(iP)o.push(P);if(iP!==iQ){const t=(c-P[3])/(Q[3]-P[3]);o.push([P[0]+t*(Q[0]-P[0]),P[1]+t*(Q[1]-P[1]),zc,c])}}return o}
function toPoly(P,q,xOff){const pts=[];let d=0;for(const p of P){const s=proj(p[0],p[1],p[2],xOff);pts.push(s[0],s[1]);d+=s[2]}return{pts,d:d/P.length*4,q}}
function fillQ(q,f,s){const P=q.P;sg.beginPath();sg.moveTo(PX[P[0]],PY[P[0]]);for(let k=1;k<P.length;k++)sg.lineTo(PX[P[k]],PY[P[k]]);sg.closePath();sg.fillStyle=f;sg.fill();if(s){sg.strokeStyle=f;sg.lineWidth=.6*dpr;sg.stroke()}}
function fillPoly(p,f,s){sg.beginPath();sg.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)sg.lineTo(p[k],p[k+1]);sg.closePath();sg.fillStyle=f;sg.fill();if(s){sg.strokeStyle=f;sg.lineWidth=.6*dpr;sg.stroke()}}
function drawSurf2D(ph){secPre();sg=ph==='bg'?bg:sf;const xOff = setCam();const tm=secTm(),t0=secT0(),XS=ph==='bg'?null:Array.from({length:161},(_,k)=>t0+(-1+k/80)*tm).concat(secRoots().filter(t=>Math.abs(t-t0)<=tm)).sort((a,b)=>a-b);const u=dpr,zc=hm(lv),ink=css('--fg'),mut=css('--mut');sg.clearRect(0,0,CW,CH);sg.lineJoin='round';sg.lineCap='round';sg.font=`${12*u}px system-ui`;sg.textBaseline='middle';
 if(!ph)for(let k=0;k<XN.length;k++){const X=XN[k],Y=YN[k],x1=X*cyw-Y*syw,y1=X*syw+Y*cyw,z=HT[k]-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,p=9/(9+d);PX[k]=CW/2+xOff+(x1*p+.1)*SS;PY[k]=CH*.54-yoff*CH-v*p*SS;PD[k]=d}
 const ln=(P,Q,col,w,dash)=>{const a=proj(...P,xOff),b=proj(...Q,xOff);sg.beginPath();sg.setLineDash(dash||[]);sg.moveTo(a[0],a[1]);sg.lineTo(b[0],b[1]);sg.strokeStyle=col;sg.lineWidth=w*u;sg.stroke();sg.setLineDash([])};
 const tx=(P,s,col,al)=>{const a=proj(...P,xOff);sg.fillStyle=col;sg.textAlign=al||'center';sg.fillText(s,a[0],a[1])};
 if(ph!=='fg'){sg.beginPath();BD.forEach((p,k)=>{const s=proj(p[0],p[1],0,xOff);k?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])});sg.closePath();sg.strokeStyle=mut;sg.lineWidth=u;sg.stroke();
 {const Ya=-cy3/R,Xa=-cx3/R;if(Math.abs(Ya)<=1){ln([-1,Ya,0],[1,Ya,0],mut,1,[4*u,4*u]);tx([1.14,Ya,0],'Re(z)',ink)}if(Math.abs(Xa)<=1){ln([Xa,half?0:-1,0],[Xa,1,0],mut,1,[4*u,4*u]);tx([Xa,1.12,0],'Im(z)',ink)}}
 if(cx3||cy3){sg.save();sg.font=`${12*u}px system-ui`;sg.textAlign='right';sg.textBaseline='bottom';sg.fillStyle=mut;sg.fillText('Centro '+tfc(cx3,cy3),CW-10*u,CH-8*u);sg.restore()}
 {const XA=-1.18,top=mxA(HT,-Infinity),hl=(P,s,col,al)=>{const a=proj(...P,xOff);sg.lineWidth=3.5*u;sg.strokeStyle=css('--card');sg.textAlign=al;sg.strokeText(s,a[0],a[1]);sg.fillStyle=col;sg.fillText(s,a[0],a[1])};let fmn=0;if(showR)for(let k=0;k<=80;k++)fmn=Math.min(fmn,secF(t0+(-1+k/40)*tm)[0]);
  const cand=lg?Array.from({length:30},(_,k)=>[1,2,5][k%3]*10**(Math.floor(k/3)-1)).filter(v=>hm(v)<=top):ticks(0,mmax).filter(v=>v>0&&hm(v)<=top+1e-9),tk=[[0,0]],ng=[];let last=0;
  for(const v of cand){const h=hm(v);if(h-last>.07){tk.push([v,h]);last=h}}last=0;if(fmn<0)for(const v of cand){const h=hm(v);if(v<=-fmn&&h-last>.07){ng.push([-v,-h]);last=h}}
  const lo=ng.length?ng[ng.length-1][1]:0;ln([XA,0,lo],[XA,0,top],mut,1);for(const[v,h]of[...ng,...tk]){ln([XA,0,h],[XA-.04,0,h],mut,1);hl([XA-.07,0,h],tf(v),v===0?ink:mut,'right')}hl([XA,0,top+.09],'|f(z)|',ink,'center')}
 }
 if(ph==='bg'){sg=sf;return}
 if(ph!=='fg'){const lo=[],hi=[],Pq=q=>{const o=[];for(const k of q.P)o.push(PX[k],PY[k]);return o},Dq=q=>PD[q.a]+PD[q.b]+PD[q.c]+PD[q.d];
 for(const q of QD){if(q.mx<=lv)lo.push({pts:null,d:Dq(q),q});else if(q.mn>=lv){if(upm!=='no')hi.push({pts:null,d:Dq(q),q})}
  else{const V=q.P.map(k=>[XN[k],YN[k],HT[k],MV[k]]),A=clipPoly(V,lv,true);if(A.length>2)lo.push(toPoly(A,q,xOff));if(upm!=='no'){const B=clipPoly(V,lv,false);if(B.length>2)hi.push(toPoly(B,q,xOff))}}}
 lo.sort((x,y)=>y.d-x.d);hi.sort((x,y)=>y.d-x.d);for(const p of lo)p.pts?fillPoly(p.pts,p.q.col,true):fillQ(p.q,p.q.col,true);
 const pl=toPoly(BD.map(p=>[p[0],p[1],zc]),null,xOff).pts;fillPoly(pl,'rgba(128,128,128,.26)');sg.strokeStyle='rgba(110,108,104,.9)';sg.lineWidth=u;sg.stroke();
 const cs=contour();for(const[wd,col]of[[4.5,'#fff'],[2.4,'#111']]){sg.beginPath();for(let k=0;k<cs.length;k+=2){const a=proj(cs[k][0],cs[k][1],zc,xOff),b=proj(cs[k+1][0],cs[k+1][1],zc,xOff);sg.moveTo(a[0],a[1]);sg.lineTo(b[0],b[1])}sg.lineWidth=wd*u;sg.strokeStyle=col;sg.stroke()}
 for(const p of hi){const f=upm==='gh'?p.q.gh:p.q.col,st=upm!=='gh';p.pts?fillPoly(p.pts,f,st):fillQ(p.q,f,st)}}
 if(showR&&tm>0)for(let[sgn,col,dash,wd]of[[0,CBLUE,[],2.6],[1,CRED,[6*u,5*u],2.4]]){sg.beginPath();sg.setLineDash(dash);for(let k=0;k<XS.length;k++){const x=XS[k],f=secF(x),pp=secP(x),v=f[0],h=sgn?(v<0?-1:1)*hm(Math.abs(v)):hm(Math.hypot(f[0],f[1])),s=proj((pp[0]-cx3)/R,(pp[1]-cy3)/R,h,xOff);k?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])}sg.strokeStyle=col;sg.lineWidth=wd*u;sg.stroke();sg.setLineDash([])}
 {const XA=-1.18,a=proj(XA+.015,0,zc,xOff),t=proj(XA+.10,0,zc,xOff),sd=t[0]>=a[0]?1:-1,lb=lv.toFixed(2),dx=a[0]-t[0],dy=a[1]-t[1],Ln=Math.hypot(dx,dy)||1,ux=dx/Ln,uy=dy/Ln,hd=6*u;
  sg.beginPath();sg.moveTo(t[0],t[1]);sg.lineTo(a[0],a[1]);sg.strokeStyle=ink;sg.lineWidth=1.5*u;sg.stroke();
  sg.beginPath();sg.moveTo(a[0],a[1]);sg.lineTo(a[0]-ux*hd-uy*hd*.5,a[1]-uy*hd+ux*hd*.5);sg.lineTo(a[0]-ux*hd+uy*hd*.5,a[1]-uy*hd-ux*hd*.5);sg.closePath();sg.fillStyle=ink;sg.fill();
  sg.textAlign='center';const mx=(a[0]+2*t[0])/3,my=(a[1]+t[1])/2-9*u;sg.fillStyle=ink;sg.fillText(lb,mx,my)}
 
 if(mode==='new'||pdot){
  if(mode==='new'){sg.strokeStyle='#fff';sg.lineWidth=2*u;sg.beginPath();path.forEach((p,i)=>{const s=proj((p[0]-cx3)/R,(p[1]-cy3)/R,hm(mod(p[0],p[1])),xOff);i?sg.lineTo(s[0],s[1]):sg.moveTo(s[0],s[1])});sg.stroke()}
  const pn=[(probe[0]-cx3)/R,(probe[1]-cy3)/R],b=proj(pn[0],pn[1],0,xOff),t=proj(pn[0],pn[1],hm(mod(probe[0],probe[1])),xOff);sg.strokeStyle='#ffd400';sg.lineWidth=1.5*u;sg.beginPath();sg.moveTo(b[0],b[1]);sg.lineTo(t[0],t[1]);sg.stroke();
  sg.fillStyle='#ffd400';sg.strokeStyle='#111';sg.beginPath();sg.arc(t[0],t[1],6*u,0,TAU);sg.fill();sg.stroke();
 }

 secDraw3(ln,tx,zc,u);refCirc(u,ink,xOff);
 for(const r of RT){if(Math.hypot(r[0]-cx3,r[1]-cy3)>R||(half&&r[1]<-1e-9))continue;const s=proj((r[0]-cx3)/R,(r[1]-cy3)/R,0,xOff);sg.fillStyle=RED;sg.strokeStyle='#fff';sg.lineWidth=2*u;sg.beginPath();sg.arc(s[0],s[1],5.5*u,0,TAU);sg.fill();sg.stroke();sg.strokeStyle='#000';sg.lineWidth=u;sg.beginPath();sg.arc(s[0],s[1],6.8*u,0,TAU);sg.stroke()}
sg=sf}
function refCirc(u,ink,xOff=0){const s=[1,2,5].flatMap(c=>[-2,-1,0,1].map(e=>c*10**e)).filter(v=>v<=R/1.65).reduce((a,b)=>Math.max(a,b),.1),t1=half?Math.PI:TAU,ox=-cx3/R,oy=-cy3/R,inW=(X,Y)=>polar?X*X+Y*Y<=1.0001:(Math.abs(X)<=1.0001&&Y<=1.0001&&Y>=(half?-1e-9:-1.0001));
 /* centro in origine: s e 2s come prima. Centro spostato (2.0): multipli del passo s i cui cerchi (centrati sull'origine) attraversano la finestra, al massimo 6 (altrimenti il passo cresce nella serie 1-2-5) */
 let V;const cm=Math.hypot(cx3,cy3),lf=v=>String(+v.toPrecision(6));
 if(!cm)V=2*s<=.9*R?[s,2*s]:[s];
 else{const NS=[1,2,5].flatMap(c=>Array.from({length:10},(_,i)=>c*10**(i-2))).sort((a,b)=>a-b),lo=Math.max(0,cm-R),hi=cm+R;let st=s;
  for(let g=0;g<40;g++){V=[];for(let k=Math.max(1,Math.ceil(lo/st-1e-9));k*st<=hi&&V.length<=6;k++)V.push(k*st);if(V.length<=6)break;st=NS.find(v=>v>st*1.0001)||st*2}}
 for(const v of V){const r=v/R;sg.beginPath();let pen=false,bk=-1,bd=1e9;for(let k=0;k<=96;k++){const t=t1*k/96,X=ox+r*Math.cos(t),Y=oy+r*Math.sin(t);if(!inW(X,Y)){pen=false;continue}const p=proj(X,Y,0,xOff);pen?sg.lineTo(p[0],p[1]):sg.moveTo(p[0],p[1]);pen=true;const d=half?t:Math.min(t,TAU-t);if(d<bd){bd=d;bk=k}}
  for(const[w,c,d]of[[3.2,'rgba(255,255,255,.5)',[]],[1.3,'rgba(15,15,15,.8)',[5*u,4*u]]]){sg.setLineDash(d);sg.lineWidth=w*u;sg.strokeStyle=c;sg.stroke()}sg.setLineDash([]);
  if(bk<0)continue;const tb=t1*bk/96,a=proj(ox+r*Math.cos(tb),oy+r*Math.sin(tb),0,xOff);sg.fillStyle=ink;sg.beginPath();sg.arc(a[0],a[1],2.5*u,0,TAU);sg.fill();sg.textAlign='left';sg.lineWidth=3.5*u;sg.strokeStyle=css('--card');sg.strokeText(lf(v),a[0]+6*u,a[1]-8*u);sg.fillText(lf(v),a[0]+6*u,a[1]-8*u)}}

/* ===== Vista 3D accelerata (WebGL2, dalla 1.2) =====
   Geometria di riferimento in FP64 sulla CPU (XN, YN, HT, MV, colori per quad, radici, punti critici, Newton: invariati).
   Sulla GPU va una copia FP32 in coordinate normalizzate (X,Y in [-1,1], altezza 0..~1.8, |f|): caricata solo quando la mesh cambia
   (build/heights), non a ogni frame. In rotazione/zoom si aggiornano solo le uniform di camera. Proiezione identica a proj().
   Livelli: sfondo 2D (assi, scala) -> WebGL (superficie, piano, curva di livello) -> 2D in primo piano (curve reali, punto di Newton, cerchi, radici).
   Senza WebGL2 accelerato si usa il vecchio disegno Canvas 2D (drawSurf2D). */
let g3=null,P3={},B3={},M3={dirty:true,cs:null,n:0,np:0,nc:0,tl:[]},sgErr='',surfDirty=false;
const CU=['uCam','uScr','uYo','uDz','uBias'];
const SCAM=`uniform vec4 uCam,uScr;uniform float uYo,uDz,uBias;
vec4 cp(vec3 p){p.z+=uDz;float x1=p.x*uCam.x-p.y*uCam.y,y1=p.x*uCam.y+p.y*uCam.x,z=p.z-.5,v=z*uCam.z+y1*uCam.w,d=y1*uCam.z-z*uCam.w,w=(9.+d)/9.;
return vec4(2.*((uScr.x*.5+uScr.w+.1*uScr.z)*w+x1*uScr.z)/uScr.x-w,w-2.*((uScr.y*.54-uYo*uScr.y)*w-v*uScr.z)/uScr.y,(1.45*w-1.)/.8-uBias*w,w);}`;
const VSM=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in float aM;layout(location=2) in vec4 aC;layout(location=3) in vec2 aF;layout(location=4) in vec4 aN;
${SCAM}
out float vM;out vec4 vC;out vec2 vF;out vec4 vN;out vec3 vP;out vec3 vB;
void main(){gl_Position=cp(aP);vM=aM;vC=aC;vF=aF;vN=aN;vP=aP;int k=gl_VertexID%3;vB=vec3(k==0?1.:0.,k==1?1.:0.,k==2?1.:0.);}`;
const FSM=`#version 300 es
precision highp float;
in float vM;in vec4 vC;in vec2 vF;in vec4 vN;in vec3 vP;in vec3 vB;
uniform float uLv,uA,uWw;uniform int uPass,uSm,uBase,uLU,uLD,uBU,uBD,uMat,uWire;uniform vec4 uCol;uniform vec4 uIn;
/* 2.3: f(z) e f′(z) per pixel (superficie liscia: colore, marcatori e normali esatti, indipendenti dalla mesh); luci in coordinate di scena */
uniform vec2 uC3;uniform float uR3,uHs,uMm,uLg,uK[9],uKJ[9];uniform vec3 uP[33],uVw,uRt,uUp,uSP,uST,uDP,uDT,uBP,uBT,uEP,uET;
${MKA}
out vec4 o;
vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
void fd(vec2 z,out vec2 f,out vec2 d){f=vec2(uK[8],uKJ[8]);d=vec2(0.);for(int k=7;k>=0;k--){d=cm(d,z)+f;f=cm(f,z)+vec2(uK[k],uKJ[k]);}}
vec3 pc(float t){float x=fract(t)*32.;int i=int(x);return mix(uP[i],uP[min(i+1,32)],fract(x));}
/* ambiente da studio legato alla camera (r in coordinate camera: x destra, y su, z verso l’osservatore): gradiente terra-cielo + due softbox, separati */
vec3 envg(vec3 r){float u=smoothstep(-.6,.9,r.y);return mix(vec3(.03,.035,.05),vec3(.20,.23,.32),u);}
vec3 envb(vec3 r){return vec3(.95,.97,1.)*smoothstep(-.1,-.85,r.z);}
vec3 envs(vec3 r){vec3 c=vec3(1.,.98,.95)*1.25*smoothstep(.80,.96,dot(r,normalize(vec3(-.55,.62,.56))));
 c+=vec3(.9,.95,1.)*.70*smoothstep(.90,.985,dot(r,normalize(vec3(.85,.20,.48))));return c;}
/* 2.8: faretti e softbox — N·L stretto (niente bleed sul lato opposto), specular meno estremo (stile MeshStandard POC) */
vec3 lamp(vec3 S,vec3 T,float ci,float co,float I,vec3 col,vec3 n,vec3 V,bool gs,out vec3 sp){
 vec3 Lv=S-vP;float r=length(Lv);vec3 Li=Lv/max(r,1e-4);
 float sf=smoothstep(co,ci,dot(-Li,normalize(T-S))),at=1./(1.+r*r/6.25),nl=max(dot(n,Li),0.);
 float d=nl; /* solo lato illuminato: evita riflessi interni dallo spot inferiore */
 sp=vec3(0.);if(gs&&nl>0.){vec3 h=normalize(Li+V);float s=max(dot(n,h),0.);sp=col*(.70*pow(s,48.)+.22*pow(s,10.))*sf*at*I*smoothstep(0.,.25,nl);}
 return col*I*d*sf*at;}
vec3 soft(vec3 S,vec3 T,float I,vec3 col,vec3 n,vec3 V,bool gs,out vec3 sp){
 vec3 Lv=S-vP;float r=length(Lv);vec3 Li=Lv/max(r,1e-4);
 float sf=smoothstep(.15,.75,dot(-Li,normalize(T-S))),at=1./(1.+r*r/28.),nl=max(dot(n,Li),0.);
 float d=nl*nl; /* softbox: falloff quadratico, niente backface */
 sp=vec3(0.);if(gs&&nl>0.){vec3 h=normalize(Li+V);float s=max(dot(n,h),0.);sp=col*(.22*pow(s,28.)+.12*pow(s,6.))*sf*at*I*smoothstep(0.,.25,nl);}
 return col*I*d*sf*at;}
void main(){
 bool lit=(uLU+uLD+uBU+uBD)>0||uMat==1,sm=uSm==1&&uPass!=3,nw=(sm||lit)&&uPass!=3;
 vec2 f0=vec2(0.),d0=vec2(0.);float tp;
 if(sm){fd(uC3+vP.xy*uR3,f0,d0);tp=atan(f0.y,f0.x)/6.2831853;}else tp=atan(vF.y,vF.x)/6.2831853;
 float ma=(uMk>.5&&uPass!=3)?mka(tp):0.;
 if(uPass==0&&vM>uLv)discard;if(uPass==1&&vM<uLv)discard;
 vec4 c=uPass==3?uCol:vec4(vC.rgb,vC.a*uA);
 /* wireframe: solo spigoli, colore di fase del quad, alone scuro; attivo solo se uWire==1 */
 if(uWire==1&&uPass!=3){
  vec3 dvB=fwidth(vB);vec3 dp=vB/max(dvB,vec3(1e-6));float d=min(min(dp.x,dp.y),dp.z);
  float eo=1.-smoothstep(uWw,uWw+1.2,d),ei=1.-smoothstep(.4*uWw,.4*uWw+1.,d);
  if(eo<.02)discard;
  vec3 wc=mix(vec3(.04,.05,.07),vC.rgb,ei);
  o=vec4(wc*eo,eo);return;}
 if(nw){
  float sh=max(vN.w,.05);bool anyL=(uLU+uLD+uBU+uBD)>0;vec3 n;
  /* 2.8b: tame più ampio vicino agli zeri + metallo stile MeshStandard (metalness≈0.4, roughness≈0.22) */
  if(sm){float m=max(length(f0),1e-30),dh=uLg>.5?.9*uHs/(log(1.+uMm)*(1.+m)):.9*uHs/uMm;vec2 gm=vec2(dot(d0,f0),d0.x*f0.y-d0.y*f0.x)/m*dh*uR3;
   /* clamp della pendenza: evita singularità agli zeri senza raddrizzare le punte (che altrimenti beccano tutto lo spot alto) */
   vec2 gh=gm*1.05;float ghl=length(gh);if(ghl>2.8)gh*=2.8/ghl;
   vec3 na=normalize(vec3(-gh,1.));if(any(isnan(na))||any(isinf(na)))na=vec3(0.,0.,1.);
   n=na;}
  else{float ln=length(vN.xyz);n=ln>1e-3?vN.xyz/ln:vec3(0.,0.,1.);n=normalize(vec3(n.xy*1.05,n.z));}
  vec3 V=uVw;float facing=dot(n,V);float bk=smoothstep(.12,-.12,facing)*smoothstep(.10,-.30,V.z);
  /* lato superiore geometrico; se si guarda il retro (sotto), le luci “sopra” non devono accendere le punte */
  vec3 nTop=n;float seeTop=smoothstep(-0.08,0.12,facing)*smoothstep(-0.12,0.05,V.z);if(facing<0.)n=-n;float nv=max(dot(n,V),0.);
  vec3 lin,L=vec3(1.),sp=vec3(0.);
  if(!anyL&&!sm){lin=pow(mix(vC.rgb,uMc*sh,ma),vec3(2.2));}
  else{vec3 b0=(sm&&uBase==0)?pc(tp):min(vC.rgb/sh,vec3(1.));b0=mix(b0,uMc,ma);lin=pow(b0,vec3(2.2));
   if(anyL){L=vec3(.38+.18*(n.z*.5+.5));vec3 s1;
    if(uLU==1){L+=seeTop*lamp(uSP,uST,.766,.17,1.20*uIn.x,vec3(1.,.96,.88),n,V,uMat==1,s1);sp+=seeTop*s1;}
    if(uLD==1){vec3 Lv=uDP-vP;float under=smoothstep(-0.1,0.18,-dot(nTop,normalize(Lv)));
     L+=under*lamp(uDP,uDT,.866,.34,1.25*uIn.y,vec3(.80,.90,1.),n,V,uMat==1,s1);sp+=under*s1;}
    if(uBU==1){L+=seeTop*soft(uBP,uBT,1.10*uIn.z,vec3(1.,.97,.92),n,V,uMat==1,s1);sp+=seeTop*s1;}
    if(uBD==1){vec3 Lv=uEP-vP;float under=smoothstep(-0.1,0.18,-dot(nTop,normalize(Lv)));
     L+=under*soft(uEP,uET,1.10*uIn.w,vec3(.88,.94,1.),n,V,uMat==1,s1);sp+=under*s1;}}
   else L=vec3(.75+.25*abs(n.z));}
  /* metallo: riduce la diffusa e tinge specular/env con l'albedo (metalness 0.40) */
  float metal=uMat==1?0.40:0.0;
  vec3 diff=lin*(1.-metal);
  vec3 lt=diff*L;
  if(uMat==1){vec3 R=reflect(-V,n),rr=vec3(dot(R,uRt),dot(R,uUp),dot(R,V));float w=pow(1.-nv,3.5),fr=.04+.96*w;
   vec3 se=envg(rr)*(.10+.42*fr)+envs(rr)*(.70*w)+envb(rr)*(bk*.40*pow(1.-nv,2.0));
   /* riflesso metallico colorato dall'albedo + specular delle luci */
   vec3 F0=mix(vec3(.04),lin,metal);
   lt+=se*F0*(0.55+0.45*metal);
   lt+=sp*(0.65+1.1*metal)*mix(vec3(1.),lin,metal*0.85);}
  /* riempimento minimo anti-macchia nelle valli */
  lt=max(lt,lin*0.12);
  lt=clamp(lt,0.,1.);vec3 q=pow(lt,vec3(1./2.2));q=mix(q,q*q*(3.-2.*q),.12);c.rgb=q;
 } else if(uPass!=3&&ma>0.){c.rgb=mix(vC.rgb,uMc*max(vN.w,.05),ma);}
 o=vec4(c.rgb*c.a,c.a);}`;
const VSL=`#version 300 es
precision highp float;
layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec2 aS;
${SCAM}
uniform float uHw;
void main(){vec4 ca=cp(aA),cb=cp(aB);vec2 sz=uScr.xy*.5,pa=ca.xy/ca.w*sz,pb=cb.xy/cb.w*sz,dd=pb-pa;float l=length(dd);
vec2 t=l>1e-4?dd/l:vec2(1.,0.),n=vec2(-t.y,t.x);bool e=aS.y>.5;vec4 c=e?cb:ca;vec2 off=n*aS.x*uHw+t*(e?uHw:-uHw);
gl_Position=vec4(c.xy+off/sz*c.w,c.z,c.w);}`;
const FSL=`#version 300 es
precision highp float;
uniform vec4 uCol;out vec4 o;void main(){o=vec4(uCol.rgb*uCol.a,uCol.a);}`;
/* wireframe a linee (stile Three.js MeshBasic wireframe): spigoli colorati, niente fwidth */
const VSW=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aC;
${SCAM}
out vec3 vC;
void main(){gl_Position=cp(aP);vC=aC;}`;
const FSW=`#version 300 es
precision highp float;
in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`;
const setGL3=(on,why)=>{$('w3').classList.toggle('nogl3d',!on);$('cap3g').textContent=on?'':` Vista 3D su Canvas 2D (${why}): funziona, ma è più lenta; superficie liscia, luci, materiale lucido e marcatori di fase non sono disponibili.`;for(const id of['p-sm','p-mt','p-lu','p-ld','p-bu','p-bd','p-lu-i','p-ld-i','p-bu-i','p-bd-i','p-lm'])$(id).disabled=!on;if(on&&typeof syncWireUI==='function')syncWireUI()};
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

sgl.addEventListener('webglcontextlost',e=>{e.preventDefault();g3=null;setGL3(false,'contesto WebGL perso');if(XN){heights();size()}});
sgl.addEventListener('webglcontextrestored',()=>{if(initSG()){setGL3(true);if(XN){heights();size()}}});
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
  const w=M3.wb,P=PH[pph];let o=0;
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
 if(typeof RT!=='undefined'&&RT)for(const r of RT){
  const dx=r[0]-cx3,dy=r[1]-cy3,rr=Math.hypot(dx,dy)/R;
  if(!(rr>=0)||!isFinite(rr))continue;
  if(rr<=1.001){rads.add(Math.min(1,Math.max(0,rr)));angs.add(((Math.atan2(dy,dx)/TAU)+1)%1)}
 }
 const A=[...angs].sort((a,b)=>a-b),Rd=[...rads].sort((a,b)=>a-b);
 /* chiudi l'anello angolare */
 if(A.length<2||A[0]>1e-12)A.unshift(0);if(A[A.length-1]<1-1e-12)A.push(1);
 const NA=A.length-1,NR=Rd.length-1,stride=NA+1,nV=(NR+1)*stride;
 const pos=new Float32Array(nV*3),col=new Float32Array(nV*3),P=PH[pph];
 for(let i=0;i<=NR;i++){
  const s=Rd[i];
  for(let a=0;a<=NA;a++){
   const th=A[a]*TAU,rr=s*R,x=cx3+rr*Math.cos(th),y=cy3+rr*Math.sin(th);
   const f=F(x,y),mag=Math.hypot(f[0],f[1]),h=hm(mag);
   const b=(i*stride+a)*3;
   pos[b]=(x-cx3)/R;pos[b+1]=half?Math.max(0,(y-cy3)/R):(y-cy3)/R;pos[b+2]=h;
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
 M3.densKey=FV+'|'+R+'|'+cx3+'|'+cy3+'|'+pph+'|'+hs+'|'+lg+'|'+mmax+'|'+half+'|'+(RT?RT.length:0);
}

function glSurf(xOff){const g=g3;if(M3.dirty)glMesh();const cs=contour();if(cs!==M3.cs)glCont(cs);
 const zc=hm(lv),cam=P=>{g.uniform4f(P.uCam,cyw,syw,cpt,spt);g.uniform4f(P.uScr,CW,CH,SS,xOff);g.uniform1f(P.uYo,yoff)};
 g.viewport(0,0,sgl.width,sgl.height);g.depthMask(true);if(MAT===2||MAT===3){g.clearColor(0.04,0.05,0.08,1);}else{g.clearColor(0,0,0,0);}g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.depthMask(true);
 let m=P3.m;g.useProgram(m.p);cam(m);g.uniform1f(m.uLv,lv);g.uniform1f(m.uA,1);g.uniform1f(m.uDz,0);g.uniform1f(m.uBias,0);
 {const mk=PMK();g.uniform1f(m.uMk,mk?mk.n:0);g.uniform1f(m.uMw,dpr);g.uniform3fv(m.uMc,mk?mk.c:[0,0,0]);
  const wf=MAT===2||MAT===3,sm=!wf&&SMO&&pixOK(),eU=!wf&&!!LU,eD=!wf&&!!LD,eBU=!wf&&!!SXU,eBD=!wf&&!!SXD,lit=!wf&&(eU||eD||eBU||eBD||MAT===1);
  g.uniform1i(m.uWire,wf?1:0);g.uniform1f(m.uWw,1.25*dpr);
  g.uniform1i(m.uSm,sm?1:0);g.uniform1i(m.uLU,eU?1:0);g.uniform1i(m.uLD,eD?1:0);g.uniform1i(m.uBU,eBU?1:0);g.uniform1i(m.uBD,eBD?1:0);g.uniform1i(m.uMat,MAT===1?1:0);
  g.uniform4f(m.uIn,dim(IU),dim(ID),dim(IBU),dim(IBD));
  if(sm||lit){g.uniform1i(m.uBase,mode==='dom'?0:1);g.uniform2f(m.uC3,cx3,cy3);g.uniform1f(m.uR3,R);g.uniform1f(m.uHs,hs);g.uniform1f(m.uMm,mmax);g.uniform1f(m.uLg,lg?1:0);
   g.uniform1fv(m.uK,new Float32Array(K));g.uniform1fv(m.uKJ,new Float32Array(KJ));g.uniform3fv(m.uP,new Float32Array(PH[pph].flat()));
   g.uniform3f(m.uVw,-syw*cpt,-cyw*cpt,spt);g.uniform3f(m.uRt,cyw,-syw,0);g.uniform3f(m.uUp,spt*syw,spt*cyw,cpt);
   if(eU||eD||eBU||eBD){const l=lights();g.uniform3fv(m.uSP,l.sp);g.uniform3fv(m.uST,l.st);g.uniform3fv(m.uDP,l.dp);g.uniform3fv(m.uDT,l.dt);g.uniform3fv(m.uBP,l.bp);g.uniform3fv(m.uBT,l.bt);g.uniform3fv(m.uEP,l.ep);g.uniform3fv(m.uET,l.et)}}}
 /* 1) opaca / wireframe linee */
 if(MAT===2||MAT===3){
  if(MAT===3){const key=FV+'|'+R+'|'+cx3+'|'+cy3+'|'+pph+'|'+hs+'|'+lg+'|'+mmax+'|'+half+'|'+(RT?RT.length:0);if(M3.densKey!==key||!M3.nwd)densWire();
   m=P3.w;g.useProgram(m.p);cam(m);g.bindVertexArray(B3.vwd);g.drawArrays(g.LINES,0,M3.nwd)}
  else{m=P3.w;g.useProgram(m.p);cam(m);g.bindVertexArray(B3.vw);g.drawArrays(g.LINES,0,M3.nw)}
  m=P3.m;g.useProgram(m.p);cam(m)}
 else{g.bindVertexArray(B3.vm);g.uniform1i(m.uPass,upm==='full'?2:0);g.drawArrays(g.TRIANGLES,0,M3.n)}
 /* 2) piano a quota |f| (grigio .26) e suo contorno, senza scrivere la profondità */
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
 g.bindVertexArray(B3.vp);g.uniform1i(m.uPass,3);g.uniform1f(m.uDz,zc);g.uniform4f(m.uCol,.5,.5,.5,.26);g.drawArrays(g.TRIANGLE_FAN,0,M3.np);
 g.uniform4f(m.uCol,.431,.424,.408,.9);g.drawArrays(g.LINE_LOOP,0,M3.np);
 /* 3) curva di livello: bordo bianco 4.5 px + nucleo scuro 2.4 px, con leggero bias di profondità verso la camera */
 if(M3.nc){m=P3.l;g.useProgram(m.p);cam(m);g.uniform1f(m.uDz,zc);g.uniform1f(m.uBias,.004);g.bindVertexArray(B3.vc);
  for(const[w,c]of[[4.5,1],[2.4,.067]]){g.uniform1f(m.uHw,w*dpr/2);g.uniform4f(m.uCol,c,c,c,1);g.drawArrays(g.TRIANGLES,0,M3.nc)}}
 /* 4) sopra quota trasparente (alpha .3): tessere ordinate da lontano a vicino, test di profondità contro la parte opaca */
 if(upm==='gh'&&MAT!==2&&MAT!==3){m=P3.m;g.useProgram(m.p);g.uniform1i(m.uPass,1);g.uniform1f(m.uA,.3);g.uniform1f(m.uDz,0);g.bindVertexArray(B3.vm);
  const T=M3.tl;for(const t of T){const y1=t.x*syw+t.y*cyw;t.d=y1*cpt-(t.z-.5)*spt}T.sort((a,b)=>b.d-a.d);for(const t of T)g.drawArrays(g.TRIANGLES,t.f,t.c)}
 g.bindVertexArray(null)}
function drawSurf(){surfDirty=false;if(!g3){drawSurf2D();return}const xOff=setCam();drawSurf2D('bg');glSurf(xOff);drawSurf2D('fg');if(LMK)lightMark(xOff)}
function lightMark(xOff){const L=lights(),u=dpr,Vw=[-syw*cpt,-cyw*cpt,spt],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]],nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),
 items=[[0,L.sp,L.st,LU&&IU>0,'#ffe08a'],[1,L.bp,L.bt,SXU&&IBU>0,'#ffe08a'],[0,L.dp,L.dt,LD&&ID>0,'#8ec8ff'],[1,L.ep,L.et,SXD&&IBD>0,'#8ec8ff']].map(it=>({it,z:proj(it[1][0],it[1][1],it[1][2],xOff)[2]})).sort((a,b)=>b.z-a.z);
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
function projAll(){const xOff=setCam();for(let k=0;k<XN.length;k++){const X=XN[k],Y=YN[k],x1=X*cyw-Y*syw,y1=X*syw+Y*cyw,z=HT[k]-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,p=9/(9+d);PX[k]=CW/2+xOff+(x1*p+.1)*SS;PY[k]=CH*.54-yoff*CH-v*p*SS;PD[k]=d}}

function pick(e){if(mode!=='new')return;if(g3)projAll();const r=sc.getBoundingClientRect(),mx=(e.clientX-r.left)*sc.width/r.width,my=(e.clientY-r.top)*sc.height/r.height;let best=1e9,hit=null;
 for(const q of QD)for(let t=1;t<q.P.length-1;t++){const i=q.P[0],j=q.P[t],k=q.P[t+1],x1=PX[i],y1=PY[i],x2=PX[j],y2=PY[j],x3=PX[k],y3=PY[k],den=(y2-y3)*(x1-x3)+(x3-x2)*(y1-y3);if(!den)continue;
  const l1=((y2-y3)*(mx-x3)+(x3-x2)*(my-y3))/den,l2=((y3-y1)*(mx-x3)+(x1-x3)*(my-y3))/den,l3=1-l1-l2;if(l1<-1e-9||l2<-1e-9||l3<-1e-9)continue;
  const d=l1*PD[i]+l2*PD[j]+l3*PD[k];if(d<best){best=d;hit=[cx3+(l1*XN[i]+l2*XN[j]+l3*XN[k])*R,cy3+(l1*YN[i]+l2*YN[j]+l3*YN[k])*R]}}
 if(hit){probe=hit;START=hit.slice();probeUpdate()}}
const ticks=(a,b)=>{const r=(b-a)/5,m=Math.pow(10,Math.floor(Math.log10(r))),s=(r/m<2?1:r/m<5?2:5)*m,o=[];for(let v=Math.ceil(a/s)*s;v<=b+s*1e-9;v+=s)o.push(Math.abs(v)<s*1e-9?0:v);return o};
const tf=v=>String(+v.toPrecision(3)).replace('-','−');

/* ---- Asse reale: caratteristiche (zeri di Re f, estremi di |f|), intervallo automatico, frecce sugli zeri della sola parte reale (1.3) ---- */
const RKAPPA=6,SECC='#d100d1';let SRE=true,SIM=true,SD=0,STH=0,SM='A',SBAD=false,SMSG='',SP=[{k:null,n:0,x:-1,y:0},{k:null,n:0,x:1,y:0}];
/* ---- Piano di sezione (1.4): retta z(t)=u·(t+i·d), u=exp(iθ). d=0, θ=0° = asse reale ---- */
const secId=()=>SD===0&&STH%360===0,secCS=()=>{const a=STH*Math.PI/180;return[Math.cos(a),Math.sin(a)]},secP=t=>{const[c,s]=secCS();return[t*c-SD*s,t*s+SD*c]},secF=t=>{const p=secP(t);return F(p[0],p[1])},secT0=()=>{const[c,s]=secCS();return cx3*c+cy3*s},secTm=()=>{const[c,s]=secCS(),o=-cx3*s+cy3*c-SD;return Math.abs(o)<R?Math.sqrt(R*R-o*o):0};
function secClip(x0,x1,y0,y1){const[c,s]=secCS();let a=-1e9,b=1e9;for(const[o,d,lo,hi]of[[-SD*s,c,x0,x1],[SD*c,s,y0,y1]]){if(Math.abs(d)<1e-12){if(o<lo||o>hi)return null}else{const p=(lo-o)/d,q=(hi-o)/d;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}}return a<b?[a,b]:null}
function secRoots(){const[c,s]=secCS(),o=[];for(const r of RT){const n=-r[0]*s+r[1]*c-SD;if(Math.abs(n)<=1e-9*(1+Math.hypot(r[0],r[1])))o.push(r[0]*c+r[1]*s)}return o}
function secCoef(){const[c,s]=secCS(),wx=-SD*s,wy=SD*c,A=K.slice(),B=KJ.slice();for(let i=0;i<8;i++)for(let k=7;k>=i;k--){A[k]+=wx*A[k+1]-wy*B[k+1];B[k]+=wx*B[k+1]+wy*A[k+1]}
 let pr=1,pi=0;for(let k=0;k<9;k++){const a=A[k],b=B[k];A[k]=a*pr-b*pi;B[k]=a*pi+b*pr;const q=pr*c-pi*s;pi=pr*s+pi*c;pr=q}return[A,B]}
function secDrawPlan(X,Y,u){if(!SECV)return;secBad(pg,u,8*u,8*u);const pp=Math.min(pc.width,pc.height)/(2*vs),hx=pc.width/2/pp,hy=pc.height/2/pp,P=secClip(vcx-hx,vcx+hx,vcy-hy,vcy+hy);if(!P)return;const a=secP(P[0]),b=secP(P[1]),[c,s]=secCS();pg.save();pg.lineCap='round';
 for(const[w,col,d]of[[4.5,'rgba(0,0,0,.55)',[]],[2.4,SECC,[9*u,5*u]]]){pg.setLineDash(d);pg.lineWidth=w*u;pg.strokeStyle=col;pg.beginPath();pg.moveTo(X(a[0]),Y(a[1]));pg.lineTo(X(b[0]),Y(b[1]));pg.stroke()}
 pg.setLineDash([]);const zx=-SD*s,zy=SD*c,tl=9*u/pp;if(zx>=vcx-hx&&zx<=vcx+hx&&zy>=vcy-hy&&zy<=vcy+hy){pg.beginPath();pg.moveTo(X(zx+s*tl),Y(zy-c*tl));pg.lineTo(X(zx-s*tl),Y(zy+c*tl));pg.lineWidth=3.2*u;pg.strokeStyle=SECC;pg.stroke();
  pg.font=`600 ${11*u}px system-ui`;pg.textAlign='center';pg.textBaseline='middle';const lx=X(zx-s*tl*2.6),ly=Y(zy+c*tl*2.6);pg.lineWidth=3.2*u;pg.strokeStyle='rgba(0,0,0,.7)';pg.strokeText('t=0',lx,ly);pg.fillStyle='#fff';pg.fillText('t=0',lx,ly)}pg.restore()}
function secDraw3(ln,tx,zc,u){if(!SECV)return;secBad(sg,u,8*u,8*u);const P=secClip(cx3-R,cx3+R,cy3-R,cy3+R);if(!P)return;const nz=p=>[(p[0]-cx3)/R,(p[1]-cy3)/R],A=nz(secP(P[0])),B=nz(secP(P[1])),D=[4*u,4*u];
 ln([A[0],A[1],0],[B[0],B[1],0],'rgba(255,255,255,.85)',4);ln([A[0],A[1],0],[B[0],B[1],0],SECC,2.2);
 ln([A[0],A[1],zc],[B[0],B[1],zc],SECC,1.2,D);ln([A[0],A[1],0],[A[0],A[1],zc],SECC,1.2,D);ln([B[0],B[1],0],[B[0],B[1],zc],SECC,1.2,D);
 const[c,s]=secCS(),zx=(-SD*s-cx3)/R,zy=(SD*c-cy3)/R;if(Math.abs(zx)<=1&&Math.abs(zy)<=1){ln([zx+s*.035,zy-c*.035,0],[zx-s*.035,zy+c*.035,0],SECC,3.2);tx([zx-s*.09,zy+c*.09,0],'t=0',SECC)}}
function secRes(){let ch=false;SP.forEach((p,i)=>{if(p.k!==null){if(RT.length!==p.n||!RT[p.k]){p.k=null;SMSG+=`Punto ${i+1}: la radice collegata non esiste più o è cambiata; il punto resta libero nelle ultime coordinate. `;ch=true}else if(RT[p.k][0]!==p.x||RT[p.k][1]!==p.y){p.x=RT[p.k][0];p.y=RT[p.k][1];ch=true}}});return ch}
function secDer(){const dx=SP[1].x-SP[0].x,dy=SP[1].y-SP[0].y,L=Math.hypot(dx,dy),tol=1e-9*(1+Math.max(Math.hypot(SP[0].x,SP[0].y),Math.hypot(SP[1].x,SP[1].y)));if(!(L>tol)||!isFinite(L))return null;const c=dx/L,s=dy/L;return{d:c*SP[0].y-s*SP[0].x,th:((Math.atan2(s,c)*180/Math.PI)%360+360)%360,c,s}}
function secPre(){if(SM!=='B')return;let ch=secRes();const D=secDer(),bad=!D;if(bad!==SBAD){SBAD=bad;ch=true}if(D&&(D.d!==SD||D.th!==STH)){SD=D.d;STH=D.th;ch=true}if(ch)secSync()}
function secBad(c,u,x,y){if(!SBAD)return;c.save();c.font=`600 ${11*u}px system-ui`;c.textAlign='left';c.textBaseline='top';c.fillStyle='#d62728';c.fillText('Servono due punti distinti: sezione precedente',x,y);c.restore()}
function secLbl(){secBad(rg,dpr,58*dpr,40*dpr);const u=dpr;rg.save();rg.font=`600 ${11*u}px system-ui`;rg.textAlign='left';rg.textBaseline='top';const t='t — coordinata lungo la sezione';rg.lineWidth=3.2*u;rg.strokeStyle=css('--card');rg.strokeText(t,58*u,14*u);rg.fillStyle=css('--mut');rg.fillText(t,58*u,14*u);if(!secId()){const q=`d = ${tf(SD)}, θ = ${tf(STH)}°`;rg.strokeText(q,58*u,27*u);rg.fillText(q,58*u,27*u)}rg.restore()}
function drawReal(){secPre();if(secId()){drawReal0();secLbl();rcur();return}const sv=[K,KJ,RT,CX],[A,B]=secCoef();K=A;KJ=B;RT=secRoots().map(t=>[t,0]);CX=[];RFC={fv:-1,c:null};{const sc=Math.max(1e-300,...A.map(Math.abs),...B.map(Math.abs));if(B.every(v=>Math.abs(v)<=1e-9*sc)){KJ=B.map(()=>0);const co=coList(K,KJ),n=co.length-1,cr=n>1?rtsC(co.slice(0,-1).map((c,k)=>[c[0]*(n-k),c[1]*(n-k)])):[];CX=cr.filter(r=>Math.abs(r[1])<=1e-9*(1+Math.abs(r[0]))).map(r=>{const x=r[0],h=1e-3,q=F(x-h,0)[0]+F(x+h,0)[0]-2*F(x,0)[0];return{x,y:F(x,0)[0],t:q<-1e-9?'max':q>1e-9?'min':'flesso'}})}}
 try{drawReal0()}finally{[K,KJ,RT,CX]=sv;RFC={fv:-1,c:null}}secLbl();rcur()}
function realZerosOf(ca){let sc=0;for(const v of ca)sc=Math.max(sc,Math.abs(v));let n=ca.length-1;while(n>0&&Math.abs(ca[n])<1e-12*sc)n--;if(n<1||!sc)return[];
 const P=x=>{let a=0;for(let k=n;k>=0;k--)a=a*x+ca[k];return a},D=x=>{let a=0;for(let k=n;k>=1;k--)a=a*x+k*ca[k];return a},co=[];for(let k=n;k>=0;k--)co.push([ca[k],0]);
 const o=[];for(const r of rtsC(co)){if(Math.abs(r[1])>1e-6*(1+Math.abs(r[0])))continue;let x=r[0];for(let i=0;i<4;i++){const d=D(x);if(!d)break;const t=x-P(x)/d;if(Math.abs(P(t))<=Math.abs(P(x)))x=t;else break}o.push(x)}
 o.sort((a,b)=>a-b);return o.filter((x,i)=>!i||x-o[i-1]>1e-7*(1+Math.abs(x)))}
const pmul=(a,b)=>{const c=Array(a.length+b.length-1).fill(0);a.forEach((u,i)=>b.forEach((v,j)=>{c[i+j]+=u*v}));return c},pder=a=>a.slice(1).map((v,k)=>v*(k+1));
let RFC={fv:-1,c:null};
/* lettura del cursore (1.5; Re f e Im f dalla 1.6; pannello sovrapposto a schermo intero dalla 1.7, alimentato da questa stessa funzione), uguale nel piano di Gauss e nella sezione: z, |z|, arg z, Re f(z), Im f(z), |f(z)|, arg f(z). arg z in (−180°,180°]; arg f(z) in [0°,360°) come nel grafico della fase,
   «non definita» se |f| ≤ tz. Ogni voce è non divisibile: a capo solo tra una voce e l'altra. Valori e formati numerici invariati (5 cifre significative, angoli a 2 decimali). */
const TINY=1e-4;
/* 2.1: solo visualizzazione. Max 5 cifre (zeri inclusi, segno e punto esclusi), punto decimale, nessun separatore; 0<|v|<1e-4 → «≈0», zero esatto → «0»; ≥ 1e5 → notazione scientifica a 3 cifre significative (1.53e32). Il calcolo resta in doppia precisione. */
function cP(v){if(v===0)return'0';const a=Math.abs(v),sg=v<0?'-':'';if(a<TINY)return'≈0';
 const sci=()=>sg+a.toExponential(2).replace('e+','e');if(a>=1e5)return sci();
 let d=a<1?4:5-(Math.floor(Math.log10(a))+1),t=a.toFixed(d);const il=t.split('.')[0].length;if(il+(d>0?d:0)>5){d=Math.max(0,5-il);t=a.toFixed(d)}
 return +t>=1e5?sci():sg+t}
const ang1=d=>{const t=d.toFixed(1);return +t===0?'0.0':t};
function curItems(x,y,f,tz){const m=Math.hypot(f[0],f[1]);if(!isFinite(m))return null;let a='non definita';
 if(m>tz){let d=Math.atan2(f[1],f[0])*180/Math.PI;if(d<0)d+=360;a=ang1(d);if(+a>=360)a='0.0';a+='°'}
 return[`z = ${cP(x)} ${y<0&&Math.abs(y)>=TINY?'−':'+'} ${cP(Math.abs(y))}i`,`|z| = ${cP(Math.hypot(x,y))}`,`arg z = ${ang1(Math.atan2(y,x)*180/Math.PI)}°`,`Re f(z) = ${cP(f[0])}`,`Im f(z) = ${cP(f[1])}`,`|f(z)| = ${cP(m)}`,`arg f(z) = ${a}`]}
const curHTML=a=>'Cursore: '+a.map((t,i)=>`<span class="it">${t}${i<a.length-1?'<span class="sp">&nbsp;·</span>':''}</span>`).join(' ');
/* 1.8: il «·» finale di una riga che va a capo viene nascosto (visibility: la larghezza resta, quindi l'a capo non cambia); vale per tutte le presentazioni del readout */
function eolFix(el){if(!el||el.offsetParent===null)return;const it=el.querySelectorAll('.it');for(let i=0;i<it.length-1;i++){const sp=it[i].querySelector('.sp');if(sp)sp.style.visibility=it[i+1].offsetTop>it[i].offsetTop+2?'hidden':''}}
const eolAll=()=>{eolFix($('chipv'));eolFix($('rcur'));eolFix($('rcur2'))};
const CUR_GH=curHTML(['z = -1.53e32 − 1.53e32i','|z| = 1.53e32','arg z = -179.9°','Re f(z) = -1.53e32','Im f(z) = -1.53e32','|f(z)| = 1.53e32','arg f(z) = non definita']);
let RG=null,RTZ=0,RCP=null,RMB=.75,fsDown=!!(window.matchMedia&&matchMedia('(any-hover:hover)').matches),_modb='',RH2=0;
/* 1.7: bordo inferiore dell'area del modulo (px CSS dall'alto del contenitore) per la posizione «in basso» del pannello a schermo intero */
function fsLay(){const v=Math.round(RMB*rl.clientHeight)+'px';if(v!==_modb){_modb=v;$('wr').style.setProperty('--modb',v)}}
function rcur(){const el=$('rcur');if(!el)return;let s='Cursore: ?';
 if(RCP&&RV&&RG){const b=rl.getBoundingClientRect(),px=(RCP.x-b.left)*rl.width/b.width,py=(RCP.y-b.top)*rl.height/b.height;
  if(px>=RG[0]&&px<=RG[0]+RG[1]&&py>=RG[2]&&py<=RG[3]){const t=RV[0]+(px-RG[0])/RG[1]*(RV[1]-RV[0]),p=secP(t),a=curItems(p[0],p[1],F(p[0],p[1]),RTZ);if(a)s=curHTML(a)}}
 el.innerHTML=s;const e2=$('rcur2');if(e2){/* pannello a schermo intero: senza dati mantiene l'ultima altezza, così il pulsante non si sposta sotto il puntatore */const k=e2.parentNode,nd=s==='Cursore: ?';k.style.minHeight=nd&&RH2?RH2+'px':'';e2.innerHTML=s;eolFix(e2);if(!nd&&k.offsetParent!==null)RH2=k.offsetHeight}eolFix(el)}
/* coefficienti non tutti reali: zeri di Re f(z(t)) (radici vere se anche Im f = 0, altrimenti «incroci») ed estremi di |f(z(t))|; calcolati una volta per versione di f */
function reFeat(){if(RFC.fv===FV&&RFC.c)return RFC.c;const Pr=K.slice(),Pi=KJ.slice(),cross=[],roots=[],ext=[];
 for(const x of realZerosOf(Pr)){const q=F(x,0);let s=0;for(let k=0;k<9;k++)s+=Math.hypot(K[k],KJ[k])*Math.abs(x)**k;if(Math.hypot(q[0],q[1])<=1e-9*s)roots.push(x);else cross.push({x,im:q[1]})}
 const g1=pmul(Pr,pder(Pr)),g2=pmul(Pi,pder(Pi)),g=g1.map((v,k)=>v+g2[k]);
 for(const x of realZerosOf(g)){const q=F(x,0);ext.push({x,h:Math.hypot(q[0],q[1])})}
 return RFC={fv:FV,c:{cross,roots,ext}}.c}
/* Intervallo x automatico: parte da [x0,x1] e, se |f| vi diventa molto più grande degli estremi significativi (> RKAPPA volte il più alto),
   sceglie la finestra contigua di caratteristiche (radici, estremi, incroci) che ne contiene di più con max|f| ≤ RKAPPA·H. I valori non sono alterati;
   ciò che resta fuori viene elencato nella didascalia. Se la finestra di partenza è già leggibile non cambia nulla. */
function autoRange(x0,x1){const M=480,hv=[];for(let k=0;k<=M;k++){const q=F(x0+(x1-x0)*k/M,0);hv.push(Math.hypot(q[0],q[1]))}
 let fe=[];if(hasIm()){const c=reFeat();fe=[...c.roots.map(x=>({x,k:'r',h:0})),...c.ext.map(p=>({x:p.x,k:'e',h:p.h})),...c.cross.map(p=>({x:p.x,k:'c',h:Math.abs(p.im)}))]}
 else fe=[...RT.filter(r=>r[1]===0).map(r=>({x:r[0],k:'r',h:0})),...CX.filter(p=>p.t!=='flesso').map(p=>({x:p.x,k:'e',h:Math.abs(p.y)}))];
 fe=fe.filter(p=>p.x>=x0&&p.x<=x1).sort((p,q)=>p.x-q.x);const ex=fe.filter(p=>p.k==='e');if(!ex.length)return null;
 const H=Math.max(...ex.map(p=>p.h)),cap=RKAPPA*H,mx0=Math.max(...hv);if(mx0<=cap)return null;
 const W=x1-x0,ix=x=>Math.max(0,Math.min(M,Math.round((x-x0)/W*M))),wmax=(a,b)=>{let m=0;for(let k=ix(a);k<=ix(b);k++)m=Math.max(m,hv[k]);return m},wt={r:1,e:2,c:1};
 let best=null;for(let i=0;i<fe.length;i++)for(let j=i;j<fe.length;j++){const sp=fe[j].x-fe[i].x,m=Math.max(.1*sp,.01*W),st=W/M;let a=Math.max(x0,fe[i].x-m),b=Math.min(x1,fe[j].x+m);while(a<fe[i].x&&hv[ix(a)]>cap)a+=st;while(b>fe[j].x&&hv[ix(b)]>cap)b-=st;a=Math.min(a,fe[i].x);b=Math.max(b,fe[j].x);const ym=wmax(a,b);if(ym>cap)continue;
  let sc=0;for(const p of fe)if(p.x>=a&&p.x<=b)sc+=wt[p.k];if(!best||sc>best.sc||(sc===best.sc&&ym<best.ym))best={a,b,sc,ym}}
 if(!best)return null;const pd=.025*(best.b-best.a);best.a=Math.max(x0,best.a-pd);best.b=Math.min(x1,best.b+pd);const out=fe.filter(p=>p.x<best.a||p.x>best.b);return{a:best.a,b:best.b,out,mx0}}
const rdesc=p=>p.k==='c'?`Re f = 0 in x = ${tf(p.x)} (Im f = ${tf(p.im!==undefined?p.im:p.h)})`:p.k==='e'?`estremo di |f| in x = ${tf(p.x)} (|f| = ${tf(p.h)})`:`radice reale x = ${tf(p.x)}`;
/* grafico inferiore: arg f(z(t)) in [0°,360°); polilinea interrotta ai salti 360°↔0° (con raccordo ai bordi), agli zeri noti e dove |f| ≤ 1e-9·max|f| */
function drawPhase(xs,ms,ys,zi,xa,xb,X,ml,pw,top,ph,u,ink,mut,bd){const Y=a=>top+ph*(1-a/360),mx=Math.max(...ms.filter(isFinite),0),tz=1e-9*mx;RTZ=tz;const rt=[...RT.filter(r=>r[1]===0).map(r=>r[0]),...(hasIm()?reFeat().roots:[])];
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
function drawReal0(){const w=rl.width,h=rl.height,u=dpr,ink=css('--fg'),mut=css('--mut'),bd=css('--bd'),N=400,xs=[],ys=[],zi=[];rg.clearRect(0,0,w,h);let xa=-R,xb=R,lo=0,hi=0,zy=null,zd=false,au=null;if(rzoom){const f=[...RT.filter(r=>r[1]===0).map(r=>[r[0],0]),...CX.filter(p=>p.t!=='flesso').map(p=>[p.x,p.y])];if(f.length){zd=true;const fx=f.map(p=>p[0]),fy=f.map(p=>p[1]),m=Math.max(.3,(Math.max(...fx)-Math.min(...fx))*.12);xa=Math.min(...fx)-m;xb=Math.max(...fx)+m;zy=[Math.min(...fy),Math.max(...f.map(p=>{const q=F(p[0],0);return Math.hypot(q[0],q[1])}))]}}
 if(!zd&&!rx&&rauto){au=autoRange(-R,R);if(au){xa=au.a;xb=au.b}}
 if(rx){xa=rx[0]-rx[1];xb=rx[0]+rx[1];zy=null}RV=[xa,xb];const ms=[];for(let k=0;k<=N;k++){const x=xa+(xb-xa)*k/N,q=F(x,0),y=q[0],m=Math.hypot(q[0],q[1]);xs.push(x);ys.push(y);ms.push(m);zi.push(q[1]);lo=Math.min(lo,y,q[1]);hi=Math.max(hi,m)}
 if(zy){lo=zy[0];hi=zy[1]}{const key=[xa,xb,SM,SD,STH].join();if(RYH){if(RYH.key===key){lo=RYH.lo;hi=RYH.hi}else RYH=null}RYL={key,lo,hi}}if(hi-lo<1e-9){lo-=1;hi+=1}const pd=(hi-lo)*.08;lo-=pd;hi+=pd;const ml=52*u,mb=22*u,mt=10*u,mr=10*u,GP=12*u,pw=w-ml-mr,HV=h-mt-mb-GP,ph=HV*.75,pf=HV*.25,X=x=>ml+(x-xa)/(xb-xa)*pw,Y=y=>mt+(hi-y)/(hi-lo)*ph;RG=[ml,pw,mt,h-mb];{const y0=mt+ph+GP/2;rg.fillStyle=css('--phbg');rg.fillRect(0,y0,w,h-y0)}RMB=(mt+ph)/h;fsLay();
 rg.font=`${11*u}px system-ui`;rg.textBaseline='middle';
 for(const t of ticks(lo,hi)){rg.beginPath();rg.moveTo(ml,Y(t));rg.lineTo(ml+pw,Y(t));rg.strokeStyle=t===0?ink:bd;rg.lineWidth=u;rg.stroke();rg.fillStyle=mut;rg.textAlign='right';rg.fillText(tf(t),ml-6*u,Y(t))}
 for(const t of ticks(xa,xb)){rg.beginPath();rg.moveTo(X(t),mt);rg.lineTo(X(t),mt+ph);rg.strokeStyle=t===0?ink:bd;rg.stroke();rg.fillStyle=mut;rg.textAlign='center';}
 rg.save();rg.beginPath();rg.rect(ml,mt,pw,ph);rg.clip();
 rg.beginPath();xs.forEach((x,k)=>{k?rg.lineTo(X(x),Y(ms[k])):rg.moveTo(X(x),Y(ms[k]))});rg.strokeStyle=CBLUE;rg.lineWidth=2.6*u;rg.lineJoin='round';rg.stroke();
 if(SRE){rg.beginPath();xs.forEach((x,k)=>{k?rg.lineTo(X(x),Y(ys[k])):rg.moveTo(X(x),Y(ys[k]))});rg.setLineDash([7*u,5*u]);rg.strokeStyle=CRED;rg.lineWidth=2.4*u;rg.stroke();rg.setLineDash([])}
  if(SIM){rg.save();rg.beginPath();zi.forEach((v,k)=>{k?rg.lineTo(X(xs[k]),Y(v)):rg.moveTo(X(xs[k]),Y(v))});rg.setLineDash([.1*u,6*u]);rg.lineCap='round';rg.strokeStyle=CGRN;rg.lineWidth=2.6*u;rg.stroke();rg.restore()}
  rg.restore();
 for(const p of CX){if(!SRE||p.x<xa||p.x>xb||p.t==='flesso')continue;rg.beginPath();rg.arc(X(p.x),Y(p.y),5*u,0,TAU);rg.fillStyle=css('--card');rg.fill();rg.lineWidth=2*u;rg.strokeStyle=ink;rg.stroke();rg.fillStyle=ink;rg.textAlign='center';rg.fillText(`${p.t} ${tf(p.y)}`,X(p.x),Y(p.y)+(p.t==='max'?-14*u:14*u))}
 for(const r of RT){if(r[1]!==0||r[0]<xa||r[0]>xb)continue;rg.beginPath();rg.arc(X(r[0]),Y(0),5.5*u,0,TAU);rg.fillStyle=RED;rg.fill();rg.lineWidth=2*u;rg.strokeStyle='#fff';rg.stroke()}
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
function planLabels(w,h,u,X,Y){const T=(s,x,y,f,k)=>{pg.lineWidth=3.2*u;pg.strokeStyle=k;pg.strokeText(s,x,y);pg.fillStyle=f;pg.fillText(s,x,y)},WH='#fff',HD='rgba(0,0,0,.7)';
 pg.font=`600 ${11*u}px system-ui`;pg.textAlign='center';pg.textBaseline='middle';pg.lineJoin='round';
 if(!polar){for(const t of ticks(vcx-vs,vcx+vs))T(tf(t),X(t),h-9*u,WH,HD);for(const t of ticks(vcy-vs,vcy+vs))T(tf(t),20*u,Y(t),WH,HD)}
 else{const mr=Math.hypot(Math.abs(vcx)+vs,Math.abs(vcy)+vs),ph=Math.hypot(vcx,vcy)<1e-9?Math.PI/4:Math.atan2(vcy,vcx),ca=Math.cos(ph),sa=Math.sin(ph),ox=X(0),oy=Y(0);
  for(const t of ticks(0,mr)){if(t<=0)continue;const x=X(t*ca),y=Y(t*sa);if(x>14*u&&x<w-14*u&&y>8*u&&y<h-8*u)T(tf(t),x,y,WH,HD)}
  for(let k=0;k<12;k++){const dx=Math.cos(k*Math.PI/6),dy=-Math.sin(k*Math.PI/6);let a=-1e9,b=1e9;
   for(const[o,d,L]of[[ox,dx,w],[oy,dy,h]]){if(Math.abs(d)<1e-9){if(o<0||o>L)b=-1e9}else{const p=-o/d,q=(L-o)/d;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}}
   const e=b-18*u;if(e>Math.max(a,0)+4*u)T(k*30+'°',ox+dx*e,oy+dy*e,WH,HD)}}
 if(mode!=='dom'||!cont)return;
 const G=96,Gx=Math.min(240,Math.round(G*Math.max(1,w/h))),Gy=Math.min(240,Math.round(G*Math.max(1,h/w))),nx=Gx+1,ny=Gy+1,pp=Math.min(w,h)/(2*vs),hx=w/2/pp,hy=h/2/pp,M=new Float64Array(nx*ny),Gd=new Float64Array(nx*ny),Kk=new Int32Array(nx*ny),pz=1/pp,K3=m=>{const l=Math.log10(m+1e-300),e=Math.floor(l),x=10**(l-e);return 3*e+(x>=5?2:x>=2?1:0)},LVv=k=>{const e=Math.floor(k/3);return[1,2,5][k-3*e]*10**e};
 for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const f=F(vcx+(j/Gx*2-1)*hx,vcy+(1-i/Gy*2)*hy),q=i*nx+j;M[q]=Math.hypot(f[0],f[1]);Gd[q]=Math.hypot(f[2],f[3])*pz;Kk[q]=K3(M[q])}
 const lab=[],add=(x,y,k)=>{if(x<24*u||x>w-24*u||y<10*u||y>h-10*u)return;for(const q of lab)if(Math.hypot(q[0]-x,q[1]-y)<(q[2]===k?170*u:40*u))return;lab.push([x,y,k])},
 ed=(a,b,x1,y1,x2,y2)=>{const ka=Kk[a],kb=Kk[b];if(ka===kb)return;const lo=Math.min(ka,kb),hi=Math.max(ka,kb);for(let k=hi;k>lo&&k>hi-3;k--){const v=LVv(k),t=(v-M[a])/(M[b]-M[a]),g=Gd[a]+(Gd[b]-Gd[a])*t;if([.9,.5,.6][k-3*Math.floor(k/3)]*v>=12*g)add(x1+(x2-x1)*t,y1+(y2-y1)*t,k)}};
 for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const q=i*nx+j,x=j/Gx*w,y=i/Gy*h;if(j<Gx)ed(q,q+1,x,y,x+w/Gx,y);if(i<Gy)ed(q,q+nx,x,y,x,y+h/Gy)}
 for(const q of lab)T(tf(LVv(q[2])),q[0],q[1],'#111','rgba(255,255,255,.9)')}
/* ===== 2.3: etichette dei marcatori di fase sul piano (automatiche, nessun controllo) =====
   Ogni linea arg f = k·Δ nasce da una radice. La traiettoria si integra con dz/ds = (f/f′)/|f/f′| (|f| cresce, arg f resta costante) correggendo l’angolo a ogni passo;
   si ferma a un punto critico (f′≈0) o fuori dalla finestra allargata. L’etichetta sta a metà del tratto visibile fra la radice e l’estremità (se la radice è fuori vista, a metà del tratto visibile). */
let _pt={k:'',v:null};
function phaseLines(w,h,u,pp,hx,hy){const mk=MK[pph],n=mk.n,key=[K.join(),KJ.join(),RT.map(r=>r[0]+','+r[1]).join(';'),vcx,vcy,vs,w,h,pph].join('|');if(_pt.k===key)return _pt.v;
 const R0=[];for(const r of RT){const q=R0.find(p=>p.x===r[0]&&p.y===r[1]);if(q)q.m++;else R0.push({x:r[0],y:r[1],m:1})}
 const out=[],step=3*u/pp,maxN=Math.ceil(Math.hypot(w,h)*1.6/(3*u)),bx=hx*1.6,by=hy*1.6,TW=2*Math.PI,wr=e=>e-TW*Math.round(e/TW),cd=(a,b,c,d)=>{const q=c*c+d*d||1e-300;return[(a*c+b*d)/q,(b*c-a*d)/q]};
 for(const r of R0){let dm=1e9;for(const p of R0)if(p!==r)dm=Math.min(dm,Math.hypot(p.x-r.x,p.y-r.y));
  const eps=Math.min(.04*vs,.3*dm),S=64*r.m,A=[];for(let i=0;i<S;i++){const p=TW*i/S,f=F(r.x+eps*Math.cos(p),r.y+eps*Math.sin(p));A.push(Math.atan2(f[1],f[0]))}
  for(let j=0;j<n;j++){const th=TW*j/n;for(let i=0;i<S;i++){const e0=wr(A[i]-th),e1=wr(A[(i+1)%S]-th);if(!(e0<0&&e1>=0)||e1-e0>Math.PI)continue;
   const p=TW*(i-e0/(e1-e0))/S;let x=r.x+eps*Math.cos(p),y=r.y+eps*Math.sin(p);const P=[[x,y]];
   for(let s=0;s<maxN;s++){const f=F(x,y),w1=cd(f[0],f[1],f[2],f[3]),l=Math.hypot(w1[0],w1[1]);if(!(l>0)||l>8*vs)break;
    const f2=F(x+w1[0]/l*step/2,y+w1[1]/l*step/2),w2=cd(f2[0],f2[1],f2[2],f2[3]),l2=Math.hypot(w2[0],w2[1]);if(!(l2>0))break;
    x+=w2[0]/l2*step;y+=w2[1]/l2*step;const f3=F(x,y),e=wr(Math.atan2(f3[1],f3[0])-th),w3=cd(f3[0],f3[1],f3[2],f3[3]),cx=e*w3[1],cy=-e*w3[0];if(Math.hypot(cx,cy)<step){x+=cx;y+=cy}
    P.push([x,y]);if(Math.abs(x-vcx)>bx||Math.abs(y-vcy)>by)break}
   out.push({j,P})}}}
 _pt={k:key,v:out};return out}
function phaseLabels(w,h,u,X,Y){if(mode!=='dom'||!MK[pph])return;const pp=Math.min(w,h)/(2*vs),hx=w/2/pp,hy=h/2/pp,mk=MK[pph],LN=phaseLines(w,h,u,pp,hx,hy);
 pg.save();pg.font=`600 ${11*u}px system-ui`;const col=mk.c.map(v=>Math.round(v*255)),lab=[],rs=RT.map(r=>[X(r[0]),Y(r[1])]);
 for(const ln of LN){const S=ln.P.map(p=>[X(p[0]),Y(p[1])]),vis=(s,p)=>s[0]>-2&&s[0]<w+2&&s[1]>-2&&s[1]<h+2&&!(half&&p[1]<-1e-9);let i0=-1;for(let i=0;i<S.length;i++)if(vis(S[i],ln.P[i])){i0=i;break}if(i0<0)continue;
  let i1=i0;while(i1+1<S.length&&vis(S[i1+1],ln.P[i1+1]))i1++;let tot=0;const cum=[0];for(let i=i0+1;i<=i1;i++){tot+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);cum.push(tot)}
  const txt=Math.round(ln.j*360/mk.n)+'°',tw=pg.measureText(txt).width;if(tot<tw*1.3+16*u)continue;
  const hf=tot/2;let q=0;while(q<cum.length-2&&cum[q+1]<hf)q++;const t=(hf-cum[q])/((cum[q+1]-cum[q])||1),a=S[i0+q],b=S[i0+q+1],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
  if(x<tw/2+3*u||x>w-tw/2-3*u||y<8*u||y>h-8*u||rs.some(s=>Math.hypot(s[0]-x,s[1]-y)<14*u))continue;lab.push({x,y,j:ln.j,tot,txt,tw})}
 const bw=l=>l.tw+6*u,hit=(a,b)=>Math.abs(a.x-b.x)<(bw(a)+bw(b))/2&&Math.abs(a.y-b.y)<13*u;let keep=null;
 for(const s of mk.n===12?[1,2,3,4,6,12]:[1,2,4,8]){const set=lab.filter(l=>l.j%s===0);let bad=false;for(let i=0;i<set.length&&!bad;i++)for(let k=i+1;k<set.length;k++)if(hit(set[i],set[k])){bad=true;break}if(!bad){keep=set;break}}
 if(!keep){keep=[];for(const l of lab.filter(l=>l.j===0).sort((a,b)=>b.tot-a.tot))if(!keep.some(k=>hit(k,l)))keep.push(l)}
 pg.textAlign='center';pg.textBaseline='middle';pg.lineJoin='round';for(const l of keep){pg.lineWidth=3.4*u;pg.strokeStyle='rgba(0,0,0,.8)';pg.strokeText(l.txt,l.x,l.y);pg.fillStyle=`rgb(${col})`;pg.fillText(l.txt,l.x,l.y)}pg.restore()}
function drawPlan(){secPre();const w=pc.width,h=pc.height,u=dpr,pp=Math.min(w,h)/(2*vs),hx=w/2/pp,hy=h/2/pp,X=x=>w/2+(x-vcx)*pp,Y=y=>h/2-(y-vcy)*pp;pg.clearRect(0,0,w,h);pg.lineWidth=u;pg.strokeStyle='rgba(255,255,255,.3)';pg.beginPath();
 if(!polar){for(const t of ticks(vcx-hx,vcx+hx)){pg.moveTo(X(t),0);pg.lineTo(X(t),h)}for(const t of ticks(vcy-hy,vcy+hy)){pg.moveTo(0,Y(t));pg.lineTo(w,Y(t))}}
 else{const mr=Math.hypot(Math.abs(vcx)+hx,Math.abs(vcy)+hy);for(const t of ticks(0,mr)){if(t<=0)continue;pg.moveTo(X(0),Y(0));pg.arc(X(0),Y(0),t*pp,0,TAU)}for(let k=0;k<12;k++){pg.moveTo(X(0),Y(0));pg.lineTo(X(0)+Math.cos(k*Math.PI/6)*mr*pp,Y(0)-Math.sin(k*Math.PI/6)*mr*pp)}}
 pg.stroke();pg.strokeStyle='rgba(255,255,255,.7)';pg.beginPath();pg.moveTo(0,Y(0));pg.lineTo(w,Y(0));pg.moveTo(X(0),0);pg.lineTo(X(0),h);pg.stroke();
 if(half){const y0=Y(0),yc=Math.max(0,y0);if(yc<h){pg.save();pg.beginPath();pg.rect(0,yc,w,h-yc);pg.clip();pg.globalAlpha=.82;pg.fillStyle=css('--bg');pg.fillRect(0,yc,w,h-yc);pg.globalAlpha=.4;pg.strokeStyle=css('--mut');pg.lineWidth=u;pg.beginPath();for(let x=-h;x<w;x+=12*u){pg.moveTo(x,h);pg.lineTo(x+h,0)}pg.stroke();if(y0>=0&&y0<=h){pg.globalAlpha=.85;pg.strokeStyle=css('--fg');pg.lineWidth=1.5*u;pg.beginPath();pg.moveTo(0,y0);pg.lineTo(w,y0);pg.stroke()}pg.restore()}}
 secDrawPlan(X,Y,u);planLabels(w,h,u,X,Y);phaseLabels(w,h,u,X,Y);
 
 if(mode==='new'||pdot){
  if(mode==='new'){pg.strokeStyle='#fff';pg.lineWidth=2*u;pg.lineJoin='round';pg.beginPath();path.forEach((p,i)=>i?pg.lineTo(X(p[0]),Y(p[1])):pg.moveTo(X(p[0]),Y(p[1])));pg.stroke();
  path.slice(1).forEach(p=>{pg.fillStyle='#fff';pg.beginPath();pg.arc(X(p[0]),Y(p[1]),2.5*u,0,TAU);pg.fill()})}
  pg.fillStyle='#ffd400';pg.strokeStyle='#111';pg.lineWidth=1.5*u;pg.beginPath();pg.arc(X(probe[0]),Y(probe[1]),6*u,0,TAU);pg.fill();pg.stroke();
 }

 RT.forEach((r,k)=>{if(k>0&&RT[k-1][0]===r[0]&&RT[k-1][1]===r[1])return;let e=k;while(e+1<RT.length&&RT[e+1][0]===r[0]&&RT[e+1][1]===r[1])e++;const lab=e>k?k+'–'+e:''+k,x=X(r[0]),y=Y(r[1]);if(x<-20||y<-20||x>w+20||y>h+20)return;pg.fillStyle=RED;pg.strokeStyle='#fff';pg.lineWidth=2*u;pg.beginPath();pg.arc(x,y,(e>k?10:7)*u,0,TAU);pg.fill();pg.stroke();pg.strokeStyle='#000';pg.lineWidth=u;pg.beginPath();pg.arc(x,y,(e>k?11.2:8.2)*u,0,TAU);pg.stroke();pg.fillStyle='#fff';pg.font=`600 ${(e>k?8:9)*u}px system-ui`;pg.textAlign='center';pg.textBaseline='middle';pg.fillText(lab,x,y+.5*u)});
}
const fmt=c=>c[1]===0?c[0].toFixed(3):`${c[0].toFixed(3)} ${c[1]<0?'−':'+'} ${Math.abs(c[1]).toFixed(3)}i`;
/* 2.2: pannello Radici, solo rappresentazione. Al massimo 4 decimali (gradi: 1), zeri finali eliminati, «-0» mai mostrato; il calcolo resta in doppia precisione. */
const nT=(v,d=4)=>{let t=+v.toFixed(d);if(t===0)t=0;return String(t)};
const cplx=(x,y)=>`${nT(x)} ${y<0&&nT(y)!=='0'?'−':'+'} ${nT(Math.abs(y))}i`;
const fmtR=c=>c[1]===0?nT(c[0]):cplx(c[0],c[1]);
const polR=(x,y)=>{const t=Math.atan2(y,x);return`r = ${nT(Math.hypot(x,y))}, θ = ${nT(t*180/Math.PI,1)}° (${nT(t/Math.PI)}π)`};
const pol=(x,y)=>{const t=Math.atan2(y,x);return`r = ${Math.hypot(x,y).toFixed(4)}, θ = ${(t*180/Math.PI).toFixed(2)}° (${(t/Math.PI).toFixed(4)}π)`};
function texts(){const bc=bcols();$('roots').innerHTML=RT.length?RT.map((r,k)=>`<div><span class="dot" style="background:${mode==='new'?`rgb(${bc[k%8].map(v=>Math.round(v*255))})`:RED}"></span>z<sub>${k}</sub> = ${fmtR(r)}${r[1]===0?' (reale)':''}<br><span style="color:var(--mut);margin-left:16px">${polR(r[0],r[1])}</span></div>`).join(''):'Nessuna radice.';
 const n=RT.length,nc=CV.length?CV.map(v=>v.toFixed(3)).join(', '):'—';
 $('reg').innerHTML=`<b>Grado ${n}.</b> Valori critici di |f| (sella): ${nc}. `+(!CV.length?'':lv<CV[0]-.005?`<b>|f| sotto il primo valore critico:</b> ${n} curve chiuse separate, una per radice.`:lv>CV[CV.length-1]+.005?'<b>|f| sopra l’ultimo valore critico:</b> una sola curva chiusa che racchiude tutte le radici.':CV.some(v=>Math.abs(v-lv)<.005)?'<b>|f| è un valore critico:</b> due curve si toccano in una sella.':'<b>|f| intermedio:</b> alcune curve si sono già fuse, altre no.')}
function calc(){
 if(mode!=='new'){
  $('probe').innerHTML='<span style="color:var(--mut);"><b id="nwon" role="button" tabindex="0" title="Attiva i bacini di Newton" style="color:#3b82f6;cursor:pointer">Attiva la spunta</b> &quot;Bacini di Newton&quot; per selezionare un punto e visualizzare il percorso.</span>';
  return;
 }
 const f=F(probe[0],probe[1]);path=[probe.slice()];let p=probe,n=0,cv=mod(p[0],p[1])<1e-9;while(!cv&&n<200){const q=newton(p[0],p[1]);if(!q)break;n++;if(n<=40)path.push(q);p=q;cv=mod(q[0],q[1])<1e-9}
 const l=p;$('probe').innerHTML=`<div>z = ${fmt(probe)}</div><div>${pol(probe[0],probe[1])}</div><div>f(z) = ${fmt(f)}</div><div>|f(z)| = ${Math.hypot(f[0],f[1]).toFixed(4)}, arg f = ${(Math.atan2(f[1],f[0])*180/Math.PI).toFixed(1)}°</div>`+(RT.length?`<div style="color:var(--mut);margin-top:4px">${cv?`Newton converge verso z<sub>${nearest(l[0],l[1])}</sub> in ${n} passi.`:`Newton non converge entro ${n} passi (|f| = ${mod(l[0],l[1]).toPrecision(3)}).`}</div>`:'')+`<div style="margin-top:6px"><b id="phon" role="button" tabindex="0" title="Disattiva i bacini di Newton e torna alla modalità fase" style="color:#3b82f6;cursor:pointer">Modalità fase</b></div>`}
const probeUpdate=()=>{calc();drawPlan();drawSurf()};
const full=()=>{analyze();calc();texts();secPre();secSync();renderPlan();drawSurf();drawReal()},fullLv=()=>{texts();renderPlan();drawSurf()};
const rebuild=()=>{analyze();build();full()};
function size(){dpr=Math.min(2,window.devicePixelRatio||1);{const q0=pc.parentNode.getBoundingClientRect(),w=Math.round(q0.width*dpr),h=Math.round(q0.height*dpr);pc.width=glc.width=w;pc.height=glc.height=h}const q=sc.getBoundingClientRect();sc.width=Math.round(q.width*dpr);sc.height=Math.round(q.height*dpr);sb.width=sgl.width=sc.width;sb.height=sgl.height=sc.height;
 const rw=Math.round(rl.getBoundingClientRect().width*dpr);rl.width=rw;rl.height=Math.round(rl.getBoundingClientRect().height*dpr)||rw;if(XN){build();full()}}
const setLv=v=>{lv=Math.max(.05,Math.min(+$('lv').max,v));$('lv').value=lv;$('lvv').textContent=lv.toFixed(2);$('p-lv').value=lv;$('p-lvv').textContent=lv.toFixed(2)};
const resetView=()=>{vcx=vcy=0;vs=R;tw=null;rx=null};
/* ===== Coefficienti complessi, conversioni, nuovo editor di f(z) (bozza + conferma) ===== */
const hasIm=()=>KJ.some(v=>v!==0);
const syncHf=()=>{const h=$('hf'),ph=$('p-hf'),c=hasIm();if(c&&half){half=false;h.checked=false;ph.checked=false}h.disabled=c;ph.disabled=c;const msg=c?'Non disponibile con coefficienti non reali: la simmetria rispetto all’asse reale non vale':'';h.title=msg;ph.title=msg};
const cmul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const sortR=a=>a.sort((p,q)=>p[0]-q[0]||q[1]-p[1]);
const effDeg=(Kr,Ki)=>{for(let k=8;k>=1;k--)if(Math.hypot(Kr[k],Ki[k])>=1e-12)return k;return 0};
const coList=(Kr,Ki)=>{const n=effDeg(Kr,Ki),a=[];for(let k=n;k>=0;k--)a.push([Kr[k],Ki[k]]);return a};
function rtsC(co){const n=co.length-1;if(n<1)return[];const real=co.every(c=>c[1]===0),lr=co[0][0],li=co[0][1],ld=lr*lr+li*li,
 b=co.map(c=>[(c[0]*lr+c[1]*li)/ld,(c[1]*lr-c[0]*li)/ld]),r0=.6*(1+Math.max(...b.slice(1).map(c=>Math.hypot(c[0],c[1]))));
 const z=[...Array(n)].map((_,k)=>[r0*Math.cos(TAU*k/n+.4),r0*Math.sin(TAU*k/n+.4)]);
 for(let it=0;it<500;it++){let md=0;for(let i=0;i<n;i++){let pr=1,pi=0;for(let k=1;k<=n;k++){const t=pr*z[i][0]-pi*z[i][1]+b[k][0];pi=pr*z[i][1]+pi*z[i][0]+b[k][1];pr=t}
  let qr=1,qi=0;for(let j=0;j<n;j++)if(j!==i){const dx=z[i][0]-z[j][0],dy=z[i][1]-z[j][1],t=qr*dx-qi*dy;qi=qr*dy+qi*dx;qr=t}
  const dd=qr*qr+qi*qi||1e-30,sx=(pr*qr+pi*qi)/dd,sy=(pi*qr-pr*qi)/dd;z[i][0]-=sx;z[i][1]-=sy;md=Math.max(md,Math.hypot(sx,sy))}if(md<1e-13)break}
 return sortR(z.map(([x,y])=>real&&Math.abs(y)<1e-6?[x,0]:[x,y]))}
/* 2.5: pagine radice {a:radice, m} + coefficiente globale K unico (A) -> coefficienti: f = A·∏(z−aᵢ)^mᵢ; il coefficiente direttivo è A */
function expandPages(pages,A){let c=[[1,0]],M=A?A.slice():[1,0];for(const q of pages){for(let j=0;j<q.m;j++){const n=Array.from({length:c.length+1},()=>[0,0]);c.forEach((v,k)=>{n[k+1][0]+=v[0];n[k+1][1]+=v[1];const t=cmul(q.a,v);n[k][0]-=t[0];n[k][1]-=t[1]});c=n}}
 c=c.map(v=>cmul(v,M));const Kr=Array(9).fill(0),Ki=Array(9).fill(0);c.forEach((v,k)=>{Kr[k]=v[0];Ki[k]=v[1]});
 const sc=Math.max(...Kr.map((v,k)=>Math.hypot(v,Ki[k])));for(let k=0;k<9;k++)if(Math.abs(Ki[k])<=1e-13*sc)Ki[k]=0;return[Kr,Ki]}
const clonePages=p=>p.map(q=>({a:q.a.slice(),m:q.m}));
const leadOf=(Kr,Ki)=>{const n=effDeg(Kr,Ki);return[Kr[n],Ki[n]]};
/* 2.5: vero se B = λ·A con λ complesso ≠ 1 (stesse radici, cambia solo il coefficiente globale) */
function scalarMult(Ar,Ai,Br,Bi){const n=effDeg(Ar,Ai);if(n!==effDeg(Br,Bi))return false;const o=[Ar[n],Ai[n]],p=[Br[n],Bi[n]],d=o[0]*o[0]+o[1]*o[1];if(!d)return false;
 const l=[(p[0]*o[0]+p[1]*o[1])/d,(p[1]*o[0]-p[0]*o[1])/d];let sc=0,e=0;for(let k=0;k<9;k++){sc=Math.max(sc,Math.hypot(Br[k],Bi[k]));const t=cmul(l,[Ar[k],Ai[k]]);e=Math.max(e,Math.hypot(t[0]-Br[k],t[1]-Bi[k]))}
 return e<=1e-9*sc&&!(Math.abs(l[0]-1)<1e-12&&Math.abs(l[1])<1e-12)}
const flatten=p=>p.flatMap(q=>Array.from({length:q.m},()=>q.a.slice()));
/* radici (con ripetizioni) -> pagine {a,m}; il coefficiente globale K = cₙ (coefficiente direttivo). Due radici vicine si fondono solo se il polinomio ricostruito con la radice unica si discosta dall’originale non più del doppio dello scarto già presente nelle radici non fuse (+1e-12 relativo): compatibilità numerica, non prova di molteplicità esatta; nei casi dubbi restano pagine separate */
function groupRoots(R0,Kr,Ki){const n=R0.length;if(!n)return[];const lead=[Kr[n],Ki[n]],pg=L=>L.map(([a,m])=>({a,m})),
 res=L=>{const[A,B]=expandPages(pg(L),lead);let d=0,s=0;for(let k=0;k<9;k++){d=Math.max(d,Math.hypot(A[k]-Kr[k],B[k]-Ki[k]));s=Math.max(s,Math.hypot(Kr[k],Ki[k]))}return d/s};
 let L=R0.map(r=>[r.slice(),1]);const lim=2*res(L)+1e-12;
 for(let i=0;i<L.length;i++){for(let j=i+1;j<L.length;){const a=L[i],b=L[j];
  if(Math.hypot(a[0][0]-b[0][0],a[0][1]-b[0][1])<1e-3*(1+Math.hypot(a[0][0],a[0][1]))){const m=a[1]+b[1],T=L.slice();T[i]=[[(a[0][0]*a[1]+b[0][0]*b[1])/m,(a[0][1]*a[1]+b[0][1]*b[1])/m],m];T.splice(j,1);if(res(T)<=lim){L=T;continue}}j++}}
 return pg(L)}
const getFact=()=>FACT;
function analyze(){if(AV===FV)return;AV=FV;if(!AHOLD)RYH=null;const co=coList(K,KJ),n=co.length-1;
 FACT=SEEDP||groupRoots(SEED||rtsC(co),K,KJ);FA=SEEDP&&SEEDA?SEEDA.slice():[K[n],KJ[n]];SEED=null;SEEDP=null;SEEDA=null;RT=flatten(FACT);
 const cr=n>1?rtsC(co.slice(0,-1).map((c,k)=>[c[0]*(n-k),c[1]*(n-k)])):[];
 CX=hasIm()?[]:cr.filter(r=>r[1]===0).map(r=>{const x=r[0],h=1e-3,s=F(x-h,0)[0]+F(x+h,0)[0]-2*F(x,0)[0];return{x,y:F(x,0)[0],t:s<-1e-9?'max':s>1e-9?'min':'flesso'}});
 CV=[...new Set(cr.map(r=>mod(r[0],r[1]).toFixed(4)))].map(Number).filter(v=>v>1e-6).sort((p,q)=>p-q)}
/* Coefficienti mostrati nella formula (solo testo: K/KJ non vengono modificati): 3 cifre significative nell'intestazione (forma normale e fattorizzata, 2.9; fmtCoef(x,d) accetta d, default 6), zeri finali eliminati, separatore decimale solo se serve; notazione scientifica sotto 1e-4 e da 1e7, così un coefficiente non nullo non appare mai come 0. L'export JSON e il testo dell'editor (polyText) hanno la loro precisione (9 cifre) per restare identici a prima. */
function fmtCoef(x,d=6){const v=Math.abs(x);if(v===0||!isFinite(v))return String(v);const r=+v.toPrecision(d);if(r<1e-4||r>=1e7){const[m,e]=r.toExponential().split('e'),n=+e;return m+'·10<sup>'+(n<0?'−':'')+Math.abs(n)+'</sup>'}return String(r)}
function normHTML(){let s='';
 for(let k=8;k>=0;k--){const a=K[k],b=KJ[k],ra=Math.abs(a)>=1e-12,rb=Math.abs(b)>=1e-12;if(!ra&&!rb)continue;
  const ca=fmtCoef(a,3),cb=fmtCoef(b,3),zp=k===0?'':k===1?'z':`z<sup>${k}</sup>`,im=cb==='1'?'':cb,dot=k?'·':'';let sg=null,t;
  if(!rb){sg=a<0;t=(k>0&&ca==='1'?'':ca+(k&&ca.includes('<sup>')?'·':''))+zp}
  else if(!ra){sg=b<0;t=im+'i'+dot+zp}
  else t=`(${a<0?'−':''}${ca} ${b<0?'−':'+'} ${im}i)`+dot+zp;
  s+=s?(sg===null?' + ':sg?' − ':' + ')+t:(sg?'−':'')+t}
 return s}
/* 2.5: forma fattorizzata A·(z−r₁)^m₁·…; H=true: HTML per l'intestazione, H=false: testo analizzabile (TXT). Parti prossime a zero (1e-7 relativo al modulo della radice) mostrate come zero */
function factStr(A,pg,H){const nf=H?v=>fmtCoef(v,3):fnum,one=t=>t==='1'?'':t,ra=Math.abs(A[0])>=1e-12,rb=Math.abs(A[1])>=1e-12,cz=(x,m)=>Math.abs(x)<1e-7*Math.max(1,m)?0:x;let c;
 if(!ra&&!rb)c='0·';else if(!rb)c=Math.abs(A[0]-1)<1e-12?'':Math.abs(A[0]+1)<1e-12?'−':(A[0]<0?'−':'')+nf(A[0])+'·';
 else if(!ra)c=(A[1]<0?'−':'')+one(nf(A[1]))+'i·';else c=`(${A[0]<0?'−':''}${nf(A[0])} ${A[1]<0?'−':'+'} ${one(nf(A[1]))}i)·`;
 const rs=r=>{const m=Math.hypot(r[0],r[1]),x=cz(r[0],m),y=cz(r[1],m);if(!x&&!y)return'z';if(!y)return`(z ${x<0?'+':'−'} ${nf(x)})`;if(!x)return`(z ${y<0?'+':'−'} ${one(nf(y))}i)`;return`(z − (${x<0?'−':''}${nf(x)} ${y<0?'−':'+'} ${one(nf(y))}i))`};
 return c+pg.map(q=>rs(q.a)+(q.m>1?(H?`<sup>${q.m}</sup>`:'^'+q.m):'')).join('·')}
function fzText(){if(FZF)analyze();const fz=FZF&&FACT&&FACT.length,s=fz?factStr(FA,FACT,true):normHTML();
 $('fz').innerHTML='<button type="button" class="fzo" id="fzo" title="Apri o chiudi il pannello f(z)" aria-label="Apri o chiudi il pannello f(z)">f(z)</button> = <span class="fzf" id="fzf" role="button" tabindex="0" title="'+(fz?'Clic: forma normale (sviluppata)':'Clic: forma fattorizzata')+'">'+(s||'0')+'</span>'}
const toggleFZF=()=>{FZF=!FZF;fzText()};

/* ---- Editor: bozza DR = {mode, K,KJ (coefficienti), pages, truth: rappresentazione sorgente, cOK/rOK: coerenza di ciascuna con la sorgente, solved: radici del solver per i coefficienti della bozza} ---- */
let DR=null,closeArm=0,pickMode=false,delMode=false;
const SUPD='⁰¹²³⁴⁵⁶⁷⁸',SUBD='₀₁₂₃₄₅₆₇₈',tl=k=>`c${SUBD[k]} · ${k===0?'1':k===1?'z':'z'+SUPD[k]}`,nzc=(r,i)=>Math.hypot(r,i)>=1e-12;
const TIP=['Quattro radici simmetriche: ±1 e ±i','Tre radici reali: −1, 0 e 1','Quattro radici reali: ±1 e ±2','Radice doppia in 1 e semplice in −1: la fase gira due volte attorno a 1, Newton converge lentamente'];
const PRE=[['z⁴ − 1',[1,0,0,0,-1],0,1.4,[[[1,0],1],[[-1,0],1],[[0,1],1],[[0,-1],1]]],['z³ − z',[0,1,0,-1,0],0,.6,[[[0,0],1],[[1,0],1],[[-1,0],1]]],['z⁴ − 5z² + 4',[1,0,-5,0,4],0,7,[[[1,0],1],[[-1,0],1],[[2,0],1],[[-2,0],1]]],['(z−1)²(z+1)',[0,1,-1,-1,1],2,1.85,[[[1,0],2],[[-1,0],1]]]];
const degR=D=>D.pages.reduce((x,q)=>x+q.m,0),zeroA=A=>!A[0]&&!A[1];
const isZeroF=(Kr,Ki)=>effDeg(Kr,Ki)<1&&!nzc(Kr[0],Ki[0]);
const issue=()=>{const D=DR;if(D.mode==='text'&&D.txtEdit)return'';if(D.truth==='coef'&&isZeroF(D.K,D.KJ))return'La funzione non può essere nulla (modulo 0 ovunque, fase indefinita): imposta almeno un coefficiente diverso da zero.';if(D.truth==='root'&&zeroA(D.A))return'Il coefficiente K deve essere diverso da zero.';return''};
function edStatus(note,force){const D=DR,m=issue(),e=$('ed-msg');e.textContent=force&&note?note:(m||note||(D.dirty?'Modifiche non confermate.':''));e.className='ed-msg'+(m||(force&&note)?' err':'');$('ed-ok').disabled=!!m}
function touch(src){const D=DR;D.dirty=true;closeArm=0;if(src==='coef'){D.truth='coef';D.cOK=true;D.rOK=false;D.solved=null}else{D.truth='root';D.rOK=true;D.cOK=false}}
const EB=$('coeffs-body');
EB.innerHTML=`<div class="ed-nav"><select id="ed-mode" hidden aria-hidden="true" tabindex="-1"><option value="coef">Forma normale</option><option value="root">Forma a radici</option><option value="text">Testo</option></select><div class="mseg" id="ed-seg" role="radiogroup" aria-label="Forma di inserimento di f(z)"><button type="button" role="radio" data-m="coef" title="Forma normale" aria-label="Forma normale">zⁿ</button><button type="button" role="radio" data-m="root" title="Forma a radici" aria-label="Forma a radici">(z−a)</button><button type="button" role="radio" data-m="text" title="Testo" aria-label="Testo">TXT</button></div></div>
<div class="ed-sec ed-glob" id="ed-glob" hidden>
<div class="ed-glob-hd" id="ed-glob-hd" title="Coefficiente globale K: moltiplica l’intera funzione per K">
<span id="ed-glob-sum">K = 1</span>
<button type="button" class="ed-glob-tog" id="ed-glob-tog" title="Espandi o richiudi il coefficiente K" aria-expanded="false" aria-controls="ed-glob-body">▾</button>
</div>
<div class="ed-glob-body" id="ed-glob-body">
<div class="ed-info">Coefficiente globale K: moltiplica tutto il polinomio</div>
<div id="ed-glob-sliders"></div>
<div class="ed-info">|K| scala l’altezza della superficie di |f(z)|; arg(K) sposta la fase del polinomio. Non sposta le radici.</div>
</div>
</div>
<div class="ed-nav" id="ed-navrow"><button id="ed-prev" title="Precedente">◀</button><select id="ed-sel"></select><button id="ed-next" title="Successivo">▶</button></div>
<div class="ed-info" id="ed-info"></div>
<div class="ed-sec" id="ed-coef"></div>
<div class="ed-sec" id="ed-root"></div>
<div class="ed-sec" id="ed-text"><div class="ed-rad" role="radiogroup" aria-label="Forma del testo"><label><input type="radio" name="ed-tf" value="n" checked> Forma normale</label><label><input type="radio" name="ed-tf" value="f"> Forma fattorizzata</label></div><textarea id="ed-txt" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="z3 + (0.5 + 3.4i)·z2 − 1.73i"></textarea><div class="pbtn"><button id="ed-parse" title="Acquisisce il polinomio (o il JSON) nella bozza">Interpreta</button></div><div class="ed-info">Accetta z8, z^8 o z⁸; coefficienti complessi come (0.5 + 3.4i) o 2i; ·, * o accostamento; anche forme fattorizzate come (z−1)^2(z+1). Con «Forma fattorizzata» il testo mostra K·(z−r₁)·…·(z−rₙ), molteplicità come esponenti; Interpreta accetta entrambe le forme. Decimali con punto o virgola. Grado massimo 8. Incollando un JSON esportato con «Esporta JSON» si ripristinano f(z) e vista. «Condividi questa vista» (icona accanto a Readme) copia un link che riapre la stessa f(z) e la stessa vista; il JSON resta il formato di riferimento.</div></div>
<div class="pbtn" id="ed-act"><button id="ed-exp" title="Copia negli appunti il JSON con f(z) e i parametri di visualizzazione">Esporta JSON</button></div>
<div class="ed-msg" id="ed-msg"></div>
<div class="ed-info">Esempi:</div><div class="pbtn" id="ed-ex"></div>`;
function mkSl(host,label,onv){const l=document.createElement('label');l.innerHTML=`<span>${label}</span><input type="range" min="-4" max="4" step="0.05" value="0"><input type="number" step="0.05" value="0">`;host.appendChild(l);const[sl,nb]=l.querySelectorAll('input');
 sl.oninput=()=>{nb.value=+(+sl.value).toFixed(4);sl.classList.remove('ov');onv(+sl.value)};
 nb.oninput=()=>{const v=parseFloat(nb.value);if(isNaN(v))return;sl.value=v;sl.classList.toggle('ov',Math.abs(v)>4);onv(v)};
 return{lab:l.firstChild,set:v=>{sl.value=v;nb.value=+v.toFixed(4);sl.classList.toggle('ov',Math.abs(v)>4)}}}
const ec=$('ed-coef'),er=$('ed-root'),et=$('ed-text'),eg=$('ed-glob');
const cUp=()=>{touch('coef');navCoef();edStatus()},rUp=()=>{touch('root');navRoot();edStatus()};
const cR=mkSl(ec,'Re c',v=>{DR.K[DR.t]=v;cUp()}),cI=mkSl(ec,'Im c',v=>{DR.KJ[DR.t]=v;cUp()});
ec.insertAdjacentHTML('beforeend','<div class="pbtn"><button id="ed-zero" title="Azzera parte reale e immaginaria del termine corrente">Azzera termine</button></div>');
const aR=mkSl($('ed-glob-sliders'),'Re(K)',v=>{DR.A[0]=v;kHead();rUp()}),aI=mkSl($('ed-glob-sliders'),'Im(K)',v=>{DR.A[1]=v;kHead();rUp()}),rR=mkSl(er,'Re a',v=>{DR.pages[DR.p].a[0]=v;rUp()}),rI=mkSl(er,'Im a',v=>{DR.pages[DR.p].a[1]=v;rUp()});
function kFmt(v){const s=cP(v);if(!s.includes('.'))return s;const t=s.replace(/(\.[0-9]*?)0+$/,'$1');return /\.$/.test(t)?t+'0':t}
function kHead(){const A=DR&&DR.A?DR.A:FA,re=A[0],im=A[1],mod=Math.hypot(re,im),arg=((Math.atan2(im,re)*180/Math.PI)%360+360)%360;
 const cart=Math.abs(im)<1e-12?(Math.abs(re)<1e-12?'0':kFmt(re)):(Math.abs(re)<1e-12?(im<0?'−':'')+kFmt(Math.abs(im))+'i':`${kFmt(re)} ${im<0?'−':'+'} ${kFmt(Math.abs(im))}i`);
 const el=$('ed-glob-sum');if(el)el.innerHTML=`<span class="it">K = ${cart}<span class="sp">&nbsp;·</span></span><span class="it">|K| = ${kFmt(mod)}<span class="sp">&nbsp;·</span></span><span class="it">arg(K) = ${arg.toFixed(1)}°</span>`}
$('ed-glob-hd').onclick=e=>{if(e.target.closest('#ed-glob-tog')||e.target.id==='ed-glob-tog')return;const b=$('ed-glob');b.classList.toggle('open');$('ed-glob-tog').setAttribute('aria-expanded',b.classList.contains('open'))};
$('ed-glob-tog').onclick=e=>{e.stopPropagation();const b=$('ed-glob');b.classList.toggle('open');$('ed-glob-tog').setAttribute('aria-expanded',b.classList.contains('open'))};
er.insertAdjacentHTML('beforeend',`<label><span>molt</span><select id="ed-m" title="Livello molteplicità radice" aria-label="Livello molteplicità radice"></select></label>
<div class="pbtn"><button id="ed-add" title="Nuova radice (molt = 1)">+ Radice</button><button id="ed-del" title="Riduce molt di uno; se molt = 1 elimina la pagina">🗑</button><button id="ed-conj" title="Aggiunge il coniugato della radice corrente">Coniugata</button><button id="ed-opp" title="Aggiunge −a: simmetrica della radice corrente rispetto all’origine">Opposta</button><button id="ed-pick" title="Sceglie la nuova radice cliccando sul piano di Gauss"><svg class="bi" width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path d="M6.5 1.5v10M1.5 6.5h10" stroke="#e5252a" stroke-width="3.2" stroke-linecap="butt" fill="none"/></svg>Radice dal piano</button></div>`);
function navCoef(){const D=DR,s=$('ed-sel');s.innerHTML='';for(let k=8;k>=0;k--){const o=document.createElement('option');o.value=k;o.textContent=tl(k)+(nzc(D.K[k],D.KJ[k])?' •':'');s.appendChild(o)}s.value=D.t;$('ed-prev').disabled=D.t>=8;$('ed-next').disabled=D.t<=0;$('ed-info').textContent='Grado effettivo: '+effDeg(D.K,D.KJ)+' (max 8)'}
function navRoot(){const D=DR,s=$('ed-sel'),S=degR(D),q=D.pages[D.p],mx=8-(S-q.m);
 let z0=0;s.innerHTML=D.pages.map((q,i)=>{const a=z0;z0+=q.m;return`<option value="${i}">${q.m>1?`z${a}–z${a+q.m-1}`:`z${a}`} = ${fmt(q.a)}${q.m>1?` (molt = ${q.m})`:''}</option>`}).join('');s.value=D.p;
 const ms=$('ed-m');ms.innerHTML=Array.from({length:mx},(_,i)=>`<option>${i+1}</option>`).join('');ms.value=q.m;
 $('ed-prev').disabled=D.p<=0;$('ed-next').disabled=D.p>=D.pages.length-1;for(const i of['ed-add','ed-conj','ed-opp','ed-pick'])$(i).disabled=S>=8;$('ed-del').disabled=D.pages.length===1&&q.m===1;
 $('ed-info').textContent=`Pagina ${D.p+1}/${D.pages.length} · grado ${S}/8 · residuo ${8-S}`}
function edRender(note,force){const D=DR,r=D.mode==='root',tx=D.mode==='text';$('ed-mode').value=D.mode;document.querySelectorAll('#ed-seg button').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===D.mode));ec.hidden=D.mode!=='coef';er.hidden=!r;eg.hidden=!r;et.hidden=!tx;$('ed-navrow').hidden=tx;
 if(tx){document.querySelectorAll('input[name="ed-tf"]').forEach(x=>x.checked=x.value===D.tf);$('ed-txt').value=D.text;$('ed-info').textContent='Grado effettivo (bozza): '+effDeg(D.K,D.KJ)+' (max 8)'}
 else if(r){D.p=Math.max(0,Math.min(D.p,D.pages.length-1));const q=D.pages[D.p];aR.set(D.A[0]);aI.set(D.A[1]);kHead();rR.set(q.a[0]);rI.set(q.a[1]);navRoot()}
 else{const t=D.t;cR.lab.textContent='Re c'+SUBD[t];cI.lab.textContent='Im c'+SUBD[t];cR.set(D.K[t]);cI.set(D.KJ[t]);navCoef()}
 edStatus(note,force)}

/* ---- Modalità Testo: parser di polinomi in z con coefficienti complessi ---- */
class ParseErr extends Error{constructor(m,p){super(m);this.pos=p}}
function parsePoly(src){const m0=/^\s*f\s*\(\s*z\s*\)\s*=/i.exec(src),N=src.length;let p=m0?m0[0].length:0;
 const SUPM={'⁰':0,'¹':1,'²':2,'³':3,'⁴':4,'⁵':5,'⁶':6,'⁷':7,'⁸':8,'⁹':9},nm=c=>'−–—‐'.includes(c)?'-':'·×⋅∙'.includes(c)?'*':c,
 ws=()=>{while(p<N&&/\s/.test(src[p]))p++},peek=()=>{ws();return p<N?nm(src[p]):''},
 padd=(a,b,sg)=>{const n=Math.max(a.length,b.length),r=[];for(let k=0;k<n;k++){const x=a[k]||[0,0],y=b[k]||[0,0];r.push([x[0]+sg*y[0],x[1]+sg*y[1]])}return fin(r)},
 fin=r=>{if(!r.every(c=>isFinite(c[0])&&isFinite(c[1])))throw new ParseErr('Overflow: un coefficiente supera il campo dei valori rappresentabili',p);return r},
 pmul=(a,b)=>{const r=Array.from({length:a.length+b.length-1},()=>[0,0]);a.forEach((x,i)=>b.forEach((y,j)=>{const t=cmul(x,y);r[i+j][0]+=t[0];r[i+j][1]+=t[1]}));return fin(r)},
 starts=()=>{const c=peek();return c!==''&&/[0-9.,izjIZJ(]/.test(c)};let lastNum=false;
 function ppow(b,e,pos){if(e>16)throw new ParseErr('Esponente troppo grande (massimo 16)',pos);if((b.length-1)*e>64)throw new ParseErr('Grado troppo alto (massimo 8)',pos);let r=[[1,0]];for(let i=0;i<e;i++)r=pmul(r,b);return r}
 function factor(){ws();const pos=p,c=p<N?nm(src[p]):'';let b,isZ=false;lastNum=false;
  if(/[0-9.,]/.test(c)){const m=/^(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(p));if(!m)throw new ParseErr('Numero non valido',p);const v=parseFloat(m[0].replace(',','.'));if(!isFinite(v))throw new ParseErr('Numero troppo grande («'+m[0]+'»): fuori dal campo dei valori rappresentabili',p);p+=m[0].length;b=[[v,0]];lastNum=true}
  else if(/[ijIJ]/.test(c)){p++;b=[[0,1]]}
  else if(c==='z'||c==='Z'){p++;isZ=true;b=[[0,0],[1,0]]}
  else if(c==='('){p++;b=expr();if(peek()!==')')throw new ParseErr('Parentesi non chiusa',pos);p++}
  else if(c==='')throw new ParseErr('Espressione incompleta: atteso un termine',p);
  else if(c===')')throw new ParseErr('Parentesi chiusa senza apertura',p);
  else if(c==='=')throw new ParseErr('Un solo segno = ammesso: lascia una sola forma del polinomio',p);
  else throw new ParseErr('Carattere non riconosciuto «'+src[p]+'»',p);
  const rest=src.slice(p);let e=null,m,ep=p;
  /* 2.4: un esponente seguito subito da «.» o «,» è decimale (z^2.5): errore, niente lettura «z² · 0.5» */
  const intExp=()=>{if(/^[.,]/.test(src.slice(p)))throw new ParseErr('Esponente non intero: ammessi solo esponenti interi ≥ 0 (es. z^2)',ep)};
  if(isZ&&(m=/^\d+/.exec(rest))){e=+m[0];p+=m[0].length;intExp()}
  else if((m=/^[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(rest))){e=+[...m[0]].map(ch=>SUPM[ch]).join('');p+=m[0].length;intExp()}
  else if((m=/^\s*\^\s*(\d+)/.exec(rest))){e=+m[1];p+=m[0].length;intExp()}
  else if((m=/^\s*\^\s*[-−]/.exec(rest)))throw new ParseErr('Esponente negativo non ammesso (solo polinomi)',p+m[0].length-1);
  else if((m=/^\s*\^/.exec(rest)))throw new ParseErr('Esponente non valido: atteso un intero ≥ 0',p+m[0].length);
  return e===null?b:ppow(b,e,pos)}
 function term(){let r=factor();for(;;){const c=peek();if(c==='*'){p++;r=pmul(r,factor())}else if(starts()){if(lastNum&&/[0-9.,]/.test(c))throw new ParseErr('Due numeri consecutivi: manca un operatore',p);r=pmul(r,factor())}else break}return r}
 function expr(){let sg=1;while(peek()==='+'||peek()==='-'){if(peek()==='-')sg=-sg;p++}let r=term();if(sg<0)r=r.map(x=>[-x[0],-x[1]]);
  for(;;){const c=peek();if(c!=='+'&&c!=='-')break;p++;let s2=c==='-'?-1:1;while(peek()==='+'||peek()==='-'){if(peek()==='-')s2=-s2;p++}r=padd(r,term(),s2)}return r}
 if(!src.slice(p).trim())throw new ParseErr('Inserisci un polinomio in z',p);
 const r=expr();ws();if(p<N){const c=nm(src[p]);throw new ParseErr(c===')'?'Parentesi chiusa senza apertura':c==='='?'Un solo segno = ammesso: lascia una sola forma del polinomio':'Carattere non riconosciuto «'+src[p]+'»',p)}
 for(let k=r.length-1;k>8;k--)if(Math.hypot(r[k][0],r[k][1])>1e-12)throw new ParseErr('Grado '+k+': supera il massimo consentito (8)',null);
 const Kr=Array(9).fill(0),Ki=Array(9).fill(0);for(let k=0;k<=8&&k<r.length;k++){Kr[k]=r[k][0];Ki[k]=r[k][1]}
 /* 2.4: coefficienti finiti ma tali da mandare in overflow il solver (es. 1e200 z² + 1e200) darebbero radici NaN: si rifiuta prima di aggiornare lo stato */
 if(effDeg(Kr,Ki)>=1&&!rtsC(coList(Kr,Ki)).every(q=>isFinite(q[0])&&isFinite(q[1])))throw new ParseErr('Coefficienti troppo grandi: il calcolo delle radici andrebbe in overflow',null);
 return[Kr,Ki]}
const fnum=v=>String(+Math.abs(v).toPrecision(9));
/* 2.5: radici e K della bozza, calcolati dai coefficienti se non ancora coerenti; testo nella forma scelta (D.tf: 'n' normale, 'f' fattorizzata) */
function ensureRoots(D){if(D.rOK)return;D.solved=rtsC(coList(D.K,D.KJ));D.pages=groupRoots(D.solved,D.K,D.KJ);D.A=leadOf(D.K,D.KJ);D.rOK=true;D.p=0}
function txtOf(D){if(D.tf!=='f')return polyText(D.K,D.KJ);ensureRoots(D);return D.pages.length?factStr(D.A,D.pages,false):polyText(D.K,D.KJ)}
function polyText(Kr,Ki){let s='';for(let k=8;k>=0;k--){const a=Kr[k],b=Ki[k],ra=Math.abs(a)>=1e-12,rb=Math.abs(b)>=1e-12;if(!ra&&!rb)continue;const zp=k===0?'':k===1?'z':'z'+k;let sg=null,t;
  if(!rb){sg=a<0;t=(k>0&&Math.abs(a)===1?'':fnum(a)+(k?'·':''))+zp}
  else if(!ra){sg=b<0;t=(Math.abs(b)===1?'':fnum(b))+'i'+(k?'·':'')+zp}
  else t=`(${a<0?'−':''}${fnum(a)} ${b<0?'−':'+'} ${Math.abs(b)===1?'':fnum(b)}i)`+(k?'·':'')+zp;
  s+=s?(sg===null?' + ':sg?' − ':' + ')+t:(sg?'−':'')+t}return s||'0'}
function doParse(){const D=DR,ta=$('ed-txt');D.text=ta.value;if(!D.txtEdit&&D.mode==='text'&&D.text===txtOf(D)){edStatus('Testo non modificato: nessuna variazione.');return true}if(D.text.trim().startsWith('{'))return doParseCfg(D.text.trim());
 try{const[Kr,Ki]=parsePoly(D.text);D.txtEdit=false;if(!(Kr.every((v,k)=>v===D.K[k]&&Ki[k]===D.KJ[k]))){D.K=Kr;D.KJ=Ki;touch('coef');D.repl=true}D.t=effDeg(Kr,Ki);const g=effDeg(Kr,Ki);edStatus(g?`Acquisito: grado ${g}.`:'Acquisita una funzione costante.');$('ed-info').textContent='Grado effettivo (bozza): '+g+' (max 8)';return true}
 catch(e){if(!(e instanceof ParseErr))throw e;edStatus(e.message+(e.pos==null?'':` (posizione ${e.pos+1})`),true);if(e.pos!=null){ta.focus();ta.setSelectionRange(e.pos,Math.min(e.pos+1,ta.value.length))}return false}}
$('ed-parse').onclick=doParse;
$('ed-txt').oninput=e=>{const D=DR;D.text=e.target.value;D.txtEdit=true;closeArm=0;edStatus('Testo modificato: premi Interpreta (o Conferma) per acquisirlo.')};

/* ---- Nuova finestra R e quota |f| iniziale alla conferma di una nuova f(z) ---- */
function autoView(){cx3=cy3=0;cenSync();let m=0;for(const r of RT)m=Math.max(m,Math.hypot(r[0],r[1]));for(const p of CX)m=Math.max(m,Math.abs(p.x));
 const setR=v=>{$('r').value=v;$('r').dispatchEvent(new Event('input',{bubbles:true}))};
 setR(Math.max(.5,Math.min(10,m>0?Math.ceil(m*13)/10:1.6)));
 const cv=CV.length?Math.max(...CV):0;
 for(let i=0;i<8&&R<10&&+$('lv').max<=cv*1.02;i++)setR(Math.min(10,Math.round(R*13)/10));   // la quota deve poter stare sopra l’ultimo valore critico
 setLv((cv+mmax)/2);full();setOff(calibOff())}
/* ---- Salvataggio/caricamento JSON e link condivisibili (versione 1.1; superficie 3D WebGL dalla 1.2) ---- */
const APPV='2.9';$('rdm').textContent='Guida - Ver. '+APPV;
const viewState=()=>({R,level:lv,height:hs,offset:yoff,domain:polar?'polar':'cartesian',halfPlane:half,aboveLevel:upm,phasePalette:pph,bands:cont,logHeight:lg,realCurves3D:showR,autoRotate:auto,animate:anim,layout:$('gl').value,newton:{on:mode==='new',iterations:IT,basinPalette:pbs},sectionVisible:SECV,graphics:{smooth:SMO,upperLight:LU,lowerLight:LD,softboxUpper:SXU,softboxLower:SXD,intensity:{spotUpper:IU,softboxUpper:IBU,spotLower:ID,softboxLower:IBD},lightMarkers:LMK,material:['matte','gloss','wireframe'][MAT]},camera:{yaw,pitch,zoom},center3D:{re:cx3,im:cy3},plan:{cx:vcx,cy:vcy,scale:vs},probe:probe.slice(),section:{mode:SM,offset:SD,angleDeg:STH,showRe:SRE,showIm:SIM,points:SP.map(p=>({root:p.k,re:p.x,im:p.y}))},sectionView:rzoom?{mode:'roots'}:rx?{mode:'range',center:rx[0],halfWidth:rx[1]}:{mode:'auto'}});
const JS_=(o,d=0)=>{if(o===null||typeof o!=='object'||Array.isArray(o)||d>=2)return JSON.stringify(o);const p='  '.repeat(d+1);return'{\n'+Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>p+JSON.stringify(k)+': '+JS_(v,d+1)).join(',\n')+'\n'+'  '.repeat(d)+'}'};
const optOK=(id,v)=>typeof v==='string'&&[...$(id).options].some(q=>q.value===v);
function normView(v){const o={},cur=viewState(),fin=x=>typeof x==='number'&&isFinite(x),num=(x,a,b)=>fin(x)?Math.max(a,Math.min(b,x)):undefined,bool=x=>typeof x==='boolean'?x:undefined,set=(k,x)=>{if(x!==undefined)o[k]=x};
 if(!v||typeof v!=='object')return o;
 set('R',num(v.R,.1,100));set('level',num(v.level,.05,1e9));set('height',num(v.height,.2,2));set('offset',num(v.offset,-.5,.5));if(v.domain==='polar'||v.domain==='cartesian')o.domain=v.domain;set('halfPlane',bool(v.halfPlane));
 for(const[k,id]of[['aboveLevel','up'],['phasePalette','pp'],['layout','gl']])if(optOK(id,v[k]))o[k]=v[k];
 for(const k of['bands','logHeight','realCurves3D','autoRotate','animate','sectionVisible'])set(k,bool(v[k]));
 const n=v.newton;if(n&&typeof n==='object'){const r=Object.assign({},cur.newton);let c=0;if(bool(n.on)!==undefined){r.on=n.on;c=1}if(fin(n.iterations)){r.iterations=Math.round(Math.max(4,Math.min(40,n.iterations)));c=1}if(optOK('pb',n.basinPalette)){r.basinPalette=n.basinPalette;c=1}if(c)o.newton=r}
 const gr=v.graphics;if(gr&&typeof gr==='object'){const q={};for(const k of['smooth','upperLight','lowerLight','softboxUpper','softboxLower','lightMarkers'])if(bool(gr[k])!==undefined)q[k]=gr[k];
  {const iq=gr.intensity;if(iq&&typeof iq==='object'){const t={};for(const k of['spotUpper','softboxUpper','spotLower','softboxLower'])if(fin(iq[k]))t[k]=Math.max(0,Math.min(100,iq[k]));if(Object.keys(t).length)q.intensity=t}}
  /* vecchi stati 2.3 sperimentale: «superSaiyan» → solo superficie liscia; luci (esterna/interna), patchPx, meshDensity, antialias e lighting sono ignorati: nessuna accensione automatica */
  if(q.smooth===undefined&&bool(gr.superSaiyan)!==undefined)q.smooth=gr.superSaiyan;if(['matte','gloss','wireframe'].includes(gr.material))q.material=gr.material;if(Object.keys(q).length)o.graphics=q}
 const cm=v.camera;if(cm&&typeof cm==='object'&&(fin(cm.yaw)||fin(cm.pitch)||fin(cm.zoom)))o.camera={yaw:fin(cm.yaw)?cm.yaw:cur.camera.yaw,pitch:fin(cm.pitch)?cm.pitch:cur.camera.pitch,zoom:fin(cm.zoom)?Math.max(.5,Math.min(3,cm.zoom)):cur.camera.zoom};
 const c3=v.center3D;if(c3&&typeof c3==='object'&&fin(c3.re)&&fin(c3.im))o.center3D={re:Math.max(-CLIM,Math.min(CLIM,c3.re)),im:Math.max(-CLIM,Math.min(CLIM,c3.im))};
 const pl=v.plan;if(pl&&typeof pl==='object'&&fin(pl.scale)&&pl.scale>0&&fin(pl.cx)&&fin(pl.cy))o.plan={cx:pl.cx,cy:pl.cy,scale:pl.scale};
 const sv=v.sectionView;if(sv&&typeof sv==='object'){if(sv.mode==='auto'||sv.mode==='roots')o.sectionView={mode:sv.mode};else if(sv.mode==='range'&&fin(sv.center)&&fin(sv.halfWidth)&&sv.halfWidth>0)o.sectionView={mode:'range',center:sv.center,halfWidth:Math.max(1e-6,Math.min(100,sv.halfWidth))}}
 const sc=v.section;if(sc&&typeof sc==='object'){const q={mode:sc.mode==='B'?'B':'A',offset:fin(sc.offset)?Math.max(-1e6,Math.min(1e6,sc.offset)):cur.section.offset,angleDeg:fin(sc.angleDeg)?((sc.angleDeg%360)+360)%360:cur.section.angleDeg,showRe:sc.showRe!==false,showIm:sc.showIm!==false};
 if(Array.isArray(sc.points)&&sc.points.length===2&&sc.points.every(p=>p&&fin(p.re)&&fin(p.im)))q.points=sc.points.map(p=>({root:Number.isInteger(p.root)&&p.root>=0?p.root:null,re:p.re,im:p.im}));
 if(fin(sc.offset)||fin(sc.angleDeg)||q.points)o.section=q}
 if(Array.isArray(v.probe)&&v.probe.length===2&&v.probe.every(fin))o.probe=v.probe.slice();return o}
function applyView(o,needRebuild){const ev=(id,t)=>$(id).dispatchEvent(new Event(t,{bubbles:true})),sl=(id,v)=>{$(id).value=v;ev(id,'input')},
 ck=(id,v)=>{if(v===undefined||$(id).checked===v)return;$(id).checked=v;ev(id,'change')},sel=(id,v)=>{if(v===undefined||$(id).value===v)return;$(id).value=v;ev(id,'change')};
 {const c3=o.center3D;if(c3){if(c3.re!==cx3||c3.im!==cy3){cx3=c3.re;cy3=half?0:c3.im;if(!needRebuild&&o.R===undefined)build()}}else if(needRebuild){cx3=cy3=0}cenSync()}
 if(o.newton&&mode==='new'){$('bn').checked=false;ev('bn','change')}
 if(o.R!==undefined){rScale(o.R>10?100:10);setRv(o.R,'v')}else if(needRebuild)rebuild();
 if(o.domain!==undefined)sel('dm',o.domain==='polar'?'1':'0');
 if(o.halfPlane!==undefined&&!$('hf').disabled)ck('hf',o.halfPlane);
 sel('up',o.aboveLevel);sel('pp',o.phasePalette);ck('c',o.bands);ck('l',o.logHeight);ck('rc',o.realCurves3D);ck('a',o.autoRotate);ck('an',o.animate);sel('gl',o.layout);
 if(o.height!==undefined){sl('h',o.height);ev('h','change')}
 if(o.newton){const n=o.newton;sl('it',n.iterations);sel('pb',n.basinPalette);ck('bn',n.on)}
 if(o.graphics){const q=o.graphics;ck('p-sm',q.smooth);ck('p-lu',q.upperLight);ck('p-ld',q.lowerLight);ck('p-bu',q.softboxUpper);ck('p-bd',q.softboxLower);ck('p-lm',q.lightMarkers);if(q.intensity)for(const[k,id]of[['spotUpper','p-lu-i'],['softboxUpper','p-bu-i'],['spotLower','p-ld-i'],['softboxLower','p-bd-i']])if(q.intensity[k]!==undefined)sl(id,q.intensity[k]);if(q.material)sel('p-mt',q.material)}
 if(o.sectionVisible!==undefined)ck('p-sc',o.sectionVisible);
 if(o.level!==undefined)setLv(o.level);
 if(o.offset!==undefined){yoff=o.offset;$('p-off').value=yoff;$('p-offv').textContent=yoff.toFixed(2)}
 if(o.camera){yaw=o.camera.yaw;pitch=o.camera.pitch;zoom=o.camera.zoom}
 if(o.plan){vcx=o.plan.cx;vcy=o.plan.cy;vs=o.plan.scale;tw=null;rx=null}
 if(o.sectionView){const q=o.sectionView;rzoom=q.mode==='roots';rx=q.mode==='range'?[q.center,q.halfWidth]:null;$('rz').style.borderColor=rzoom?'var(--ac)':''}
 if(o.probe){probe=o.probe.slice();START=probe.slice();path=[]}
 if(o.section){const q=o.section;SM=q.mode;SD=q.offset;STH=q.angleDeg;SRE=q.showRe!==false;SIM=q.showIm!==false;$('sec-re').checked=SRE;$('sec-im').checked=SIM;SBAD=false;SMSG='';if(q.points)SP=q.points.map(p=>({k:p.root!==null&&p.root<RT.length?p.root:null,n:RT.length,x:p.re,y:p.im}));secPre();secSync()}
 syncPl();full()}
function parseCfg(txt){let o;try{o=JSON.parse(txt)}catch(e){const m=/position (\d+)/.exec(e.message);throw new ParseErr('JSON non valido: '+e.message,m?+m[1]:null)}
 if(!o||typeof o!=='object'||Array.isArray(o))throw new ParseErr('JSON non riconosciuto: atteso un oggetto',0);
 if(o.app!==undefined&&o.app!=='polinomi-fz')throw new ParseErr('JSON non riconosciuto: il campo "app" deve essere "polinomi-fz"',null);
 let note='';const vm=/^(\d+)\.(\d+)/.exec(String(o.version===undefined?'':o.version));
 if(!vm)note=' (versione assente nel file)';else if(+vm[1]>+APPV.split('.')[0])throw new ParseErr('Versione '+o.version+' non supportata (massima '+APPV.split('.')[0]+'.x)',null);else if(+vm[1]===+APPV.split('.')[0]&&+vm[2]>+APPV.split('.')[1])note=' (file di versione '+o.version+', più recente: campi sconosciuti ignorati)';
 if(o.f===undefined&&o.view===undefined)throw new ParseErr('JSON non riconosciuto: mancano le sezioni "f" e "view"',null);
 const r={note,K:null,KJ:null,pages:null,view:null};
 if(o.f!==undefined){const f=o.f;if(!f||typeof f!=='object')throw new ParseErr('"f" deve essere un oggetto',null);let Kr,Ki;
  if(Array.isArray(f.coeffs)){const c=f.coeffs;if(c.length<1||c.length>9||!c.every(x=>Array.isArray(x)&&x.length===2&&x.every(v=>typeof v==='number'&&isFinite(v))))throw new ParseErr('"f.coeffs": attese da 1 a 9 coppie [re, im], da c0 a c8',null);Kr=Array(9).fill(0);Ki=Array(9).fill(0);c.forEach((x,k)=>{Kr[k]=x[0];Ki[k]=x[1]})}
  else if(typeof f.formula==='string'){try{[Kr,Ki]=parsePoly(f.formula)}catch(e){if(!(e instanceof ParseErr))throw e;throw new ParseErr('Formula nel JSON: '+e.message,null)}}
  else throw new ParseErr('"f" deve contenere "coeffs" o "formula"',null);
  r.K=Kr;r.KJ=Ki;const g=effDeg(Kr,Ki);
  if(Array.isArray(f.roots)&&g>=1){const fn=v=>typeof v==='number'&&isFinite(v),pg=f.roots.map(q=>q&&Array.isArray(q.a)&&q.a.length===2&&q.a.every(fn)&&Number.isInteger(q.m)&&q.m>=1?{a:q.a.slice(),m:q.m,ap:Array.isArray(q.ap)&&q.ap.length===2&&q.ap.every(fn)?q.ap.slice():null}:null);
   /* K globale: campo f.ap; nei file 2.4 e precedenti ogni radice aveva il proprio fattore di scala e il globale è il loro prodotto */
   let good=pg.length&&pg.every(Boolean)&&pg.reduce((x,q)=>x+q.m,0)===g,A=null;if(good){if(Array.isArray(f.ap)&&f.ap.length===2&&f.ap.every(fn))A=f.ap.slice();else if(pg.every(q=>q.ap))A=pg.reduce((M,q)=>cmul(M,q.ap),[1,0]);else A=leadOf(Kr,Ki);good=!zeroA(A)}
   if(good){const pp=pg.map(q=>({a:q.a,m:q.m})),[A1,B1]=expandPages(pp,A);let d=0,sc=0;for(let k=0;k<9;k++){d=Math.max(d,Math.hypot(A1[k]-Kr[k],B1[k]-Ki[k]));sc=Math.max(sc,Math.hypot(Kr[k],Ki[k]))}good=d<=1e-6*sc;if(good){r.pages=pp;r.A=A}}
   if(!good)r.note+=' (radici del file ignorate: non coerenti con i coefficienti)'}}
 if(o.view!==undefined){const v=normView(o.view);if(!v.section)v.section={mode:'A',offset:0,angleDeg:0};if(Object.keys(v).length)r.view=v}
 if(!r.K&&!r.view)throw new ParseErr('JSON senza dati utilizzabili: nessuna f(z) né parametro di visualizzazione riconosciuto',null);return r}
function doParseCfg(t){const D=DR,ta=$('ed-txt');
 try{const r=parseCfg(t);D.txtEdit=false;let g=null;
  if(r.K){const same=r.K.every((v,k)=>v===D.K[k]&&r.KJ[k]===D.KJ[k])&&!(D.truth==='root'&&!D.cOK);if(!same){D.K=r.K;D.KJ=r.KJ;touch('coef');D.repl=true}if(r.pages){D.pages=clonePages(r.pages);D.A=r.A.slice();D.rOK=true;D.p=0}g=effDeg(r.K,r.KJ);D.t=g}
  if(r.view)D.cfgView=r.view;
  const nv=r.view?Object.keys(r.view).length:0;
  edStatus('Configurazione acquisita'+(g===null?'':g?`: grado ${g}`:': funzione costante')+(nv?`${g===null?':':','} ${nv} parametri di visualizzazione`:'')+r.note+'. Premi Conferma per applicarla.');
  $('ed-info').textContent='Grado effettivo (bozza): '+effDeg(D.K,D.KJ)+' (max 8)';return true}
 catch(e){if(!(e instanceof ParseErr))throw e;edStatus(e.message+(e.pos==null?'':` (posizione ${e.pos+1})`),true);if(e.pos!=null){ta.focus();ta.setSelectionRange(e.pos,Math.min(e.pos+1,ta.value.length))}return false}}
/* controlli comuni a Esporta JSON e Condividi: acquisisce il testo in bozza, porta in forma normale, rifiuta la funzione nulla */
function draftCfg(what){const D=DR;if(D.mode==='text'&&D.txtEdit&&!doParse())return null;
 if(D.truth==='root'&&!D.cOK){if(zeroA(D.A)){edStatus(what+' non disponibile: il coefficiente K deve essere diverso da zero.',true);return null}[D.K,D.KJ]=expandPages(D.pages,D.A);D.cOK=true}
 if(isZeroF(D.K,D.KJ)){edStatus(what+' non disponibile: la funzione è nulla.',true);return null}
 return D}
async function exportCfg(){const D=draftCfg('Esporta');if(!D)return;
 const f={formula:polyText(D.K,D.KJ),coeffs:D.K.map((v,k)=>[v,D.KJ[k]])};if(D.rOK&&D.pages.length&&effDeg(D.K,D.KJ)>=1){f.ap=D.A.slice();f.roots=D.pages.map(q=>({a:q.a,m:q.m}))};
 const txt=JS_({app:'polinomi-fz',version:APPV,f,view:Object.assign(viewState(),D.cfgView||{})});
 try{await navigator.clipboard.writeText(txt);edStatus(`JSON copiato negli appunti (${txt.length} caratteri): incollalo in Testo per ripristinare f(z) e vista.`)}
 catch(e){const ta=$('ed-txt');ta.value=txt;D.text=txt;D.txtEdit=false;ta.focus();ta.select();edStatus('Appunti non disponibili: il JSON è nella casella e selezionato, copialo con Ctrl+C.')}}
$('ed-exp').onclick=exportCfg;
/* ---- Link condiviso: #v=<Base64url del JSON compatto>. Stesso schema del JSON (app, version, f.coeffs, view), senza formula né radici; i parametri di vista hanno 5 cifre significative. Nessuna compressione: ~700-1300 caratteri. ---- */
const b64u=s=>{let b='';new TextEncoder().encode(s).forEach(c=>b+=String.fromCharCode(c));return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64u=t=>{t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new TextDecoder('utf-8',{fatal:true}).decode(u)};
const sig=x=>typeof x==='number'?Number(x.toPrecision(5)):Array.isArray(x)?x.map(sig):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,sig(v)])):x;
const SHARE_BASE='https://catsw.github.io/polinomi-fz/Esploratore_di_Polinomi.html';
async function shareView(){const D=draftCfg('Condividi');if(!D)return;
 const o={app:'polinomi-fz',version:APPV,f:{coeffs:D.K.map((v,k)=>[v,D.KJ[k]])},view:sig(Object.assign(viewState(),D.cfgView||{}))};
 const url=(location.protocol==='file:'?SHARE_BASE:location.href.split('#')[0])+'#v='+b64u(JSON.stringify(o));
 if(await copyTxt(url))edStatus(`Link copiato negli appunti (${url.length} caratteri).`);
 else{const ta=$('ed-txt');ta.value=url;D.text=url;D.txtEdit=false;ta.focus();ta.select();edStatus('Appunti non disponibili: il link è nella casella e selezionato, copialo con Ctrl+C.')}}
/* 2.9: copia negli appunti con ripiego execCommand (serve in contesti non sicuri, dove navigator.clipboard manca) */
async function copyTxt(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
 try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0;pointer-events:none';document.body.appendChild(a);a.focus({preventScroll:true});a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return !!ok}catch(e){return false}}
async function shareTop(){if(DR)return shareView();const o={app:'polinomi-fz',version:APPV,f:{coeffs:K.map((v,k)=>[v,KJ[k]])},view:sig(viewState())},url=(location.protocol==='file:'?SHARE_BASE:location.href.split('#')[0])+'#v='+b64u(JSON.stringify(o)),m=$('lkmsg');let t;
 if(await copyTxt(url))t=`Link copiato negli appunti (${url.length} caratteri).`;else t='Appunti non disponibili, copia il link: '+url;m.textContent=t;m.className='ed-msg';m.hidden=false;m.onclick=()=>{m.hidden=true}}
$('shr').onclick=shareTop;
/* apertura da link: applica f(z) e vista senza passare dalla bozza (come una conferma, senza Undo) */
function loadHash(){const m=/^#v=([A-Za-z0-9_-]+)$/.exec(location.hash);if(!m)return;const msg=$('lkmsg');
 const show=(t,err)=>{msg.textContent=t;msg.className='ed-msg'+(err?' err':'');msg.hidden=false};msg.onclick=()=>{msg.hidden=true};
 try{const r=parseCfg(unb64u(m[1]));if(r.K&&isZeroF(r.K,r.KJ))throw new ParseErr('la funzione è nulla',null);
  if(r.K){K=r.K.slice();KJ=r.KJ.slice();FV++;SEED=null;SEEDP=null;SEEDA=null;syncHf();fzText();analyze();secReset()}
  if(r.view)applyView(r.view,!!r.K);else if(r.K)autoView();
  if(r.note)show('Link caricato'+r.note+'.')}
 catch(e){show('Link non valido: '+(e instanceof ParseErr?e.message:'dati non decodificabili ('+e.message+')')+'. Mostrata la vista predefinita.',true)}}
const newDraft=()=>({mode:'coef',tf:'n',A:FA.slice(),K:K.slice(),KJ:KJ.slice(),pages:clonePages(getFact()),t:effDeg(K,KJ),p:0,truth:'coef',cOK:true,rOK:true,solved:null,dirty:false,repl:false,cfgView:null,text:'',txtEdit:false});
function openEd(){delClose();moveCancel();DR=newDraft();closeArm=0;pickMode=false;$('pickbar').hidden=true;$('coeffs-panel').classList.add('open');edRender();histUI()}
function closeEd(){DR=null;$('coeffs-panel').classList.remove('open');histUI()}
$('ed-mode').onchange=e=>{const D=DR,w=e.target.value,rv=()=>{e.target.value=D.mode};if(w===D.mode)return;
 if(D.mode==='text'&&D.txtEdit&&!doParse()){rv();return}
 if(w==='root'){if(D.truth==='coef'&&effDeg(D.K,D.KJ)<1){rv();edStatus('Forma a radici non disponibile per una funzione costante o nulla: non ha radici da elencare.',true);return}
  if(!D.rOK){const raw=rtsC(coList(D.K,D.KJ));D.solved=raw;D.pages=groupRoots(raw,D.K,D.KJ);D.A=leadOf(D.K,D.KJ);D.rOK=true;D.p=0}}
 else if(!D.cOK){if(zeroA(D.A)){rv();edStatus('Forma normale non disponibile: il coefficiente K deve essere diverso da zero.',true);return}
  [D.K,D.KJ]=expandPages(D.pages,D.A);D.cOK=true}
 D.mode=w;if(w==='text'){D.text=txtOf(D);D.txtEdit=false}edRender()};
/* 2.5: scheda TXT, radio forma normale (predefinita) / fattorizzata completa */
document.querySelectorAll('input[name="ed-tf"]').forEach(r=>r.onchange=()=>{const D=DR;if(!D||!r.checked)return;const back=()=>document.querySelectorAll('input[name="ed-tf"]').forEach(x=>x.checked=x.value===D.tf);
 if(D.txtEdit&&!doParse()){back();return}D.tf=r.value;D.text=txtOf(D);D.txtEdit=false;edRender()});
document.querySelectorAll('#ed-seg button').forEach(b=>b.onclick=()=>{const m=$('ed-mode');m.value=b.dataset.m;m.onchange({target:m});if(DR)edRender()});
$('ed-sel').onchange=e=>{const D=DR;if(D.mode==='root')D.p=+e.target.value;else D.t=+e.target.value;edRender()};
const go=d=>{const D=DR;if(D.mode==='root')D.p=Math.max(0,Math.min(D.pages.length-1,D.p+d));else D.t=Math.max(0,Math.min(8,D.t-d));edRender()};
$('ed-prev').onclick=()=>go(-1);$('ed-next').onclick=()=>go(1);
$('ed-zero').onclick=()=>{const D=DR;D.K[D.t]=0;D.KJ[D.t]=0;touch('coef');edRender()};
$('ed-m').onchange=e=>{DR.pages[DR.p].m=+e.target.value;rUp()};
$('ed-del').onclick=()=>{const D=DR,q=D.pages[D.p];if(q.m>1)q.m--;else if(D.pages.length>1){D.pages.splice(D.p,1);D.p=Math.min(D.p,D.pages.length-1)}else return;touch('root');edRender()};
const FR=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0]];
$('ed-add').onclick=()=>{const D=DR;if(degR(D)>=8)return;const c=FR.find(c=>!D.pages.some(q=>q.a[0]===c[0]&&q.a[1]===c[1]))||[0,0];D.pages.push({a:c.slice(),m:1});D.p=D.pages.length-1;touch('root');edRender()};
/* aggiunge la radice z: se esiste già una pagina con la stessa radice ne aumenta la molteplicità; rispetta il grado residuo */
function addAt(z){const D=DR;if(degR(D)>=8)return'Grado massimo (8) raggiunto: nessuna radice aggiunta.';const j=D.pages.findIndex(q=>q.a[0]===z[0]&&q.a[1]===z[1]);let n='';
 if(j>=0){D.pages[j].m++;D.p=j;n=`Radice già presente: molteplicità portata a ${D.pages[j].m}.`}else{D.pages.push({a:z.slice(),m:1});D.p=D.pages.length-1}touch('root');return n}
$('ed-conj').onclick=()=>{const a=DR.pages[DR.p].a;edRender(addAt([a[0],-a[1]]))};
$('ed-opp').onclick=()=>{const a=DR.pages[DR.p].a;edRender(addAt([-a[0],-a[1]]))};
PRE.forEach((x,j)=>{const b=document.createElement('button');b.textContent=x[0];b.title=TIP[j];b.onclick=()=>{const D=DR,[,v,R2,L2,rt]=x;D.K=Array(9).fill(0);D.KJ=Array(9).fill(0);v.forEach((c,i)=>D.K[4-i]=c);
 D.pages=rt.map(([a,m])=>({a:a.slice(),m}));D.A=[1,0];D.solved=flatten(D.pages);D.truth='coef';D.cOK=D.rOK=true;D.dirty=true;D.repl=true;D.cfgView=null;D.t=effDeg(D.K,D.KJ);D.p=0;closeArm=0;D.txtEdit=false;D.text=txtOf(D);edRender()};$('ed-ex').appendChild(b)});
/* conferma: applica la bozza e aggiorna stato, cache e tutte le viste */
function applyDraft(){const D=DR;if(!D)return;if(D.mode==='text'&&D.txtEdit&&!doParse())return;if(issue())return;if(!D.dirty&&!D.cfgView){closeEd();drawSurf();return}
 const cv=D.cfgView,fchg=D.dirty,pre=snapState();let ao=false;
 if(fchg){let pg;if(D.truth==='root'){if(!D.cOK){[D.K,D.KJ]=expandPages(D.pages,D.A);D.cOK=true}pg=D.pages}else pg=D.rOK?D.pages:null;
  K=D.K.slice();KJ=D.KJ.slice();FV++;SEED=null;SEEDP=pg&&clonePages(pg);SEEDA=pg?D.A.slice():null;
  /* 2.5: cambia solo K (K = λ·K precedente): la vista resta ferma, niente auto-range né auto-scala */
  ao=!cv&&scalarMult(pre.K,pre.KJ,K,KJ);if(ao){RYH=RYL?Object.assign({},RYL):null;AHOLD=true}}
 closeEd();if(fchg){syncHf();fzText();analyze();if(D.repl&&!ao)secReset()}
 if(cv)applyView(cv,fchg);else if(ao)applyHold();else if(fchg)autoView();else drawSurf();histPush(pre,cv)}
/* 2.5: ricostruisce mesh e grafici con la nuova f(z) senza toccare finestra, centro, zoom, quota, offset; la scala verticale (mmax) e quella del grafico di sezione restano quelle di prima, così la variazione di pendenza è visibile. Alla prossima ricostruzione per altri motivi (R, dominio, centro…) la scala torna a seguire i dati. */
function applyHold(){try{HOLDV=true;try{build()}finally{HOLDV=false}full()}finally{AHOLD=false}}
$('ed-ok').onclick=applyDraft;
/* ---- Undo/Redo a 1 livello: l’ultima conferma di f(z). Si salvano f (coefficienti e radici) e solo i parametri di vista che la conferma ha cambiato (R, quota, offset, ...), non la fotocamera.
   HU = stato che Undo ripristina; HR = stato che Redo ripristina. Ogni passo salva lo stato corrente nell’altro slot: Undo/Redo si possono alternare per confrontare prima e dopo.
   Una nuova conferma sostituisce HU e azzera HR; trascinare una radice sul piano azzera HR. ---- */
let HU=null,HR=null;
const snapState=()=>({K:K.slice(),KJ:KJ.slice(),A:FA.slice(),pages:FACT?clonePages(FACT):null,view:JSON.parse(JSON.stringify(viewState()))});
const sameF=(a,b)=>a.K.every((v,k)=>v===b.K[k]&&a.KJ[k]===b.KJ[k])&&JSON.stringify(a.pages)===JSON.stringify(b.pages);
function histUI(){const bu=$('fz-undo'),br=$('fz-redo'),off=!!DR||pickMode||delMode||moveMode;bu.hidden=!HU;br.hidden=!HR;bu.disabled=br.disabled=off}
function histPush(pre,cv){const post=snapState(),keys=Object.keys(post.view).filter(k=>JSON.stringify(post.view[k])!==JSON.stringify(pre.view[k])&&(k!=='camera'||(cv&&cv.camera)));
 if(sameF(pre,post)&&!keys.length)return;pre.keys=keys;HU=pre;HR=null;histUI()}
function histRestore(st){const cur=snapState(),fch=!sameF(cur,st),o=normView(Object.fromEntries(st.keys.map(k=>[k,st.view[k]]))),ao=fch&&scalarMult(cur.K,cur.KJ,st.K,st.KJ);
 if(fch){if(ao){RYH=RYL?Object.assign({},RYL):null;AHOLD=true}K=st.K.slice();KJ=st.KJ.slice();FV++;SEED=null;SEEDP=st.pages&&clonePages(st.pages);SEEDA=st.pages&&st.A?st.A.slice():null;syncHf();fzText();analyze()}
 /* 2.5: per le modifiche del solo K la vista non salta e non torna a un'inquadratura precedente */
 if(ao){try{HOLDV=true;build()}finally{HOLDV=false;AHOLD=false}}
 applyView(o,fch&&!ao);cur.keys=st.keys;return cur}
function histStep(dir){if(DR||pickMode||delMode||moveMode||RD.on)return false;const st=dir<0?HU:HR;if(!st)return false;const cur=histRestore(st);if(dir<0){HU=null;HR=cur}else{HR=null;HU=cur}histUI();return true}
$('fz-undo').onclick=()=>histStep(-1);$('fz-redo').onclick=()=>histStep(1);
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),dir=k==='z'?(e.shiftKey?1:-1):k==='y'&&!e.shiftKey?1:0;if(!dir)return;
 const t=e.target,tg=t&&t.tagName;if(tg==='TEXTAREA'||tg==='SELECT'||(t&&t.isContentEditable)||(tg==='INPUT'&&!['range','checkbox','radio','button'].includes(t.type)))return;
 if(histStep(dir))e.preventDefault()});
/* scelta di una radice sul piano di Gauss (2.2): tocco/clic = posizione candidata (croce rossa con cerchio tratteggiato), trascinabile; «Conferma» aggiunge, «Annulla» esce.
   Dal piano (nessuna bozza aperta) tutto resta nella vista del piano: la radice si aggiunge con addAt() su una bozza temporanea e si applica con applyDraft(), senza mai aprire il pannello f(z).
   Dal pulsante dell'editor (bozza già aperta) il pannello, nascosto durante la scelta, torna com'era. */
const PKS={own:false,cand:null,drag:null,tap:null,pend:null,timer:0,
 snap:z=>z.map(v=>{v=Math.round(v*100)/100;return v===0?0:v}),
 scr(){const r=pc.getBoundingClientRect(),k=pxu(r),c=PKS.cand;return[r.left+r.width/2+(c[0]-vcx)*k,r.top+r.height/2-(c[1]-vcy)*k]},
 hit(e,rad){if(!PKS.cand)return false;const q=PKS.scr();return Math.hypot(e.clientX-q[0],e.clientY-q[1])<=rad},
 set(z){PKS.cand=PKS.snap(z);pkUI();drawPlan()},
 grab(e){const z=hz(e),c=PKS.cand;PKS.drag={id:e.pointerId,off:[c[0]-z[0],c[1]-z[1]]};pc.style.cursor='grabbing'},
 move(e){const z=hz(e);PKS.set([z[0]+PKS.drag.off[0],z[1]+PKS.drag.off[1]])},
 end(){PKS.drag=null;pc.style.cursor=''},
 far:(t,e)=>Math.hypot(e.clientX-t.x,e.clientY-t.y)>10,
 mouseDown(e){if(!pickMode||e.button!==0||e.shiftKey)return false;if(PKS.hit(e,18)){PKS.tap=null;PKS.grab(e);return true}PKS.tap={id:e.pointerId,x:e.clientX,y:e.clientY};return true},
 mouseMove(e){if(!pickMode)return false;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.move(e);return true}
  const t=PKS.tap;if(t&&t.id===e.pointerId&&PKS.far(t,e))PKS.tap=null;if(e.pointerType!=='touch')pc.style.cursor=PKS.hit(e,18)?'grab':'';return false},
 mouseUp(e){if(!pickMode)return false;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.end();return true}
  const t=PKS.tap;if(!t||t.id!==e.pointerId)return false;PKS.tap=null;if(e.type==='pointerup'&&!PKS.far(t,e))PKS.set(hz(e));return true},
 tDown(e){if(!pickMode)return;if(TP.size>1){PKS.tap=null;PKS.pend=null;clearTimeout(PKS.timer);if(PKS.drag)PKS.end();return}
  PKS.tap={id:e.pointerId,x:e.clientX,y:e.clientY};if(!PKS.hit(e,28))return;PKS.pend={id:e.pointerId};clearTimeout(PKS.timer);
  PKS.timer=setTimeout(()=>{const p=TP.get(e.pointerId);if(PKS.pend&&p&&!p.moved&&TP.size===1){PKS.pend=null;PKS.tap=null;if(navigator.vibrate)navigator.vibrate(12);PKS.grab({clientX:p.x,clientY:p.y,pointerId:e.pointerId})}},LPMS)},
 tMove(e){if(!pickMode)return false;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.move(e);return true}const t=PKS.tap;if(t&&t.id===e.pointerId&&PKS.far(t,e))PKS.tap=null;return false},
 tUp(e){if(!pickMode)return;clearTimeout(PKS.timer);PKS.pend=null;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.end();return}
  const t=PKS.tap;PKS.tap=null;if(t&&t.id===e.pointerId&&e.type==='pointerup'&&TP.size===1&&!PKS.hit(e,28))PKS.set(hz(e))}};
function pkUI(){const c=PKS.cand;$('pickmsg').textContent=c?'z = '+cplx(c[0],c[1]):'Tocca o clicca sul piano per scegliere la radice';$('pickok').hidden=!c}
function startPick(own){const w=$('w3');PKS.own=!!own;PKS.cand=null;PKS.drag=PKS.tap=PKS.pend=null;clearTimeout(PKS.timer);pickMode=true;
 $('coeffs-panel').classList.remove('open');pkUI();$('pickbar').hidden=false;if(SPLIT||document.fullscreenElement===w||w.classList.contains('is-fullscreen'))toggleFS(w);
 $('plan').scrollIntoView({block:'center',behavior:'smooth'});drawPlan();if(!own)drawSurf()}
/* esce dalla scelta senza toccare f(z); se partiva dall'editor ne ripristina il pannello, altrimenti non apre nulla */
function pkClose(){pickMode=false;PKS.cand=null;PKS.drag=PKS.tap=PKS.pend=null;clearTimeout(PKS.timer);$('pickbar').hidden=true;pc.style.cursor='';drawPlan()}
function pkBack(note,force){$('coeffs-panel').classList.add('open');$('w3').scrollIntoView({block:'nearest',behavior:'smooth'});edRender(note,force);drawSurf()}
function pkCancel(){if(!pickMode)return;const own=PKS.own;pkClose();if(!own&&DR)pkBack()}
function pkOk(){const c=PKS.cand;if(!pickMode||!c)return;const own=PKS.own,z=c.slice();pkClose();
 if(own){DR=newDraft();addAt(z);applyDraft();return}
 const D=DR;if(!D)return;if(D.mode!=='root'){const m=$('ed-mode');m.value='root';m.onchange({target:m})}
 if(D.mode!=='root'){pkBack('Forma a radici non disponibile: radice non aggiunta.',true);return}
 pkBack(addAt(z))}
$('ed-pick').onclick=()=>{const D=DR;if(!D||D.mode!=='root'||degR(D)>=8)return;startPick(false)};$('pickok').onclick=pkOk;$('pickx').onclick=pkCancel;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pickMode){pkCancel();return}
 if(!DR||!$('coeffs-panel').classList.contains('open')||DR.mode!=='root'||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const t=e.target,tg=t&&t.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA'||(t&&t.isContentEditable))return;e.preventDefault();go(e.key==='ArrowRight'?1:-1)});

/* ---- Offset verticale del grafico 3D: slider manuale; il valore iniziale centra verticalmente ciò che è disegnato (calcolato una volta, senza seguire la rotazione) ---- */
function setOff(v){yoff=Math.max(-.5,Math.min(.5,v));$('p-off').value=yoff;$('p-offv').textContent=yoff.toFixed(2);drawSurf()}
function calibOff(){if(typeof HT==='undefined'||!HT||!HT.length)return 0;setCam();let c=1e9,e=-1e9,top=0,zl=0;
 const add=(X,Y,Z)=>{const y1=X*syw+Y*cyw,z=Z-.5,v=z*cpt+y1*spt,d=y1*cpt-z*spt,ww=-v*9/(9+d);if(ww<c)c=ww;if(ww>e)e=ww};
 for(let k=0;k<HT.length;k++){if(HT[k]>top)top=HT[k];add(XN[k],YN[k],HT[k])}
 for(const p of BD)add(p[0],p[1],0);
 if(showR&&Math.abs(cy3)<=R)for(let k=0;k<=40;k++){const x=-1+k/20,f=F(cx3+x*R,0)[0],h=f<0?-hm(-f):hm(f);if(h<zl)zl=h;add(x,-cy3/R,h)}
 add(-1.18,0,zl);add(-1.18,0,top+.14);
 return Math.round(Math.max(-.5,Math.min(.5,.04+(c+e)/2*SS/CH))*100)/100}
$('p-off').oninput=e=>{yoff=+e.target.value;$('p-offv').textContent=yoff.toFixed(2);drawSurf()};
$('p-off').ondblclick=()=>setOff(calibOff());

/* ---- «Attiva la spunta» nel box Punto scelto: attiva i bacini di Newton ---- */
const nwOn=()=>{const b=$('bn');if(b.checked)return;b.checked=true;b.dispatchEvent(new Event('change',{bubbles:true}));syncPl()};
const nwOff=()=>{const b=$('bn');if(!b.checked)return;b.checked=false;b.dispatchEvent(new Event('change',{bubbles:true}));syncPl()};
$('probe').addEventListener('click',e=>{if(e.target.closest('#nwon'))nwOn();else if(e.target.closest('#phon'))nwOff()});
$('probe').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&(e.target.id==='nwon'||e.target.id==='phon')){e.preventDefault();e.target.id==='nwon'?nwOn():nwOff()}});

/* ===== Sposta radice (piano di Gauss): trascinamento diretto di una radice con anteprima adattiva ===== */
/* Parametri sperimentali dell'anteprima: servono misure su PC e cellulare per tararli. */
const RDQ={iter:10,scale0:.5,minScale:.25,maxScale:.75,slow:26,fast:19,minInt3:90,maxInt3:900};
let moveMode=false,moveSnap=null,moveDirty=false;
const RD={on:false,p:-1,id:null,off:[0,0],tgt:[0,0],raf:0,pend:null,timer:0,lvSaved:2,t3:0,int3:RDQ.minInt3,lastTs:0,frames:0,sumDt:0,n3:0,sum3:0};
const setGLScale=sc=>{const k=Math.max(sc,96/Math.min(pc.width,pc.height)),w=Math.round(pc.width*k),h=Math.round(pc.height*k);if(glc.width!==w||glc.height!==h){glc.width=w;glc.height=h;if(gl)glDraw()}};
function rootScreen(k){const r=pc.getBoundingClientRect(),z=RT[k],q=pxu(r);return[r.left+r.width/2+(z[0]-vcx)*q,r.top+r.height/2-(z[1]-vcy)*q]}
function rootAt(e,rad){let b=-1,bd=rad;for(let k=0;k<RT.length;k++){const s=rootScreen(k),d=Math.hypot(e.clientX-s[0],e.clientY-s[1]);if(d<=bd){bd=d;b=k}}return b}
const pageOf=k=>{let s=0;for(let i=0;i<FACT.length;i++){s+=FACT[i].m;if(k<s)return i}return -1};
function rootsOutside3D(){for(const r of RT){const dx=r[0]-cx3,dy=r[1]-cy3;if(half&&dy<-1e-12)return true;if(polar){if(Math.hypot(dx,dy)>R+1e-9)return true}else if(Math.abs(dx)>R+1e-9||Math.abs(dy)>R+1e-9)return true}return false}
function restoreMoveSnap(st){if(!st)return;K=st.K.slice();KJ=st.KJ.slice();FA=st.A.slice();FACT=st.pages?clonePages(st.pages):null;FV++;SEED=null;SEEDP=FACT?clonePages(FACT):null;SEEDA=FA.slice();syncHf();fzText();analyze();full()}
function exitMove(){if(RD.on)endDrag();RD.pend=null;clearTimeout(RD.timer);pc.style.cursor='';moveMode=false;moveSnap=null;moveDirty=false;$('movebar').hidden=true;$('moveok').hidden=true;histUI();drawPlan()}
function setMove(on){if(on){if(!RT.length)return;delClose();if(RD.on)endDrag();moveSnap=snapState();moveDirty=false;moveMode=true;$('movebar').hidden=false;$('moveok').hidden=true;$('movex').hidden=false;pc.style.cursor='';histUI();drawPlan();return}
 if(!moveMode)return;exitMove()}
function moveCancel(){if(!moveMode)return;if(RD.on)endDrag();const snap=moveSnap;exitMove();if(snap)restoreMoveSnap(snap)}
function moveConfirm(){if(!moveMode)return;if(RD.on)endDrag();const pre=moveSnap;const needAR=rootsOutside3D();exitMove();if(needAR)autoView();if(pre)histPush(pre,needAR?{camera:false}:null)}
function startDrag(e,k){const p=pageOf(k);if(p<0)return false;const z=hz(e),a=FACT[p].a;
 Object.assign(RD,{on:true,p,id:e.pointerId,off:[a[0]-z[0],a[1]-z[1]],tgt:a.slice(),lvSaved:lv,t3:0,int3:RDQ.minInt3,lastTs:0,frames:0,sumDt:0,n3:0,sum3:0,scale0:RDQ.scale0});
 DQ.on=true;DQ.scale=RDQ.scale0;DQ.ms=0;DQ.ema=0;DQ.n=0;setGLScale(DQ.scale);pc.style.cursor='grabbing';schedule();return true}
const schedule=()=>{if(!RD.raf)RD.raf=requestAnimationFrame(dragFrame)};
/* aggiorna la radice trascinata e, di conseguenza, coefficienti e analisi: i coefficienti si ottengono per espansione del prodotto (nessun solver per le radici) */
function applyTarget(){const a=FACT[RD.p].a;if(a[0]!==RD.tgt[0]||a[1]!==RD.tgt[1]){moveDirty=true;const ok=$('moveok');if(ok)ok.hidden=false}a[0]=RD.tgt[0];a[1]=RD.tgt[1];const[Kr,Ki]=expandPages(FACT,FA);K=Kr;KJ=Ki;FV++;SEED=null;SEEDP=clonePages(FACT);SEEDA=FA.slice();syncHf();analyze();fzText()}
function dragFrame(ts){RD.raf=0;if(!RD.on)return;const t0=performance.now(),hf=half;applyTarget();calc();texts();renderPlan();drawReal();
 let did3=false;if(half!==hf||t0-RD.t3>=RD.int3){const b0=performance.now();build();drawSurf();const c=performance.now()-b0;RD.int3=Math.min(RDQ.maxInt3,Math.max(RDQ.minInt3,c*4));RD.t3=performance.now();RD.n3++;RD.sum3+=c;did3=true}
 const dt=RD.lastTs?ts-RD.lastTs:0;RD.lastTs=ts;
 if(!did3&&dt>0&&dt<150){RD.frames++;RD.sumDt+=dt;DQ.ema=DQ.ema?DQ.ema*.8+dt*.2:dt;DQ.ms=DQ.ema;
  if(++DQ.n>=6){if(DQ.ema>RDQ.slow&&DQ.scale>RDQ.minScale){DQ.scale=Math.max(RDQ.minScale,DQ.scale*.8);setGLScale(DQ.scale);DQ.n=0}else if(DQ.ema<RDQ.fast&&DQ.scale<RDQ.maxScale){DQ.scale=Math.min(RDQ.maxScale,DQ.scale*1.15);setGLScale(DQ.scale);DQ.n=0}}}}
/* al rilascio: ripristina risoluzione e iterazioni dell'utente e produce il rendering finale completo */
function endDrag(){if(!RD.on)return;RD.on=false;cancelAnimationFrame(RD.raf);RD.raf=0;applyTarget();const sc=DQ.scale,ema=DQ.ema;DQ.on=false;glc.width=glc.height=pc.width;pc.style.cursor='';
 {const q0=pc.parentNode.getBoundingClientRect();if(Math.round(q0.width*dpr)!==pc.width||Math.round(q0.height*dpr)!==pc.height)size()}
 rebuild();if(lv!==RD.lvSaved){setLv(Math.min(RD.lvSaved,+$('lv').max));full()}syncPl();
 window.__lastDrag={frames:RD.frames,avgFrameMs:RD.frames?+(RD.sumDt/RD.frames).toFixed(1):null,finalScale:+sc.toFixed(2),previewIter:RDQ.iter,userIter:IT,builds3D:RD.n3,avgBuild3DMs:RD.n3?+(RD.sum3/RD.n3).toFixed(1):null};console.info('Sposta radice',window.__lastDrag)}
Object.assign(RD,{
 mouseDown(e){if(!moveMode||e.button!==0||e.shiftKey)return false;const k=rootAt(e,18);return k>=0&&startDrag(e,k)},
 mouseMove(e){if(RD.on&&RD.id===e.pointerId){const z=hz(e);RD.tgt=[z[0]+RD.off[0],z[1]+RD.off[1]];schedule();return true}if(moveMode&&e.pointerType!=='touch')pc.style.cursor=rootAt(e,18)>=0?'grab':'';return false},
 mouseUp(e){if(RD.on&&RD.id===e.pointerId){endDrag();return true}return false},
 tDown(e){if(!moveMode)return;if(TP.size>1){RD.pend=null;clearTimeout(RD.timer);if(RD.on)endDrag();return}
  const k=rootAt(e,28);if(k<0)return;clearTimeout(tLP);RD.pend={id:e.pointerId};clearTimeout(RD.timer);
  RD.timer=setTimeout(()=>{const p=TP.get(e.pointerId);if(RD.pend&&p&&!p.moved&&TP.size===1){RD.pend=null;if(navigator.vibrate)navigator.vibrate(12);startDrag({clientX:p.x,clientY:p.y,pointerId:e.pointerId},k)}},LPMS)},
 tMove(e){if(RD.on&&RD.id===e.pointerId){const z=hz(e);RD.tgt=[z[0]+RD.off[0],z[1]+RD.off[1]];schedule();return true}return false},
 tUp(e){if(RD.pend&&RD.pend.id===e.pointerId){RD.pend=null;clearTimeout(RD.timer)}if(RD.on&&RD.id===e.pointerId)endDrag()}});
{const d=tpDown,m=tpMove,u=tpUp;tpDown=function(e){d(e);RD.tDown(e);PKS.tDown(e);DEL.tDown(e)};tpMove=function(e){DEL.tMove(e);if(RD.tMove(e)||PKS.tMove(e))return;m(e)};tpUp=function(e){RD.tUp(e);PKS.tUp(e);DEL.tUp(e);u(e)}}
{const dp=drawPlan;drawPlan=function(){dp();if(!moveMode)return;const w=pc.width,h=pc.height,u=dpr,X=x=>((x-vcx)/vs+1)/2*w,Y=y=>(1-(y-vcy)/vs)/2*h,done=[];
 RT.forEach((r,k)=>{if(done.some(q=>q[0]===r[0]&&q[1]===r[1]))return;done.push(r);const x=X(r[0]),y=Y(r[1]);if(x<-30||y<-30||x>w+30||y>h+30)return;const act=RD.on&&pageOf(k)===RD.p;
  pg.save();pg.setLineDash(act?[]:[4*u,3*u]);pg.lineWidth=(act?2.5:1.5)*u;pg.strokeStyle=act?'#ffd400':'#fff';pg.beginPath();pg.arc(x,y,(act?17:14)*u,0,TAU);pg.stroke();pg.restore()})}}
{const dp=drawPlan;drawPlan=function(){dp();if(!pickMode||!PKS.cand)return;const w=pc.width,h=pc.height,u=dpr,pp=Math.min(w,h)/(2*vs),x=w/2+(PKS.cand[0]-vcx)*pp,y=h/2-(PKS.cand[1]-vcy)*pp,L=10*u,W=2.5*u;
 pg.save();pg.setLineDash([4*u,3*u]);pg.lineWidth=1.5*u;pg.strokeStyle='#fff';pg.beginPath();pg.arc(x,y,14*u,0,TAU);pg.stroke();pg.setLineDash([]);pg.lineCap='butt';
 pg.strokeStyle='#000';pg.lineWidth=W+2*u;pg.beginPath();pg.moveTo(x-L-u,y);pg.lineTo(x+L+u,y);pg.moveTo(x,y-L-u);pg.lineTo(x,y+L+u);pg.stroke();
 pg.strokeStyle='#ff1f1f';pg.lineWidth=W;pg.beginPath();pg.moveTo(x-L,y);pg.lineTo(x+L,y);pg.moveTo(x,y-L);pg.lineTo(x,y+L);pg.stroke();pg.restore()}}
/* «Radice dal piano» (2.2): vincoli invariati (grado totale < 8, nessuna scelta già in corso). Tutta l'operazione resta sul piano di Gauss: se non c'è una bozza di f(z) aperta non si apre né si crea alcun pannello. */
const pickState=()=>{if(pickMode)return'Scelta della radice già in corso';let S;if(DR)S=DR.mode==='root'||DR.truth==='root'?degR(DR):effDeg(DR.K,DR.KJ);else S=effDeg(K,KJ);
 if(S>=8)return'Grado massimo (8) raggiunto: non si possono aggiungere radici';if(S<1&&!(DR&&DR.mode==='root'))return'Funzione costante: non ha radici da elencare';return''};
{const sp=syncPl;syncPl=function(){sp();$('pl-mv').disabled=!RT.length;
 const why=pickState(),b=$('pl-pick');b.disabled=!!why;
 b.title=why||(DR&&DR.mode==='root'?'Sceglie la nuova radice cliccando sul piano di Gauss':'Apre l’editor f(z) in «Forma a radici» e sceglie la nuova radice cliccando sul piano di Gauss')}}
$('pl-pick').onclick=()=>{if(pickState())return;delClose();moveCancel();$('plan-panel').classList.remove('open');startPick(!DR)};
$('pl-mv').onclick=()=>{delClose();$('plan-panel').classList.remove('open');setMove(true)};
$('movex').onclick=()=>moveCancel();$('moveok').onclick=()=>moveConfirm();
/* ===== 2.4: Modalità cancellazione radice (piano di Gauss) =====
   Si seleziona una radice (tocco/clic), compare una X blu con contorno nero, «Conferma» cancella. Una radice di molteplicità m>1 perde un'unità (come il cestino dell'editor); il coefficiente direttivo si conserva.
   Non si cancella l'ultima radice: il piano non resta vuoto. Il percorso di applicazione è quello di «Radice dal piano» (bozza temporanea + applyDraft): undo/redo e aggiornamento di tutte le viste invariati. */
const DEL={sel:null,tap:null,
 select(k){if(k<0)return;const z=RT[k];DEL.sel={k,p:pageOf(k),z:z.slice()};delUI();drawPlan()},
 mouseDown(e){if(!delMode||e.button!==0||e.shiftKey)return false;DEL.select(rootAt(e,20));return true},
 mouseMove(e){if(delMode&&e.pointerType!=='touch')pc.style.cursor=rootAt(e,20)>=0?'pointer':'';return false},
 tDown(e){if(!delMode)return;DEL.tap=TP.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;clearTimeout(tLP)},
 tMove(e){const t=DEL.tap;if(delMode&&t&&t.id===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>10)DEL.tap=null},
 tUp(e){if(!delMode)return;const t=DEL.tap;DEL.tap=null;if(t&&t.id===e.pointerId&&e.type==='pointerup'&&TP.size===1)DEL.select(rootAt(e,28))}};
const delWhy=()=>DR?'Chiudi prima l’editor f(z): ha una bozza aperta':RT.length<2?'Resta una sola radice: non si può cancellare. Puoi spostarla, oppure aggiungerne una nuova e poi cancellare quella che non serve più':pickMode?'Scelta di una radice in corso':'';
function delUI(){const s=DEL.sel;$('delmsg').textContent=s?'Confermi la cancellazione della radice in '+cplx(s.z[0],s.z[1])+'?':'Seleziona una radice da cancellare';$('delok').disabled=!s}
function delStart(){if(delWhy())return;moveCancel();DEL.sel=null;DEL.tap=null;delMode=true;delUI();$('delbar').hidden=false;$('plan-panel').classList.remove('open');$('plan').scrollIntoView({block:'center',behavior:'smooth'});histUI();drawPlan()}
function delClose(){const was=delMode;delMode=false;DEL.sel=null;DEL.tap=null;$('delbar').hidden=true;if(was){pc.style.cursor='';histUI();drawPlan()}}
function delOk(){const s=DEL.sel;if(!delMode||!s)return;const F=getFact(),q0=F&&F[s.p];
 if(DR||RT.length<2||!q0||q0.a[0]!==s.z[0]||q0.a[1]!==s.z[1]){delClose();return}
 delClose();DR=newDraft();const D=DR,p=s.p,q=D.pages[p];
 if(q.m>1)q.m--;else D.pages.splice(p,1);
 touch('root');applyDraft()}
$('pl-del').onclick=delStart;$('delok').onclick=delOk;$('delx').onclick=delClose;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&delMode)delClose()});
{const sp=syncPl;syncPl=function(){sp();const w=delWhy(),b=$('pl-del'),n=$('pl-delnote');b.disabled=!!w;b.title=w||'Seleziona sul piano una radice da cancellare';const lastOnly=!DR&&RT.length<2&&!pickMode;n.hidden=!lastOnly;n.textContent=lastOnly?'Resta una sola radice: non si può cancellare, ma si può spostare o si può aggiungerne una nuova e poi cancellare quella che non serve più.':''}}
{const dp=drawPlan;drawPlan=function(){dp();const s=DEL.sel;if(!delMode||!s)return;const w=pc.width,h=pc.height,u=dpr,pp=Math.min(w,h)/(2*vs),x=w/2+(s.z[0]-vcx)*pp,y=h/2-(s.z[1]-vcy)*pp,L=11*u,W=3*u;
 pg.save();pg.lineCap='butt';pg.strokeStyle='#000';pg.lineWidth=W+2.4*u;pg.beginPath();pg.moveTo(x-L-u,y-L-u);pg.lineTo(x+L+u,y+L+u);pg.moveTo(x+L+u,y-L-u);pg.lineTo(x-L-u,y+L+u);pg.stroke();
 pg.strokeStyle='#1f6bff';pg.lineWidth=W;pg.beginPath();pg.moveTo(x-L,y-L);pg.lineTo(x+L,y+L);pg.moveTo(x+L,y-L);pg.lineTo(x-L,y+L);pg.stroke();pg.restore()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&moveMode&&!pickMode)moveCancel()});
$('fsp').onclick=()=>toggleFS($('wp'));

/* Sincronizzazione controlli pannello 3D */
/* ---- Range pdg (R), 1.8: fondo scala 10 o 100 (clic sull'etichetta), valore al centesimo da input numerico.
   R è lo stato; slider (step 0,1), input numerico (step 0,05) e slider nascosto #r sono solo viste di R.
   Scala 100 anche per valori importati o digitati > 10; la scala ridotta non tronca mai un valore > 10 (resta estesa finché R non rientra). ---- */
let RSC=10;
const rFmt=v=>String(+v.toFixed(2));
function rScale(m){RSC=m;$('r').max=m;$('p-r').max=m;$('pl-r').max=m}
function rSync(src){$('r').value=R;$('p-r').value=R;$('pl-r').value=R;for(const n of[$('p-rn'),$('pl-rn')])if(src!=='n'||document.activeElement!==n)n.value=rFmt(R);$('rv').textContent=rFmt(R)}
function setRv(v,src){v=Math.round(Math.max(.1,Math.min(100,v))*100)/100;if(v>10&&RSC<100)rScale(100);R=v;rSync(src);resetView();rebuild()}
const rTog=()=>{if(RSC===10)rScale(100);else if(R<=10)rScale(10);rSync()};
for(const id of['p-rl','pl-rl']){$(id).onclick=e=>{e.preventDefault();rTog()};$(id).onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();rTog()}}}
{const cl=v=>Math.round(Math.max(.1,Math.min(100,v))*100)/100;for(const rn of[$('p-rn'),$('pl-rn')]){
 rn.oninput=()=>{const v=parseFloat(rn.value);if(!isFinite(v)||v<.1||v>100)return;if(cl(v)!==R)setRv(v,'n')};
 rn.onchange=()=>{const v=parseFloat(rn.value);if(!isFinite(v)){rSync();return}if(cl(v)!==R)setRv(v);else rSync()};
 rn.addEventListener('wheel',e=>{if(document.activeElement!==rn)return;e.preventDefault();setRv(R+(e.deltaY<0?.05:-.05))},{passive:false})}}
$('p-r').oninput=e=>setRv(+e.target.value,'s');
$('pl-r').oninput=e=>setRv(+e.target.value,'s');
$('r').oninput=e=>setRv(+e.target.value,'s');
$('p-lv').oninput=e=>{setLv(+e.target.value);fullLv()};
$('lv').oninput=e=>{setLv(+e.target.value);fullLv()};
$('p-h').oninput=e=>{hs=+e.target.value;$('h').value=hs;$('hv').textContent=hs.toFixed(2);$('p-hv').textContent=hs.toFixed(2);heights();drawSurf()};
$('h').oninput=e=>{hs=+e.target.value;$('p-h').value=hs;$('hv').textContent=hs.toFixed(2);$('p-hv').textContent=hs.toFixed(2);heights();drawSurf()};$('h').onchange=()=>{build();drawSurf()};$('p-h').onchange=()=>{build();drawSurf()};
$('p-dm').onchange=e=>{polar=e.target.value==='1';$('dm').value=e.target.value;build();full()};
$('dm').onchange=e=>{polar=e.target.value==='1';$('p-dm').value=e.target.value;build();full()};
$('p-hf').onchange=e=>{half=e.target.checked;$('hf').checked=half;if(half)cy3=0;cenSync();build();full()};
$('hf').onchange=e=>{half=e.target.checked;$('p-hf').checked=half;if(half)cy3=0;cenSync();build();full()};
$('p-up').onchange=e=>{upm=e.target.value;$('up').value=upm;drawSurf()};
$('up').onchange=e=>{upm=e.target.value;$('p-up').value=upm;drawSurf()};
$('p-l').onchange=e=>{lg=e.target.checked;$('l').checked=lg;build();drawSurf()};
$('l').onchange=e=>{lg=e.target.checked;$('p-l').checked=lg;build();drawSurf()};
$('p-a').onchange=e=>{auto=e.target.checked;$('a').checked=auto};
$('a').onchange=e=>{auto=e.target.checked;$('p-a').checked=auto};
$('p-an').onchange=e=>{anim=e.target.checked;$('an').checked=anim};
$('an').onchange=e=>{anim=e.target.checked;$('p-an').checked=anim};

$('fit').onclick=()=>{let m=0;for(const r of RT)m=Math.max(m,Math.hypot(r[0]-cx3,r[1]-cy3));for(const p of CX)m=Math.max(m,Math.hypot(p.x-cx3,cy3));setRv(Math.max(.5,Math.min(6,m>0?Math.ceil(m*13)/10:1.6)),'f')};
$('bn').onchange=e=>{mode=e.target.checked?'new':'dom';const nw=mode==='new';for(const i of['it','pb','d1','st','rs'])$(i).disabled=!nw;$('pp').disabled=nw;$('c').disabled=nw;rebuild()};
$('pp').onchange=e=>{pph=e.target.value;build();full()};$('pb').onchange=e=>{pbs=e.target.value;build();full()};
$('c').onchange=e=>{cont=e.target.checked;renderPlan()};
$('rc').onchange=e=>{showR=e.target.checked;$('p-rc').checked=showR;drawSurf()};
$('p-rc').onchange=e=>{showR=e.target.checked;$('rc').checked=showR;drawSurf()};
$('s1').onclick=()=>{if(CV.length){setLv(CV[ci%CV.length]);ci++;full()}};
$('st').onclick=()=>{if(path.length>1){probe=path[1];probeUpdate()}};$('rs').onclick=()=>{probe=START.slice();probeUpdate()};const vistaIntera=()=>{resetView();renderPlan();drawReal()};$('vi').onclick=vistaIntera;
const dive=(x,y,v1,ms)=>{tw={t0:-1,ms,x,y,x0:vcx,y0:vcy,v0:vs,v1}};$('d1').onclick=()=>dive(probe[0],probe[1],1.5e-3,6000);
let rzoom=false,rx=null,RV=null,rd=null,rauto=true;$('rz').onclick=()=>{rzoom=!rzoom;rx=null;$('rz').style.borderColor=rzoom?'var(--ac)':'';drawReal()};
$('fsr').onclick=()=>toggleFS($('wr'));document.addEventListener('fullscreenchange',()=>setTimeout(size,80));

/* Gestione Fullscreen con forzatura landscape solo per mobile. 2.9: con il 50/50 attivo (SPLIT) l'icona di una qualsiasi delle due viste esce dal 50/50. */
let SPLIT=null;
function clearSplit(){const g=$('gr');g.classList.remove('split-fs','sp-g','sp-s');SPLIT=null;setTimeout(size,60)}
function toggleFS(el){
  if(SPLIT&&el!==document.documentElement)el=$('gr');
  const isFS = document.fullscreenElement === el || el.classList.contains('is-fullscreen');
  const isMobile = window.innerWidth <= 900 || ('ontouchstart' in window);
  if(!isFS){
    if(el.requestFullscreen){
      el.requestFullscreen().then(()=>{
        if(isMobile && screen.orientation && screen.orientation.lock){
          screen.orientation.lock('landscape').catch(()=>{});
        }
      }).catch(()=>{
        el.classList.add('is-fullscreen');setTimeout(size,60);
      });
    }else{
      el.classList.add('is-fullscreen');setTimeout(size,60);
    }
  }else{
    if(document.exitFullscreen&&document.fullscreenElement){
      document.exitFullscreen().catch(()=>{});
    }
    if(el.classList.contains('is-fullscreen')){el.classList.remove('is-fullscreen');if(SPLIT)clearSplit();else setTimeout(size,60)}
    if(screen.orientation && screen.orientation.unlock){
      try{screen.orientation.unlock()}catch(_){}
    }
  }
}
/* uscita dal 50/50 anche da gesto di sistema (indietro / swipe): il browser chiude il fullscreen senza passare da toggleFS */
window.addEventListener('resize',()=>{if(SPLIT)setTimeout(size,80)});
document.addEventListener('fullscreenchange',()=>{if(SPLIT&&document.fullscreenElement!==$('gr')&&!$('gr').classList.contains('is-fullscreen'))clearSplit()});

$('fs3').onclick=()=>toggleFS($('w3'));
$('fs').onclick=()=>toggleFS(document.documentElement);

document.addEventListener('fullscreenchange',()=>setTimeout(size,60));
window.addEventListener('orientationchange',()=>setTimeout(size,60));

$('gl').onchange=e=>{const v=e.target.value;$('mn').classList.toggle('r3',v==='3');$('gr').style.gridTemplateColumns=v==='1'?'repeat(3,minmax(0,1fr))':v==='2'?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)';size()};

/* Gestione apertura/chiusura pannelli flottanti 3D */
$('toggle-panel').onclick=()=>{ const p=$('surf-panel'); if(p.classList.contains('open')){p.classList.remove('open')}else{p.classList.add('open'); $('coeffs-panel').classList.remove('open')} drawSurf(); };
$('close-panel').onclick=()=>{ $('surf-panel').classList.remove('open'); drawSurf(); };

$('toggle-coeffs').onclick=()=>{ if(pickMode)return; if($('coeffs-panel').classList.contains('open')){$('close-coeffs').click();return} openEd(); $('surf-panel').classList.remove('open'); drawSurf(); };
$('close-coeffs').onclick=()=>{ const D=DR; if(D&&(D.dirty||D.txtEdit||D.cfgView)&&!closeArm){closeArm=1;edStatus('Modifiche non confermate: premi ✕ di nuovo per scartarle, oppure Conferma.',true);return} closeEd(); drawSurf(); };

const rset=(c,h)=>{rx=[c,Math.max(1e-6,Math.min(100,h))];rzoom=false;$('rz').style.borderColor='';drawReal()},rpx=e=>{const b=rl.getBoundingClientRect();return Math.max(0,Math.min(1,((e.clientX-b.left)*rl.width/b.width-52*dpr)/(rl.width-62*dpr)))};
rl.addEventListener('wheel',e=>{e.preventDefault();if(!RV)return;const f=rpx(e),w=RV[1]-RV[0],x0=RV[0]+f*w,w2=Math.max(2e-6,Math.min(200,w*Math.exp(e.deltaY*.0015)));rset(x0-f*w2+w2/2,w2/2)},{passive:false});
rl.onpointerdown=e=>{if(e.button!==0)return;rl.setPointerCapture(e.pointerId);rd=e.clientX};
rl.onpointerup=rl.onpointercancel=()=>{rd=null};
rl.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;RCP={x:e.clientX,y:e.clientY};rcur()});rl.addEventListener('pointerleave',()=>{RCP=null;rcur()});rl.addEventListener('pointercancel',()=>{RCP=null;rcur()});
rl.onpointermove=e=>{if(rd===null||!RV)return;const b=rl.getBoundingClientRect(),w=RV[1]-RV[0],dx=(e.clientX-rd)*rl.width/b.width/(rl.width-62*dpr)*w;rd=e.clientX;rset((RV[0]+RV[1])/2-dx,w/2)};

const setP=e=>{if(mode!=='new')return;probe=p2z(e.clientX,e.clientY);START=probe.slice();probeUpdate()};
const setPT=e=>{probe=p2z(e.clientX,e.clientY);START=probe.slice();pdot=true;probeUpdate();chip()};
let pan=null,probing=false,lastTouch=0;pc.oncontextmenu=e=>e.preventDefault();sc.oncontextmenu=e=>{e.preventDefault();if(Date.now()-lastTouch<1500)return;if(rcSeen){rcSeen=false;return}pick(e)};
const LPMS=450,LPPX=10;
const zoomAt=(cx,cy,f)=>{const[px,py]=p2z(cx,cy),nv=Math.min(Math.max(8,R/.225),Math.max(2e-4,vs*f));vcx=px-(px-vcx)*nv/vs;vcy=py-(py-vcy)*nv/vs;vs=nv;tw=null};
const panBy=(dx,dy)=>{const k=pxu(pc.getBoundingClientRect());vcx-=dx/k;vcy+=dy/k;tw=null};
/* tocco sul piano: un dito sposta, due dita fanno pizzico (zoom + sposta), pressione lunga = punto giallo (solo con Bacini di Newton) */
const TP=new Map();let tLP=null,tProbe=false,tMid=null;
const tMD=()=>{const[a,b]=[...TP.values()];return[(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)||1]};
function tpDown(e){lastTouch=Date.now();TP.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,moved:false});clearTimeout(tLP);tProbe=false;hv=null;
 if(TP.size===1){tLP=setTimeout(()=>{const p=TP.size===1&&[...TP.values()][0];if(p&&!p.moved&&!pickMode&&!delMode){tProbe=true;if(navigator.vibrate)navigator.vibrate(12);setPT({clientX:p.x,clientY:p.y})}},LPMS)}
 else if(TP.size===2){tProbe=false;tMid=tMD()}}
function tpMove(e){const p=TP.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;
 if(TP.size>=2){const m=tMD();panBy(m[0]-tMid[0],m[1]-tMid[1]);zoomAt(m[0],m[1],tMid[2]/m[2]);tMid=m;renderPlan();return}
 if(tProbe){setPT(e);return}
 let dx,dy;if(!p.moved){if(Math.hypot(p.x-p.x0,p.y-p.y0)<LPPX)return;p.moved=true;clearTimeout(tLP);dx=p.x-p.x0;dy=p.y-p.y0}else{dx=p.x-ox;dy=p.y-oy}
 panBy(dx,dy);renderPlan()}
function tpUp(e){TP.delete(e.pointerId);clearTimeout(tLP);if(TP.size===0)tProbe=false;else if(TP.size===1){const p=[...TP.values()][0];p.x0=p.x;p.y0=p.y;p.moved=true}}
pc.onpointerdown=e=>{try{pc.setPointerCapture(e.pointerId)}catch(_){}if(e.pointerType==='touch'){tpDown(e);return}if(DEL.mouseDown(e)||PKS.mouseDown(e)||RD.mouseDown(e))return;if(e.button===0&&!e.shiftKey){probing=true;setPT(e)}else pan=[e.clientX,e.clientY]};
pc.onpointerleave=()=>{hv=null;chip()};pc.onpointermove=e=>{if(e.pointerType==='touch'){tpMove(e);return}if(DEL.mouseMove(e)||PKS.mouseMove(e)||RD.mouseMove(e))return;hv=pan?null:hz(e);chip();if(probing)setPT(e);else if(pan){panBy(e.clientX-pan[0],e.clientY-pan[1]);pan=[e.clientX,e.clientY];renderPlan()}};
pc.onpointerup=pc.onpointercancel=e=>{if(e.pointerType==='touch'){tpUp(e);return}if(PKS.mouseUp(e)||RD.mouseUp(e))return;probing=false;pan=null};
pc.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(e.deltaY*.0015));renderPlan()},{passive:false});
/* tocco sul 3D: un dito ruota, due dita fanno pizzico (zoom), pressione lunga = punto giallo (solo con Bacini di Newton) */
const T3=new Map();let t3LP=null,t3D=1;
const d3=()=>{const[a,b]=[...T3.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
const PANPX=4;
/* pan 3D (2.0): raggio schermo -> piano z=0 della scena, in coordinate normalizzate della finestra; il punto afferrato resta sotto il cursore (il centro cx3,cy3 della finestra si sposta di conseguenza e la mesh viene ricampionata) */
function scr2n(cx,cy){const xo=setCam(),r=sc.getBoundingClientRect(),sx=(cx-r.left)*sc.width/r.width,sy=(cy-r.top)*sc.height/r.height,zz=-.5,a=(sx-CW/2-xo)/SS-.1,b=(CH*.54-yoff*CH-sy)/SS,den=b*cpt/9-spt;if(Math.abs(den)<1e-4)return null;const y1=(zz*cpt+b*zz*spt/9-b)/den,w=1+(y1*cpt-zz*spt)/9;if(!(w>.05))return null;const x1=a*w;return[x1*cyw+y1*syw,-x1*syw+y1*cyw]}
function pan3Move(cx,cy){const n=scr2n(cx,cy);if(!n)return;if(!pan3.n){pan3.n=n;return}const dx=(pan3.n[0]-n[0])*R,dy=half?0:(pan3.n[1]-n[1])*R;cx3=Math.max(-CLIM,Math.min(CLIM,cx3+dx));cy3=Math.max(-CLIM,Math.min(CLIM,cy3+dy));pan3.n=n;panDirty=true;cenSync()}
sc.onpointerdown=e=>{
 rcSeen=false;
 if(e.pointerType==='touch'){lastTouch=Date.now();try{sc.setPointerCapture(e.pointerId)}catch(_){}
  T3.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,moved:false});clearTimeout(t3LP);
  if(T3.size===1){drag=[e.clientX,e.clientY];sc.style.cursor='grabbing';
   t3LP=setTimeout(()=>{const p=T3.size===1&&[...T3.values()][0];if(p&&!p.moved){drag=null;if(navigator.vibrate)navigator.vibrate(12);if(mode==='new')pick({clientX:p.x,clientY:p.y});pan3={id:[...T3.keys()][0],btn:0,n:scr2n(p.x,p.y),x0:p.x,y0:p.y,moved:false}}},LPMS)}
  else if(T3.size===2){drag=null;pan3=null;t3D=d3()}
  return}
 if(e.button===2||(e.button===0&&e.shiftKey)){rcSeen=e.button===2;sc.setPointerCapture(e.pointerId);pan3={id:e.pointerId,btn:e.button,n:scr2n(e.clientX,e.clientY),x0:e.clientX,y0:e.clientY,moved:false};sc.style.cursor='move';return}
 if(e.button!==0)return;sc.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];sc.style.cursor='grabbing'};
sc.onpointerup=sc.onpointercancel=e=>{
 if(pan3&&pan3.id===e.pointerId){const o=pan3;pan3=null;sc.style.cursor='grab';if(o.btn===2&&!o.moved&&e.type==='pointerup'&&mode==='new')pick(e);if(e.pointerType!=='touch')return}
 if(e.pointerType==='touch'){T3.delete(e.pointerId);clearTimeout(t3LP);if(T3.size===1){const p=[...T3.values()][0];p.moved=true;drag=[p.x,p.y]}else drag=null;sc.style.cursor='grab';return}drag=null;sc.style.cursor='grab'};
sc.onpointermove=e=>{
 if(pan3&&e.pointerId===pan3.id&&e.pointerType!=='touch'){if(!pan3.moved&&Math.hypot(e.clientX-pan3.x0,e.clientY-pan3.y0)<PANPX)return;pan3.moved=true;pan3Move(e.clientX,e.clientY);return}
 if(e.pointerType==='touch'){const p=T3.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(pan3&&pan3.id===e.pointerId){if(!pan3.moved&&Math.hypot(p.x-pan3.x0,p.y-pan3.y0)<LPPX)return;pan3.moved=true;pan3Move(p.x,p.y);return}
  if(T3.size>=2){const d=d3();zoom=Math.max(.5,Math.min(3,zoom*d/t3D));t3D=d;surfDirty=true;return}
  if(!p.moved&&Math.hypot(p.x-p.x0,p.y-p.y0)>=LPPX){p.moved=true;clearTimeout(t3LP)}}
 if(!drag)return;yaw+=(e.clientX-drag[0])*.01;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];surfDirty=true};
/* pannello del piano: copie speculari dei controlli (le originali restano la fonte di verità) */
const plp=$('plan-panel'),PLM=[['bn'],['it','itv'],['pb'],['pp'],['c'],['lv','lvv']],PLB=['s1','st','rs','d1','fit'];
function syncPl(){{const q=$('p-pp'),o=$('pp');if(q.value!==o.value)q.value=o.value;q.disabled=o.disabled}for(const[k,b]of PLM){const o=$(k),p=$('pl-'+k);if(o.type==='range'&&p.max!==o.max)p.max=o.max;
 if(o.type==='checkbox'){if(p.checked!==o.checked)p.checked=o.checked}else if(p.value!==o.value)p.value=o.value;
 if(p.disabled!==o.disabled)p.disabled=o.disabled;if(b&&$('pl-'+b).textContent!==$(b).textContent)$('pl-'+b).textContent=$(b).textContent}
 for(const k of PLB){const o=$(k),p=$('pl-'+k);if(p.disabled!==o.disabled)p.disabled=o.disabled}}
for(const[k]of PLM){const o=$(k),p=$('pl-'+k);for(const t of['input','change'])p.addEventListener(t,()=>{if(o.type==='checkbox')o.checked=p.checked;else o.value=p.value;o.dispatchEvent(new Event(t,{bubbles:true}));syncPl()})}
for(const k of PLB)$('pl-'+k).onclick=()=>{$(k).click();syncPl()};
/* 2.4: «Vista intera» in entrambe le pagine del pannello: stessa funzione condivisa, mai disabilitata */
for(const i of['pl-vi','pl-vi2'])$(i).onclick=()=>{vistaIntera();syncPl()};
/* 2.4: pagine «Generale» / «Newton»; all'apertura si mostra «Newton» se i bacini sono attivi, altrimenti «Generale» */
function plPage(n){document.querySelectorAll('#pl-seg button').forEach(x=>x.setAttribute('aria-checked',x.dataset.plb===String(n)));document.querySelectorAll('#plan-panel [data-plp]').forEach(d=>d.hidden=d.dataset.plp!==String(n))}
document.querySelectorAll('#pl-seg button').forEach(b=>b.onclick=()=>plPage(b.dataset.plb));
const sec$=document.getElementById.bind(document);
$('sec-B').innerHTML=[0,1].map(i=>`<div style="display:contents"><b style="font-size:12.5px">Punto ${i+1}</b><label><span>Sorgente</span><select id="sp${i}" aria-label="Sorgente del punto ${i+1}"></select></label><label><span>Re</span><input id="sx${i}" type="range" min="-10" max="10" step="0.01"><b><span id="vx${i}"></span></b></label><label><span>Im</span><input id="sy${i}" type="range" min="-10" max="10" step="0.01"><b><span id="vy${i}"></span></b></label></div>`).join('')+'<div class="ed-info" id="sec-tt"></div>';
function secSync(){const m=Math.max(10,Math.ceil(Math.abs(SD))),e=$('sec-d');e.min=-m;e.max=m;e.value=SD;$('sec-dv').textContent=SD.toFixed(2);$('sec-th').value=STH;$('sec-thv').textContent=+STH.toFixed(2)+'°';
 $('sec-mode').value=SM;$('sec-A').hidden=SM!=='A';$('sec-B').hidden=SM!=='B';$('sec-A').style.display=SM==='A'?'contents':'none';$('sec-B').style.display=SM==='B'?'contents':'none';
 SP.forEach((p,i)=>{const sl=$('sp'+i);if(sl.options.length!==RT.length+1){sl.innerHTML='';sl.add(new Option('Punto libero','f'));RT.forEach((r,k)=>sl.add(new Option('',k)))}
  RT.forEach((r,k)=>sl.options[k+1].textContent=`Radice ${k}: ${fmt(r)}`);sl.value=p.k===null?'f':p.k;
  for(const[c,v]of[['x',p.x],['y',p.y]]){const e=$('s'+c+i),mm=Math.max(10,Math.ceil(Math.abs(v)));e.min=-mm;e.max=mm;e.value=v;e.disabled=p.k!==null;$('v'+c+i).textContent=v.toFixed(3)}});
 const D=secDer(),c=Math.cos(STH*Math.PI/180),s=Math.sin(STH*Math.PI/180);$('sec-tt').textContent=SM==='B'&&D?`t₁ = ${tf(c*SP[0].x+s*SP[0].y)}, t₂ = ${tf(c*SP[1].x+s*SP[1].y)}; d = ${tf(SD)}, θ = ${tf(STH)}°`:'';
 $('sec-msg').textContent=SBAD?'Servono due punti distinti. Mostrata e conservata l’ultima sezione valida.':SMSG;$('sec-msg').className='ed-msg'+(SBAD?' err':'')}
/* 1.7: ritorno all'asse reale (d=0, θ=0°) alla sostituzione completa di f(z): modalità «Offset e angolo», punti liberi sull'asse reale, nessun legame con radici della funzione precedente. Non tocca Re/Im visibili. */
function secReset(){SM='A';SD=0;STH=0;SBAD=false;SMSG='';SP=[{k:null,n:0,x:-1,y:0},{k:null,n:0,x:1,y:0}];secSync()}
let secRaf=0;const secUp=()=>{if(secRaf)return;secRaf=requestAnimationFrame(()=>{secRaf=0;drawPlan();drawSurf();drawReal()})};
$('sec-d').oninput=e=>{SMSG='';SD=+e.target.value;secSync();secUp()};$('sec-th').oninput=e=>{STH=+e.target.value;secSync();secUp()};$('sec-rs').onclick=()=>{SMSG='';SD=0;STH=0;secSync();secUp()};$('sec-re').onchange=e=>{SRE=e.target.checked;drawReal()};$('sec-im').onchange=e=>{SIM=e.target.checked;drawReal()};
$('sec-mode').onchange=e=>{const m=e.target.value;if(m===SM)return;SMSG='';
 if(m==='B'){secRes();const D=secDer();if(!D||Math.abs(D.d-SD)>1e-9*(1+Math.abs(SD))||Math.abs(((D.th-STH+540)%360)-180)>1e-7){const a=secP(-R/2),b=secP(R/2);SP=[{k:null,n:0,x:a[0],y:a[1]},{k:null,n:0,x:b[0],y:b[1]}]}}else SBAD=false;
 SM=m;secPre();secSync();secUp()};
SP.forEach((p,i)=>{const q=()=>SP[i];$('sp'+i).onchange=e=>{SMSG='';const v=e.target.value;if(v==='f')q().k=null;else{q().k=+v;q().n=RT.length}secPre();secSync();secUp()};
 for(const c of['x','y'])$('s'+c+i).oninput=e=>{SMSG='';q()[c]=+e.target.value;secPre();secSync();secUp()}});
$('toggle-sec').onclick=()=>$('sec-panel').classList.toggle('open');$('close-sec').onclick=()=>$('sec-panel').classList.remove('open');
$('toggle-plan').onclick=()=>{const p=$('plan-panel');if(p.classList.contains('open'))p.classList.remove('open');else{plPage($('bn').checked?2:1);p.classList.add('open');syncPl()}};$('close-plan').onclick=()=>$('plan-panel').classList.remove('open');
$('it').oninput=e=>{IT=+e.target.value;$('itv').textContent=IT;renderPlan()};
/* didascalie: dipendono dalla modalità Bacini di Newton */
function capt(){const n=mode==='new';
 $('cap3p').innerHTML=n?'<b>Clic destro senza trascinare</b> (cellulare: pressione lunga): sceglie il punto giallo sulla superficie.':'Il punto giallo con il percorso di Newton si attiva con «Bacini di Newton».';
 $('capPi').innerHTML=n?'Rotella o pizzico: zoom verso il cursore. Tasto destro e trascina, o Maiusc + trascina (cellulare: un dito): sposta. Click sinistro (cellulare: pressione lunga): punto giallo con percorso di Newton.':'Rotella o pizzico: zoom verso il cursore. Tasto destro e trascina, o Maiusc + trascina (cellulare: un dito): sposta. Click sinistro (cellulare: pressione lunga): punto giallo, stima iniziale di Newton; il percorso si attiva con «Bacini di Newton».'}
$('bn').addEventListener('change',capt);
/* ---- Centro della vista 3D (2.0): finestra |z − c| ≤ R (o quadrato), c = cx3 + i·cy3. Con «Metà Im z ≥ 0» il centro resta sull'asse reale. ---- */
function tfc(x,y){const f=v=>String(+v.toFixed(3)).replace('-','−');return f(x)+' '+(y<0?'−':'+')+' '+f(Math.abs(y))+'i'}
function cenSync(){const a=$('p-cx'),b=$('p-cy');if(!a)return;if(document.activeElement!==a)a.value=+cx3.toFixed(4);if(document.activeElement!==b)b.value=+cy3.toFixed(4);b.disabled=half;$('p-c0').disabled=!(cx3||cy3)}
$('p-cx').oninput=e=>{const v=parseFloat(e.target.value);if(!isFinite(v))return;cx3=Math.max(-CLIM,Math.min(CLIM,v));$('p-c0').disabled=!(cx3||cy3);build();drawSurf()};
$('p-cy').oninput=e=>{const v=parseFloat(e.target.value);if(!isFinite(v)||half)return;cy3=Math.max(-CLIM,Math.min(CLIM,v));$('p-c0').disabled=!(cx3||cy3);build();drawSurf()};
$('p-c0').onclick=()=>{cx3=cy3=0;cenSync();build();drawSurf()};
cenSync();
sc.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.5,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));surfDirty=true},{passive:false});
(function loop(ts){if(tw){if(tw.t0<0)tw.t0=ts;const k=Math.min(1,(ts-tw.t0)/tw.ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  vs=Math.exp(Math.log(tw.v0)+(Math.log(tw.v1)-Math.log(tw.v0))*e);vcx=tw.x+(tw.x0-tw.x)*vs/tw.v0;vcy=tw.y+(tw.y0-tw.y)*vs/tw.v0;renderPlan();if(k>=1)tw=null}
 if(panDirty){panDirty=false;build();surfDirty=true}
 const spin=auto&&!drag;if(spin)yaw+=.008;if(anim){setLv(.1+(Math.max(.2,lg?Math.expm1(.6*Math.log1p(mmax)):.6*mmax)-.1)*(.5+.5*Math.cos(ts/1300)));fullLv()}else if(spin||surfDirty)drawSurf();if(plp.classList.contains('open'))syncPl();requestAnimationFrame(loop)})(0);
new ResizeObserver(()=>{if(DQ.on)return;size()}).observe($('mn'));
const themeRefresh=()=>{for(const k in CC)delete CC[k];drawSurf();drawReal()};new MutationObserver(themeRefresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',themeRefresh);
$('curpg').innerHTML=CUR_GH;$('rcg').innerHTML=CUR_GH;$('rcg2').innerHTML=CUR_GH;
/* pulsante alto/basso del pannello dati a schermo intero (1.7): due posizioni, entro l'area del modulo */
function fsPos(){const t=fsDown?'Sposta il pannello dei dati in alto':'Sposta il pannello dei dati in basso',b=$('rfs-pos');$('rfs').classList.toggle('dn',fsDown);b.title=t;b.setAttribute('aria-label',t);b.firstElementChild.style.transform=fsDown?'rotate(180deg)':''}
$('rfs-pos').onclick=()=>{fsDown=!fsDown;fsPos();fsLay()};fsPos();
window.addEventListener('resize',()=>setTimeout(eolAll,120));window.addEventListener('orientationchange',()=>setTimeout(eolAll,300));document.addEventListener('fullscreenchange',()=>setTimeout(eolAll,200));
{const q=window.matchMedia&&matchMedia('(any-hover:hover)');if(q){const hc=()=>{if(!q.matches){hv=null;RCP=null}chip();rcur()};q.addEventListener?q.addEventListener('change',hc):q.addListener&&q.addListener(hc)}}
initGL();initSG();if(!g3)setGL3(false,sgErr);fzText();syncHf();analyze();build();size();capt();setOff(calibOff());rSync();loadHash();

/* ---- 2.1: f(z) cliccabile, pagine del pannello 3D, palette condivisa, Ctrl+R, didascalie compatte ---- */
/* 2.5: etichetta f(z) = apre/chiude il pannello; formula = alterna forma normale e fattorizzata (anche a pannello chiuso) */
$('fz').addEventListener('click',e=>{if(e.target.closest('#fzo'))$('toggle-coeffs').click();else if(e.target.closest('#fzf'))toggleFZF()});
$('fz').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.id==='fzf'){e.preventDefault();toggleFZF()}});
document.querySelectorAll('#p-seg button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#p-seg button').forEach(x=>x.setAttribute('aria-checked',x===b));document.querySelectorAll('#surf-panel [data-pg]').forEach(d=>d.hidden=d.dataset.pg!==b.dataset.pgb)});
$('p-pp').onchange=e=>{const o=$('pp');o.value=e.target.value;o.dispatchEvent(new Event('change',{bubbles:true}));syncPl()};
/* ---- 2.3: qualità grafica 3D (facoltativa, spenta di default; nessun effetto sui calcoli) ---- */

function syncWireUI(){
 const wf=MAT===2||MAT===3,ids=['p-sm','p-lu','p-ld','p-bu','p-bd','p-lu-i','p-ld-i','p-bu-i','p-bd-i','p-lm'];
 for(const id of ids){const el=$(id);if(!el)continue;el.disabled=wf||!g3}
 if(wf){if(LMK){LMK=false;const e=$('p-lm');if(e)e.checked=false}}
}

$('p-sm').onchange=e=>{SMO=e.target.checked;drawSurf()};
$('p-mt').onchange=e=>{const v=e.target.value;MAT=v==='wireframe2'?3:v==='wireframe'?2:v==='gloss'?1:0;if(MAT===3)M3.densKey='';syncWireUI();drawSurf()};
$('p-lu').onchange=e=>{LU=e.target.checked;drawSurf()};
$('p-ld').onchange=e=>{LD=e.target.checked;drawSurf()};
$('p-bu').onchange=e=>{SXU=e.target.checked;drawSurf()};
$('p-bd').onchange=e=>{SXD=e.target.checked;drawSurf()};
for(const[id,f]of[['p-lu-i',v=>IU=v],['p-ld-i',v=>ID=v],['p-bu-i',v=>IBU=v],['p-bd-i',v=>IBD=v]])$(id).oninput=e=>{f(+e.target.value);drawSurf()};
$('p-lm').onchange=e=>{LMK=e.target.checked;drawSurf()};
/* 2.6: un solo stato SECV per la sezione viola, due caselle sincronizzate (pagina Dettaglio del 3D e pannello del piano di Gauss) */
function setSecV(v){SECV=v;$('p-sc').checked=v;$('pl-sc').checked=v;drawSurf();drawPlan()}
$('p-sc').onchange=e=>setSecV(e.target.checked);$('pl-sc').onchange=e=>setSecV(e.target.checked);
syncPl();
document.addEventListener('keydown',e=>{if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='r'){e.preventDefault();const c=$('p-a');c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}});
document.querySelectorAll('figcaption').forEach(el=>{const k=[...el.childNodes].filter(n=>!(n.nodeType===1&&n.matches('.stk,.gp-t')));if(!k.some(n=>n.textContent.trim()))return;
 const w=document.createElement('div'),x=document.createElement('span'),b=document.createElement('button');w.className='capc';x.className='cx';b.type='button';b.className='cib';b.textContent='i';b.title='Mostra tutto il testo';b.setAttribute('aria-label','Mostra tutto il testo');b.setAttribute('aria-expanded','false');
 k[0].before(w);w.append(b,x);k.forEach(n=>x.appendChild(n));b.onclick=()=>{const o=w.classList.toggle('open');b.setAttribute('aria-expanded',o);b.title=o?'Riduci':'Mostra tutto il testo';b.setAttribute('aria-label',b.title)}});

/* ---- 2.9: toolbar mobile (visibile solo su dispositivi touch senza hover, vedi CSS) ---- */
{const tb=$('mtb'),pin=$('mpin'),slk=$('mslk'),on=b=>b.getAttribute('aria-pressed')==='true',set=(b,v)=>b.setAttribute('aria-pressed',v?'true':'false');
 $('vpre').innerHTML='<b>Ver. '+APPV+'</b> — ';
 pin.onclick=()=>{const v=!on(pin);set(pin,v);tb.classList.toggle('unpinned',!v);pin.title=v?'Toolbar fissata in cima: tocca per sbloccarla (resta visibile solo quando la pagina è scorsa in cima)':'Toolbar sbloccata: scorre con la pagina. Tocca per fissarla in cima';pin.setAttribute('aria-label',v?'Toolbar fissata (tocca per sbloccare)':'Toolbar sbloccata (tocca per fissare)');pin.blur()};
 slk.onclick=()=>{const v=!on(slk);set(slk,v);document.body.classList.toggle('slock',v);slk.blur()};
 $('mshr').onclick=shareTop;
 const split=k=>{if(SPLIT)return;SPLIT=k;$('gr').classList.add('split-fs','sp-'+k);toggleFS($('gr'))};
 $('msg').onclick=()=>{split('g');$('msg').blur()};$('mss').onclick=()=>{split('s');$('mss').blur()};
}
