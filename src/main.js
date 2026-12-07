/**
 * main.js — bootstrap L3: collega i moduli, esegue il loop di disegno e la sequenza di avvio.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: contenuto dell'ex src/legacy.js, rinominato senza modifiche in T5.1e1 (dimensioni dei canvas, testi, didascalie, orchestrazione full/rebuild, loop, osservatori, avvio da initGL a loadHash).
 *   Host e ponti transitori verso i moduli, e il servizio di transizione per le fette di persistenza, spariscono nei sotto-task successivi di T5.1e.
 * @reads: state (poly, s3, pl, sec) e analisi  @writes: valori iniziali di s3 e pl, poly via setPoly, vista del piano (resetView), rotazione automatica del 3D, sec.SECV
 * @emits: nessuno  @listens: view:applied
 * @provides: servizio di transizione per le fette di persistenza (transitorio)  @uses: panel3d, persist, plane, layout, editor
 * Import: editor, root-tools, poly-math, readout, palette, basin-color, surface3d, overlay2d, panel, state, kernel, persist, layout, section, plane
 * Id DOM posseduti: dimensioni dei canvas plan, planGL, surf, surfBG, surfGL, rl; controlli gl, vi, fsp, fsr, ed-exp, shr, rfs-pos, p-sc, pl-sc; didascalie figcaption
 * Export: nessuno (script di avvio caricato dall'entry)
 * Test: tests/unit/*.test.mjs (alcuni ne leggono il testo), tests/e2e/*.py
 */
import {initEditor} from './editor/editor.js';
import {initRootTools} from './tools/root-tools.js';
import {F as evalF} from './core/poly-math.js';
import {cP,curItems,curHTML,fmt} from './text/readout.js';
import {PH} from './shared/palette.js';
import {PALTIP,bcols as bcolsOf,colorAt as colorAtOf} from './shared/basin-color.js';
import {legacyBridge as S3} from './views/surface3d/surface3d.js';
import {initOverlay2d} from './views/surface3d/overlay2d.js';
import {initPanel} from './views/surface3d/panel.js';
import {state,setPoly,getAnalysis} from './core/state.js';
import {use,mountView,provide,bus} from './core/kernel.js';
import {APPV,initPersist} from './persist/persist.js';
import {initLayout} from './layout/layout.js';
import {legacyBridge as SB} from './views/section/section.js';
import {legacyBridge as PB} from './views/plane/plane.js';
/* T2.3: stato → state.*; poly scritto solo da setPoly; analisi da getAnalysis(). T3.1: la sezione (stato, disegno, asse reale) vive in views/section; qui SB = ponte transitorio. T3.2: base del piano (GL, griglia, etichette, radici) in views/plane; qui PB = ponte transitorio, gli strumenti si agganciano con addOverlay. */

/* T5.1d: DQ (qualità dinamica dell'anteprima di «Sposta radice») è di tools/root-tools.js; qui RT.dqOn(), RT.itEff() e RT.itLabel(). */
const $=id=>document.getElementById(id),TAU=Math.PI*2,RED='#ff1a1a',CGRN='#2ca02c',ZM=1.26;
const LS0=81;/* 2.6: posizione iniziale (0–100) degli slider di intensità: corrisponde all'intensità fissa della 2.5 */
let AV=-1,HOLDV=false,AHOLD=false;
setPoly({K:[-1,0,0,1,0,0,0,0,0],KJ:[0,0,0,0,0,0,0,0,0]},{history:false,source:'legacy:init'});
Object.assign(state.s3,{R:1.8,hs:1,cont:true,lg:true,auto:false,anim:false,upm:'gh',lv:2,polar:true,half:false,showR:true,pph:'att'});
Object.assign(state.s3.gfx,{SMO:false,LU:false,LD:false,SXU:false,SXD:false,IU:LS0,ID:LS0,IBU:LS0,IBD:LS0,LMK:false,MAT:0});
Object.assign(state.pl,{START:[.55,.85],mode:'dom',IT:20,pbs:'att'});
const CLIM=1e6;
let dpr=1,PN=null;
Object.assign(state.s3,{yaw:-.7,pitch:.85,zoom:1,cx3:0,cy3:0,yoff:0});
Object.assign(state.pl,{probe:[.55,.85],vcx:0,vcy:0,vs:1.8});
const pc=$('plan'),glc=$('planGL'),sc=$('surf'),rl=$('rl'),pg=pc.getContext('2d'),sb=$('surfBG'),sgl=$('surfGL'),rg=rl.getContext('2d');
mountView('plane',$('wp'),{state,host:{build:()=>build(),full:()=>full(),rebuild:()=>rebuild(),css:v=>css(v),itEff:()=>RT.itEff(),pre:()=>SB.pre(),section:(c,p,X,Y,u)=>SB.drawPlan(c,p,X,Y,u),drawSurf:()=>drawSurf(),renderPlan:()=>renderPlan(),syncPl:()=>syncPl(),vistaIntera:()=>vistaIntera(),chip:()=>chip(),markTouch:()=>{lastTouch=Date.now()}}});
mountView('surface3d',$('w3'),{state,host:{drawSurf2D:ph=>OV.drawSurf2D(ph),colorAt:(x,y)=>colorAt(x,y),setLv:v=>use('panel3d').setLevel(v),size:()=>size(),setGL3:(on,why)=>OV.setGL3(on,why),probeUpdate:()=>probeUpdate(),dqOn:()=>RT.dqOn(),holdv:()=>HOLDV}});
/* T5.1d: drawSurf2D (fasi bg/fg), refCirc, setGL3 e il caricamento del ripiego Canvas 2D sono in views/surface3d/overlay2d.js; il legacy gli passa le parti di altre viste. */
const OV=initOverlay2d({pre:()=>SB.pre(),draw3:(...a)=>SB.draw3(...a),getPath:()=>PB.getPath(),isDot:()=>PB.isDot(),css:v=>css(v),dpr:()=>dpr,syncWire:()=>{if(PN)PN.syncWire()}});
/* T3.3: mesh, camera, WebGL2, luci, pick e offset in views/surface3d; qui S3 = ponte transitorio. T3.4: il riempimento Canvas 2D è in views/surface3d/fallback2d.js (import() solo senza WebGL2); pannello e gesti 3D in views/surface3d/panel.js (qui PN). T5.1d: drawSurf2D (fasi bg/fg, comuni a WebGL2 e Canvas 2D), refCirc e setGL3 sono in views/surface3d/overlay2d.js (qui OV). */
function build(){S3.build()}function drawSurf(){S3.drawSurf()}function setOff(v){S3.setOff(v)}function calibOff(){return S3.calibOff()}
const CC={},css=v=>CC[v]||(CC[v]=getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#777');
const tr=a=>{a=a.slice();while(a.length>1&&Math.abs(a[0])<1e-12)a.shift();return a};
const F=(x,y)=>{const p=state.poly;return evalF(p.K,p.KJ,x,y)};

for(const id of['pp','p-pp','pl-pp'])$(id).title=PALTIP;
/* continuità 0°/360° e assenza di salti nelle tre nuove palette (diagnostica in console, nessun effetto sui calcoli) */
for(const k of['rb','gy']){const P=PH[k];let j=0;for(let i=0;i<32;i++)j=Math.max(j,Math.hypot(...P[i+1].map((v,c)=>v-P[i][c])));if(Math.hypot(...P[32].map((v,c)=>v-P[0][c]))>1e-9||j>.3)console.warn('Palette '+k+': salto di colore',j)}
const bcols=()=>bcolsOf(state.pl.pbs,getAnalysis().roots.length);
/* T5.1d: pcol, bcols (calcolo), colorAt e PALTIP sono in shared/basin-color.js (L0, dati come argomenti); qui solo il passaggio dello stato. */
const colorAt=(x,y)=>colorAtOf({K:state.poly.K,KJ:state.poly.KJ,roots:getAnalysis().roots,mode:state.pl.mode,pph:state.s3.pph,pbs:state.pl.pbs},x,y);
function renderPlan(){PB.glDraw();drawPlan();chip()}
/* 1.9: il piano non è più necessariamente quadrato (schermo intero): vs = semi-estensione del lato corto; px per unità = lato corto/(2·vs) */
const hasMouse=()=>!!(window.matchMedia&&matchMedia('(any-hover:hover)').matches);
function chip(){const z=state.s3.R/state.pl.vs;$('gpuv').textContent=(PB.hasGL()?'GPU WebGL2':PB.glErr())+` · zoom ×${z.toFixed(z<100?1:0)} · ${RT.itLabel()}`;
 let s='Cursore: ?';const hv=PB.hover(),q=hv||(PB.isDot()&&!hasMouse()?state.pl.probe:null);$('curp').classList.toggle('on',!!q&&!hv);if(q){const a=curItems(q[0],q[1],F(q[0],q[1]),0);if(a)s=curHTML(a)}$('chipv').innerHTML=s;eolFix($('chipv'))}
/* Vista 3D accelerata (WebGL2): vedi views/surface3d/surface3d.js. */

/* 1.8: il «·» finale di una riga che va a capo viene nascosto (visibility: la larghezza resta, quindi l'a capo non cambia); vale per tutte le presentazioni del readout */
function eolFix(el){if(!el||el.offsetParent===null)return;const it=el.querySelectorAll('.it');for(let i=0;i<it.length-1;i++){const sp=it[i].querySelector('.sp');if(sp)sp.style.visibility=it[i+1].offsetTop>it[i].offsetTop+2?'hidden':''}}
const eolAll=()=>{eolFix($('chipv'));eolFix($('rcur'));eolFix($('rcur2'))};
const CUR_GH=curHTML(['z = -1.53e32 − 1.53e32i','|z| = 1.53e32','arg z = -179.9°','Re f(z) = -1.53e32','Im f(z) = -1.53e32','|f(z)| = 1.53e32','arg f(z) = non definita']);
let fsDown=!!(window.matchMedia&&matchMedia('(any-hover:hover)').matches);
function drawPlan(){PB.drawPlan()}
/* 2.2: pannello Radici, solo rappresentazione. Al massimo 4 decimali (gradi: 1), zeri finali eliminati, «-0» mai mostrato; il calcolo resta in doppia precisione. */
const nT=(v,d=4)=>{let t=+v.toFixed(d);if(t===0)t=0;return String(t)};
const cplx=(x,y)=>`${nT(x)} ${y<0&&nT(y)!=='0'?'−':'+'} ${nT(Math.abs(y))}i`;
const fmtR=c=>c[1]===0?nT(c[0]):cplx(c[0],c[1]);
const polR=(x,y)=>{const t=Math.atan2(y,x);return`r = ${nT(Math.hypot(x,y))}, θ = ${nT(t*180/Math.PI,1)}° (${nT(t/Math.PI)}π)`};
function texts(){const bc=bcols();$('roots').innerHTML=getAnalysis().roots.length?getAnalysis().roots.map((r,k)=>`<div><span class="dot" style="background:${state.pl.mode==='new'?`rgb(${bc[k%8].map(v=>Math.round(v*255))})`:RED}"></span>z<sub>${k}</sub> = ${fmtR(r)}${r[1]===0?' (reale)':''}<br><span style="color:var(--mut);margin-left:16px">${polR(r[0],r[1])}</span></div>`).join(''):'Nessuna radice.';
 const n=getAnalysis().roots.length,nc=getAnalysis().crit.values.length?getAnalysis().crit.values.map(v=>v.toFixed(3)).join(', '):'—';
 $('reg').innerHTML=`<b>Grado ${n}.</b> Valori critici di |f| (sella): ${nc}. `+(!getAnalysis().crit.values.length?'':state.s3.lv<getAnalysis().crit.values[0]-.005?`<b>|f| sotto il primo valore critico:</b> ${n} curve chiuse separate, una per radice.`:state.s3.lv>getAnalysis().crit.values[getAnalysis().crit.values.length-1]+.005?'<b>|f| sopra l’ultimo valore critico:</b> una sola curva chiusa che racchiude tutte le radici.':getAnalysis().crit.values.some(v=>Math.abs(v-state.s3.lv)<.005)?'<b>|f| è un valore critico:</b> due curve si toccano in una sella.':'<b>|f| intermedio:</b> alcune curve si sono già fuse, altre no.')}
const probeUpdate=()=>PB.probeUpdate();
const full=()=>{analyze();PB.calc();texts();SB.pre();SB.sync();renderPlan();drawSurf();SB.draw()},fullLv=()=>{texts();renderPlan();drawSurf()};
const rebuild=()=>{analyze();build();full()};
function size(){dpr=Math.min(2,window.devicePixelRatio||1);SB.setDpr(dpr);PB.setDpr(dpr);S3.setDpr(dpr);{const q0=pc.parentNode.getBoundingClientRect(),w=Math.round(q0.width*dpr),h=Math.round(q0.height*dpr);pc.width=glc.width=w;pc.height=glc.height=h}const q=sc.getBoundingClientRect();sc.width=Math.round(q.width*dpr);sc.height=Math.round(q.height*dpr);sb.width=sgl.width=sc.width;sb.height=sgl.height=sc.height;
 const rw=Math.round(rl.getBoundingClientRect().width*dpr);rl.width=rw;rl.height=Math.round(rl.getBoundingClientRect().height*dpr)||rw;if(S3.hasMesh()){build();full()}}
const resetView=()=>{state.pl.vcx=state.pl.vcy=0;state.pl.vs=state.s3.R;PB.stopTween();state.sec.rx=null};
/* ===== Coefficienti complessi, conversioni, nuovo editor di f(z) (bozza + conferma) ===== */
const syncHf=()=>use('panel3d').syncHf();
function analyze(){const v=state.poly.version;if(AV===v)return;AV=v;if(!AHOLD)SB.yForget();getAnalysis()}

/* T4.1: l'editor di f(z) (bozza, modalità, conferma, Undo/Redo, riga f(z)) vive in editor/editor.js; qui ED = ponte transitorio. T4.2: gli strumenti sul piano (pick, sposta, cancella) vivono in tools/root-tools.js; qui RT = ponte transitorio. T4.3: JSON, link #v= e Condividi vivono in persist/persist.js; qui il legacy fornisce solo il ponte «legacyView» (T4.5). */
const ED=initEditor({cP:v=>cP(v),fmt:c=>fmt(c),viewState:()=>use('persist').viewState(),normView:v=>use('persist').normView(v),applyView:(o,r)=>use('persist').applyView(o,r),parseCfg:t=>use('persist').parseCfg(t),
 autoView:()=>autoView(),applyHold:()=>applyHold(),holdY:()=>{SB.yHold();AHOLD=true},buildHeld:()=>{try{HOLDV=true;build()}finally{HOLDV=false;AHOLD=false}},
 syncHf:()=>syncHf(),analyze:()=>analyze(),sbReset:()=>SB.reset(),drawSurf:()=>drawSurf(),
 closeTools:()=>RT.closeTools(),endPick:()=>RT.endPick(),
 startPick:own=>RT.startPick(own),pickActive:()=>RT.pickActive(),toolBusy:()=>RT.toolBusy(),dragging:()=>RT.dragging()});
const{draft,isZeroF,edStatus,draftCfg,fzText}=ED;
/* ---- Nuova finestra R e quota |f| iniziale alla conferma di una nuova f(z) ---- */
function autoView(){state.s3.cx3=state.s3.cy3=0;cenSync();let m=0;for(const r of getAnalysis().roots)m=Math.max(m,Math.hypot(r[0],r[1]));for(const p of getAnalysis().crit.realExtrema)m=Math.max(m,Math.abs(p.x));
 const setR=v=>{$('r').value=v;$('r').dispatchEvent(new Event('input',{bubbles:true}))};
 setR(Math.max(.5,Math.min(10,m>0?Math.ceil(m*13)/10:1.6)));
 const cv=getAnalysis().crit.values.length?Math.max(...getAnalysis().crit.values):0;
 for(let i=0;i<8&&state.s3.R<10&&+$('lv').max<=cv*1.02;i++)setR(Math.min(10,Math.round(state.s3.R*13)/10));   // la quota deve poter stare sopra l’ultimo valore critico
 use('panel3d').setLevel((cv+S3.mmax())/2);full();setOff(calibOff())}
/* ---- Salvataggio/caricamento JSON e link condivisibili (versione 1.1; superficie 3D WebGL dalla 1.2) ---- */
$('rdm').textContent='Guida - Ver. '+APPV;
/* T4.5: persistenza = fette per modulo (editor: «f»; panel, plane, section, layout: «view.*»); ordine di applicazione e codec in persist/persist.js. Il legacy tiene solo il ponte transitorio «legacyView» (controlli e funzioni che i moduli non possiedono ancora) e, a vista applicata, ridisegna. */
{const ev=(id,t)=>$(id).dispatchEvent(new Event(t,{bubbles:true})),sl=(id,v)=>{$(id).value=v;ev(id,'input')},
 ck=(id,v)=>{if(v===undefined||$(id).checked===v)return;$(id).checked=v;ev(id,'change')},sel=(id,v)=>{if(v===undefined||$(id).value===v)return;$(id).value=v;ev(id,'change')};
 provide('legacyView',{ev,sl,ck,sel,planViewSet:()=>{state.sec.rx=null}})}
bus.on('view:applied',()=>{syncPl();full()});
initPersist({draft,draftCfg,edStatus,isZeroF,autoView:()=>autoView(),
 textFallback:(D,t,m)=>{const ta=$('ed-txt');ta.value=t;D.text=t;D.txtEdit=false;ta.focus();ta.select();edStatus(m)}});
const LY=initLayout({size:()=>size(),share:()=>use('persist').share()});
const toggleFS=el=>LY.toggleFS(el);
$('ed-exp').onclick=()=>use('persist').exportCfg();$('shr').onclick=()=>use('persist').share();
/* 2.5: ricostruisce mesh e grafici con la nuova f(z) senza toccare finestra, centro, zoom, quota, offset; la scala verticale (mmax) e quella del grafico di sezione restano quelle di prima, così la variazione di pendenza è visibile. Alla prossima ricostruzione per altri motivi (R, dominio, centro…) la scala torna a seguire i dati. */
function applyHold(){try{HOLDV=true;try{build()}finally{HOLDV=false}full()}finally{AHOLD=false}}
const RT=initRootTools({pc,glc,ed:ED,dpr:()=>dpr,glDraw:()=>PB.glDraw(),sbDraw:()=>SB.draw(),
 drawPlan:()=>drawPlan(),renderPlan:()=>renderPlan(),calc:()=>PB.calc(),texts:()=>texts(),build:()=>build(),drawSurf:()=>drawSurf(),rebuild:()=>rebuild(),full:()=>full(),
 setLv:v=>use('panel3d').setLevel(v),size:()=>size(),syncPl:()=>syncPl(),syncHf:()=>syncHf(),analyze:()=>analyze(),autoView:()=>autoView(),cplx:(a,b)=>cplx(a,b),toggleFS:w=>toggleFS(w),split:()=>LY.isSplit()});


/* ---- «Attiva la spunta» nel box Punto scelto: attiva i bacini di Newton ---- */

/* T4.2: pick, sposta e cancella vivono in tools/root-tools.js; i gesti sul piano (puntatore, tocco, rotellina) sono di plane (T5.1b2) e root-tools vi si registra con addPointerHandler. */
{const sp=syncPl;syncPl=function(){sp();RT.syncPl()}}
$('fsp').onclick=()=>toggleFS($('wp'));

/* Sincronizzazione controlli pannello 3D */
/* ---- Range pdg (R), 1.8: fondo scala 10 o 100 (clic sull'etichetta), valore al centesimo da input numerico.
   R è lo stato; slider (step 0,1), input numerico (step 0,05) e slider nascosto #r sono solo viste di R.
   Scala 100 anche per valori importati o digitati > 10; la scala ridotta non tronca mai un valore > 10 (resta estesa finché R non rientra). ---- */
/* T5.1c3: bn, it, pb, c sono in views/plane/plane.js; pp e p-pp in views/surface3d/panel.js; qui resta capt (didascalie di più viste), agganciata a bn più sotto. */
const vistaIntera=()=>{resetView();renderPlan();SB.draw()};$('vi').onclick=vistaIntera;
$('fsr').onclick=()=>toggleFS($('wr'));document.addEventListener('fullscreenchange',()=>setTimeout(size,80));

/* T4.4: fullscreen / 50/50 / toolbar mobile in layout/layout.js */

document.addEventListener('fullscreenchange',()=>setTimeout(size,60));
window.addEventListener('orientationchange',()=>setTimeout(size,60));

$('gl').onchange=e=>{const v=e.target.value;$('mn').classList.toggle('r3',v==='3');$('gr').style.gridTemplateColumns=v==='1'?'repeat(3,minmax(0,1fr))':v==='2'?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)';size()};

/* Gestione apertura/chiusura pannelli flottanti 3D */


let lastTouch=0;
const LPMS=use('plane').longPressMs(),LPPX=use('plane').longPressPx();
/* pannello 3D (tre pagine, range pdg, centro, qualità) e gesti sul canvas 3D: views/surface3d/panel.js */
PN=initPanel({CLIM,LPMS,LPPX,full:()=>full(),fullLv:()=>fullLv(),rebuild:()=>rebuild(),resetView:()=>resetView(),syncPl:()=>syncPl(),touchAge:()=>Date.now()-lastTouch,markTouch:()=>{lastTouch=Date.now()}});
/* pannello del piano: copie speculari dei controlli (le originali restano la fonte di verità) */
const plp=$('plan-panel');
function syncPl(){use('panel3d').syncPp();PB.syncPanel()}
mountView('section',$('wr'),{state,host:{css:v=>css(v),eolFix:e=>eolFix(e),drawPlan:()=>drawPlan(),drawSurf:()=>drawSurf()}});
/* didascalie: dipendono dalla modalità Bacini di Newton */
function capt(){const n=state.pl.mode==='new';
 $('cap3p').innerHTML=n?'<b>Clic destro senza trascinare</b> (cellulare: pressione lunga): sceglie il punto giallo sulla superficie.':'Il punto giallo con il percorso di Newton si attiva con «Bacini di Newton».';
 $('capPi').innerHTML=n?'Rotella o pizzico: zoom verso il cursore. Tasto destro e trascina, o Maiusc + trascina (cellulare: un dito): sposta. Click sinistro (cellulare: pressione lunga): punto giallo con percorso di Newton.':'Rotella o pizzico: zoom verso il cursore. Tasto destro e trascina, o Maiusc + trascina (cellulare: un dito): sposta. Click sinistro (cellulare: pressione lunga): punto giallo, stima iniziale di Newton; il percorso si attiva con «Bacini di Newton».'}
$('bn').addEventListener('change',capt);
/* ---- Centro della vista 3D (2.0): finestra |z − c| ≤ R (o quadrato), c = cx3 + i·cy3. Con «Metà Im z ≥ 0» il centro resta sull'asse reale. ---- */
function cenSync(){if(PN)PN.cenSync()}
(function loop(ts){PB.tweenStep(ts);
 if(PN.takePanDirty()){build();S3.markDirty()}
 const spin=state.s3.auto&&!PN.dragging();if(spin)state.s3.yaw+=.008;if(state.s3.anim){use('panel3d').setLevel(.1+(Math.max(.2,state.s3.lg?Math.expm1(.6*Math.log1p(S3.mmax())):.6*S3.mmax())-.1)*(.5+.5*Math.cos(ts/1300)));fullLv()}else if(spin||S3.isDirty())drawSurf();if(plp.classList.contains('open'))syncPl();requestAnimationFrame(loop)})(0);
new ResizeObserver(()=>{if(RT.dqOn())return;size()}).observe($('mn'));
const themeRefresh=()=>{for(const k in CC)delete CC[k];drawSurf();SB.draw()};new MutationObserver(themeRefresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',themeRefresh);
$('curpg').innerHTML=CUR_GH;$('rcg').innerHTML=CUR_GH;$('rcg2').innerHTML=CUR_GH;
/* pulsante alto/basso del pannello dati a schermo intero (1.7): due posizioni, entro l'area del modulo */
function fsPos(){const t=fsDown?'Sposta il pannello dei dati in alto':'Sposta il pannello dei dati in basso',b=$('rfs-pos');$('rfs').classList.toggle('dn',fsDown);b.title=t;b.setAttribute('aria-label',t);b.firstElementChild.style.transform=fsDown?'rotate(180deg)':''}
$('rfs-pos').onclick=()=>{fsDown=!fsDown;fsPos();SB.fsLay()};fsPos();
window.addEventListener('resize',()=>setTimeout(eolAll,120));window.addEventListener('orientationchange',()=>setTimeout(eolAll,300));document.addEventListener('fullscreenchange',()=>setTimeout(eolAll,200));
{const q=window.matchMedia&&matchMedia('(any-hover:hover)');if(q){const hc=()=>{if(!q.matches){PB.clearHover();SB.clearCursor()}chip();SB.rcur()};q.addEventListener?q.addEventListener('change',hc):q.addListener&&q.addListener(hc)}}
PB.initGL();S3.initSG();if(!S3.hasGL())OV.setGL3(false,S3.glErr());fzText();syncHf();analyze();build();size();capt();setOff(calibOff());use('panel3d').rSync();use('persist').loadHash();

/* ---- 2.1: f(z) cliccabile, pagine del pannello 3D, palette condivisa, Ctrl+R, didascalie compatte ---- */
/* 2.5: etichetta f(z) = apre/chiude il pannello; formula = alterna forma normale e fattorizzata (anche a pannello chiuso) */
/* ---- 2.3: qualità grafica 3D (facoltativa, spenta di default; nessun effetto sui calcoli) ---- */

PN.initQuality();
/* 2.6: un solo stato SECV per la sezione viola, due caselle sincronizzate (pagina Dettaglio del 3D e pannello del piano di Gauss) */
function setSecV(v){state.sec.SECV=v;$('p-sc').checked=v;$('pl-sc').checked=v;drawSurf();drawPlan()}
$('p-sc').onchange=e=>setSecV(e.target.checked);$('pl-sc').onchange=e=>setSecV(e.target.checked);
syncPl();
document.addEventListener('keydown',e=>{if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='r'){e.preventDefault();const c=$('p-a');c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}});
document.querySelectorAll('figcaption').forEach(el=>{const k=[...el.childNodes].filter(n=>!(n.nodeType===1&&n.matches('.stk,.gp-t')));if(!k.some(n=>n.textContent.trim()))return;
 const w=document.createElement('div'),x=document.createElement('span'),b=document.createElement('button');w.className='capc';x.className='cx';b.type='button';b.className='cib';b.textContent='i';b.title='Mostra tutto il testo';b.setAttribute('aria-label','Mostra tutto il testo');b.setAttribute('aria-expanded','false');
 k[0].before(w);w.append(b,x);k.forEach(n=>x.appendChild(n));b.onclick=()=>{const o=w.classList.toggle('open');b.setAttribute('aria-expanded',o);b.title=o?'Riduci':'Mostra tutto il testo';b.setAttribute('aria-label',b.title)}});

/* T4.4 toolbar mobile estratta in layout */
$('vpre').innerHTML='<b>Ver. '+APPV+'</b> — ';

