// commandes.js — BONS DE COMMANDE & DÉBOURS (nuit du 09 au 10/10/2026 — « Exploitation : soit faire des bons de commande, débours », vision d'Ethan du 09/10).
// Bon de commande (registre kind « commande », id = BC-AAMM-nn) : chantier, affaire, fournisseur, objet, lignes (désignation, quantité, unité, PU), total HT, livraison
// prévue, état brouillon → envoyée → reçue → facturée ; bon imprimable (charte SCR). Encadrement / bureau.
// Débours = note de frais (kind « debours », id = <clé personne>|<horodatage>) : date, chantier, nature, montant TTC, payé par, moyen, justificatif (lien), état
// saisi → validé / refusé → remboursé. Chacun saisit les siens (Mon espace → Mes débours) ; conducteur / bureau valident (Exploitation).
import {regAll,regGet,regSet,regLoad,regLoaded,regTous} from './reg.js';
import {initBdc,bdcListe,bdcFiche,bdcAct,bdcInput,bdcCss,bdcEtat,bdcTest,bdcPourMoi} from './bdc_ui.js'; /* 23/12 : les écrans du bon de commande */
export {bdcPourMoi};
import {CHAPITRES} from './affaires.js'; // 12/10 (Ethan) : type de dépense du bon = chapitre du tableau de chiffrage
import {dbCmdBind,dbGoAffaire} from './debours.js'; // 19/10 (lot DB) : l'onglet Débours d'une affaire lit les bons et notes de frais d'ici (liaison en bas du fichier), « ‹ Affaire » depuis un bon rattaché
let DEP0=null;export const DEPENSES_OF=()=>DEP0||(DEP0=[['soudure','Soudure · manchonnage (fournitures, consommables)'],['location','Location d\'engin (pelle, nacelle…) — début / fin'],['soustraitance','Sous-traitance']].concat(CHAPITRES.map(([k,l])=>['ch:'+k,l])).concat([['autre','Autre']])); /* 19/10 (assemblage DB) : calculée à la demande — CHAPITRES vient d'affaires.js, qui importe maintenant debours.js → commandes.js (cycle) : plus de lecture au chargement du module */
let A=null;
export function initCommandes(api){A=api;initBdc(api);}
/* 23/12 : un bon du BAC À SABLE (fait par un personnage de démo, sur le chantier de démo, ou depuis une demande de démo : c.demo) reste sur l'appareil, comme les demandes de
   matériel — avant, il partait au serveur et tout le monde le voyait. S'il devient un vrai bon (vraie personne, vrai chantier), il part en entier. */
export const bcLocal=c=>!!c&&(!!c.demo||String(c.byId||'').startsWith('l:')||String(c.site||'').startsWith('demo_'));
/* 23/12 : un bon a un identifiant à lui (« bc~… ») ; son NUMÉRO n'est plus sa clé. Avant : un bon neuf reprenait le numéro d'un bon supprimé, s'enregistrait sur la même ligne et
   naissait « supprimé » — visible sur sa fiche, absent de la liste au retour (Ethan : « après retour en arrière il n'existe plus »). `ref` = identifiant, ou numéro (liens d'avant). */
const bcMort=c=>!!c&&!!c.deleted&&!(c.deletedAt&&c.at&&String(c.at)>String(c.deletedAt)&&!c.vide);
const bcVif=c=>c&&c.deleted&&!bcMort(c)?Object.assign({},c,{deleted:false,deletedAt:undefined}):c;
export function bcGet(ref){if(!ref)return null;const d=regGet('commande',ref);if(d&&d.num&&!bcMort(d))return bcVif(d);const n=regTous('commande').filter(c=>c.num===ref&&!bcMort(c))[0];return n?bcVif(n):(d&&d.num?d:null);}
export function bcSet(ref,patch){const c=bcGet(ref);const id=c?c.id:ref;const vif=regGet('commande',id);const x=Object.assign({},c||{},patch);delete x.id;const loc=bcLocal(x)&&(!c||bcLocal(c));if(vif&&vif.deleted&&!bcMort(vif)&&patch.deleted===undefined)patch=Object.assign({deleted:null,deletedAt:null},patch);return regSet('commande',id,c&&bcLocal(c)&&!loc?x:patch,{local:loc});}
/** nouveau bon (brouillon) : renvoie son identifiant ; `me` = la personne, pour ses initiales */
export function bcNew(patch,me){const id='bc~'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);const by=A&&A.userName?A.userName():'';
  const p=Object.assign({num:cmdNextNum(null,me||by),etat:'brouillon',by,at:new Date().toISOString(),lignes:[{designation:'',qte:1,unite:'ens.',pu:''}]},patch);bcSet(id,p);return id;}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nb=(x,d)=>(+x||0).toLocaleString('fr-FR',{minimumFractionDigits:d===undefined?2:d,maximumFractionDigits:d===undefined?2:d});
const nq=x=>(+x||0).toLocaleString('fr-FR',{maximumFractionDigits:3}); /* 23/12 : une quantité garde ses décimales (2,5 j était imprimé « 3 ») */
const eur=x=>nb(x)+' €';
const dFR=x=>x?new Date(x).toLocaleDateString('fr-FR'):'';
export const BC_ETATS=[['brouillon','Brouillon','#ececea'],['a_valider','À valider','#fff1c9'],['validee','Validé','#e3f2ea'],['envoyee','Envoyé','#fff4d6'],['partielle','Reçu en partie','#fdf2dd'],['recue','Reçu','#e6f5ec'],['facturee','Facturé','#efeafb'],['refusee','Refusé','#fdeae7'],['annulee','Annulé','#fdeae7']]; /* 10/12 : + à valider, validé, refusé (circuit des plafonds) */
export const NATURES=[['carburant','Carburant'],['peage','Péage / parking'],['hebergement','Hébergement'],['repas','Repas'],['fourniture','Fourniture / consommable'],['outillage','Outillage / location'],['transport','Transport / train'],['autre','Autre']];
export const DB_ETATS=[['saisi','Saisi','#fff4d6'],['valide','Validé','#e6f5ec'],['refuse','Refusé','#fdeae7'],['rembourse','Remboursé','#efeafb']];
export const cmdLoad=()=>regLoad(['commande','debours']);
export const cmdAll=()=>regTous('commande').filter(c=>c&&c.num&&!bcMort(c)).map(bcVif).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
export const dbAll=()=>regAll('debours').filter(d=>d&&d.date).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.at||'').localeCompare(String(a.at||'')));
export const dbDe=key=>dbAll().filter(d=>d.key===key);
/* 23/12 (Ethan : « le numéro doit être construit comme ça : InitialesJJMMAA-00, 00 étant le numéro du BDC fait dans la journée ») — comme leur formulaire : ELB030926-01.
   Les initiales : prénom puis nom (Jeanne LE GOFF → JLG). Un brouillon supprimé rend son rang ; un bon validé ou parti le garde. */
export function bcInitiales(p){const s=typeof p==='string'?p:p?((p.prenom||'')+' '+(p.nom||'')).trim()||p.name||'':'';const L=String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^A-Za-z]+/).filter(Boolean).map(w=>w[0].toUpperCase());return L.join('').slice(0,4)||'SCR';}
export function cmdNextNum(d,p){const now=d||new Date();const z=n=>String(n).padStart(2,'0');const pre=bcInitiales(p||(A&&A.userName?A.userName():''))+z(now.getDate())+z(now.getMonth()+1)+String(now.getFullYear()).slice(2)+'-';
  const r=regTous('commande').filter(c=>c.num&&(!bcMort(c)||!['brouillon','refusee',undefined].includes(c.etat))).map(c=>String(c.num)).filter(n=>n.startsWith(pre)).map(n=>parseInt(n.slice(pre.length),10)).filter(n=>isFinite(n));return pre+z((r.length?Math.max(...r):0)+1);}
/** le numéro de ce brouillon est-il encore à lui seul (deux personnes aux mêmes initiales, deux appareils) ? neuf=true : le prochain libre, même personne, même jour */
export function bcNumLibre(c,neuf){if(neuf)return cmdNextNum(null,c.by);return !cmdAll().some(x=>x.id!==c.id&&x.num===c.num);}
/** ce qu'il manque pour valider */
export function bcManque(c){const M=[];if(!c.site&&!c.horsCh)M.push('le chantier');if(!String(c.fournisseur||'').trim())M.push('le fournisseur');if(!String(c.objet||'').trim())M.push('l\'intitulé');if(!(cmdTotal(c)>0))M.push('le montant');return M;}
export const cmdTotal=c=>(c.lignes||[]).reduce((s,l)=>s+(+l.qte||0)*(+l.pu||0),0);
/* ── 10/12 (Ethan, Word du 09/12 soir, L25 : « chef de chantier, conducteur, responsable d'exploitation, responsable des opérations, directeur technique, gérant peuvent
   faire des BDC, ceux du magasin aussi ; mais plafond selon le poste de montant de BDC avec demande de validation du N+1 identifié ; et prévoir pour le responsable
   des opérations une vue spéciale pour voir tous les BDC, tous les secteurs ») — LE CIRCUIT DES BONS DE COMMANDE :
   · droit « achats.bdc » (Accès par fonction → Tracé Affaire ; d'office les postes cités + le référent magasin) ;
   · plafond HT par poste : réglage partagé « bdc_plafonds » (app_settings, écrit par l'administrateur dans Affaire → Réglages ; null = sans plafond) ;
   · au-delà de son plafond : « Demander la validation » → le N+1 réglé dans Organisation, sinon la règle du poste (chef / magasin → conducteur du chantier →
     responsable d'exploitation du secteur → responsable de secteur → responsable des opérations → directeur technique → gérant) : le premier dont le plafond couvre
     le montant. Il valide (ou refuse, avec un motif) ; un bon validé dont le montant augmente repart en validation ;
   · qui voit quoi : chacun ses bons, ceux de ses chantiers (conducteur, chef) et ceux qu'il doit valider ; les responsables d'exploitation et de secteur, leur secteur ;
     droit « achats.bdcTous » (d'office : responsable des opérations) et administrateur : tous les bons, toutes agences. */
export const BDC_PLAF_DEF={chef:1500,referent_magasin:1500,conducteur:5000,resp_exploitation:15000,resp_secteur:30000,resp_operations:null,dir_technique:null,dir_adjointe:null,gerant:null};
const BDC_RANG={chef:1,referent_magasin:1,conducteur:2,resp_exploitation:3,resp_secteur:4,resp_operations:5,dir_technique:6,dir_adjointe:6,gerant:7};
const BDC_CHAINE=['conducteur','resp_exploitation','resp_secteur','resp_operations','dir_technique','gerant'];
const PLAF_LS='trace:bdcPlafonds';let PLAF=null,PLAF_AT=0;try{const v=JSON.parse(localStorage.getItem(PLAF_LS)||'null');if(v&&typeof v==='object'&&v.p)PLAF=v;}catch(e){}
export async function bdcPlafLoad(force){if(!A||!A.sync||!A.sync.getSetting||!(A.state&&A.state.cloudUser))return false;if(!force&&Date.now()-PLAF_AT<5*60000)return false;PLAF_AT=Date.now();
  try{const v=await A.sync.getSetting('bdc_plafonds');if(v&&typeof v==='object'&&v.p&&typeof v.p==='object'){const ch=JSON.stringify(v)!==JSON.stringify(PLAF);PLAF=v;try{localStorage.setItem(PLAF_LS,JSON.stringify(v));}catch(e){}return ch;}}catch(e){console.warn('bons de commande : plafonds',e);}return false;}
export const bdcPlafonds=()=>Object.assign({},BDC_PLAF_DEF,(PLAF&&PLAF.p)||{});
export const bdcPlafInfo=()=>PLAF?{at:PLAF.at||null,par:PLAF.par||''}:null;
export async function bdcPlafSave(p,par){const v={v:1,at:new Date().toISOString(),par:par||'',p};if(A&&A.state&&A.state.cloudUser&&A.sync&&A.sync.setSetting){const err=await A.sync.setSetting('bdc_plafonds',v);if(err)return err;}PLAF=v;try{localStorage.setItem(PLAF_LS,JSON.stringify(v));}catch(e){}return null;}
export const bdcSetPlafLocal=v=>{PLAF=v&&v.p?v:null;}; /* tests */
/* plafond d'une personne : null = sans plafond ; 0 = tout bon passe en validation (poste absent de la table) */
export const bdcPlafondDe=p=>{if(!p)return 0;if(p.admin)return null;const P=bdcPlafonds();if(!Object.prototype.hasOwnProperty.call(P,p.poste))return 0;const v=P[p.poste];return v===''||v==null?null:+v;};
const couvre=(plaf,m)=>plaf===null||m<=(+plaf||0)+0.005;
const eur0=x=>Math.round(+x||0).toLocaleString('fr-FR')+' €';
/* la chaîne des valideurs au-dessus du demandeur : N+1 réglés (Organisation), puis la règle du poste */
export function bdcChaine(c,ctx){const P=(ctx.people||[]).filter(p=>p&&p.id&&p.active!==false&&!p.inactive);const byId=id=>P.find(p=>p.id===id);
  const dem=byId(c.byId)||(c.by?P.find(p=>(ctx.nomDe?ctx.nomDe(p):((p.prenom||'')+' '+(p.nom||'')).trim())===c.by):null)||null;
  const ch=(ctx.chantiers||[]).find(x=>x.id===c.site)||null;const sec=p=>(ctx.secteurDe?ctx.secteurDe(p):p.secteur)||'';const sect=(ch&&ch.secteur)||(dem?sec(dem):'')||'';
  const out=[];const vu=new Set(dem?[dem.id]:[]);const add=q=>{if(q&&!vu.has(q.id)){vu.add(q.id);out.push(q);}};
  const n2h=dem&&ctx.n2?ctx.n2(dem.id):'';let cur=dem;for(let i=0;i<6&&cur;i++){const n1=(i===1&&n2h)||(ctx.n1?ctx.n1(cur.id):'');const q=n1?byId(n1):null;if(!q||vu.has(q.id))break;add(q);cur=q;} /* 23/12 : + N+2 réglé */
  const r0=dem?(BDC_RANG[dem.poste]||0):0;
  BDC_CHAINE.forEach(poste=>{if((BDC_RANG[poste]||0)<=r0)return;if(poste==='conducteur'&&ch&&ch.conducteur&&byId(ch.conducteur)){add(byId(ch.conducteur));return;}
    let L=P.filter(p=>p.poste===poste);if(['conducteur','resp_exploitation','resp_secteur'].includes(poste)&&sect){const L2=L.filter(p=>sec(p)===sect);if(L2.length)L=L2;else{L=L.filter(p=>!sec(p));if(!L.length)return;}} /* 23/12 (Ethan : quelqu'un d'un autre secteur affiché au-dessus de lui) : jamais un responsable d'un autre secteur */
    L.forEach(add);});
  if(n2h&&byId(n2h)&&!(ctx.n1&&ctx.n1(dem.id))){const i=out.findIndex(p=>p.id===n2h);if(i>1||i<0){if(i>1)out.splice(i,1);out.splice(Math.min(1,out.length),0,byId(n2h));}} /* N+2 réglé, N+1 d'après le métier : il passe deuxième */
  return {dem,sect,chaine:out};}
/* le valideur : le premier de la chaîne dont le plafond couvre le montant */
export function bdcValideur(c,ctx){const tot=cmdTotal(c);const {chaine}=bdcChaine(c,ctx);return chaine.find(p=>p.poste!=='referent_magasin'&&couvre(bdcPlafondDe(p),tot))||null;}
export function bdcPeutValider(c,me,ctx){if(!me||!c||c.etat!=='a_valider'||c.deleted)return false;if(me.admin)return true;if(!ctx.canBdc)return false;const tot=cmdTotal(c);if(!couvre(bdcPlafondDe(me),tot))return false;
  if(c.val&&c.val.a===me.id)return true;if(ctx.bdcTous)return true;const {chaine}=bdcChaine(c,ctx);if(chaine.some(p=>p.id===me.id))return true;return (BDC_RANG[me.poste]||0)>=BDC_RANG.resp_operations;} /* la chaîne du demandeur (N+1, conducteur du chantier, responsables de SON secteur) ; au-dessus : responsable des opérations, direction */
export function bdcVisible(c,me,ctx){if(!c||!me)return false;if(me.admin||ctx.bdcTous)return true;if((c.byId&&c.byId===me.id)||(!c.byId&&c.by&&c.by===ctx.name))return true;if(c.val&&c.val.a===me.id)return true;
  const ch=(ctx.chantiers||[]).find(x=>x.id===c.site);if(ch&&(ch.conducteur===me.id||ch.chef===me.id))return true;
  if(['resp_exploitation','resp_secteur'].includes(me.poste)){const s=(ctx.secteurDe?ctx.secteurDe(me):me.secteur)||'';const cs=ch?ch.secteur:'';if(!s||!cs||s===cs)return true;}
  return bdcPeutValider(c,me,ctx);}
export const bdcAValider=(me,ctx)=>cmdAll().filter(c=>!c.deleted&&c.etat==='a_valider'&&bdcPeutValider(c,me,ctx));
/* faut-il une validation pour envoyer ce bon ? (montant au-dessus du plafond de qui l'envoie, et pas déjà validé à ce montant) */
export function bdcBesoinVal(c,me){const tot=cmdTotal(c);if(c.val&&c.val.ok&&tot<=(+c.val.montant||0)+0.005)return false;return !couvre(bdcPlafondDe(me),tot);}
try{if(typeof window!=='undefined')window.TRACE_BDC={chaine:bdcChaine,valideur:bdcValideur,peutValider:bdcPeutValider,visible:bdcVisible,besoinVal:bdcBesoinVal,plafondDe:bdcPlafondDe,plafonds:bdcPlafonds,setPlaf:bdcSetPlafLocal,total:cmdTotal,nouveau:(p,me)=>bcNew(p,me),get:r=>bcGet(r),set:(r,p)=>bcSet(r,p),num:(d,p)=>cmdNextNum(d,p),manque:c=>bcManque(c),ui:()=>bdcTest};}catch(e){} /* 10/12 (tests) : la règle du circuit, sur des personnes fictives */
/* 10/12 (lot F, Ethan, Word L7 : « état je comprends pas trop ; chantier et affaire c'est pareil ; il faut pouvoir mettre une durée de location ; un espace pour que
   la compta cherche vite par n° de bon ou autre pour les rapprochements ») */
const AFF_OK=['a_debuter','en_cours','termine'];
export const affairesDuSite=(site,affs)=>{const L=(affs||[]).filter(a=>a&&!a.deleted&&a.num&&(a.sites||[]).includes(site));const g=L.filter(a=>AFF_OK.includes(a.etat));return g.length?g:L;};
export const bonFacturesDe=c=>Object.keys(c||{}).filter(k=>k.startsWith('fac|')&&c[k]&&typeof c[k]==='object').map(k=>Object.assign({k:k.slice(4)},c[k])).sort((x,y)=>String(x.date).localeCompare(String(y.date)));
const normQ=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
export function bdcCherche(c,q,sname){if(!q)return true;const n=+String(q).replace(/[\s€]/g,'').replace(',','.');const tot=cmdTotal(c);
  if(isFinite(n)&&n>0&&/^[\d\s.,€]+$/.test(q)&&(Math.abs(tot-n)<0.5||(c.facture&&Math.abs((+c.facture.montant||0)-n)<0.5)||bonFacturesDe(c).some(f=>Math.abs(Math.abs(+f.ht||0)-n)<0.5)))return true;
  return normQ([c.num,c.fournisseur,c.objet,c.refFournisseur,c.contact,c.mail,c.affaire,c.by,sname(c.site),c.facture&&c.facture.num,bonFacturesDe(c).map(f=>f.piece).join(' '),(c.lignes||[]).map(l=>l.designation).join(' ')].join(' ')).includes(normQ(q));}
/* période : du, au, durée (jours, semaines, mois) — l'une se déduit des deux autres */
const dAdd=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const mAdd=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');const j=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const fin=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(j,fin));return d.toISOString().slice(0,10);};
export function bdcFinDe(debut,duree,unite){const n=+duree;if(!debut||!(n>0))return null;if(unite==='mois')return dAdd(mAdd(debut,n),-1);return dAdd(debut,Math.round(n*(unite==='sem'?7:1))-1);}
export const bdcJours=(debut,fin)=>debut&&fin?Math.round((new Date(fin+'T12:00:00Z')-new Date(debut+'T12:00:00Z'))/864e5)+1:null;
const tag=(k,T)=>{const e=T.find(x=>x[0]===k)||T[0];return `<span class="af-tag" style="background:${e[2]}">${e[1]}</span>`;};
const CS={tab:'cmd',cur:null,etat:'',site:'',q:''};bdcEtat(CS);
export const cmdState=()=>CS;
/* ── bons de commande : liste et fiche dans bdc_ui.js (23/12) ── */
export const cmdListHTML=ctx=>bdcListe(ctx);
export const cmdFicheHTML=ctx=>bdcFiche(ctx);
/* 23/12 (tour de contrôle avant la rentrée) : le bon part chez un FOURNISSEUR — quantités exactes, adresse de livraison et contact du chantier, n° à rappeler ; plus de
   mentions internes (type de dépense du chiffrage, « importé dans le Stock du chantier ») */
export function cmdPrintHTML(c,sites,X){const s=(sites||[]).find(x=>x.id===c.site)||{};const adr=c.adresse||(X&&X.adrDe&&c.site?X.adrDe(c.site):''),legal=String((((A&&A.ent&&A.ent())||{}).bdc||{}).legal||'').trim(),fac=String((((A&&A.ent&&A.ent())||{}).bdc||{}).factur||'').trim(),ct=X&&X.contactDe&&c.site?X.contactDe(c.site):null;return A.docHTML({title:'Bon de commande '+c.num,kicker:'Achats · bon de commande',sub:esc(c.fournisseur||''),meta:[['Chantier',esc(s.name||c.site||'—')],['Affaire',esc(c.affaire||'—')],['Date',dFR(c.at)],['Livraison prévue',c.livraison?dFR(c.livraison):'—']].concat(adr?[['Adresse de livraison',esc(adr)]]:[]).concat(ct?[['Contact sur place',esc(ct.nom)+(ct.tel?' · '+esc(ct.tel):'')]]:[]).concat(c.debut||c.fin?[['Période',(c.debut?'du '+dFR(c.debut):'')+(c.fin?' au '+dFR(c.fin):'')+(bdcJours(c.debut,c.fin)?' ('+bdcJours(c.debut,c.fin)+' jours)':'')]]:[]).concat([['Émis par',esc(c.by||'')]]),
  body:`<p><b>Objet :</b> ${esc(c.objet||'—')}${c.refFournisseur?' · <b>Votre devis :</b> '+esc(c.refFournisseur):''}${c.contact?' · <b>Contact :</b> '+esc(c.contact):''}</p><table class="em"><tr><th>Désignation</th><th>Quantité</th><th>Unité</th><th>PU HT</th><th>Total HT</th></tr>${(c.lignes||[]).map(l=>`<tr><td>${esc(l.designation||'')}</td><td>${nq(l.qte)}</td><td>${esc(l.unite||'')}</td><td>${nb(l.pu)}</td><td>${nb((+l.qte||0)*(+l.pu||0))}</td></tr>`).join('')}<tr><td colspan="4"><b>Total HT</b></td><td><b>${nb(cmdTotal(c))}</b></td></tr></table>${c.notes?`<div class="card soft">${esc(c.notes)}</div>`:''}<p>Livraison à l'adresse du chantier, bon de livraison obligatoire. <b>N° ${esc(c.num)} à rappeler sur le bon de livraison et sur la facture.</b>${fac?'<br>Facture à envoyer à : '+esc(fac):''}</p>${legal?`<p class="hint" style="font-size:10px;margin-top:18px;border-top:1px solid #ddd;padding-top:6px">${esc(legal)}</p>`:''}`,css:'table.em td:nth-child(n+2){text-align:right}',footLeft:'SCR · achats'});}
/* ── débours ── */
export function dbListHTML(ctx,mineOnly){const me=ctx.me;let L=mineOnly?dbDe(ctx.key):dbAll();if(!mineOnly&&CS.etat)L=L.filter(d=>d.etat===CS.etat);const sites=ctx.sites||[];const sname=id=>(sites.find(s=>s.id===id)||{}).name||'—';const nat=k=>(NATURES.find(n=>n[0]===k)||NATURES[NATURES.length-1])[1];
  const tot=L.reduce((s,d)=>s+(+d.montant||0),0);const aval=L.filter(d=>d.etat==='saisi');
  const row=d=>`<div class="eq-row"><span class="ic" style="width:32px;text-align:center;font-size:18px">${{carburant:'⛽',peage:'🛣',hebergement:'🛏',repas:'🍽',fourniture:'📦',outillage:'🔧',transport:'🚆'}[d.nature]||'🧾'}</span><span class="eq-grow"><span class="eq-t">${eur(d.montant)} · ${esc(nat(d.nature))} ${tag(d.etat,DB_ETATS)}</span><span class="eq-s">${fr(d.date)} · ${esc(sname(d.site))} · ${esc(d.name||'')}${d.moyen?' · '+esc(d.moyen):''}${d.commentaire?' · '+esc(d.commentaire):''}${d.justif?' · <a href="'+esc(d.justif)+'" target="_blank" rel="noopener">justificatif</a>':''}${d.validePar?' · '+esc(d.etat==='refuse'?'refusé':'validé')+' par '+esc(d.validePar):''}${['valide','rembourse'].includes(d.etat)?' · '+(d.classe==='chantier'?'<b>dépense du chantier</b>'+(d.natureAff?' ('+esc(dbNatAffNom(d.natureAff))+')':''):d.classe==='fg'?'hors chantier (frais généraux)':'<span style="color:#7a5200">à classer</span>'):''}</span>${(d.photos||[]).length?`<span class="fl-phs db-phs">${d.photos.map(p=>p&&p.pdf?`<a href="${esc(p.u)}" target="_blank" rel="noopener" class="db-pdf">📄 ${esc(p.name||'PDF')}</a>`:`<a href="${esc(typeof p==='string'?p:p.u)}" target="_blank" rel="noopener"><img src="${esc(typeof p==='string'?p:p.u)}" alt="ticket"></a>`).join('')}</span>`:(d.etat==='saisi'&&!d.justif?'<span class="eq-s" style="color:#7a5200">sans ticket</span>':'')}</span>${ctx.canValidate&&d.etat==='saisi'?`<span class="eq-acts" style="margin:0"><button class="btn sm primary" data-act="cmd" data-v="dbok|${esc(d.id)}">✓</button><button class="btn sm" data-act="cmd" data-v="dbno|${esc(d.id)}" style="color:#9b2c22">✕</button></span>`:ctx.canValidate&&d.etat==='valide'?`<span class="eq-acts" style="margin:0"><button class="btn sm" data-act="cmd" data-v="dbclasse|${esc(d.id)}">Classer</button><button class="btn sm" data-act="cmd" data-v="dbremb|${esc(d.id)}">remboursé</button></span>`:ctx.canValidate&&d.etat==='rembourse'?`<button class="btn sm" data-act="cmd" data-v="dbclasse|${esc(d.id)}">Classer</button>`:''}${(mineOnly||ctx.canValidate)&&d.etat==='saisi'?`<button class="btn sm" data-act="cmd" data-v="dbrm|${esc(d.id)}" title="retirer">🗑</button>`:''}</div>`;
  return `${mineOnly?'':`<div class="eq-filtres"><button class="chip${CS.etat?'':' active'}" data-act="cmd" data-v="etat|">Tous</button>${DB_ETATS.map(e=>`<button class="chip${CS.etat===e[0]?' active':''}" data-act="cmd" data-v="etat|${e[0]}">${e[1]} <span class="eq-badge">${dbAll().filter(d=>d.etat===e[0]).length}</span></button>`).join('')}</div>`}
    <div class="ac-stats" style="margin-bottom:8px"><div class="ac-stat"><b>${eur(tot)}</b><small>${mineOnly?'mes notes de frais':'total affiché'}</small></div><div class="ac-stat ${aval.length?'warn':''}"><b>${aval.length}</b><small>à valider</small></div></div>
    <div class="eq-acts" style="margin:0 0 8px"><button class="btn primary" data-act="cmd" data-v="dbnew|">➕ Note de frais</button></div>
    ${L.length?`<div class="card"><div class="eq-list">${L.map(row).join('')}</div></div>`:'<div class="ac-empty">Aucune note de frais.</div>'}
    <div class="hint">Une note de frais = une dépense avancée pour le chantier (carburant, péage, hébergement, repas, fourniture…) : saisie par la personne, validée par le conducteur / le bureau, puis remboursée. Le ticket se prend en photo (ou s'importe, PDF compris) au moment de la saisie : le valideur le voit en vignette.</div>`;}
const fr=d=>d?new Date(d+'T00:00:00').toLocaleDateString('fr-FR'):'';
const DB_HAUT=250; /* € TTC : au-delà, on fait confirmer */
export const parseEur=v=>{const t=String(v==null?'':v).trim().replace(/[\s\u00a0\u202f€]/g,'');if(!t||!/^\d+([.,]\d{1,2})?$/.test(t))return NaN;return parseFloat(t.replace(',','.'));}; /* « 4,60 » / « 4.6 » / « 12 » ; « 4,605 », « 1.234,50 » : illisible (on le dit) */
const eurFr=m=>(Math.round(m*100)/100).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
export function dbForm(ctx){const sites=ctx.sites||[];const today=new Date().toISOString().slice(0,10);
  A.openModal(`<h3 style="margin-top:0">Nouvelle note de frais</h3><div class="row" style="display:flex;gap:6px;flex-wrap:wrap"><div style="flex:1;min-width:120px"><label class="f">Date</label><input class="f" id="db-date" type="date" value="${today}"></div><div style="flex:1;min-width:120px"><label class="f">Montant TTC €</label><input class="f" id="db-montant" type="text" inputmode="decimal" autocomplete="off" placeholder="0,00"><div class="hint" id="db-mt-v" style="min-height:16px;margin-top:2px"></div></div></div>
    <div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><div style="flex:1;min-width:140px"><label class="f">Nature</label><select class="f" id="db-nature">${NATURES.map(n=>`<option value="${n[0]}">${n[1]}</option>`).join('')}</select></div><div style="flex:1;min-width:140px"><label class="f">Chantier</label><select class="f" id="db-site"><option value="">—</option>${sites.map(s=>`<option value="${esc(s.id)}"${ctx.siteDefault===s.id?' selected':''}>${esc(s.name||s.id)}</option>`).join('')}</select></div></div>
    <div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><div style="flex:1;min-width:140px"><label class="f">Payé avec</label><select class="f" id="db-moyen"><option>Carte SCR</option><option>Mes deniers (à rembourser)</option><option>Espèces (caisse chantier)</option></select></div></div>
    <label class="f" style="margin-top:6px">Ticket / justificatif <span class="dim">(photo ou PDF — obligatoire sauf « ticket remis au chef »)</span></label>
    <div class="eq-acts" style="margin:0"><label class="btn primary">📷 Prendre en photo<input type="file" id="db-cam" accept="image/*" capture="environment" style="display:none"></label><label class="btn">📎 Importer (photo, PDF)<input type="file" id="db-file" accept="image/*,application/pdf" multiple style="display:none"></label></div><div id="db-phs" class="fl-phs" style="margin-top:6px"></div>
    <div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><div style="flex:1;min-width:140px"><label class="f">Lien <span class="dim">(option : facture en ligne)</span></label><input class="f" id="db-justif" placeholder="https://… ou « ticket remis au chef »"></div><div style="flex:1;min-width:140px"><label class="f">Commentaire</label><input class="f" id="db-com" placeholder="ex. plein du Master, 48 L"></div></div>
    <div class="warnbox" id="db-warn" style="display:none;margin-top:8px"></div><div class="actions" style="margin-top:8px"><button class="btn primary block" id="db-ok">Enregistrer la note de frais</button><button class="btn block" data-close>Annuler</button></div>`);
  /* 13/10 (Ethan) : « le ticket : il faut pouvoir le prendre en photo ou importer la photo » — photos compressées (et PDF) envoyées au stockage quand connecté, sinon gardées dans la note */
  const PH=[];let busy=0;const draw=()=>{const h=document.getElementById('db-phs');if(!h)return;h.innerHTML=PH.map((p,i)=>`<span class="ct-th">${p.pdf?`<a href="${p.u}" target="_blank" rel="noopener" class="db-pdf">📄 ${esc(p.name||'PDF')}</a>`:`<img src="${p.u}" alt="">`}<button type="button" data-dbphrm="${i}" title="Retirer">✕</button></span>`).join('')+(busy?'<span class="dim" style="font-size:12px">⏳ envoi…</span>':'');h.querySelectorAll('[data-dbphrm]').forEach(b=>b.onclick=()=>{PH.splice(+b.dataset.dbphrm,1);draw();});};
  const take=async inp=>{const files=[...inp.files].slice(0,6);inp.value='';for(const f of files){busy++;draw();try{if(/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name)){if(f.size>8*1024*1024){A.toast('PDF trop gros (8 Mo max)');continue;}let u=null;try{u=A.uploadDoc?await A.uploadDoc('frais',f.name,f):null;}catch(e){u=null;}if(!u){if(f.size>1.5*1024*1024){A.toast('Hors connexion : PDF trop gros pour rester sur l\'appareil — reconnecte-toi');continue;}u=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(f);});}if(u)PH.push({u,pdf:true,name:f.name});}
      else{let d=null;try{d=A.compressPhoto?await A.compressPhoto(f,1400,.74):null;}catch(e){d=null;}if(!d){A.toast('Photo illisible');continue;}let u=null;try{u=A.uploadPhoto?await A.uploadPhoto('frais-'+String(ctx.key).replace(/[^A-Za-z0-9]/g,'')+'-'+Date.now().toString(36),d):null;}catch(e){u=null;}PH.push({u:u||d});}}finally{busy--;draw();}}};
  ['db-cam','db-file'].forEach(id=>{const inp=document.getElementById(id);if(inp)inp.onchange=()=>take(inp);});
  /* 01/11 soir (relevé du tournage : « 4,60 tapé peut devenir 460 € sans alerte ») : champ texte (clavier chiffres + virgule), montant relu en clair sous le champ ;
     montant élevé (> 250 €) ou même montant déjà saisi le même jour il y a moins de 15 min → avertissement, et un 2e appui sur « Enregistrer » confirme */
  const mtIn=document.getElementById('db-montant'),mtV=document.getElementById('db-mt-v');let armed='';
  const showMt=()=>{const v=String(mtIn.value||'').trim();const m=parseEur(v);mtV.textContent=!v?'':m>0?'= '+eurFr(m):'Montant illisible : écris par exemple 4,60';mtV.style.color=v&&!(m>0)?'#b42318':'';armed='';const w=document.getElementById('db-warn');if(w)w.style.display='none';const ok=document.getElementById('db-ok');if(ok)ok.textContent='Enregistrer la note de frais';};
  if(mtIn){mtIn.addEventListener('input',showMt);}
  document.getElementById('db-ok').onclick=()=>{const g=id=>(document.getElementById(id)||{}).value||'';const m=parseEur(g('db-montant'));if(!(m>0)){A.toast('Le montant (ex. 4,60)');if(mtIn)mtIn.focus();return;}if(!g('db-date')){A.toast('La date');return;}if(busy){A.toast('Attends la fin de l\'envoi de la photo');return;}
    const warns=[];if(m>DB_HAUT)warns.push('Montant élevé : <b>'+eurFr(m)+'</b>. C\'est bien ça ?');
    const twin=dbAll().find(d=>d.key===ctx.key&&d.date===g('db-date')&&Math.abs((+d.montant||0)-m)<0.005&&d.at&&Date.now()-Date.parse(d.at)<15*60000);if(twin)warns.push('Même montant ('+eurFr(m)+') déjà saisi à '+new Date(twin.at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+' pour ce jour-là : pas un doublon ?');
    const sig=[m,g('db-date')].join('|');if(warns.length&&armed!==sig){armed=sig;const w=document.getElementById('db-warn');if(w){w.innerHTML='⚠ '+warns.join('<br>⚠ ')+'<br><span class="dim">Corrige si besoin, sinon touche encore « Enregistrer ».</span>';w.style.display='';}const ok=document.getElementById('db-ok');if(ok)ok.textContent='Oui, enregistrer '+eurFr(m);return;}
    const justif=g('db-justif').trim();if(!PH.length&&!justif){A.toast('Prends le ticket en photo (ou écris « ticket remis au chef »)');return;}
    const id=ctx.key+'|'+Date.now().toString(36);regSet('debours',id,{key:ctx.key,name:ctx.name,date:g('db-date'),montant:Math.round(m*100)/100,nature:g('db-nature'),site:g('db-site')||null,moyen:g('db-moyen'),justif:justif||null,photos:PH.map(p=>p.pdf?{u:p.u,pdf:true,name:p.name}:p.u),commentaire:g('db-com').trim()||null,etat:'saisi',at:new Date().toISOString()},{local:!String(ctx.key).includes('@')});
    A.closeModal();A.toast('Note de frais enregistrée — en attente de validation');if(ctx.render)ctx.render();};}
export const dbTodo=()=>dbAll().filter(d=>d.etat==='saisi');
/* ── 10/12 (Ethan : « les notes de frais c'est pas trop dans Affaire, sauf s'il y a des dépenses chantier validées : auquel cas il faut classer la note de frais
   en dépense chantier et qu'elle devienne une dépense à part entière ») — VALIDER = CLASSER : « hors chantier » (repas, péage, hôtel, carburant du véhicule… :
   frais généraux de l'agence, déjà couverts par le coût horaire) ou « dépense du chantier » (avec sa nature : petit matériel, location…) — seule celle-ci entre
   au débours du chantier, comme une dépense. Une note déjà validée se reclasse (« Classer »). Validation : Pilotage → Notes de frais à valider. ── */
export const DB_NAT_AFF=[['pm','Petit matériel chantier (vannes, pièces…)'],['loc','Location matériel / engins'],['tubes','Tubes et accessoires'],['st','Sous-traitance et contrôles'],['cont','Conteneurs, bennes, bungalows'],['frais','Frais du chantier (péage, hôtel… pour le chantier)'],['divers','Divers']];
export const dbNatAffNom=k=>((DB_NAT_AFF.find(x=>x[0]===k)||[])[1]||k||'').split(' (')[0];
const DB_CH_DEF={outillage:'loc',autre:'divers'}; /* natures de la note qui sont d'habitude une dépense du chantier ; les autres : hors chantier par défaut */
function dbClasse(id,ctx,valider){const d=regGet('debours',id);if(!d)return;const sites=ctx.sites||[];const sname=(sites.find(s=>s.id===d.site)||{}).name||'';const nat=(NATURES.find(n=>n[0]===d.nature)||NATURES[NATURES.length-1])[1];
  const ch0=d.classe?d.classe==='chantier':!!(d.site&&DB_CH_DEF[d.nature]);const na0=d.natureAff||DB_CH_DEF[d.nature]||'pm';
  A.openModal(`<h3 style="margin-top:0">${valider?'Valider':'Classer'} la note de frais</h3><div class="eq-s" style="margin-bottom:8px"><b>${eurFr(+d.montant||0)} TTC</b> · ${esc(nat)} · ${esc(d.name||'')} · ${fr(d.date)}${sname?' · '+esc(sname):''}${d.commentaire?' · '+esc(d.commentaire):''}</div>
    <div class="db-cl" role="radiogroup" aria-label="Classement">
      <label class="db-cl-o" style="display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid #d9d4e6;border-radius:10px;margin:6px 0;cursor:pointer"><input style="width:22px;height:22px;flex:0 0 auto;margin-top:2px" type="radio" name="db-cl" value="fg"${ch0?'':' checked'}><span><b>Hors chantier</b><small style="display:block;color:#57526b">Repas, péage, hôtel, carburant du véhicule… : frais généraux de l'agence, déjà couverts par le coût horaire. N'entre pas dans les comptes du chantier.</small></span></label>
      <label class="db-cl-o" style="display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid #d9d4e6;border-radius:10px;margin:6px 0;cursor:pointer"><input style="width:22px;height:22px;flex:0 0 auto;margin-top:2px" type="radio" name="db-cl" value="chantier"${ch0?' checked':''}${d.site?'':' disabled'}><span><b>Dépense du chantier${sname?' '+esc(sname):''}</b><small style="display:block;color:#57526b">${d.site?'Elle devient une dépense du chantier, à part entière : elle entre au débours (montant HT).':'La note n\'a pas de chantier : demande à la personne de le préciser.'}</small></span></label>
    </div>
    <div id="db-cl-ch" style="${ch0?'':'display:none;'}margin-top:8px"><label class="f">Nature de la dépense</label><select class="f" id="db-cl-nat">${DB_NAT_AFF.map(([k,l])=>`<option value="${k}"${na0===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <div class="actions" style="margin-top:10px"><button class="btn primary block" id="db-cl-ok">${valider?'✓ Valider':'Enregistrer le classement'}</button><button class="btn block" data-close>Annuler</button></div>`);
  const sync=()=>{const v=(document.querySelector('input[name="db-cl"]:checked')||{}).value;const x=document.getElementById('db-cl-ch');if(x)x.style.display=v==='chantier'?'':'none';};document.querySelectorAll('input[name="db-cl"]').forEach(r=>r.onchange=sync);
  const ok=document.getElementById('db-cl-ok');if(ok)ok.onclick=()=>{const v=(document.querySelector('input[name="db-cl"]:checked')||{}).value||'fg';const patch={classe:v,natureAff:v==='chantier'?(document.getElementById('db-cl-nat')||{}).value||'divers':null,classePar:A.userName(),classeLe:new Date().toISOString()};
    if(valider)Object.assign(patch,{etat:'valide',validePar:A.userName(),valideAt:new Date().toISOString()});regSet('debours',id,patch,{local:!String(d.key||'').includes('@')});A.closeModal();A.toast(valider?(v==='chantier'?'Validée · dépense du chantier':'Validée · hors chantier'):(v==='chantier'?'Classée en dépense du chantier':'Classée hors chantier'));if(ctx.render)ctx.render();};}
/* ── actions ── */
export function cmdAct(v,el,ctx){const sv=String(v);const pi=sv.indexOf('|');const k=pi<0?sv:sv.slice(0,pi),arg=pi<0?'':sv.slice(pi+1); /* l'identifiant d'un débours contient lui-même un « | » */const c=CS.cur?bcGet(CS.cur):null;const say=t=>A.toast&&A.toast(t);
  {const r=bdcAct(k,arg,ctx);if(r){if(r!==true&&ctx.render){ctx.render();if(r==='haut')try{const h=document.getElementById('homeBody');if(h)h.scrollTop=0;}catch(e){}}return;}} /* 23/12 : bons de commande */
  switch(k){case 'tab':CS.tab=arg;CS.etat='';break;case 'etat':CS.etat=arg;break;case 'sect':CS.sect=arg;break;case 'open':CS.cur=arg;CS.tab='cmdfiche';break;
    case 'print':{if(!c)return;const w=window.open('','_blank');if(!w){say('Autorise la fenêtre pop-up pour imprimer');return;}w.document.write(cmdPrintHTML(c,ctx.sites,ctx));w.document.close();return;}
    case 'aff':{if(arg)dbGoAffaire(arg);return;} /* 19/10 (lot DB) : retour à l'onglet Débours de l'affaire du bon */
    case 'dbnew':{dbForm(ctx);return;}
    case 'dbok':if(ctx.canValidate&&regGet('debours',arg)){dbClasse(arg,ctx,true);return;}return; /* 10/12 : valider = classer (dépense du chantier ou hors chantier) */
    case 'dbclasse':if(ctx.canValidate&&regGet('debours',arg)){dbClasse(arg,ctx,false);return;}return;
    case 'dbno':case 'dbremb':{if(!ctx.canValidate)return;const d=regGet('debours',arg);if(!d)return;regSet('debours',arg,k==='dbok'?{etat:'valide',validePar:A.userName(),valideAt:new Date().toISOString()}:k==='dbno'?{etat:'refuse',validePar:A.userName(),valideAt:new Date().toISOString()}:{etat:'rembourse',rembourseAt:new Date().toISOString()},{local:!String(d.key||'').includes('@')});break;}
    case 'dbrm':{const d=regGet('debours',arg);if(!d)return;if(!(ctx.canValidate||d.key===ctx.key))return;regSet('debours',arg,{deleted:true},{local:!String(d.key||'').includes('@')});break;}
    default:return;}
  if(ctx.render)ctx.render();}
export function cmdInput(el,ctx){const d=el.dataset;if(d.cmdq!==undefined){CS.q=el.value.trim();setTimeout(()=>{if(ctx.render)ctx.render();},0);return true;} /* 10/12 (lot F) : recherche dans la liste (redessin au tour suivant : le champ est en train de perdre le focus) */
  if(d.cmdf===undefined&&d.cmdl===undefined&&d.cmdmt===undefined)return false;if(!ctx.canEdit){A.toast('Lecture seule');return true;}return bdcInput(el,ctx);}
export function cmdView(ctx){bdcCss();const head=CS.tab==='cmdfiche'?`<button class="ac-back" data-act="cmd" data-v="back|">‹ Bons de commande</button>`:''; /* 10/12 : les notes de frais se valident dans Pilotage ; 23/12 : plus d'onglet « Comptes chantier » ici, ils sont dans Tracé Affaire */
  return head+(CS.tab==='cmdfiche'?cmdFicheHTML(ctx):CS.tab==='db'?dbListHTML(ctx,false):CS.tab==='comptes'?(ctx.comptesHTML?ctx.comptesHTML():''):cmdListHTML(ctx));}
export const cmdReady=()=>regLoaded('commande')&&regLoaded('debours');
{const bind=()=>dbCmdBind({cmdAll,dbAll,cmdTotal,cmdNextNum,cmdState,BC_ETATS,NATURES,DB_ETATS,bcNew,bcGet,bcSet});try{bind();}catch(e){setTimeout(bind,0);}} /* 19/10 (lot DB) : remis à debours.js ici (ce fichier est évalué après affaires.js, qui charge debours.js) ; assemblage : si le cycle d'imports fait passer ici avant debours.js (tests Node), on remet au tour suivant */
