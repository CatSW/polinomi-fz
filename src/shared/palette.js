/**
 * shared/palette.js — modulo PURO (L0): nessun DOM, nessuno stato, nessun effetto collaterale.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: angolo di fase → colore: palette di fase (att, iso, lum, rb, gy/go), marcatori, colori dei bacini e chunk GLSL condiviso (MKA).
 * @reads: nessuna chiave di stato  @writes: nessuna
 * @emits / @listens: nessuno  @provides / @uses: nessuno
 * Import: nessuno
 * Id DOM posseduti: nessuno
 * Export: ok, hsl, stc, A33, PH, MK, MKA, OI
 */
const TAU=Math.PI*2;
export function ok(L,C,h){const a=C*Math.cos(h),b=C*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055};
 return[e(4.0767416621*l-3.3077115913*m+.2309699292*s),e(-1.2684380046*l+2.6097574011*m-.3413193965*s),e(-.0041960863*l-.7034186147*m+1.707614701*s)]}
export const hsl=(h,s,l)=>{const a=s*Math.min(l,1-l),f=k=>{const t=(k+h*12)%12;return l-a*Math.max(-1,Math.min(t-3,9-t,1))};return[f(0),f(8),f(4)]};
const ST=[[0,[244,208,52]],[.25,[58,170,86]],[.5,[28,140,200]],[.75,[84,60,168]],[.875,[170,150,205]],[1,[244,208,52]]];
export const stc=t=>{for(let i=1;i<ST.length;i++)if(t<=ST[i][0]){const a=ST[i-1],b=ST[i],u=(t-a[0])/(b[0]-a[0]);return a[1].map((v,k)=>(v+(b[1][k]-v)*u)/255)}};
export const A33=f=>Array.from({length:33},(_,i)=>f(i/32));
export const PH={att:A33(stc),iso:A33(t=>ok(.74,.12,TAU*t+.9)),lum:A33(t=>ok(.66+.14*Math.cos(TAU*t+.5),.13,TAU*t+.9))};
/* ===== 2.3 — Palette fase: associazione angolo → colore =====
   x = arg f / 2π (mod 1): 0° → x=0, +90° → .25, ±180° → .5, −90° → .75, 360° → x=1 (stesso colore di x=0: palette ciclica, verificato al caricamento).
   Attuale (invariata): giallo 0°, verde +90°, blu 180°, viola −90°.
   Rosso/blu: arg>0 (Im f>0) rosso, arg<0 blu. Percorso in OKLCH con chroma ridotta al massimo dentro sRGB (come CSS Color 4, senza clipping dei canali): bianco a 0°,
              rosso L≈.64 a +90° e blu L≈.52 a −90° (massima saturazione), poi entrambi convergono a ±180° nello stesso viola-magenta (L≈.50), senza salti e senza nero.
   Grigi: bianco a 0°, grigio medio a ±90°, nero a ±180° (luminosità OKLab lineare nell’angolo); la scala è simmetrica, quindi θ e −θ hanno lo stesso grigio.
   Marcatori (solo GPU, larghezza ≈ 2 px costante sullo schermo): giallo ogni 30° (12 per giro, 0° compreso) o arancione ogni 45° (8 per giro). */
const okMaxC=(L,h)=>{let lo=0,hi=.4;for(let i=0;i<24;i++){const c=(lo+hi)/2,a=c*Math.cos(h),b=c*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3,r=4.0767416621*l-3.3077115913*m+.2309699292*s,g=-1.2684380046*l+2.6097574011*m-.3413193965*s,bb=-.0041960863*l-.7034186147*m+1.707614701*s,e=1e-6;if(r>=-e&&r<=1+e&&g>=-e&&g<=1+e&&bb>=-e&&bb<=1+e)lo=c;else hi=c}return lo},
 sst=t=>t*t*(3-2*t),mx=(a,b,t)=>a+(b-a)*t,
 rbc=x=>{const t=x>.5?x-1:x,u=Math.abs(t)*2,red=t>=0,Lp=red?.64:.52,Hp=red?.5073:4.6077,He=5.67,e=u<=.5?sst(u/.5):sst((u-.5)/.5),
  L=u<=.5?mx(1,Lp,e):mx(Lp,.50,e),h=u<=.5?Hp:mx(Hp,red?He-TAU:He,e),C=u<=.5?.27*Math.pow(sst(u/.5),.8):mx(.27,.20,e);return ok(L,Math.min(C,.97*okMaxC(L,h)),h)},
 gyc=x=>ok(Math.abs(1-2*x),0,0);
PH.rb=A33(rbc);PH.gy=A33(gyc);PH.go=PH.gy;
export const MK={gy:{n:12,c:[1,.8,0]},go:{n:8,c:[1,.45,0]}};
export const MKA=`uniform float uMk,uMw;uniform vec3 uMc;
/* copertura del marcatore: distanza dal multiplo più vicino di 1/uMk giro, divisa per il gradiente schermo (derivata ripiegata sul periodo: nessun artefatto sul taglio ±180°) */
float mka(float t){float m=t*uMk,d=abs(fract(m+.5)-.5);vec2 g=vec2(dFdx(m),dFdy(m));g-=uMk*floor(g/uMk+.5);return 1.-smoothstep(.5*uMw,1.5*uMw,d/max(length(g),1e-6));}`;
export const OI=['#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7','#999999'].map(h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255));
