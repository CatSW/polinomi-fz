/**
 * views/surface3d/shaders.js — modulo PURO (L0): nessun DOM, nessuno stato, nessun effetto collaterale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: sorgenti GLSL (ES 3.00) della vista 3D: mesh (VSM/FSM), linee (VSL/FSL), wireframe (VSW/FSW).
 * @reads: nessuna chiave di stato  @writes: nessuna
 * @emits / @listens: nessuno  @provides / @uses: nessuno
 * Import: ../../shared/palette.js (MKA)
 * Id DOM posseduti: nessuno
 * Export: VSM, FSM, VSL, FSL, VSW, FSW
 */
import {MKA} from '../../shared/palette.js';
const SCAM=`uniform vec4 uCam,uScr;uniform float uYo,uDz,uBias;
vec4 cp(vec3 p){p.z+=uDz;float x1=p.x*uCam.x-p.y*uCam.y,y1=p.x*uCam.y+p.y*uCam.x,z=p.z-.5,v=z*uCam.z+y1*uCam.w,d=y1*uCam.z-z*uCam.w,w=(9.+d)/9.;
return vec4(2.*((uScr.x*.5+uScr.w+.1*uScr.z)*w+x1*uScr.z)/uScr.x-w,w-2.*((uScr.y*.54-uYo*uScr.y)*w-v*uScr.z)/uScr.y,(1.45*w-1.)/.8-uBias*w,w);}`;
export const VSM=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in float aM;layout(location=2) in vec4 aC;layout(location=3) in vec2 aF;layout(location=4) in vec4 aN;
${SCAM}
out float vM;out vec4 vC;out vec2 vF;out vec4 vN;out vec3 vP;out vec3 vB;
void main(){gl_Position=cp(aP);vM=aM;vC=aC;vF=aF;vN=aN;vP=aP;int k=gl_VertexID%3;vB=vec3(k==0?1.:0.,k==1?1.:0.,k==2?1.:0.);}`;
export const FSM=`#version 300 es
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
export const VSL=`#version 300 es
precision highp float;
layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec2 aS;
${SCAM}
uniform float uHw;
void main(){vec4 ca=cp(aA),cb=cp(aB);vec2 sz=uScr.xy*.5,pa=ca.xy/ca.w*sz,pb=cb.xy/cb.w*sz,dd=pb-pa;float l=length(dd);
vec2 t=l>1e-4?dd/l:vec2(1.,0.),n=vec2(-t.y,t.x);bool e=aS.y>.5;vec4 c=e?cb:ca;vec2 off=n*aS.x*uHw+t*(e?uHw:-uHw);
gl_Position=vec4(c.xy+off/sz*c.w,c.z,c.w);}`;
export const FSL=`#version 300 es
precision highp float;
uniform vec4 uCol;out vec4 o;void main(){o=vec4(uCol.rgb*uCol.a,uCol.a);}`;
/* wireframe a linee (stile Three.js MeshBasic wireframe): spigoli colorati, niente fwidth */
export const VSW=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aC;
${SCAM}
out vec3 vC;
void main(){gl_Position=cp(aP);vC=aC;}`;
export const FSW=`#version 300 es
precision highp float;
in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`;
