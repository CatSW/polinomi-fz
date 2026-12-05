/**
 * editor/editor.js — modulo L2: editor di f(z) (bozza e conferma), Undo/Redo a 1 livello con parte di vista, riga «f(z) = …».
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: bozza privata (modalità Normale/Radici/Testo), conferma su state.poly, storico come nella 2.9, intestazione f(z) cliccabile.
 * @reads: poly.K, poly.KJ, poly.version, getAnalysis()  @writes: poly.* (solo setPoly), ui.draftOpen (patch)
 * @emits: nessuno (patch emette view:changed)  @listens: nessuno (DOM e tastiera)
 * @provides: editor {isOpen, stageRoot, reopen}  @uses: nessuno
 * Persistenza (T4.5): registra la fetta «f» (get: {formula, coeffs, ap?, roots?}; set({K,KJ}) = setPoly + syncHf + riga f(z) + analisi + reset della sezione).
 * Import: ../core/kernel.js ($, provide), ../core/state.js (state, setPoly, getAnalysis, patch), ../core/poly-math.js, ../text/poly-text.js
 * Id DOM posseduti: coeffs-body, ed-*, fz, fz-undo, fz-redo, toggle-coeffs, close-coeffs (pannello e pulsanti: markup dell'entry)
 * Export: initEditor(host) -> ponte transitorio per il legacy {draft, begin, addAt, touch, degR, zeroA, isZeroF, leadOf, edRender, edStatus, applyDraft, draftCfg, fzText, histUI, snapState, histPush}
 * host (dal legacy): cP, fmt, viewState, normView, applyView, parseCfg (questi quattro: use('persist')), autoView, applyHold, buildHeld, holdY, syncHf, analyze, sbReset,
 *   drawSurf, closeTools, endPick, startPick, pickActive, toolBusy, dragging
 * Storico: HU/HR come nella 2.9 (coefficienti, radici e parametri di vista); state.history non è usato finché S9 non unifica persist e vista.
 */
import {$, provide, registerPersist} from '../core/kernel.js';
import {state, setPoly, getAnalysis, patch} from '../core/state.js';
import {effDeg, coList, rtsC, groupRoots, expandPages, scalarMult, flatten} from '../core/poly-math.js';
import {ParseErr, parsePoly, polyText, normHTML as normHTMLk, factStr} from '../text/poly-text.js';

let H = null, DR = null, closeArm = 0, FZF = false;
let ec, er, et, eg, cR, cI, aR, aI, rR, rI;
const clonePages=p=>p.map(q=>({a:q.a.slice(),m:q.m}));
const leadOf=(Kr,Ki)=>{const n=effDeg(Kr,Ki);return[Kr[n],Ki[n]]};
const getFact=()=>getAnalysis().groups;

/* ---- Intestazione f(z) ---- */
const normHTML=()=>normHTMLk(state.poly.K,state.poly.KJ);
function fzText(){if(FZF)H.analyze();const fz=FZF&&getAnalysis().groups&&getAnalysis().groups.length,s=fz?factStr(getAnalysis().lead,getAnalysis().groups,true):normHTML();
 $('fz').innerHTML='<button type="button" class="fzo" id="fzo" title="Apri o chiudi il pannello f(z)" aria-label="Apri o chiudi il pannello f(z)">f(z)</button> = <span class="fzf" id="fzf" role="button" tabindex="0" title="'+(fz?'Clic: forma normale (sviluppata)':'Clic: forma fattorizzata')+'">'+(s||'0')+'</span>'}
const toggleFZF=()=>{FZF=!FZF;fzText()};
/* ---- Editor: bozza DR = {mode, K,KJ (coefficienti), pages, truth: rappresentazione sorgente, cOK/rOK: coerenza di ciascuna con la sorgente, solved: radici del solver per i coefficienti della bozza} ---- */
const SUPD='⁰¹²³⁴⁵⁶⁷⁸',SUBD='₀₁₂₃₄₅₆₇₈',tl=k=>`c${SUBD[k]} · ${k===0?'1':k===1?'z':'z'+SUPD[k]}`,nzc=(r,i)=>Math.hypot(r,i)>=1e-12;
const TIP=['Quattro radici simmetriche: ±1 e ±i','Tre radici reali: −1, 0 e 1','Quattro radici reali: ±1 e ±2','Radice doppia in 1 e semplice in −1: la fase gira due volte attorno a 1, Newton converge lentamente'];
const PRE=[['z⁴ − 1',[1,0,0,0,-1],0,1.4,[[[1,0],1],[[-1,0],1],[[0,1],1],[[0,-1],1]]],['z³ − z',[0,1,0,-1,0],0,.6,[[[0,0],1],[[1,0],1],[[-1,0],1]]],['z⁴ − 5z² + 4',[1,0,-5,0,4],0,7,[[[1,0],1],[[-1,0],1],[[2,0],1],[[-2,0],1]]],['(z−1)²(z+1)',[0,1,-1,-1,1],2,1.85,[[[1,0],2],[[-1,0],1]]]];
const degR=D=>D.pages.reduce((x,q)=>x+q.m,0),zeroA=A=>!A[0]&&!A[1];
const isZeroF=(Kr,Ki)=>effDeg(Kr,Ki)<1&&!nzc(Kr[0],Ki[0]);
const issue=()=>{const D=DR;if(D.mode==='text'&&D.txtEdit)return'';if(D.truth==='coef'&&isZeroF(D.K,D.KJ))return'La funzione non può essere nulla (modulo 0 ovunque, fase indefinita): imposta almeno un coefficiente diverso da zero.';if(D.truth==='root'&&zeroA(D.A))return'Il coefficiente K deve essere diverso da zero.';return''};
function edStatus(note,force){const D=DR,m=issue(),e=$('ed-msg');e.textContent=force&&note?note:(m||note||(D.dirty?'Modifiche non confermate.':''));e.className='ed-msg'+(m||(force&&note)?' err':'');$('ed-ok').disabled=!!m}
function touch(src){const D=DR;D.dirty=true;closeArm=0;if(src==='coef'){D.truth='coef';D.cOK=true;D.rOK=false;D.solved=null}else{D.truth='root';D.rOK=true;D.cOK=false}}
function mkSl(host,label,onv){const l=document.createElement('label');l.innerHTML=`<span>${label}</span><input type="range" min="-4" max="4" step="0.05" value="0"><input type="number" step="0.05" value="0">`;host.appendChild(l);const[sl,nb]=l.querySelectorAll('input');
 sl.oninput=()=>{nb.value=+(+sl.value).toFixed(4);sl.classList.remove('ov');onv(+sl.value)};
 nb.oninput=()=>{const v=parseFloat(nb.value);if(isNaN(v))return;sl.value=v;sl.classList.toggle('ov',Math.abs(v)>4);onv(v)};
 return{lab:l.firstChild,set:v=>{sl.value=v;nb.value=+v.toFixed(4);sl.classList.toggle('ov',Math.abs(v)>4)}}}
const cUp=()=>{touch('coef');navCoef();edStatus()},rUp=()=>{touch('root');navRoot();edStatus()};
function kFmt(v){const s=H.cP(v);if(!s.includes('.'))return s;const t=s.replace(/(\.[0-9]*?)0+$/,'$1');return /\.$/.test(t)?t+'0':t}
function kHead(){const A=DR&&DR.A?DR.A:getAnalysis().lead,re=A[0],im=A[1],mod=Math.hypot(re,im),arg=((Math.atan2(im,re)*180/Math.PI)%360+360)%360;
 const cart=Math.abs(im)<1e-12?(Math.abs(re)<1e-12?'0':kFmt(re)):(Math.abs(re)<1e-12?(im<0?'−':'')+kFmt(Math.abs(im))+'i':`${kFmt(re)} ${im<0?'−':'+'} ${kFmt(Math.abs(im))}i`);
 const el=$('ed-glob-sum');if(el)el.innerHTML=`<span class="it">K = ${cart}<span class="sp">&nbsp;·</span></span><span class="it">|K| = ${kFmt(mod)}<span class="sp">&nbsp;·</span></span><span class="it">arg(K) = ${arg.toFixed(1)}°</span>`}
function navCoef(){const D=DR,s=$('ed-sel');s.innerHTML='';for(let k=8;k>=0;k--){const o=document.createElement('option');o.value=k;o.textContent=tl(k)+(nzc(D.K[k],D.KJ[k])?' •':'');s.appendChild(o)}s.value=D.t;$('ed-prev').disabled=D.t>=8;$('ed-next').disabled=D.t<=0;$('ed-info').textContent='Grado effettivo: '+effDeg(D.K,D.KJ)+' (max 8)'}
function navRoot(){const D=DR,s=$('ed-sel'),S=degR(D),q=D.pages[D.p],mx=8-(S-q.m);
 let z0=0;s.innerHTML=D.pages.map((q,i)=>{const a=z0;z0+=q.m;return`<option value="${i}">${q.m>1?`z${a}–z${a+q.m-1}`:`z${a}`} = ${H.fmt(q.a)}${q.m>1?` (molt = ${q.m})`:''}</option>`}).join('');s.value=D.p;
 const ms=$('ed-m');ms.innerHTML=Array.from({length:mx},(_,i)=>`<option>${i+1}</option>`).join('');ms.value=q.m;
 $('ed-prev').disabled=D.p<=0;$('ed-next').disabled=D.p>=D.pages.length-1;for(const i of['ed-add','ed-conj','ed-opp','ed-pick'])$(i).disabled=S>=8;$('ed-del').disabled=D.pages.length===1&&q.m===1;
 $('ed-info').textContent=`Pagina ${D.p+1}/${D.pages.length} · grado ${S}/8 · residuo ${8-S}`}
function edRender(note,force){const D=DR,r=D.mode==='root',tx=D.mode==='text';$('ed-mode').value=D.mode;document.querySelectorAll('#ed-seg button').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===D.mode));ec.hidden=D.mode!=='coef';er.hidden=!r;eg.hidden=!r;et.hidden=!tx;$('ed-navrow').hidden=tx;
 if(tx){document.querySelectorAll('input[name="ed-tf"]').forEach(x=>x.checked=x.value===D.tf);$('ed-txt').value=D.text;$('ed-info').textContent='Grado effettivo (bozza): '+effDeg(D.K,D.KJ)+' (max 8)'}
 else if(r){D.p=Math.max(0,Math.min(D.p,D.pages.length-1));const q=D.pages[D.p];aR.set(D.A[0]);aI.set(D.A[1]);kHead();rR.set(q.a[0]);rI.set(q.a[1]);navRoot()}
 else{const t=D.t;cR.lab.textContent='Re c'+SUBD[t];cI.lab.textContent='Im c'+SUBD[t];cR.set(D.K[t]);cI.set(D.KJ[t]);navCoef()}
 edStatus(note,force)}
/* ---- Modalità Testo: parser di polinomi in z con coefficienti complessi ---- */
/* 2.5: radici e K della bozza, calcolati dai coefficienti se non ancora coerenti; testo nella forma scelta (D.tf: 'n' normale, 'f' fattorizzata) */
function ensureRoots(D){if(D.rOK)return;D.solved=rtsC(coList(D.K,D.KJ));D.pages=groupRoots(D.solved,D.K,D.KJ);D.A=leadOf(D.K,D.KJ);D.rOK=true;D.p=0}
function txtOf(D){if(D.tf!=='f')return polyText(D.K,D.KJ);ensureRoots(D);return D.pages.length?factStr(D.A,D.pages,false):polyText(D.K,D.KJ)}
function doParse(){const D=DR,ta=$('ed-txt');D.text=ta.value;if(!D.txtEdit&&D.mode==='text'&&D.text===txtOf(D)){edStatus('Testo non modificato: nessuna variazione.');return true}if(D.text.trim().startsWith('{'))return doParseCfg(D.text.trim());
 try{const[Kr,Ki]=parsePoly(D.text);D.txtEdit=false;if(!(Kr.every((v,k)=>v===D.K[k]&&Ki[k]===D.KJ[k]))){D.K=Kr;D.KJ=Ki;touch('coef');D.repl=true}D.t=effDeg(Kr,Ki);const g=effDeg(Kr,Ki);edStatus(g?`Acquisito: grado ${g}.`:'Acquisita una funzione costante.');$('ed-info').textContent='Grado effettivo (bozza): '+g+' (max 8)';return true}
 catch(e){if(!(e instanceof ParseErr))throw e;edStatus(e.message+(e.pos==null?'':` (posizione ${e.pos+1})`),true);if(e.pos!=null){ta.focus();ta.setSelectionRange(e.pos,Math.min(e.pos+1,ta.value.length))}return false}}
function doParseCfg(t){const D=DR,ta=$('ed-txt');
 try{const r=H.parseCfg(t);D.txtEdit=false;let g=null;
  if(r.K){const same=r.K.every((v,k)=>v===D.K[k]&&r.KJ[k]===D.KJ[k])&&!(D.truth==='root'&&!D.cOK);if(!same){D.K=r.K;D.KJ=r.KJ;touch('coef');D.repl=true}if(r.pages){D.pages=clonePages(r.pages);D.A=r.A.slice();D.rOK=true;D.p=0}g=effDeg(r.K,r.KJ);D.t=g}
  if(r.view)D.cfgView=r.view;
  const nv=r.view?Object.keys(r.view).length:0;
  edStatus('Configurazione acquisita'+(g===null?'':g?`: grado ${g}`:': funzione costante')+(nv?`${g===null?':':','} ${nv} parametri di visualizzazione`:'')+r.note+'. Premi Conferma per applicarla.');
  $('ed-info').textContent='Grado effettivo (bozza): '+effDeg(D.K,D.KJ)+' (max 8)';return true}
 catch(e){if(!(e instanceof ParseErr))throw e;edStatus(e.message+(e.pos==null?'':` (posizione ${e.pos+1})`),true);if(e.pos!=null){ta.focus();ta.setSelectionRange(e.pos,Math.min(e.pos+1,ta.value.length))}return false}}
/* controlli comuni a Esporta JSON e Condividi: acquisisce il testo in bozza, porta in forma normale, rifiuta la funzione nulla */
function draftCfg(what){const D=DR;if(D.mode==='text'&&D.txtEdit&&!doParse())return null;
 if(D.truth==='root'&&!D.cOK){if(zeroA(D.A)){edStatus(what+' non disponibile: il coefficiente K deve essere diverso da zero.',true);return null}[D.K,D.KJ]=expandPages(D.pages,D.A);D.cOK=true}
 if(isZeroF(D.K,D.KJ)){edStatus(what+' non disponibile: la funzione è nulla.',true);return null}
 return D}
const newDraft=()=>({mode:'coef',tf:'n',A:getAnalysis().lead.slice(),K:state.poly.K.slice(),KJ:state.poly.KJ.slice(),pages:clonePages(getFact()),t:effDeg(state.poly.K,state.poly.KJ),p:0,truth:'coef',cOK:true,rOK:true,solved:null,dirty:false,repl:false,cfgView:null,text:'',txtEdit:false});
function openEd(){H.closeTools();DR=newDraft();closeArm=0;H.endPick();$('coeffs-panel').classList.add('open');patch('ui',{draftOpen:true},{source:'editor'});edRender();histUI()}
function closeEd(){DR=null;$('coeffs-panel').classList.remove('open');patch('ui',{draftOpen:false},{source:'editor'});histUI()}
const go=d=>{const D=DR;if(D.mode==='root')D.p=Math.max(0,Math.min(D.pages.length-1,D.p+d));else D.t=Math.max(0,Math.min(8,D.t-d));edRender()};
const FR=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0]];
/* aggiunge la radice z: se esiste già una pagina con la stessa radice ne aumenta la molteplicità; rispetta il grado residuo */
function addAt(z){const D=DR;if(degR(D)>=8)return'Grado massimo (8) raggiunto: nessuna radice aggiunta.';const j=D.pages.findIndex(q=>q.a[0]===z[0]&&q.a[1]===z[1]);let n='';
 if(j>=0){D.pages[j].m++;D.p=j;n=`Radice già presente: molteplicità portata a ${D.pages[j].m}.`}else{D.pages.push({a:z.slice(),m:1});D.p=D.pages.length-1}touch('root');return n}
/* conferma: applica la bozza e aggiorna stato, cache e tutte le viste */
function applyDraft(){const D=DR;if(!D)return;if(D.mode==='text'&&D.txtEdit&&!doParse())return;if(issue())return;if(!D.dirty&&!D.cfgView){closeEd();H.drawSurf();return}
 const cv=D.cfgView,fchg=D.dirty,pre=snapState();let ao=false;
 if(fchg){let pg;if(D.truth==='root'){if(!D.cOK){[D.K,D.KJ]=expandPages(D.pages,D.A);D.cOK=true}pg=D.pages}else pg=D.rOK?D.pages:null;
  setPoly({K:D.K,KJ:D.KJ},{history:false,source:'legacy:draft',seed:pg?{groups:clonePages(pg),lead:D.A.slice()}:null});
  /* 2.5: cambia solo K (K = λ·K precedente): la vista resta ferma, niente auto-range né auto-scala */
  ao=!cv&&scalarMult(pre.K,pre.KJ,state.poly.K,state.poly.KJ);if(ao){H.holdY()}}
 closeEd();if(fchg){H.syncHf();fzText();H.analyze();if(D.repl&&!ao)H.sbReset()}
 if(cv)H.applyView(cv,fchg);else if(ao)H.applyHold();else if(fchg)H.autoView();else H.drawSurf();histPush(pre,cv)}
/* ---- Undo/Redo a 1 livello: l’ultima conferma di f(z). Si salvano f (coefficienti e radici) e solo i parametri di vista che la conferma ha cambiato (R, quota, offset, ...), non la fotocamera.
   HU = stato che Undo ripristina; HR = stato che Redo ripristina. Ogni passo salva lo stato corrente nell’altro slot: Undo/Redo si possono alternare per confrontare prima e dopo.
   Una nuova conferma sostituisce HU e azzera HR; trascinare una radice sul piano azzera HR. ---- */
let HU=null,HR=null;
const snapState=()=>({K:state.poly.K.slice(),KJ:state.poly.KJ.slice(),A:getAnalysis().lead.slice(),pages:getAnalysis().groups?clonePages(getAnalysis().groups):null,view:JSON.parse(JSON.stringify(H.viewState()))});
const sameF=(a,b)=>a.K.every((v,k)=>v===b.K[k]&&a.KJ[k]===b.KJ[k])&&JSON.stringify(a.pages)===JSON.stringify(b.pages);
function histUI(){const bu=$('fz-undo'),br=$('fz-redo'),off=!!DR||H.toolBusy();bu.hidden=!HU;br.hidden=!HR;bu.disabled=br.disabled=off}
function histPush(pre,cv){const post=snapState(),keys=Object.keys(post.view).filter(k=>JSON.stringify(post.view[k])!==JSON.stringify(pre.view[k])&&(k!=='camera'||(cv&&cv.camera)));
 if(sameF(pre,post)&&!keys.length)return;pre.keys=keys;HU=pre;HR=null;histUI()}
function histRestore(st){const cur=snapState(),fch=!sameF(cur,st),o=H.normView(Object.fromEntries(st.keys.map(k=>[k,st.view[k]]))),ao=fch&&scalarMult(cur.K,cur.KJ,st.K,st.KJ);
 if(fch){if(ao){H.holdY()}setPoly({K:st.K,KJ:st.KJ},{history:false,source:'legacy:hist',seed:st.pages?{groups:clonePages(st.pages),lead:st.A?st.A.slice():null}:null});H.syncHf();fzText();H.analyze()}
 /* 2.5: per le modifiche del solo K la vista non salta e non torna a un'inquadratura precedente */
 if(ao){H.buildHeld()}
 H.applyView(o,fch&&!ao);cur.keys=st.keys;return cur}
function histStep(dir){if(DR||H.toolBusy()||H.dragging())return false;const st=dir<0?HU:HR;if(!st)return false;const cur=histRestore(st);if(dir<0){HU=null;HR=cur}else{HR=null;HU=cur}histUI();return true}
/* ---- Servizio «editor» (contratto del nucleo) ---- */
const isOpen=()=>DR!==null;
function stageRoot(z){const D=DR;if(!D)return false;if(D.mode!=='root'){const m=$('ed-mode');m.value='root';m.onchange({target:m})}
 if(D.mode!=='root')return false;edRender(addAt(z));return true}
function reopen(){if(!DR)return false;$('coeffs-panel').classList.add('open');edRender();return true}

export function initEditor(host){
H=host;
const EB=$('coeffs-body');
EB.innerHTML=`<div class="ed-nav"><select id="ed-mode" hidden aria-hidden="true" tabindex="-1"><option value="coef">Forma normale</option><option value="root">Forma a radici</option><option value="text">Testo</option></select><div class="mseg" id="ed-seg" role="radiogroup" aria-label="Forma di inserimento di f(z)"><button type="button" role="radio" data-m="coef" title="Forma normale" aria-label="Forma normale">zⁿ</button><button type="button" role="radio" data-m="root" title="Forma a radici" aria-label="Forma a radici">(z−a)</button><button type="button" role="radio" data-m="text" title="Testo" aria-label="Testo">TXT</button></div></div>
<div class="ed-sec ed-glob" id="ed-glob" hidden>
<div class="ed-glob-hd" id="ed-glob-hd" title="Coefficiente globale K: moltiplica l’intera funzione per K">
<span id="ed-glob-sum">K = 1</span>
<button type="button" class="ed-glob-tog" id="ed-glob-tog" title="Espandi o richiudi il coefficiente K" aria-expanded="false" aria-controls="ed-glob-body">▾</button>
</div>
<div class="ed-glob-body" id="ed-glob-body">
<div class="ed-info">Coefficiente globale K: moltiplica tutto il polinomio</div>
<div id="ed-glob-sliders"></div>
<div class="ed-info">|K| scala l’altezza della superficie di |f(z)|; arg(K) sposta la fase del polinomio. Non sposta le radici.</div>
</div>
</div>
<div class="ed-nav" id="ed-navrow"><button id="ed-prev" title="Precedente">◀</button><select id="ed-sel"></select><button id="ed-next" title="Successivo">▶</button></div>
<div class="ed-info" id="ed-info"></div>
<div class="ed-sec" id="ed-coef"></div>
<div class="ed-sec" id="ed-root"></div>
<div class="ed-sec" id="ed-text"><div class="ed-rad" role="radiogroup" aria-label="Forma del testo"><label><input type="radio" name="ed-tf" value="n" checked> Forma normale</label><label><input type="radio" name="ed-tf" value="f"> Forma fattorizzata</label></div><textarea id="ed-txt" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="z3 + (0.5 + 3.4i)·z2 − 1.73i"></textarea><div class="pbtn"><button id="ed-parse" title="Acquisisce il polinomio (o il JSON) nella bozza">Interpreta</button></div><div class="ed-info">Accetta z8, z^8 o z⁸; coefficienti complessi come (0.5 + 3.4i) o 2i; ·, * o accostamento; anche forme fattorizzate come (z−1)^2(z+1). Con «Forma fattorizzata» il testo mostra K·(z−r₁)·…·(z−rₙ), molteplicità come esponenti; Interpreta accetta entrambe le forme. Decimali con punto o virgola. Grado massimo 8. Incollando un JSON esportato con «Esporta JSON» si ripristinano f(z) e vista. «Condividi questa vista» (icona accanto a Readme) copia un link che riapre la stessa f(z) e la stessa vista; il JSON resta il formato di riferimento.</div></div>
<div class="pbtn" id="ed-act"><button id="ed-exp" title="Copia negli appunti il JSON con f(z) e i parametri di visualizzazione">Esporta JSON</button></div>
<div class="ed-msg" id="ed-msg"></div>
<div class="ed-info">Esempi:</div><div class="pbtn" id="ed-ex"></div>`;
ec=$('ed-coef');er=$('ed-root');et=$('ed-text');eg=$('ed-glob');
cR=mkSl(ec,'Re c',v=>{DR.K[DR.t]=v;cUp()});cI=mkSl(ec,'Im c',v=>{DR.KJ[DR.t]=v;cUp()});
ec.insertAdjacentHTML('beforeend','<div class="pbtn"><button id="ed-zero" title="Azzera parte reale e immaginaria del termine corrente">Azzera termine</button></div>');
aR=mkSl($('ed-glob-sliders'),'Re(K)',v=>{DR.A[0]=v;kHead();rUp()});aI=mkSl($('ed-glob-sliders'),'Im(K)',v=>{DR.A[1]=v;kHead();rUp()});rR=mkSl(er,'Re a',v=>{DR.pages[DR.p].a[0]=v;rUp()});rI=mkSl(er,'Im a',v=>{DR.pages[DR.p].a[1]=v;rUp()});
$('ed-glob-hd').onclick=e=>{if(e.target.closest('#ed-glob-tog')||e.target.id==='ed-glob-tog')return;const b=$('ed-glob');b.classList.toggle('open');$('ed-glob-tog').setAttribute('aria-expanded',b.classList.contains('open'))};
$('ed-glob-tog').onclick=e=>{e.stopPropagation();const b=$('ed-glob');b.classList.toggle('open');$('ed-glob-tog').setAttribute('aria-expanded',b.classList.contains('open'))};
er.insertAdjacentHTML('beforeend',`<label><span>molt</span><select id="ed-m" title="Livello molteplicità radice" aria-label="Livello molteplicità radice"></select></label>
<div class="pbtn"><button id="ed-add" title="Nuova radice (molt = 1)">+ Radice</button><button id="ed-del" title="Riduce molt di uno; se molt = 1 elimina la pagina">🗑</button><button id="ed-conj" title="Aggiunge il coniugato della radice corrente">Coniugata</button><button id="ed-opp" title="Aggiunge −a: simmetrica della radice corrente rispetto all’origine">Opposta</button><button id="ed-pick" title="Sceglie la nuova radice cliccando sul piano di Gauss"><svg class="bi" width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path d="M6.5 1.5v10M1.5 6.5h10" stroke="#e5252a" stroke-width="3.2" stroke-linecap="butt" fill="none"/></svg>Radice dal piano</button></div>`);
$('ed-parse').onclick=doParse;
$('ed-txt').oninput=e=>{const D=DR;D.text=e.target.value;D.txtEdit=true;closeArm=0;edStatus('Testo modificato: premi Interpreta (o Conferma) per acquisirlo.')};
$('ed-mode').onchange=e=>{const D=DR,w=e.target.value,rv=()=>{e.target.value=D.mode};if(w===D.mode)return;
 if(D.mode==='text'&&D.txtEdit&&!doParse()){rv();return}
 if(w==='root'){if(D.truth==='coef'&&effDeg(D.K,D.KJ)<1){rv();edStatus('Forma a radici non disponibile per una funzione costante o nulla: non ha radici da elencare.',true);return}
  if(!D.rOK){const raw=rtsC(coList(D.K,D.KJ));D.solved=raw;D.pages=groupRoots(raw,D.K,D.KJ);D.A=leadOf(D.K,D.KJ);D.rOK=true;D.p=0}}
 else if(!D.cOK){if(zeroA(D.A)){rv();edStatus('Forma normale non disponibile: il coefficiente K deve essere diverso da zero.',true);return}
  [D.K,D.KJ]=expandPages(D.pages,D.A);D.cOK=true}
 D.mode=w;if(w==='text'){D.text=txtOf(D);D.txtEdit=false}edRender()};
/* 2.5: scheda TXT, radio forma normale (predefinita) / fattorizzata completa */
document.querySelectorAll('input[name="ed-tf"]').forEach(r=>r.onchange=()=>{const D=DR;if(!D||!r.checked)return;const back=()=>document.querySelectorAll('input[name="ed-tf"]').forEach(x=>x.checked=x.value===D.tf);
 if(D.txtEdit&&!doParse()){back();return}D.tf=r.value;D.text=txtOf(D);D.txtEdit=false;edRender()});
document.querySelectorAll('#ed-seg button').forEach(b=>b.onclick=()=>{const m=$('ed-mode');m.value=b.dataset.m;m.onchange({target:m});if(DR)edRender()});
$('ed-sel').onchange=e=>{const D=DR;if(D.mode==='root')D.p=+e.target.value;else D.t=+e.target.value;edRender()};
$('ed-prev').onclick=()=>go(-1);$('ed-next').onclick=()=>go(1);
$('ed-zero').onclick=()=>{const D=DR;D.K[D.t]=0;D.KJ[D.t]=0;touch('coef');edRender()};
$('ed-m').onchange=e=>{DR.pages[DR.p].m=+e.target.value;rUp()};
$('ed-del').onclick=()=>{const D=DR,q=D.pages[D.p];if(q.m>1)q.m--;else if(D.pages.length>1){D.pages.splice(D.p,1);D.p=Math.min(D.p,D.pages.length-1)}else return;touch('root');edRender()};
$('ed-add').onclick=()=>{const D=DR;if(degR(D)>=8)return;const c=FR.find(c=>!D.pages.some(q=>q.a[0]===c[0]&&q.a[1]===c[1]))||[0,0];D.pages.push({a:c.slice(),m:1});D.p=D.pages.length-1;touch('root');edRender()};
$('ed-conj').onclick=()=>{const a=DR.pages[DR.p].a;edRender(addAt([a[0],-a[1]]))};
$('ed-opp').onclick=()=>{const a=DR.pages[DR.p].a;edRender(addAt([-a[0],-a[1]]))};
PRE.forEach((x,j)=>{const b=document.createElement('button');b.textContent=x[0];b.title=TIP[j];b.onclick=()=>{const D=DR,[,v,R2,L2,rt]=x;D.K=Array(9).fill(0);D.KJ=Array(9).fill(0);v.forEach((c,i)=>D.K[4-i]=c);
 D.pages=rt.map(([a,m])=>({a:a.slice(),m}));D.A=[1,0];D.solved=flatten(D.pages);D.truth='coef';D.cOK=D.rOK=true;D.dirty=true;D.repl=true;D.cfgView=null;D.t=effDeg(D.K,D.KJ);D.p=0;closeArm=0;D.txtEdit=false;D.text=txtOf(D);edRender()};$('ed-ex').appendChild(b)});
$('ed-ok').onclick=applyDraft;
$('fz-undo').onclick=()=>histStep(-1);$('fz-redo').onclick=()=>histStep(1);
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),dir=k==='z'?(e.shiftKey?1:-1):k==='y'&&!e.shiftKey?1:0;if(!dir)return;
 const t=e.target,tg=t&&t.tagName;if(tg==='TEXTAREA'||tg==='SELECT'||(t&&t.isContentEditable)||(tg==='INPUT'&&!['range','checkbox','radio','button'].includes(t.type)))return;
 if(histStep(dir))e.preventDefault()});
$('toggle-coeffs').onclick=()=>{ if(H.pickActive())return; if($('coeffs-panel').classList.contains('open')){$('close-coeffs').click();return} openEd(); $('surf-panel').classList.remove('open'); H.drawSurf(); };
$('close-coeffs').onclick=()=>{ const D=DR; if(D&&(D.dirty||D.txtEdit||D.cfgView)&&!closeArm){closeArm=1;edStatus('Modifiche non confermate: premi ✕ di nuovo per scartarle, oppure Conferma.',true);return} closeEd(); H.drawSurf(); };
$('fz').addEventListener('click',e=>{if(e.target.closest('#fzo'))$('toggle-coeffs').click();else if(e.target.closest('#fzf'))toggleFZF()});
$('fz').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.id==='fzf'){e.preventDefault();toggleFZF()}});
$('ed-pick').onclick=()=>{const D=DR;if(!D||D.mode!=='root'||degR(D)>=8)return;H.startPick(false)};
document.addEventListener('keydown',e=>{
 if(!DR||!$('coeffs-panel').classList.contains('open')||DR.mode!=='root'||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const t=e.target,tg=t&&t.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA'||(t&&t.isContentEditable))return;e.preventDefault();go(e.key==='ArrowRight'?1:-1)});
registerPersist('f',{version:2,
 get:()=>{const K=state.poly.K,KJ=state.poly.KJ,g=getAnalysis().groups||[],f={formula:polyText(K,KJ),coeffs:K.map((v,k)=>[v,KJ[k]])};if(g.length&&effDeg(K,KJ)>=1){f.ap=getAnalysis().lead.slice();f.roots=g.map(q=>({a:q.a,m:q.m}))}return f},
 set:o=>{setPoly({K:o.K,KJ:o.KJ},{history:false,source:'legacy:load'});H.syncHf();fzText();H.analyze();H.sbReset()}});
provide('editor',{isOpen,stageRoot,reopen});
return{draft:()=>DR,begin:()=>(DR=newDraft()),addAt,touch,degR,zeroA,isZeroF,leadOf,edRender,edStatus,applyDraft,draftCfg,fzText,histUI,snapState,histPush}}
