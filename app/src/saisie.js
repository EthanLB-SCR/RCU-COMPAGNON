// saisie.js — 09/12/2026 (lot D, Ethan : « améliorer le menu de saisie de soudure et manchons pour les gars : là trop d'info, c'est au gars de trouver les bonnes
// sections ; tu cliques sur la soudure, il y a toujours test DH, plan exé etc. mais en plus petit et le principal bouton c'est démarrer l'étape ; quand il démarre l'étape
// c'est sous forme de questions plus simplifiées : quel procédé, qui a soudé (moi ou déclarer quelqu'un), as-tu autocontrôlé la soudure oui / non, puis la photo […],
// une validation générale et c'est parti ; même principe pour les autres étapes ; plein écran, bien visible, facile à utiliser sur le terrain »).
//
// SAISIE TERRAIN — sur téléphone (affichage pas « large »), la fiche d'une soudure montre l'avancement des 4 étapes, UN gros bouton « ▶ Démarrer l'étape » et, en petit,
// plan d'exé, DH, problème, fiche complète. L'étape se fait en plein écran, une question par écran, gros boutons (gants).
// À la fin, les réponses sont reportées dans le formulaire de la FICHE COMPLÈTE (toujours là, repliée) et c'est SON bouton « Valider l'étape » qui enregistre :
// mêmes contrôles (photos obligatoires, stock, test de pression…), mêmes données (proc, visuel, decl, meas, iso, masse, cont, type, cause, press), même historique,
// même file d'attente hors réseau. Rien ne change pour le DOE, les exports, la production ni les contrôles.
// Les photos passent par le champ photo de l'étape dans la fiche (même compression, même envoi, même détection de doublon).
// 09/12 soir (Ethan : « lors de la saisie de l'étape des fils, ça doit demander aussi la rotation des tubes, de relier les fils entre eux, en gros plan, facile à
// comprendre, avec schéma amont et aval ») : l'étape 2 commence par l'écran « Les fils » — le schéma des deux bouts de tube en grand (AMONT à gauche, AVAL à droite)
// et la vue amont / aval sur le réseau ; tourner chaque bout (⟲ / ⟳ 15° ou 90°, ⇄ retourné) jusqu'à ce que le dessin ressemble au terrain ; le raccordement
// (étamé → étamé, cuivré → cuivré, ou inversés). Les boutons agissent sur la fiche complète (mêmes règles : tube figé par un manchon déjà fait, té) ;
// boucler un côté ou un fil non raccordé : fiche complète.
// 10/12 (Ethan, recette : « il y a quand même trop d'infos, quitte à découper en deux étapes pour que ce soit plus clair, et qu'il n'y ait pas à scroller : position des fils
// amont aval, tourner, simple ; puis après comment tu les as reliés […] ; une option cochable par chantier de demande de la position des fils et photos d'ensemble des fils ;
// on peut désactiver ça ») : DEUX écrans — ① « Où sont les fils ? » (schéma + tourner l'amont / l'aval) puis ② « Comment as-tu relié les fils ? » (schéma + 2 grosses tuiles).
// Option du chantier (✎ Fiche du chantier, cochée par défaut) : décochée → pas d'écran ① ni de photo d'ensemble des fils ; l'étape 2 ne demande plus que la photo du testeur.
let A=null;let CSS=false;
const W={open:false,n:0,k:0,ans:{},wid:'',done:false,msg:'',busy:false,ph0:0,bt:null};
const LAB={1:'Soudure',2:'Fils raccordés',3:'Manchon',4:'Moussage + bouchons'};
const NEED={1:1,2:2,3:1,4:2};
/** 10/12 : le chantier demande-t-il la position des fils + la photo d'ensemble des fils ? (option « ✎ Fiche du chantier », oui par défaut) */
const filsDoc=()=>{try{return !A||!A.filsDoc||A.filsDoc()!==false;}catch(e){return true;}};
const need=n=>n===2&&!filsDoc()?1:NEED[n];
const EXK={1:'soudure',2:'isolement',3:'etancheite',4:'moussage'};
/* 23/12 (Ethan, Word du 23/12, ligne 3) : l'écran « Place-toi » ouvre l'étape fils ; qui le connaît peut le passer (gardé sur le téléphone), et le revoir d'un toucher */
const PLACE_K='trace:filsPlace';const placeOn=()=>{try{return localStorage.getItem(PLACE_K)!=='0';}catch(e){return true;}};const placeSet=v=>{try{if(v)localStorage.removeItem(PLACE_K);else localStorage.setItem(PLACE_K,'0');}catch(e){}};
const MEMO='trace:saisieMemo';
const memo=()=>{try{return JSON.parse(localStorage.getItem(MEMO)||'{}')||{};}catch(e){return {};}};
const memoSet=o=>{try{localStorage.setItem(MEMO,JSON.stringify(Object.assign(memo(),o)));}catch(e){}};
/** la saisie terrain est-elle active ? téléphone / affichage étroit ; « trace:saisie = complete » sur un appareil la coupe (secours) */
/* 09/12 (régression) : le TÉLÉPHONE seulement — écran tactile (pointeur « grossier ») ou fenêtre étroite (< 600 px), hors affichage large ; un PC à la souris garde la fiche
   complète. « trace:saisie » sur un appareil : 'complete' (secours, fiche complète partout) · 'terrain' (forcé, essais) */
export const terrainOn=()=>{try{const a=document.getElementById('app');if(a&&a.classList.contains('wide'))return false;const v=localStorage.getItem('trace:saisie');if(v==='complete')return false;if(v==='terrain')return true;
  const coarse=!!(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches);return coarse||(window.innerWidth||0)<600;}catch(e){return true;}};
export function initSaisie(api){A=api;
  A.sheetEl.addEventListener('click',e=>{const b=e.target.closest('[data-stwgo],[data-stwfull]');if(!b)return;e.preventDefault();e.stopPropagation();
    if(b.dataset.stwgo){saisieOpen(+b.dataset.stwgo);return;}
    const d=A.sheetEl.querySelector('details.stFull');if(d){d.open=!d.open;if(d.open){try{A.scrollTo(d);}catch(e2){try{d.scrollIntoView({block:'start'});}catch(e3){}}}}});
  /* une photo choisie dans l'appareil : « ⏳ enregistrement » jusqu'au retour de la fiche (compression + envoi) */
  document.addEventListener('change',e=>{const t=e.target;if(!W.open||!t||!t.matches||!t.matches('input[data-stepph]')||!(t.files&&t.files.length))return;W.busy=true;clearTimeout(W.bt);W.bt=setTimeout(()=>{W.busy=false;paint();},20000);paint();},true);}
const esc=s=>A?A.esc(s):String(s==null?'':s);
const selJ=()=>{try{return A.sel();}catch(e){return null;}};
const nPh=(j,n)=>((j&&j.steps&&j.steps[n]&&j.steps[n].photos)||[]).length;
/* ── le bloc « terrain » en tête de la fiche ── o = {steps, nx, go, pour, msg, mini} */
export function terrainHTML(o){css();const st=o.steps||{};const NS=o.nu?[1]:[1,2,3,4]; /* 10/12 (L22) : soudure en acier nu = une étape */
  const chip=n=>{const s=st[n];const d=!!(s&&s.done);return `<div class="stT-st ${d?'ok':n===o.nx?'cur':''}"><b>${d?'✓':n}</b><span>${o.nu?'Soudure · acier nu':LAB[n]}</span>${d?`<small>${esc(s.by||'')}${s.at?' · '+new Date(s.at).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'}):''}</small>`:n===o.nx?'<small>à faire</small>':''}</div>`;};
  const go=o.nx&&o.go?`<button type="button" class="btn primary stT-go${o.nx===1&&o.pour?' st1ForGo':''}" data-stwgo="${o.nx}">${o.nx===1&&o.pour?'📷 Le soudeur a fini ? Déclarer sa soudure':'▶ Démarrer l\'étape '+o.nx+' · '+LAB[o.nx]}</button>`:`<div class="stT-msg">${esc(o.msg||'')}</div>`;
  return `<div class="stT${o.nu?' nu':''}"><div class="stT-steps"${o.nu?' style="grid-template-columns:1fr"':''}>${NS.map(chip).join('')}</div>${go}<div class="stT-mini">${o.mini||''}</div></div>`;}
/* ── l'assistant plein écran ── */
function defaults(n,S){const j=S.j;const s=(j.steps&&j.steps[n])||{};const M=memo();
  if(n===1)return {proc:s.proc||M.proc||'',who:null,vis:null};
  if(n===2)return {meas:s.meas!=null?String(s.meas):'',iso:s.iso!=null?String(s.iso):'',masse:null,cont:null};
  if(n===3)return {type:s.type||'',cause:s.cause||'',press:null};
  return {};}
export function saisieOpen(n){const S=selJ();if(!S||!S.j)return;css();W.open=true;W.n=n;W.k=0;W.wid=S.j.weldId;W.done=false;W.msg='';W.busy=false;W.ans=defaults(n,S);paint();}
export function saisieClose(){W.open=false;clearTimeout(W.bt);const el=document.getElementById('stw');if(el)el.remove();}
/** la fiche vient d'être redessinée (photo ajoutée, synchro…) : l'assistant suit */
export function saisieRefresh(){if(!W.open)return;const S=selJ();if(!S||!S.j||S.j.weldId!==W.wid){saisieClose();return;}if(W.busy&&nPh(S.j,W.n)>W.ph0){W.busy=false;clearTimeout(W.bt);}paint();}
export const saisieState=()=>({open:W.open,n:W.n,k:W.k,screen:W.open?screens(W.n)[W.k]:null,done:W.done,ans:Object.assign({},W.ans),msg:W.msg}); /* tests */
function screens(n){const L=[];
  if(n===1){L.push('proc');if(A.can('weld.step1.for'))L.push('who');L.push('vis','photo','recap');}
  else if(n===2){if(filsDoc()){if(placeOn())L.push('filsPlace');L.push('filsPos','filsRac');}L.push('mesure','masse','cont','photo','recap');} /* 14/12 (Ethan, Word du 10/12 L22 : « décochée : ne demande même pas comment les fils ont été reliés ») */ /* 10/12 : ① où sont les fils (si le chantier le demande), ② comment ils sont reliés */
  else if(n===3){L.push('type');if(W.ans.type==='extrude')L.push('cause');L.push('press','photo','recap');}
  else L.push('photo','recap');
  return L;}
const photoLabs=n=>n===1?['Le cordon de soudure, entier, de près']:n===2?(filsDoc()?['Vue d\'ensemble : tous les fils, des deux côtés (sortie de mousse et raccordés)','Le testeur branché, la valeur lisible']:['Le testeur branché, la valeur lisible']):n===3?[W.ans.type==='extrude'?'L\'extrusion et le manomètre lisible':'Le manchon et le manomètre lisible (test à l\'air)']:['Le manchon moussé, AVANT les bouchons de finition','APRÈS les bouchons de finition'];
function whoName(){const w=W.ans.who;if(!w||w.v==='')return A.meName();return w.v==='__x'?String(w.x||'').trim():w.v;}
function moi(){const w=W.ans.who;return !w||w.v===''||A.sameNm(whoName(),A.meName());}
const tile=(attr,lab,sub,on,cls)=>`<button type="button" class="stw-t${on?' on':''}${cls?' '+cls:''}" ${attr}><b>${lab}</b>${sub?`<small>${sub}</small>`:''}</button>`;
/* le schéma des deux bouts de tube (AMONT à gauche, AVAL à droite), recadré sur les tubes */
const wireBox=F=>`<div class="stw-wire"><div class="stw-aa"><span>◀ AMONT <small>à ta gauche</small></span><span><small>à ta droite</small> AVAL ▶</span></div>${String(F.svg).replace(/viewBox="0 0 640 260"/,'viewBox="128 54 384 158"').replace('max-width:560px','max-width:none')}</div>`;
function body(sc,S){const j=S.j,n=W.n,a=W.ans;
  if(sc==='proc')return `<h2 class="stw-q">Quel procédé ?</h2>${A.PROCEDES.map(p=>tile(`data-stwa="proc|${p[0]}"`,esc(p[1]),'',a.proc===p[0])).join('')}`;
  if(sc==='who'){const O=A.st1Opts();const self=A.canStepN(1);const w=a.who||{};const L=[];
    if(self)L.push(tile('data-stwa="who|"','Moi',esc(A.meName()),w.v===''));
    O.team.forEach(x=>L.push(tile(`data-stwa="who|${esc(x.name)}"`,esc(x.name),esc((x.poste?A.posteLabel(x.poste):'')+' · équipe '+(O.when==='semaine'?'de la semaine':'du jour')),w.v===x.name)));
    O.others.slice(0,6).forEach(x=>L.push(tile(`data-stwa="who|${esc(x.name)}"`,esc(x.name),esc(x.poste?A.posteLabel(x.poste):''),w.v===x.name,'sec')));
    return `<h2 class="stw-q">Qui a soudé ?</h2>${self?'':'<p class="stw-h">Tu prends la photo pour le soudeur : la soudure compte dans <b>sa</b> production ; ton nom reste dans l\'historique.</p>'}${L.join('')}
      <div class="stw-x"><label for="stw-x">Autre soudeur</label><input id="stw-x" class="f" placeholder="Prénom et nom" autocomplete="off" value="${esc(w.v==='__x'?w.x||'':'')}"><button type="button" class="btn" data-stwa="whox">OK</button></div>`;}
  if(sc==='vis')return `<h2 class="stw-q">${moi()?'As-tu autocontrôlé la soudure ?':'Le soudeur a-t-il autocontrôlé la soudure ?'}</h2><p class="stw-h">Contrôle visuel du cordon par le soudeur.</p>${tile('data-stwa="vis|1"','✓ Oui','',a.vis===true,'ok')}${tile('data-stwa="vis|0"','✕ Non','',a.vis===false,'ko')}`;
  if(sc==='mesure'){const E=A.dhExpected(S);const tol=A.dhTol();const m=parseFloat(String(a.meas||'').replace(',','.'));
    let chk='';if(E.length&&isFinite(m)&&m>0){const b=E.reduce((p,x)=>Math.abs(m-x.R)<=Math.abs(m-p.R)?x:p);const pct=Math.round(100*(m-b.R)/b.R);chk=Math.abs(pct)<=tol?`<div class="stw-ok">✓ Cohérent avec ${A.fmt2(b.R)} Ω attendus (± ${tol} %)</div>`:`<div class="stw-ko">Écart ${pct>0?'+':''}${pct} % avec ${A.fmt2(b.R)} Ω attendus : vérifie les fils et le bouclage</div>`;}
    return `<h2 class="stw-q">Ce que dit le testeur</h2>${E.length?`<div class="stw-att">Attendu ici : ${E.map(x=>`<b>${A.fmt2(x.R)} Ω</b> <small>(${esc(x.dir)})</small>`).join(' · ')}</div>`:'<p class="stw-h">Pas de valeur attendue ici (pas de boucle fermée) : note quand même ta mesure si tu l\'as.</p>'}
      <label class="stw-l" for="stw-meas">Boucle mesurée (Ω)</label><input id="stw-meas" class="stw-in" type="number" step="0.01" inputmode="decimal" value="${esc(a.meas)}">
      <label class="stw-l" for="stw-iso">Isolement (MΩ)</label><input id="stw-iso" class="stw-in" type="number" step="0.01" inputmode="decimal" value="${esc(a.iso)}"><div id="stw-chk">${chk}</div>`;}
  /* 23/12 : se placer avant de toucher aux fils — la photo est tournée comme il voit le tube */
  if(sc==='filsPlace'){const F=A.filsView?A.filsView(S):null;const svg=F&&F.place?F.place():'';const R=F&&F.rep?F.rep():{amont:'—',aval:'—'};
    return `<h2 class="stw-q">Place-toi face au tube</h2><p class="stw-h">L'<b>amont à ta gauche</b>, l'<b>aval à ta droite</b>. Tous les dessins suivants sont dans ce sens.</p>${svg||'<div class="stw-info">Plan indisponible ici : repère-toi avec les soudures voisines.</div>'}
      <div class="ftCotes"><div class="am"><b>◀ À gauche, l'amont</b><span>${esc(R.amont)}</span></div><div class="av"><b>À droite, l'aval ▶</b><span>${esc(R.aval)}</span></div></div>
      <button type="button" class="lnk stw-ex" data-stwa="placeoff">Ne plus me montrer cet écran</button>`;}
  /* 10/12 : l'ancien écran « Les fils » coupé en deux, sans défilement — ① la position (schéma + tourner), ② le raccordement (schéma + 2 tuiles) */
  if(sc==='filsPos'){const F=A.filsView?A.filsView(S):null;if(!F)return `<h2 class="stw-q">① Où sont les fils ?</h2><p class="stw-h">Schéma indisponible ici : règle la rotation dans la fiche complète.</p>`;
    const side=(k,X,lab)=>{const info=X.tee?`<div class="stw-info">${esc(X.id)} : un té — pas de rotation libre (fiche complète pour le retourner).</div>`:X.lock?`<div class="stw-info">🔒 ${esc(X.id)} : position figée — déjà manchonné en ${esc((X.lock||[]).join(' et '))}.</div>`:
      `<div class="stw-rot">${[['-90','⟲ 90°'],['-15','⟲ 15°'],['15','15° ⟳'],['90','90° ⟳']].map(([d,t])=>`<button type="button" class="btn" data-stwa="rot|${k}|${d}" aria-label="tourner le bout ${lab} de ${d.replace('-','')}° ${d[0]==='-'?'vers la gauche':'vers la droite'}">${t}</button>`).join('')}<button type="button" class="btn${X.flip?' on':''}" data-stwa="flip|${k}" aria-label="bout ${lab} retourné">⇄</button></div>`;
      return `<div class="stw-side"><div class="stw-sh"><b>${lab}</b> <span>${esc(X.id)}${X.rot?' · tourné de '+X.rot+'°':''}${X.flip?' · retourné':''}</span></div>${info}</div>`;};
    return `<h2 class="stw-q">① Où sont les fils ?</h2><p class="stw-h">Tourne chaque bout jusqu'à ce que le dessin ressemble au terrain (étamé gris, cuivré orange). Le raccordement, c'est l'écran suivant.</p>
      ${wireBox(Object.assign({},F,{svg:F.svgPos||F.svg}))}${side('a',F.a,'AMONT')}${side('b',F.b,'AVAL')}${placeOn()?'':'<button type="button" class="lnk stw-ex stw-pl" data-stwa="placeon">🧍 Revoir où me placer</button>'}<details class="stw-map"><summary>🗺 Où sont l'amont et l'aval sur le réseau ?</summary>${F.map||''}</details>`;}
  if(sc==='filsRac'){const F=A.filsView?A.filsView(S):null;const q=(filsDoc()?'② ':'')+'Comment as-tu relié les fils ?';
    if(!F)return `<h2 class="stw-q">${q}</h2><p class="stw-h">Schéma indisponible ici : règle le raccordement dans la fiche complète.</p>`;
    const straight=F.conn.E==='E'&&F.conn.N==='N',inv=F.conn.E==='N'&&F.conn.N==='E';
    return `<h2 class="stw-q">${q}</h2>${wireBox(F)}
      ${F.loop||F.teeJ?`<div class="stw-info">${F.loop?'Fils bouclés entre eux d\'un côté : réglé dans la fiche complète.':'Sortie de té : les deux brins du fil du té rejoignent les deux fils de l\'antenne.'}</div>`:`${tile('data-stwa="conn|droit"','✓ Étamé → étamé · cuivré → cuivré','le raccordement normal',straight,'ok')}${tile('data-stwa="conn|inv"','⇄ Inversés : étamé → cuivré','à éviter : à signaler, la DH le verra',inv,'ko')}${!straight&&!inv?`<div class="stw-info">Raccordement particulier en cours (fil non raccordé ou bouclé) : voir la fiche complète.</div>`:''}`}
      <div class="stw-desc">${esc(F.descr)}</div>`;}
  if(sc==='masse')return `<h2 class="stw-q">Masse OK ?</h2>${tile('data-stwa="masse|1"','✓ Oui','',a.masse===true,'ok')}${tile('data-stwa="masse|0"','✕ Non','',a.masse===false,'ko')}`;
  if(sc==='cont')return `<h2 class="stw-q">Continuité OK ?</h2>${tile('data-stwa="cont|1"','✓ Oui','',a.cont===true,'ok')}${tile('data-stwa="cont|0"','✕ Non','',a.cont===false,'ko')}`;
  if(sc==='type')return `<h2 class="stw-q">Quel manchon ?</h2>${tile('data-stwa="type|retracte"','Rétracté','',a.type==='retracte')}${tile('data-stwa="type|electro"','Électrosoudé','',a.type==='electro')}${tile('data-stwa="type|extrude"','Extrusion','manchon extrudé à la place',a.type==='extrude','sec')}`;
  if(sc==='cause')return `<h2 class="stw-q">Pourquoi une extrusion ?</h2>${Object.entries(A.TS_CAUSE).map(([k,t])=>tile(`data-stwa="cause|${k}"`,esc(t.charAt(0).toUpperCase()+t.slice(1)),'',a.cause===k)).join('')}<p class="stw-h">Angle trop important : une TS est proposée d'office.</p>`;
  if(sc==='press')return `<h2 class="stw-q">Test de pression OK ?</h2>${tile('data-stwa="press|1"','✓ Oui','',a.press===true,'ok')}${tile('data-stwa="press|0"','✕ Non','',a.press===false,'ko')}${a.press===false?`<div class="stw-ko">Sans test de pression OK, l'étape ne se valide pas. Refais le test, ou signale le problème.</div>${tile('data-stwa="pb"','⚠️ Signaler un problème','photo + note au chef',false,'sec')}`:''}`;
  if(sc==='photo'){const labs=photoLabs(n);const nd=need(n);const ph=(j.steps&&j.steps[n]&&j.steps[n].photos)||[];const k=Math.min(ph.length,nd);
    const deux=n===2&&nd>1; /* 23/12 : à chaque photo son exemple */const list=labs.map((t,i)=>`<li class="${i<ph.length?'ok':i===ph.length?'cur':''}"><b>${i<ph.length?'✓':i+1}</b> <span>${esc(t)}</span>${deux?`<button type="button" class="btn stw-exi" data-stwa="ex|${i?'isolement':'filsEns'}">👁 Exemple</button>`:''}</li>`).join('');
    const btn=W.busy?`<div class="stw-busy">⏳ Photo en cours d'enregistrement…</div>`:ph.length<nd?`<button type="button" class="btn primary stw-cam" data-stwa="cam">📷 Prendre la photo${nd>1?' '+(ph.length+1)+'/'+nd:''}</button>`:`<button type="button" class="btn stw-cam2" data-stwa="cam">📷 Ajouter une autre photo</button>`;
    return `<h2 class="stw-q">${nd>1?'Les photos ('+k+'/'+nd+')':'La photo'}</h2><ul class="stw-ph">${list}</ul>${btn}${ph.length?`<div class="stw-th">${ph.map(p=>`<img src="${p}" alt="">`).join('')}</div>`:''}${deux?'':'<button type="button" class="lnk stw-ex" data-stwa="ex">👁 Voir un exemple</button>'}`;}
  if(sc==='recap'){const R=[];
    if(n===1){R.push(['Procédé',(A.PROCEDES.find(p=>p[0]===a.proc)||[])[1]||'—']);if(A.can('weld.step1.for'))R.push(['Soudé par',moi()?'Moi — '+A.meName():whoName()]);R.push(['Autocontrôle',a.vis?'Oui':'Non']);}
    if(n===2){const F=filsDoc()&&A.filsView?A.filsView(S):null;if(F){R.push(['Raccordement',F.conn.E==='E'&&F.conn.N==='N'?'étamé → étamé, cuivré → cuivré':F.conn.E==='N'&&F.conn.N==='E'?'inversés (étamé → cuivré)':'particulier (fiche complète)']);if(filsDoc())R.push(['Rotation',(F.a.rot?'amont '+F.a.rot+'°':'amont 0°')+(F.a.flip?' retourné':'')+' · '+(F.b.rot?'aval '+F.b.rot+'°':'aval 0°')+(F.b.flip?' retourné':'')]);}R.push(['Boucle mesurée',a.meas!==''?a.meas+' Ω':'—']);R.push(['Isolement',a.iso!==''?a.iso+' MΩ':'—']);R.push(['Masse',a.masse?'OK':'pas OK']);R.push(['Continuité',a.cont?'OK':'pas OK']);}
    if(n===3){R.push(['Manchon',a.type==='extrude'?'Extrusion — '+((A.TS_CAUSE[a.cause]||'')):a.type==='electro'?'Électrosoudé':'Rétracté']);R.push(['Test de pression',a.press?'OK':'pas OK']);}
    R.push(['Photos',nPh(j,n)+' / '+need(n)]);
    const stk=A.stockInfo(S,n);if(stk)R.push(['Stock',stk]);
    const ph=(j.steps&&j.steps[n]&&j.steps[n].photos)||[];
    return `<h2 class="stw-q">Tout est bon ?</h2><div class="stw-rec">${R.map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>${ph.length?`<div class="stw-th">${ph.map(p=>`<img src="${p}" alt="">`).join('')}</div>`:''}
      ${W.msg?`<div class="stw-ko">${esc(W.msg)}</div>`:''}<button type="button" class="btn primary stw-val" data-stwa="ok">✓ Valider l'étape ${n}${n===1&&!moi()?' — soudée par '+esc(whoName()):''}</button>`;}
  return '';}
function doneBody(S){const j=S.j,n=W.n;const nx=!j.nu&&n<4&&!(j.steps&&j.steps[n+1]&&j.steps[n+1].done)&&A.canStepN(n+1)?n+1:0; /* 10/12 : soudure nue — rien à enchaîner */
  return `<div class="stw-done"><div class="stw-big">✓</div><h2>${j.nu?'Soudure validée':'Étape '+n+' validée'}</h2><p>${esc(j.weldId)} · ${esc(LAB[n])}${n===4?' — manchon terminé':j.nu?' — acier nu, ni fils ni manchon':''}</p></div>
    ${nx?`<button type="button" class="btn primary stw-val" data-stwa="next">▶ Enchaîner l'étape ${nx} · ${LAB[nx]}</button>`:''}<button type="button" class="btn stw-fin" data-stwa="close">Fermer</button>`;}
function canNext(sc,S){const a=W.ans;
  if(sc==='proc')return !!a.proc;if(sc==='who')return !!a.who&&(a.who.v!=='__x'||String(a.who.x||'').trim().length>=2);if(sc==='vis')return a.vis!==null&&a.vis!==undefined;
  if(sc==='filsPlace'||sc==='filsPos'||sc==='filsRac'||sc==='mesure')return true;if(sc==='masse')return a.masse!==null&&a.masse!==undefined;if(sc==='cont')return a.cont!==null&&a.cont!==undefined;
  if(sc==='type')return !!a.type;if(sc==='cause')return !!a.cause;if(sc==='press')return a.press===true;
  if(sc==='photo')return nPh(S.j,W.n)>=need(W.n)&&!W.busy;return false;}
function paint(){if(!W.open)return;const S=selJ();if(!S||!S.j){saisieClose();return;}const app=document.getElementById('app')||document.body;
  let el=document.getElementById('stw');if(!el){el=document.createElement('div');el.id='stw';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');app.appendChild(el);bind(el);}
  const L=screens(W.n);if(W.k>=L.length)W.k=L.length-1;const sc=L[W.k];const j=S.j;
  const dots=W.done?'':`<div class="stw-dots">${L.map((x,i)=>`<i class="${i<W.k?'ok':i===W.k?'cur':''}"></i>`).join('')}</div>`;
  const foot=W.done?'':`<div class="stw-f">${W.k>0?'<button type="button" class="btn stw-b" data-stwa="back">‹ Retour</button>':'<span></span>'}${sc!=='recap'?`<button type="button" class="btn ${canNext(sc,S)?'primary':''} stw-n" data-stwa="fwd" ${canNext(sc,S)?'':'disabled'}>${sc==='filsPlace'?'J\'y suis ›':'Suivant ›'}</button>`:''}</div>`;
  const keep=el.querySelector('.stw-b0');const y=keep?keep.scrollTop:0;
  el.innerHTML=`<div class="stw-h0"><div><b>${j.nu?'Soudure · acier nu':'Étape '+W.n+'/4 · '+LAB[W.n]}</b><small>${esc(j.weldId)} · ${esc(A.weldSub(S))}</small></div><button type="button" class="stw-x0" data-stwa="close" aria-label="Fermer">✕</button></div>${dots}
    <div class="stw-b0" data-screen="${W.done?'done':sc}">${W.done?doneBody(S):body(sc,S)}</div>${foot}`;
  const b0=el.querySelector('.stw-b0');if(b0&&y&&!W.done&&el.dataset.sc===sc)b0.scrollTop=y;el.dataset.sc=W.done?'done':sc;
  const mi=el.querySelector('#stw-meas'),ii=el.querySelector('#stw-iso');
  const upd=()=>{if(mi)W.ans.meas=mi.value;if(ii)W.ans.iso=ii.value;const c=el.querySelector('#stw-chk');if(c){const t=document.createElement('div');t.innerHTML=body('mesure',S);const n2=t.querySelector('#stw-chk');c.innerHTML=n2?n2.innerHTML:'';}};
  if(mi)mi.oninput=upd;if(ii)ii.oninput=upd;}
function go(d){const L=screens(W.n);W.k=Math.max(0,Math.min(L.length-1,W.k+d));W.msg='';paint();}
function bind(el){el.addEventListener('click',e=>{const b=e.target.closest('[data-stwa]');if(!b||b.disabled)return;e.preventDefault();const S=selJ();if(!S)return;const [k,v]=String(b.dataset.stwa).split('|');const a=W.ans;
  if(k==='close'){saisieClose();return;}
  if(k==='back'){go(-1);return;}
  if(k==='fwd'){const sc=screens(W.n)[W.k];if(sc==='who'){const x=el.querySelector('#stw-x');if(x&&x.value.trim().length>=2&&(!a.who||a.who.v==='__x'))a.who={v:'__x',x:x.value.trim()};}if(canNext(sc,S))go(1);return;}
  if(k==='proc'){a.proc=v;go(1);return;}
  if(k==='who'){a.who={v:v||'',x:''};go(1);return;}
  if(k==='whox'){const x=el.querySelector('#stw-x');const t=String(x&&x.value||'').trim().replace(/\s+/g,' ');if(t.length<2){A.toast('Écris le prénom et le nom du soudeur');try{x.focus();}catch(e2){}return;}a.who={v:'__x',x:t};go(1);return;}
  if(k==='vis'||k==='masse'||k==='cont'){a[k]=v==='1';go(1);return;}
  if(k==='press'){a.press=v==='1';if(a.press)go(1);else paint();return;}
  if(k==='type'){a.type=v;if(v!=='extrude')a.cause='';else if(!a.cause)a.cause='';go(1);return;}
  if(k==='cause'){a.cause=v;go(1);return;}
  if(k==='rot'||k==='flip'){const parts=String(b.dataset.stwa).split('|');const sd=parts[1],dg=parts[2]; /* rot|a|-90 · flip|b */
    const sel=k==='rot'?`[data-rot${sd}="${dg}"]`:`[data-flip${sd}]`;const t=A.sheetEl.querySelector(sel);if(!t){A.toast('Rotation impossible ici : ouvre la fiche complète');return;}t.click();setTimeout(paint,0);return;}
  if(k==='conn'){const want=v==='inv'?{E:'N',N:'E'}:{E:'E',N:'N'};['E','N'].forEach(w=>{const s0=A.sheetEl.querySelector(`select[data-conn="${w}"]`);if(s0&&s0.value!==want[w]){s0.value=want[w];s0.dispatchEvent(new Event('change',{bubbles:true}));}});setTimeout(paint,0);return;}
  if(k==='pb'){saisieClose();const p=A.sheetEl.querySelector('[data-act="form-probleme"]');if(p)p.click();return;}
  if(k==='ex'){A.openExemple(v||EXK[W.n]);return;}
  if(k==='placeoff'){placeSet(false);A.toast('Compris : « 🧍 Revoir où me placer » le ramène');W.k=0;paint();return;}
  if(k==='placeon'){placeSet(true);W.k=0;paint();return;}
  if(k==='cam'){const inp=A.sheetEl.querySelector(`input[data-stepph="${W.n}"]`);if(!inp){A.toast('Photo impossible ici : ouvre la fiche complète');return;}W.ph0=nPh(S.j,W.n);try{inp.click();}catch(e2){}return;}
  if(k==='ok'){submit(S);return;}
  if(k==='next'){const n=W.n+1;saisieOpen(n);return;}});}
/* reporte les réponses dans le formulaire de la fiche complète, puis SON bouton « Valider l'étape » */
function submit(S){const sh=A.sheetEl;const n=W.n,a=W.ans;const q=s=>sh.querySelector(s);
  const setV=(s,v)=>{const e=q(s);if(e)e.value=v==null?'':v;};const setC=(s,v)=>{const e=q(s);if(e)e.checked=!!v;};
  if(n===1){setV('#st1-proc',a.proc);setC('#st1-vis',a.vis);const by=q('#st1-by');if(by){const w=a.who||{v:''};by.value=w.v||'';if(w.v&&by.value!==w.v){by.value='__x';setV('#st1-byx',w.v);}if(w.v==='__x')setV('#st1-byx',w.x||'');}}
  if(n===2){setV('#st2-meas',String(a.meas||'').replace(',','.'));setV('#st2-iso',String(a.iso||'').replace(',','.'));setC('#st2-masse',a.masse);setC('#st2-cont',a.cont);}
  if(n===3){const r=q(`input[name=st3-type][value="${a.type}"]`);if(r)r.checked=true;if(a.type==='extrude')setV('#st3-cause',a.cause);setC('#st3-press',a.press);}
  const b=q(`[data-stepok="${n}"]`);if(!b){W.msg='Cette étape ne peut pas être validée ici (droit, ou étape précédente pas faite) : ouvre la fiche complète.';paint();return;}
  const t=document.getElementById('toast');const t0=t?t.textContent:'';b.click();
  const S2=selJ();const ok=!!(S2&&S2.j&&S2.j.steps&&S2.j.steps[n]&&S2.j.steps[n].done);
  if(ok){W.done=true;W.msg='';if(n===1&&a.proc)memoSet({proc:a.proc});}else{const t1=t?t.textContent:'';W.msg=t1&&t1!==t0?t1:'Étape pas validée : regarde la fiche complète.';}
  paint();}
function css(){if(CSS||typeof document==='undefined')return;CSS=true;const s=document.createElement('style');s.id='css-saisie-0912';s.textContent=`
.stT{margin:8px 0 10px}.stT-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:0 0 8px}
.stT-st{display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px;border-radius:10px;background:#f4f3ef;color:#6b6960;text-align:center;min-width:0}
.stT-st b{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#fff;border:1.5px solid #c9c5bb;font-size:13px}
.stT-st span{font-size:11.5px;font-weight:700;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.stT-st small{font-size:10px;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.stT-st.ok{background:#e6f6ea;color:#1d7a3a}.stT-st.ok b{background:#1d7a3a;border-color:#1d7a3a;color:#fff}.stT-st.cur{background:#fff1e8;color:#9a3410}.stT-st.cur b{border-color:#eb6834;color:#eb6834}
#sheet .stT .stT-go,.stT .stT-go{display:flex;width:100%;min-height:64px!important;height:auto!important;font-size:18px;font-weight:800;border-radius:14px;background:#eb6834;border-color:#eb6834;color:#fff;justify-content:center;text-align:center}
.stT-msg{padding:10px 12px;border-radius:12px;background:#f4f3ef;color:#3b3a36;font-size:14px}
.stT-mini{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}.stT-mini>*{min-width:0}#sheet .stT-mini .btn,.stT-mini .btn,.stT-mini .pxw-b{width:100%;min-height:44px!important;height:auto!important;font-size:13px;padding:6px 8px;white-space:normal}
.stT-mini .pxw{display:flex;gap:4px;margin:0}.stT-mini .pxw-o{min-height:44px}
details.stFull{margin:6px 0 0}details.stFull>summary{list-style:none;cursor:pointer;padding:10px 12px;border-radius:12px;background:#f4f3ef;font-weight:700;font-size:14px;min-height:44px;display:flex;align-items:center}details.stFull>summary::-webkit-details-marker{display:none}
#stw{position:absolute;inset:0;z-index:38;background:#fff;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
#stw .stw-h0{display:flex;align-items:center;gap:10px;padding:12px 14px 8px;border-bottom:1px solid #eee}#stw .stw-h0>div{flex:1;min-width:0}#stw .stw-h0 b{display:block;font-size:17px;color:#221f1f}#stw .stw-h0 small{display:block;font-size:12.5px;color:#766f6f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#stw .stw-x0{width:48px;height:48px;border-radius:50%;border:1px solid #ddd;background:#fff;font-size:20px}
#stw .stw-dots{display:flex;gap:5px;padding:8px 14px 0}#stw .stw-dots i{flex:1;height:5px;border-radius:3px;background:#e7e3df}#stw .stw-dots i.ok{background:#1d7a3a}#stw .stw-dots i.cur{background:#eb6834}
#stw .stw-b0{flex:1;overflow:auto;padding:14px 16px 18px;-webkit-overflow-scrolling:touch}
#stw .stw-q{font-size:24px;line-height:1.2;margin:4px 0 14px;color:#221f1f}#stw .stw-h{font-size:14px;color:#5b5a55;margin:-6px 0 12px}
#stw .stw-t{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;width:100%;min-height:68px;margin:0 0 10px;padding:12px 16px;border:2px solid #d9d5cc;border-radius:16px;background:#fff;text-align:left;font-size:20px;color:#221f1f}
#stw .stw-t b{font-size:20px}#stw .stw-t small{font-size:13px;color:#766f6f;margin-top:2px}#stw .stw-t.on{border-color:#eb6834;background:#fff4ee}
#stw .stw-t.ok b{color:#1d7a3a}#stw .stw-t.ko b{color:#a01212}#stw .stw-t.sec{min-height:56px}#stw .stw-t.sec b{font-size:17px}
#stw .stw-x{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}#stw .stw-x label{width:100%;font-size:13px;color:#5b5a55}#stw .stw-x input{flex:1;min-height:52px;font-size:17px}#stw .stw-x .btn{min-height:52px;min-width:64px}
#stw .stw-l{display:block;font-size:14px;color:#5b5a55;margin:12px 0 4px}#stw .stw-in{width:100%;min-height:58px;font-size:24px;padding:8px 12px;border:2px solid #d9d5cc;border-radius:12px;box-sizing:border-box}
#stw .stw-att{padding:10px 12px;border-radius:12px;background:#eef4fd;color:#1c3d6b;font-size:16px}
#stw .stw-ok{margin-top:10px;padding:10px 12px;border-radius:12px;background:#e6f6ea;color:#1d7a3a;font-weight:700}#stw .stw-ko{margin-top:10px;padding:10px 12px;border-radius:12px;background:#fdecec;color:#a01212;font-weight:700}
#stw .stw-ph{list-style:none;margin:0 0 12px;padding:0}#stw .stw-ph li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-size:16px;color:#5b5a55}#stw .stw-ph li b{flex:0 0 28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid #c9c5bb;font-size:14px;background:#fff}
#stw .stw-ph li.ok{color:#1d7a3a}#stw .stw-ph li.ok b{background:#1d7a3a;border-color:#1d7a3a;color:#fff}#stw .stw-ph li.cur{color:#221f1f;font-weight:700}#stw .stw-ph li.cur b{border-color:#eb6834;color:#eb6834}
#stw .stw-cam,#stw .stw-cam2,#stw .stw-val,#stw .stw-fin{display:flex;width:100%;min-height:68px;font-size:19px;font-weight:800;border-radius:16px;justify-content:center;margin:6px 0}
#stw .stw-cam,#stw .stw-val{background:#eb6834;border-color:#eb6834;color:#fff}#stw .stw-cam2{min-height:52px;font-size:16px}
#stw .stw-busy{padding:16px;border-radius:14px;background:#fff7e0;color:#7a5200;font-weight:700;font-size:17px;text-align:center}
#stw .stw-th{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}#stw .stw-th img{width:88px;height:88px;object-fit:cover;border-radius:10px;border:1px solid #ddd}
#stw .stw-ex{display:block;margin:10px 0 0;font-size:15px;font-weight:700;color:#1c3d6b;min-height:44px}#stw .stw-pl{margin:0}#stw .stw-ph li>span{flex:1;min-width:0}#stw .stw-ph .stw-exi{flex:none;min-height:46px;padding:0 12px;font-size:14px;font-weight:700;border-radius:12px;color:#1c3d6b}#stw .stw-aa small{font-weight:600;font-size:12px;color:#5b5a55}
#stw .stw-rec{border:1px solid #e7e3df;border-radius:14px;overflow:hidden;margin:0 0 10px}#stw .stw-rec>div{display:flex;justify-content:space-between;gap:10px;padding:12px 14px;border-top:1px solid #eeeae6;font-size:16px}#stw .stw-rec>div:first-child{border-top:0}#stw .stw-rec span{color:#766f6f}#stw .stw-rec b{text-align:right}
#stw .stw-f{display:flex;justify-content:space-between;gap:10px;padding:10px 14px 14px;border-top:1px solid #eee}#stw .stw-f .btn{min-height:56px;min-width:120px;font-size:17px;font-weight:700;border-radius:14px}#stw .stw-n.primary{background:#221f1f;border-color:#221f1f}
#stw .stw-wire{border:1px solid #e7e3df;border-radius:14px;padding:6px 4px 2px;margin:0 0 10px;background:#fbfaf8}#stw .stw-wire svg{width:100%;height:auto;max-height:38vh;display:block}
#stw .stw-aa{display:flex;justify-content:space-between;gap:8px;font-size:15px;font-weight:800;color:#1c3d6b;padding:2px 6px 0}
#stw .stw-side{margin:0 0 10px}#stw .stw-sh{font-size:15px;margin:0 0 6px}#stw .stw-sh b{color:#1c3d6b}#stw .stw-sh span{color:#5b5a55}
#stw .stw-rot{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}#stw .stw-rot .btn{min-height:56px;font-size:16px;font-weight:800;border-radius:12px;padding:0 4px}#stw .stw-rot .btn.on{background:#221f1f;color:#fff;border-color:#221f1f}
#stw .stw-info{padding:10px 12px;border-radius:12px;background:#f4f3ef;color:#3b3a36;font-size:14.5px;margin:0 0 8px}#stw .stw-q2{font-size:19px;margin:14px 0 8px;color:#221f1f;text-transform:none;letter-spacing:0}
#stw .stw-desc{padding:10px 12px;border-radius:12px;background:#f2f4f7;color:#344054;font-size:15px;margin:4px 0 8px}#stw .stw-map summary{min-height:48px;display:flex;align-items:center;font-weight:700;color:#1c3d6b;cursor:pointer}#stw .stw-map svg{width:100%;height:auto}
@media (max-height:740px){ /* 10/12 : petits téléphones (≈ 667 px de haut) — les écrans « fils » tiennent sans défiler, boutons ≥ 52 px (gants) */
#stw .stw-h0{padding:8px 14px 6px}#stw .stw-b0{padding:10px 14px 10px}#stw .stw-q{font-size:21px;margin:0 0 8px}#stw .stw-h{font-size:13.5px;margin:-4px 0 8px}
#stw .stw-wire{margin:0 0 8px}#stw .stw-side{margin:0 0 6px}#stw .stw-sh{font-size:14px;margin:0 0 4px}#stw .stw-rot .btn{min-height:52px}
#stw .stw-t{min-height:58px;padding:8px 14px;margin:0 0 8px}#stw .stw-t b{font-size:18px}#stw .stw-desc{padding:8px 10px;font-size:13.5px;margin:2px 0 4px}#stw .stw-map summary{min-height:44px}
#stw .stw-f{padding:8px 14px 10px}#stw .stw-f .btn{min-height:52px}}
#stw .stw-done{text-align:center;padding:20px 0 10px}#stw .stw-big{width:96px;height:96px;margin:0 auto 10px;border-radius:50%;background:#1d7a3a;color:#fff;font-size:56px;line-height:96px;font-weight:800}#stw .stw-done h2{font-size:26px;margin:0}#stw .stw-done p{color:#766f6f;font-size:15px}`;document.head.appendChild(s);}
