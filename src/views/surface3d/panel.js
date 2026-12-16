/**
 * views/surface3d/panel.js — pannello «Controlli Vista 3D» (quattro schede: Vista, Superficie, Sezioni, Rendering), centro della finestra, range pdg, qualità grafica e gesti sul canvas 3D.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: collega i controlli p-* del pannello (Vista, Superficie, Sezioni, Rendering) e i gesti di mouse/tocco su #surf (rotazione, zoom, pizzico, pan con tasto destro/Maiusc/pressione lunga, pick).
 *   Dal T5.1c1 contiene anche la scala R (rScale, rSync, setRv, rTog), la quota (setLv), i controlli r, lv, fit, s1 e le copie pl-r/pl-rn/pl-rl del piano, esposti come servizio «panel3d».
 *   Dal T5.1c2 anche i controlli della barra h, dm, hf, up, l, a, an, rc e syncHf (coefficienti non reali); i servizi full, fullLv, rebuild arrivano da host.
 *   Dal T5.1c3 anche pp (fase di colore, s3.pph) con la copia p-pp e syncPp. Resta nel legacy il cablaggio di p-sc e Ctrl+R (condivisi col pannello del piano o globali).
 *   Dal T1.2 anche i controlli della scheda Sezioni: Re f / Im f nel 3D (re3, im3, cumulabili), fascio di sezioni parallele (pbm, N = pbn da 5 a 40, default 15, passo Δ = R/(N+1) mostrato in p-pd), visibilità della superficie |f| e del piano di quota (showSurf, showQP) e nascondi linee coperte (hid); sono stato di sessione, non entrano nel JSON né nei link.
 *   Dal T5.2b i gestori della qualità grafica (p-sm … p-lm) sono registrati in initPanel, quindi prima di loadHash(): gli eventi sintetici di applyView all'avvio li raggiungono.
 * @reads: s3.R/cx3/cy3/yaw/pitch/zoom/hs/lg/lv/polar/half/upm/auto/anim/showR/gfx, pl.mode  @writes: s3.cx3/cy3/yaw/pitch/zoom/hs/lg/polar/half/upm/auto/anim/showR/re3/im3/pbm/pbn/showSurf/showQP/hid/pph/gfx/yoff, pl.probe (via ponte)
 * @emits: nessuno  @listens: nessuno (eventi DOM dei controlli p-* e del canvas surf)
 * @provides: panel3d {setR, setLevel, rScale, rSync, toggleScale, clampR, syncHf, syncPp}  @uses: shared/dom (ev, sl, ck, sel), host iniettato (full, fullLv, rebuild, resetView, syncPl, touchAge, markTouch, costanti)
 * Import: kernel ($, registerPersist, provide), state (state, getAnalysis), shared/dom (ev, sl, ck, sel), surface3d (legacyBridge, transitorio)
 * Id DOM posseduti: r, rv, lv, fit, s1, pl-r, pl-rn, pl-rl (scala e quota), h, hv, dm, hf, up, l, a, an, rc, pp (barra), p-pp, surf-panel, toggle-panel, close-panel, p-seg, p-rl, p-rn, p-r, p-lv, p-cx, p-cy, p-c0, p-h, p-off, p-dm, p-hf, p-up, p-l, p-a, p-an, p-rc, p-re3, p-im3, p-sv, p-qp, p-hid, p-pb, p-pn, p-pnv, p-pd, p-sm, p-mt, p-lu, p-ld, p-bu, p-bd, p-*-i, p-lm; gesti su surf
 * Persistenza (T4.5): registra la fetta «view.s3» (chiavi R, level, height, offset, domain, halfPlane, aboveLevel, phasePalette, bands, logHeight, realCurves3D, autoRotate, animate, graphics, camera, center3D); fasi: centro, range, dominio, barra, altezza, grafica, quota.
 * Export: initPanel(host) -> {cenSync, syncWire, dragging, takePanDirty}
 * Test: tests/e2e/panel_e2e.py, tests/e2e/surface3d_e2e.py, tests/e2e/fallback2d_e2e.py
 */
import {$, registerPersist, provide} from '../../core/kernel.js';
import {state, getAnalysis} from '../../core/state.js';
import {ev, sl, ck, sel} from '../../shared/dom.js';
import {legacyBridge as S3, beamN, beamStep} from './surface3d.js';

/* ---- scala R (10/100) e quota del livello (T5.1c1): servizio «panel3d», disponibile dal caricamento del modulo; setR richiede initPanel (host rebuild/resetView) ---- */
let hostP=null,RSC=10,ci=0;
const rFmt=v=>String(+v.toFixed(2));
const clR=v=>Math.round(Math.max(.1,Math.min(100,v))*100)/100;
function rScale(m){RSC=m;$('r').max=m;$('p-r').max=m;$('pl-r').max=m}
function rSync(src){$('r').value=state.s3.R;$('p-r').value=state.s3.R;$('pl-r').value=state.s3.R;for(const n of[$('p-rn'),$('pl-rn')])if(src!=='n'||document.activeElement!==n)n.value=rFmt(state.s3.R);$('rv').textContent=rFmt(state.s3.R);beamSync()}
/* T1.2: campo N e passo Δ del fascio di sezioni parallele (Δ dipende da R, quindi si aggiorna da rSync) */
function beamSync(){const N=beamN(state.s3.pbn),n=$('p-pn'),d=$('p-pd'),v=$('p-pnv');if(n&&document.activeElement!==n)n.value=N;if(v)v.textContent=N;if(d)d.textContent='Δ = '+String(+beamStep(state.s3.R,N).toPrecision(3))}
function setRv(v,src){if(!hostP)throw new Error('panel3d.setR: initPanel non ancora chiamato');v=clR(v);if(v>10&&RSC<100)rScale(100);state.s3.R=v;rSync(src);hostP.resetView();hostP.rebuild()}
const rTog=()=>{if(RSC===10)rScale(100);else if(state.s3.R<=10)rScale(10);rSync()};
const setLv=v=>{state.s3.lv=Math.max(.05,Math.min(+$('lv').max,v));$('lv').value=state.s3.lv;$('lvv').textContent=state.s3.lv.toFixed(2);$('p-lv').value=state.s3.lv;$('p-lvv').textContent=state.s3.lv.toFixed(2)};
/* metà piano non disponibile con coefficienti non reali (T5.1c2): chiamato dal legacy (avvio, editor, root-tools) finché non c'è main.js */
const hasIm=()=>state.poly.KJ.some(v=>v!==0);
const syncHf=()=>{const h=$('hf'),ph=$('p-hf'),c=hasIm();if(c&&state.s3.half){state.s3.half=false;h.checked=false;ph.checked=false}h.disabled=c;ph.disabled=c;const msg=c?'Non disponibile con coefficienti non reali: la simmetria rispetto all’asse reale non vale':'';h.title=msg;ph.title=msg};
/* specchio p-pp di pp (valore e stato disabilitato): lo chiama syncPl del legacy, come prima faceva inline (T5.1c3) */
const syncPp=()=>{const q=$('p-pp'),o=$('pp');if(q.value!==o.value)q.value=o.value;q.disabled=o.disabled};
provide('panel3d',{setR:setRv,setLevel:setLv,rScale,rSync,toggleScale:rTog,clampR:clR,syncHf,syncPp});

export function initPanel(h){
 hostP=h;
 const sc=$('surf'),{CLIM,LPMS,LPPX}=h,build=()=>S3.build(),heights=()=>S3.heights(),drawSurf=()=>S3.drawSurf();
 let panDirty=false,pan3=null,rcSeen=false,drag=null;

 /* ---- apertura/chiusura e pagine del pannello ---- */
 $('toggle-panel').onclick=()=>{ const p=$('surf-panel'); if(p.classList.contains('open')){p.classList.remove('open')}else{p.classList.add('open'); $('coeffs-panel').classList.remove('open')} drawSurf(); };
 $('close-panel').onclick=()=>{ $('surf-panel').classList.remove('open'); drawSurf(); };
 document.querySelectorAll('#p-seg button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#p-seg button').forEach(x=>x.setAttribute('aria-checked',x===b));document.querySelectorAll('#surf-panel [data-pg]').forEach(d=>d.hidden=d.dataset.pg!==b.dataset.pgb)});

 /* ---- offset verticale: slider manuale; il valore iniziale centra verticalmente ciò che è disegnato ---- */
 $('p-off').oninput=e=>{state.s3.yoff=+e.target.value;$('p-offv').textContent=state.s3.yoff.toFixed(2);drawSurf()};
 $('p-off').ondblclick=()=>S3.setOff(S3.calibOff());

 /* ---- range pdg: etichetta (scala 10/100), campo numerico, slider; i duplicati del pannello del piano restano nel legacy ---- */
 for(const id of['p-rl']){$(id).onclick=e=>{e.preventDefault();rTog()};$(id).onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();rTog()}}}
 {const rn=$('p-rn');
  rn.oninput=()=>{const v=parseFloat(rn.value);if(!isFinite(v)||v<.1||v>100)return;if(clR(v)!==state.s3.R)setRv(v,'n')};
  rn.onchange=()=>{const v=parseFloat(rn.value);if(!isFinite(v)){rSync();return}if(clR(v)!==state.s3.R)setRv(v);else rSync()};
  rn.addEventListener('wheel',e=>{if(document.activeElement!==rn)return;e.preventDefault();setRv(state.s3.R+(e.deltaY<0?.05:-.05))},{passive:false})}
 $('p-r').oninput=e=>setRv(+e.target.value,'s');

 /* ---- barra: R, quota, «Adatta», «Livello critico» e le copie r/rn/rl nel pannello del piano (T5.1c1) ---- */
 for(const id of['pl-rl']){$(id).onclick=e=>{e.preventDefault();rTog()};$(id).onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();rTog()}}}
 {const rn=$('pl-rn');
  rn.oninput=()=>{const v=parseFloat(rn.value);if(!isFinite(v)||v<.1||v>100)return;if(clR(v)!==state.s3.R)setRv(v,'n')};
  rn.onchange=()=>{const v=parseFloat(rn.value);if(!isFinite(v)){rSync();return}if(clR(v)!==state.s3.R)setRv(v);else rSync()};
  rn.addEventListener('wheel',e=>{if(document.activeElement!==rn)return;e.preventDefault();setRv(state.s3.R+(e.deltaY<0?.05:-.05))},{passive:false})}
 $('pl-r').oninput=e=>setRv(+e.target.value,'s');
 $('r').oninput=e=>setRv(+e.target.value,'s');
 $('lv').oninput=e=>{setLv(+e.target.value);h.fullLv()};
 $('fit').onclick=()=>{let m=0;for(const r of getAnalysis().roots)m=Math.max(m,Math.hypot(r[0]-state.s3.cx3,r[1]-state.s3.cy3));for(const p of getAnalysis().crit.realExtrema)m=Math.max(m,Math.hypot(p.x-state.s3.cx3,state.s3.cy3));setRv(Math.max(.5,Math.min(6,m>0?Math.ceil(m*13)/10:1.6)),'f')};
 $('s1').onclick=()=>{if(getAnalysis().crit.values.length){setLv(getAnalysis().crit.values[ci%getAnalysis().crit.values.length]);ci++;h.full()}};

 /* ---- barra (T5.1c2): altezza, dominio, metà piano, sopra la quota, altezza logaritmica, rotazione, anima, curve reali; ogni handler aggiorna la copia p-* ---- */
 $('h').oninput=e=>{state.s3.hs=+e.target.value;$('p-h').value=state.s3.hs;$('hv').textContent=state.s3.hs.toFixed(2);$('p-hv').textContent=state.s3.hs.toFixed(2);heights();drawSurf()};$('h').onchange=()=>{build();drawSurf()};
 $('dm').onchange=e=>{state.s3.polar=e.target.value==='1';$('p-dm').value=e.target.value;build();h.full()};
 $('hf').onchange=e=>{state.s3.half=e.target.checked;$('p-hf').checked=state.s3.half;if(state.s3.half)state.s3.cy3=0;cenSync();build();h.full()};
 $('up').onchange=e=>{state.s3.upm=e.target.value;$('p-up').value=state.s3.upm;drawSurf()};
 $('l').onchange=e=>{state.s3.lg=e.target.checked;$('p-l').checked=state.s3.lg;build();drawSurf()};
 $('a').onchange=e=>{state.s3.auto=e.target.checked;$('p-a').checked=state.s3.auto};
 $('an').onchange=e=>{state.s3.anim=e.target.checked;$('p-an').checked=state.s3.anim};
 $('rc').onchange=e=>{state.s3.showR=e.target.checked;$('p-rc').checked=state.s3.showR;drawSurf()};

 /* ---- fase di colore (T5.1c3): pp aggiorna s3.pph e ricostruisce; p-pp lo inoltra a pp con un evento e risincronizza gli specchi (syncPl dell'host) ---- */
 $('pp').onchange=e=>{state.s3.pph=e.target.value;build();h.full()};
 $('p-pp').onchange=e=>{const o=$('pp');o.value=e.target.value;o.dispatchEvent(new Event('change',{bubbles:true}));h.syncPl()};

 /* ---- quota, altezza, dominio, metà piano, sopra la quota, altezza logaritmica, rotazione, anima, curve reali (copie nel pannello) ---- */
 $('p-lv').oninput=e=>{setLv(+e.target.value);h.fullLv()};
 $('p-h').oninput=e=>{state.s3.hs=+e.target.value;$('h').value=state.s3.hs;$('hv').textContent=state.s3.hs.toFixed(2);$('p-hv').textContent=state.s3.hs.toFixed(2);heights();drawSurf()};
 $('p-h').onchange=()=>{build();drawSurf()};
 $('p-dm').onchange=e=>{state.s3.polar=e.target.value==='1';$('dm').value=e.target.value;build();h.full()};
 $('p-hf').onchange=e=>{state.s3.half=e.target.checked;$('hf').checked=state.s3.half;if(state.s3.half)state.s3.cy3=0;cenSync();build();h.full()};
 $('p-up').onchange=e=>{state.s3.upm=e.target.value;$('up').value=state.s3.upm;drawSurf()};
 $('p-l').onchange=e=>{state.s3.lg=e.target.checked;$('l').checked=state.s3.lg;build();drawSurf()};
 $('p-a').onchange=e=>{state.s3.auto=e.target.checked;$('a').checked=state.s3.auto};
 $('p-an').onchange=e=>{state.s3.anim=e.target.checked;$('an').checked=state.s3.anim};
 $('p-rc').onchange=e=>{state.s3.showR=e.target.checked;$('rc').checked=state.s3.showR;drawSurf()};

 /* ---- scheda Sezioni (T1.2): Re f e Im f cumulabili, fascio di sezioni parallele. Valori iniziali: Re f acceso come prima, Im f e fascio spenti (resa invariata). Non persistiti. ---- */
 for(const[k,v]of[['re3',true],['im3',false],['pbm',false],['pbn',15],['showSurf',true],['showQP',true],['hid',false]])if(state.s3[k]==null)state.s3[k]=v;
 $('p-re3').checked=state.s3.re3;$('p-im3').checked=state.s3.im3;$('p-pb').checked=state.s3.pbm;$('p-sv').checked=state.s3.showSurf;$('p-qp').checked=state.s3.showQP;$('p-hid').checked=state.s3.hid;beamSync();
 $('p-re3').onchange=e=>{state.s3.re3=e.target.checked;drawSurf()};
 $('p-im3').onchange=e=>{state.s3.im3=e.target.checked;drawSurf()};
 $('p-pb').onchange=e=>{state.s3.pbm=e.target.checked;drawSurf()};
 $('p-sv').onchange=e=>{state.s3.showSurf=e.target.checked;drawSurf()};
 $('p-qp').onchange=e=>{state.s3.showQP=e.target.checked;drawSurf()};
 $('p-hid').onchange=e=>{state.s3.hid=e.target.checked;drawSurf()};
 $('p-pn').oninput=e=>{const v=parseFloat(e.target.value);if(!isFinite(v)||v<5||v>40)return;state.s3.pbn=beamN(v);beamSync();drawSurf()};
 $('p-pn').onchange=e=>{state.s3.pbn=beamN(e.target.value);e.target.value=state.s3.pbn;beamSync();drawSurf()};

 /* ---- Centro della vista 3D: finestra |z − c| ≤ R (o quadrato), c = cx3 + i·cy3. Con «Metà Im z ≥ 0» il centro resta sull'asse reale. ---- */
 function cenSync(){const a=$('p-cx'),b=$('p-cy');if(!a)return;if(document.activeElement!==a)a.value=+state.s3.cx3.toFixed(4);if(document.activeElement!==b)b.value=+state.s3.cy3.toFixed(4);b.disabled=state.s3.half;$('p-c0').disabled=!(state.s3.cx3||state.s3.cy3)}
 $('p-cx').oninput=e=>{const v=parseFloat(e.target.value);if(!isFinite(v))return;state.s3.cx3=Math.max(-CLIM,Math.min(CLIM,v));$('p-c0').disabled=!(state.s3.cx3||state.s3.cy3);build();drawSurf()};
 $('p-cy').oninput=e=>{const v=parseFloat(e.target.value);if(!isFinite(v)||state.s3.half)return;state.s3.cy3=Math.max(-CLIM,Math.min(CLIM,v));$('p-c0').disabled=!(state.s3.cx3||state.s3.cy3);build();drawSurf()};
 $('p-c0').onclick=()=>{state.s3.cx3=state.s3.cy3=0;cenSync();build();drawSurf()};
 cenSync();

 /* ---- persistenza (T4.5): fetta «view.s3»; l'ordine delle fasi lo fissa persist (VIEW_SEQ), i controlli della barra si impostano con gli helper di shared/dom ---- */
 registerPersist('view.s3',{version:2,
  get:()=>({R:state.s3.R,level:state.s3.lv,height:state.s3.hs,offset:state.s3.yoff,domain:state.s3.polar?'polar':'cartesian',halfPlane:state.s3.half,aboveLevel:state.s3.upm,phasePalette:state.s3.pph,bands:state.s3.cont,logHeight:state.s3.lg,realCurves3D:state.s3.showR,autoRotate:state.s3.auto,animate:state.s3.anim,graphics:{smooth:state.s3.gfx.SMO,upperLight:state.s3.gfx.LU,lowerLight:state.s3.gfx.LD,softboxUpper:state.s3.gfx.SXU,softboxLower:state.s3.gfx.SXD,intensity:{spotUpper:state.s3.gfx.IU,softboxUpper:state.s3.gfx.IBU,spotLower:state.s3.gfx.ID,softboxLower:state.s3.gfx.IBD},lightMarkers:state.s3.gfx.LMK,material:['matte','gloss','wireframe'][state.s3.gfx.MAT]},camera:{yaw:state.s3.yaw,pitch:state.s3.pitch,zoom:state.s3.zoom},center3D:{re:state.s3.cx3,im:state.s3.cy3}}),
  set:(o,opt)=>{const rb=!!(opt&&opt.rebuild),ph=opt&&opt.phase;
   switch(ph){
    case 'centro':{const c3=o.center3D;if(c3){if(c3.re!==state.s3.cx3||c3.im!==state.s3.cy3){state.s3.cx3=c3.re;state.s3.cy3=state.s3.half?0:c3.im;if(!rb&&o.R===undefined)build()}}else if(rb){state.s3.cx3=state.s3.cy3=0}cenSync();break}
    case 'range':if(o.R!==undefined){rScale(o.R>10?100:10);setRv(o.R,'v')}else if(rb)h.rebuild();break;
    case 'dominio':if(o.domain!==undefined)sel('dm',o.domain==='polar'?'1':'0');if(o.halfPlane!==undefined&&!$('hf').disabled)ck('hf',o.halfPlane);break;
    case 'barra':sel('up',o.aboveLevel);sel('pp',o.phasePalette);ck('c',o.bands);ck('l',o.logHeight);ck('rc',o.realCurves3D);ck('a',o.autoRotate);ck('an',o.animate);break;
    case 'altezza':if(o.height!==undefined){sl('h',o.height);ev('h','change')}break;
    case 'grafica':if(o.graphics){const q=o.graphics;ck('p-sm',q.smooth);ck('p-lu',q.upperLight);ck('p-ld',q.lowerLight);ck('p-bu',q.softboxUpper);ck('p-bd',q.softboxLower);ck('p-lm',q.lightMarkers);if(q.intensity)for(const[k,id]of[['spotUpper','p-lu-i'],['softboxUpper','p-bu-i'],['spotLower','p-ld-i'],['softboxLower','p-bd-i']])if(q.intensity[k]!==undefined)sl(id,q.intensity[k]);if(q.material)sel('p-mt',q.material)}break;
    case 'quota':if(o.level!==undefined)setLv(o.level);if(o.offset!==undefined){state.s3.yoff=o.offset;$('p-off').value=state.s3.yoff;$('p-offv').textContent=state.s3.yoff.toFixed(2)}if(o.camera){state.s3.yaw=o.camera.yaw;state.s3.pitch=o.camera.pitch;state.s3.zoom=o.camera.zoom}break;
    default:throw new Error('view.s3: fase sconosciuta: '+ph)}}});

 /* ---- gesti sul 3D: tocco (un dito ruota, due dita pizzico, pressione lunga = punto giallo con Bacini di Newton), mouse (trascina ruota, tasto destro/Maiusc sposta, rotella zoom) ---- */
 sc.oncontextmenu=e=>{e.preventDefault();if(h.touchAge()<1500)return;if(rcSeen){rcSeen=false;return}S3.pickProbe(e)};
 const T3=new Map();let t3LP=null,t3D=1;
 const d3=()=>{const[a,b]=[...T3.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
 const PANPX=4;
 /* pan 3D (2.0): raggio schermo -> piano z=0 della scena, in coordinate normalizzate della finestra; il punto afferrato resta sotto il cursore (il centro cx3,cy3 della finestra si sposta di conseguenza e la mesh viene ricampionata) */
 function pan3Move(cx,cy){const n=S3.scr2n(cx,cy);if(!n)return;if(!pan3.n){pan3.n=n;return}const dx=(pan3.n[0]-n[0])*state.s3.R,dy=state.s3.half?0:(pan3.n[1]-n[1])*state.s3.R;state.s3.cx3=Math.max(-CLIM,Math.min(CLIM,state.s3.cx3+dx));state.s3.cy3=Math.max(-CLIM,Math.min(CLIM,state.s3.cy3+dy));pan3.n=n;panDirty=true;cenSync()}
 sc.onpointerdown=e=>{
  rcSeen=false;
  if(e.pointerType==='touch'){h.markTouch();try{sc.setPointerCapture(e.pointerId)}catch(_){}
   T3.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,moved:false});clearTimeout(t3LP);
   if(T3.size===1){drag=[e.clientX,e.clientY];sc.style.cursor='grabbing';
    t3LP=setTimeout(()=>{const p=T3.size===1&&[...T3.values()][0];if(p&&!p.moved){drag=null;if(navigator.vibrate)navigator.vibrate(12);if(state.pl.mode==='new')S3.pickProbe({clientX:p.x,clientY:p.y});pan3={id:[...T3.keys()][0],btn:0,n:S3.scr2n(p.x,p.y),x0:p.x,y0:p.y,moved:false}}},LPMS)}
   else if(T3.size===2){drag=null;pan3=null;t3D=d3()}
   return}
  if(e.button===2||(e.button===0&&e.shiftKey)){rcSeen=e.button===2;sc.setPointerCapture(e.pointerId);pan3={id:e.pointerId,btn:e.button,n:S3.scr2n(e.clientX,e.clientY),x0:e.clientX,y0:e.clientY,moved:false};sc.style.cursor='move';return}
  if(e.button!==0)return;sc.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];sc.style.cursor='grabbing'};
 sc.onpointerup=sc.onpointercancel=e=>{
  if(pan3&&pan3.id===e.pointerId){const o=pan3;pan3=null;sc.style.cursor='grab';if(o.btn===2&&!o.moved&&e.type==='pointerup'&&state.pl.mode==='new')S3.pickProbe(e);if(e.pointerType!=='touch')return}
  if(e.pointerType==='touch'){T3.delete(e.pointerId);clearTimeout(t3LP);if(T3.size===1){const p=[...T3.values()][0];p.moved=true;drag=[p.x,p.y]}else drag=null;sc.style.cursor='grab';return}drag=null;sc.style.cursor='grab'};
 sc.onpointermove=e=>{
  if(pan3&&e.pointerId===pan3.id&&e.pointerType!=='touch'){if(!pan3.moved&&Math.hypot(e.clientX-pan3.x0,e.clientY-pan3.y0)<PANPX)return;pan3.moved=true;pan3Move(e.clientX,e.clientY);return}
  if(e.pointerType==='touch'){const p=T3.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
   if(pan3&&pan3.id===e.pointerId){if(!pan3.moved&&Math.hypot(p.x-pan3.x0,p.y-pan3.y0)<LPPX)return;pan3.moved=true;pan3Move(p.x,p.y);return}
   if(T3.size>=2){const d=d3();state.s3.zoom=Math.max(.5,Math.min(3,state.s3.zoom*d/t3D));t3D=d;S3.markDirty();return}
   if(!p.moved&&Math.hypot(p.x-p.x0,p.y-p.y0)>=LPPX){p.moved=true;clearTimeout(t3LP)}}
  if(!drag)return;state.s3.yaw+=(e.clientX-drag[0])*.01;state.s3.pitch=Math.max(-1.5,Math.min(1.5,state.s3.pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];S3.markDirty()};
 sc.addEventListener('wheel',e=>{e.preventDefault();state.s3.zoom=Math.max(.5,Math.min(3,state.s3.zoom*Math.exp(-e.deltaY*.001)));S3.markDirty()},{passive:false});

 /* ---- qualità grafica 3D (facoltativa, spenta di default; nessun effetto sui calcoli) ---- */
 function syncWire(){
  const wf=state.s3.gfx.MAT===2||state.s3.gfx.MAT===3,ids=['p-sm','p-lu','p-ld','p-bu','p-bd','p-lu-i','p-ld-i','p-bu-i','p-bd-i','p-lm'];
  for(const id of ids){const el=$(id);if(!el)continue;el.disabled=wf||!S3.hasGL()}
  if(wf){if(state.s3.gfx.LMK){state.s3.gfx.LMK=false;const e=$('p-lm');if(e)e.checked=false}}
 }
 $('p-sm').onchange=e=>{state.s3.gfx.SMO=e.target.checked;drawSurf()};
 $('p-mt').onchange=e=>{const v=e.target.value;state.s3.gfx.MAT=v==='wireframe2'?3:v==='wireframe'?2:v==='gloss'?1:0;if(state.s3.gfx.MAT===3)S3.resetDens();syncWire();drawSurf()};
 $('p-lu').onchange=e=>{state.s3.gfx.LU=e.target.checked;drawSurf()};
 $('p-ld').onchange=e=>{state.s3.gfx.LD=e.target.checked;drawSurf()};
 $('p-bu').onchange=e=>{state.s3.gfx.SXU=e.target.checked;drawSurf()};
 $('p-bd').onchange=e=>{state.s3.gfx.SXD=e.target.checked;drawSurf()};
 for(const[id,f]of[['p-lu-i',v=>state.s3.gfx.IU=v],['p-ld-i',v=>state.s3.gfx.ID=v],['p-bu-i',v=>state.s3.gfx.IBU=v],['p-bd-i',v=>state.s3.gfx.IBD=v]])$(id).oninput=e=>{f(+e.target.value);drawSurf()};
 $('p-lm').onchange=e=>{state.s3.gfx.LMK=e.target.checked;drawSurf()};
 return{cenSync,syncWire,dragging:()=>!!drag,takePanDirty:()=>{const d=panDirty;panDirty=false;return d}};
}
