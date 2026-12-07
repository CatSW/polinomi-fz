/**
 * shared/basin-color.js — modulo PURO (L0): nessun DOM, nessuno stato, nessun effetto collaterale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: colore di un punto del piano: pcol (angolo di fase → colore della palette), bcols (gli otto colori dei bacini), colorAt (fase di f(z) in modalità «dom», bacino di Newton altrimenti) e PALTIP (legenda delle palette).
 *   Coefficienti, radici, modalità e palette arrivano come argomenti: P = {K, KJ, roots, mode, pph, pbs} (stesso criterio di text/newton.js). Prima del T5.1d erano nel legacy e leggevano state.
 * @reads: nessuna chiave di stato  @writes: nessuna
 * @emits / @listens: nessuno  @provides / @uses: nessuno
 * Import: palette (ok, hsl, PH, OI), poly-math (F), newton (newtonStep, modF, nearestRoot)
 * Id DOM posseduti: nessuno
 * Export: PALTIP, pcol, bcols, colorAt
 */
import {ok, hsl, PH, OI} from './palette.js';
import {F} from '../core/poly-math.js';
import {newtonStep, modF, nearestRoot} from '../text/newton.js';

const TAU=Math.PI*2;
export const PALTIP='Angolo → colore (arg f). Attuale: giallo 0°, verde +90°, blu 180°, viola −90°. Rosso/blu: rosso arg>0, blu arg<0; bianco a 0°, viola-magenta a ±180°. Grigi: bianco 0°, grigio ±90°, nero ±180°; marcatori gialli ogni 30° o arancioni ogni 45° (solo con WebGL2).';
/* t = arg f / 2π (frazione di giro); pph = chiave della palette di fase (s3.pph) */
export function pcol(pph,t){const x=(t-Math.floor(t))*32,i=Math.floor(x),u=x-i,a=PH[pph][i],b=PH[pph][Math.min(i+1,32)];return a.map((v,k)=>v+(b[k]-v)*u)}
/* otto colori dei bacini: pbs = pl.pbs ('oi', 'iso' o altro = HSL), n = numero di radici */
export const bcols=(pbs,n)=>{n=Math.max(n,1);return Array.from({length:8},(_,k)=>pbs==='oi'?OI[k%8]:pbs==='iso'?ok(.72,.14,TAU*k/n+.5):hsl((k/n+.3)%1,.72,.55))};
/* colore del punto (x,y): «dom» = fase di f; altrimenti si segue Newton (fino a 30 passi, |f| < 1e-7) e si prende il colore della radice più vicina; senza radici, grigio-blu */
export function colorAt(P,x,y){const {K,KJ}=P;if(P.mode==='dom'){const f=F(K,KJ,x,y);return pcol(P.pph,Math.atan2(f[1],f[0])/TAU)}
 let px=x,py=y;for(let i=0;i<30;i++){const p=newtonStep(K,KJ,px,py);if(!p)break;px=p[0];py=p[1];if(modF(K,KJ,px,py)<1e-7)break}
 return P.roots.length?bcols(P.pbs,P.roots.length)[nearestRoot(P.roots,px,py)]:[.2,.2,.25]}
