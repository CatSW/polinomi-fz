/**
 * core/poly-math.js — modulo PURO (L0): nessun DOM, nessuno stato, nessun effetto collaterale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: algebra dei polinomi complessi di grado ≤ 8 (valutazione, radici, raggruppamento, espansione).
 * @reads: nessuna chiave di stato  @writes: nessuna
 * @emits / @listens: nessuno  @provides / @uses: nessuno
 * Import: nessuno
 * Id DOM posseduti: nessuno
 * Export: F(Kr,Ki,x,y)->[re,im,dre,dim], cmul, sortR, effDeg, coList, rtsC, expandPages, scalarMult, flatten, groupRoots, leadOf, zeroA
 */
const TAU=Math.PI*2;
/* valuta f e f' in z=x+iy con coefficienti Kr (reali) e Ki (immaginari), indice = potenza di z */
export const F=(K,KJ,x,y)=>{let fr=K[8],fi=KJ[8],dr=0,di=0;for(let k=7;k>=0;k--){const a=dr*x-di*y+fr,b=dr*y+di*x+fi;dr=a;di=b;const p=fr*x-fi*y+K[k],q=fr*y+fi*x+KJ[k];fr=p;fi=q}return[fr,fi,dr,di]};
export const cmul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
export const sortR=a=>a.sort((p,q)=>p[0]-q[0]||q[1]-p[1]);
export const effDeg=(Kr,Ki)=>{for(let k=8;k>=1;k--)if(Math.hypot(Kr[k],Ki[k])>=1e-12)return k;return 0};
export const leadOf=(Kr,Ki)=>{const n=effDeg(Kr,Ki);return[Kr[n],Ki[n]]};
export const zeroA=A=>!A[0]&&!A[1];
export const coList=(Kr,Ki)=>{const n=effDeg(Kr,Ki),a=[];for(let k=n;k>=0;k--)a.push([Kr[k],Ki[k]]);return a};
export function rtsC(co){const n=co.length-1;if(n<1)return[];const real=co.every(c=>c[1]===0),lr=co[0][0],li=co[0][1],ld=lr*lr+li*li,
 b=co.map(c=>[(c[0]*lr+c[1]*li)/ld,(c[1]*lr-c[0]*li)/ld]),r0=.6*(1+Math.max(...b.slice(1).map(c=>Math.hypot(c[0],c[1]))));
 const z=[...Array(n)].map((_,k)=>[r0*Math.cos(TAU*k/n+.4),r0*Math.sin(TAU*k/n+.4)]);
 for(let it=0;it<500;it++){let md=0;for(let i=0;i<n;i++){let pr=1,pi=0;for(let k=1;k<=n;k++){const t=pr*z[i][0]-pi*z[i][1]+b[k][0];pi=pr*z[i][1]+pi*z[i][0]+b[k][1];pr=t}
  let qr=1,qi=0;for(let j=0;j<n;j++)if(j!==i){const dx=z[i][0]-z[j][0],dy=z[i][1]-z[j][1],t=qr*dx-qi*dy;qi=qr*dy+qi*dx;qr=t}
  const dd=qr*qr+qi*qi||1e-30,sx=(pr*qr+pi*qi)/dd,sy=(pi*qr-pr*qi)/dd;z[i][0]-=sx;z[i][1]-=sy;md=Math.max(md,Math.hypot(sx,sy))}if(md<1e-13)break}
 return sortR(z.map(([x,y])=>real&&Math.abs(y)<1e-6?[x,0]:[x,y]))}
/* 2.5: pagine radice {a:radice, m} + coefficiente globale K unico (A) -> coefficienti: f = A·∏(z−aᵢ)^mᵢ; il coefficiente direttivo è A */
export function expandPages(pages,A){let c=[[1,0]],M=A?A.slice():[1,0];for(const q of pages){for(let j=0;j<q.m;j++){const n=Array.from({length:c.length+1},()=>[0,0]);c.forEach((v,k)=>{n[k+1][0]+=v[0];n[k+1][1]+=v[1];const t=cmul(q.a,v);n[k][0]-=t[0];n[k][1]-=t[1]});c=n}}
 c=c.map(v=>cmul(v,M));const Kr=Array(9).fill(0),Ki=Array(9).fill(0);c.forEach((v,k)=>{Kr[k]=v[0];Ki[k]=v[1]});
 const sc=Math.max(...Kr.map((v,k)=>Math.hypot(v,Ki[k])));for(let k=0;k<9;k++)if(Math.abs(Ki[k])<=1e-13*sc)Ki[k]=0;return[Kr,Ki]}
/* 2.5: vero se B = λ·A con λ complesso ≠ 1 (stesse radici, cambia solo il coefficiente globale) */
export function scalarMult(Ar,Ai,Br,Bi){const n=effDeg(Ar,Ai);if(n!==effDeg(Br,Bi))return false;const o=[Ar[n],Ai[n]],p=[Br[n],Bi[n]],d=o[0]*o[0]+o[1]*o[1];if(!d)return false;
 const l=[(p[0]*o[0]+p[1]*o[1])/d,(p[1]*o[0]-p[0]*o[1])/d];let sc=0,e=0;for(let k=0;k<9;k++){sc=Math.max(sc,Math.hypot(Br[k],Bi[k]));const t=cmul(l,[Ar[k],Ai[k]]);e=Math.max(e,Math.hypot(t[0]-Br[k],t[1]-Bi[k]))}
 return e<=1e-9*sc&&!(Math.abs(l[0]-1)<1e-12&&Math.abs(l[1])<1e-12)}
export const flatten=p=>p.flatMap(q=>Array.from({length:q.m},()=>q.a.slice()));
/* radici (con ripetizioni) -> pagine {a,m}; il coefficiente globale K = cₙ (coefficiente direttivo). Due radici vicine si fondono solo se il polinomio ricostruito con la radice unica si discosta dall’originale non più del doppio dello scarto già presente nelle radici non fuse (+1e-12 relativo): compatibilità numerica, non prova di molteplicità esatta; nei casi dubbi restano pagine separate */
export function groupRoots(R0,Kr,Ki){const n=R0.length;if(!n)return[];const lead=[Kr[n],Ki[n]],pg=L=>L.map(([a,m])=>({a,m})),
 res=L=>{const[A,B]=expandPages(pg(L),lead);let d=0,s=0;for(let k=0;k<9;k++){d=Math.max(d,Math.hypot(A[k]-Kr[k],B[k]-Ki[k]));s=Math.max(s,Math.hypot(Kr[k],Ki[k]))}return d/s};
 let L=R0.map(r=>[r.slice(),1]);const lim=2*res(L)+1e-12;
 for(let i=0;i<L.length;i++){for(let j=i+1;j<L.length;){const a=L[i],b=L[j];
  if(Math.hypot(a[0][0]-b[0][0],a[0][1]-b[0][1])<1e-3*(1+Math.hypot(a[0][0],a[0][1]))){const m=a[1]+b[1],T=L.slice();T[i]=[[(a[0][0]*a[1]+b[0][0]*b[1])/m,(a[0][1]*a[1]+b[0][1]*b[1])/m],m];T.splice(j,1);if(res(T)<=lim){L=T;continue}}j++}}
 return pg(L)}
