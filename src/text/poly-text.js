/**
 * text/poly-text.js — modulo PURO (L0): nessun DOM, nessuno stato, nessun effetto collaterale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: testo ↔ polinomio: parser (modalità Testo), formattazione coefficienti, forma normale e fattorizzata.
 * @reads: nessuna chiave di stato  @writes: nessuna
 * @emits / @listens: nessuno  @provides / @uses: nessuno
 * Import: ./poly-math.js (cmul, effDeg, coList, rtsC)
 * Id DOM posseduti: nessuno
 * Export: ParseErr, parsePoly, fnum, polyText, fmtCoef, normHTML(Kr,Ki), factStr
 */
import {cmul,effDeg,coList,rtsC} from '../core/poly-math.js';
export const fnum=v=>String(+Math.abs(v).toPrecision(9));
export class ParseErr extends Error{constructor(m,p){super(m);this.pos=p}}
export function parsePoly(src){const m0=/^\s*f\s*\(\s*z\s*\)\s*=/i.exec(src),N=src.length;let p=m0?m0[0].length:0;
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
export function polyText(Kr,Ki){let s='';for(let k=8;k>=0;k--){const a=Kr[k],b=Ki[k],ra=Math.abs(a)>=1e-12,rb=Math.abs(b)>=1e-12;if(!ra&&!rb)continue;const zp=k===0?'':k===1?'z':'z'+k;let sg=null,t;
  if(!rb){sg=a<0;t=(k>0&&Math.abs(a)===1?'':fnum(a)+(k?'·':''))+zp}
  else if(!ra){sg=b<0;t=(Math.abs(b)===1?'':fnum(b))+'i'+(k?'·':'')+zp}
  else t=`(${a<0?'−':''}${fnum(a)} ${b<0?'−':'+'} ${Math.abs(b)===1?'':fnum(b)}i)`+(k?'·':'')+zp;
  s+=s?(sg===null?' + ':sg?' − ':' + ')+t:(sg?'−':'')+t}return s||'0'}
/* Coefficienti mostrati nella formula (solo testo: K/KJ non vengono modificati): 3 cifre significative nell'intestazione (forma normale e fattorizzata, 2.9; fmtCoef(x,d) accetta d, default 6), zeri finali eliminati, separatore decimale solo se serve; notazione scientifica sotto 1e-4 e da 1e7, così un coefficiente non nullo non appare mai come 0. L'export JSON e il testo dell'editor (polyText) hanno la loro precisione (9 cifre) per restare identici a prima. */
export function fmtCoef(x,d=6){const v=Math.abs(x);if(v===0||!isFinite(v))return String(v);const r=+v.toPrecision(d);if(r<1e-4||r>=1e7){const[m,e]=r.toExponential().split('e'),n=+e;return m+'·10<sup>'+(n<0?'−':'')+Math.abs(n)+'</sup>'}return String(r)}
export function normHTML(K,KJ){let s='';
 for(let k=8;k>=0;k--){const a=K[k],b=KJ[k],ra=Math.abs(a)>=1e-12,rb=Math.abs(b)>=1e-12;if(!ra&&!rb)continue;
  const ca=fmtCoef(a,3),cb=fmtCoef(b,3),zp=k===0?'':k===1?'z':`z<sup>${k}</sup>`,im=cb==='1'?'':cb,dot=k?'·':'';let sg=null,t;
  if(!rb){sg=a<0;t=(k>0&&ca==='1'?'':ca+(k&&ca.includes('<sup>')?'·':''))+zp}
  else if(!ra){sg=b<0;t=im+'i'+dot+zp}
  else t=`(${a<0?'−':''}${ca} ${b<0?'−':'+'} ${im}i)`+dot+zp;
  s+=s?(sg===null?' + ':sg?' − ':' + ')+t:(sg?'−':'')+t}
 return s}
/* 2.5: forma fattorizzata A·(z−r₁)^m₁·…; H=true: HTML per l'intestazione, H=false: testo analizzabile (TXT). Parti prossime a zero (1e-7 relativo al modulo della radice) mostrate come zero */
export function factStr(A,pg,H){const nf=H?v=>fmtCoef(v,3):fnum,one=t=>t==='1'?'':t,ra=Math.abs(A[0])>=1e-12,rb=Math.abs(A[1])>=1e-12,cz=(x,m)=>Math.abs(x)<1e-7*Math.max(1,m)?0:x;let c;
 if(!ra&&!rb)c='0·';else if(!rb)c=Math.abs(A[0]-1)<1e-12?'':Math.abs(A[0]+1)<1e-12?'−':(A[0]<0?'−':'')+nf(A[0])+'·';
 else if(!ra)c=(A[1]<0?'−':'')+one(nf(A[1]))+'i·';else c=`(${A[0]<0?'−':''}${nf(A[0])} ${A[1]<0?'−':'+'} ${one(nf(A[1]))}i)·`;
 const rs=r=>{const m=Math.hypot(r[0],r[1]),x=cz(r[0],m),y=cz(r[1],m);if(!x&&!y)return'z';if(!y)return`(z ${x<0?'+':'−'} ${nf(x)})`;if(!x)return`(z ${y<0?'+':'−'} ${one(nf(y))}i)`;return`(z − (${x<0?'−':''}${nf(x)} ${y<0?'−':'+'} ${one(nf(y))}i))`};
 return c+pg.map(q=>rs(q.a)+(q.m>1?(H?`<sup>${q.m}</sup>`:'^'+q.m):'')).join('·')}
