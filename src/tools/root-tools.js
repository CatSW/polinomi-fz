/**
 * tools/root-tools.js — modulo L2: strumenti sul piano di Gauss («Radice dal piano», «Sposta radice», «Cancella radice»).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: i tre strumenti, in mutua esclusione tramite il registro strumenti del kernel; overlay con plane.addOverlay.
 * @reads: poly.*, s3.{lv,R,half,polar,cx3,cy3}, pl.{vcx,vcy,vs,IT}, getAnalysis()  @writes: poly.* (solo setPoly: kind 'root-move' e ripristino)
 * @emits: tool:changed (dal kernel)  @listens: nessuno (DOM e tastiera; il puntatore sul piano arriva da plane.addPointerHandler)
 * Qualità dinamica (T5.1d): possiede DQ {on, scale, iter, ms, ema, n}, scritto solo dal trascinamento di «Sposta radice»; il ponte restituito lo espone con dqOn/itEff/itLabel (legacy → host itEff di plane, dqOn di surface3d, chip).
 * @provides: nessuno  @uses: plane (addOverlay, addPointerHandler, touches, cancelLongPress, toComplex, unitPx)
 * Import: ../core/kernel.js ($, registerTool, enterTool, leaveTool, use), ../core/state.js, ../core/poly-math.js
 * Id DOM posseduti: pickbar, pickmsg, pickok, pickx, movebar, moveok, movex, delbar, delmsg, delok, delx, pl-pick, pl-mv, pl-del, pl-delnote (markup dell'entry)
 * Export: initRootTools(host) -> ponte transitorio per il legacy {syncPl, closeTools, endPick, startPick, pickActive, delActive, toolBusy, dragging, dqOn, itEff, itLabel}
 * host (dal legacy): pc, glc, ed (ponte dell'editor), dpr, glDraw, sbDraw, drawPlan, renderPlan, calc, texts, build, drawSurf, rebuild, full,
 *   setLv, size, syncPl, syncHf, analyze, autoView, cplx, toggleFS, split
 * Il servizio «editor» del contratto non espone bozza/storico: i tre strumenti usano il ponte ed (draft, begin, addAt, touch, degR, edRender, applyDraft, fzText, histUI, snapState, histPush) fino a S9/S11.
 */
import {$, registerTool, enterTool, leaveTool, use} from '../core/kernel.js';
import {state, setPoly, getAnalysis} from '../core/state.js';
import {effDeg, expandPages} from '../core/poly-math.js';

const TAU = Math.PI * 2;
const clonePages = p => p.map(q => ({a: q.a.slice(), m: q.m}));
const getFact = () => getAnalysis().groups;

export function initRootTools(H) {
const {draft, begin, addAt, touch, degR, edRender, applyDraft, fzText, histUI, snapState, histPush} = H.ed;
const pc = H.pc, plane = use('plane'), TP = () => plane.touches(), hz = e => plane.toComplex(e.clientX, e.clientY);
let pickMode = false, delMode = false, moveMode = false, moveSnap = null, moveDirty = false;
let cur = null, pickQuiet = false, moveKeep = false;
const stop = n => { if (cur === n) leaveTool(); };

/* ===== Radice dal piano ===== */
/* scelta di una radice sul piano di Gauss (2.2): tocco/clic = posizione candidata (croce rossa con cerchio tratteggiato), trascinabile; «Conferma» aggiunge, «Annulla» esce.
   Dal piano (nessuna bozza aperta) tutto resta nella vista del piano: la radice si aggiunge con addAt() su una bozza temporanea e si applica con applyDraft(), senza mai aprire il pannello f(z).
   Dal pulsante dell'editor (bozza già aperta) il pannello, nascosto durante la scelta, torna com'era. */
const PKS={own:false,cand:null,drag:null,tap:null,pend:null,timer:0,
 snap:z=>z.map(v=>{v=Math.round(v*100)/100;return v===0?0:v}),
 scr(){const r=pc.getBoundingClientRect(),k=plane.unitPx(),c=PKS.cand;return[r.left+r.width/2+(c[0]-state.pl.vcx)*k,r.top+r.height/2-(c[1]-state.pl.vcy)*k]},
 hit(e,rad){if(!PKS.cand)return false;const q=PKS.scr();return Math.hypot(e.clientX-q[0],e.clientY-q[1])<=rad},
 set(z){PKS.cand=PKS.snap(z);pkUI();H.drawPlan()},
 grab(e){const z=hz(e),c=PKS.cand;PKS.drag={id:e.pointerId,off:[c[0]-z[0],c[1]-z[1]]};pc.style.cursor='grabbing'},
 move(e){const z=hz(e);PKS.set([z[0]+PKS.drag.off[0],z[1]+PKS.drag.off[1]])},
 end(){PKS.drag=null;pc.style.cursor=''},
 far:(t,e)=>Math.hypot(e.clientX-t.x,e.clientY-t.y)>10,
 mouseDown(e){if(!pickMode||e.button!==0||e.shiftKey)return false;if(PKS.hit(e,18)){PKS.tap=null;PKS.grab(e);return true}PKS.tap={id:e.pointerId,x:e.clientX,y:e.clientY};return true},
 mouseMove(e){if(!pickMode)return false;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.move(e);return true}
  const t=PKS.tap;if(t&&t.id===e.pointerId&&PKS.far(t,e))PKS.tap=null;if(e.pointerType!=='touch')pc.style.cursor=PKS.hit(e,18)?'grab':'';return false},
 mouseUp(e){if(!pickMode)return false;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.end();return true}
  const t=PKS.tap;if(!t||t.id!==e.pointerId)return false;PKS.tap=null;if(e.type==='pointerup'&&!PKS.far(t,e))PKS.set(hz(e));return true},
 tDown(e){if(!pickMode)return;if(TP().size>1){PKS.tap=null;PKS.pend=null;clearTimeout(PKS.timer);if(PKS.drag)PKS.end();return}
  PKS.tap={id:e.pointerId,x:e.clientX,y:e.clientY};if(!PKS.hit(e,28))return;PKS.pend={id:e.pointerId};clearTimeout(PKS.timer);
  PKS.timer=setTimeout(()=>{const p=TP().get(e.pointerId);if(PKS.pend&&p&&!p.moved&&TP().size===1){PKS.pend=null;PKS.tap=null;if(navigator.vibrate)navigator.vibrate(12);PKS.grab({clientX:p.x,clientY:p.y,pointerId:e.pointerId})}},plane.longPressMs())},
 tMove(e){if(!pickMode)return false;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.move(e);return true}const t=PKS.tap;if(t&&t.id===e.pointerId&&PKS.far(t,e))PKS.tap=null;return false},
 tUp(e){if(!pickMode)return;clearTimeout(PKS.timer);PKS.pend=null;if(PKS.drag&&PKS.drag.id===e.pointerId){PKS.end();return}
  const t=PKS.tap;PKS.tap=null;if(t&&t.id===e.pointerId&&e.type==='pointerup'&&TP().size===1&&!PKS.hit(e,28))PKS.set(hz(e))}};
function pkUI(){const c=PKS.cand;$('pickmsg').textContent=c?'z = '+H.cplx(c[0],c[1]):'Tocca o clicca sul piano per scegliere la radice';$('pickok').hidden=!c}
function pickEnter(own){const w=$('w3');PKS.own=!!own;PKS.cand=null;PKS.drag=PKS.tap=PKS.pend=null;clearTimeout(PKS.timer);pickMode=true;
 $('coeffs-panel').classList.remove('open');pkUI();$('pickbar').hidden=false;if(H.split()||document.fullscreenElement===w||w.classList.contains('is-fullscreen'))H.toggleFS(w);
 $('plan').scrollIntoView({block:'center',behavior:'smooth'});H.drawPlan();if(!own)H.drawSurf()}
/* esce dalla scelta senza toccare f(z); se partiva dall'editor ne ripristina il pannello, altrimenti non apre nulla */
function pkClose(){pickMode=false;PKS.cand=null;PKS.drag=PKS.tap=PKS.pend=null;clearTimeout(PKS.timer);$('pickbar').hidden=true;pc.style.cursor='';H.drawPlan()}
function pkBack(note,force){$('coeffs-panel').classList.add('open');$('w3').scrollIntoView({block:'nearest',behavior:'smooth'});edRender(note,force);H.drawSurf()}
function pkCancel(){if(!pickMode)return;const own=PKS.own;stop('pick');if(!own&&draft())pkBack()}
function pkOk(){const c=PKS.cand;if(!pickMode||!c)return;const own=PKS.own,z=c.slice();stop('pick');
 if(own){begin();addAt(z);applyDraft();return}
 const D=draft();if(!D)return;if(D.mode!=='root'){const m=$('ed-mode');m.value='root';m.onchange({target:m})}
 if(D.mode!=='root'){pkBack('Forma a radici non disponibile: radice non aggiunta.',true);return}
 pkBack(addAt(z))}
/* «Radice dal piano» (2.2): vincoli invariati (grado totale < 8, nessuna scelta già in corso). Tutta l'operazione resta sul piano di Gauss: se non c'è una bozza di f(z) aperta non si apre né si crea alcun pannello. */
const pickState=()=>{if(pickMode)return'Scelta della radice già in corso';let S;const DR=draft();if(DR)S=DR.mode==='root'||DR.truth==='root'?degR(DR):effDeg(DR.K,DR.KJ);else S=effDeg(state.poly.K,state.poly.KJ);
 if(S>=8)return'Grado massimo (8) raggiunto: non si possono aggiungere radici';if(S<1&&!(DR&&DR.mode==='root'))return'Funzione costante: non ha radici da elencare';return''};
registerTool('pick',{canEnter:()=>!pickState(),
 enter(a){cur='pick';pickEnter(!!(a&&a.own))},
 leave(){cur=null;if(!pickMode)return;if(pickQuiet){pickMode=false;$('pickbar').hidden=true}else pkClose()}});
const startPick=own=>{if(cur==='pick'){pickEnter(!!own);return}enterTool('pick',{own:!!own})};
$('pickok').onclick=pkOk;$('pickx').onclick=pkCancel;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pickMode)pkCancel()});

/* ===== 2.4: Modalità cancellazione radice (piano di Gauss) =====
   Si seleziona una radice (tocco/clic), compare una X blu con contorno nero, «Conferma» cancella. Una radice di molteplicità m>1 perde un'unità (come il cestino dell'editor); il coefficiente direttivo si conserva.
   Non si cancella l'ultima radice: il piano non resta vuoto. Il percorso di applicazione è quello di «Radice dal piano» (bozza temporanea + applyDraft): undo/redo e aggiornamento di tutte le viste invariati. */
const DEL={sel:null,tap:null,
 select(k){if(k<0)return;const z=getAnalysis().roots[k];DEL.sel={k,p:pageOf(k),z:z.slice()};delUI();H.drawPlan()},
 mouseDown(e){if(!delMode||e.button!==0||e.shiftKey)return false;DEL.select(rootAt(e,20));return true},
 mouseMove(e){if(delMode&&e.pointerType!=='touch')pc.style.cursor=rootAt(e,20)>=0?'pointer':'';return false},
 tDown(e){if(!delMode)return;DEL.tap=TP().size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;plane.cancelLongPress()},
 tMove(e){const t=DEL.tap;if(delMode&&t&&t.id===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>10)DEL.tap=null},
 tUp(e){if(!delMode)return;const t=DEL.tap;DEL.tap=null;if(t&&t.id===e.pointerId&&e.type==='pointerup'&&TP().size===1)DEL.select(rootAt(e,28))}};
const delWhy=()=>draft()?'Chiudi prima l’editor f(z): ha una bozza aperta':getAnalysis().roots.length<2?'Resta una sola radice: non si può cancellare. Puoi spostarla, oppure aggiungerne una nuova e poi cancellare quella che non serve più':pickMode?'Scelta di una radice in corso':'';
function delUI(){const s=DEL.sel;$('delmsg').textContent=s?'Confermi la cancellazione della radice in '+H.cplx(s.z[0],s.z[1])+'?':'Seleziona una radice da cancellare';$('delok').disabled=!s}
function delEnter(){DEL.sel=null;DEL.tap=null;delMode=true;delUI();$('delbar').hidden=false;$('plan-panel').classList.remove('open');$('plan').scrollIntoView({block:'center',behavior:'smooth'});histUI();H.drawPlan()}
function delClose(){const was=delMode;delMode=false;DEL.sel=null;DEL.tap=null;$('delbar').hidden=true;if(was){pc.style.cursor='';histUI();H.drawPlan()}}
function delOk(){const s=DEL.sel;if(!delMode||!s)return;const F=getFact(),q0=F&&F[s.p];
 if(draft()||getAnalysis().roots.length<2||!q0||q0.a[0]!==s.z[0]||q0.a[1]!==s.z[1]){stop('delete');return}
 stop('delete');const D=begin(),p=s.p,q=D.pages[p];
 if(q.m>1)q.m--;else D.pages.splice(p,1);
 touch('root');applyDraft()}
registerTool('delete',{canEnter:()=>!delWhy(),
 enter(){cur='delete';delEnter()},
 leave(){cur=null;delClose()}});
const delStart=()=>{if(delWhy())return;if(cur==='delete'){delEnter();return}enterTool('delete')};
$('pl-del').onclick=delStart;$('delok').onclick=delOk;$('delx').onclick=()=>stop('delete');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&delMode)stop('delete')});

/* ===== Sposta radice (piano di Gauss): trascinamento diretto di una radice con anteprima adattiva ===== */
/* Parametri sperimentali dell'anteprima: servono misure su PC e cellulare per tararli. */
const RDQ={iter:10,scale0:.5,minScale:.25,maxScale:.75,slow:26,fast:19,minInt3:90,maxInt3:900};
/* qualità dinamica dell'anteprima (T5.1d, era nel legacy): on = trascinamento in corso; scale/iter = risoluzione e iterazioni dell'anteprima; ms/ema/n = misura dei frame. Valori iniziali identici a prima (.5 e 10 = RDQ.scale0 e RDQ.iter). */
const DQ={on:false,scale:RDQ.scale0,iter:RDQ.iter,ms:0,ema:0,n:0};
const itEff=()=>DQ.on?Math.min(state.pl.IT,DQ.iter):state.pl.IT;
const itLabel=()=>DQ.on?`anteprima ${Math.round(DQ.scale*100)}% · ${itEff()} iter · ${DQ.ms.toFixed(0)} ms/frame`:`${state.pl.IT} iterazioni`;
const RD={on:false,p:-1,id:null,off:[0,0],tgt:[0,0],raf:0,pend:null,timer:0,lvSaved:2,t3:0,int3:RDQ.minInt3,lastTs:0,frames:0,sumDt:0,n3:0,sum3:0};
const setGLScale=sc=>{const k=Math.max(sc,96/Math.min(pc.width,pc.height)),w=Math.round(pc.width*k),h=Math.round(pc.height*k);if(H.glc.width!==w||H.glc.height!==h){H.glc.width=w;H.glc.height=h;H.glDraw()}};
function rootScreen(k){const r=pc.getBoundingClientRect(),z=getAnalysis().roots[k],q=plane.unitPx();return[r.left+r.width/2+(z[0]-state.pl.vcx)*q,r.top+r.height/2-(z[1]-state.pl.vcy)*q]}
function rootAt(e,rad){let b=-1,bd=rad;for(let k=0;k<getAnalysis().roots.length;k++){const s=rootScreen(k),d=Math.hypot(e.clientX-s[0],e.clientY-s[1]);if(d<=bd){bd=d;b=k}}return b}
const pageOf=k=>{let s=0;for(let i=0;i<getAnalysis().groups.length;i++){s+=getAnalysis().groups[i].m;if(k<s)return i}return -1};
function rootsOutside3D(){for(const r of getAnalysis().roots){const dx=r[0]-state.s3.cx3,dy=r[1]-state.s3.cy3;if(state.s3.half&&dy<-1e-12)return true;if(state.s3.polar){if(Math.hypot(dx,dy)>state.s3.R+1e-9)return true}else if(Math.abs(dx)>state.s3.R+1e-9||Math.abs(dy)>state.s3.R+1e-9)return true}return false}
function restoreMoveSnap(st){if(!st)return;{const pg=st.pages?clonePages(st.pages):null;setPoly({K:st.K,KJ:st.KJ},{history:false,source:'legacy:move-restore',seed:pg?{groups:pg,lead:st.A.slice()}:null})}H.syncHf();fzText();H.analyze();H.full()}
function exitMove(){if(RD.on)endDrag();RD.pend=null;clearTimeout(RD.timer);pc.style.cursor='';moveMode=false;moveSnap=null;moveDirty=false;$('movebar').hidden=true;$('moveok').hidden=true;histUI();H.drawPlan()}
function moveEnter(){if(RD.on)endDrag();moveSnap=snapState();moveDirty=false;moveMode=true;$('movebar').hidden=false;$('moveok').hidden=true;$('movex').hidden=false;pc.style.cursor='';histUI();H.drawPlan()}
function moveConfirm(){if(!moveMode)return;if(RD.on)endDrag();const pre=moveSnap;const needAR=rootsOutside3D();moveKeep=true;try{stop('move')}finally{moveKeep=false}if(needAR)H.autoView();if(pre)histPush(pre,needAR?{camera:false}:null)}
function startDrag(e,k){const p=pageOf(k);if(p<0)return false;const z=hz(e),a=getAnalysis().groups[p].a;
 Object.assign(RD,{on:true,p,id:e.pointerId,off:[a[0]-z[0],a[1]-z[1]],tgt:a.slice(),lvSaved:state.s3.lv,t3:0,int3:RDQ.minInt3,lastTs:0,frames:0,sumDt:0,n3:0,sum3:0,scale0:RDQ.scale0});
 DQ.on=true;DQ.scale=RDQ.scale0;DQ.ms=0;DQ.ema=0;DQ.n=0;setGLScale(DQ.scale);pc.style.cursor='grabbing';schedule();return true}
const schedule=()=>{if(!RD.raf)RD.raf=requestAnimationFrame(dragFrame)};
/* aggiorna la radice trascinata e, di conseguenza, coefficienti e analisi: i coefficienti si ottengono per espansione del prodotto (nessun solver per le radici) */
function applyTarget(){const a=getAnalysis().groups[RD.p].a;if(a[0]!==RD.tgt[0]||a[1]!==RD.tgt[1]){moveDirty=true;const ok=$('moveok');if(ok)ok.hidden=false}a[0]=RD.tgt[0];a[1]=RD.tgt[1];const[Kr,Ki]=expandPages(getAnalysis().groups,getAnalysis().lead);/* parità col monolite: il trascinamento muta in-place l'analisi corrente (a=FACT[..].a); S8 passerà a root-tools */
  setPoly({K:Kr,KJ:Ki},{history:false,kind:'root-move',source:'legacy:root-move',seed:{groups:clonePages(getAnalysis().groups),lead:getAnalysis().lead.slice()}});H.syncHf();H.analyze();fzText()}
function dragFrame(ts){RD.raf=0;if(!RD.on)return;const t0=performance.now(),hf=state.s3.half;applyTarget();H.calc();H.texts();H.renderPlan();H.sbDraw();
 let did3=false;if(state.s3.half!==hf||t0-RD.t3>=RD.int3){const b0=performance.now();H.build();H.drawSurf();const c=performance.now()-b0;RD.int3=Math.min(RDQ.maxInt3,Math.max(RDQ.minInt3,c*4));RD.t3=performance.now();RD.n3++;RD.sum3+=c;did3=true}
 const dt=RD.lastTs?ts-RD.lastTs:0;RD.lastTs=ts;
 if(!did3&&dt>0&&dt<150){RD.frames++;RD.sumDt+=dt;DQ.ema=DQ.ema?DQ.ema*.8+dt*.2:dt;DQ.ms=DQ.ema;
  if(++DQ.n>=6){if(DQ.ema>RDQ.slow&&DQ.scale>RDQ.minScale){DQ.scale=Math.max(RDQ.minScale,DQ.scale*.8);setGLScale(DQ.scale);DQ.n=0}else if(DQ.ema<RDQ.fast&&DQ.scale<RDQ.maxScale){DQ.scale=Math.min(RDQ.maxScale,DQ.scale*1.15);setGLScale(DQ.scale);DQ.n=0}}}}
/* al rilascio: ripristina risoluzione e iterazioni dell'utente e produce il rendering finale completo */
function endDrag(){if(!RD.on)return;RD.on=false;cancelAnimationFrame(RD.raf);RD.raf=0;applyTarget();const sc=DQ.scale,ema=DQ.ema;DQ.on=false;H.glc.width=pc.width;H.glc.height=pc.height;pc.style.cursor='';
 {const q0=pc.parentNode.getBoundingClientRect();if(Math.round(q0.width*H.dpr())!==pc.width||Math.round(q0.height*H.dpr())!==pc.height)H.size()}
 H.rebuild();if(state.s3.lv!==RD.lvSaved){H.setLv(Math.min(RD.lvSaved,+$('lv').max));H.full()}H.syncPl();
 window.__lastDrag={frames:RD.frames,avgFrameMs:RD.frames?+(RD.sumDt/RD.frames).toFixed(1):null,finalScale:+sc.toFixed(2),previewIter:RDQ.iter,userIter:state.pl.IT,builds3D:RD.n3,avgBuild3DMs:RD.n3?+(RD.sum3/RD.n3).toFixed(1):null};console.info('Sposta radice',window.__lastDrag)}
Object.assign(RD,{
 mouseDown(e){if(!moveMode||e.button!==0||e.shiftKey)return false;const k=rootAt(e,18);return k>=0&&startDrag(e,k)},
 mouseMove(e){if(RD.on&&RD.id===e.pointerId){const z=hz(e);RD.tgt=[z[0]+RD.off[0],z[1]+RD.off[1]];schedule();return true}if(moveMode&&e.pointerType!=='touch')pc.style.cursor=rootAt(e,18)>=0?'grab':'';return false},
 mouseUp(e){if(RD.on&&RD.id===e.pointerId){endDrag();return true}return false},
 tDown(e){if(!moveMode)return;if(TP().size>1){RD.pend=null;clearTimeout(RD.timer);if(RD.on)endDrag();return}
  const k=rootAt(e,28);if(k<0)return;plane.cancelLongPress();RD.pend={id:e.pointerId};clearTimeout(RD.timer);
  RD.timer=setTimeout(()=>{const p=TP().get(e.pointerId);if(RD.pend&&p&&!p.moved&&TP().size===1){RD.pend=null;if(navigator.vibrate)navigator.vibrate(12);startDrag({clientX:p.x,clientY:p.y,pointerId:e.pointerId},k)}},plane.longPressMs())},
 tMove(e){if(RD.on&&RD.id===e.pointerId){const z=hz(e);RD.tgt=[z[0]+RD.off[0],z[1]+RD.off[1]];schedule();return true}return false},
 tUp(e){if(RD.pend&&RD.pend.id===e.pointerId){RD.pend=null;clearTimeout(RD.timer)}if(RD.on&&RD.id===e.pointerId)endDrag()}});
registerTool('move',{canEnter:()=>!!getAnalysis().roots.length,
 enter(){cur='move';moveEnter()},
 leave(){cur=null;if(!moveMode)return;if(RD.on)endDrag();const snap=moveSnap,keep=moveKeep;exitMove();if(snap&&!keep)restoreMoveSnap(snap)}});
use('plane').addOverlay(function(pg,hh){if(!moveMode)return;const{w,h,u}=hh,pp=hh.pp||Math.min(w,h)/(2*state.pl.vs),X=hh.X||(x=>w/2+(x-state.pl.vcx)*pp),Y=hh.Y||(y=>h/2-(y-state.pl.vcy)*pp),done=[];
 getAnalysis().roots.forEach((r,k)=>{if(done.some(q=>q[0]===r[0]&&q[1]===r[1]))return;done.push(r);const x=X(r[0]),y=Y(r[1]);if(x<-30||y<-30||x>w+30||y>h+30)return;const act=RD.on&&pageOf(k)===RD.p;
  pg.save();pg.setLineDash(act?[]:[4*u,3*u]);pg.lineWidth=(act?2.5:1.5)*u;pg.strokeStyle=act?'#ffd400':'#fff';pg.beginPath();pg.arc(x,y,(act?17:14)*u,0,TAU);pg.stroke();pg.restore()})});
use('plane').addOverlay(function(pg,hh){if(!pickMode||!PKS.cand)return;const w=hh.w,h=hh.h,u=hh.u,pp=Math.min(w,h)/(2*state.pl.vs),x=w/2+(PKS.cand[0]-state.pl.vcx)*pp,y=h/2-(PKS.cand[1]-state.pl.vcy)*pp,L=10*u,W=2.5*u;
 pg.save();pg.setLineDash([4*u,3*u]);pg.lineWidth=1.5*u;pg.strokeStyle='#fff';pg.beginPath();pg.arc(x,y,14*u,0,TAU);pg.stroke();pg.setLineDash([]);pg.lineCap='butt';
 pg.strokeStyle='#000';pg.lineWidth=W+2*u;pg.beginPath();pg.moveTo(x-L-u,y);pg.lineTo(x+L+u,y);pg.moveTo(x,y-L-u);pg.lineTo(x,y+L+u);pg.stroke();
 pg.strokeStyle='#ff1f1f';pg.lineWidth=W;pg.beginPath();pg.moveTo(x-L,y);pg.lineTo(x+L,y);pg.moveTo(x,y-L);pg.lineTo(x,y+L);pg.stroke();pg.restore()});
use('plane').addOverlay(function(pg,hh){const s=DEL.sel;if(!delMode||!s)return;const w=hh.w,h=hh.h,u=hh.u,pp=Math.min(w,h)/(2*state.pl.vs),x=w/2+(s.z[0]-state.pl.vcx)*pp,y=h/2-(s.z[1]-state.pl.vcy)*pp,L=11*u,W=3*u;
 pg.save();pg.lineCap='butt';pg.strokeStyle='#000';pg.lineWidth=W+2.4*u;pg.beginPath();pg.moveTo(x-L-u,y-L-u);pg.lineTo(x+L+u,y+L+u);pg.moveTo(x+L+u,y-L-u);pg.lineTo(x-L-u,y+L+u);pg.stroke();
 pg.strokeStyle='#1f6bff';pg.lineWidth=W;pg.beginPath();pg.moveTo(x-L,y-L);pg.lineTo(x+L,y+L);pg.moveTo(x+L,y-L);pg.lineTo(x-L,y+L);pg.stroke();pg.restore()});
$('pl-pick').onclick=()=>{if(pickState())return;$('plan-panel').classList.remove('open');startPick(!draft())};
$('pl-mv').onclick=()=>{$('plan-panel').classList.remove('open');if(cur==='move'){if(getAnalysis().roots.length)moveEnter()}else enterTool('move')};
$('movex').onclick=()=>stop('move');$('moveok').onclick=()=>moveConfirm();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&moveMode&&!pickMode)stop('move')});

/* ---- sincronizzazione dei pulsanti del pannello piano (chiamata dal legacy dopo syncPl) ---- */
function syncUI(){$('pl-mv').disabled=!getAnalysis().roots.length;
 const why=pickState(),b=$('pl-pick');b.disabled=!!why;
 b.title=why||(draft()&&draft().mode==='root'?'Sceglie la nuova radice cliccando sul piano di Gauss':'Apre l’editor f(z) in «Forma a radici» e sceglie la nuova radice cliccando sul piano di Gauss');
 const w=delWhy(),bd=$('pl-del'),n=$('pl-delnote');bd.disabled=!!w;bd.title=w||'Seleziona sul piano una radice da cancellare';const lastOnly=!draft()&&getAnalysis().roots.length<2&&!pickMode;n.hidden=!lastOnly;n.textContent=lastOnly?'Resta una sola radice: non si può cancellare, ma si può spostare o si può aggiungerne una nuova e poi cancellare quella che non serve più.':''}

plane.addPointerHandler({
 mouseDown:e=>DEL.mouseDown(e)||PKS.mouseDown(e)||RD.mouseDown(e),
 mouseMove:e=>DEL.mouseMove(e)||PKS.mouseMove(e)||RD.mouseMove(e),
 mouseUp:e=>PKS.mouseUp(e)||RD.mouseUp(e),
 touchDown:e=>{RD.tDown(e);PKS.tDown(e);DEL.tDown(e)},
 touchMove:e=>{DEL.tMove(e);return RD.tMove(e)||PKS.tMove(e)},
 touchUp:e=>{RD.tUp(e);PKS.tUp(e);DEL.tUp(e)},
 blocksProbe:()=>pickMode||delMode});
return{
 syncPl:syncUI,
 closeTools:()=>{stop('delete');stop('move')},
 endPick:()=>{if(cur==='pick'){pickQuiet=true;try{leaveTool()}finally{pickQuiet=false}}},
 startPick,
 pickActive:()=>pickMode,delActive:()=>delMode,toolBusy:()=>pickMode||delMode||moveMode,dragging:()=>RD.on,dqOn:()=>DQ.on,itEff,itLabel}}
