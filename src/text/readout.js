/**
 * text/readout.js — formattazione numerica e lettura del cursore (modulo L0 puro, nessun DOM).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: etichette degli assi (tf, ticks), cifre del cursore (cP, ang1), voci della lettura z/f(z) (curItems, curHTML), numero complesso a 3 decimali (fmt); stessi testi nel piano di Gauss e nella sezione.
 * @reads: nessuna chiave di stato  @writes: nessuna chiave di stato
 * @emits: nessuno  @listens: nessuno
 * @provides: nessuno (funzioni pure)  @uses: nessuno
 * Import: nessuno
 * Id DOM posseduti: nessuno (eolFix, che tocca il DOM, resta fuori da questo modulo)
 * Export: TINY, ticks, tf, cP, ang1, curItems, curHTML, fmt
 */
/* T5.2a: estremi non finiti o intervallo vuoto → nessuna tacca; con intervallo più stretto della risoluzione dei valori (passo < ulp di v) v+s non avanzava e il ciclo non finiva («Invalid array length»): ora si esce al primo passo senza avanzamento. Stessi valori di prima negli altri casi. */
export const ticks=(a,b)=>{if(!isFinite(a)||!isFinite(b)||!(b>a))return[];const r=(b-a)/5,m=Math.pow(10,Math.floor(Math.log10(r))),s=(r/m<2?1:r/m<5?2:5)*m,o=[];for(let v=Math.ceil(a/s)*s,w;v<=b+s*1e-9;v=w){o.push(Math.abs(v)<s*1e-9?0:v);w=v+s;if(!(w>v))break}return o};
export const tf=v=>String(+v.toPrecision(3)).replace('-','−');
/* lettura del cursore (1.5; Re f e Im f dalla 1.6; pannello sovrapposto a schermo intero dalla 1.7, alimentato da questa stessa funzione), uguale nel piano di Gauss e nella sezione: z, |z|, arg z, Re f(z), Im f(z), |f(z)|, arg f(z). arg z in (−180°,180°]; arg f(z) in [0°,360°) come nel grafico della fase,
   «non definita» se |f| ≤ tz. Ogni voce è non divisibile: a capo solo tra una voce e l'altra. Valori e formati numerici invariati (5 cifre significative, angoli a 2 decimali). */
export const TINY=1e-4;
/* 2.1: solo visualizzazione. Max 5 cifre (zeri inclusi, segno e punto esclusi), punto decimale, nessun separatore; 0<|v|<1e-4 → «≈0», zero esatto → «0»; ≥ 1e5 → notazione scientifica a 3 cifre significative (1.53e32). Il calcolo resta in doppia precisione. */
export function cP(v){if(v===0)return'0';const a=Math.abs(v),sg=v<0?'-':'';if(a<TINY)return'≈0';
 const sci=()=>sg+a.toExponential(2).replace('e+','e');if(a>=1e5)return sci();
 let d=a<1?4:5-(Math.floor(Math.log10(a))+1),t=a.toFixed(d);const il=t.split('.')[0].length;if(il+(d>0?d:0)>5){d=Math.max(0,5-il);t=a.toFixed(d)}
 return +t>=1e5?sci():sg+t}
export const ang1=d=>{const t=d.toFixed(1);return +t===0?'0.0':t};
export function curItems(x,y,f,tz){const m=Math.hypot(f[0],f[1]);if(!isFinite(m))return null;let a='non definita';
 if(m>tz){let d=Math.atan2(f[1],f[0])*180/Math.PI;if(d<0)d+=360;a=ang1(d);if(+a>=360)a='0.0';a+='°'}
 return[`z = ${cP(x)} ${y<0&&Math.abs(y)>=TINY?'−':'+'} ${cP(Math.abs(y))}i`,`|z| = ${cP(Math.hypot(x,y))}`,`arg z = ${ang1(Math.atan2(y,x)*180/Math.PI)}°`,`Re f(z) = ${cP(f[0])}`,`Im f(z) = ${cP(f[1])}`,`|f(z)| = ${cP(m)}`,`arg f(z) = ${a}`]}
export const curHTML=a=>'Cursore: '+a.map((t,i)=>`<span class="it">${t}${i<a.length-1?'<span class="sp">&nbsp;·</span>':''}</span>`).join(' ');
export const fmt=c=>c[1]===0?c[0].toFixed(3):`${c[0].toFixed(3)} ${c[1]<0?'−':'+'} ${Math.abs(c[1]).toFixed(3)}i`;
