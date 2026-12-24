// autodessin.js — 18/12/2026 : DESSIN AUTOMATIQUE (essai) dans Tracé Concepteur — fenêtre, encadré de contrôle, halos sur le plan.
// Ethan : « Il y avait l'option importer DXF et ça dessine seul ? sauf que quand on fait je ne peux pas modifier derrière, ça doit coexister, pas l'un ou l'autre :
// pouvoir tenter le dessin automatique, contrôler, et si c'est foiré tout enlever pour partir sur le dessin manuel, parce que je doute de la lecture de tous les DN. »
//  · 🪄 Dessin auto (Fond ▾ → plan actif, carte du plan dans l'onglet Fond, invitation à l'import d'un DXF où un réseau est repéré) : calques du réseau,
//    DN quand rien n'est lu, « seulement ce qui est à l'écran » → les lignes arrivent comme des lignes NORMALES (sommets, DN, coupes, antennes… comme à la main),
//    marquées l.auto = {lot, src, dn0, dnWhy, why, info} tant qu'elles ne sont pas gardées ;
//  · encadré « 🪄 Essai de dessin auto » (en haut à gauche du dessin, repliable) : chaque ligne, son DN (modifiable), ce qui a été lu, ⚠ ce qui est douteux
//    (en orange sur le plan, étiquette « ⚠ DN… »), 🔍 voir, ✓ garder, ✕ enlever ; ✓ Tout garder, 🗑 Tout enlever (annulable, Ctrl+Z), ↻ Relancer ;
//  · un DN douteux corrigé (ici ou dans la fiche de la ligne) n'est plus signalé ; garder = la ligne devient une ligne comme les autres (l.auto retiré) ;
//  · coexistence : les lignes dessinées à la main ne sont jamais touchées ; une antenne tracée à la main sur une ligne auto qu'on enlève reste (détachée,
//    départ libre), et se raccroche à la ligne du nouvel essai qui passe sous son départ.
// 23/12/2026 (Ethan : « pour valider ou non des lignes il faut pouvoir comparer le plan et ce qui est dessiné ») — COMPARER :
//  · « ▶ Comparer une par une » : la ligne cadrée à côté de l'encadré, ◀ ▶, ✕ Enlever, ✓ Garder et suivante ; on la suit de près (◀ PK ▶) ;
//  · Plan seul / Les deux / Dessin seul : les traits du plan (aller rouge, retour bleu, axe vert) dessous en large, la ligne dessus ;
//  · écart mesuré avec le plan (en moyenne, au plus, et où), endroits impossibles à poser (🔍) ;
//  · traits du plan NON REPRIS (violet pointillé) : 🔍, ✏ Dessiner, ✕ ignorer. Les traits du plan sont gardés à part (kv) : la comparaison survit à F5.
import {autoTrace,autoCandidates,ecartLigne} from './autotrace.js';
import {polyLen,ptAt,projOnPoly,RAYON_CINTRAGE} from './traceur.js';
import {accroche} from './redresse.js';
import {casesRapides,barreCases} from './cases.js';
let A=null;let focusId=null;let lastSel=null;let boxFold=null;const armT={};
let P=null; /* traits du plan du dernier essai : {lot, plan:[{role,pts}], oublis:[{len,pts}], n0} */let vue='deux';let revue=false;let relu=false;let pkVu=null;const kvKey=()=>'auto:plan:'+(A&&A.ctx||'');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:1});
const lenTxt=m=>m>=1000?fmt(m/1000)+' km':Math.round(m).toLocaleString('fr-FR')+' m';
const $=s=>document.querySelector(s);
export function init(api){A=api;css();
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ab]');if(!b)return;const k=b.dataset.ab,id=b.dataset.id||(b.closest('[data-id]')||{}).dataset?.id;
    if(k==='fold'){boxFold=!boxFold;try{localStorage.setItem('trace:auto:fold',boxFold?'1':'0');}catch(_){}refresh(true);return;}
    if(k==='focus'){focus(id);return;}if(k==='keep'){keepOne(id);return;}if(k==='drop'){dropOne(id);return;}
    if(k==='revue'){ouvreRevue();return;}if(k==='liste'){revue=false;pkVu=null;refresh(true);A.render();return;}if(k==='prec'||k==='suiv'){passe(k==='suiv'?1:-1);return;}if(k==='gardeS'||k==='enleveS'){juge(k==='gardeS');return;}
    if(k==='vue'){vue=b.dataset.v;classes();refresh(true);A.render();return;}if(k==='pkM'||k==='pkP'){suivre(k==='pkP'?1:-1);return;}if(k==='voir'){voirPoint(+b.dataset.x,+b.dataset.y);return;}
    if(k==='ouVoir'||k==='ouFaire'||k==='ouNon'){oubli(k,+b.dataset.i);return;}
    if(k==='keepAll'){keepAll(b);return;}if(k==='dropAll'){dropAll(b);return;}if(k==='rerun'){const L=autoLines();const pid=L.length&&L[0].auto.plan;open(pid&&A.bgPlan(pid)||A.bgActive());return;}
    if(k==='invGo'){const pid=b.dataset.plan;closeInvite();open(A.bgPlan(pid));return;}if(k==='invNo'){closeInvite();return;}});
  document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('select[data-abdn]');if(!s)return;setDn(s.dataset.abdn,+s.value);});
  try{boxFold=localStorage.getItem('trace:auto:fold')==='1';}catch(_){boxFold=false;}if(window.innerWidth<700)boxFold=true;}
export const autoLines=()=>A?A.state.lines.filter(l=>l.auto):[];
// doute encore ouvert : raison non-DN, ou DN douteux pas encore changé
export function doubts(l){if(!l||!l.auto)return [];const a=l.auto;const out=(a.why||[]).slice();if((a.dnWhy||[]).length&&+l.dn===+a.dn0)out.unshift(...a.dnWhy);return out;}
const isOpen=l=>doubts(l).length>0;

/* ══ entrée : 🪄 Dessin auto ══ */
export function open(plan){if(!A)return;closeInvite();if(!plan||plan.kind!=='dxf'){const d=A.bgPlans().filter(p=>p.kind==='dxf');if(d.length===1)plan=d[0];else{A.flash(d.length?'Choisis le plan DXF du réseau (onglet Fond, ou clique-le dans Fond ▾) puis 🪄 Dessin auto':'Le dessin auto lit un plan DXF : Fond ▾ → ＋ Plan (DXF) d\'abord');return;}}
  const ctx=A.dxfCtx(plan.id);if(!ctx){askFile(plan);return;}optionsModal(plan,ctx);}
function askFile(plan){const M=$('#modal');$('#modalBody').innerHTML=`<h3 style="margin:0 0 6px">🪄 Dessin automatique</h3><div class="note warn">Le fichier « ${esc(plan.name||'DXF')} » n'est plus en mémoire (page rechargée, ou un autre DXF lourd lu depuis). Choisis-le à nouveau : il est relu pour le dessin auto, le fond ne bouge pas.</div>
    <div style="margin-top:10px"><label class="btn on" style="display:inline-flex">📂 Choisir le fichier DXF<input type="file" id="autoFile" accept=".dxf" style="display:none"></label></div><div class="actions"><button class="btn" id="autoCancel">Annuler</button></div>`;
  M.classList.add('show');$('#autoCancel').onclick=()=>M.classList.remove('show');
  $('#autoFile').onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;M.classList.remove('show');const t0=Date.now();let dxf,an;
    try{dxf=await A.parseDXFFile(f,p=>{A.progress(`Lecture de ${f.name}…`,p);return A.tick();},{blockCap:400000});A.progress('Analyse des calques…',1);await A.tick();an=A.analyze(dxf);}
    catch(err){console.error(err);A.progress(null);alert('Plan illisible : '+(err.message||err));return;}
    A.progress(null);const ctx={dxf,an,name:f.name,secs:((Date.now()-t0)/1000).toFixed(1)};A.keepDxfCtx(plan.id,ctx);if(f.name!==plan.name)A.flash(`« ${f.name} » relu (le plan s'appelait « ${plan.name} ») — vérifie que c'est bien le même dessin`);optionsModal(plan,ctx);};}
function optionsModal(plan,ctx){const M=$('#modal');const cd=autoCandidates(ctx);const S=A.state;const cat=A.cat();const dns=cat.dns();const nA=autoLines().length,nM=S.lines.filter(l=>!l.auto).length;
  const dflt=dns.includes(+S.dn)?+S.dn:(dns.includes(100)?100:dns[0]);const ROLE={A:'aller',R:'retour',S:'axe'};
  const rowsH=cd.jbtp?'':`<div class="autoLays"><table><tr><th></th><th>Calque</th><th>Rôle</th><th>Traits</th></tr>${cd.rows.map((r,i)=>`<tr><td><input type="checkbox" class="autoLay" data-i="${i}" ${r.checked?'checked':''}></td><td><b>${esc(r.layer)}</b>${r.dup?` <span class="muted">(double de ${esc(r.dup)})</span>`:''}</td><td><select class="f autoRole" data-i="${i}">${['A','R','S'].map(k=>`<option value="${k}" ${r.role===k?'selected':''}>${ROLE[k]}</option>`).join('')}</select></td><td class="muted">${r.n.toLocaleString('fr-FR')}</td></tr>`).join('')}</table></div>`;
  $('#modalBody').innerHTML=`<h3 style="margin:0 0 4px">🪄 Dessin automatique — essai</h3>
    <div class="muted" style="margin-bottom:8px">Depuis « ${esc(plan.name||ctx.name||'DXF')} ». Le réseau est tracé tout seul : des <b>lignes normales</b>, que tu modifies comme les autres, marquées « auto » tant que tu ne les as pas gardées. Chaque DN lu est contrôlé : <b style="color:#b45309">⚠ en orange</b> ce qui est douteux. Raté ? <b>🗑 Tout enlever</b>, et tu dessines à la main.</div>
    ${cd.jbtp?'<div class="note info">Plan à pièces dessinées (JBTP / Mensura) : les tubes, coudes et tés sont lus dans les blocs « Présentation » des calques ALLER / RETOUR.</div>':`<label>Calques où le réseau est dessiné</label>${cd.guessed?'':'<div class="note warn" style="margin:2px 0 6px">Aucun calque « réseau » reconnu : coche celui (ou ceux) où les conduites sont dessinées.</div>'}${rowsH}<div class="muted" style="font-size:11.5px">Aller et retour dessinés à part : la ligne passe entre les deux (axe de la paire), côté aller repris du plan.</div>`}
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin-top:8px"><label style="margin:0">DN quand aucune étiquette n'est lue<br><select class="f" id="autoDn">${dns.map(d=>`<option ${d===dflt?'selected':''}>${d}</option>`).join('')}</select> <span class="muted">(signalé ⚠)</span></label>
      <label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" id="autoView"> seulement ce qui est à l'écran</label></div>
    <div class="muted" style="margin-top:6px">${cd.labels?`${cd.labels} étiquette${cd.labels>1?'s':''} DN dans le plan${cd.dnSet.length?' ('+cd.dnSet.slice(0,8).map(d=>'DN'+d).join(', ')+(cd.dnSet.length>8?'…':'')+')':''}.`:'<b style="color:#b45309">Aucune étiquette DN lue dans le plan</b> : toutes les lignes prendront le DN ci-dessus, à vérifier.'}</div>
    ${nA?`<div class="note warn" style="margin-top:6px">L'essai précédent (${nA} ligne${nA>1?'s':''} pas encore gardée${nA>1?'s':''}) sera remplacé.</div>`:''}
    ${nM?`<div class="muted" style="margin-top:6px">Tes ${nM} ligne${nM>1?'s':''} déjà là ne bougent pas : ce qui est déjà dessiné n'est pas refait, et une antenne qui part d'une de tes lignes s'y accroche.</div>`:''}
    <div class="actions"><button class="btn" id="autoCancel">Annuler</button><button class="btn on" id="autoGo">🪄 Lancer l'essai</button></div>`;
  M.classList.add('show');$('#autoCancel').onclick=()=>M.classList.remove('show');{const T=document.querySelector('#modalBody .autoLays');if(T){barreCases(T);casesRapides(T);}} /* tout cocher / décocher, Maj + clic, glisser */
  $('#autoGo').onclick=()=>{const layers=cd.jbtp?[]:[...document.querySelectorAll('#modalBody .autoLay')].filter(c=>c.checked).map(c=>{const i=+c.dataset.i;const sel=document.querySelector(`#modalBody .autoRole[data-i="${i}"]`);return {layer:cd.rows[i].layer,role:sel?sel.value:cd.rows[i].role};});
    if(!cd.jbtp&&!layers.length){A.flash('Coche au moins un calque du réseau');return;}M.classList.remove('show');run(plan,ctx,{layers,jbtp:cd.jbtp,defaultDn:+$('#autoDn').value,onlyView:$('#autoView').checked});};}

/* ══ l'essai ══ */
function viewRect(){const v=A.state.view;const W=A.svg.clientWidth||800,H=A.svg.clientHeight||600;return [(-v.tx)/v.k,(-v.ty)/v.k,(W-v.tx)/v.k,(H-v.ty)/v.k];}
async function run(plan,ctx,o){const S=A.state;const cat=A.cat();A.progress('Dessin automatique…',0.4);await A.tick();
  const existing=S.lines.filter(l=>!l.auto).map(l=>({id:l.id,name:l.name,pts:l.pts,dn:l.dn,specials:l.specials||[]}));
  const rmin=dn=>{const t=(A.rules()||{}).rayonCintrageMin||RAYON_CINTRAGE||{};return t[dn]!=null?+t[dn]:Math.round(620*((cat.od&&cat.od(dn))||0));};
  let res;try{res=autoTrace({ctx,plan,units:plan.report&&plan.report.units,layers:o.layers,jbtp:o.jbtp,dns:cat.dns(),defaultDn:o.defaultDn,rmin,existing,view:o.onlyView?viewRect():null,catLabel:`${S.supplier} série ${S.serie}`});}
  catch(err){console.error(err);A.progress(null);alert('Dessin automatique impossible : '+(err.message||err));return;}
  A.progress(null);const rep=res.rep;
  if(!res.lines.length){const why=[];if(rep.skipped+rep.skippedM)why.push(`${rep.skipped+rep.skippedM} tracé${rep.skipped+rep.skippedM>1?'s':''} déjà dessiné${rep.skipped+rep.skippedM>1?'s':''} (pas refait${rep.skipped+rep.skippedM>1?'s':''})`);if(rep.offView)why.push(`${rep.offView} hors de l'écran`);
    const M=$('#modal');$('#modalBody').innerHTML=`<h3 style="margin:0 0 6px">🪄 Rien de dessiné</h3><div class="muted">${why.length?why.join(' · ')+'.':'Aucun trait exploitable dans les calques cochés (ou le réseau est dessiné en blocs : essaie un autre calque).'}</div>${rep.warnings.length?`<div class="note warn" style="margin-top:6px">${rep.warnings.map(esc).join('<br>')}</div>`:''}<div class="actions"><button class="btn" id="autoOk">Fermer</button></div>`;M.classList.add('show');$('#autoOk').onclick=()=>M.classList.remove('show');return;}
  A.snapshot();
  const prev=new Set(autoLines().map(l=>l.id));const freed=prev.size?removeSet(prev):[];
  const lot='a'+Date.now().toString(36);const idOf=new Map();res.lines.forEach(x=>idOf.set(x.key,'L'+(S.seq++)));const made=[];
  res.lines.forEach(x=>{const id=idOf.get(x.key);let par=null;if(x.parent){const pl=x.parent.key?idOf.get(x.parent.key):(S.lines.some(l=>l.id===x.parent.id)?x.parent.id:null);if(pl)par={line:pl,m:x.parent.m,side:x.parent.side||1};}
    let n=0;const sid=()=>lot+'_'+id+'_'+(++n);const sp=[];x.reducers.forEach(r=>sp.push({id:sid(),type:'reducer',m:r.m,dn2:r.dn2}));x.valves.forEach(v=>sp.push({id:sid(),type:'valve',m:v.m}));x.purges.forEach(v=>sp.push({id:sid(),type:'tee',vert:v.kind==='vidange'?'down':'up',pvKind:v.kind,m:v.m}));
    const l={id,name:(par?'Antenne ':'Ligne ')+id,dn:x.dn,bar:S.bar,pts:x.pts,specials:sp,inv:x.inv,parent:par,...(par?{}:{startType:'libre'}) /* 23/12 : départ libre — sinon chaque ligne sans mère comptait une fausse sous-station */,auto:{lot,plan:plan.id,src:plan.name||ctx.name||'DXF',dn0:x.dn,dnWhy:x.dnWhy,why:x.why,info:x.info,srcI:x.srcI||[]}};
    if(x.courbes.length)l.courbes=x.courbes.map((c,i)=>({id:'cb'+lot+id+'_'+i,m0:c.m0,m1:c.m1}));made.push(l);S.lines.push(A.tagLine(l));});
  reattach(freed,made);P={lot,plan:rep.plan||[],oublis:rep.oublis||[],n0:made.length};try{A.kv.set(kvKey(),P).catch(()=>{});}catch(_){}revue=false;pkVu=null;vue='deux';classes();
  S.sel=null;S.selV=[];focusId=null;boxFold=false;if(A.setMode&&S.mode!=='select')A.setMode('select');A.rebuild(); /* l'essai se contrôle en Sélection (clic sur une ligne = sa fiche) */
  // cadrer sur l'essai s'il n'est pas à l'écran
  let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;made.forEach(l=>l.pts.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);}));const V=viewRect();
  if(!o.onlyView&&(x0<V[0]||y0<V[1]||x1>V[2]||y1>V[3]))A.fitBox(x0,y0,x1,y1);
  const nD=made.filter(isOpen).length,L=made.reduce((s,l)=>s+polyLen(l.pts),0);const sk=rep.skipped+rep.skippedM;
  A.flash(`🪄 ${made.length} ligne${made.length>1?'s':''} dessinée${made.length>1?'s':''} (${lenTxt(L)})${nD?` — ${nD} à vérifier`:''}${sk?` · ${sk} déjà dessinée${sk>1?'s':''}, pas refaite${sk>1?'s':''}`:''}${P.oublis.length?` · ${P.oublis.length} trait${P.oublis.length>1?'s':''} non repris`:''}`,6000);
  lastRep=rep;refresh(true);}
let lastRep=null;
// lignes enlevées (avec leurs antennes auto) ; une ligne à la main (ou gardée) qui partait d'une d'elles reste, détachée (départ libre) → renvoyées pour se raccrocher
function removeSet(ids){const S=A.state;let grow=true;while(grow){grow=false;S.lines.forEach(l=>{if(l.auto&&l.parent&&ids.has(l.parent.line)&&!ids.has(l.id)){ids.add(l.id);grow=true;}});}
  const freed=[];S.lines.forEach(l=>{if(!ids.has(l.id)&&l.parent&&ids.has(l.parent.line)){freed.push({l,side:l.parent.side||1});l.parent=null;l.startType='libre';}});
  S.lines=S.lines.filter(l=>!ids.has(l.id));if(S.sel&&(ids.has(S.sel.id)||ids.has(S.sel.line)))S.sel=null;S.selV=[];if(focusId&&ids.has(focusId))focusId=null;return freed;}
function reattach(freed,made){freed.forEach(({l,side})=>{let best=null;made.forEach(o=>{const P=o.pts;let acc=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];const vx=b[0]-a[0],vy=b[1]-a[1];const L2=vx*vx+vy*vy||1e-12;let t=((l.pts[0][0]-a[0])*vx+(l.pts[0][1]-a[1])*vy)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(l.pts[0][0]-a[0]-vx*t,l.pts[0][1]-a[1]-vy*t);const m=acc+Math.sqrt(L2)*t;if(d<0.4&&(!best||d<best.d))best={o,m,d};acc+=Math.sqrt(L2);}});
  if(best){l.parent={line:best.o.id,m:+best.m.toFixed(3),side};if(l.startType==='libre')delete l.startType;}});}

/* ══ actions ══ */
function keepOne(id){const l=A.state.lines.find(x=>x.id===id);if(!l||!l.auto)return;A.snapshot();delete l.auto;A.rebuild();A.flash(`« ${l.name} » gardée : une ligne comme les autres`);}
function dropOne(id){const l=A.state.lines.find(x=>x.id===id);if(!l||!l.auto)return;A.snapshot();const ids=new Set([id]);const n0=A.state.lines.length;const freed=removeSet(ids);A.rebuild();const k=n0-A.state.lines.length;A.flash(`« ${l.name} » enlevée${k>1?` avec ${k-1} antenne${k>2?'s':''} de l'essai`:''}${freed.length?` · ${freed.length} ligne${freed.length>1?'s':''} à toi détachée${freed.length>1?'s':''}`:''} (↶ pour annuler)`);}
function arm(btn,key,txt){if(btn.dataset.armed==='1'){clearTimeout(armT[key]);return true;}btn.dataset.armed='1';btn.dataset.txt=btn.textContent;btn.textContent=txt;btn.classList.add('armed');armT[key]=setTimeout(()=>{btn.dataset.armed='';btn.textContent=btn.dataset.txt;btn.classList.remove('armed');},4500);return false;}
function keepAll(btn){const L=autoLines();if(!L.length)return;const nD=L.filter(isOpen).length;if(nD&&!arm(btn,'keep',`Garder malgré ${nD} à vérifier ?`))return;A.snapshot();L.forEach(l=>{delete l.auto;});focusId=null;A.rebuild();A.flash(`✓ ${L.length} ligne${L.length>1?'s':''} gardée${L.length>1?'s':''} : des lignes comme les autres`);}
function dropAll(btn){const L=autoLines();if(!L.length)return;if(!arm(btn,'drop',`Confirmer : enlever ${L.length} ligne${L.length>1?'s':''} ?`))return;A.snapshot();const freed=removeSet(new Set(L.map(l=>l.id)));focusId=null;A.rebuild();
  A.flash(`🗑 ${L.length} ligne${L.length>1?'s':''} de l'essai enlevée${L.length>1?'s':''}${freed.length?` · ${freed.length} ligne${freed.length>1?'s':''} à toi détachée${freed.length>1?'s':''} (départ libre)`:' · tes lignes n\'ont pas bougé'} (↶ pour les remettre)`,5000);}
function setDn(id,dn){const l=A.state.lines.find(x=>x.id===id);if(!l||!(dn>0)||+l.dn===dn)return;A.snapshot();l.dn=dn;A.rebuild();}
/* cadrer une zone à côté de l'encadré (pas dessous) */
function cadre(x0,y0,x1,y1,kMax=24){const W=A.svg.clientWidth||800,H=A.svg.clientHeight||600;const b=$('#autoBox');const bw=b&&!b.classList.contains('fold')&&W>760?b.offsetWidth+44:0;const w=Math.max(x1-x0,1),h=Math.max(y1-y0,1);const k=Math.max(0.05,Math.min(kMax,(W-bw-60)/w,(H-150)/h));A.view(k,(W-bw)/2-(x0+x1)/2*k,H/2+14-(y0+y1)/2*k);}
const boite=Q=>{let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;Q.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);});return [x0,y0,x1,y1];};
export function focus(id){const S=A.state;const l=S.lines.find(x=>x.id===id);if(!l)return;focusId=id;pkVu=null;S.sel={kind:'line',id};S.tab='sel';S.selV=[];refresh(true);const b=boite(l.pts);const m=Math.max(3,(b[2]-b[0])*.04,(b[3]-b[1])*.04);cadre(b[0]-m,b[1]-m,b[2]+m,b[3]+m);A.renderPanel();refresh(true);}
function voirPoint(x,y){if(!isFinite(x)||!isFinite(y))return;cadre(x-6,y-6,x+6,y+6,34);}

/* ══ comparer : une par une ══ */
function classes(){if(!A||!A.main)return;const on=autoLines().length>0;A.main.classList.toggle('cmpPlan',on&&vue==='plan');A.main.classList.toggle('cmpDessin',on&&vue==='dessin');}
const ordre=()=>autoLines().slice().sort((a,c)=>(note(c)-note(a))||(polyLen(c.pts)-polyLen(a.pts)));
const note=l=>(isOpen(l)?1:0)+(blocages(l).length?2:0)+((ecart(l)||{}).max>0.6?1:0);
let revL=null; /* ordre figé pendant la revue (une ligne corrigée ne change pas de place sous le doigt) */
function ouvreRevue(){revue=true;boxFold=false;revL=ordre().map(l=>l.id);const f=revL.includes(focusId)?focusId:revL[0];if(f)focus(f);else refresh(true);A.render();}
const reste=()=>{const ids=new Set(autoLines().map(l=>l.id));revL=(revL||ordre().map(l=>l.id)).filter(i=>ids.has(i));autoLines().forEach(l=>{if(!revL.includes(l.id))revL.push(l.id);});return revL;};
function passe(s){const R=reste();if(!R.length)return;const i=R.indexOf(focusId);focus(R[(i<0?0:i+s+R.length)%R.length]);}
function juge(ok){const R=reste();const i=R.indexOf(focusId);if(i<0)return;const id=R[i];if(ok)keepOne(id);else dropOne(id);const R2=reste();if(!R2.length){revue=false;refresh(true);A.flash('🪄 Toutes les lignes sont contrôlées');return;}focus(R2[Math.min(i,R2.length-1)]);}
function suivre(s){const l=A.state.lines.find(x=>x.id===focusId);if(!l)return;const L=polyLen(l.pts);const W=A.svg.clientWidth||800;const b=$('#autoBox');const large=(W-(b&&W>760?b.offsetWidth+44:0))/14;const pas=Math.max(8,large*0.75);pkVu=pkVu==null?(s>0?Math.min(L,pas/2):L):Math.max(0,Math.min(L,pkVu+s*pas));const q=ptAt(l.pts,pkVu);cadre(q.x-large*0.45,q.y-2,q.x+large*0.45,q.y+2,14);refresh(true);A.render();}
// écart avec le plan, relu à chaque retouche de la ligne
const ecM=new WeakMap();
function ecart(l){if(!P||!l||!l.auto||l.auto.lot!==P.lot||!l.pts||l.pts.length<2)return null;let s=l.pts.length*7;for(const p of l.pts)s=(s*31+p[0]*13+p[1]*17)%1e9;const c=ecM.get(l);if(c&&c.s===s)return c.e;const bb=boite(l.pts);const I=(l.auto.srcI||[]).length?l.auto.srcI:P.plan.map((_,i)=>i);const src=I.map(i=>P.plan[i]).filter(Boolean).map(x=>x.pts).filter(Q=>{const b=boite(Q);return b[0]<=bb[2]+3&&b[2]>=bb[0]-3&&b[1]<=bb[3]+3&&b[3]>=bb[1]-3;});
  const e=src.length?ecartLigne(l.pts,src):{max:0,m:0,moy:null,hors:Math.round(polyLen(l.pts))};if(e){const q=ptAt(l.pts,e.m);e.x=q.x;e.y=q.y;}ecM.set(l,{s,e});return e;}
// endroits où les pièces ne rentrent pas (règles du moteur), aller et retour confondus
function blocages(l){const B=A.state.built[l.id];if(!B)return [];const out=[];['A','R'].forEach(c=>{((B[c]||{}).notes||[]).forEach(n=>{if(n.kind!=='err'||n.m==null)return;if(out.some(o=>Math.abs(o.m-n.m)<2))return;const T=n.txt;const txt=/demi-tour/.test(T)?'demi-tour':/tee/.test(T)?'té trop près d\'un coude ou d\'une autre pièce':/départ/.test(T)?'coude trop près du départ':/reducer/.test(T)?'réduction trop près d\'un coude':/ne rentrent pas/.test(T)?'deux coudes trop près':T.split(' — ')[0].slice(0,60);out.push({m:n.m,txt});});});
  return out.sort((a,b)=>a.m-b.m).map(o=>{const q=ptAt(l.pts,Math.max(0,Math.min(polyLen(l.pts),o.m)));return {...o,x:q.x,y:q.y};});}
const cm=v=>v==null?'—':v<1?Math.round(v*100)+' cm':fmt(v)+' m';
/* traits du plan non repris */
function oubli(k,i){if(!P)return;const o=P.oublis[i];if(!o)return;if(k==='ouVoir'){const b=boite(o.pts);cadre(b[0]-3,b[1]-3,b[2]+3,b[3]+3,20);return;}
  if(k==='ouNon'){P.oublis.splice(i,1);garder();refresh(true);A.render();return;}
  const S=A.state;A.snapshot();const id='L'+(S.seq++);let pts=o.pts.map(p=>p.slice()),par=null,dn=null;for(const e of [0,1]){const p=e?pts[pts.length-1]:pts[0];let b=null;S.lines.forEach(l=>{if(!l.pts||l.pts.length<2)return;const pr=projOnPoly(l.pts,p);if(pr.d<=3.2&&(!b||pr.d<b.pr.d))b={l,pr};});if(b){dn=dn||b.l.dn;if(!par&&b.pr.m>0.5&&b.pr.m<polyLen(b.l.pts)-0.5){if(e)pts.reverse();pts[0]=accroche(pts,b.l.pts,3.5).p.slice();const pm=projOnPoly(b.l.pts,pts[0]);const side=projOnPoly(b.l.pts,pts[1]).side||1;par={line:b.l.id,m:+pm.m.toFixed(3),side};}}}
  const l={id,name:(par?'Antenne ':'Ligne ')+id,dn:dn||S.dn,bar:S.bar,pts,specials:[],inv:true,parent:par,...(par?{}:{startType:'libre'}),auto:{lot:P.lot,src:'le plan',dn0:dn||S.dn,dnWhy:[`DN${dn||S.dn} pris ${dn?'sur la ligne d\'à côté':'par défaut'} : à vérifier`],why:[],info:['trait du plan non repris par l\'essai, dessiné ensuite'],srcI:[]}};
  S.lines.push(A.tagLine(l));P.oublis.splice(i,1);garder();A.rebuild();if(revL)revL.push(id);focus(id);A.flash(`✏ « ${l.name} » dessinée depuis le plan (${lenTxt(polyLen(l.pts))}) : vérifie son DN`);}
function garder(){try{A.kv.set(kvKey(),P).catch(()=>{});}catch(_){}}

/* ══ sur le plan : halo sous les lignes de l'essai (violet = lu, orange = à vérifier) + étiquette ⚠ ══ */
export function under(k){if(!A)return '';const S=A.state;const L=S.lines.filter(l=>l.auto);const sel=S.sel&&S.sel.kind==='line'?S.sel.id:null;if(sel!==lastSel){lastSel=sel;setTimeout(()=>syncSel(),0);}if(!L.length){classes();return '';}
  const cat=A.cat();let h='',tags='',pl='';
  if(P&&vue!=='dessin'){const seul=vue==='plan';const W=seul?2.6/k:Math.max(9/k,0.16);P.plan.forEach(q=>{if(q.pts.length<2)return;pl+=`<path class="autoTrait" d="M${q.pts.map(p=>(+p[0]).toFixed(2)+' '+(+p[1]).toFixed(2)).join('L')}" fill="none" stroke="${COUL[q.role]||COUL.S}" stroke-opacity="${seul?1:.34}" stroke-width="${W}" stroke-linejoin="round" pointer-events="none"/>`;});}
  if(P)P.oublis.forEach(o=>{if(vue==='dessin')return;pl+=`<path class="autoOubli" d="M${o.pts.map(p=>(+p[0]).toFixed(2)+' '+(+p[1]).toFixed(2)).join('L')}" fill="none" stroke="#c026d3" stroke-width="${5/k}" stroke-dasharray="${9/k} ${6/k}" pointer-events="none"/>`;if(k>=1.2){const q=ptAt(o.pts,polyLen(o.pts)/2);tags+=etiq(q,k,`non repris · ${lenTxt(o.len)}`,'#c026d3','#fff');}});
  if(vue==='plan')return `<g class="autoPlan">${pl}</g>`+(tags?`<g class="autoTags">${tags}</g>`:'');
  /* où regarder : écart au plan de plus de 60 cm, endroits impossibles à poser, repère de la revue */
  if(revue&&focusId){const l=L.find(x=>x.id===focusId);if(l){const e=ecart(l);if(e&&e.max>0.6)tags+=rond(e,k,'#d97706');blocages(l).forEach(b=>{tags+=rond(b,k,'#d03b3b');});if(pkVu!=null){const q=ptAt(l.pts,pkVu);tags+=`<circle cx="${q.x}" cy="${q.y}" r="${5/k}" fill="#4c1d95" stroke="#fff" stroke-width="${2/k}" pointer-events="none"/>`;}}}L.forEach(l=>{if(!l.pts||l.pts.length<2)return;const op=isOpen(l);const on=l.id===sel;const w=Math.max(12/k,(cat.casing(l.dn)||0.2)*(on?4.5:3.4));
    h+=`<path d="M${l.pts.map(p=>(+p[0]).toFixed(2)+' '+(+p[1]).toFixed(2)).join('L')}" fill="none" stroke="${op?'#f59e0b':'#7c3aed'}" stroke-opacity="${on?.5:op?.36:.2}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
    if(op&&k>=0.35&&(!revue||l.id===sel))tags+=etiq(ptAt(l.pts,polyLen(l.pts)/2),k,`⚠ DN${l.dn} ?`,'#f59e0b','#3a2500');});
  return (pl?`<g class="autoPlan">${pl}</g>`:'')+`<g class="autoUnder">${h}</g>`+(tags?`<g class="autoTags">${tags}</g>`:'');}

const COUL={A:'#e11d48',R:'#0369a1',S:'#0f766e'};
/* par-dessus le réseau : les traits du plan en fin (pointillé cerné de blanc) — on voit au centimètre où la ligne s'en écarte */
export function over(k){if(!A||!P||vue!=='deux'||!autoLines().length||k<2.2)return '';let h='';P.plan.forEach(q=>{if(q.pts.length<2)return;const d=`M${q.pts.map(p=>(+p[0]).toFixed(2)+' '+(+p[1]).toFixed(2)).join('L')}`;h+=`<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="${3.4/k}" pointer-events="none"/><path class="autoFin" d="${d}" fill="none" stroke="#111827" stroke-width="${1.5/k}" stroke-dasharray="${7/k} ${4/k}" pointer-events="none"/>`;});return `<g class="autoOver">${h}</g>`;}
const etiq=(q,k,t,bg,fg)=>{const tw=t.length*6.6+12;return `<g transform="translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) scale(${(1/k).toFixed(5)})" pointer-events="none"><rect x="${-tw/2}" y="-30" width="${tw}" height="18" rx="9" fill="${bg}" stroke="#fff" stroke-width="1.5"/><text y="-17" text-anchor="middle" font-size="11.5" font-weight="700" fill="${fg}" font-family="system-ui,sans-serif">${esc(t)}</text></g>`;};
const rond=(q,k,c)=>`<circle class="autoRond" cx="${q.x}" cy="${q.y}" r="${15/k}" fill="none" stroke="${c}" stroke-width="${3/k}" pointer-events="none"/>`;

/* ══ encadré de contrôle ══ */
let boxSig='';
export function refresh(force){if(!A)return;const L=autoLines();let b=$('#autoBox');
  classes();if(!L.length){if(b)b.remove();boxSig='';revue=false;pkVu=null;return;}
  if(!P&&!relu){relu=true;try{A.kv.get(kvKey()).then(x=>{const a=autoLines()[0];if(x&&x.plan&&!P&&a&&a.auto.lot===x.lot){P=x;refresh(true);A.render();}}).catch(()=>{});}catch(_){}} /* après F5 : les traits du plan sont relus */
  const S=A.state;const sel=S.sel&&S.sel.kind==='line'?S.sel.id:null;const sig=JSON.stringify([boxFold,sel,vue,revue,focusId,pkVu,P?P.oublis.length:-1,L.map(l=>[l.id,l.name,l.dn,doubts(l).length,Math.round(polyLen(l.pts)*10),revue?0:0])]);if(!force&&b&&sig===boxSig)return;boxSig=sig;
  if(!b){b=document.createElement('div');b.id='autoBox';b.className='autoBox';A.main.appendChild(b);}
  const nD=L.filter(isOpen).length,len=L.reduce((s,l)=>s+polyLen(l.pts),0);b.classList.toggle('fold',!!boxFold);b.classList.toggle('rev',revue&&!boxFold);
  const head=`<div class="abHead"><b>🪄 Essai de dessin auto</b><span class="abCnt">${L.length} ligne${L.length>1?'s':''}${nD?` · <i>⚠ ${nD}</i>`:' · ✓'}</span><button type="button" class="abFold" data-ab="fold" title="${boxFold?'déplier l\'encadré':'replier l\'encadré'}" aria-label="${boxFold?'déplier':'replier'}">${boxFold?'▸':'▾'}</button></div>`;
  if(boxFold){b.innerHTML=head;return;}
  const src=[...new Set(L.map(l=>l.auto.src))].join(', ');const cat=A.cat();const dns=cat.dns();
  const selDn=l=>`<select class="f abDn" data-abdn="${esc(l.id)}" title="DN de la ligne (jusqu'à la 1re réduction)">${dns.map(x=>`<option ${x===+l.dn?'selected':''}>${x}</option>`).join('')}</select>`;
  const seg=P?`<div class="abSeg" role="group" aria-label="Comparer">${[['plan','Plan seul'],['deux','Les deux'],['dessin','Dessin seul']].map(([v,n])=>`<button type="button" data-ab="vue" data-v="${v}" class="${vue===v?'on':''}" aria-pressed="${vue===v}">${n}</button>`).join('')}</div>`:'';
  const loupe=(q,t2)=>`<button type="button" class="btn sm" data-ab="voir" data-x="${q.x.toFixed(2)}" data-y="${q.y.toFixed(2)}" title="${t2}" aria-label="${t2}">🔍</button>`;
  const dont=l=>{const d=doubts(l);const fixed=(l.auto.dnWhy||[]).length&&+l.dn!==+l.auto.dn0;return `${d.length?`<div class="abWhy">${d.map(t=>'⚠ '+esc(t)).join('<br>')}</div>`:''}${fixed?`<div class="abFix">✓ DN corrigé : DN${l.dn} (lu : DN${l.auto.dn0})</div>`:''}`;};
  if(revue&&!L.some(l=>l.id===focusId))focusId=(ordre()[0]||{}).id||null;
  if(revue){const l=L.find(x=>x.id===focusId);const R=reste();const i=R.indexOf(l.id);const e=ecart(l),bl=blocages(l),lg=polyLen(l.pts);
    b.innerHTML=head+`<div class="abBody abFiche"><div class="abNav"><button type="button" class="btn sm" data-ab="prec" aria-label="ligne précédente" title="ligne précédente">◀</button><b>${i+1} / ${R.length}</b><button type="button" class="btn sm" data-ab="suiv" aria-label="ligne suivante" title="ligne suivante">▶</button><span class="muted">à contrôler</span><button type="button" class="btn sm abListe" data-ab="liste">☰ Liste</button></div>
      <div class="abNom" data-id="${esc(l.id)}"><i class="abDot${doubts(l).length?' o':''}"></i><b>${esc(l.name)}</b>${selDn(l)}<span class="abLen">${fmt(lg)} m</span></div>
      <div class="abCorps">${e?`<div class="abMes${e.max>0.6||e.hors>3?' w':''}"><span>📏 <b>Écart avec le plan</b> : ${e.moy==null?'aucun trait du plan à côté':`${cm(e.moy)} en moyenne, <b>${cm(e.max)} au plus</b>${e.max>0.6?` (PK ${Math.round(e.m)} m)`:''}`}${e.hors>3&&e.moy!=null?` · ${e.hors} m sans rien du plan à côté`:''}</span>${e.max>0.6?loupe(e,'voir le plus grand écart'):''}</div>`:''}
        ${dont(l)}${bl.length?`<div class="abBloc"><b>⛔ ${bl.length} endroit${bl.length>1?'s':''} impossible${bl.length>1?'s':''} à poser</b>${bl.slice(0,6).map(o=>`<div>${loupe(o,'voir cet endroit')} PK ${Math.round(o.m)} m : ${esc(o.txt)}</div>`).join('')}${bl.length>6?`<div class="muted">… et ${bl.length-6} autres</div>`:''}</div>`:''}
        ${(l.auto.info||[]).length?`<div class="abInfo">${l.auto.info.map(esc).join(' · ')}</div>`:''}</div>
      ${seg}<div class="abLong"><span>Suivre le tracé de près</span><button type="button" class="btn sm" data-ab="pkM" aria-label="reculer le long de la ligne">◀</button><b>${pkVu==null?'—':'PK '+Math.round(pkVu)}</b><button type="button" class="btn sm" data-ab="pkP" aria-label="avancer le long de la ligne">▶</button></div>
      <div class="abJuge"><button type="button" class="btn danger" data-ab="enleveS">✕ Enlever</button><button type="button" class="btn on" data-ab="gardeS">✓ Garder et suivante</button></div>
      <div class="abFoot">Une erreur ? Corrige-la ici, sur le dessin (sommets, DN, coupe…) : l'écart se recalcule. Ctrl+Z annule.</div></div>`;return;}
  const rows=L.slice().sort((a,c)=>(note(c)-note(a))||(polyLen(c.pts)-polyLen(a.pts))).slice(0,400).map(l=>{const d=doubts(l),e=ecart(l),bl=blocages(l).length;
    return `<div class="abRow${d.length?' open':''}${bl?' bloc':''}${l.id===sel?' sel':''}" data-id="${esc(l.id)}"><div class="abL1"><i class="abDot"></i><button type="button" class="abName" data-ab="focus" data-id="${esc(l.id)}" title="voir sur le plan">${esc(l.name)}</button>${selDn(l)}<span class="abLen">${lenTxt(polyLen(l.pts))}</span><button type="button" class="btn sm" data-ab="focus" data-id="${esc(l.id)}" title="voir sur le plan" aria-label="voir">🔍</button><button type="button" class="btn sm abOk" data-ab="keep" data-id="${esc(l.id)}" title="garder cette ligne (elle devient une ligne comme les autres)" aria-label="garder">✓</button><button type="button" class="btn sm danger" data-ab="drop" data-id="${esc(l.id)}" title="enlever cette ligne (et ses antennes de l'essai)" aria-label="enlever">✕</button></div>
      ${dont(l)}<div class="abInfo">${e?`écart au plan ${e.moy==null?'?':cm(e.max)+' au plus'}`:''}${bl?` · <b class="abRouge">⛔ ${bl} endroit${bl>1?'s':''} impossible${bl>1?'s':''} à poser</b>`:''}${!e&&!bl?(l.auto.info||[]).slice(0,2).map(esc).join(' · '):''}</div></div>`;}).join('');
  const O=P?P.oublis:[];const nB=L.filter(l=>blocages(l).length).length;
  b.innerHTML=head+`<div class="abBody"><div class="abSum">${L.length} ligne${L.length>1?'s':''} · ${lenTxt(len)} · depuis « ${esc(src)} »<br>${nD?`<b class="abWarn">⚠ ${nD} à vérifier</b> — en orange sur le plan`:'<b class="abGood">✓ DN tous lus</b> — contrôle quand même le tracé'}${nB?` · <b class="abRouge">⛔ ${nB} à corriger</b>`:''}</div>
    <div class="abAct"><button type="button" class="btn on abGo" data-ab="revue">▶ Comparer une par une</button><button type="button" class="btn" data-ab="keepAll">✓ Tout garder</button><button type="button" class="btn danger" data-ab="dropAll">🗑 Tout enlever</button><button type="button" class="btn" data-ab="rerun" title="relancer avec d'autres calques ou un autre DN par défaut (remplace l'essai)">↻ Relancer</button></div>
    ${seg}<div class="abList">${rows}${L.length>400?`<div class="muted">… et ${L.length-400} autres</div>`:''}
      ${O.length?`<div class="abOub"><b>Traits du plan non repris</b> <span class="muted">en violet pointillé</span>${O.slice(0,60).map((o,i)=>`<div class="abO"><span>${lenTxt(o.len)}</span><button type="button" class="btn sm" data-ab="ouVoir" data-i="${i}" title="voir sur le plan" aria-label="voir">🔍</button><button type="button" class="btn sm" data-ab="ouFaire" data-i="${i}" title="dessiner ce trait (une ligne de plus, à vérifier)">✏ Dessiner</button><button type="button" class="btn sm" data-ab="ouNon" data-i="${i}" title="ce trait n'est pas du réseau à poser" aria-label="ignorer">✕</button></div>`).join('')}</div>`:''}</div>
    <div class="abFoot">Ce sont des lignes normales : glisse les sommets, change le DN, coupe, prolonge… comme d'habitude. ✓ garde une ligne, ✕ l'enlève. Ctrl+Z annule.</div></div>`;}
function syncSel(){const b=$('#autoBox');if(!b)return;const S=A.state;const sel=S.sel&&S.sel.kind==='line'?S.sel.id:null;b.querySelectorAll('.abRow').forEach(r=>r.classList.toggle('sel',r.dataset.id===sel));const r=sel&&b.querySelector(`.abRow[data-id="${CSS.escape(sel)}"]`);if(r&&r.scrollIntoView)r.scrollIntoView({block:'nearest'});}

/* ══ fiche de la ligne, onglet Lignes, enregistrement ══ */
export function lineCard(l){if(!l||!l.auto)return '';if(revue&&!boxFold)return `<div class="card autoCard"><b>🪄 Ligne du dessin auto</b> <span class="muted">— à garder ou enlever dans l'encadré de comparaison</span></div>`;const d=doubts(l);const fixed=(l.auto.dnWhy||[]).length&&+l.dn!==+l.auto.dn0;
  return `<div class="card autoCard${d.length?' open':''}"><b>🪄 Ligne du dessin auto</b> <span class="muted">— pas encore gardée (depuis « ${esc(l.auto.src)} »)</span>${d.length?`<div class="abWhy">${d.map(t=>'⚠ '+esc(t)).join('<br>')}</div>`:''}${fixed?`<div class="abFix">✓ DN corrigé : DN${l.dn} (lu : DN${l.auto.dn0})</div>`:''}${(l.auto.info||[]).length?`<div class="abInfo">${l.auto.info.map(esc).join(' · ')}</div>`:''}
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button type="button" class="btn sm on" data-ab="keep" data-id="${esc(l.id)}">✓ Garder</button><button type="button" class="btn sm danger" data-ab="drop" data-id="${esc(l.id)}">✕ Enlever</button></div></div>`;}
export const badge=l=>l&&l.auto?` <span class="badge" style="background:${isOpen(l)?'#fde7c4;color:#7a4300':'#ede5fb;color:#4c1d95'}" title="${isOpen(l)?'dessin auto : à vérifier':'dessin auto : pas encore gardée'}">🪄${isOpen(l)?' ⚠':''}</span>`:'';
export function saveNote(){const L=autoLines();if(!L.length)return '';const nD=L.filter(isOpen).length;return `<div class="note warn" style="margin:0 0 8px">🪄 ${L.length} ligne${L.length>1?'s':''} du dessin auto pas encore gardée${L.length>1?'s':''}${nD?` (dont <b>${nD} à vérifier</b>)`:''} : ${L.length>1?'elles partent':'elle part'} telle${L.length>1?'s':''} quelle${L.length>1?'s':''}. Contrôle-les d'abord dans l'encadré 🪄 (✓ Tout garder ou 🗑 Tout enlever).</div>`;}

/* ══ invitation à l'import d'un DXF où un réseau est repéré ══ */
let invT=0;
export function invite(plan,ctx){try{if(!A||!plan||!ctx||autoLines().length)return;const cd=autoCandidates(ctx);const n=cd.jbtp?1:cd.rows.filter(r=>r.checked).length;if(!n||!cd.guessed&&!cd.jbtp)return;closeInvite();
  const d=document.createElement('div');d.id='autoInvite';d.className='autoInvite';d.innerHTML=`<span>🪄 Réseau repéré dans ce DXF${cd.jbtp?' (pièces dessinées)':` (${cd.rows.filter(r=>r.checked).map(r=>esc(r.layer)).slice(0,2).join(', ')})`}${cd.labels?` · ${cd.labels} DN lus`:''}</span><button type="button" class="btn sm on" data-ab="invGo" data-plan="${esc(plan.id)}">Essayer le dessin auto</button><button type="button" class="btn sm" data-ab="invNo" aria-label="fermer" title="fermer">✕</button>`;
  A.main.appendChild(d);invT=setTimeout(closeInvite,15000);
  setTimeout(()=>document.addEventListener('pointerdown',invAway,true),0);}catch(e){console.warn('invite',e);}}
function invAway(e){const d=$('#autoInvite');if(d&&!d.contains(e.target))closeInvite();}
function closeInvite(){clearTimeout(invT);document.removeEventListener('pointerdown',invAway,true);const d=$('#autoInvite');if(d)d.remove();}

function css(){if(document.getElementById('autoCss'))return;const s=document.createElement('style');s.id='autoCss';s.textContent=`
  #main>.hint{z-index:5}
  .autoBox{position:absolute;right:28px;top:48px;z-index:4;width:min(372px,calc(100% - 96px));max-height:max(230px,calc(100% - 290px));display:flex;flex-direction:column;background:rgba(255,255,255,.98);border:1px solid #d9cdf3;border-radius:14px;box-shadow:0 8px 28px rgba(28,20,60,.18);font-size:12.5px;overflow:hidden}
  .autoBox.fold{width:auto;max-width:calc(100% - 96px)}
  .autoBox .abHead{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;background:#f4effd;border-bottom:1px solid #e6dcf8}.autoBox.fold .abHead{border-bottom:0}
  .autoBox .abHead b{color:#4c1d95;white-space:nowrap}.autoBox .abCnt{color:#5b4a86;white-space:nowrap}.autoBox .abCnt i{font-style:normal;color:#b45309;font-weight:700}
  .autoBox .abFold{margin-left:auto;border:0;background:#fff;border-radius:8px;width:30px;height:28px;font-size:14px;cursor:pointer;color:#4c1d95;box-shadow:0 0 0 1px #e0d5f5}
  .autoBox .abBody{display:flex;flex-direction:column;min-height:0;overflow:hidden}
  .autoBox .abSum{padding:8px 12px 4px;line-height:1.45}.autoBox .abWarn{color:#b45309}.autoBox .abGood{color:#15803d}
  .autoBox .abAct{display:flex;gap:6px;flex-wrap:wrap;padding:6px 12px 8px}.autoBox .abAct .btn{min-height:34px}
  .autoBox .btn.armed{background:#c0392b!important;color:#fff!important;border-color:#c0392b!important}
  .autoBox .abList{overflow:auto;min-height:0;border-top:1px solid #eee;padding:4px 6px}
  .abRow{padding:6px 6px 7px;border-radius:10px;border:1px solid transparent}.abRow+.abRow{margin-top:2px}.abRow.sel{background:#f6f1ff;border-color:#d6c7f5}
  .abRow .abL1{display:flex;align-items:center;gap:5px}.abRow .abDot{width:9px;height:9px;border-radius:50%;background:#7c3aed;flex:none}.abRow.open .abDot{background:#f59e0b}
  .abRow .abName{border:0;background:none;padding:0;font:inherit;font-weight:600;color:#1f2937;cursor:pointer;text-align:left;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .abRow .abDn{width:66px;padding:2px 4px}.abRow .abLen{color:#6b7280;font-size:11.5px;white-space:nowrap;min-width:44px;text-align:right}
  .abRow .btn.sm{min-width:28px;padding:3px 6px}.abRow .abOk{color:#15803d}
  .abWhy{margin:4px 0 0 14px;color:#92400e;background:#fff7e8;border-radius:8px;padding:4px 7px;line-height:1.4}.abFix{margin:4px 0 0 14px;color:#15803d}.abInfo{margin:3px 0 0 14px;color:#6b7280;font-size:11.5px}
  .autoBox.rev{right:66px;max-height:calc(100% - 84px)}
  .autoBox .abGo{flex:1 1 100%;justify-content:center;font-weight:700;min-height:40px!important}.autoBox .abRouge{color:#b3261e}
  .abRow.bloc .abDot{background:#d03b3b}
  .autoBox .abSeg{display:flex;margin:2px 12px 8px;border:1px solid #d9cdf3;border-radius:10px;overflow:hidden;flex:none}.autoBox .abSeg button{flex:1;border:0;background:#fff;padding:7px 4px;font:inherit;font-weight:600;color:#4c1d95;cursor:pointer}.autoBox .abSeg button+button{border-left:1px solid #e6dcf8}.autoBox .abSeg button.on{background:#4c1d95;color:#fff}
  .autoBox .abNav{display:flex;align-items:center;gap:8px;padding:8px 12px 4px}.autoBox .abNav .btn{min-width:40px;min-height:32px}.autoBox .abNav b{font-size:14px;min-width:52px;text-align:center}.autoBox .abListe{margin-left:auto}
  .autoBox .abNom{display:flex;align-items:center;gap:8px;padding:4px 12px 6px;font-size:14px}.autoBox .abNom b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.autoBox .abNom .abDot{width:10px;height:10px;border-radius:50%;background:#7c3aed;flex:none}.autoBox .abNom .abDot.o{background:#f59e0b}.autoBox .abNom .abDn{width:72px;padding:3px 4px}.autoBox .abNom .abLen{color:#6b7280;font-size:12px}
  .autoBox .abCorps{overflow:auto;min-height:0;padding:0 12px 8px}.autoBox .abCorps .abWhy,.autoBox .abCorps .abFix,.autoBox .abCorps .abInfo{margin-left:0}
  .autoBox .abMes{display:flex;gap:8px;align-items:center;justify-content:space-between;background:#eefaf1;color:#14532d;border-radius:8px;padding:6px 8px;line-height:1.4}.autoBox .abMes.w{background:#fff7e8;color:#92400e}
  .autoBox .abBloc{margin-top:4px;background:#fdecea;color:#8c1d18;border-radius:8px;padding:6px 8px;line-height:1.7}.autoBox .abBloc .btn{min-width:28px;padding:1px 6px}
  .autoBox .abLong{display:flex;align-items:center;gap:8px;padding:0 12px 8px;color:#4b5563}.autoBox .abLong span{flex:1}.autoBox .abLong b{min-width:62px;text-align:center;color:#1f2937}.autoBox .abLong .btn{min-width:40px;min-height:32px}
  .autoBox .abJuge{display:flex;gap:8px;padding:8px 12px;border-top:1px solid #eee}.autoBox .abJuge .btn{min-height:42px;justify-content:center;font-weight:700}.autoBox .abJuge .btn.on{flex:1}
  .autoBox .abOub{margin:8px 6px 4px;padding-top:8px;border-top:1px dashed #d8b4e2}.autoBox .abOub>b{color:#a21caf}.autoBox .abO{display:flex;align-items:center;gap:6px;padding:4px 0}.autoBox .abO span{flex:1}
  #main.cmpPlan #netLines,#main.cmpPlan #netPost,#main.cmpPlan #draft{opacity:0;pointer-events:none}#main.cmpDessin #svgBg{opacity:0}
  .autoBox .abFoot{padding:6px 12px 9px;color:#6b7280;font-size:11.5px;border-top:1px solid #eee}
  .autoCard{border-color:#d9cdf3!important;background:#faf7ff}.autoCard.open{border-color:#f5c27a!important;background:#fffaf0}.autoCard .abWhy,.autoCard .abFix,.autoCard .abInfo{margin-left:0}
  .autoLays{max-height:260px;overflow:auto;border:1px solid var(--line,#ddd);border-radius:10px;margin:4px 0}.autoLays table{width:100%;border-collapse:collapse}.autoLays td,.autoLays th{padding:4px 6px;border-bottom:1px solid #f0f0f0;text-align:left;font-size:12.5px}.autoLays th{position:sticky;top:0;background:#fafafa}
  .autoInvite{position:absolute;right:28px;top:48px;z-index:7;display:flex;align-items:center;gap:8px;flex-wrap:wrap;max-width:min(460px,calc(100% - 96px));background:#4c1d95;color:#fff;border-radius:14px;padding:7px 8px 7px 12px;box-shadow:0 8px 24px rgba(28,20,60,.3);font-size:12.5px}
  .autoInvite .btn{min-height:30px}.autoInvite .btn:not(.on){background:rgba(255,255,255,.15);color:#fff;border-color:transparent}`;document.head.appendChild(s);}
