// villes.js — 10/12/2026 (lot V) : VILLES — plusieurs chantiers d'une même ville affichés ENSEMBLE, chacun reste SÉPARÉ.
// Ethan (10/12) : « qu'à partir d'un chantier je puisse créer un nouveau chantier dans un existant, et que la fusion des deux soit juste le nom de ville » ;
// « copie pas la fiche client et tout, on peut avoir plusieurs clients ; les afficher ensemble pour que les gars ne se perdent pas à choisir quel dossier c'est
// dans la ville, mais que tout soit séparé quand même ; avec option de mélanger aussi, cocher décocher, que ce soit souple ».
// MODÈLE — registre de l'entreprise, kind « ville » (sql/villes_1012.sql ; écriture : encadrement / bureau / administrateur ; les visiteurs ne le lisent pas) :
//   g|<groupe>   : {nom, cp, mix:{plan, conv, docs}, at, by}   le groupe : nom affiché (la ville, modifiable), code postal, ce qu'on mélange (cases à cocher)
//   s|<chantier> : {g, nm, fp:{L, at}, at, by}                 un chantier regroupé : son groupe, son nom (repli), l'EMPREINTE de son réseau (longitude /
//                                                              latitude, simplifiée) pour le dessiner en gris chez les autres sans charger tout le chantier
// Aucun chantier n'est modifié : fiche, client, chef, soudures, stock, pointages, planning restent ceux de CHAQUE chantier. Mélanger = AFFICHER ensemble :
//   🗺 plan (réseaux des autres chantiers en gris, toucher = y aller) · 💬 conversation (un fil « Toute la ville » : les messages de chaque chantier, chacun
//   reste dans le sien) · 🗂 dossier (les documents des autres chantiers, en lecture). Un groupe d'un seul chantier ne s'affiche pas (comme s'il n'y en avait pas).
// Une ligne par chantier (et non une liste dans le groupe) : deux personnes qui ajoutent chacune un chantier en même temps ne s'écrasent pas.
import {regAll,regGet,regSet,regLoad,onReg,regLoaded,regMissing} from './reg.js';
import {geoOfSite,planToLonLat,lonLatToPlan} from './geo.js';
let A=null;
const K='ville';
const MIX0={plan:true,conv:false,docs:false};
const FP_MAX=600; /* points d'empreinte au plus par chantier (≈ 15 Ko) */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>new Date().toISOString();
/** « de Rennes » / « d'Angers » (élision devant une voyelle ou un h muet le plus souvent) */
export const deVille=nom=>/^[aeiouyhàâäéèêëîïôöùûüœæ]/i.test(String(nom||'').trim())?'d\''+String(nom).trim():'de '+String(nom||'').trim();
/* ville « normalisée » pour proposer les chantiers de la même ville : sans accents ni casse, « St » = « Saint », tirets = espaces */
export const villeNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’'`-]+/g,' ').replace(/\bst\b\.?/g,'saint').replace(/\bste\b\.?/g,'sainte').replace(/\s+/g,' ').trim();
const CSS=`.vlCard{background:#fff;border:1.5px solid #c9c4b6;border-radius:16px;padding:10px 10px 8px;margin:10px 0;box-shadow:0 1px 0 rgba(0,0,0,.03)}
.vlCard .vlHead{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:15px}.vlCard .vlHead b{font-size:16px}.vlCard .vlHead .cp{color:#6b6960;font-size:12px}
.vlCard .vlHead .n{margin-left:auto;font-size:11.5px;font-weight:700;color:#1c3d6b;background:#eef3fb;border-radius:999px;padding:2px 8px}
.vlCard .vlSub{font-size:11.5px;color:#52514e;margin:4px 0 2px}.vlCard .vlBar{height:6px;border-radius:4px;background:#ecebe6;overflow:hidden}.vlCard .vlBar i{display:block;height:100%}
.vlHead .vlGear{flex:none;min-height:40px;min-width:44px;border-radius:999px;border:1.5px solid #cfc8e6;background:#fff;color:#2b1b5a;font:inherit;font-size:16px;cursor:pointer}.vlCard .vlHint{font-size:11px;color:#7a776d;margin:6px 0 2px}.vlCard .siteCard{margin:8px 0 0;box-shadow:none;border-color:#e3e0d6}
.vlCard .vlNew{display:block;width:100%;min-height:44px;margin-top:8px;border:1.5px dashed #c9c4b6;border-radius:12px;background:#faf9f5;color:#52514e;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer}
.vlTag{display:inline-block;font-size:10.5px;font-weight:700;color:#1c3d6b;background:#eef3fb;border:1px solid #c8d8ef;border-radius:999px;padding:0 7px;margin-left:4px;vertical-align:middle;white-space:nowrap}
.vlPill{flex:none;min-height:34px;min-width:44px;padding:0 9px;margin:0 2px;border:1.5px solid #c8d8ef;border-radius:999px;background:#eef3fb;color:#1c3d6b;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
.vlPill .vn{display:none}@media(min-width:1100px){.vlPill .vn{display:inline}}@media(max-width:599px){.vlPill{display:none!important}}
#tbSite .brand.vlOn::after{content:attr(data-vln);position:absolute;right:-7px;top:-7px;z-index:2;font-size:10.5px;font-weight:800;line-height:1;padding:3px 5px;border-radius:999px;background:#1c3d6b;color:#fff;pointer-events:none;box-shadow:0 0 0 2px #fff}@media(min-width:600px){#tbSite .brand.vlOn::after{display:none}}
.vlM h3{margin:0 0 2px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.vlM h3 small{font-size:12px;color:#6b6960;font-weight:400}
.vlChips{display:flex;flex-direction:column;gap:6px;margin:10px 0}.vlChip{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;min-height:52px;padding:8px 12px;border:1.5px solid #d9d6cf;border-radius:14px;background:#fff;font:inherit;cursor:pointer;position:relative}
.vlChip b{font-size:15px;padding-right:56px}.vlChip small{font-size:11.5px;color:#6b6960}.vlChip.on{border-color:#1c3d6b;background:#eef3fb;cursor:default}.vlChip i{position:absolute;right:10px;top:9px;font-style:normal;font-size:11px;font-weight:700;color:#fff;background:#1c3d6b;border-radius:999px;padding:1px 8px}
.vlMix{margin:8px 0;padding:8px 10px;border:1px solid #e6e3da;border-radius:12px;background:#fbfaf6}.vlMix .t{font-weight:700;font-size:13px;margin-bottom:2px}
.vlMix label{display:flex;gap:8px;align-items:flex-start;min-height:44px;padding:6px 0;font-size:13px;line-height:1.35;cursor:pointer}.vlMix label input{width:20px;height:20px;margin-top:1px;flex:none}.vlMix label.dis{cursor:default;opacity:.75}
.vlAct{display:flex;flex-direction:column;gap:6px;margin-top:8px}.vlAct .btn{min-height:46px}.vlNom{display:flex;gap:6px;align-items:center;margin-top:8px}.vlNom input{flex:1;min-height:44px}.vlNom .btn{min-height:44px}
.vlRows{display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow:auto;margin-top:8px}.vlRow{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;min-height:50px;padding:7px 11px;border:1px solid #d9d6cf;border-radius:12px;background:#fff;font:inherit;cursor:pointer}.vlRow b{font-size:14px}.vlRow small{font-size:11.5px;color:#6b6960}.vlRow.same{border-color:#9ec5f4;background:#f5f9ff}
.vlSep{font-size:11px;font-weight:700;color:#6b6960;margin:8px 2px 0;text-transform:uppercase;letter-spacing:.02em}
#vlG .vlLn{fill:none;stroke:#8c897f;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;opacity:.72;vector-effect:non-scaling-stroke;pointer-events:none}
#vlG .vlHit{fill:none;stroke:#000;stroke-opacity:0;stroke-width:24;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;pointer-events:stroke;cursor:pointer}
#vlG .vlTx{fill:#4b4a45;font-family:system-ui,-apple-system,sans-serif;font-weight:700;paint-order:stroke;stroke:#fff;stroke-linejoin:round;cursor:pointer}
.vlDocs summary{cursor:pointer;font-size:13px;min-height:40px;display:flex;align-items:center;gap:6px}.vlDocs .vlDs{font-weight:700;font-size:12.5px;margin:8px 0 2px;color:#1c3d6b}.vlDocs .hint{margin-top:4px}`;
/* ---------- branchement ---------- */
export function initVilles(api){A=api;
  try{if(!document.getElementById('css-villes')){const st=document.createElement('style');st.id='css-villes';st.textContent=CSS;document.head.appendChild(st);}}catch(e){}
  onReg((kind,src)=>{if(kind!==K)return;PATHC.clear();try{refreshViews(src);}catch(e){console.warn('ville',e);}});
  document.addEventListener('click',e=>{const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    const o=t.closest('[data-vlopen]');if(o){e.preventDefault();e.stopPropagation();try{A.closeMenu&&A.closeMenu();}catch(x){}villeModal(o.dataset.vlopen&&o.dataset.vlopen!=='1'?o.dataset.vlopen:A.state.siteId);return;}
    const n=t.closest('[data-vlnew]');if(n){e.preventDefault();e.stopPropagation();villeNew(n.dataset.vlnew);return;}});}
let LDK=null;
function ensureLoad(){if(!A)return;const u=A.state&&A.state.cloudUser;const k=u?String(u.id||u.email||'cloud'):'local';if(LDK===k)return;LDK=k;regLoad([K]).catch(e=>console.warn('ville',e));}
let RT=0;
function refreshViews(src){if(!A)return;const S=A.state;
  if(S.screen==='home'){clearTimeout(RT);RT=setTimeout(()=>{try{if(A.state.screen==='home')A.renderHome();}catch(e){console.warn(e);}},src==='server'?250:0);return;}
  if(S.screen!=='site')return;villeHead();
  if(S.tab==='plan'){try{A.renderPlanSoon();}catch(e){}}else if(S.tab==='conv'||S.tab==='admin'){try{A.renderAll();}catch(e){}}}
/* ---------- droits ---------- */
function visitor(){try{const acc=A.current&&A.current();return !!(acc&&(acc.type==='visiteur'||acc.poste==='visiteur'));}catch(e){return false;}}
/** encadrement / bureau / administrateur : regrouper, sortir, régler ce qu'on mélange (le serveur exige le rôle chef / bureau ou l'administrateur) */
export function canVille(){if(!A||visitor())return false;try{const acc=A.current&&A.current();if(acc&&acc.active===false)return false;}catch(e){}return !!((A.isAdmin&&A.isAdmin())||A.can('site.tracer')||A.can('planning.edit'));}
/* rôle SERVEUR chef / bureau ou administrateur (ce que la règle d'écriture du registre « ville » accepte) : sert à tenir à jour l'empreinte du réseau, donnée
   technique tirée du plan — une assistante, un bureau d'études qui ouvre le chantier la rafraîchit aussi, sans pouvoir regrouper ni régler */
function srvMgr(){if(!A||visitor())return false;if(A.isAdmin&&A.isAdmin())return true;const p=A.state&&A.state.profile;return !!(p&&['chef','bureau'].includes(String(p.role||'')));}
/* ---------- lecture ---------- */
const row=id=>regGet(K,id);
const metaOf=id=>(A.state.serverMetas||[]).find(m=>m&&m.id===id)||null;
const exists=id=>{if(!id||id==='__vide')return false;const s=A.SITES[id];if(s)return !s.deleted;const m=metaOf(id);return !!(m&&!m.deleted);};
export function siteName(id){const s=A.SITES[id];if(s&&s.name)return s.name;const m=metaOf(id);if(m&&m.name)return m.name;const r=row('s|'+id);return (r&&r.nm)||id;}
function ficheOf(id){const s=A.SITES[id];const f=(s&&s.fiche)||{};const m=metaOf(id)||{};return {ville:f.ville||m.ville||'',cp:f.cp||'',client:f.client||''};}
export function villeGid(sid){const r=sid?row('s|'+sid):null;return r&&r.g?r.g:null;}
export function villeMembers(gid){if(!gid)return [];return regAll(K).filter(r=>r&&r.id&&r.id.slice(0,2)==='s|'&&r.g===gid).map(r=>r.id.slice(2)).filter(exists)
  .sort((a,b)=>siteName(a).localeCompare(siteName(b),'fr',{numeric:true}));}
/** le groupe d'un chantier (au moins deux chantiers), ou null — {gid, nom, cp, mix, ids (tous, triés), others (les autres)} */
export function villeOf(sid){if(!A||!sid||visitor())return null;const gid=villeGid(sid);if(!gid)return null;const ids=villeMembers(gid);if(ids.length<2||!ids.includes(sid))return null;
  const g=row('g|'+gid)||{};const f=ficheOf(sid);return {gid,nom:g.nom||f.ville||'Ville',cp:g.cp||f.cp||'',mix:Object.assign({},MIX0,g.mix&&typeof g.mix==='object'?g.mix:{}),ids,others:ids.filter(x=>x!==sid)};}
export const villeNom=sid=>{const v=villeOf(sid);return v?v.nom:'';};
/* ---------- écriture (registre : appareil d'abord, serveur ensuite ; hors connexion / bac à sable : appareil seulement) ---------- */
function wr(id,patch,sids){if(!canVille()){A.toast('Réservé au chef / au bureau');return false;}const local=!A.state.cloudUser||(sids||[]).some(s=>A.isSandboxSite&&A.isSandboxSite(s));
  regSet(K,id,Object.assign({},patch,{upd:now(),updBy:A.userName()}),{local});return true;}
const newGid=()=>'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
function joinG(sid,gid){return wr('s|'+sid,{g:gid,nm:siteName(sid),at:now(),by:A.userName()},[sid]);}
/** regroupe deux chantiers : l'un rejoint la ville de l'autre (ou une ville est créée, au nom de la ville du premier) ; deux villes différentes → fusionnées */
export function villeLink(a,b){if(!A||!a||!b||a===b)return null;if(!canVille()){A.toast('Réservé au chef / au bureau');return null;}
  const ga=villeGid(a),gb=villeGid(b);let gid;
  if(ga&&gb&&ga===gb&&villeMembers(ga).includes(a)&&villeMembers(ga).includes(b))return ga; /* déjà ensemble */
  if(ga&&gb&&ga!==gb){gid=ga;const mv=villeMembers(gb);mv.forEach(x=>joinG(x,gid));if(!mv.includes(b))joinG(b,gid);if(!villeMembers(ga).includes(a))joinG(a,gid);}
  else if(ga&&villeMembers(ga).includes(a)){gid=ga;joinG(b,gid);}
  else if(gb&&villeMembers(gb).includes(b)){gid=gb;joinG(a,gid);}
  else{gid=newGid();const fa=ficheOf(a),fb=ficheOf(b);wr('g|'+gid,{nom:fa.ville||fb.ville||siteName(a),cp:fa.cp||fb.cp||'',mix:Object.assign({},MIX0),at:now(),by:A.userName()},[a,b]);joinG(a,gid);joinG(b,gid);}
  try{fpRefresh(a);fpRefresh(b);}catch(e){console.warn('ville',e);}
  return gid;}
/** le chantier quitte sa ville (rien n'est effacé : il redevient un chantier seul) */
export function villeLeave(sid){const gid=villeGid(sid);if(!gid)return false;return wr('s|'+sid,{g:null},[sid]);}
export function villeSetMix(gid,patch){const g=row('g|'+gid)||{};const mix=Object.assign({},MIX0,g.mix||{},patch||{});return wr('g|'+gid,{mix},villeMembers(gid));}
export function villeRename(gid,nom){nom=String(nom||'').trim().slice(0,40);if(!nom)return false;return wr('g|'+gid,{nom},villeMembers(gid));}
/* ---------- empreinte du réseau (longitude / latitude, simplifiée) ---------- */
const pxy=p=>Array.isArray(p)?[+p[0],+p[1]]:p&&typeof p==='object'?[+p.x,+p.y]:null;
/** les axes d'un chantier (données brutes : ligne du traceur, ligne simple, ligne importée élément par élément), en coordonnées du plan */
function axesOf(net){const out=[];(net&&Array.isArray(net.lines)?net.lines:[]).forEach(L=>{if(!L)return;
    if(Array.isArray(L.axis)&&L.axis.length>1){out.push(L.axis.map(pxy));return;}
    if(Array.isArray(L.pts)&&L.pts.length>1&&!Array.isArray(L.els)){out.push(L.pts.map(pxy));return;}
    if(Array.isArray(L.els)&&L.els.length){const pl=[];L.els.forEach((e,i)=>{if(!e)return;const f=pxy(e.from),t=pxy(e.to);if(f&&t){if(!pl.length)pl.push(f);pl.push(t);return;}const ax=Array.isArray(e.axis)&&e.axis[0];if(Array.isArray(ax))ax.forEach(p=>{const q=pxy(p);if(q)pl.push(q);});});if(pl.length>1)out.push(pl);}});
  return out.map(pl=>pl.filter(p=>p&&isFinite(p[0])&&isFinite(p[1]))).filter(pl=>pl.length>1);}
/* Douglas-Peucker (itératif) sur des points déjà en mètres */
function dp(P,tol){const n=P.length;if(n<3)return P.slice();const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
  while(st.length){const [a,b]=st.pop();const [ax,ay]=P[a],[bx,by]=P[b];const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;let md=-1,mi=-1;
    for(let i=a+1;i<b;i++){const [px,py]=P[i];let d;if(L2<1e-12)d=Math.hypot(px-ax,py-ay);else{let t=((px-ax)*dx+(py-ay)*dy)/L2;t=Math.max(0,Math.min(1,t));d=Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}if(d>md){md=d;mi=i;}}
    if(md>tol&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b]);}}
  const out=[];for(let i=0;i<n;i++)if(keep[i])out.push(P[i]);return out;}
/** empreinte d'un chantier chargé : [[ [lon,lat], … ], …] ou null (pas de tracé, pas calé sur la carte) */
export function fpCompute(net){if(!net||!Array.isArray(net.lines)||!net.lines.length)return null;let geo=null;try{geo=geoOfSite(net);}catch(e){geo=null;}if(!geo)return null;
  const LL=axesOf(net).map(pl=>pl.map(p=>{try{const q=planToLonLat(geo,p);return q&&isFinite(q[0])&&isFinite(q[1])&&Math.abs(q[0])<=180&&Math.abs(q[1])<=85?q:null;}catch(e){return null;}}).filter(Boolean)).filter(pl=>pl.length>1);
  if(!LL.length)return null;const lon0=LL[0][0][0],lat0=LL[0][0][1],kx=111320*Math.cos(lat0*Math.PI/180),ky=110540;
  const M=LL.map(pl=>pl.map(q=>[(q[0]-lon0)*kx,(q[1]-lat0)*ky]));let tol=0.6,S=null;
  for(let i=0;i<10;i++){S=M.map(pl=>dp(pl,tol));if(S.reduce((t,pl)=>t+pl.length,0)<=FP_MAX)break;tol*=2;}
  return S.map(pl=>pl.map(m=>[+(lon0+m[0]/kx).toFixed(6),+(lat0+m[1]/ky).toFixed(6)])).filter(pl=>pl.length>1);}
const FPL={}; /* empreintes calculées sur cet appareil (chantier chargé ici) : sid → {net, n, L} — plus fraîches que celle du registre */
function fpLocal(sid){const net=A.SITES[sid];if(!net||!Array.isArray(net.lines)||!net.lines.length)return null;const c=FPL[sid];const n=net.lines.length;
  if(c&&c.net===net&&c.n===n&&c.u===(net.updated_at||''))return c.L;let L=null;try{L=fpCompute(net);}catch(e){console.warn('ville fp',e);}FPL[sid]={net,n,u:net.updated_at||'',L};return L;}
export function fpFor(sid){const L=fpLocal(sid);if(L&&L.length)return L;const r=row('s|'+sid);return r&&r.fp&&Array.isArray(r.fp.L)?r.fp.L:null;}
/** chantier chargé ici et regroupé : son empreinte est mise à jour dans le registre si elle a changé (encadrement / bureau seulement — sinon gardée ici) */
export function fpRefresh(sid){if(!A||!sid||!villeGid(sid))return false;const L=fpLocal(sid);if(!L)return false;const r=row('s|'+sid)||{};
  const old=r.fp&&Array.isArray(r.fp.L)?JSON.stringify(r.fp.L):'';const nw=JSON.stringify(L);if(old===nw&&r.nm===siteName(sid))return false;if(!(canVille()||srvMgr()))return false;
  regSet(K,'s|'+sid,{fp:{L,at:now()},nm:siteName(sid)},{local:!A.state.cloudUser||(A.isSandboxSite&&A.isSandboxSite(sid))});return true;}
/* ---------- plan : les réseaux des autres chantiers de la ville, en gris (toucher = y aller) ---------- */
const PATHC=new Map(); /* sid|empreinte|calage → chemins + point d'étiquette, en coordonnées du plan ouvert */
const fpSig=L=>{let s=0,n=0;L.forEach(pl=>pl.forEach(q=>{s+=q[0]*7.31+q[1]*3.17;n++;}));return n+':'+s.toFixed(5);};
function layer(){let g=document.getElementById('vlG');if(g)return g;const w=document.getElementById('world'),n=document.getElementById('net');if(!w||!n)return null;
  g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='vlG';w.insertBefore(g,n);return g;}
function geoKey(geo){const a=geo&&geo.aff;return a?[geo.crs,a.a,a.b,a.c,a.d,a.e,a.f].map(v=>typeof v==='number'?v.toFixed(4):v).join(','):'';}
function pathsOf(sid,L,geo){const key=sid+'|'+fpSig(L)+'|'+geoKey(geo);let c=PATHC.get(key);if(c)return c;
  let best=null,bl=-1;const parts=[];const pts=[];
  L.forEach(pl=>{const P=pl.map(q=>{try{return lonLatToPlan(geo,q[0],q[1]);}catch(e){return null;}}).filter(p=>p&&isFinite(p[0])&&isFinite(p[1]));if(P.length<2)return;
    parts.push('M'+P.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join('L'));P.forEach(p=>pts.push(p));let len=0;for(let i=1;i<P.length;i++)len+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(len>bl){bl=len;best=P;}});
  let lab=null;if(best){let half=bl/2,acc=0;for(let i=1;i<best.length;i++){const d=Math.hypot(best[i][0]-best[i-1][0],best[i][1]-best[i-1][1]);if(acc+d>=half){const t=d>0?(half-acc)/d:0;lab=[best[i-1][0]+t*(best[i][0]-best[i-1][0]),best[i-1][1]+t*(best[i][1]-best[i-1][1])];break;}acc+=d;}if(!lab)lab=best[0];}
  let box=null;if(pts.length){box=[1e15,1e15,-1e15,-1e15];pts.forEach(p=>{box[0]=Math.min(box[0],p[0]);box[1]=Math.min(box[1],p[1]);box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1]);});}
  c={d:parts.join(''),lab,box};if(PATHC.size>60)PATHC.clear();PATHC.set(key,c);return c;}
/** dessine (ou efface) le calque gris — appelé à chaque dessin du plan ; ne refait le SVG que si quelque chose a changé (chantiers, empreintes, palier de zoom) */
export function villePlanRender(){if(!A)return;const g=layer();if(!g)return;const S=A.state;const net=A.net();
  const vl=net&&net.id&&net.id!=='__vide'&&S.screen==='site'?villeOf(net.id):null;
  const on=!!(vl&&vl.mix.plan&&S.tab==='plan'&&!(S.calage&&S.calage.mode==='map')&&!(S.show&&S.show.vl===false));
  let geo=null;if(on){try{geo=A.siteGeo();}catch(e){geo=null;}}
  if(!on||!geo){if(g.childNodes.length)g.innerHTML='';g.dataset.key='';return;}
  const k=Math.max(1e-6,(S.view&&S.view.k)||1);
  const items=vl.others.map(sid=>{const L=fpFor(sid);return L&&L.length?{sid,c:pathsOf(sid,L,geo)}:null;}).filter(x=>x&&x.c.d);
  const key=net.id+'|'+items.map(x=>x.sid+':'+x.c.d.length).join(',')+'|'+Math.round(Math.log2(k)*3)+'|'+geoKey(geo);
  if(g.dataset.key===key)return;g.dataset.key=key;
  const fs=12.5/k,sw=3.2/k;
  g.innerHTML=items.map(({sid,c})=>`<g data-vl="${esc(sid)}"><path class="vlLn" d="${c.d}"/><path class="vlHit" d="${c.d}"/>${c.lab?`<text class="vlTx" x="${c.lab[0].toFixed(2)}" y="${c.lab[1].toFixed(2)}" font-size="${fs.toFixed(4)}" stroke-width="${sw.toFixed(4)}" text-anchor="middle" dy="${(-0.9*fs).toFixed(4)}">📍 ${esc(siteName(sid).slice(0,42))}</text>`:''}</g>`).join('');}
/** toucher le réseau gris d'un autre chantier : y aller (après confirmation : on ne change pas de chantier sans le vouloir) */
export function villePlanTap(sid){if(!A||!sid)return;const net=A.net();const vl=net?villeOf(net.id):null;const nm=siteName(sid);
  A.openModal(`<div class="vlM"><h3>📍 ${esc(nm)}</h3><div class="hint">Un autre chantier ${esc(vl?deVille(vl.nom):'de la ville')} — dessiné en gris : il a sa fiche, son client et ses soudures à lui.</div>
    <div class="actions"><button type="button" class="btn primary block" id="vlGo" style="min-height:48px">Ouvrir « ${esc(nm)} »</button><button type="button" class="btn block" data-close style="min-height:46px">Rester sur « ${esc(net?net.name:'')} »</button></div></div>`);
  const b=document.getElementById('vlGo');if(b)b.onclick=()=>{A.closeModal();goSite(sid);};}
function goSite(sid){if(!sid||sid===A.state.siteId)return;A.toast('Ouverture de « '+siteName(sid)+' »…');Promise.resolve(A.openSite(sid)).then(ok=>{if(ok)A.toast('Chantier : '+siteName(sid));}).catch(e=>{console.warn(e);A.toast('Chantier non ouvert : '+((e&&e.message)||e));});}
/** cadre la vue sur toute la ville : le réseau ouvert + les réseaux gris */
export function villeFit(){const net=A.net();const vl=net?villeOf(net.id):null;let geo=null;try{geo=A.siteGeo();}catch(e){}if(!vl||!geo)return false;
  const b=[1e15,1e15,-1e15,-1e15];const add=p=>{if(!p||!isFinite(p[0])||!isFinite(p[1]))return;b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);};
  axesOf(net).forEach(pl=>pl.forEach(add));vl.others.forEach(sid=>{const L=fpFor(sid);if(!L)return;const c=pathsOf(sid,L,geo);if(c.box){add([c.box[0],c.box[1]]);add([c.box[2],c.box[3]]);}});
  if(!(b[2]>b[0]))return false;const m=Math.max(10,(b[2]-b[0])*.06,(b[3]-b[1])*.06);A.fitBox([b[0]-m,b[1]-m,b[2]+m,b[3]+m]);try{A.renderPlan();}catch(e){}return true;}
/* ---------- en-tête du chantier : pastille « 📍 3 » (toucher = passer d'un chantier de la ville à l'autre) ---------- */
function pill(){let b=document.getElementById('vlPill');if(b)return b;const br=document.querySelector('#tbSite .tbCtx .brand');if(!br)return null;
  b=document.createElement('button');b.type='button';b.id='vlPill';b.className='vlPill';b.style.display='none';b.setAttribute('aria-label','Chantiers de la même ville');
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();villeModal(A.state.siteId);});br.insertAdjacentElement('afterend',b);return b;}
export function villeHead(){if(!A)return;ensureLoad();const b=pill();const S=A.state;const net=A.net();const vl=net&&S.screen==='site'&&net.id!=='__vide'?villeOf(net.id):null;
  if(net&&net.id&&net.id!=='__vide'&&S.screen==='site'){try{fpRefresh(net.id);}catch(e){console.warn('ville fp',e);}}
  {const br=document.querySelector('#tbSite .tbCtx .brand');if(br){br.classList.toggle('vlOn',!!vl);if(vl)br.dataset.vln='📍'+vl.ids.length;else delete br.dataset.vln;}} /* téléphone : pastille « 📍3 » sur le nom du chantier (toucher = « Changer de chantier », la ville en tête) */
  if(!b)return;if(!vl){if(b.style.display!=='none')b.style.display='none';return;}
  const h=`📍 <span class="vn">${esc(vl.nom)} · </span><b>${vl.ids.length}</b>`;if(b.innerHTML!==h)b.innerHTML=h;b.title=`${vl.nom} : ${vl.ids.length} chantiers dans la ville — touche pour passer de l'un à l'autre`;b.style.display='';}
/* ---------- fenêtre « Ville » : passer d'un chantier à l'autre, ce qu'on mélange, regrouper / sortir / nouveau chantier ---------- */
const pctOf=id=>{try{const s=A.statOf(id);return s?s.pct:null;}catch(e){return null;}};
/* le serveur a dit « registre inconnu » : le SQL n'est pas passé → la ville ne vit que sur cet appareil (elle partira une fois le SQL passé) */
const sqlHint=()=>A.state.cloudUser&&regMissing(K)?'<div class="hint" style="margin:6px 0;color:#9b3d16">⚠ Serveur : passe le SQL sql/villes_1012.sql — en attendant, ce regroupement reste sur cet appareil (il partira tout seul ensuite).</div>':'';
export function villeModal(sid){if(!A)return;sid=sid||A.state.siteId;if(!sid||sid==='__vide')return;ensureLoad();const vl=villeOf(sid);const can=canVille();const f=ficheOf(sid);const nm=siteName(sid);
  if(!vl){A.openModal(`<div class="vlM"><h3>📍 ${esc(f.ville||'Ville du chantier')}${f.cp?` <small>${esc(f.cp)}</small>`:''}</h3>
      ${sqlHint()}<div class="hint">Plusieurs chantiers dans la même ville ? Regroupe-les : à l'accueil, ils s'affichent ensemble sous le nom de la ville, pour que personne ne se trompe de dossier. Chacun reste <b>séparé</b> : sa fiche, son client, ses soudures, son stock, ses pointages.</div>
      ${can?`<div class="vlAct"><button type="button" class="btn primary" data-vlact="new">＋ Nouveau chantier dans cette ville</button><button type="button" class="btn" data-vlact="link">🔗 Regrouper avec un chantier existant…</button></div>`:`<div class="hint" style="margin-top:8px">Le chef ou le bureau regroupe les chantiers d'une même ville.</div>`}
      <div class="actions"><button type="button" class="btn block" data-close>Fermer</button></div></div>`);bindModal(sid,null);return;}
  const geo=(()=>{try{return sid===A.state.siteId?A.siteGeo():null;}catch(e){return null;}})();
  let locked=new Set();try{locked=new Set(A.homeMetas().filter(m=>m&&m.locked).map(m=>m.id));}catch(e){}
  const chip=id=>{const p=pctOf(id);const ff=ficheOf(id);const fp=fpFor(id);const here=id===A.state.siteId;
    return `<button type="button" class="vlChip${here?' on':''}" ${here?'aria-current="true"':`data-vlgo="${esc(id)}"`}><b>${esc(siteName(id))}</b><small>${[locked.has(id)&&!here?'🔒 pas dans ton planning':'',ff.client,p!==null?p+' % soudé':'',vl.mix.plan&&!fp&&!here?'pas calé sur la carte : pas dessiné en gris':''].filter(Boolean).map(esc).join(' · ')||'&nbsp;'}</small>${here?'<i>ici</i>':''}</button>`;};
  const box=(k,ic,t,d)=>`<label class="${can?'':'dis'}"><input type="checkbox" data-vlmix="${k}"${vl.mix[k]?' checked':''}${can?'':' disabled'}><span>${ic} <b>${t}</b> : ${d}</span></label>`;
  A.openModal(`<div class="vlM"><h3>📍 ${esc(vl.nom)}${vl.cp?` <small>${esc(vl.cp)}</small>`:''} <small>· ${vl.ids.length} chantiers</small></h3>
    ${can?`<label class="f" for="vlNom" style="display:block;margin-top:8px"><b>Nom du groupe</b> <span class="hint" style="font-weight:400">chaque chantier garde le sien</span></label><div class="vlNom" style="margin-top:4px"><input class="f" id="vlNom" maxlength="40" value="${esc(vl.nom)}"><button type="button" class="btn primary" data-vlact="ren">Renommer</button></div>`:''}
    ${sqlHint()}<div class="hint">Touche un chantier pour y aller. Chacun reste séparé : sa fiche, son client, ses soudures, son stock, ses pointages.</div>
    <div class="vlChips">${vl.ids.map(chip).join('')}</div>
    <div class="vlMix"><div class="t">Mélanger entre les chantiers de la ville${can?'':' <span class="dim" style="font-weight:400">(réglé par le chef / le bureau)</span>'}</div>
      ${box('plan','🗺','Plan','les réseaux des autres chantiers en gris (toucher = y aller)')}${vl.mix.plan&&sid===A.state.siteId&&!geo?'<div class="hint" style="margin:0 0 4px 28px">Ce chantier n\'est pas calé sur la carte : les autres ne peuvent pas s\'y dessiner (👁 → Caler sur la carte).</div>':''}
      ${box('conv','💬','Conversation','un fil « 📍 Toute la ville » avec les messages de chaque chantier (chacun reste dans le sien)')}
      ${box('docs','🗂','Dossier','voir les documents des autres chantiers (en lecture)')}
      <div class="hint" style="margin:4px 0 0">Le reste ne se mélange jamais : fiche, client, soudures, stock, pointages, planning, affaire.</div></div>
    ${vl.mix.plan&&geo?`<button type="button" class="btn block" data-vlact="fit" style="min-height:46px">🗺 Voir toute la ville sur le plan</button>`:''}
    ${can?`<div class="vlAct"><button type="button" class="btn primary" data-vlact="new">＋ Nouveau chantier dans ${esc(vl.nom)}</button><button type="button" class="btn" data-vlact="link">🔗 Ajouter un chantier existant…</button>
      <button type="button" class="btn" data-vlact="leave" style="color:#9b3d16">↩ Sortir « ${esc(nm)} » ${esc(deVille(vl.nom))}</button></div>`:''}
    <div class="actions"><button type="button" class="btn block" data-close>Fermer</button></div></div>`);
  bindModal(sid,vl);}
function bindModal(sid,vl){const box=document.querySelector('.vlM');if(!box)return;
  box.querySelectorAll('[data-vlgo]').forEach(b=>b.onclick=()=>{const id=b.dataset.vlgo;A.closeModal();if(A.state.screen==='site')goSite(id);else Promise.resolve(A.openSite(id)).catch(e=>console.warn(e));});
  box.querySelectorAll('[data-vlmix]').forEach(c=>c.onchange=()=>{if(!vl)return;const k=c.dataset.vlmix;if(!villeSetMix(vl.gid,{[k]:c.checked})){c.checked=!c.checked;return;}
    A.toast((c.checked?'Mélangé':'Séparé')+' : '+({plan:'plan',conv:'conversation',docs:'dossier'}[k]||k)+' — pour tous les chantiers '+deVille(vl.nom));});
  box.querySelectorAll('[data-vlact]').forEach(b=>b.onclick=()=>{const a=b.dataset.vlact;
    if(a==='new'){A.closeModal();villeNew(sid);return;}
    if(a==='link'){A.closeModal();villeLinkModal(sid);return;}
    if(a==='fit'){A.closeModal();if(A.state.tab!=='plan'){A.state.tab='plan';try{A.renderAll();}catch(e){}}setTimeout(()=>{if(!villeFit())A.toast('Rien à cadrer : les autres chantiers ne sont pas calés sur la carte');},40);return;}
    if(a==='ren'&&vl){const i=document.getElementById('vlNom');const v=i?i.value.trim():'';if(!v){A.toast('Il faut un nom');return;}if(villeRename(vl.gid,v)){A.toast('Groupe renommé : '+v);villeModal(sid);}return;}
    if(a==='leave'&&vl){if(!confirm('Sortir « '+siteName(sid)+' » '+deVille(vl.nom)+' ? Il redevient un chantier seul (rien n\'est effacé).'))return;if(villeLeave(sid)){A.closeModal();A.toast('« '+siteName(sid)+' » n\'est plus regroupé avec '+vl.nom);villeHead();}return;}});}
/** « ＋ Nouveau chantier dans cette ville » : le formulaire habituel, avec SEULEMENT la ville et le code postal repris (pas le client, pas le chef, pas l'adresse) */
export function villeNew(sid){if(!A)return;if(!(A.ncCanCreate&&A.ncCanCreate())){A.toast('Créer un chantier : réservé au chef / au bureau');return;}if(!canVille()){A.toast('Réservé au chef / au bureau');return;}
  const vl=villeOf(sid);const f=ficheOf(sid);A.ncOpenForm({ville:{with:sid,ville:f.ville||(vl?vl.nom:''),cp:f.cp||(vl?vl.cp:''),nom:vl?vl.nom:(f.ville||''),from:siteName(sid)}});}
/** « 🔗 Regrouper avec… » : les chantiers de la même ville d'abord */
export function villeLinkModal(sid){if(!A||!canVille()){if(A)A.toast('Réservé au chef / au bureau');return;}
  const f=ficheOf(sid);const nv=villeNorm(f.ville);const gid=villeGid(sid);const mine=gid?villeMembers(gid):[];
  let L=[];try{L=A.homeMetas().filter(m=>m&&m.id!==sid&&!m.demo&&!mine.includes(m.id)&&!!(A.isSandboxSite&&A.isSandboxSite(m.id))===!!(A.isSandboxSite&&A.isSandboxSite(sid)));}catch(e){console.warn(e);}
  const info=L.map(m=>{const ff=ficheOf(m.id);const same=!!nv&&villeNorm(ff.ville)===nv;const cp=!!f.cp&&ff.cp===f.cp;const og=villeOf(m.id);return {m,ff,same,cp,og};})
    .sort((a,b)=>(b.same-a.same)||(b.cp-a.cp)||siteName(a.m.id).localeCompare(siteName(b.m.id),'fr',{numeric:true}));
  const rowH=x=>`<button type="button" class="vlRow${x.same?' same':''}" data-vllink="${esc(x.m.id)}"><b>${esc(siteName(x.m.id))}</b><small>${[x.ff.ville?'🏙 '+x.ff.ville+(x.ff.cp?' ('+x.ff.cp+')':''):'',x.ff.client,x.og?'📍 déjà dans '+x.og.nom+' ('+x.og.ids.length+')':''].filter(Boolean).map(esc).join(' · ')||'&nbsp;'}</small></button>`;
  const same=info.filter(x=>x.same||x.cp),rest=info.filter(x=>!(x.same||x.cp));
  A.openModal(`<div class="vlM"><h3>🔗 Regrouper « ${esc(siteName(sid))} » avec…</h3><div class="hint">Les deux s'afficheront ensemble sous le nom de la ville. Chacun reste séparé (fiche, client, soudures…).</div>
    ${info.length>8?'<input class="f" id="vlQ" type="search" placeholder="🔍 Chercher un chantier" autocomplete="off" style="margin-top:8px;min-height:44px">':''}
    <div class="vlRows">${same.length?`<div class="vlSep">Même ville</div>${same.map(rowH).join('')}`:''}${rest.length?`<div class="vlSep">${same.length?'Autres chantiers':'Chantiers'}</div>${rest.map(rowH).join('')}`:''}${info.length?'':'<div class="hint">Aucun autre chantier.</div>'}</div>
    <div class="actions"><button type="button" class="btn block" data-close>Annuler</button></div></div>`);
  const q=document.getElementById('vlQ');if(q)q.addEventListener('input',()=>{const t=villeNorm(q.value);document.querySelectorAll('.vlRows .vlRow').forEach(b=>{b.style.display=!t||villeNorm(b.textContent).includes(t)?'':'none';});});
  document.querySelectorAll('.vlRows [data-vllink]').forEach(b=>b.onclick=()=>{const id=b.dataset.vllink;const og=villeOf(id);const cur=villeOf(sid);
    const msg=cur&&og&&cur.gid!==og.gid?'Fusionner '+cur.nom+' et '+og.nom+' ? Tous leurs chantiers s\'afficheront ensemble sous « '+cur.nom+' ».':'Regrouper « '+siteName(sid)+' » et « '+siteName(id)+' » ?';
    if(!confirm(msg+' Chacun reste séparé.'))return;const g=villeLink(sid,id);A.closeModal();if(g){const v=villeOf(sid);A.toast('📍 '+(v?v.nom+' : '+v.ids.length+' chantiers':'Regroupés')+' — chacun reste séparé');villeHead();}});}
/* ---------- accueil : une carte par ville (ses chantiers dedans), étiquettes, carte des chantiers ---------- */
/** liste des chantiers (déjà triée) → HTML : les chantiers d'un même groupe (au moins deux dans la liste) dans UNE carte « ville », à la place du premier */
export function villeCardsHTML(list,cardFn){if(!A)return (list||[]).map(cardFn).join('');ensureLoad();const by={};
  (list||[]).forEach(m=>{const g=villeGid(m.id);if(g)(by[g]=by[g]||[]).push(m);});const done=new Set();let h='';
  (list||[]).forEach(m=>{const g=villeGid(m.id);const L=g&&by[g];if(L&&L.length>=2){if(done.has(g))return;done.add(g);h+=cityHTML(g,L,cardFn);return;}h+=cardFn(m);});return h;}
function cityHTML(gid,L,cardFn){const g=row('g|'+gid)||{};const f0=ficheOf(L[0].id);const nom=g.nom||f0.ville||'Ville';const cp=g.cp||f0.cp||'';let done=0,tot=0;
  L.forEach(m=>{try{const s=A.statOf(m.id);if(s){done+=s.done;tot+=s.total;}}catch(e){}});const pct=tot?Math.round(100*done/tot):null;const col=pct===null?'#898781':pct>=100?'#0ca30c':pct>=60?'#2a78d6':'#eb6834';
  const nAll=villeMembers(gid).length;const canNew=canVille()&&A.ncCanCreate&&A.ncCanCreate();
  return `<div class="vlCard" data-vlg="${esc(gid)}"><div class="vlHead"><span aria-hidden="true">📍</span><b>${esc(nom)}</b>${cp?`<span class="cp">${esc(cp)}</span>`:''}<span class="n">${L.length} chantier${L.length>1?'s':''}${nAll>L.length?' sur '+nAll:''}</span>${canVille()?`<button type="button" class="vlGear" data-vlopen="${esc(L[0].id)}" title="Renommer le groupe, ajouter ou sortir un chantier, ce qu'on mélange">⚙</button>`:''}</div>
    ${pct!==null?`<div class="vlSub">${pct} % soudé au total · ${done}/${tot} soudures</div><div class="vlBar"><i style="width:${pct}%;background:${col}"></i></div>`:''}
    <div class="vlHint">Même ville, chantiers séparés : choisis le bon.</div>${L.map(cardFn).join('')}
    ${canNew?`<button type="button" class="vlNew" data-vlnew="${esc(L[0].id)}">＋ Nouveau chantier dans ${esc(nom)}</button>`:''}</div>`;}
/** petite étiquette « 📍 Rennes » (récap « Mes chantiers », sélecteur) */
export function villeTagHTML(id){const v=villeOf(id);return v?`<span class="vlTag" title="${esc(v.ids.length+' chantiers à '+v.nom)}">📍 ${esc(v.nom)}</span>`:'';}
/** carte des chantiers : la fiche d'une épingle dit la ville et les autres chantiers (toucher = ouvrir) */
export function villeMapLine(id){const v=villeOf(id);if(!v)return '';return `<br><span class="mt">📍 ${esc(v.nom)} · aussi ${v.others.slice(0,3).map(o=>`<button type="button" class="lnk" data-open="${esc(o)}" style="color:#1c3d6b;font-weight:700;padding:0;border:0;background:none;font:inherit;cursor:pointer;text-decoration:underline">${esc(siteName(o).slice(0,28))}</button>`).join(', ')}${v.others.length>3?' …':''}</span>`;}
/** recherche de l'accueil : le nom de la ville trouve ses chantiers */
export function villeMatch(id,q){if(!q)return false;const v=villeOf(id);return !!v&&villeNorm(v.nom).includes(villeNorm(q));}
/** sélecteur « Changer de chantier » : les chantiers de la ville du chantier ouvert d'abord */
export function villePickerGroup(cur){const v=cur?villeOf(cur):null;return v?{nom:v.nom,ids:v.ids}:null;}
/** fiche du Bureau : « 📍 Rennes · 3 chantiers » à la place de la ville seule */
export function villeFicheHTML(net){if(!net||!net.id)return '';const v=villeOf(net.id);if(!v)return '';return `<span class="nc-kv">📍 ${esc(v.nom)}${v.cp?' ('+esc(v.cp)+')':''} · <button type="button" class="lnk" data-vlopen="${esc(net.id)}" style="font-weight:700;color:#1c3d6b">${v.ids.length} chantiers dans la ville</button></span>`;}
/** menu ☰ du plan : « 📍 Ville… » (regroupé : pour tous ; sinon : encadrement / bureau) */
export function villeToolHTML(){if(!A)return '';const net=A.net();if(!net||net.id==='__vide')return '';const v=villeOf(net.id);if(!v&&!canVille())return '';
  return `<button class="btn sm" data-vlopen="1">📍 ${v?esc(v.nom)+' · '+v.ids.length+' chantiers':'Ville : regrouper / nouveau chantier'}</button>`;}
/** affichage 👁 : la case « autres chantiers de la ville » n'apparaît que sur un chantier regroupé, plan mélangé */
export function villeShowable(){if(!A)return false;const net=A.net();const v=net?villeOf(net.id):null;return !!(v&&v.mix.plan);}
/* ---------- mélanger : conversation et dossier des autres chantiers (lus au serveur, en lecture seule) ---------- */
const FOR={};const BUSY={};
function partOf(sid,key){const f=FOR[sid];if(f&&f[key]!==undefined)return f[key];const s=A.SITES[sid];return s&&s[key]!==undefined?s[key]:null;}
async function foreignLoad(ids,key,onChange){if(!A||!A.state.cloudUser||!A.sync||!A.sync.listSiteParts)return;const t=Date.now();
  const want=ids.filter(id=>!(A.isSandboxSite&&A.isSandboxSite(id))&&!(FOR[id]&&FOR[id]['t_'+key]&&t-FOR[id]['t_'+key]<30000));if(!want.length)return;
  const bk=key+'|'+want.join(',');if(BUSY[bk])return;BUSY[bk]=1;
  try{const rows=await A.sync.listSiteParts(want,[key]);if(!Array.isArray(rows))return;let ch=false;
    rows.forEach(r=>{if(!r||!r.id)return;const f=FOR[r.id]=FOR[r.id]||{};const v=r[key]===undefined?null:r[key];if(JSON.stringify(f[key]===undefined?null:f[key])!==JSON.stringify(v)){f[key]=v;ch=true;}});
    want.forEach(id=>{(FOR[id]=FOR[id]||{})['t_'+key]=Date.now();});if(ch&&onChange)onChange();}
  catch(e){console.warn('ville',e);}finally{delete BUSY[bk];}}
/** fil « 📍 Toute la ville » : les messages du fil Général des AUTRES chantiers (chacun marqué de son chantier ; lecture seule ici) */
export function villeConvForeign(vl,onChange){if(!vl)return [];const out=[];
  vl.others.forEach(sid=>{const c=partOf(sid,'conv');const L=c&&Array.isArray(c.msgs)?c.msgs:[];const nm=siteName(sid);
    L.forEach(m=>{if(!m||m.deleted||m.kind==='chan'||m.kind==='undo'||m.kind==='credit'||m.ch)return;out.push(Object.assign({},m,{_vl:{sid,nm}}));});});
  foreignLoad(vl.others,'conv',onChange);return out;}
/** dossier : les documents des autres chantiers (par chantier) */
export function villeDocsForeign(vl,onChange){if(!vl)return [];const out=vl.others.map(sid=>{const a=partOf(sid,'admin');const docs=(a&&Array.isArray(a.docs)?a.docs:[]).filter(d=>d&&!d.deleted);return {sid,nm:siteName(sid),docs};});
  foreignLoad(vl.others,'admin',onChange);return out;}
/* ---------- tests (window.TRACE.villes) ---------- */
export function villesTestApi(){return {of:id=>villeOf(id),gid:id=>villeGid(id),members:g=>villeMembers(g),link:(a,b)=>villeLink(a,b),leave:id=>villeLeave(id),mix:(g,p)=>villeSetMix(g,p),rename:(g,n)=>villeRename(g,n),
  fp:id=>fpFor(id),fpCompute:id=>fpCompute(A.SITES[id]),rows:()=>regAll(K),modal:id=>villeModal(id),fit:()=>villeFit(),can:()=>canVille(),norm:s=>villeNorm(s)};}
export const villeRegLoaded=()=>regLoaded(K);
