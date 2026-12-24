// matos.js — 23/12/2026 : FOURNITURES ET STOCK, UN SEUL ONGLET.
// Ethan (Word du 23/12, V3e) : « stockage et fourniture il faut fusionner, mais aussi le rendre beaucoup plus clair, un peu comme DH : mieux diviser les différentes fonctionnalités,
// plus claires, et plus d'accompagnement ». Quatre parties, une seule à l'écran, dans l'ordre du chantier :
//   🧾 COMMANDER (ce qu'il faut / ce qui est commandé) → 🚚 RECEVOIR (camions prévus et arrivés) → 📦 STOCKER (zones, ce qui reste) → 🔍 VÉRIFIER (ai-je de quoi poser ?)
// et, au-dessus, UNE ligne « à faire » avec son bouton. Les données ne bougent pas : NET.stock (physique) et NET.fourniture (commande), comme avant.
// Le contenu de chaque partie : fourniture.js (fzPart) et app.js (stockPart). Les anciens onglets « stock » et « fourniture » mènent ici (app.js tabAlias).
import {ptTete,ptNav,ptPourquoi,ptSuite} from './parties.js';
let A=null;export function initMatos(api){A=api;}
const esc=s=>A.esc(s);
export const MAT=[['cmd','🧾','Commander'],['liv','🚚','Recevoir'],['stock','📦','Stocker'],['verif','🔍','Vérifier']];
const WHY={cmd:['Ce qu\'il faut, ce qui est commandé.','Tracé compte les pièces du réseau et les compare à la commande du fournisseur.'],
  liv:['Les camions.','Prévois-les, puis pointe chacun à son arrivée : ses pièces entrent au stock.'],
  stock:['Ce qui est sur le chantier, et où.','Chaque soudeur dit dans quelle zone il prend sa pièce : le reste se compte tout seul.'],
  verif:['Avant de lancer une équipe.','As-tu de quoi poser ce qui reste, sur tout le réseau ou sur une partie ?']};
/** les parties ouvertes à la personne (droits « Fournitures : commandes » et « Fournitures : livraisons et stock ») */
export function matParts(){const s=A.peutStock(),f=A.peutFourn();return MAT.filter(([k])=>k==='cmd'?f:k==='stock'?s:(s||f)).map(p=>p[0]);}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const attendus=s=>s?(s.livs||[]).filter(v=>v.status==='prevu').sort((a,b)=>String(a.date||'9').localeCompare(String(b.date||'9'))):[];
export function matPart(){const P=matParts();let p=A.state.matPart;if(!P.includes(p)){p=P.includes('liv')&&attendus(A.stockOf()).some(v=>v.date&&v.date<=today())?'liv':P[0]||'liv';}return p;}
export function matGo(p,o){A.state.matPart=p;matRender();const v=document.getElementById('view-fourniture');if(v&&!(o&&o.reste))v.scrollTop=0;}
const q=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:1});
/* la chose la plus urgente, une seule : camion du jour ou en retard → pièces sans zone → pas de commande → variations → complément → il manque → rien */
function suite(R,s,B,part){const P=matParts();const ed=A.peutEcrire();const att=attendus(s);const auj=att.filter(v=>v.date&&v.date<=today());
  if(ed&&P.includes('liv')&&A.peutStock()&&auj.length){const v=auj[0];const ret=v.date<today();return {cls:ret?'ko':'',t:`🚚 <b>${esc(v.label)}</b> ${ret?'était prévu le '+v.date.slice(8,10)+'/'+v.date.slice(5,7)+' : arrivé ou décalé ?':'est prévu aujourd\'hui.'}`,b:'📦 Il est arrivé',a:`data-stkunload="${esc(v.id)}"`};}
  const nz=s?s.lots.filter(l=>!l.zone&&!l.pend&&l.qty>0):[];if(ed&&A.peutStock()&&nz.length)return {t:`📍 <b>${q(nz.reduce((t,l)=>t+l.qty,0))} pièce(s) déchargée(s) sans zone</b> : dis où elles sont posées.`,b:'Poser leur zone',a:'id="stk-nozone"'};
  const T=R?R.tot:null;if(P.includes('cmd')&&T&&ed){if(!T.hasCmd)return part==='cmd'?null:{t:'🧾 La commande du fournisseur n\'est pas encore dans Tracé : sans elle, pas de comparaison.',b:'Importer la commande',a:'data-fa="cmd" data-v=""'};
    const nv=(T.nAQual||0)+(T.nAQualM||0);if(nv)return part==='cmd'?null:{t:`⚖ <b>${nv} pièce${nv>1?'s ont':' a'} changé</b> depuis la commande.`,b:'Voir et traiter',a:'data-ptgo="cmd"'};
    if(T.compl)return part==='cmd'?null:{t:`📦 <b>Commande complémentaire à passer</b> : ${q(T.compl)} pièce${T.compl>1?'s':''}.`,b:'La préparer',a:'data-ptgo="cmd"'};}
  if(P.includes('verif')&&part!=='verif'&&B&&B.livre&&B.manque.length)return {t:`Pour finir le réseau, <b>il manque ${B.manque.length} référence${B.manque.length>1?'s':''}</b> sur le chantier${B.manque.some(r=>r.at)?' (camions attendus compris)':''}.`,b:'Lesquelles ?',a:'data-ptgo="verif"'};
  return null;}
/** l'onglet entier : titre, gros boutons, à faire, puis la partie choisie */
export function matRender(){const h=document.getElementById('matTete');if(!h||!A)return;const N=A.net();const vide=['stock','fourniture','stockBas'];const cl=k=>{const e=document.getElementById(k);if(e)e.innerHTML='';};
  if(!N||N.id==='__vide'){h.innerHTML=ptTete('Fournitures et stock')+'<div class="card muted">Aucun chantier.</div>';vide.forEach(cl);return;}
  const P=matParts(),part=matPart();A.state.matPart=part;const s=A.stockOf();let R=null;try{R=A.fournCompute();}catch(e){console.warn('fourniture',e);}
  let B=null;try{B=A.balance('');}catch(e){console.warn('stock',e);}const T=R?R.tot:{};const att=attendus(s);const reste=B?B.pieces:0;
  const etat={cmd:!T.hasCmd?'à importer':(T.nAQual||0)+(T.nAQualM||0)?((T.nAQual||0)+(T.nAQualM||0))+' à traiter':T.compl?'complément à passer':'✓ couverte',liv:att.length?att.length+' attendu'+(att.length>1?'s':''):s&&s.livs.length?s.livs.length+' reçu'+(s.livs.length>1?'s':''):'aucun camion',
    stock:reste?q(reste)+' pièce'+(reste>1?'s':''):'vide',verif:!B||!B.livre?'avant de poser':B.manque.length?B.manque.length+' réf. manque'+(B.manque.length>1?'nt':''):'✓ de quoi finir'};
  const al={cmd:!!T.hasCmd&&!!((T.nAQual||0)+(T.nAQualM||0)||T.compl),liv:att.some(v=>v.date&&v.date<=today()),verif:!!(B&&B.livre&&B.manque.length)};
  const reg=P.includes('cmd')||P.includes('liv')&&A.peutFourn()?`<button type="button" class="btn sm" data-matreg="${A.state.matReg?0:1}" title="Délai de livraison, taille des camions, comment les pièces sont comptées">⚙ Réglages</button>`:'';
  h.innerHTML=ptTete('Fournitures et stock',reg)+(P.length>1?ptNav('matNav',MAT.filter(p=>P.includes(p[0])),part,etat,al):'')+(A.state.matReg?A.reglages():'')+ptSuite(suite(R,s,B,part))+ptPourquoi(WHY[part]);
  A.stockPart(part,B);A.fzPart(part,R);
  const bar=h.querySelector('#matNav');if(bar)bar.onclick=e=>{const b=e.target.closest('[data-ptgo]');if(b)matGo(b.dataset.ptgo);};
  const sx=h.querySelector('.ptSuite [data-ptgo]');if(sx)sx.onclick=()=>matGo(sx.dataset.ptgo);
  const rg=h.querySelector('[data-matreg]');if(rg)rg.onclick=()=>{A.state.matReg=rg.dataset.matreg==='1';matRender();};
  A.lier(h);if(A.apres)A.apres();}
