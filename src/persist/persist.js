/**
 * persist/persist.js — modulo L2: configurazione JSON, link #v=, Condividi e consumo del registro delle fette.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: codec del formato 2.9 (congelato), esporta/importa, link condivisibile, applicazione della configurazione tramite le fette registrate.
 * @reads: nessuna chiave di stato (legge le fette con listPersist)  @writes: nessuna chiave di stato (scrive solo con set() delle fette)
 * @emits: config:applied, view:applied, ui:message (area:'link')  @listens: nessuno
 * @provides: persist {exportConfig, applyConfig, share, viewState, applyView, normView, parseCfg, exportCfg, loadHash}  @uses: nessuno
 * Import: ../core/kernel.js ($, bus, listPersist, provide), ../core/poly-math.js (cmul, effDeg, expandPages), ../text/poly-text.js (ParseErr, parsePoly, polyText)
 * Id DOM posseduti: nessuno (pulsanti Esporta/Condividi li collega layout o legacy; #lkmsg gestito da layout via ui:message)
 * Fette attese (T4.5, le registra ciascun modulo proprietario): 'f' (editor; get: {formula, coeffs, ap?, roots?}; set({K,KJ})) e le sotto-fette di vista
 *   'view.s3' (panel), 'view.pl' (plane), 'view.sec' (section), 'view.ui' (layout): get() = le sole chiavi di vista proprie; set(view, {partial, rebuild, phase}) una volta per fase.
 *   Ordine di applicazione = VIEW_SEQ (identico ad applyView della 2.9); ordine delle chiavi nel JSON = VIEW_KEYS; a fine applicazione emette view:applied (il legacy ridisegna).
 * Export: APPV, VIEW_SLICES, VIEW_KEYS, VIEW_SEQ, composeView, JS_, sig, b64u, unb64u, fPart, normView, parseCfg, initPersist(host) -> ponte transitorio {viewState, normView, parseCfg, exportCfg, shareView, share, loadHash, exportConfig, applyConfig}
 * host (dal legacy/editor): draft, draftCfg, edStatus, textFallback, isZeroF, autoView  (msg rimosso: usa bus ui:message area:link)
 * Formato: app:'polinomi-fz', version, f, view invariati (confronto di version solo sul maggiore); l'opzione set(..., {rebuild}) è additiva rispetto al contratto.
 */
import {$, bus, listPersist, provide} from '../core/kernel.js';
import {cmul, effDeg, expandPages} from '../core/poly-math.js';
import {ParseErr, parsePoly, polyText} from '../text/poly-text.js';

export const APPV='3.0';
const CLIM=1e6;
/* Vista (T4.5): quattro sotto-fette, una per modulo proprietario dei controlli. Le fasi di set() si alternano tra moduli (R, poi Newton, poi quota…): l'ordine di VIEW_SEQ è quello di applyView della 2.9 e non va cambiato senza un test che ne dimostri l'indifferenza. */
export const VIEW_SLICES=['view.s3','view.pl','view.sec','view.ui'];
export const VIEW_KEYS=['R','level','height','offset','domain','halfPlane','aboveLevel','phasePalette','bands','logHeight','realCurves3D','autoRotate','animate','layout','newton','sectionVisible','graphics','camera','center3D','plan','probe','section','sectionView'];
export const VIEW_SEQ=[['view.s3','centro'],['view.pl','newton-off'],['view.s3','range'],['view.s3','dominio'],['view.s3','barra'],['view.ui','layout'],['view.s3','altezza'],['view.pl','newton'],['view.s3','grafica'],['view.sec','visibile'],['view.s3','quota'],['view.pl','piano'],['view.sec','vista'],['view.pl','sonda'],['view.sec','sezione']];
/* ricompone la vista dalle chiavi delle fette, nell'ordine del formato; chiavi mancanti o non previste = errore di programmazione */
export function composeView(parts){const o={};for(const k of VIEW_KEYS){if(!(k in parts))throw new Error('persist: chiave di vista mancante nelle fette: '+k);o[k]=parts[k]}for(const k of Object.keys(parts))if(!VIEW_KEYS.includes(k))throw new Error('persist: chiave di vista non prevista: '+k);return o}
const leadOf=(Kr,Ki)=>{const n=effDeg(Kr,Ki);return[Kr[n],Ki[n]]},zeroA=A=>!A[0]&&!A[1];

/* ---- Formato JSON ---- */
export const JS_=(o,d=0)=>{if(o===null||typeof o!=='object'||Array.isArray(o)||d>=2)return JSON.stringify(o);const p='  '.repeat(d+1);return'{\n'+Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>p+JSON.stringify(k)+': '+JS_(v,d+1)).join(',\n')+'\n'+'  '.repeat(d)+'}'};
const optOKdom=(id,v)=>typeof v==='string'&&[...$(id).options].some(q=>q.value===v);
export function normView(v,cur,optOK=optOKdom){const o={},fin=x=>typeof x==='number'&&isFinite(x),num=(x,a,b)=>fin(x)?Math.max(a,Math.min(b,x)):undefined,bool=x=>typeof x==='boolean'?x:undefined,set=(k,x)=>{if(x!==undefined)o[k]=x};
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
export function parseCfg(txt,env){let o;try{o=JSON.parse(txt)}catch(e){const m=/position (\d+)/.exec(e.message);throw new ParseErr('JSON non valido: '+e.message,m?+m[1]:null)}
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
 if(o.view!==undefined){const v=normView(o.view,env.cur(),env.optOK);if(!v.section)v.section={mode:'A',offset:0,angleDeg:0};if(Object.keys(v).length)r.view=v}
 if(!r.K&&!r.view)throw new ParseErr('JSON senza dati utilizzabili: nessuna f(z) né parametro di visualizzazione riconosciuto',null);return r}
/* parte «f» dell'export: formula, coefficienti e, se coerenti, fattore globale e radici a pagine */
export function fPart(K,KJ,pages,A,rOK){const f={formula:polyText(K,KJ),coeffs:K.map((v,k)=>[v,KJ[k]])};if(rOK&&pages&&pages.length&&effDeg(K,KJ)>=1){f.ap=A.slice();f.roots=pages.map(q=>({a:q.a,m:q.m}))};return f}
const errText=e=>e instanceof ParseErr?e.message:'dati non decodificabili ('+e.message+')';

/* ---- Link condiviso: #v=<Base64url del JSON compatto>. Stesso schema del JSON (app, version, f.coeffs, view), senza formula né radici; i parametri di vista hanno 5 cifre significative. Nessuna compressione: ~700-1300 caratteri. ---- */
export const b64u=s=>{let b='';new TextEncoder().encode(s).forEach(c=>b+=String.fromCharCode(c));return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
export const unb64u=t=>{t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new TextDecoder('utf-8',{fatal:true}).decode(u)};
export const sig=x=>typeof x==='number'?Number(x.toPrecision(5)):Array.isArray(x)?x.map(sig):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,sig(v)])):x;
const SHARE_BASE='https://catsw.github.io/polinomi-fz/Esploratore_di_Polinomi.html';
/* 2.9: copia negli appunti con ripiego execCommand (serve in contesti non sicuri, dove navigator.clipboard manca) */
async function copyTxt(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
 try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0;pointer-events:none';document.body.appendChild(a);a.focus({preventScroll:true});a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return !!ok}catch(e){return false}}
const shareUrl=o=>(location.protocol==='file:'?SHARE_BASE:location.href.split('#')[0])+'#v='+b64u(JSON.stringify(o));

export function initPersist(H){
 const slice=k=>{const s=listPersist().find(x=>x.key===k);if(!s)throw new Error('persist: fetta non registrata: '+k);return s};
 const viewState=()=>{const parts={};for(const sl of VIEW_SLICES){const g=slice(sl).get();for(const k of Object.keys(g)){if(k in parts)throw new Error('persist: chiave di vista fornita da più fette: '+k);parts[k]=g[k]}}return composeView(parts)};
 /* applica la vista fase per fase (VIEW_SEQ); alla fine view:applied (syncPl + ridisegno li fa il legacy) */
 function applyView(o,needRebuild){const rebuild=!!needRebuild;for(const[sl,phase]of VIEW_SEQ)slice(sl).set(o,{partial:true,rebuild,phase});bus.emit('view:applied',{rebuild})}
 const env={cur:viewState,optOK:optOKdom};
 const normV=v=>normView(v,viewState(),optOKdom),parseC=t=>parseCfg(t,env);
 /* esporta la configurazione corrente (senza bozza) dalle fette registrate: stessa forma dell'export dell'editor */
 function exportConfig(){const o={app:'polinomi-fz',version:APPV};o.f=slice('f').get();o.view=viewState();return JS_(o)}
 /* applica una configurazione (testo JSON o oggetto): f(z) prima, poi la vista; senza vista e con f(z) nuova → finestra automatica */
 function applyConfig(src,opts){const source=(opts&&opts.source)||'json';
  try{const r=parseC(typeof src==='string'?src:JSON.stringify(src));if(r.K&&H.isZeroF(r.K,r.KJ))throw new ParseErr('la funzione è nulla',null);
   if(r.K)slice('f').set({K:r.K,KJ:r.KJ},{partial:true});
   if(r.view)applyView(r.view,!!r.K);else if(r.K)H.autoView();
   bus.emit('config:applied',{source});return{ok:true,note:r.note}}
  catch(e){return{ok:false,note:errText(e)}}}
 async function exportCfg(){const D=H.draftCfg('Esporta');if(!D)return;
  const txt=JS_({app:'polinomi-fz',version:APPV,f:fPart(D.K,D.KJ,D.pages,D.A,D.rOK),view:Object.assign(viewState(),D.cfgView||{})});
  try{await navigator.clipboard.writeText(txt);H.edStatus(`JSON copiato negli appunti (${txt.length} caratteri): incollalo in Testo per ripristinare f(z) e vista.`)}
  catch(e){H.textFallback(D,txt,'Appunti non disponibili: il JSON è nella casella e selezionato, copialo con Ctrl+C.')}}
 async function shareView(){const D=H.draftCfg('Condividi');if(!D)return;
  const o={app:'polinomi-fz',version:APPV,f:{coeffs:D.K.map((v,k)=>[v,D.KJ[k]])},view:sig(Object.assign(viewState(),D.cfgView||{}))};
  const url=shareUrl(o);
  if(await copyTxt(url))H.edStatus(`Link copiato negli appunti (${url.length} caratteri).`);
  else H.textFallback(D,url,'Appunti non disponibili: il link è nella casella e selezionato, copialo con Ctrl+C.')}
 async function share(){if(H.draft())return shareView();
  const o={app:'polinomi-fz',version:APPV,f:{coeffs:slice('f').get().coeffs},view:sig(viewState())},url=shareUrl(o);
  if(await copyTxt(url)) bus.emit('ui:message',{text:`Link copiato negli appunti (${url.length} caratteri).`,level:'info',area:'link'});
  else bus.emit('ui:message',{text:'Appunti non disponibili, copia il link: '+url,level:'info',area:'link'})}
 /* apertura da link: applica f(z) e vista senza passare dalla bozza (come una conferma, senza Undo) */
 function loadHash(){const m=/^#v=([A-Za-z0-9_-]+)$/.exec(location.hash);if(!m)return;
  let r;try{r=applyConfig(unb64u(m[1]),{source:'hash'})}catch(e){r={ok:false,note:errText(e)}}
  if(!r.ok)bus.emit('ui:message',{text:'Link non valido: '+r.note+'. Mostrata la vista predefinita.',level:'error',area:'link'});else if(r.note)bus.emit('ui:message',{text:'Link caricato'+r.note+'.',level:'info',area:'link'})}
 provide('persist',{exportConfig,applyConfig,share,viewState,applyView,normView:normV,parseCfg:parseC,exportCfg,loadHash});
 return{viewState,applyView,normView:normV,parseCfg:parseC,exportCfg,shareView,share,loadHash,exportConfig,applyConfig}}

