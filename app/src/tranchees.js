// tranchees.js — 17/12/2026 soir — ONGLET « 🚧 TRANCHÉES » (Tracé Chantier) : réception et livraison des tranchées entre le terrassier (lot séparé) et SCR.
// Ethan : « rajouter l'option de faire des réceptions de tranchées, étant en lot séparé avec le terrassier ; créer une réception de tranchée : on clique début / fin
// du tronçon en réception, on coche ce qu'on valide, photo du tronçon réceptionné, signature au doigt, une du TP une de SCR ; et hop une belle feuille, un beau PV
// signé » ; « choisir au moment de l'export quel logo on veut mettre dessus en plus de SCR et celui du client (logo du terrassier) » ; « la fiche est pour exemple,
// on réfléchit au meilleur système possible : ça va être un onglet complet ».
// · Cycle d'une tranchée : ① RÉCEPTION (le TP remet la tranchée à SCR : 4 points, photos, réserves, signatures TP + SCR) → pose, soudure, manchonnage →
//   ② LIVRAISON (SCR la rend au TP pour le remblai : 4 points, l'avancement des soudures du tronçon affiché à côté, photos, signatures TP + SCR).
//   Une réserve (point non conforme) se lève plus tard : date, remarque, photo, signature SCR (celle du TP en plus si elle est là).
// · Une étape signée (même par un seul des deux) est FIGÉE : ses points ne changent plus, seule la signature manquante s'ajoute — pour corriger : supprimer, refaire.
// · Données : NET.qse.docs — type 'tranchee' (une tranchée = un document) et 'tranchee_cfg' (en-tête des PV, logos, noms du TP). Le serveur (site_set_part 'qse')
//   réunit déjà les documents par id (le plus récent gagne) et ne perd jamais une signature (sigs réunies) : rien à passer en SQL, deux téléphones ne s'écrasent
//   pas, hors connexion la partie attend. Ce ne sont pas des émargements QSE (écartés des compteurs QSE ; le DOE exporte leurs PV).
// · PV : la mise en page de la fiche d'Ethan (cadre bleu, logos, bandeaux 1. Réception / 2. Livraison) ; SCR au centre, toujours ; à gauche le client, à droite
//   le terrassier — choisis au moment de l'export parmi ceux du chantier et ceux gardés sur l'appareil, ou importés sur le moment.
import {sigPadHTML,sigPadInit} from './docs.js';
import {docHTML,LOGO_PNG} from './charte.js';
import {ivMerge,ivSub,ivLen} from './trcalc.js';

let A=null;
export function initTranchees(api){A=api||{};}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(x,d=1)=>{const p=10**d;return (Math.round((+x||0)*p)/p).toLocaleString('fr-FR');};
const isoOf=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const todayIso=()=>isoOf(new Date());
const dFR=x=>{if(!x)return '';const s=String(x);if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4);const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('fr-FR');};
const hFR=x=>{const d=new Date(x);return isNaN(d)?'':d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});};
const dayN=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?Date.UTC(+m[1],+m[2]-1,+m[3])/864e5:NaN;};
const days=(a,b)=>{const x=dayN(a),y=dayN(b);return isFinite(x)&&isFinite(y)?Math.max(0,Math.round(y-x)):0;};
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s);

/* ── les points de contrôle (ceux de la fiche d'Ethan) — copiés dans chaque tranchée à sa création : un PV signé ne change jamais si la liste évolue ── */
export const POINTS={
  rec:[{k:'secu',lab:'Tranchée sécurisée',aide:'blindage ou talus au-delà de 1,30 m, barrières, accès'},{k:'larg',lab:'Largeur conforme',aide:'au fond de fouille, selon le DN et le profil type'},
       {k:'fond',lab:'Fond de fouille conforme',aide:'dressé, lit de pose, sans eau ni cailloux'},{k:'exe',lab:'Tranchée conforme aux plans EXE',aide:'tracé, profondeur, croisements de réseaux'}],
  liv:[{k:'soud',lab:'Soudure réalisée',col:'#eb6834'},{k:'manch',lab:'Manchonnage réalisé',col:'#0ca30c'},{k:'auto',lab:'Autocontrôles réalisés',aide:'contrôle visuel, fils raccordés et mesurés (DH)'},
       {k:'exe',lab:'Pose conforme aux plans EXE',col:'#7c3aed',aide:'position, profondeur, distances aux autres réseaux'}]};
const PH={rec:{t:'Réception de la tranchée',n:'1',ic:'📥',ok:'Enregistrer la réception'},liv:{t:'Livraison de la tranchée',n:'2',ic:'📦',ok:'Enregistrer la livraison'}};
const BLEU='#14a5ee';

/* ── données ── */
function net(){const N=A&&A.net?A.net():null;return N&&N.id&&N.id!=='__vide'?N:null;}
function qse(N){N=N||net();if(!N)return null;if(!N.qse||typeof N.qse!=='object')N.qse={docs:[]};if(!Array.isArray(N.qse.docs))N.qse.docs=[];return N.qse;}
export const trnDocs=N=>{const q=N&&N.qse;return (q&&Array.isArray(q.docs)?q.docs:[]).filter(d=>d&&!d.deleted&&d.type==='tranchee');};
export const isTrnDoc=d=>!!d&&(d.type==='tranchee'||d.type==='tranchee_cfg'); /* les compteurs QSE (espace.js, scr.js) et le DOE les écartent des émargements */
function cfgOf(N,create){const q=qse(N);if(!q)return {};let c=q.docs.find(d=>d&&d.type==='tranchee_cfg'&&!d.deleted);
  if(!c&&create){c={id:'TRNCFG-'+String(N.id||'').replace(/[^\w-]/g,'').slice(0,40),type:'tranchee_cfg',required:false,title:'Tranchées — en-tête des PV',at:new Date().toISOString(),by:A.userName?A.userName():'',tpNoms:[],logos:{}};q.docs.push(c);}
  return c||{};}
function persist(...docs){const t=new Date().toISOString();docs.filter(Boolean).forEach(d=>{d.upd=t;});if(A.saveNet)A.saveNet('qse');}
const canAct=()=>{try{return !!(A.canAct&&A.canAct());}catch(e){return false;}};
const lines=()=>{try{return (A.lines&&A.lines())||{};}catch(e){return {};}};
const sigsOf=(d,ph,role)=>(d&&Array.isArray(d.sigs)?d.sigs:[]).filter(s=>s&&s.phase===ph&&s.role===role).sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
const sigOf=(d,ph,role)=>{const L=sigsOf(d,ph,role);return L[L.length-1]||null;};
const phSigned=(d,ph)=>!!(sigOf(d,ph,'tp')&&sigOf(d,ph,'scr'));
const phAny=(d,ph)=>!!(sigOf(d,ph,'tp')||sigOf(d,ph,'scr'));
const phOf=p=>typeof p==='string'?{u:p}:(p||{});
/* soudures du tronçon (les deux conduites, antennes comprises) et leur avancement — pour la livraison */
function welds(tr){const seen=new Set(),out=[];(tr||[]).forEach(t=>{let W=[];try{W=(A.weldsInSpan&&A.weldsInSpan(t))||[];}catch(e){W=[];}W.forEach(w=>{const k=w.weldId||(w.line+'|'+w.cond+'|'+w.i);if(seen.has(k))return;seen.add(k);out.push(w);});});return out;}
export function trnWeldInfo(tr){const W=welds(tr);const st=j=>(j&&j.status)||'a_souder';const sd=(j,n)=>!!(j&&j.steps&&j.steps[n]&&j.steps[n].done);
  return {n:W.length,soud:W.filter(w=>['soudee','controlee','manchonnee'].includes(st(w.j))||sd(w.j,1)).length,fils:W.filter(w=>sd(w.j,2)||st(w.j)==='manchonnee').length,
    manch:W.filter(w=>st(w.j)==='manchonnee').length,rep:W.filter(w=>st(w.j)==='a_reprendre').length};}
/* repères d'un tronçon (figés à la création : le PV dit ce qui a été réceptionné, même si le tracé bouge ensuite) */
function spanInfo(tr){const L=lines();let len=0;const parts=[];(tr||[]).forEach(t=>{const l=L[t.line];const a=Math.min(t.m0,t.m1),b=Math.max(t.m0,t.m1);len+=b-a;parts.push((l?(l.name||l.id):t.line)+' · PK '+nf(a)+' → '+nf(b));});
  const W=welds(tr);let sn='';try{sn=A.spanName&&tr&&tr[0]&&W.length?A.spanName(tr[0]):'';}catch(e){sn='';}
  const nom=(parts[0]||'Tranchée')+(parts.length>1?' + '+pl(parts.length-1,'antenne'):'');
  return {len:+len.toFixed(1),nom,rep:parts.join(' ; ')+' ('+nf(len)+' m)'+(W.length?' · '+pl(W.length,'soudure')+(sn?' : '+sn:''):'')};}
function newDoc(tr){const N=net();const q=qse(N);const nums=q.docs.filter(d=>d&&d.type==='tranchee').map(d=>+d.num||0);const num=(nums.length?Math.max(...nums):0)+1;const cfg=cfgOf(N,false);
  const S=spanInfo(tr);return {id:'TRN-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:'tranchee',required:false,num,title:'Tranchée n° '+num+' — '+S.nom,
    tr:(tr||[]).map(t=>({line:t.line,m0:+(+Math.min(t.m0,t.m1)).toFixed(1),m1:+(+Math.max(t.m0,t.m1)).toFixed(1)})),len:S.len,nom:S.nom,rep:S.rep,adresse:'',equipe:'',tp:{org:cfg.tp||''},rec:null,liv:null,sigs:[],by:A.userName?A.userName():'',at:new Date().toISOString()};}
/* état d'une tranchée : couleur sur le plan et dans la liste */
export function trnEtat(d){const R=d&&d.rec,L=d&&d.liv;const nc=R?(R.items||[]).filter(i=>i.e==='NC'&&!i.fix).length:0;const ncL=L?(L.items||[]).filter(i=>i.e==='NC'&&!i.fix).length:0;
  const livOk=!!(L&&phSigned(d,'liv'));const open=R&&R.at?days(R.at,livOk&&L.at?L.at:todayIso()):0;
  if(!R)return {k:'vide',lab:'À réceptionner',col:'#8a877f',nc,ncL,open:0};
  if(!phSigned(d,'rec'))return {k:'rec_sign',lab:'Réception à signer',col:'#c26a0a',nc,ncL,open};
  if(livOk)return {k:'livree',lab:ncL?'Livrée avec réserves':'Livrée',col:'#15924d',nc,ncL,open};
  if(L)return {k:'liv_sign',lab:'Livraison à signer',col:'#c26a0a',nc,ncL,open};
  if(nc)return {k:'reserves',lab:'Réserves à lever',col:'#d1352b',nc,ncL,open};
  return {k:'ouverte',lab:'Réceptionnée',col:'#0a8fd6',nc,ncL,open};}
const isOpen=k=>k==='ouverte'||k==='reserves'||k==='liv_sign';
const durTxt=E=>isOpen(E.k)?(E.open?'ouverte depuis '+pl(E.open,'jour'):'ouverte aujourd\'hui'):E.k==='livree'?(E.open?pl(E.open,'jour')+' chez SCR':'livrée le jour même'):'';
const daysCls=n=>n>14?'bad':n>7?'warn':'';
/* compteurs : mètres réceptionnés / livrés / ouverts chez SCR (réunion des tronçons, ligne par ligne : deux tranchées qui se chevauchent ne comptent pas double) */
export function trnStats(N){N=N||net();const D=N?trnDocs(N):[];const E=D.map(d=>({d,E:trnEtat(d)}));
  const by=pred=>{const m={};D.filter(pred).forEach(d=>(d.tr||[]).forEach(t=>{(m[t.line]=m[t.line]||[]).push([Math.min(t.m0,t.m1),Math.max(t.m0,t.m1)]);}));return m;};
  const rec=by(d=>d.rec&&phSigned(d,'rec')),liv=by(d=>d.liv&&phSigned(d,'liv'));let mRec=0,mLiv=0,mOpen=0;
  Object.keys(rec).forEach(k=>{mRec+=ivLen(ivMerge(rec[k]));mOpen+=ivLen(ivSub(rec[k],liv[k]||[]));});Object.keys(liv).forEach(k=>{mLiv+=ivLen(ivMerge(liv[k]));});
  let total=0;try{Object.values(lines()).forEach(l=>{const v=+(A.lineLen?A.lineLen(l):0)||0;if(v>0)total+=v;});}catch(e){}
  const cnt={};E.forEach(x=>{cnt[x.E.k]=(cnt[x.E.k]||0)+1;});
  return {n:D.length,mRec:+mRec.toFixed(1),mLiv:+mLiv.toFixed(1),mOpen:+mOpen.toFixed(1),total:+total.toFixed(1),oldest:E.filter(x=>isOpen(x.E.k)).reduce((m,x)=>Math.max(m,x.E.open||0),0),
    res:E.filter(x=>x.E.nc>0&&x.E.k!=='rec_sign').length,sign:(cnt.rec_sign||0)+(cnt.liv_sign||0),open:E.filter(x=>isOpen(x.E.k)).length,livrees:cnt.livree||0,cnt};}

/* ══════════ L'ONGLET ══════════ */
const FILTS=[['all','Toutes'],['open','Ouvertes'],['res','Réserves'],['sign','À signer'],['liv','Livrées']];
const inFilt=(f,E)=>f==='open'?isOpen(E.k):f==='res'?E.nc>0||E.ncL>0:f==='sign'?(E.k==='rec_sign'||E.k==='liv_sign'):f==='liv'?E.k==='livree':true;
export function renderTranchees(el){if(!el)return;css();const N=net();
  if(!N){el.innerHTML='<h2 class="vt">Tranchées</h2><p class="hint">Ouvre un chantier.</p>';return;}
  const can=canAct();const D=trnDocs(N).slice().sort((a,b)=>(+b.num||0)-(+a.num||0));const K=trnStats(N);const f=(A.state&&A.state.trnFilt)||'all';const cfg=cfgOf(N,false);
  const pct=x=>K.total>0?Math.min(100,Math.round(100*x/K.total)):0;
  const head=`<div class="trn-head"><h2 class="vt" style="margin:0">🚧 Tranchées</h2><div class="trn-hb">${D.length?`<button class="btn" data-trn="reg">📋 Registre</button>`:''}${can?`<button class="btn primary trn-new" data-trn="new">＋ Réceptionner une tranchée</button>`:''}</div></div>`;
  const intro=`<div class="trn-intro"><b>① Réception</b> : le terrassier te remet la tranchée — tu contrôles, tu prends les photos, vous signez tous les deux. <b>② Livraison</b> : tu la lui rends pour le remblai, signée aussi. Chaque étape fait un <b>PV</b> avec vos logos.${can?'':'<br><span class="dim">Consultation : réceptionner et livrer se fait avec le droit de l\'onglet Tranchées.</span>'}</div>`;
  const kpi=D.length?`<div class="trn-ks"><div class="trn-k blue"><b>${nf(K.mRec,0)} m</b><span>réceptionnés${K.total?' · '+pct(K.mRec)+' % du réseau':''}</span></div><div class="trn-k ok"><b>${nf(K.mLiv,0)} m</b><span>livrés pour le remblai${K.total?' · '+pct(K.mLiv)+' %':''}</span></div>
      <div class="trn-k ${daysCls(K.oldest)||'blue'}"><b>${nf(K.mOpen,0)} m</b><span>ouverts chez SCR${K.open?' · la plus ancienne : '+pl(K.oldest,'jour'):''}</span></div><div class="trn-k ${K.res?'bad':'dim'}"><b>${K.res}</b><span>${K.res>1?'tranchées avec réserves':'tranchée avec réserves'}</span></div>${K.sign?`<div class="trn-k warn"><b>${K.sign}</b><span>à signer</span></div>`:''}</div>
      ${K.total?`<div class="trn-bar" title="réseau : ${nf(K.total,0)} m"><i style="width:${pct(K.mLiv)}%;background:#15924d"></i><i style="width:${Math.max(0,pct(K.mRec)-pct(K.mLiv))}%;background:#0a8fd6"></i></div><div class="trn-leg"><span><i style="background:#0a8fd6"></i>réceptionné, pas encore livré</span><span><i style="background:#15924d"></i>livré</span><span><i style="background:#ecebe6"></i>pas encore réceptionné · réseau ${nf(K.total,0)} m</span></div>`:''}`:'';
  const counts={all:D.length};FILTS.forEach(([k])=>{if(k!=='all')counts[k]=D.filter(d=>inFilt(k,trnEtat(d))).length;});
  const filt=D.length>1?`<div class="trn-filt">${FILTS.filter(([k])=>k==='all'||counts[k]).map(([k,l])=>`<button data-trn="filt" data-v="${k}" class="${f===k?'on':''}">${l} <b>${counts[k]}</b></button>`).join('')}</div>`:'';
  const list=D.filter(d=>inFilt(f,trnEtat(d)));
  const cards=list.length?list.map(d=>cardHTML(d,can)).join(''):D.length?'<div class="card muted">Aucune tranchée dans ce filtre.</div>':`<div class="trn-empty"><div class="trn-empty-ic">🚧</div><b>Aucune tranchée réceptionnée</b><span>${can?'« ＋ Réceptionner une tranchée », puis touche le plan au début et à la fin de la tranchée que le terrassier te remet.':'Le chef de chantier réceptionne les tranchées ici.'}</span></div>`;
  el.innerHTML=`<div class="trn">${head}${D.length?'':intro}${kpi}${filt}<div class="trn-list">${cards}</div>${setHTML(cfg,N,can)}${D.length?intro:''}</div>`;
  el.onclick=e=>{const b=e.target.closest('[data-trn]');if(!b||!el.contains(b))return;const id=b.dataset.id;const d=id?trnDocs(net()).find(x=>x.id===id):null;const act=b.dataset.trn;
    if(act==='new')return trnNew();if(act==='filt'){if(A.state)A.state.trnFilt=b.dataset.v;return renderTranchees(el);}if(act==='reg')return openRegistre();
    if(act==='lgdel'){const c=cfgOf(net(),true);c.logos=c.logos||{};c.logos[b.dataset.v]=null;persist(c);return renderTranchees(el);}
    if(!d)return;if(act==='liv')return openPhase(d,'liv',false);if(act==='signrec')return openPhase(d,'rec',false);if(act==='signliv')return openPhase(d,'liv',false);
    if(act==='lev')return openLevee(d);if(act==='pv')return openPV(d);if(act==='plan'){if(A.focus)A.focus(d.id,d.tr);return;}if(act==='menu')return openMenu(d);};
  el.onchange=async e=>{const i=e.target.closest('[data-trncfg]');if(i){const c=cfgOf(net(),true);const v=String(i.value||'').trim();if((c[i.dataset.trncfg]||'')===v)return;c[i.dataset.trncfg]=v;persist(c);A.toast('En-tête des PV enregistré');return;}
    const fl=e.target.closest('[data-trnlogo]');if(fl&&fl.files&&fl.files[0]){const lg=await fileToLogo(fl.files[0]);if(!lg){A.toast('Image illisible');return;}libAdd(lg);const c=cfgOf(net(),true);c.logos=c.logos||{};c.logos[fl.dataset.trnlogo]=lg;persist(c);renderTranchees(el);A.toast('Logo enregistré pour ce chantier');}};}
function who(s){return s?esc(s.name||'')+(s.org&&s.role==='tp'?' <span class="dim">('+esc(s.org)+')</span>':''):'<span class="trn-miss">à signer</span>';}
function cardHTML(d,can){const E=trnEtat(d);const R=d.rec,L=d.liv;const W=trnWeldInfo(d.tr);const open=isOpen(E.k);
  const st1=R?`<div class="trn-step ${phSigned(d,'rec')?(E.nc?'ko':'done'):'wait'}"><b>① Réception · ${dFR(R.at)}</b>${E.nc?` <span class="trn-res">${pl(E.nc,'réserve')}</span>`:''}<small>TP : ${who(sigOf(d,'rec','tp'))} · SCR : ${who(sigOf(d,'rec','scr'))}</small></div>`:'';
  const st2=L?`<div class="trn-step ${phSigned(d,'liv')?'ok':'wait'}"><b>② Livraison · ${dFR(L.at)}</b>${E.ncL?` <span class="trn-res">${pl(E.ncL,'réserve')}</span>`:''}<small>TP : ${who(sigOf(d,'liv','tp'))} · SCR : ${who(sigOf(d,'liv','scr'))}</small></div>`
    :`<div class="trn-step"><b>② Livraison</b> <span class="dim">à faire</span><small>${W.n?`${W.soud}/${W.n} soudées · ${W.manch}/${W.n} manchonnées${W.rep?` · <span class="trn-res">${W.rep} à reprendre</span>`:''}`:'pas de soudure sur ce tronçon'}</small></div>`;
  const dd=durTxt(E)?`<span class="trn-days ${open?daysCls(E.open):''}">${durTxt(E)}</span>`:'';
  const B=[];if(can){if(E.k==='rec_sign')B.push(`<button class="btn primary" data-trn="signrec" data-id="${esc(d.id)}">✍ Signer la réception</button>`);
    if(E.k==='liv_sign')B.push(`<button class="btn primary" data-trn="signliv" data-id="${esc(d.id)}">✍ Signer la livraison</button>`);
    if(E.k==='ouverte'||E.k==='reserves')B.push(`<button class="btn primary" data-trn="liv" data-id="${esc(d.id)}">📦 Livrer pour remblai</button>`);
    if(E.nc&&E.k!=='rec_sign')B.push(`<button class="btn" data-trn="lev" data-id="${esc(d.id)}">🔧 Lever les réserves</button>`);}
  B.push(`<button class="btn" data-trn="pv" data-id="${esc(d.id)}">📄 PV</button>`,`<button class="btn" data-trn="plan" data-id="${esc(d.id)}" title="Voir sur le plan">🗺 Plan</button>`);if(can)B.push(`<button class="btn" data-trn="menu" data-id="${esc(d.id)}" title="Autres actions">⋯</button>`);
  const nph=((R&&R.ph)||[]).length+((L&&L.ph)||[]).length;
  return `<div class="trn-card" data-trnid="${esc(d.id)}" data-etat="${E.k}" style="--c:${E.col}"><div class="trn-top"><span class="trn-num">T${esc(d.num)}</span><div class="trn-ti"><b>${esc(d.nom||d.title||'')}</b><small>${nf(d.len)} m${d.adresse?' · '+esc(d.adresse):''}${nph?' · 📷 '+nph:''}</small></div><div class="trn-sw"><span class="trn-st">${esc(E.lab)}</span>${dd}</div></div>
    <div class="trn-steps">${st1}${st2}</div><div class="trn-btns">${B.join('')}</div></div>`;}
function setHTML(cfg,N,can){const lg=k=>{const x=cfg.logos&&cfg.logos[k];return `<div class="trn-lgset"><small>${k==='client'?'Logo du client (à gauche)':'Logo du terrassier (à droite)'}</small><div class="trn-lgbox">${x&&x.data?`<img src="${x.data}" alt="">`:'<span class="dim">aucun</span>'}</div>${can?`<div class="trn-lgb"><label class="btn sm">${x&&x.data?'Changer':'＋ Choisir une image'}<input type="file" accept="image/*" data-trnlogo="${k}" hidden></label>${x&&x.data?`<button class="btn sm" data-trn="lgdel" data-v="${k}">Retirer</button>`:''}</div>`:''}</div>`;};
  const fld=(k,lab,ph,val)=>`<label class="f">${lab}</label><input class="f" data-trncfg="${k}" value="${esc(val!=null?val:(cfg[k]||''))}" placeholder="${esc(ph)}" ${can?'':'disabled'}>`;
  return `<details class="card trn-set"><summary><b>⚙ En-tête des PV</b> <span class="dim">chantier, maîtrise d'ouvrage et d'œuvre, terrassier, logos</span></summary>
    <div class="trn-g2">${fld('chantier','Intitulé du chantier','ex. Pose de réseaux de chauffage urbain — Ville',cfg.chantier||'')}${fld('moa','Maîtrise d\'ouvrage (client)','ex. le client du marché')}${fld('moe','Maîtrise d\'œuvre','ex. le bureau d\'études')}${fld('tp','Entreprise de terrassement','ex. TP Exemple')}${fld('pose','Entreprise de pose','SCR — Soudure Construction Réseaux')}</div>
    <div class="trn-lgs">${lg('client')}${lg('tp')}</div><div class="hint" style="margin-top:6px">Au moment du PV, tu peux encore changer les logos (ceux du chantier ou ceux gardés sur ce téléphone). Le logo SCR est toujours au centre.</div></details>`;}

/* ══════════ RÉCEPTION / LIVRAISON : le formulaire ══════════ */
export function trnNew(){if(!canAct()){A.toast('Réceptionner une tranchée : droit de l\'onglet Tranchées');return;}
  if(A.pick)A.pick({label:'la tranchée',icon:'🚧',title:'Tranchée à réceptionner',ok:'Valider la tranchée',onDone:tr=>{if(!tr||!tr.length)return;openPhase(newDoc(tr),'rec',true);}});}
/* signature gardée en 360 × 112 (le PV l'affiche à 54 px de haut) : 3 à 4 fois plus légère que le cadre de 640 × 200 — la partie QSE du chantier part entière à chaque enregistrement */
function padImg(id,pad){try{const cv=document.getElementById(id);if(!cv)return pad?pad.png():null;const c2=document.createElement('canvas');c2.width=360;c2.height=112;c2.getContext('2d').drawImage(cv,0,0,c2.width,c2.height);return c2.toDataURL('image/png');}catch(e){return pad?pad.png():null;}}
function signedHTML(s){return `<div class="trn-signed">${s.img?`<img src="${s.img}" alt="signature">`:''}<div><b>✓ ${esc(s.name||'')}</b><small>signé le ${dFR(s.at)} à ${hFR(s.at)}</small></div></div>`;}
function phThumbs(F,ro){return F.ph.map((p,i)=>{p=phOf(p);return `<figure><img src="${esc(p.u)}" alt="photo">${ro||F.keep>i?'':`<button type="button" data-phx="${i}" title="Retirer">×</button>`}</figure>`;}).join('')+(F.busy?`<figure class="trn-phwait"><span>envoi…</span></figure>`:'');}
async function addPhotos(files,F,refresh){for(const f of [...(files||[])]){if(F.ph.length>=8){A.toast('8 photos au plus par étape');break;}F.busy++;refresh();let dta=null;try{dta=A.compressPhoto?await A.compressPhoto(f,1400,.74):null;}catch(e){dta=null;}
    if(dta){let u=null;try{u=A.uploadPhoto?await A.uploadPhoto('tranchee-'+F.id,dta):null;}catch(e){u=null;}F.ph.push({u:u||dta,at:new Date().toISOString()});}F.busy--;refresh();}}
function openPhase(d,ph,fresh){if(!d)return;if(!canAct()){A.toast('Droit de l\'onglet Tranchées nécessaire');return;}const N=net();if(!N)return;const cfg=cfgOf(N,false);const P=PH[ph];
  const cur=d[ph]||{};const locked=phAny(d,ph);const full=phSigned(d,ph);if(full){openPV(d);return;}
  const items=(cur.items&&cur.items.length?cur.items:POINTS[ph].map(p=>({k:p.k,lab:p.lab,e:'',r:''}))).map(i=>Object.assign({},i));
  const F={id:d.id,ph:(cur.ph||[]).map(phOf),keep:locked?(cur.ph||[]).length:0,busy:0,later:false};const W=ph==='liv'?trnWeldInfo(d.tr):null;
  const auto=k=>{if(!W)return null;if(!W.n)return (k==='soud'||k==='manch'||k==='auto')?{t:'aucune soudure sur ce tronçon',ok:true}:null;
    if(k==='soud')return {t:`${W.soud} / ${W.n} soudées${W.rep?` · ${W.rep} à reprendre`:''}`,ok:W.soud===W.n&&!W.rep};if(k==='manch')return {t:`${W.manch} / ${W.n} manchonnées`,ok:W.manch===W.n};if(k==='auto')return {t:`${W.fils} / ${W.n} fils raccordés + DH`,ok:W.fils===W.n};return null;};
  const def=k=>(POINTS[ph].find(p=>p.k===k)||{});const sR={tp:sigOf(d,ph,'tp'),scr:sigOf(d,ph,'scr')};const tpOrg=(d.tp&&d.tp.org)||cfg.tp||'';
  const ptHTML=(it,i)=>{const a=auto(it.k);const p=def(it.k);return `<div class="trn-pt${it.e==='NC'?' nc':''}" data-i="${i}"><div class="trn-pl"><b${p.col?` style="color:${p.col}"`:''}>${esc(it.lab)}</b>${p.aide?`<small>${esc(p.aide)}</small>`:''}${a?`<small class="trn-auto ${a.ok?'ok':'warn'}">${a.ok?'✓':'⚠'} ${esc(a.t)}</small>`:''}</div>
    <div class="trn-seg"><button type="button" data-e="C" class="c${it.e==='C'?' on':''}" ${locked?'disabled':''}>✓ Conforme</button><button type="button" data-e="NC" class="nc${it.e==='NC'?' on':''}" ${locked?'disabled':''}>✗ Non conforme</button></div>
    <input class="f trn-r" data-r="${i}" value="${esc(it.r||'')}" placeholder="${it.e==='NC'?'Réserve : ce qui ne va pas (obligatoire)':'Remarque (facultatif)'}" ${locked?'disabled':''} style="${it.e==='NC'||it.r?'':'display:none'}"></div>`;};
  const sigBox=(role)=>{const s=sR[role];const lab=role==='tp'?'Pour l\'entreprise de terrassement':'Pour SCR';
    if(s)return `<div class="trn-sig"><div class="trn-sh">${lab}</div>${signedHTML(s)}</div>`;
    return `<div class="trn-sig"><div class="trn-sh">${lab}</div>${role==='tp'?`<input class="f" id="trn-tpname" list="trn-tpl" placeholder="Nom de la personne qui signe" autocomplete="off"><datalist id="trn-tpl">${(cfg.tpNoms||[]).map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`:`<input class="f" id="trn-scrname" value="${esc(A.userName?A.userName():'')}" autocomplete="off">`}
      ${sigPadHTML('trn-pad-'+role,role==='tp'?'Signature au doigt du représentant du terrassier':'Signature au doigt pour SCR')}<button type="button" class="btn sm" data-clr="${role}">Effacer le trait</button></div>`;};
  A.openModal(`<div class="trn-form" data-ph="${ph}"><div class="trn-fh"><span class="trn-num" style="--c:${ph==='rec'?BLEU:'#15924d'}">T${esc(d.num)}</span><div><h2>${P.ic} ${P.t}</h2><div class="hint">${esc(d.rep||'')}</div></div></div>
    ${locked?`<div class="trn-info">Déjà signée par ${sR.tp?'le terrassier':'SCR'} : les points sont figés, il reste la signature ${sR.tp?'de SCR':'du terrassier'}.</div>`:''}
    ${ph==='rec'?`<div class="trn-g2"><div><label class="f">Entreprise de terrassement</label><input class="f" id="trn-tporg" value="${esc(tpOrg)}" placeholder="ex. TP Exemple" ${locked?'disabled':''}></div><div><label class="f">Adresse / rue</label><input class="f" id="trn-adr" value="${esc(d.adresse||'')}" placeholder="ex. rue des Lilas, du n° 2 au n° 40"></div></div>
      <label class="f">Équipe SCR concernée</label><input class="f" id="trn-eq" value="${esc(d.equipe||(fresh&&A.equipe?A.equipe():'')||'')}" placeholder="ex. équipe 2">`:''}
    ${locked?'':`<button type="button" class="btn trn-all" id="trn-all">✓ Tout est conforme</button>`}<div class="trn-pts">${items.map(ptHTML).join('')}</div>
    <div class="trn-g2"><div><label class="f">Date ${ph==='rec'?'de la réception':'de la livraison'}</label><input class="f" type="date" id="trn-at" value="${esc(cur.at||todayIso())}" ${locked?'disabled':''}></div>
      <div><label class="f">Photos <span id="trn-phn">(${F.ph.length})</span></label><label class="btn block trn-phbtn">📷 Prendre / ajouter des photos<input type="file" id="trn-ph" accept="image/*" capture="environment" multiple hidden></label></div></div>
    <div class="trn-phs" id="trn-phs">${phThumbs(F,false)}</div>
    <label class="f">Observations (facultatif)</label><textarea class="f" id="trn-note" rows="2" ${locked?'disabled':''}>${esc(cur.note||'')}</textarea>
    <div class="trn-sigs">${sigBox('tp')}${sigBox('scr')}</div><div class="trn-warn" id="trn-warn" hidden></div>
    <div class="actions"><button type="button" class="btn primary block" id="trn-save">✅ ${locked?'Enregistrer la signature':P.ok}</button><button type="button" class="btn block" data-close>Annuler</button></div></div>`);
  const M=document.querySelector('#modal .trn-form');if(!M)return;const $m=s=>M.querySelector(s);const warn=t=>{const w=$m('#trn-warn');if(!w)return;w.hidden=!t;w.innerHTML=t||'';if(t)try{w.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}}; /* racine = le formulaire (recréé à chaque fenêtre) : pas d'écouteurs qui s'empilent sur #modal */
  const pads={tp:sR.tp?null:sigPadInit('trn-pad-tp'),scr:sR.scr?null:sigPadInit('trn-pad-scr')};M.addEventListener('input',()=>{if(!F.later)warn('');});
  M.querySelectorAll('[data-clr]').forEach(b=>b.onclick=()=>{const p=pads[b.dataset.clr];if(p)p.clear();});
  const refresh=()=>{const h=$m('#trn-phs');if(h)h.innerHTML=phThumbs(F,false);const n=$m('#trn-phn');if(n)n.textContent='('+F.ph.length+')';};
  M.addEventListener('click',e=>{const x=e.target.closest('[data-phx]');if(x){F.ph.splice(+x.dataset.phx,1);refresh();}});
  const inp=$m('#trn-ph');if(inp)inp.onchange=()=>{const fs=[...inp.files];inp.value='';addPhotos(fs,F,refresh);};
  if(!locked){M.querySelectorAll('.trn-pt').forEach(row=>{const i=+row.dataset.i;const r=row.querySelector('.trn-r');
      row.querySelectorAll('.trn-seg button').forEach(b=>b.onclick=()=>{items[i].e=b.dataset.e;row.querySelectorAll('.trn-seg button').forEach(x=>x.classList.toggle('on',x===b));row.classList.toggle('nc',b.dataset.e==='NC');
        r.style.display=b.dataset.e==='NC'||r.value?'':'none';r.placeholder=b.dataset.e==='NC'?'Réserve : ce qui ne va pas (obligatoire)':'Remarque (facultatif)';if(b.dataset.e==='NC')try{r.focus();}catch(e){}warn('');});});
    const all=$m('#trn-all');if(all)all.onclick=()=>{M.querySelectorAll('.trn-pt').forEach(row=>{const i=+row.dataset.i;items[i].e='C';row.classList.remove('nc');row.querySelectorAll('.trn-seg button').forEach(x=>x.classList.toggle('on',x.dataset.e==='C'));const r=row.querySelector('.trn-r');if(!r.value)r.style.display='none';r.placeholder='Remarque (facultatif)';});warn('');};}
  $m('#trn-save').onclick=()=>{if(F.busy){A.toast('Photo en cours d\'envoi : un instant');return;}
    if(!locked){M.querySelectorAll('.trn-r').forEach(r=>{items[+r.dataset.r].r=String(r.value||'').trim();});const miss=items.filter(i=>!i.e);if(miss.length){warn('Choisis <b>Conforme</b> ou <b>Non conforme</b> pour : '+miss.map(i=>esc(i.lab)).join(', ')+'.');return;}
      const ncNo=items.filter(i=>i.e==='NC'&&!i.r);if(ncNo.length){warn('Écris la réserve (ce qui ne va pas) pour : '+ncNo.map(i=>esc(i.lab)).join(', ')+'.');return;}}
    const tpName=String(($m('#trn-tpname')||{}).value||'').trim(),scrName=String(($m('#trn-scrname')||{}).value||'').trim();const tpD=!!(pads.tp&&pads.tp.drawn()),scD=!!(pads.scr&&pads.scr.drawn());
    if(tpD&&!tpName){warn('Le <b>nom</b> de la personne du terrassier qui signe.');return;}if(scD&&!scrName){warn('Le <b>nom</b> de la personne qui signe pour SCR.');return;}
    if(!tpD&&!scD&&locked){warn('Signe dans le cadre (un trait au doigt).');return;}
    const missing=(!sR.tp&&!tpD)||(!sR.scr&&!scD);
    if(missing&&!F.later){F.later=true;warn(`Il manque ${(!sR.tp&&!tpD)&&(!sR.scr&&!scD)?'les deux signatures':(!sR.tp&&!tpD)?'la signature du terrassier':'la signature SCR'} : la tranchée restera « à signer » (bouton ✍ sur sa carte). Touche encore « Enregistrer » pour confirmer.`);$m('#trn-save').textContent='Enregistrer sans toutes les signatures';return;}
    const tpOrgV=String(($m('#trn-tporg')||{}).value||tpOrg).trim();const q=qse(N);if(fresh&&!q.docs.includes(d))q.docs.push(d);
    if(!locked){d[ph]=Object.assign({},cur,{at:($m('#trn-at')||{}).value||todayIso(),items:items.map(i=>({k:i.k,lab:i.lab,e:i.e,r:i.r||''})),ph:F.ph.slice(),note:String(($m('#trn-note')||{}).value||'').trim()});if(ph==='liv')d.liv.info=W;}
    else d[ph]=Object.assign({},cur,{ph:F.ph.slice()});
    if(ph==='rec'){d.adresse=String(($m('#trn-adr')||{}).value||'').trim();d.equipe=String(($m('#trn-eq')||{}).value||'').trim();if(!locked)d.tp={org:tpOrgV};}
    d.sigs=Array.isArray(d.sigs)?d.sigs:[];const t0=Date.now();const org=(d.tp&&d.tp.org)||tpOrgV||'';
    if(tpD)d.sigs.push({name:tpName,org,role:'tp',phase:ph,at:new Date(t0).toISOString(),img:padImg('trn-pad-tp',pads.tp)});
    if(scD)d.sigs.push({name:scrName,uid:A.userKey?A.userKey():'',org:'SCR',role:'scr',phase:ph,at:new Date(t0+1).toISOString(),img:padImg('trn-pad-scr',pads.scr)});
    let c=null;if(tpD||(ph==='rec'&&tpOrgV)){c=cfgOf(N,true);if(tpD){c.tpNoms=[tpName].concat((c.tpNoms||[]).filter(n=>n.toLowerCase()!==tpName.toLowerCase())).slice(0,12);}if(ph==='rec'&&tpOrgV)c.tp=tpOrgV;}
    persist(d,c);A.closeModal();const ok=phSigned(d,ph);
    A.toast(ok?`${ph==='rec'?'Réception':'Livraison'} de la tranchée T${d.num} signée — le PV est prêt (📄 PV)`:`Tranchée T${d.num} enregistrée — reste à signer`,4500);if(A.renderAll)A.renderAll();};}
/* lever les réserves de la réception : point par point (date, ce qui a été fait, photo) — signature SCR, celle du terrassier en plus si elle est là */
function openLevee(d){if(!canAct()||!d||!d.rec)return;const NC=(d.rec.items||[]).map((it,i)=>({it,i})).filter(x=>x.it.e==='NC'&&!x.it.fix);if(!NC.length){A.toast('Aucune réserve à lever');return;}
  const F={id:d.id,ph:[],keep:0,busy:0};const sel=new Set(NC.map(x=>x.i));
  A.openModal(`<div class="trn-form"><div class="trn-fh"><span class="trn-num" style="--c:#d1352b">T${esc(d.num)}</span><div><h2>🔧 Lever les réserves</h2><div class="hint">${esc(d.rep||'')}</div></div></div>
    ${NC.map(x=>`<div class="trn-pt nc"><label class="trn-lev"><input type="checkbox" data-lev="${x.i}" checked><span><b>${esc(x.it.lab)}</b><small>Réserve du ${dFR(d.rec.at)} : ${esc(x.it.r||'')}</small></span></label><input class="f trn-r" data-levr="${x.i}" placeholder="Ce qui a été fait (facultatif)"></div>`).join('')}
    <div class="trn-g2"><div><label class="f">Date de la levée</label><input class="f" type="date" id="trn-at" value="${todayIso()}"></div><div><label class="f">Photos <span id="trn-phn">(0)</span></label><label class="btn block trn-phbtn">📷 Photo après correction<input type="file" id="trn-ph" accept="image/*" capture="environment" multiple hidden></label></div></div>
    <div class="trn-phs" id="trn-phs"></div>
    <div class="trn-sigs"><div class="trn-sig"><div class="trn-sh">Pour SCR</div><input class="f" id="trn-scrname" value="${esc(A.userName?A.userName():'')}">${sigPadHTML('trn-pad-scr','Signature au doigt pour SCR (obligatoire)')}<button type="button" class="btn sm" data-clr="scr">Effacer le trait</button></div>
      <div class="trn-sig"><div class="trn-sh">Pour le terrassier <span class="dim">(facultatif)</span></div><input class="f" id="trn-tpname" list="trn-tpl" placeholder="Nom"><datalist id="trn-tpl">${(cfgOf(net(),false).tpNoms||[]).map(n=>`<option value="${esc(n)}">`).join('')}</datalist>${sigPadHTML('trn-pad-tp','Signature au doigt du terrassier')}<button type="button" class="btn sm" data-clr="tp">Effacer le trait</button></div></div>
    <div class="trn-warn" id="trn-warn" hidden></div><div class="actions"><button type="button" class="btn primary block" id="trn-save">✅ Lever les réserves cochées</button><button type="button" class="btn block" data-close>Annuler</button></div></div>`);
  const M=document.querySelector('#modal .trn-form');if(!M)return;const $m=s=>M.querySelector(s);const warn=t=>{const w=$m('#trn-warn');w.hidden=!t;w.innerHTML=t||'';};
  const pads={scr:sigPadInit('trn-pad-scr'),tp:sigPadInit('trn-pad-tp')};M.querySelectorAll('[data-clr]').forEach(b=>b.onclick=()=>pads[b.dataset.clr].clear());
  M.querySelectorAll('[data-lev]').forEach(c=>c.onchange=()=>{if(c.checked)sel.add(+c.dataset.lev);else sel.delete(+c.dataset.lev);});
  const refresh=()=>{$m('#trn-phs').innerHTML=phThumbs(F,false);$m('#trn-phn').textContent='('+F.ph.length+')';};M.addEventListener('click',e=>{const x=e.target.closest('[data-phx]');if(x){F.ph.splice(+x.dataset.phx,1);refresh();}});
  const inp=$m('#trn-ph');inp.onchange=()=>{const fs=[...inp.files];inp.value='';addPhotos(fs,F,refresh);};
  $m('#trn-save').onclick=()=>{if(F.busy){A.toast('Photo en cours d\'envoi : un instant');return;}if(!sel.size){warn('Coche au moins une réserve levée.');return;}
    const sn=String($m('#trn-scrname').value||'').trim(),tn=String($m('#trn-tpname').value||'').trim();if(!pads.scr.drawn()||!sn){warn('La signature SCR (nom et trait au doigt) est obligatoire.');return;}if(pads.tp.drawn()&&!tn){warn('Le nom de la personne du terrassier qui signe.');return;}
    const at=$m('#trn-at').value||todayIso();const t0=Date.now();const by=A.userName?A.userName():'';
    sel.forEach(i=>{const it=d.rec.items[i];if(it)it.fix={at,r:String(($m(`[data-levr="${i}"]`)||{}).value||'').trim(),by,ph:F.ph.slice()};});
    d.sigs=Array.isArray(d.sigs)?d.sigs:[];d.sigs.push({name:sn,uid:A.userKey?A.userKey():'',org:'SCR',role:'scr',phase:'lev',at:new Date(t0+1).toISOString(),img:padImg('trn-pad-scr',pads.scr)});
    if(pads.tp.drawn())d.sigs.push({name:tn,org:(d.tp&&d.tp.org)||'',role:'tp',phase:'lev',at:new Date(t0).toISOString(),img:padImg('trn-pad-tp',pads.tp)});
    persist(d);A.closeModal();A.toast(pl(sel.size,'réserve levée','réserves levées')+' — tranchée T'+d.num,4000);if(A.renderAll)A.renderAll();};}
function openMenu(d){const E=trnEtat(d);const signed=phAny(d,'rec')||phAny(d,'liv');
  A.openModal(`<h2 style="margin:0 0 4px">Tranchée T${esc(d.num)}</h2><div class="hint" style="margin-bottom:8px">${esc(d.rep||'')} · ${esc(E.lab)}</div><div class="trn-menu">
    <button class="btn block" data-m="plan">🗺 Voir sur le plan</button><button class="btn block" data-m="pv">📄 PV (choix des logos)</button>
    ${d.rec&&!phSigned(d,'rec')?'<button class="btn block" data-m="signrec">✍ Compléter / signer la réception</button>':''}${d.liv&&!phSigned(d,'liv')?'<button class="btn block" data-m="signliv">✍ Compléter / signer la livraison</button>':''}
    <button class="btn block trn-del" data-m="del">🗑 Supprimer la tranchée</button></div><div class="trn-warn" id="trn-warn" hidden></div><div class="actions"><button class="btn block" data-close>Fermer</button></div>`);
  const M=document.getElementById('modal');let armed=false;
  M.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const k=b.dataset.m;if(k==='plan'){A.closeModal();if(A.focus)A.focus(d.id,d.tr);return;}if(k==='pv')return openPV(d);if(k==='signrec')return openPhase(d,'rec',false);if(k==='signliv')return openPhase(d,'liv',false);
    if(k==='del'){if(!armed){armed=true;const w=M.querySelector('#trn-warn');w.hidden=false;w.innerHTML=signed?'Elle a déjà des <b>signatures</b> : son PV ne sera plus dans l\'appli (garde-le si tu l\'as envoyé). Touche encore « Supprimer » pour confirmer.':'Touche encore « Supprimer » pour confirmer.';b.textContent='🗑 Supprimer définitivement';return;}
      d.deleted=true;d.delAt=new Date().toISOString();d.delBy=A.userName?A.userName():'';persist(d);A.closeModal();A.toast('Tranchée T'+d.num+' supprimée');if(A.renderAll)A.renderAll();}});}

/* ══════════ LOGOS ET PV ══════════ */
const LK='trace:pvLogos'; /* bibliothèque de logos de l'appareil (client, terrassiers) : réutilisés d'un chantier à l'autre */
function libLoad(){try{const v=JSON.parse(localStorage.getItem(LK)||'[]');return Array.isArray(v)?v.filter(x=>x&&x.data):[];}catch(e){return [];}}
function libAdd(lg){if(!lg||!lg.data)return;try{const L=libLoad().filter(x=>x.data!==lg.data);L.unshift(lg);let k=Math.min(L.length,10);while(k>0){try{localStorage.setItem(LK,JSON.stringify(L.slice(0,k)));break;}catch(e){k--;}}}catch(e){}}
function fileToLogo(f){return new Promise(res=>{try{const rd=new FileReader();rd.onerror=()=>res(null);rd.onload=()=>{const im=new Image();im.onerror=()=>res(null);im.onload=()=>{try{const W=im.naturalWidth||im.width||300,H=im.naturalHeight||im.height||120;const s=Math.min(1,560/W,240/H);
      const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(W*s));cv.height=Math.max(1,Math.round(H*s));const cx=cv.getContext('2d');cx.drawImage(im,0,0,cv.width,cv.height);let out=cv.toDataURL('image/png');
      if(out.length>300000){const c2=document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;const x2=c2.getContext('2d');x2.fillStyle='#fff';x2.fillRect(0,0,c2.width,c2.height);x2.drawImage(cv,0,0);out=c2.toDataURL('image/jpeg',.86);}
      res({id:'lg'+Date.now().toString(36),nom:String(f.name||'logo').replace(/\.[^.]+$/,'').slice(0,40),data:out,at:new Date().toISOString()});}catch(e){res(null);}};im.src=rd.result;};rd.readAsDataURL(f);}catch(e){res(null);}});}
function openPV(d){if(!d)return;const N=net();if(!N)return;const cfg=cfgOf(N,false);const pool=[];const add=(lg,tag)=>{if(!lg||!lg.data)return;const ex=pool.find(x=>x.data===lg.data);if(ex){if(tag&&!ex.tag)ex.tag=tag;return;}pool.push(Object.assign({},lg,{tag:tag||''}));};
  add(cfg.logos&&cfg.logos.client,'client du chantier');add(cfg.logos&&cfg.logos.tp,'terrassier du chantier');libLoad().forEach(x=>add(x));
  const sel={L:(cfg.logos&&cfg.logos.client&&cfg.logos.client.data)||'',R:(cfg.logos&&cfg.logos.tp&&cfg.logos.tp.data)||''};const E=trnEtat(d);const can=canAct();
  const row=k=>`<div class="trn-lgslot"><div class="trn-sh">${k==='L'?'À gauche — le client':'À droite — le terrassier'}</div><div class="trn-lgrow"><button type="button" class="trn-lg${!sel[k]?' on':''}" data-lg="${k}" data-i="-1">aucun</button>${pool.map((x,i)=>`<button type="button" class="trn-lg${sel[k]===x.data?' on':''}" data-lg="${k}" data-i="${i}" title="${esc(x.nom||'')}${x.tag?' · '+esc(x.tag):''}"><img src="${x.data}" alt=""></button>`).join('')}<label class="trn-lg trn-lgadd">＋ Image<input type="file" accept="image/*" data-lgadd="${k}" hidden></label></div></div>`;
  const draw=()=>{A.openModal(`<div class="trn-form trn-pvf"><div class="trn-fh"><span class="trn-num" style="--c:${E.col}">T${esc(d.num)}</span><div><h2>📄 PV de la tranchée</h2><div class="hint">${esc(E.lab)} · ${esc(d.rep||'')}</div></div></div>
      <div class="trn-lgprev"><div>${sel.L?`<img src="${sel.L}" alt="">`:'<span class="dim">—</span>'}</div><div><img src="${LOGO_PNG}" alt="SCR"></div><div>${sel.R?`<img src="${sel.R}" alt="">`:'<span class="dim">—</span>'}</div></div>
      ${row('L')}${row('R')}<label class="tgl trn-tgl"><input type="checkbox" id="trn-pvph" checked> <span>Photos en annexe (${((d.rec&&d.rec.ph)||[]).length+((d.liv&&d.liv.ph)||[]).length})</span></label>
      <div class="actions"><button type="button" class="btn primary block" id="trn-pvgo">📄 Ouvrir le PV (imprimer, PDF, envoyer)</button><button type="button" class="btn block" data-close>Fermer</button></div></div>`);
    const M=document.getElementById('modal');
    M.querySelectorAll('[data-lg]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel[b.dataset.lg]=i<0?'':(pool[i]||{}).data||'';draw();});
    M.querySelectorAll('[data-lgadd]').forEach(inp=>inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;const lg=await fileToLogo(f);if(!lg){A.toast('Image illisible');return;}libAdd(lg);add(lg,'');sel[inp.dataset.lgadd]=lg.data;draw();});
    M.querySelector('#trn-pvgo').onclick=()=>{const pick=v=>v?Object.assign({},pool.find(x=>x.data===v)||{data:v}):null;const L=pick(sel.L),R=pick(sel.R);if(L)delete L.tag;if(R)delete R.tag;
      const html=trnPVHTML(d,{L,R,photos:M.querySelector('#trn-pvph').checked});const w=window.open('','_blank');
      if(can){const c=cfgOf(N,true);c.logos=c.logos||{};const same=(a,b)=>((a&&a.data)||'')===((b&&b.data)||'');if(!same(c.logos.client,L)||!same(c.logos.tp,R)){c.logos.client=L;c.logos.tp=R;persist(c);}}
      if(!w){A.toast('Autorise les fenêtres pop-up pour afficher le PV');return;}w.document.write(html);w.document.close();A.closeModal();};};
  draw();}
/* plan de repérage : le réseau autour, la tranchée en bleu, début (vert) et fin (rouge) — unités du plan, cadrage sur la tranchée et ses abords */
function miniMap(tr){try{const L=lines();const cOf=l=>l&&l.cond&&l.cond.A?'A':(l&&l.cond&&l.cond.R?'R':null);const span=[];
    (tr||[]).forEach(t=>{const l=L[t.line];const c=cOf(l);if(!c)return;(A.trPath(Object.assign({},t,{cond:c}))||[]).forEach(p=>{if(p&&p.length>1)span.push(p);});});if(!span.length)return '';
    const bb=P=>{let a=1e15,b=1e15,c=-1e15,e=-1e15;P.forEach(pl=>pl.forEach(p=>{a=Math.min(a,p.x);b=Math.min(b,p.y);c=Math.max(c,p.x);e=Math.max(e,p.y);}));return [a,b,c,e];};
    const all=[];Object.values(L).forEach(l=>{const c=cOf(l);const len=+(A.lineLen?A.lineLen(l):0)||0;if(!c||!(len>0))return;(A.trPath({line:l.id,m0:0,m1:len,cond:c})||[]).forEach(p=>{if(p&&p.length>1)all.push(p);});});
    const S=bb(span),T=all.length?bb(all):S;const W=270,H=170;let w=Math.max((S[2]-S[0])*1.7,(T[2]-T[0])*.22,1),h=Math.max((S[3]-S[1])*1.7,(T[3]-T[1])*.22,1);if(w/h>W/H)h=w*H/W;else w=h*W/H;
    const cx=(S[0]+S[2])/2,cy=(S[1]+S[3])/2,vb=[cx-w/2,cy-h/2,w,h];const inB=pl=>{const b=bb([pl]);return !(b[2]<vb[0]-w*.1||b[0]>vb[0]+w*1.1||b[3]<vb[1]-h*.1||b[1]>vb[1]+h*1.1);};
    const t0=tr[0],l0=L[t0.line];const pa=l0&&A.posAt?A.posAt(l0,Math.min(t0.m0,t0.m1)):null,pb=l0&&A.posAt?A.posAt(l0,Math.max(t0.m0,t0.m1)):null;const r=w/55;
    return `<svg class="pv-map" viewBox="${vb.map(v=>+v.toFixed(2)).join(' ')}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"><g class="n">${all.filter(inB).map(p=>`<path d="${A.pathD(p)}"/>`).join('')}</g><g class="s">${span.map(p=>`<path d="${A.pathD(p)}"/>`).join('')}</g>${pa?`<circle cx="${pa.x.toFixed(2)}" cy="${pa.y.toFixed(2)}" r="${r.toFixed(2)}" fill="#15924d" stroke="#fff" stroke-width="${(r/3).toFixed(2)}"/>`:''}${pb?`<circle cx="${pb.x.toFixed(2)}" cy="${pb.y.toFixed(2)}" r="${r.toFixed(2)}" fill="#d1352b" stroke="#fff" stroke-width="${(r/3).toFixed(2)}"/>`:''}</svg>`;}catch(e){return '';}}
const PV_CSS=`body{background:#e9edf1;padding:18px 10px 90px;font-family:"Montserrat","Poppins","Avenir Next","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif}
.pv{--b:${BLEU};position:relative;max-width:800px;margin:0 auto;background-color:#f9f7f0;padding:30px 34px 20px;box-shadow:0 8px 30px rgba(0,0,0,.12);
  background-image:repeating-linear-gradient(90deg,var(--b) 0 38px,transparent 38px 60px),repeating-linear-gradient(90deg,var(--b) 0 38px,transparent 38px 60px),linear-gradient(var(--b),var(--b)),linear-gradient(var(--b),var(--b));
  background-size:100% 10px,100% 10px,10px 100%,10px 100%;background-position:0 0,0 100%,0 0,100% 0;background-repeat:no-repeat}
.pv-logos{display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;align-items:center;margin:2px 0 6px}.pv-logos div{height:70px;display:flex;align-items:center;justify-content:center}.pv-logos img{max-height:70px;max-width:100%;object-fit:contain;mix-blend-mode:multiply}
.pv-ttl{display:flex;align-items:center;gap:18px;margin:8px 0 14px}.pv-chk{flex:none;width:70px;height:70px;border-radius:50%;background:var(--b);display:flex;align-items:center;justify-content:center}.pv-chk svg{width:42px;height:42px}
.pv h1{font-size:21px;line-height:1.2;font-weight:900;letter-spacing:.05em;text-transform:uppercase;color:#111;margin:0}.pv-no{font-size:11.5px;color:#4c4c4c;margin-top:5px;letter-spacing:.04em}.pv-no b{color:var(--c,#111)}
.pv-info{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:16px;align-items:start}.pv-f{font-size:12px;margin:0 0 5px;line-height:1.35}.pv-f b{font-weight:900;letter-spacing:.07em;text-transform:uppercase;margin-right:4px}.pv-f span{text-transform:uppercase;letter-spacing:.03em}.pv-f.rep span{text-transform:none;letter-spacing:0}.pv-f i{color:#9a958c}
.pv-mapw{background:#fff;border:1px solid #cfe5f4;border-radius:10px;padding:4px}.pv-map{display:block;width:100%;height:170px}.pv-map .n path{fill:none;stroke:#b8c1c9;stroke-width:2.2px;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}.pv-map .s path{fill:none;stroke:var(--b);stroke-width:7px;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.pv-leg{font-size:10px;color:#6b6b6b;text-align:center;margin-top:2px}.pv-leg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin:0 3px 0 6px;vertical-align:-1px}
.pv-sec{break-inside:avoid;page-break-inside:avoid}.pv-band{display:flex;align-items:center;gap:16px;background:var(--b);color:#fff;font-weight:900;font-size:19px;letter-spacing:.07em;text-transform:uppercase;padding:8px 18px;margin:18px 46px 8px 0}.pv-band em{font-style:normal;font-size:24px}.pv-band small{margin-left:auto;font-size:11px;letter-spacing:.04em;font-weight:700;text-transform:none;background:#ffffff2e;border-radius:999px;padding:3px 10px}
table.pv-t{width:100%;border-collapse:collapse;font-size:11.5px}.pv-t th{text-align:left;font-weight:900;letter-spacing:.1em;text-transform:uppercase;font-size:11px;color:#111;padding:6px 6px;border:0;border-bottom:2px solid #111}
.pv-t td{padding:6px 6px;border:0;border-bottom:1px solid #e3e0d6;vertical-align:top;background:transparent!important}.pv-t td.pt{text-transform:uppercase;letter-spacing:.06em;font-weight:600}.pv-t td.et{white-space:nowrap;font-weight:800}.pv-t td.dt{white-space:nowrap}
.pv-t .ok{color:#15924d}.pv-t .ko{color:#d1352b}.pv-t .lev{display:block;color:#15673a;font-weight:700}.pv-t .vide{color:#b2aea4}
.pv-sub{font-size:11px;color:#4c4c4c;margin:6px 0 0}.pv-sigs{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:9px}.pv-sig{background:#fff;border:1px solid #dfe6ec;border-radius:10px;padding:7px 11px;min-height:96px;display:flex;flex-direction:column}
.pv-sig small{font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:#6b6b6b;font-weight:800}.pv-sig b{font-size:12.5px;margin-top:1px}.pv-sig img{height:54px;max-width:100%;object-fit:contain;align-self:flex-start;margin-top:2px}.pv-sig em{font-style:normal;font-size:10px;color:#6b6b6b;margin-top:auto}.pv-sig.vide{border-style:dashed}
.pv-lev{font-size:10.5px;color:#15673a;margin-top:6px}.pv-foot{margin-top:16px;padding-top:7px;border-top:1px solid #dcd8cd;display:flex;justify-content:space-between;gap:10px;font-size:9.5px;color:#7a766d}
.pv-annexe{max-width:800px;margin:18px auto 0;background:#fff;padding:22px 26px;box-shadow:0 8px 30px rgba(0,0,0,.12)}.pv-annexe h2{font-size:15px;margin:0 0 10px;letter-spacing:.04em;text-transform:uppercase}.pv-annexe h2::before{display:none}
.pv-phs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pv-phs figure{margin:0;break-inside:avoid}.pv-phs img{width:100%;max-height:330px;object-fit:contain;background:#f4f4f2;border-radius:8px;border:1px solid #e3e0d6;display:block}.pv-phs figcaption{font-size:10px;color:#6b6b6b;margin-top:3px;text-align:center}
@media (max-width:640px){.pv{padding:22px 18px 16px}.pv-info{grid-template-columns:1fr}.pv-band{margin-right:0;font-size:16px}.pv h1{font-size:17px}.pv-sigs{grid-template-columns:1fr}}
@media print{@page{size:A4;margin:7mm}body{background:#fff;padding:0}.pv,.pv-annexe{box-shadow:none;max-width:none;margin:0}.pv-annexe{page-break-before:always;break-before:page;padding:0}}`;
export function trnPVHTML(d,o){o=o||{};const N=net()||{};const cfg=cfgOf(N,false);const E=trnEtat(d);
  const L=o.L!==undefined?o.L:((cfg.logos&&cfg.logos.client)||null),R=o.R!==undefined?o.R:((cfg.logos&&cfg.logos.tp)||null);const lg=x=>x&&x.data?`<img src="${x.data}" alt="${esc(x.nom||'')}">`:'';
  const fld=(k,v,c)=>`<div class="pv-f${c?' '+c:''}"><b>${k} :</b> <span>${v?esc(v):'<i>—</i>'}</span></div>`;
  const sigBox=(ph,role)=>{const s=sigOf(d,ph,role);const lab=role==='tp'?'Pour l\'entreprise de terrassement':'Pour SCR';
    return s?`<div class="pv-sig"><small>${lab}</small><b>${esc(s.name||'')}${role==='tp'&&s.org?' — '+esc(s.org):''}</b>${s.img?`<img src="${s.img}" alt="signature">`:''}<em>signé le ${dFR(s.at)} à ${hFR(s.at)}</em></div>`:`<div class="pv-sig vide"><small>${lab}</small><b>&nbsp;</b><em>nom, date et signature</em></div>`;};
  const sec=ph=>{const X=d[ph];const items=X&&X.items&&X.items.length?X.items:POINTS[ph].map(p=>({k:p.k,lab:p.lab,e:''}));const col=k=>((POINTS[ph].find(p=>p.k===k)||{}).col)||'';
    const rows=items.map(it=>`<tr><td class="pt"${col(it.k)?` style="color:${col(it.k)};font-weight:800"`:''}>${esc(it.lab)}</td><td class="et">${it.e==='C'?'<span class="ok">✓ Conforme</span>':it.e==='NC'?'<span class="ko">✗ Non conforme</span>':'<span class="vide">—</span>'}</td><td class="dt">${X&&it.e?dFR(X.at):''}</td><td>${esc(it.r||'')}${it.fix?`<span class="lev">✓ Levée le ${dFR(it.fix.at)}${it.fix.r?' : '+esc(it.fix.r):''}</span>`:''}</td></tr>`).join('');
    const info=ph==='liv'&&X&&X.info&&X.info.n?`<div class="pv-sub">Avancement relevé par Tracé à la livraison : <b>${X.info.soud}/${X.info.n}</b> soudures · <b>${X.info.manch}/${X.info.n}</b> manchons · <b>${X.info.fils}/${X.info.n}</b> fils raccordés + DH${X.info.rep?` · <b style="color:#d1352b">${X.info.rep} à reprendre</b>`:''}.</div>`:'';
    const nph=X&&X.ph?X.ph.length:0;const note=X&&X.note?`<div class="pv-sub"><b>Observations :</b> ${esc(X.note)}</div>`:'';
    const lev=ph==='rec'?sigsOf(d,'lev','scr').concat(sigsOf(d,'lev','tp')).sort((a,b)=>String(a.at).localeCompare(String(b.at))):[];
    return `<div class="pv-sec"><div class="pv-band"><em>${PH[ph].n}.</em> ${ph==='rec'?'Réception de la tranchée':'Livraison de la tranchée'}${nph?`<small>📷 ${pl(nph,'photo')}${o.photos===false?'':' en annexe'}</small>`:''}</div>
      <table class="pv-t"><tr><th>Point de contrôle</th><th>État</th><th>Date</th><th>Observations</th></tr>${rows}</table>${info}${note}
      <div class="pv-sigs">${sigBox(ph,'tp')}${sigBox(ph,'scr')}</div>${lev.length?`<div class="pv-lev">Levée des réserves signée par ${lev.map(s=>esc(s.name)+(s.role==='tp'?' (terrassier)':' (SCR)')+' le '+dFR(s.at)+' à '+hFR(s.at)).join(' · ')}.</div>`:''}</div>`;};
  const phs=[];[['rec','Réception'],['liv','Livraison']].forEach(([k,lab])=>{const X=d[k];(X&&X.ph||[]).forEach(p=>{p=phOf(p);if(p.u)phs.push({u:p.u,cap:lab+(p.at?' · '+dFR(p.at)+' '+hFR(p.at):'')});});
    (k==='rec'&&X&&X.items||[]).forEach(it=>{(it.fix&&it.fix.ph||[]).forEach(p=>{p=phOf(p);if(p.u)phs.push({u:p.u,cap:'Levée de réserve · '+esc(it.lab)+' · '+dFR(it.fix.at)});});});});
  const body=`<div class="pv" style="--c:${E.col}"><div class="pv-logos"><div>${lg(L)}</div><div><img src="${LOGO_PNG}" alt="SCR"></div><div>${lg(R)}</div></div>
    <div class="pv-ttl"><div class="pv-chk"><svg viewBox="0 0 24 24"><path d="M5 12.6l4.3 4.3L19.2 7" fill="none" stroke="#fff" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div><h1>Fiche de suivi d'avancement des travaux en tranchée</h1><div class="pv-no">Procès-verbal n° <b>T${esc(d.num)}</b> · <b>${esc(E.lab)}</b>${durTxt(E)?' · '+durTxt(E):''}</div></div></div>
    <div class="pv-info"><div>${fld('Chantier',cfg.chantier||N.name||'')}${fld('Maîtrise d\'ouvrage',cfg.moa)}${fld('Maîtrise d\'œuvre',cfg.moe)}${fld('Entreprise de terrassement',(d.tp&&d.tp.org)||cfg.tp)}${fld('Entreprise de pose',cfg.pose||'SCR — Soudure Construction Réseaux')}${fld('Équipe concernée',d.equipe)}${fld('Adresse',d.adresse)}${fld('Repères',d.rep,'rep')}</div>
      <div class="pv-mapw">${miniMap(d.tr)||'<div class="pv-leg" style="padding:60px 0">plan indisponible</div>'}<div class="pv-leg"><i style="background:#15924d"></i>début <i style="background:#d1352b"></i>fin · ${nf(d.len)} m</div></div></div>
    ${sec('rec')}${sec('liv')}<div class="pv-foot"><span><b>SCR</b> · Soudure Construction Réseaux · PV établi avec Tracé</span><span>Signatures au doigt, horodatées · édité le ${dFR(new Date().toISOString())}</span></div></div>
    ${o.photos!==false&&phs.length?`<div class="pv-annexe"><h2>Annexe — photos de la tranchée T${esc(d.num)}</h2><div class="pv-phs">${phs.map(p=>`<figure><img src="${esc(p.u)}" alt=""><figcaption>${p.cap}</figcaption></figure>`).join('')}</div></div>`:''}`;
  return docHTML({title:'PV tranchée T'+d.num+' — '+(cfg.chantier||N.name||''),body,css:PV_CSS,head:false,foot:false});}
/* registre : toutes les tranchées du chantier sur une page (réunion de chantier) */
function openRegistre(){const N=net();if(!N)return;const D=trnDocs(N).slice().sort((a,b)=>(+a.num||0)-(+b.num||0));const K=trnStats(N);const cfg=cfgOf(N,false);
  const s=(d,ph)=>{const a=sigOf(d,ph,'tp'),b=sigOf(d,ph,'scr');return a||b?`${a?esc(a.name):'<span class="ko">TP ?</span>'} / ${b?esc(b.name):'<span class="ko">SCR ?</span>'}`:'';};
  const rows=D.map(d=>{const E=trnEtat(d);return `<tr><td><b>T${esc(d.num)}</b></td><td>${esc(d.rep||'')}${d.adresse?'<br><span class="muted">'+esc(d.adresse)+'</span>':''}</td><td class="n">${nf(d.len)}</td><td>${d.rec?dFR(d.rec.at):''}<br><span class="muted">${s(d,'rec')}</span></td><td>${E.nc?`<span class="ko">${E.nc} à lever</span>`:d.rec&&(d.rec.items||[]).some(i=>i.fix)?'<span class="ok">levées</span>':'—'}</td><td>${d.liv?dFR(d.liv.at):''}<br><span class="muted">${s(d,'liv')}</span></td><td class="n">${E.k==='vide'?'':E.open}</td><td><span class="tag" style="background:${E.col}">${esc(E.lab)}</span></td></tr>`;}).join('');
  const html=docHTML({title:'Registre des tranchées — '+(cfg.chantier||N.name||''),h1:'Registre des tranchées',kicker:'Chantier · réception et livraison des tranchées',sub:esc(cfg.chantier||N.name||''),landscape:true,
    meta:[['Terrassier',esc(cfg.tp||'—')],['Réceptionnés',nf(K.mRec,0)+' m'],['Livrés',nf(K.mLiv,0)+' m'],['Ouverts chez SCR',nf(K.mOpen,0)+' m'],['Réserves',String(K.res)],['Réseau',nf(K.total,0)+' m']],
    body:`<table><tr><th>N°</th><th>Repères</th><th class="n">m</th><th>Réception · signataires TP / SCR</th><th>Réserves</th><th>Livraison · signataires</th><th class="n">Jours ouverte</th><th>État</th></tr>${rows}</table>`});
  const w=window.open('','_blank');if(!w){A.toast('Autorise les fenêtres pop-up pour afficher le registre');return;}w.document.write(html);w.document.close();}

/* ══════════ SUR LE PLAN ══════════ */
/* une bande translucide le long de la tranchée (couleur de son état), pointillée tant qu'une signature manque ; étiquette quand on zoome ou depuis 🗺 */
export function trnOverlayHTML(k,w){try{if(!A||!A.state)return '';const N=net();if(!N)return '';const S=A.state;const all=!S.show||S.show.tranchees!==false;const foc=S.trnFocus||null;if(!all&&!foc)return '';
    const D=trnDocs(N);if(!D.length)return '';const L=lines();let h='',lab='';
    D.forEach(d=>{const isF=foc===d.id;if(!all&&!isF)return;const E=trnEtat(d);const dash=E.k==='rec_sign'||E.k==='liv_sign';
      (d.tr||[]).forEach(t=>{const l=L[t.line];if(!l)return;const c=l.cond&&l.cond.A?'A':'R';(A.trPath(Object.assign({},t,{cond:c}))||[]).forEach(p=>{if(!p||p.length<2)return;h+=`<path d="${A.pathD(p)}" stroke="${E.col}" stroke-width="${(w*(isF?3.6:2.6)).toFixed(3)}" fill="none" stroke-linecap="butt" stroke-linejoin="round" opacity="${isF?.45:.26}"${dash?` stroke-dasharray="${(12/k).toFixed(3)} ${(7/k).toFixed(3)}"`:''}/>`;});});
      const t0=(d.tr||[])[0];const l0=t0&&L[t0.line];if(!l0||!A.posAt)return;const pa=A.posAt(l0,t0.m0),pb=A.posAt(l0,t0.m1);if(!pa||!pb)return;if(!isF&&Math.hypot(pb.x-pa.x,pb.y-pa.y)*k<110)return;
      const q=A.posAt(l0,(t0.m0+t0.m1)/2);const txt='🚧 T'+d.num+' · '+E.lab+(isOpen(E.k)?' · '+E.open+' j':'');lab+=`<g transform="translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) scale(${(1/k).toFixed(5)})"><rect x="-4" y="14" width="${Math.min(300,txt.length*6.4+14)}" height="18" rx="5" fill="${E.col}" opacity=".94"/><text x="3" y="27" font-size="11" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${esc(txt)}</text></g>`;});
    return h+lab;}catch(e){return '';}}
/* pastille de l'onglet : tranchées dont une signature manque */
export function trnBadge(){try{const b=typeof document!=='undefined'&&document.querySelector('#tabbar [data-tab="tranchees"]');if(!b)return;const N=net();const n=N&&canAct()?trnDocs(N).filter(d=>{const k=trnEtat(d).k;return k==='rec_sign'||k==='liv_sign';}).length:0;
  let i=b.querySelector('.qseBadge');if(!n){if(i)i.remove();return;}if(!i){i=document.createElement('i');i.className='qseBadge';b.appendChild(i);}if(i.textContent!==String(n))i.textContent=String(n);}catch(e){}}
/* tests (window.TRACE.tranchees) */
export const trnTest={docs:()=>{const N=net();return N?JSON.parse(JSON.stringify(trnDocs(N))):[];},etat:id=>{const N=net();const d=N&&trnDocs(N).find(x=>x.id===id);return d?trnEtat(d):null;},stats:()=>trnStats(),
  cfg:()=>{const N=net();return N?JSON.parse(JSON.stringify(cfgOf(N,false))):{};},pv:(id,o)=>{const N=net();const d=N&&trnDocs(N).find(x=>x.id===id);return d?trnPVHTML(d,o||{}):'';},lib:()=>libLoad().map(x=>x.nom),points:()=>JSON.parse(JSON.stringify(POINTS))};

/* ══════════ STYLE ══════════ */
function css(){if(typeof document==='undefined'||document.getElementById('css-trn-1712'))return;const s=document.createElement('style');s.id='css-trn-1712';s.textContent=`
.trn{display:flex;flex-direction:column;gap:10px}.trn-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.trn-hb{display:flex;gap:6px;flex-wrap:wrap}.trn-hb .btn{min-height:46px}.trn-new{font-size:14.5px}
.trn-intro{font-size:13px;color:#4f4a45;background:#f2f9fe;border:1px solid #cfe7f6;border-radius:12px;padding:10px 12px;line-height:1.45}
.trn-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:6px}.trn-k{background:#fff;border:1px solid #e7e3df;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:1px}.trn-k b{font-size:19px;color:#221f1f;line-height:1.15}.trn-k span{font-size:11.5px;color:#766f6f}
.trn-k.blue b{color:#0a7fc0}.trn-k.ok b{color:#15924d}.trn-k.warn b{color:#b45309}.trn-k.bad b{color:#c0392b}.trn-k.dim b{color:#8a877f}
.trn-bar{height:9px;border-radius:5px;background:#ecebe6;overflow:hidden;display:flex}.trn-bar i{display:block;height:100%}.trn-leg{display:flex;gap:4px 12px;flex-wrap:wrap;font-size:11px;color:#766f6f}.trn-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.trn-filt{display:flex;gap:6px;overflow-x:auto;padding:1px 1px 3px;-webkit-overflow-scrolling:touch}.trn-filt button{flex:0 0 auto;min-height:42px;padding:0 13px;border-radius:21px;border:1.5px solid #e2ddd7;background:#fff;font:inherit;font-size:13px;font-weight:600;color:#221f1f;cursor:pointer}.trn-filt button b{color:#766f6f;margin-left:2px}.trn-filt button.on{background:#221f1f;color:#fff;border-color:#221f1f}.trn-filt button.on b{color:#fff}
.trn-list{display:flex;flex-direction:column;gap:8px}.trn-card{background:#fff;border:1px solid #e7e3df;border-left:6px solid var(--c,#8a877f);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.trn-top{display:flex;gap:10px;align-items:flex-start}.trn-num{flex:none;min-width:40px;height:40px;border-radius:11px;background:var(--c,#8a877f);color:#fff;font-weight:800;font-size:14px;display:inline-flex;align-items:center;justify-content:center;padding:0 7px}
.trn-ti{flex:1;min-width:0}.trn-ti b{display:block;font-size:14.5px;line-height:1.25}.trn-ti small{display:block;color:#766f6f;font-size:12px;margin-top:2px}.trn-sw{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none}
.trn-st{font-size:12px;font-weight:800;color:var(--c);background:color-mix(in srgb,var(--c) 11%,#fff);border-radius:999px;padding:4px 10px;white-space:nowrap}.trn-days{font-size:11.5px;color:#766f6f;white-space:nowrap}.trn-days.warn{color:#b45309;font-weight:700}.trn-days.bad{color:#c0392b;font-weight:700}
.trn-steps{display:grid;grid-template-columns:1fr 1fr;gap:6px}@media (max-width:560px){.trn-steps{grid-template-columns:1fr}.trn-top{flex-wrap:wrap}.trn-sw{flex:1 1 100%;flex-direction:row;align-items:center;justify-content:flex-start;gap:8px;padding-left:50px;margin-top:-4px}}
.trn-step{background:#f6f5f1;border-radius:10px;padding:7px 10px;font-size:12.5px}.trn-step small{display:block;color:#766f6f;font-size:11.5px;margin-top:2px}.trn-step.done{background:#edf6fd}.trn-step.ok{background:#ebf6ef}.trn-step.ko{background:#fdf0ee}.trn-step.wait{background:#fff6e6}
.trn-res{color:#c0392b;font-weight:700}.trn-miss{color:#b45309;font-weight:700}.trn-btns{display:flex;gap:6px;flex-wrap:wrap}.trn-btns .btn{min-height:44px}
.trn-empty{background:#fff;border:1.5px dashed #d9d4cf;border-radius:14px;padding:22px 14px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}.trn-empty-ic{font-size:34px}.trn-empty span{font-size:13px;color:#766f6f;max-width:460px}
.trn-set summary{cursor:pointer;min-height:40px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.trn-g2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}@media (max-width:540px){.trn-g2{grid-template-columns:1fr}}
.trn-lgs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}@media (max-width:540px){.trn-lgs{grid-template-columns:1fr}}.trn-lgset{border:1px solid #e7e3df;border-radius:10px;padding:8px;background:#fbfaf8}.trn-lgset small{font-size:12px;color:#766f6f}
.trn-lgbox{height:62px;display:flex;align-items:center;justify-content:center;background:#fff;border-radius:8px;margin:5px 0}.trn-lgbox img{max-height:56px;max-width:90%;object-fit:contain}.trn-lgb{display:flex;gap:6px;flex-wrap:wrap}.trn-lgb .btn{min-height:40px}
.app.wide .modal .box:has(.trn-form){max-width:680px}.trn-form h2{font-size:17px;margin:0}.trn-fh{display:flex;gap:10px;align-items:center;margin-bottom:8px}.trn-fh .hint{font-size:12px}
.trn-info{background:#eef6fd;border:1px solid #cfe5f4;border-radius:10px;padding:8px 10px;font-size:12.5px;margin:4px 0 6px}
.trn-pt{border:1px solid #e7e3df;border-radius:12px;padding:9px 10px;margin:6px 0;background:#fff}.trn-pt.nc{border-color:#f0b9b4;background:#fffafa}.trn-pl b{font-size:14px}.trn-pl small{display:block;color:#766f6f;font-size:11.5px;margin-top:1px}.trn-auto{font-weight:700}.trn-auto.ok{color:#15924d!important}.trn-auto.warn{color:#b45309!important}
.trn-seg{display:flex;gap:6px;margin-top:7px}.trn-seg button{flex:1;min-height:48px;border-radius:11px;border:1.5px solid #d9d4cf;background:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#3a3636}.trn-seg button:disabled{opacity:.55;cursor:default}
.trn-seg button.c.on{background:#15924d;border-color:#15924d;color:#fff;opacity:1}.trn-seg button.nc.on{background:#d1352b;border-color:#d1352b;color:#fff;opacity:1}.trn-r{margin-top:7px}.trn-all{margin:4px 0 2px;min-height:46px;width:100%;font-weight:800;color:#15924d;border-color:#9fd5b4;background:#f1faf4}
.trn-phbtn{min-height:46px;display:flex;align-items:center;justify-content:center}.trn-phs{display:flex;gap:7px;flex-wrap:wrap;margin:6px 0}.trn-phs figure{margin:0;position:relative}.trn-phs img{width:86px;height:86px;object-fit:cover;border-radius:9px;border:1px solid #e7e3df;display:block}
.trn-phs button{position:absolute;top:-7px;right:-7px;width:28px;height:28px;border-radius:50%;border:2px solid #fff;background:#221f1f;color:#fff;font-weight:800;cursor:pointer;line-height:1}.trn-phwait{width:86px;height:86px;border-radius:9px;background:#f1efe9;display:flex;align-items:center;justify-content:center;font-size:11.5px;color:#766f6f}
.trn-sigs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}@media (max-width:640px){.trn-sigs{grid-template-columns:1fr}}.trn-sig{border:1px solid #e7e3df;border-radius:12px;padding:8px;background:#fbfaf8;display:flex;flex-direction:column;gap:5px}.trn-sh{font-weight:800;font-size:13px}
.trn-signed{display:flex;gap:10px;align-items:center}.trn-signed img{height:56px;max-width:55%;background:#fff;border:1px solid #e7e3df;border-radius:8px;object-fit:contain}.trn-signed small{display:block;color:#766f6f;font-size:11.5px}
.trn-warn{background:#fff7e3;border:1px solid #f0d58a;color:#6e4a00;border-radius:10px;padding:8px 10px;font-size:13px;margin-top:8px}.trn-lev{display:flex;gap:9px;align-items:flex-start;cursor:pointer}.trn-lev input{width:22px;height:22px;margin-top:2px;flex:none}.trn-lev small{display:block;color:#8a1f1f;font-size:12px}
.trn-menu{display:flex;flex-direction:column;gap:6px}.trn-menu .btn{min-height:46px;justify-content:flex-start}.trn-del{color:#b3261e}
.trn-lgprev{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;align-items:center;background:#f9f7f0;border:2px dashed ${BLEU};border-radius:10px;padding:8px;margin:4px 0 8px}.trn-lgprev div{height:48px;display:flex;align-items:center;justify-content:center}.trn-lgprev img{max-height:46px;max-width:100%;object-fit:contain}
.trn-lgslot{margin:8px 0}.trn-lgrow{display:flex;gap:6px;overflow-x:auto;padding:3px 2px 5px;-webkit-overflow-scrolling:touch}.trn-lg{flex:0 0 auto;width:100px;height:62px;border-radius:10px;border:2px solid #e2ddd7;background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:4px;font:inherit;font-size:12.5px;font-weight:700;color:#766f6f}
.trn-lg img{max-width:100%;max-height:100%;object-fit:contain}.trn-lg.on{border-color:${BLEU};box-shadow:0 0 0 2px ${BLEU}}.trn-lgadd{border-style:dashed}.trn-tgl{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:13px}`;document.head.appendChild(s);}
