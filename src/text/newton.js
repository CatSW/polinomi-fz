/**
 * text/newton.js — passo di Newton, cammino della sonda e testi del punto sonda (modulo L0 puro, nessun DOM).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: iterazione di Newton su f(z) con coefficienti espliciti (newtonStep, newtonPath), modulo |f| (modF), radice più vicina (nearestRoot) e testo polare (polText).
 * @reads: nessuna chiave di stato  @writes: nessuna chiave di stato
 * @emits: nessuno  @listens: nessuno
 * @provides: nessuno (funzioni pure)  @uses: nessuno
 * Import: ../core/poly-math.js (F)
 * Id DOM posseduti: nessuno
 * Export: newtonStep, modF, nearestRoot, newtonPath, polText
 */
import {F} from '../core/poly-math.js';

/* un passo z → z − f/f'; null se |f'|² < 1e-18 */
export function newtonStep(K,KJ,x,y){const f=F(K,KJ,x,y),d=f[2]*f[2]+f[3]*f[3];if(d<1e-18)return null;return[x-(f[0]*f[2]+f[1]*f[3])/d,y-(f[1]*f[2]-f[0]*f[3])/d]}
export const modF=(K,KJ,x,y)=>{const f=F(K,KJ,x,y);return Math.hypot(f[0],f[1])};
/* indice della radice più vicina a (x,y); 0 se non ci sono radici */
export const nearestRoot=(roots,x,y)=>{let b=0,bd=1e9;roots.forEach((r,k)=>{const d=Math.hypot(x-r[0],y-r[1]);if(d<bd){bd=d;b=k}});return b};
/* cammino da start: {path (start + fino a 40 passi), n (passi fatti, max 200), cv (|f| < 1e-9), last (ultimo punto)} */
export function newtonPath(K,KJ,start){const path=[start.slice()];let p=start,n=0,cv=modF(K,KJ,p[0],p[1])<1e-9;while(!cv&&n<200){const q=newtonStep(K,KJ,p[0],p[1]);if(!q)break;n++;if(n<=40)path.push(q);p=q;cv=modF(K,KJ,q[0],q[1])<1e-9}return{path,n,cv,last:p}}
export const polText=(x,y)=>{const t=Math.atan2(y,x);return`r = ${Math.hypot(x,y).toFixed(4)}, θ = ${(t*180/Math.PI).toFixed(2)}° (${(t/Math.PI).toFixed(4)}π)`};
