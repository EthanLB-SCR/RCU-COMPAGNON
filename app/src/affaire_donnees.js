// affaire_donnees.js — 10/11 (module Tracé Affaire, lot A · Débours). Cadrage : claude/cadrage-module-affaire.md ; passation : claude/passation-module-affaire.md § 1 bis.
// LE SEUL fichier entre l'appli et la maquette validée : il remplit window.AFD (afd.js) avec exactement les clés et les formes de data.js de la maquette, à partir
// des données de l'appli — pointages (la navette : heuresAffaire de debours.js), chantiers, affaires gagnées de Commerce, bons de commande, notes de frais validées,
// fiches des personnes — et des registres nouveaux (sql/affaire_a_1011.sql) : afgrille (taux datés), afnature (natures, « toujours FG »), afdep (dépenses saisies),
// afaff (paramètres de l'affaire : type, lots, avenants, acompte, RG, caution, réception, statut, envoi, solde repris, reprise), affac (factures saisies), afequip (lot F).
// Les écritures des écrans de la maquette passent par AFD.ecrire.* (enregistrées ici en base) ; AFD.app = pont vers l'appli (rendu, modale, toast, navigation).
// Les règles de calcul sont dans affaire/calc.js, repris TEL QUEL de la maquette ; les écrans affaire/ui_*.js aussi (ui_base.js adapté, voir son en-tête).
import AFD from './affaire/afd.js';
import './affaire/kit.js'; import './affaire/calc.js'; import './affaire/ui_base.js'; import './affaire/ui_reporting.js'; import './affaire/ui_fiche.js'; import './affaire/ui_reglages.js'; import './affaire/ui_facturation.js'; import './affaire/ui_agence.js'; import './affaire/ui_achats.js'; /* 10/12 (lot F) : factures fournisseurs (import de la compta, rapprochement) */ /* 10/12 : + facturation du mois et compte d'agence (maquette validée) */
import {cssAffaire} from './affaire/affaire_css.js';
import {regAll,regGet,regSet,regLoad,regLoaded} from './reg.js';
import {affAll,SECTEURS_AFF,sectOfNum} from './affaires.js';
import {heuresAffaire,tvaOf,lignesOf,bonMontant,BC_COMPTE} from './debours.js';
import {cmdAll,bcGet,bcSet,dbAll,dbTodo,cmdTotal,BC_ETATS,NATURES as NDF_NATURES,bdcPlafonds,bdcPlafSave,bdcPlafInfo,BDC_PLAF_DEF} from './commandes.js';
import {POSTES_DEF,POSTE_FAM,feat} from './acces.js';
import {xlsxRows} from './commerce.js'; /* 10/12 (lot F) : lecture de l'export de la compta (.xlsx) */
const KINDS=['afgrille','afnature','afdep','afaff','affac','afequip'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=x=>Math.round((+x||0)*100)/100;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ymAdd=(ym,n)=>{const [y,m]=String(ym).split('-').map(Number);const k=y*12+(m-1)+n;return Math.floor(k/12)+'-'+String((k%12)+1).padStart(2,'0');};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
/* postes de la maquette (ordre des lignes du débours) ← postes de l'appli ; les autres postes de l'appli sont listés non valorisés (frais généraux) */
const POSTE_MAP={soudeur:'soudeur',tuyauteur:'tuyauteur',manchonneur:'manchonneur',chauffeur_engin:'chauffeur',activites_specifiques:'opespe',chef:'chef',autre:'aide',conducteur:'conducteur'};
const POSTES_AF=[{id:'soudeur',nom:'Soudeur'},{id:'tuyauteur',nom:'Tuyauteur'},{id:'manchonneur',nom:'Manchonneur'},{id:'chauffeur',nom:'Chauffeur d\'engin'},{id:'opespe',nom:'Opération spécifique'},{id:'chef',nom:'Chef de chantier'},{id:'aide',nom:'Aide de chantier'},{id:'conducteur',nom:'Conducteur de travaux',nonValorise:true}]
  .concat(POSTES_DEF.filter(p=>!POSTE_MAP[p[0]]).map(p=>({id:p[0],nom:p[1],nonValorise:true})),[{id:'inconnu',nom:'Poste inconnu',nonValorise:true}]);
/* natures alignées sur les comptes de la compta (cadrage § 3) ; modifiables dans Réglages (registre afnature : nom, compte, fg) */
const NATURES_DEF=[{id:'st',nom:'Sous-traitance et contrôles',compte:'604',fg:false},{id:'tubes',nom:'Tubes et accessoires',compte:'602260',fg:false},{id:'pm',nom:'Petit matériel chantier',compte:'606310',fg:false,aide:'vannes nues, pièces…'},
  {id:'loc',nom:'Location matériel / engins',compte:'6135',fg:false},{id:'cont',nom:'Conteneurs, bennes, bungalows loués',compte:'613509',fg:false},{id:'frais',nom:'Frais (péage, hôtel, repas…)',compte:'625',fg:false},{id:'divers',nom:'Divers',compte:'—',fg:false},
  {id:'conso',nom:'Consommables (baguettes, disques…)',compte:'606310',fg:true},{id:'carbu',nom:'Carburants (fioul, GNR, gazole)',compte:'602210',fg:true},{id:'gaz',nom:'Gaz (Linde / Air Liquide)',compte:'602220',fg:true},{id:'dechets',nom:'Déchets',compte:'611100',fg:true}];
/* type de dépense d'un bon de commande (chiffrage) → nature ; nature d'une note de frais → nature ; ancienne ligne « Débours » de Commerce → nature */
const NAT_BC={location:'loc',soustraitance:'st',soudure:'tubes','ch:conteneur':'cont',autre:'divers'};
const NAT_NDF={carburant:'carbu',peage:'frais',hebergement:'frais',repas:'frais',fourniture:'conso',outillage:'loc',transport:'frais',autre:'divers'};
const NAT_LIGNE={st:'st',loc:'loc',autre:'divers'};
const ETAPES=[{id:'env',court:'Env.',nom:'Envoi situation'},{id:'valS',court:'Val. S',nom:'Validation situation'},{id:'prep',court:'Prép.',nom:'Préparation facture'},{id:'valF',court:'Val. F',nom:'Validation facture'},{id:'drive',court:'Drive',nom:'Enregistrement Drive'},{id:'depot',court:'Dépôt',nom:'Dépôt de facture'},{id:'copie',court:'Copie',nom:'Envoi copie direction'},{id:'rg',court:'RG',nom:'Enregistrement RG'}];
const ETAPES_AVOIR=[{id:'av',court:'Avoir',nom:'Avoir'},{id:'avPrep',court:'Prép.',nom:'Préparation avoir + facture'},{id:'avVal',court:'Val.',nom:'Validation avoir + facture'},{id:'avDep',court:'Dépôt',nom:'Dépôt avoir + facture'}];
const MOTIFS=['Pas d\'avancement facturable','En attente du BDC client','Situation refusée, à refaire','Facturé le mois prochain','Autre'];
const WRITE_ACTS=new Set(['paramOk','factureOk','depenseOk','travauxFinisOk','terminerOk','rouvrir','grilleOk','repriseOk']);
/* rôle dans le module (droits de la maquette) d'après le compte connecté — passation § 5 */
function roleDe(me,ctx){if(!me)return null;const fam=POSTE_FAM[me.poste]||'';
  if(me.admin||fam==='direction'||me.poste==='resp_exploitation'||me.poste==='resp_secteur'||me.poste==='resp_operations')return 'direction'; /* 07/12 nuit : + responsable de secteur */
  if(me.poste==='charge_affaires'||me.poste==='resp_commercial')return 'ca';
  if(me.poste==='conducteur')return 'cond';
  if(me.poste==='chef')return 'chef';
  if(ctx.can('affaires.edit')||ctx.can('planning.edit'))return 'fact';
  return null;}
let DEMO=null,LOADED=false,CTX=null;
function hook(ctx){CTX=ctx;if(!LOADED){LOADED=true;regLoad(KINDS).catch(()=>{});}try{if(typeof window!=='undefined'&&window.TRACE&&!window.TRACE.affaire)window.TRACE.affaire={afd:()=>AFD,calc:()=>window.AFC,af:()=>window.AF,demo:D=>{DEMO=D||null;if(CTX)CTX.render();},rafraichir:()=>rafraichir(CTX)};}catch(e){}}
/* ── le pont vers l'appli : rendu, modale, toast, navigation, lecture seule ── */
function bridge(ctx){AFD.app={render:()=>ctx.render(),openModal:h=>{if(ctx.api&&ctx.api.openModal)ctx.api.openModal(h);},closeModal:()=>{if(ctx.api&&ctx.api.closeModal)ctx.api.closeModal();},toast:t=>ctx.toast(t),go:k=>ctx.go(k),
  tabgo:t=>{if(ctx.api&&ctx.api.homeTab)ctx.api.homeTab(t);},featOn:k=>{try{return feat(k);}catch(e){return true;}},nFrais:()=>{try{return feat('frais')?dbTodo().length:0;}catch(e){return 0;}},agence:v=>{AGENCE=v;},
  charger:k=>regLoad(k).then(()=>ctx.render()).catch(e=>console.warn(e)), /* 10/12 (lot F) : registre des factures fournisseurs lu à la demande */
  lireTableur:f=>xlsxRows(f,{grid:true}),
  lectureSeule:act=>{if(WRITE_ACTS.has(act)&&ctx.viewing()){ctx.toast('Lecture seule : tu vois l\'appli comme quelqu\'un d\'autre');return true;}return false;},
  /* 10/12 : bons de commande (registre des bons, circuit des plafonds) depuis la fiche du chantier ; plafonds dans Réglages */
  bdcPeut:()=>!!(ctx.bdc&&ctx.bdc.peut()),bdcOuvrir:num=>{if(ctx.bdc)ctx.bdc.ouvrir(num);},bdcNouveau:code=>{if(ctx.bdc)ctx.bdc.nouveau(code);},nBdc:()=>ctx.bdc?ctx.bdc.nAVal():0,
  plafonds:()=>bdcPlafonds(),plafDef:()=>BDC_PLAF_DEF,plafInfo:()=>bdcPlafInfo(),plafSave:p=>bdcPlafSave(p,me0(ctx)),admin:()=>!!(ctx.me&&ctx.me.admin),postes:()=>POSTES_DEF.map(p=>({id:p[0],nom:p[1]}))};
  if(ctx.bdc&&ctx.bdc.charger)ctx.bdc.charger();}
const me0=ctx=>ctx.me?(ctx.nomC?ctx.nomC(ctx.me):((ctx.me.prenom||'')+' '+(ctx.me.nom||'')).trim()):'';
let AGENCE=null;
/* ── les écritures des écrans de la maquette → registres de l'appli (enregistrés hors connexion, envoyés à la reconnexion : reg.js) ── */
AFD.ecrire={
  depense:x=>{const id=x.a+'|'+uid();regSet('afdep',id,Object.assign({},x,{id,at:new Date().toISOString()}));},
  affaire:(code,patch)=>regSet('afaff',code,patch),
  facture:f=>{const id=f.a+'|'+uid();regSet('affac',id,Object.assign({},f,{id,at:new Date().toISOString()}));},
  grille:g=>regSet('afgrille',g.effet,{effet:g.effet,fgch:+g.fgch||0,fgst:+g.fgst||0,sin:+g.sin||0,part:g.part||{}},{replace:true}),
  nature:(id,patch)=>regSet('afnature',id,patch),
  equip:(id,patch)=>regSet('afequip',id,patch),
  reprise:(code,r)=>regSet('afaff',code,{reprise:r}),
  /* 10/12 : tableau d'aide à la facturation — dans le registre de l'affaire, une clé par étape cochée (fs|mois|lot|étape = [qui, le]), le circuit avoir (fsav|mois|lot)
     et « rien ce mois » (fsr|mois|lot = motif) : l'écriture fusionne au premier niveau, deux personnes qui cochent en même temps ne s'écrasent pas */
  suivi:(mois,cle,x)=>{const i=String(cle).lastIndexOf('/');const code=cle.slice(0,i),lot=cle.slice(i+1);const patch={};
    if(x.etape)patch['fs|'+mois+'|'+lot+'|'+x.etape]=x.val||null;if(x.avoir!==undefined)patch['fsav|'+mois+'|'+lot]=x.avoir||null;if(x.rien!==undefined)patch['fsr|'+mois+'|'+lot]=x.rien||null;if(x.envoi!==undefined)patch['fse|'+mois+'|'+lot]=x.envoi||null; /* 14/12 (Word factures L17 : « cédée etc. c'est au cas par cas chaque mois ») */
    if(Object.keys(patch).length)regSet('afaff',code,patch);},
  /* 10/12 (lot F) : FACTURES FOURNISSEURS importées de la compta — registre « afcpt » (sql/factures_1012.sql), lu SEULEMENT par l'écran Factures fournisseurs
     (gros volume : jamais chargé sur les téléphones). Une ligne de registre par mois et agence (id m|AAAA-MM|agence), une clé par ligne de la compta (empreinte :
     réimporter le même fichier ne double rien), le journal des imports (id i|<uid>), les sections retenues (id sec : section → affaire, FG ou écartée). */
  cptImport:(lignes,meta)=>{meta=meta||{};const deja=new Set();regAll(CPT).forEach(r=>{if(String(r.id).startsWith('m|'))Object.keys(r).forEach(k=>deja.add(k));});
    const imp=uid(),at=new Date().toISOString(),rows={},vu={};let n=0,d=0,ht=0;
    (lignes||[]).forEach(l=>{const base='l'+cptCle(l);const o=vu[base]=(vu[base]||0)+1;const k=base+(o>1?'_'+o:'');if(deja.has(k)){d++;return;}deja.add(k);
      const rid='m|'+String(l.date).slice(0,7)+'|'+(l.ag||meta.ag||'x');(rows[rid]=rows[rid]||{})[k]={date:String(l.date).slice(0,10),piece:l.piece||'',tiers:l.tiers||'',lib:l.lib||'',ht:r2(l.ht),compte:l.compte||'',section:l.section||'',ref:l.ref||'',ag:l.ag||meta.ag||'',imp};n++;ht+=r2(l.ht);});
    Object.keys(rows).forEach(rid=>regSet(CPT,rid,rows[rid]));
    if(n)regSet(CPT,'i|'+imp,{at,par:meta.par||'',fichier:meta.fichier||'',n,ht:r2(ht),ag:meta.ag||'',rows:Object.keys(rows)});
    return {n,d,imp,ht:r2(ht)};},
  /* attribuer une ligne : {t:'bc', bc, solde} | {t:'ch', site, a, nature} | {t:'fg', ag, nature} | {t:'ign', motif} | null (remettre « à attribuer ») ;
     l'effet est écrit là où le débours le lit déjà : dans le bon (clé fac|<ligne> : montant facturé, état Facturée) ou en dépense du registre afdep (fac|<ligne>) */
  cptAttribuer:(id,att,par)=>{const x=cptLigne(id);if(!x)return false;const a=att?Object.assign({},att,{par:par||'',le:new Date().toISOString()}):null;
    const nl=Object.assign({},x.l);if(a)nl.att=a;else delete nl.att;regSet(CPT,x.rid,{[x.k]:nl});cptEffet(x.k,x.l,nl);return true;},
  /* annuler un import : ses lignes quittent le registre (et leurs effets : bons, dépenses) */
  cptAnnulerImport:imp=>{const j=regGet(CPT,'i|'+imp);let n=0;regAll(CPT).forEach(r=>{if(!String(r.id).startsWith('m|'))return;const patch={};
      Object.keys(r).forEach(k=>{const l=r[k];if(l&&typeof l==='object'&&l.imp===imp){if(l.att)cptEffet(k,l,Object.assign({},l,{att:null}));patch[k]=null;n++;}});if(Object.keys(patch).length)regSet(CPT,r.id,patch);});
    if(j)regSet(CPT,'i|'+imp,{annule:new Date().toISOString()});return n;},
  /* retenir une section de la compta : {t:'a', a} (affaire) | {t:'fg', ag} | {t:'ign', motif} | null (oublier) */
  cptSection:(section,map)=>{const k=secCle(section);if(!k)return;regSet(CPT,'sec',{[k]:map?Object.assign({nom:String(section).trim()},map):null});}
};
const CPT='afcpt';
const secCle=s=>norm(s).replace(/ /g,'').toUpperCase();
/* une ligne de la compta par son identifiant <ligne du registre>/<clé> */
function cptLigne(id){const i=String(id).lastIndexOf('/');if(i<0)return null;const rid=id.slice(0,i),k=id.slice(i+1);const r=regGet(CPT,rid);return r&&r[k]&&typeof r[k]==='object'?{rid,k,l:r[k]}:null;}
/* effet d'une attribution : le bon (clé fac|<ligne>) ou la dépense du chantier / des frais généraux (registre afdep, ligne fac|<ligne>) */
function cptEffet(k,old,nl){const oa=old&&old.att,na=nl&&nl.att;
  if(oa&&oa.t==='bc'&&oa.bc&&!(na&&na.t==='bc'&&na.bc===oa.bc)){bcSet(oa.bc,{['fac|'+k]:null});majBonFacture(oa.bc);}
  if(na&&na.t==='bc'&&na.bc){bcSet(na.bc,{['fac|'+k]:{ht:r2(nl.ht),piece:nl.piece||'',date:nl.date||'',tiers:nl.tiers||'',solde:!!na.solde}});majBonFacture(na.bc);}
  const dep=na&&(na.t==='ch'||na.t==='fg');
  if(dep){const ch=na.site?(chantierIdx().get(na.site)||{}):{};
    regSet('afdep','fac|'+k,{src:'facture',a:na.t==='ch'?(na.a||''):'',site:na.t==='ch'?(na.site||null):null,ag:na.t==='fg'?(na.ag||nl.ag||''):(ch.secteur||nl.ag||''),imput:na.t==='fg'?'fg':null,
      date:nl.date||'',nature:na.nature||'divers',tiers:nl.tiers||'—',lib:nl.lib||('Facture '+(nl.piece||'')),ht:r2(nl.ht),ref:nl.piece||'',cpt:k,at:new Date().toISOString()},{replace:true});}
  else if(oa&&(oa.t==='ch'||oa.t==='fg'))regSet('afdep','fac|'+k,{deleted:true,src:'facture',cpt:k,at:new Date().toISOString()},{replace:true});}
let CHIDX=null;const chantierIdx=()=>CHIDX||new Map();
/* empreinte d'une ligne de la compta (date, pièce, fournisseur, montant) */
function cptCle(l){const k=[String(l.date||'').slice(0,10),String(l.piece||'').trim().toUpperCase(),norm(l.tiers),r2(l.ht).toFixed(2),norm(l.lib).slice(0,40)].join('|');let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36)+'-'+k.length.toString(36);}
/* le bon de commande suit ses factures (clés fac|<ligne> du bon : deux personnes qui rattachent en même temps ne s'écrasent pas) : montant facturé, n° des pièces ;
   « Facturée » quand elles couvrent 98 % du bon ou qu'une facture est marquée « dernière facture » (l'état d'avant est gardé pour revenir) */
export const bonFactures=c=>Object.keys(c||{}).filter(k=>k.startsWith('fac|')&&c[k]&&typeof c[k]==='object').map(k=>Object.assign({k:k.slice(4)},c[k]));
function majBonFacture(num){const c=bcGet(num);if(!c)return;const L=bonFactures(c);
  const m=r2(L.reduce((t,x)=>t+(+x.ht||0),0)),tot=r2(cmdTotal(c));const patch={};
  if(L.length)patch.facture={montant:m,num:L.map(x=>x.piece).filter(Boolean).join(', '),n:L.length,compta:true};else if(c.facture&&c.facture.compta)patch.facture=null;
  const couvert=L.length&&(m>=tot*0.98||L.some(x=>x.solde));
  if(couvert&&['envoyee','partielle','recue','validee'].includes(c.etat)){patch.etat='facturee';patch.etatAvantFact=c.etat;}
  else if(!couvert&&c.etat==='facturee'&&c.etatAvantFact){patch.etat=c.etatAvantFact;patch.etatAvantFact=null;}
  if(Object.keys(patch).length)bcSet(num,patch);}
/* ── LES DONNÉES : window.AFD rempli en place, mêmes clés et formes que data.js de la maquette ── */
export function rafraichir(ctx){
  const me=ctx.me;const today=(ctx.today&&ctx.today())||new Date().toISOString().slice(0,10);const role=roleDe(me,ctx);
  const moi={id:me?me.id:null,nom:me?(ctx.nomC?ctx.nomC(me):(me.prenom||'')+' '+(me.nom||'')):'',role};
  /* 14/12 (Ethan, Word du 10/12 L37 : droits « onglet par onglet » dans tous les modules) : les onglets du module que la personne voit (acces.js ONGLETS, défaut = le rôle) */
  if(role&&ctx.can)moi.onglets=Object.fromEntries(['reporting','facturation','rg','bdc','factures','agence','reprise','reglages'].map(o=>[o,!!ctx.can('ong.affaire.'+o)]));
  /* 14/12 (Ethan, Word factures L16) : périmètre — tous (administrateur, direction, resp. des opérations, facturation : toutes les agences, une au choix) ;
     secteur (resp. d'exploitation, resp. de secteur : son secteur seulement) ; perso (chargé d'affaires, conducteur, chef : ses affaires / chantiers, toutes agences) */
  {const tous=!!(me&&(me.admin||POSTE_FAM[me.poste]==='direction'||me.poste==='resp_operations'||role==='fact'));moi.perimetre=!role?'':tous?'tous':(['ca','cond','chef'].includes(role)?'perso':'secteur');moi.secteur=(ctx.mySecteur&&me&&ctx.mySecteur(me))||'';}
  if(DEMO){ /* tests : le jeu de la maquette (test/fixtures/affaire_demo.js), 100 % fictif, à la place des données de l'appli — preuve « exactement pareil » */
    const keep=['ecrire','app','joursOuvres'];const D2={};Object.keys(DEMO).forEach(k=>{if(!keep.includes(k)&&k!=='personas')D2[k]=DEMO[k];});
    D2.personnes=(DEMO.personnes||[]).slice();(DEMO.personas||[]).forEach(p=>{if(!D2.personnes.some(x=>x.id===p.id))D2.personnes.push({id:p.id,nom:p.nom,poste:'inconnu',agence:''});}); /* les personas de la maquette (chargé d'affaires, facturation) : des noms à résoudre */
    Object.assign(AFD,D2,{moi,pret:true,sansAffaire:AFD.sansAffaire&&AFD.sansAffaire.length?AFD.sansAffaire:[{id:'demo9n',nom:'Antenne Démo 9N',h:12,agence:'ouest'}]});
    if(!window.AF.etat.agence)window.AF.etat.agence=(AFD.agences[0]||{}).id||'';if(moi.perimetre==='perso')window.AF.etat.agence='*';else if(moi.perimetre==='secteur')window.AF.etat.agence=AFD.agences.some(a=>a.id===moi.secteur)?moi.secteur:'?';if(!window.AF.etat.moisFact||!(AFD.mois||[]).includes(window.AF.etat.moisFact))window.AF.etat.moisFact=AFD.moisFacturation;return AFD;}
  const people=ctx.people||[],chantiers=ctx.chantiers||[];const chIdx=new Map(chantiers.map(c=>[c.id,c]));CHIDX=chIdx; /* 10/12 (lot F) : secteur du chantier d'une facture attribuée */
  const agences=Object.entries(SECTEURS_AFF).map(([id,nom])=>({id,nom}));
  /* personnes : poste de la maquette, agence = secteur, intérim, « en apprentissage » (partie appr de la fiche personne, saisie dans Tracé RH plus tard) */
  const byName=new Map();const persIdx=new Map();
  const personnes=people.filter(p=>p&&p.id).map(p=>{const nom=((p.prenom||'')+' '+(p.nom||'')).trim()||String(p.id);byName.set(norm(nom),p.id);byName.set(norm((p.nom||'')+' '+(p.prenom||'')),p.id);
    const pd=(ctx.peopleData&&ctx.peopleData(p.id))||{};const ap=pd.appr&&pd.appr.poste?{poste:POSTE_MAP[pd.appr.poste]||pd.appr.poste,debut:String(pd.appr.debut||'2000-01-01'),fin:String(pd.appr.fin||'2999-12-31')}:undefined;
    const o={id:p.id,nom,poste:POSTE_MAP[p.poste]||(POSTES_AF.some(x=>x.id===p.poste)?p.poste:'inconnu'),agence:(ctx.secteurDe&&ctx.secteurDe(p))||p.secteur||'',interim:p.type==='interim',genre:p.genre||''};if(ap)o.appr=ap;persIdx.set(p.id,o);return o;});
  /* affaires gagnées (Commerce : à débuter, en cours, terminé) + paramètres du module (registre afaff) ; chantier → première affaire qui le lie */
  const P=code=>regGet('afaff',code)||{};const siteAff=new Map();
  const affaires=affAll().filter(a=>a&&a.num&&!a.deleted&&['a_debuter','en_cours','termine'].includes(a.etat)).sort((x,y)=>String(x.num).localeCompare(String(y.num))).map(a=>{const p=P(a.num);const sites=(a.sites||[]).filter(Boolean);sites.forEach(s=>{if(!siteAff.has(s))siteAff.set(s,a.num);});
    const cs=sites.map(s=>chIdx.get(s)).filter(Boolean);const conds=[...new Set(cs.map(c=>c.conducteur).filter(Boolean))];const chefs=[...new Set(cs.map(c=>c.chef).filter(Boolean))]; /* 10/12 (lot F) : le chef voit le compte de ses chantiers */
    const fait=cs.reduce((s,c)=>s+(c.faites!=null?+c.faites:(((ctx.stat&&ctx.stat(c.id))||{}).done||0)),0),total=cs.reduce((s,c)=>s+(+c.soudures||0),0);
    const lots=Array.isArray(p.lots)&&p.lots.length?p.lots.map(l=>({id:l.id,nom:l.nom,marche:+l.marche||0})):[{id:'L',nom:'Lot unique',marche:+a.montant||0}];
    return {code:a.num,nom:a.nom||a.num,client:a.client||'—',type:p.type||'marche',agence:a.secteur||sectOfNum(a.num)||'ouest',ca:byName.get(norm(a.charge))||null,cond:byName.get(norm(a.cdtx))||conds[0]||null,conds,chefs,
      statut:p.statut||(a.etat==='termine'?'termine':'en_cours'),travauxFinis:p.travauxFinis||null,termineLe:p.termineLe||null,pctAcompte:+p.pctAcompte||0,pctRG:+p.pctRG||0,caution:!!p.caution,avenants:+p.avenants||0,lots,
      avancement:total?{fait,total}:null,envoi:Object.assign({mode:'',dest:'',cedee:false},p.envoi||{}), /* 10/12 (lot F, Ethan : « l'envoi ne doit pas être mail par défaut ») : à choisir */sites,tva:tvaOf(a),_a:a};});
  /* heures = la navette (debours.js → heuresAffaire : pointages des chantiers de l'affaire, lundi → samedi), par personne et mois ; nv = dont non validées */
  const heures=[];affaires.forEach(af=>{if(!af.sites.length)return;let H;try{H=heuresAffaire({num:'af:'+af.code,sites:af.sites});}catch(e){console.warn('affaire : heures',af.code,e);return;}const idx={};
    H.rows.forEach(r=>{const k=r.p+'|'+r.ym;const o=idx[k]||(idx[k]={p:r.p,a:af.code,m:r.ym,h:0,nv:0});o.h+=r.h;if(!r.ok)o.nv+=r.h;});Object.values(idx).forEach(o=>{o.h=r2(o.h);o.nv=r2(o.nv);heures.push(o);
      if(!persIdx.has(o.p)){const x={id:o.p,nom:String(o.p).replace(/^l:/,'').split('@')[0],poste:'inconnu',agence:'',interim:false,genre:''};persIdx.set(o.p,x);personnes.push(x);}});});
  /* 14/12 (Ethan, Word factures L15 : « je prends un chef, je ne vois pas le chantier alors qu'il est pointé dessus ») : qui a pointé sur l'affaire */
  {const pt=new Map();heures.forEach(h=>{if(h.h>0){if(!pt.has(h.a))pt.set(h.a,new Set());pt.get(h.a).add(h.p);}});affaires.forEach(a=>{a.pointes=[...(pt.get(a.code)||[])];});}
  /* chantiers avec des heures mais sans affaire : ils ne vont dans aucun débours (écran de rattachement : lot C) */
  const libres=chantiers.filter(c=>!c.bureau&&!siteAff.has(c.id)).map(c=>c.id);const sansAffaire=[];
  if(libres.length){try{const H=heuresAffaire({num:'af:__sans',sites:libres});const bySite={},pts={};H.rows.forEach(r=>{bySite[r.site]=(bySite[r.site]||0)+r.h;if(r.h>0)(pts[r.site]=pts[r.site]||new Set()).add(r.p);});Object.keys(bySite).forEach(id=>{const c=chIdx.get(id)||{};sansAffaire.push({id,nom:c.nom||id,h:r2(bySite[id]),agence:c.secteur||'',pointes:[...(pts[id]||[])],chef:c.chef||null,cond:c.conducteur||null});});}catch(e){console.warn(e);}}
  /* dépenses : bons de commande engagés (envoyé, reçu, facturé ; montant de la facture s'il est saisi), notes de frais validées (TTC → HT avec la TVA de l'affaire),
     anciennes lignes « Débours » de l'affaire (Commerce, rien n'est perdu), dépenses saisies dans la fiche (registre afdep). imput = chantier | fg */
  const codeOf=site=>siteAff.get(site)||null;const affOf=code=>affaires.find(a=>a.code===code);const dep=[];const factBcOf=c=>r2(bonFactures(c).reduce((t,x)=>t+(+x.ht||0),0));const ndfLab=k=>(NDF_NATURES.find(n=>n[0]===k)||[k,k||'Note de frais'])[1];
  cmdAll().forEach(c=>{if(!c||c.deleted||!BC_COMPTE.includes(c.etat))return;const code=(c.affaire&&affOf(c.affaire))?c.affaire:codeOf(c.site);if(!code)return;
    const fb=factBcOf(c);const tot=r2(cmdTotal(c));dep.push({id:'bc:'+c.num,a:code,date:String(c.at||'').slice(0,10),nature:NAT_BC[c.typeDepense]||'divers',tiers:c.fournisseur||'—',lib:c.objet||('Bon de commande '+c.num),ht:fb>0&&(c.etat==='facturee'||fb>=tot*0.98)?fb:r2(bonMontant(c)),src:'bc',ref:c.num,site:c.site||null,fact:fb||null});}); /* 10/12 (lot F) : facturé = somme des factures rapprochées */
  /* 10/12 (Ethan : « les notes de frais c'est pas trop dans Affaire, sauf s'il y a des dépenses chantier validées : il faut classer la note de frais en dépense chantier et
     qu'elle devienne une dépense à part entière ») — une note validée CLASSÉE « dépense du chantier » entre au débours avec sa nature ; une note « hors chantier » (ou pas
     encore classée : repas, péage, hôtel, carburant…) va aux frais généraux de l'agence (agence du chantier, sinon de la personne). Notes classées avant le 10/12 : outillage
     → location (au chantier), le reste → FG. */
  const persSect=k=>{const p=people.find(x=>x.id===k);return p?((ctx.secteurDe&&ctx.secteurDe(p))||p.secteur||''):'';};
  dbAll().forEach(d=>{if(!d||d.deleted||!(d.etat==='valide'||d.etat==='rembourse'))return;const code=codeOf(d.site);const af=code?affOf(code):null;const ht=r2((+d.montant||0)/(1+((af?af.tva:20)||0)/100));
    const chantier=!!code&&(d.classe?d.classe==='chantier':d.nature==='outillage');const base={id:'ndf:'+d.id,date:String(d.date||'').slice(0,10),tiers:d.fournisseur||d.lieu||'—',lib:ndfLab(d.nature)+(d.commentaire?' · '+d.commentaire:''),ht,src:'note',ref:'NDF '+(d.name||String(d.key||'').replace(/^l:/,'')),par:d.key||null,site:d.site||null};
    if(chantier)dep.push(Object.assign(base,{a:code,nature:d.natureAff||NAT_NDF[d.nature]||'divers'}));
    else dep.push(Object.assign(base,{a:code||'',ag:af?af.agence:persSect(d.key),nature:NAT_NDF[d.nature]==='carbu'?'carbu':NAT_NDF[d.nature]==='conso'?'conso':'frais',imput:'fg'}));});
  affaires.forEach(af=>lignesOf(af._a).forEach(l=>{dep.push({id:'lig:'+af.code+':'+l.id,a:af.code,date:String(l.date||'').slice(0,10),nature:NAT_LIGNE[l.type]||'divers',tiers:l.fournisseur||'—',lib:l.lib||'',ht:r2(+l.montant||0),src:'saisie',ref:'',par:l.by||null,site:l.site||null});}));
  /* 10/12 (lot F) : une facture de la compta attribuée à un chantier sans bon → dépense du chantier (source « facture ») ; aux frais généraux → FG de l'agence ;
     chantier sans affaire → FG de son agence, marqué « hors affaire » (à rattacher). Les autres lignes = dépenses saisies dans la fiche. */
  regAll('afdep').forEach(x=>{if(!x)return;
    if(x.src==='facture'){const base={id:'cpt:'+x.id,date:String(x.date||'').slice(0,10),tiers:x.tiers||'—',lib:x.lib||'',ht:r2(x.ht),src:'facture',ref:x.ref||'',nature:x.nature||'divers',site:x.site||null};
      if(x.imput==='fg'){dep.push(Object.assign(base,{a:'',ag:x.ag||'',imput:'fg'}));return;}
      const code=(x.a&&affOf(x.a))?x.a:codeOf(x.site);if(code)dep.push(Object.assign(base,{a:code}));else dep.push(Object.assign(base,{a:'',ag:x.ag||(chIdx.get(x.site)||{}).secteur||'',imput:'fg',horsAffaire:true}));return;}
    if(x.a&&affOf(x.a))dep.push(Object.assign({},x,{ht:r2(x.ht)}));});
  /* 10/12 (lot F) : lignes de la compta (registre afcpt : seulement quand l'écran Factures fournisseurs l'a chargé) */
  const cptOk=regLoaded(CPT);const cpt=[],cptImports=[];let cptSections={};
  if(cptOk)regAll(CPT).forEach(r=>{const id=String(r.id);
    if(id.startsWith('m|'))Object.keys(r).forEach(k=>{const l=r[k];if(!l||typeof l!=='object'||!l.date)return;cpt.push({id:id+'/'+k,k,date:String(l.date).slice(0,10),piece:l.piece||'',tiers:l.tiers||'',lib:l.lib||'',ht:r2(l.ht),compte:l.compte||'',section:l.section||'',ref:l.ref||'',ag:l.ag||'',att:l.att||null,imp:l.imp||''});});
    else if(id.startsWith('i|'))cptImports.push(Object.assign({},r,{imp:id.slice(2)}));
    else if(id==='sec')cptSections=Object.fromEntries(Object.keys(r).filter(k=>k!=='id'&&r[k]&&typeof r[k]==='object').map(k=>[k,r[k]]));});
  cpt.sort((u,v)=>String(v.date).localeCompare(String(u.date))||String(u.piece).localeCompare(String(v.piece)));cptImports.sort((u,v)=>String(v.at).localeCompare(String(u.at)));
  /* réglages et saisies du module */
  const grilles=regAll('afgrille').filter(g=>g&&g.effet).map(g=>({effet:String(g.effet).slice(0,10),fgch:+g.fgch||0,fgst:+g.fgst||0,sin:+g.sin||0,part:Object.fromEntries(Object.entries(g.part||{}).filter(([k,v])=>v!==''&&v!==null&&isFinite(+v)).map(([k,v])=>[k,+v]))}));
  const natIdx=Object.fromEntries(regAll('afnature').map(n=>[n.id,n]));const natures=NATURES_DEF.map(n=>{const o=natIdx[n.id];return o?Object.assign({},n,{fg:!!o.fg,nom:o.nom||n.nom,compte:o.compte||n.compte}):Object.assign({},n);});
  const equipements=regAll('afequip').filter(e=>e&&e.nom).map(e=>({id:e.id,nom:e.nom,type:e.type||'',tauxJour:+e.tauxJour||0}));
  const factures=regAll('affac').filter(f=>f&&f.a&&affOf(f.a)).map(f=>Object.assign({},f,{fact:+f.fact||0,prod:+f.prod||0,rg:+f.rg||0})).sort((x,y)=>String(x.date).localeCompare(String(y.date)));
  /* 10/12 : bons de commande de chaque affaire (onglet de la fiche, repères du reporting) */
  const bdc=[];cmdAll().forEach(c=>{if(!c||c.deleted||!c.num)return;const code=(c.affaire&&affOf(c.affaire))?c.affaire:codeOf(c.site);if(!code&&!c.site)return;
    bdc.push({num:c.num,a:code,site:c.site||null,date:String(c.at||'').slice(0,10),fournisseur:c.fournisseur||'',objet:c.objet||'',ht:r2(cmdTotal(c)),factHt:bonFactures(c).length?factBcOf(c):(c.facture&&+c.facture.montant?r2(+c.facture.montant):null),nFact:bonFactures(c).length,etat:c.etat||'brouillon',valNom:(c.val&&c.val.aNom)||'',motif:(c.val&&c.val.motif)||'',par:c.by||''});});
  /* 10/12 : suivi de facturation enregistré dans le registre de l'affaire (AFD.ecrire.suivi) */
  const suivi={};affaires.forEach(af=>{const p=P(af.code);Object.keys(p).forEach(k=>{const m=/^(fs|fsav|fsr|fse)\|(\d{4}-\d{2})\|([^|]+)(?:\|(.+))?$/.exec(k);if(!m||p[k]==null)return;const S=suivi[m[2]]=suivi[m[2]]||{};const o=S[af.code+'/'+m[3]]=S[af.code+'/'+m[3]]||{etapes:{}};
    if(m[1]==='fs'&&m[4])o.etapes[m[4]]=p[k];else if(m[1]==='fsav')o.avoir=true;else if(m[1]==='fsr')o.rien=p[k];else if(m[1]==='fse'&&typeof p[k]==='object')o.envoi=p[k];});}); /* 14/12 : envoi / cédée choisis pour le mois */
  const reprise={},soldesOuverture={};affaires.forEach(af=>{const p=P(af.code);if(p.reprise)reprise[af.code]=p.reprise;if(p.solde&&(+p.solde.debours||+p.solde.heures))soldesOuverture[af.code]={date:p.solde.date||today,debours:+p.solde.debours||0,heures:+p.solde.heures||0};});
  /* mois affichés : du premier mois qui a des heures / dépenses / factures (12 au plus) jusqu'à ce mois */
  const ym=today.slice(0,7);const mois=[];{const set=new Set(heures.map(h=>h.m).concat(dep.map(d=>String(d.date).slice(0,7)),factures.map(f=>String(f.date).slice(0,7))).filter(m=>/^\d{4}-\d{2}$/.test(m)&&m<=ym));let m0=[...set].sort()[0]||ymAdd(ym,-2);if(m0<ymAdd(ym,-11))m0=ymAdd(ym,-11);for(let m=m0;m<=ym;m=ymAdd(m,1))mois.push(m);}
  Object.assign(AFD,{aujourdhui:today,moisFacturation:ymAdd(ym,-1),mois,agences,personas:[],postes:POSTES_AF,grilles,personnes,affaires,soldesOuverture,natures,equipements,etapes:ETAPES,etapesAvoir:ETAPES_AVOIR,motifsRien:MOTIFS,
    grandLivre:{},grandLivreOctobre:null,heures,depenses:dep,factures,suivi,bdc,planning:{},reprise,sansAffaire,pret:true,moi,
    chantiers:chantiers.filter(c=>c&&!c.bureau).map(c=>({id:c.id,nom:c.nom||c.id,secteur:c.secteur||'',a:codeOf(c.id)})),cpt,cptCharge:cptOk,cptImports,cptSections,secCle}); /* 10/12 (lot F) : chantiers (attribution d'une facture), factures fournisseurs */
  /* agence affichée : celle choisie, sinon le secteur de la personne, sinon la première qui a des affaires */
  const AF=window.AF;const mine=(ctx.mySecteur&&me&&ctx.mySecteur(me))||'';const ok=id=>id==='*'||agences.some(a=>a.id===id);
  /* 10/12 (lot F, Ethan : « je vois que les projets du sud-ouest parce que je suis sud-ouest, mais moi comme le DG je dois tout voir ») : « Toutes les agences » d'office pour
     l'administrateur, la direction, le responsable des opérations et la facturation ; un responsable d'exploitation ou de secteur part de son secteur (les autres d'un clic) */
  const tous=!!(me&&(me.admin||POSTE_FAM[me.poste]==='direction'||me.poste==='resp_operations'||role==='fact'));
  /* 14/12 (Ethan, Word factures L16 : « un responsable d'exploitation ne doit voir que son secteur ») : trois périmètres —
     tous (administrateur, direction, resp. des opérations, facturation : « Toutes les agences » d'office, une agence au choix) ;
     secteur (resp. d'exploitation, resp. de secteur : son secteur, sans choix) ; perso (chargé d'affaires, conducteur, chef : ses affaires / ses chantiers, toutes agences) */
  if(moi.perimetre==='perso')AF.etat.agence='*';
  else if(moi.perimetre==='secteur')AF.etat.agence=mine&&ok(mine)?mine:'?';
  else if(AGENCE&&ok(AGENCE))AF.etat.agence=AGENCE;else if(!AF.etat.agence||!ok(AF.etat.agence)||AF.etat.agence==='?')AF.etat.agence='*';
  if(!AF.etat.moisFact||!AFD.mois.includes(AF.etat.moisFact))AF.etat.moisFact=AFD.moisFacturation; /* 14/12 : le mois choisi dans « Facturation du mois » reste (avant : remis au mois dernier à chaque affichage) */
  return AFD;}
/* ── le module (branché par modules.js) : l'onglet Affaire s'ouvre dessus (espace.js → vAffaire) ── */
function html(me,ctx){cssAffaire();bridge(ctx);try{rafraichir(ctx);}catch(e){console.warn('affaire',e);return `<div class="card"><div class="eq-s">Module Affaire : erreur de lecture des données (${esc(e&&e.message||e)}).</div></div>`;}
  try{return window.AF.html();}catch(e){console.warn('affaire',e);return `<div class="card"><div class="eq-s">Module Affaire : erreur d'affichage (${esc(e&&e.message||e)}).</div></div>`;}}
export default {id:'af',hub:'affaire',
  pageHTML(me,ctx){hook(ctx);return html(me,ctx);},
  xview(k,me,ctx){hook(ctx);const parts=String(k||'').split(':');const AF=window.AF;if(parts[0]==='fiche'&&parts[1]){AF.etat.route={page:'fiche',code:parts.slice(1).join(':')};AF.etat.ficheOnglet='debours';}else if(parts[0])AF.etat.route={page:parts[0]};return html(me,ctx);},
  racine(){try{window.AF.etat.route={page:'reporting'};}catch(e){}},
  act(v,el,me,ctx){hook(ctx);const i=String(v).indexOf('|');const k=i<0?v:v.slice(0,i),arg=i<0?'':v.slice(i+1);if(k==='fiche'&&arg){ctx.go('x:af:fiche:'+arg);return;}if(k==='page'){ctx.go('x:af:'+arg);}},
  codeDuChantier(site){try{if(!CTX)return null;rafraichir(CTX);const a=AFD.affaires.find(x=>(x.sites||[]).includes(site));return a?a.code:null;}catch(e){return null;}},
  /* 23/12 : l'affaire du chantier, et si la personne peut ouvrir sa fiche (le chargé d'affaires n'ouvre que les siennes) */
  affaireDuChantier(site,ctx){try{if(ctx)hook(ctx);if(!CTX)return null;rafraichir(CTX);const L=AFD.affaires.filter(x=>(x.sites||[]).includes(site));if(!L.length)return null;const a=L.find(x=>window.AF.visible(x))||L[0];return {code:a.code,ouvrable:!!window.AF.visible(a),ca:a.ca?window.AF.nomPers(a.ca):''};}catch(e){return null;}}
};
