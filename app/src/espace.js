// espace.js — « MON ESPACE » et « ENTREPRISE » (hors chantier) : import de la maquette maquette_equipe.html validée par Ethan (09/10/2026), branchée sur les vraies données.
// Sections reprises telles quelles de la maquette (gabarits de chaînes, classes eq-, logique métier) ; ce qui change :
//   · DATA est RECONSTRUIT à chaque rendu depuis l'appli (comptes et droits d'acces.js, chantiers connus, fiche « people » du serveur, pointages) — plus de fausses données ;
//   · les droits sont ceux de l'appli (acces.js), l'administrateur ne pointe pas pour autant ;
//   · tout ce qui se modifie est ENREGISTRÉ (sql/espace_v1.sql) : avatar et contact d'urgence → table people (par partie), pointages → table pointages ;
//     hors connexion, tout est gardé dans l'appareil (kv) et renvoyé à la reconnexion ;
//   · les sources pas encore branchées (tâches, binômes, stock et engins du chantier, planning, météo, productions, demandes) sont à null → la carte ne s'affiche pas,
//     au lieu d'inventer des données (lots suivants : planning + météo, productions, validation en deux temps, habilitations RH).
// Kit avatar : src/avatar.js (repris tel quel). Enveloppe avModele() : pas de médaille d'ancienneté hors travail (règle SCR, à reporter dans le kit).
import {LOGO_PNG} from './charte.js'; // 08/12 (lot C) : le planning imprimé porte le logo SCR
import {icone as icoMod} from './icones.js'; /* 01/11 soir (identité Tracé, étape 2) : icônes des modules de la charte */
import {avatarModele,avatarSVG,avatarMedaillon,EditorLogic} from './avatar.js';
import {POSTES_DEF,FAM_COLOR,POSTE_FAM} from './acces.js';
import {docsFor,docsTodo,docsListHTML,docOpen,docsAdminHTML,docAdminOpen,docNewOpen,docsLateHTML,docsAll,docById,KINDS as DOC_KINDS,docTaskInfo,docDueShort,docDue,docsLatePeople} from './docs.js'; // documents d'entreprise à lire et signer (nuit 09→10/10) ; 19/10 (QF) : échéances partout, retards de l'équipe
import {qhsTodo,qhsMyKey,qhsRecapHTML,qhsTriggerOpen,qhsRuns} from './qhs.js'; // quart d'heure sécurité (10/10)
import {controlesOf,controleNC,controleReportHTML} from './accueil.js'; // contrôles chantier : suivi direction (10/10)
import {affView,affAct,affInput,affAll,affState,calcAffaire,factTotaux,affFiles,affEstImportee,affSet,affPerim} from './affaires.js';
import {dpgfFile} from './commerce.js'; // 13/10 : le dossier de A à Z // volet commerce (nuit 09→10/10)
import {flotteView,flotteAct,flotteInput,vehAll,vehAlertes,vehDe,monVehiculeHTML,flottePhoto} from './flotte.js'; // parc véhicules (nuit 09→10/10)
import {avecGarde} from './garde.js'; /* 23/12 */
import {cmdView,cmdAct,cmdInput,dbListHTML,dbTodo,dbDe,cmdAll,dbAll,cmdState,cmdTotal,bdcAValider,bdcPlafLoad,bdcPourMoi} from './commandes.js'; // bons de commande & débours (nuit 09→10/10)
import {GD_CAS,GD_RAPPELS,GD_CYCLE,gdCase,gdSemaine,gdDetenteIdx,kmRoute,minutesRoute,anciennete,palierDuMois,isFerie,GD_RETDAY,gdJours as gdJoursRH} from './rh.js'; // grands déplacements, ancienneté
import {distLL} from './geo.js';
import {initPointageUI,ptBande,ptPanneau,ptPlein,ptEtat,ptCss,routeDefaut,ROUTE_MAX} from './pointage_ui.js'; /* 23/12 : le pointage à part (bande + plein écran), route entre deux chantiers */
import {buildNavette,navetteSheet,NAV_STYLES,navWeeks,inIDF,addDay as navAddDay,CPT_H,reportBalance,HEBDO_MAX,lisserSemaine,ETAT_LISSE,gdSplitWeek} from './navette.js'; // 13/10 : navette de paie au format SCR (feuille d'heures récapitulative mensuelle)
import {makeStyledXlsx,makeXlsx,openXlsx} from './xlsx.js';
import {compteurTimeline,moisCompteurs,parseSoldes,splitPaste,navEnd,ymOfNavEnd,snapSolde,mondayOf as cptMonday,IMPORT_COLS as CPT_IMPORT_COLS,IMPORT_COLS_J as CPT_IMPORT_COLS_J,K125,K150,KREP} from './compteurs.js'; // 13/10 (f) : compteur d'heures majoré + plafond, à reporter ×1,5, import des soldes
import {regAll,regSet,regLoad,regGet,regReload,regDelete,regPurge,regRattrape} from './reg.js';
import {rgpdHTML,rgpdExport} from './rgpd.js'; /* 26/11 : « 🔒 Tes données dans Tracé » */ // 12/10 : personnes provisoires créées depuis le planning (registre « prov »), agenda de l'encadrant (« agenda »)
import {ptseqDash} from './ptseq.js'; // 20/10 (lot PA) : checklist du Bureau — points de contrôle (vannes sans état, points sans photo)
import {dossierDash} from './dossier.js'; // 31/10 (lot DX) : checklist du Bureau — Dossier = pièces obligatoires (« 5 / 8 »)
import {magPersBadge,magMineHTML,magHubRow,magPersCard} from './magasin2.js'; // 19/10 (lot MG) : pastilles « 📦 commandes au dépôt » dans le planning (cartes de personnes, Ta semaine), compteur du hub du chef, fiche de personne
import {vehPersCard,vehHubRow} from './reception.js'; // 20/10 (lot VM) : fiche de personne (ses véhicules, ses déclarations), ligne « Véhicules : mouvements » du hub des responsables (via reception.js : entrée du cycle reception ↔ reception2)
import {piInit,piPlan,piAct,piFilter,piDemain,piProd,piEtapes,piAnomalies,piAnoHTML,piTrace,piMesPointages,piSaisieHTML} from './pilotage.js'; // 31/10 (lot PI) : Pilotage V1 — planning simplifié, « Demain », production par équipe (tableau, A4), états / anomalies / trace du pointage
import {CAL_OPS,PREST_LABEL} from './hydro.js';import {isTS as modEstTS} from './modifs.js'; /* 23/12 : checklist du Bureau */
import {moduleOn} from './paliers.js'; /* 23/12 : modules de l'entreprise (où s'ouvrent les bons de commande) */
import {cadOn,cadLoad,cadCtxAvatar,cadTexteKit,cadCardHTML,cadDroite,cadCell,cadEquipe,cadAdminHTML,cadAct,cadInput,cadFigeSoon,cadFige,cadFigeStop,cadFigeEtat,cadWeek,cadMoi,cadBilan,cadRefCur,cadTest} from './cadence_ui.js'; // 16/11 (lot CA) : cadence — heures débloquées par la production (cadences de la base de prix) face aux heures pointées, étincelles et paliers de l'avatar
import {premiumOn} from './premium.js'; // 04/12 : cadre commun des modules (essai, avec l'habillage premium)
import {prixBase} from './chiffrage.js'; // 16/11 (lot CA) : la base de prix, pour publier les cadences (Commerce → Base de prix)
let A=null;               // API fournie par app.js : state, accounts(), sites(), rights(acc), current(), sync, kv, toast, openSite, userName
let ROOT=null;            // conteneur du rendu (#homeBody)
let DATA=null;            // données du rendu courant (voir buildData)
let PEOPLE={};            // clé personne (e-mail) → fiche people {avatar, urgence, tel, entree, contrat, habs, docs, compteurs}
let POINTAGES=[];         // lignes {p, d, site, events, status, val, corr}
let PENDING=[];           // écritures en attente de réseau [{kind:'people',key,part,value}|{kind:'pt',row}]
let LOADED=false;
let ACC_CACHE=null;      // dernière liste de comptes connue (kv), pour l'annuaire hors connexion
const FAM_LABEL={direction:'Direction',encadrement:'Encadrement',terrain:'Terrain',support:'Support',exterieur:'Extérieur'};
const PICTO={gerant:'🔑',dir_adjointe:'🔑',dir_technique:'📐',resp_secteur:'🧭',resp_exploitation:'⭐',resp_operations:'⭐',conducteur:'📋',chef:'🦺',referent_dh:'📡',soudeur:'⚡',tuyauteur:'🔧',manchonneur:'🧪',activites_specifiques:'🧰',chauffeur_engin:'🚜',autre:'🧰',resp_rh:'🗂️',assist_rh:'🗂️',charge_dev_rh:'🗂️',resp_admin_fin:'🧾',resp_commercial:'🤝',charge_affaires:'🤝',resp_flotte:'🚚',referent_magasin:'📦',visiteur:'👤'};
const POSTES_ESP=Object.fromEntries(POSTES_DEF.map(([k,label,fam])=>[k,{label,fam,picto:PICTO[k]||'👤'}])); // déjà rangé par famille : direction, encadrement, terrain, support, extérieur
const FAMILLES_ESP=Object.fromEntries(Object.keys(FAM_LABEL).map(k=>[k,{label:FAM_LABEL[k],couleur:FAM_COLOR[k]}]));
// poste de l'appli (22) → poste du kit (8). « Activités spécifiques RCU » et « Aide de chantier » : tenue terrain sans récompense (chef) — hypothèse à confirmer. Visiteur : pas d'avatar.
const AVATAR_POSTES={soudeur:'soudeur',tuyauteur:'tuyauteur',manchonneur:'manchonneur',chauffeur_engin:'chauffeur',chef:'chef',activites_specifiques:'chef',autre:'chef',conducteur:'conducteur',
  resp_secteur:'responsable',referent_dh:'conducteur',resp_exploitation:'responsable',resp_operations:'responsable',gerant:'responsable',dir_adjointe:'responsable',dir_technique:'responsable',
  resp_rh:'bureau',assist_rh:'bureau',charge_dev_rh:'bureau',resp_admin_fin:'bureau',resp_commercial:'bureau',charge_affaires:'bureau',resp_flotte:'bureau',referent_magasin:'bureau'};
/* 14/10 nuit (passeport de prévention) : formations et habilitations génériques (intitulés réglementaires), durée de validité usuelle en années (ans), postes concernés ;
   les clés existantes sont gardées (données déjà saisies) ; chef : AIPR encadrant (au lieu de l'AIPR opérateur) */
const HAB_TYPES={qs141:{label:'QS 141 TIG',ans:2},qs111:{label:'QS 111 électrode',ans:2},r482:{label:'CACES R482 engins',ans:10},r489:{label:'CACES R489 chariot',ans:5},r486:{label:'CACES R486 nacelle',ans:5},aipr:{label:'AIPR opérateur',ans:5},helec:{label:'Habilitation électrique',ans:3},sst:{label:'SST',ans:2},hauteur:{label:'Travail en hauteur',ans:3},permis:{label:'Permis B',ans:15},vm:{label:'Visite médicale',ans:5},btp:{label:'Carte BTP'},
  aipr_enc:{label:'AIPR encadrant',ans:5},vm_sir:{label:'Suivi médical renforcé (SIR)',ans:2},autoconduite:{label:'Autorisation de conduite'},elingage:{label:'Élingage et arrimage'},manchonnage:{label:'Techniques de manchonnage'},diiso:{label:'Diisocyanates (REACH)',ans:5},tranchee:{label:'Travail en tranchée, blindages'},catec:{label:'Espaces confinés (CATEC)',ans:3},permis_be:{label:'Permis remorque (BE / B96)',ans:15}};
const HAB_REQ={soudeur:['qs141','aipr','sst','hauteur','vm','btp'],tuyauteur:['aipr','hauteur','vm','btp'],manchonneur:['aipr','helec','elingage','manchonnage','diiso','vm','btp'],chauffeur_engin:['r482','aipr','autoconduite','vm_sir','vm','btp'],chef:['aipr_enc','sst','helec','permis','vm','btp'],conducteur:['aipr','vm','btp'],activites_specifiques:['vm','btp'],referent_magasin:['permis','permis_be','vm'],_defaut:['vm']};
const CONFIG={recompenses:true,seuilEcheance:90,seuilChef:30}; /* 14/10 nuit : « à renouveler » sous 90 jours (passeport de prévention ; avant : 60) */
// clé « personne » : e-mail en minuscules (stable entre invitation et compte), sinon l'identifiant du compte (personnages de démo hors connexion)
export const personKey=acc=>acc?((acc.email||'').toLowerCase()||String(acc.id||'')):'';
const splitName=a=>{if(a.prenom||a.nom)return [a.prenom||'',a.nom||''];const t=String(a.name||a.email||'?').trim().split(/\s+/);return [t[0]||'?',t.slice(1).join(' ')];};
const S={tab:'moi',sub:'moi',fiche:null,avVue:null,planSem:undefined,planJour:null,plWeek:undefined,plSel:null,plSect:undefined,plEnc:false,plEdit:null,plAutres:false,per:{mode:'sem',k:0,m:''},semOpen:{},entVue:'travail',valMode:'jour',valJour:null,valPers:null,corr:null,edit:false,q:'',fFam:'',fSite:'',habF:'traiter',open:{}};
export function initEspace(api){A=api;piInit();espaceExt({id:'cad',act:(v)=>{cadAct(cadX(),v,prixBase()).catch(e=>console.warn(e));},input:(champ,el,me,ctx,type)=>{if(type==='change')cadInput(cadX(),champ,el);}}); /* « change » seulement : pas de redessin pendant la frappe */ /* 16/11 (lot CA) : boutons et réglages de la carte « Cadences de production » (data-act="x" data-v="cad|…", data-xin="cad|…") */}
const featOn=k=>!(A&&A.feat)||A.feat(k); /* 30/10 (lot 2910h) : option visible pour la personne courante (paliers.js) ; sans l'API : oui */
const EXTS=()=>EXT.filter(m=>!m.feat||featOn(m.feat)); /* modules branchés, hors ceux d'une option cachée */
/* ═══ 14/10 nuit — MODULES BRANCHÉS (magasin, réception véhicule, accueil RH / passeport…) : chaque module s'enregistre ici sans toucher au cœur.
   m = {id, kinds:[registres à charger], moiSubs(me,ctx)→[[clé,libellé,nBadge,rouge]], view(sub,me,ctx)→html|null (sous-onglets de Moi),
        xview(clé,me,ctx)→html|null (sous-vue « x:<id>:<clé> » d'un hub, avec retour), hub:'parc'|'entreprise'|…, parcSeg(seg,me,ctx,bar)→html|null,
        hubRows(tab,me,ctx)→[html], tasks(me,ctx)→[notifs « À faire »], gate(me,ctx)→html|null (écran bloquant avant l'accueil — plus utilisé depuis le 19/10), banner(me,ctx)→html (carte NON bloquante en tête de l'accueil),
        act(v,el,me,ctx) (data-act="x" data-v="<id>|…"), input(champ,el,me,ctx,type) (data-xin="<id>|<champ>") } */
const EXT=[];
export function espaceExt(m){if(m&&m.id&&!EXT.some(x=>x.id===m.id)){EXT.push(m);if(m.kinds&&A)regLoad(m.kinds).catch(()=>{});}}
const extCtx=me=>({me,perim:t=>perim(me,t), /* 23/12 : périmètre (secteur, chantiers) */render:()=>render(),toast:t=>A.toast&&A.toast(t),ext:id=>EXTS().find(m=>m.id===id)||null, /* 10/11 soir : un module peut en appeler un autre (compte chantier → Affaire) */can:p=>can(me,p),canDe:(pers,r)=>{try{return !!pers&&can(pers,r);}catch(e){return false;}}, /* 04/12 : droits d'une AUTRE personne (circuit des congés) */viewing:()=>viewing(),people:(DATA&&DATA.personnes)||[],sites:((DATA&&DATA.chantiers)||[]).filter(c=>!c.bureau&&!c.etude).map(c=>({id:c.id,name:c.nom})),go:k=>goX(k),sub:k=>goSub(k),api:A,personKey,nomC,...m3dCtx(),
  bdc:{peut:()=>!viewing()&&(can(me,'achats.bdc')||me.admin),ouvrir:num=>{const cs=cmdState();cs.cur=num;cs.tab='cmdfiche';goX('cmd');},nouveau:code=>{const cs=cmdState();cs.tab='cmd';cmdAct('new|'+(code||''),null,cmdCtx(me));goX('cmd');},nAVal:()=>{try{return bdcAValider(me,cmdCtx(me)).length;}catch(e){return 0;}},charger:()=>bdcPlafLoad().then(ch=>{if(ch)render();}).catch(()=>{})}, /* 10/12 : les bons de commande depuis Tracé Affaire (fiche du chantier) */
  act:(a,v)=>{const f=ACT[a];if(!f)return false;if(!DATA)DATA=buildData();f(v,null);return true;}, /* 10/11 nuit (Tracé Flotte) : un module déclenche une action existante de l'appli (assistants de véhicule, fiche…) depuis une fenêtre */
  flotteAncien:()=>flotteView(flCtx(me)),
  rhPeut:k=>rhPeut(me,k),rhVue:(k,opt)=>rhVueHTML(me,k,opt),rhAVal:()=>{try{if(!rhPeut(me,'rapport'))return 0;return rapportSemaine(-1).rows.reduce((x,r)=>x+(r.att>0?1:0),0);}catch(e){return 0;}} /* pastille de l'ancienne ligne « Variables de paie » : personnes dont des heures de la semaine dernière restent à valider */}); /* 19/11 nuit : grands déplacements, compteurs d'heures et rapport de paie affichés DANS le module RH */
const extSubs=me=>EXTS().flatMap(m=>{try{return (m.moiSubs&&m.moiSubs(me,extCtx(me)))||[];}catch(e){console.warn(e);return [];}});
/* 07/11 nuit (Monde 3D, Labo — src/monde.js) : ce dont les scènes 3D ont besoin (lecture seule, sauf le bureau personnalisé et l'attente d'une affaire) */
function m3dCtx(){return {chantiers:(DATA&&DATA.chantiers)||[],planDe:(id,d)=>{try{return DATA?planDe(id,d):[];}catch(e){return [];}},today:()=>DATA?DATA.today:todayIso(),secteurDe:p=>{try{return secteurDe(p);}catch(e){return '';}},mySecteur:p=>{try{return mySecteur(p);}catch(e){return '';}},SECTEURS,
  avSVG:(p,t)=>{try{return KIT?avatarSVG(avM(p,'travail').cfg,t):null;}catch(e){return null;}},avCfg:p=>{try{return KIT?avM(p,'travail').cfg:null;}catch(e){return null;}},famOf:p=>POSTE_FAM[p.poste]||'terrain',posteLabel:p=>(POSTES_DEF.find(d=>d[0]===p.poste)||[])[1]||p.poste||'',
  peopleData:k=>PEOPLE[k]||{},stat:id=>{try{return A.siteStat?A.siteStat(id):null;}catch(e){return null;}},spaces:(()=>{try{const me=pers(S.me);return me?spacesFor(me,true).map(x=>({k:x.k,t:x.t,n:x.n||0,go:x.go})):[];}catch(e){return [];}})(),savePart:(k,part,v)=>savePeoplePart(k,part,v),affaires:()=>{try{return affAll();}catch(e){return [];}},affSet:(n,patch)=>affSet(n,patch)};}
const m3dTop=(tab,me)=>EXTS().map(m=>{try{return m.hubTop?m.hubTop(tab,me,Object.assign(extCtx(me),{row:hubRow}))||'':'';}catch(e){console.warn(e);return '';}}).join('');
const m3dAccueil=(me,o)=>{for(const m of EXTS()){if(!m.accueil)continue;try{const r=m.accueil(me,extCtx(me),o);if(r&&typeof r==='object')return r;}catch(e){console.warn(e);}}return null;}; /* 23/12 : « Demander du matériel » (demandes.js) rend une carte, pas une scène : elle ne prend plus la place du bureau 3D */
/* ── DATA : l'état de l'appli, dans la forme attendue par les gabarits de la maquette ── */
function buildData(){
  const now=new Date();const today=TODAY();const nowHM=pad(now.getHours())+':'+pad(now.getMinutes()); /* TODAY() : date du jour, ou date figée par un test */
  const live0=A.accounts();const live=live0&&(live0.length||A.state.cloudUser)?live0:null; /* 08/12 (lot C) : hors connexion (démo), une liste de comptes VIDE (Administration ouverte sans serveur) ne vide plus l'annuaire : les personnages restent (Organisation, RH) */
  if(live&&live.length&&live!==ACC_CACHE){ACC_CACHE=live;kvSet('trace:accountsCache',live.map(a=>Object.assign({},a)));} /* liste des comptes gardée pour le hors-connexion (annuaire) */
  const accs=(live||ACC_CACHE||(A.state.cloudUser?[]:A.personas())).concat(A.state.sandbox&&A.state.cloudUser?A.personas():[]).filter(a=>a&&a.poste!=='visiteur'&&(a.active!==false||a.invite)); /* bac à sable (10/10) : les personnages de démo s'ajoutent aux vrais comptes */
  const cur=A.current();if(cur&&cur.poste!=='visiteur'&&!accs.some(a=>personKey(a)===personKey(cur)))accs.push(cur); /* la personne connectée est toujours là, même avant la liste des comptes */
  provAll().forEach(p=>{if(!accs.some(a=>personKey(a)===personKey(p)))accs.push(p);}); /* 12/10 : « raccourci rapide » — une personne créée depuis le planning (sans compte encore) se place comme les autres ; un administrateur finalise l'accès */
  const personnes=accs.map(a=>{const key=personKey(a);const x=PEOPLE[key]||{};const [prenom,nom]=splitName(a);
    return {id:key,acc:a.id,prenom,nom,email:a.email||'',tel:x.tel||a.tel||'',poste:POSTES_ESP[a.poste]?a.poste:'autre',type:a.type||'salarie',admin:!!a.admin,active:a.active!==false,invite:!!a.invite,prov:!!a.prov,agence:a.agence||'',sites:a.sites||null,rights:a.rights||{},
      entree:x.entree||null,contrat:x.contrat||null,urgence:x.urgence||null,secteur:x.secteur||a.secteur||null,adresse:x.adresse||null,emploi:x.emploi||null,_acc:a};});
  const seen=new Set();const uniques=personnes.filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;});
  const chantiers=(A.sites()||[]).filter(c=>!c.etude).map(c=>({id:c.id,nom:c.name||c.id,ville:c.ville||'',soudures:+c.nw||0,faites:c.faites!=null?+c.faites:undefined,chef:c.chef||null,conducteur:c.conducteur||null,secteur:c.secteur||null,ll:c.ll||null})).concat([{id:'siege',nom:'Siège',ville:'Bureau',bureau:true}]);
  const affectations={};uniques.forEach(p=>{if(p.type==='interim'&&Array.isArray(p.sites)&&p.sites.length&&chantiers.some(c=>c.id===p.sites[0]))affectations[p.id]=p.sites[0];});
  const habilitations=[];const avatars={},avatarCompteurs={},documents={};
  uniques.forEach(p=>{const x=PEOPLE[p.id]||{};(x.habs||[]).forEach(h=>habilitations.push(Object.assign({p:p.id},h)));avatars[p.id]=x.avatar||{};avatarCompteurs[p.id]=x.compteurs||{};documents[p.id]=x.docs||[];});
  return {get today(){return todayLive();},get now(){return nowLive();}, /* 01/11 soir (relevé du tournage : « écran ouvert à 7 h 04, « Commencer » touché à 7 h 28 → pointé 7 h 04 ») : DATA n'est recalculé que quand les données changent → l'heure et le jour étaient FIGÉS au dernier calcul. Ils sont lus en direct, au moment du geste (pointage, pause, reprise, fin, validation, correction). */config:CONFIG,familles:FAMILLES_ESP,postes:POSTES_ESP,chantiers,personnes:uniques,inconnus:{},affectations,planning:planVisible(planningAff(),(()=>{try{const c=A.current();const k=c?personKey(c):'';return uniques.find(p=>p.id===k)||null;}catch(e){return null;}})(),chantiers,uniques) /* 24/11 : semaines à venir non publiées cachées aux compagnons */,meteo:meteoData(),
    habTypes:HAB_TYPES,habRequises:HAB_REQ,habilitations,pointages:POINTAGES,demandes:null,taches:null,stock:null,engins:null,agenda:null,equipes:null,
    get productions(){if(this._prod===undefined)this._prod=prodFromNets(uniques);return this._prod;}, /* 04/12 (navigation plus rapide) : la production (toutes les soudures de tous les chantiers) n'est calculée que par les écrans qui la lisent, une fois par rendu */
    avatarPostes:AVATAR_POSTES,avatars,avatarCompteurs,documents};
}
/* ── Enregistrement : fiche personne par partie, pointages ; hors connexion → en attente ── */
async function kvSet(k,v){try{await A.kv.set(k,v);}catch(e){}}
async function flushPending(){if(!PENDING.length||!A.state.cloudUser)return;const rest=[];const list=PENDING.slice();
  for(let i=0;i<list.length;i++){const w=list[i];let ok=false,stop=false;try{if(w.kind==='people'){if(!w.key.includes('@')){ok=true;}else{const r=await A.sync.setPeoplePart(w.key,w.part,w.value);ok=!!r.ok;if(!ok&&r.missing){A.toast('Serveur : passe le SQL sql/espace_v1.sql (fiche personne)');stop=true;}
        else if(!ok&&w.part==='compteurs'&&/réservé|compte inactif/i.test(String(r.error||''))){ok=true;cadFigeStop();} /* 16/11 (lot CA) : ce compte n'a pas le droit d'écrire les compteurs (serveur) → on n'insiste pas, un autre responsable figera la semaine */}}
      else if(w.kind==='pt'){const r=await A.sync.setPointage(w.row);ok=!!r.ok;}
      else if(w.kind==='plan'){const r=await A.sync.setPlanning(w.week,{aff:w.patch});ok=!!r.ok;if(!ok&&r.missing){A.toast('Serveur : passe le SQL sql/espace_v2.sql (planning)');stop=true;}if(ok&&r.row&&r.row.data&&!list.some(x=>x!==w&&x.kind==='plan'&&x.week===w.week)){PLANNING[w.week]={aff:Object.assign({},r.row.data.aff||{},localAff(w.week))};kvSet('trace:planning',PLANNING);}}}catch(e){console.warn(e);}
    if(stop){rest.push(...list.slice(i));break;} /* fonction serveur absente : tout le reste attend, rien n'est perdu */
    if(!ok)rest.push(w);}
  PENDING=rest.concat(PENDING.filter(w=>!list.includes(w))); /* + ce qui a été ajouté pendant l'envoi */kvSet('trace:espacePending',PENDING);}
function savePeoplePart(key,part,value){const x=PEOPLE[key]||(PEOPLE[key]={});x[part]=value;kvSet('trace:people',PEOPLE);
  if(!String(key).includes('@'))return; /* personnage de démo : appareil seulement */
  PENDING=PENDING.filter(w=>!(w.kind==='people'&&w.key===key&&w.part===part));PENDING.push({kind:'people',key,part,value});kvSet('trace:espacePending',PENDING);
  clearTimeout(flushT);flushT=setTimeout(()=>flushPending().catch(e=>console.warn(e)),700);}
let flushT=null;
/* 16/11 (lot CA) : compteurs d'une personne (semaines de cadence figées) — FUSION par clé, sur l'appareil comme au serveur (people_set_part fusionne « compteurs ») : on n'envoie que les semaines qui changent */
function saveCompteurs(key,patch){const x=PEOPLE[key]||(PEOPLE[key]={});x.compteurs=Object.assign({},x.compteurs||{},patch);kvSet('trace:people',PEOPLE);
  if(!String(key).includes('@'))return; /* personnage de démo : appareil seulement */
  const w=PENDING.find(q=>q.kind==='people'&&q.key===key&&q.part==='compteurs');if(w)w.value=Object.assign({},w.value||{},patch);else PENDING.push({kind:'people',key,part:'compteurs',value:Object.assign({},patch)});kvSet('trace:espacePending',PENDING);
  clearTimeout(flushT);flushT=setTimeout(()=>flushPending().catch(e=>console.warn(e)),700);}
function savePointage(row){(row.val||[]).forEach(v=>{if(v&&v.by&&!v.n)v.n=nivDe(pers(v.by));}); /* 07/12 nuit (lot C) : le niveau de chaque validation (1 visa chef, 2 conducteur, 3 définitive) */const i=POINTAGES.findIndex(x=>x.p===row.p&&x.d===row.d);if(i>=0)POINTAGES[i]=row;else POINTAGES.push(row);kvSet('trace:pointages',POINTAGES);
  if(!String(row.p).includes('@'))return;const clean={p:row.p,d:row.d,site:row.site||null,events:row.events||[],status:row.status||'declare',val:row.val||[],corr:row.corr||null};
  PENDING=PENDING.filter(w=>!(w.kind==='pt'&&w.row.p===row.p&&w.row.d===row.d));PENDING.push({kind:'pt',row:clean});kvSet('trace:espacePending',PENDING);
  clearTimeout(flushT);flushT=setTimeout(()=>flushPending().catch(e=>console.warn(e)),700);}
/* 26/11 (RGPD) — « 🔒 TES DONNÉES DANS TRACÉ » : la page d'information (rgpd.js), ouverte depuis Ta fiche, l'accueil (une fois), Documents, l'annuaire de l'entreprise
   et la carte de pointage ; « ⬇ Télécharger mes données » = ce que l'appareil a de la personne (fichier JSON). */
const rgpdLuK=me=>'trace:rgpdLu:'+(me&&me.id||'');
const rgpdLu=me=>{try{return !!localStorage.getItem(rgpdLuK(me));}catch(e){return true;}};
function rgpdMesDonnees(me){const k=String(me.id||'').toLowerCase();const mine=id=>String(id||'').toLowerCase().split('|')[0]===k;const R=kind=>{try{return regAll(kind)||[];}catch(e){return [];}};
  const pts=POINTAGES.filter(x=>String(x.p).toLowerCase()===k).map(x=>({jour:x.d,chantier:x.site?(site_(x.site).nom||x.site):null,evenements:(x.events||[]).map(e=>Object.assign({},e)),etat:x.status,validations:x.val,correction:x.corr}));
  const fiche=Object.assign({},PEOPLE[me.id]||{});
  const reg={};const pick=(kind,f)=>{const L=R(kind).filter(f);if(L.length)reg[kind]=L;};
  pick('rhabs',x=>String(x.p||x.pKey||'').toLowerCase()===k);pick('rhdem',x=>String(x.p||x.key||'').toLowerCase()===k);pick('navliss',x=>String(x.p||'').toLowerCase()===k);pick('navchoix',x=>String(x.p||'').toLowerCase()===k);
  pick('accident',x=>String(x.byKey||'').toLowerCase()===k||(Array.isArray(x.who)&&x.who.some(w=>String(w).toLowerCase()===k)));pick('agenda',x=>String(x.p||'').toLowerCase()===k);
  pick('docsig',x=>String(x.key||'').toLowerCase()===k);pick('qhsig',x=>String(x.key||'').toLowerCase()===k);pick('magdem',x=>String(x.key||x.by||'').toLowerCase()===k);
  pick('vrec',x=>String(x.conducteurKey||'').toLowerCase()===k);pick('rhpv',x=>String(x.p||x.pKey||'').toLowerCase()===k);pick('rhform',x=>String(x.p||'').toLowerCase()===k);pick('rhmut',x=>String(x.p||'').toLowerCase()===k);
  return {exporte_le:new Date().toISOString(),entreprise:((A.ent&&A.ent())||{}).name||null,compte:{nom:nomC(me),email:me.email||null,poste:me.poste||null,type:me.type||null},
    fiche,pointages:pts,registre:reg,note:'Ce fichier contient ce que Tracé a de toi sur ce téléphone au moment du téléchargement. Pour une copie complète (serveur), demande au référent RGPD.'};}
function rgpdCtx(me,modal){const pts=POINTAGES.filter(x=>String(x.p).toLowerCase()===String(me.id||'').toLowerCase());
  return {ent:(A.ent&&A.ent())||{},modal,mes:{pointages:pts.length,positions:pts.filter(x=>(x.events||[]).some(e=>e&&e.pos)).length},data:()=>rgpdMesDonnees(me)};}
function rgpdExporter(me){const r=rgpdExport(rgpdCtx(me));if(A.toast)A.toast(r.ok?'⬇ '+r.name+' téléchargé':'Téléchargement impossible : '+r.error);}
function rgpdOpen(me){if(!me)return;try{localStorage.setItem(rgpdLuK(me),new Date().toISOString());}catch(e){}
  A.openModal(rgpdHTML(rgpdCtx(me,true)));const m=document.getElementById('modal');const b=m&&m.querySelector('[data-act="rgpdexport"]');if(b)b.onclick=()=>rgpdExporter(me);}
const rgpdCarte=(me,court)=>`<div class="card rgpdCarte"><h3 style="margin:0 0 4px">🔒 Tes données personnelles</h3><div class="eq-s">${court?'Ce que l\'appli garde sur toi, pourquoi, qui le voit, combien de temps — et tes droits.':'Ce que l\'appli garde sur toi (pointages, position au pointage arrondie à 100 m, dossier RH…), pourquoi, qui le voit, combien de temps — et tes droits.'}</div><button class="btn eq-full" data-act="rgpd" style="margin-top:8px;min-height:44px">${rgpdLu(me)?'Revoir':'Lire'}</button></div>`;
/* 26/11 (RGPD, sql/rgpd_acces_2611.sql) — CE QUE GARDE L'APPAREIL D'UN COMPTE SANS DROIT D'ENCADREMENT. Le serveur ne donne plus à un compagnon, un intérimaire
   ou un visiteur que SES fiches / pointages / lignes personnelles ; ses collègues → la partie « annuaire » (avatar, secteur, téléphone ; rien pour un visiteur).
   L'appareil range son cache à l'identique (les copies d'avant le 26/11 : contacts d'urgence, contrats, pointages et positions des autres, RIB…).
   Fonction mon_acces absente (SQL pas encore passé), hors connexion, administrateur, encadrement, bureau, RH : rien ne change. */
let ACCES=null;
const PUB_PARTS=['avatar','poste_avatar','secteur','tel'];
const accesRestreint=()=>!!ACCES&&ACCES.v>=1&&!ACCES.admin&&!ACCES.mgr&&!ACCES.rh;
const pubDe=(d,staff)=>{const y={};if(staff&&d)PUB_PARTS.forEach(k=>{if(d[k]!==undefined&&d[k]!==null)y[k]=d[k];});return y;};
async function accesRgpd(since){
  if(!A.sync||!A.sync.monAcces)return false;
  if(!since||!ACCES){const a=await A.sync.monAcces();if(!a)return false;ACCES=a;}
  if(!accesRestreint())return false;
  const me=String(ACCES.key||'').toLowerCase();if(!me)return false;const staff=!!ACCES.staff;let ch=false;
  const reel=k=>String(k||'').includes('@'); /* les personnages de démo et le bac à sable (clés sans @) ne sont jamais touchés */
  if(!since){
    Object.keys(PEOPLE).forEach(k=>{if(!reel(k)||String(k).toLowerCase()===me)return;const x=PEOPLE[k]||{},y=pubDe(x,staff);if(JSON.stringify(x)!==JSON.stringify(y)){PEOPLE[k]=y;ch=true;}});
    const n0=POINTAGES.length;POINTAGES=POINTAGES.filter(x=>!reel(x.p)||String(x.p).toLowerCase()===me);if(POINTAGES.length!==n0){ch=true;kvSet('trace:pointages',POINTAGES);}
    const autre=(id,i)=>{const k=String(String(id).split('|')[i]||'').toLowerCase();return reel(k)&&k!==me;};
    const RG=[['entdoc',()=>true],['docsig',id=>autre(id,1)],['qhsig',id=>autre(id,1)],['agenda',id=>autre(id,0)],['debours',id=>autre(id,0)],
      ['accident',(id,d)=>{const b=String((d&&d.byKey)||'').toLowerCase();return reel(b)&&b!==me&&!(Array.isArray(d.who)&&d.who.some(w=>String(w).toLowerCase()===me));}],
      ['gdx',id=>/^force\|/.test(String(id))&&autre(id,1)]];
    try{await regLoad(RG.map(x=>x[0]));}catch(e){}
    RG.forEach(([k,f])=>{try{if(regPurge(k,f))ch=true;}catch(e){console.warn(e);}});}
  if(staff&&A.sync.peoplePub){const rows=await A.sync.peoplePub(since||null);
    if(rows)rows.forEach(r=>{const k=r&&r.key;if(!reel(k)||String(k).toLowerCase()===me)return;noteEs(r.updated_at);const y=pubDe(r.data||{},true),x=PEOPLE[k]||{};if(JSON.stringify(x)!==JSON.stringify(y)){PEOPLE[k]=y;ch=true;}});}
  if(ch){kvSet('trace:people',PEOPLE);DATA=null;}
  return ch;}
export const espaceAcces=()=>ACCES?Object.assign({},ACCES):null;
// chargement : cache de l'appareil, puis serveur (si connecté) ; appelé à la connexion et à l'ouverture de l'onglet
// un seul chargement à la fois ; un appel pendant un chargement en relance un à la fin (connexion arrivée entre-temps)
let loadP=null,loadAgain=false;
export function espaceLoad(){if(loadP){loadAgain=true;return loadP;}loadP=espaceLoad_().catch(e=>console.warn(e)).finally(()=>{loadP=null;if(loadAgain){loadAgain=false;espaceLoad();}});return loadP;}
async function espaceLoad_(){
  regRattrape().catch(()=>{}); /* 23/12 : la connexion vient d'arriver → les registres des modules (demandes de matériel, documents à signer, véhicules…) ouverts avant elle sont lus au serveur */
  regLoad(['prov','agenda','gdx','accident','cpth','rhabs','navliss','navchoix','planpub']).catch(()=>{}); /* 24/11 : + publication du planning */ /* 10/11 nuit : + absences (lissage), semaines réglées à la main, choix de fin de mois */ /* 12/10 : personnes provisoires, agenda de l'encadrant — en parallèle, l'accueil se redessine à l'arrivée (onReg) */
  try{const c=await A.kv.get('trace:people');if(c&&typeof c==='object')PEOPLE=c;}catch(e){}
  try{const c=await A.kv.get('trace:accountsCache');if(Array.isArray(c)&&c.length&&!ACC_CACHE)ACC_CACHE=c;}catch(e){}
  try{const c=await A.kv.get('trace:pointages');if(Array.isArray(c))POINTAGES=c;}catch(e){}
  try{const c=await A.kv.get('trace:planning');if(c&&typeof c==='object')PLANNING=c;}catch(e){}
  try{const c=await A.kv.get('trace:espacePending');if(Array.isArray(c))PENDING=c;}catch(e){}
  try{const c=await A.kv.get('trace:meteo');if(c&&typeof c==='object')METEO_STORE=c;}catch(e){}
  try{const c=await A.kv.get('trace:geocode');if(c&&typeof c==='object')GEOCODE=c;}catch(e){}
  try{const q=await A.kv.get('trace:geocodeQ');if(q&&typeof q==='object')GEOQ=q;}catch(e){}
  if(A.state.cloudUser){
    const rows=await A.sync.listPeople();
    if(rows)mergePeople(rows);
    const d0=new Date();d0.setDate(d0.getDate()-7*14);const pts=await A.sync.listPointages(iso(d0));
    if(pts)mergePts(pts);
    try{await accesRgpd(null);}catch(e){console.warn(e);} /* 26/11 (RGPD) */
    await loadWeeks([-2,-1,0,1,2].map(k=>weekKey(semaineDe(k)[0])));
    await loadPlanningRules();
    try{CAD_AT=Date.now();if(await cadLoad({A}))DATA=null;}catch(e){console.warn(e);} /* 16/11 (lot CA) : cadences de production publiées (réglage partagé) */
    await flushPending();regRattrape().catch(()=>{});}
  const first=!LOADED;LOADED=true;if(ROOT&&document.contains(ROOT)){if(first||!A.softRender)render();else A.softRender('espace');} /* 14/10 nuit (sync) : un rechargement (pas le premier) ne redessine pas pendant une saisie ni sous une fenêtre ouverte */if(A.onLoaded)try{A.onLoaded();}catch(e){console.warn(e);}
  if(!DATA)DATA=buildData();meteoEnsure();}
/* 14/10 nuit (sync) : fusion des fiches personne / pointages reçus du serveur (sortie d'espaceLoad_, partagée avec le rafraîchissement léger) — renvoie true si quelque chose a changé */
let ES_MAX=0;const noteEs=at=>{const t=at?Date.parse(at):0;if(t&&t>ES_MAX&&t<Date.now()+86400000)ES_MAX=t;}; /* repère serveur (ms) des fiches / pointages reçus */
function mergePeople(rows){let ch=false;rows.forEach(r=>{noteEs(r.updated_at);const loc=PEOPLE[r.key]||{};const srv=r.data||{};const pend=PENDING.filter(w=>w.kind==='people'&&w.key===r.key).map(w=>w.part);const merged=Object.assign({},loc,srv);pend.forEach(k=>{merged[k]=loc[k];}); /* une écriture en attente ici garde la main */if(!ch&&JSON.stringify(PEOPLE[r.key]||null)!==JSON.stringify(merged))ch=true;PEOPLE[r.key]=merged;});kvSet('trace:people',PEOPLE);return ch;}
function mergePts(pts){let ch=false;pts.forEach(r=>{noteEs(r.updated_at);const row={p:r.p,d:String(r.d).slice(0,10),site:r.site,events:r.events||[],status:r.status||'declare',val:r.val||[],corr:r.corr||null};if(PENDING.some(w=>w.kind==='pt'&&w.row.p===row.p&&w.row.d===row.d))return;const i=POINTAGES.findIndex(x=>x.p===row.p&&x.d===row.d);if(i>=0){if(!ch&&JSON.stringify(POINTAGES[i])!==JSON.stringify(row))ch=true;POINTAGES[i]=row;}else{POINTAGES.push(row);ch=true;}});kvSet('trace:pointages',POINTAGES);return ch;}
/* 14/10 nuit (sync) — rafraîchissement LÉGER (appli visible ~50 s, retour au premier plan) : fiches, pointages des 3 dernières semaines, planning S-1 à S+1 (relu même s'il
   était déjà chargé : avant, une semaine n'était lue qu'une fois → le placement fait par le chef n'arrivait pas chez le compagnon sans recharger). Redessine seulement si quelque chose a changé. */
let refreshP=null;let CAD_AT=0;
export function espaceRefresh(){if(refreshP||loadP||!LOADED||!A||!A.state.cloudUser)return Promise.resolve(false);refreshP=espaceRefresh_().catch(e=>{console.warn(e);return false;}).finally(()=>{refreshP=null;});return refreshP;}
async function espaceRefresh_(){let ch=false;
  const since=ES_MAX?new Date(ES_MAX-120000).toISOString():null; /* seulement ce qui a changé depuis la dernière lecture (marge 2 min) */
  const rows=A.sync.listPeopleSince?await A.sync.listPeopleSince(since):await A.sync.listPeople();if(rows&&mergePeople(rows))ch=true;
  const d0=new Date();d0.setDate(d0.getDate()-21);const pts=A.sync.listPointagesSince?await A.sync.listPointagesSince(since,iso(d0)):await A.sync.listPointages(iso(d0));if(pts&&mergePts(pts))ch=true;
  try{if(await accesRgpd(since||'1970-01-01T00:00:00Z'))ch=true;}catch(e){console.warn(e);} /* 26/11 (RGPD) : annuaire des collègues modifié depuis */
  const ws=[-1,0,1].map(k=>weekKey(semaineDe(k)[0]));const before=JSON.stringify(ws.map(w=>PLANNING[w]||null));
  if(PL_MAX&&A.sync.listPlanningSince&&ws.every(w=>WEEKS_LOADED.has(w))){ /* 03/12 (audit « 100 personnes ») : seulement les semaines modifiées depuis la dernière lecture (avant : 3 semaines entières toutes les ~50 s, par appareil) */
    const rows=await A.sync.listPlanningSince(ws,new Date(PL_MAX-120000).toISOString());if(rows&&rows.length){rows.forEach(r=>{notePl(r.updated_at);if(PENDING.some(x=>x.kind==='plan'&&x.week===r.week))return;PLANNING[r.week]={aff:Object.assign({},(r.data&&r.data.aff)||{},localAff(r.week))};});kvSet('trace:planning',PLANNING);}}
  else{ws.forEach(w=>WEEKS_LOADED.delete(w));await loadWeeks(ws);}
  if(JSON.stringify(ws.map(w=>PLANNING[w]||null))!==before)ch=true;
  if(PENDING.length)await flushPending();
  if(Date.now()-CAD_AT>900000){CAD_AT=Date.now();try{if(await cadLoad({A}))ch=true;}catch(e){console.warn(e);}} /* 16/11 (lot CA) : cadences publiées ou suspendues entre-temps — relues au plus toutes les 15 min, appli ouverte */
  if(ch){DATA=null;if(ROOT&&document.contains(ROOT)){if(A.softRender)A.softRender('espace');else render();}}return ch;}
export const espaceState=()=>({people:PEOPLE,pointages:POINTAGES,pending:PENDING,loaded:LOADED,S});
export function espaceNomDe(key){try{if(!key)return null;if(!DATA)DATA=buildData();const k=String(key).toLowerCase();const p=(DATA.personnes||[]).find(x=>String(x.id||'').toLowerCase()===k);return p&&p.prenom?nomC(p).trim():null;}catch(e){return null;}} /* 05/11 (relevé du tournage) : « chef : ethan » (identifiant) → le vrai nom */
export function espaceProd(){if(!DATA)DATA=buildData();return {productions:DATA.productions,personnes:(DATA.personnes||[]).map(p=>({id:p.id,prenom:p.prenom,nom:p.nom,acc:p._acc&&p._acc.name}))};} /* 05/11 (tests) : production calculée */
export function espaceInvalidate(){DATA=null;} /* 13/10 soir : la liste des comptes arrive (annuaire, invités) → noms et équipes recalculés au prochain affichage (Bureau du chantier compris) */
/* ── PRODUCTION RÉELLE (refonte ②, 09/10 nuit) : lue dans les fiches de soudure des chantiers chargés sur l'appareil — étape 1 faite par X = 1 soudure (DN du joint),
   étape 2 = DH / fils, étape 3 = 1 manchon (DN tube / enveloppe) ; par personne (nom signé = nom du compte) et par jour. Rien à saisir. ── */
/* 05/11 : chantier pas ouvert sur l'appareil → ses soudures viennent de la relecture du serveur (net._rows : étapes, déclarations), posées sur le plan du chantier (site) */
function lightJoints(net){const R=new Map();(net._rows||[]).forEach(r=>{if(r&&r.weld_id)R.set(r.weld_id,r);});const out=[],seen=new Set();const mk=(r,o)=>{const st=r.steps||(r.data&&r.data.steps)||{},ev=r.events||(r.data&&r.data.events)||[];let status=r.status||'a_souder';if(status==='manchonnee'&&st[3]&&st[3].done&&!st[3].migr&&!(st[4]&&st[4].done))status=ev.some(e=>e&&e.type==='controle'&&e.data&&e.data.result==='OK')?'controlee':'soudee'; /* 05/11 soir : manchonnée = 4/4 (comme l'appli) */return Object.assign({weldId:r.weld_id,status,steps:st,events:ev},o);};
  (net.lines||[]).forEach(L=>{if(!L||!L.cond)return;['A','R'].forEach(c=>{const cd=L.cond[c];if(!cd||!Array.isArray(cd.welds))return;const els=Array.isArray(cd.els)?cd.els:[];
    cd.welds.forEach((w,k)=>{if(!w||!w.weldId)return;const r=R.get(w.weldId);if(!r)return;seen.add(w.weldId);const idx=w.idx!=null?w.idx:k;const e=els[idx];out.push({j:mk(r,{cond:c,idx,line:L.id,m:w.m,sst:!!w.sst,endType:w.endType}),l:L,dn:String((e&&e.dn)||w.dn||L.dn||'?')});});});});
  (Array.isArray(net.extraWelds)?net.extraWelds:[]).forEach(x=>{if(!x||x.del||!x.weldId||seen.has(x.weldId))return;const r=R.get(x.weldId);if(!r)return;seen.add(x.weldId);const L=(net.lines||[]).find(l=>l&&l.id===x.line)||{id:x.line};out.push({j:mk(r,{cond:x.cond,line:x.line,m:x.m,extra:true}),l:L,dn:String(L.dn||'?')});});
  return out;}
/* 24/11 (Ethan, recette L22 : « ça doit se rapprocher très fortement du format habituel, compté en production… juste c'est en attente ») : une soudure pointée en attente
   (préfabrication) compte dans la production de son soudeur / manchonneur dès le pointage, à sa date ; transférée, c'est la vraie soudure du plan qui compte (jamais deux fois). */
const attJoints=net=>{let R=[];try{R=(A.attRows&&A.attRows(net.id))||null;}catch(e){R=null;}if(!R)R=(net._rows||[]).filter(r=>r&&r.data&&r.data.attente);
  return R.filter(r=>r&&r.data&&r.data.attente&&(r.data.attente.statut||'attente')==='attente').map(r=>({j:{weldId:r.weld_id,status:r.status,steps:(r.data&&r.data.steps)||{},events:(r.data&&r.data.events)||[],attente:true},l:{id:'attente'},dn:String(r.data.attente.dn||'?')}));};
const jointsOf=net=>{if(net&&!net._lines){try{A.wantRows&&A.wantRows([net.id]);}catch(e){}if(Array.isArray(net._rows))return lightJoints(net);}const out=[];const L=net&&net._lines?Object.values(net._lines):[];L.forEach(l=>{if(!l||!l.cond)return;['A','R'].forEach(c=>{const C=l.cond[c];if(!C||!Array.isArray(C.joints))return;C.joints.forEach(j=>{const e=Array.isArray(C.els)?C.els[j.idx]:null;out.push({j,l,dn:String(j.dn||(e&&e.dn)||l.dn||'?')});});});});return out;}; /* les points SST (j.sst) y sont : production « SST » (jointOpsOf), jamais dans les soudures (dashOf) */
/* qui a fait quoi sur un joint : étapes (soudure / DH / manchon) puis, sans étape, les événements (soudee / controle / manchonnee) — même règle que jointOps de l'appli */
const jointOpsOf=(j,dn)=>{const out=[];const st=j.steps||{};const k1=j.sst?((A.endInfo?A.endInfo(j):{kind:'sst'}).kind):1; /* 27/10 soir → 28/10 : étape 1 d'un point de bout de ligne = une SST du DN ou un bout de ligne du DN (pas une soudure) */[1,2,3].forEach(n=>{const s2=st[n];if(s2&&s2.done&&s2.at&&!s2.rep /* 21/10 : reprise (déjà posé) hors production */)out.push({k:n===1?k1:n,at:String(s2.at),by:s2.by,dn});});(j.events||[]).forEach(ev=>{if(!ev||!ev.at)return;const at=ev.at instanceof Date?ev.at.toISOString():String(ev.at);if(ev.type==='soudee'&&!(st[1]&&st[1].done))out.push({k:k1,at,by:ev.by,dn});else if(ev.type==='controle')out.push({k:2,at,by:ev.by,dn});else if(ev.type==='manchonnee'&&!(st[3]&&st[3].done))out.push({k:3,at,by:ev.by,dn});});return out;};
/* 07/12 (Ethan, Word du 04/12 soir, L16 travail de nuit) : le JOUR DE TRAVAIL d'une opération — faite après minuit pendant une nuit commencée la veille (pointage de la veille
   qui finit ce jour-là, opération avant sa fin + 1 h) → comptée la veille, avec les heures de cette nuit ; sinon le jour de l'opération, comme avant */
function jourTravail(pid,at){const d=String(at||'').slice(0,10);try{const t=new Date(at);if(isNaN(t))return d;const dl=t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate());const veille=gdAddD(dl,-1);const x=ptIdx(pid,veille);if(!x)return d;
  const fin=(x.events||[]).filter(e=>e.t==='end').pop();if(!fin||String(fin.at).slice(0,10)!==dl)return d;const lim=new Date(String(fin.at).slice(0,16));if(isNaN(lim))return d;lim.setMinutes(lim.getMinutes()+60);return t<=lim?veille:d;}catch(e){return d;}}
function prodFromNets(personnes){const out={};let nets=[];try{nets=(A.nets&&A.nets())||[];}catch(e){}if(!nets.length)return out;
  const byName={};personnes.forEach(p=>{[p._acc&&p._acc.name,p.prenom+' '+p.nom,p.prenom+' '+(p.nom||'').slice(0,1)+'.',p._acc&&p._acc.local&&String(p._acc.id||'').replace(/^l:/,'')].filter(Boolean).forEach(n=>{byName[String(n).trim().toLowerCase()]=p.id;});});
  const gaine=dn=>{try{const g=A.gaine?A.gaine(dn):null;return g?'/'+g:'';}catch(e){return '';}};
  nets.forEach(net=>jointsOf(net).concat(attJoints(net)).forEach(({j,dn})=>jointOpsOf(j,dn).forEach(op=>{if(!op.by)return;if(op.k==='sst'&&j.steps&&j.steps[1]&&j.steps[1].duoDe)return; /* 07/12 (L14) : une SST prise aller + retour en un point = UNE SST au compteur (les heures, elles, restent ½ + ½ du panier) */const key=byName[String(op.by).trim().toLowerCase()];if(!key)return;const d=jourTravail(key,op.at);const t=((out[key]=out[key]||{})[d]=out[key][d]||{});
    if(op.k==='sst'){t.sst=(t.sst||0)+1;t.sdn=t.sdn||{};t.sdn[dn]=(t.sdn[dn]||0)+1;}else if(op.k==='bout'){t.bout=(t.bout||0)+1;t.bdn=t.bdn||{};t.bdn[dn]=(t.bdn[dn]||0)+1;}else if(op.k===1){t.soudures=(t.soudures||0)+1;t.dn=t.dn||{};t.dn[dn]=(t.dn[dn]||0)+1;}else if(op.k===2){t.fils=(t.fils||0)+1;}else{t.retractions=(t.retractions||0)+1;t.mdn=t.mdn||{};const k=dn+gaine(dn);t.mdn[k]=(t.mdn[k]||0)+1;}})));
  return out;}
/* 09/12 (lot D, Ethan : « dans l'espace production des équipes, quand je me mets sur un nom, pouvoir avoir accès à toutes ses photos : raccourci sur le nom du gars pour voir
   les photos de ce qu'il a pointé ») — ses photos, même lecture que prodFromNets (fiches de soudure des chantiers sur l'appareil, nom signé) : étapes 1 à 4 et points de bout de
   ligne signés de son nom, ou photos qu'il a prises pour le compte d'un soudeur (decl) ; jour de travail (nuit comprise) ; les plus récentes d'abord */
const PH_ET={1:'① Soudure',2:'② Fils raccordés',3:'③ Manchon',4:'④ Moussage'};
function photosParPersonne(d0,d1){const out={};let nets=[];try{nets=(A.nets&&A.nets())||[];}catch(e){}if(!nets.length)return out;
  const byName={};DATA.personnes.forEach(p=>{[p._acc&&p._acc.name,p.prenom+' '+p.nom,p.prenom+' '+(p.nom||'').slice(0,1)+'.',p._acc&&p._acc.local&&String(p._acc.id||'').replace(/^l:/,'')].filter(Boolean).forEach(n=>{byName[String(n).trim().toLowerCase()]=p.id;});});
  const key=n=>byName[String(n||'').trim().toLowerCase()]||null;
  nets.forEach(net=>{let L=[];try{L=jointsOf(net);}catch(e){L=[];}const sn=(site(net.id)||{}).nom||net.name||'';L.forEach(({j,dn})=>{const st=j.steps||{};[1,2,3,4].forEach(n=>{const s2=st[n];if(!s2||!s2.done||!s2.at||!Array.isArray(s2.photos)||!s2.photos.length)return;
    const who=[[key(s2.by),false],[s2.decl&&s2.decl.by?key(s2.decl.by):null,true]];const lab=n===1&&j.sst?'◆ Point de bout de ligne':PH_ET[n];
    who.forEach(([pid,pour])=>{if(!pid)return;const d=jourTravail(pid,s2.at);if(d<d0||d>d1)return;s2.photos.forEach(src=>{if(src)(out[pid]=out[pid]||[]).push({src,d,at:String(s2.at),n,lab,weldId:j.weldId,dn,site:net.id,siteNom:sn,pour:pour?String(s2.by||''):''});});});});});});
  Object.values(out).forEach(L=>L.sort((a,b)=>b.at.localeCompare(a.at)));return out;}
function photosModal(pid,k,J1){const p=pers(pid);const js=semaineDe(+k||0);const d0=J1||js[0],d1=J1||js[js.length-1];const L=(photosParPersonne(d0,d1)[pid])||[];
  const titre=`📷 ${esc(nomC(p))} · ${J1?esc(fJour(J1)):'semaine '+numSemaine(js[0])} · ${L.length} photo${L.length>1?'s':''}`;
  const grille=()=>{if(!L.length)return '<div class="eq-s">Aucune photo à son nom sur cette période (fiches des chantiers ouverts sur cet appareil).</div>';
    const parJ={};L.forEach((x,i)=>{(parJ[x.d]=parJ[x.d]||[]).push([x,i]);});
    return Object.keys(parJ).sort().reverse().map(d=>`<div class="peph-j"><b>${esc(fJour(d))}</b> <span class="dim">· ${parJ[d].length}</span></div><div class="peph-g">${parJ[d].map(([x,i])=>`<button type="button" class="peph-i" data-phi="${i}" title="${esc(x.weldId+' · '+x.lab)}"><img src="${esc(x.src)}" alt="" loading="lazy"><span>${esc(x.weldId)} · ${esc(x.lab.slice(0,1))}</span></button>`).join('')}</div>`).join('');};
  const vue=i=>{const x=L[i];return `<button type="button" class="btn sm" data-phback="1">‹ Toutes ses photos</button><figure class="peph-f"><img src="${esc(x.src)}" alt=""><figcaption><b>${esc(x.weldId)}</b> · ${esc(x.lab)} · DN ${esc(x.dn)}<br>${esc(fJour(x.d))} · ${esc(String(x.at).slice(11,16).replace(':',' h '))} · 📍 ${esc(x.siteNom)}${x.pour?'<br><span class="dim">photo prise pour le compte de '+esc(x.pour)+'</span>':''}</figcaption></figure>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-phnav="${i-1}" ${i>0?'':'disabled'}>‹ Précédente</button><button type="button" class="btn" data-phnav="${i+1}" ${i<L.length-1?'':'disabled'}>Suivante ›</button><button type="button" class="btn primary" data-phgo="${i}">📍 Ouvrir la soudure</button></div>`;};
  const css=`<style>.peph-j{margin:10px 0 4px;font-size:13px}.peph-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}.peph-i{position:relative;padding:0;border:1px solid var(--line,#ddd);border-radius:10px;overflow:hidden;background:#f4f3ef;aspect-ratio:1;cursor:pointer}.peph-i img{width:100%;height:100%;object-fit:cover;display:block}.peph-i span{position:absolute;left:0;right:0;bottom:0;padding:2px 4px;background:rgba(0,0,0,.55);color:#fff;font-size:10.5px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .peph-f{margin:8px 0}.peph-f img{width:100%;max-height:58vh;object-fit:contain;background:#111;border-radius:10px;display:block}.peph-f figcaption{font-size:13px;margin-top:6px;line-height:1.4}</style>`;
  const paint=i=>{const m=document.getElementById('modal');if(!m)return;const box=m.querySelector('.peph');if(!box)return;box.innerHTML=i===undefined?grille():vue(i);bindP();};
  const bindP=()=>{const m=document.getElementById('modal');if(!m)return;m.querySelectorAll('[data-phi]').forEach(b=>b.onclick=()=>paint(+b.dataset.phi));m.querySelectorAll('[data-phnav]').forEach(b=>b.onclick=()=>paint(+b.dataset.phnav));
    m.querySelectorAll('[data-phback]').forEach(b=>b.onclick=()=>paint());m.querySelectorAll('[data-phgo]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.phgo];if(!x)return;if(A.closeModal)A.closeModal();if(A.goWeld)A.goWeld(x.site,x.weldId);});};
  A.openModal(`${css}<h3 style="margin-top:0">${titre}</h3><div class="hint" style="margin:-4px 0 6px">Ses étapes pointées (soudure, fils, manchon, moussage, points de bout de ligne) et les photos prises pour le compte d'un soudeur.</div><div class="peph">${grille()}</div><div class="actions" style="margin-top:10px"><button class="btn block" data-close>Fermer</button></div>`);bindP();}
/* ── 16/11 (lot CA) — CADENCE : les opérations de production une par une (même lecture que prodFromNets : qui, quel jour), avec ce qu'il faut au barème — chantier, DN,
   type du point de bout de ligne, type de manchon, classe d'isolation du chantier, gaine (manchon extrudé). Calcul : src/cadence.js ; écrans : src/cadence_ui.js. ── */
function cadOps(strict){if(!DATA)DATA=buildData();const ck=strict?'_copsS':'_cops';if(DATA[ck])return DATA[ck];const out=[];const byName={};
  /* strict (pour FIGER une semaine terminée, avec un compte) : seulement les fiches relues du serveur — pas la copie en cours d'un chantier ouvert, dont les soudures arrivent après le plan */
  const jointsSrv=net=>{if(String(net.id).indexOf('demo_')===0)return jointsOf(net); /* bac à sable : rien au serveur, la copie de l'appareil */try{A.wantRows&&A.wantRows([net.id]);}catch(e){}return Array.isArray(net._rows)?lightJoints(net):[];};
  DATA.personnes.forEach(p=>{[p._acc&&p._acc.name,p.prenom+' '+p.nom,p.prenom+' '+(p.nom||'').slice(0,1)+'.',p._acc&&p._acc.local&&String(p._acc.id||'').replace(/^l:/,'')].filter(Boolean).forEach(n=>{byName[String(n).trim().toLowerCase()]=p.id;});});
  const gmm=dn=>{try{const g=A.gaine?A.gaine(dn):null;return +g||0;}catch(e){return 0;}}; /* Ø de gaine du DN (repère du chantier ouvert) → manchon extrudé : la table d'extrusion prend la ligne la plus proche */
  netsLocal().forEach(net=>{const isoC=+net.serie||2;const sstR=String((net.fiche&&net.fiche.sstType)||'');(strict?jointsSrv(net):jointsOf(net)).concat(strict?[]:attJoints(net)).forEach(({j,dn})=>{const end=j.sst?(j.endType||''):''; /* 24/11 : + soudures en attente (pas pour figer : seulement ce que le serveur a, via le plan une fois transférées) */const mt=(j.steps&&j.steps[3]&&j.steps[3].type)||'';const sstT=j.sst?String((j.steps&&j.steps[1]&&j.steps[1].sstT)||sstR||''):''; /* 24/11 : typologie de la SST (choisie au pointage, sinon la règle du chantier) */
    jointOpsOf(j,dn).forEach(op=>{if(!op.by)return;const key=byName[String(op.by).trim().toLowerCase()];if(!key)return;out.push({by:key,d:jourTravail(key,op.at),k:op.k,dn,site:net.id,end,mt:op.k===3?mt:'',iso:isoC,pehd:op.k===3&&mt==='extrude'?gmm(dn):0,sstT:op.k==='sst'?sstT:''});});});});
  return DATA[ck]=out;}
const joursSem=k=>{const l=D(semaineDe(k)[0]);return [0,1,2,3,4,5,6].map(i=>{const d=new Date(l);d.setDate(l.getDate()+i);return iso(d);});}; /* lundi → dimanche */
const cadX=()=>{if(!DATA)DATA=buildData();return {A,S,featOn,can,viewing,render,msg,esc,nb,fJour,fDate,fDuree,numSemaine,weekKey,joursSem,pers,site,nomC,poste,planDe,ptIdx,calc,
  personnes:()=>DATA.personnes,aff:wk=>(PLANNING[wk]||{}).aff||{},ensureWeeks,weekLoaded:wk=>WEEKS_LOADED.has(wk),ops:strict=>cadOps(!!strict&&!!A.state.cloudUser),nets:()=>netsLocal(),
  compteurs:id=>(PEOPLE[id]||{}).compteurs||null,saveCompteurs,cache:()=>DATA._cad||(DATA._cad={}),netOf:id=>netOf(id),vraiChantier:id=>{const c=site(id);return !c.stub&&!c.bureau;},
  invalidate:()=>{DATA=null;},soft:()=>{if(ROOT&&document.contains(ROOT)){if(A.softRender)A.softRender('espace');else render();}},fresh:()=>cadX()};};
/* tests / diagnostic (window.TRACE.espace.cad) */
export const espaceCad=()=>({jourTravail:(pid,at)=>jourTravail(pid,at) /* 07/12 (tests) : jour de travail d'une opération (nuit) */,on:()=>cadOn(cadX()),ref:()=>cadRefCur(),week:k=>cadWeek(cadX(),k||0),moi:(id,k)=>{const M=cadMoi(cadX(),id,k||0);return {hd:M.hd,hp:M.hp,po:M.po,et:M.et,src:M.src,fige:M.fige,p:M.p};},bilan:id=>cadBilan(cadX(),id),ops:()=>cadOps(),fige:()=>cadFige(cadX()),figeEtat:()=>cadFigeEtat(),test:cadTest,avatar:id=>{const p=DATA.personnes.find(x=>x.id===id);return p?avContexte(p):null;}});
/* ── PLANNING DES ÉQUIPES (09/10 soir) : une ligne serveur par semaine ISO, fusion par personne ; les gars n'ouvrent que les chantiers de leur semaine et de la précédente ── */
export const SECTEURS={ouest:'Ouest',idf:'Île-de-France',sudouest:'Sud-Ouest',sudest:'Sud-Est'};
let PLANNING={};             // 'YYYY-Www' → {aff:{clé personne:{'yyyy-mm-dd':[idChantier,…]}}}
// règle d'accès des gars non planifiés : souple (tout voir, défaut : rien ne bloque tant que le planning n'est pas en place) ou strict (rien voir) — réglage d'entreprise, administrateur
let PL_RULES={strict:false};try{const r=JSON.parse(localStorage.getItem('trace:planningRules')||'null');if(r&&typeof r==='object')PL_RULES=Object.assign({strict:false},r);}catch(e){}
export const planningRules=()=>PL_RULES;
/* ── 24/11 (Ethan, recette : « rajouter un bouton publier, par secteur, qui envoie à tous les collaborateurs sur quel chantier ils sont la semaine prochaine, et qui libère
   les infos ; une fois publié, les changements se font en direct pour tout le monde ; mais que les gars ne se voient pas sur tel chantier avec tel gars tant que
   l'encadrement estime ne pas avoir fini ») — registre « planpub » : id = <semaine ISO>|<secteur> (« * » = tous les secteurs). Une semaine À VENIR n'est visible des
   compagnons (ceux qui ne font pas le planning) que publiée pour le secteur du chantier (à défaut, celui de la personne) ; la semaine en cours et les passées restent
   visibles. Réglage d'entreprise (administrateur) : PL_RULES.publier — oui par défaut. ── */
const pubRow=(wk,sec)=>{const r=regGet('planpub',wk+'|'+(sec||'*'));return r&&!r.deleted?r:null;}; /* une publication retirée reste dans le registre, marquée retirée */
const pubOk=(wk,sec)=>!!(pubRow(wk,'*')||(sec&&pubRow(wk,sec)));
const planEditeur=p=>!!p&&(!!p.admin||can(p,'planning.edit')||RH.includes(p.poste)||p.poste==='resp_exploitation'||p.poste==='resp_secteur'||p.poste==='resp_operations'||((POSTES_ESP[p.poste]||{}).fam==='direction')); /* même règle qu'accueilType (rh / direction), sans DATA : appelée pendant buildData */
function planVisible(all,viewer,chantiers,people){if(PL_RULES.publier===false||!viewer||planEditeur(viewer))return all;const cur=weekKey(todayLive());
  const sec=new Map((chantiers||[]).map(c=>[c.id,c.secteur||'']));const ps=new Map((people||[]).map(p=>[p.id,secteurDe(p)||'']));const out={};
  Object.keys(all).forEach(k=>{const m=all[k]||{};const o={};Object.keys(m).forEach(d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){o[d]=m[d];return;}const w=weekKey(d);if(w<=cur){o[d]=m[d];return;}
    o[d]=(m[d]||[]).filter(id=>pubOk(w,sec.get(id)||ps.get(k)||''));});out[k]=o;}); /* un jour caché garde un tableau vide : pas de retour à l'affectation par défaut */
  return out;}
async function loadPlanningRules(){if(!A.state.cloudUser||!A.sync.getSetting)return;try{const v=await A.sync.getSetting('planning_rules');if(v&&typeof v==='object'){PL_RULES=Object.assign({strict:false},v);try{localStorage.setItem('trace:planningRules',JSON.stringify(PL_RULES));}catch(e){}}}catch(e){console.warn(e);}}
async function savePlanningRules(patch){const next=Object.assign({},PL_RULES,patch);if(A.state.cloudUser&&A.sync.setSetting){const err=await A.sync.setSetting('planning_rules',next);if(err){msg('Réglage non enregistré : '+(err.message||err));return false;}}PL_RULES=next;try{localStorage.setItem('trace:planningRules',JSON.stringify(PL_RULES));}catch(e){}return true;}
const WEEKS_LOADED=new Set();
export const weekKey=d=>{const x=D(d);x.setDate(x.getDate()+3-((x.getDay()+6)%7));return x.getFullYear()+'-W'+pad(numSemaine(d));}; // année ISO (celle du jeudi) + n° de semaine
function planningAff(){const out={};Object.keys(PLANNING).forEach(w=>{const aff=(PLANNING[w]||{}).aff||{};Object.keys(aff).forEach(k=>{out[k]=Object.assign(out[k]||{},aff[k]);});});return out;}
/* 03/12 (audit) : dernière date serveur vue sur le planning — le rafraîchissement ne relit que les semaines modifiées depuis */
let PL_MAX=0;const notePl=at=>{const t=at?Date.parse(at):0;if(t&&t>PL_MAX&&t<Date.now()+86400000)PL_MAX=t;};
async function loadWeeks(ws){const need=ws.filter(w=>!WEEKS_LOADED.has(w));if(!need.length||!A.state.cloudUser)return;const rows=await A.sync.listPlanning(need);if(!rows)return;
  need.forEach(w=>WEEKS_LOADED.add(w));rows.forEach(r=>{notePl(r.updated_at);if(PENDING.some(x=>x.kind==='plan'&&x.week===r.week))return;PLANNING[r.week]={aff:Object.assign({},(r.data&&r.data.aff)||{},localAff(r.week))};});kvSet('trace:planning',PLANNING);}
/* bac à sable (10/10) : les personnages de démo (clés sans @) ne vont jamais au serveur et survivent à un rechargement de la semaine */
const srvKey=k=>{k=String(k||'');return k.includes('@')||k.startsWith('prov:');}; /* 12/10 : une personne provisoire (créée depuis le planning, sans e-mail) se planifie aussi au serveur — le chef la voit sur son téléphone */
const localAff=week=>Object.fromEntries(Object.entries(((PLANNING[week]||{}).aff)||{}).filter(([k])=>!srvKey(k)));
let ensureT=null;function ensureWeeks(ws){const need=ws.filter(w=>!WEEKS_LOADED.has(w));if(!need.length||!A.state.cloudUser)return;clearTimeout(ensureT);ensureT=setTimeout(()=>loadWeeks(need).then(()=>{if(ROOT&&document.contains(ROOT))render();}).catch(e=>console.warn(e)),50);}
// patch = {clé personne : {date:[sites]} | null} : fusion locale par personne + envoi (fusion identique côté serveur)
function savePlanning(week,patch){const P=PLANNING[week]||(PLANNING[week]={aff:{}});Object.keys(patch).forEach(k=>{if(patch[k]===null)delete P.aff[k];else P.aff[k]=patch[k];});kvSet('trace:planning',PLANNING);
  const srv=Object.fromEntries(Object.entries(patch).filter(([k])=>srvKey(k)));if(!Object.keys(srv).length)return; /* personnages de démo : appareil seulement */
  const w=PENDING.find(x=>x.kind==='plan'&&x.week===week);if(w)Object.assign(w.patch,srv);else PENDING.push({kind:'plan',week,patch:Object.assign({},srv)});kvSet('trace:espacePending',PENDING);
  clearTimeout(flushT);flushT=setTimeout(()=>flushPending().catch(e=>console.warn(e)),700);}
// chantiers ouverts à un compte : null = tous (encadrement, bureau, direction, administrateur, ou personne pas encore planifiée) ; sinon l'ensemble des chantiers de sa semaine et de la précédente
// 13/10 (Ethan : « Sofiane ne peut pas entrer dans le chantier de Nantes alors que je l'ai mis responsable dessus ») : le chef / conducteur désigné dans la FICHE du
// chantier l'ouvre toujours, planifié ou pas ; et un chef de chantier ouvre aussi les chantiers de sa semaine PROCHAINE (préparer son chantier avant d'y être).
/** 24/11 : tests — publier (ou retirer) une semaine du planning pour un secteur, comme le bouton « 📣 Publier » */
export function espacePublier(wk,sec,on){const id=wk+'|'+(sec||'*');if(on===false)regDelete('planpub',id);else regSet('planpub',id,{wk,sect:sec||'*',at:new Date().toISOString(),by:'test'});DATA=null;return pubOk(wk,sec||'');}
export function espacePlannedSites(acc){if(!acc||acc.admin||acc.active===false||acc.type==='visiteur')return null;const fam=POSTE_FAM[acc.poste];const chef=acc.poste==='chef';if(!(fam==='terrain'||chef||acc.type==='interim'))return null; /* 01/11 soir : un intérimaire suit le planning quel que soit son poste */
  const key=personKey(acc);const aff=(()=>{const all=planningAff();if(!DATA)return all[key]||{};try{const me=DATA.personnes.find(p=>p.id===key)||Object.assign({id:key},acc);return planVisible(all,me,DATA.chantiers,DATA.personnes)[key]||{};}catch(e){return all[key]||{};}})();const set=new Set(); /* 24/11 : la semaine prochaine pas encore publiée n'ouvre rien */semaineDe(0).concat(semaineDe(-1),semaineDe(1)).forEach(d=>(aff[d]||[]).forEach(id=>set.add(id))); /* 01/11 (Ethan) : opérateur comme chef de chantier — semaine précédente, en cours ET suivante */
  if(!set.size&&!PL_RULES.strict&&acc.type!=='interim')return null; /* pas planifié : règle souple = tout voir (inchangé) ; 01/11 soir : un intérimaire pas placé ne voit aucun chantier (il n'a plus de liste cochée) */
  try{(A.sites()||[]).forEach(c=>{if(c&&key&&(c.chef===key||c.conducteur===key))set.add(c.id);});}catch(e){} /* à son nom dans la fiche du chantier */
  return set; /* règle stricte sans planning : seulement les chantiers à son nom */}
/* ══ 23/12 (Ethan, Word du 23/12, V5 « Ok » ; avant : un responsable recevait dans ses tâches les pointages des autres secteurs) — LE PÉRIMÈTRE de chacun :
   · responsable de secteur, responsable d'exploitation : tout leur secteur, rien d'autre ;
   · conducteur de travaux, chef de chantier : leurs chantiers (à leur nom dans la fiche ; le chef : aussi ceux de son planning). Tant qu'aucun n'est à leur nom : ceux de
     leur secteur. Un conducteur voit aussi, dans son secteur, un chantier sans conducteur et ceux d'un collègue en congé (le temps du congé) ;
   · direction, responsable des opérations, RH, compta et les autres postes du bureau : tout.
   Une fiche incomplète (chantier ou personne sans secteur) reste visible : on ne perd rien. L'administrateur voit tout ; dans ses TÂCHES (taches=true), il suit son poste. */
export const PERIM_SECT=['resp_exploitation','resp_secteur'];
const P_TOUT={k:'tout',sect:'',site:()=>true,pers:()=>true,pt:()=>true};
function perim(me,taches){if(!me||(me.admin&&!taches))return P_TOUT;const c=DATA&&(DATA._perim||(DATA._perim={}));const k=me.id+'|'+me.poste+'|'+(taches?1:0);return c?(c[k]||(c[k]=perim0(me))):perim0(me);}
function perim0(me){const TOUT=P_TOUT;const po=me.poste;
  if(PERIM_SECT.includes(po)){const s=mySecteur(me);if(!s)return TOUT;const ck='_pq'+s;
    const surSect=()=>{if(DATA[ck])return DATA[ck];const S2=new Set();const js=semaineDe(0);DATA.personnes.forEach(p=>{if(js.some(d=>(planDe(p.id,d)||[]).some(id=>site(id).secteur===s)))S2.add(p.id);});return DATA[ck]=S2;};
    const sOk=id=>{const c=site(id);return !c||!c.secteur||c.secteur===s||c.conducteur===me.id||c.chef===me.id;};
    const pOk=id=>{const sp=secteurDe(pers(id));return !sp||sp===s||id===me.id||surSect().has(id);};
    return {k:'secteur',sect:s,site:sOk,pers:pOk,pt:x=>{const c=x&&x.site?site(x.site):null;const sc=(c&&c.secteur)||'';if(sc)return sc===s;const sp=secteurDe(pers(x.p));return !sp||sp===s;}};}
  if(po==='conducteur'||po==='chef'){const s=mySecteur(me);const f=siteAccesDe(me.id,po,s);return {k:'chantiers',sect:s,site:id=>{const c=site(id);return !c||f(c.secteur,c.chef,c.conducteur,id);},pers:id=>id===me.id||equipeIds(me).has(id),pt:x=>ptMine(x,me)};}
  return TOUT;}
/* conducteur, chef : (secteur du chantier, chef, conducteur, id) → vrai si le chantier est à lui */
function siteAccesDe(key,po,sec){const mine=(DATA.chantiers||[]).filter(c=>!c.bureau&&(c.chef===key||c.conducteur===key));const pl=new Set();if(po==='chef')semaineDe(-1).concat(semaineDe(0),semaineDe(1)).forEach(d=>(planDe(key,d)||[]).forEach(id=>pl.add(id)));
  const aucun=!mine.length&&!pl.size;const auj=todayIso();const conge=c=>{try{return !!c&&!!absDe(c,auj);}catch(e){return false;}};const sectOk=s=>!s||!sec||s===sec;
  return (sSec,chef,cond,id)=>{if(chef===key||cond===key||(id&&pl.has(id)))return true;if(aucun)return sectOk(sSec);if(po!=='conducteur')return false;return sectOk(sSec)&&(!cond||conge(cond));};}
export const espacePerim=(acc,taches)=>{if(!DATA)DATA=buildData();const me=DATA.personnes.find(x=>x.id===personKey(acc));return perim(me?Object.assign({},me,{admin:!!acc.admin}):null,taches);};
/** liste des chantiers de l'accueil : null = pas de filtre ; sinon (secteur, chef, conducteur, id) → vrai si le chantier est dans son périmètre */
export function espaceSecteurFilter(acc){try{if(!acc||acc.admin||acc.active===false)return null;const p=acc.poste;if(!PERIM_SECT.includes(p)&&p!=='conducteur'&&p!=='chef')return null;if(!DATA)DATA=buildData();const key=personKey(acc);const me=DATA.personnes.find(x=>x.id===key);if(!me)return null;const sec=mySecteur(me);
  if(PERIM_SECT.includes(p))return sec?(sSec,chef,cond)=>!sSec||sSec===sec||(!!key&&(chef===key||cond===key)):null;
  return siteAccesDe(key,p,sec);}catch(e){console.warn('périmètre',e);return null;}}
export function espaceRespSites(acc){const key=personKey(acc);const out=new Set();if(!key)return out;try{(A.sites()||[]).forEach(c=>{if(c&&(c.chef===key||c.conducteur===key))out.add(c.id);});}catch(e){}return out;}
export const espacePlanning=()=>PLANNING;
export const espaceSavePlanning=(wk,patch)=>savePlanning(wk,patch); /* tests / outillage */
/* ── BAC À SABLE (10/10, Ethan : « des scénarios de test sur le vrai logiciel, enlevables, jamais mélangés aux vraies données ») : tout ce qui concerne les personnages de démo (clés « l:… ») reste sur l'appareil ── */
export function espaceSandboxSeed(siteId){const js=semaineDe(0),wk=weekKey(js[0]);const o=t=>Object.assign(Object.fromEntries(js.map(d=>[d,[siteId]])),t?{['eq:'+siteId]:t}:{});
  savePlanning(wk,{'l:karim':o('A'),'l:julien':o('B'),'l:ethan':o('')});
  const today=todayIso();if(js.includes(today)&&!POINTAGES.some(x=>x.p==='l:karim'&&x.d===today)){savePointage({p:'l:karim',d:today,site:siteId,status:'declare',corr:null,events:[{t:'start',at:today+'T07:30'}],val:[]});}
  savePeoplePart('l:karim','adresse',{voie:'12 rue de la Mer',cp:'14000',ville:'Caen'});savePeoplePart('l:julien','adresse',{voie:'3 impasse des Lilas',cp:'35000',ville:'Rennes'});return true;}
export function espaceSandboxClear(){let n=0;Object.keys(PLANNING).forEach(w=>{const aff=(PLANNING[w]||{}).aff||{};Object.keys(aff).forEach(k=>{if(!String(k).includes('@')){delete aff[k];n++;}});});kvSet('trace:planning',PLANNING);
  const before=POINTAGES.length;POINTAGES=POINTAGES.filter(x=>String(x.p).includes('@'));n+=before-POINTAGES.length;kvSet('trace:pointages',POINTAGES);
  Object.keys(PEOPLE).forEach(k=>{if(!String(k).includes('@')){delete PEOPLE[k];n++;}});kvSet('trace:people',PEOPLE);DATA=null;return n;}
/* ── MÉTÉO PAR CHANTIER (09/10 soir) : Open-Meteo (gratuit, sans clé), prévisions à 7 jours au point du chantier (centre du réseau géoréférencé, sinon la ville de la fiche
   géocodée), cache 3 h sur l'appareil (kv trace:meteo). La météo du jour fixe la TENUE de travail des avatars (kit : chaud / frais / froid / pluie) et la scène « Aujourd'hui ». ── */
const METEO_SEUILS={chaud:25,froid:8,pluieMm:3,pluiePct:70}; // HYPOTHÈSES (°C max du jour, mm de pluie, % de probabilité) — à faire trancher par Ethan
const METEO_TTL=3*3600e3,METEO_RETRY=15*60e3;
let METEO_STORE={};   // id chantier → {at, ll:[lon,lat], ville, days:{'yyyy-mm-dd':[k, t°max, mm, code]}, failAt}
let GEOCODE={};       // ville → [lon,lat] | null (pas trouvée)
let GEOQ={};          // 13/10 soir : adresse → {src:'ign'|'cp'|'nom', at} — comment elle a été localisée (« par le nom seul » = homonyme possible)
export const espaceMeteo=()=>METEO_STORE;
function meteoKind(tmax,mm,pct,code){ // codes WMO : 51-67 bruine / pluie, 80-82 averses, 95-99 orage, 71-77 neige
  const pluie=(mm>=METEO_SEUILS.pluieMm)||(pct>=METEO_SEUILS.pluiePct&&mm>=1)||(code>=61&&code<=67)||(code>=80&&code<=82)||code>=95;
  if(pluie&&!(tmax<METEO_SEUILS.froid&&code>=71&&code<=77))return 'pluie';
  if(tmax<METEO_SEUILS.froid)return 'froid';if(tmax>=METEO_SEUILS.chaud)return 'chaud';return 'frais';}
function meteoData(){const out={};Object.keys(METEO_STORE).forEach(id=>{if(METEO_STORE[id]&&METEO_STORE[id].days)out[id]=METEO_STORE[id].days;});return out;}
/* 13/10 (Ethan : « les adresses, plusieurs ne fonctionnent pas ») — les villes de l'export RH sont en MAJUSCULES, sans tirets (« SAINT JACQUES DE LA LANDE »),
   parfois abrégées (ST, STE) ou avec CEDEX : la recherche par nom seule (Open-Meteo) en ratait ou se trompait d'homonyme (pas de code postal).
   Chaîne de géocodage : 1) Géoplateforme IGN (ex-API Adresse, commune + code postal) · 2) découpage administratif (communes du code postal, meilleur nom)
   · 3) Open-Meteo (nom nettoyé). Échec réseau = on ne mémorise rien (réessai plus tard) ; « introuvable » partout = mémorisé null. */
const cleanVille=v=>String(v||'').replace(/\bcedex\b\s*\d*/ig,' ').replace(/\bSTE\b/ig,'Sainte').replace(/\bST\b/ig,'Saint').replace(/\s*-\s*/g,'-').replace(/\s+/g,' ').trim();
const normV=v=>norm(cleanVille(v)).replace(/[-'’]/g,' ').replace(/\s+/g,' ').trim();
const withTimeout=(u,ms)=>{const c=typeof AbortController!=='undefined'?new AbortController():null;const t=c?setTimeout(()=>c.abort(),ms||5000):null;return fetch(u,c?{signal:c.signal}:undefined).finally(()=>{if(t)clearTimeout(t);});};
async function geoGeopf(ville,cp){const q=encodeURIComponent(cleanVille(ville)||cp);const r=await withTimeout('https://data.geopf.fr/geocodage/search/?q='+q+(cp?'&postcode='+encodeURIComponent(cp):'')+'&type=municipality&limit=1');if(!r.ok)throw new Error('geopf '+r.status);const j=await r.json();const f=j&&j.features&&j.features[0];if(!f||!f.geometry)return null;if(cp&&f.properties&&f.properties.postcode&&String(f.properties.postcode).slice(0,2)!==String(cp).slice(0,2))return null;const c=f.geometry.coordinates;return [+c[0],+c[1]];}
async function geoCommunes(ville,cp){if(!/^\d{5}$/.test(String(cp||'')))return null;const r=await withTimeout('https://geo.api.gouv.fr/communes?codePostal='+cp+'&fields=nom,centre&format=json');if(!r.ok)throw new Error('geo.api '+r.status);const L=await r.json();if(!Array.isArray(L)||!L.length)return null;
  const want=normV(ville);const score=x=>{const n=normV(x.nom);if(n===want)return 3;if(want&&(n.startsWith(want)||want.startsWith(n)))return 2;const a=new Set(n.split(' ')),b=want.split(' ').filter(Boolean);return b.length?b.filter(w=>a.has(w)).length/b.length:0;};
  const best=L.map(x=>({x,s:score(x)})).sort((p,q)=>q.s-p.s)[0];const pick=L.length===1?L[0]:(best&&best.s>=0.5?best.x:null);if(!pick||!pick.centre)return null;const c=pick.centre.coordinates;return [+c[0],+c[1]];}
async function geoMeteo(ville){const n=cleanVille(ville);if(!n)return null;const r=await withTimeout('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(n.toLowerCase())+'&count=1&language=fr&format=json&countryCode=FR');if(!r.ok)throw new Error(r.status);const j=await r.json();const x=j&&j.results&&j.results[0];return x?[+x.longitude,+x.latitude]:null;}
let GEO_SRC='';async function geoChain(ville,cp){let netErr=0,answered=0;GEO_SRC='';const L=[['ign',()=>geoGeopf(ville,cp)]];if(/^\d{5}$/.test(String(cp||'')))L.push(['cp',()=>geoCommunes(ville,cp)]);L.push(['nom',()=>geoMeteo(ville)]);for(const [src,f] of L){try{const r=await f();answered++;if(r&&isFinite(r[0])&&isFinite(r[1])){GEO_SRC=src;return r;}}catch(e){netErr++;}}return netErr===0||answered>=2?null:undefined;} /* undefined = un service n'a pas répondu et pas assez d'avis « introuvable » : ne pas mémoriser, réessai plus tard (13/10 : avant, une panne d'un seul service pouvait figer « introuvable ») */
export const addrKey=a=>a&&a.ville?'adr:'+String(a.cp||'').trim()+'|'+normV(a.ville):null;
async function geocodeAddr(a){const k=addrKey(a);if(!k)return null;if(k in GEOCODE)return GEOCODE[k];const r=await geoChain(a.ville,String(a.cp||'').trim());if(r===undefined){console.warn('geocode (réseau)',a.ville);return null;}GEOCODE[k]=r;kvSet('trace:geocode',GEOCODE);if(r){GEOQ[k]={src:GEO_SRC,at:Date.now()};kvSet('trace:geocodeQ',GEOQ);}return r;}
async function geocode(ville){const k=String(ville||'').trim().toLowerCase();if(!k)return null;if(k in GEOCODE)return GEOCODE[k];
  const r=await geoChain(ville,'');if(r===undefined){console.warn('geocode (réseau)',ville);return null;} /* échec réseau : on ne mémorise rien, on réessaiera */
  GEOCODE[k]=r;kvSet('trace:geocode',GEOCODE);return GEOCODE[k];}
async function meteoFetch(c){let ll=c.ll;if(!ll&&c.ville)ll=await geocode(c.ville);if(!ll)return null;
  const u='https://api.open-meteo.com/v1/forecast?latitude='+(+ll[1]).toFixed(4)+'&longitude='+(+ll[0]).toFixed(4)+'&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=Europe%2FParis&forecast_days=7';
  const r=await fetch(u);if(!r.ok)throw new Error('open-meteo '+r.status);const j=await r.json();const d=j.daily||{};const days={};
  (d.time||[]).forEach((t,i)=>{const tmax=+(d.temperature_2m_max||[])[i],mm=+((d.precipitation_sum||[])[i]||0),pct=+((d.precipitation_probability_max||[])[i]||0),code=+((d.weathercode||[])[i]||0);if(!isFinite(tmax))return;days[t]=[meteoKind(tmax,mm,pct,code),Math.round(tmax),Math.round(mm*10)/10,code];});
  return {at:Date.now(),ll,ville:c.ville||'',days};}
let meteoBusy=false,meteoT=null,METEO_ERR='';
function meteoEnsure(){clearTimeout(meteoT);meteoT=setTimeout(()=>meteoRefresh().catch(e=>console.warn(e)),300);}
async function meteoRefresh(){if(meteoBusy||typeof fetch!=='function'||(typeof navigator!=='undefined'&&navigator.onLine===false))return;
  const now=Date.now();const list=(DATA?DATA.chantiers:[]).filter(c=>!c.bureau&&(c.ll||c.ville)).filter(c=>{const m=METEO_STORE[c.id];if(m&&m.failAt&&now-m.failAt<METEO_RETRY)return false;return !(m&&m.at&&now-m.at<METEO_TTL&&m.days);}).slice(0,40);
  if(!list.length)return;meteoBusy=true;let changed=false;
  try{for(const c of list){try{const m=await meteoFetch(c);if(m){METEO_STORE[c.id]=m;changed=true;}else{METEO_STORE[c.id]=Object.assign({},METEO_STORE[c.id]||{},{failAt:now});}}catch(e){console.warn('météo',c.id,e);METEO_ERR=String(e&&e.message||e);METEO_STORE[c.id]=Object.assign({},METEO_STORE[c.id]||{},{failAt:now});}}}
  finally{meteoBusy=false;}
  if(changed){kvSet('trace:meteo',METEO_STORE);if(ROOT&&document.contains(ROOT))render();}}
/* ════════════════════════════════════════════════════════════════════
   3. OUTILS : texte, dates, heures
   ════════════════════════════════════════════════════════════════════ */
const $id=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const nb=n=>Number(n).toLocaleString('fr-FR');
let TD_AT=0,TD_V='';const todayLive=()=>{const t=Date.now();if(!TD_V||t-TD_AT>1000){TD_AT=t;TD_V=TODAY();}return TD_V;}; /* le jour, relu au plus une fois par seconde */
const nowLive=()=>{const n=new Date();return pad(n.getHours())+':'+pad(n.getMinutes());};
const TODAY=()=>{try{const t=localStorage.getItem('trace:testToday');if(t&&/^\d{4}-\d{2}-\d{2}$/.test(t))return t;}catch(e){} /* tests seulement : figer la date (le planning ignore le week-end) */const n=new Date();return n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate());};
export const espaceToday=()=>DATA?DATA.today:TODAY();
const D=s=>{const [y,m,d]=String(s||(DATA?DATA.today:TODAY())).slice(0,10).split('-').map(Number);return new Date(y,m-1,d,12)};
const iso=dt=>dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());
const fDate=s=>{if(!s)return '—';const [y,m,d]=String(s).slice(0,10).split('-');return d+'/'+m+'/'+y};               // jj/mm/aaaa
const fJour=s=>['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'][D(s).getDay()]+' '+s.slice(8,10)+'/'+s.slice(5,7);
const jours=s=>s?Math.round((D(s)-D(DATA.today))/864e5):null;                                      // jours restants (négatif = passé)
const hm=at=>{const t=at.slice(-5);return +t.slice(0,2)*60+ +t.slice(3)};                   // minutes depuis minuit
const fHeure=at=>{const t=at.slice(-5);return (+t.slice(0,2))+' h '+t.slice(3)};            // 7 h 32
const fDuree=m=>Math.floor(m/60)+' h '+pad(m%60);                                           // 8 h 06
const MOIS=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const fMois=s=>MOIS[+s.slice(5,7)-1]+' '+s.slice(0,4);
function semaineDe(k){const t=D(DATA?DATA.today:TODAY()),l=new Date(t);l.setDate(t.getDate()-((t.getDay()+6)%7)+7*k); // k = 0 semaine en cours, -1 la précédente, 1 la suivante
  return [0,1,2,3,4].map(i=>{const d=new Date(l);d.setDate(l.getDate()+i);return iso(d)})}
function semaine(){return semaineDe(0)}
function numSemaine(s){const d=D(s);d.setDate(d.getDate()+3-((d.getDay()+6)%7));const j=new Date(d.getFullYear(),0,4,12);
  return 1+Math.round(((d-j)/864e5-3+((j.getDay()+6)%7))/7)}

/* ════════════════════════════════════════════════════════════════════
   4. LOGIQUE MÉTIER (à reprendre dans l'appli)
   ════════════════════════════════════════════════════════════════════ */
const pers=id=>DATA.personnes.find(p=>p.id===id)||DATA.inconnus[id]||(DATA.inconnus[id]={id,prenom:String(id||'?').split('@')[0],nom:'',email:'',tel:'',poste:'autre',type:'salarie',admin:false,active:false,rights:{},contrat:null,urgence:null,inconnu:true}); /* un id inconnu (compte supprimé) ne casse rien */
const site=id=>(id&&DATA.chantiers.find(c=>c.id===id))||{id:id||null,nom:id?String(id):'—',ville:'',bureau:id==='siege',stub:true};
const site_=site; /* id inconnu ou absent : stub, jamais null (les gabarits lisent .nom) */
const poste=p=>DATA.postes[p.poste];
const famille=p=>DATA.familles[poste(p).fam];
const nomC=p=>p.prenom+' '+p.nom;
/* Planning : chantiers d'une personne un jour donné (rien avant l'entrée, après la fin de contrat, ni le week-end) */
function planDe(id,d){
  const p=pers(id),wd=D(d).getDay();
  if(!p||wd===0||wd===6||d<p.entree||(p.contrat&&p.contrat.fin&&d>p.contrat.fin))return [];
  return (DATA.planning[id]&&DATA.planning[id][d])||(DATA.affectations[id]?[DATA.affectations[id]]:[]);
}
const siteJour=p=>{const id=planDe(p.id,DATA.today)[0];return id?site(id):null;};
/* Plusieurs chantiers dans la journée : celui où la personne en est = un de plus à chaque départ inter-chantier pointé */
function siteActuel(p){const ids=planDe(p.id,DATA.today),x=ptDe(p.id,DATA.today);if(!x)return ids[0]?site(ids[0]):null;
  const c=calc(x);const id=(c.route&&c.route.vers)||c.cur||ids[0];return id?site(id):null} /* 19/11 soir : en route → le chantier où il va ; sinon celui où il est (calc suit les trajets de la journée) ; journée commencée sur un autre chantier que le planning → celui du pointage */
/* Qui est avec moi sur ce chantier ce jour-là (hors responsables du chantier, listés à part) */
function avecMoi(me,siteId,d){const c=site(siteId);
  return DATA.personnes.filter(p=>p.id!==me.id&&p.id!==c.chef&&p.id!==c.conducteur&&(p.active||p.invite)&&planDe(p.id,d).includes(siteId))}
/* Productions */
const PROD={soudures:['soudure','soudures'],sst:['SST','SST'],bout:['bout de ligne','bouts de ligne'],retractions:['manchon','manchons'],fils:['DH','DH'],bouchons:['bouchon','bouchons'],heures:["h d'engin","h d'engin"]}; /* 27/10 soir : sst = points SST pris (raccordement à l'intérieur, photo) — une SST du DN, pas une soudure */ /* plus de pouces à l'écran (Ethan 09/10) : soudures par DN, manchons par DN tube / enveloppe */
const OPERATEURS=['soudeur','tuyauteur','manchonneur','chauffeur_engin'];
const ENCADRE=['chef','conducteur']; // ils voient la production de leur équipe, pas la leur
function prodIds(me){ // de qui je vois la production : la mienne (opérateur) ou celle de mon équipe (chef de chantier)
  if(OPERATEURS.includes(me.poste))return [me.id];
  if(ENCADRE.includes(me.poste))return equipeDe(me).filter(p=>p.active&&OPERATEURS.includes(p.poste)).map(p=>p.id);
  return null;
}
function addProd(t,o){ // additionne deux productions, détail par DN compris
  for(const k in o){if(k==='dn'||k==='mdn'||k==='sdn'||k==='bdn'){t[k]=t[k]||{};for(const n in o[k])t[k][n]=(t[k][n]||0)+o[k][n]}else t[k]=(t[k]||0)+o[k]}
  return t}
function prodJour(ids,d){const t={};
  ids.forEach(id=>{addProd(t,(DATA.productions[id]||{})[d]||{});
    if(ids.length===1&&pers(id).poste==='tuyauteur'){const n=poucesRecus(id,d);if(n)t.pouces=(t.pouces||0)+n}}); // en total d'équipe, on ne recompte pas les pouces du soudeur
  return t}
const dnListe=dn=>Object.keys(dn||{}).filter(k=>dn[k]).sort((a,b)=>parseFloat(a)-parseFloat(b)); /* clés « 100 » (soudure) ou « 100/200 » (manchon : DN tube / enveloppe) */
const dnTxt=dn=>dnListe(dn).map(k=>'DN '+k+' × '+dn[k]).join(' · ');
const dnChips=dn=>dnListe(dn).length?`<div class="eq-dn">${dnListe(dn).map(k=>`<span>DN ${k} · <b>${dn[k]}</b></span>`).join('')}</div>`:'';
const prodTxt=o=>Object.keys(PROD).filter(k=>o&&o[k]).map(k=>nb(o[k])+' '+PROD[k][o[k]>1?1:0]+(k==='soudures'&&o.dn?' ('+dnTxt(o.dn)+')':'')+(k==='sst'&&o.sdn?' ('+dnTxt(o.sdn)+')':'')+(k==='bout'&&o.bdn?' ('+dnTxt(o.bdn)+')':'')+(k==='retractions'&&o.mdn?' ('+dnTxt(o.mdn)+')':'')).join(' · ');
/* Météo : pictogramme, libellé, aplat de fond de la scène */
const METEO={chaud:['☀️','Chaud','#FBEBCB'],frais:['⛅','Frais','#E4EEF6'],froid:['❄️','Froid','#E9ECF3'],pluie:['🌧️','Pluie','#DCE5EA']};
function meteoDe(siteId,d){const c=site(siteId);if(!c)return null;const m=(DATA.meteo[c.id]&&DATA.meteo[c.id][d])||(DATA.meteo[c.ville]&&DATA.meteo[c.ville][d]);return m?{k:m[0],t:m[1],mm:m[2]}:null}
const chefDe=p=>{const c=siteJour(p);return c&&c.chef&&c.chef!==p.id?pers(c.chef):null};
const RH=['resp_rh','assist_rh','charge_dev_rh'];

/* Droits : ceux de l'appli (acces.js : défauts du poste → plafond du type → ajustements → administrateur). L'administrateur a tout, mais ne pointe pas pour autant :
   pointage.self est pris SANS le joker administrateur ; 'admin' = le drapeau du compte. */
function droits(p){const acc=p._acc||{poste:p.poste,type:p.type,admin:p.admin,rights:p.rights,active:p.active};const e=A.rights(acc);const self=!!A.rights(Object.assign({},acc,{admin:false}))['pointage.self'];
  return Object.assign({},e,{'pointage.self':self,admin:!!acc.admin&&acc.active!==false});}
const can=(p,r)=>((r==='achats.bdc'||r==='achats.bdcTous')&&!featOn('bdc'))?false:!!droits(p)[r]; /* 23/12 : + option « Bons de commande » */

/* Qui je vois dans l'annuaire : un intérimaire ne voit que son chantier, les invités ne sont visibles que du bureau */
function visibles(me){
  if(!can(me,'team.view'))return [];
  let l=DATA.personnes.filter(p=>p.active||can(me,'dossier.edit'));
  if(me.type==='interim'){const mine=new Set(planDe(me.id,DATA.today));l=l.filter(p=>p.id===me.id||planDe(p.id,DATA.today).some(x=>mine.has(x)));} /* intérimaire : l'équipe de son chantier du jour (planning) */
  return l;
}
/* Qui j'encadre : chef = ses chantiers, conducteur = ses chantiers, sinon tout le monde si j'ai un droit d'équipe */
function equipeDe(me){
  const autres=DATA.personnes.filter(p=>p.id!==me.id);
  /* 12/10 (Ethan : « chaque encadrant ne voit que ses équipes ») : sur la SEMAINE du planning — chef : les gens de ses chantiers (fiche) et de SON équipe (lettre) là où un autre est chef ; conducteur : les gens placés sur ses chantiers */
  const js=semaineDe(0);const wk=weekKey(js[0]);const aff=(PLANNING[wk]||{}).aff||{};
  if(me.poste==='chef')return autres.filter(p=>{const c=siteJour(p);if(c&&c.chef===me.id)return true;return js.some(d=>planDe(p.id,d).some(id=>{const c2=site(id);if(c2.chef===me.id)return true;const t=teamOf(aff,me.id,id);return !!t&&teamOf(aff,p.id,id)===t&&planDe(me.id,d).includes(id);}));});
  if(me.poste==='conducteur')return autres.filter(p=>{const c=siteJour(p);if(c&&c.conducteur===me.id)return true;return js.some(d=>planDe(p.id,d).some(id=>site(id).conducteur===me.id));});
  if(can(me,'pointage.validate')||can(me,'qse.manage')||can(me,'dossier.edit')){if(!PERIM_SECT.includes(me.poste)||me.admin)return autres;const P=perim(me);return autres.filter(p=>P.pers(p.id));} /* 23/12 : responsable = les gens de son secteur (ou placés cette semaine sur un de ses chantiers) */
  return [];
}
const equipeIds=me=>new Set(equipeDe(me).map(p=>p.id));
/* 31/10 (lot PI) — POINTAGES À VALIDER : l'équipe se lit dans la SEMAINE DU POINTAGE (avant : la semaine en cours → le lundi matin, tant que le planning de la
   semaine n'était pas fait, le chef et le conducteur ne voyaient plus les pointages du vendredi) ; + le chantier du pointage (chef / conducteur de sa fiche). */
const kOfDay=d=>{const x=D(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return Math.round((x-D(semaineDe(0)[0]))/(7*864e5));};
function equipeSem(me,k){if(!k)return equipeDe(me);const autres=DATA.personnes.filter(p=>p.id!==me.id);const js=semaineDe(k);const aff=(PLANNING[weekKey(js[0])]||{}).aff||{};
  if(me.poste==='chef')return autres.filter(p=>js.some(d=>planDe(p.id,d).some(id=>{const c2=site(id);if(c2.chef===me.id)return true;const t=teamOf(aff,me.id,id);return !!t&&teamOf(aff,p.id,id)===t&&planDe(me.id,d).includes(id);})));
  if(me.poste==='conducteur')return autres.filter(p=>js.some(d=>planDe(p.id,d).some(id=>site(id).conducteur===me.id)));
  return equipeDe(me);}
/* 23/12 : un responsable ne reçoit que les pointages des chantiers de SON secteur (la personne prêtée ailleurs est validée là où elle a travaillé) ; un administrateur qui est aussi
   responsable : pareil, avec « Tous les secteurs » dans l'écran de validation (S.ptTous) */
const ptMine=(x,me)=>{if(!x||!me||x.p===me.id)return false;const c=site(x.site);if(PERIM_SECT.includes(me.poste))return (me.admin&&S.ptTous)||perim(me,true).pt(x);if((me.poste==='chef'&&c.chef===me.id)||(me.poste==='conducteur'&&c.conducteur===me.id))return true;const k=kOfDay(x.d);const E=DATA._eqs||(DATA._eqs={});const ck=me.id+'|'+k;if(!E[ck])E[ck]=new Set(equipeSem(me,k).map(p=>p.id));return E[ck].has(x.p);};
const ptsAValider=me=>DATA.pointages.filter(x=>ptMine(x,me)&&aValider(x,me));
function accueilType(p){
  if(p.poste==='chef'||p.poste==='conducteur')return 'chef';
  if(RH.includes(p.poste))return 'rh';
  if(poste(p).fam==='direction'||p.poste==='resp_exploitation'||p.poste==='resp_secteur'||p.poste==='resp_operations')return 'direction';
  return 'terrain';
}

/* Habilitations : état calculé à partir de la date de fin */
function etatHab(h){
  if(!h)return 'absente';
  if(!h.fin)return 'valide';
  const j=jours(h.fin);
  return j<0?'expiree':j<DATA.config.seuilEcheance?'echeance':'valide';
}
function habsDe(p){
  const req=DATA.habRequises[p.poste]||DATA.habRequises._defaut;
  const mes=DATA.habilitations.filter(h=>h.p===p.id);
  const types=[...new Set([...req,...mes.map(h=>h.type)])];
  return types.map(type=>{
    const h=mes.find(x=>x.type===type)||null,etat=etatHab(h),j=h&&h.fin?jours(h.fin):null;
    const rang=etat==='expiree'?j:etat==='echeance'?j:etat==='absente'?1e4:2e4+(j==null?9e3:j);
    return {type,h,etat,j,rang};
  }).sort((a,b)=>a.rang-b.rang);
}
const HK={expiree:'bad',echeance:'warn',absente:'off',valide:'ok'};
function reste(x){
  if(x.etat==='expiree')return 'Expirée depuis '+(-x.j)+' j';
  if(x.etat==='echeance')return 'Expire dans '+x.j+' j';
  if(x.etat==='absente')return 'Absente';
  return x.j==null?'Valide':'Valide · '+nb(x.j)+' j';
}
function alertesHab(liste,maxJ){ // habilitations à traiter d'un groupe de personnes
  const r=[];
  liste.forEach(p=>habsDe(p).forEach(x=>{
    if(x.etat==='expiree'||(x.etat==='echeance'&&x.j<maxJ)||(x.etat==='absente'&&maxJ>=DATA.config.seuilEcheance))r.push({p,...x});
  }));
  return r.sort((a,b)=>a.rang-b.rang);
}

/* Pointage : durées calculées à partir des événements */
const ptsDe=id=>DATA.pointages.filter(x=>x.p===id);
const ptDe=(id,d)=>DATA.pointages.find(x=>x.p===id&&x.d===d);
const ptId=x=>x.p+'|'+x.d;
const ptParId=id=>{const [p,d]=id.split('|');return ptDe(p,d)};
function calc(x){
  let w=0,pa=0,it=0,st=null,t0=0,fin=null,debut=null,rt=0,av=null;const seg=[];
  /* 19/11 soir (Ethan : « deux chantiers dans la journée, ça arrive souvent ») — chaque tranche connaît son chantier : cur = celui où il est, tr = le trajet en cours
     (de → vers, relevés de position au départ et à l'arrivée). Une pause prise EN ROUTE reprend en route (av = l'état d'avant la pause). */
  let cur=x.site||null,tr=null,ids=null;const trajets=[];
  /* 07/12 (Ethan, Word du 04/12 soir, L16 « travail de nuit : go ») : une heure pointée le lendemain (fin après minuit) compte + 24 h — avant, la journée de nuit
     donnait une durée négative ; une journée d'un seul jour ne change pas */
  const hmX=at=>{const sa=String(at||'');let t=hm(sa);const dd=sa.slice(0,10);if(/^\d{4}-\d{2}-\d{2}$/.test(dd)&&x.d&&dd>x.d)t+=1440*Math.max(0,Math.round((D(dd)-D(x.d))/864e5));return t;};
  const suivant=()=>{if(!ids)ids=planDe(x.p,x.d);const i=ids.indexOf(cur);if(i<0)return ids[0]||null;return ids.length>1?ids[(i+1)%ids.length]:null;}; /* pas de chantier choisi : le suivant du planning ce jour-là (2 chantiers et plus) ; parti d'un chantier hors planning : celui du planning */
  const add=t=>{if(st){const d=t-t0;if(st==='w')w+=d;else if(st==='p'){pa+=d;if(tr&&av==='i')tr.pause+=Math.max(0,d);}else it+=d;if(d>0)seg.push({k:st,a:t0,b:t,site:st==='w'?cur:null,tr:st==='i'?tr:null})}};
  for(const e of (x.events||[])){
    if(e.t==='route'){if(!e.non)rt+=Math.max(0,+e.min||0);continue;} /* 10/11 nuit : trajet inter-chantier ENTRE DEUX JOURNÉES (déclaré le soir ou le lendemain matin) — payé à part, jamais majoré, hors journée */
    const t=hmX(e.at);add(t);t0=t;
    if(e.t==='start'){st='w';av=null;debut=e.at}
    else if(e.t==='resume'){st=av||'w';av=null}
    else if(e.t==='arrive'){if(tr){const v=e.site||tr.vers||null;tr.b=t;tr.fin=e.at;tr.ev1=e;tr.pos1=e.pos||null;tr.auto=!e.site&&tr.auto;tr.vers=v;tr.sans=!v;if(v)cur=v;tr=null;}else if(e.site)cur=e.site;st='w';av=null}
    else if(e.t==='pause'){if(st!=='p')av=st;st='p'}
    else if(e.t==='leave'){if(tr){tr.b=t;tr.fin=e.at;tr.sans=!tr.vers;if(tr.vers)cur=tr.vers;} /* deux départs de suite : le premier trajet s'arrête là */const v=e.vers||(e.libre?null:suivant());tr={n:trajets.length,a:t,at:e.at,b:null,fin:null,de:cur,vers:v||null,auto:!!v&&(!e.vers||!!e.auto),pos0:e.pos||null,pos1:null,pause:0,sans:false,ev0:e,ev1:null};trajets.push(tr);st='i';av=null}
    else if(e.t==='end'){if(tr){tr.b=t;tr.fin=e.at;tr.sans=!tr.vers;tr.ouvert=true;if(tr.vers)cur=tr.vers;} /* journée finie en route : le trajet s'arrête à la fin, il allait sur ce chantier */st=null;av=null;fin=e.at}
  }
  const seul=!debut&&(x.events||[]).length>0&&(x.events||[]).every(e=>e.t==='route'); /* 23/12 : route déclarée sans journée commencée */
  const enCours=!fin&&x.d===DATA.today&&!seul,manque=!fin&&x.d<DATA.today&&!seul;
  if(enCours)add(hm(DATA.now));
  /* ventilation par chantier : le travail sur le chantier où il est, le trajet sur le chantier d'ARRIVÉE (HYPOTHÈSE annoncée à Ethan le 19/11 ; arrivée inconnue : celui de départ) */
  const idx={},parSite=[];const put=(id,k,d)=>{if(!(d>0))return;const key=id||'';let o=idx[key];if(!o){o=idx[key]={site:id||null,w:0,it:0,min:0};parSite.push(o);}o[k]+=d;o.min+=d;};
  seg.forEach(g=>{if(g.k==='w')put(g.site,'w',g.b-g.a);else if(g.k==='i')put(g.tr?(g.tr.vers||g.tr.de):cur,'it',g.b-g.a);});
  const route=!fin&&tr?tr:null; /* le trajet en cours (en route, ou en pause pendant le trajet) */
  return {w,pa,it,rt,total:w+it,fin,debut,enCours,manque,etat:st,avant:st==='p'?av:null,seg,cur,route,trajets,parSite,multi:parSite.length>1,seul};
}
function statutPt(x){
  const c=calc(x);
  if(c.manque&&x.status==='declare')return {k:'bad',mot:'Fin manquante'};
  if(c.enCours)return {k:'off',mot:c.etat==='p'?'En pause':c.etat==='i'?'En route':'En cours'};
  if(valDef(x)){const v=dernNiv(x,3);return {k:'ok',mot:'Validé définitivement'+(v?' par '+pers(v.by).prenom:'')};} /* 07/12 nuit (lot C) : 3e niveau */
  if(valFinal(x)){const v=pers(dernNiv(x,2).by);return {k:'ok',mot:'Validé par '+(v.poste==='conducteur'?'le conducteur':v.prenom)+' · attend la validation définitive'}}
  if(x.status==='corrige')return {k:'ink',mot:'Corrigé par le chef · attend le conducteur'};
  if(aNiv(x,1))return {k:'ok',mot:'Visé par le chef · attend le conducteur'}; /* 31/10 (lot PI) : l'étape suivante est dite (le gars voit où en est sa journée) */
  return {k:'warn',mot:valChef(x)?'Déclaré · à valider par le conducteur':'Déclaré · à viser par le chef ou à valider par le conducteur'};
}
/* 07/12 nuit (lot C, Ethan, Word v2 L18 : « sur un chantier où il y a conduc et chef de chantier, le chef de chantier peut valider avant le conduc et c'est au conduc de
   valider ; mais le conduc peut valider directement aussi et ça saute le chef ; le responsable d'exploitation derrière a la vraie validation définitive et doit voir
   qui a approuvé en dessous ») — TROIS NIVEAUX :
     1 · le chef de chantier VISE (facultatif) ;
     2 · le conducteur de travaux VALIDE, avec ou sans le visa du chef (et tout autre valideur hors de la chaîne : RH, bureau…) ;
     3 · le responsable d'exploitation, le responsable de secteur, la direction, l'administrateur : VALIDATION DÉFINITIVE (il voit qui a visé, qui a validé).
   Chaque validation garde son niveau (v.n, posé à l'enregistrement) ; une validation d'avant (sans n) prend le niveau du poste de la personne.
   « Validé » pour la suite (paie, navettes, débours, x.status) ne change pas : dès le niveau 2, comme avant. Le pointage d'un chef de chantier (ou d'un chantier
   sans chef) n'a pas de visa. */
const estChef=id=>pers(id).poste==='chef';
/* 31/10 (lot PI) : chantier SANS chef de chantier ce jour-là (fiche sans chef, aucun chef placé dessus) → pas d'étape « chef » : le conducteur valide directement
   (avant : le pointage attendait un chef qui n'existe pas, pour toujours) */
const sansChef=x=>{if(!DATA)return false;const c=site(x.site);if(c.chef)return false;return !DATA.personnes.some(p=>p.poste==='chef'&&p.active&&p.id!==x.p&&planDe(p.id,x.d).includes(x.site));};
export const N3_POSTES=['resp_exploitation','resp_secteur','resp_operations','gerant','dir_adjointe','dir_technique'];
const nivDe=p=>!p?2:p.poste==='chef'?1:p.poste==='conducteur'?2:(N3_POSTES.includes(p.poste)||p.admin)?3:2;
const vNiv=v=>v&&+v.n>=1&&+v.n<=3?+v.n:nivDe(pers(v&&v.by));
const aNiv=(x,n)=>(x.val||[]).some(v=>vNiv(v)===n);
const dernNiv=(x,n)=>(x.val||[]).filter(v=>vNiv(v)===n).pop()||null;
const valChef=x=>estChef(x.p)||aNiv(x,1)||aNiv(x,2)||aNiv(x,3)||sansChef(x);
const valFinal=x=>aNiv(x,2)||aNiv(x,3);
const valDef=x=>aNiv(x,3);
const niveau=me=>nivDe(me);
/* à valider = dans MA file (compteurs, « Tout valider ») : chef → pas encore visé ni validé ; conducteur → pas encore validé (sans attendre le visa) ;
   niveau 3 → validé par le conducteur, pas encore définitif. peutValider = le bouton : le niveau 3 peut aussi valider une ligne pas encore validée en dessous. */
/* 09/12 soir (Ethan, L19 : « quand quelqu'un est en congé, rien ne doit être bloqué : si le chef de chantier est en congé, le responsable d'exploitation peut valider ;
   si le responsable d'exploitation ou le conducteur l'est, le responsable de secteur peut valider aussi, et ça vaut validation définitive ») : la paie reste sur la
   validation du conducteur (ou au-dessus) ; un niveau au-dessus peut toujours valider à la place (déjà : le conducteur sans le visa, le niveau 3 sans le conducteur —
   sa validation vaut définitive) ; en plus, une ligne dont le conducteur du chantier est ABSENT (congé posé) entre d'office dans la file du niveau 3. */
const condAbsent=x=>{try{const c=site(x.site);const cid=c&&c.conducteur;if(!cid)return false;const t=todayIso();return !!(absDe(cid,t)||absDe(cid,x.d));}catch(e){return false;}};
function aValider(x,me){
  if(calc(x).enCours)return false;const n=niveau(me);
  return n===1?!valChef(x):n===2?!valFinal(x):(valFinal(x)||condAbsent(x))&&!valDef(x);
}
const peutValider=(x,me)=>!calc(x).enCours&&(niveau(me)===3?!valDef(x):aValider(x,me));
const attendChef=x=>!calc(x).enCours&&!valChef(x);
function totSemaine(id,k,js){ // js : liste de jours précise (mois), sinon la semaine k
  const t={w:0,pa:0,it:0,total:0,n:0,val:0,att:0,corr:0};
  (js||semaineDe(k||0)).forEach(d=>{const x=ptDe(id,d);if(x){const c=calc(x);t.w+=c.w;t.pa+=c.pa;t.it+=c.it;t.total+=c.total;t.n++;
    if(x.status==='valide')t.val++;else if(x.status==='corrige')t.corr++;else if(!c.enCours)t.att++}});
  return t;
}
const EVT={start:'début',pause:'pause',resume:'reprise',leave:'début de trajet',arrive:'fin de trajet',end:'fin',route:'trajet inter-chantier'}; /* 19/11 soir : « début / fin de trajet » (le trajet DANS la journée) ; « trajet inter-chantier » reste celui entre deux journées, payé à part */

/* ════════════════════════════════════════════════════════════════════
   4 bis. AVATARS SCR : branchement du kit (profil stocké, contexte calculé)
   ════════════════════════════════════════════════════════════════════ */
const KIT=typeof avatarModele==='function'&&typeof avatarSVG==='function'; // faux si avatar-scr.js n'est pas chargé : retour aux initiales
const AV=KIT?new EditorLogic():null;
const avPoste=p=>KIT?(DATA.avatarPostes[p.poste]||null):null;
function annees(s){if(!s)return 0;const a=D(s),t=D(DATA.today);let n=t.getFullYear()-a.getFullYear();
  if(t.getMonth()<a.getMonth()||(t.getMonth()===a.getMonth()&&t.getDate()<a.getDate()))n--;return Math.max(0,n)}
/* Profil = ce qui est stocké. Le poste vient du compte, pas du salarié. */
function avProfil(p){return Object.assign(AV.profilInitial(),DATA.avatars[p.id]||{},{poste:avPoste(p)})}
/* Contexte = calculé à l'affichage, jamais saisi par le salarié */
function avContexte(p){
  const c=DATA.avatarCompteurs[p.id]||{},x=ptDe(p.id,DATA.today),ch=siteActuel(p);
  let cx=null;try{cx=cadCtxAvatar(cadX(),p);}catch(e){console.warn(e);} /* 16/11 (lot CA) : étincelles = semaines d'affilée au-dessus de la cadence, paliers = pouces cumulés (semaines figées) ; option éteinte ou cadences pas publiées : comme avant */
  return Object.assign({
    /* tenue de travail pendant les heures pointées ; pour ceux qui ne pointent pas (bureau, encadrement) : jours ouvrés, 8 h – 18 h (HYPOTHÈSE) */
    vue:(can(p,'pointage.self')?x&&calc(x).enCours:[1,2,3,4,5].includes(D(DATA.today).getDay())&&DATA.now>='08:00'&&DATA.now<'18:00')?'travail':'perso',
    meteo:((ch&&meteoDe(ch.id,DATA.today))||{k:'frais'}).k, // météo du jour du chantier : elle fixe la tenue de travail
    realisations:cx?cx.realisations:(c.realisations||0),jours:c.jours||0,qualite:c.qualite||0,radio:c.radio||0,cadence:cx?cx.cadence:(c.cadence||0),
    anciennete:annees(p.entree)                         // années pleines depuis la date d'entrée
  });
}
/* Enveloppe du kit. RÈGLE SCR : la médaille d'ancienneté ne se porte qu'en tenue de travail, jamais hors travail.
   Le kit ne la retire pas en tenue perso : on le fait ici, sans toucher au kit. À reporter dans le kit (cfgPerso). */
function avModele(profil,ctx){
  const m=avatarModele(profil,ctx);
  if(m.perso){const z={medailleAns:0,medailleNiveau:0};Object.assign(m.cfg,z);
    for(const k in m.groupes)if(k!=='medailleNiveaux')m.groupes[k].forEach(o=>{if(o.cfg)Object.assign(o.cfg,z)})}
  return m;
}
let AVM={};                                             // cache d'un rendu, vidé à chaque render()
/* vue = 'travail' | 'perso' pour forcer une tenue ; sinon celle du moment (pointage) */
function avM(p,vue){const k=p.id+'/'+(vue||'');if(AVM[k])return AVM[k];const c=avContexte(p);if(vue)c.vue=vue;return AVM[k]=avModele(avProfil(p),c)}
/* Modèle de l'écran « Mon avatar » : la tenue qu'on modifie (au travail / hors travail) est un choix d'écran */
function avMe(me){return avM(me,S.avVue||null)}
/* Personnage en pied sur son disque (fiche du salarié) */
function figure(m,t,nu){ // nu = sans le disque de fond (dans une scène)
  return `<span class="eq-fig" style="width:${t}px;height:${Math.round(t*1.8)}px">${nu?'':`<i style="background:${m.fond};width:${t}px;height:${t}px;left:0;top:${Math.round(t*.036)}px"></i>`}<b style="left:${Math.round(t*.18)}px;top:${Math.round(t*1.69)}px;width:${Math.round(t*.64)}px;height:${Math.round(t*.057)}px"></b>${avatarSVG(m.cfg,t)}</span>`;
}
/* Tenue de travail d'une personne un jour donné sur un chantier donné : elle suit la météo prévue, automatiquement */
function avJour(p,d,siteId){const k=p.id+'/'+d+'/'+siteId;if(AVM[k])return AVM[k];
  const c=avContexte(p),m=meteoDe(siteId,d);c.vue='travail';c.meteo=m?m.k:'frais';return AVM[k]=avModele(avProfil(p),c)}
/* Binômes : pouces crédités au tuyauteur = cumul des pouces de son ou ses soudeurs ce jour-là */
function binome(tuy,d){return (DATA.equipes||[]).find(e=>e.tuyauteur===tuy&&e.d===d)||null}
function poucesRecus(tuy,d){const b=binome(tuy,d);return b?b.soudeurs.reduce((s,id)=>s+(((DATA.productions[id]||{})[d]||{}).pouces||0),0):0}
/* ════════════════════════════════════════════════════════════════════
   5. BRIQUES D'AFFICHAGE
   ════════════════════════════════════════════════════════════════════ */
const etat=(k,mot)=>`<span class="eq-etat"><i class="eq-dot eq-${k}"></i>${esc(mot)}</span>`;
function avatar(p,cls){
  if(KIT&&avPoste(p)){const m=avM(p);return `<span class="eq-av">${avatarMedaillon(m.cfg,cls?60:34,m.fond)}</span>`}
  const txt=((p.prenom||'')[0]||'')+((p.nom||'')[0]||'')||'?';
  return `<span class="ini ${cls||''}" style="background:${famille(p).couleur}">${txt}</span>`;
}
const tagType=p=>p.type==='interim'?` <span class="eq-tag">Intérim${p.contrat&&p.contrat.fin?' · fin '+fDate(p.contrat.fin).slice(0,5):''}</span>`:'';
function contratTxt(p){
  const c=p.contrat;if(!c)return '—';
  if(c.type==='CDI')return 'CDI';
  if(c.type==='CDD')return 'CDD'+(c.fin?' jusqu\'au '+fDate(c.fin)+' (dans '+jours(c.fin)+' j)':'');
  return 'Intérim'+(c.agence?' · '+c.agence:'')+(c.fin?' · fin de mission '+fDate(c.fin)+' (dans '+jours(c.fin)+' j)':'');
}
function barre(c){ // 6 h → 19 h
  return `<span class="eq-bar">${c.seg.filter(s=>s.k!=='p').map(s=>`<i class="eq-${s.k}" style="left:${Math.max(0,(s.a-360)/7.8).toFixed(1)}%;width:${((s.b-s.a)/7.8).toFixed(1)}%"></i>`).join('')}</span>`;
}
function resumePt(c){
  return ['travail '+fDuree(c.w),'pause '+fDuree(c.pa),c.it?'inter-chantier '+fDuree(c.it):''].filter(Boolean).join(' · ');
}
function htmlHab(x){ // une habilitation ; la pièce jointe se consulte en touchant la ligne
  const T=DATA.habTypes[x.type],h=x.h;
  const piece=h?(h.piece==='pdf'?'📎 Voir le PDF':h.piece==='photo'?'📷 Voir la photo':'Aucune pièce'):'';
  const sous=h?[h.num&&'n° '+h.num,h.fin?'Échéance '+fDate(h.fin):'Sans échéance',piece].filter(Boolean).join(' · '):'À fournir aux RH';
  const in_=`<span class="eq-grow"><span class="eq-t">${esc(T.label)}</span><span class="eq-s">${esc(sous)}</span></span>${etat(HK[x.etat],reste(x))}`;
  return h&&h.piece&&h.url?`<a class="eq-row" href="${esc(h.url)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${in_}</a>`:`<div class="eq-row">${in_}</div>`;
}
function htmlAlerte(a){ // une ligne d'échéance avec le nom de la personne
  return `<button class="eq-row" data-act="fiche" data-v="${a.p.id}">${avatar(a.p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(a.p))}</span><span class="eq-s">${esc(DATA.habTypes[a.type].label)}${a.h&&a.h.fin?' · '+fDate(a.h.fin):''}</span></span>${etat(HK[a.etat],reste(a))}</button>`;
}
function detailPt(x,c){
  const ev=x.events.map(e=>e.t==='route'?'🚐 '+(e.non?'pas de trajet inter-chantier (déclaré)':'trajet inter-chantier '+fMin(+e.min||0)+(e.quand==='soir'?' (le soir)':e.quand==='matin'?' (le matin)':'')+(e.de&&e.vers?' · '+site(e.de).nom+' → '+site(e.vers).nom:'')):fHeure(e.at)+' '+EVT[e.t]+(e.t==='leave'&&e.vers?' → '+site(e.vers).nom:e.t==='arrive'&&e.site?' ('+site(e.site).nom+')':'')+(e.pos?' 📍':'')).join(' · '); /* 10/11 nuit : trajet entre deux journées · 19/11 : départ vers un chantier choisi */
  const v=x.val.map(v=>nomC(pers(v.by))).join(', ');
  return `<div class="eq-detail"><div>${esc(ev)}</div><div>${esc(resumePt(c))}</div>${c.trajets.length?`<div>${esc(trajetsTxt(c))}</div>`:''}${c.multi?`<div>Par chantier : ${esc(ventilTxt(c))}</div>`:''}
    ${piEtapes(x,piX())}${x.corr||v||(x.events||[]).some(e=>e.late)?piTrace(x,piX()):'' /* 31/10 (lot PI) : étapes + qui a validé / corrigé quoi (corrections successives, journée saisie, fin indiquée après coup) */}
    <div class="hint">📍 Position relevée au début et à la fin de la journée, au départ et à l'arrivée d'un trajet — une trace de l'endroit, pas un suivi.</div></div>`;
}
function htmlJour(p,d){
  const x=ptDe(p.id,d);
  if(!x)return `<div class="eq-row"><span class="eq-grow"><span class="eq-t">${fJour(d)}</span><span class="eq-s">${d>DATA.today?'À venir':'Pas de pointage'}</span></span></div>`;
  const c=calc(x),st=statutPt(x),id=ptId(x);
  return `<button class="eq-row" data-act="jour" data-v="${id}"><span class="eq-grow"><span class="eq-t">${fJour(d)} <span class="eq-s">· ${esc(sitesTxt(x,c))}</span></span>${barre(c)}<span class="eq-s">${esc(resumePt(c))}</span></span><span class="eq-right"><b>${fDuree(c.total)}</b>${etat(st.k,st.mot)}</span></button>${S.open[id]?detailPt(x,c):''}`;
}

/* ── Cartes : identité et fiche ── */
const adresseTxt=p=>{const a=p&&p.adresse;if(!a)return '';if(typeof a==='string')return a;return [a.voie,[a.cp,a.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');}; /* 12/10 (Ethan : « je ne vois pas où sont les adresses des gars ») */
function cIdent(p,autre){
  const c=siteJour(p);
  const scr=KIT&&avPoste(p);
  return `<div class="card"><div class="eq-id">${scr?figure(avM(p),84):avatar(p,'eq-lg')}<div class="eq-grow">
    <div class="eq-name">${esc(nomC(p))}${p.admin?' ★':''}</div>
    <div class="eq-etat"><i class="eq-dot" style="background:${famille(p).couleur}"></i>${esc(poste(p).label)} · ${famille(p).label}</div>
    <div class="eq-s">${p.type==='interim'?'Intérimaire':p.type==='visiteur'?'Visiteur':'Salarié'}${c?' · 📍 '+esc(c.nom):''}</div></div></div>
    ${p.type==='interim'&&p.contrat&&p.contrat.fin?`<div class="eq-kv" style="margin-top:10px"><span>Mission</span><span>${esc(p.contrat.agence||'')} · jusqu'au ${fDate(p.contrat.fin)} ${etat(jours(p.contrat.fin)<=30?'warn':'ok','dans '+jours(p.contrat.fin)+' j')}</span></div>`:''}
    ${p.invite?`<div class="hint" style="margin-top:8px">Invité, pas encore connecté.</div>`:''}
    ${scr&&!autre?`<div class="hint" style="margin-top:8px">${esc(avM(p).vueTexte)}</div><button class="btn eq-full" data-act="go" data-v="avatar">🎨 Modifier mon avatar</button>`:''}
    ${autre?`<div class="eq-acts" style="margin:10px 0 0"><a class="btn primary" data-act="tel" href="tel:${(p.tel||'').replace(/ /g,'')}">📞 Appeler</a><a class="btn" data-act="tel" href="mailto:${esc(p.email)}">✉️ E-mail</a></div>`:''}
  </div>`;
}
function cFiche(p,me){ // « Ta fiche » : seul le contact d'urgence est défini par la personne, tout le reste par les RH
  const c=siteJour(p),chef=chefDe(p),u=p.urgence;
  return `<div class="card"><h3>Ta fiche</h3><div>
    <div class="eq-kv" style="border-top:0"><span>Téléphone</span><span>${esc(p.tel)}</span></div>
    <div class="eq-kv"><span>E-mail</span><span>${esc(p.email)}</span></div>
    <div class="eq-kv"><span>Chantier du jour</span><span>${c?esc(c.nom):'—'}</span></div>
    <div class="eq-kv"><span>Chef de chantier</span><span>${chef?esc(nomC(chef)):'—'}</span></div>
    <div class="eq-kv"><span>Domicile</span><span>${adresseTxt(p)?esc(adresseTxt(p)):etat('warn','À renseigner par le bureau')}</span></div>
    <div class="eq-kv"><span>Date d'entrée</span><span>${fDate(p.entree)}</span></div>
    <div class="eq-kv"><span>Contrat</span><span>${esc(contratTxt(p))}</span></div>
    ${S.edit?'':`<div class="eq-kv"><span>Contact d'urgence ✏️</span><span>${u?esc(u.nom)+' ('+esc(u.lien)+') · '+esc(u.tel):etat('warn','À définir')}</span></div>`}</div>
    ${S.edit?`<div class="eq-form" style="margin-top:8px"><div><label class="f">Contact d'urgence — nom</label><input class="f" id="eq-urg-nom" value="${esc(u?u.nom:'')}"></div>
      <div><label class="f">Lien (épouse, père, ami…)</label><input class="f" id="eq-urg-lien" value="${esc(u?u.lien:'')}"></div>
      <div><label class="f">Téléphone du contact</label><input class="f" id="eq-urg-tel" type="tel" value="${esc(u?u.tel:'')}"></div>
      <div class="eq-acts"><button class="btn primary" data-act="editok">Enregistrer</button><button class="btn" data-act="edit">Annuler</button></div></div>`
      :`<button class="btn eq-full" data-act="edit">✏️ ${u?'Modifier':'Définir'} ton contact d'urgence</button>`}
    <div class="hint" style="margin-top:6px">🔑 Tout le reste, téléphone compris, est modifié par les RH.</div>
    <button class="btn eq-full" data-act="rgpd" style="margin-top:8px;min-height:44px">🔒 Tes données dans Tracé</button></div>`; /* 26/11 (RGPD) */
}
/* ── Cartes : accueil terrain ── */
function cChantiersSemaine(me,k,lien){ // chantier(s) de la semaine : où je suis, quels jours, avec quel chef
  const js=semaineDe(k||0),ids=[...new Set(js.flatMap(d=>planDe(me.id,d)))];
  const t=`T${ids.length>1?'es chantiers':'on chantier'} de la semaine`;
  if(!ids.length)return `<div class="card"><h3>${t}</h3><div class="eq-s">Pas de chantier prévu cette semaine.</div></div>`;
  return `<div class="card"><h3>${t} <span class="hint">· semaine ${numSemaine(js[0])}</span></h3><div class="eq-list">${ids.map(i=>{
    const c=site(i),jc=js.filter(d=>planDe(me.id,d).includes(i)),chef=c.chef&&c.chef!==me.id?pers(c.chef):null;
    return `<div class="eq-row"><span class="eq-grow"><span class="eq-big">📍 ${esc(c.nom)}</span>
      <span class="eq-s">${jc.length===5?'Toute la semaine':jc.map(d=>fJour(d).slice(0,4)).join(' ')}${jc.includes(DATA.today)?' · tu y es aujourd\'hui':''}</span>
      <span class="eq-s">${c.soudures?nb(c.faites||0)+' / '+nb(c.soudures)+' soudures':esc(c.ville)}${chef?' · chef de chantier : '+esc(nomC(chef)):''}</span></span></div>`}).join('')}</div>
    ${lien&&featOn('planning')?`<button class="btn eq-full" data-act="go" data-v="planning">Voir ta semaine</button>`:''}</div>`;
}
function cTaches(me){ // tâches qu'on m'a assignées
  if(!DATA.taches)return ''; /* source pas encore branchée (lot suivant) */
  const l=DATA.taches.filter(t=>t.p===me.id);if(!l.length)return '';
  const n=l.filter(t=>!t.fait).length;
  return `<div class="card"><h3>Tes tâches <span class="hint">· ${n} à faire</span></h3><div class="eq-list">${l.map((t,i)=>`<div class="eq-vrow"><div class="eq-row"><span class="eq-grow"><span class="eq-t">${t.fait?'✅ ':''}${esc(t.titre)}</span><span class="eq-s">${esc(t.detail)}</span>
      <span class="eq-s">📍 ${esc(site(t.site).nom)} · donnée par ${esc(nomC(pers(t.par)))} le ${fDate(t.le).slice(0,5)}</span></span>${t.fait?etat('ok','Faite'):etat('warn','À faire')}</div>
      <div class="eq-acts"><button class="btn" data-act="tache" data-v="${DATA.taches.indexOf(t)}">${t.fait?'Remettre à faire':'✅ Marquer faite'}</button><button class="btn" data-act="sim" data-v="Ouvre la tâche sur le plan du chantier (conversation, écran existant)">📍 Voir sur le plan</button></div></div>`).join('')}</div></div>`;
}
function cProdSemaine(me){ // récap de production de la semaine en cours
  const ids=prodIds(me);if(!ids)return '';
  const tot={},eq=ENCADRE.includes(me.poste);semaine().forEach(d=>addProd(tot,prodJour(ids,d)));
  return `<div class="card"><h3>${eq?'Productions de ton équipe':'Tes productions'} <span class="hint">· semaine ${numSemaine(DATA.today)}</span></h3>
    <div class="eq-big">${esc(Object.keys(PROD).filter(k=>tot[k]).map(k=>nb(tot[k])+' '+PROD[k][tot[k]>1?1:0]).join(' · ')||'Rien de compté cette semaine')}</div>${dnChips(tot.dn)}
    <div class="eq-s" style="margin-top:6px">Aujourd'hui : ${esc(prodTxt(prodJour(ids,DATA.today))||'rien pour l\'instant')}</div>
    <button class="btn eq-full" data-act="go" data-v="prod">Voir ${eq?'par personne':'tes productions'}</button></div>`;
}
/* 19/11 soir : chantiers proposés à l'arrivée d'un trajet — ceux du planning du jour, puis son secteur, puis les autres ; celui d'où il part en dernier (« retour ») */
function destOpts(pid,cur,de){const plan=planDe(pid,DATA.today);let sect='';try{sect=secteurDe(pers(pid))||'';}catch(e){}const rg=c=>c.id===de?3:plan.includes(c.id)?0:(!sect||!c.secteur||c.secteur===sect)?1:2;
  const L=DATA.chantiers.filter(c=>c&&!c.bureau).slice().sort((a,b)=>(rg(a)-rg(b))||(String(a.nom)<String(b.nom)?-1:1));
  return `<option value="">${cur?'— à préciser —':'— choisir le chantier —'}</option>`+L.map(c=>`<option value="${esc(c.id)}"${c.id===cur?' selected':''}>${c.id===de?'↩ retour sur ':''}${esc(c.nom)}${plan.includes(c.id)&&c.id!==de?' · au planning':''}</option>`).join('');}
/* le chantier d'arrivée choisi par le gars : en route (ptdest : le trajet en cours) ou après coup (ptarr : le dernier trajet fini) */
function ptDestSet(k,v){const me=pers(S.me);const x=me&&ptDe(me.id,DATA.today);if(!x){render();return;}
  if(x.val.length||x.corr){msg('Déjà vu par ton chef : demande-lui de corriger le chantier');render();return;}
  const L=x.events.filter(e=>e.t==='leave'),lv=L[L.length-1];if(!lv){render();return;}
  if(k==='ptdest'){if(v){lv.vers=v;delete lv.auto;delete lv.libre;}else{delete lv.vers;delete lv.auto;lv.libre=true;}}
  else{const ar=x.events.filter(e=>e.t==='arrive'&&e.at>=lv.at).pop();if(!ar||!v){render();return;}ar.site=v;lv.vers=v;delete lv.auto;delete lv.libre;S.ptArr=false;}
  savePointage(x);render();if(v)msg('📍 '+(k==='ptdest'?'Tu vas sur ':'Arrivé sur ')+site(v).nom);}
/* les trajets de la journée et la répartition par chantier, en clair (ligne du chef, détail du gars) ; pos = [lat, lon] relevé au départ et à l'arrivée */
const nomSite=id=>id?site(id).nom:'chantier à préciser';
function kmPos(a,b){if(!a||!b)return null;const v=distLL(+a[1],+a[0],+b[1],+b[0])/1000;return isFinite(v)?kmRoute(v):null;}
function trajetsTxt(c){return (c.trajets||[]).map(r=>{const d=r.b!=null?Math.max(0,r.b-r.a-(r.pause||0)):null,km=kmPos(r.pos0,r.pos1);
  return '🚐 '+fHeure(r.at)+' → '+(r.fin?fHeure(r.fin):'en route')+(d!=null?' · '+fDuree(d):'')+' · '+nomSite(r.de)+' → '+(r.vers?site(r.vers).nom:'chantier à préciser')+(r.pause?' · pause '+fDuree(r.pause):'')+(km!=null?' · ≈ '+km+' km':'')+(r.pos0||r.pos1?' 📍':'');}).join(' ; ');}
function ventilTxt(c){return c.multi?c.parSite.map(o=>nomSite(o.site)+' '+fDuree(o.min)+(o.it?' (dont trajet '+fDuree(o.it)+')':'')).join(' · '):'';}
const sitesTxt=(x,c)=>c&&c.multi?c.parSite.map(o=>nomSite(o.site)).join(' → '):site(x.site).nom;
const PT_PAUSE='<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" style="vertical-align:-1px"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
/* carte POINTAGE — 23/12 (Ethan : « bien distingué, à portée de main, que tu comprennes que là tu es en train de pointer ») : la bande et le plein écran sont dans
   pointage_ui.js ; lien = dans Compagnon → Accueil (la bande, puis « Voir tes heures ») ; sans lien = Compagnon → Heures (le pointage en grand, dans la page) */
const ptX=()=>({DATA,S,can,site,siteActuel,calc,ptDe,ptIdx,totSemaine,fDuree,fHeure,fJour,hm,statutPt,nomSite,routeDe,routeQuestion,finSite,planDe,gdAddD,kmEntre,fMin,siteOpts,destOpts,etapes:x=>{try{return piEtapes(x,piX());}catch(e){return '';}},
  routeSites:(pid,cur)=>{const plan=[-1,0,1].flatMap(i=>planDe(pid,gdAddD(DATA.today,i)));const L=DATA.chantiers.filter(c=>c&&!c.bureau).slice().sort((a,b)=>((plan.includes(a.id)?0:1)-(plan.includes(b.id)?0:1))||String(a.nom).localeCompare(String(b.nom),'fr'));return `<option value="">— choisir le chantier —</option>`+L.map(c=>`<option value="${esc(c.id)}"${c.id===cur?' selected':''}>${esc(c.nom)}${c.ville&&!String(c.nom).includes(c.ville)?' · '+esc(c.ville):''}</option>`).join('');}});
initPointageUI(()=>DATA?ptX():{});
/* hors de .eq-app : ce bloc est un « conteneur » CSS, et sur un navigateur pas récent un élément fixe posé dedans suit la page au lieu de rester à l'écran */
function ptHors(me){const ici=S.tab==='accueil'||S.tab==='moi';if(!ici||viewing()){S.ptOuvert=false;return '';}ptCss();const h=(S.tab==='accueil'?ptBande(me,{fixe:true}):'')+ptPlein(me,S);return h?`<div class="eq-app pt-hors" id="pt-hors">${h}</div>`:'';}
function cPointer(me,lien){ptCss();return lien?ptBande(me)+(ptEtat(me)?`<button class="btn eq-full" data-act="go" data-v="mesheures" style="margin:-4px 0 12px">Voir tes heures</button>`:''):ptPanneau(me,S);}
function cEchPerso(me){
  const l=habsDe(me).filter(x=>x.etat!=='valide');
  return `<div class="card"><h3>Tes échéances</h3>${l.length?`<div class="eq-list">${l.map(htmlHab).join('')}</div><div class="hint" style="margin-top:6px">⚠️ Ton chef et les RH voient aussi ces alertes.</div>`:`<div>${etat('ok','Tout est à jour')}</div>`}
    <button class="btn eq-full" data-act="go" data-v="meshabs">Toutes tes habilitations</button></div>`;
}

/* ── Cartes : accueil chef ── */
function cEquipeJour(me){ // l'équipe du jour, rangée par chantier (le conducteur en a plusieurs)
  const eq=equipeDe(me).filter(p=>p.active),sites=[...new Set(eq.map(p=>siteJour(p).id))];
  const ligne=p=>{
    const x=ptDe(p.id,DATA.today);let st=can(p,'pointage.self')?etat('off','Pas pointé'):etat('off','Ne pointe pas');
    if(x){const k=calc(x);st=k.fin?etat('off','Journée finie'):k.etat==='p'?etat('off','En pause'):k.etat==='i'?etat('warn','En route depuis '+fHeure(k.route?k.route.at:x.events[x.events.length-1].at)+(k.route&&k.route.vers?' → '+site(k.route.vers).nom:'')):etat('ok','Présent depuis '+fHeure(k.debut))}
    const exp=habsDe(p).filter(h=>h.etat==='expiree').map(h=>DATA.habTypes[h.type].label);
    return `<button class="eq-row" data-act="fiche" data-v="${p.id}">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))}${tagType(p)}</span><span class="eq-s">${esc(poste(p).label)}${exp.length?' · ⚠️ '+esc(exp.join(', '))+' expirée':''}</span></span>${st}</button>`};
  return `<div class="card"><h3>${sites.length>1?'Tes équipes':'Ton équipe'} aujourd'hui <span class="hint">· ${eq.length} personne${eq.length>1?'s':''}${sites.length>1?' · '+sites.length+' chantiers':''}</span></h3><div class="eq-list">${sites.map(i=>{
    const g=eq.filter(p=>siteJour(p).id===i);
    return `<div class="eq-grp-h">📍 ${esc(site(i).nom)} <span class="hint">· ${g.length}</span></div>`+g.map(ligne).join('')}).join('')}</div></div>`;
}
/* ── Chantiers du chef ou du conducteur : avancement, stock, engins (section à creuser) ── */
const mesSites=me=>DATA.chantiers.filter(c=>!c.bureau&&(c.chef===me.id||c.conducteur===me.id));
const stockBas=i=>((DATA.stock||{})[i]||[]).filter(a=>a.qte<=a.seuil);
const locFin=i=>(DATA.engins||[]).filter(e=>e.site===i&&e.type==='loue'&&jours(e.fin)<=7);
function cMesChantiers(me){ // accueil : mes chantiers d'un coup d'œil
  const l=mesSites(me);if(!l.length)return '';
  return `<div class="card"><h3>Tes chantiers <span class="hint">· ${l.length}</span></h3><div class="eq-list">${l.map(c=>{
    const sb=stockBas(c.id).length,lf=locFin(c.id).length,n=DATA.personnes.filter(p=>p.active&&planDe(p.id,DATA.today).includes(c.id)).length;
    return `<button class="eq-row" data-act="go" data-v="chantiers"><span class="eq-grow"><span class="eq-t">📍 ${esc(c.nom)}</span><span class="eq-s">${c.soudures?Math.round((c.faites||0)/c.soudures*100)+' % des soudures · ':''}${n} personne${n>1?'s':''} aujourd'hui</span></span>
      <span class="eq-right">${sb?etat('warn',sb+' article'+(sb>1?'s':'')+' à commander'):etat('ok','Stock bon')}${lf?etat('warn',lf+' location'+(lf>1?'s':'')+' qui finit'):''}</span></button>`}).join('')}</div>
    <button class="btn eq-full" data-act="go" data-v="chantiers">Stock et engins de tes chantiers</button></div>`;
}
function vChantiers(me){
  const l=mesSites(me),cond=me.poste==='conducteur';
  return `<h2 class="vt">Tes chantiers <span class="hint">· ${l.length}</span></h2>
    <div class="eq-sems">${l.map(c=>{
      const st=(DATA.stock||{})[c.id]||[],en=(DATA.engins||[]).filter(e=>e.site===c.id),mt=meteoDe(c.id,DATA.today),pc=c.soudures?Math.round((c.faites||0)/c.soudures*100):0;
      const gens=DATA.personnes.filter(p=>p.active&&planDe(p.id,DATA.today).includes(c.id));
      return `<div class="card"><div class="eq-big">📍 ${esc(c.nom)}</div>
        <div class="eq-s">${esc(c.ville)}${mt?' · '+METEO[mt.k][0]+' '+METEO[mt.k][1].toLowerCase()+' '+mt.t+' °C':''} · ${gens.length} personne${gens.length>1?'s':''} aujourd'hui${c.chef?' · chef de chantier : '+esc(nomC(pers(c.chef))):''}</div>
        <div class="eq-s" style="margin-top:6px">${nb(c.faites||0)} / ${nb(c.soudures||0)} soudures · <b style="color:var(--ink)">${pc} %</b></div><span class="eq-prog" style="display:block"><i style="width:${pc}%"></i></span>
        <div class="eq-lab">Stock <span class="hint">· ${st.length} article${st.length>1?'s':''} suivis</span></div>
        <div class="eq-list">${st.map(a=>`<div class="eq-row" style="min-height:44px"><span class="eq-grow"><span class="eq-t" style="font-weight:400">${esc(a.art)}</span></span><span class="eq-right"><b>${a.qte}</b>${a.qte<=a.seuil?etat('warn','À commander (seuil '+a.seuil+')'):etat('ok','Bon')}</span></div>`).join('')}</div>
        <div class="eq-lab">Engins sur le chantier <span class="hint">· ${en.length}</span></div>
        <div class="eq-list">${en.map(e=>{const j=e.type==='loue'?jours(e.fin):null;
          return `<div class="eq-row" style="min-height:44px"><span class="eq-grow"><span class="eq-t">🚜 ${esc(e.nom)}</span><span class="eq-s">${e.type==='loue'?'Loué · '+esc(e.loueur)+' · jusqu\'au '+fDate(e.fin):'En propre · SCR'}${e.chauffeur?' · chauffeur : '+esc(nomC(pers(e.chauffeur))):''}</span></span>
            ${e.type==='loue'?etat(j<=7?'warn':'ok','Fin dans '+j+' j'):etat('off','En propre')}</div>`}).join('')||'<div class="eq-s">Aucun engin.</div>'}</div>
        <div class="eq-acts" style="margin:10px 0 0"><button class="btn" data-act="opensite" data-v="${esc(c.id)}|stock">Ouvrir le stock</button>${cond?`<button class="btn" data-act="sim" data-v="Ajout d'un engin : loué (loueur, dates) ou en propre — section à creuser">＋ Ajouter un engin</button>`:''}</div></div>`}).join('')}</div>
    <div class="hint">Les engins, loués ou en propre, sont gérés par le conducteur de travaux.</div>`;
}
function cBinomes(me){ // composition des équipes : quel tuyauteur travaille avec quel(s) soudeur(s) aujourd'hui
  if(!DATA.equipes)return ''; /* source pas encore branchée (lot suivant) */
  if(!KIT||!DATA.config.recompenses)return '';
  const eq=equipeDe(me).filter(p=>p.active),tuy=eq.filter(p=>p.poste==='tuyauteur'),sou=eq.filter(p=>p.poste==='soudeur');
  if(!tuy.length||!sou.length)return '';
  return `<div class="card"><h3>Binômes du jour <span class="hint">· tuyauteur avec soudeur</span></h3><div class="eq-list">${tuy.map(t=>{
    const b=binome(t.id,DATA.today),ids=b?b.soudeurs:[],n=poucesRecus(t.id,DATA.today);
    return `<div class="eq-vrow"><div class="eq-row">${avatar(t)}<span class="eq-grow"><span class="eq-t">${esc(nomC(t))}</span><span class="eq-s">${ids.length?'Reçoit '+n+' pouce'+(n>1?'s':'')+' aujourd\'hui ('+ids.map(id=>esc(pers(id).prenom)).join(' + ')+')':'Aucun soudeur : pas de pouces crédités'}</span></span></div>
      <div class="eq-acts">${sou.map(s=>`<button class="chip${ids.includes(s.id)?' active':''}" data-act="binome" data-v="${t.id}|${s.id}" aria-pressed="${ids.includes(s.id)}">⚡ ${esc(s.prenom)}</button>`).join('')}</div></div>`}).join('')}</div>
    <div class="hint" style="margin-top:6px">Le tuyauteur est crédité des pouces de son ou ses soudeurs, jour par jour. Deux soudeurs : on cumule.</div></div>`;
}
function cAValider(me){
  const l=ptsAValider(me),m=l.filter(x=>calc(x).manque).length,nv=niveau(me),att=nv===3?DATA.pointages.filter(x=>ptMine(x,me)&&!calc(x).enCours&&!valFinal(x)).length:0; /* 31/10 (lot PI) : équipe de la semaine du pointage ; 07/12 nuit (lot C) : niveau 3 → ceux que le conducteur n'a pas encore validés */
  const js=[...new Set(l.map(x=>x.d))].sort().map(fJour).join(', ');
  return `<div class="card"><h3>Pointages à valider</h3>${l.length?`<div>${etat('warn',l.length+' à valider')} <span class="eq-s" style="display:inline">· ${js}${m?' · dont '+m+' fin manquante':''}</span></div>
    <button class="btn primary eq-full" data-act="go" data-v="valid">Valider les pointages</button>`:`<div>${etat('ok','Rien à valider')}</div>`}
    ${att?`<div class="eq-s" style="margin-top:6px">${etat('off',att+' pas encore validé'+(att>1?'s':'')+' par le conducteur')}</div>`:''}
    <div class="hint" style="margin-top:6px">${nv===1?'Tu vises les heures de ton équipe ; le conducteur valide ensuite.':nv===2?'Tu valides, avec ou sans le visa du chef de chantier.':'Validation définitive : tu vois qui a visé et qui a validé avant toi.'}</div></div>`;
}
function cDemandes(me){
  if(!DATA.demandes)return ''; /* source pas encore branchée (lot suivant) */
  const ids=equipeIds(me),l=DATA.demandes.filter(d=>ids.has(d.p));
  if(!l.length)return '';
  return `<div class="card"><h3>Demandes d'annulation</h3><div class="eq-list">${l.map(d=>{const p=pers(d.p);
    return `<div class="eq-vrow"><div class="eq-row">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))} <span class="eq-s">· ${fJour(d.d)}</span></span><span class="eq-s">${esc(d.quoi)}</span></span>${d.etat==='attente'?'':etat(d.etat==='acceptee'?'ok':'bad',d.etat==='acceptee'?'Acceptée':'Refusée')}</div>
    ${d.etat==='attente'?`<div class="eq-acts"><button class="btn primary" data-act="demande" data-v="${d.id}|acceptee">✅ Accepter</button><button class="btn" data-act="demande" data-v="${d.id}|refusee">Refuser</button></div>`:''}</div>`}).join('')}</div></div>`;
}
function cEchEquipe(me){
  const l=alertesHab(equipeDe(me),DATA.config.seuilChef);
  return `<div class="card"><h3>Échéances de ton équipe</h3>${l.length?`<div class="eq-list">${l.map(htmlAlerte).join('')}</div>`:`<div>${etat('ok','Rien à moins de '+DATA.config.seuilChef+' jours')}</div>`}
    <div class="hint" style="margin-top:6px">Tu vois les expirées et celles à moins de ${DATA.config.seuilChef} jours. Les RH voient tout.</div></div>`;
}

/* ── Cartes : accueil RH ── */
function cEchRH(me){
  const l=alertesHab(equipeDe(me),DATA.config.seuilEcheance),n={expiree:0,echeance:0,absente:0};l.forEach(a=>n[a.etat]++);
  return `<div class="card"><h3>Échéances d'habilitations</h3>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:4px">${etat('bad',n.expiree+' expirée'+(n.expiree>1?'s':''))}${etat('warn',n.echeance+' à moins de '+DATA.config.seuilEcheance+' j')}${etat('off',n.absente+' absente'+(n.absente>1?'s':''))}</div>
    <div class="eq-list">${l.filter(a=>a.etat!=='absente').slice(0,6).map(htmlAlerte).join('')}</div>
    <button class="btn primary eq-full" data-act="go" data-v="ech">Tout voir, trié par urgence</button></div>`;
}
function cArrivants(me){
  const l=DATA.personnes.filter(p=>jours(p.entree)>=-30).sort((a,b)=>a.entree<b.entree?1:-1);
  if(!l.length)return '';
  return `<div class="card"><h3>Nouveaux arrivants</h3><div class="eq-list">${l.map(p=>{const j=jours(p.entree),m=habsDe(p).filter(h=>h.etat==='absente').length;
    return `<button class="eq-row" data-act="fiche" data-v="${p.id}">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))}${tagType(p)}</span><span class="eq-s">${esc(poste(p).label)} · ${j>0?'arrive le ':'arrivé le '}${fDate(p.entree)}${p.invite?' · invité, pas encore connecté':''}</span></span>${m?etat('off',m+' pièce'+(m>1?'s':'')+' à fournir'):etat('ok','Dossier complet')}</button>`}).join('')}</div></div>`;
}
function cFins(me){
  const l=DATA.personnes.filter(p=>p.contrat&&p.contrat.fin).sort((a,b)=>a.contrat.fin<b.contrat.fin?-1:1);
  if(!l.length)return '';
  return `<div class="card"><h3>Intérims et CDD qui finissent</h3><div class="eq-list">${l.map(p=>{const j=jours(p.contrat.fin);
    return `<button class="eq-row" data-act="fiche" data-v="${p.id}">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))}</span><span class="eq-s">${p.contrat.type==='interim'?esc(p.contrat.agence):'CDD'} · fin le ${fDate(p.contrat.fin)}</span></span>${etat(j<=30?'warn':'ok','Dans '+j+' j')}</button>`}).join('')}</div></div>`;
}

/* ── Cartes : accueil direction ── */
function cChiffres(me){
  const ch=DATA.chantiers.filter(c=>!c.bureau);
  const terrain=DATA.personnes.filter(p=>p.active&&planDe(p.id,DATA.today).some(i=>!site(i).bureau)).length; // d'après le planning : tout le monde ne pointe pas
  const soud=ch.reduce((s,c)=>s+c.semaine,0);
  return `<div class="card"><h3>Chiffres du jour</h3><div class="eq-tiles">
    <div class="eq-tile"><b>${ch.length}</b><span class="eq-s">chantiers actifs</span></div>
    <div class="eq-tile"><b>${terrain}</b><span class="eq-s">personnes sur le terrain</span></div>
    <div class="eq-tile"><b>${soud}</b><span class="eq-s">soudures cette semaine</span></div></div></div>`;
}
function cChantiers(me){
  return `<div class="card"><h3>Chantiers</h3><div class="eq-list">${DATA.chantiers.filter(c=>!c.bureau).map(c=>{
    const n=Object.keys(DATA.affectations).filter(id=>DATA.affectations[id]===c.id&&pers(id).active).length,pc=c.soudures?Math.round((c.faites||0)/c.soudures*100):0;
    return `<div class="eq-row"><span class="eq-grow"><span class="eq-t">${esc(c.nom)}</span><span class="eq-s">${nb(c.faites||0)} / ${nb(c.soudures||0)} soudures${c.semaine!=null?' · '+c.semaine+' cette semaine':''} · ${n} personne${n>1?'s':''}</span><span class="eq-prog"><i style="width:${pc}%"></i></span></span><b>${pc} %</b></div>`}).join('')}</div></div>`;
}
function cAlertes(me){
  const hab=alertesHab(DATA.personnes,0).length;
  const pts=DATA.pointages.filter(x=>x.p!==me.id&&aValider(x,me)).length;
  const fins=DATA.personnes.filter(p=>p.contrat&&p.contrat.fin&&jours(p.contrat.fin)<=30).length;
  return `<div class="card"><h3>À surveiller</h3><div class="eq-list">
    <button class="eq-row" data-act="go" data-v="ech"><span class="eq-grow"><span class="eq-t">Habilitations expirées</span></span>${etat(hab?'bad':'ok',hab+' expirée'+(hab>1?'s':''))}</button>
    <button class="eq-row" data-act="go" data-v="valid"><span class="eq-grow"><span class="eq-t">Pointages à valider</span></span>${etat(pts?'warn':'ok',pts+' à valider')}</button>
    <button class="eq-row" data-act="go" data-v="annu"><span class="eq-grow"><span class="eq-t">Fins de mission sous 30 jours</span></span>${etat(fins?'warn':'ok',fins+' personne'+(fins>1?'s':''))}</button></div></div>`;
}

/* ── RÉCOMPENSES (SCR interne, détachable) : uniquement celles qui se voient sur l'avatar ── */
function cRecompenses(p){
  if(!DATA.config.recompenses||!avPoste(p))return '';
  const m=avM(p,'travail'),l=[];
  if(m.aRecompenses){l.push(['Production',m.progression+'. '+m.prochain],['Sécurité',m.etoilesTexte]);
    if(m.aGants)l.push(['Qualité',m.qualiteTexte]);
    if(m.aRadio)l.push(['Qualité',m.radioTexte]);
    if(m.aCadence)l.push(['Cadence',cadTexteKit(m.cadenceTexte)])}
  l.push(['Ancienneté',m.medailleTexte]);
  return `<div class="card"><h3>Tes récompenses <span class="hint">· elles se voient sur ton avatar</span></h3><div>
    ${l.map(([a,b],i)=>`<div class="eq-kv"${i?'':' style="border-top:0"'}><span>${a}</span><span>${esc(b)}</span></div>`).join('')}</div>
    ${KIT?`<button class="btn eq-full" data-act="go" data-v="avatar">Voir sur ton avatar</button>`:''}</div>`;
}

/* ── Heures : ma semaine, historique, validation ── */
function cSemaine(p,titre){
  const js=semaine(),t=totSemaine(p.id);
  if(!ptsDe(p.id).length)return `<div class="card"><h3>${titre}</h3><div class="eq-s">Aucun pointage cette semaine.</div></div>`;
  return `<div class="card"><h3>${titre} <span class="hint">· du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4]).slice(0,5)}</span></h3>
    <div class="eq-big">${fDuree(t.total)}</div>
    <div class="eq-s">travail ${fDuree(t.w)} · pause ${fDuree(t.pa)}${t.it?' · inter-chantier '+fDuree(t.it):''}</div>
    <div class="eq-list" style="margin-top:6px">${js.map(d=>htmlJour(p,d)).join('')}</div>
    <div class="eq-leg hint"><span><i></i>travail</span><span><i style="background:var(--muted)"></i>inter-chantier</span><span><i style="background:var(--plane)"></i>pause</span><span>Touche un jour pour le détail.</span></div></div>`;
}
/* Blocs de semaine : même présentation pour les productions et les heures */
const KMIN=-12; // profondeur d'historique de la maquette, en semaines
function moisDispo(){const m=new Set();for(let k=KMIN;k<=0;k++)semaineDe(k).forEach(d=>{if(d<=DATA.today)m.add(d.slice(0,7))});return [...m].sort()}
function semainesAff(){ // semaines à afficher, la plus récente d'abord, avec les jours retenus dans chacune
  const p=S.per,l=[];
  if(p.mode==='sem')return [{k:p.k,js:semaineDe(p.k)}];
  for(let k=0;k>=(p.mode==='12'?-11:KMIN);k--){const js=semaineDe(k).filter(d=>p.mode!=='mois'||d.slice(0,7)===p.m);if(js.length)l.push({k,js})}
  return l;
}
const periodeTxt=()=>{const p=S.per;return p.mode==='sem'?(p.k===0?'semaine en cours':'semaine '+numSemaine(semaineDe(p.k)[0])):p.mode==='mois'?fMois(p.m).toLowerCase():'12 dernières semaines'};
function chipsPeriode(){ // on se balade : semaine précise ou mois précis, avec ◀ ▶ et une liste pour sauter directement
  const p=S.per,ms=moisDispo();let nav='';
  if(p.mode==='sem'){const o=[];for(let k=0;k>=KMIN;k--){const js=semaineDe(k);o.push(`<option value="${k}"${k===p.k?' selected':''}>Semaine ${numSemaine(js[0])} · du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4]).slice(0,5)}${k===0?' · en cours':''}</option>`)}
    nav=`<button class="btn" data-act="pernav" data-v="-1" aria-label="Semaine précédente"${p.k<=KMIN?' disabled':''}>◀</button><select class="f" data-chg="perk" aria-label="Choisir une semaine">${o.join('')}</select><button class="btn" data-act="pernav" data-v="1" aria-label="Semaine suivante"${p.k>=0?' disabled':''}>▶</button>`}
  if(p.mode==='mois'){const i=ms.indexOf(p.m);
    nav=`<button class="btn" data-act="pernav" data-v="-1" aria-label="Mois précédent"${i<=0?' disabled':''}>◀</button><select class="f" data-chg="perm" aria-label="Choisir un mois">${ms.slice().reverse().map(m=>`<option value="${m}"${m===p.m?' selected':''}>${fMois(m)}</option>`).join('')}</select><button class="btn" data-act="pernav" data-v="1" aria-label="Mois suivant"${i>=ms.length-1?' disabled':''}>▶</button>`}
  return `<div class="eq-filtres" style="padding-top:0">${[['sem','Semaine'],['mois','Mois'],['12','12 semaines']].map(([m,t])=>`<button class="chip${p.mode===m?' active':''}" data-act="periode" data-v="${m}">${t}</button>`).join('')}</div>${nav?`<div class="eq-nav">${nav}</div>`:''}`;
}
function blocSemaine(k,js,resume,droite,corps,ouvert){
  const cle=S.sub+'|'+S.per.mode+'|'+k,open=S.semOpen[cle]!=null?S.semOpen[cle]:ouvert;
  return `<div class="card eq-sem"><button class="eq-row eq-sem-h" data-act="sem" data-v="${cle}" aria-expanded="${open}"><span class="eq-grow"><span class="eq-t">Semaine ${numSemaine(js[0])}${k===0?' <span class="eq-tag">en cours</span>':''} <span class="eq-s">· du ${fDate(js[0]).slice(0,5)} au ${fDate(js[js.length-1]).slice(0,5)}</span></span><span class="eq-s">${esc(resume)}</span></span><span class="eq-right"><b>${droite}</b><span class="hint">${open?'▲ replier':'▼ jour par jour'}</span></span></button>${open?`<div class="eq-list">${corps}</div>`:''}</div>`;
}
function cHeuresPeriode(me){ // mes heures : total de la période puis un bloc par semaine, jour par jour dedans
  const T={total:0,pa:0,n:0},seul=S.per.mode==='sem';let blocs='';
  semainesAff().forEach(({k,js},i)=>{const t=totSemaine(me.id,k,js);if(!seul&&!t.n)return;
    T.total+=t.total;T.pa+=t.pa;T.n+=t.n;
    const st=[t.val&&t.val+' validé'+(t.val>1?'s':''),t.corr&&t.corr+' corrigé'+(t.corr>1?'s':''),t.att&&t.att+' à valider'].filter(Boolean).join(' · ');
    blocs+=blocSemaine(k,js,[t.n+' jour'+(t.n>1?'s':''),'pause '+fDuree(t.pa),st].filter(Boolean).join(' · '),fDuree(t.total),js.map(d=>htmlJour(me,d)).join(''),seul||!blocs)});
  return `<div class="card"><h3>Tes heures <span class="hint">· ${periodeTxt()}</span></h3><div class="eq-tiles">
    <div class="eq-tile"><b>${fDuree(T.total)}</b><span class="eq-s">travaillées</span></div><div class="eq-tile"><b>${T.n}</b><span class="eq-s">jour${T.n>1?'s':''} pointé${T.n>1?'s':''}</span></div><div class="eq-tile"><b>${fDuree(T.pa)}</b><span class="eq-s">de pause</span></div></div>
    <div class="eq-leg hint"><span><i></i>travail</span><span><i style="background:var(--muted)"></i>inter-chantier</span><span><i style="background:var(--plane)"></i>pause</span><span>Touche un jour pour le détail.</span></div></div>
    <div class="eq-sems">${blocs||'<div class="card"><div class="eq-s">Aucun pointage sur cette période.</div></div>'}</div>`;
}
/* 10/11 (Ethan : « simplifie la correction : début, pause, fin, pré-rempli avec le pointé, et que ça ressorte l'écart ; même format que la saisie pour quelqu'un qui n'a rien pointé ») */
const hmOf=at=>at?String(at).slice(11,16):'';
function pointeDe(x){const c=calc(x);const pa=(x.events||[]).filter(e=>e.t==='pause').pop();const rs=pa?(x.events||[]).find(e=>e.t==='resume'&&e.at>pa.at):null;const pd=pa&&rs?Math.max(0,Math.round((new Date(rs.at)-new Date(pa.at))/60000)):0;
  return {h0:c.debut?c.debut.slice(-5):'',h1:c.fin?c.fin.slice(-5):'',p0:pa?hmOf(pa.at):'',pd};}
const ecartTxt=(a,b)=>{if(!a||!b)return '';const m=(+b.slice(0,2)*60+ +b.slice(3))-(+a.slice(0,2)*60+ +a.slice(3));if(!m)return 'comme pointé';const s=Math.abs(m);return (m>0?'+':'−')+(s>=60?Math.floor(s/60)+' h'+(s%60?' '+String(s%60).padStart(2,'0'):''):s+' min')+' / pointé';};
/* 19/11 (Ethan, recette : « il faut ajouter la possibilité de mettre des heures de route inter-chantier, de pouvoir changer le chantier du gars ») — deux champs de plus dans la
   correction d'un pointage et dans la saisie d'une journée non pointée : le chantier (ceux du planning de ce jour d'abord) et le trajet inter-chantier (payé à part, hors journée). */
function siteOpts(pid,d,cur){const plan=planDe(pid,d);let sect='';try{sect=secteurDe(pers(pid))||'';}catch(e){}const rg=c=>plan.includes(c.id)?0:(!sect||!c.secteur||c.secteur===sect)?1:2; /* ceux du planning, puis ceux de son secteur, puis les autres */const L=DATA.chantiers.filter(c=>c&&!c.bureau).slice().sort((a,b)=>(rg(a)-rg(b))||(String(a.nom)<String(b.nom)?-1:1));
  return (cur&&L.some(c=>c.id===cur)?'':'<option value="">— choisir le chantier —</option>')+L.map(c=>`<option value="${esc(c.id)}"${c.id===cur?' selected':''}>${esc(c.nom)}${plan.includes(c.id)?' · au planning':''}</option>`).join('');}
const routeOpts=cur=>{const c=Math.round(+cur||0);return [0].concat(!c||ROUTE_MIN.includes(c)?ROUTE_MIN:ROUTE_MIN.concat([c]).sort((a,b)=>a-b)).map(m=>`<option value="${m}"${m===c?' selected':''}>${m?fMin(m):'aucun'}</option>`).join('');};
const routeMin=x=>{const r=routeDe(x);return r&&!r.non?Math.round(+r.min||0):0;};
/* pose (ou retire) le trajet inter-chantier d'un pointage, au nom de l'encadrant ; rend le texte de ce qui a changé, ou '' */
function setRouteChef(x,min,by,le){const r0=routeDe(x),cur=routeMin(x);min=Math.max(0,Math.min(ROUTE_MAX,Math.round(+min||0)));if(min===cur)return '';const st=(x.events||[]).find(z=>z.t==='start');x.events=(x.events||[]).filter(z=>z.t!=='route');
  const e={t:'route',at:st?st.at:x.d+'T07:00',quand:(r0&&r0.quand)||'matin',de:(r0&&r0.de)||null,vers:(r0&&r0.vers)||x.site||null,by,le};if(min)e.min=min;else e.non=true;if(A.via&&A.via())e.via=A.via();x.events.push(e);
  return min?'trajet inter-chantier '+fMin(min)+(cur?' au lieu de '+fMin(cur):' (ajouté)'):'trajet inter-chantier retiré (déclaré '+fMin(cur)+')';}
/* 19/11 soir (Ethan : deux chantiers dans la journée, « ça arrive souvent ») — LES TRAJETS DE LA JOURNÉE dans la correction : départ, arrivée, chantier d'arrivée de chaque trajet
   pointé (ou « retirer »), et un trajet à ajouter quand le gars ne l'a pas pointé. Les heures de la journée ne changent pas ; c'est leur répartition par chantier qui suit. */
function corrTrajetsHTML(x){const T=calc(x).trajets,hh=at=>at?String(at).slice(-5):'';
  const opts=cur=>`<option value="">— choisir le chantier —</option>`+DATA.chantiers.filter(c=>c&&!c.bureau).slice().sort((a,b)=>String(a.nom)<String(b.nom)?-1:1).map(c=>`<option value="${esc(c.id)}"${c.id===cur?' selected':''}>${esc(c.nom)}</option>`).join('');
  const lig=T.map((r,i)=>`<div><label for="eq-c-t${i}a">🚐 Trajet ${T.length>1?(i+1)+' ':''}— départ</label><input class="f" type="time" id="eq-c-t${i}a" value="${esc(hh(r.at))}"><span class="eq-s eq-ecart">pointé ${esc(hh(r.at))}${r.pos0?' 📍':''} · de ${esc(nomSite(r.de))}</span></div>
    <div><label for="eq-c-t${i}b">Arrivée</label><input class="f" type="time" id="eq-c-t${i}b" value="${esc(r.ev1?hh(r.fin):'')}"><span class="eq-s eq-ecart">${r.ev1?'pointé '+esc(hh(r.fin))+(r.pos1?' 📍':''):'<span style="color:#9b2c22">arrivée non pointée</span>'}${(k=>k!=null?' · ≈ '+k+' km':'')(kmPos(r.pos0,r.pos1))}</span></div>
    <div class="full"><label for="eq-c-t${i}s">Chantier d'arrivée</label><select class="f" id="eq-c-t${i}s">${opts(r.vers||'')}</select><span class="eq-s eq-ecart">${r.vers?(r.auto?'celui du planning (pas choisi par lui)':'choisi : '+esc(site(r.vers).nom)):'<span style="color:#9b2c22">à préciser</span>'} · <label style="display:inline;font-size:inherit"><input type="checkbox" id="eq-c-t${i}x" style="width:auto;min-height:0;vertical-align:-2px"> retirer ce trajet</label></span></div>`).join('');
  const n=T.length;
  return `${n?`<div class="full eq-s pt-ctj"><b>🚐 Trajet${n>1?'s':''} dans la journée</b> — il a changé de chantier ; le trajet compte dans les heures, sur le chantier d'arrivée</div>`:''}${lig}
    <details class="full pt-ctadd"><summary>＋ Il a changé de chantier dans la journée : ajoute le trajet entre les deux</summary><div class="pi-form" style="margin-top:6px"><div><label for="eq-c-t${n}a">Départ</label><input class="f" type="time" id="eq-c-t${n}a" value=""></div><div><label for="eq-c-t${n}b">Arrivée</label><input class="f" type="time" id="eq-c-t${n}b" value=""></div>
      <div class="full"><label for="eq-c-t${n}s">Chantier d'arrivée</label><select class="f" id="eq-c-t${n}s">${opts('')}</select><span class="hint">Le trajet compte dans les heures de la journée ; les heures d'après vont sur le chantier d'arrivée.</span></div></div></details>`;}
/* 04/12 (Ethan, recette : « ce n'est pas super clair … rends les corrections des pointages plus claires ») — la correction (et la saisie d'une journée non pointée)
   en 4 blocs numérotés (Horaires · Pause · Chantier et trajets · Motif) et, en tête, LE RÉSULTAT : ce qui a été pointé, et la journée après correction, recalculée
   à chaque changement (heures de travail = fin − début − pause ; les trajets dans la journée ne changent pas le total, seulement sa répartition). Mêmes champs qu'avant. */
const fHM=h=>{const m=/^(\d{2}):(\d{2})$/.exec(String(h||''));return m?(+m[1])+' h '+m[2]:String(h||'');};
const corrBloc=(n,t,sous)=>`<div class="full eq-cbloc"><b>${n} ${esc(t)}</b>${sous?`<span>${esc(sous)}</span>`:''}</div>`;
const corrResHTML=(pfx,pt,ptTxt)=>`<div class="full eq-cres" id="${pfx}res" data-pt="${pt==null?'':pt}"><div><span>${pt==null?'Rien de pointé ce jour-là':'Pointé'}</span><b>${pt==null?'':esc(ptTxt)+' · '+fDuree(pt)}</b></div><div class="eq-cres-apres"><span>Après correction</span><b>—</b></div></div>`;
function corrResMaj(form){try{const pfx=form.dataset.pfx;if(!pfx)return;const el=document.getElementById(pfx+'res');if(!el)return;const g=k=>(document.getElementById(pfx+k)||{}).value||'';
  const b=el.querySelector('.eq-cres-apres b');if(!b)return;const pt=el.dataset.pt===''?null:+el.dataset.pt;
  if(form.dataset.mode==='direct'){const o=directLu(pfx);const ok=o.rows.length&&o.rows.every(r=>r.s&&r.m>0);if(!ok){b.textContent='choisis le chantier et ses heures';b.className='eq-cres-ko';return;} /* 07/12 (L5) : heures par chantier */
    const it=o.rows.length>1?(+o.inter||0):0;const mn=o.rows.reduce((a,r)=>a+r.m,0)+it;const dif=pt==null?null:mn-pt;
    b.className='';b.textContent=o.rows.map(r=>site(r.s).nom+' '+fDuree(r.m)).join(' · ')+(it?' · trajet '+fMin(it):'')+' · '+fDuree(mn)+(dif?' ('+(dif>0?'+':'−')+fMin(Math.abs(dif))+')':pt!=null?' (comme pointé)':'');return;}
  const h0=g('h0'),h1=g('h1'),pd=+g('pd')||0,nuit=!!(document.getElementById(pfx+'nuit')||{}).checked; /* 07/12 (L16) : fin le lendemain */
  const H0=mOf(h0),H1=mOf(h1)+(nuit?1440:0),ok=!isNaN(H0)&&!isNaN(H1)&&H1>H0&&H1-H0<1440;
  if(!ok){b.textContent=!isNaN(H0)&&!isNaN(H1)&&!nuit&&H1<=H0?'fin avant le début (de nuit ? coche « 🌙 Fin le lendemain »)':'indique le début et la fin';b.className='eq-cres-ko';return;}
  const mn=H1-H0-pd;const dif=pt==null?null:mn-pt;
  b.className=mn<=0?'eq-cres-ko':'';b.textContent=fHM(h0)+' → '+fHM(h1)+(nuit?' (le lendemain)':'')+(pd?' · pause '+fMin(pd):' · sans pause')+' · '+(mn>0?fDuree(mn):'0 h 00')+(dif?' ('+(dif>0?'+':'−')+fMin(Math.abs(dif))+')':pt!=null?' (comme pointé)':'');}catch(e){}}
/* 07/12 (Ethan, Word du 04/12 soir) — L16 « travail de nuit : go » : case « 🌙 Fin le lendemain » (la journée passe minuit : heures et production comptées sur le jour
   de début) ; L5 « il faut pouvoir aussi rentrer directement les heures travaillées par chantier et les heures d'interchantier : soit début, fin et pause et ça calcule, soit
   les heures directement par chantier » — 2e façon de corriger / saisir : « 🧮 Heures par chantier ». La façon d'avant (« ⏱ Début · fin · pause ») reste celle par défaut ;
   en heures par chantier, la journée est reconstruite à partir du début : le travail de chaque chantier à la suite, le trajet entre deux chantiers, sans pause (heures nettes).
   Les événements d'avant sont gardés dans la correction (corr.avantEv), sans les positions. */
const mOf=t=>{const m=/^(\d{2}):(\d{2})$/.exec(String(t||''));return m?(+m[1])*60+ +m[2]:NaN;};
const hmOfM=m=>{const r=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(r/60))+':'+pad(r%60);};
const atOfM=(d,m)=>(m>=1440?gdAddD(d,Math.floor(m/1440)):d)+'T'+hmOfM(m);
const DUR_PAS=(cur,max,zero)=>{const L=[];for(let m=15;m<=max;m+=15)L.push(m);const c=Math.round(+cur||0);if(c>0&&!L.includes(c))L.push(c);L.sort((a,b)=>a-b);return (zero?[0]:[]).concat(L).map(m=>`<option value="${m}"${m===c?' selected':''}>${m?fDuree(m):zero}</option>`).join('');};
const corrModeHTML=(mode)=>`<div class="full eq-cmode" role="group" aria-label="Façon de corriger"><button type="button" class="chip${mode!=='direct'?' active':''}" data-cmode="horaires">⏱ Début · fin · pause</button><button type="button" class="chip${mode==='direct'?' active':''}" data-cmode="direct">🧮 Heures par chantier</button></div>`;
/* le bloc « heures par chantier » : 4 lignes (les vides cachées, « ＋ Un autre chantier »), le trajet entre les chantiers, le début de la journée */
function corrDirectHTML(pfx,pid,d,rows,inter,h0){const L=(rows&&rows.length?rows:[{s:(planDe(pid,d)[0]||''),m:0}]).slice(0,4);
  const lig=[0,1,2,3].map(i=>{const r=L[i]||{s:'',m:0};const vis=i<Math.max(1,L.length);return `<div class="full eq-cdrow" id="${pfx}dr${i}"${vis?'':' hidden'}><select class="f" id="${pfx}d${i}s" aria-label="Chantier ${i+1}">${siteOpts(pid,d,r.s||'')}</select><select class="f" id="${pfx}d${i}h" aria-label="Heures sur ce chantier">${DUR_PAS(r.m,15*60,'— heures —')}</select></div>`;}).join('');
  return `<div class="eq-cm-d" style="display:contents">${corrBloc('①','Heures par chantier','heures de travail, pause déjà enlevée')}${lig}<div class="full"><button type="button" class="btn sm" data-cdadd="${pfx}"${L.length>=4?' hidden':''}>＋ Un autre chantier</button></div>
    <div><label for="${pfx}dit">Trajet entre les chantiers <span class="eq-cnote">(dans la journée)</span></label><select class="f" id="${pfx}dit">${DUR_PAS(inter,4*60,'aucun')}</select><span class="eq-s eq-cdh">compte dans la journée, sur le chantier d'arrivée</span></div>
    <div><label for="${pfx}dh0">Début de la journée</label><input class="f" type="time" id="${pfx}dh0" value="${esc(h0||'07:30')}"><span class="eq-s eq-cdh">pour situer la journée ; la fin se calcule</span></div></div>`;}
/* lecture du bloc (lignes visibles seulement) */
function directLu(pfx){const g=k=>(document.getElementById(pfx+k)||{}).value||'';const rows=[];for(let i=0;i<4;i++){const r=document.getElementById(pfx+'dr'+i);if(!r||r.hidden)continue;const sv=g('d'+i+'s'),m=+g('d'+i+'h')||0;if(sv||m)rows.push({s:sv,m});}return {rows,inter:+g('dit')||0,h0:g('dh0')};}
/* les événements d'une journée « heures par chantier » : début, travail de chaque chantier, trajet entre deux chantiers (sans trajet : arrivée seule = changement de chantier), fin */
function directEv(d,o,by){const rows=(o&&o.rows)||[];if(!rows.length)return {err:'Indique au moins un chantier et ses heures'};if(rows.some(r=>!r.s))return {err:'Choisis le chantier de chaque ligne'};if(rows.some(r=>!(r.m>0)))return {err:'Indique les heures de chaque chantier'};
  if(isNaN(mOf(o.h0)))return {err:'Indique l\'heure de début de la journée'};const n=rows.length;if(n<2&&(+o.inter||0)>0)return {err:'Un trajet entre chantiers suppose deux chantiers : ajoute le 2e chantier, ou mets le trajet à « aucun »'};
  const it=n>1?Math.max(0,Math.round(+o.inter||0)):0;const tot=rows.reduce((a,r)=>a+r.m,0)+it;if(tot>16*60)return {err:'Plus de 16 h dans la journée : vérifie les heures'};
  let t=mOf(o.h0);const ev=[{t:'start',at:atOfM(d,t)}];const part=n>1?Math.floor(it/(n-1)):0,reste=it-part*Math.max(0,n-1);
  rows.forEach((r,i)=>{if(i>0){const dur=part+(i===n-1?reste:0);if(dur>0){ev.push({t:'leave',at:atOfM(d,t),vers:r.s,by});t+=dur;}ev.push({t:'arrive',at:atOfM(d,t),site:r.s,by});}t+=r.m;});
  ev.push({t:'end',at:atOfM(d,t)});return {ev,fin:t,it,tot};}
/* la correction « heures par chantier » d'un pointage existant */
function corrDirect(x){const o=directLu('eq-c-');const m=($id('eq-c-m')||{}).value||'';const r=directEv(x.d,o,S.me);if(r.err){msg(r.err);return;}
  const at=DATA.today+'T'+DATA.now,P=pointeDe(x),c0=calc(x);
  const avantEv=(x.events||[]).filter(e=>e.t!=='route').map(e=>{const y=Object.assign({},e);delete y.pos;return y;}); /* ce qui était pointé, sans les positions */
  x.events=(x.events||[]).filter(e=>e.t==='route').concat(r.ev);
  const chg=['heures par chantier : '+o.rows.map(q=>site(q.s).nom+' '+fDuree(q.m)).join(' · ')+(r.it?' · trajet entre chantiers '+fMin(r.it):'')+' (pointé : '+fDuree(c0.total)+')'];
  if(o.rows[0].s!==(x.site||''))x.site=o.rows[0].s;
  {const elR=$id('eq-c-rt');if(elR){const t=setRouteChef(x,+elR.value||0,S.me,at);if(t)chg.push(t);}}
  x.events.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);
  const prev=x.corr?Object.assign({},x.corr):null;if(prev)delete prev.hist;const hist=x.corr?(x.corr.hist||[]).concat([prev]).slice(-10):[];
  x.status='corrige';x.corr=Object.assign({t:'jour',mode:'direct',heure:o.h0+' → '+hmOfM(r.fin)+(r.fin>=1440?' (le lendemain)':''),chg,avant:P,avantEv,apres:{par:o.rows.map(q=>({site:q.s,min:q.m})),inter:r.it,h0:o.h0},motif:m,by:S.me,at},hist.length?{hist}:{});
  if(!x.val.some(v=>v.by===S.me)){const v2={by:S.me,at};if(A.via&&A.via())v2.via=A.via();x.val.push(v2);}savePointage(x);S.corr=null;render();msg('Pointage corrigé (heures par chantier) et validé');}
function formCorr(x){
  const trAVoir=calc(x).trajets.some(q=>q.sans||q.ouvert); /* 19/11 soir : un trajet à compléter → le motif est proposé */
  const P=pointeDe(x),p=pers(x.p),hab=finHabituelle(p,x),sansPause=!!P.h1&&!P.p0&&calc(x).total>=360,v={h0:P.h0,h1:P.h1||hab,p0:P.p0||'12:00',pd:P.pd||(sansPause?60:0)}; /* pré-rempli avec le pointé ; fin oubliée → fin habituelle, journée ≥ 6 h sans pause → pause de 1 h proposée (comme avant), l'écart est affiché à côté */
  const F=(k,label,val,pointe)=>`<div><label for="eq-c-${k}">${label}</label><input class="f" type="time" id="eq-c-${k}" value="${esc(val)}" data-pointe="${esc(pointe||'')}" data-ecart="eq-e-${k}"><span class="eq-s eq-ecart" id="eq-e-${k}">${pointe?'pointé '+esc(pointe)+(val&&val!==pointe?' · <b>'+ecartTxt(pointe,val)+'</b>':''):'<span style="color:#9b2c22">rien de pointé</span>'}</span></div>`;
  const c0=calc(x);const pt0=P.h0&&P.h1?c0.total:null;const nuit0=!!(c0.fin&&String(c0.fin).slice(0,10)>x.d); /* 07/12 : pointé avec une fin le lendemain */
  const rows0=c0.parSite.filter(o=>o.site&&o.w>0).map(o=>({s:o.site,m:Math.max(15,Math.round(o.w/15)*15)})),it0=Math.round(c0.it/15)*15; /* 07/12 : heures par chantier pré-remplies avec le pointé (au quart d'heure) */
  return `<div class="pi-form eq-corrform" data-pfx="eq-c-" data-mode="horaires">${corrResHTML('eq-c-',pt0,`${P.h0?fHM(P.h0):'—'} → ${P.h1?fHM(P.h1)+(nuit0?' (le lendemain)':''):'—'}${P.pd?' · pause '+fMin(P.pd):''}`)}${corrModeHTML('horaires')}
    ${corrDirectHTML('eq-c-',x.p,x.d,rows0,it0,P.h0||((horairesDe(p,x.d)||[])[0])||'07:30')}
    <div class="eq-cm-h" style="display:contents">${corrBloc('①','Horaires','début et fin de sa journée')}${F('h0','Début',v.h0,P.h0)}${F('h1','Fin',v.h1,P.h1)}<label class="full eq-cnuit"><input type="checkbox" id="eq-c-nuit"${nuit0?' checked':''}> 🌙 Fin le lendemain <span class="eq-cnote">(travail de nuit : heures et production comptées ce jour-là)</span></label>${corrBloc('②','Pause','')}${F('p0','Pause à',v.p0,P.p0)}
    <div><label for="eq-c-pd">Durée de la pause</label><select class="f" id="eq-c-pd">${[[0,'pas de pause'],[30,'30 min'],[45,'45 min'],[60,'1 h'],[90,'1 h 30']].map(([d,t])=>`<option value="${d}"${d===v.pd?' selected':''}>${t}</option>`).join('')}</select><span class="eq-s eq-ecart">${P.pd?'pointé '+fDuree(P.pd):P.p0?'pointé sans reprise':'pas de pause pointée'}</span></div>
    ${corrBloc('③','Chantier et trajets','où il a travaillé, et ses trajets')}<div><label for="eq-c-site">Chantier</label><select class="f" id="eq-c-site">${siteOpts(x.p,x.d,x.site)}</select><span class="eq-s eq-ecart">${x.site?'pointé sur '+esc(site(x.site).nom):'<span style="color:#9b2c22">aucun chantier</span>'}</span></div></div>
    <div class="eq-cm-d" style="display:contents">${corrBloc('②','Trajet entre deux journées','')}</div>
    <div><label for="eq-c-rt">Trajet inter-chantier <span class="eq-cnote">(entre deux journées)</span></label><select class="f" id="eq-c-rt">${routeOpts(routeMin(x))}</select><span class="eq-s eq-ecart">${(r=>r?(r.non?'déclaré : pas de trajet':'déclaré '+fMin(r.min)):'rien de déclaré')(routeDe(x))} · payé à part</span></div>
    <div class="eq-cm-h" style="display:contents">${corrTrajetsHTML(x)}</div>
    <div class="eq-cm-h" style="display:contents">${corrBloc('④','Motif','')}</div><div class="eq-cm-d" style="display:contents">${corrBloc('③','Motif','')}</div><div class="full"><label for="eq-c-m">Motif</label><select class="f" id="eq-c-m">${['Fin oubliée','Pause non pointée','Début pointé en retard','Mauvais chantier','Trajet dans la journée','Trajet inter-chantier','Heures par chantier','Travail de nuit','Autre'].map(m=>`<option${(!P.h1&&m==='Fin oubliée')||(P.h1&&!P.p0&&m==='Pause non pointée')||(P.h1&&P.p0&&trAVoir&&m==='Trajet dans la journée')?' selected':''}>${m}</option>`).join('')}</select></div>
    <div class="full eq-acts" style="margin:0"><button class="btn primary" data-act="corrok" data-v="${ptId(x)}">Enregistrer la correction</button><button class="btn" data-act="corrno">Annuler</button></div></div>`;
}
function htmlVRow(x,titre,sous,ouvre){
  const c=calc(x),st=statutPt(x),id=ptId(x),p=pers(x.p),moi=pers(S.me),peut=peutValider(x,moi),nvM=niveau(moi),avant3=nvM===3&&peut&&!valFinal(x),att=nvM===2&&attendChef(x),prod=prodTxt(prodJour([x.p],x.d)); /* 07/12 nuit (lot C) : avant3 = le niveau 3 valide une ligne pas encore validée en dessous */
  const sansPause=c.fin&&c.total>=360&&!c.pa;const plage=c.debut?fHeure(c.debut)+' → '+(c.fin?fHeure(c.fin)+(String(c.fin).slice(0,10)>x.d?' 🌙 (le lendemain)':''):'—')+' · '+fDuree(c.total)+(c.pa?' · pause '+fDuree(c.pa):sansPause?' · <span class="eq-tag" style="color:#7a5200;background:#fff4d6;border-color:#f0c76a">⚠ pas de pause pointée</span>':'')+(c.it?' · inter '+fDuree(c.it)+(lv=>lv&&lv.vers?' → '+esc(site(lv.vers).nom):'')((x.events||[]).filter(e=>e.t==='leave').pop()):''):''; /* 19/11 : parti vers un chantier choisi → on dit lequel */
  const revoir=!peut&&!c.enCours&&can(moi,'pointage.validate')&&(x.val||[]).length>0; /* 10/11 (Ethan) : un pointage déjà validé reste corrigeable, discrètement */
  return `<div class="eq-vrow ${peut?'todo':revoir?'done':''}"><div class="eq-row"${ouvre?` data-act="fiche" data-v="${p.id}"`:''}>${ouvre?avatar(p):''}<span class="eq-grow"><span class="eq-t">${titre}</span><span class="eq-s">${esc(sous?sous+' · ':'')}${plage}</span>
    ${c.trajets.length?`<span class="eq-s pt-trj">${esc(trajetsTxt(c))}</span>`:''}${c.multi?`<span class="eq-s pt-vent">Par chantier : <b style="font-weight:600;color:var(--ink)">${esc(ventilTxt(c))}</b></span>`:''}
    ${piAnoHTML(piAnomalies(x,piX()).filter(a=>!/pas de pause|fin manquante/.test(a[1])))}${piTrace(x,piX()) /* 31/10 (lot PI) : qui a validé, qui a corrigé quoi (corrections successives), fin indiquée après coup */}
    ${(()=>{const ms=missionsOf(netOf(x.site),x.d).filter(m=>espaceMissionFor(m,x.p,x.site,x.d));return ms.length?`<span class="eq-s">Objectif du jour : <b style="font-weight:600;color:var(--ink)">${esc(missionsTxt(ms))}</b> — ${esc(ms.map(m=>m.label).join(' · ')).slice(0,90)}${ms.every(m=>m.done)?' ✓':''}</span>`:'';})()}
    ${prod?`<span class="eq-s">Production du jour : <b style="font-weight:600;color:var(--ink)">${esc(prod)}</b></span>`:['soudeur','manchonneur'].includes(p.poste)&&c.fin&&(netOf(x.site)||{})._lines /* 31/10 (lot PI) : seulement si les fiches du chantier sont sur l'appareil (sinon fausse alerte) */?`<span class="eq-s" style="color:#9b2c22">⚠ aucune fiche de soudure ce jour-là — vérifie avant de valider</span>`:''}${c.enCours?'':`<span class="eq-s pi-etl">${piEtapes(x,piX())}</span>`}<span class="eq-s" style="margin-top:3px">${etat(st.k,st.mot)}${att&&!c.manque?' '+etat('off','pas encore visé par le chef'):''}${avant3&&!c.manque?' '+etat('off','pas encore validé par le conducteur'):''}</span></span></div>
    ${peut&&S.corr!==id?`<div class="eq-acts">${c.manque?'':`<button class="btn ${avant3?'':'primary'}" data-act="valider" data-v="${id}">${nvM===1?'✅ Viser':nvM===3?(avant3?'✅ Valider quand même':'✅ Valider définitivement'):'✅ Valider'}</button>`}<button class="btn${c.manque?' primary':''}" data-act="corr" data-v="${id}">✏️ Corriger</button></div>`:revoir&&S.corr!==id?`<div class="eq-acts"><button class="btn sm ghost" data-act="corr" data-v="${id}">↺ Revoir</button></div>`:''}
    ${S.corr===id?formCorr(x):''}${(()=>{const ij=can(moi,'pointage.validate')&&!c.enCours?interJour(x):null;return ij?routeQuestionHTML({quand:'matin',de:ij.de,vers:ij.vers,k:ij.km===null?null:{km:ij.km,min:ij.min}},id).replace('Tu viens de','Venu de').replace(' ce matin ?',' ?'):'';})() /* 10/11 nuit : le chef déclare le trajet (ou « pas de trajet ») */}</div>`;
}
const FEN_RIEN=21; /* « rien de pointé » : on remonte 3 semaines, la même profondeur que ◀ ▶ dans « Pointages à valider » */
function cValidation(me){
  const X=piX(),pts=DATA.pointages.filter(x=>ptMine(x,me)),pend=pts.filter(x=>aValider(x,me)),ids=new Set(pts.map(x=>x.p)); /* 31/10 (lot PI) : l'équipe de la semaine de chaque pointage */
  const sP=PERIM_SECT.includes(me.poste)?perim(me,true).sect:'';const modes=`<div class="eq-filtres"><button class="chip${S.valMode==='jour'?' active':''}" data-act="valmode" data-v="jour">Par jour</button><button class="chip${S.valMode==='pers'?' active':''}" data-act="valmode" data-v="pers">Par personne</button>${sP&&me.admin?`<button class="chip${S.ptTous?'':' active'}" data-act="pttous" data-v="0">${esc(SECTEURS[sP]||sP)}</button><button class="chip${S.ptTous?' active':''}" data-act="pttous" data-v="1">Tous les secteurs</button>`:sP?`<span class="hint" style="align-self:center">secteur ${esc(SECTEURS[sP]||sP)}</span>`:''}</div>`;
  let corps='';
  if(S.valMode==='jour'){
    const encP=me.poste==='chef'||me.poste==='conducteur'||can(me,'pointage.validate'),manq={}; /* 19/11 (Ethan, recette : « je ne vois pas ceux au planning qui n'ont rien pointé ») : la liste ne s'affichait qu'aux postes chef de chantier et conducteur — un responsable d'exploitation, la RH, l'administrateur valident aussi : ils la voient */if(encP){const eqK={};for(let i=1;i<=FEN_RIEN;i++){const dd=gdAddD(DATA.today,-i);if([0,6].includes(D(dd).getDay())||isFerie(dd))continue;const k=kOfDay(dd),eq=eqK[k]||(eqK[k]=equipeSem(me,k).filter(p=>p.active&&can(p,'pointage.self')));const n=eq.filter(p=>planDe(p.id,dd).length&&!ptIdx(p.id,dd)).length;if(n)manq[dd]=n;}} /* 31/10 (lot PI) : jours où un gars placé n'a rien pointé : à saisir · 19/11 soir (Ethan : « le 5 rouge, pourquoi que sur une journée et pas sur les autres ? ») : la pastille ne regardait que les 7 derniers jours alors que la liste remonte 3 semaines → la même profondeur partout (FEN_RIEN) */
    const js=[...new Set(semaine().filter(d=>d<=DATA.today).concat(pend.map(x=>x.d)).concat(Object.keys(manq)).concat(S.valJour&&S.valJour<=DATA.today&&S.valJour>=gdAddD(DATA.today,-21)&&![0,6].includes(D(S.valJour).getDay())?[S.valJour]:[]))].sort(); /* 31/10 (lot PI) : + les jours d'avant qui attendent encore (le lundi : le vendredi), + les jours avec un pointage manquant, + le jour demandé */
    const d=S.valJour&&(js.includes(S.valJour)||(S.valJour<=DATA.today&&S.valJour>=gdAddD(DATA.today,-21)))?S.valJour:(pend.map(x=>x.d).sort().pop()||Object.keys(manq).sort().pop()||DATA.today); /* 10/11 : un jour atteint par ◀ ▶ (déjà validé) s'affiche aussi */
    const duJour=pts.filter(x=>x.d===d).sort((a,b)=>pers(a.p).nom<pers(b.p).nom?-1:1);
    const ok=duJour.filter(x=>aValider(x,me)&&!piAnomalies(x,X).length),aVoir=duJour.filter(x=>aValider(x,me)&&piAnomalies(x,X).length); /* 31/10 (lot PI) : « Tout valider » = les lignes complètes et cohérentes ; une anomalie (fin manquante, pas de pause, > 12 h, fin après coup) se traite à part */
    const absents=encP?equipeSem(me,kOfDay(d)).filter(p=>can(p,'pointage.self')).filter(p=>p.active&&planDe(p.id,d).length&&!ptDe(p.id,d)):[]; /* placés ce jour-là, rien de pointé : à saisir (chef et conducteur) */
    /* 10/11 (Ethan : « tout le monde rangé par chantier, par équipe ; les à valider bien en couleur, les déjà validés plus discrets ; celui qui n'a rien pointé apparaît "rien pointé, saisir ses heures" ») */
    const siteAbs=p=>planDe(p.id,d)[0],rang=x=>aValider(x,me)?0:calc(x).enCours?1:(niveau(me)===3?valDef(x):(x.val||[]).length)?3:2; /* 0 à valider · 1 en cours · 2 attend quelqu'un d'autre · 3 déjà validé (grisé, en bas) ; 07/12 nuit : niveau 3 → « déjà fait » = définitif */
    const groupes=[...new Set(duJour.map(x=>x.site).concat(absents.map(siteAbs)))].map(i=>{const g=duJour.filter(x=>x.site===i).sort((a,b)=>rang(a)-rang(b)||(nomC(pers(a.p))<nomC(pers(b.p))?-1:1)),ab=absents.filter(p=>siteAbs(p)===i);return {c:site(i),g,ab,n:g.filter(x=>aValider(x,me)).length+(d<DATA.today?ab.length:0)}}).sort((a,b)=>(b.n>0)-(a.n>0)||(a.c.nom<b.c.nom?-1:1)); /* les chantiers où il reste à faire d'abord */
    const ligne=x=>htmlVRow(x,esc(nomC(pers(x.p)))+tagType(pers(x.p)),'',true);
    const ligneAbs=p=>`<div class="eq-vrow${d<DATA.today?' todo':''}"><div class="eq-row">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))}${tagType(p)}</span><span class="eq-s">placé${p.genre==='femme'?'e':''} sur ${esc(planDe(p.id,d).map(i=>site(i).nom).join(', '))} · <b style="color:#9b2c22">rien de pointé</b></span></span>${etat(d<DATA.today?'bad':'off','Pas de pointage')}</div>${d<=DATA.today?piSaisieHTML(p,d,X):''}</div>`; /* 19/11 (Ethan : « même ceux qui n'ont pas mis d'heure, avec la possibilité de leur en mettre ») : la saisie est proposée le jour même aussi (avant : à partir du lendemain) */
    S.valShown=d;const ouvre=(j,k)=>{for(let i=1;i<=7;i++){const x=gdAddD(j,k*i);if(x>DATA.today||x<gdAddD(DATA.today,-21))return '';if(![0,6].includes(D(x).getDay())&&!isFerie(x))return x;}return '';},prec=ouvre(d,-1),suiv=ouvre(d,1); /* 10/11 (Ethan : « même quelqu'un de validé, il faut pouvoir revenir dessus ») : ◀ ▶ jour ouvré par jour ouvré, 3 semaines en arrière */
    corps=`<div class="eq-jours"><button class="chip eq-jnav" data-act="valjour" data-v="${prec}" aria-label="Jour précédent"${prec?'':' disabled'}>◀</button><div class="eq-filtres eq-jlist">${js.map(j=>{const n=pend.filter(x=>x.d===j).length;return `<button class="chip${j===d?' active':''}" data-act="valjour" data-v="${j}">${fJour(j)}${n?` <span class="eq-badge">${n}</span>`:''}${manq[j]?` <span class="eq-badge eq-rouge" title="pointage manquant">${manq[j]}</span>`:''}</button>`}).join('')}${js.includes(d)?'':`<button class="chip active" data-act="valjour" data-v="${d}">${fJour(d)}</button>`}</div><button class="chip eq-jnav" data-act="valjour" data-v="${suiv}" aria-label="Jour suivant"${suiv?'':' disabled'}>▶</button></div>
      ${ok.length?`<button class="btn primary eq-full" style="margin:0 0 6px" data-act="toutvalider" data-v="${ok.map(ptId).join(',')}">✅ Tout valider (${ok.length})</button>`:''}${aVoir.length?`<div class="hint" style="margin:0 0 6px">⚠ ${aVoir.length} ligne${aVoir.length>1?'s':''} à regarder à part (${esc([...new Set(aVoir.flatMap(x=>piAnomalies(x,X).map(a=>a[1])))].join(', '))}) : chacune a son bouton${ok.length?', « Tout valider » ne les prend pas':''}.</div>`:''}
      <div class="eq-list">${groupes.map(({c,g,ab,n})=>`<div class="eq-grp-h">📍 ${esc(c.nom)} <span class="hint">· ${c.chef?'chef de chantier : '+esc(nomC(pers(c.chef)))+' · ':''}${g.length+ab.length} personne${g.length+ab.length>1?'s':''} · ${n?`<b style="color:#7a5200">${n} à traiter</b>`:g.some(x=>rang(x)===1)?'en cours':'rien à faire'}</span></div>` // une équipe par chantier : à valider / rien pointé en couleur, en cours, puis les validés grisés
        +g.filter(x=>rang(x)===0).map(ligne).join('')+ab.map(ligneAbs).join('')+g.filter(x=>rang(x)>0).map(ligne).join('')).join('')}</div>
      ${duJour.length||absents.length?'':`<div class="eq-s">Aucun pointage ce jour-là.</div>`}`;
  }else{
    const encP=me.poste==='chef'||me.poste==='conducteur'||can(me,'pointage.validate');const jOuv=[...new Set(Array.from({length:FEN_RIEN+1},(_,i)=>gdAddD(DATA.today,-i)).concat(semaine().filter(d=>d<=DATA.today)))].filter(d=>![0,6].includes(D(d).getDay())&&!isFerie(d)).sort();const sansPt=(p,d)=>planDe(p.id,d).length>0&&!ptIdx(p.id,d); /* 19/11 soir : 3 semaines, comme « Par jour » (avant : 7 jours) */
    const eqJ={},eqDe=d=>{const k=kOfDay(d);return eqJ[k]||(eqJ[k]=equipeSem(me,k).filter(p=>p.active&&can(p,'pointage.self')));},manqJ=p=>encP?jOuv.filter(d=>eqDe(d).includes(p)&&sansPt(p,d)):[]; /* ses jours placés sans pointage : cette semaine et les 3 dernières (l'équipe se lit dans la semaine du jour) */
    const sansRien=encP?[...new Set(jOuv.flatMap(d=>eqDe(d).filter(p=>sansPt(p,d))))]:[]; /* 19/11 (Ethan : « je ne vois pas ceux au planning qui n'ont rien pointé ») : placés cette semaine, au moins un jour sans pointage → ils ont leur pastille aussi */
    const avecPt=[...ids].map(pers).filter(p=>pts.some(x=>x.p===p.id&&(x.d>=semaine()[0]||pend.includes(x)) /* 31/10 (lot PI) : cette semaine, ou un jour d'avant qui attend */));
    const gens=avecPt.concat(sansRien.filter(p=>!avecPt.includes(p))).sort((a,b)=>(DATA.affectations[a.id]||'')<(DATA.affectations[b.id]||'')?1:-1); // rangés par chantier
    const cur=gens.find(p=>p.id===S.valPers)||gens.find(p=>pend.some(x=>x.p===p.id))||gens[0];
    if(cur){
      const mq=manqJ(cur);const jours=[...new Set(semaine().concat(pend.filter(x=>x.p===cur.id).map(x=>x.d)).concat(mq))].sort();const sem=jours.map(d=>ptDe(cur.id,d)).filter(Boolean),ok=sem.filter(x=>aValider(x,me)&&!piAnomalies(x,X).length),t=totSemaine(cur.id); /* 31/10 (lot PI) : + ses jours d'avant qui attendent ; « Valider » = les jours sans anomalie */
      const rowAbs=d=>`<div class="eq-vrow${d<DATA.today?' todo':''}"><div class="eq-row"><span class="eq-grow"><span class="eq-t">${esc(fJour(d))}</span><span class="eq-s">placé${cur.genre==='femme'?'e':''} sur ${esc(planDe(cur.id,d).map(i=>site(i).nom).join(', '))} · <b style="color:#9b2c22">rien de pointé</b></span></span>${etat(d<DATA.today?'bad':'off','Pas de pointage')}</div>${piSaisieHTML(cur,d,X)}</div>`;
      const manqDe=p=>sansRien.includes(p)?manqJ(p).filter(d=>d<DATA.today).length:0;
      corps=`<div class="eq-filtres">${gens.map(p=>{const n=pend.filter(x=>x.p===p.id).length,m=manqDe(p);return `<button class="chip${p.id===cur.id?' active':''}" data-act="valpers" data-v="${p.id}">${esc(p.prenom)}${n?` <span class="eq-badge">${n}</span>`:''}${m?` <span class="eq-badge eq-rouge" title="pointage manquant">${m}</span>`:''}</button>`}).join('')}</div>
        <button class="eq-row" style="border-top:0" data-act="fiche" data-v="${cur.id}">${avatar(cur)}<span class="eq-grow"><span class="eq-t">${esc(nomC(cur))}${tagType(cur)}</span><span class="eq-s">${esc(poste(cur).label)} · semaine : ${fDuree(t.total)}</span></span></button>
        ${ok.length?`<button class="btn primary eq-full" style="margin:0 0 6px" data-act="toutvalider" data-v="${ok.map(ptId).join(',')}">✅ ${sem.some(x=>x.d<semaine()[0])?'Tout valider':'Valider la semaine'} (${ok.length})</button>`:''}
        <div class="eq-list">${jours.map(d=>{const x=ptDe(cur.id,d);return x?htmlVRow(x,fJour(x.d),site(x.site).nom,false):(mq.includes(d)?rowAbs(d):'');}).join('')}</div>`;
    }else corps=`<div class="eq-s">Aucun pointage dans ton équipe cette semaine.</div>`;
  }
  const nv=niveau(me);
  return `<div class="card"><h3>Pointages de l'équipe <span class="hint">· ${pend.length} ${nv===1?'à viser':nv===3?'à valider définitivement':'à valider'}${nv===1?' · le conducteur valide ensuite':nv===2?' · avec ou sans le visa du chef':' · après le conducteur'}</span></h3>${modes}${corps}</div>`;
}
/* ═══ 31/10 (lot PI) — PILOTAGE V1 : aides du pointage (fin indiquée après coup par le gars, journée saisie par le chef), production par chantier,
   copie de la semaine, contexte X passé à pilotage.js (planning simplifié, « Demain », tableau de production, états du pointage). Calculs d'heures inchangés. ═══ */
const valChefOnly=x=>aNiv(x,1); /* 07/12 nuit (lot C) : le visa du chef (niveau 1) */
const addMinHM=(h,m)=>{const [a,b]=String(h).split(':').map(Number);const t=Math.min(23*60+59,a*60+b+(+m||0));return pad(Math.floor(t/60))+':'+pad(t%60);};
const horairesSite=id=>{const t=String((id&&ficheDe(id).horaires)||'');const m=t.match(/(\d{1,2})\s*[h:]\s*(\d{2})?[^\d]+(\d{1,2})\s*[h:]\s*(\d{2})?/);return m&&+m[1]<24&&+m[3]<24?[pad(+m[1])+':'+(m[2]||'00'),pad(+m[3])+':'+(m[4]||'00')]:null;}; /* « 7 h 30 – 16 h 30 » de la fiche du chantier */
function finHabituelle(p,x){const L=DATA.pointages.filter(y=>y.p===p.id&&y!==x&&y.d<DATA.today).map(y=>calc(y).fin).filter(Boolean).map(f=>f.slice(-5)).sort();if(L.length)return L[Math.floor(L.length/2)];const hs=horairesSite(x&&x.site);return hs?hs[1]:'16:30';}
function horairesDe(p,d){const hs=horairesSite(planDe(p.id,d)[0]);if(hs)return hs;const L=DATA.pointages.filter(y=>y.p===p.id&&y.d<d).map(y=>calc(y)).filter(c=>c.debut&&c.fin).slice(-10);const med=a=>a.sort()[Math.floor(a.length/2)];return L.length?[med(L.map(c=>c.debut.slice(-5))),med(L.map(c=>c.fin.slice(-5)))]:['07:30','16:30'];}
/* le gars indique SA fin oubliée : événement « fin » marqué « après coup » (late = quand, by = qui) — pas de validation ni de correction : le serveur l'accepte de lui ; le chef la voit et valide */
function finManquante(id,h){const x=ptParId(id);const me=pers(S.me);if(!x||!me)return;if(x.p!==me.id){msg('Seule la personne indique sa fin ; toi, tu peux « Corriger »');return;}if(!/^\d{2}:\d{2}$/.test(h)){msg('Indique une heure');return;}
  const c=calc(x);if(!c.manque){S.piFin=null;render();msg('La fin est déjà indiquée');return;}if(c.debut&&h<=c.debut.slice(-5)){msg('La fin est avant le début : vérifie l\'heure');return;}
  const last=x.events[x.events.length-1];if(last&&last.at.slice(-5)>h){msg('Ta dernière action ('+EVT[last.t]+' à '+fHeure(last.at)+') est après cette heure : vérifie');return;}
  const e={t:'end',at:x.d+'T'+h,late:DATA.today+'T'+DATA.now,by:me.id};if(A.via&&A.via())e.via=A.via();x.events.push(e);S.piFin=null;savePointage(x);render();msg('✓ Fin à '+fHeure(e.at)+' envoyée à ton chef ('+fJour(x.d)+')');}
/* le chef / conducteur saisit la journée d'un gars qui n'a rien pointé (motif) : enregistrée « corrigée » et validée à son niveau */
function saisieJour(id,o){const [pid,d]=String(id).split('|');const me=pers(S.me),p=pers(pid);if(!me||!can(me,'pointage.validate')){msg('Réservé au chef / conducteur');return;}if(ptDe(pid,d)){S.piSaisie=null;render();msg('Un pointage existe déjà ce jour-là');return;}
  if(o.direct){const r=directEv(d,o.direct,me.id);if(r.err){msg(r.err);return;} /* 07/12 (L5) : journée saisie « heures par chantier » */
    const at=DATA.today+'T'+DATA.now,v={by:me.id,at};if(A.via&&A.via())v.via=A.via();const R=o.direct.rows;
    const x={p:pid,d,site:R[0].s,status:'corrige',events:r.ev,val:[v],corr:{t:'saisie',mode:'direct',heure:o.direct.h0+' → '+hmOfM(r.fin)+(r.fin>=1440?' (le lendemain)':''),motif:o.motif||'Oubli de pointage',by:me.id,at,chg:['heures par chantier : '+R.map(q=>site(q.s).nom+' '+fDuree(q.m)).join(' · ')+(r.it?' · trajet entre chantiers '+fMin(r.it):'')],apres:{par:R.map(q=>({site:q.s,min:q.m})),inter:r.it,h0:o.direct.h0}}};
    if(+o.rt>0){setRouteChef(x,+o.rt,me.id,at);x.events.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);x.corr.chg.push('trajet inter-chantier '+fMin(+o.rt));}
    savePointage(x);S.piSaisie=null;render();msg('✓ Journée de '+p.prenom+' saisie ('+fJour(d)+', heures par chantier) et validée');return;}
  const nuit=!!o.nuit,H0=mOf(o.h0),H1=mOf(o.h1)+(nuit?1440:0),T=t=>{const mm=mOf(t);return nuit&&mm<H0?mm+1440:mm;}; /* 07/12 (L16) : fin le lendemain (travail de nuit) */
  if(isNaN(H0)||isNaN(H1)||H1<=H0||H1-H0>=1440){msg(!isNaN(H0)&&!isNaN(H1)&&!nuit&&H1<=H0?'Début et fin : vérifie les heures (travail de nuit ? coche « 🌙 Fin le lendemain »)':'Début et fin : vérifie les heures');return;}
  const ev=[{t:'start',at:d+'T'+o.h0}];let P0=NaN,R0=NaN;if(o.pd>0&&o.p0){P0=T(o.p0);R0=P0+o.pd;if(!(P0>H0)||!(R0<H1)){msg('La pause doit être entre le début et la fin');return;}ev.push({t:'pause',at:atOfM(d,P0)},{t:'resume',at:atOfM(d,R0)});}ev.push({t:'end',at:atOfM(d,H1)});
  const tr=o.tr&&(o.tr.a||o.tr.b||o.tr.sv)?o.tr:null; /* 04/12 (Ethan : « j'ai l'option sur un gars, pas sur un autre ») : le changement de chantier dans la journée, aussi pour une journée saisie */
  if(tr){const okH=t=>/^\d{2}:\d{2}$/.test(t||'');if(!okH(tr.a)||!okH(tr.b)||!tr.sv){msg('Changement de chantier : indique le départ, l\'arrivée et le chantier d\'arrivée');return;}
    const TA=T(tr.a),TB=T(tr.b);if(TB<=TA){msg('Trajet : l\'arrivée doit être après le départ');return;}if(TA<=H0||TB>=H1){msg('Trajet : il doit être dans la journée, après le début et avant la fin');return;}
    if(o.pd>0&&o.p0){if(!(R0<TA||TB<P0)){msg('La pause et le trajet se chevauchent ou se touchent : décale d\'une minute');return;}}
    ev.push({t:'leave',at:atOfM(d,TA),vers:tr.sv,by:me.id},{t:'arrive',at:atOfM(d,TB),site:tr.sv,by:me.id});ev.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);}
  const at=DATA.today+'T'+DATA.now,v={by:me.id,at};if(A.via&&A.via())v.via=A.via();
  const x={p:pid,d,site:o.site||planDe(pid,d)[0]||null,status:'corrige',events:ev,val:[v],corr:Object.assign({t:'saisie',heure:o.h0+' → '+o.h1+(nuit?' (le lendemain)':''),motif:o.motif||'Oubli de pointage',by:me.id,at},nuit?{nuit:true}:{})};if(tr)x.corr.chg=['trajet '+tr.a+' → '+tr.b+' vers '+site(tr.sv).nom+' (ajouté)'];if(+o.rt>0){setRouteChef(x,+o.rt,me.id,at);x.events.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);x.corr.chg=(x.corr.chg||[]).concat(['trajet inter-chantier '+fMin(+o.rt)]);} /* 19/11 : chantier choisi et trajet inter-chantier dès la saisie */
  savePointage(x);S.piSaisie=null;render();msg('✓ Journée de '+p.prenom+' saisie ('+fJour(d)+') et validée');}
/* ── 10/11 nuit (Ethan) : TRAJET INTER-CHANTIER ENTRE DEUX JOURNÉES — « ça compte dans ses heures payées mais c'est pointé à part, jamais majoré ; on le déclare en fin de
   journée ou le lendemain matin ; si rien n'est déclaré mais que le chantier a changé et qu'il y a plus de 20 km, ça doit ressortir dans les points à corriger ».
   Le trajet est un événement {t:'route', min, de, vers, quand:'soir'|'matin', non?} du pointage du jour où il est déclaré (le serveur garde les événements tels quels). ── */
const ROUTE_MIN=[30,45,60,75,90,120,150,180,210,240,300,360,420,480,600]; /* 23/12 (Ethan : « tu as mis 3 h max, ça peut être beaucoup plus ») */const fMin=m=>(m=Math.round(+m||0))<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'');
const llSite=id=>{const c=site(id);if(!c)return null;const ll=c.ll||(c.ville?GEOCODE[String(c.ville).trim().toLowerCase()]:null);return ll&&isFinite(+ll[0])&&isFinite(+ll[1])?ll:null;};
function kmEntre(a,b){const A=llSite(a),B=llSite(b);if(!A||!B){[a,b].forEach(id=>{const c=site(id);if(c&&!c.ll&&c.ville&&GEOCODE[String(c.ville).trim().toLowerCase()]===undefined)gdEnsure([c.ville]);});return null;}const v=distLL(+A[0],+A[1],+B[0],+B[1])/1000;return {km:kmRoute(v),min:minutesRoute(v)};}
/* chantier où la personne a fini sa journée (un départ inter-chantier dans la journée = le chantier planifié suivant) */
function finSite(y){if(!y)return null;const c=calc(y);return (c.route&&c.route.vers)||c.cur||y.site||planDe(y.p,y.d)[0]||null;} /* 19/11 soir : calc suit les trajets de la journée (chantier choisi, sinon le suivant du planning) */
const routeDe=x=>x?(x.events||[]).find(e=>e.t==='route')||null:null;
const jourOuvreAvant=d=>{const w=D(d).getDay();return w>=2&&w<=5?gdAddD(d,-1):null;}; /* du mardi au vendredi : la veille (on rentre chez soi le week-end) */
/* le pointage x du jour d : chantier changé depuis la veille sans trajet déclaré (ni la veille au soir, ni ce matin) → {de, vers, km|null} */
function interJour(x){if(!x||!x.site)return null;const dv=jourOuvreAvant(x.d);if(!dv)return null;const y=ptIdx(x.p,dv);if(!y)return null;const A=finSite(y),B=x.site;if(!A||!B||A===B)return null;
  if(routeDe(y)||routeDe(x))return null;const k=kmEntre(A,B);if(k&&k.km<=20)return null;return {de:A,vers:B,km:k?k.km:null,min:k?k.min:null};}
/* le gars, sur sa carte de pointage : la question du trajet (le matin après « Commencer », le soir après « Fin de journée ») */
function routeQuestion(me,x,c){if(!x)return null;
  if(c.fin){const dn=gdAddD(x.d,1);const w=D(dn).getDay();if(w<2||w>5||isFerie(dn))return null;const B=planDe(me.id,dn)[0];const A=finSite(x);if(!A||!B||A===B||routeDe(x))return null;const k=kmEntre(A,B);return {quand:'soir',de:A,vers:B,k};}
  const dv=jourOuvreAvant(x.d);if(!dv)return null;const y=ptIdx(me.id,dv);if((y&&routeDe(y))||routeDe(x))return null;const A=y?finSite(y):planDe(me.id,dv)[0],B=x.site;if(!A||!B||A===B)return null;const k=kmEntre(A,B);return {quand:'matin',de:A,vers:B,k};} /* 23/12 : rien de pointé la veille → le chantier du planning de la veille */
function routeQuestionHTML(q,ptid){if(!q)return '';const est=q.k&&q.k.min?ROUTE_MIN.reduce((b,m)=>Math.abs(m-q.k.min)<Math.abs(b-q.k.min)?m:b,ROUTE_MIN[0]):null;
  return `<div class="pt-route"><div class="eq-s"><b>🚐 ${q.quand==='soir'?'Demain sur '+esc(site(q.vers).nom):'Tu viens de '+esc(site(q.de).nom)}</b>${q.k?' · ~'+q.k.km+' km':''} — trajet inter-chantier ${q.quand==='soir'?'ce soir ou demain matin':'ce matin'} ? Il est payé à part (100 %).</div>
    <div class="eq-acts pt-route-acts">${ROUTE_MIN.map(m=>`<button class="btn sm${m===est?' primary':''}" data-act="${ptid?'ptroutechef':'ptroute'}" data-v="${ptid?esc(ptid)+'|':''}${m}|${q.quand}|${esc(q.de)}|${esc(q.vers)}">${fMin(m)}</button>`).join('')}<button class="btn sm ghost" data-act="${ptid?'ptroutechef':'ptroute'}" data-v="${ptid?esc(ptid)+'|':''}non|${q.quand}|${esc(q.de)}|${esc(q.vers)}">Pas de trajet${q.quand==='soir'?' (je rentre chez moi)':''}</button></div></div>`;}
/* production PAR CHANTIER (même lecture que prodFromNets : fiches de soudure des chantiers ouverts sur l'appareil, nom signé = nom du compte) ; ml = moitié de chaque élément
   de part et d'autre d'une soudure faite (le plan doit avoir les longueurs) — {chantier:{personne:{jour:{soudures,retractions,fils,ml}}}} */
function prodParSite(){if(DATA&&DATA._pps)return DATA._pps;const out={};const nets=netsLocal();
  const byName={};DATA.personnes.forEach(p=>{[p._acc&&p._acc.name,p.prenom+' '+p.nom,p.prenom+' '+(p.nom||'').slice(0,1)+'.',p._acc&&p._acc.local&&String(p._acc.id||'').replace(/^l:/,'')].filter(Boolean).forEach(n=>{byName[String(n).trim().toLowerCase()]=p.id;});});
  nets.forEach(net=>{const S1=out[net.id]=out[net.id]||{};jointsOf(net).forEach(({j,l,dn})=>{const C=l.cond&&(l.cond[j.cond]||Object.values(l.cond).find(c=>c&&Array.isArray(c.joints)&&c.joints.includes(j)));const els=C&&Array.isArray(C.els)?C.els:[];const half=e=>e&&+e.len>0?+e.len/2:0;const ml=half(els[j.idx])+half(els[j.idx+1]);
    jointOpsOf(j,dn).forEach(op=>{if(!op.by)return;const key=byName[String(op.by).trim().toLowerCase()];if(!key)return;const d=op.at.slice(0,10);const t=((S1[key]=S1[key]||{})[d]=S1[key][d]||{});
      if(op.k===1){t.soudures=(t.soudures||0)+1;t.ml=(t.ml||0)+ml;}else if(op.k===2)t.fils=(t.fils||0)+1;else if(op.k===3)t.retractions=(t.retractions||0)+1;});});});
  DATA._pps=out;return out;}
/* « Copier la semaine dernière » (planning simplifié) : les personnes données (secteur affiché) pas encore placées cette semaine ; fériés et hors contrat sautés ; l'équipe suit */
function plCopyPrev(wk,keys){const k=S.plWeek||0;const js=semaineDe(k),jp=semaineDe(k-1);const prev=(PLANNING[weekKey(jp[0])]||{}).aff||{},cur=(PLANNING[wk]||{}).aff||{};const patch={};let n=0;
  keys.forEach(id=>{if(cur[id]&&Object.keys(cur[id]).some(d=>js.includes(d)))return;const o=prev[id];if(!o)return;const p=pers(id);const nv={};jp.forEach((d,i)=>{const dd=js[i];if(o[d]&&o[d].length&&!isFerie(dd)&&!(p.entree&&dd<p.entree)&&!(p.contrat&&p.contrat.fin&&dd>p.contrat.fin)&&!absDe(id,dd))nv[dd]=o[d].slice();}); /* 03/12 : pas recopié sur un jour d'absence */
    if(Object.keys(nv).length){Object.keys(o).filter(x=>x.startsWith('eq:')).forEach(x=>{nv[x]=o[x];});patch[id]=Object.assign({},cur[id]||{},nv);n++;}});
  if(n)savePlanning(wk,patch);return {n,fer:js.filter((dd,i)=>isFerie(dd)&&keys.some(id=>{const o=prev[id];return o&&o[jp[i]]&&o[jp[i]].length;}))};}
const demOK=me=>featOn('planning')&&featOn('planning_simple')&&me.poste!=='conducteur'&&['terrain','interim','chef'].includes(kindOf(me)); /* « Demain » : ceux qu'on place (pas le conducteur) */
const piX=()=>({adrChantier:id=>{try{return adrChantier(id);}catch(e){return '';}},DATA,S,A,featOn,can,viewing,viewOnly,msg,render,pers,site,nomC,poste,interJour,fJour,fDate,fJourLong,fHeure,fDuree,numSemaine,semaineDe,weekKey,planDe,teamOf,isFerie,secteurDe,mySecteur,SECTEURS,plGens,savePlanning,savePeoplePart,ensureWeeks,weekNav,objScope,prodParSite,ptDe,calc,missionsOf,netOf,ficheDe,avecMoi,cptRow,objOnPlan,EVT,D,addDays:gdAddD,estChef,valFinal,valChefOnly,sansChef,valDef,vNiv,dernNiv,aff:wk=>(PLANNING[wk]||{}).aff||{},copyPrev:plCopyPrev,finHabituelle,horairesDe,finManquante,saisieJour,siteOpts,routeOpts,corrModeHTML,corrDirectHTML,directLu,sitesTxt,corrBloc,corrResHTML,plNewHTML:m=>plNewHTML(m),plFicheHTML,meteoDe,METEO,plPosteOk,plRules:()=>PL_RULES,firstAccess:id=>{const p=pers(id);if(A.firstAccess)A.firstAccess((p&&p.email)||id);},magBadge:id=>featOn('magasin')?magPersBadge(id):'',plPubHTML,plGrilleHTML,absDe:(pid,d)=>{try{return absDe(pid,d);}catch(e){return null;}}}); /* 03/12 : absences au planning */ /* 24/11 : publication par secteur, grille gars × jours */ /* 01/11 soir : planning unique — nouvelle personne, fiche du chantier, météo, filtre métier, règle « non placé » */

/* ── Habilitations : les miennes, tableau d'équipe ── */
function cMesHabs(p,titre){ /* 14/10 nuit : Moi → « Mon passeport prévention » — à jour / à renouveler sous 90 j / expiré / manquant pour mon poste */
  const l=habsDe(p),n={valide:0,echeance:0,expiree:0,absente:0};l.forEach(x=>n[x.etat]++);
  const ps=x=>x.etat==='expiree'?'Expiré depuis '+(-x.j)+' j':x.etat==='echeance'?'À renouveler · '+x.j+' j':x.etat==='absente'?'Manquant pour ton poste':'À jour';
  const row=x=>{const T=DATA.habTypes[x.type]||{label:x.type},h=x.h;const sous=h?[h.num&&'n° '+h.num,h.fin?'valable jusqu\'au '+fDate(h.fin):'sans échéance',T.ans?'validité '+T.ans+' an'+(T.ans>1?'s':''):''].filter(Boolean).join(' · '):'À fournir aux RH'+(T.ans?' · validité '+T.ans+' an'+(T.ans>1?'s':''):'');
    const in_=`<span class="eq-grow"><span class="eq-t">${esc(T.label)}</span><span class="eq-s">${esc(sous)}</span></span>${etat(HK[x.etat],ps(x))}`;return h&&h.piece&&h.url?`<a class="eq-row" href="${esc(h.url)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${in_}</a>`:`<div class="eq-row">${in_}</div>`;};
  return `<div class="card"><h3>${titre}</h3><div class="eq-filtres">${[['ok',n.valide,'à jour'],['warn',n.echeance,'à renouveler (90 j)'],['bad',n.expiree,'expiré'+(n.expiree>1?'s':'')],['off',n.absente,'manquant'+(n.absente>1?'s':'')]].map(([k,c,t])=>'<span style="white-space:nowrap">'+etat(k,c+' '+t)+'</span>').join(' ')}</div><div class="eq-list">${l.map(row).join('')}</div>
    <div class="hint" style="margin-top:6px">Une date fausse ou une pièce à ajouter ? Préviens les RH.</div></div>`;
}
function cTableHabs(me){
  let rows=[];equipeDe(me).forEach(p=>habsDe(p).forEach(x=>rows.push({p,...x})));
  const n={expiree:0,echeance:0,absente:0,valide:0};rows.forEach(r=>n[r.etat]++);
  const f=S.habF;
  rows=rows.filter(r=>f==='toutes'||(f==='traiter'?r.etat!=='valide':r.etat===f)).sort((a,b)=>a.rang-b.rang);
  const F=[['traiter','À traiter',n.expiree+n.echeance+n.absente],['expiree','Expirées',n.expiree],['echeance','Moins de '+DATA.config.seuilEcheance+' j',n.echeance],['absente','Absentes',n.absente],['toutes','Toutes',n.expiree+n.echeance+n.absente+n.valide]];
  return `<div class="card"><h3>Échéances de l'équipe <span class="hint">· triées par urgence</span></h3>
    <div class="eq-filtres">${F.map(([k,t,c])=>`<button class="chip${f===k?' active':''}" data-act="habf" data-v="${k}">${t} · ${c}</button>`).join('')}</div>
    <div class="eq-list"><div class="eq-trow eq-thead"><span></span><span>Personne</span><span>Habilitation</span><span>Échéance</span><span>État</span></div>
    ${rows.map(r=>{const h=r.h,piece=h?(h.piece==='pdf'?' · 📎':h.piece==='photo'?' · 📷':' · sans pièce'):'';
      return `<button class="eq-trow" data-act="fiche" data-v="${r.p.id}"><span class="eq-c-av">${avatar(r.p)}</span>
      <span class="eq-c-p"><span class="eq-t">${esc(nomC(r.p))}</span></span>
      <span class="eq-c-h">${esc(DATA.habTypes[r.type].label)}<span class="eq-s" style="display:inline">${h&&h.num?' · n° '+esc(h.num):''}${piece}</span></span>
      <span class="eq-c-d">${h&&h.fin?fDate(h.fin):'—'}</span><span class="eq-c-e">${etat(HK[r.etat],reste(r))}</span></button>`}).join('')}</div>
    ${rows.length?'':`<div class="eq-s">Rien dans ce filtre.</div>`}</div>`;
}

/* ── Entreprise : tout le monde, par poste, avec nom et avatar ── */
function listeEnt(me){
  const q=S.q.trim().toLowerCase(),scr=KIT;
  let l=visibles(me);
  if(S.fFam)l=l.filter(p=>poste(p).fam===S.fFam);
  if(S.fSite)l=l.filter(p=>planDe(p.id,DATA.today).includes(S.fSite));
  if(q)l=l.filter(p=>(nomC(p)+' '+poste(p).label).toLowerCase().includes(q));
  if(!l.length)return `<div class="card"><div class="eq-s">Personne ne correspond.</div></div>`;
  /* 07/12 (Ethan : « séparer les intérimaires : dans l'annuaire, à part, dans une sous-section Intérim, puis classés par poste dans cette sous-section ») */
  const groupes=L0=>Object.keys(DATA.postes).map(k=>{ // DATA.postes est déjà rangé par famille : direction, encadrement, terrain, support
    const g=L0.filter(p=>p.poste===k).sort((a,b)=>a.nom<b.nom?-1:1);if(!g.length)return '';
    return `<div class="card eq-ent-g"><div class="eq-ent-t" style="max-width:${Math.min(g.length,3)*104-6}px"><i class="eq-dot" style="background:${DATA.familles[DATA.postes[k].fam].couleur}"></i> ${esc(DATA.postes[k].label)} <span class="hint">· ${g.length}</span></div><div class="eq-ent">${g.map(p=>
      `<button class="eq-pers" data-act="fiche" data-v="${p.id}">${scr&&avPoste(p)?figure(avM(p,S.entVue),72):avatar(p,'eq-lg')}<span><b>${esc(p.prenom)}</b><br>${esc(p.nom)}${p.admin?' ★':''}</span>${p.type==='interim'?'<span class="eq-tag">Intérim</span>':''}${p.invite?'<span class="eq-tag">Invité</span>':''}${p.id===me.id?'<span class="eq-tag">Toi</span>':''}</button>`).join('')}</div></div>`}).join('');
  const sal=l.filter(p=>p.type!=='interim'),inter=l.filter(p=>p.type==='interim');
  return (sal.length?'<div class="eq-ents">'+groupes(sal)+'</div>':'')+(inter.length?`<div class="eq-ent-sec" data-sec="interim"><h3 class="vt eq-ent-sect" style="font-size:16px;margin:14px 0 4px">Intérim <span class="hint">· ${inter.length} personne${inter.length>1?'s':''} · par poste</span></h3><div class="eq-ents">${groupes(inter)}</div></div>`:'');
}
function vEntreprise(me){const sub=vSub(me);if(sub!==null)return sub;if(me.type==='interim')return vAnnuaire(me); /* intérimaire : l'équipe de son chantier */
  return hubEntreprise(me);}
function vAnnuaire(me){
  const vis=visibles(me),interim=me.type==='interim',scr=KIT;
  const sites=[...new Set(vis.flatMap(p=>planDe(p.id,DATA.today)))];
  return `<h2 class="vt">${interim?'Ton chantier':'Annuaire'} <span class="hint">· ${vis.length} personne${vis.length>1?'s':''} · par poste</span></h2>
    ${interim?`<div class="hint" style="margin-bottom:8px">Tu vois l'équipe de ton chantier.</div>`:''}
    <div class="card">${scr?`<div class="eq-filtres" style="padding-top:0">${[['travail','🦺 Tenue de travail'],['perso','👕 Hors travail']].map(([v,t])=>`<button class="chip${S.entVue===v?' active':''}" data-act="entvue" data-v="${v}" aria-pressed="${S.entVue===v}">${t}</button>`).join('')}</div>`:''}
      <input class="f" id="eq-q" type="search" placeholder="🔎 Nom ou poste" value="${esc(S.q)}">
      ${interim?'':`<div class="eq-filtres">${[['','Toutes']].concat(Object.keys(DATA.familles).filter(k=>k!=='exterieur').map(k=>[k,DATA.familles[k].label])).map(([k,t])=>`<button class="chip${S.fFam===k?' active':''}" data-act="ffam" data-v="${k}">${k?`<i class="eq-dot" style="background:${DATA.familles[k].couleur}"></i>`:''}${t}</button>`).join('')}</div>
      <select class="f" data-chg="fSite" aria-label="Chantier du jour"><option value="">Tous les chantiers</option>${sites.map(k=>`<option value="${k}"${S.fSite===k?' selected':''}>${esc(site(k).nom)}</option>`).join('')}</select>`}
      <div class="hint" style="margin-top:6px">Touche une personne pour voir sa fiche et l'appeler.</div></div>
    ${(accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin)&&!interim?cAnciennete(me):''}
    <div id="eq-annu-liste">${listeEnt(me)}</div>`;
}
/* ── ancienneté & médailles (RH, direction) : date d'entrée de la fiche RH → années, prochain palier (5, 10, 15, 20…), médaille d'honneur du travail (20 / 30 / 35 / 40 ans de carrière — toutes entreprises : les RH complètent) ── */
/* 07/12 (Ethan : « ancienneté et médailles : plutôt les paliers du mois que des 6 mois ») : les paliers qui tombent dans le MOIS affiché (ce mois-ci, ‹ › pour les autres),
   déjà passés ou à venir dans le mois. Avant : les paliers des 180 prochains jours (un palier passé depuis le 1er du mois n'apparaissait plus). */
function cAnciennete(me){const L=DATA.personnes.filter(p=>p.active&&p.entree).map(p=>({p,a:anciennete(p.entree,DATA.today)})).filter(x=>x.a).sort((x,y)=>String(x.p.entree)<String(y.p.entree)?-1:1);if(!L.length)return '';
  const t0=String(DATA.today||todayIso()).slice(0,10).split('-').map(Number);const off=+S.ancM||0;const D0=new Date(t0[0],t0[1]-1+off,1);const Y=D0.getFullYear(),Mo=D0.getMonth()+1;
  const moisTxt=D0.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
  const pal=L.map(x=>Object.assign({},x,{pm:palierDuMois(x.p.entree,Y,Mo)})).filter(x=>x.pm).sort((x,y)=>x.pm.at<y.pm.at?-1:x.pm.at>y.pm.at?1:0);
  return `<div class="card"><h3>Ancienneté & médailles <span class="hint">· ${L.length} fiches avec date d'entrée</span></h3>
    <div class="eq-acts anc-mois" style="align-items:center;margin:2px 0 6px"><button type="button" class="btn sm" data-act="ancmois" data-v="-1" aria-label="Mois précédent">‹</button><span class="eq-lab" style="margin:0;min-width:150px;text-align:center">Paliers de ${esc(moisTxt)}</span><button type="button" class="btn sm" data-act="ancmois" data-v="1" aria-label="Mois suivant">›</button>${off?'<button type="button" class="btn sm" data-act="ancmois" data-v="0">Ce mois-ci</button>':''}</div>
    ${pal.length?`<div class="eq-list anc-pal">${pal.map(x=>`<div class="eq-row"><span class="eq-grow"><span class="eq-t">${esc(nomC(x.p))} — <b>${x.pm.n} ans</b> le ${fDate(x.pm.at)}</span><span class="eq-s">entré le ${fDate(x.p.entree)} · ${x.a.ans} an${x.a.ans>1?'s':''} aujourd'hui${x.pm.n>=20?' · médaille d\'honneur du travail possible (vérifier la carrière totale)':''}</span></span></div>`).join('')}</div>`:`<div class="eq-s">Aucun palier d'ancienneté en ${esc(moisTxt)}.</div>`}
    <details style="margin-top:6px"><summary class="eq-s" style="cursor:pointer">Toutes les anciennetés (${L.length})</summary><div class="eq-list" style="margin-top:4px">${L.map(x=>`<div class="eq-row"><span class="eq-grow"><span class="eq-t">${esc(nomC(x.p))} <span class="eq-s">· ${esc(x.p.emploi||(POSTES_ESP[x.p.poste]||{}).label||'')}</span></span><span class="eq-s">entré le ${fDate(x.p.entree)} · <b>${x.a.ans} an${x.a.ans>1?'s':''}</b>${x.a.next?' · prochain palier '+x.a.next+' ans le '+fDate(x.a.nextAt):''}${x.a.medaille?' · médaille '+x.a.medaille:''}</span></span></div>`).join('')}</div></details>
    <div class="hint" style="margin-top:6px">Paliers internes 5 / 10 / 15 / 20… ans à partir de la date d'entrée SCR (fiche RH, import de la liste du personnel). La médaille d'honneur du travail (argent 20 ans, vermeil 30, or 35, grand or 40) compte toute la carrière : à confirmer par les RH.</div></div>`;}

/* ── Planning : ma semaine, jour par jour, avec qui je suis et les responsables du chantier ── */
function htmlPersRow(p,sous){
  return `<div class="eq-row" role="button" tabindex="0" data-act="fiche" data-v="${p.id}">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))}${tagType(p)}</span><span class="eq-s">${esc(sous)}${p.invite?' · pas encore connecté':''}</span>${(featOn('magasin')?magPersBadge(p.id):'')}</span><a class="btn eq-tel" data-act="tel" href="tel:${(p.tel||'').replace(/ /g,'')}" title="Appeler ${esc(p.prenom)}">📞</a></div>`;
}
/* La scène : le chantier, la météo, moi dans ma tenue du jour et mon équipe dans la sienne */
function scene(me,d,i){
  const c=site(i),mt=meteoDe(i,d),M=mt?METEO[mt.k]:null,scr=KIT;
  const eq=DATA.personnes.filter(p=>p.id!==me.id&&(p.active||p.invite)&&planDe(p.id,d).includes(i)).sort((a,b)=>(b.id===c.chef)-(a.id===c.chef));
  const perso=(p,t,moi)=>`<button class="eq-scene-p${moi?' eq-moi':''}" data-act="${moi?'go':'fiche'}" data-v="${moi?'avatar':p.id}">${scr&&avPoste(p)?figure(avJour(p,d,i),t,true):avatar(p,'eq-lg')}<span>${moi?'Toi':esc(p.prenom)}</span></button>`;
  return `<div class="eq-scene" style="background:${M?M[2]:'var(--plane)'}">
    <div class="eq-scene-top"><span class="eq-grow"><span class="eq-big">📍 ${esc(c.nom)}</span><span class="eq-s">${esc(c.ville)}${c.soudures?' · '+Math.round((c.faites||0)/c.soudures*100)+' % des soudures faites':''}</span></span>
      ${M?`<span class="eq-meteo"><span class="eq-meteo-i">${M[0]}</span><span><b>${M[1]}</b>${mt.t} °C</span></span>`:''}</div>
    <div class="eq-scene-sol">${perso(me,96,true)}${eq.map(p=>perso(p,58)).join('')}</div></div>`;
}
/* Accueil : la carte « Aujourd'hui » */
function cAujourdhui(me){
  const ids=planDe(me.id,DATA.today),i=ids[0];
  if(!KIT||!avPoste(me)||!i)return cIdent(me);
  return `<div class="card"><h3>Aujourd'hui <span class="hint">· ${fJour(DATA.today)}</span></h3>
    <div class="eq-name">${esc(nomC(me))}${me.admin?' ★':''}</div>
    <div class="eq-etat"><i class="eq-dot" style="background:${famille(me).couleur}"></i>${esc(poste(me).label)} · ${famille(me).label}${me.type==='interim'?' · intérimaire'+(me.contrat&&me.contrat.fin?', mission jusqu\'au '+fDate(me.contrat.fin):''):''}</div>
    ${ids.map((x,n)=>(ids.length>1?`<div class="eq-lab">Chantier ${n+1} sur ${ids.length}</div>`:'')+scene(me,DATA.today,x)).join('')}
    <div class="eq-acts" style="margin:10px 0 0">${featOn('planning')?`<button class="btn primary" data-act="go" data-v="planning">Voir ta semaine</button>`:''}<button class="btn" data-act="go" data-v="avatar">🎨 Mon avatar</button></div></div>`;
}
/* Ta semaine : une tuile par jour (météo, ma tenue ce jour-là), puis le détail du jour choisi */
function tuileJour(me,d,sel){
  const ids=planDe(me.id,d),i=ids[0],mt=i?meteoDe(i,d):null,M=mt?METEO[mt.k]:null;
  return `<button class="eq-jour" data-act="planjour" data-v="${d}" aria-pressed="${sel}"><span>${fJour(d).slice(0,4)}</span><b>${d.slice(8,10)}</b>
    <span class="eq-jour-m">${M?M[0]:'·'}</span><span class="eq-s">${mt?mt.t+' °C':i?'—':'repos'}</span>
    ${i&&KIT&&avPoste(me)?`<span class="eq-av">${avatarMedaillon(avJour(me,d,i).cfg,40,M?M[2]:'#E3E8EF')}</span>`:''}
    ${ids.map(x=>{const c=site(x),n=c.nom.split(' — ');return `<span class="eq-jour-c"><b>${esc(n[0])}</b>${n[1]?'<br>'+esc(n[1]):c.nom.includes(c.ville)||c.bureau?'':'<br>'+esc(c.ville)}</span>`}).join('')}
    ${(()=>{const n=ids.reduce((a,x)=>a+missionsOf(netOf(x),d).filter(m=>espaceMissionFor(m,me.id,x,d)).length,0);return n?`<span class="eq-tag eq-jour-obj" title="${n} objectif${n>1?'s':''}">🎯 ${n}</span>`:'';})()}
    ${d===DATA.today?'<span class="eq-tag">auj.</span>':''}</button>`;
}
function cJour(me,d){
  const ids=planDe(me.id,d),auj=d===DATA.today;
  const corps=ids.map((i,n)=>{
    const c=site(i),avec=avecMoi(me,i,d);
    const resp=[[c.chef,'Chef de chantier'],[c.conducteur,'Conducteur de travaux']].filter(x=>x[0]&&x[0]!==me.id);
    const ms=missionsOf(netOf(i),d).filter(m=>espaceMissionFor(m,me.id,i,d)); /* 11/10 (Ethan) : « le gars doit voir ses objectifs à la journée, avec un raccourci pour voir sur le plan ce que ça représente » */
    const fi=ficheDe(i); /* 12/10 (Ethan) : horaires et point de rassemblement de la fiche chantier, visibles dans le planning des gars */
    return `<div class="eq-plan-site">${ids.length>1?`<div class="eq-lab" style="margin-top:0">Chantier ${n+1} sur ${ids.length}</div>`:''}${scene(me,d,i)}
      ${!c.bureau&&(fi.horaires||fi.rassemblement)?`<div class="eq-s eq-plinfo">${fi.horaires?'🕗 '+esc(fi.horaires):''}${fi.horaires&&fi.rassemblement?' · ':''}${fi.rassemblement?'📍 rassemblement : '+esc(fi.rassemblement):''}</div>`:''}
      ${!c.bureau&&fi.adresse?`<div class="eq-s eq-plinfo eq-pladr">🏠 ${esc(fi.adresse)}${carteHref(i)?` · <a href="${esc(carteHref(i))}" target="_blank" rel="noopener">🗺 Itinéraire</a>`:''}</div>`:'' /* 07/12 (L22) : l'adresse du chantier, un toucher pour l'itinéraire */}
      ${ms.length?`<div class="eq-lab">🎯 ${auj?'Tes objectifs du jour':'Tes objectifs '+fJour(d).slice(0,4)} · ${esc(missionsTxt(ms))}</div><div class="eq-list">${ms.map(m=>`<div class="eq-row eq-objrow${m.done?' done':''}"><span class="ic" style="font-size:18px;width:28px;text-align:center">${mtype(m.type)[2]}</span><span class="eq-grow"><span class="eq-t">${esc(m.label||mtype(m.type)[1])}${m.done?' <span class="eq-tag" style="color:#15673a">✓ faite</span>':''}</span><span class="eq-s">${hTxt(m.h)} estimées${m.team?' · équipe '+esc(m.team):''}${objOnPlan(m)?' · '+esc(objPlanTxt(Object.assign({_site:i},m))):''}${m.by?' · posé par '+esc(m.by):''}</span></span>${objOnPlan(m)?`<button class="btn sm" data-act="objgo" data-v="${esc(i)}|${esc(m.id)}" title="Voir sur le plan (en surbrillance 🎯)">🗺</button>`:''}</div>`).join('')}</div>`:''}
      ${resp.length?`<div class="eq-lab">Responsables du chantier</div><div class="eq-list">${resp.map(([id,role])=>htmlPersRow(pers(id),role)).join('')}</div>`:''}
      <div class="eq-lab">Tes compagnons · ${avec.length}</div>
      <div class="eq-list">${avec.map(p=>htmlPersRow(p,poste(p).label)).join('')||'<div class="eq-s">Personne d\'autre de prévu.</div>'}</div>
      ${c.bureau?'':`<button class="btn eq-full" data-act="opensite" data-v="${esc(c.id)}">Ouvrir le chantier</button>`}</div>`}).join('');
  const rdv=agAll(me).filter(a=>a.d===d).sort((a,b)=>(a.h0||'')<(b.h0||'')?-1:1); // 12/10 : « Ma semaine » de l'encadrant (visites, réunions, rendez-vous)
  return `<div class="card"><h3>${auj?'Aujourd\'hui':'Ce jour-là'} <span class="hint">· ${fJour(d)}${ids.length>1?' · '+ids.length+' chantiers dans la journée':''}</span></h3>
    ${rdv.length?`<div class="eq-lab" style="margin-top:0">Tes rendez-vous</div><div class="eq-list">${rdv.map(a=>{const T=AG_TYPES.find(x=>x[0]===a.type)||AG_TYPES[4];return `<div class="eq-row" style="min-height:44px"><b>${a.h0?esc(a.h0.replace(/^0/,'').replace(':',' h ')):'—'}</b><span class="eq-grow"><span class="eq-t" style="font-weight:400">${esc(a.title||T[1].replace(/^\S+\s/,''))}</span><span class="eq-s">${a.site?'📍 '+esc(site(a.site).nom):esc(T[1])}${a.h1?' · jusqu\'à '+esc(a.h1.replace(/^0/,'').replace(':',' h ')):''}</span></span></div>`;}).join('')}</div>`:''}
    ${corps||'<div class="eq-s">Pas de chantier prévu.</div>'}</div>`;
}
function vPlanning(me){
  const k=S.planSem,js=semaineDe(k),sel=js.includes(S.planJour)?S.planJour:js.includes(DATA.today)?DATA.today:js[0];
  return `<h2 class="vt">Ta semaine <span class="hint">· semaine ${numSemaine(js[0])} · du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])}</span></h2>${featOn('magasin')?magMineHTML(me.id):''}
    <div class="eq-filtres" style="padding-top:0">${[[0,'Cette semaine'],[1,'Semaine prochaine']].map(([n,t])=>`<button class="chip${k===n?' active':''}" data-act="plansem" data-v="${n}">${t}</button>`).join('')}</div>
    ${k===1&&PL_RULES.publier!==false&&!planEditeur(me)&&!pubOk(weekKey(js[0]),secteurDe(me))&&!js.some(d=>(planDe(me.id,d)||[]).length)?`<div class="card" data-plnonpub="1"><div class="eq-s">📣 Le planning de la semaine prochaine n'est pas encore publié : ton conducteur le publie quand il est prêt. Tu le verras ici, avec tes chantiers et ton équipe.</div></div>`:''}
    <div class="eq-semaine">${js.map(d=>tuileJour(me,d,d===sel)).join('')}</div>
    ${can(me,'planning.edit')||me.poste==='conducteur'?`<div class="card"><div class="eq-s">Ton planning n'est pas imposé : c'est toi qui le composes (visites de chantier, réunions, rendez-vous) — export Outlook.</div><button class="btn eq-full" data-act="xgo" data-v="agenda">✏️ Composer ma semaine</button></div>`:''}
    <div class="eq-cols eq-2"><div>${cJour(me,sel)}</div><div>${cChantiersSemaine(me,k,false)}</div></div>`;
}
/* ── Productions : récap sur la période choisie, présenté en blocs de semaine ── */
function vProd(me){
  if(ENCADRE.includes(me.poste))return vProdEquipe(me);
  const ids=prodIds(me)||[],seul=S.per.mode==='sem',tot={};let blocs='';const CX=cadX();
  semainesAff().forEach(({k,js})=>{const ts={};
    const rows=js.map(d=>{const o=d>DATA.today?null:prodJour(ids,d);
      if(o){addProd(ts,o);addProd(tot,o)}
      const st=planDe(me.id,d).map(i=>site(i).nom).join(' puis ');
      return `<div class="eq-row"><span class="eq-grow"><span class="eq-t">${fJour(d)}${d===DATA.today?' <span class="eq-tag">aujourd\'hui</span>':''} <span class="eq-s">${st?'· '+esc(st):''}</span></span><span class="eq-prodl">${d>DATA.today?'<span class="hint">À venir</span>':esc(prodTxt(o))||'<span class="hint">Rien de compté</span>'}</span></span></div>`}).join('');
    if(seul||Object.keys(ts).length)blocs+=blocSemaine(k,js,Object.keys(PROD).filter(x=>ts[x]).map(x=>nb(ts[x])+' '+PROD[x][ts[x]>1?1:0]).join(' · ')||'Rien de compté',cadDroite(CX,me,k),rows,seul||!blocs)});
  const cles=Object.keys(PROD).filter(x=>tot[x]);
  return `<h2 class="vt">Tes productions</h2>${chipsPeriode()}${cadCardHTML(CX,me) /* 16/11 (lot CA) : cadence de la semaine — heures débloquées par la production face aux heures pointées, détail du calcul */}
    <div class="card"><h3>Total <span class="hint">· ${periodeTxt()}</span></h3>
      ${cles.length?`<div class="eq-tiles">${cles.map(x=>`<div class="eq-tile"><b>${nb(tot[x])}</b><span class="eq-s">${PROD[x][tot[x]>1?1:0]}${x==='pouces'&&me.poste==='tuyauteur'?' de ton soudeur':''}</span></div>`).join('')}</div>${tot.dn?`<div class="eq-lab">Soudures par DN</div>${dnChips(tot.dn)}`:''}${tot.mdn?`<div class="eq-lab">Manchons · DN tube / enveloppe</div>${dnChips(tot.mdn)}`:''}`:'<div class="eq-s">Rien de compté sur la période.</div>'}
      <div class="hint" style="margin-top:8px">Compté sur le plan, à ton nom. Une erreur ? Vois avec ton chef de chantier.</div></div>
    <div class="eq-sems">${blocs}</div>`;
}
/* Chef de chantier et conducteur : la production de l'équipe, par chantier puis par personne.
   Soudeur = soudures par DN ; manchonneur = fils, rétractions, bouchons ; jamais seulement des pouces. */
/* ── 12/10 soir (Ethan) : PRODUCTION PAR ÉQUIPE — « le personnel classé comme au planning ; les heures de chacun et la production de chacun qui fait la production de l'équipe ;
   c'est ici qu'on verra production vs heures, face aux objectifs ». Semaine choisie ; chantier → équipe (lettre du planning) → personne ; le chef de chantier en tête. ── */
/* 04/12 (Ethan, recette : « le détail ne s'ouvre pas quand on clique dessus » ; « le par équipe on s'en fout, ça peut être direct détail par personne, ils sont déjà
   classés par équipe ; mais avec l'option de zoomer sur une journée » ; « en S47 un gars débloque des heures alors qu'il n'a rien pointé ») — PRODUCTION :
   · chaque personne s'ouvre au toucher : sa semaine jour par jour (heures pointées, chantier, production, heures débloquées, nuit 🌙, production sans pointage ⚠) ;
   · « Semaine | lun. | mar. … » : toute la page sur UNE journée ;
   · ⚡ : une personne qui n'a RIEN pointé n'affiche plus d'heures débloquées (« ⚠ rien pointé »), ni dans le total de l'équipe ;
   · le tableau par équipe (option) reste, replié sous « Tableau par équipe ». */
function vProdEquipes(me){const k=S.peWeek||0,js=semaineDe(k),wk=weekKey(js[0]);ensureWeeks([wk]);const aff=(PLANNING[wk]||{}).aff||{};const sc=objScope(me,js);const dmax=js.filter(d=>d<=todayIso());
  const J1=S.peDay&&js.includes(S.peDay)?S.peDay:null;const jsV=J1?[J1]:js,dmaxV=J1?dmax.filter(d=>d===J1):dmax; /* 04/12 : zoom sur une journée */
  const hOf=(pid)=>jsV.reduce((a,d)=>{const x=ptDe(pid,d);return a+(x?calc(x).total:0);},0);const PHP=photosParPersonne(jsV[0],jsV[jsV.length-1]); /* 09/12 (lot D) : ses photos, un toucher depuis son nom */const prodOf=pid=>{const t={};dmaxV.forEach(d=>addProd(t,prodJour([pid],d)));return t;};const CX=cadX(),CADON=cadOn(CX); /* 16/11 (lot CA) : colonne « ⚡ Débloqué » (heures débloquées par la production, cadences de la base de prix) */
  const blocks=sc.sites.map(c=>{const people=DATA.personnes.filter(p=>p.active&&js.some(d=>planDe(p.id,d).includes(c.id)));if(!people.length)return '';const net=netOf(c.id);
    const teams=[...new Set(people.map(p=>teamOf(aff,p.id,c.id)))].sort((a,b)=>a===''?1:b===''?-1:a.localeCompare(b));
    const ms=js.flatMap(d=>missionsOf(net,d).map(m=>Object.assign({_d:d},m))).concat(missionsSemOf(net,js[0]).map(m=>Object.assign({_d:js[0],_sem:true},m))); /* 09/12 (lot D) : + objectifs de la semaine */
    const teamBlock=t=>{if(sc.teams[c.id]&&t!==sc.teams[c.id])return '';const L=people.filter(p=>teamOf(aff,p.id,c.id)===t).sort((a,b)=>(a.poste==='chef'?0:1)-(b.poste==='chef'?0:1)||nomC(a).localeCompare(nomC(b),'fr'));const tot={};let hmin=0;
      const rows=L.map(p=>{const o=prodOf(p.id);const h=hOf(p.id);hmin+=h;if(p.poste!=='tuyauteur')addProd(tot,o);const days=js.filter(d=>planDe(p.id,d).includes(c.id)).length;const cc=CADON?peCadCell(CX,p,k,J1):null;const cleP='pe|'+p.id+'|'+wk;const ouvert=!!S.open[cleP];
        const nPh=(PHP[p.id]||[]).length;
        return `<tr class="pe-p${ouvert?' pe-ouvert':''}"><td><div class="pe-nomw"><button type="button" class="pe-nom" data-act="jour" data-v="${esc(cleP)}" aria-expanded="${ouvert}">${avatar(p)} <span><b>${esc(nomC(p))}</b><span class="dim" style="font-size:11px;display:block">${esc(poste(p).label)}${p.type==='interim'?' · intérim':''} · ${days} j · <span class="pe-voir">${ouvert?'▲ fermer':'▼ jour par jour'}</span></span></span></button>${nPh?`<button type="button" class="btn sm pe-ph" data-act="pephotos" data-v="${esc(p.id+'|'+k+'|'+(J1||''))}" title="Ses photos (${nPh})" aria-label="Photos de ${esc(nomC(p))} : ${nPh}">📷 ${nPh}</button>`:''}</div></td><td class="num">${h?fDuree(h):'—'}</td><td>${esc(prodTxt(o))||'<span class="dim">—</span>'}</td><td class="num">${h&&o.soudures?(Math.round(o.soudures/(h/60)*10)/10)+' /h':'—'}</td>${cc?cc.td:''}</tr>${ouvert?peDetailHTML(p,js,dmax,CX,k,CADON?5:4,J1):''}${cc?cc.detail:''}`;}).join('');
      const mt=ms.filter(m=>(m.team||'')===t||(!t&&!m.team));const hObj=mt.reduce((a,m)=>a+(+m.h||0),0);const done=mt.filter(m=>m.done).length;const soudObj=mt.reduce((a,m)=>{const pr=objOnPlan(m)&&A.objProgress?A.objProgress(c.id,m):null;return a+(pr?pr.n:0);},0);
      return `<div class="card eq-peteam"><div class="ac-h"><b>${t?'Équipe '+t:(teams.length>1?'Sans équipe':'Tout le chantier')}</b><span>${L.length} personne${L.length>1?'s':''} · ${fDuree(hmin)} · ${esc(prodTxt(tot))||'rien de compté'}</span></div>
        <div style="overflow:auto"><table class="rc af-tab"><tr><th>Personne</th><th>Heures</th><th>Production</th><th>Soud./h</th>${CADON?'<th>⚡ Débloqué</th>':''}</tr>${rows}<tr class="tot"><td>Équipe${t?' '+t:''}</td><td class="num">${fDuree(hmin)}</td><td>${esc(prodTxt(tot))||'—'}</td><td class="num">${hmin&&tot.soudures?(Math.round(tot.soudures/(hmin/60)*10)/10)+' /h':'—'}</td>${CADON?(((J1?peCadEquipeJour(CX,L,k,J1):cadEquipe(CX,L,k))||{}).td||'<td></td>'):''}</tr></table></div>
        ${mt.length?`<div class="eq-s" style="margin-top:6px">🎯 Objectifs de la semaine : ${mt.length} mission${mt.length>1?'s':''} · ${hTxt(hObj)} estimées${soudObj?' · '+soudObj+' soudures visées':''} · ${done} faite${done>1?'s':''}${hmin?' — réalisé : '+fDuree(hmin)+' pointées'+(tot.soudures?', '+tot.soudures+' soudures':''):''}</div>`:'<div class="eq-s" style="margin-top:6px">🎯 Pas d\'objectif posé cette semaine pour cette équipe.</div>'}
        ${tot.dn?`<div class="eq-lab">Soudures par DN</div>${dnChips(tot.dn)}`:''}${tot.mdn?`<div class="eq-lab">Manchons · DN tube / enveloppe</div>${dnChips(tot.mdn)}`:''}</div>`;};
    return `<div class="eq-pesite"><h3 class="vt" style="font-size:16px;margin:10px 0 4px">📍 ${esc(c.nom)} <span class="hint">· ${esc(c.ville||'')} · ${people.length} placé${people.length>1?'s':''}</span></h3>${teams.map(teamBlock).join('')}</div>`;}).filter(Boolean);
  return `<h2 class="vt">Production par équipe <span class="hint">· semaine ${numSemaine(js[0])} · du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])}</span></h2>
    ${weekNav({k,js,act:'peweek',marks:d=>d<=todayIso()?DATA.personnes.filter(p=>p.active&&sc.sites.some(c=>planDe(p.id,d).includes(c.id))).length:0})}
    <div class="eq-filtres pe-jours" role="group" aria-label="Zoomer sur une journée"><button type="button" class="chip${J1?'':' active'}" data-act="pejour" data-v="">Semaine</button>${js.filter((d,i)=>i<5||dmax.includes(d)&&DATA.personnes.some(p=>ptDe(p.id,d))).map(d=>`<button type="button" class="chip${J1===d?' active':''}" data-act="pejour" data-v="${d}"${d>todayIso()?' disabled':''}>${esc(fJour(d).replace(/\s*\d{4}$/,''))}</button>`).join('')}</div>
    <div class="hint pe-leg" style="margin:2px 0 8px">« Soud./h » = soudures faites ÷ heures pointées (ligne Équipe : soudures de l'équipe ÷ heures de toute l'équipe).${CADON?" « ⚡ Débloqué » : touche les heures d'une personne pour le <b>détail du calcul</b>.":''}</div>
    ${J1?`<div class="hint" style="margin:0 0 6px">📅 <b>${esc(fJour(J1))}</b> seulement — « Semaine » pour revenir à toute la semaine.</div>`:''}<div class="hint" style="margin:0 0 6px">Touche une personne : sa semaine jour par jour.</div>
    <div class="eq-wkzone">${blocks.join('')||'<div class="card"><div class="eq-s">Personne de placé cette semaine sur tes chantiers.</div></div>'}
    </div>${(()=>{const t=piProd(me,piX());return t?`<details class="card pe-tab"><summary><b>Tableau par équipe</b> <span class="hint">· chantier → équipe → jour, objectif et réalisé, A4</span></summary>${t}</details>`:'';})() /* 31/10 (lot PI) : le tableau par équipe (option « prod_tableau ») — 04/12 : replié, après le détail par personne */}<div class="hint" style="margin-top:8px">Heures = pointages de la semaine (déclarés, validés, définitifs) ; production = fiches de soudure des chantiers ouverts sur cet appareil (soudures, manchons, fils) par personne, additionnée par équipe (le tuyauteur n'additionne pas : c'est la production de son soudeur) ; objectifs = missions posées pour l'équipe. Le rapport de paie est à part (${rhOn(me)?'RH → ':''}Variables de paie).</div>`;}
/* 04/12 : la semaine d'une personne, jour par jour (Production, au toucher) */
function peDetailHTML(p,js,dmax,CX,k,cols,J1){let M=null;try{M=cadOn(CX)?cadMoi(CX,p.id,k):null;}catch(e){M=null;}const jr=d=>M&&M.p&&M.p.jours?M.p.jours[d]:null;
  const L=js.filter(d=>(!J1||d===J1)&&(d<=todayIso())).map(d=>{const x=ptDe(p.id,d);const c=x?calc(x):null;const o=dmax.includes(d)?prodJour([p.id],d):{};const pr=prodTxt(o);const j=jr(d);
    const fin=x?((x.events||[]).filter(e=>e.t==='end').pop()||null):null;const nuit=!!(fin&&String(fin.at).slice(0,10)>d);
    if(!x&&!pr)return '';
    return `<div class="pe-j${!x&&pr?' pe-j-ko':''}"><b>${esc(fJour(d))}</b>${nuit?' <span class="pe-nuit" title="Travail de nuit : fin le lendemain">🌙 nuit</span>':''} <span class="eq-s">${x?(c&&c.debut?esc(fHeure(c.debut))+' → '+(c.fin?esc(fHeure(c.fin)):'—')+' · ':'')+'<b>'+fDuree(c?c.total:0)+'</b> pointées'+(x.site?' · 📍 '+esc(site(x.site).nom):''):'<span style="color:#9b2c22">⚠ rien de pointé ce jour-là</span>'}${pr?' · '+esc(pr):''}${x&&j&&j.hd>0?' · ⚡ '+fDuree(Math.round(j.hd*4)*15)+' débloquées':''}${!x&&pr?' — <span style="color:#9b2c22">production à son nom sans pointage : pointage oublié (Pointages à valider → Saisir ses heures) ou soudure au mauvais nom</span>':''}</span></div>`;}).filter(Boolean);
  return `<tr class="pe-det"><td colspan="${cols}" style="white-space:normal">${L.join('')||'<div class="eq-s">Rien de pointé ni de produit cette semaine.</div>'}</td></tr>`;}
/* la colonne ⚡ : semaine (cadCell) ou journée ; « ⚠ rien pointé » quand des heures seraient débloquées sans aucune heure pointée */
function peCadCell(CX,p,k,J1){const cc=cadCell(CX,p,k);if(!cc)return null;let M=null;try{M=cadMoi(CX,p.id,k);}catch(e){M=null;}
  if(M&&!M.manque.length&&M.hd>0&&!(M.hp>0)&&!J1)return Object.assign({},cc,{td:`<td class="num"><button class="btn sm ghost cad-det pe-rien" data-act="jour" data-v="cadp|${esc(p.id)}" title="Production à son nom, mais aucune heure pointée cette semaine : rien n'est débloqué"><span class="cad-dn">⚠ rien pointé</span></button></td>`});
  if(!J1)return cc;const j=M&&M.p&&M.p.jours?M.p.jours[J1]:null;const x=ptDe(p.id,J1);
  return Object.assign({},cc,{detail:'',td:`<td class="num">${j&&j.hd>0?(x?fDuree(Math.round(j.hd*4)*15):'<span class="cad-dn" title="Production à son nom sans heure pointée ce jour-là">⚠ rien pointé</span>'):'<span class="dim">—</span>'}</td>`});}
function peCadEquipeJour(CX,L,k,J1){let hd=0,n=0;(L||[]).forEach(p=>{let M=null;try{M=cadMoi(CX,p.id,k);}catch(e){M=null;}const j=M&&M.p&&M.p.jours?M.p.jours[J1]:null;if(j&&j.hd>0&&ptDe(p.id,J1)){hd+=j.hd;n++;}});return n?{hd,td:`<td class="num"><b>${fDuree(Math.round(hd*4)*15)}</b></td>`}:{td:'<td></td>'};}
function vProdEquipe(me,idsOpt){
  const ids=idsOpt||prodIds(me)||[],jours=semainesAff().flatMap(x=>x.js).filter(d=>d<=DATA.today).sort(),tot={};
  const par={};ids.forEach(id=>{par[id]={};jours.forEach(d=>addProd(par[id],prodJour([id],d)));addProd(tot,pers(id).poste==='tuyauteur'?{}:par[id])});
  const siteOf=id=>planDe(id,DATA.today)[0]||null;const sites=[...new Set(ids.map(siteOf))];
  const cles=Object.keys(PROD).filter(x=>tot[x]);
  const ligne=o=>Object.keys(PROD).filter(x=>o[x]).map(x=>nb(o[x])+' '+PROD[x][o[x]>1?1:0]).join(' · ');
  return `<h2 class="vt">Productions de ton équipe</h2>${chipsPeriode()}
    <div class="card"><h3>Total <span class="hint">· ${periodeTxt()} · ${ids.length} opérateur${ids.length>1?'s':''}${sites.length>1?' · '+sites.length+' chantiers':''}</span></h3>
      ${cles.length?`<div class="eq-tiles">${cles.map(x=>`<div class="eq-tile"><b>${nb(tot[x])}</b><span class="eq-s">${PROD[x][tot[x]>1?1:0]}</span></div>`).join('')}</div>
      ${tot.dn?`<div class="eq-lab">Soudures par DN</div>${dnChips(tot.dn)}`:''}${tot.mdn?`<div class="eq-lab">Manchons · DN tube / enveloppe</div>${dnChips(tot.mdn)}`:''}`:'<div class="eq-s">Rien de compté sur la période.</div>'}</div>
    <div class="eq-sems">${sites.map(i=>{const g=ids.filter(id=>siteOf(id)===i).map(pers);
      return `<div class="card"><h3>📍 ${esc(site(i).nom)} <span class="hint">· ${g.length} opérateur${g.length>1?'s':''}</span></h3><div class="eq-list">${g.map(p=>{
        const o=par[p.id],cle='prod|'+p.id,open=S.open[cle];
        return `<div class="eq-vrow"><button class="eq-row" data-act="jour" data-v="${cle}" aria-expanded="${!!open}">${avatar(p)}<span class="eq-grow"><span class="eq-t">${esc(nomC(p))}${tagType(p)} <span class="eq-s">· ${esc(poste(p).label)}</span></span>
          <span class="eq-prodl">${esc(ligne(o))||'<span class="hint">Rien de compté</span>'}${p.poste==='tuyauteur'&&o.pouces?' <span class="hint">de son soudeur</span>':''}</span>${dnChips(o.dn)}${dnChips(o.mdn)}</span><span class="hint">${open?'▲':'▼'}</span></button>
          ${open?`<div class="eq-detail" style="flex-basis:100%">${jours.slice().reverse().map(d=>`<div><b>${fJour(d)}</b> · ${esc(prodTxt(prodJour([p.id],d)))||'rien de compté'}</div>`).join('')}</div>`:''}</div>`}).join('')}</div></div>`}).join('')}</div>
    <div class="hint">Touche une personne pour le détail jour par jour.</div>`;
}
/* ── 13/10 : heures et compteurs d'une personne ; 13/10 (f) : contrat, compteur d'heures (majoré, plafond, repos / posé), heures à reporter (prime, replacées), cas forcé.
   Visible : gérant, direction, RH, administrateur (rh.voir) ; modifiable : RH, administrateur (rh.edit). La personne voit son solde dans Moi → Heures (lecture). ── */
const CPT_MVT={repos:'🏖 repos pris',pose:'🏢 posé par l\'entreprise',replace:'↪ replacé',prime:'💶 payé en prime'};
const cptGauge=(v,pl)=>{if(pl===null||pl===undefined||!(pl>0))return '';const pc=Math.max(0,Math.min(100,Math.round((+v||0)/pl*100)));return `<span class="cpt-gauge${pc>=100?' full':pc>=80?' warn':''}" title="${pc} % du plafond"><i style="width:${pc}%"></i></span>`;};
function cCompteurs(p,me,edit){const c=cptRow(p.id);const T=cptTL(p);const K=T.cpt,R=T.rep;const f=gdForce(p.id);const on=!!c.on.recup;
  const act=(a,v,t,tt)=>edit?`<button class="btn sm" data-act="${a}" data-v="${esc(v)}"${tt?` title="${esc(tt)}"`:''}>${t}</button>`:'';
  const mvRow=m=>`<div class="cpt-mv${m.futur?' futur':''}"><span>${fDate(m.at)} · ${CPT_MVT[m.type]||esc(m.type)} · <b>${fh(m.h)} h</b>${m.type==='replace'?' sur la semaine du '+fDate(cptMonday(m.at)).slice(0,5):''}${m.futur?' <span class="eq-tag">prévu</span>':''}${m.note?' · '+esc(m.note):''}${m.by?' <span class="dim">· '+esc(m.by)+'</span>':''}</span>${edit&&m.id?`<button class="eq-x" data-act="cptmvtx" data-v="${esc(p.id)}|${esc(m.id)}" title="Retirer ce mouvement" aria-label="Retirer ce mouvement">✕</button>`:''}</div>`;
  const cDet=on?[K.depart?departTxt(K.depart):'pas de solde de départ : reconstitué depuis le '+fDate(K.from),K.entrees?'+ '+fh(K.entrees)+' h entrées (majorées)':'',K.pris?'− '+fh(K.pris)+' h de repos pris':'',K.poses?'− '+fh(K.poses)+' h posées par l\'entreprise':'',(K.pay125||K.pay150)?'compteur plein : '+fh(K.pay125+K.pay150)+' h sup payées':''].filter(Boolean).join(' · '):'pas de compteur : ses heures sup sont payées chaque mois';
  const blkC=`<div class="cpt-blk cpt-row${on?'':' off'}" data-cpt="recup"><div class="cpt-head">${edit?`<label class="eq-chk" title="Cette personne a un compteur d'heures"><input type="checkbox" data-act="cpton" data-v="${esc(p.id)}|recup" ${on?'checked':''}></label>`:''}<span class="eq-grow"><span class="eq-t">Compteur d'heures ${on?`<b>${fh(K.solde)} h</b>${K.plafond!==null?` <span class="dim">/ ${fh(K.plafond)} h</span>`:' <span class="dim">· sans plafond</span>'}`:'<span class="dim">non suivi</span>'}</span>${on?cptGauge(K.solde,K.plafond):''}<span class="eq-s">${esc(cDet)}</span></span></div>
    ${edit&&on?`<div class="eq-acts cpt-acts">${act('cptsolde',p.id+'|recup','✏️ solde de départ')}${act('cptplafond',p.id,'✏️ plafond')}${act('cptmvt',p.id+'|repos','🏖 repos pris','La personne pose des heures de son compteur, comme des congés (35 h = une semaine chez lui)')}${act('cptmvt',p.id+'|pose','🏢 posé par l\'entreprise','Pas de travail : l\'entreprise pose des heures de son compteur')}</div>`:''}
    ${on&&K.mvts.length?`<div class="cpt-mvs">${K.mvts.slice().reverse().slice(0,6).map(mvRow).join('')}</div>`:''}</div>`;
  const rDet=[R.depart?departTxt(R.depart):'reconstitué depuis le '+fDate(R.from),R.ex?'+ '+fh(R.entrees)+' h ('+fh(R.ex)+' h au-delà de '+HEBDO_MAX+' h × 1,5)':'',R.primes?'− '+fh(R.primes)+' h payées en prime':'',R.replaces?'− '+fh(R.replaces)+' h replacées':''].filter(Boolean).join(' · ');
  const rMv=R.futurs.map(m=>Object.assign({},m,{futur:true})).concat(R.mvts.slice().reverse()).slice(0,6);
  const blkR=`<div class="cpt-blk cpt-row" data-cpt="report"><div class="cpt-head"><span class="eq-grow"><span class="eq-t">Heures à reporter <b>${fh(R.solde)} h</b></span><span class="eq-s">${esc(rDet)}</span></span></div>
    ${edit?`<div class="eq-acts cpt-acts">${act('cptsolde',p.id+'|report','✏️ solde de départ')}${R.solde>0?act('cptprime',p.id,'💶 payer en prime')+act('cptmvt',p.id+'|replace','↪ replacer sur une semaine','Sur une semaine plus légère : ces heures s\'ajoutent à ses heures de la semaine (navette)'):''}</div>`:''}
    ${rMv.length?`<div class="cpt-mvs">${rMv.map(mvRow).join('')}</div>`:''}</div>`;
  const W=K.weeks.slice(-8).reverse();
  const wk=W.length?`<details class="cpt-wk"><summary>Semaine par semaine <span class="dim">· ${W.length} dernière${W.length>1?'s':''}</span></summary><div style="overflow:auto"><table class="rc af-tab"><tr><th>Semaine</th><th>Heures</th><th>125 %</th><th>150 %</th><th>→ compteur</th><th>payées</th><th>&gt; ${HEBDO_MAX} h</th></tr>${W.map(w=>{const r=R.weeks.find(x=>x.mon===w.mon);
    return `<tr><td>S${numSemaine(w.mon)} <span class="dim">${fDate(w.mon).slice(0,5)}</span></td><td class="num">${fh(w.T)}${w.repl?` <span class="dim">(dont ${fh(w.repl)} replacées)</span>`:''}</td><td class="num">${w.hs125?fh(w.hs125):'—'}</td><td class="num">${w.hs150?fh(w.hs150):'—'}</td><td class="num">${w.entree?'+'+fh(w.entree):'—'}</td><td class="num">${w.pay125||w.pay150?fh(w.pay125+w.pay150):'—'}</td><td class="num">${r&&r.ex?fh(r.ex)+' → +'+fh(r.entree):'—'}</td></tr>`;}).join('')}</table></div></details>`:'';
  /* 13/10 soir : CET retiré (Ethan : « on s'en fout ») ; « Autres compteurs » n'apparaît que s'il y a un compteur ajouté */
  const autres=cptList(c).filter(x=>x.k!=='recup'&&x.k!=='report'&&(edit||c.on[x.k]));
  const rowO=x=>{const o=!!c.on[x.k];const s2=o?cptSolde(p,x.k):null;return `<div class="eq-row cpt-row${o?'':' off'}" data-cpt="${esc(x.k)}">${edit?`<label class="eq-chk" title="Compteur suivi pour cette personne"><input type="checkbox" data-act="cpton" data-v="${esc(p.id)}|${esc(x.k)}" ${o?'checked':''}></label>`:''}<span class="eq-grow"><span class="eq-t">${esc(x.label)} ${o?`<b>${s2&&s2.h!==null&&s2.h!==undefined?fh(s2.h)+' h':'—'}</b>`:'<span class="dim">non suivi</span>'}</span><span class="eq-s">${esc(s2&&s2.at?'au '+fDate(s2.at):(o?'solde à saisir':x.desc))}</span></span>${edit&&o?`<span class="eq-acts" style="margin:0">${act('cptsolde',p.id+'|'+x.k,'✏️ solde')}</span>`:''}</div>`;};
  return `<div class="card cpt-card"><h3>⏱ Contrat, compteur et déplacements <span class="hint">· visible : gérant, direction, RH${edit?'':' · lecture seule'}</span></h3>
    <div class="eq-kv" style="border-top:0"><span>Contrat</span><span>${nb(c.contrat)} h / semaine ${act('cptcontrat',p.id,'✏️','Heures du contrat par semaine')}</span></div>
    <div class="eq-kv"><span>Cas de déplacement</span><span>${f?`<b>forcé : cas ${f.cas}</b> · ${esc(GD_CAS[f.cas-1].label)}${f.note?' · '+esc(f.note):''}`:'selon la distance domicile → chantier'} ${act('cptcas',p.id,'✏️','Forcer un cas, quelle que soit la distance')}</span></div>
    <div class="eq-list" style="margin-top:6px">${blkC}${blkR}</div>${wk}
    ${autres.length?`<div class="eq-lab" style="margin-top:8px">Autres compteurs</div><div class="eq-list">${autres.map(rowO).join('')}</div>`:''}${edit?`<div class="eq-acts" style="margin-top:6px">${act('cptnew',p.id,'＋ Autre compteur')}</div>`:''}
    <div class="hint" style="margin-top:6px">Heures sup par rang : de la 36e à la 43e heure (contrat de 39 h : de la 40e) → 125 %, rangées 1 h 15 au compteur ; de la 44e à la ${HEBDO_MAX}e → 150 %, 1 h 30 ; compteur plein → payées sur la navette. Au-delà de ${HEBDO_MAX} h : heures à reporter (× 1,5). Une semaine (lundi → samedi) compte quand elle est finie.${edit?' Import des soldes de tout le monde : '+(rhOn(me)?'RH → ⏱ Compteurs d\'heures':'Pilotage → Heures & paie → Compteurs d\'heures')+'.':''}</div></div>`;} /* 19/11 nuit : l'écran des compteurs est dans le module RH */
/* ── Fiche d'une autre personne : ce qu'on voit dépend des droits ── */
function blocsFiche(p,me){
  const moi=p.id===me.id,dEdit=can(me,'dossier.edit'),qse=can(me,'qse.manage'),val=can(me,'pointage.validate')&&equipeIds(me).has(p.id);
  const c=siteJour(p),chef=chefDe(p),u=p.urgence,B=[];
  B.push(cIdent(p,!moi)+`<div class="card"><h3>Coordonnées</h3><div>
    <div class="eq-kv" style="border-top:0"><span>Téléphone</span><span>${esc(p.tel)}</span></div>
    <div class="eq-kv"><span>E-mail</span><span>${esc(p.email)}</span></div>
    <div class="eq-kv"><span>Chantier du jour</span><span>${c?esc(c.nom):'—'}</span></div>
    <div class="eq-kv"><span>Chef de chantier</span><span>${chef?esc(nomC(chef)):'—'}</span></div>
    ${(dEdit||val||moi||can(me,'planning.edit'))?`<div class="eq-kv"><span>Domicile</span><span>${adresseTxt(p)?esc(adresseTxt(p)):etat('warn','À renseigner')}${dEdit&&!moi?` <button class="btn sm" data-act="adr" data-v="${esc(p.id)}" title="Modifier l'adresse (RH)">✏️</button>`:''}</span></div>`:''}
    ${S.adrEdit===p.id?(()=>{const a=(p.adresse&&typeof p.adresse==='object')?p.adresse:{};return `<div class="eq-form" style="margin-top:8px"><div><label class="f">Voie</label><input class="f" id="adr-voie" value="${esc(a.voie||'')}" placeholder="12 rue de la Mer"></div><div class="eq-2sel"><div><label class="f">Code postal</label><input class="f" id="adr-cp" value="${esc(a.cp||'')}" inputmode="numeric"></div><div><label class="f">Ville</label><input class="f" id="adr-ville" value="${esc(a.ville||'')}" placeholder="pour les grands déplacements"></div></div><div class="eq-acts"><button class="btn primary" data-act="adrok" data-v="${esc(p.id)}">Enregistrer</button><button class="btn" data-act="adr" data-v="">Annuler</button></div></div>`;})():''}</div></div>`);
  if(rhVoir(me))B.push(cCompteurs(p,me,rhEdit(me)&&!moi)); /* 13/10 (f) : contrat, compteurs, cas forcé — gérant, direction, RH (Ethan : « visibles que par… ») ; la personne : Moi → Heures */
  if(dEdit||val||moi)B.push(`<div class="card"><h3>Contrat et urgence</h3><div>
    ${dEdit||moi?`<div class="eq-kv" style="border-top:0"><span>Date d'entrée</span><span>${fDate(p.entree)}</span></div><div class="eq-kv"><span>Contrat</span><span>${esc(contratTxt(p))}</span></div>`:''}
    <div class="eq-kv"${dEdit||moi?'':' style="border-top:0"'}><span>Contact d'urgence</span><span>${u?esc(u.nom)+' ('+esc(u.lien)+') · '+esc(u.tel):etat('warn','À renseigner')}</span></div></div>
    ${dEdit&&!moi?`<button class="btn eq-full" data-act="sim" data-v="Modification de la fiche par les RH">✏️ Modifier la fiche</button>`:''}</div>`);
  if(qse||moi)B.push(`<div class="card"><h3>Habilitations</h3><div class="eq-list">${habsDe(p).map(htmlHab).join('')}</div>
    ${qse?`<div class="eq-acts" style="margin:8px 0 0"><button class="btn" data-act="sim" data-v="Modifier une échéance : date + pièce jointe">✏️ Modifier une échéance</button><button class="btn" data-act="sim" data-v="Ajouter une pièce : photo ou PDF">📎 Ajouter une pièce</button></div>`:''}</div>`);
  if(featOn('magasin')){const h=magPersCard(p.id);if(h)B.push(h);} /* 19/10 (lot MG) : ses commandes au dépôt */
  if(featOn('parc')){const h=vehPersCard(p.id);if(h)B.push(h);} /* 20/10 (lot VM) : ses véhicules (actuel, précédents) et ses déclarations */
  if(val)B.push(cSemaine(p,'Heures de la semaine'));
  if(dEdit)B.push(`<div class="card"><h3>Documents</h3><div class="eq-list">${((DATA.documents||{})[p.id]||[]).map(d=>`<div class="eq-row"><span class="eq-grow"><span class="eq-t">${d.type==='pdf'?'📎':'📷'} ${esc(d.nom)}</span><span class="eq-s">Déposé le ${fDate(d.date)}</span></span></div>`).join('')||'<div class="eq-s">Aucun document.</div>'}</div>
    <button class="btn eq-full" data-act="sim" data-v="Dépôt d'un document : contrat, qualification, carte BTP…">📎 Déposer un document</button></div>`);
  return B;
}
function pageFiche(p,me){
  const B=blocsFiche(p,me);
  return `<button class="btn" style="margin-bottom:10px" data-act="close">← Retour</button>
    <div class="eq-cols"><div>${B.slice(0,2).join('')}</div><div>${B.slice(2,3).join('')}</div><div>${B.slice(3).join('')}</div></div>`;
}

/* ── Écran « Mon avatar » : mêmes options que avatar-scr-editeur.html, habillage TRACÉ ── */
let AVA=[];                                             // patchs des options affichées (un clic = un patch appliqué au profil)
const avA=patch=>AVA.push(patch)-1;
const avCrop=(cfg,w,h,t,l,tp,r)=>`<span class="eq-crop" style="width:${w}px;height:${h}px;border-radius:${r}"><span style="left:${l}px;top:${tp}px">${avatarSVG(cfg,t)}</span></span>`;
const avGrp=(titre,html)=>html?`<div><div class="eq-lab">${esc(titre)}</div><div class="eq-opts">${html}</div></div>`:'';
const avChips=l=>l.map(o=>`<button class="chip${o.sel?' active':''}" data-act="av" data-v="${avA(o.patch)}" aria-pressed="${!!o.sel}"${o.bloque?' disabled':''}>${esc(o.label)}</button>`).join('');
const avSw=l=>l.map(o=>`<button class="eq-sw" data-act="av" data-v="${avA(o.patch)}" aria-label="${esc(o.label)}" title="${esc(o.label)}" aria-pressed="${!!o.sel}"><i style="background:${o.hex}"></i></button>`).join('');
const CADRAGES={tete:[64,64,130,-33,-9,'50%'],barbe:[64,64,130,-33,-14,'50%'],buste:[72,80,120,-24,-48,'10px'],jambes:[60,84,100,-20,-88,'10px'],
  pieds:[72,44,150,-39,-206,'10px'],hanches:[84,100,100,-8,-24,'10px'],coiffure:[58,58,118,-30,-8,'50%'],casque:[64,64,130,-33,-4,'50%']};
const avTh=(l,cad,w)=>{const c=CADRAGES[cad];return l.map(o=>`<button class="eq-th${w?' eq-'+w:''}" data-act="av" data-v="${avA(o.patch)}" aria-pressed="${!!o.sel}">${avCrop(o.cfg,c[0],c[1],c[2],c[3],c[4],c[5])}<span>${esc(o.label)}</span></button>`).join('')};
const avPal=l=>l.map(o=>`<button class="eq-pal" data-act="av" data-v="${avA(o.patch)}" aria-pressed="${!!o.sel}"${o.bloque?' disabled':''}><i style="background:${o.hex}"></i><span>${esc(o.label)}<small>${esc(o.info)}</small></span></button>`).join('');
function avDonnees(me){const pr=avProfil(me),d={};Object.keys(AV.profilInitial()).forEach(k=>{if(k!=='vue')d[k]=pr[k]});return d}

function avPrev(me){ // aperçu, toujours visible pendant qu'on modifie (collé en haut sur téléphone, colonne fixe en large)
  const m=avMe(me),g=m.groupes;
  return `<div class="card eq-av-prev"><div class="eq-only-tel">${figure(m,88)}</div><div class="eq-only-large">${figure(m,200)}</div>
    <div class="eq-av-meta"><span class="eq-pill">${esc(m.poste.label)}</span><div class="eq-s">${esc(m.vueTexte)}</div>
      <div class="eq-opts">${avChips(g.vues)}</div>
      <div class="eq-only-large">${avRendu(m)}</div></div></div>`;
}
function avRendu(m){return `<div class="eq-meds"><span class="eq-av">${avatarMedaillon(m.cfg,96,m.fond,m.cadre)}</span><span class="eq-av">${avatarMedaillon(m.cfg,48,m.fond)}</span><span class="eq-av">${avatarMedaillon(m.cfg,32,m.fond)}</span></div>
  <div class="eq-s">Photo de profil, listes d'équipe et planning. Le cadre prend la couleur du palier atteint.</div>`}
function avSide(me){ // Poste · Visage · Tenue · Récompenses
  const m=avMe(me),g=m.groupes;
  let tenue='';
  if(m.verrou)tenue+=`<div class="eq-box"><b>Tenue de chantier et casque imposés, adaptés à la météo du jour</b><span class="eq-s">${esc(m.epi)}</span></div>`;
  if(!m.tenueVisible&&g.accessoires&&g.accessoires.length)tenue+=avGrp('En main',avTh(g.accessoires,'hanches','xl')); /* 09/11 (Ethan) : en tenue de travail aussi, on choisit ce qu'on tient — l'outil du métier par défaut */
  if(m.tenueVisible)tenue+=avGrp('Haut',avTh(g.hauts,'buste','l'))+avGrp('Teinte du haut',avSw(g.hautTeintes))+avGrp('Bas',avTh(g.bas,'jambes','l'))+avGrp('Teinte du bas',avSw(g.basTeintes))
    +avGrp('Chaussures',avTh(g.chaussures,'pieds','l'))+avGrp('Teinte des chaussures',avSw(g.chaussuresTeintes))+avGrp('Accessoire',avTh(g.accessoires,'hanches','xl'));
  tenue+=avGrp('Casque',avTh(g.casques,'casque','l'))+avGrp('Sur la tête',avTh(g.coiffes,'tete','l'));
  tenue+=avGrp('Bandana · accessoire en option',avChips(g.bandanaBascule));
  if(m.aBandana)tenue+=`<div><div class="eq-s" style="margin:8px 0">${esc(m.bandanaTexte)}</div><div class="eq-opts">${g.bandanas.map(o=>`<button class="eq-tri" data-act="av" data-v="${avA(o.patch)}" aria-label="${esc(o.label)}" title="${esc(o.label)}" aria-pressed="${!!o.sel}"><span><i style="background:${o.c1}"></i><i style="background:${o.c2}"></i><i style="background:${o.c3}"></i></span></button>`).join('')}</div>
    <label class="f">Aux couleurs d'un pays</label><select class="f" data-chg="avpays"><option value="">Choisir un pays</option>${g.bandanaPays.map(o=>`<option value="${o.id}"${o.sel?' selected':''}>${esc(o.label)}</option>`).join('')}</select></div>`;
  const medaille=`<div><div class="eq-lab">Médaille d'ancienneté · au choix</div><div class="eq-s" style="margin-bottom:8px">${esc(m.medailleTexte)} Elle se porte en tenue de travail uniquement, jamais hors travail.</div><div class="eq-opts">${avChips(g.medailleBascule)}</div>
    <div class="eq-opts" style="margin-top:8px">${g.medailleNiveaux.map(o=>`<div class="eq-niv" aria-current="${!!o.sel}">${avCrop(o.cfg,76,76,300,-81,-164,'10px')}<span>${esc(o.label)}</span><small>${esc(o.info)}</small></div>`).join('')}</div></div>`;
  const gants=m.aGants?`<div><div class="eq-lab">${esc(m.gantsTitre)}</div><div class="eq-s" style="margin-bottom:8px">${esc(m.qualiteTexte)}</div><div class="eq-opts">${avPal(g.paliersGants)}</div></div>`:'';
  return `<div class="card"><h3>Poste</h3><div class="eq-big">${esc(m.poste.label)}</div><div class="hint">🔑 Attribué par l'administrateur, il fixe la tenue de travail.</div></div>
    <div class="card"><h3>Visage</h3><div class="eq-two">${avGrp('Silhouette',avChips(g.genres))}${avGrp('Teint',avSw(g.peaux))}${avGrp('Couleur cheveux et barbe',avSw(g.couleurs))}</div>
      ${avGrp('Coiffure',avTh(g.coiffures,'coiffure','s'))}${avGrp('Barbe',avTh(g.barbes,'barbe','l'))}${avGrp('Lunettes',avTh(g.lunettes,'tete','l'))}${avGrp('En bouche',avTh(g.bouches,'barbe','l'))}</div>
    <div class="card"><h3>Tenue <span class="hint">· ${m.perso?'hors travail':'au travail'}</span></h3><div class="eq-opts">${avChips(g.vues)}</div>${tenue}</div>
    <div class="card"><h3>Récompenses</h3>${m.aRecompenses?`<div class="eq-box"><b>${esc(m.progression)}</b><span class="eq-s">${esc(m.prochain)}</span><span class="eq-s">${esc(m.etoilesTexte)}</span></div>`
      +avGrp(m.palierTitre,avPal(g.paliers))+gants
      +(m.aRadio?`<div><div class="eq-lab">Masque de soudage · qualité, radios conformes</div><div class="eq-s" style="margin-bottom:8px">${esc(m.radioTexte)}</div><div class="eq-opts">${avPal(g.paliersRadio)}</div></div>`:'')
      +(m.aCadence?`<div><div class="eq-lab">${esc(m.cadenceTitre)}</div><div class="eq-s" style="margin-bottom:8px">${esc(cadTexteKit(m.cadenceTexte))}</div><div class="eq-opts">${avPal(g.paliersCadence)}</div></div>`:'')
      :`<div class="eq-s">Pas de récompenses de production sur ce poste.</div>`}
      ${medaille}${avGrp('Fond du médaillon',avSw(g.fonds))}</div>
    <div class="card eq-only-tel"><h3>Rendu dans l'appli</h3>${avRendu(m)}</div>`;
}
function vAvatar(me){
  AVA=[];
  return `<h2 class="vt">Mon avatar <span class="hint">· Mon compte · Profil</span></h2>
    <div class="eq-acts"><button class="btn" data-act="avhasard">🎲 Au hasard</button><button class="btn" data-act="avreinit">Réinitialiser</button></div>
    <div class="hint" style="margin-bottom:8px">Dans l'appli, la tenue affichée suit ${can(me,'pointage.self')?'ton pointage : tenue de travail pendant les heures pointées':'les horaires : tenue de travail en journée'}, tenue perso sinon.</div>
    <div class="eq-av-wrap"><div class="eq-av-col" id="eq-av-prev">${avPrev(me)}</div><div><div id="eq-av-side">${avSide(me)}</div><div class="hint" style="margin:6px 0 14px">Enregistré au fur et à mesure sur ton compte.</div></div></div>`;
}
function avApply(me,patch){AVM={};const pr=DATA.avatars[me.id]||(DATA.avatars[me.id]={});const sv={};
  for(const k in patch){if(k==='vue')S.avVue=patch[k];else{pr[k]=patch[k];sv[k]=patch[k]}}
  if(Object.keys(sv).length)savePeoplePart(me.id,'avatar',Object.assign({},pr)); /* enregistré sur le compte (fusion côté serveur) */}

/* ── Vues ── */

/* ── Vues : accueil, heures, habilitations ── */
function vMoi(me){
  const t=accueilType(me);let a=[],b=[],c=[];
  const dem=demOK(me)?piDemain(me,piX()):'',mp=can(me,'pointage.self')?piMesPointages(me,piX(),3):''; /* 31/10 (lot PI) : « Demain : chantier X » ; derniers pointages et leur état (déclaré → chef → conducteur), fin oubliée à indiquer */
  if(t==='terrain'){a=[cPointer(me,true),dem,mp,cTaches(me),cChantiersSemaine(me,0,true),cProdSemaine(me)];b=[cDeplacement(me),(featOn('parc')?monVehiculeHTML(me._acc):''),(featOn('frais')?cMesDebours(me):''),cEchPerso(me),cRecompenses(me)];c=[cFiche(me,me)]}
  /* 12/10 (Ethan) : Moi = MES affaires. Ce qui concerne l'équipe (équipe du jour, binômes, pointages à valider, demandes, production des équipes, échéances de l'équipe, mes chantiers) vit dans Équipes ;
     les chiffres et alertes de l'entreprise dans Entreprise — pas de doublon. */
  if(t==='chef'){a=[cPointer(me,true),dem,mp,cTaches(me),cChantiersSemaine(me,0,true)];b=[cDeplacement(me),(featOn('parc')?monVehiculeHTML(me._acc):''),(featOn('frais')?cMesDebours(me):''),cEchPerso(me)];c=[cRecompenses(me),cFiche(me,me)]}
  if(t==='rh'){a=[cEchRH(me)];b=[cArrivants(me),cFins(me),cChantiersSemaine(me,0,true)];c=[cPointer(me,true),cEchPerso(me),cRecompenses(me),cFiche(me,me)]}
  if(t==='direction'){a=[cTaches(me),cChantiersSemaine(me,0,true)];b=[cDeplacement(me),(featOn('parc')?monVehiculeHTML(me._acc):''),(featOn('frais')?cMesDebours(me):''),cEchPerso(me)];c=[cPointer(me,true),cRecompenses(me),cFiche(me,me)]}
  return `<h2 class="vt">Bonjour ${esc(me.prenom)} <span class="hint">· ${fJour(DATA.today)}/${DATA.today.slice(0,4)}</span></h2>
    <div class="eq-cols"><div>${cAujourdhui(me)}${a.join('')}${rgpdLu(me)?'':rgpdCarte(me)}</div><div>${b.join('')}</div><div>${c.join('')}</div></div>`; /* 26/11 (RGPD) : la carte « Tes données » tant qu'elle n'a pas été lue sur ce téléphone */
}
function vHeures(me){
  const Bv=can(me,'pointage.validate')?cValidation(me):'';
  const moi=can(me,'pointage.self'); // pointer ses propres heures : opérateurs et certains chefs de chantier
  return `<h2 class="vt">${moi?'Heures':'Pointages de l\'équipe'}</h2>${Bv?`<div class="eq-cols eq-1"><div>${Bv}</div></div>`:''}${moi?cPointer(me,false)+piMesPointages(me,piX()) /* 31/10 (lot PI) */+chipsPeriode()+cHeuresPeriode(me)+cMaNavette(me):''}`;
}
function vHabs(me,perso,equipe){
  const qse=equipe&&can(me,'qse.manage');
  const A=perso?cMesHabs(me,'Formations et habilitations'):''; /* 14/10 nuit : le titre de la vue dit déjà « Mon passeport prévention » */
  const Bq=qse?cTableHabs(me):'';
  /* RH : les échéances de l'équipe passent en premier (sur téléphone, c'est ce qui est en haut) */
  if(A&&Bq)return `<h2 class="vt">Habilitations</h2>${RH.includes(me.poste)?`<div class="eq-cols eq-2"><div>${Bq}</div><div>${A}</div></div>`:`<div class="eq-cols eq-2b"><div>${A}</div><div>${Bq}</div></div>`}`;
  return `<h2 class="vt">${perso?'Mon passeport prévention':'Échéances'}</h2><div class="eq-cols eq-1"><div>${Bq||A}</div></div>`;
}

/* ── PLANNING ÉQUIPE (planning.edit) : la semaine, les chantiers du secteur, les gars à placer — toucher une personne puis un chantier (ou glisser-déposer) ── */
const secteurDe=p=>(PEOPLE[p.id]&&PEOPLE[p.id].secteur)||p.secteur||'';
function mySecteur(me){const s=secteurDe(me);if(s)return s;const c=DATA.chantiers.find(c=>c.conducteur===me.id&&c.secteur);return c?c.secteur:'';}
const plGens=()=>DATA.personnes.filter(p=>p.active&&(poste(p).fam==='terrain'||p.poste==='chef'||(S.plEnc&&(p.poste==='conducteur'||poste(p).fam==='encadrement'))));
function plSitesDe(aff,p,js){const o=aff[p.id]||{};const sites={};js.forEach(d=>(o[d]||[]).forEach(id=>{(sites[id]=sites[id]||[]).push(d);}));return sites;}
/* 11/10 (Ethan) : cocher un jour sur un chantier n'enlève JAMAIS l'autre chantier de ce jour-là (ça peut être voulu : chef en autonomie, gars qui jongle) — on garde les deux et on le signale ⚠. Pour qu'il quitte l'autre chantier : décocher le jour sur l'autre carte. */
function plDayToggle(v){const [key,site,d]=v.split('|');const wk=weekKey(d);const o=Object.assign({},((PLANNING[wk]||{}).aff||{})[key]||{});const cur=o[d]||[];const add=!cur.includes(site);o[d]=add?cur.concat([site]):cur.filter(x=>x!==site);if(!o[d].length)delete o[d];const tt=(S.plTeamOf||{})[site];if(add&&tt&&!o['eq:'+site])o['eq:'+site]=tt;savePlanning(wk,{[key]:Object.keys(o).length?o:null});render();
  if(add&&o[d].length>1)msg('⚠ '+fJour(d).slice(0,4)+' : '+pers(key).prenom+' est sur '+o[d].map(x=>site_(x).ville||site_(x).nom).join(' ET ')+' le même jour — si ce n\'est pas voulu, décoche ce jour sur l\'autre chantier');}
const plDblDays=(aff,key,site,js)=>js.filter(d=>((aff[key]||{})[d]||[]).includes(site)&&((aff[key]||{})[d]||[]).length>1); /* jours où la personne est sur ce chantier ET un autre */
/* 10/10 (Ethan) : deux équipes sur le même chantier — étiquette d'équipe par personne et par chantier, rangée dans l'objet planning de la personne sous la clé « eq:<chantier> »
   (le serveur fusionne par personne : rien à changer côté SQL ; planDe ne lit que les dates). Chef sur deux chantiers le même jour = « en autonomie » ; encadrement placé = « conduite de travaux ». */
const TEAMS=['A','B','C','D','E','F','G','H','I','J']; /* jusqu'à 10 équipes par chantier (Ethan : « jusqu'à 7, prévoit 10, discret ») */
const teamChoices=used=>{const u=TEAMS.filter(t=>used.includes(t));const next=TEAMS.find(t=>!used.includes(t));return next?u.concat([next]):u;}; /* on ne montre que les équipes déjà en place + la suivante : discret */
const teamOf=(aff,key,site)=>((aff[key]||{})['eq:'+site])||'';
const plTeamsUsed=(aff,site,js)=>[...new Set(Object.keys(aff).filter(k=>js.some(d=>((aff[k]||{})[d]||[]).includes(site))).map(k=>teamOf(aff,k,site)).filter(Boolean))].sort();
const plMulti=(aff,p,site,js)=>{const o=aff[p.id]||{};const others=new Set();js.forEach(d=>{if((o[d]||[]).includes(site))(o[d]||[]).forEach(x=>{if(x!==site)others.add(x);});});return [...others];};
const plEnc=p=>p.poste==='conducteur'||poste(p).fam==='encadrement'&&p.poste!=='chef';
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const plPosteOk=p=>!S.plPoste||(S.plPoste==='interim'?p.type==='interim':S.plPoste==='chef'?p.poste==='chef':S.plPoste==='enc'?plEnc(p):p.poste===S.plPoste);
/* ── 12/10 « RACCOURCI RAPIDE » (Ethan) : créer une personne depuis le planning — « vendredi, nouvel intérimaire : nom, prénom, poste, agence, e-mail en option,
   juste pour le placer dans le planning ; puis ça envoie à un administrateur de créer ou finaliser cet accès ». Conducteur et au-dessus (planning.edit).
   · avec e-mail et créateur administrateur → l'accès (invitation) est créé tout de suite ; · sinon → ligne « prov » du registre (serveur, partagée) : la personne
   se place, apparaît chez le chef, et l'administrateur a une notification « accès à finaliser » (Entreprise → Administration → À finaliser). */
const provAll=()=>regAll('prov').filter(p=>p&&p.status!=='done').map(p=>({id:'prov:'+p.id,provId:p.id,email:String(p.email||'').toLowerCase(),name:((p.prenom||'')+' '+(p.nom||'')).trim(),prenom:p.prenom||'',nom:p.nom||'',poste:p.poste||'soudeur',type:p.type||'salarie',agence:p.agence||'',tel:p.tel||'',secteur:p.secteur||null,active:true,prov:true,sites:null,rights:{},by:p.by||'',at:p.at||''}));
export const espaceProvTodo=()=>provAll(); /* administrateur : accès à finaliser */
const PROV_POSTES=[['soudeur','Soudeur'],['tuyauteur','Tuyauteur'],['manchonneur','Manchonneur'],['activites_specifiques','Activités spécifiques'],['chauffeur_engin','Chauffeur d\'engin'],['autre','Aide / autre'],['chef','Chef de chantier'],['conducteur','Conducteur de travaux']];
function plNewHTML(me){const d=S.plNew||{};const sect=S.plSect===undefined?mySecteur(me):S.plSect;
  return `<div class="card eq-plnew" id="pl-new"><h3>＋ Nouvelle personne <span class="hint">· juste pour la placer</span></h3>
    <div class="eq-2sel"><div><label class="f" style="margin-top:0">Prénom</label><input class="f" id="pn-prenom" value="${esc(d.prenom||'')}" autocomplete="off"></div><div><label class="f" style="margin-top:0">Nom</label><input class="f" id="pn-nom" value="${esc(d.nom||'')}" autocomplete="off"></div></div>
    <div class="eq-2sel"><div><label class="f">Poste</label><select class="f" id="pn-poste">${PROV_POSTES.map(([k,t])=>`<option value="${k}"${(d.poste||'soudeur')===k?' selected':''}>${t}</option>`).join('')}</select></div><div><label class="f">Type</label><select class="f" id="pn-type"><option value="salarie"${d.type!=='interim'?' selected':''}>Salarié SCR</option><option value="interim"${d.type==='interim'?' selected':''}>Intérimaire</option></select></div></div>
    <div id="pn-agw" style="${d.type==='interim'?'':'display:none'}"><label class="f">Agence d'intérim</label><input class="f" id="pn-agence" value="${esc(d.agence||'')}" placeholder="Manpower, Adecco, Randstad…" autocomplete="off"></div>
    <label class="f">E-mail <span class="dim">(en option — mais demande-le lui)</span></label><input class="f" id="pn-email" type="email" value="${esc(d.email||'')}" placeholder="prenom.nom@… ou son adresse perso" autocomplete="off">
    <div class="hint" style="margin:4px 0 0">Avec son e-mail, il reçoit son accès : il pointe, signe ses documents et voit son objectif <b>depuis son téléphone</b>. Sans e-mail, il reste « à finaliser » par un administrateur et personne ne peut le faire pointer à sa place.</div>
    <label class="f">Secteur</label><select class="f" id="pn-sect"><option value="">—</option>${Object.keys(SECTEURS).map(k=>`<option value="${k}"${(d.secteur||sect||'')===k?' selected':''}>${SECTEURS[k]}</option>`).join('')}</select>
    <div id="pn-err" style="color:#9b2c22;font-size:12.5px;margin-top:4px">${esc(d.err||'')}</div>
    <div class="eq-acts" style="margin:8px 0 0"><button class="btn primary" data-act="plnewok">Créer et placer</button><button class="btn" data-act="plnewx">Annuler</button></div></div>`;}
function plNewRead(){const g=k=>{const i=$id('pn-'+k);return i?i.value.trim():'';};return {prenom:g('prenom'),nom:g('nom'),poste:g('poste')||'soudeur',type:g('type')==='interim'?'interim':'salarie',agence:g('agence'),email:g('email').toLowerCase(),secteur:g('sect')};}
async function provCreate(d,me){const email=d.email||'';if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return {error:'e-mail invalide (ou laisse vide)'};if(!d.prenom&&!d.nom)return {error:'prénom ou nom manquant'};
  const dup=DATA.personnes.find(p=>(email&&p.email===email)||(norm(p.prenom)===norm(d.prenom)&&norm(p.nom)===norm(d.nom)&&d.nom));if(dup)return {error:nomC(dup)+' existe déjà'+(dup.prov?' (à finaliser)':'')+' : cherche-le dans « À placer »'};
  if(email&&me.admin&&A.createAccess){const r=await A.createAccess({prenom:d.prenom,nom:d.nom,email,poste:d.poste,type:d.type,sites:null});if(r&&r.error)return r;if(d.secteur)savePeoplePart(email,'secteur',d.secteur);if(A.reloadAccounts)try{await A.reloadAccounts();}catch(e){}return {ok:true,key:email,where:'acces'};}
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);const demo=!!(me._acc&&me._acc.local)||!A.state.cloudUser&&!String(me.id).includes('@'); /* personnage de démo / bac à sable : la ligne reste sur l'appareil, rien ne part au serveur */
  regSet('prov',id,{prenom:d.prenom,nom:d.nom,poste:d.poste,type:d.type,agence:d.type==='interim'?d.agence:'',email:email||'',secteur:d.secteur||null,by:nomC(me),at:new Date().toISOString(),status:'a_finaliser',demo:demo||undefined},demo?{local:true}:undefined);
  return {ok:true,key:email||('prov:'+id),where:'prov'};}
/* finalisation par l'administrateur : l'accès est créé (invitation) ; si la personne n'avait pas d'e-mail, ses semaines de planning passent de prov:<id> à son e-mail */
export function espaceProvDone(provId,email){const row=regGet('prov',provId);if(!row)return;const oldKey=row.email?row.email.toLowerCase():'prov:'+provId;const nk=String(email||'').toLowerCase();
  if(nk&&oldKey!==nk){Object.keys(PLANNING).forEach(w=>{const aff=(PLANNING[w]||{}).aff||{};if(!aff[oldKey])return;const patch={[oldKey]:null,[nk]:Object.assign({},aff[nk]||{},aff[oldKey])};savePlanning(w,patch);});if(PEOPLE[oldKey]&&PEOPLE[oldKey].secteur&&nk)savePeoplePart(nk,'secteur',PEOPLE[oldKey].secteur);}
  regSet('prov',provId,{status:'done',email:nk||row.email||'',doneAt:new Date().toISOString(),doneBy:A.userName?A.userName():''});}
function plChip(p,site,js,aff,me){const sites=plSitesDe(aff,p,js);const jours=site?(sites[site]||[]):[];const sel=S.plSel===p.id;const edit=S.plEdit===p.id+'|'+(site||'');
  const dots=site?`<span class="eq-pldots">${js.map(d=>`<i class="${jours.includes(d)?'on':((aff[p.id]||{})[d]||[]).length?'other':''}${jours.includes(d)&&((aff[p.id]||{})[d]||[]).length>1?' warn':''}" title="${fJour(d)}${((aff[p.id]||{})[d]||[]).length?' : '+((aff[p.id]||{})[d]||[]).map(x=>site_(x).ville||site_(x).nom).join(' + '):''}">${jours.includes(d)&&((aff[p.id]||{})[d]||[]).length>1?((aff[p.id]||{})[d]||[]).length:['L','M','M','J','V'][D(d).getDay()-1]||''}</i>`).join('')}</span>`:(Object.keys(sites).length?`<span class="eq-pldots">${js.map(d=>`<i class="${((aff[p.id]||{})[d]||[]).length?'other':'free'}" title="${fJour(d)}${((aff[p.id]||{})[d]||[]).length?' : '+((aff[p.id]||{})[d]||[]).map(x=>site_(x).ville||site_(x).nom).join(' + '):' : libre'}">${['L','M','M','J','V'][D(d).getDay()-1]||''}</i>`).join('')}</span>`:'');
  const fdays=site?[]:js.filter(d=>!((aff[p.id]||{})[d]||[]).length);
  const multi=site?plMulti(aff,p,site,js):[];const enc=plEnc(p);const chefIci=site&&p.poste==='chef';const fc=site?site_(site):null;const condIci=site&&fc&&fc.conducteur===p.id;const team=site?teamOf(aff,p.id,site):'';
  const role=site?(enc?(condIci?'📋 conducteur de ce chantier · conduite de travaux':'📋 conduite de travaux'):chefIci?(multi.length?'🦺 chef de chantier · <b>en autonomie</b> ('+plDblDays(aff,p.id,site,js).map(d=>fJour(d).slice(0,4)).join(', ')+') : aussi sur '+multi.map(x=>esc(site_(x).ville||site_(x).nom)).join(', '):(fc&&fc.chef===p.id?'🦺 chef de ce chantier':'🦺 chef de chantier')):(multi.length?'<span class="eq-warn">⚠ 2 chantiers le même jour</span> ('+plDblDays(aff,p.id,site,js).map(d=>fJour(d).slice(0,4)).join(', ')+') : aussi sur '+multi.map(x=>esc(site_(x).ville||site_(x).nom)).join(', '):'')):'';
  return `<div class="eq-plchip${sel?' sel':''}${site?'':' libre'}${enc&&site?' enc':''}${chefIci?' chef':''}${multi.length?' multi':''}${team?' team-'+team:''}" draggable="true" data-drag="${esc(p.id)}" data-site="${esc(site||'')}" data-q="${esc(norm(p.prenom+' '+p.nom+' '+poste(p).label))}">
    <button class="eq-plmain" data-act="${site?'pledit':'plsel'}" data-v="${esc(site?p.id+'|'+site:p.id)}" title="${site?'Régler les jours, l\'équipe':'Choisir, puis toucher un chantier'}">${avatar(p)}<span class="eq-grow"><b>${esc(p.prenom)} ${esc(p.nom)}</b>${team?`<i class="eq-team t-${team}">${team}</i>`:''}<small>${role&&(chefIci||enc)?role:esc(poste(p).label)+(role?'<br>'+role:'')}${p.type==='interim'?' · intérim'+(p.agence?' '+esc(p.agence):''):''}${p.prov?' · <span style="color:#9a3410">⏳ accès à finaliser</span>':''}${!site&&secteurDe(p)?' · '+esc(SECTEURS[secteurDe(p)]||secteurDe(p)):''}${!site&&fdays.length&&fdays.length<js.length?' · <b style="color:#9a3410">libre '+fdays.map(d=>fJour(d).slice(0,4)).join(', ')+'</b>':''}${(featOn('magasin')?magPersBadge(p.id):'')}</small></span>${dots}</button>
    ${edit?`<div class="eq-pledit"><div class="eq-s" style="margin-bottom:6px">Jours sur ce chantier <span class="dim">· un jour coché ailleurs aussi reste sur les deux (⚠)</span></div><div class="eq-opts">${js.map(d=>{const other=((aff[p.id]||{})[d]||[]).filter(x=>x!==site).map(x=>site_(x).ville||site_(x).nom).join(' + ');const here=jours.includes(d);return `<button class="chip${here?' active':''}${here&&other?' warn':''}" data-act="plday" data-v="${esc(p.id)}|${esc(site)}|${d}" title="${other?'aussi : '+esc(other):''}">${here&&other?'⚠ ':''}${fJour(d).slice(0,4)} ${d.slice(8,10)}${other?' <span class="dim">·'+esc(other.slice(0,10))+'</span>':''}</button>`;}).join('')}</div>
      <div class="eq-s" style="margin:8px 0 6px">Équipe sur ce chantier</div><div class="eq-teams"><button class="eq-tb${!team?' on':''}" data-act="plsetteam" data-v="${esc(p.id)}|${esc(site)}|" title="Sans équipe">—</button>${teamChoices(plTeamsUsed(aff,site,js).concat(team?[team]:[])).map(t=>`<button class="eq-tb t-${t}${team===t?' on':''}" data-act="plsetteam" data-v="${esc(p.id)}|${esc(site)}|${t}" title="Équipe ${t}">${t}</button>`).join('')}</div>
      <div class="eq-acts" style="margin:8px 0 0"><button class="btn" data-act="plsel" data-v="${esc(p.id)}" title="Puis touche l'autre chantier : tu choisis les jours">↔ Aussi sur un autre chantier</button><button class="btn" data-act="plrm" data-v="${esc(p.id)}|${esc(site)}">Retirer de ce chantier</button><button class="btn" data-act="pledit" data-v="${esc(p.id)}|${esc(site)}">Fermer</button></div>
      <label class="f">Secteur de rattachement</label><select class="f" data-chg="plpers" data-k="secteur" data-p="${esc(p.id)}"><option value="">—</option>${Object.keys(SECTEURS).map(k=>`<option value="${k}"${secteurDe(p)===k?' selected':''}>${SECTEURS[k]}</option>`).join('')}</select></div>`:''}</div>`;}
/* ⚙ fiche du chantier (secteur, chef, conducteur, horaires, point de rassemblement) — 01/11 soir : sortie de vOrga pour le planning unique */
function plFicheHTML(c){const chefs=DATA.personnes.filter(p=>p.active&&p.poste==='chef'),conds=DATA.personnes.filter(p=>p.active&&(p.poste==='conducteur'||poste(p).fam==='encadrement'));const dk='plF_'+c.id;const resume=[c.secteur?SECTEURS[c.secteur]||c.secteur:'secteur ?',c.chef?nomC(pers(c.chef)):'chef ?',c.conducteur?nomC(pers(c.conducteur)):'conducteur ?'].join(' · ');
    return `<details class="eq-plfd"${S[dk]?' open':''} data-det="${dk}"><summary class="eq-s">⚙ ${esc(resume)}</summary><div class="eq-plfiche"><select class="f" data-chg="plfiche" data-site="${esc(c.id)}" data-k="secteur" title="Secteur"><option value="">Secteur…</option>${Object.keys(SECTEURS).map(x=>`<option value="${x}"${c.secteur===x?' selected':''}>${SECTEURS[x]}</option>`).join('')}</select>
    <select class="f" data-chg="plfiche" data-site="${esc(c.id)}" data-k="chef" title="Chef de chantier"><option value="">Chef de chantier…</option>${chefs.map(p=>`<option value="${esc(p.id)}"${c.chef===p.id?' selected':''}>${esc(nomC(p))}</option>`).join('')}</select>
    <select class="f" data-chg="plfiche" data-site="${esc(c.id)}" data-k="conducteur" title="Conducteur de travaux"><option value="">Conducteur…</option>${conds.map(p=>`<option value="${esc(p.id)}"${c.conducteur===p.id?' selected':''}>${esc(nomC(p))}</option>`).join('')}</select>
    <input class="f" data-chg="plfiche" data-site="${esc(c.id)}" data-k="horaires" value="${esc(ficheDe(c.id).horaires||'')}" placeholder="Horaires (ex. 7 h 30 – 16 h 30, pause 12 h – 13 h)" title="Horaires du chantier — accueil chantier, point 5"><input class="f" data-chg="plfiche" data-site="${esc(c.id)}" data-k="rassemblement" value="${esc(ficheDe(c.id).rassemblement||'')}" placeholder="Point de rassemblement / PR secours (ex. base vie, rue X)" title="Point de rassemblement — accueil chantier, point 5"><input class="f" data-chg="plfiche" data-site="${esc(c.id)}" data-k="adresse" value="${esc(ficheDe(c.id).adresse||'')}" placeholder="Adresse du chantier (rue, code postal, ville)" title="Adresse du chantier — dans le planning envoyé aux équipes, avec le lien carte"></div></details>`;} /* 07/12 (L22) : + adresse du chantier */
function vOrga(me){
  const k=S.plWeek||0,js=semaineDe(k),wk=weekKey(js[0]);ensureWeeks([wk,weekKey(semaineDe(k-1)[0])]);
  const sect=S.plSect===undefined?mySecteur(me):S.plSect;const aff=(PLANNING[wk]||{}).aff||{};
  const chantiers=DATA.chantiers.filter(c=>!c.bureau);const duSect=chantiers.filter(c=>!sect||c.secteur===sect||!c.secteur),hors=chantiers.filter(c=>sect&&c.secteur&&c.secteur!==sect); /* un chantier sans secteur reste visible : on lui règle son secteur (⚙) */
  const gens=plGens();const mine=gens.filter(p=>!sect||secteurDe(p)===sect||!secteurDe(p)),autres=gens.filter(p=>sect&&secteurDe(p)&&secteurDe(p)!==sect); /* sans secteur : à placer ici (le premier placement le rattache) */
  const libres=p=>js.filter(d=>!((aff[p.id]||{})[d]||[]).length);const estPlace=p=>Object.keys(plSitesDe(aff,p,js)).length>0;const complet=p=>!libres(p).length; /* ③ : un gars placé 3 jours sur 5 reste « à placer » pour les 2 autres */
  const aPlacer=mine.filter(p=>!complet(p)&&plPosteOk(p)).sort((a,b)=>libres(b).length-libres(a).length),places=mine.filter(complet).length,aPlacerAutres=autres.filter(p=>!complet(p)&&plPosteOk(p));const joursLibres=mine.filter(p=>!complet(p)).reduce((a,p)=>a+libres(p).length,0);
  const selP=S.plSel?pers(S.plSel):null;const pct=mine.length?Math.round(places/mine.length*100):0;
  const chefs=DATA.personnes.filter(p=>p.active&&p.poste==='chef'),conds=DATA.personnes.filter(p=>p.active&&(p.poste==='conducteur'||poste(p).fam==='encadrement'));
  const fiche=c=>plFicheHTML(c); /* 01/11 soir : la fiche du chantier sert aussi au planning unique */
  const carte=c=>{const ici=gens.filter(p=>plSitesDe(aff,p,js)[c.id]);const n=ici.length;const chefs=ici.filter(p=>p.poste==='chef'),reste=ici.filter(p=>p.poste!=='chef');const teams=[...new Set(reste.map(p=>teamOf(aff,p.id,c.id)))].filter(Boolean).sort();const tgt=(S.plTeamOf||{})[c.id]||'';
    /* 10/10 (Ethan) : le chef de chantier toujours en tête, même sans équipe attitrée ; puis les équipes (A → J), puis les sans équipe */
    const groupe=t=>{const L=reste.filter(p=>teamOf(aff,p.id,c.id)===t);if(!L.length)return '';const chef=chefs.find(p=>teamOf(aff,p.id,c.id)===t);return `<div class="eq-plteam t-${t||'0'}"><b>${t?'Équipe '+t:(teams.length?'Sans équipe':'')}</b>${chef?' · chef : '+esc(chef.prenom):''}${t||teams.length?' · '+L.length:''}</div><div class="eq-plpeople">${L.map(p=>plChip(p,c.id,js,aff,me)).join('')}</div>`;};
    const people=`${chefs.length?`<div class="eq-plpeople eq-plchefs">${chefs.map(p=>plChip(p,c.id,js,aff,me)).join('')}</div>`:''}${teams.length?teams.map(groupe).join('')+groupe(''):`<div class="eq-plpeople">${reste.map(p=>plChip(p,c.id,js,aff,me)).join('')||(chefs.length?'':'<div class="eq-s eq-plvide">Personne pour l\'instant</div>')}</div>`}`;
    return `<div class="card eq-plsite${selP?' drop':''}" data-drop="${esc(c.id)}"><div class="eq-plhead"><span class="eq-grow"><span class="eq-big">📍 ${esc(c.nom)}</span><span class="eq-s">${esc(c.ville||'')}${c.secteur?(c.ville?' · ':'')+esc(SECTEURS[c.secteur]||c.secteur):''}${c.soudures?' · '+nb(c.soudures)+' soudures':''}</span></span><span class="eq-plcount${n?'':' vide'}">${n}</span></div>
      ${js.some(d=>meteoDe(c.id,d))?`<div class="eq-plmeteo">${js.map(d=>{const mt=meteoDe(c.id,d);return `<span title="${fJour(d)}${mt?' · '+METEO[mt.k][1]+' '+mt.t+' °C'+(mt.mm?' · '+mt.mm+' mm':''):''}">${mt?METEO[mt.k][0]+'<b>'+mt.t+'°</b>':'·'}</span>`;}).join('')}</div>`:''}
      ${fiche(c)}
      ${people}
      ${S.plSplit&&S.plSplit.site===c.id?(()=>{const sp=S.plSplit;const p=pers(sp.key);const o=aff[sp.key]||{};return `<div class="eq-pledit" style="margin-top:6px"><div class="eq-s" style="margin-bottom:6px"><b>${esc(nomC(p))}</b> sur ce chantier : quels jours ?</div><div class="eq-opts">${js.map(d=>{const here=(o[d]||[]).includes(c.id);const other=(o[d]||[]).filter(x=>x!==c.id).map(x=>site_(x).ville||site_(x).nom).join(' + ');return `<button class="chip${here?' active':''}${here&&other?' warn':''}" data-act="pladd" data-v="${esc(sp.key)}|${esc(c.id)}|${d}" title="${other?'aussi : '+esc(other):''}">${here&&other?'⚠ ':''}${fJour(d).slice(0,4)} ${d.slice(8,10)}${other?' <span class="dim">·'+esc(other.slice(0,10))+'</span>':''}</button>`;}).join('')}</div>
        <div class="hint" style="margin-top:6px">Un jour coché ici s'ajoute à son autre chantier (⚠ deux chantiers le même jour : ${p.poste==='chef'?'chef en autonomie':'il jongle entre les deux'}). Pour qu'il quitte l'autre chantier ce jour-là : décoche le jour sur l'autre carte.</div>
        <div class="eq-acts" style="margin:8px 0 0"><button class="btn primary" data-act="plsplit" data-v="${esc(sp.key)}|${esc(c.id)}|ok">Terminé</button></div></div>`;})():''}
      ${selP?`<div class="eq-teams" style="margin-top:6px"><span class="eq-s">Équipe :</span><button class="eq-tb${!tgt?' on':''}" data-act="plteam" data-v="${esc(c.id)}|" title="Sans équipe">—</button>${teamChoices(plTeamsUsed(aff,c.id,js).concat(tgt?[tgt]:[])).map(t=>`<button class="eq-tb t-${t}${tgt===t?' on':''}" data-act="plteam" data-v="${esc(c.id)}|${t}" title="Équipe ${t}">${t}</button>`).join('')}</div><button class="btn primary eq-full" data-act="plput" data-v="${esc(c.id)}">Placer ${esc(selP.prenom)} ici${tgt?' · équipe '+tgt:''} · ${(()=>{const fd=libres(selP);return fd.length===js.length||!fd.length?'toute la semaine':fd.map(d=>fJour(d).slice(0,4)).join(', ');})()}</button>`:''}</div>`;};
  return `<h2 class="vt">Planning équipe <span class="hint">· semaine ${numSemaine(js[0])} · du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])}</span></h2>${featOn('planning_simple')?'<div class="pi-bar"><button class="btn sm" data-act="xgo" data-v="plan">↩ Planning simplifié (qui est où, placer en 3 touchers)</button></div>':'' /* 31/10 (lot PI) */}
    ${weekNav({k,js,act:'plweek',marks:d=>DATA.personnes.filter(p=>p.active&&planDe(p.id,d).length).length})}
    <div class="card"><div class="eq-2sel"><div><label class="f" style="margin-top:0">Secteur</label><select class="f" data-chg="plSect"><option value=""${sect===''?' selected':''}>Tous les secteurs</option>${Object.keys(SECTEURS).map(x=>`<option value="${x}"${sect===x?' selected':''}>${SECTEURS[x]}</option>`).join('')}</select></div>
      <div><label class="f" style="margin-top:0">Semaine</label><div class="eq-plprog${pct>=100?' ok':''}"><b>${places} / ${mine.length}</b> placé${places>1?'s':''} toute la semaine${joursLibres?' · <b style="color:#9a3410">'+joursLibres+' jour'+(joursLibres>1?'s':'')+' à pourvoir</b>':''}${pct>=100&&mine.length?' · 🎉 tout le monde est placé':''}<span class="eq-prog"><i style="width:${pct}%"></i></span></div></div></div>
      <div class="eq-acts" style="margin:10px 0 0"><button class="btn" data-act="plcopy" data-v="${wk}">↩ Reprendre la semaine passée</button><button class="btn${S.plEnc?' primary':''}" data-act="plenc">${S.plEnc?'✓ ':''}Avec l'encadrement</button>${me.admin?`<button class="btn" data-act="plstrict" title="Règle d'accès des personnes qui ne sont pas placées">${PL_RULES.strict?'🔒 Non placé = rien':'🔓 Non placé = tout voir'}</button>`:''}<button class="btn" data-act="meteo" title="Recharger la météo des chantiers (Open-Meteo)">☀ Météo</button></div>
      <div class="hint" style="margin-top:6px">Touche une personne puis un chantier (ou glisse-la). Toucher une personne placée règle ses jours. Les équipes n'ouvrent dans l'appli que les chantiers de leur semaine et de la précédente.</div></div>
    ${plPubHTML(me,wk,js,sect,aff)}
    <div class="eq-filtres" style="padding-top:0" role="group" aria-label="Vue du planning">${[['chantiers','🏗 Par chantier'],['grille','📅 Grille : les gars × les jours']].map(([v,t])=>`<button class="chip${(S.plVue||'chantiers')===v?' active':''}" data-act="plvue" data-v="${v}">${t}</button>`).join('')}</div>
    ${S.plVue==='grille'?plGrilleHTML(me,wk,js,sect,aff,mine):`<div class="eq-cols eq-2b"><div>
      <div class="card eq-pltray${selP?' sel':''}" data-drop="tray"><h3>À placer <span class="hint">· ${aPlacer.length}${aPlacer.some(estPlace)?' · dont '+aPlacer.filter(estPlace).length+' en partie':''}${S.plPoste?' · filtre':''}</span></h3>
        <input class="f" id="pl-q" type="search" placeholder="🔍 Chercher quelqu'un (nom, poste)…" value="${esc(S.plQ||'')}" autocomplete="off" style="margin:0 0 6px">
        ${can(me,'planning.edit')?(S.plNew?plNewHTML(me):`<button class="btn eq-full" data-act="plnew" style="margin:0 0 6px" title="Nouvel intérimaire, nouvel embauché : nom, prénom, poste — il se place tout de suite, l'accès se finalise après">＋ Nouvelle personne (intérimaire, embauche)</button>`):''}
        <div class="eq-opts" style="margin:0 0 6px">${[['','Tous'],['soudeur','Soudeurs'],['tuyauteur','Tuyauteurs'],['manchonneur','Manchonneurs'],['activites_specifiques','Act. spéc.'],['chauffeur_engin','Chauffeurs'],['autre','Aides'],['chef','Chefs'],['interim','Intérim']].concat(S.plEnc?[['enc','Encadrement']]:[]).map(([v,t])=>`<button class="chip${(S.plPoste||'')===v?' active':''}" data-act="plposte" data-v="${v}">${t}</button>`).join('')}</div>
        ${aPlacer.length?`<div class="eq-plpeople" id="pl-tray">${aPlacer.map(p=>plChip(p,null,js,aff,me)).join('')}</div><div class="eq-s" id="pl-none" style="display:none">Personne ne correspond à la recherche.</div>`:`<div class="eq-s">${mine.length?(S.plPoste?'Personne à placer avec ce filtre.':'🎉 Tout le monde est placé cette semaine.'):'Personne dans ce secteur : rattache les équipes à un secteur (toucher une personne placée → secteur) ou choisis « Tous les secteurs ».'}</div>`}
        ${autres.length?`<details${S.plAutres?' open':''} data-det="plAutres" style="margin-top:8px"><summary class="eq-s" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Autres secteurs · ${aPlacerAutres.length} à placer${autres.length-aPlacerAutres.length?' · '+(autres.length-aPlacerAutres.length)+' déjà placé'+(autres.length-aPlacerAutres.length>1?'s':''):''}</summary><div class="eq-plpeople">${aPlacerAutres.map(p=>plChip(p,null,js,aff,me)).join('')||'<div class="eq-s">Tous placés.</div>'}</div></details>`:''}</div>
      </div><div>
      <div class="eq-plsites">${duSect.map(carte).join('')||'<div class="card"><div class="eq-s">Aucun chantier dans ce secteur : règle le secteur des chantiers (⚙ sur chaque chantier, avec « Tous les secteurs »).</div></div>'}</div>
      ${hors.length?`<details${S.plAutres?' open':''} data-det="plAutres"><summary class="eq-s" style="cursor:pointer;min-height:44px;display:flex;align-items:center;padding:0 4px">Chantiers des autres secteurs · ${hors.length}</summary><div class="eq-plsites">${hors.map(carte).join('')}</div></details>`:''}
    </div></div>`}`;
}
/* ── 24/11 : PUBLICATION (voir planVisible) — l'état de la semaine pour le secteur choisi, publier / retirer, export du secteur, mail préparé ── */
const plSectLab=sec=>sec?(SECTEURS[sec]||sec):'tous les secteurs';
/** 24/11 : une fenêtre de l'appli est hors de #eq-app — ses boutons data-act sont branchés ici sur ACT (même garde « voir comme » que le reste) */
function modalActs(){const m=document.getElementById('modal');if(!m)return;m.querySelectorAll('[data-act]').forEach(b=>{if(b.tagName==='A')return;b.onclick=e=>{e.preventDefault();const k=b.dataset.act;if(RW.has(k)&&viewing()){viewOnly();return;}const f=ACT[k];if(f){if(!DATA)DATA=buildData();f(b.dataset.v,b);}};});}
function plPubHTML(me,wk,js,sect,aff){if(PL_RULES.publier===false&&!me.admin)return '';const r=pubRow(wk,sect)||(sect?pubRow(wk,'*'):null);const cur=weekKey(todayLive());const passe=wk<=cur;const ed=can(me,'planning.edit')||me.admin;
  const nb=plSecteurGens(wk,js,sect,aff).length;const sects=sect?[]:Object.keys(SECTEURS).filter(x=>pubRow(wk,x));
  const etat=PL_RULES.publier===false?'<b>Publication libre</b> : les compagnons voient le planning dès qu\'il est fait (réglage administrateur).':r?`<b>✓ Publiée</b> le ${fDate(String(r.at||'').slice(0,10))} à ${String(r.at||'').slice(11,16).replace(':',' h ')}${r.by?' par '+esc(r.by):''} — les changements sont visibles tout de suite.`:passe?'<b>Semaine en cours</b> : visible de tous, les changements sont en direct.':`<b>Pas encore publiée</b> pour ${esc(plSectLab(sect))} : les compagnons ne voient pas encore cette semaine.${sects.length?' Déjà publiée : '+sects.map(x=>esc(SECTEURS[x])).join(', ')+'.':''}`;
  return `<div class="card eq-plpub${r||passe?' ok':''}" data-plpub="${r?'oui':passe?'cours':'non'}"><button type="button" class="tuHelp" data-tuto-k="pilotage:pub" title="Tutoriel : publier et envoyer le planning" aria-label="Tutoriel : publier et envoyer le planning" style="float:right;margin:0 0 4px 8px"></button><div class="eq-s">📣 Semaine ${numSemaine(js[0])} · ${esc(plSectLab(sect))} · ${nb} compagnon${nb>1?'s':''} placé${nb>1?'s':''}. ${etat}</div>
    <div class="eq-acts" style="margin:8px 0 0">${ed&&PL_RULES.publier!==false&&!passe?(r?`<button class="btn" data-act="plunpub" data-v="${wk}|${sect||'*'}">Retirer la publication</button>`:`<button class="btn primary" data-act="plpub" data-v="${wk}|${sect||'*'}">📣 Publier la semaine ${numSemaine(js[0])}${sect?' · '+esc(SECTEURS[sect]||sect):''}</button>`):''}<button class="btn" data-act="plfull" data-v="${wk}|${sect||'*'}">⛶ Plein écran</button><button class="btn" data-act="plexport" data-v="${wk}|${sect||'*'}">🖨 Planning du secteur (PDF)</button><button class="btn" data-act="plmail" data-v="${wk}|${sect||'*'}">✉ Préparer le mail</button>${me.admin?`<button class="btn" data-act="plpubregle" title="Réglage d'entreprise">${PL_RULES.publier===false?'📣 Publication : libre':'📣 Publication : obligatoire'}</button>`:''}</div></div>`;}
/** les personnes placées cette semaine sur les chantiers du secteur (ou de tous les secteurs) */
function plSecteurGens(wk,js,sect,aff){aff=aff||((PLANNING[wk]||{}).aff||{});const ch=new Map(DATA.chantiers.filter(c=>!c.bureau).map(c=>[c.id,c]));
  return DATA.personnes.filter(p=>p.active&&js.some(d=>(((aff[p.id]||{})[d])||[]).some(id=>{const c=ch.get(id);return c&&(!sect||c.secteur===sect||(!c.secteur&&secteurDe(p)===sect));})));}
/** les lignes du planning d'un secteur : une par personne, un jour par colonne (export et mail) */
function plLignes(wk,js,sect){const aff=(PLANNING[wk]||{}).aff||{};const P=plSecteurGens(wk,js,sect,aff).sort((a,b)=>{const s=p=>{const id=((aff[p.id]||{})[js.find(d=>((aff[p.id]||{})[d]||[]).length)]||[])[0];return id?site_(id).nom:'~';};return s(a).localeCompare(s(b),'fr')||(a.poste==='chef'?0:1)-(b.poste==='chef'?0:1)||nomC(a).localeCompare(nomC(b),'fr');});
  return P.map(p=>({p,jours:js.map(d=>(((aff[p.id]||{})[d])||[]).map(id=>site_(id).nom))}));}
/* 07/12 (Ethan, Word du 04/12 soir, L22 : « faire plus joli, les adresses de chantier, les équipes classées par chantier ») — le planning envoyé aux équipes (PDF) :
   page 1 « par chantier » : une carte par chantier (adresse + lien carte, horaires, rassemblement, chef, conducteur) et son équipe, jour par jour, rangée par équipe (lettre),
   le chef d'abord ; page 2 : la grille « par compagnon » d'avant, inchangée */
function plParChantier(wk,js,sect){const aff=(PLANNING[wk]||{}).aff||{};const L=plSecteurGens(wk,js,sect,aff);const G=new Map();
  L.forEach(p=>{const o=aff[p.id]||{};js.forEach(d=>(o[d]||[]).forEach(id=>{const c=site_(id);if(!c||c.bureau)return;if(sect&&c.secteur&&c.secteur!==sect)return;let g=G.get(id);if(!g){g={id,c,P:new Map()};G.set(id,g);}let x=g.P.get(p.id);if(!x){x={p,eq:String(o['eq:'+id]||''),j:js.map(()=>false)};g.P.set(p.id,x);}x.j[js.indexOf(d)]=true;}));});
  return [...G.values()].map(g=>Object.assign(g,{gens:[...g.P.values()].sort((a,b)=>(a.eq||'~').localeCompare(b.eq||'~')||(a.p.poste==='chef'?0:1)-(b.p.poste==='chef'?0:1)||nomC(a.p).localeCompare(nomC(b.p),'fr'))})).sort((a,b)=>a.c.nom.localeCompare(b.c.nom,'fr'));}
/* 08/12 (lot C, Ethan, Word v2 L8 : « garde que le par chantier, et pars sur quelque chose de beaucoup plus design, le logo SCR ») : le planning à imprimer / envoyer —
   PAR CHANTIER seulement (la page « par compagnon » est retirée), aux couleurs de la charte SCR : en-tête avec le logo, une carte par chantier (bandeau anthracite,
   liseré orange, adresse et itinéraire, horaires, rassemblement, chef et conducteur avec leur téléphone), ✓ orange sur les jours du chantier. */
/* 09/12 soir (Ethan, L22 : « pas d'émoticônes : écris conducteur de travaux, le poste de chacun des encadrants ; rends ça plus visible, plus gros, en plein écran,
   que ça prenne plus de place, cadré ») : les encadrants avec leur POSTE en toutes lettres (« Conducteur de travaux : … »), horaires et rassemblement en mots ; à l'écran
   la page prend toute la largeur, en grand, cadrée (bordure, cartes encadrées) ; « ⛶ Plein écran » l'ouvre sans lancer l'impression (bouton 🖨 dans la page). */
function plExportHTML(wk,js,sect,o){o=o||{};const L=plLignes(wk,js,sect);
  const T=`Planning des équipes — semaine ${numSemaine(js[0])}`;const CH=plParChantier(wk,js,sect);
  const J5=['Lun.','Mar.','Mer.','Jeu.','Ven.','Sam.','Dim.'];
  const carte=g=>{const f=ficheDe(g.id)||{};const adr=adrChantier(g.id);const href=carteHref(g.id);const chef=g.c.chef?pers(g.c.chef):null,cond=g.c.conducteur?pers(g.c.conducteur):null;
    const eqs=[...new Set(g.gens.map(x=>x.eq))];const avecEq=eqs.length>1||!!eqs[0];
    const enc=(q,def)=>`<span class="enc"><em>${esc(q.poste==='chef'?'Chef de chantier':q.poste==='conducteur'?'Conducteur de travaux':(poste(q).label||def))}</em> ${esc(nomC(q))}${q.tel?' · '+esc(q.tel):''}</span>`;
    const tags=[chef?enc(chef,'Chef de chantier'):'',cond?enc(cond,'Conducteur de travaux'):'',f.horaires?`<span><em>Horaires</em> ${esc(f.horaires)}</span>`:'',f.rassemblement?`<span><em>Rassemblement</em> ${esc(f.rassemblement)}</span>`:''].filter(Boolean).join('');
    return `<section class="ch"><header><div><h2>${esc(g.c.nom)}</h2><p>${adr?esc(adr)+(href?` · <a href="${esc(href)}">itinéraire</a>`:''):'<i>adresse à renseigner (⚙ fiche du chantier)</i>'}</p></div><b class="nb">${g.gens.length}</b></header>
      ${tags?`<div class="tags">${tags}</div>`:''}
      <table><thead><tr>${avecEq?'<th class="eq">Éq.</th>':''}<th class="nm">Compagnon</th>${js.map((d,k)=>`<th class="j">${J5[k]}<br><b>${d.slice(8,10)}</b></th>`).join('')}</tr></thead><tbody>${g.gens.map(x=>`<tr>${avecEq?`<td class="eq">${x.eq?esc(x.eq):''}</td>`:''}<td class="nm"><b>${esc(nomC(x.p))}</b><small>${esc(poste(x.p).label)}${x.p.type==='interim'?' · intérim':''}</small></td>${x.j.map(v=>`<td class="j">${v?'<span class="ok">✓</span>':''}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;};
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(T)}</title><style>@page{size:A4 landscape;margin:9mm}*{box-sizing:border-box}body{font:11.5px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#221f1f;margin:0;padding:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .top{display:flex;align-items:center;gap:14px;padding-bottom:8px;margin-bottom:10px;border-bottom:3px solid #e8501c}.top img{width:82px;height:auto}.top .tt{flex:1}.k{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#e8501c;font-weight:800}
    h1{font-size:20px;margin:1px 0 0;color:#221f1f}.s{color:#766f6f;margin:2px 0 0;font-size:11.5px}.kp{display:flex;gap:6px}.kp span{display:flex;flex-direction:column;align-items:center;min-width:64px;padding:5px 8px;border-radius:10px;background:#f7f4f1;color:#766f6f;font-size:10px}.kp b{font-size:16px;color:#221f1f}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ch{border:1px solid #e7e3df;border-radius:12px;overflow:hidden;break-inside:avoid;page-break-inside:avoid;background:#fff}
    .ch header{display:flex;align-items:center;gap:10px;padding:9px 12px 8px 16px;background:#3a3636;color:#fff;position:relative}.ch header::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:#e8501c}
    .ch h2{font-size:14.5px;margin:0;color:#fff}.ch header p{margin:2px 0 0;font-size:10.5px;color:#ddd6d3}.ch header a{color:#ffb38f}.ch header>div{flex:1;min-width:0}
    .nb{flex:0 0 auto;width:26px;height:26px;border-radius:50%;background:#e8501c;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12.5px}
    .tags{display:flex;flex-wrap:wrap;gap:4px;padding:7px 10px 0}.tags span{padding:2px 8px;border-radius:999px;background:#f7f4f1;font-size:10.5px;color:#3a3636}
    table{border-collapse:collapse;width:calc(100% - 16px);margin:6px 8px 8px}th,td{border-bottom:1px solid #eeeae6;padding:4px 5px;text-align:left;vertical-align:middle}th{font-size:9.5px;color:#766f6f;font-weight:600}th b{font-size:12px;color:#221f1f}
    th.j,td.j{text-align:center;width:44px}td.eq,th.eq{width:30px;text-align:center;font-weight:800;color:#9a3410}td.nm b{display:block;font-size:12px}td.nm small{color:#766f6f}
    .ok{display:inline-flex;align-items:center;justify-content:center;width:24px;height:20px;border-radius:6px;background:#e8501c;color:#fff;font-weight:800;font-size:11px}
    .p{font-size:9.5px;color:#766f6f;margin-top:8px;border-top:1px solid #e7e3df;padding-top:5px}@media (max-width:800px){.grid{grid-template-columns:1fr}.top{flex-wrap:wrap}}
    .tags span em{font-style:normal;font-weight:700;color:#766f6f;margin-right:3px}.tags span.enc{background:#fff1ea;color:#221f1f}.tags span.enc em{color:#b8400f}
    .bar{display:none}
    @media screen{body{background:#ebe7e3;font-size:15px;padding:18px}.page{max-width:1700px;margin:0 auto;background:#fff;border:2px solid #3a3636;border-radius:18px;padding:22px 26px;box-shadow:0 6px 24px rgba(0,0,0,.12)}
      .top{gap:20px;padding-bottom:14px;margin-bottom:18px;border-bottom-width:4px}.top img{width:120px}.k{font-size:13px}h1{font-size:30px}.s{font-size:15px}.kp{gap:10px}.kp span{min-width:96px;padding:8px 12px;font-size:13px;border-radius:14px}.kp b{font-size:26px}
      .grid{gap:18px}.ch{border:2px solid #d9d2cc;border-radius:16px}.ch header{padding:14px 18px 12px 24px}.ch header::before{width:9px}.ch h2{font-size:21px}.ch header p{font-size:14px}.nb{width:38px;height:38px;font-size:17px}
      .tags{gap:6px;padding:12px 14px 2px}.tags span{font-size:14px;padding:5px 12px}table{width:calc(100% - 24px);margin:10px 12px 14px}th,td{padding:8px 8px}th{font-size:12px}th b{font-size:16px}th.j,td.j{width:64px}td.nm b{font-size:16px}td.nm small{font-size:13px}td.eq,th.eq{width:44px;font-size:15px}
      .ok{width:36px;height:30px;font-size:16px;border-radius:8px}.p{font-size:12.5px;margin-top:14px}
      .bar{display:flex;justify-content:flex-end;gap:10px;max-width:1700px;margin:0 auto 12px}.bar button{font:inherit;font-weight:800;font-size:16px;min-height:48px;padding:0 20px;border-radius:12px;border:2px solid #3a3636;background:#fff;cursor:pointer}.bar button.pr{background:#e8501c;border-color:#e8501c;color:#fff}}
    @media screen and (max-width:900px){body{padding:8px;font-size:14px}.page{padding:14px;border-radius:14px}.grid{grid-template-columns:1fr}h1{font-size:24px}}
    @media print{.bar{display:none!important}}</style></head><body><div class="bar"><button class="pr" onclick="print()">🖨 Imprimer</button><button onclick="close()">Fermer</button></div><div class="page">
    <div class="top"><img src="${LOGO_PNG}" alt="SCR"><div class="tt"><div class="k">${esc(plSectLab(sect))}</div><h1>${esc(T)}</h1><p class="s">du ${fDate(js[0])} au ${fDate(js[4])} · édité le ${fDate(todayIso())}</p></div><div class="kp"><span><b>${CH.length}</b>chantier${CH.length>1?'s':''}</span><span><b>${L.length}</b>personne${L.length>1?'s':''}</span></div></div>
    <div class="grid">${CH.map(carte).join('')||'<p class="s">Personne de placé.</p>'}</div>
    <p class="p">SCR — Soudure Construction Réseaux · planning des équipes (Tracé). Le planning dans l'appli fait foi : il peut changer après cet envoi.</p></div></body></html>`;}
/** destinataires : les personnes du planning du secteur ; copie : la RH et les conducteurs du secteur */
function plDest(wk,js,sect){const gens=plSecteurGens(wk,js,sect);const mail=p=>String(p.email||'').trim();const ok=p=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail(p));
  const conds=DATA.personnes.filter(p=>p.active&&(p.poste==='conducteur'&&(!sect||secteurDe(p)===sect)||DATA.chantiers.some(c=>c.conducteur===p.id&&(!sect||c.secteur===sect))));
  const rh=DATA.personnes.filter(p=>p.active&&RH.includes(p.poste));const to=gens.filter(ok),cc=[...new Set(rh.concat(conds))].filter(p=>ok(p)&&!to.includes(p));
  return {to,cc,sans:gens.filter(p=>!ok(p)),mail};}
function plMailHref(wk,js,sect){const D2=plDest(wk,js,sect);const L=plLignes(wk,js,sect);const T=`Planning semaine ${numSemaine(js[0])} — ${plSectLab(sect)} (du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])})`;
  const court=j=>{const o=[];js.forEach((d,i)=>{const n=j[i].join(' + ')||'—';const last=o[o.length-1];if(last&&last.n===n)last.f=i;else o.push({n,d:i,f:i});});return o.map(x=>(x.d===x.f?['lun','mar','mer','jeu','ven'][x.d]:['lun','mar','mer','jeu','ven'][x.d]+'→'+['lun','mar','mer','jeu','ven'][x.f])+' : '+x.n).join(' · ');};
  const CH=plParChantier(wk,js,sect);const jj=x=>{const o=[];x.j.forEach((v,i)=>{if(!v)return;const l=o[o.length-1];if(l&&l.f===i-1)l.f=i;else o.push({d:i,f:i});});const J=['lun','mar','mer','jeu','ven','sam','dim'];return o.map(r=>r.d===r.f?J[r.d]:J[r.d]+'→'+J[r.f]).join(', ');};
  /* 07/12 (L22) : le texte du mail rangé par chantier, avec l'adresse et les horaires */
  let body=`Bonjour,\n\nVoici le planning de la semaine ${numSemaine(js[0])} (${plSectLab(sect)}). Il est aussi dans Tracé, à jour en direct.\n\n`+CH.map(g=>{const f=ficheDe(g.id)||{};const adr=adrChantier(g.id);return '📍 '+g.c.nom+(adr?' — '+adr:'')+(f.horaires?'\n   🕗 '+f.horaires:'')+(f.rassemblement?'\n   🚩 rassemblement : '+f.rassemblement:'')+'\n'+g.gens.map(x=>'   • '+(x.eq?'['+x.eq+'] ':'')+nomC(x.p)+' : '+jj(x)).join('\n');}).join('\n\n')+'\n\nLe planning en image est joint (PDF).\n';
  if((`mailto:x?body=`+encodeURIComponent(body)).length>1700)body=`Bonjour,\n\nVoici le planning de la semaine ${numSemaine(js[0])} (${plSectLab(sect)}). Il est aussi dans Tracé, à jour en direct.\n\n`+L.map(x=>nomC(x.p)+' — '+court(x.jours)).join('\n')+'\n\nLe planning en image est joint (PDF).\n'; /* trop long pour un lien mail : la liste d'avant */
  const base=`mailto:${D2.to.map(D2.mail).join(',')}?cc=${encodeURIComponent(D2.cc.map(D2.mail).join(','))}&subject=${encodeURIComponent(T)}&body=`;
  if((base+encodeURIComponent(body)).length>1900)body='Bonjour,\n\nVoici le planning de la semaine '+numSemaine(js[0])+' ('+plSectLab(sect)+'), en image dans le PDF joint. Il est aussi dans Tracé, à jour en direct.\n';
  return {href:base+encodeURIComponent(body),T,D:D2};}
function plMailModal(wk,sect){const js=semaineDe(S.plWeek||0);const M=plMailHref(wk,js,sect);
  A.openModal(`<h3 style="margin-top:0">✉ Envoyer le planning</h3><div class="eq-s">${esc(M.T)}</div>
    <div class="eq-s" style="margin-top:6px"><b>À</b> (${M.D.to.length}) : ${M.D.to.map(p=>esc(nomC(p))).join(', ')||'<i>personne avec une adresse</i>'}</div><div class="eq-s"><b>Copie</b> (${M.D.cc.length}) : ${M.D.cc.map(p=>esc(nomC(p))).join(', ')||'—'} <span class="hint">(RH et conducteurs du secteur)</span></div>
    ${M.D.sans.length?`<div class="warnbox" style="margin-top:6px">Sans adresse e-mail : ${M.D.sans.map(p=>esc(nomC(p))).join(', ')} — à prévenir autrement (ils voient le planning dans l'appli).</div>`:''}
    <ol class="eq-s" style="margin:8px 0 0 18px;padding:0"><li>« 🖨 PDF du planning » → enregistrer en PDF.</li><li>« ✉ Ouvrir le mail » : destinataires, objet et texte sont prêts — joins le PDF et envoie.</li></ol>
    <div class="actions" style="margin-top:10px"><button class="btn block" data-act="plexport" data-v="${wk}|${sect||'*'}">🖨 PDF du planning</button><a class="btn primary block" data-plmail="1" href="${esc(M.href)}" target="_blank" rel="noopener">✉ Ouvrir le mail</a><button class="btn block" data-act="plcopymail" data-v="${wk}|${sect||'*'}">📋 Copier les adresses</button><button class="btn block" data-close>Fermer</button></div>`);modalActs();}
/* ── 24/11 (Ethan : « une vue plus moderne que la liste de tous les gars puis les chantiers : les gars à gauche et le planning à droite ») : GRILLE gars × jours.
   Une ligne par personne (celles du secteur, filtres et recherche du planning), une case par jour : le chantier ; toucher une case = placer / changer / libérer. ── */
const pgNorm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function pgFilter(q){const Q=pgNorm(q);let n=0;document.querySelectorAll('#eq-app .pg tbody tr[data-pgp]').forEach(tr=>{const ok=!Q||pgNorm(tr.querySelector('.pg-who').textContent).includes(Q);tr.style.display=ok?'':'none';if(ok)n++;});const z=$id('pg-none');if(z)z.style.display=n?'none':'';
  document.querySelectorAll('#eq-app .pg tbody tr.pg-grp').forEach(g=>{let x=g.nextElementSibling,vu=false;while(x&&!x.classList.contains('pg-grp')){if(x.style.display!=='none')vu=true;x=x.nextElementSibling;}g.style.display=vu?'':'none';});} /* 07/12 : un chantier sans personne visible (recherche) cache son en-tête */
function plGrilleHTML(me,wk,js,sect,aff,mine,opt){const emb=!!(opt&&opt.embed);
  const L=mine.filter(p=>plPosteOk(p));
  const first=p=>{const o=aff[p.id]||{};const d=js.find(x=>(o[x]||[]).length);return d?site_(o[d][0]).nom:'';};
  /* 07/12 (Ethan, L22 : « les équipes classées par chantier ») : le chantier principal de la semaine (celui des jours les plus nombreux), l'équipe (lettre), le chef d'abord */
  const prin=p=>{const o=aff[p.id]||{};const n={};js.forEach(d=>(o[d]||[]).forEach(id=>{n[id]=(n[id]||0)+1;}));const k=Object.keys(n).sort((a,b)=>n[b]-n[a]||site_(a).nom.localeCompare(site_(b).nom,'fr'));return k[0]||'';};
  const lettre=p=>{const id=prin(p);return id?String((aff[p.id]||{})['eq:'+id]||'~'):'~';};
  L.sort((a,b)=>(prin(a)?0:1)-(prin(b)?0:1)||(prin(a)?site_(prin(a)).nom:'').localeCompare(prin(b)?site_(prin(b)).nom:'','fr')||lettre(a).localeCompare(lettre(b))||(a.poste==='chef'?0:1)-(b.poste==='chef'?0:1)||nomC(a).localeCompare(nomC(b),'fr'));
  let grpCur=null;const grpRow=p=>{const id=prin(p);if(id===grpCur)return '';grpCur=id;const n=L.filter(q=>prin(q)===id).length;const adr=id?adrChantier(id):'';return `<tr class="pg-grp" data-pggrp="${esc(id||'-')}"><th colspan="${js.length+1}">${id?`📍 ${esc(site_(id).nom)}${adr?` <span class="pg-adr">· ${esc(adr)}</span>`:''}`:'À placer'} <span class="hint">· ${n} personne${n>1?'s':''}</span></th></tr>`;};
  const sites=[...new Set(L.flatMap(p=>js.flatMap(d=>((aff[p.id]||{})[d])||[])))];const coul=id=>'pg-c'+(Math.max(0,sites.indexOf(id))%8);
  const parJour=js.map(d=>L.filter(p=>(((aff[p.id]||{})[d])||[]).length).length);const ed=can(me,'planning.edit')||me.admin;
  return `<div class="card eq-plgrille">${emb?'':`<input class="f" id="pg-q" type="search" placeholder="🔍 Chercher quelqu'un (nom, poste)…" value="${esc(S.plQ||'')}" autocomplete="off" style="margin:0 0 8px" aria-label="Chercher quelqu'un">`}
    ${opt&&opt.chips!==undefined?opt.chips:`<div class="eq-opts" style="margin:0 0 8px">${[['','Tous'],['soudeur','Soudeurs'],['tuyauteur','Tuyauteurs'],['manchonneur','Manchonneurs'],['chauffeur_engin','Chauffeurs'],['chef','Chefs'],['interim','Intérim']].map(([v,t])=>`<button class="chip${(S.plPoste||'')===v?' active':''}" data-act="plposte" data-v="${v}">${t}</button>`).join('')}</div>`}
    <div class="pg-wrap"><table class="pg" data-plgrille="${L.length}"><thead><tr><th class="pg-who">Compagnon <span class="hint">· ${L.length}</span></th>${js.map((d,i)=>`<th${d===todayIso()?' class="pg-auj"':''}>${esc(fJour(d).slice(0,4))}<small>${d.slice(8,10)}/${d.slice(5,7)} · ${parJour[i]}</small></th>`).join('')}</tr></thead><tbody>
    ${L.map(p=>{const o=aff[p.id]||{};return `${grpRow(p)}<tr data-pgp="${esc(p.id)}" data-q="${esc(pgNorm([p.prenom,p.nom,poste(p).label,p.type==='interim'?'interim '+(p.agence||''):'',p.email||''].join(' ')))}"><th class="pg-who"><span class="pg-n">${esc(nomC(p))}</span><small>${esc(poste(p).label)}${p.type==='interim'?' · intérim':''}</small></th>${js.map(d=>{const ids=o[d]||[];const fer=isFerie(d);const ab=fer?null:absDe(p.id,d); /* 03/12 : jour d'absence (congé accordé, absence posée) */
      return `<td><button type="button" class="pg-cell${ids.length?' ok':''}${fer?' fer':''}${ab&&!ids.length?' pg-abs':''}" data-act="${ed?'plcell':'plcellvoir'}" data-v="${esc(p.id)}|${d}" aria-label="${esc(nomC(p)+' · '+fJour(d)+(ids.length?' : '+ids.map(id=>site_(id).nom).join(' + '):ab?' : absent ('+ab+')':' : libre')+(ids.length&&ab?' · absent ce jour-là ('+ab+')':''))}">${ids.length?ids.map(id=>`<span class="pg-s ${coul(id)}">${esc(site_(id).ville||site_(id).nom)}${(o['eq:'+id])?` <b>${esc(o['eq:'+id])}</b>`:''}</span>`).join('')+(ab?`<span class="pg-v" title="${esc('absent ce jour-là ('+ab+') : à vérifier')}">🏖 ⚠</span>`:''):(fer?'<span class="pg-v">férié</span>':ab?`<span class="pg-v" title="${esc(ab)}">🏖 absent</span>`:'<span class="pg-v">＋</span>')}</button></td>`;}).join('')}</tr>`;}).join('')||`<tr><td colspan="${js.length+1}" class="eq-s">Personne avec ces filtres.</td></tr>`}
    </tbody></table></div><div class="eq-s" id="pg-none" style="display:none;margin-top:6px">Personne ne correspond à la recherche.</div>${sites.length?`<div class="pg-leg">${sites.map(id=>`<span class="pg-li"><span class="pg-s ${coul(id)}">${esc(site_(id).ville||site_(id).nom)}</span>${esc(site_(id).nom)}</span>`).join('')}</div>`:''}
    <div class="hint" style="margin-top:6px">${ed?'Touche une case pour placer la personne ce jour-là (ou toute la semaine), changer de chantier ou libérer le jour.':'Lecture seule.'} Les équipes (lettres) se règlent dans la vue « Par chantier ».</div></div>`;}
function plCellModal(key,d){const p=pers(key);if(!p)return;const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);const o=((PLANNING[wk]||{}).aff||{})[key]||{};const cur=o[d]||[];const me=pers(S.me);const sect=S.plSect===undefined?mySecteur(me):S.plSect;
  const ch=DATA.chantiers.filter(c=>!c.bureau);const du=ch.filter(c=>!sect||c.secteur===sect||!c.secteur),autres=ch.filter(c=>sect&&c.secteur&&c.secteur!==sect);const b=c=>`<button class="btn block${cur.includes(c.id)?' primary':''}" data-act="plcellok" data-v="${esc(key)}|${d}|${esc(c.id)}">${cur.includes(c.id)?'✓ ':''}📍 ${esc(c.nom)}${c.ville?' <span class="hint">· '+esc(c.ville)+'</span>':''}</button>`;
  const ab=isFerie(d)?null:absDe(key,d);
  A.openModal(`<h3 style="margin-top:0">${esc(nomC(p))} · ${esc(fJourLong(d))}</h3><div class="eq-s">${cur.length?'Aujourd\'hui sur : <b>'+cur.map(id=>esc(site_(id).nom)).join(' + ')+'</b>':ab?'':'Libre ce jour-là.'}</div>${ab?`<div class="warnbox" style="margin-top:6px">🏖 Absent ce jour-là : ${esc(ab)}${cur.length?' — placé quand même, à vérifier':''}.</div>`:''}
    <label class="f" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="pg-sem"> Aussi les autres jours libres de la semaine</label>
    <div class="pg-choix" style="margin-top:8px">${du.map(b).join('')||'<div class="eq-s">Aucun chantier dans ce secteur.</div>'}${autres.length?`<details style="margin-top:6px"><summary class="eq-s" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Autres secteurs · ${autres.length}</summary>${autres.map(b).join('')}</details>`:''}</div>
    <div class="actions" style="margin-top:10px">${cur.length?`<button class="btn block" data-act="plcellok" data-v="${esc(key)}|${d}|" style="border-color:#e9a1a1;color:#A3221F">Libérer ce jour</button>`:''}<button class="btn block" data-close>Fermer</button></div>`);modalActs();}

/* ════════════════════════════════════════════════════════════════════
   ACCUEIL GÉNÉRAL (refonte 09/10 soir, maquette validée par Ethan) : avatar + « Aujourd'hui » + pointage + À FAIRE (notifications : tout ce qui attend
   une action de la personne, poussé par chaque module) + À SAVOIR (raccourcis de consultation) + ESPACES (tuiles selon les droits)
   ════════════════════════════════════════════════════════════════════ */
const ICO={home:'🏠',pin:'📍',cal:'📅',user:'👤',bld:'🏢',sld:'⚙️',pen:'✍️',hat:'⛑️',check:'✓',clock:'⏱',alert:'⚠️',badge:'🎖',doc:'📄',cart:'🚚',cloud:'🌦',msg:'💬',undo:'↩',users:'👥',flag:'🚩',ruler:'📐',key:'🔑'};
const SVG={eur:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M15 8.5a3.5 3.5 0 1 0 0 7"/><path d="M7.5 11h6M7.5 13h6"/></svg>',box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>',team:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',hat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15a9 9 0 0 1 18 0"/><path d="M2 15h20v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><path d="M12 6V3"/><path d="M9 15V9"/><path d="M15 15V9"/></svg>',truck:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h3M13 14h3M8 18h3"/></svg>',
  user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  bld:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/></svg>',
  sld:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>',
  pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>'};
const CHEV='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
let NOTIFS=[]; /* notifications du rendu courant : [{act,sev,ic,t,s,when,wait,go()}] — data-act="notif" data-v=index */
const todayIso=()=>DATA?DATA.today:TODAY();
const yesterdayIso=()=>{const d=D(todayIso());d.setDate(d.getDate()-(d.getDay()===1?3:1));return iso(d);};
/* ce que l'appli sait sur l'appareil : conversations, QSE, stock, annulations des chantiers chargés ici (copies complètes) */
function netsLocal(){try{return (A.nets&&A.nets())||[];}catch(e){return [];}}
const liveMsgs=net=>(net&&net.conv&&Array.isArray(net.conv.msgs)?net.conv.msgs:[]).filter(m=>m&&!m.deleted&&m.kind!=='chan'); /* 07/12 : une conversation créée n'est pas un message */
const qseReq=d0=>d0.required!==undefined?!!d0.required:(d0.type==='pdf'||d0.type==='accueil');
const qseSigned=(d0,name,key)=>{const nn=String(name||'').trim().toLowerCase();return (d0.sigs||[]).some(s2=>(key&&s2.uid&&s2.uid===key)||String(s2.name||'').trim().toLowerCase()===nn);};
const whenOf=at=>{if(!at)return '';const t=Date.parse(at);if(!isFinite(t))return '';const d=Date.now()-t;if(d<3600e3)return 'il y a '+Math.max(1,Math.round(d/60e3))+' min';if(d<86400e3)return String(new Date(t).getHours())+' h '+String(new Date(t).getMinutes()).padStart(2,'0');if(d<172800e3)return 'hier';return fDate(at.slice(0,10)).slice(0,5);};
/* la liste n'est PAS fermée : chaque module pousse ce qui attend la personne (règle Ethan). Ordre opérationnels : documents → tâches → livraisons → messages → habilitations ; chef : + pointages à valider, manquants, annulations, production, planning */
function notifsFor(me){const L=[];const PM=perim(me,true);const nets=netsLocal().filter(n=>{try{return PM.site(n.id);}catch(e){return true;}}); /* 23/12 : ses tâches = son périmètre */const name=A.userName?A.userName():nomC(me);const key=A.userKey?A.userKey():null;const today=todayIso();const idsToday=planDe(me.id,today);const mySiteIds=new Set([...idsToday,...mesSites(me).map(c=>c.id)]);
  const open=(id,tab)=>()=>{if(A.openSite)A.openSite(id,tab);};
  const push=o=>L.push(o);
  /* 0. documentation obligatoire D'ENTREPRISE (règlement intérieur, notes de service, documents d'accueil) — règle Ethan : avant tout le reste */
  if(me._acc)docsTodo(me._acc).map(d=>({d,i:docTaskInfo(d,me._acc)})).sort((a,b)=>((a.i.due?a.i.due.left:1e9)-(b.i.due?b.i.due.left:1e9))).forEach(({d,i})=>push(Object.assign({act:true,sev:'bad',ic:ICO.doc,t:'À lire et signer : '+d.title,s:(DOC_KINDS[d.kind]||d.kind)+(d.version?' · '+d.version:'')+' · à signer sous 7 jours',when:i.due?docDueShort(i.due):whenOf(d.at),go:()=>docOpen(d.id,me._acc)},i))); /* 14/10 nuit : délai restant (orange), rouge une fois dépassé ; 19/10 (QF) : TOUT document a son échéance (« à signer avant le JJ/MM », J-n, « en retard de n j »), le plus urgent d'abord ; plus d'accueil nouvel arrivant provisoire */
  /* 19/10 (QF) : rappel du chef (son équipe) / des RH, direction, QSE (toute l'entreprise) : « N personnes ont des documents en retard » — lecture seule, comme les habilitations */
  if(can(me,'pointage.validate')||can(me,'qse.manage')||accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin){const tous=can(me,'qse.manage')||accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin;const late=docsLatePeople((tous?DATA.personnes.filter(p=>p.active&&p.id!==me.id&&PM.pers(p.id)):equipeDe(me)).map(p=>p._acc).filter(Boolean)); /* 23/12 : + secteur */
    if(late.length)push({act:false,sev:'bad',ic:ICO.doc,kl:'Documents en retard',kv:late.length+' personne'+(late.length>1?'s':''),t:late.length+' personne'+(late.length>1?'s':'')+' '+(late.length>1?'ont':'a')+' des documents en retard',s:late.slice(0,4).map(x=>x.name+' ('+x.n+')').join(' · ')+(late.length>4?' …':''),go:()=>docsLateOpen(late,tous)});}
  /* 0bis. accueil chantier : sur chaque chantier où je suis placé (cette semaine) sans accueil signé par moi → parcours (PPSPS, 10 points, DICT, prévention) */
  const accSigned=net=>((net.qse&&net.qse.docs)||[]).some(d0=>d0&&!d0.deleted&&d0.type==='accueil'&&qseSigned(d0,name,key));
  if(can(me,'qse.sign')&&['terrain','interim','chef'].includes(kindOf(me))){const wk=new Set(semaineDe(0).flatMap(d=>planDe(me.id,d)));[...wk].forEach(id=>{const net=nets.find(n=>n.id===id);if(net&&accSigned(net))return;const c=site(id);push({act:true,sev:'bad',ic:ICO.hat,t:'Accueil chantier à faire : '+(c.nom||id),s:'PPSPS à dérouler, 10 points, DICT, prévention, signature — avant de commencer sur ce chantier',when:idsToday.includes(id)?'aujourd\'hui':'cette semaine',go:()=>{A.state.autoParcours=true;if(A.openSite)A.openSite(id,'qse');}});});}
  /* 0ter. documents QSE à émarger (PDF requis, accueils de séance) sur les chantiers de l'appareil — l'accueil chantier passe par le parcours ci-dessus */
  if(can(me,'qse.sign'))nets.forEach(net=>{const docs=(net.qse&&net.qse.docs)||[];const planned=semaineDe(0).some(d=>planDe(me.id,d).includes(net.id));docs.filter(d0=>qseReq(d0)&&!qseSigned(d0,name,key)).forEach(d0=>{if(d0.type==='accueil'){if(L.some(n=>n.t==='Accueil chantier à faire : '+(net.name||net.id)))return;if(!planned||accSigned(net))return; /* 10/10 (Ethan) : l'accueil d'un chantier ne réclame QUE les gens placés dessus au planning, et jamais deux fois (anciennes séances comprises) */push({act:true,sev:'bad',ic:ICO.hat,t:'Accueil chantier à faire : '+(net.name||net.id),s:(d0.title||'')+' · PPSPS, 10 points, signature',when:whenOf(d0.at),go:()=>{A.state.autoParcours=true;if(A.openSite)A.openSite(net.id,'qse');}});return;}
    push({act:true,sev:'bad',ic:ICO.pen,t:'À lire et signer : '+(d0.title||'document'),s:(net.name||net.id)+' · obligatoire',when:whenOf(d0.at),go:open(net.id,'qse')});});});
  /* 0quater. quart d'heure sécurité du jour (10/10) : déclenché par l'encadrement sur un chantier où je suis placé aujourd'hui → sujet, questions, signature */
  if(can(me,'qse.sign')){const qk=qhsMyKey();qhsTodo(qk,name,idsToday,today).forEach(x=>{const c=site(x.site);push({act:true,sev:'bad',ic:ICO.hat,t:'Quart d\'heure sécurité à faire : '+(x.run.title||x.run.topic),s:(c.nom||x.site)+(x.run.by?' · déclenché par '+x.run.by:'')+(x.run.note?' · '+x.run.note:''),when:'aujourd\'hui',go:()=>{A.state.autoQhs=x.run.id;if(A.openSite)A.openSite(x.site,'qse');}});});}
  /* 0quinquies. 🎯 mon objectif du jour (11/10, Ethan : « il faut que ce soit une notification aussi à son accueil ») : posé par le chef pour mon équipe ou pour moi ; ouvre le plan en surbrillance quand il est posé dessus ; et le prochain jour déjà planifié si le chef a anticipé */
  if(['terrain','interim','chef'].includes(kindOf(me))){const ms=missionsFor(me,today).filter(m=>!m.done);const bySite={};ms.forEach(m=>(bySite[m.site]=bySite[m.site]||[]).push(m));
    Object.entries(bySite).forEach(([id,L2])=>{const onPlan=L2.filter(objOnPlan);push({act:true,sev:'or',ic:ICO.flag,t:'🎯 Objectif du jour : '+L2.map(m=>m.label).join(' · '),s:missionsTxt(L2)+(L2[0].team?' · équipe '+L2[0].team:'')+' · '+site(id).nom+(onPlan.length?' — '+onPlan.map(m=>objPlanTxt(Object.assign({_site:id},m))).join(' · ')+' · en surbrillance 🎯 sur le plan':'')+(L2[0].by?' · posé par '+L2[0].by:''),when:'aujourd\'hui',go:()=>{if(onPlan.length&&A.objFocus)A.objFocus(id,onPlan[0].id);else if(A.openSite)A.openSite(id,'bureau');}});});
    const next=semaineDe(0).concat(semaineDe(1)).filter(d=>d>today).find(d=>missionsFor(me,d).length);if(next){const L2=missionsFor(me,next);push({act:false,sev:'info',ic:ICO.flag,kl:'🎯 Objectif de '+fJour(next).slice(0,4),kv:L2.map(m=>m.label).join(' · ')+' · '+missionsTxt(L2),t:'Objectif de '+fJour(next)+' : '+L2.map(m=>m.label).join(' · '),s:missionsTxt(L2)+' · '+site(L2[0].site).nom,go:()=>{if(A.openSite)A.openSite(L2[0].site,'bureau');}});}}
  /* 12/10 soir : déclaration d'accident à traiter (RH, direction, QSE) */
  if((can(me,'qse.manage')||accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin)&&featOn('accident')){const Acc=accidentsAll().filter(x=>x.status!=='traite');if(Acc.length)push({act:true,sev:'bad',ic:ICO.alert,t:Acc.length+' déclaration'+(Acc.length>1?'s':'')+' d\'accident à traiter',s:Acc.slice(0,3).map(x=>(ACC_TYPES.find(t=>t[0]===x.type)||ACC_TYPES[0])[1].replace(/^\S+\s/,'')+' · '+(x.names||'')+' · '+fJour(x.d)).join(' · '),when:whenOf(Acc[0].at),go:()=>goX('accident')});}
  /* 12/10 administrateur : personnes créées depuis le planning dont l'accès est à finaliser */
  if(me.admin){const P=provAll();if(P.length)push({act:true,sev:'warn',ic:ICO.user,t:P.length+' accès à finaliser',s:P.map(p=>p.name+' ('+((DATA.postes[p.poste]||{}).label||p.poste)+(p.type==='interim'?', intérim'+(p.agence?' '+p.agence:''):'')+')'+(p.email?' · '+p.email:' · sans e-mail')+(p.by?' — créé par '+p.by:'')).join(' · '),when:P[0].at?whenOf(P[0].at):'',go:()=>{if(A.homeTab)A.homeTab('admin');}});}
  /* 31/10 (lot PI) : le gars — fin de journée pas pointée (14 derniers jours) → l'indiquer lui-même ; pointage corrigé par le chef (7 jours) → à savoir */
  if(can(me,'pointage.self')){const Lm=DATA.pointages.filter(x=>x.p===me.id&&x.d<today&&x.d>=gdAddD(today,-14)&&calc(x).manque&&!x.val.length&&!x.corr).sort((a,b)=>a.d<b.d?-1:1);
    if(Lm.length)push({act:true,sev:'bad',ic:'⏰',t:'Fin de journée pas pointée : '+Lm.map(x=>fJour(x.d)).join(', '),s:'Indique l\'heure de fin — ton chef la voit et la valide',when:fJour(Lm[Lm.length-1].d),go:()=>{S.piFin=Lm[0].p+'|'+Lm[0].d;goSub('moi');}});
    const Lc=DATA.pointages.filter(x=>x.p===me.id&&x.d>=gdAddD(today,-7)&&x.corr&&x.corr.by&&x.corr.by!==me.id).sort((a,b)=>a.d<b.d?1:-1);
    if(Lc.length){const x=Lc[0];push({act:false,sev:'info',ic:'⏰',kl:'Pointage corrigé',kv:fJour(x.d)+' · par '+pers(x.corr.by).prenom,t:'Ton pointage du '+fJour(x.d)+' a été corrigé par '+nomC(pers(x.corr.by)),s:x.corr.motif||'',go:()=>goSub('heures')});}}
  /* chef / conducteur : pointages à valider, pas pointé hier, demandes d'annulation (avant les tâches, règle Ethan) */
  if(can(me,'pointage.validate')){const ids=equipeSem(me,kOfDay(yesterdayIso())).reduce((s,p)=>s.add(p.id),new Set()); /* 31/10 (lot PI) : « pas pointé hier » = l'équipe de la semaine d'hier (le lundi : celle de vendredi) */const V=ptsAValider(me);
    if(V.length){const dj=[...new Set(V.map(x=>x.d))].sort();push({act:true,sev:dj.length>=3?'bad':'warn',ic:ICO.check,t:V.length+' pointage'+(V.length>1?'s':'')+' à valider'+(dj.length>1?' · '+dj.length+' jours':''),s:[...new Set(V.map(x=>pers(x.p).prenom))].join(', ')+(dj.length?' — depuis le '+fJour(dj[0]):''),when:dj.length?fJour(dj[dj.length-1]):'',go:()=>goSub('heures')});}
    const y=yesterdayIso();const miss=[...ids].filter(k=>planDe(k,y).length&&!ptDe(k,y)&&can(pers(k),'pointage.self')&&!isFerie(y) /* 31/10 (lot PI) : pas de « manquant » un jour férié */); /* 14/10 nuit (inter) : seuls ceux qui pointent (droit « pointage.self ») — un chef de chantier au forfait placé au planning sortait chaque jour en « pointage manquant » (rouge) chez le conducteur, et gonflait le compteur « pointages à valider » */
    if(miss.length)push({act:true,sev:'bad',ic:ICO.clock,t:miss.length+' pointage'+(miss.length>1?'s':'')+' manquant'+(miss.length>1?'s':'')+' '+fJour(y),s:miss.map(k=>nomC(pers(k))).join(', ')+' — planifié'+(miss.length>1?'s':'')+' mais rien de pointé : à saisir à la main avec le motif',when:fJour(y),go:()=>{S.valMode='jour';S.valJour=y;goSub('heures');} /* 31/10 (lot PI) : ouvre ce jour-là, « ✏️ Saisir ses heures » sur chaque ligne */});
    nets.forEach(net=>{const pend=liveMsgs(net).filter(m=>m.kind==='undo'&&m.undo&&m.undo.status==='pending');if(pend.length)push({act:true,sev:'or',ic:ICO.undo,t:pend.length+' demande'+(pend.length>1?'s':'')+' d\'annulation de soudure',s:(net.name||net.id)+' · '+pend.map(m=>(m.by||'')+(m.undo.weldId?' · '+m.undo.weldId:'')).join(' · '),when:whenOf(pend[0].at),go:open(net.id,'conv')});});}
  /* 1. tâches qui me sont nommées (conversation des chantiers de l'appareil) */
  nets.forEach(net=>{const T=liveMsgs(net).filter(m=>m.kind==='task'&&m.task&&!m.task.done&&(m.task.to==='tous'||m.task.to===name));if(T.length)push({act:true,sev:'or',ic:ICO.flag,t:T.length+' tâche'+(T.length>1?'s':'')+' pour toi sur '+(net.name||net.id),s:T.map(m=>'« '+String(m.text||m.task.text||'').slice(0,60)+' »'+(m.by?' ('+m.by+')':'')).join(' · '),when:whenOf(T[0].at),go:open(net.id,'conv')});});
  /* 2. déchargements prévus aujourd'hui sur mon chantier (livraisons prévues du Stock, BL importé) — à savoir */
  nets.forEach(net=>{if(!mySiteIds.has(net.id)&&!idsToday.includes(net.id))return;const livs=(net.stock&&Array.isArray(net.stock.livs)?net.stock.livs:[]).filter(l=>l&&l.status!=='ok'&&String(l.date||l.at||'').slice(0,10)===today);
    livs.forEach(l=>push({act:false,sev:'or',ic:ICO.cart,kl:'Livraison aujourd\'hui'+(l.heure?' · '+l.heure:''),kv:(l.bl?l.bl+' · ':'')+(l.label||'camion')+' · '+(net.name||net.id),t:'Livraison prévue aujourd\'hui sur '+(net.name||net.id)+' — camion à pointer',s:(l.bl?l.bl+' · ':'')+(l.label||'')+(l.prevu?' · '+l.prevu.length+' lignes':''),go:open(net.id,'stock')}));});
  /* 3. messages non lus sur les chantiers de l'appareil */
  nets.forEach(net=>{const seen=A.seen?A.seen(net.id):'';const U=liveMsgs(net).filter(m=>m.by!==name&&(m.at||'')>seen);if(U.length)push({act:true,sev:'info',ic:ICO.msg,t:U.length+' message'+(U.length>1?'s':'')+' non lu'+(U.length>1?'s':'')+' sur '+(net.name||net.id),s:'dernier : '+(U[U.length-1].by||'')+' — « '+String(U[U.length-1].text||'').slice(0,50)+' »',when:whenOf(U[U.length-1].at),go:open(net.id,'conv')});});
  /* 4. mes habilitations — à savoir (c'est le bureau qui programme le recyclage) */
  const hl=x=>(DATA.habTypes[x.type]&&DATA.habTypes[x.type].label)||x.type,hf=x=>x.h&&x.h.fin?x.h.fin:null;
  habsDe(me).filter(h=>h.etat==='expiree').forEach(h=>push({act:false,sev:'bad',ic:ICO.badge,wait:'le bureau',kl:hl(h)+' expirée',kv:hf(h)?'depuis le '+fDate(hf(h)):'',t:hl(h)+' expirée',s:hf(h)?'depuis le '+fDate(hf(h))+' — recyclage à programmer par le bureau':'',go:()=>goSub('habs')}));
  habsDe(me).filter(h=>h.etat==='echeance').forEach(h=>push({act:false,sev:'warn',ic:ICO.badge,kl:hl(h),kv:'expire dans '+h.j+' j',t:hl(h)+' expire dans '+h.j+' jours',s:hf(h)?'le '+fDate(hf(h))+' — recyclage à prévoir':'',go:()=>goSub('habs')}));
  /* encadrement : planning de la semaine prochaine, échéances de l'équipe */
  if(can(me,'planning.edit')){const js=semaineDe(1),wk=weekKey(js[0]);const aff=(PLANNING[wk]||{}).aff||{};const sect=mySecteur(me);const gens=plGens().filter(p=>!sect||secteurDe(p)===sect||!secteurDe(p));
    const libres=gens.filter(p=>js.some(d=>!isFerie(d) /* 31/10 (lot PI) : un férié n'est pas « à placer » */&&!((aff[p.id]||{})[d]||[]).length));const zero=libres.filter(p=>!js.some(d=>((aff[p.id]||{})[d]||[]).length));
    const goPl=()=>{S.plWeek=1;goX('plan');}; /* 01/11 soir : planning unique, ouvert sur la semaine prochaine */ /* 31/10 (lot PI) : le planning simplifié, ouvert sur la semaine prochaine */
    if(libres.length)push({act:true,sev:'bad',ic:ICO.cal,t:'Semaine prochaine : '+libres.length+' personne'+(libres.length>1?'s':'')+' à placer'+(libres.length-zero.length?' ('+zero.length+' pas du tout, '+(libres.length-zero.length)+' en partie)':''),s:libres.slice(0,8).map(p=>p.prenom).join(', ')+(libres.length>8?'…':'')+(sect?' — secteur '+(SECTEURS[sect]||sect):''),when:'pour lundi',go:goPl});
    else if(gens.length)push({act:false,sev:'ok',ic:ICO.cal,kl:'Planning S'+numSemaine(js[0]),kv:'tout le monde est placé 🎉',t:'Semaine prochaine : tout le monde est placé 🎉',s:'',go:goPl});}
  if(can(me,'qse.manage')||can(me,'pointage.validate')){const al=alertesHab(equipeDe(me).filter(p=>PM.pers(p.id)),0);if(al.length)push({act:false,sev:'warn',ic:ICO.badge,wait:can(me,'qse.manage')?null:'le bureau',kl:'Habilitations équipe',kv:al.length+' à traiter',t:al.length+' habilitation'+(al.length>1?'s':'')+' à traiter dans l\'équipe',s:al.slice(0,3).map(x=>nomC(x.p&&x.p.id?x.p:pers(x.p))+' ('+((DATA.habTypes[x.type]&&DATA.habTypes[x.type].label)||x.type)+')').join(' · '),go:()=>goX('habsEq')});}
  /* débours à valider (conducteur / bureau) ; mes débours refusés (chacun) */
  /* 13/10 : offres à remettre (dossier de A à Z) — J-3, J-1, jour J et dépassée, pour qui voit les affaires ; priorité à ses propres affaires.
     19/10 (QF, Ethan : « enlève les notifs qui touchent aux offres sur les dossiers importés : ce sont de vieux historiques ») : jamais pour une affaire importée du reporting (affEstImportee) */
  if(can(me,'affaires.view')){const lim=(()=>{const d=D(today);d.setDate(d.getDate()+3);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());})();const mine=nomC(me);
    affAll().filter(a=>!affEstImportee(a)&&['preconsult','devis'].includes(a.etat)&&a.dateReponse&&!(a.offre&&a.offre.remiseAt)&&a.dateReponse<=lim).sort((a,b)=>String(a.dateReponse).localeCompare(String(b.dateReponse))).slice(0,3).forEach(a=>{const j=Math.round((new Date(a.dateReponse+'T00:00:00')-new Date(today+'T00:00:00'))/86400000);
      push({act:true,sev:j<0?'bad':j<=1?'bad':'warn',ic:ICO.pen,t:'Offre '+a.num+' · '+(a.nom||'')+(j<0?' : remise dépassée ('+fDate(a.dateReponse)+')':j===0?' : à remettre aujourd\'hui':' : à remettre '+fJour(a.dateReponse)+' (J-'+j+')'),s:(a.client||'')+(a.charge?' · '+a.charge:'')+(a.charge&&a.charge!==mine?'':' · Affaires → Offre'),when:'J'+(j<0?'+'+(-j):j?'-'+j:''),go:()=>{const AS=affState();AS.cur=a.num;AS.view='fiche';AS.tab='offre';AS.seg='devis';goX('aff');}});});}
  if((can(me,'planning.edit')||can(me,'affaires.edit')||me.admin)&&featOn('frais')){const T=fraisAVoir(me,PM);if(T.length)push({act:true,sev:'warn',ic:ICO.cart,t:T.length+' note'+(T.length>1?'s':'')+' de frais à valider',s:T.slice(0,3).map(d=>(d.name||'')+' · '+(+d.montant||0).toLocaleString('fr-FR')+' €').join(' · ')+' — '+T.reduce((a,d)=>a+(+d.montant||0),0).toLocaleString('fr-FR')+' € en attente',when:whenOf(T[0].at),go:()=>{cmdState().etat='';goX('frais');}});}
  try{if(!viewing()){const B=bdcAValider(me,cmdCtx(me));if(B.length)push({act:true,sev:'warn',ic:ICO.cart,t:B.length+' bon'+(B.length>1?'s':'')+' de commande à valider',s:B.slice(0,3).map(c=>c.num+' · '+(c.fournisseur||'')+' · '+Math.round(cmdTotal(c)).toLocaleString('fr-FR')+' € HT').join(' · '),when:whenOf((c=>c.val&&c.val.demandeLe||c.at)(B[0])),go:()=>{cmdState().etat='pourmoi';cmdState().tab='cmd';goX('cmd');}});}    if(!viewing())bdcPourMoi(me).forEach(c=>push({act:true,sev:c.etat==='refusee'?'bad':'or',ic:ICO.cart,t:c.etat==='refusee'?'Bon '+c.num+' refusé : à corriger':'Bon '+c.num+' validé : à envoyer au fournisseur',s:(c.fournisseur||'')+' · '+Math.round(cmdTotal(c)).toLocaleString('fr-FR')+' € HT'+(c.val&&c.val.motif?' · '+c.val.motif:c.val&&c.val.par?' · validé par '+c.val.par:''),when:whenOf((c.val||{}).le||c.at),go:()=>{const cs=cmdState();cs.etat='';cs.cur=c.id;cs.tab='cmdfiche';goX('cmd');}})); /* 23/12 : l'auteur est prévenu de la réponse */
  }catch(e){console.warn(e);} /* 10/12 : le N+1 (ou au-dessus) valide les bons au-delà du plafond du demandeur */
  /* flotte : alertes du parc (responsable flotte) ; mon véhicule (chacun) — à savoir */
  if(can(me,'flotte.manage')){const al=vehAll().map(v=>({v,a:vehAlertes(v)})).filter(x=>x.a.length);const bad=al.filter(x=>x.a.some(y=>y.sev==='bad'));if(al.length)push({act:false,sev:bad.length?'bad':'warn',ic:ICO.cart,kl:'Parc véhicules',kv:(bad.length?bad.length+' bloquante'+(bad.length>1?'s':'')+' · ':'')+al.length+' alerte'+(al.length>1?'s':''),t:'Parc véhicules : '+al.length+' alerte'+(al.length>1?'s':''),s:bad.slice(0,3).map(x=>x.v.immat+' : '+x.a[0].t).join(' · '),go:()=>goX('flotte')});}
  if(me._acc){vehDe(me._acc).forEach(v=>{const al=vehAlertes(v).filter(a=>a.k!=='sig');if(al.length)push({act:false,sev:al.some(a=>a.sev==='bad')?'bad':'warn',ic:ICO.cart,kl:'Mon véhicule '+v.immat,kv:al[0].t,t:'Mon véhicule '+v.immat+' : '+al[0].t,s:al.slice(1).map(a=>a.t).join(' · '),go:()=>goSub('moi')});});}
  /* contrôle chantier : non-conformités du dernier contrôle → actions à mener (chef / conducteur du chantier) */
  if(can(me,'pointage.validate'))nets.forEach(net=>{const c=site(net.id);if(c.chef!==me.id&&c.conducteur!==me.id&&!me.admin)return;const L2=(net.qse&&Array.isArray(net.qse.controles)?net.qse.controles:[]).filter(x=>x&&!x.deleted);if(!L2.length)return;const last=L2[L2.length-1];const nc=Object.values(last.items||{}).filter(x=>x.e==='NC');if(!nc.length||last.cloture)return;
    push({act:true,sev:'warn',ic:ICO.alert,t:nc.length+' non-conformité'+(nc.length>1?'s':'')+' au contrôle chantier du '+fDate(String(last.at).slice(0,10)),s:(net.name||net.id)+' · '+nc.slice(0,3).map(x=>x.lab+(x.action?' → '+x.action:'')).join(' · '),when:whenOf(last.at),go:open(net.id,'qse')});});
  /* chef / conducteur : objectifs du jour posés (ou pas) sur ses chantiers — à savoir */
  if(can(me,'pointage.validate')&&mesSites(me).length){const n=mesSites(me).reduce((a,c)=>a+missionsOf(netOf(c.id),today).length,0);const sans=mesSites(me).filter(c=>netOf(c.id)&&!missionsOf(netOf(c.id),today).length&&DATA.personnes.some(p=>planDe(p.id,today).includes(c.id)));
    if(sans.length)push({act:false,sev:'warn',ic:ICO.flag,kl:'Objectifs du jour',kv:sans.length+' chantier'+(sans.length>1?'s':'')+' sans objectif',t:'Objectifs du jour : '+sans.map(c=>c.nom).join(', ')+' sans objectif posé',s:'',go:()=>goX('obj')});
    else if(n)push({act:false,sev:'ok',ic:ICO.flag,kl:'Objectifs du jour',kv:n+' mission'+(n>1?'s':'')+' posée'+(n>1?'s':''),t:'Objectifs du jour posés',s:'',go:()=>goX('obj')});}
  /* terrain : pas de chantier planifié cette semaine */
  if(['terrain','interim','chef'].includes(kindOf(me))&&!semaineDe(0).some(d=>planDe(me.id,d).length))push({act:false,sev:'info',ic:ICO.cal,kl:'Planning',kv:'rien cette semaine',t:'Pas de chantier planifié cette semaine',s:'vois avec ton conducteur — tu peux consulter tes anciens chantiers',go:()=>goSub('planning')});
  EXTS().forEach(m=>{if(!m.tasks)return;try{(m.tasks(me,extCtx(me))||[]).forEach(o=>push(Object.assign({ic:ICO.doc},o)));}catch(e){console.warn(e);}}); /* 14/10 nuit : modules branchés */
  return L;}
const kindOf=p=>p.type==='interim'?'interim':p.poste==='chef'?'chef':accueilType(p)==='terrain'?'terrain':accueilType(p);
/* 19/10 (QF) : fenêtre « documents en retard » (lecture seule) : qui, quels documents, depuis combien de jours — le chef relance, les RH ont la liste imprimable dans Documents d'entreprise */
function docsLateOpen(late,tous){const rows=late.map(x=>`<tr><td><b>${esc(x.name)}</b><div class="dim" style="font-size:11px">${esc((DATA.postes[x.acc.poste]||{}).label||x.acc.poste||'')}${x.acc.type==='interim'?' · intérim':''}</div></td><td style="white-space:normal;font-size:12px">${x.docs.map(d=>{const u=docDue(d,x.acc);return esc(d.title)+(u?' <b style="color:#9b2c22">(retard '+(-u.left)+' j)</b>':'');}).join('<br>')}</td></tr>`).join('');
  A.openModal(`<h3 style="margin-top:0">Documents en retard <span class="hint">· ${late.length} personne${late.length>1?'s':''}${tous?'':' de ton équipe'}</span></h3><div class="hint" style="margin:0 0 6px">Documents d'entreprise non signés dont l'échéance (7 jours) est dépassée. Rien ne bloque leur appli : un rappel de vive voix suffit en général.</div>
    <div style="max-height:60vh;overflow:auto"><table class="rc" style="font-size:12.5px">${rows}</table></div><div class="actions" style="margin-top:8px">${tous?'<button class="btn block" id="dl-print">🖨 Liste imprimable</button>':''}<button class="btn block" data-close>Fermer</button></div>`);
  const b=document.getElementById('dl-print');if(b)b.onclick=()=>{const w=window.open('','_blank');if(!w){msg('Autorise la fenêtre pop-up pour imprimer');return;}w.document.write(docsLateHTML(DATA.personnes.map(p=>p._acc).filter(Boolean)));w.document.close();};}
/* 23/12 : notes de frais à valider dans le périmètre (chantier de la note, sinon la personne) */
function fraisAVoir(me,PM){PM=PM||perim(me);return dbTodo().filter(d=>{try{if(d.site&&site(d.site)&&PM.k!=='chantiers')return PM.site(d.site);if(d.site&&PM.k==='chantiers')return mesSites(me).some(c=>c.id===d.site)||PM.pers(d.key);return PM.pers(d.key);}catch(e){return true;}});}
function goSub(k){if(k==='heures'){const me=pers(S.me);if(me&&!can(me,'pointage.self')){goX('valid');return;}} /* encadrant : les pointages de l'équipe sont dans Équipes */S.tab='moi';S.sub=k;S.fiche=null;if(A.homeTab){A.homeTab('espace');return;}render();}
function goX(k){{const me0=pers(S.me);if(RH_SECT[k]&&rhOn(me0))k='x:rh:'+RH_SECT[k];} /* 19/11 nuit : ces écrans sont dans le module RH */if(k==='cmd'&&cmdState().tab!=='cmdfiche')cmdState().tab='cmd';else if(k==='comptes')cmdState().tab='comptes';else if(k==='frais')cmdState().tab='db';
  const hk=subHome(k)||'expl'; /* 10/12 : un chef de chantier, le magasin (bons de commande sans le module Affaire) ; 23/12 : cmdHome */S.tab=hk;const mg=k==='cmd'&&hk==='parc';S.parcLock=mg?'magasin':null; /* 23/12 : venir du Magasin ne doit pas refermer la sous-vue demandée (« Ouvrir le bon ») */if(S.tab==='secu'){S.tab='expl';S.hubSeg='secu';}else if(S.tab==='expl')S.hubSeg='eq';S.xsub=k;S.fiche=null;if(A.homeTab){A.homeTab(hk==='secu'?'secu':mg?'magasin':S.tab);return;}render();}
function heroAccueil(me){const today=todayIso();const ids=planDe(me.id,today);const t=accueilType(me);const kit=KIT&&avPoste(me);
  if(t==='terrain'||t==='chef'){const i=ids[0];
    if(!i)return `<section class="ac-hero" style="background:var(--plane)"><div class="fig"><span class="figin">${kit?avatarSVG(avM(me,'travail').cfg,104):''}<i class="sol"></i></span></div><div class="r"><span class="ac-kick">Aujourd'hui · ${fJour(today)}</span><div class="ac-site">Pas de chantier planifié</div><div class="eq-s">Vois avec ton conducteur. Tu peux consulter tes anciens chantiers.</div>${demOK(me)?piDemain(me,piX(),true):'' /* 31/10 (lot PI) */}<div class="eq-acts" style="margin:6px 0 0"><button class="btn" data-act="tabgo" data-v="sites">Mes chantiers</button></div></div></section>`;
    const c=site(i),mt=meteoDe(i,today),M=mt?METEO[mt.k]:null;const eq=DATA.personnes.filter(p=>p.id!==me.id&&(p.active||p.invite)&&planDe(p.id,today).includes(i));
    return `<section class="ac-hero" style="background:${M?M[2]:'var(--plane)'}"><div class="fig"><span class="figin">${kit?avatarSVG(avJour(me,today,i).cfg,104):avatar(me,'eq-lg')}<i class="sol"></i></span></div>
      <div class="r"><span class="ac-kick">Aujourd'hui · ${fJour(today)}${ids.length>1?' · '+ids.length+' chantiers':''}</span><div class="ac-site">📍 ${esc(c.nom)}${ids.length>1?`<span class="eq-s">puis ${ids.slice(1).map(x=>esc(site(x).nom)).join(', ')}</span>`:''}</div>
        ${M?`<span class="ac-mt"><span class="e">${M[0]}</span><span><b>${M[1]} · ${mt.t} °C</b><span class="eq-s">${TENUE_TXT[mt.k]||''}</span></span></span>`:''}
        ${eq.length?`<div class="ac-team"><span class="avs">${eq.slice(0,4).map(p=>avatar(p)).join('')}</span><span>avec ${eq.map(p=>esc(p.prenom)).join(', ')}${c.chef&&c.chef!==me.id?' · chef : '+esc(pers(c.chef).prenom):''}</span></div>`:''}${demOK(me)?piDemain(me,piX(),true):'' /* 31/10 (lot PI) : « Demain : chantier X » */}
        ${(()=>{const ms=missionsFor(me,today);return ms.length?`<div class="ac-obj">🎯 <b>Objectif du jour</b> · ${esc(missionsTxt(ms))}<div class="eq-s">${ms.map(m=>esc(m.label)+' <span class="hint">('+hTxt(m.h)+(ids.length>1?' · '+esc(m.siteNom):'')+(m.team?' · équipe '+esc(m.team):'')+')</span>'+(objOnPlan(m)?' <b>'+esc(objPlanTxt(Object.assign({_site:m.site},m)))+'</b>':'')).join(' · ')}${ms.some(objOnPlan)?' <span class="hint">— en surbrillance 🎯 sur le plan du chantier</span>':''}</div><div class="hint">temps estimé par ton chef — un repère, pas un plafond</div></div>`:'';})()}${(()=>{const mS=missionsSemFor(me,today);return mS.length?`<div class="ac-obj ac-objsem">📅 <b>Objectif de la semaine</b> · ${esc(missionsTxt(mS))}<div class="eq-s">${mS.map(m=>esc(m.label)+' <span class="hint">('+hTxt(m.h)+' sur la semaine'+(m.team?' · équipe '+esc(m.team):'')+')</span>'+(objOnPlan(m)?' <b>'+esc(objPlanTxt(Object.assign({_site:m.site},m)))+'</b>':'')+(m.done?' <b style="color:#15673a">✓ fait</b>':'')).join(' · ')}</div></div>`:'';})() /* 09/12 (lot D) : l'objectif de la semaine de son équipe */}
        <div class="eq-acts" style="margin:6px 0 0"><button class="btn primary" data-act="opensite" data-v="${esc(i)}">Ouvrir ${ids.length>1?esc(c.ville||c.nom):'le chantier'}</button>${ids.slice(1).map(x=>`<button class="btn" data-act="opensite" data-v="${esc(x)}">Ouvrir ${esc(site(x).ville||site(x).nom)}</button>`).join('')}</div></div></section>`;}
  const stats=[];let kick='',titre='',primary='';
  if(t==='rh'){const al=alertesHab(DATA.personnes,0);stats.push(['bad',al.filter(x=>x.etat==='expiree').length,'expirée'+(al.filter(x=>x.etat==='expiree').length>1?'s':'')],['',al.length,'échéances'],['',DATA.personnes.filter(p=>p.active).length,'personnes']);kick='RH · semaine '+numSemaine(today);titre=al.length+' échéance'+(al.length>1?'s':'')+' d\'habilitation';primary=`<button class="btn primary" data-act="tabgo" data-v="entreprise">Annuaire</button><button class="btn" data-act="go" data-v="habs">Habilitations</button>`;}
  else{const P0=perim(me);const mine=P0.k!=='secteur'&&mesSites(me).length?mesSites(me):DATA.chantiers.filter(c=>!c.bureau&&P0.site(c.id));const gens=plGens().filter(p=>P0.k!=='secteur'||P0.pers(p.id));const js=semaineDe(0); /* 23/12 : son périmètre */const placed=gens.filter(p=>js.some(d=>planDe(p.id,d).length)).length;const nV=ptsAValider(me).length;
    stats.push([placed<gens.length?'bad':'ok',placed+'/'+gens.length,'placés cette semaine'],[nV?'warn':'',nV,'pointages à valider'],['',mine.length,'chantier'+(mine.length>1?'s':'')]);kick=(t==='direction'?'SCR':'Ta semaine')+' · S'+numSemaine(today)+(secteurDe(me)?' · '+(SECTEURS[secteurDe(me)]||secteurDe(me)):'');titre=mine.length+' chantier'+(mine.length>1?'s':'')+', '+placed+' personne'+(placed>1?'s':'')+' sur le terrain';
    primary=`<button class="btn primary" data-act="tabgo" data-v="expl">Pilotage</button><button class="btn" data-act="tabgo" data-v="sites">Mes chantiers</button>`;}
  return `<section class="ac-hero" style="background:${t==='rh'?'#fff4d6':'#fdebe3'}"><div class="fig"><span class="figin">${kit?avatarSVG(avM(me,'travail').cfg,104):avatar(me,'eq-lg')}<i class="sol"></i></span></div>
    <div class="r"><span class="ac-kick">${esc(kick)}</span><div class="ac-site">${esc(titre)}</div><div class="ac-stats">${stats.map(x=>`<div class="ac-stat ${x[0]}"><b>${x[1]}</b><small>${x[2]}</small></div>`).join('')}</div><div class="eq-acts" style="margin:6px 0 0">${primary}</div></div></section>`;}
const TENUE_TXT={pluie:'tenue de pluie',chaud:'tenue légère',froid:'tenue chaude',frais:'tenue de travail'};
function spacesFor(me,leger){ /* 23/12 : leger = appelé pendant la préparation du contexte des modules → sans compteur (sinon le compteur du magasin redemande le contexte, sans fin) */const L=[{k:'sites',t:'Chantier',ic:SVG.pin,go:'sites',n:DATA.chantiers.filter(c=>!c.bureau).length||null}]; /* 31/10 (Ethan : « un onglet = un module ») : Chantier · Pilotage · Sécurité · Compagnon · Affaires · Flotte · Magasin · Équipe · Réglages */ /* 12/10 soir : mêmes noms que les six onglets (Chantiers · Équipes & heures · Sécurité · Moi · Commerce · Parc · Entreprise) */
  const okX=can(me,'planning.edit')||can(me,'pointage.validate')||can(me,'qse.manage');
  if(okX)L.push({k:'expl',t:'Pilotage',ic:SVG.cal,go:'expl',n:(NOTIFS.filter(x=>x.act&&(x.ic===ICO.check||x.ic===ICO.cal||x.ic===ICO.clock||x.ic===ICO.undo)).length+espaceAccidentsTodo().length)||null});
  /* 31/10 matin (Ethan : « sécurité, passe-le dans Pilotage ») : plus de tuile Sécurité — c'est une section du hub Pilotage ; ses accidents à traiter comptent dans la pastille de Pilotage */
  if(can(me,'pointage.self')||can(me,'team.view'))L.push({k:'moi',t:'Compagnon',ic:SVG.user,go:'espace',n:habsDe(me).filter(h=>h.etat!=='ok'&&h.etat!=='absente').length||null});
  if(can(me,'affaires.view')&&me.poste!=='visiteur'&&featOn('commerce'))L.push({k:'com',t:'Commerce',ic:SVG.pen,go:'commerce'}); /* 31/10 matin : Affaires → Commerce */
  if((can(me,'planning.edit')||can(me,'affaires.edit')||me.admin)&&me.poste!=='visiteur'&&A.moduleOn&&A.moduleOn('affaire')&&featOn('affaire'))L.push({k:'aff',t:'Affaire',ic:SVG.eur,go:'affaire'}); /* 31/10 matin : module Affaire (suivi financier) */
  if((can(me,'flotte.manage')||me.admin)&&me.poste!=='visiteur'&&featOn('parc'))L.push({k:'parc',t:'Flotte',ic:SVG.truck,go:'parc'});
  if((can(me,'mag.manage')||me.admin)&&me.poste!=='visiteur'&&featOn('magasin'))L.push({k:'mag',t:'Magasin',ic:SVG.box,go:'magasin'}); /* 31/10 : Magasin = son propre onglet */
  else if(!featOn('magasin')&&featOn('demandes')&&me.poste!=='visiteur'&&me.type!=='visiteur'&&(!A.moduleOn||A.moduleOn('magasin')||(A.magLite&&A.magLite())))L.push({k:'mag',t:'Magasin',ic:SVG.box,go:'magasin',n:leger?null:(()=>{const m=EXTS().find(x=>x.id==='dem');try{return (m&&m.magN&&m.magN(me,extCtx(me)))||null;}catch(e){return null;}})()}); /* 23/12 : les demandes de matériel, pour tout le monde */
  if(can(me,'team.view')&&me.poste!=='visiteur')L.push({k:'ent',t:'Équipe',ic:SVG.team,go:'entreprise'}); /* 13/10 (Ethan) : « Entreprise » → « SCR » — l'onglet de la boîte : notre équipe, nos documents, nos actus */
  if((can(me,'pointage.self')||can(me,'team.view'))&&me.poste!=='visiteur'&&EXTS().some(m=>m.id==='rh')&&(!A.moduleOn||A.moduleOn('rh'))&&featOn('rh'))L.push({k:'rh',t:'RH',ic:SVG.users,go:'rh'}); /* 10/11 soir (Ethan) : Tracé Ressources humaines = un module, son onglet — gestion pour la RH / le resp. d'exploitation, « mon dossier » pour les autres */
  /* 12/10 (Ethan) : plus de tuile Traceur à l'accueil — il s'ouvre depuis l'affaire (dessiner le projet) et depuis le chantier (modifier son réseau) */
  if(me.admin)L.push({k:'adm',t:'Réglages',ic:SVG.sld,go:'admin'});
  return L;}
const notifHTML=(x,i)=>`<button class="ac-notif ${x.sev}" data-act="notif" data-v="${i}"><span class="ic">${x.ic}<i class="nd"></i></span><span class="tx"><b>${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</span><span class="when">${esc(x.when||'')}</span><span class="chev">${CHEV}</span></button>`;
const ktHTML=(x,i)=>`<button class="ac-kt ${x.sev}" data-act="notif" data-v="${i}"><span class="ic">${x.ic}</span><span class="tx"><b>${esc(x.kl||x.t)}</b><small>${esc(x.kv||x.s||'')}</small>${x.wait?`<span class="ac-wait">⏳ on attend ${esc(x.wait)}</span>`:''}</span></button>`;
/* 23/12 (Ethan : « la demande de matériel doit être facile à trouver, pas dans Compagnon ») : un bouton sur l'accueil (demandes.js) */
const demAcc=me=>{const m=EXTS().find(x=>x.id==='dem');try{return m&&m.accueil&&!viewing()?m.accueil(me,extCtx(me)):'';}catch(e){console.warn(e);return '';}};
const extBanner=me=>EXTS().map(m=>{try{return (m.banner&&m.banner(me,extCtx(me)))||'';}catch(e){console.warn(e);return '';}}).join(''); /* 19/10 (QF) : carte NON bloquante d'un module en tête de l'accueil (bienvenue : documents à signer sous 7 jours) */
function vAccueil(me){NOTIFS=notifsFor(me);const A2=NOTIFS.map((x,i)=>[x,i]).filter(([x])=>x.act),K=NOTIFS.map((x,i)=>[x,i]).filter(([x])=>!x.act);const today=todayIso();
  const hello=`<h1 class="ac-hi">Bonjour ${esc(me.prenom)} 👋</h1><div class="ac-date">${esc(fJourLong(today))} · semaine ${numSemaine(today)}${secteurDe(me)?' · secteur '+esc(SECTEURS[secteurDe(me)]||secteurDe(me)):''}</div>`;
  const todoH=`<div class="ac-h"><b>À faire</b><span class="st ${A2.length?'or':'ok'}">${A2.length?A2.length+' action'+(A2.length>1?'s':'')+' attendue'+(A2.length>1?'s':'')+' de toi':'✓ à jour'}</span></div>
    ${A2.length?A2.map(([x,i])=>notifHTML(x,i)).join(''):'<div class="ac-empty">✓ Tu es à jour — rien n\'attend de toi.</div>'}`;
  const knowH=`<div class="ac-h"><b>À savoir</b><span>${K.length?'raccourcis · '+K.length:'rien de nouveau'}</span></div>
    ${K.length?`<div class="ac-kgrid">${K.map(([x,i])=>ktHTML(x,i)).join('')}</div>`:'<div class="eq-s" style="padding:2px">Rien de nouveau de ton côté.</div>'}`;
  const spacesH=`<div class="span"><div class="ac-h"><b>Espaces</b><span>selon ton poste</span></div><div class="ac-spaces">${spacesFor(me).map(x=>{const mi=icoMod(x.k,29);return `<button class="ac-tile t-${x.k}" data-act="tabgo" data-v="${x.go}">${x.n?`<span class="n">${x.n}</span>`:''}<span class="ic${mi?' trMod':''}">${mi||x.ic}</span><b>${esc(x.t)}</b></button>`;}).join('')}</div></div>`;
  const tailH=`<div class="span"><button class="btn block" data-act="accnew" style="border-color:#e9a1a1;margin-top:6px">⚠ Déclarer un accident ou un presque-accident</button></div>
    <p class="ac-foot">L'accueil s'adapte à ton poste et à tes droits. « À faire » = tout ce qui attend une action de toi ; « À savoir » = l'info sans geste à faire.</p>`;
  /* 07/11 nuit (Monde 3D, Labo, éteint par défaut) : « mon bureau » en 3D — mêmes notifications (mêmes data-act), la vue classique reste à un clic */
  const M3=m3dAccueil(me,{todo:A2,know:K,spaces:spacesFor(me),sem:numSemaine(today),side:{hello,bande:()=>{ptCss();return ptBande(me,{large:true});} /* 23/12 : le pointage est au même endroit avec le bureau 3D : au-dessus de la pièce */,pointer:()=>{ptCss();return ptBande(me,{large:true})+heroAccueil(me)+demAcc(me);},todoHTML:todoH,knowHTML:knowH}});
  if(M3&&M3.html)return `${extBanner(me)}${M3.html}`; /* 09/11 (Ethan) : accueil 3D = la pièce seule, grand écran — les espaces sont sur l'écran de gauche, « Déclarer un accident » est une puce de la scène (⚠ Accident), la vue classique les garde */
  return `${M3&&M3.top||''}${hello}
    ${extBanner(me)}<div class="ac-two"><div>${(ptCss(),ptBande(me,{large:true}))}${heroAccueil(me)}${demAcc(me)}</div><div>
    ${todoH}
    ${knowH}</div>
    ${spacesH}</div>
    ${tailH}`;}
const fJourLong=s=>{const d=D(s);return ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][d.getDay()]+' '+d.getDate()+' '+['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'][d.getMonth()]+' '+d.getFullYear();};
/* ── TABLEAU DE BORD DU CHANTIER (refonte ⑤) : l'état de CHAQUE module, lu dans la copie de l'appareil — ✓ complet · ! il manque un truc · ✗ bloquant · ○ pas commencé ── */
const DASH_DEF=[['plan','Plan d\'ensemble','📐','plan','Plan'],['soud','Soudures & contrôles','🎖','liste','Soudures'],['act','Activité de la semaine','🚩','plan','Activité'],['hydro','Hydraulique · épreuves','🌊','hydro','Hydraulique'],['phas','Tronçons','✂️','troncons','Tronçons'] /* 09/12 soir : le Phasage masqué, Tronçons le remplace (mêmes phases) */,['stock','Fournitures et stock','📦','fourniture','Fournitures et stock'],['ts','Modifications','✍️','ts','Modifications'] /* 23/12 : les noms des onglets */,['doe','DOE · photos','📷','export','DOE · photos'],['conv','Conversation & tâches','💬','conv','Conversation'],['qse','QSE · accueils','⛑️','qse','QSE'],['admin','Dossier administratif','🗂','admin','Dossier admin'],['eq','Équipe & planning','👥',null,'Équipe'],['pt','Pointages','⏱',null,'Pointages'],['undo','Annulations','↩','conv','Annulations'],['meteo','Météo','🌦',null,'Météo'],['vers','Versions & synchro','🔄','plan','Synchro'],['pts','Points de contrôle · photos','📍','points','Points']]; /* [clé, libellé, icône, onglet du chantier, libellé court (tuile)] */ /* 20/10 (lot PA) : pts */
function dashOf(net,me){const R={};const today=todayIso();const js=semaineDe(0);const name=A.userName?A.userName():nomC(me);const key=A.userKey?A.userKey():null;
  const JJ=jointsOf(net);const J=JJ.map(x=>x.j).filter(j=>!j.sst); /* 27/10 soir : les points SST ne sont pas des soudures */const charge=!!(net._lines||Array.isArray(net._rows)); /* 05/11 : relu du serveur = chargé */const c0=site(net.id);
  const st={};J.forEach(j=>{st[j.status||'a_souder']=(st[j.status||'a_souder']||0)+1;});const n=charge?J.length:(c0.soudures||0),soud=charge?(st.soudee||0)+(st.controlee||0)+(st.manchonnee||0):(c0.faites||0),ctrl=(st.controlee||0)+(st.manchonnee||0),manch=st.manchonnee||0,rep=st.a_reprendre||0;
  const ops=[];JJ.forEach(x=>jointOpsOf(x.j,x.dn).forEach(o=>ops.push(o)));const sem=ops.filter(o=>o.k===1&&js.includes(o.at.slice(0,10))).length,semM=ops.filter(o=>o.k===3&&js.includes(o.at.slice(0,10))).length;
  const upd=net.updated_at||(net.traceur&&net.traceur.savedAt)||null;
  R.plan={k:net.geo?'ok':'warn',v:[upd?'mis à jour '+whenOf(upd):'',net.geo?'calé sur la carte':'pas calé sur la carte'].filter(Boolean).join(' · '),s:net.geo?'':'géoréférencement à faire (👁 → Caler sur la carte) — météo par la ville en attendant',n:net.geo?0:1};
  R.soud=charge?{k:rep?'bad':(st.soudee||0)>0?'warn':soud?'ok':'off' /* 23/12 : 0 soudée sur 158 = pas commencé, pas ✓ */,v:n?soud+' / '+n+' soudées · '+ctrl+' contrôlées · '+manch+' manchonnées':'aucune soudure',s:(st.soudee?(st.soudee)+' à contrôler':'')+(rep?' · '+rep+' à reprendre':''),n:(st.soudee||0)+rep}:{k:soud?'ok':'off',v:n?soud+' / '+n+' soudées':'aucune soudure',s:'ouvre le chantier une fois pour charger les fiches (contrôles, reprises)'};
  R.act=charge?{k:sem?'ok':'off',v:sem+' soudure'+(sem>1?'s':'')+' cette semaine · '+semM+' manchon'+(semM>1?'s':''),s:n?Math.round(100*soud/n)+' % soudé':''}:{k:'off',v:'fiches pas chargées',s:'ouvre le chantier une fois'};
  const ex=(net.hydro&&net.hydro.exec)||{};const exK=Object.keys(ex);let okE=0,totE=0;exK.forEach(t=>Object.keys(ex[t]||{}).forEach(k=>{const r=ex[t][k];if(!r||typeof r!=='object')return;totE++;if(r.result==='ok')okE++;}));
  const hyP=net.hydro||{},hyE=Object.keys(hyP.prest||{}).filter(k=>hyP.prest[k]&&PREST_LABEL[k]).length,hyD=(Array.isArray(hyP.cal)?hyP.cal:[]).filter(c=>c&&c.d>=today).sort((a,b)=>String(a.d).localeCompare(String(b.d)))[0]; /* 23/12 : essais choisis, prochaine date (avant : « pas encore prévue » alors qu'une date était posée) */
  const hyT=hyD?'prochain : '+((CAL_OPS[hyD.op]||CAL_OPS.autre).short||'').toLowerCase()+' le '+hyD.d.slice(8,10)+'/'+hyD.d.slice(5,7):hyE?hyE+' essai'+(hyE>1?'s':'')+' à faire, sans date':'pas encore prévue';
  R.hydro={k:!totE?'off':okE===totE?'ok':'warn',v:totE?okE+' / '+totE+' épreuve'+(totE>1?'s':'')+' conforme'+(okE>1?'s':''):hyT,s:!totE&&manch>0?'des tronçons sont manchonnés : à programmer quand le planning le dira':'',n:0}; /* 12/10 (Ethan) : une épreuve pas encore prévue n'est pas une alerte */
  const ph=(net.phasage&&Array.isArray(net.phasage.phases)?net.phasage.phases:[]).filter(p=>p&&p.level==='exe'&&!p.deleted); /* 09/12 soir : les tronçons (phases d'exécution) */
  { /* 12/10 (Ethan) : « phasage ok mais on ne sait pas si c'est à jour » → on compare les soudures faites aux fenêtres de soudure de chaque phase (dates so) */
    const exe=ph.filter(p=>p.level==='exe'&&Array.isArray(p.tr)&&p.tr.length);const prog=exe.map(p=>{const W=JJ.filter(x=>p.tr.some(t=>t.line===x.l.id&&x.m!=null&&x.m>=Math.min(t.m0,t.m1)-0.2&&x.m<=Math.max(t.m0,t.m1)+0.2));const d=W.filter(x=>['soudee','controlee','manchonnee'].includes(x.j.status)).length;const so=(p.dates&&p.dates.so)||['',''];return {p,n:W.length,d,pct:W.length?Math.round(100*d/W.length):null,so0:so[0]||'',so1:so[1]||''};});
    const late=prog.filter(x=>x.so1&&x.so1<today&&x.pct!==null&&x.pct<100);const cur=prog.filter(x=>x.so0&&x.so0<=today&&(!x.so1||x.so1>=today));const dated=prog.filter(x=>x.so0||x.so1).length;
    R.phas={k:!ph.length?(soud>0?'bad':'off'):late.length?'bad':(exe.length&&!dated?'warn':'ok'),v:ph.length?ph.length+' tronçon'+(ph.length>1?'s':'')+(cur.length?' · en cours : '+cur.map(x=>(x.p.name||'tronçon')+(x.pct!==null?' '+x.pct+' % soudé':'')).join(', '):''):'pas encore découpé en tronçons',
      s:!ph.length?'pas de dates : impossible de mesurer le retard':late.length?late.length+' tronçon'+(late.length>1?'s':'')+' en retard sur la soudure : '+late.map(x=>(x.p.name||'tronçon')+' '+x.pct+' %').join(', '):(exe.length&&!dated?'tronçons sans dates de soudure : impossible de dire si c\'est à jour':''),n:!ph.length?1:late.length};}
  const sk=net.stock||{};const livs=Array.isArray(sk.livs)?sk.livs:[];const prev=livs.filter(l=>l&&l.status!=='ok');const sansBL=prev.filter(l=>!l.bl&&!(l.prevu&&l.prevu.length));
  const takes=Array.isArray(sk.takes)?sk.takes:[];const tkSem=takes.filter(t=>js.includes(String(t.at||'').slice(0,10))).length;const noTake=charge&&sem>0&&(sk.lots||[]).length>0&&tkSem<sem; /* 12/10 (Ethan) : les gars disent-ils dans quel stock ils ont pris ? */
  R.stock={k:sansBL.length?'bad':(noTake||prev.length)?'warn':livs.length?'ok':'off',v:!livs.length&&!(sk.zones||[]).length?'aucune livraison':(Array.isArray(sk.zones)?sk.zones.length:0)+' zone'+((sk.zones||[]).length>1?'s':'')+' · '+livs.length+' livraison'+(livs.length>1?'s':'')+(prev.length?' · '+prev.length+' attendue'+(prev.length>1?'s':''):'')+(charge&&(sk.lots||[]).length?' · prélèvements : '+tkSem+' pour '+sem+' soudure'+(sem>1?'s':'')+' cette semaine':''),s:sansBL.length?'livraison prévue sans BL importé : réception impossible à pointer':noTake?'des soudures pointées sans prélèvement déclaré au stock':prev.length?'à pointer à l\'arrivée du camion':'',n:prev.length+(noTake?1:0)};
  const ts=(net.ts&&Array.isArray(net.ts.items)?net.ts.items:[]);const tsP=ts.filter(x=>x.etat==='propose').length;const mo=(net.modifs&&Array.isArray(net.modifs.items)?net.modifs.items:[]).filter(m=>m&&!m.deleted),moT=mo.filter(m=>modEstTS(m.etat)),moS=moT.filter(m=>!String(m.devis||'').trim()).length; /* 23/12 : les modifs déclarées (l'onglet d'aujourd'hui) ; les anciens TS seulement s'il n'y en a pas */
  R.ts=mo.length?{k:moS?'warn':'ok',v:mo.length+' modif'+(mo.length>1?'s':'')+' · '+moT.length+' TS',s:moS?moS+' TS sans numéro de devis':'',n:moS}:{k:tsP?'warn':'ok',v:ts.length?ts.length+' TS · '+ts.filter(x=>x.etat==='valide').length+' validé'+(ts.filter(x=>x.etat==='valide').length>1?'s':''):'aucune modif',s:tsP?tsP+' à qualifier':'',n:tsP};
  const sansPhoto=J.filter(j=>j.steps&&j.steps[1]&&j.steps[1].done&&!(j.steps[1].photos&&j.steps[1].photos.length)).length;R.doe=charge?{k:sansPhoto?'warn':soud?'ok':'off',v:soud?Math.round(100*(soud-sansPhoto)/soud)+' % des soudures avec photo':'rien à exporter',s:sansPhoto?sansPhoto+' soudure'+(sansPhoto>1?'s':'')+' sans photo':'',n:sansPhoto}:{k:'off',v:'fiches pas chargées',s:'ouvre le chantier une fois'};
  const seen=A.seen?A.seen(net.id):'';const M=liveMsgs(net);const U=M.filter(m=>m.by!==name&&(m.at||'')>seen).length,T=M.filter(m=>m.kind==='task'&&m.task&&!m.task.done).length;R.conv={k:U?'warn':'ok',v:U+' non lu'+(U>1?'s':'')+' · '+T+' tâche'+(T>1?'s':'')+' ouverte'+(T>1?'s':''),s:M.length?'dernier : '+(M[M.length-1].by||'')+' · '+whenOf(M[M.length-1].at):'',n:U};
  const docs=(net.qse&&Array.isArray(net.qse.docs)?net.qse.docs:[]).filter(d0=>d0&&!d0.deleted&&d0.type!=='tranchee'&&d0.type!=='tranchee_cfg' /* 17/12 soir : tranchées (PV avec le terrassier), pas des documents QSE */);const req=docs.filter(qseReq);const moi=req.filter(d0=>!qseSigned(d0,name,key)).length;const ctl=(net.qse&&Array.isArray(net.qse.controles)?net.qse.controles:[]).filter(x=>x&&!x.deleted);const lastC=ctl[ctl.length-1];const ncN=lastC?Object.values(lastC.items||{}).filter(x=>x.e==='NC').length:0;
  R.qse={k:moi&&can(me,'qse.sign')?'bad':ncN?'warn':req.length?'ok':'off',v:(docs.length?docs.length+' document'+(docs.length>1?'s':'')+' · '+req.length+' à émarger':'aucun document')+(lastC?' · contrôle '+fDate(String(lastC.at).slice(0,10))+' : '+ncN+' NC':''),s:moi&&can(me,'qse.sign')?moi+' pas signé par toi':ncN?ncN+' non-conformité'+(ncN>1?'s':'')+' à traiter':'',n:moi||ncN};
  const ad=(net.admin&&Array.isArray(net.admin.docs)?net.admin.docs:[]);R.admin=dossierDash(net); /* 31/10 (lot DX) : « 5 / 8 pièces obligatoires · manquent : … » (dossier.js) — avant : « N pièces » / « aucune pièce » */
  const c=site(net.id);const eqJ=DATA.personnes.filter(p=>planDe(p.id,today).includes(net.id));R.eq={k:c.chef?'ok':'warn',v:eqJ.length+' aujourd\'hui'+(c.chef?' · chef '+esc(pers(c.chef).prenom):' · pas de chef désigné'),s:c.conducteur?'conducteur '+nomC(pers(c.conducteur)):'',n:c.chef?0:1};
  const V=DATA.pointages.filter(x=>x.site===net.id&&ptMine(x,me)&&aValider(x,me)).length;R.pt={k:V?'warn':'ok',v:V?V+' à valider':'à jour',s:'',n:V};
  const pend=M.filter(m=>m.kind==='undo'&&m.undo&&m.undo.status==='pending').length;R.undo={k:pend?'warn':'ok',v:pend?pend+' demande'+(pend>1?'s':''):'aucune demande',s:'',n:pend};
  const mt=meteoDe(net.id,today),mt2=meteoDe(net.id,iso(new Date(D(today).getTime()+864e5)));R.meteo={k:mt?'ok':'off',v:mt?METEO[mt.k][1]+' '+mt.t+' °C'+(mt2?' · demain '+METEO[mt2.k][1].toLowerCase():''):'pas de prévision',s:mt?'':'ville ou calage carte à renseigner'};
  R.vers={k:'ok',v:upd?'dernière écriture '+whenOf(upd):'jamais enregistré',s:net.sent===false?'copie pas encore envoyée':''};
  try{R.pts=ptseqDash(net);}catch(e){R.pts={k:'off',v:'—',s:'',n:0};} /* 20/10 (lot PA) : vannes sans état, points sans photo (éteint tant qu'aucun constat) */
  R.$={charge,n,soud}; /* avancement lu dans les fiches quand elles sont chargées (sinon la méta du serveur) */
  return R;}
function vDash(id,me){const nets=netsLocal();const net=nets.find(n=>n.id===id);const c=site(id);
  if(!net)return `<button class="ac-back" data-act="xsub" data-v="chantiers">‹ Mes chantiers</button><h2 class="vt">${esc(c.nom)}</h2><div class="card"><div class="eq-s">Ce chantier n'est pas chargé sur cet appareil : ouvre-le une fois (il se télécharge), le tableau de bord se remplira.</div><div class="eq-acts"><button class="btn primary" data-act="opensite" data-v="${esc(id)}">Ouvrir le chantier</button></div></div>`;
  const D=dashOf(net,me);const bad=DASH_DEF.filter(x=>D[x[0]].k==='bad'),warn=DASH_DEF.filter(x=>D[x[0]].k==='warn'),ok=DASH_DEF.filter(x=>D[x[0]].k==='ok').length;const nb=D.$.charge?D.$.n:(c.soudures||0),fa=D.$.charge?D.$.soud:(c.faites||0);const pc=nb?Math.round(100*fa/nb):0;
  const chk=k=>k==='ok'?'<span class="ac-chk ok" title="complet">✓</span>':k==='warn'?'<span class="ac-chk warn" title="il manque quelque chose">!</span>':k==='bad'?'<span class="ac-chk bad" title="bloquant">✗</span>':'<span class="ac-chk off" title="pas commencé">○</span>';
  const goTab=x=>x[3]?`data-act="opensite" data-v="${esc(id)}|${x[3]}"`:x[0]==='eq'?`data-act="xsub" data-v="orga"`:x[0]==='pt'?`data-act="xsub" data-v="valid"`:`data-act="opensite" data-v="${esc(id)}"`;
  const al=x=>`<button class="ac-notif ${D[x[0]].k}" ${goTab(x)}><span class="ic">${x[2]}</span><span class="tx"><b>${esc(x[1])} — ${esc(D[x[0]].v)}</b>${D[x[0]].s?`<small>${esc(D[x[0]].s)}</small>`:''}</span>${chk(D[x[0]].k)}</button>`;
  const tile=x=>{const d=D[x[0]];return `<button class="ac-kt ac-dk ${d.k==='off'?'':d.k}" ${goTab(x)}><span class="ic">${x[2]}</span><span class="tx"><b>${esc(x[4]||x[1])}${d.n?` <span class="ac-n ${d.k==='bad'?'bad':''}" style="min-width:18px;height:18px;font-size:10.5px">${d.n}</span>`:''}</b><small>${esc(d.v)}</small></span>${chk(d.k)}</button>`;};
  return `<button class="ac-back" data-act="xsub" data-v="chantiers">‹ Mes chantiers</button><h2 class="vt">${esc(c.nom)} <span class="hint">· ${esc(c.ville||'')}${c.secteur?' · '+esc(SECTEURS[c.secteur]||c.secteur):''}</span></h2>
    <div class="card"><div class="ac-stats"><div class="ac-stat ${pc>=100?'ok':''}" style="background:var(--page)"><b>${pc} %</b><small>soudé · ${fa} / ${nb}</small></div><div class="ac-stat ${bad.length?'bad':''}" style="background:var(--page)"><b>${bad.length}</b><small>bloquant${bad.length>1?'s':''}</small></div><div class="ac-stat ok" style="background:var(--page)"><b>${ok} / ${DASH_DEF.length}</b><small>✓ complets</small></div></div>
      <div class="eq-prog" style="margin-top:10px"><i style="width:${pc}%"></i></div>
      <div class="eq-acts" style="margin:10px 0 0"><button class="btn primary" data-act="opensite" data-v="${esc(id)}|bureau">Ouvrir le bureau du chantier</button><button class="btn" data-act="opensite" data-v="${esc(id)}">Plan d'ensemble</button><button class="btn" data-act="opensite" data-v="${esc(id)}|conv">Conversation${D.conv.n?' · '+D.conv.n:''}</button></div></div>
    ${bad.length||warn.length?`<div class="ac-h"><b>Ce qui coince</b><span>${bad.length} bloquant${bad.length>1?'s':''} · ${warn.length} à surveiller</span></div>${bad.map(al).join('')}${warn.map(al).join('')}`:'<div class="ac-empty">✓ Rien ne coince sur ce chantier.</div>'}
    <div class="ac-h"><b>Checklist</b><span>✓ complet · ! manque · ✗ bloquant · ○ pas commencé</span></div><div class="ac-kgrid">${DASH_DEF.map(tile).join('')}</div>
    <div class="hint" style="margin-top:10px">Chaque case lit l'état réel du module dans la copie du chantier sur cet appareil. Rien à saisir.</div>`;}
/* ── OBJECTIFS DE LA JOURNÉE (refonte ④, nuit 09→10/10) : missions en heures estimées posées par le chef de chantier / conducteur, par chantier et par jour.
   Règle d'Ethan : « ce n'est pas un plafond, je veux ça en temps d'heures » — l'objectif se lit sur l'accueil des gars, se retrouve EN FACE du pointage à la validation,
   et reste tracé jusqu'au rapport du responsable d'exploitation. Un déchargement est une mission comme une autre. Enregistré dans sites.data.missions (fusion par jour). ── */
const MTYPES=[['soud','Soudures','🎖'],['manch','Manchonnage','🧪'],['dh','Fils DH · contrôles','🔌'],['dech','Déchargement','🚚'],['pose','Terrassement · pose','🚜'],['hydro','Essai hydraulique','🌊'],['prep','Préparation · base vie','🏕'],['autre','Autre','📝']];
const mtype=k=>MTYPES.find(x=>x[0]===k)||MTYPES[MTYPES.length-1];
const missionsOf=(net,day)=>(net&&net.missions&&Array.isArray(net.missions[day])?net.missions[day]:[]).filter(m=>m&&!m.deleted);
/* 09/12 (lot D, Ethan : « les objectifs d'équipe, pouvoir poser un objectif à la semaine aussi ») : un objectif de la SEMAINE est rangé sous la clé « S2026-W50 » de
   net.missions (même enregistrement, même synchro, même pose sur le plan que les jours) ; les écrans du jour ne le voient pas, il a sa propre place (Objectifs, Compagnon, Production) */
const SEMK=d=>'S'+weekKey(d);export const espaceSemKey=d=>SEMK(d);
const missionsSemOf=(net,day)=>missionsOf(net,SEMK(day));
const missionsSemFor=(me,day)=>{const out=[];planDe(me.id,day).forEach(id=>{const net=netOf(id)||(A.missionsSrv?A.missionsSrv(id):null);missionsSemOf(net,day).forEach(m=>{if(espaceMissionFor(m,me.id,id,day))out.push(Object.assign({site:id,sem:true},m));});});return out;};
const netOf=id=>netsLocal().find(n=>n.id===id)||null;
const ficheDe=id=>{const n=netOf(id);return (n&&n.fiche)||{};};
/* 07/12 (Ethan, Word du 04/12 soir, L22 : « le planning, il faudrait faire plus joli, et les adresses de chantier ? les équipes classées par chantier ») — l'adresse d'un chantier :
   celle de sa fiche (⚙ du planning, « Adresse du chantier »), sinon sa ville ; le lien carte : l'adresse, sinon ses coordonnées */
const adrChantier=id=>{const c=site(id)||{};const f=ficheDe(id)||{};return String(f.adresse||'').trim()||String(c.ville||'').trim();};
const carteHref=id=>{const c=site(id)||{};const f=ficheDe(id)||{};const a=String(f.adresse||'').trim();if(a)return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a+(c.ville&&!a.toLowerCase().includes(String(c.ville).toLowerCase())?', '+c.ville:''));const ll=c.ll;if(Array.isArray(ll)&&isFinite(+ll[0])&&isFinite(+ll[1]))return 'https://www.google.com/maps/search/?api=1&query='+(+ll[0]).toFixed(5)+','+(+ll[1]).toFixed(5);return c.ville?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.ville):'';};
const missionsFor=(me,day)=>{const out=[];planDe(me.id,day).forEach(id=>{const net=netOf(id)||(A.missionsSrv?A.missionsSrv(id):null); /* 14/10 nuit (inter) : chantier pas encore sur cet appareil → objectifs lus au serveur (rafraîchissement léger), sinon l'objectif posé par le chef n'arrivait jamais sur l'accueil */missionsOf(net,day).forEach(m=>{if(espaceMissionFor(m,me.id,id,day))out.push(Object.assign({site:id,siteNom:site(id).nom},m));});});return out;};
const hTxt=h=>{h=+h||0;const H=Math.floor(h),m=Math.round((h-H)*60);return m?H+' h '+String(m).padStart(2,'0'):H+' h';};
function missionsTxt(ms){if(!ms.length)return '';const h=ms.reduce((a,m)=>a+(+m.h||0),0);return ms.length+' mission'+(ms.length>1?'s':'')+' · '+hTxt(h)+' estimées';}
/* ── GRANDS DÉPLACEMENTS (livret SCR § 2.7) : distance domicile (ville de l'adresse RH) → chantier (coordonnées ou ville), 4 cas, semaine type ── */
/* 13/10 (f) — cas de déplacement FORCÉ (« certains gars ont toujours le même cas, peu importe la distance ») : registre « gdx », id « force|<personne> », posé par les RH ;
   il s'applique partout où le cas est calculé (planning, accords, navettes) ; la mention « forcé » ne se montre qu'au gérant, à la direction, aux RH */
const gdForce=pid=>{const x=regGet('gdx','force|'+pid);return x&&!x.deleted&&+x.cas>=1&&+x.cas<=4?x:null;};
/* 19/11 nuit (Ethan : « pour les adresses à vérifier, laisse la possibilité de mettre une saisie si certains ne sont pas concernés par le régime de grand déplacement ») :
   « non concerné » = le cas 1 forcé (aucune indemnité de déplacement), marqué nc → la personne sort des « Adresses à vérifier ». Même registre, même droit (RH « modifier »). */
const gdNC=pid=>{const f=gdForce(pid);return f&&f.nc?f:null;};
function gdOf(p,siteId){const g=gdDist(p,siteId);const f=p&&gdForce(p.id);if(!f)return g;return Object.assign({},g.ok?g:{km:null,min:null},{ok:true,cas:GD_CAS[+f.cas-1],force:true,nc:!!f.nc,forceNote:f.note||'',why:undefined});}
const gdKm=g=>g&&g.km!==null&&g.km!==undefined?'~'+g.km+' km':'';
const gdForceTag=(g,me)=>g&&g.force&&rhVoir(me)?(g.nc?` <span class="eq-tag" data-gdnc="1" title="Non concerné par le grand déplacement${g.forceNote?' : '+esc(g.forceNote):''} — posé par les RH">non concerné</span>`:` <span class="eq-tag warn" title="Cas forcé par les RH${g.forceNote?' : '+esc(g.forceNote):''} — visible du gérant, de la direction et des RH">forcé</span>`):'';
function gdDist(p,siteId){const c=site(siteId);if(!p||!p.adresse||!p.adresse.ville)return {ok:false,why:'adresse du domicile inconnue (fiche RH)'};const k=addrKey(p.adresse);const home=GEOCODE[k];const sll=c.ll||(c.ville?GEOCODE[String(c.ville).trim().toLowerCase()]:null);
  if(home===undefined||(!c.ll&&c.ville&&sll===undefined)){gdEnsure([home===undefined?{adr:p.adresse}:null,(!c.ll&&c.ville&&sll===undefined)?c.ville:null].filter(Boolean));const tk=home===undefined?addrKey(p.adresse):String(c.ville||'').trim().toLowerCase();return {ok:false,why:navigator.onLine===false?'localisation impossible hors connexion':GD_TRIED[tk]&&Date.now()-GD_TRIED[tk]>8000?'localisation impossible pour l\'instant (service de géocodage injoignable) — réessai automatique dans 10 min':'localisation en cours…'};}
  if(!home||!sll)return {ok:false,why:!home?'ville du domicile introuvable ('+(p.adresse.cp?p.adresse.cp+' ':'')+p.adresse.ville+') — vérifie le code postal et la ville dans la fiche':'chantier sans ville ni calage'};
  const kmVol=distLL(home[0],home[1],sll[0],sll[1])/1000;const cas=gdCase(kmVol);return {ok:true,km:kmRoute(kmVol),min:minutesRoute(kmVol),cas};}
let gdT=null;const GD_TRIED={};const GD_Q=[]; /* villes déjà tentées (échec réseau) : on réessaie au plus toutes les 10 min, jamais de boucle de rendu hors connexion */
/* 13/10 (corrigé — une des causes de « plusieurs adresses ne fonctionnent pas ») : chaque appel annulait le lot précédent (clearTimeout) alors que ses adresses étaient déjà
   marquées « tentées » → seules celles du DERNIER appel étaient cherchées, les autres restaient « localisation en cours… » 10 min. Désormais une file : tout est cherché, une fois. */
const gdKeyOf=v=>v&&v.adr?addrKey(v.adr):String(v||'').trim().toLowerCase();
function gdEnsure(items){const now=Date.now();items.forEach(v=>{const k=gdKeyOf(v);if(!k||(k in GEOCODE)||(GD_TRIED[k]&&now-GD_TRIED[k]<600e3)||GD_Q.some(q=>gdKeyOf(q)===k))return;GD_Q.push(v);});if(!GD_Q.length||gdT)return;
  gdT=setTimeout(async()=>{let got=0;try{while(GD_Q.length){const v=GD_Q.shift();const k=gdKeyOf(v);GD_TRIED[k]=Date.now();try{const r=v&&v.adr?await geocodeAddr(v.adr):await geocode(v);if((r!==null&&r!==undefined)||(k in GEOCODE))got++;}catch(e){}}}finally{gdT=null;}if(got&&ROOT&&document.contains(ROOT))render();},200);} /* 13/10 : adresse = code postal + ville (homonymes, villes en majuscules sans tirets) */
/* 24/11 (Ethan : « pourquoi je n'ai rien en GD S47 alors que les gars ont travaillé ? ») — le grand déplacement ne lisait que le PLANNING : une semaine pointée mais pas
   (ou autrement) planifiée ne donnait rien. Désormais, jour par jour : le chantier POINTÉ d'abord (le plus d'heures en tête si deux chantiers dans la journée),
   le planning ensuite (jour à venir, ou pas de pointage). Un pointage sans chantier connu ne change rien : on garde le planning de ce jour-là. */
const gdPtIds=(p,d)=>{const x=ptIdx(p.id,d);if(!x)return null;const c=calc(x);if(!(c.total>0))return null;const ok=id=>!!id&&!site(id).stub;
  const L=(c.parSite||[]).filter(o=>ok(o.site)).sort((a,b)=>b.min-a.min).map(o=>o.site);return L.length?L:(ok(x.site)?[x.site]:null);};
const gdJourIds=(p,d)=>{const wd=D(d).getDay();if(wd===0||wd===6)return [];return gdPtIds(p,d)||planDe(p.id,d);};
const gdMainOf=(p,js)=>{const jours=js.map(d=>gdJourIds(p,d));const ids=[...new Set(jours.flat())];if(!ids.length)return null;return {jours,ids,main:ids.map(id=>({id,n:jours.filter(x=>x.includes(id)).length})).sort((a,b)=>b.n-a.n)[0].id};};
const gdxOf=(pid,wk)=>{const x=regGet('gdx',pid+'|'+wk);return x&&!x.deleted&&typeof x.detente==='boolean'?x:null;}; /* exception posée par l'encadrement : {detente:true|false, note} */
/* 12/10 : position dans le cycle de la personne = semaines consécutives AVANT celle-ci en déplacement du même cas (jusqu'à 8 en arrière) ; une détente prise remet à zéro */
/* 13/10 (corrigé) : rang = nombre L de semaines d'affilée AVANT celle-ci en déplacement du même cas, modulo le cycle (1re semaine = 0, la dernière du cycle = détente).
   Une exception « détente » à la semaine W-i relance le cycle après elle ((i-1) mod N) ; « pas de détente » la remet à 0 (i mod N).
   L'ancienne version s'arrêtait dès N semaines comptées : après le premier cycle, plus aucune détente. Départ au-delà de 26 semaines : rythme calé sur le calendrier. */
const GD_SCAN=26;const absWeek=md=>Math.round((D(md)-D('2024-01-01'))/(7*864e5));
function gdCycleIdx(p,week,casN){const N=GD_CYCLE[casN];if(!N)return 0;for(let i=1;i<=GD_SCAN;i++){const js=semaineDe((week||0)-i);const m=gdMainOf(p,js);if(!m)return (i-1)%N;const g=gdOf(p,m.main);if(!g.ok||g.cas.n!==casN)return (i-1)%N;const x=gdxOf(p.id,weekKey(js[0]));if(x&&x.detente===true)return (i-1)%N;if(x&&x.detente===false)return i%N;}return ((absWeek(semaineDe(week||0)[0])%N)+N)%N;}
/* 13/10 soir : jours TRAVAILLÉS (un férié ne l'est que s'il est planifié exprès ce jour-là) ; fin de semaine au domicile ; semaine suivante sans lui (congé) */
const gdPlanExpr=(p,d)=>!!(DATA.planning[p.id]&&Array.isArray(DATA.planning[p.id][d])&&DATA.planning[p.id][d].length);
const gdWorked=(p,js,jours)=>jours.map((x2,i)=>x2.length>0&&!(isFerie(js[i])&&!gdPlanExpr(p,js[i])&&!gdPtIds(p,js[i]))); /* 24/11 : un férié POINTÉ est travaillé, planifié exprès ou non */
function gdNextAway(p,week){const js=semaineDe((week||0)+1);if(gdMainOf(p,js))return false;const P=PLANNING[weekKey(js[0])];return !!(P&&P.aff&&Object.keys(P.aff).some(k=>k!==p.id&&Object.values(P.aff[k]||{}).some(v=>Array.isArray(v)&&v.length)));} /* la semaine suivante est planifiée pour les autres, pas pour lui : il rentre */
function gdEndsHome(p,week){const js=semaineDe(week||0);const m=gdMainOf(p,js);if(!m)return true;const g=gdOf(p,m.main);if(!g.ok||g.cas.n<3)return true;const N=GD_CYCLE[g.cas.n]||1;const x=gdxOf(p.id,weekKey(js[0]));
  const idx=x&&x.detente===true?N-1:x&&x.detente===false?0:gdCycleIdx(p,week,g.cas.n);if(x?x.detente===true:idx===N-1)return true;const w=gdWorked(p,js,m.jours);const wd=[1,2,3,4,5].filter((d,i)=>w[i]);return !wd.length||wd[wd.length-1]<4||gdNextAway(p,week);}
function gdWeekOf(p,week){const js=semaineDe(week||0);const m=gdMainOf(p,js);if(!m)return null;const {jours,ids,main}=m;const g=gdOf(p,main);const wk=weekKey(js[0]);const x=g.ok?gdxOf(p.id,wk):null;
  const N=g.ok?(GD_CYCLE[g.cas.n]||1):1;const idx=g.ok?(x&&x.detente===true?gdDetenteIdx(g.cas):x&&x.detente===false?0:gdCycleIdx(p,week,g.cas.n)):0;const worked=gdWorked(p,js,jours);let semaine=null;
  if(g.ok){const arrival=g.cas.n<3?true:gdEndsHome(p,(week||0)-1);let ret=g.cas.n<3?true:(x?x.detente===true:idx===N-1);let why=g.cas.n<3?'':(x&&x.detente===true?'exception':ret?'cycle':'');if(g.cas.n>=3&&!ret&&gdNextAway(p,week||0)){ret=true;why='absence';}
    semaine=gdSemaine(g.cas,idx,worked,{arrival,ret,retWhy:why});}
  return {ids,main,g,semaine,jours:worked,js,wk,x};}
const gdAddD=(d,n)=>{const x=D(d);x.setDate(x.getDate()+n);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());};
const gdMonOf=d=>{const x=D(d);const wd=x.getDay();x.setDate(x.getDate()+(wd===0?1:1-wd));return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());}; /* lundi de la semaine GD d'un jour (le dimanche appartient à la semaine qui suit) */
const GD_JL=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
const gdRep=x=>(+x.L||0)+(+x.D||0)?'🍽'+((+x.L||0)+(+x.D||0)>1?'×2':x.L?' midi':' soir'):'';
function gdStrip(days){return `<div class="gd-strip">${days.map((x,i)=>`<span class="gd-sd${x.N||x.L||x.D?' on':''}"><b>${GD_JL[i]}</b><i>${x.N?'🌙':''}${gdRep(x)?'<br>'+gdRep(x):''}${x.ar?'<br>🚗½':''}</i></span>`).join('')}</div>`;}
function cDeplacement(me){const w=gdWeekOf(me,0);if(!w)return '';const c=site(w.main);
  if(!w.g.ok)return `<div class="card"><h3>🚗 Mon déplacement <span class="hint">· semaine ${numSemaine(w.js[0])}</span></h3><div class="eq-s">${esc(c.nom)} — ${esc(w.g.why)}</div></div>`;
  const cas=w.g.cas,s2=w.semaine;return `<div class="card"><h3>🚗 Mon déplacement <span class="hint">· semaine ${numSemaine(w.js[0])}</span></h3><div class="eq-big">${esc(c.nom)}${gdKm(w.g)?` · ${gdKm(w.g)} de chez toi <span class="hint">(~${w.g.min} min)</span>`:''}</div>
    <div class="eq-s" style="margin-top:4px"><b>Cas ${cas.n} · ${esc(cas.label)}</b> — ${esc(cas.crit)}</div><div class="eq-s">${esc(cas.prise)}</div>
    ${s2&&s2.cycle>1?`<div class="eq-s" style="margin-top:4px">${s2.detente?(s2.retWhy==='absence'?'<b style="color:#15673a">🏠 Retour à la maison</b> (pas planifié la semaine suivante)':'<b style="color:#15673a">🏠 Semaine de détente</b> : retour '+(cas.n===4?'jeudi':'vendredi')+' après le repas du midi'):'Semaine <b>'+(s2.idx+1)+' / '+s2.cycle+'</b> du cycle — détente dans '+(s2.cycle-1-s2.idx)+' semaine'+(s2.cycle-1-s2.idx>1?'s':'')+' (semaine '+numSemaine(semaineDe(s2.cycle-1-s2.idx)[0])+')'}${w.x?' · <span class="eq-tag">réglé par l\'encadrement</span>':' · <span class="eq-tag ok">automatique</span>'}${(()=>{const a=gdAccOf(me.id,w.wk);return a?' · <span class="eq-tag ok">✓ accordé</span>':'';})()}</div>`:''}
    ${s2&&cas.n>1?`<div class="eq-tiles" style="margin-top:6px"><div class="eq-tile"><b>${s2.nuits}</b><span class="eq-s">nuitée${s2.nuits>1?'s':''}</span></div><div class="eq-tile"><b>${s2.repas}</b><span class="eq-s">repas</span></div><div class="eq-tile"><b>${s2.eur} €</b><span class="eq-s">indemnité trajet (${s2.ar} A/R)</span></div></div>${s2.days?gdStrip(s2.days):''}<div class="hint">sur ${s2.jours} jour${s2.jours>1?'s':''} planifié${s2.jours>1?'s':''} cette semaine — 4 ou 5 jours : même forfait (dimanche soir → vendredi midi) ; trajet payé quand tu rentres (détente) — indicatif, les RH font foi</div>`:''}
    <div class="hint" style="margin-top:4px">${GD_RAPPELS[0]} ${GD_RAPPELS[1]}</div></div>`;}
/* ── 12/10 « COMPOSER MA SEMAINE » (Ethan : « composer ma semaine pour un encadrant relié avec Outlook ? ») : agenda de l'encadrant — visites de chantier, réunions,
   rendez-vous — à côté de ses chantiers planifiés ; export .ics (Outlook / Google / iPhone l'ouvrent directement). Registre « agenda », id = <personne>|<id>.
   Une synchronisation Outlook dans les deux sens demande Microsoft Graph (compte Azure de SCR, IT) : pas dans l'appli pour l'instant — l'import .ics d'abord. */
const AG_TYPES=[['visite','🏗 Visite de chantier','#fdebe3'],['reunion','👥 Réunion','#e8f0fb'],['rdv','🤝 Rendez-vous (client, fournisseur)','#e6f5ec'],['bureau','🗂 Bureau / dossier','#efeafb'],['autre','📌 Autre','#ececea']];
const agAll=me=>regAll('agenda').filter(e=>e&&e.p===me.id&&!e.deleted);
const agWeek=(me,js)=>agAll(me).filter(e=>js.includes(e.d)).sort((a,b)=>(a.d+(a.h0||'')).localeCompare(b.d+(b.h0||'')));
function agSave(me,e){const id=e.id||Date.now().toString(36)+Math.random().toString(36).slice(2,5);const demo=!String(me.id).includes('@');regSet('agenda',me.id+'|'+id,Object.assign({p:me.id,by:nomC(me),at:new Date().toISOString()},e,{id}),demo?{local:true}:undefined);return id;}
function agIcs(me,js,opts){opts=opts||{};const esc2=t=>String(t||'').replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');const dt=(d,h)=>d.replace(/-/g,'')+'T'+String(h||'08:00').replace(':','')+'00';const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SCR//TRACE agenda//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:TRACE · semaine '+numSemaine(js[0])];
  agWeek(me,js).filter(e=>!opts.only||e.id===opts.only).forEach(e=>{const c=e.site?site(e.site):null;const t=(AG_TYPES.find(x=>x[0]===e.type)||AG_TYPES[4])[1].replace(/^\S+\s/,'');L.push('BEGIN:VEVENT','UID:'+e.id+'@trace.scr','DTSTAMP:'+stamp,'DTSTART:'+dt(e.d,e.h0),'DTEND:'+dt(e.d,e.h1||e.h0),'SUMMARY:'+esc2((e.title||t)+(c?' — '+c.nom:'')),c?'LOCATION:'+esc2(c.nom+(c.ville?', '+c.ville:'')):'','DESCRIPTION:'+esc2(t+(e.note?'\n'+e.note:'')+'\nTRACE · SCR'),'END:VEVENT');});
  if(!opts.only)js.forEach(d=>planDe(me.id,d).forEach(id=>{const c=site(id);if(c.bureau)return;L.push('BEGIN:VEVENT','UID:plan-'+d+'-'+id+'-'+me.id+'@trace.scr','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d.replace(/-/g,''),'DTEND;VALUE=DATE:'+(()=>{const x=D(d);x.setDate(x.getDate()+1);return x.toISOString().slice(0,10).replace(/-/g,'');})(),'SUMMARY:'+esc2('Chantier '+c.nom),c.ville?'LOCATION:'+esc2(c.ville):'','TRANSP:TRANSPARENT','END:VEVENT');}));
  L.push('END:VCALENDAR');return L.filter(Boolean).join('\r\n')+'\r\n';}
/* 12/10 soir (Ethan) : « la hiérarchie a une vue dessus : le n+1 voit les plannings perso de tous ceux en dessous de lui ; la gérance tous ses encadrants, la direction pareil sauf entre eux ».
   Rang par poste ; on voit la semaine de toute personne de rang strictement inférieur (admin : tout le monde). */
const AG_RANK={gerant:6,dir_adjointe:5,dir_technique:5,resp_secteur:5,resp_operations:4,resp_exploitation:4,referent_dh:3,conducteur:3,chef:2,resp_rh:3,resp_admin_fin:3,resp_commercial:3,charge_affaires:2,resp_flotte:2};
const agRank=p=>AG_RANK[p.poste]||1;
function agPeopleBelow(me){const r=me.admin?99:agRank(me);if(r<=1)return [];return DATA.personnes.filter(p=>p.active&&p.id!==me.id&&p.poste!=='visiteur'&&agRank(p)<r).sort((a,b)=>agRank(b)-agRank(a)||nomC(a).localeCompare(nomC(b),'fr'));}
/* Import d'un calendrier Outlook (.ics exporté : Calendrier → Fichier → Enregistrer le calendrier) : les invitations et réunions remplissent la semaine ; dédoublonné par UID */
function agParseIcs(txt){const L=String(txt||'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n');const ev=[];let cur=null;const un=v=>String(v||'').replace(/\\n/g,' ').replace(/\\,/g,',').replace(/\;/g,';').replace(/\\\\/g,'\\').trim();
  const dt=v=>{const m=/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(v||'').trim());if(!m)return null;if(m[7]){const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)));return {d:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),h:m[4]!==undefined?pad(d.getHours())+':'+pad(d.getMinutes()):null};}return {d:m[1]+'-'+m[2]+'-'+m[3],h:m[4]!==undefined?m[4]+':'+m[5]:null};};
  L.forEach(line=>{if(line==='BEGIN:VEVENT'){cur={};return;}if(line==='END:VEVENT'){if(cur&&cur.start)ev.push(cur);cur=null;return;}if(!cur)return;const i=line.indexOf(':');if(i<0)return;const key=line.slice(0,i).split(';')[0].toUpperCase(),val=line.slice(i+1);
    if(key==='UID')cur.uid=val.trim();else if(key==='SUMMARY')cur.title=un(val);else if(key==='LOCATION')cur.loc=un(val);else if(key==='DESCRIPTION')cur.note=un(val).slice(0,200);else if(key==='DTSTART')cur.start=dt(val);else if(key==='DTEND')cur.end=dt(val);else if(key==='STATUS')cur.status=val.trim();});
  return ev.filter(e=>e.status!=='CANCELLED');}
function agImportIcs(me,txt){const ev=agParseIcs(txt);if(!ev.length)return {n:0,err:'aucun rendez-vous lisible dans ce fichier (.ics attendu)'};const mine=agAll(me);let n=0,upd=0;const today=todayIso();const lim=(()=>{const d=D(today);d.setDate(d.getDate()+70);return d.toISOString().slice(0,10);})();
  ev.forEach(e=>{const d0=e.start.d;if(d0<semaineDe(-1)[0]||d0>lim)return; /* de la semaine passée à +10 semaines */
    const site=(e.loc||e.title)?(DATA.chantiers.find(c=>!c.bureau&&[e.loc,e.title].some(t=>t&&(norm(t).includes(norm(c.nom))||(c.ville&&norm(t).includes(norm(c.ville))))))||null):null;
    const type=/visite|chantier/i.test(e.title||'')||site?'visite':/r[ée]union|point|comit|revue|réu/i.test(e.title||'')?'reunion':/rdv|rendez|client|fournisseur|logstor|renalia|isoplus/i.test(e.title||'')?'rdv':'reunion';
    const base={d:d0,h0:e.start.h||'',h1:e.end&&e.end.d===d0?(e.end.h||''):'',type,site:site?site.id:null,title:e.title||'',note:(e.loc&&!site?e.loc+(e.note?' · ':''):'')+(e.note||''),src:'outlook',uid:e.uid||''};
    const old=e.uid?mine.find(x=>x.uid===e.uid):null;if(old){agSave(me,Object.assign({},base,{id:old.id}));upd++;}else{agSave(me,base);n++;}});
  return {n,upd};}
const dhFR2=at=>{const d=new Date(at);return isNaN(d)?'':d.toLocaleDateString('fr-FR')+' '+String(d.getHours())+' h '+String(d.getMinutes()).padStart(2,'0');};
/* 12/10 soir (validé par Ethan) : synchro Outlook côté serveur — Edge Function « outlook-sync » (supabase/functions/outlook-sync) : lit le lien ICS publié (people.outlook.ics), écrit les lignes « agenda » de la personne */
let agSyncBusy=false;
async function agSync(me,silent){if(agSyncBusy)return;const ol=(PEOPLE[me.id]||{}).outlook||{};if(!ol.ics||!A.state.cloudUser||!A.sync.invokeFn)return;agSyncBusy=true;if(!silent)msg('⟳ Lecture de ton calendrier Outlook…');
  try{const r=await A.sync.invokeFn('outlook-sync',{});if(r.ok){await regReload('agenda');const x=PEOPLE[me.id]||(PEOPLE[me.id]={});x.outlook=Object.assign({},x.outlook,{lastAt:new Date().toISOString(),last:{n:r.n||0,upd:r.upd||0,total:r.total||0}});kvSet('trace:people',PEOPLE);render();if(!silent)msg('✓ Outlook synchronisé : '+(r.n||0)+' nouveau'+((r.n||0)>1?'x':'')+' · '+(r.upd||0)+' mis à jour'+(r.total!==undefined?' · '+r.total+' rendez-vous lus':''));}
    else{if(!silent)msg(r.missing?'La fonction serveur « outlook-sync » n\'est pas déployée (voir app/supabase/functions/outlook-sync)':'Synchro impossible : '+(r.error||''));}}catch(e){console.warn(e);if(!silent)msg('Synchro impossible');}
  agSyncBusy=false;}
function agAutoSync(me){const ol=(PEOPLE[me.id]||{}).outlook||{};if(!ol.ics)return;const last=Date.parse(ol.lastAt||'')||0;if(Date.now()-last<2*3600e3)return;agSync(me,true);}
/* ── 13/10 (Ethan : « un meilleur menu pour se déplacer de semaine en semaine, plus moderne ») : NAVIGATEUR DE SEMAINE partagé (Ma semaine, Production par équipe, Planning) —
   ‹ Semaine 41 · 5 – 9 oct. 2026 · cette semaine › ; pastilles des 5 jours (aujourd'hui en orange, points = ce qu'il y a ce jour-là, touche = aller au jour) ; « ↺ Cette semaine » dès qu'on s'éloigne ;
   glisser vers la gauche / la droite sur le navigateur ou sur les cartes des jours = semaine suivante / précédente (touchstart / touchend dans initEspace). Mêmes actions data-act=<act> data-v=<k> qu'avant. ── */
const MOIS_C=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
function weekNav(o){const k=o.k||0,js=o.js,act=o.act,today=todayIso();const d0=D(js[0]),d4=D(js[js.length-1]);
  const range=d0.getMonth()===d4.getMonth()?`${d0.getDate()} – ${d4.getDate()} ${MOIS_C[d4.getMonth()]} ${d4.getFullYear()}`:`${d0.getDate()} ${MOIS_C[d0.getMonth()]} – ${d4.getDate()} ${MOIS_C[d4.getMonth()]} ${d4.getFullYear()}`;
  const rel=k===0?'cette semaine':k===-1?'semaine passée':k===1?'semaine prochaine':k<0?`il y a ${-k} semaines`:`dans ${k} semaines`;const marks=o.marks||(()=>0);const JN=['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'];
  return `<div class="eq-wknav eq-wkswipe" data-wknav="${act}" data-k="${k}"><div class="eq-wkhead"><button class="eq-wkbtn" data-act="${act}" data-v="${k-1}" aria-label="Semaine précédente" title="Semaine précédente">‹</button><div class="eq-wktitle"><b>Semaine ${numSemaine(js[0])}</b><span>${range} · ${rel}</span></div><button class="eq-wkbtn" data-act="${act}" data-v="${k+1}" aria-label="Semaine suivante" title="Semaine suivante">›</button></div>
    <div class="eq-wkdays">${js.map((d,i)=>{const n=+marks(d)||0;const isT=d===today;return `<button class="eq-wkday${isT?' today':''}${d<today?' past':''}${o.day===d?' sel':''}"${o.dayAct?` data-act="${o.dayAct}" data-v="${d}"`:' disabled'} title="${esc(fJourLong(d))}${n?' · '+n:''}"><i>${JN[i]||''}</i><b>${+d.slice(8,10)}</b><em>${n>3?`<u>${n}</u>`:Array.from({length:n}).map(()=>'<s></s>').join('')}</em></button>`;}).join('')}</div>
    ${k!==0?`<div class="eq-wkfoot"><button class="chip" data-act="${act}" data-v="0">↺ Cette semaine</button></div>`:''}</div>`;}
function vAgenda(me){const k=S.agWeek||0,js=semaineDe(k),wk=weekKey(js[0]);ensureWeeks([wk]);const below=agPeopleBelow(me);const who=S.agWho&&below.find(p=>p.id===S.agWho)?pers(S.agWho):null;const own=!who;const me0=me;me=who||me; /* 12/10 : la hiérarchie regarde la semaine de ceux en dessous (lecture seule) */const E=agWeek(me,js);const nw=own?S.agNew:null;const mine=mesSites(me);const sect=mySecteur(me);
  const visited=new Set(E.filter(e=>e.type==='visite'&&e.site).map(e=>e.site));const aVisiter=mine.filter(c=>!visited.has(c.id)); /* mes chantiers sans visite cette semaine */
  const ligne=e=>{const T=AG_TYPES.find(x=>x[0]===e.type)||AG_TYPES[4];const c=e.site?site(e.site):null;return `<div class="eq-ag" style="border-left-color:${T[2]}"><span class="eq-agh">${e.h0?esc(e.h0.replace(/^0/,'').replace(':',' h '))+(e.h1?' – '+esc(e.h1.replace(/^0/,'').replace(':',' h ')):''):'journée'}</span><span class="eq-grow"><b>${esc(e.title||T[1].replace(/^\S+\s/,''))}</b>${e.src==='outlook'?' <span class="eq-tag" title="Importé d\'Outlook">Outlook</span>':''}${c?` <span class="eq-s">· ${esc(c.nom)}${c.ville?' · '+esc(c.ville):''}</span>`:''}${e.note?`<div class="eq-s">${esc(e.note)}</div>`:''}</span><span class="eq-agx">${c?`<button class="btn sm" data-act="opensite" data-v="${esc(c.id)}|bureau" title="Ouvrir le chantier">›</button>`:''}${own&&e.src!=='outlook'?`<button class="btn sm" data-act="agics1" data-v="${esc(e.id)}" title="Ajouter ce rendez-vous à Outlook (fichier .ics)">→ Outlook</button>`:''}${own?`<button class="btn sm" data-act="agrm" data-v="${esc(e.id)}" title="Retirer" style="color:#9b2c22">✕</button>`:''}</span></div>`;};
  const form=d=>`<div class="card eq-agform" id="ag-form"><div class="eq-2sel"><div><label class="f" style="margin-top:0">Quoi</label><select class="f" id="ag-type">${AG_TYPES.map(([v,t])=>`<option value="${v}"${(nw.type||'visite')===v?' selected':''}>${t}</option>`).join('')}</select></div><div><label class="f" style="margin-top:0">Chantier <span class="dim">(option)</span></label><select class="f" id="ag-site"><option value="">—</option>${DATA.chantiers.filter(c=>!c.bureau&&(!sect||!c.secteur||c.secteur===sect||mine.includes(c))).map(c=>`<option value="${esc(c.id)}"${nw.site===c.id?' selected':''}>${esc(c.nom)}${c.ville?' · '+esc(c.ville):''}</option>`).join('')}</select></div></div>
    <label class="f">Titre <span class="dim">(option)</span></label><input class="f" id="ag-title" value="${esc(nw.title||'')}" placeholder="ex. Réunion de chantier, point hebdo, RDV Logstor…" autocomplete="off">
    <div class="eq-2sel"><div><label class="f">Début</label><input class="f" id="ag-h0" type="time" value="${esc(nw.h0||'09:00')}"></div><div><label class="f">Fin</label><input class="f" id="ag-h1" type="time" value="${esc(nw.h1||'10:00')}"></div></div>
    <label class="f">Note <span class="dim">(option)</span></label><input class="f" id="ag-note" value="${esc(nw.note||'')}" placeholder="qui, quoi, à préparer…" autocomplete="off">
    <div class="eq-acts" style="margin:8px 0 0"><button class="btn primary" data-act="agok" data-v="${d}">Ajouter ${fJour(d)}</button><button class="btn" data-act="agx">Annuler</button></div></div>`;
  return `<h2 class="vt">${own?'Ma semaine':'Semaine de '+esc(nomC(me))} <span class="hint">· semaine ${numSemaine(js[0])} · du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])}${own?'':' · '+esc(poste(me).label)+' · lecture seule'}</span></h2>
    ${below.length?`<div class="card" style="padding:8px 12px"><label class="f" style="margin-top:0">👥 La semaine de <span class="dim">(ceux qui dépendent de toi)</span></label><select class="f" data-chg="agWho"><option value=""${own?' selected':''}>Moi — ${esc(nomC(me0))}</option>${below.map(p=>`<option value="${esc(p.id)}"${S.agWho===p.id?' selected':''}>${esc(nomC(p))} — ${esc(poste(p).label)}${agWeek(p,js).length?' · '+agWeek(p,js).length:''}</option>`).join('')}</select></div>`:''}
    ${weekNav({k,js,act:'agweek',dayAct:'agday',marks:d=>E.filter(e=>e.d===d).length+planDe(me.id,d).filter(id=>!site(id).bureau).length})}
    ${own?(()=>{const ol=(PEOPLE[me.id]||{}).outlook||{};const linked=!!ol.ics;return `<div class="card"><h3>🔗 Relié à Outlook <span class="hint">· ${linked?'calendrier publié · dernière synchro : '+(ol.lastAt?dhFR2(ol.lastAt):'jamais'):'pas encore'}</span></h3>
      ${linked?`<div class="eq-acts"><button class="btn primary" data-act="agsync">⟳ Synchroniser maintenant</button><button class="btn" data-act="aglink">Changer le lien</button><button class="btn" data-act="agunlink" style="color:#9b2c22">Délier</button></div><div class="hint" style="margin-top:6px">Le serveur lit ton calendrier publié (sans fichier) et remplit ta semaine : réunions, invitations, rendez-vous. Synchro automatique à l'ouverture de cette page (au plus toutes les 2 h) et sur le bouton.</div>`:`<div class="hint">Dans Outlook sur le web : ⚙ Paramètres → Calendrier → <b>Calendriers partagés</b> → <b>Publier un calendrier</b> → ton calendrier, « Peut afficher tous les détails » → Publier → copie le lien <b>ICS</b>. Colle-le ici : le serveur le lit et remplit ta semaine, sans fichier.</div><div class="eq-acts" style="margin-top:6px"><button class="btn primary" data-act="aglink">🔗 Coller mon lien de calendrier</button></div>`}</div>`;})():''}
    ${own?(()=>{const linked=!!((PEOPLE[me.id]||{}).outlook||{}).ics;return `<div class="card"><div class="eq-acts">${linked?'':`<label class="btn">⬆ Importer un fichier Outlook (.ics)<input type="file" accept=".ics,text/calendar" data-agimport style="display:none"></label>`}<button class="btn" data-act="agics" data-v="${k}" ${E.length||js.some(d=>planDe(me.id,d).length)?'':'disabled'}>⬇ Exporter la semaine vers Outlook (.ics)</button>${aVisiter.length?`<span class="eq-s">${aVisiter.length} de tes chantiers sans visite cette semaine : ${aVisiter.map(c=>esc(c.nom)).join(', ')}</span>`:mine.length?'<span class="eq-s">✓ Une visite prévue sur chacun de tes chantiers.</span>':''}</div>
      <div class="hint" style="margin-top:6px">${linked?`<b>Outlook → Tracé</b> : automatique (lien ci-dessus). <b>Tracé → Outlook</b> : ce que tu ajoutes ici avec ＋ reste dans ta semaine à côté des rendez-vous Outlook ; pour l'avoir aussi dans Outlook, « → Outlook » sur la ligne (un fichier .ics par rendez-vous : double-clic → Enregistrer et fermer) ou « Exporter la semaine ».`:`<b>Importer un fichier</b> (sans lien publié) : dans Outlook, Calendrier → Fichier → Enregistrer le calendrier → le .ics ici — dédoublonné, réimport possible. <b>Exporter</b> : le .ics s'ouvre dans Outlook, Google Agenda ou l'iPhone.`}</div></div>`;})():''}
    <div class="eq-agdays eq-wkzone">${js.map(d=>{const Ej=E.filter(e=>e.d===d);const sites=planDe(me.id,d).filter(id=>!site(id).bureau);const today=d===todayIso();return `<div class="card eq-agday${today?' today':''}" id="ag-d-${d}"><div class="eq-plhead"><span class="eq-grow"><span class="eq-big">${esc(fJourLong(d))}</span>${sites.length?`<span class="eq-s">📍 ${sites.map(id=>esc(site(id).nom)).join(' · ')}</span>`:''}</span>${!own||(nw&&nw.d===d)?'':`<button class="btn sm" data-act="agnew" data-v="${d}">＋</button>`}</div>
      ${Ej.map(ligne).join('')||(nw&&nw.d===d?'':'<div class="eq-s eq-plvide">'+(own?'Rien de prévu — ＋ pour ajouter':'Rien de prévu')+'</div>')}${nw&&nw.d===d?form(d):''}</div>`;}).join('')}</div>`;}
/* ── 12/10 soir : COMMERCE (onglet) ── */
/* 23/12 : périmètre du Commerce */
function affPerimDe(me){const P=perim(me);affPerim(P.k==='secteur'?s=>!s||s===P.sect||(P.sect==='sudest'&&s==='sud'):null);}
function vCommerce(me){affPerimDe(me);if(!featOn('commerce'))return `<h2 class="vt">Affaires</h2><div class="card muted">Option pas ouverte pour toi.</div>`;const sub=vSub(me);if(sub!==null)return sub;if(!can(me,'affaires.view'))return `<h2 class="vt">Affaires</h2><div class="card"><div class="eq-s">Pas d'accès aux affaires (droit « Affaires » du poste).</div></div>`;return ((affState()||{}).view==='list'?m3dTop('commerce',me):'')+affView(me,affCtx(me));}
/* ── 12/10 soir : PARC (onglet) — flotte, magasin, matériel ── */
function vParc(me){const sub=vSub(me);if(sub!==null)return sub;
  if(S.parcLock==='magasin'&&!featOn('magasin')){for(const m of EXT){if(!m.magLite)continue;try{const h=m.magLite(me,Object.assign(extCtx(me),{row:hubRow}));if(h!=null)return h;}catch(e){console.warn(e);}}} /* 10/12 : magasin SANS stock (demandes.js) */const magTab=(can(me,'mag.manage')||me.admin)&&featOn('magasin'); /* 31/10 (un onglet = un module) : le Magasin a son onglet quand la personne y a accès */let seg=S.parcLock==='magasin'?(S.parcSeg==='materiel'?'materiel':'magasin'):(S.parcSeg||(can(me,'mag.manage')&&!can(me,'flotte.manage')?'magasin':'flotte')); /* 14/10 nuit : le référent magasin arrive sur Magasin */if(S.parcLock!=='magasin'&&(magTab||seg==='materiel')&&seg!=='flotte')seg='flotte';const segs=S.parcLock==='magasin'?[['magasin',icoMod('magasin',17)+'Magasin'],['materiel','🔧 Matériel']]:(magTab?[]:featOn('magasin')?[['flotte',icoMod('flotte',17)+'Flotte'],['magasin',icoMod('magasin',17)+'Magasin']]:[]); /* 31/10 (Ethan : « le matériel, plutôt dans Magasin que dans Flotte ») : Matériel = une rubrique du Magasin ; Flotte = les véhicules */const bar=segs.length?`<div class="eq-filtres">${segs.map(([k,t])=>`<button class="chip${seg===k?' active':''}" data-act="parcseg" data-v="${k}">${t}</button>`).join('')}</div>`:'';
  const top3=seg==='magasin'&&(!S.parcLock||S.parcLock==='magasin')?m3dTop('magasin',me):''; /* 12/11 (Ethan : « enlève la vue 3D qui prend de la place en premier ») : plus de 3D en tête de Flotte — le parking 3D est dans le module, rubrique « Parking 3D » (flotte_donnees.js → parking3d) ; le Magasin garde la sienne */ /* 08/11 : Monde 3D (Labo) — parking de la flotte / rayons du magasin en tête */
  for(const m of EXT){if(!m.parcSeg)continue;try{const h=m.parcSeg(seg,me,extCtx(me),bar);if(h!=null)return top3+h;}catch(e){console.warn(e);}}
  if(seg==='flotte')return top3+(can(me,'flotte.manage')?bar+flotteView(flCtx(me)):`<h2 class="vt">Flotte</h2>`+bar+`<div class="card"><div class="eq-s">Pas d'accès à la flotte (droit « Flotte » du poste). Ton véhicule est dans Compagnon.</div></div>`);
  if(seg==='magasin')return `<h2 class="vt">Magasin <span class="hint">· à cadrer</span></h2>`+bar+`<div class="card"><h3>Pas encore là</h3><div class="eq-s">Le magasin (références, quantités, sorties vers les chantiers, retours, inventaire) se cadre avec le référent magasin avant de coder : ce qu'il tient aujourd'hui (Excel ?), ce qui sort le plus, qui sert. Le stock d'un chantier (livraisons, prélèvements) est déjà dans le chantier → Technique → Stock.</div></div>`;
  return `<h2 class="vt">Matériel <span class="hint">· à cadrer</span></h2>`+bar+`<div class="card"><h3>Pas encore là</h3><div class="eq-s">Matériel (postes à souder, groupes, outillage, engins) : affectation à une équipe / un chantier, contrôles périodiques, entretien, pannes — même logique que la flotte. À cadrer avec toi : la liste du matériel et ce qu'on veut suivre.</div></div>`;}
/* ── 12/10 soir : DÉCLARER UN ACCIDENT (v1 — champs à confirmer avec la RH) — registre « accident » ── */
const ACC_TYPES=[['accident','🚑 Accident du travail'],['presque','⚠ Presque-accident'],['soin','🩹 Soin bénin / premiers secours'],['trajet','🚗 Accident de trajet']];
const accidentsAll=()=>regAll('accident').filter(x=>x&&x.d).sort((a,b)=>String(b.d+(b.h||'')).localeCompare(String(a.d+(a.h||''))));
export const espaceAccidentsTodo=()=>accidentsAll().filter(x=>x.status!=='traite');
function vAccidents(me){const L=accidentsAll();const q=can(me,'qse.manage')||accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin;const mine=L.filter(x=>q||x.byKey===me.id||(x.who||[]).includes(me.id));
  const row=x=>{const T=ACC_TYPES.find(t=>t[0]===x.type)||ACC_TYPES[0];const c=x.site?site(x.site):null;return `<div class="card" style="${x.status==='traite'?'':'border-color:#e9a1a1'}"><div class="ac-h"><b>${T[1]} · ${esc(fJour(x.d))}${x.h?' · '+esc(x.h):''}</b><span>${x.status==='traite'?'✓ traité par '+esc(x.traitePar||'')+' le '+fDate(String(x.traiteAt||'').slice(0,10)):'<b style="color:#9b2c22">à traiter</b>'}</span></div>
      <div class="eq-s"><b>${esc(x.names||'')}</b>${c?' · 📍 '+esc(c.nom):''}${x.lieu?' · '+esc(x.lieu):''}${x.arret?' · arrêt : '+esc(x.arret):''}</div><div class="eq-s" style="margin-top:4px">${esc(x.circonstances||'')}</div>${x.lesion?`<div class="eq-s">Lésion : ${esc(x.lesion)}</div>`:''}${x.soins?`<div class="eq-s">Soins / secours : ${esc(x.soins)}</div>`:''}${x.temoins?`<div class="eq-s">Témoins : ${esc(x.temoins)}</div>`:''}
      ${(x.photos||[]).length?`<div class="fl-phs">${x.photos.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}"></a>`).join('')}</div>`:''}<div class="eq-s" style="margin-top:4px">Déclaré par ${esc(x.by||'')} le ${fDate(String(x.at||'').slice(0,10))}${x.via?' (via '+esc(x.via)+')':''}</div>
      ${q&&x.status!=='traite'?`<div class="eq-acts" style="margin-top:6px"><button class="btn primary" data-act="acctraite" data-v="${esc(x.id)}">✓ Traité (déclaration faite, dossier suivi)</button></div>`:''}</div>`;};
  return `<h2 class="vt">Accidents <span class="hint">· déclarations · ${mine.filter(x=>x.status!=='traite').length} à traiter</span></h2>
    <div class="card"><div class="eq-acts"><button class="btn primary" data-act="accnew">⚠ Déclarer un accident / presque-accident</button></div><div class="hint" style="margin-top:6px">Version 1 : qui, quoi, où, quand, circonstances, lésion, soins, témoins, arrêt, photos — la RH est prévenue (notification) et marque « traité » quand la déclaration CPAM / le dossier est fait. Les champs exacts se calent avec la RH (ce qu'il lui faut pour la déclaration en 48 h).</div></div>
    ${mine.map(row).join('')||'<div class="ac-empty">Aucune déclaration.</div>'}`;}
function accidentForm(me){const sites=DATA.chantiers.filter(c=>!c.bureau);const today=todayIso();const now=DATA.now;
  A.openModal(`<h3 style="margin-top:0">Déclarer un accident</h3><div class="hint" style="margin:0 0 6px">Fais-le tout de suite, même incomplet : la RH complète. Un presque-accident se déclare aussi — c'est ce qui évite le suivant.</div>
    <label class="f">Quoi</label><select class="f" id="ac-type">${ACC_TYPES.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>
    <div class="eq-2sel"><div><label class="f">Date</label><input class="f" id="ac-d" type="date" value="${today}"></div><div><label class="f">Heure</label><input class="f" id="ac-h" type="time" value="${now}"></div></div>
    <div class="eq-2sel"><div><label class="f">Chantier</label><select class="f" id="ac-site"><option value="">— hors chantier —</option>${sites.map(c=>`<option value="${esc(c.id)}"${planDe(me.id,today).includes(c.id)?' selected':''}>${esc(c.nom)}</option>`).join('')}</select></div><div><label class="f">Lieu précis</label><input class="f" id="ac-lieu" placeholder="fouille, base vie, route…"></div></div>
    <label class="f">Personne(s) concernée(s)</label><input class="f" id="ac-names" value="${esc(nomC(me))}" placeholder="prénom nom, …"><div class="eq-opts" style="margin:4px 0 0">${DATA.personnes.filter(p=>p.active&&p.id!==me.id&&planDe(p.id,today).length).slice(0,12).map(p=>`<button type="button" class="chip" data-acname="${esc(nomC(p))}">${esc(p.prenom)}</button>`).join('')}</div>
    <label class="f">Circonstances <span class="dim">(ce qui s'est passé, avec quoi)</span></label><textarea class="f" id="ac-circ" style="min-height:64px" placeholder="ex. en descendant de la pelle, glissade sur le marchepied mouillé…"></textarea>
    <div class="eq-2sel"><div><label class="f">Lésion / partie du corps</label><input class="f" id="ac-lesion" placeholder="cheville droite, coupure main…"></div><div><label class="f">Arrêt de travail</label><select class="f" id="ac-arret"><option value="">on ne sait pas</option><option>non</option><option>oui</option></select></div></div>
    <label class="f">Soins / secours <span class="dim">(premiers soins, pompiers, médecin…)</span></label><input class="f" id="ac-soins"><label class="f">Témoins</label><input class="f" id="ac-temoins" placeholder="prénom nom, …">
    <label class="btn" style="margin-top:6px">📷 Photos <span class="dim">(lieu, matériel — pas de la personne)</span><input type="file" id="ac-ph" accept="image/*" capture="environment" multiple style="display:none"></label><div id="ac-phs" class="fl-phs"></div>
    <div class="actions" style="margin-top:8px"><button class="btn primary block" id="ac-ok">Déclarer — la RH est prévenue</button><button class="btn block" data-close>Annuler</button></div>`);
  const PH=[];document.querySelectorAll('#modal [data-acname]').forEach(b=>b.onclick=()=>{const i=document.getElementById('ac-names');const n=b.dataset.acname;if(!i.value.includes(n))i.value=(i.value?i.value+', ':'')+n;});
  const ph=document.getElementById('ac-ph');if(ph)ph.onchange=async()=>{for(const f of [...ph.files].slice(0,4)){let d=null;try{d=A.compressPhoto?await A.compressPhoto(f,1200,.72):null;}catch(e){d=null;}if(!d)continue;let u=null;try{u=A.uploadPhoto?await A.uploadPhoto('accident',d):null;}catch(e){u=null;}PH.push(u||d);}ph.value='';document.getElementById('ac-phs').innerHTML=PH.map(u=>`<img src="${u}" style="height:48px;border-radius:6px">`).join('');};
  document.getElementById('ac-ok').onclick=()=>{const g=k=>{const i=document.getElementById('ac-'+k);return i?String(i.value||'').trim():'';};if(!g('circ')){A.toast('Dis ce qui s\'est passé (une ligne suffit)');return;}
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,5);const demo=!String(me.id).includes('@');const who=DATA.personnes.filter(p=>g('names').split(/\s*,\s*/).some(n=>n&&norm(n)===norm(nomC(p)))).map(p=>p.id);
    regSet('accident',id,{type:g('type'),d:g('d')||today,h:g('h'),site:g('site')||null,lieu:g('lieu'),names:g('names'),who,circonstances:g('circ'),lesion:g('lesion'),arret:g('arret'),soins:g('soins'),temoins:g('temoins'),photos:PH.slice(),by:nomC(me),byKey:me.id,via:A.via&&A.via()?A.via():undefined,at:new Date().toISOString(),status:'declare'},demo?{local:true}:undefined);
    A.closeModal();render();msg('⚠ Déclaration enregistrée — la RH et la direction sont prévenues');};}
/* ── 12/10 soir : COMMUNICATION INTERNE (infos publiées, sans signature) et PRÉSENTATION DE L'ENTREPRISE ── */
/* 07/12 (Ethan : « publier une info doit être réservé à la com, [une personne du bureau], le DG, les responsables d'exploitation et de secteur ; les autres, que de la consultation ») :
   droit « com.publier » (acces.js) — d'office le gérant et les responsables d'exploitation, les autres par ajustement personnel (Réglages → Accès). Avant : QSE, RH, direction, administrateur. */
const infoPub=me=>!!me&&me.poste!=='visiteur'&&(me.admin||can(me,'com.publier'));
function vInfos(me){const L=docsAll().filter(d=>d.kind==='info');const pub=infoPub(me);
  return `${pub?`<div class="card"><div class="eq-acts"><button class="btn primary" data-act="infonew">📣 Publier une info</button></div><div class="hint" style="margin-top:6px">Une info se lit, elle ne se signe pas : actualités, résultats, événements, arrivées. Pour ce qui doit être signé (note de service, flash info), passe par Documents d'entreprise.</div></div>`:''}
    ${pub?'':'<div class="hint" style="margin:0 0 8px">Les infos sont publiées par la communication, la direction et les responsables d\'exploitation ; ici, tu les lis.</div>'}
    ${L.map(d=>`<button class="ac-row" data-act="docopen" data-v="${esc(d.id)}"><span class="ic" style="background:#e3f3f3">📣</span><span class="tx"><b>${esc(d.title)}</b><small>${esc(d.by||'')} · ${fDate(String(d.at||'').slice(0,10))}${d.file?' · PDF':''}</small></span><span class="chev">${CHEV}</span></button>`).join('')||'<div class="ac-empty">Rien de publié pour l\'instant.</div>'}`;}
function vPresentation(me){const d=docById('presentation');const edit=accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin;
  return `<h2 class="vt">Présentation de l'entreprise <span class="hint">· SCR</span></h2>${d?`<div class="card"><div class="dr-doc">${d.html||''}</div>${d.file?`<a class="btn block" href="${esc(d.url||d.data||'#')}" target="_blank" rel="noopener" style="margin-top:8px">📄 ${esc(d.file)}</a>`:''}<div class="hint" style="margin-top:6px">${esc(d.by||'')} · ${fDate(String(d.at||'').slice(0,10))}</div></div>`:'<div class="card"><div class="eq-s">Pas encore de présentation : qui est SCR, le métier (soudure et manchonnage de réseaux de chaleur), les chiffres clés, l\'organisation, les valeurs — la page qu\'on montre à un nouvel arrivant.</div></div>'}
    ${edit?`<div class="card"><div class="eq-acts"><button class="btn" data-act="presedit">✏️ ${d?'Modifier':'Écrire'} la présentation</button></div></div>`:''}`;}
function presentationEdit(me){const d=docById('presentation')||{};A.openModal(`<h3 style="margin-top:0">Présentation de l'entreprise</h3><label class="f">Texte <span class="dim">(un paragraphe par ligne ; « # » en début de ligne = titre)</span></label><textarea class="f" id="pr-text" style="min-height:220px">${esc((d.html||'').replace(/<h3>/g,'# ').replace(/<\/h3>/g,'\n').replace(/<p>/g,'').replace(/<\/p>/g,'\n').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim())}</textarea>
    <label class="btn" style="margin-top:6px">📎 Plaquette PDF <span class="dim">(option)</span><input type="file" id="pr-pdf" accept="application/pdf" style="display:none"></label><div class="hint" id="pr-pdfname">${d.file?esc(d.file):'aucun fichier'}</div>
    <div class="actions" style="margin-top:8px"><button class="btn primary block" id="pr-ok">Publier</button><button class="btn block" data-close>Annuler</button></div>`);
  let file=null;const pf=document.getElementById('pr-pdf');if(pf)pf.onchange=()=>{file=pf.files[0]||null;document.getElementById('pr-pdfname').textContent=file?file.name:'aucun fichier';};
  document.getElementById('pr-ok').onclick=async()=>{const txt=(document.getElementById('pr-text').value||'').trim();if(!txt&&!file){A.toast('Un texte ou un PDF');return;}const html=txt.split(/\n+/).map(l=>l.trim()).filter(Boolean).map(l=>l.startsWith('#')?'<h3>'+esc(l.replace(/^#+\s*/,''))+'</h3>':'<p>'+esc(l)+'</p>').join('');
    let url=null,data=null;if(file){try{url=A.sync&&A.sync.uploadDoc?await A.sync.uploadDoc('entreprise','docs',file.name,file):null;}catch(e){url=null;}if(!url){if(file.size>1.5*1024*1024){A.toast('Hors connexion et PDF trop gros — reconnecte-toi');return;}data=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(file);});}}
    regSet('doc','presentation',Object.assign({kind:'presentation',title:'Présentation de l\'entreprise',html,req:{none:true},active:true,at:new Date().toISOString(),by:nomC(me)},file?{file:file.name,size:file.size,url:url||undefined,data:data||undefined}:{}));A.closeModal();render();msg('Présentation publiée');};}
function infoNew(me){A.openModal(`<h3 style="margin-top:0">Publier une info</h3><div class="hint" style="margin:0 0 6px">Visible par tout le monde dans Équipe → Communication interne. Pas de signature.</div>
    <label class="f">Titre</label><input class="f" id="in-title" placeholder="ex. Résultats du semestre · Arrivée de … · Repas de fin d'année"><label class="f">Texte <span class="dim">(un paragraphe par ligne)</span></label><textarea class="f" id="in-text" style="min-height:120px"></textarea>
    <label class="btn" style="margin-top:6px">📎 PDF <span class="dim">(option)</span><input type="file" id="in-pdf" accept="application/pdf" style="display:none"></label><div class="hint" id="in-pdfname">aucun fichier</div>
    <div class="actions" style="margin-top:8px"><button class="btn primary block" id="in-ok">Publier</button><button class="btn block" data-close>Annuler</button></div>`);
  let file=null;const pf=document.getElementById('in-pdf');if(pf)pf.onchange=()=>{file=pf.files[0]||null;document.getElementById('in-pdfname').textContent=file?file.name:'aucun fichier';};
  document.getElementById('in-ok').onclick=async()=>{const title=(document.getElementById('in-title').value||'').trim();const txt=(document.getElementById('in-text').value||'').trim();if(!title||(!txt&&!file)){A.toast('Un titre, et un texte ou un PDF');return;}const html=txt.split(/\n+/).map(l=>'<p>'+esc(l.trim())+'</p>').join('');
    let url=null,data=null;if(file){try{url=A.sync&&A.sync.uploadDoc?await A.sync.uploadDoc('entreprise','docs',file.name,file):null;}catch(e){url=null;}if(!url){if(file.size>1.5*1024*1024){A.toast('Hors connexion et PDF trop gros — reconnecte-toi');return;}data=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(file);});}}
    regSet('doc','info_'+Date.now().toString(36),Object.assign({kind:'info',title,html,req:{none:true},active:true,at:new Date().toISOString(),by:nomC(me)},file?{file:file.name,size:file.size,url:url||undefined,data:data||undefined}:{}));A.closeModal();render();msg('📣 Info publiée');};}
/* ── 13/10 (Ethan) : « la détente doit se déclencher seule, tu as la règle ; l'onglet grand déplacement doit être la compil et le lieu de contrôle :
   on peut cibler un gars, voir ses chantiers sur le mois, les déplacements qui lui ont été accordés, ça garde l'historique ».
   · détente AUTOMATIQUE : position dans le cycle par personne (cas 3 : toutes les 2 semaines, cas 4 : toutes les 4) — l'exception reste possible mais n'est jamais nécessaire ;
   · ACCORD : l'encadrement / RH accorde la semaine → photographie gardée (registre gdx, id acc|<personne>|<semaine>) : chantiers, cas, km, cycle, nuitées, repas, A/R, € ;
     si le planning bouge après l'accord, l'écart est signalé (accordé ≠ recalculé) ;
   · vue PAR PERSONNE : un mois (‹ ›), ses chantiers semaine par semaine, ses GD calculés et accordés, totaux, export CSV — l'historique = les mois précédents. ── */
const gdAccOf=(pid,wk)=>{const x=regGet('gdx','acc|'+pid+'|'+wk);return x&&!x.deleted&&x.accord?x:null;};
/* 24/11 (Ethan : « deux types d'hôtel, GD IDF et GD province : c'est le montant de la nuit qui change, il doit y avoir deux colonnes hôtel ») — nuits PROVINCE / ÎLE-DE-FRANCE
   d'une semaine GD (dim → sam), comptées comme sur la navette Excel (src/navette.js gdSplitWeek) : selon le chantier du jour, pointé d'abord. */
const gdSiteIdf=id=>{const c=site(id);if(!c||c.stub||c.bureau)return null;const ll=c.ll||(c.ville?GEOCODE[String(c.ville).trim().toLowerCase()]:null);return {idf:!!(ll&&inIDF(+ll[0],+ll[1]))};};
function gdSplitDays(p,mon,days,worked){return gdSplitWeek([0,1,2,3,4,5,6].map(i=>{const x=(days&&days[i])||{};const wd=i>=1&&i<=5;return {N:+x.N||0,L:+x.L||0,D:+x.D||0,worked:wd&&!!(worked?worked[i-1]:x.worked),sites:wd?gdJourIds(p,gdAddD(mon,i-1)).map(gdSiteIdf).filter(Boolean):[]};}));}
const gdNuitsTxt=sp=>{const n=sp.hotel+sp.idf;return !n?'0 nuitée':sp.idf&&sp.hotel?sp.hotel+' nuit'+(sp.hotel>1?'s':'')+' province + '+sp.idf+' Île-de-France':n+' nuitée'+(n>1?'s':'')+(sp.idf?' Île-de-France':' province');};
/* MONTANTS : les livrets d'accueil (salariés, intérimaires) ne donnent que l'indemnité de trajet (15 / 30 / 50 € par aller-retour) — pas le prix de la nuit ni du repas.
   Ils se règlent ici une fois (RH) : registre gdx, id « bareme » {np: nuit province, ni: nuit Île-de-France, rp: repas}. Sans montant, les écrans comptent sans chiffrer. */
const gdBaremeId=()=>(S&&S.me&&!String(S.me).includes('@')?'l:':'')+'bareme'; /* personnage de démo (bac à sable) : son réglage à part, sur l'appareil seulement */
const gdBareme=()=>{const lire=id=>{const r=regGet('gdx',id);if(!r||r.deleted)return null;const n=k=>isFinite(+r[k])&&+r[k]>0?Math.round(+r[k]*100)/100:0;const b={np:n('np'),ni:n('ni'),rp:n('rp'),by:r.by||'',at:r.at||''};return b.np||b.ni||b.rp?b:null;};const id=gdBaremeId();return (id!=='bareme'&&lire(id))||lire('bareme');};
const gdEur=(b,t)=>b?Math.round(((+t.hotel||0)*b.np+(+t.idf||0)*b.ni+(+t.repas||0)*b.rp)*100)/100:null;
const gdBaremeTxt=b=>b?'nuit province '+nb(b.np)+' € · nuit Île-de-France '+nb(b.ni)+' € · repas '+nb(b.rp)+' €':'';
/* intérimaire dont on n'a pas l'adresse (RGPD) : c'est l'agence d'intérim qui calcule ses indemnités avec les règles SCR — ni erreur, ni adresse à réclamer */
const gdAgence=p=>!!p&&p.type==='interim'&&!(p.adresse&&p.adresse.ville)&&!gdForce(p.id);
const gdPop=opt=>{const k=opt&&opt.pop;return k==='int'?(p=>p.type==='interim'):k==='sal'?(p=>p.type!=='interim'):(()=>true);};
const gdSnap=w=>({cas:w.g.cas.n,km:w.g.km,jours:w.semaine?w.semaine.jours:w.jours.filter(Boolean).length,nuits:w.semaine?w.semaine.nuits:0,repas:w.semaine?w.semaine.repas:0,ar:w.semaine?w.semaine.ar:0,eur:w.semaine?w.semaine.eur:0,idx:w.semaine?w.semaine.idx:0,cycle:w.semaine?w.semaine.cycle:1,detente:!!(w.semaine&&w.semaine.detente),arrival:w.semaine?!!w.semaine.arrival:false,ret:w.semaine?!!w.semaine.ret:false,retWhy:w.semaine?w.semaine.retWhy||'':'',site:w.main,sites:w.ids.slice(),
  days:w.semaine&&w.semaine.days?w.semaine.days.map((x,i)=>Object.assign({d:gdAddD(w.js[0],i-1)},x)):null}); /* 13/10 soir : le détail jour par jour (dim → sam) est figé avec l'accord */
const gdTot=(days,cas)=>{const n=days.reduce((a,x)=>a+(+x.N||0),0),r=days.reduce((a,x)=>a+(+x.L||0)+(+x.D||0),0),ar=days.reduce((a,x)=>a+(+x.ar||0),0);const c=GD_CAS.find(x=>x.n===+cas);return {nuits:n,repas:r,ar,eur:Math.round(ar*(c?c.ar:0)*100)/100};};
const gdDiff=(a,b)=>{if(['cas','jours'].some(k=>(+a[k]||0)!==(+b[k]||0)))return true;if(Array.isArray(a.days)&&Array.isArray(b.days))return a.days.some((x,i)=>{const y=b.days[i];return !x.adj&&y&&(x.L!==y.L||x.D!==y.D||x.N!==y.N||x.ar!==y.ar);});return ['nuits','repas','eur'].some(k=>(+a[k]||0)!==(+b[k]||0));}; /* un jour ajusté à la main par la RH n'est pas un écart */
const kOfMonday=md=>Math.round((D(md)-D(semaineDe(0)[0]))/(7*864e5));
function gdMonthWeeks(ym){const [y,m]=ym.split('-').map(Number);const first=new Date(y,m-1,1),last=new Date(y,m,0);const md=new Date(first);md.setDate(md.getDate()-((md.getDay()+6)%7));const out=[];
  for(let d=new Date(md);d<=last;d.setDate(d.getDate()+7)){const mon=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());const fri=new Date(d);fri.setDate(fri.getDate()+4);if(fri<first)continue;out.push({mon,k:kOfMonday(mon)});}return out;}
const MOIS_L=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const ymOf=d=>String(d).slice(0,7);const ymAdd=(ym,n)=>{const [y,m]=ym.split('-').map(Number);const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1);};
const gdPeople=()=>DATA.personnes.filter(p=>p.active&&['terrain','chef'].includes(kindOf(p)==='interim'?'terrain':kindOf(p)));
function gdCycleTag(w){const s2=w.semaine;if(!s2||s2.cycle<=1)return '';const auto=!w.x;return ` · <span class="eq-tag${s2.detente?' ok':''}" title="Cycle du cas ${w.g.cas.n} : ${s2.cycle} semaines, détente la dernière — ${auto?'automatique (règle du livret)':'exception posée par l\'encadrement'}">${s2.detente?'🏠 détente':'S'+(s2.idx+1)+'/'+s2.cycle}${auto?'':' · réglé'}</span>`;}
function gdAccTag(w,pid){const a=gdAccOf(pid,w.wk);if(!a)return w.g.ok&&w.g.cas.n>1?'<span class="eq-tag" style="color:#7a5200">à accorder</span>':'';const ch=w.g.ok&&gdDiff(a.accord,gdSnap(w));return `<span class="eq-tag ${ch?'warn':'ok'}" title="${esc('Accordé par '+(a.by||'')+' le '+fDate(String(a.at||'').slice(0,10)))}">${ch?'⚠ accordé ≠ planning':'✓ accordé'}</span>`;}
/* 13/10 soir (Ethan : « fais-moi ressortir les adresses où ça ne le localise pas ou où il y a erreur ») : toutes les personnes de terrain (et les chantiers) dont
   l'adresse manque, n'a pas de code postal valable, est introuvable, n'a été trouvée que par le nom de la ville (homonyme possible), tombe hors de France ou donne
   une distance aberrante — avec la fiche à corriger et « ↻ réessayer ». */
const gdInFrance=ll=>Array.isArray(ll)&&ll[0]>-5.5&&ll[0]<10&&ll[1]>41&&ll[1]<51.5;
function gdAddrIssues(gens){const out=[];const now=Date.now();const todo=[];
  gdPeople().forEach(p=>{if(gdNC(p.id))return; /* 19/11 nuit : non concerné par le grand déplacement → son adresse n'est pas demandée */if(gdAgence(p))return; /* 24/11 : intérimaire sans adresse (RGPD) — l'agence calcule, on ne réclame rien */const a=p.adresse||{};const why=[];let sev='warn';const k=addrKey(a);
    if(!a.ville){why.push('pas d\'adresse (ville) dans la fiche');sev='bad';}
    else{if(!/^\d{5}$/.test(String(a.cp||'').trim()))why.push('code postal '+(a.cp?'« '+a.cp+' » invalide':'manquant')+' : localisation par le nom seul');
      const loc=GEOCODE[k];const q=GEOQ[k];
      if(loc===null){why.push('introuvable ('+[a.cp,a.ville].filter(Boolean).join(' ')+')');sev='bad';}
      else if(loc===undefined){todo.push({adr:a});if(GD_TRIED[k]&&now-GD_TRIED[k]>8000)why.push('pas encore localisée (service de géocodage injoignable) — nouvel essai automatique');}
      else{if(!gdInFrance(loc)){why.push('localisée hors de France métropolitaine — erreur probable');sev='bad';}if(q&&q.src==='nom')why.push('trouvée par le nom de la ville seul (le code postal ne correspond pas) — homonyme possible');}}
    const w=(gens||[]).find(x=>x.p.id===p.id);if(w&&w.w&&w.w.g.ok&&w.w.g.km>1200){why.push('~'+w.w.g.km+' km du chantier : distance aberrante, adresse à vérifier');sev='bad';}
    if(why.length)out.push({p,why,sev,k,pl:!!w});});
  DATA.chantiers.filter(c=>!c.bureau).forEach(c=>{if(c.ll)return;if(!c.ville){out.push({c,why:['chantier sans position (calage GPS) ni ville dans sa fiche'],sev:'warn'});return;}const v=GEOCODE[String(c.ville).trim().toLowerCase()];if(v===null)out.push({c,why:['ville du chantier introuvable (« '+c.ville+' »)'],sev:'bad',k:String(c.ville).trim().toLowerCase()});});
  if(todo.length)gdEnsure(todo); /* même les personnes pas planifiées cette semaine : l'adresse est vérifiée avant qu'elles partent en déplacement */
  return out.sort((x,y)=>(y.sev==='bad')-(x.sev==='bad')||(y.pl?1:0)-(x.pl?1:0));}
function gdAddrCard(enc,gens,me){const L=gdAddrIssues(gens);const rh=!!me&&rhEdit(me);const NC=gdPeople().filter(p=>gdNC(p.id));
  const ncHTML=NC.length&&enc?`<details class="card eq-fold" data-gdncl="1"><summary style="cursor:pointer;font-size:13.5px"><b>🚫 Non concernés par le grand déplacement · ${NC.length}</b> <span class="dim" style="font-size:12px">aucune indemnité de déplacement calculée · adresse non demandée</span></summary><div class="eq-list" style="margin-top:6px">${NC.map(p=>{const f=gdNC(p.id);return `<div class="eq-row"><span class="eq-grow"><span class="eq-t"><b>${esc(nomC(p))}</b> <span class="dim">· ${esc(POSTES_ESP[p.poste]?POSTES_ESP[p.poste].label:p.poste)}</span>${tagType(p)}</span><span class="eq-s">${esc(f.note||'sans motif')}${f.by?' · '+esc(f.by):''}${f.at?' le '+fDate(String(f.at).slice(0,10)):''}</span></span>${rh?`<span class="eq-acts" style="margin:0"><button class="btn sm" data-act="gdncx" data-v="${esc(p.id)}" title="Revenir au cas selon la distance">↩ Remettre</button></span>`:''}</div>`;}).join('')}</div></details>`:'';
  if(!L.length)return `<div class="okbox" style="margin:0 0 8px">📍 Toutes les adresses du terrain sont localisées.</div>`+ncHTML;const nb2=L.filter(x=>x.sev==='bad').length;
  return `<details class="card" ${S.gdAddrOpen===false?'':'open'} data-gdaddr="1"><summary style="cursor:pointer;font-size:13.5px"><b>📍 Adresses à vérifier · ${L.length}</b> <span class="dim" style="font-size:12px">${nb2?nb2+' en erreur · ':''}les grands déplacements de ces personnes ne peuvent pas être calculés (ou sont douteux)</span></summary>
    <div class="eq-list" style="margin-top:6px">${L.map(x=>x.p?`<div class="eq-row"><span class="eq-grow"><span class="eq-t">${x.sev==='bad'?'⛔':'⚠'} <b>${esc(nomC(x.p))}</b> <span class="dim">· ${esc(POSTES_ESP[x.p.poste]?POSTES_ESP[x.p.poste].label:x.p.poste)}</span>${x.pl?' <span class="eq-tag warn">planifié cette semaine</span>':''}</span><span class="eq-s">${x.p.adresse&&x.p.adresse.ville?esc([x.p.adresse.voie,x.p.adresse.cp,x.p.adresse.ville].filter(Boolean).join(' ')):'—'} · ${x.why.map(esc).join(' · ')}</span></span><span class="eq-acts" style="margin:0">${enc?`<button class="btn sm" data-act="fiche" data-v="${esc(x.p.id)}">Fiche</button>`:''}${x.k?`<button class="btn sm" data-act="gdretry" data-v="${esc(x.k)}" title="Relancer la localisation">↻</button>`:''}${rh?`<button class="btn sm" data-act="gdnc" data-v="${esc(x.p.id)}" title="Pas concerné par le régime de grand déplacement : aucune indemnité de déplacement calculée, et la personne sort de cette liste">🚫 Non concerné</button>`:''}</span></div>`
      :`<div class="eq-row"><span class="eq-grow"><span class="eq-t">${x.sev==='bad'?'⛔':'⚠'} <b>Chantier ${esc(x.c.nom)}</b></span><span class="eq-s">${x.why.map(esc).join(' · ')} — à renseigner dans la fiche du chantier (ville) ou par le calage GPS</span></span>${x.k?`<span class="eq-acts" style="margin:0"><button class="btn sm" data-act="gdretry" data-v="${esc(x.k)}">↻</button></span>`:''}</div>`).join('')}</div>
    <div class="hint" style="margin-top:6px">Localisation : code postal + ville (Géoplateforme IGN), sinon les communes du code postal, en dernier le nom seul. Corrige le code postal et la ville dans la fiche (pas de « CEDEX », ville en toutes lettres) puis ↻.${rh?' Quelqu\'un qui n\'est pas concerné par le régime de grand déplacement : « 🚫 Non concerné » (avec le motif) — il sort de la liste.':''}</div></details>`+ncHTML;}
function vGD(me,opt){const enc=can(me,'planning.edit')||accueilType(me)==='rh'||me.admin;const mode=S.gdMode||'semaine';const okPop=gdPop(opt);const popK=opt&&opt.pop||'tous';const B=gdBareme();
  const modes=`<div class="eq-filtres af-segs">${[['semaine','🗓 Par semaine'],['personne','👤 Par personne · mois']].map(([k,t])=>`<button class="chip${mode===k?' active':''}" data-act="gdmode" data-v="${k}">${t}</button>`).join('')}</div>`;
  if(mode==='personne')return modes+vGDPersonne(me,enc,opt);
  const js=semaineDe(S.gdWeek||0);const gens=gdPeople().filter(okPop).map(p=>({p,w:gdWeekOf(p,S.gdWeek||0)})).filter(x=>x.w);
  gens.forEach(x=>{x.ag=!x.w.g.ok&&gdAgence(x.p);x.sp=x.w.g.ok&&x.w.semaine&&x.w.g.cas.n>1?gdSplitDays(x.p,js[0],x.w.semaine.days,x.w.jours):null;});
  const tot={n:0,nuits:0,idf:0,repas:0,eur:0,cas:{1:0,2:0,3:0,4:0},sans:0,ag:0,acc:0,aacc:0};gens.forEach(x=>{if(!x.w.g.ok){if(x.ag)tot.ag++;else tot.sans++;return;}tot.n++;tot.cas[x.w.g.cas.n]++;if(x.w.semaine){tot.nuits+=x.w.semaine.nuits;tot.repas+=x.w.semaine.repas;tot.eur+=x.w.semaine.eur;}if(x.sp)tot.idf+=x.sp.idf;if(x.w.g.cas.n>1){if(gdAccOf(x.p.id,x.w.wk))tot.acc++;else tot.aacc++;}});
  ensureWeeks([1,2,3,4,5,6,7,8,9,10,11,12].map(i=>weekKey(semaineDe((S.gdWeek||0)-i)[0]))); /* 12/10 : le cycle se lit sur les semaines précédentes (13/10 : 12 semaines) */
  const row=x=>{const c=site(x.w.main);const g=x.w.g;const s2=x.w.semaine;
    const btn=enc&&s2&&s2.cycle>1?`<button class="btn sm" data-act="gdx" data-v="${esc(x.p.id)}|${x.w.wk}|${s2.detente?(x.w.x&&x.w.x.detente===true?'reset':'0'):(x.w.x?'reset':'1')}" title="${s2.detente?(x.w.x&&x.w.x.detente===true?'Retirer l\'exception':'Exception : pas de détente cette semaine (reste sur place)'):(x.w.x?'Retirer l\'exception : revenir au cycle automatique':'Exception : détente cette semaine (retour anticipé)')}">${s2.detente?(x.w.x&&x.w.x.detente===true?'↺ auto':'✗ pas de détente'):(x.w.x?'↺ auto':'🏠 exception')}</button>`:'';
    const acc=enc&&g.ok&&g.cas.n>1?(gdAccOf(x.p.id,x.w.wk)?`<button class="btn sm" data-act="gdacc" data-v="${esc(x.p.id)}|${S.gdWeek||0}" title="Ré-accorder avec le planning actuel">↻</button>`:`<button class="btn sm primary" data-act="gdacc" data-v="${esc(x.p.id)}|${S.gdWeek||0}">✓ Accorder</button>`):'';
    return `<div class="eq-row"><span class="eq-grow"><span class="eq-t"><button class="lnk" data-act="gdpers" data-v="${esc(x.p.id)}" title="Voir son mois">${esc(nomC(x.p))}</button> <span class="eq-s">· ${esc(POSTES_ESP[x.p.poste]?POSTES_ESP[x.p.poste].label:x.p.poste)}${x.p.adresse&&x.p.adresse.ville?' · '+esc(x.p.adresse.ville):''}</span></span><span class="eq-s">${esc(c.nom)}${x.w.ids.length>1?' (+'+(x.w.ids.length-1)+')':''} · ${x.w.jours.filter(Boolean).length} j${g.ok?(gdKm(g)?' · '+gdKm(g):'')+' · <b>cas '+g.cas.n+'</b>'+gdForceTag(g,me)+gdCycleTag(x.w)+(s2&&g.cas.n>1?' · '+(x.sp?gdNuitsTxt(x.sp):s2.nuits+' nuitées')+' · '+s2.repas+' repas · '+s2.eur+' €'+(B&&x.sp?' <span class="dim" title="'+esc('Hôtel + repas au montant réglé : '+gdBaremeTxt(B))+'">· hôtel + repas '+nb(gdEur(B,{hotel:x.sp.hotel,idf:x.sp.idf,repas:s2.repas}))+' €</span>':''):g.cas.n===1?' · trajets quotidiens + repas midi':''):x.ag?' · <span class="eq-tag" data-gdag="1" title="Adresse non communiquée (RGPD) : l\'agence d\'intérim calcule ses indemnités avec les règles SCR, à partir du chantier et des jours travaillés">calculé par l\'agence d\'intérim</span>':' · <span style="color:#7a5200">'+esc(g.why)+'</span>'} ${gdAccTag(x.w,x.p.id)}</span></span>${btn||acc||(x.ag&&rhEdit(me))?`<span class="eq-acts" style="margin:0">${btn}${acc}${x.ag&&rhEdit(me)?`<button class="btn sm" data-act="cptcas" data-v="${esc(x.p.id)}" title="L'agence t'a donné son cas : pose-le ici, ses nuitées et repas se calculent alors comme pour un salarié">Poser son cas</button>`:''}</span>`:''}</div>`;};
  return modes+gdAddrCard(enc,gens,me)+`${weekNav({k:S.gdWeek||0,js,act:'gdweek'})}
    <div class="ac-stats" style="margin-bottom:8px"><div class="ac-stat"><b>${tot.n}</b><small>pointés ou planifiés, localisés</small></div><div class="ac-stat"><b>${tot.cas[2]+tot.cas[3]+tot.cas[4]}</b><small>en grand déplacement</small></div><div class="ac-stat" data-gdt="prov"><b>${tot.nuits-tot.idf}</b><small>nuits d'hôtel province</small></div><div class="ac-stat" data-gdt="idf"><b>${tot.idf}</b><small>nuits d'hôtel Île-de-France</small></div><div class="ac-stat"><b>${tot.repas}</b><small>repas</small></div><div class="ac-stat"><b>${nb(tot.eur)} €</b><small>indemnités trajet</small></div>${B?`<div class="ac-stat" data-gdt="eur" title="${esc(gdBaremeTxt(B))}"><b>${nb(gdEur(B,{hotel:tot.nuits-tot.idf,idf:tot.idf,repas:tot.repas}))} €</b><small>hôtel + repas (montants réglés)</small></div>`:''}<div class="ac-stat ${tot.aacc?'warn':tot.acc?'ok':''}"><b>${tot.acc} / ${tot.acc+tot.aacc}</b><small>accordés</small></div>${tot.sans?`<div class="ac-stat warn"><b>${tot.sans}</b><small>sans adresse / localisation</small></div>`:''}${tot.ag?`<div class="ac-stat" data-gdt="ag"><b>${tot.ag}</b><small>intérimaire${tot.ag>1?'s':''} · calcul par l'agence</small></div>`:''}</div>
    <div class="card"><h3>Semaine ${numSemaine(js[0])} <span class="hint">· du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])} · touche un nom pour son mois</span></h3>${enc&&tot.aacc?`<div class="eq-acts" style="margin:0 0 6px"><button class="btn primary" data-act="gdaccall" data-v="${S.gdWeek||0}">✓ Accorder les ${tot.aacc} grand${tot.aacc>1?'s':''} déplacement${tot.aacc>1?'s':''} de la semaine</button></div>`:''}${gens.length?(()=>{const Sa=gens.filter(x=>x.p.type!=='interim'),In=gens.filter(x=>x.p.type==='interim');const bloc=(L,lab,k)=>L.length?`<div class="eq-lab" data-gdgrp="${k}" style="margin:8px 0 4px">${lab} <span class="dim">· ${L.length}</span></div><div class="eq-list">${L.map(row).join('')}</div>`:'';return Sa.length&&In.length?bloc(Sa,'Salariés','sal')+bloc(In,'Intérimaires','int'):`<div class="eq-list" data-gdgrp="${In.length?'int':'sal'}">${gens.map(row).join('')}</div>`;})():`<div class="eq-s">Personne n'est planifié ni pointé cette semaine${popK==='int'?' (intérimaires)':popK==='sal'?' (salariés)':''}.</div>`}${tot.ag?`<div class="hint" style="margin-top:6px">Intérimaire sans adresse (RGPD) : l'agence d'intérim calcule ses indemnités avec les règles SCR — ici, son chantier et ses jours travaillés. Si l'agence te donne son cas : « Poser son cas » sur sa ligne, ses nuitées et repas se calculent alors comme pour un salarié.</div>`:''}</div>
    ${enc?`<div class="card" data-gdbar="1" style="padding:8px 12px"><div class="eq-row" style="border:0;padding:0"><span class="eq-grow"><span class="eq-t"><b>💶 Montants</b> <span class="dim">· nuit d'hôtel province, nuit d'hôtel Île-de-France, repas</span></span><span class="eq-s">${B?esc(gdBaremeTxt(B))+(B.by?' · réglé par '+esc(B.by):''):'Pas encore réglés : les écrans comptent les nuits et les repas sans les chiffrer. (Les livrets d\'accueil ne donnent que l\'indemnité de trajet : 15 / 30 / 50 €.)'}</span></span>${rhEdit(me)?`<span class="eq-acts" style="margin:0"><button class="btn sm${B?'':' primary'}" data-act="gdbareme">${B?'Modifier':'Régler les montants'}</button></span>`:''}</div></div>`:''}
    <div class="card"><h3>Règles (livret d'accueil SCR § 2.7)</h3>${GD_CAS.map(c=>`<div class="eq-s" style="margin:4px 0"><b>Cas ${c.n} · ${esc(c.label)}</b> — ${esc(c.crit)} : ${esc(c.prise)}</div>`).join('')}<div class="hint" style="margin-top:6px"><b>Chantier de la semaine</b> : celui qui est <b>pointé</b>, jour par jour ; le planning seulement pour les jours sans pointage (à venir, ou pas encore pointés). <b>Détente automatique</b> : le cycle se compte par personne (semaines d'affilée en déplacement du même cas) ; la détente tombe toute seule la dernière semaine du cycle (cas 3 : 1 semaine sur 2, retour vendredi ; cas 4 : 1 sur 4, retour jeudi). L'exception (🏠 / ✗) ne sert que si la réalité diffère. <b>Accorder</b> fige la semaine (chantiers, cas, nuitées, repas, indemnités) : c'est l'historique, même si le planning change ensuite. <b>Jour par jour</b> : 4 ou 5 jours travaillés (lun → jeu ou lun → ven) = même forfait, du dimanche soir au vendredi midi ; semaine incomplète : arrivée la veille du 1er jour travaillé (lundi pas travaillé = pas de nuit du dimanche), départ après le dernier s'il tombe avant le jeudi ; un férié n'est travaillé que s'il est pointé ou planifié exprès. <b>Hôtel</b> : nuits en province et nuits en Île-de-France comptées à part (selon le chantier), comme les colonnes HOTEL et HOTEL IDF de la navette. <b>Indemnité de trajet</b> : seulement quand l'opérateur rentre chez lui (détente) — ½ A/R à l'aller, ½ au retour ; une semaine où il reste sur place n'en a pas. Hypothèses : distance = vol d'oiseau domicile (code postal + ville) → chantier × 1,25 ; « 30 min » ≈ 35 km. ${GD_RAPPELS.join(' ')}</div>
      <details style="margin-top:6px"><summary class="dim" style="cursor:pointer;font-size:12.5px;min-height:36px;display:flex;align-items:center">Tableaux jour par jour (cas 2, 3, 4) — contrôlés sur le livret § 2.7</summary>${gdTablesHTML(0)}</details>
      <div class="eq-acts" style="margin-top:6px">${gdLivretHTML(enc)}</div><div class="hint">Le PDF déposé ici est aussi dans « Compagnon → Heures » de chacun, sous « Comment c'est calculé ».</div></div>`;}
/* 13/10 soir (Ethan) : « par gars par mois il faut une vue du mois avec les nuits accordées et repas accordés ; s'il est en congé la semaine d'après il n'a pas sa nuit
   du dimanche, ça apparaît comme ça ». Calendrier dim → sam (la semaine GD commence le dimanche soir) ; chaque jour : nuitée, repas, ½ A/R — accordé (vert) ou calculé
   à accorder (orange) ; un jour se corrige à la main (RH / encadrement) : la semaine est alors accordée avec ce jour ajusté. Totaux du mois = jours DU MOIS (une semaine à
   cheval compte dans chaque mois pour ses jours). Navette du mois (jours en colonnes) + CSV : la base des variables de paie. */
function gdCalWeeks(ym){const [y,m]=ym.split('-').map(Number);const first=new Date(y,m-1,1,12),last=new Date(y,m,0,12);const sun=new Date(first);sun.setDate(sun.getDate()-sun.getDay());const out=[];
  for(let d=new Date(sun);d<=last;d.setDate(d.getDate()+7)){const mon=new Date(d);mon.setDate(mon.getDate()+1);const md=mon.getFullYear()+'-'+pad(mon.getMonth()+1)+'-'+pad(mon.getDate());out.push({mon:md,k:kOfMonday(md)});}return out;}
function gdLegacyDays(a,mon){const c=GD_CAS.find(x=>x.n===+a.cas);if(!c||c.n<2)return null;const N=+a.cycle||1,i=+a.idx||0;const J=gdJoursRH(c,{arrival:N===1||i===0,ret:N===1||!!a.detente||i===N-1});return J.days.map((x,j)=>Object.assign({d:gdAddD(mon,j-1),legacy:true},x));} /* accord d'avant le détail par jour : reconstitué depuis le cycle */
/* une semaine GD (dim → sam) d'une personne : jours accordés (figés) sinon calculés */
function gdWeekDays(p,mon,k){const w=gdWeekOf(p,k);const wk=weekKey(mon);const acc=gdAccOf(p.id,wk);const cur=w&&w.g.ok&&w.g.cas.n>1?gdSnap(w):null;let src=null,st='none';
  if(acc&&acc.accord&&+acc.accord.cas>1){src=acc.accord.days?acc.accord.days:gdLegacyDays(acc.accord,mon);st='acc';}else if(cur){src=cur.days;st='calc';}
  const ch=acc&&cur&&gdDiff(acc.accord,cur);
  const days=[0,1,2,3,4,5,6].map(i=>{const d=gdAddD(mon,i-1);const x=src&&src[i]?src[i]:{L:0,D:0,N:0,ar:0};const wd=i>=1&&i<=5;const sites=wd?gdJourIds(p,d):[];const fer=isFerie(d);const worked=wd&&sites.length>0&&!(fer&&!gdPlanExpr(p,d)&&!gdPtIds(p,d));
    return {d,i,L:+x.L||0,D:+x.D||0,N:+x.N||0,ar:+x.ar||0,adj:!!x.adj,note:x.note||'',st:(x.N||x.L||x.D||x.ar)?st:'none',sites,worked,fer,wd};});
  return {mon,k,wk,w,acc,cur,days,ch,cas:acc&&acc.accord?+acc.accord.cas:(cur?cur.cas:(w&&w.g.ok?w.g.cas.n:0))};}
function gdMonthDays(p,ym){const rows=gdCalWeeks(ym).map(({mon,k})=>gdWeekDays(p,mon,k));const inM=d=>String(d).slice(0,7)===ym;
  const T={acc:{N:0,NI:0,R:0,ar:0,eur:0},calc:{N:0,NI:0,R:0,ar:0,eur:0},adj:0,jours:0};rows.forEach(r=>{const c=GD_CAS.find(x=>x.n===r.cas);const sp=gdSplitDays(p,r.mon,r.days);r.sp=sp;r.days.forEach((x,i)=>{x.idf=sp.jours[i].idf>0; /* 24/11 : cette nuit-là est en Île-de-France */if(!inM(x.d))return;if(x.worked)T.jours++;if(x.adj)T.adj++;const t=x.st==='acc'?T.acc:x.st==='calc'?T.calc:null;if(!t)return;t.N+=x.N;t.NI+=sp.jours[i].idf;t.R+=x.L+x.D;t.ar+=x.ar;t.eur+=x.ar*(c?c.ar:0);});});
  ['acc','calc'].forEach(k=>{T[k].eur=Math.round(T[k].eur*100)/100;});return {rows,T};}
function gdCalHTML(p,ym,M,enc){const inM=d=>String(d).slice(0,7)===ym;const short=id=>{const n=site(id).nom||'';return n.split(/[\s—–-]+/).filter(Boolean)[0]||n;};
  const cell=x=>{const cls=['gd-cell',inM(x.d)?'':'out',x.st,x.wd?'':'we',x.fer?'fer':'',x.adj?'adj':''].filter(Boolean).join(' ');const r=x.L+x.D;
    return `<${enc?'button':'div'} class="${cls}"${enc?` data-act="gdday" data-v="${esc(p.id)}|${x.d}" title="${esc(fDate(x.d)+(x.note?' — '+x.note:''))}"`:''}><span class="gd-d">${+x.d.slice(8)}${x.fer?' <small>férié</small>':''}</span><span class="gd-st">${x.sites.length?esc(short(x.sites[0]))+(x.sites.length>1?'+':''):x.wd&&!x.worked&&!x.fer&&inM(x.d)?'<span class="dim">—</span>':''}</span><span class="gd-b">${x.N?'🌙':''}${r?'🍽'+(r>1?'×2':x.L?'m':'s'):''}${x.ar?'🚗½':''}</span>${x.N&&x.idf?'<span class="gd-idf" title="Nuit en Île-de-France" style="position:absolute;right:4px;bottom:2px;font-size:9px;font-weight:800;color:#1f4fa8;letter-spacing:.02em">IDF</span>':''}${x.adj?'<span class="gd-adj">✎</span>':''}</${enc?'button':'div'}>`;};
  return `<div class="gd-cal"><div class="gd-head">${GD_JL.map(j=>`<span>${j}</span>`).join('')}</div>${M.rows.map(r=>{const c=r.cas;const s2=r.w&&r.w.semaine;const tot=r.days.reduce((a,x)=>({N:a.N+x.N,R:a.R+x.L+x.D,ar:a.ar+x.ar}),{N:0,R:0,ar:0});
    return `<div class="gd-wk"><div class="gd-wkh"><b>S${numSemaine(r.mon)}</b>${r.w?` · ${esc(r.w.ids.map(id=>site(id).nom).filter(Boolean).join(' + '))}`:' · <span class="dim">pas planifié</span>'}${c>1?` · cas ${c}${s2&&s2.cycle>1?' · '+(s2.detente?'🏠 '+(s2.retWhy==='absence'?'retour (absent ensuite)':'détente'):'S'+(s2.idx+1)+'/'+s2.cycle):''} · ${tot.N} n · ${tot.R} r${tot.ar?' · '+tot.ar+' A/R':''}`:c===1?' · cas 1 (trajets quotidiens)':r.w&&!r.w.g.ok?' · <span style="color:#7a5200">'+esc(r.w.g.why)+'</span>':''}
      ${r.acc?`<span class="eq-tag ${r.ch?'warn':'ok'}">${r.ch?'⚠ planning changé':'✓ accordé'}</span>`:c>1?'<span class="eq-tag" style="color:#7a5200">à accorder</span>':''}${enc&&r.w&&r.w.g.ok&&c>1?(r.acc?`<button class="btn sm" data-act="gdacc" data-v="${esc(p.id)}|${r.k}" title="Ré-accorder avec le planning actuel (les jours ajustés à la main sont perdus)">↻</button>`:`<button class="btn sm primary" data-act="gdacc" data-v="${esc(p.id)}|${r.k}">✓ Accorder</button>`):''}</div>
      <div class="gd-row">${r.days.map(cell).join('')}</div></div>`;}).join('')}</div>`;}
function gdNavRows(p,ym,M){const [y,m]=ym.split('-').map(Number);const nD=new Date(y,m,0).getDate();const ds=[...Array(nD)].map((_,i)=>ym+'-'+pad(i+1));const by={};M.rows.forEach(r=>r.days.forEach(x=>{by[x.d]=x;}));
  const g=d=>by[d]||{L:0,D:0,N:0,ar:0,st:'none',sites:[],worked:false,wd:[1,2,3,4,5].includes(D(d).getDay()),fer:isFerie(d)};
  const code=x=>x.worked?'T':x.fer?'F':!x.wd?'':'—';const cs=x=>x.sites&&x.sites.length?site(x.sites[0]).nom:'';
  const rows=[['Jour',...ds.map(d=>GD_JL[D(d).getDay()].slice(0,2)),''],['Chantier',...ds.map(d=>cs(g(d))),''],['Présence (T travaillé · F férié · — non planifié)',...ds.map(d=>code(g(d))),ds.filter(d=>g(d).worked).length],
    ['Nuitée GD',...ds.map(d=>g(d).N||''),ds.reduce((a,d)=>a+g(d).N,0)],['dont Île-de-France',...ds.map(d=>g(d).N&&g(d).idf?g(d).N:''),ds.reduce((a,d)=>a+(g(d).idf?g(d).N:0),0)],['Repas midi GD',...ds.map(d=>g(d).L||''),ds.reduce((a,d)=>a+g(d).L,0)],['Repas soir GD',...ds.map(d=>g(d).D||''),ds.reduce((a,d)=>a+g(d).D,0)],
    ['Trajet (A/R)',...ds.map(d=>g(d).ar?String(g(d).ar).replace('.',','):''),String(ds.reduce((a,d)=>a+g(d).ar,0)).replace('.',',')],['Accord (✓ accordé · c calculé)',...ds.map(d=>{const x=g(d);return x.st==='acc'?'✓':x.st==='calc'?'c':'';}),'']];
  return {ds,rows};}
/* ajuster un jour (RH / encadrement) : la semaine est accordée avec ce jour corrigé (motif gardé) ; « revenir au calcul » remet le jour calculé */
function gdDayModal(me,pid,d){const p=pers(pid);const mon=gdMonOf(d);const k=kOfMonday(mon);const wk=weekKey(mon);const w=gdWeekOf(p,k);const acc=gdAccOf(pid,wk);const cur=w&&w.g.ok&&w.g.cas.n>1?gdSnap(w):null;
  const snap=acc&&acc.accord&&+acc.accord.cas>1?JSON.parse(JSON.stringify(acc.accord)):cur?JSON.parse(JSON.stringify(cur)):null;
  if(!snap){msg('Pas de grand déplacement cette semaine-là (pas planifié, cas 1 ou adresse non localisée)');return;}if(!Array.isArray(snap.days))snap.days=gdLegacyDays(snap,mon)||[];
  const i=snap.days.findIndex(x=>x.d===d);if(i<0)return;const x=Object.assign({L:0,D:0,N:0,ar:0},snap.days[i]);const st={L:+x.L||0,D:+x.D||0,N:+x.N||0,ar:+x.ar||0};const sites=[1,2,3,4,5].includes(D(d).getDay())?gdJourIds(p,d).map(id=>site(id).nom):[];
  const tog=(k2,lab,vals)=>`<div class="gd-tg"><span>${lab}</span>${vals.map(([v2,t])=>`<button class="chip${st[k2]===v2?' active':''}" data-gdt="${k2}|${v2}">${t}</button>`).join('')}</div>`;
  const rd=()=>{A.openModal(`<h3 style="margin-top:0">${GD_JL[D(d).getDay()]} ${fDate(d)} — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">S${numSemaine(mon)} · cas ${snap.cas} · ${sites.length?esc(sites.join(' + ')):'pas de chantier ce jour'}${isFerie(d)?' · férié':''} · ${acc?'semaine accordée par '+esc(acc.by||''):'semaine calculée, pas encore accordée'}</div>
      ${tog('N','Nuitée',[[0,'non'],[1,'🌙 oui']])}${tog('L','Repas midi',[[0,'non'],[1,'🍽 oui']])}${tog('D','Repas soir',[[0,'non'],[1,'🍽 oui']])}${tog('ar','Trajet (détente)',[[0,'aucun'],[0.5,'🚗 ½ A/R']])}
      <label class="f">Motif <span class="dim">(gardé avec l'accord)</span></label><input class="f" id="gdd-note" value="${esc(x.note||'')}" placeholder="ex. rentré mercredi soir (raison familiale)">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="gdd-ok">${acc?'Enregistrer':'Enregistrer et accorder la semaine'}</button>${x.adj&&cur?'<button class="btn block" id="gdd-reset">Revenir au calcul pour ce jour</button>':''}<button class="btn block" data-close>Annuler</button></div>`);
    document.querySelectorAll('#modal [data-gdt]').forEach(b=>b.onclick=()=>{const [k2,v2]=b.dataset.gdt.split('|');st[k2]=+v2;const n=document.getElementById('gdd-note');x.note=n?n.value:x.note;rd();});
    const save=days=>{const t=gdTot(days,snap.cas);const accord=Object.assign({},snap,{days},t,{adj:days.filter(y=>y.adj).length});regSet('gdx','acc|'+pid+'|'+wk,{p:pid,week:wk,accord,by:acc?acc.by:nomC(me),at:acc?acc.at:new Date().toISOString(),adjBy:nomC(me),adjAt:new Date().toISOString(),deleted:null},String(pid).includes('@')?undefined:{local:true});A.closeModal();render();};
    document.getElementById('gdd-ok').onclick=()=>{const note=(document.getElementById('gdd-note').value||'').trim();const same=['L','D','N','ar'].every(k2=>st[k2]===(+x[k2]||0));const days=snap.days.slice();
      days[i]=Object.assign({},days[i],st,same&&!note?{}:{adj:true,note,by:nomC(me),at:new Date().toISOString()});save(days);msg(same&&!note?'✓ Semaine '+numSemaine(mon)+' accordée':'✓ '+GD_JL[D(d).getDay()]+' '+fDate(d)+' ajusté — semaine accordée');};
    const rs=document.getElementById('gdd-reset');if(rs)rs.onclick=()=>{const c=cur.days.find(y=>y.d===d);const days=snap.days.slice();days[i]=Object.assign({},c);save(days);msg('Jour remis au calcul');};};
  rd();}
/* 13/10 nuit (Ethan : « c'est ça une navette type » — NAVETTE_09-26, faite sous Excel par les RH) : la navette de paie au FORMAT SCR, pré-remplie — semaines du mois
   (jeudi dans le mois), chantier du jour (planning), cas, ½ trajets, hôtel / hôtel IDF, repas (GD accordé, sinon calculé, comme la vue du mois), heures du pointage,
   km domicile → chantier ; formules Excel gardées (totaux, heures sup 125 / 150 %, compteurs). Module pur : src/navette.js. */
/* ── compteurs d'heures par personne (registre « cpth », 13/10) : contrat, compteurs suivis, soldes datés, primes ; « report » calculé depuis le pointage ── */
const cptRow=pid=>{const r=regGet('cpth',pid)||{};return {contrat:+r.contrat||35,on:Object.assign({report:true},r.on||{}),labels:r.labels||{},soldes:r.soldes||{},primes:(r.primes||[]).filter(x=>x&&!x.deleted),
  plafond:r.plafond===null||r.plafond===undefined||r.plafond===''||!isFinite(+r.plafond)||+r.plafond<=0?null:+r.plafond,mvts:(r.mvts||[]).filter(x=>x&&!x.deleted),raw:r};}; /* 13/10 (f) : plafond du compteur, mouvements datés (repos, posé, replacé) */
const cptList=c=>CPT_H.map(x=>Object.assign({},x)).concat(Object.keys(c.labels).map(k=>({k,label:c.labels[k],desc:'compteur ajouté',custom:true})));
/* pointage d'une personne un jour donné : index par rendu (DATA est reconstruit à chaque rendu) — les compteurs relisent des mois de semaines */
const ptIdx=(id,d)=>{if(!DATA)return ptDe(id,d);if(!DATA._ptIdx||DATA._ptIdxN!==DATA.pointages.length){const m=new Map();DATA.pointages.forEach(x=>m.set(x.p+'|'+x.d,x));DATA._ptIdx=m;DATA._ptIdxN=DATA.pointages.length;}return DATA._ptIdx.get(id+'|'+d);};
const weekHours=(pid,mon)=>{let t=0;for(let i=0;i<6;i++){const x=ptIdx(pid,navAddDay(mon,i));if(x){const c=calc(x);t+=c.total/60;}}return Math.round(t*100)/100;}; /* lundi → samedi, comme la navette */
/* frise des compteurs d'une personne jusqu'à une date (moteur pur src/compteurs.js), gardée le temps d'un rendu */
function cptTL(p,upto){upto=upto||todayIso();const k=p.id+'|'+upto;if(DATA){DATA._cptTL=DATA._cptTL||{};if(DATA._cptTL[k])return DATA._cptTL[k];}const c=cptRow(p.id);const ch=navChoixDe(p.id);
  const T=compteurTimeline({contrat:c.contrat,on:!!c.on.recup,plafond:c.plafond,depart:c.soldes.recup||null,departRep:c.soldes.report||null,mvts:c.mvts,primes:c.primes.concat(ch.primes),weekTotal:m=>weekHours(p.id,m),upto,
    semaine:mon=>({jours:semJours(p,mon),main:navMain(p.id,mon),regle:navRegle(mon,p.id)}),lisser:lisserSemaine,choix:ch.choix});if(DATA)DATA._cptTL[k]=T;return T;} /* 10/11 nuit : semaines LISSÉES (règles d'Ethan) — src/navette.js lisserSemaine */
/* ── 10/11 nuit : LISSAGE DES NAVETTES — ce qu'il faut à lisserSemaine pour une personne et une semaine (lundi → samedi) ──
   heures de TRAVAIL pointées (sans pauses ni inter-chantier), inter-chantier du jour (dans la journée + trajet entre deux journées), attendu au travail (planning),
   férié, absence déclarée dans Tracé RH (registre rhabs), chantier pointé (sinon planifié). Les réglages à la main (registre navliss, id = personne|lundi) et les
   choix de fin de mois (registre navchoix, id = personne|AAAA-MM : « reporter » ou « prime ») sont faits par la RH ou le responsable d'exploitation (droit rh.nav). */
const ABS_LIB={cp:'Congés payés',rtt:'RTT',rec:'Récupération (compteur)',mal:'Maladie',at:'Accident du travail',ss:'Sans solde',inj:'Absence injustifiée',form:'Formation',evt:'Événement familial',pat:'Congé paternité',mat:'Congé maternité',pont:'Pont',autre:'Absence'};
function absIdx(){if(DATA&&DATA._absIdx)return DATA._absIdx;const m={};regAll('rhabs').forEach(r=>{if(!r||r.deleted||!r.p||!/^\d{4}-\d{2}-\d{2}$/.test(String(r.du||'')))return;const au=r.au&&r.au>=r.du?String(r.au).slice(0,10):r.du;for(let d=r.du,n=0;d<=au&&n<400;d=gdAddD(d,1),n++){(m[r.p]=m[r.p]||{})[d]=ABS_LIB[r.type]||'Absence';}});if(DATA)DATA._absIdx=m;return m;}
const absDe=(pid,d)=>{const m=absIdx()[pid];return m?m[d]||null:null;};
function semJours(p,mon){const out=[];for(let i=0;i<6;i++){const d=navAddDay(mon,i);const x=ptIdx(p.id,d);const c=x?calc(x):null;const wd=i<5;const fer=wd&&isFerie(d);
    const plan=wd&&planDe(p.id,d).length>0&&!(fer&&!gdPlanExpr(p,d));const sx=x&&x.site?site(x.site):null;
    const sites=(sx&&!sx.bureau&&!sx.stub?[sx]:planDe(p.id,d).map(id=>site(id)).filter(c2=>c2&&!c2.bureau&&!c2.stub)).map(c2=>({id:c2.id,nom:c2.nom}));
    const w=c?Math.round(c.w/60*100)/100:0;out.push({d,h:w>0?w:null,it:c?Math.round(((c.it||0)+(c.rt||0))/60*100)/100:0,plan,ferie:fer||(!wd&&w>0&&isFerie(d)) /* 19/11 nuit : férié travaillé un samedi → au réel aussi */,abs:absDe(p.id,d),sites,futur:d>=DATA.today,incomplet:!!(c&&c.manque)});}
  return out;}
const navMain=(pid,mon)=>{const r=regGet('navliss',pid+'|'+mon);return r&&!r.deleted?r:null;};
/* 19/11 nuit (Ethan : « sur certaines semaines, des règles communes à tout le monde ») — la RÈGLE COMMUNE d'une semaine : registre navliss, id « tous|<lundi> »
   {reel:[jours au réel pour tout le monde], liss:[fériés travaillés lissés quand même], mode:'reel' (toute la semaine aux heures réelles), motif, by, at}.
   Le férié travaillé au réel n'a besoin de rien : il se calcule (src/navette.js). La main sur la semaine d'une personne (navMain) passe avant la règle.
   Personnages de démo (bac à sable) : leur règle est à part (id « l:tous|<lundi> », sur l'appareil seulement, effacée avec le bac à sable) — elle ne touche jamais une vraie personne. */
const navRegleId=demo=>demo?'l:tous':'tous';const estDemo=pid=>!String(pid||'').includes('@');
const navRegle=(mon,pid)=>{const lire=k=>{const r=regGet('navliss',k+'|'+mon);return r&&!r.deleted&&((Array.isArray(r.reel)&&r.reel.length)||(Array.isArray(r.liss)&&r.liss.length)||(Array.isArray(r.ferme)&&r.ferme.length)||r.mode==='reel')?r:null;};return (estDemo(pid)&&lire('l:tous'))||lire('tous');}; /* 24/11 : + ferme:[jours non travaillés pour tout le monde — pont, fermeture], fermeLab (le mot écrit sur la navette) */
function navChoixDe(pid){const L=regAll('navchoix').filter(r=>r&&!r.deleted&&String(r.id).startsWith(pid+'|')&&/^\d{4}-\d{2}$/.test(String(r.id).split('|').pop())&&(r.choix==='reporter'||r.choix==='prime'));
  return {list:L,choix:L.map(r=>({at:navEnd(String(r.id).split('|').pop()),choix:r.choix})),primes:L.filter(r=>r.choix==='prime'&&+r.h>0).map(r=>{const ym=String(r.id).split('|').pop();return {id:'nc:'+ym,at:navEnd(ym),h:+r.h,note:'prime de fin de mois ('+navMoisTxt(ym)+')',by:r.by||''};})};}
const navEdit=me=>!!me&&(me.admin||can(me,'rh.edit')||can(me,'rh.nav'));
const navSaveOpts=pid=>String(pid).includes('@')?undefined:{local:true}; /* personnages de démo : sur l'appareil seulement */
function cptSolde(p,k,upto){const c=cptRow(p.id);if(k==='recup'||k==='report'){const T=cptTL(p,upto);if(k==='recup'){const x=T.cpt;return {h:c.on.recup?x.solde:null,at:x.depart?x.depart.at:null,plafond:x.plafond,T:x};}
    const x=T.rep;return {h:x.solde,at:x.depart?x.depart.at:null,sol:x.depart?x.depart.h:null,ex:x.ex,ent:x.entrees,pr:x.primes,rp:x.replaces,T:x};}
  const s2=c.soldes[k];return {h:s2&&isFinite(+s2.h)?+s2.h:null,at:s2?s2.at:null};}
/* 03/12 (Ethan, L28 : « pour le compteur, affiche le nombre d'heures dispo sur le compteur du gars et ce que ça représente en jours de congé ») : les soldes lus par la
   demande de congé (RH → Absences) — compteur d'heures (à ce jour) et compteurs ajoutés par la RH ; « heures à reporter » à part (prime ou semaine plus légère, pas des congés) */
export function espaceCptSoldes(pid){try{const p=pers(pid);if(!p)return null;const c=cptRow(pid);
  const list=cptList(c).filter(x=>c.on[x.k]&&x.k!=='report').map(x=>{const s2=cptSolde(p,x.k);const h=s2&&s2.h!==null&&s2.h!==undefined&&isFinite(+s2.h)?+s2.h:null;return {k:x.k,label:x.label,h,plafond:x.k==='recup'&&s2?s2.plafond||null:null,at:x.k==='recup'?null:(s2&&s2.at)||null,custom:!!x.custom};});
  const sj=k=>{const x=c.soldes[k];return x&&!x.deleted&&isFinite(+x.j)?{j:+x.j,at:String(x.at||'').slice(0,10)||null}:null;}; /* 04/12 (L41) : soldes CP / RTT importés par la RH, en jours */
  return {contrat:c.contrat,hj:c.contrat/5,list,cp:sj('cp'),rtt:sj('rtt')};}catch(e){console.warn(e);return null;}}
function cptSave(pid,patch){const demo=!String(pid).includes('@');regSet('cpth',pid,patch,demo?{local:true}:undefined);} /* personnages de démo : sur l'appareil seulement */
/* 13/10 (f) — Ethan : « les RH et moi seuls modifions la durée du contrat, les compteurs, et forçons un cas de déplacement ; visibles que par le gérant, la direction, moi et RH » */
const rhVoir=me=>!!me&&(can(me,'rh.voir')||can(me,'rh.edit'));
const rhEdit=me=>!!me&&can(me,'rh.edit');
const fh=v=>nb(Math.round((+v||0)*100)/100);
const navMoisTxt=ym=>ym?MOIS_L[+String(ym).slice(5,7)-1].toLowerCase()+' '+String(ym).slice(0,4):'';
const deMois=ym=>{const t=navMoisTxt(ym);return /^[aeiouéèêâîôû]/i.test(t)?'d\''+t:'de '+t;}; /* « de septembre », « d'août », « d'octobre » */
const departTxt=d=>d?'solde de départ '+fh(d.h)+' h '+(d.mois||ymOfNavEnd(d.at)?'(fin de la navette '+deMois(d.mois||ymOfNavEnd(d.at))+')':'au '+fDate(d.at)):'';
/* ── 13/10 (Ethan : « que les gars, dans leur section Moi, aient leurs heures avec leur navette et leurs variables, et dans le coin de quoi expliquer ») ── */
const GD_JR=['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
const gdTab=(c,w,i)=>{const v=x=>x?String(x).replace('.',','):'—';return `<table class="rc gd-rt"><tr><th>${c.weeks.length>1?'S'+(i+1):'Semaine'}</th>${GD_JR.map(j=>`<th>${j}</th>`).join('')}</tr><tr><td>Repas</td>${w.repas.map(x=>`<td>${v(x)}</td>`).join('')}</tr><tr><td>Nuitée</td>${w.nuit.map(x=>`<td>${v(x)}</td>`).join('')}</tr><tr><td>½ trajet</td>${w.ar.map(x=>`<td>${v(x)}</td>`).join('')}</tr></table>`;};
function gdTablesHTML(casN){return (casN>=2?GD_CAS.filter(c=>c.n===casN):GD_CAS.filter(c=>c.n>=2)).map(c=>`<div class="eq-lab" style="margin-top:6px">Cas ${c.n} — jour par jour${c.weeks.length>1?' (cycle de '+c.weeks.length+' semaines)':''} · ${c.ar} € brut par aller-retour</div><div class="gd-rts">${c.weeks.map((w,i)=>gdTab(c,w,i)).join('')}</div>`).join('');}
function gdLivretHTML(enc){const pdf=regGet('doc','livret_gd');return `${pdf&&(pdf.url||pdf.data)?`<a class="btn sm" href="${esc(pdf.url||pdf.data)}" target="_blank" rel="noopener" data-livret="1">📄 ${esc(pdf.file||'Livret d\'accueil § 2.7 (PDF)')}</a> `:''}${enc?`<label class="btn sm" title="Le PDF des indemnités (livret d'accueil § 2.7) : visible par chacun dans Compagnon → Heures">📎 ${pdf?'Remplacer':'Déposer'} le PDF du livret (§ 2.7)<input type="file" accept="application/pdf" data-gdpdf="1" style="display:none"></label>`:''}`;}
function reglesHTML(casN,contrat){const C=+contrat||35;const b=Math.max(C,35); /* 13/10 (f) : rang absolu (Ethan : « la 36e heure rentre majorée à 25 %, la 44e à 50 % ») */
  return `<div class="gd-regles"><div class="eq-lab">Tes heures</div><div class="eq-s">Contrat ${nb(C)} h par semaine${C>35?` (les heures 36 à ${nb(C)} sont dans ton salaire)`:''}. Heures sup : de la ${b+1}e à la 43e heure à 125 %, de la 44e à la ${HEBDO_MAX}e à 150 %. Si tu as un compteur, elles y entrent majorées (1 h à 125 % = 1 h 15, 1 h à 150 % = 1 h 30) jusqu'à son plafond ; au-delà, elles sont payées. Tu poses des heures de ton compteur comme des congés (35 h = une semaine) ; l'entreprise peut aussi en poser quand il n'y a pas de travail. Au-delà de ${HEBDO_MAX} h dans la semaine : heures à reporter, majorées à l'entrée (× 1,5), payées en prime ou replacées sur une semaine plus légère. Une semaine compte dans le mois de son jeudi.</div>
  <div class="eq-s" style="margin-top:4px"><b>Lissage de la navette</b> : les heures de la semaine sont réparties sur les jours du lundi au vendredi (total arrondi au quart d'heure le plus proche, réparti au pas de ¼ h, le reste sur le dernier jour), 12 h par jour et ${HEBDO_MAX} h par semaine au plus ; un vendredi non travaillé prend le chantier du jeudi ; un jour d'absence ou férié n'est pas lissé (avec un férié et un pont : 3 jours × 12 h = 36 h au plus) ; un férié travaillé garde ses heures réelles ce jour-là (heures majorées, 12 h au plus : ce qui dépasse rejoint le reste de la semaine) et le reste de la semaine est lissé sans lui ; un jour « non travaillé pour tout le monde » (pont, fermeture) posé par les RH n'est ni attendu ni lissé. Tout est au quart d'heure, même une semaine pas encore lissée. Ce qui dépasse va au compteur à reporter, majoré selon le rang de l'heure. Une semaine sous ${nb(C)} h se complète avec le compteur à reporter, puis le compteur d'heures ; s'ils sont vides, c'est du sans solde à poser. Les trajets inter-chantier sont payés à part, à 100 %, jamais majorés. Tes heures réelles restent visibles à côté.</div>
  <div class="eq-lab" style="margin-top:6px">Grands déplacements (livret d'accueil SCR § 2.7)</div>${GD_CAS.map(c=>`<div class="eq-s" style="margin:3px 0"><b>Cas ${c.n} · ${esc(c.label)}</b> — ${esc(c.crit)} : ${esc(c.prise)}</div>`).join('')}${gdTablesHTML(casN)}
  <div class="eq-s" style="margin-top:6px">L'indemnité de trajet (15 € en cas 2, 30 € en cas 3, 50 € en cas 4, brut par aller-retour) n'est due que quand tu rentres chez toi : ½ à l'aller, ½ au retour. Les indemnités peuvent varier avec les jours fériés et les absences.</div><div class="eq-s">${GD_RAPPELS.map(esc).join(' ')}</div>
  <div class="eq-acts" style="margin-top:6px">${gdLivretHTML(false)}</div></div>`;}
async function gdPdfUpload(me,file){if(!/pdf$/i.test(file.type||'')&&!/\.pdf$/i.test(file.name||'')){msg('Un fichier PDF');return;}let url=null,data=null;try{url=A.sync&&A.sync.uploadDoc?await A.sync.uploadDoc('entreprise','docs',file.name,file):null;}catch(e){url=null;}
  if(!url){if(file.size>1.5*1024*1024){msg('Hors connexion et PDF trop gros — reconnecte-toi');return;}data=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(file);});}
  regSet('doc','livret_gd',{kind:'livret',title:'Indemnités grands déplacements (livret d\'accueil § 2.7)',html:'<p>Règles des grands déplacements : les 4 cas, tableaux jour par jour, indemnités de trajet.</p>',req:{none:true},active:true,at:new Date().toISOString(),by:nomC(me),file:file.name,size:file.size,url:url||undefined,data:data||undefined});render();msg('📄 PDF du livret déposé — chacun le retrouve dans Compagnon → Heures');}
function cMaNavette(me){const ym=S.navM||ymOf(todayIso());let N=null;try{N=navetteOf(me,ym);}catch(e){console.warn(e);}if(!N)return '';const W=N.weeks;const r2h=v=>Math.round(v*100)/100;const reelW=w=>w.liss?w.liss.reel:w.total;
  const H=r2h(W.reduce((t,w)=>t+reelW(w),0)),HN=r2h(W.reduce((t,w)=>t+w.total,0));const c=cptRow(me.id);
  const casN=Math.max(0,...W.map(w=>w.cas||0));const eur=(N.ar[2]||0)*15+(N.ar[3]||0)*30+(N.ar[4]||0)*50;const f=d=>d.slice(8)+'/'+d.slice(5,7);const nbH=N.tot.hotel+N.tot.idf;
  const rmaj=+N.hs.reportMaj||r2h(N.hs.report*KREP);const repTxt=Math.abs(rmaj-N.hs.report*KREP)<0.01?'au-delà de '+HEBDO_MAX+' h → à reporter (× 1,5 = '+fh(rmaj)+' h)':'au-delà du plafond → à reporter (majorées selon leur rang = '+fh(rmaj)+' h)';
  const tiles=[[nb(H)+' h','pointées']].concat(Math.abs(HN-H)>0.009?[[nb(HN)+' h','sur la navette (lissées)']]:[]).concat([[nb(N.hs.h125)+' h','heures sup 125 %'],[nb(N.hs.h150)+' h','heures sup 150 %']]).concat(N.hs.report?[[nb(N.hs.report)+' h',repTxt]]:[]).concat(N.it?[[fh(N.it)+' h','inter-chantier (100 %, à part)']]:[]).concat(nbH?[[nbH,'hôtel'+(nbH>1?'s':'')],[N.tot.repas,'repas'],[nb(eur)+' €','indemnités de trajet']]:[]);
  const rows=W.map(w=>{const L=w.liss;const lis=L&&L.etat==='lisse'&&Math.abs(L.total-L.reel)>0.009;return `<tr><td><b>S${w.n}</b><div class="dim" style="font-size:11px">${f(w.mon)} → ${f(navAddDay(w.mon,4))}</div></td><td>${w.main?esc(w.main):'<span class="dim">—</span>'}${w.cas?`<div class="dim" style="font-size:11px">cas ${w.cas}</div>`:''}</td><td class="num">${reelW(w)?nb(reelW(w))+' h':'—'}${L&&(lis||L.etat==='main')?`<div class="dim" style="font-size:10.5px">navette ${nb(w.total)} h</div>`:''}${w.miss?`<div class="dim" style="font-size:10.5px">${w.miss} j sans pointage</div>`:''}${L&&['incomplet','encours','main','reel'].includes(L.etat)?`<div class="dim" style="font-size:10.5px">${esc(L.etatTxt)}</div>`:''}</td><td class="num">${w.hs125||w.hs150?nb(w.hs125)+' + '+nb(w.hs150):'—'}${w.report?`<div style="font-size:10.5px;color:#9a3412">+ ${nb(w.report)} h à reporter</div>`:''}</td></tr>`;}).join('');
  const expl=W.filter(w=>w.liss).map(w=>`<div class="nav-wexp"><b>S${w.n} · ${esc(w.liss.etatTxt)}</b><ul>${w.liss.expl.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
  const cpts=cptList(c).filter(x=>c.on[x.k]).map(x=>{const s=cptSolde(me,x.k);return `<div class="eq-kv"><span>${esc(x.label)}</span><span><b>${s&&s.h!==null&&s.h!==undefined?fh(s.h)+' h':'—'}</b>${x.k==='recup'&&s.plafond?' / '+fh(s.plafond)+' h':''}${x.k==='report'||x.k==='recup'?' <span class="dim">(à ce jour)</span>':s&&s.at?' <span class="dim">(au '+fDate(s.at)+')</span>':''}</span></div>`;}).join(''); /* 13/10 (f) : la personne voit SON solde (lecture) — les réglages restent aux RH */
  return `<div class="card mynav"><h3>🧾 Ma navette <span class="hint">· mes variables du mois</span></h3>
    <div class="eq-wkhead"><button class="eq-wkbtn" data-act="mynavm" data-v="${ymAdd(ym,-1)}" aria-label="Mois précédent">‹</button><div class="eq-wktitle"><b>${MOIS_L[+ym.slice(5)-1]} ${ym.slice(0,4)}</b><span>${W.length?'semaines du '+f(navAddDay(W[0].mon,-1))+' au '+f(navAddDay(W[W.length-1].mon,6)):''}</span></div><button class="eq-wkbtn" data-act="mynavm" data-v="${ymAdd(ym,1)}" aria-label="Mois suivant">›</button></div>
    <div class="ac-stats" style="margin:8px 0">${tiles.map(([b,t])=>`<div class="ac-stat"><b>${b}</b><small>${t}</small></div>`).join('')}</div>
    <div style="overflow:auto"><table class="rc af-tab"><tr><th>Semaine</th><th>Chantier</th><th>Heures</th><th>H. sup 125 + 150 %</th></tr>${rows}</table></div>
    ${expl?`<details class="nav-expl" style="margin-top:6px"${S.navWexp?' open':''}><summary class="dim" style="cursor:pointer;font-size:12.5px;min-height:38px;display:flex;align-items:center">🧮 Semaine par semaine : comment on arrive à la navette</summary>${expl}</details>`:''}
    ${cpts?`<div class="eq-lab" style="margin-top:8px">Mes compteurs</div>${cpts}`:''}
    <div class="eq-acts" style="margin-top:8px"><button class="btn sm" data-act="mynav" data-v="${ym}">⬇ Ma navette (Excel)</button></div>
    <details class="gd-explain" style="margin-top:6px"${S.navExplain?' open':''}><summary class="dim" style="cursor:pointer;font-size:12.5px;min-height:38px;display:flex;align-items:center">❓ Comment c'est calculé (heures, grands déplacements)</summary>${reglesHTML(casN,c.contrat)}</details></div>`;}
function navetteOf(p,ym){const M=gdMonthDays(p,ym);const by={};M.rows.forEach(r=>r.days.forEach(x=>{by[x.d]={x,cas:r.cas};}));
  const sitesOf=d=>gdJourIds(p,d).map(id=>site(id)).filter(c=>c&&!c.bureau&&!c.stub).map(c=>{const g=gdOf(p,c.id); /* 24/11 : le chantier pointé d'abord (kilomètres, hôtel province / Île-de-France) */const ll=c.ll||(c.ville?GEOCODE[String(c.ville).trim().toLowerCase()]:null);return {id:c.id,nom:c.nom,km:g&&g.ok?g.km:null,idf:!!(ll&&inIDF(+ll[0],+ll[1]))};});
  const hoursOf=d=>{const x=ptDe(p.id,d);if(!x)return null;const c=calc(x);return c.total>0?Math.round(c.total/60*100)/100:null;};
  const day=d=>{const e=by[d];const x=e&&e.x;const sites=sitesOf(d);const wd=D(d).getDay();const fer=isFerie(d);const worked=x?!!x.worked:(wd>=1&&wd<=5&&sites.length>0&&!(fer&&!gdPlanExpr(p,d)&&!gdPtIds(p,d)));
    return {sites,worked,ferie:fer&&wd>=1&&wd<=5,hours:hoursOf(d),N:x?x.N:0,L:x?x.L:0,D:x?x.D:0,ar:x?x.ar:0,cas:e?e.cas:0};};
  const c=cptRow(p.id);const W=navWeeks(ym);const last=W.length?navAddDay(W[W.length-1],6):ym+'-28';
  /* 13/10 (f) : compteurs du mois (moteur src/compteurs.js) → cases vertes pré-remplies ; heures replacées ajoutées à leur semaine ; jours de repos / posés notés */
  const TL=cptTL(p,last);const MC=moisCompteurs(TL,ym);const on=!!c.on.recup;
  const cpt=MC?{on,plafond:c.plafond,recup:on?MC.cpt.prev:null,pris:on?MC.cpt.pris:0,pay125:MC.cpt.pay125,pay150:MC.cpt.pay150,report:c.on.report?MC.rep.prev:null,prime:MC.rep.primes,repl:MC.rep.replaces,reconstitue:on&&MC.cpt.reconstitue}:{on};
  const recup={};TL.cpt.ev.filter(e=>(e.t==='repos'||e.t==='pose')&&MC&&e.d>=MC.d0&&e.d<=MC.d1).forEach(e=>{(recup[e.d]=recup[e.d]||[]).push({type:e.t,h:-e.delta});});
  const a=p.adresse||{};const N=buildNavette({ym,nom:p.nom||'',prenom:p.prenom||'',adresse:[a.voie,[a.cp,a.ville].filter(Boolean).join(' ')].filter(Boolean).join(' - '),day,today:fDate(todayIso()),contrat:c.contrat,cpt,repl:MC?MC.repl:{},recup,
    liss:mon=>TL.liss&&TL.liss[mon]?TL.liss[mon]:null}); /* 10/11 nuit : semaines lissées (même calcul que les compteurs) */
  N.mc=MC;N.choix=regGet('navchoix',p.id+'|'+ym);if(N.choix&&N.choix.deleted)N.choix=null;N.repFin=MC&&MC.rep?MC.rep.fin:null;return N;}
const navFile=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
/* 24/11 (Ethan : « si tu peux mettre le vrai logo sur les navettes ») — le logo vient de Administration → 🏢 Entreprise (ENT.logo, une image en data: URL : png, jpeg, webp ou svg).
   On le redessine en PNG (Excel ne lit ni le svg ni le webp), assez grand pour rester net à l'impression ; pas de logo réglé ou image illisible → null : la navette garde le texte « SCR », comme avant. */
let NAVLOGO=null;
async function navLogo(){try{const E=A&&typeof A.ent==='function'?A.ent():null;const src=E&&E.logo;if(!src||typeof src!=='string'||!/^data:image\//i.test(src))return null;if(NAVLOGO&&NAVLOGO.src===src)return NAVLOGO.v;
    const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('logo illisible'));i.src=src;});
    const w0=img.naturalWidth||img.width||300,h0=img.naturalHeight||img.height||150;if(!(w0>0&&h0>0))return null;const svg=/^data:image\/svg/i.test(src);
    const k=Math.min(450/w0,168/h0,svg?Infinity:1);const w=Math.max(1,Math.round(w0*k)),h=Math.max(1,Math.round(h0*k)); /* 3 × la taille posée dans la feuille (150 × 56 px) ; une image plus petite n'est pas agrandie */
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);const b64=String(cv.toDataURL('image/png')).split(',')[1]||'';const bin=atob(b64);if(bin.length<60)return null;const data=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)data[i]=bin.charCodeAt(i);
    const v={data,ext:'png',w,h};NAVLOGO={src,v};return v;}catch(e){console.warn('logo navette',e);return null;}}
const navMedia=LG=>LG?{media:{logo:{data:LG.data,ext:'png'}}}:undefined;
async function navDownload(sheets,name,LG){const bytes=await makeStyledXlsx(sheets,NAV_STYLES,navMedia(LG));const u=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const el=document.createElement('a');el.href=u;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}
/* qui a une navette ce mois-ci : planifié, pointé ou en grand déplacement sur une des semaines du mois (ou un jour de régul.) */
function navPeople(ym){const W=navWeeks(ym);if(!W.length)return [];const first=navAddDay(W[0],-1),last=navAddDay(W[W.length-1],6);const [y,m]=ym.split('-').map(Number);const fin=ym+'-'+pad(new Date(y,m,0).getDate());const end=fin>last?fin:last;
  return gdPeople().filter(p=>{for(let d=first;d<=end;d=navAddDay(d,1)){if(planDe(p.id,d).length||ptDe(p.id,d))return true;}return false;}).sort((a,b)=>nomC(a).localeCompare(nomC(b),'fr'));}
function navSummary(N){const W=N.weeks;if(!W.length)return '';const miss=W.reduce((s,w)=>s+w.miss,0);const f=d=>d.slice(8)+'/'+d.slice(5,7);
  return `Semaines comptées : ${f(navAddDay(W[0].mon,-1))} → ${f(navAddDay(W[W.length-1].mon,6))} (jeudi dans le mois)${N.regulTo?' · fin du mois en régul. sur '+N.regulTo:''} · ${N.tot.hotel+N.tot.idf} hôtel${N.tot.hotel+N.tot.idf>1?'s':''}${N.tot.idf?' (dont '+N.tot.idf+' IDF)':''} · ${N.tot.repas} repas · ${['2','3','4'].filter(k=>N.ar[k]).map(k=>N.ar[k]+' trajet'+(N.ar[k]>1?'s':'')+' à '+({2:15,3:30,4:50})[k]+' €').join(' · ')||'pas de trajet indemnisé'} · HS : ${nb(N.hs.h125)} h à 125 %, ${nb(N.hs.h150)} h à 150 %${N.hs.report?` · <b style="color:#9a3412">${nb(N.hs.report)} h au-delà de 48 h → compteur à reporter</b>`:''}${miss?` · <b style="color:#9a3412">${miss} jour${miss>1?'s':''} travaillé${miss>1?'s':''} sans pointage</b> (heures à saisir dans l'Excel)`:''}${(()=>{const nl=W.filter(w=>w.liss&&w.liss.etat==='lisse').length,ni=W.filter(w=>w.liss&&w.liss.etat==='incomplet').length,nm=W.filter(w=>w.liss&&w.liss.flags.includes('main')).length;return (nl?' · '+nl+' semaine'+(nl>1?'s':'')+' lissée'+(nl>1?'s':''):'')+(nm?' · '+nm+' réglée'+(nm>1?'s':'')+' à la main':'')+(ni?` · <b style="color:#9a3412">${ni} à compléter</b> (Tracé RH → Navettes)`:'')+(N.it?' · inter-chantier '+fh(N.it)+' h (100 %)':'');})() /* 10/11 nuit : lissage */}`;}
export function espaceCompteurs(pid,upto){if(!DATA)DATA=buildData();return cptTL(pers(pid),upto);} /* tests / outillage : la frise des compteurs d'une personne */
export {HAB_TYPES,cTableHabs,habsDe}; /* 10/11 : module Ressources humaines (tracerh.js) */
export function espaceNavette(pid,ym){if(!DATA)DATA=buildData();const p=pers(pid);const N=navetteOf(p,ym);return {N,sheet:navetteSheet(N,nomC(p)),people:navPeople(ym).map(x=>x.id)};} /* tests / outillage */
/* ── 10/11 nuit : Tracé RH → Navettes (contrôle des navettes, cas d'exception, choix de fin de mois) — tracerh.js lit et écrit par ici ── */
export function espaceNavMois(ym){if(!DATA)DATA=buildData();return navPeople(ym).map(p=>{let N=null;try{N=navetteOf(p,ym);}catch(e){console.warn('navette',p.id,e);}return N?{p,N,c:cptRow(p.id),ag:gdAgence(p)}:null;}).filter(Boolean);} /* 24/11 : ag = intérimaire sans adresse — ses nuitées et repas sont calculés par l'agence */
export function espaceNavRegler(pid,mon,patch){if(!DATA)DATA=buildData();const me=pers(S.me);if(!navEdit(me))return {ok:false,why:'Réservé à la RH et au responsable d\'exploitation (droit « contrôler les navettes »)'};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(mon)))return {ok:false,why:'semaine inconnue'};const id=pid+'|'+mon;
  if(!patch){regDelete('navliss',id,navSaveOpts(pid));return {ok:true};}
  regSet('navliss',id,Object.assign({},patch,{by:nomC(me),at:new Date().toISOString()}),Object.assign({replace:true},navSaveOpts(pid)||{}));return {ok:true};}
export function espaceNavRegle(mon){if(!DATA)DATA=buildData();const me=pers(S.me);return navRegle(mon,me?me.id:'@');} /* la règle que voit (et règle) la personne connectée : celle des personnages de démo si elle en est un */
/* ── 19/11 nuit (Ethan : « un endroit de contrôle que tous les salariés ont bien des heures ou une absence tout le temps … quelque chose de visuel et facile à comprendre mais de
   contrôle global : calendrier des absences de tous les salariés, et sur chaque semaine la vue d'ensemble de tout le monde, sur quel chantier, et alerte si quelqu'un n'a pas
   d'heure sur une semaine et pas d'absence déclarée ») — CONTRÔLE GLOBAL : chaque jour de chaque personne a un état, lu dans ce qui existe (pointages, planning, absences, fériés).
   pt = des heures pointées · abs = absence déclarée (Tracé RH) · fer = férié · pont · we = week-end · repos = vendredi non travaillé d'une semaine qui a déjà ses heures
   (rythme 4 jours) · futur = pas encore passé · hors = pas dans l'entreprise (avant l'entrée, après la fin du contrat) ou intérimaire pas placé ce jour-là ·
   np = la personne ne pointe pas · TROU = jour de semaine passé SANS HEURES NI ABSENCE (planifié ou non pour un salarié ; planifié seulement pour un intérimaire). */
const absTIdx=()=>{if(DATA&&DATA._absIdxT)return DATA._absIdxT;const m={};regAll('rhabs').forEach(r=>{if(!r||r.deleted||!r.p||!/^\d{4}-\d{2}-\d{2}$/.test(String(r.du||'')))return;const au=r.au&&r.au>=r.du?String(r.au).slice(0,10):r.du;for(let d=r.du,n=0;d<=au&&n<400;d=gdAddD(d,1),n++){(m[r.p]=m[r.p]||{})[d]=r.type||'autre';}});if(DATA)DATA._absIdxT=m;return m;};
const ctlPeople=()=>DATA.personnes.filter(p=>(p.active||p.invite)&&p.type!=='visiteur').sort((a,b)=>nomC(a).localeCompare(nomC(b),'fr')); /* 10/12 (Ethan, L12 : « dans RH tout le monde doit apparaître, même les comptes pas actifs ») : + comptes pas encore activés */ /* tout le monde (calendrier des absences) ; « suivi » = ceux dont on contrôle les heures */
const ctlSuivi=p=>p.type==='interim'||p.poste==='chef'||POSTE_FAM[p.poste]==='terrain'||can(p,'pointage.self');
export const espaceSuitHeures=p=>{try{return !!p&&ctlSuivi(p);}catch(e){return true;}}; /* 14/12 (Ethan, Word du 10/12 L25 : « des heures que pour les opérateurs et chefs de chantier ; bureau et autres non, ou au cas par cas ») : le cas par cas = le droit « Pointer sa journée » */ /* ceux qu'on place sur les chantiers (terrain, chefs, intérimaires) et toute personne qui pointe */
function ctlSemaine(p,mon){const C=cptRow(p.id).contrat;const J=semJours(p,mon);const pointe=can(p,'pointage.self');const interim=p.type==='interim';const T=absTIdx()[p.id]||{};
  const ent=p.entree?String(p.entree).slice(0,10):'',fin=p.contrat&&p.contrat.fin?String(p.contrat.fin).slice(0,10):'';
  const out=J.map((x,i)=>{const hors=!!((ent&&x.d<ent)||(fin&&x.d>fin));const st=x.h!==null?'pt':hors?'hors':x.ferie||(i<5&&isFerie(x.d))?'fer':x.abs?'abs':i===5?'we':x.futur?'futur':'';
    return {d:x.d,i,st,h:x.h,abs:x.abs||null,absT:x.abs?(T[x.d]||'autre'):null,sites:(x.sites||[]).map(c=>c.nom),plan:!!x.plan,incomplet:!!x.incomplet&&!x.futur,ferie:!!x.ferie};});
  if(out[0].st===''&&out[1].st==='fer')out[0].st='pont';if(out[4].st===''&&out[3].st==='fer')out[4].st='pont'; /* comme le lissage : le jour entre le week-end et le férié */
  {const RG=navRegle(mon,p.id);const F=new Set(RG&&Array.isArray(RG.ferme)?RG.ferme.map(d=>String(d).slice(0,10)):[]);if(F.size){const lab=String(RG.fermeLab||'Pont').slice(0,24);out.forEach(x=>{if(x.i<5&&F.has(x.d)&&(x.st===''||x.st==='pont'||x.st==='futur')&&pointe&&!(interim&&!x.plan)){x.st='pont';x.ferme=true;x.lab=lab;}});}} /* seulement pour qui était attendu ce jour-là (quelqu'un qui ne pointe pas, un intérimaire pas placé : rien à montrer) */ /* 24/11 : jour « non travaillé pour tout le monde » de la règle commune (pont, fermeture) — ni attendu, ni à régulariser */
  const reel=Math.round(out.reduce((t,x)=>t+(x.h||0),0)*100)/100;const n=out.filter(x=>x.i<5&&(x.st==='pt'||x.st==='')).length;const cible=C/5*n;
  out.forEach(x=>{if(x.st!=='')return;x.st=!pointe?'np':interim&&!x.plan?'hors':x.i===4?'repos':'trou';}); /* 24/11 (Ethan : « les vendredis ne doivent pas donner de à régulariser, on travaille rarement le vendredi ») : un vendredi sans heures ni absence n'est jamais un manque — avant, il l'était quand la semaine n'avait pas ses heures */
  const dim=navAddDay(mon,6);const xs=ptIdx(p.id,dim);const cs=xs?calc(xs):null;const hs=cs?Math.round(cs.w/60*100)/100:0;const sd=xs&&xs.site?site(xs.site):null; /* le dimanche : hors navette, montré s'il est pointé */
  out.push({d:dim,i:6,st:hs>0?'pt':'we',h:hs>0?hs:null,abs:null,absT:null,sites:sd&&!sd.stub&&!sd.bureau?[sd.nom]:[],plan:false,incomplet:false,ferie:hs>0&&isFerie(dim)});
  out.forEach(x=>{x.ferT=x.st==='pt'&&!!x.ferie;}); /* 24/11 : férié TRAVAILLÉ (heures majorées) — marqué dans la grille de la semaine et le calendrier */
  const trous=out.filter(x=>x.st==='trou').map(x=>x.d),inc=out.filter(x=>x.incomplet).map(x=>x.d);
  return {mon,n:numSemaine(mon),h:reel,contrat:C,jours:out,trous,inc,vide:trous.length>0&&!out.some(x=>x.i<5&&(x.st==='pt'||x.st==='abs'))};}
/* 24/11 (Ethan : « le contrôle, il devrait y en avoir deux : une vue sur le réel pointé comme là, et une vue sur les navettes, le lissé, avec la même vue ») — opt.liss : chaque
   semaine porte aussi sa version NAVETTE (w.liss = la semaine lissée, le même calcul que la navette Excel et les compteurs : heures par jour, état, heures sup). */
export function espaceRhControle(ym,opt){if(!DATA)DATA=buildData();const avecLiss=!!(opt&&opt.liss);const [y,m]=String(ym).split('-').map(Number);const d1=ym+'-01',dN=ym+'-'+pad(new Date(y,m,0).getDate());
  const W=[];for(let mon=cptMonday(d1),k=0;mon<=dN&&k<7;mon=navAddDay(mon,7),k++)W.push(mon);
  /* le mois affiché : les semaines qui le touchent ; un jour d'un autre mois est montré (heures, absence) mais ne compte pas ici — il se contrôle dans son mois */
  const dans=d=>d>=d1&&d<=dN;
  const finL=opt&&/^\d{4}-\d{2}-\d{2}$/.test(String(opt.upto||''))?String(opt.upto):(W.length?navAddDay(W[W.length-1],6):dN); /* opt.upto : jusqu'où dérouler les compteurs — le même pour deux mois lus d'affilée (tableau de bord) = un seul calcul par personne */
  return {ym,d1,dN,today:DATA.today,liss:avecLiss,weeks:W.map(mon=>({mon,n:numSemaine(mon)})),people:ctlPeople().map(p=>{let TL=null;if(avecLiss&&ctlSuivi(p)){try{TL=cptTL(p,finL);}catch(e){console.warn('contrôle navette',p.id,e);}}const S2=W.map(mon=>{const w=ctlSemaine(p,mon);w.liss=TL&&TL.liss&&TL.liss[mon]?TL.liss[mon]:null;w.jours.forEach(j=>{if(!dans(j.d)){j.am=true;if(j.st==='trou')j.st='am';j.incomplet=false;}});w.trous=w.trous.filter(dans);w.inc=w.inc.filter(dans);w.vide=w.vide&&w.trous.length>0;return w;});const by={};S2.forEach(w=>w.jours.forEach(j=>{by[j.d]=j;}));
    return {p,interim:p.type==='interim',suivi:ctlSuivi(p),pointe:can(p,'pointage.self'),agence:p.agence||(p.contrat&&p.contrat.agence)||'',fin:p.contrat&&p.contrat.fin||'',poste:(poste(p)||{}).label||p.poste||'',weeks:S2,by,trous:S2.flatMap(w=>w.trous),inc:S2.flatMap(w=>w.inc)};})};}
/* 24/11 (Ethan : « le tableau de bord du module RH est peut-être à retravailler, il ne remonte rien ») — ce qu'il reste à faire côté grands déplacements : semaines à accorder
   (la semaine dernière et celle en cours), adresses à vérifier, intérimaires calculés par l'agence. Lecture seule ; opt.pop = la population affichée. */
export function espaceRhAFaire(opt){if(!DATA)DATA=buildData();const ok=gdPop(opt);const out={gd:0,gdWk:[],adr:0,ag:0};
  try{[-1,0].forEach(k=>{let n=0;gdPeople().filter(ok).forEach(p=>{const w=gdWeekOf(p,k);if(w&&w.g.ok&&w.g.cas.n>1&&!gdAccOf(p.id,w.wk))n++;});if(n){out.gd+=n;out.gdWk.push({k,n,s:numSemaine(semaineDe(k)[0])});}});}catch(e){console.warn('rh : à faire (gd)',e);}
  try{out.adr=gdAddrIssues([]).filter(x=>x.c||ok(x.p)).length;}catch(e){console.warn('rh : à faire (adresses)',e);}
  try{out.ag=gdPeople().filter(ok).filter(gdAgence).length;}catch(e){}return out;}
export function espaceGdBareme(){if(!DATA)DATA=buildData();return gdBareme();} /* montants réglés (nuit province, nuit Île-de-France, repas) ou null */
export function espaceNavRegleSet(mon,patch){if(!DATA)DATA=buildData();const me=pers(S.me);if(!navEdit(me))return {ok:false,why:'Réservé à la RH et au responsable d\'exploitation (droit « contrôler les navettes »)'};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(mon)))return {ok:false,why:'semaine inconnue'};const id=navRegleId(estDemo(me.id))+'|'+mon;const opts=navSaveOpts(me.id); /* personnage de démo : sa règle à part, sur l'appareil seulement */
  if(!patch){regDelete('navliss',id,opts);return {ok:true};}
  regSet('navliss',id,Object.assign({},patch,{by:nomC(me),at:new Date().toISOString()}),Object.assign({replace:true},opts||{}));return {ok:true};}
export function espaceNavChoisir(pid,ym,choix,h,note){if(!DATA)DATA=buildData();const me=pers(S.me);if(!navEdit(me))return {ok:false,why:'Réservé à la RH et au responsable d\'exploitation (droit « contrôler les navettes »)'};
  if(!/^\d{4}-\d{2}$/.test(String(ym)))return {ok:false,why:'mois inconnu'};const id=pid+'|'+ym;
  if(!choix){regDelete('navchoix',id,navSaveOpts(pid));return {ok:true};}
  if(choix!=='reporter'&&choix!=='prime')return {ok:false,why:'choix inconnu'};
  regSet('navchoix',id,{choix,h:choix==='prime'?Math.max(0,Math.round((+h||0)*100)/100):null,note:note||'',by:nomC(me),at:new Date().toISOString()},Object.assign({replace:true},navSaveOpts(pid)||{}));return {ok:true};}
export const espaceNavDroit=()=>{if(!DATA)DATA=buildData();return navEdit(pers(S.me));};
/* 10/11 nuit : les heures RÉELLES d'un pointage (débours de Tracé Affaire — jamais la navette lissée) : travail, inter-chantier de la journée, trajet entre deux journées */
export function espaceHeuresReelles(x){if(!DATA)DATA=buildData();const c=calc(x);
  /* 19/11 soir (Ethan : deux chantiers dans la journée, « ça arrive souvent ») — parSite : les heures de la journée ventilées par chantier (travail sur le chantier où il est,
     trajet de la journée sur le chantier d'arrivée) ; le trajet entre deux journées (payé à part) reste sur le chantier du pointage. La somme de parSite = h. */
  const h=(c.w+c.it+(c.rt||0))/60;let parSite;
  if(c.parSite.length<=1)parSite=[{site:(c.parSite[0]&&c.parSite[0].site)||x.site||null,h}]; /* un seul chantier dans la journée (le cas général) : exactement le total d'avant */
  else{parSite=c.parSite.map(o=>({site:o.site||x.site||null,h:o.min/60}));if(c.rt){const o=parSite.find(z=>z.site===(x.site||null));if(o)o.h+=c.rt/60;else parSite.push({site:x.site||null,h:c.rt/60});}}
  return {w:c.w/60,it:c.it/60,rt:(c.rt||0)/60,h,fin:!!c.fin,manque:!!c.manque,enCours:!!c.enCours,parSite};}
/* les chantiers touchés par un pointage (celui du pointage, ceux d'arrivée de ses trajets) — pour retrouver vite les pointages d'une affaire */
/* 10/12 (Ethan, Word du 09/12 soir, L21 : « quand un gars est pointé sur le chantier, toutes ses habilitations doivent se ranger et rester … dans Qualifications
   soudeurs et manchonneurs, pour faciliter le DOE ; téléchargeable d'un coup, avec un menu pour cocher / décocher des personnes ») : toute personne pointée UN jour
   sur le chantier (pointage du jour ou trajets de la journée) — elle reste dans la liste ensuite ; ses habilitations à jour de sa fiche (RH / passeport) */
export function espaceHabsChantier(siteId){try{if(!DATA)DATA=buildData();if(!siteId)return [];const by={};
  (POINTAGES||[]).forEach(x=>{if(!x||!x.p||!x.d)return;let ids=[];try{ids=espaceSitesPt(x);}catch(e){ids=x.site?[x.site]:[];}if(!ids.includes(siteId))return;const o=by[x.p]||(by[x.p]={j:new Set(),first:x.d,last:x.d});o.j.add(x.d);if(x.d<o.first)o.first=x.d;if(x.d>o.last)o.last=x.d;});
  return Object.keys(by).map(pid=>{const p=pers(pid)||{id:pid,prenom:'',nom:pid};const o=by[pid];
    const habs=(DATA.habilitations||[]).filter(h=>h.p===pid).map(h=>({type:h.type,label:(HAB_TYPES[h.type]||{}).label||h.type,date:h.date||'',fin:h.fin||'',ref:h.ref||'',fileName:h.fileName||'',hasFile:!!h.fileData,etat:etatHab(h)}));
    return {id:pid,nom:nomC(p),poste:(poste(p)||{}).label||p.poste||'',jours:o.j.size,first:o.first,last:o.last,habs};}).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));}catch(e){console.warn('habilitations du chantier',e);return [];}}
export function espaceHabFile(pid,type){try{if(!DATA)DATA=buildData();const h=(DATA.habilitations||[]).find(x=>x.p===pid&&x.type===type);return h&&h.fileData?{fileName:h.fileName||type,fileData:h.fileData}:null;}catch(e){return null;}}
export function espaceSitesPt(x){if(!x)return [];const ev=x.events||[];if(!ev.some(e=>e.t==='leave'||e.t==='arrive'))return x.site?[x.site]:[];if(!DATA)DATA=buildData();const L=[];calc(x).parSite.forEach(o=>{const id=o.site||x.site;if(id&&!L.includes(id))L.push(id);});if(x.site&&!L.includes(x.site))L.push(x.site);return L;}
function vGDPersonne(me,enc,opt){const B=gdBareme();const P=gdPeople().filter(gdPop(opt)).sort((a,b)=>nomC(a).localeCompare(nomC(b),'fr'));const pid=S.gdPid&&P.some(p=>p.id===S.gdPid)?S.gdPid:(P[0]&&P[0].id);const p=pid?pers(pid):null;const ym=S.gdMonth||ymOf(todayIso());
  const sel=`<div class="card" style="padding:8px 12px"><div class="eq-2sel"><div><label class="f" style="margin-top:0">Personne</label><select class="f" data-chg="gdPid">${(()=>{const o=x=>`<option value="${esc(x.id)}"${x.id===pid?' selected':''}>${esc(nomC(x))} — ${esc(POSTES_ESP[x.poste]?POSTES_ESP[x.poste].label:x.poste)}</option>`;const Sa=P.filter(x=>x.type!=='interim'),In=P.filter(x=>x.type==='interim');return Sa.length&&In.length?`<optgroup label="Salariés">${Sa.map(o).join('')}</optgroup><optgroup label="Intérimaires">${In.map(o).join('')}</optgroup>`:P.map(o).join('');})()}</select></div><div><label class="f" style="margin-top:0">Mois</label><div class="eq-wkhead"><button class="eq-wkbtn" data-act="gdmonth" data-v="${ymAdd(ym,-1)}" aria-label="Mois précédent">‹</button><div class="eq-wktitle"><b>${MOIS_L[+ym.slice(5)-1]} ${ym.slice(0,4)}</b><span>${ym===ymOf(todayIso())?'ce mois-ci':ym<ymOf(todayIso())?'historique':'à venir'}</span></div><button class="eq-wkbtn" data-act="gdmonth" data-v="${ymAdd(ym,1)}" aria-label="Mois suivant">›</button></div></div></div></div>`;
  if(!p)return sel+'<div class="card"><div class="eq-s">Personne de terrain dans l\'annuaire'+(opt&&opt.pop==='int'?' (intérimaires)':opt&&opt.pop==='sal'?' (salariés)':'')+'.</div></div>';
  const W=gdMonthWeeks(ym);const CW=gdCalWeeks(ym);ensureWeeks([...new Set(W.concat(CW).flatMap(w=>[-1,0,1,2,3,4,5,6,7,8,9,10,11,12].map(i=>weekKey(semaineDe(w.k-i)[0]))))]);
  const a=p.adresse||{};const hk=addrKey(a);const loc=hk?GEOCODE[hk]:undefined;const q=hk?GEOQ[hk]:null;
  const rows=W.map(({mon,k})=>{const w=gdWeekOf(p,k);const wk=weekKey(mon);const acc=gdAccOf(p.id,wk);return {mon,k,wk,w,acc};});
  const M=gdMonthDays(p,ym);const TA=M.T.acc,TC=M.T.calc;
  const T={jours:0,acc:0,aacc:0,gd:0};rows.forEach(r=>{const src=r.acc?r.acc.accord:(r.w&&r.w.g.ok?gdSnap(r.w):null);if(!src)return;T.jours+=+src.jours||0;if(src.cas>1){T.gd++;if(r.acc)T.acc++;else T.aacc++;}});
  const line=r=>{const w=r.w;const js=semaineDe(r.k);const sites=w?w.ids.map(id=>site(id)).filter(c=>!c.bureau):[];const g=w&&w.g;const s2=w&&w.semaine;const src=r.acc?r.acc.accord:null;const cur=w&&g&&g.ok?gdSnap(w):null;const ch=src&&cur&&gdDiff(src,cur);
    const nT=src?+src.nuits||0:cur&&cur.cas>1?+cur.nuits||0:null;let nI=0;if(nT){try{nI=Math.min(nT,gdSplitDays(p,r.mon,gdWeekDays(p,r.mon,r.k).days).idf);}catch(e){console.warn(e);}} /* 24/11 : hôtel province / Île-de-France (comme la navette) */
    return `<tr${r.mon>todayIso()?' class="dim"':''}><td><b>S${numSemaine(r.mon)}</b><div class="dim" style="font-size:11px">${fDate(js[0]).slice(0,5)} → ${fDate(js[4]).slice(0,5)}</div></td><td>${sites.length?sites.map(c=>esc(c.nom)).join('<br>'):'<span class="dim">pas planifié</span>'}${w?`<div class="dim" style="font-size:11px">${w.jours.filter(Boolean).length} j</div>`:''}</td><td>${g?(g.ok?`<b>cas ${g.cas.n}</b>${gdForceTag(g,me)}${gdKm(g)?' · '+gdKm(g):''}${s2&&s2.cycle>1?`<div style="font-size:11px">${s2.detente?'🏠 '+(s2.retWhy==='absence'?'retour (absent ensuite)':'détente '+(w.x?'(exception)':'(auto)')):'S'+(s2.idx+1)+'/'+s2.cycle+(w.x?' · réglé':'')}</div>`:''}`:`<span style="color:#7a5200;font-size:11.5px">${esc(g.why)}</span>`):'—'}</td><td class="num" data-gdh="prov">${nT===null?'—':nT-nI}</td><td class="num" data-gdh="idf">${nT===null?'—':nI}</td><td class="num">${src?src.repas:cur&&cur.cas>1?cur.repas:'—'}</td><td class="num">${src?nb(src.eur)+' €':cur&&cur.cas>1?nb(cur.eur)+' €':'—'}</td><td>${r.acc?`<span class="eq-tag ${ch?'warn':'ok'}">${ch?'⚠ planning changé':'✓ accordé'}</span><div class="dim" style="font-size:10.5px">${esc(r.acc.by||'')} · ${fDate(String(r.acc.at||'').slice(0,10))}</div>${ch?`<div class="dim" style="font-size:10.5px">recalcul : ${cur.nuits} n · ${cur.repas} r · ${nb(cur.eur)} €</div>`:''}`:cur&&cur.cas>1?'<span class="eq-tag" style="color:#7a5200">à accorder</span>':''}${enc&&w&&g&&g.ok&&g.cas.n>1?`<div class="eq-acts" style="margin:4px 0 0">${r.acc?`<button class="btn sm" data-act="gdacc" data-v="${esc(p.id)}|${r.k}" title="Ré-accorder avec le planning actuel">↻</button><button class="btn sm" data-act="gdaccx" data-v="${esc(p.id)}|${r.wk}" title="Retirer l'accord" style="color:#9b2c22">✕</button>`:`<button class="btn sm primary" data-act="gdacc" data-v="${esc(p.id)}|${r.k}">✓ Accorder</button>`}</div>`:''}</td></tr>`;};
  const NAV=gdNavRows(p,ym,M);
  return sel+`<div class="card"><h3>${esc(nomC(p))} <span class="hint">· ${esc(POSTES_ESP[p.poste]?POSTES_ESP[p.poste].label:p.poste)}${p.type==='interim'?' · intérim':''}</span></h3>
      <div class="eq-s">🏠 ${a.ville?esc([a.voie,a.cp,a.ville].filter(Boolean).join(' ')):'<b style="color:#9b2c22">adresse inconnue</b>'} ${a.ville?(loc?(q&&q.src==='nom'?'<span class="eq-tag warn" title="Le code postal n\'a pas permis de la trouver : localisée par le nom de la ville seul — homonyme possible">📍 localisée par le nom seul</span>':'<span class="eq-tag ok">📍 localisée</span>'):loc===null?'<span class="eq-tag warn">⚠ introuvable — vérifie le code postal et la ville</span>':'<span class="eq-tag">localisation…</span>'):''} ${enc?`<button class="btn sm" data-act="fiche" data-v="${esc(p.id)}">Fiche</button>`:''}</div>
      <div class="ac-stats" style="margin:8px 0"><div class="ac-stat ${TA.N-TA.NI?'ok':''}" data-gdt="prov"><b>${TA.N-TA.NI}</b><small>nuits province accordées${TC.N-TC.NI?' · +'+(TC.N-TC.NI)+' à accorder':''}</small></div><div class="ac-stat ${TA.NI?'ok':''}" data-gdt="idf"><b>${TA.NI}</b><small>nuits Île-de-France accordées${TC.NI?' · +'+TC.NI+' à accorder':''}</small></div><div class="ac-stat ${TA.R?'ok':''}"><b>${TA.R}</b><small>repas accordés${TC.R?' · +'+TC.R+' à accorder':''}</small></div><div class="ac-stat"><b>${String(TA.ar+TC.ar).replace('.',',')}</b><small>trajets A/R (détentes)</small></div><div class="ac-stat"><b>${nb(TA.eur+TC.eur)} €</b><small>indemnités trajet</small></div>${B?`<div class="ac-stat" data-gdt="eur" title="${esc(gdBaremeTxt(B))}"><b>${nb(gdEur(B,{hotel:TA.N+TC.N-TA.NI-TC.NI,idf:TA.NI+TC.NI,repas:TA.R+TC.R}))} €</b><small>hôtel + repas (montants réglés)</small></div>`:''}<div class="ac-stat ${T.aacc?'warn':T.acc?'ok':''}"><b>${T.acc} / ${T.acc+T.aacc}</b><small>semaines accordées</small></div>${M.T.adj?`<div class="ac-stat"><b>${M.T.adj}</b><small>jour${M.T.adj>1?'s':''} ajusté${M.T.adj>1?'s':''} à la main</small></div>`:''}</div>
      <div class="eq-lab">Le mois jour par jour <span class="dim">· 🌙 nuitée (<b style="color:#1f4fa8">IDF</b> = en Île-de-France) · 🍽 repas (m midi, s soir, ×2) · 🚗½ trajet · <span class="gd-key acc">accordé</span> <span class="gd-key calc">calculé, à accorder</span>${enc?' · touche un jour pour l\'ajuster':''}</span></div>
      ${gdCalHTML(p,ym,M,enc)}
      <div class="hint" style="margin-top:6px">La semaine GD commence le dimanche soir : le dimanche appartient à la semaine qui suit. Pas planifié le lundi (congé, férié) = pas de nuit du dimanche. 4 ou 5 jours travaillés = même forfait (dimanche soir → vendredi midi). Totaux = jours du mois (une semaine à cheval compte dans chaque mois pour ses jours).</div></div>
    <details class="card gd-navcard" ${S.gdNav?'open':''} data-gdnav="1"><summary style="cursor:pointer;font-size:13.5px"><b>Navette du mois</b> <span class="dim" style="font-size:12px">· feuille d'heures au format SCR (Excel) · base des variables de paie</span></summary>
      <div style="overflow:auto;margin-top:6px"><table class="rc gd-nav"><tr><th></th>${NAV.ds.map(d=>`<th class="${[0,6].includes(D(d).getDay())?'we':''}">${+d.slice(8)}</th>`).join('')}<th>Total</th></tr>${NAV.rows.map(r=>`<tr><td><b>${esc(r[0])}</b></td>${r.slice(1,-1).map((v,i)=>`<td class="num${[0,6].includes(D(NAV.ds[i]).getDay())?' we':''}">${esc(v)}</td>`).join('')}<td class="num"><b>${esc(r[r.length-1])}</b></td></tr>`).join('')}</table></div>
      <div class="eq-acts" style="margin-top:6px"><button class="btn sm primary" data-act="gdnavx" data-v="${esc(p.id)}|${ym}">⬇ Navette du mois (Excel, format SCR)</button>${enc?`<button class="btn sm" data-act="gdnavall" data-v="${ym}">⬇ Toutes les navettes du mois</button>`:''}<button class="btn sm" data-act="gdnavcsv" data-v="${esc(p.id)}|${ym}">⬇ Jours en colonnes (CSV)</button></div>
      <div class="hint gd-navsum" style="margin-top:6px">${(()=>{try{return navSummary(navetteOf(p,ym));}catch(e){console.warn(e);return '';}})()}</div></details>
    <div class="card"><h3>Semaine par semaine <span class="hint">· chantiers, cas, accords</span></h3>
      <div style="overflow:auto"><table class="rc af-tab"><tr><th>Semaine</th><th>Chantier(s)</th><th>Cas · cycle</th><th title="Nuits d'hôtel en province">Hôtel</th><th title="Nuits d'hôtel en Île-de-France">Hôtel IDF</th><th>Repas</th><th title="Indemnité de trajet (détente)">Indemn. trajet</th><th>Accord</th></tr>${rows.map(line).join('')}<tr class="tot"><td>Mois</td><td>${M.T.jours} j</td><td class="dim" style="font-size:11px">jours du mois</td><td class="num" data-gdh="prov">${TA.N+TC.N-TA.NI-TC.NI}</td><td class="num" data-gdh="idf">${TA.NI+TC.NI}</td><td class="num">${TA.R+TC.R}</td><td class="num">${nb(TA.eur+TC.eur)} €</td><td>${T.acc} / ${T.acc+T.aacc}</td></tr></table></div>
      <div class="eq-acts" style="margin-top:8px"><button class="btn sm" data-act="gdcsv" data-v="${esc(p.id)}|${ym}">⬇ CSV des semaines</button>${enc&&T.aacc?`<button class="btn sm primary" data-act="gdaccmois" data-v="${esc(p.id)}|${ym}">✓ Accorder le mois (${T.aacc})</button>`:''}</div>
      <div class="hint" style="margin-top:6px">Une semaine accordée garde ses chiffres jour par jour (l'historique ne bouge plus) ; si le planning change ensuite, l'écart s'affiche et « ↻ » ré-accorde. Mois précédents = historique ; mois à venir = prévision d'après le planning.</div></div>`;}
/* ── 13/10 (f) : COMPTEURS D'HEURES — tout le monde d'un coup (gérant, direction, RH) + import du compteur existant (RH) ──
   Ethan : « c'est plutôt pour le compteur traditionnel des gars : je vais importer le compteur existant ». Le solde importé est arrêté à la fin d'une navette ;
   les semaines suivantes s'y ajoutent toutes seules (heures sup majorées jusqu'au plafond, au-delà de 48 h → à reporter × 1,5). */
const norm2=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function cptPeople(){return DATA.personnes.filter(p=>p.active&&!p.prov&&p.type!=='visiteur'&&((can(p,'pointage.self')&&p.type!=='interim')||regGet('cpth',p.id))).sort((a,b)=>nomC(a).localeCompare(nomC(b),'fr'));}
const cptImpYm=()=>S.cptMois||ymAdd(ymOf(todayIso()),-1);
function cptParse(rows,src){const I=parseSoldes(rows,DATA.personnes.filter(p=>p.active&&!p.prov).map(p=>({id:p.id,nom:p.nom,prenom:p.prenom,email:p.email})),{at:navEnd(cptImpYm())});I.src=src;I.rows=rows;return I;}
async function cptImportFile(f){const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}
  try{if(/\.xlsx$/i.test(f.name||'')){const wb=await openXlsx(await f.arrayBuffer());for(const s0 of wb.sheets){const sh=await wb.sheet(s0.name);if(!sh)continue;let maxC=0;Object.keys(sh.cells).forEach(a=>{const m=a.match(/^([A-Z]+)/);if(m){let n=0;for(const ch of m[1])n=n*26+(ch.charCodeAt(0)-64);if(n>maxC)maxC=n;}});maxC=Math.min(maxC,40);
        const R=[];for(let r=1;r<=sh.maxR;r++){const row=[];for(let c=1;c<=maxC;c++){const v=sh.at(c,r);row.push(v===null||v===undefined?'':v);}R.push(row);}const I=cptParse(R,f.name+' · '+s0.name);if(I.cols){S.cptImp=I;render();return;}}
      msg('Aucune feuille avec un en-tête « Nom » et « Compteur » (ou « Heures à reporter », « Plafond »…) dans ce classeur');return;}
    S.cptImp=cptParse(splitPaste(await f.text()),f.name);render();}catch(e){msg('Lecture impossible : '+(e&&e.message||e));}}
function cptImpPreview(I){const v=x=>x===undefined?'<span class="dim">—</span>':fh(x)+' h';const hasJ=I.ok.some(o=>o.cp!==undefined||o.rtt!==undefined);const vj=x=>x===undefined?'<span class="dim">—</span>':String(x).replace('.',',')+' j'; /* 04/12 (L41) : soldes CP / RTT en jours */
  return `<div class="eq-lab" style="margin-top:8px">Aperçu · ${I.ok.length} ligne${I.ok.length>1?'s':''} reconnue${I.ok.length>1?'s':''}${I.bad.length?' · <span style="color:#9b2c22">'+I.bad.length+' refusée'+(I.bad.length>1?'s':'')+'</span>':''}${I.src?' · '+esc(I.src):''}</div>
    ${I.ok.length?`<div style="overflow:auto"><table class="rc af-tab cpt-prev"><tr><th>Ligne</th><th>Personne</th><th>Compteur</th><th>Plafond</th><th>À reporter</th><th>Contrat</th><th>Cas</th><th>Arrêté au</th>${hasJ?'<th>Solde CP</th><th>Solde RTT</th>':''}</tr>${I.ok.map(o=>{const p=pers(o.pid);return `<tr><td class="num">${o.line}</td><td><b>${esc(nomC(p))}</b>${norm2(o.who)!==norm2(nomC(p))&&norm2(o.who)!==norm2((p.nom||'')+' '+(p.prenom||''))?' <span class="dim">('+esc(o.who)+')</span>':''}</td><td class="num">${v(o.solde)}</td><td class="num">${v(o.plafond)}</td><td class="num">${v(o.report)}</td><td class="num">${o.contrat!==undefined?nb(o.contrat)+' h':'—'}</td><td>${o.cas===undefined?'—':o.cas?'cas '+o.cas:'distance'}</td><td>${o.at?fDate(o.at):'—'}</td>${hasJ?`<td class="num">${vj(o.cp)}</td><td class="num">${vj(o.rtt)}</td>`:''}</tr>`;}).join('')}</table></div>`:''}
    ${(I.warn||[]).map(t=>`<div class="warnbox" style="margin-top:6px">${esc(t)}</div>`).join('')}
    ${I.bad.length?`<div class="eq-lab" style="margin-top:6px;color:#9b2c22">Lignes refusées</div>${I.bad.map(b=>`<div class="eq-s">${b.line?'Ligne '+b.line+' : ':''}${esc(b.why)}${b.raw?' <span class="dim">— '+esc(String(b.raw).slice(0,90))+'</span>':''}</div>`).join('')}`:''}
    <div class="eq-acts" style="margin-top:8px">${I.ok.length?`<button class="btn primary" data-act="cptimpok" data-v="">✓ Importer ${I.ok.length} ligne${I.ok.length>1?'s':''}</button>`:''}<button class="btn" data-act="cptimpx" data-v="">Annuler</button></div>`;}
function cptImportHTML(rows){const I=S.cptImp;const ym=cptImpYm();const yms=[];for(let i=0;i<=24;i++)yms.push(ymAdd(ymOf(todayIso()),-i));if(!yms.includes(ym))yms.push(ym);
  const open=!!I||!!S.cptMois||!rows.some(r=>r.c.soldes.recup||r.c.soldes.report);
  return `<details class="card cpt-imp"${open?' open':''}><summary style="cursor:pointer;font-size:13.5px"><b>⬆ Importer le compteur existant</b> <span class="dim" style="font-size:12px">· les soldes de ton classeur, collés ou en fichier</span></summary>
    <div class="hint" style="margin:6px 0">1. ⬇ le tableau Excel pré-rempli (les noms y sont) ou ton propre classeur : une ligne par personne, colonnes ${CPT_IMPORT_COLS.map(c=>'« '+esc(c)+' »').join(', ')} et, si tu les suis, ${CPT_IMPORT_COLS_J.map(c=>'« '+esc(c)+' »').join(', ')} (en jours, comme sur la fiche de paie : la demande de congé les affiche) — l'ordre, les colonnes en plus et les lignes de titre n'ont pas d'importance. 2. Copie le tableau (en-tête compris) et colle-le ici, ou dépose le fichier. 3. Vérifie l'aperçu, puis importe. Le solde importé remplace le solde de départ ; les semaines suivantes s'y ajoutent toutes seules.</div>
    <label class="f">Soldes arrêtés à</label><select class="f" data-chg="cptMois">${yms.map(y=>`<option value="${y}"${y===ym?' selected':''}>la fin de la navette ${deMois(y)} (dimanche ${fDate(navEnd(y)).slice(0,5)})</option>`).join('')}</select>
    <label class="f">Tableau collé depuis Excel</label><textarea class="f" id="cpt-paste" rows="5" placeholder="${esc(CPT_IMPORT_COLS.slice(0,6).join('\t'))}"></textarea>
    <div class="eq-acts" style="margin-top:6px"><button class="btn sm primary" data-act="cptimpread" data-v="">Lire le tableau collé</button><label class="btn sm">📎 Fichier Excel / CSV<input type="file" accept=".xlsx,.csv,.txt,.tsv" data-cptimp="1" style="display:none"></label><button class="btn sm" data-act="cptxls" data-v="">⬇ Tableau Excel pré-rempli</button></div>
    ${I?cptImpPreview(I):''}</details>`;}
function vCompteurs(me){if(!rhVoir(me))return '<div class="card"><div class="eq-s">Réservé au gérant, à la direction et aux RH.</div></div>';const edit=rhEdit(me);
  const rows=cptPeople().map(p=>({p,c:cptRow(p.id),T:cptTL(p),f:gdForce(p.id)}));const on=rows.filter(r=>r.c.on.recup);
  const tot=on.reduce((t,r)=>t+(+r.T.cpt.solde||0),0),pleins=on.filter(r=>r.T.cpt.plafond!==null&&r.T.cpt.solde>=r.T.cpt.plafond).length,rep=rows.reduce((t,r)=>t+(+r.T.rep.solde||0),0),forc=rows.filter(r=>r.f).length,sans=on.filter(r=>!r.T.cpt.depart).length;
  const sjOf=c=>['cp','rtt'].map(k=>{const x=c.soldes[k];return x&&isFinite(+x.j)?(k==='cp'?'CP ':'RTT ')+String(+x.j).replace('.',',')+' j':'';}).filter(Boolean);const hasJ=rows.some(r=>sjOf(r.c).length);
  const tdJ=r=>{if(!hasJ)return '';const L=sjOf(r.c);const at=(r.c.soldes.cp||r.c.soldes.rtt||{}).at;return `<td class="num">${L.length?L.join(' · ')+(at?'<div class="dim" style="font-size:10.5px">au '+fDate(String(at).slice(0,10))+'</div>':''):'<span class="dim">—</span>'}</td>`;};
  const tr=r=>{const K=r.T.cpt,R=r.T.rep;return `<tr data-pid="${esc(r.p.id)}"><td><b>${esc(nomC(r.p))}</b><div class="dim" style="font-size:11px">${esc((POSTES_ESP[r.p.poste]||{}).label||'')}</div></td><td class="num">${nb(r.c.contrat)} h</td><td class="num">${r.c.on.recup?`<b>${fh(K.solde)} h</b>${K.plafond!==null?' / '+fh(K.plafond):''}${cptGauge(K.solde,K.plafond)}${!K.depart?'<div class="dim" style="font-size:10.5px">sans solde de départ</div>':''}`:'<span class="dim">pas de compteur</span>'}</td><td class="num">${R.solde?fh(R.solde)+' h':'—'}</td><td>${r.f?`<b>cas ${r.f.cas}</b> <span class="eq-tag warn">forcé</span>`:'<span class="dim">distance</span>'}</td>${tdJ(r)}<td><button class="btn sm" data-act="fiche" data-v="${esc(r.p.id)}">Fiche</button></td></tr>`;};
  return `<div class="eq-kpis">${kpi(on.length+' / '+rows.length,'ont un compteur')}${kpi(fh(tot)+' h','dans les compteurs')}${kpi(pleins,'compteur'+(pleins>1?'s':'')+' plein'+(pleins>1?'s':''),pleins?'warn':'ok')}${kpi(fh(rep)+' h','heures à reporter',rep?'warn':'')}${kpi(forc,'cas forcé'+(forc>1?'s':''))}</div>
    ${edit?cptImportHTML(rows):''}
    <div class="card"><h3>Compteurs d'heures <span class="hint">· ${rows.length} personne${rows.length>1?'s':''} · à ce jour${sans?' · '+sans+' sans solde de départ':''}${edit?'':' · lecture seule'}</span></h3><div style="overflow:auto"><table class="rc af-tab cpt-tab"><tr><th>Personne</th><th>Contrat</th><th>Compteur</th><th>À reporter</th><th>Déplacement</th>${hasJ?'<th>Congés</th>':''}<th></th></tr>${rows.map(tr).join('')}</table></div>
      <div class="eq-acts" style="margin-top:8px"><button class="btn sm" data-act="cptxls" data-v="">⬇ Tableau Excel (soldes à la fin de la navette ${deMois(cptImpYm())})</button></div>
      <div class="hint" style="margin-top:6px">Chaque semaine finie, les heures sup entrent majorées (36e → 1 h 15, 44e → 1 h 30) jusqu'au plafond ; le surplus est payé sur la navette. Heures à reporter = au-delà de ${HEBDO_MAX} h × 1,5. « Fiche » : contrat, plafond, repos, posé par l'entreprise, prime, replacer, cas forcé.</div></div>`;}
async function cptXls(){const ym=cptImpYm();const at=navEnd(ym);const head=CPT_IMPORT_COLS.concat(['Arrêté au'],CPT_IMPORT_COLS_J);const sj=(c,k)=>{const x=c.soldes[k];return x&&isFinite(+x.j)&&String(x.at||'').slice(0,10)===at?+x.j:'';};
  const rows=[['Compteurs d\'heures SCR — soldes arrêtés à la fin de la navette '+deMois(ym)+' (dimanche '+fDate(at)+') — exporté par Tracé le '+fDate(todayIso())],head].concat(cptPeople().map(p=>{const c=cptRow(p.id);const T=cptTL(p,at);const f=gdForce(p.id);
    return [p.nom||'',p.prenom||'',c.contrat,c.on.recup&&T.cpt.solde!==null?T.cpt.solde:'',c.on.recup&&c.plafond!==null?c.plafond:'',T.rep.solde||0,f?f.cas:'',fDate(at),sj(c,'cp'),sj(c,'rtt')];}));
  const bytes=await makeXlsx([{name:'Compteurs',rows,head:2,widths:[18,14,12,12,14,14,22,12,12,12],lists:[{ref:'G3:G500',values:['1','2','3','4'],title:'Cas forcé',prompt:'Vide = selon la distance'}]}]);
  const u=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const el=document.createElement('a');el.href=u;el.download='Compteurs_heures_'+ym+'.xlsx';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}
/* ── ⑦ HEURES & PRODUCTION (rapport du responsable d'exploitation) + VARIABLES DE PAIE (export RH) — nuit 09→10/10.
   Heures DÉFINITIVES = pointages validés en second (conducteur) ; validées chef = en attente du conducteur ; déclarées = à traiter. Objectifs (④) et production (②) en face. ── */
function rapportSemaine(k){const js=semaineDe(k);const P0=perim(pers(S.me));const gens=DATA.personnes.filter(p=>p.active&&(P0.k!=='secteur'||P0.pers(p.id))&& /* 23/12 : un responsable, les gens de son secteur */(can(p,'pointage.self')||DATA.pointages.some(x=>x.p===p.id&&js.includes(x.d))));
  const rows=gens.map(p=>{const pts=js.map(d=>ptDe(p.id,d)).filter(Boolean);const tot=pts.reduce((a,x)=>a+calc(x).total,0),pa=pts.reduce((a,x)=>a+(calc(x).pa||0),0),it=pts.reduce((a,x)=>a+(calc(x).it||0),0);const fin=pts.filter(x=>valFinal(x)).reduce((a,x)=>a+calc(x).total,0),def=pts.filter(x=>valDef(x)).reduce((a,x)=>a+calc(x).total,0) /* 08/12 (lot C) : validées définitivement (3e niveau) */,chef=pts.filter(x=>!valFinal(x)&&x.val&&x.val.length).reduce((a,x)=>a+calc(x).total,0),att=pts.filter(x=>!x.val||!x.val.length).reduce((a,x)=>a+calc(x).total,0);
    const sites=[...new Set(pts.map(x=>x.site).filter(Boolean))];const obj=js.reduce((a,d)=>a+missionsFor(p,d).reduce((b,m)=>b+(+m.h||0),0),0);const prod={};js.forEach(d=>addProd(prod,prodJour([p.id],d)));const gd=gdWeekOf(p,k);
    return {p,n:pts.length,tot,pa,it,fin,def,chef,att,sites,obj,prod,manq:js.filter(d=>planDe(p.id,d).length&&!ptDe(p.id,d)).length,gd:gd&&gd.g.ok?gd:null};}).filter(r=>r.n||r.obj||r.manq);
  return {js,rows};}
function vHeuresProd(me){const k=S.rpWeek||0;const R=rapportSemaine(k);const js=R.js;const T=R.rows.reduce((a,r)=>{a.tot+=r.tot;a.fin+=r.fin;a.def+=r.def||0;a.chef+=r.chef;a.att+=r.att;a.obj+=r.obj;a.soud+=(r.prod.soudures||0);a.manch+=(r.prod.retractions||0);a.manq+=r.manq;return a;},{tot:0,fin:0,def:0,chef:0,att:0,obj:0,soud:0,manch:0,manq:0});
  const row=r=>`<tr><td><b>${esc(nomC(r.p))}</b><div class="dim" style="font-size:11px">${esc((POSTES_ESP[r.p.poste]||{}).label||'')}${r.sites.length?' · '+r.sites.map(i=>esc(site(i).nom)).join(', '):''}</div></td><td class="num">${r.n}${r.manq?` <span class="eq-tag" style="color:#9b2c22">${r.manq} manquant${r.manq>1?'s':''}</span>`:''}</td><td class="num"><b>${fDuree(r.tot)}</b></td><td class="num">${r.fin?'<span style="color:#15673a">'+fDuree(r.fin)+'</span>'+(r.def?'<div class="dim" style="font-size:11px">dont '+fDuree(r.def)+' déf.</div>':''):'—'}</td><td class="num">${r.chef?'<span style="color:#7a5200">'+fDuree(r.chef)+'</span>':'—'}</td><td class="num">${r.att?'<span style="color:#9b2c22">'+fDuree(r.att)+'</span>':'—'}</td><td class="num">${r.pa?fDuree(r.pa):'—'}</td><td class="num">${r.gd?'cas '+r.gd.g.cas.n+(r.gd.semaine&&r.gd.g.cas.n>1?' · '+r.gd.semaine.nuits+' n · '+r.gd.semaine.repas+' r':''):'—'}</td></tr>`;
  return `<div class="hint" style="margin:0 0 6px">Heures de la semaine par personne, telles qu'elles partent en paie — rien d'autre ici.</div><div class="eq-filtres">${[[-2,'S-2'],[-1,'Semaine dernière'],[0,'Cette semaine']].map(([n,t])=>`<button class="chip${k===n?' active':''}" data-act="rpweek" data-v="${n}">${t}</button>`).join('')}</div>
    <div class="ac-stats" style="margin-bottom:8px"><div class="ac-stat"><b>${fDuree(T.tot)}</b><small>heures pointées</small></div><div class="ac-stat ok"><b>${fDuree(T.fin)}</b><small>validées (conducteur)${T.def?' · dont '+fDuree(T.def)+' définitives':''}</small></div><div class="ac-stat ${T.chef?'warn':''}"><b>${fDuree(T.chef)}</b><small>visées par le chef, attendent le conducteur</small></div><div class="ac-stat ${T.att?'bad':''}"><b>${fDuree(T.att)}</b><small>à valider</small></div>${T.manq?`<div class="ac-stat bad"><b>${T.manq}</b><small>jours planifiés sans pointage</small></div>`:''}</div>
    <div class="card"><h3>Semaine ${numSemaine(js[0])} <span class="hint">· du ${fDate(js[0]).slice(0,5)} au ${fDate(js[4])} · ${R.rows.length} personne${R.rows.length>1?'s':''}</span></h3>
      ${R.rows.length?`<div style="overflow:auto"><table class="rc af-tab"><tr><th>Personne</th><th>Jours</th><th>Pointé</th><th>Validé</th><th>Chef</th><th>À valider</th><th>Pauses</th><th>GD</th></tr>${R.rows.map(row).join('')}</table></div>`:'<div class="eq-s">Aucun pointage ni objectif cette semaine.</div>'}
      <div class="eq-acts" style="margin-top:8px"><button class="btn primary" data-act="rpcsv" data-v="paie">⬇ Variables de paie (CSV, par jour)</button><button class="btn" data-act="rpcsv" data-v="semaine">⬇ Rapport de la semaine (CSV)</button></div>
      <div class="hint" style="margin-top:6px">La vue définitive pour la paie (12/10 : la forme exacte se cale avec la RH). Heures validées = par le conducteur de travaux (avec ou sans le visa du chef) ou au-dessus : ce sont elles qui partent en paie ; « dont … définitives » = validées en plus par le responsable d'exploitation (08/12) ; « chef » = visées par le chef de chantier, en attente du conducteur ; « à valider » = déclarées ; GD = cas de grand déplacement de la semaine (cycle par personne, détentes). Une pause non pointée n'est jamais déduite. La production et les objectifs sont dans « Production par équipe ».</div></div>`;}
/* 12/10 (Ethan, rapport) : « objectifs par équipe et par chantier dans le bon ordre » — chantier → équipe → jour (lun → ven), heures estimées, fait / pas fait, avancement sur le plan */
/* ── 12/10 COMPTES CHANTIER v1 (Ethan : « créer des comptes chantier : chiffré vs réalisé par quantités posées ; facturé − heures − dépenses ») ──
   Par chantier : affaire(s) liée(s) → chiffré (marché, soudures chiffrées), facturé (situations) ; réalisé → soudures faites (fiches), heures pointées (toutes), notes de frais validées,
   bons de commande (lignes qte × pu, hors brouillon). Résultat indicatif = facturé − heures × taux chargé (hypothèse réglable, 45 €/h) − dépenses. */
const TAUX_H_DEFAUT=45;
function compteChantier(c){const affs=affAll().filter(a=>(a.sites||[]).includes(c.id));const net=netOf(c.id);
  const chiffre=affs.reduce((s,a)=>s+(+a.montant||calcAffaire(a).total||0),0),nbCh=affs.reduce((s,a)=>s+(calcAffaire(a).nb||0),0),facture=affs.reduce((s,a)=>s+factTotaux(a).cumul,0);
  const pts=POINTAGES.filter(x=>x.site===c.id);const min=pts.reduce((s,x)=>s+calc(x).total,0);const jours=new Set(pts.map(x=>x.d)).size;
  const nf=dbAll().filter(d=>d.site===c.id&&(d.etat==='valide'||d.etat==='rembourse')).reduce((s,d)=>s+(+d.montant||0),0);
  const bc=cmdAll().filter(x=>x.site===c.id&&x.etat!=='brouillon'&&!x.deleted).reduce((s,x)=>s+(x.lignes||[]).reduce((t,l)=>t+((+l.qte||0)*(+l.pu||0)),0),0);
  const faites=c.faites!=null?+c.faites:(net&&net.report&&net.report.done)||0;const total=c.soudures||0;
  const taux=+(PL_RULES.tauxH||TAUX_H_DEFAUT);const mo=Math.round(min/60*taux);const result=facture-mo-nf-bc;
  return {c,affs,chiffre,nbCh,facture,min,jours,nf,bc,faites,total,taux,mo,result};}
function cComptesChantier(me){const js=semaineDe(0);const sc=objScope(me,js);const score=r=>(r.affs.length?8:0)+(r.facture?4:0)+(r.min?2:0)+((r.nf||r.bc)?1:0);const rows=sc.sites.map(compteChantier).sort((a,b)=>score(b)-score(a)); /* tous les chantiers du périmètre, ceux qui ont des chiffres d'abord */
  const T=rows.reduce((a,r)=>{a.chiffre+=r.chiffre;a.facture+=r.facture;a.min+=r.min;a.nf+=r.nf;a.bc+=r.bc;a.mo+=r.mo;a.result+=r.result;return a;},{chiffre:0,facture:0,min:0,nf:0,bc:0,mo:0,result:0});
  const eur=x=>nb(Math.round(x))+' €';const pct=(a,b)=>b?Math.round(a/b*100)+' %':'—';
  return `<div class="ac-stats" style="margin-bottom:8px"><div class="ac-stat"><b>${eur(T.chiffre)}</b><small>chiffré (marchés liés)</small></div><div class="ac-stat"><b>${eur(T.facture)}</b><small>facturé (situations)</small></div><div class="ac-stat"><b>${fDuree(T.min)}</b><small>heures pointées · ${eur(T.mo)}</small></div><div class="ac-stat"><b>${eur(T.nf+T.bc)}</b><small>dépenses (notes de frais + bons)</small></div><div class="ac-stat ${T.result<0?'bad':'ok'}"><b>${eur(T.result)}</b><small>résultat indicatif</small></div></div>
    <div class="card"><h3>Comptes chantier <span class="hint">· ${rows.length} chantier${rows.length>1?'s':''} · taux chargé ${T.min?nb(rows[0].taux):TAUX_H_DEFAUT} €/h (hypothèse)</span></h3>
    ${rows.length?`<div style="overflow:auto"><table class="rc af-tab"><tr><th>Chantier</th><th>Affaire</th><th>Chiffré</th><th>Facturé</th><th>Soudures</th><th>Heures</th><th>Main-d'œuvre</th><th>Dépenses</th><th>Résultat</th></tr>${rows.map(r=>`<tr><td><b>${esc(r.c.nom)}</b><div class="dim" style="font-size:11px">${esc(r.c.ville||'')}</div></td><td>${r.affs.map(a=>esc(a.num)).join('<br>')||'<span class="dim">non liée</span>'}</td><td class="num">${r.chiffre?eur(r.chiffre):'—'}</td><td class="num">${r.facture?eur(r.facture)+'<div class="dim" style="font-size:11px">'+pct(r.facture,r.chiffre)+'</div>':'—'}</td><td class="num">${r.total?r.faites+' / '+r.total+(r.nbCh?'<div class="dim" style="font-size:11px">chiffrées : '+r.nbCh+'</div>':''):'—'}</td><td class="num">${r.min?fDuree(r.min)+'<div class="dim" style="font-size:11px">'+r.jours+' j</div>':'—'}</td><td class="num">${r.mo?eur(r.mo):'—'}</td><td class="num">${(r.nf+r.bc)?eur(r.nf+r.bc)+'<div class="dim" style="font-size:11px">'+(r.nf?'frais '+eur(r.nf):'')+(r.nf&&r.bc?' · ':'')+(r.bc?'bons '+eur(r.bc):'')+'</div>':'—'}</td><td class="num" style="font-weight:700;color:${r.result<0?'#9b2c22':'#15673a'}">${r.facture||r.mo||r.nf||r.bc?eur(r.result):'—'}</td></tr>`).join('')}</table></div>`:'<div class="eq-s">Aucun chantier dans ton périmètre.</div>'}
    <div class="hint" style="margin-top:6px">Chiffré = montant du marché de l'affaire liée (Affaires → affaire → Chantiers liés), sinon le chiffrage ; facturé = situations enregistrées ; soudures = fiches de soudure du chantier ; heures = tous les pointages sur le chantier (déclarées comprises) ; dépenses = notes de frais validées + bons de commande hors brouillon. Résultat = facturé − heures × taux chargé − dépenses : <b>indicatif</b>, le compte réel se fait sur la paie et les factures fournisseurs.</div></div>`;}
function cObjSemaine(me,js){const sc=objScope(me,js);const wk=weekKey(js[0]);const aff=(PLANNING[wk]||{}).aff||{};const blocks=[];
  sc.sites.forEach(c=>{const net=netOf(c.id);if(!net)return;const byTeam={};js.forEach(d=>missionsOf(net,d).forEach(m=>{if(sc.teams[c.id]&&m.team&&m.team!==sc.teams[c.id])return;const t=m.team||'';(byTeam[t]=byTeam[t]||[]).push(Object.assign({_d:d,_site:c.id},m));}));
    const teams=Object.keys(byTeam).sort((a,b)=>a===''?1:b===''?-1:a.localeCompare(b));if(!teams.length)return;
    const all=teams.flatMap(t=>byTeam[t]);const tot={n:all.length,h:all.reduce((a,m)=>a+(+m.h||0),0),done:all.filter(m=>m.done).length};
    blocks.push(`<div class="eq-objsite"><div class="ac-h"><b>📍 ${esc(c.nom)}</b><span>${tot.n} mission${tot.n>1?'s':''} · ${hTxt(tot.h)} estimées · ${tot.done} faite${tot.done>1?'s':''}</span></div>
      ${teams.map(t=>{const L=byTeam[t].slice().sort((a,b)=>a._d.localeCompare(b._d)||String(a.at||'').localeCompare(String(b.at||'')));const th=L.reduce((a,m)=>a+(+m.h||0),0);const who=t?DATA.personnes.filter(p=>teamOf(aff,p.id,c.id)===t&&js.some(d=>planDe(p.id,d).includes(c.id))).map(p=>p.prenom):[];
        return `<div class="eq-objteamblk"><div class="eq-lab" style="margin-top:6px">${t?'Équipe '+t:'Tout le chantier'}${who.length?' <span class="dim">· '+who.map(esc).join(', ')+'</span>':''} · ${L.length} · ${hTxt(th)}</div><table class="rc af-tab"><tr><th>Jour</th><th>Mission</th><th>Estimé</th><th>Sur le plan</th><th>État</th></tr>${L.map(m=>{const pr=objOnPlan(m)&&A.objProgress?A.objProgress(c.id,m):null;return `<tr><td>${esc(fJour(m._d))}</td><td>${esc(mtype(m.type)[2])} ${esc(m.label||mtype(m.type)[1])}${m.who&&m.who.length?' <span class="dim">· '+m.who.map(k=>esc(pers(k).prenom)).join(', ')+'</span>':''}</td><td class="num">${hTxt(m.h)}</td><td>${objOnPlan(m)?esc(objPlanTxt(m))+(pr&&pr.n?' · '+pr.done+' / '+pr.n+' ✓':''):'—'}</td><td>${m.done?'<span style="color:#15673a">✓ faite'+(m.done.by?' · '+esc(m.done.by):'')+'</span>':m._d<todayIso()?'<span style="color:#9b2c22">pas faite</span>':'<span class="dim">à venir</span>'}</td></tr>`;}).join('')}</table></div>`;}).join('')}</div>`);});
  return `<div class="card"><h3>Objectifs de la semaine <span class="hint">· par chantier → équipe → jour</span></h3>${blocks.join('')||'<div class="eq-s">Aucun objectif posé cette semaine'+(sc.large?'':' sur tes chantiers')+'.</div>'}</div>`;}
function rapportCSV(mode){const k=S.rpWeek||0;const R=rapportSemaine(k);const q=v=>'"'+String(v===undefined||v===null?'':v).replace(/"/g,'""')+'"';const h=m=>String(Math.round(m/6)/10).replace('.',',');const L=[];
  if(mode==='paie'){L.push(['Date','Nom','Prénom','Poste','E-mail','Chantier','Début','Fin','Pause (h)','Inter-chantier (h)','Total (h)','Statut','Validé par','Objectif (h)','Soudures','Manchons','Fils DH','GD cas','Nuitées sem.','Repas sem.','Indemnité trajet sem. (€)','Panier repas (cas 1)'].map(q).join(';')); /* 05/11 : un panier par jour pointé en cas 1 */
    R.rows.forEach(r=>R.js.forEach(d=>{const x=ptDe(r.p.id,d);if(!x)return;const c=calc(x);const st=statutPt(x);const ms=missionsFor(r.p,d);const pr=prodJour([r.p.id],d);const g=r.gd;
      L.push([fDate(d),r.p.nom,r.p.prenom,(POSTES_ESP[r.p.poste]||{}).label||r.p.poste,r.p.email||'',sitesTxt(x,c) /* 19/11 soir : journée sur deux chantiers → « A → B » */,c.debut?fHeure(c.debut):'',c.fin?fHeure(c.fin):'',h(c.pa||0),h(c.it||0),h(c.total),valDef(x)?'validé définitivement':valFinal(x)?'validé conducteur':(x.val&&x.val.length)?'visé chef':x.status==='corrige'?'corrigé':'déclaré',(x.val||[]).map(v=>nomC(pers(v.by))).join(' / '),ms.reduce((a,m)=>a+(+m.h||0),0)||'',pr.soudures||'',pr.retractions||'',pr.fils||'',g?g.g.cas.n:'',g&&g.semaine?g.semaine.nuits:'',g&&g.semaine?g.semaine.repas:'',g&&g.semaine?g.semaine.eur:'',(g&&g.g&&g.g.cas&&g.g.cas.n===1&&c.total>0)?1:''].map(v=>typeof v==='number'?String(v).replace('.',','):q(v)).join(';'));}));}
  else{L.push(['Semaine','Nom','Prénom','Poste','Jours pointés','Jours planifiés sans pointage','Heures pointées','Heures validées (conducteur)','Heures visées chef','Heures à valider','Pauses (h)','Objectifs (h)','Soudures','Manchons','Fils DH','Chantiers','GD cas','Heures validées définitivement'].map(q).join(';')); /* 08/12 (lot C) : 3 niveaux ; la dernière colonne s'ajoute (les autres gardent leur place) */
    R.rows.forEach(r=>L.push([numSemaine(R.js[0]),r.p.nom,r.p.prenom,(POSTES_ESP[r.p.poste]||{}).label||r.p.poste,r.n,r.manq,h(r.tot),h(r.fin),h(r.chef),h(r.att),h(r.pa),r.obj||'',r.prod.soudures||'',r.prod.retractions||'',r.prod.fils||'',r.sites.map(i=>site(i).nom).join(' / '),r.gd?r.gd.g.cas.n:'',h(r.def||0)].map(v=>typeof v==='number'?String(v).replace('.',','):q(v)).join(';')));}
  return '﻿'+L.join('\n');}
function cMesDebours(me){const L=dbDe(me.id);return `<div class="card"><h3>🧾 Mes notes de frais <span class="hint">· ${L.length?L.length+' · '+L.filter(d=>d.etat==='saisi').length+' à valider':'aucun'}</span></h3>${L.length?dbListHTML(cmdCtx(me),true).replace(/<div class="ac-stats"[\s\S]*?<\/div><\/div>/,''):'<div class="eq-s">Une dépense avancée pour le chantier (carburant, péage, hébergement, repas…) : saisis-la ici, ton conducteur valide, le bureau rembourse.</div><div class="eq-acts" style="margin-top:8px"><button class="btn primary" data-act="cmd" data-v="dbnew|">➕ Débours</button></div>'}</div>`;}
/* 11/10 (Ethan) : « le menu objectifs doit reprendre visuellement le planning : les équipes, le chantier, et tu mets l'objectif que tu veux à l'équipe » ;
   « des notions de jours : un chef qui a anticipé peut planifier la semaine de son équipe » ; « poser sur plan : soit des soudures (2 d'affilée = un tronçon, 4 d'affilée = le tronçon des 4), soit début / fin » */
const objOnPlan=m=>!!(m&&((Array.isArray(m.tr)&&m.tr.length)||(Array.isArray(m.welds)&&m.welds.length)));
const objPlanTxt=m=>{if(!objOnPlan(m))return '';const pr=A.objProgress?A.objProgress(m._site||S.objSite,m):null;const n=pr&&pr.n?pr.n:(Array.isArray(m.welds)?m.welds.length:0);const lab=m.type==='manch'?'manchon':'soudure';const dn=pr&&pr.byDn&&pr.byDn.length?' · '+pr.byDn.map(x=>'DN '+(x.dn||'?')+' × '+x.n+(x.done?' ('+x.done+' ✓)':'')).join(' · '):'';return (m.tr&&m.tr.length?'📐 '+(m.trName||'tronçon sur le plan'):'')+(n?(m.tr&&m.tr.length?' · ':'')+'🔧 '+n+' '+lab+(n>1?'s':'')+(pr&&pr.n?' ('+pr.done+'/'+pr.n+' ✓)':'')+dn:'');}; /* 11/10 : le nombre de soudures que le tronçon induit, et l'avancement (manchonnage : manchons posés) */
/* à qui s'adresse une mission : personnes ciblées, sinon l'équipe (lettre du planning ce jour-là), sinon tout le chantier */
/* équipes placées sur un chantier un jour donné (pour « ＋ Poser » → objectif, depuis le plan) : [{t:'A', members:[{id,prenom}]}] + les sans équipe */
/* 01/11 soir (Ethan : « déclarer la soudure au nom de quelqu'un d'autre : le tuyauteur, le manchonneur ou le pelleur de l'équipe prennent la photo et disent
   c'est XX qui a soudé ») : qui a pu souder ici — l'équipe placée sur ce chantier aujourd'hui (sinon cette semaine), soudeurs d'abord, puis les autres soudeurs
   de l'annuaire. name = nom signé dans les fiches (celui du compte), comme les étapes faites par la personne elle-même → sa production le compte. */
const SOUD_POSTES=new Set(['soudeur','tuyauteur','activites_specifiques']);
/* 24/11 (Ethan, recette L22 : « je ne vois pas le soudeur ou déclarer un soudeur » — soudure en attente) : les gens du chantier (équipe du jour, sinon de la semaine)
   et, à part, les autres personnes des métiers demandés (soudeurs, ou manchonneurs) — la liste « Soudé par » / « Manchonné par » de l'espace d'attente */
const MANCH_POSTES=new Set(['manchonneur','activites_specifiques']);
export function espaceGensPoste(siteId,day,kind){const W=espaceWelders(siteId,day);if(kind!=='manch')return W;try{const nm=p=>String((p._acc&&p._acc.name)||nomC(p)).trim();const inTeam=new Set(W.team.map(x=>x.key));
  const team=W.team.map(x=>Object.assign({},x,{soud:MANCH_POSTES.has(x.poste)})).sort((a,b)=>(b.soud-a.soud)||a.name.localeCompare(b.name,'fr'));
  const others=DATA.personnes.filter(p=>p.active&&MANCH_POSTES.has(p.poste)&&!inTeam.has(p.id)).map(p=>({key:p.id,name:nm(p),poste:p.poste,soud:true})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));return {team,others,when:W.when};}catch(e){console.warn(e);return W;}}
export function espaceWelders(siteId,day){try{if(!DATA)DATA=buildData();day=day||todayIso();
  const nm=p=>String((p._acc&&p._acc.name)||nomC(p)).trim();const on=d=>DATA.personnes.filter(p=>p.active&&planDe(p.id,d).includes(siteId));
  let eq=on(day),when='jour';if(!eq.length){when='semaine';const seen=new Set();eq=[];semaineDe(0).forEach(d=>on(d).forEach(p=>{if(!seen.has(p.id)){seen.add(p.id);eq.push(p);}}));}
  const row=p=>({key:p.id,name:nm(p),poste:p.poste,soud:SOUD_POSTES.has(p.poste)});const byN=(a,b)=>a.name.localeCompare(b.name,'fr');
  const team=eq.map(row).sort((a,b)=>(b.soud-a.soud)||byN(a,b));
  const others=DATA.personnes.filter(p=>p.active&&SOUD_POSTES.has(p.poste)&&!eq.includes(p)).map(row).sort(byN);
  return {team,others,when};}catch(e){console.warn(e);return {team:[],others:[],when:''};}}
export function espaceTeamsOn(siteId,day){if(!DATA)DATA=buildData();day=day||todayIso();const wk=weekKey(day);const aff=(PLANNING[wk]||{}).aff||{};const eq=DATA.personnes.filter(p=>planDe(p.id,day).includes(siteId));const out={};eq.forEach(p=>{const t=teamOf(aff,p.id,siteId)||'';(out[t]=out[t]||[]).push({id:p.id,prenom:p.prenom,nom:p.nom,poste:p.poste});});return Object.keys(out).sort().map(t=>({t,members:out[t]}));}
export function espaceMissionFor(m,key,siteId,day){if(!m)return false;if(Array.isArray(m.who)&&m.who.length)return m.who.includes(key);if(m.team){const aff=(PLANNING[weekKey(day)]||{}).aff||{};return teamOf(aff,key,siteId)===m.team;}return true;}
/* 11/10 (Ethan) : « les conducteurs de travaux et chefs de chantier ne doivent voir que leur propre équipe ou chantier » — périmètre de la vue :
   direction / responsables d'exploitation / admin : tous les chantiers (du secteur s'il en a un) ; conducteur : ses chantiers (fiche ou placement de la semaine) ;
   chef de chantier : ses chantiers, et seulement SON équipe sur un chantier dont il n'est pas le chef en fiche */
function objScope(me,js){const all=DATA.chantiers.filter(c=>!c.bureau);const wk=weekKey(js[0]);const aff=(PLANNING[wk]||{}).aff||{};
  const mineFirst=L=>{const own=new Set(mesSites(me).map(c=>c.id).concat(js.flatMap(d=>planDe(me.id,d))));const rank=c=>(own.has(c.id)?0:2)+(netOf(c.id)?0:1);return L.slice().sort((a,b)=>rank(a)-rank(b));}; /* mes chantiers d'abord, puis les chargés, puis les autres */
  if(me.admin||accueilType(me)==='direction'||accueilType(me)==='rh'){const sect=mySecteur(me);return {sites:mineFirst(sect?all.filter(c=>!c.secteur||c.secteur===sect):all),teams:{},large:true};}
  const fiche=mesSites(me).map(c=>c.id);const placed=new Set(js.flatMap(d=>planDe(me.id,d)));const ids=new Set([...fiche,...placed]);
  /* 05/11 (relevé du tournage : « comptes chantier vides pour le chargé d'affaires ») : + les chantiers des affaires dont il est le chargé d'affaires (nom porté par l'affaire) */
  try{const nz=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();const mine=[nomC(me),me._acc&&me._acc.name].filter(Boolean).map(nz);const pn=nz(me.prenom),nn=nz(me.nom);
    affAll().forEach(a=>{const ch=nz(a&&a.charge);if(!ch)return;if(mine.includes(ch)||(pn&&nn&&ch.includes(pn)&&ch.includes(nn)))(a.sites||[]).forEach(id=>ids.add(id));});}catch(e){}
  const sites=all.filter(c=>ids.has(c.id));
  const teams={};if(me.poste==='chef')sites.forEach(c=>{const t=teamOf(aff,me.id,c.id);if(t&&!fiche.includes(c.id)&&c.chef&&c.chef!==me.id)teams[c.id]=t;});
  return {sites,teams,large:false};}
function vObjectifs(me){const k=S.objWeek||0;const js=semaineDe(k);const today=todayIso();const day=S.objDay&&js.includes(S.objDay)?S.objDay:(js.includes(today)?today:js[0]);S.objDay=day;const wk=weekKey(day);const affD=(PLANNING[wk]||{}).aff||{};
  const scope=objScope(me,js);const mine=scope.sites;const nets=netsLocal();
  const whoTxt=(m,members)=>Array.isArray(m.who)&&m.who.length?'→ '+m.who.map(x=>pers(x).prenom).join(', '):m.team?'toute l\'équipe '+m.team+(members&&members.length?' ('+members.map(p=>p.prenom).join(', ')+')':''):'tout le chantier';
  const row=(c,m,members)=>`<div class="eq-row eq-objrow${m.done?' done':''}"><span class="ic" style="font-size:18px;width:28px;text-align:center">${mtype(m.type)[2]}</span><span class="eq-grow"><span class="eq-t">${esc(m.label||mtype(m.type)[1])}${m.done?' <span class="eq-tag" style="color:#15673a">✓ faite</span>':''}</span><span class="eq-s">${esc(mtype(m.type)[1])} · <b>${hTxt(m.h)}</b> estimées · ${esc(whoTxt(m,members))}${m.by?' · posé par '+esc(m.by):''}${objOnPlan(m)?'<br>'+objPlanTxt(Object.assign({_site:c.id},m)):''}</span></span><span class="eq-acts" style="margin:0">${netOf(c.id)?`<button class="btn sm" data-act="objmap" data-v="${esc(c.id)}|${esc(m.id)}" title="${objOnPlan(m)?'Voir sur le plan':'Poser sur le plan (soudures ou tronçon)'}">${objOnPlan(m)?'🗺':'📐'}</button>`:''}<button class="btn sm" data-act="objdone" data-v="${esc(c.id)}|${esc(m.id)}" title="faite / pas faite">${m.done?'↩':'✓'}</button><button class="btn sm" data-act="objrm" data-v="${esc(c.id)}|${esc(m.id)}" style="color:#9b2c22">✕</button></span></div>`;
  const chip=p=>`<span class="eq-objp">${avatar(p)}<b>${esc(p.prenom)}</b>${p.poste==='chef'?' <small>🦺</small>':''}</span>`;
  const form=(c,team,members)=>{const SEM=!!S.objSem;const all=DATA.personnes.filter(p=>SEM?js.some(d=>planDe(p.id,d).includes(c.id)):planDe(p.id,day).includes(c.id));const pool=team?members:all;
    return `<div class="eq-form eq-objform${SEM?' eq-objform-sem':''}" style="margin-top:8px"><div class="eq-s" style="margin-bottom:6px"><b>${SEM?'Nouvel objectif de la semaine':'Nouvel objectif'}</b> · ${team?'équipe '+team:'tout le chantier'} · ${SEM?'semaine '+numSemaine(js[0])+' (du '+fDate(js[0]).slice(0,5)+' au '+fDate(js[4])+')':fJour(day)}</div>
      <div class="row" style="display:flex;gap:6px;flex-wrap:wrap"><div style="flex:1;min-width:130px"><label class="f">Type</label><select class="f" id="obj-type">${MTYPES.map(t=>`<option value="${t[0]}">${t[2]} ${t[1]}</option>`).join('')}</select></div><div style="flex:0 0 ${SEM?'130px':'90px'}"><label class="f">${SEM?'Heures (semaine)':'Heures'}</label><input class="f" id="obj-h" type="number" min="0.5" step="0.5" value="${SEM?40:8}"></div></div>
      <label class="f" style="margin-top:6px">Mission</label><input class="f" id="obj-label" placeholder="${SEM?'ex. finir le tronçon 3 (DN 250) dans la semaine':'ex. souder le tronçon 3 (DN 250, 18 soudures)'}">
      ${SEM?'<div class="eq-s" style="margin-top:6px">📅 Un seul objectif pour toute la semaine : l\'équipe le voit chaque jour avec son avancement.</div>':`<label class="f" style="margin-top:6px">Jours <span class="dim">(le même objectif chaque jour coché — pour planifier la semaine)</span></label><div class="eq-opts" id="obj-days">${js.map(d=>`<button class="chip${d===day?' active':''}" data-objday="${d}" type="button">${fJour(d).slice(0,4)} ${d.slice(8,10)}</button>`).join('')}</div>`}
      <label class="f" style="margin-top:6px">Pour qui <span class="dim">(rien de coché = ${team?'toute l\'équipe '+team:'tout le chantier'} ; coche pour cibler quelqu\'un)</span></label>${!team&&plTeamsUsed(affD,c.id,js).length?`<div class="eq-teams" style="margin:0 0 6px"><span class="eq-s">Équipe :</span>${plTeamsUsed(affD,c.id,js).map(t=>`<button class="eq-tb t-${t}${S.objTeamSel===t?' on':''}" data-act="objteam" data-v="${esc(c.id)}|${t}" title="Équipe ${t}">${t}</button>`).join('')}<span class="hint">coche toute l'équipe d'un coup</span></div>`:''}<div style="display:flex;gap:6px;flex-wrap:wrap">${pool.map(p=>{const t=teamOf(affD,p.id,c.id);return `<label class="chip" style="cursor:pointer"><input type="checkbox" data-objwho="${esc(p.id)}" data-objteamof="${esc(t)}" style="margin-right:4px">${esc(p.prenom)}${t&&!team?` <i class="eq-team t-${t}" style="margin-left:3px">${t}</i>`:''}</label>`;}).join('')||'<span class="hint">personne n\'est placé ici ce jour-là (planning)</span>'}</div>
      <div class="eq-acts" style="margin-top:8px"><button class="btn primary" data-act="objok" data-v="${esc(c.id)}">Poser l'objectif</button><button class="btn" data-act="objplan" data-v="${esc(c.id)}" title="Sur le plan : touche des soudures une à une, ou la conduite au début puis à la fin du tronçon">📐 Poser sur le plan</button><button class="btn" data-act="objadd" data-v="">Annuler</button></div></div>`;};
  const card=c=>{const net=nets.find(n=>n.id===c.id);const only=scope.teams[c.id]||'';const ms=net?missionsOf(net,day).filter(m=>!only||m.team===only):[];const eq=DATA.personnes.filter(p=>planDe(p.id,day).includes(c.id)&&(!only||teamOf(affD,p.id,c.id)===only));const h=ms.reduce((a,m)=>a+(+m.h||0),0);const cap=eq.length*8;
    const chefs=eq.filter(p=>p.poste==='chef'),reste=eq.filter(p=>p.poste!=='chef');const teams=[...new Set(reste.map(p=>teamOf(affD,p.id,c.id)))].filter(Boolean).sort();const members=t=>eq.filter(p=>teamOf(affD,p.id,c.id)===t);
    const adding=S.objSite===c.id;const addBtn=t=>net?`<button class="btn sm${ms.length||t?'':' primary'}" data-act="objadd" data-v="${esc(c.id)}|${t||''}">➕ Objectif${t?' équipe '+t:teams.length?' · tout le chantier / quelqu\'un':''}</button>`:'';
    const bloc=t=>{const L=t?members(t):reste.filter(p=>!teamOf(affD,p.id,c.id));const M=ms.filter(m=>t?m.team===t:!m.team);if(t&&!L.length&&!M.length)return '';const chef=chefs.find(p=>teamOf(affD,p.id,c.id)===t);const hh=M.reduce((a,m)=>a+(+m.h||0),0);
      return `<div class="eq-objteam"><div class="eq-plteam t-${t||'0'}"><b>${t?'Équipe '+t:(teams.length?'Sans équipe · tout le chantier':'L\'équipe du jour')}</b>${chef?' · chef : '+esc(chef.prenom):''}${L.length?' · '+L.length:''}${M.length?' · <span class="eq-objh">'+hTxt(hh)+' estimées'+(L.length?' / '+hTxt(L.length*8):'')+'</span>':''}</div>
        <div class="eq-objpeople">${L.map(chip).join('')||(t?'':'<span class="eq-s">personne ce jour-là (planning)</span>')}</div>
        ${M.length?`<div class="eq-list">${M.map(m=>row(c,m,t?L:null)).join('')}</div>`:`<div class="eq-s eq-objnone">Aucun objectif ${t?'pour l\'équipe '+t:''} ${fJour(day).slice(0,4)}</div>`}
        ${adding&&!S.objSem&&(S.objTeam||'')===(t||'')?form(c,t,L):`<div class="eq-acts" style="margin:6px 0 0">${addBtn(t)}</div>`}</div>`;};
    const msS=net?missionsSemOf(net,day).filter(m=>!only||m.team===only):[]; /* 09/12 (lot D) : les objectifs de la SEMAINE, en tête du chantier */
    const semBloc=net?`<div class="eq-objsem"><div class="eq-plteam" style="background:#fff4ee;border-color:#f3c9b3"><b>🎯 Objectifs de la semaine ${numSemaine(js[0])}</b>${msS.length?' · '+msS.length+' · <span class="eq-objh">'+hTxt(msS.reduce((a,m)=>a+(+m.h||0),0))+' estimées</span>':''}</div>${msS.length?`<div class="eq-list">${msS.map(m=>row(c,m,m.team?members(m.team):null)).join('')}</div>`:''}${adding&&S.objSem?form(c,only||S.objTeam||'',only||S.objTeam?members(only||S.objTeam):null):`<div class="eq-acts" style="margin:6px 0 0"><button class="btn sm" data-act="objaddsem" data-v="${esc(c.id)}|${esc(only||'')}">📅 Objectif de la semaine</button></div>`}</div>`:'';
    const mt=meteoDe(c.id,day),M=mt?METEO[mt.k]:null;
    return `<div class="card eq-plsite eq-objsite"><div class="eq-plhead"><span class="eq-grow"><span class="eq-big">📍 ${esc(c.nom)}</span><span class="eq-s">${esc(c.ville||'')}${c.secteur?(c.ville?' · ':'')+esc(SECTEURS[c.secteur]||c.secteur):''} · ${eq.length} personne${eq.length>1?'s':''} ${fJour(day).slice(0,4)}${M?' · '+M[0]+' '+M[1]+' '+mt.t+' °C'+(mt.mm?' · '+mt.mm+' mm':''):''}${net?'':' · <b>pas chargé sur cet appareil</b> (ouvre-le une fois)'}</span></span><span class="eq-plcount${ms.length?'':' vide'}" title="objectifs ce jour-là">${ms.length}</span></div>
      ${only?`<div class="eq-s" style="margin:4px 0 0">Ton équipe ${only} sur ce chantier${c.chef?' · chef du chantier : '+esc(pers(c.chef).prenom):''}</div>`:''}
      ${chefs.length&&!only?`<div class="eq-objpeople eq-plchefs">${chefs.map(chip).join('')}</div>`:''}
      ${semBloc}${only?bloc(only):teams.map(bloc).join('')+bloc('')}
      ${ms.length?`<div class="eq-s" style="margin-top:6px"><b>${hTxt(h)}</b> estimées pour ${eq.length?hTxt(cap)+' d\'équipe (8 h × '+eq.length+')':'une équipe pas encore placée'}${eq.length&&h>cap*1.3?' — <span style="color:#7a5200">ambitieux, mais ce n\'est pas un plafond</span>':''}</div>`:''}</div>`;};
  const nWeek=d=>mine.reduce((a,c)=>a+missionsOf(netOf(c.id),d).filter(m=>!scope.teams[c.id]||m.team===scope.teams[c.id]).length,0);
  return `<div class="eq-nav"><button class="btn" data-act="objweek" data-v="${k-1}">◀</button><div class="eq-filtres" style="padding:0;flex:1">${[[-1,'Semaine passée'],[0,'Cette semaine'],[1,'Semaine prochaine']].map(([n,t])=>`<button class="chip${k===n?' active':''}" data-act="objweek" data-v="${n}">${t}</button>`).join('')}</div><button class="btn" data-act="objweek" data-v="${k+1}">▶</button></div>
    <div class="eq-filtres">${js.map(j=>{const n=nWeek(j);return `<button class="chip${j===day?' active':''}" data-act="objday" data-v="${j}">${fJour(j)}${j===today?' · auj.':''}${n?` <i class="eq-objn">${n}</i>`:''}</button>`;}).join('')}</div>
    <div class="hint" style="margin:0 0 8px">Semaine ${numSemaine(js[0])} · un objectif = une mission avec un temps estimé pour une <b>équipe</b> (ou quelqu'un de ciblé), posé par jour — coche plusieurs jours pour planifier la semaine. Sur le plan : des soudures ou un tronçon ; l'équipe le voit en surbrillance 🎯 et sur son accueil. Ce n'est <b>pas un plafond</b>.</div>
    ${mine.map(card).join('')||`<div class="card"><div class="eq-s">${scope.large?'Aucun chantier.':'Aucun chantier à toi cette semaine-là : tu vois ici les chantiers dont tu es chef ou conducteur (fiche) et ceux où tu es placé au planning.'}</div></div>`}`;}
function saveMissions(siteId,day,list){const net=netOf(siteId);if(net){net.missions=net.missions||{};net.missions[day]=list;}if(A.saveMissions)A.saveMissions(siteId,day,list);}
/* équipe visée : les cochés = exactement les membres d'une équipe du planning ce jour-là → on garde la lettre (affichage « équipe A ») */
function objTeamOf(who){if(!who||!who.length)return null;const day=S.objDay||todayIso();const site=S.objSite;if(!site)return null;const wk=weekKey(day);const affD=(PLANNING[wk]||{}).aff||{};const t=teamOf(affD,who[0],site);if(!t)return null;const members=DATA.personnes.filter(p=>planDe(p.id,day).includes(site)&&teamOf(affD,p.id,site)===t).map(p=>p.id);return members.length&&members.every(k=>who.includes(k))&&who.every(k=>members.includes(k))?t:null;}
/* lecture du formulaire : type, heures, libellé, jours cochés, personnes ciblées, équipe (celle du bouton ➕, sinon déduite des cochés) */
/* la clé d'une mission : le jour affiché, ou la semaine (objectif de la semaine) */
function objKeyOf(net,mid){const day=S.objDay||todayIso();if(missionsOf(net,day).some(m=>m.id===mid))return day;const k=SEMK(day);return missionsOf(net,k).some(m=>m.id===mid)?k:day;}
function objDraft(site){const type=$id('obj-type').value,h=parseFloat(String($id('obj-h').value).replace(',','.')),label=$id('obj-label').value.trim();if(!(h>0)){msg('Un temps estimé en heures');return null;}
  const days=[...document.querySelectorAll('#obj-days .chip.active')].map(b=>b.dataset.objday);const day=S.objDay||todayIso();
  let who=[...document.querySelectorAll('#eq-app [data-objwho]:checked')].map(i=>i.dataset.objwho);let team=S.objTeam||objTeamOf(who)||undefined;
  if(team&&who.length){const wk=weekKey(day);const affD=(PLANNING[wk]||{}).aff||{};const members=DATA.personnes.filter(p=>planDe(p.id,day).includes(site)&&teamOf(affD,p.id,site)===team).map(p=>p.id);if(members.length&&members.every(k=>who.includes(k))&&who.every(k=>members.includes(k)))who=[];} /* toute l'équipe cochée = l'équipe, pas des cibles */
  if(S.objSem)return {type,h,label:label||mtype(type)[1],who,team,days:[SEMK(day)],sem:true}; /* 09/12 (lot D) : objectif de la semaine */
  return {type,h,label:label||mtype(type)[1],who,team,days:days.length?days:[day]};}
const newMission=(d,extra)=>Object.assign({id:'M'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type:d.type||'autre',label:d.label||mtype(d.type||'autre')[1],h:+d.h||0,who:d.who||[],team:d.team||undefined,by:A.current?nomC(pers(personKey(A.current()))):nomC(pers(S.me)),at:new Date().toISOString()},A.via&&A.via()?{via:A.via()}:{},extra||{});
/* objectif posé sur le plan (app.js, au « Poser l'objectif » de la barre) : nouvelle mission (sur chaque jour coché) avec son tronçon et/ou ses soudures, ou tronçon ajouté à une mission existante (draft.mid) */
export function espaceObjPosed(siteId,day,draft,tr,trName,welds){const net=netOf(siteId);if(!net)return null;draft=draft||{};let first=null;
  if(draft.mid){const list=missionsOf(net,day).slice();const m=list.find(x=>x.id===draft.mid);if(m){m.tr=tr;m.trName=trName;m.welds=welds&&welds.length?welds:undefined;saveMissions(siteId,day,list);return m;}}
  const days=Array.isArray(draft.days)&&draft.days.length?draft.days:[day];days.forEach(d=>{const list=missionsOf(net,d).slice();const m=newMission(draft,Object.assign({tr,trName,welds:welds&&welds.length?welds:undefined},draft.sem?{sem:true}:{}));list.push(m);saveMissions(siteId,d,list);if(d===day||!first)first=m;});return first;}
function vMesChantiersX(me){const nets=netsLocal();const P0=perim(me);const mine=P0.k!=='secteur'&&mesSites(me).length?mesSites(me):DATA.chantiers.filter(c=>!c.bureau&&P0.site(c.id)); /* 23/12 : son périmètre */
  return `<button class="ac-back" data-act="xsub" data-v="">‹ Exploitation</button><h2 class="vt">Mes chantiers <span class="hint">· ${mine.length} · tableau de bord</span></h2>${A.ncButton?A.ncButton('mes'):''}${mine.map(c=>{const net=nets.find(n=>n.id===c.id); /* 20/10 (lot NC) : « ＋ Nouveau chantier » en tête de liste */const D=net?dashOf(net,me):null;const b=D?DASH_DEF.filter(x=>D[x[0]].k==='bad').length:0,w=D?DASH_DEF.filter(x=>D[x[0]].k==='warn').length:0,ok=D?DASH_DEF.filter(x=>D[x[0]].k==='ok').length:0;const nb=D&&D.$.charge?D.$.n:(c.soudures||0),fa=D&&D.$.charge?D.$.soud:(c.faites||0);const pc=nb?Math.round(100*fa/nb):0;
    return `<button class="ac-row" data-act="xsub" data-v="dash:${esc(c.id)}"><span class="ic" style="background:#e8f0fb">📍</span><span class="tx"><b>${esc(c.nom)}</b><small>${esc(c.ville||'')}${c.secteur?' · '+esc(SECTEURS[c.secteur]||c.secteur):''} · ${pc} % soudé${D?' · <span class="eq-tag" style="color:#15673a">✓ '+ok+' / '+DASH_DEF.length+'</span>'+(b?' <span class="eq-tag" style="color:#9b2c22">✗ '+b+'</span>':'')+(w?' <span class="eq-tag" style="color:#7a5200">! '+w+'</span>':''):' · pas chargé sur cet appareil'}${A.ncTag?A.ncTag(c.id):''}</small></span><span class="chev">${CHEV}</span></button>`;}).join('')||'<div class="card"><div class="eq-s">Aucun chantier.</div></div>'}`;} /* 20/10 (lot NC) : étiquette « créé à la main · sans tracé » */
/* 12/10 soir : récap d'un chantier pour la carte « Mes chantiers » (sous la carte) — le tableau de bord complet, c'est le Bureau du chantier */
export function espaceDashSummary(id){if(!DATA)DATA=buildData();const acc=A.current();const me=DATA.personnes.find(p=>p.id===personKey(acc))||null;const net=netOf(id);const c=site(id);if(!me||!c||c.stub)return null;
  const today0=todayIso();const mine0=mesSites(me).some(x=>x.id===id)||semaineDe(0).some(d=>planDe(me.id,d).includes(id));
  if(!net){const nb=c.soudures||0,fa=c.faites||0;return {light:true,pc:nb?Math.round(100*fa/nb):0,nb,fa,ok:0,total:0,bad:[],warn:[],badS:[],pres:DATA.personnes.filter(p=>p.active&&planDe(p.id,today0).includes(id)).length,ms:0,chef:c.chef?nomC(pers(c.chef)):'',mine:mine0};} /* chantier pas encore ouvert sur cet appareil : récap léger (serveur), le détail vient à la première ouverture */
  try{const D=dashOf(net,me);const bad=DASH_DEF.filter(x=>D[x[0]]&&D[x[0]].k==='bad'),warn=DASH_DEF.filter(x=>D[x[0]]&&D[x[0]].k==='warn'),ok=DASH_DEF.filter(x=>D[x[0]]&&D[x[0]].k==='ok').length;const nb=D.$.charge?D.$.n:(c.soudures||0),fa=D.$.charge?D.$.soud:(c.faites||0);
    const today=todayIso();const pres=DATA.personnes.filter(p=>p.active&&planDe(p.id,today).includes(id)).length;const ms=missionsOf(net,today).length;
    return {pc:nb?Math.round(100*fa/nb):0,nb,fa,ok,total:DASH_DEF.length,bad:bad.map(x=>x[4]||x[1]),warn:warn.map(x=>x[4]||x[1]),badS:bad.map(x=>D[x[0]].v),pres,ms,chef:c.chef?nomC(pers(c.chef)):'',mine:mesSites(me).some(x=>x.id===id)||semaineDe(0).some(d=>planDe(me.id,d).includes(id))};}catch(e){console.warn(e);return null;}}
export function espaceDash(id){S.tab='expl';S.xsub='dash:'+id;S.fiche=null;if(A.homeTab){A.homeTab('expl');return;}render();}
export function espaceRoot(tab){S.xsub=null;S.fiche=null;if(tab==='secu')S.hubSeg='secu';else if(tab==='expl')S.hubSeg='eq';if(tab==='affaire')EXTS().forEach(m=>{if(m.racine)try{m.racine();}catch(e){}});} /* 10/11 soir : le module Affaire revient à son reporting */ /* 12/10 soir : toucher un onglet revient à son hub */
export function espaceGo(xsub,opts){if(xsub==='accident'&&opts&&opts.form){const me0=(()=>{try{if(!DATA)DATA=buildData();const acc=A.current();return DATA.personnes.find(p=>p.id===personKey(acc))||null;}catch(e){return null;}})();if(me0&&!(can(me0,'planning.edit')||can(me0,'pointage.validate')||can(me0,'qse.manage'))){S.me=me0.id;if(viewing()){viewOnly();return;}accidentForm(me0);return;}} /* 14/10 nuit (audit) : un compagnon qui déclare depuis le chantier n'a pas l'onglet Sécurité → formulaire sur place, il reste où il est */
  if(xsub==='cmd')cmdState().tab='cmd';else if(xsub==='comptes')cmdState().tab='comptes';else if(xsub==='frais')cmdState().tab='db';const h=subHome(xsub)||'expl';const mg=xsub==='cmd'&&h==='parc';if(mg)S.parcLock='magasin';S.tab=h==='secu'?'expl':h;S.hubSeg=h==='secu'?'secu':'eq';S.xsub=xsub||null;S.fiche=null;if(opts&&opts.form&&xsub==='accident')setTimeout(()=>{if(ACT.accnew)ACT.accnew();},120); /* depuis l'onglet QSE du chantier : ouvre directement le formulaire */
  if(A.homeTab){A.homeTab(mg?'magasin':h);return;}render();}
/* ── BUREAU DU CHANTIER (onglet « Bureau » dans le chantier, next.js) : l'idée d'Ethan du 09/10 soir — « ce bureau bien plus ergonomique peut refaçonner la manière dont est ventilé le chantier
   quand tu rentres dedans » : la même checklist que le tableau de bord, les raccourcis vers les onglets, l'objectif du jour, l'accueil chantier, les messages — SANS rien retirer des onglets existants. ── */
export function espaceBureau(id){if(!DATA)DATA=buildData();const acc=A.current();const me=DATA.personnes.find(p=>p.id===personKey(acc))||null;const net=netOf(id);const c=site(id);const today=todayIso();const name=A.userName?A.userName():(me?nomC(me):'');const key=A.userKey?A.userKey():null;
  const enc=me?(can(me,'pointage.validate')||can(me,'planning.edit')):false;const D=net&&me&&enc?dashOf(net,me):null;const mt=meteoDe(id,today);const fiche=(net&&net.fiche)||{};
  const msgs=net?liveMsgs(net):[];const seen=A.seen?A.seen(id):'';const unread=msgs.filter(m=>m.by!==name&&(m.at||'')>seen).length;const tasks=msgs.filter(m=>m.kind==='task'&&m.task&&!m.task.done&&(m.task.to==='tous'||m.task.to===name)).length;
  const docs=net?((net.qse&&net.qse.docs)||[]).filter(d0=>d0&&!d0.deleted):[];const qseTodo=me&&can(me,'qse.sign')?docs.filter(d0=>qseReq(d0)&&!qseSigned(d0,name,key)).length:0;const accueilDone=docs.some(d0=>d0.type==='accueil'&&qseSigned(d0,name,key));
  const mine=me?missionsFor(me,today).filter(m=>m.site===id):[];const all=net?missionsOf(net,today):[];const eq=DATA.personnes.filter(p=>p.active&&planDe(p.id,today).includes(id));
  const qhs=me&&can(me,'qse.sign')?qhsTodo(qhsMyKey(),name,[id],today):[];
  /* 12/10 (Ethan) : l'encadrant voit qui, sur son chantier, n'a pas signé les documents obligatoires (accueil chantier, documents QSE requis) */
  let missing=[];if(net&&enc){const docsReq=((net.qse&&net.qse.docs)||[]).filter(d0=>d0&&!d0.deleted&&qseReq(d0));eq.forEach(p=>{const nm=nomC(p);const k=p.id;const miss=docsReq.filter(d0=>!qseSigned(d0,nm,k)&&!qseSigned(d0,p.prenom+' '+p.nom,k)).map(d0=>d0.type==='accueil'?'accueil chantier':(d0.title||'document'));if(miss.length)missing.push({prenom:p.prenom,nom:p.nom,docs:[...new Set(miss)]});});}
  return {me,acc,c,fiche,enc,today,meteo:mt?{k:mt.k,t:mt.t,label:METEO[mt.k][1],tenue:TENUE_TXT[mt.k]||''}:null,chef:c.chef?nomC(pers(c.chef)):'',conducteur:c.conducteur?nomC(pers(c.conducteur)):'',eq:eq.map(p=>p.prenom),eqAv:eq.map(p=>avatar(p)),missing,unread,tasks,qseTodo,accueilDone,qhs:qhs.map(x=>({id:x.run.id,title:x.run.title||x.run.topic,by:x.run.by||''})),accueilExpected:espaceAccueilExpected(id),canSign:me?can(me,'qse.sign'):false,isTerrain:me?['terrain','interim','chef'].includes(kindOf(me)):false,
    objectifs:{mine:mine.map(m=>({label:m.label,h:m.h,done:!!m.done,tr:objOnPlan(m),trName:objPlanTxt(Object.assign({_site:id},m)),team:m.team||''})),all:all.map(m=>({label:m.label,h:m.h,who:(m.who||[]).map(k=>pers(k).prenom),done:!!m.done,tr:objOnPlan(m),trName:objPlanTxt(Object.assign({_site:id},m)),team:m.team||''})),txt:missionsTxt(mine.length?mine:all),plan:(mine.length?mine:all).some(objOnPlan)},
    dash:D?DASH_DEF.map(x=>Object.assign({key:x[0],lab:x[1],ic:x[2],tab:x[3],short:x[4]},D[x[0]])):null,bad:D?DASH_DEF.filter(x=>D[x[0]].k==='bad').map(x=>({lab:x[1],v:D[x[0]].v,s:D[x[0]].s,tab:x[3]})):[],warn:D?DASH_DEF.filter(x=>D[x[0]].k==='warn').map(x=>({lab:x[1],v:D[x[0]].v,s:D[x[0]].s,tab:x[3]})):[],pc:D?(D.$.charge&&D.$.n?Math.round(100*D.$.soud/D.$.n):(c.soudures?Math.round(100*(c.faites||0)/c.soudures):0)):null};}
/* 10/10 (retours Ethan) — qui est là aujourd'hui sur ce chantier (planning), chef / conducteur de la fiche : pré-remplit le contrôle chantier */
export function espacePresents(id){if(!DATA)DATA=buildData();const today=todayIso();const c=site(id);const eq=DATA.personnes.filter(p=>p.active&&planDe(p.id,today).includes(id));
  const fi=(()=>{try{return ((typeof netOf==='function'?netOf(id):null)||{}).fiche||{};}catch(e){return {};}})();const nm=k=>k?(espaceNomDe(k)||String(k)):''; /* 05/11 soir (tournage n° 13) : sinon la fiche du chantier */
  return {names:eq.map(p=>nomC(p)),chef:c&&c.chef?nomC(pers(c.chef)):nm(fi.chef),conducteur:c&&c.conducteur?nomC(pers(c.conducteur)):nm(fi.conducteur)};}
/* l'accueil chantier est ATTENDU de la personne connectée sur ce chantier si elle est terrain / intérim / chef de chantier (les autres peuvent le faire, sans pastille) */
export function espaceAccueilExpected(id){if(!DATA)DATA=buildData();const acc=A.current();const me=DATA.personnes.find(p=>p.id===personKey(acc))||null;if(!me)return false;return ['terrain','interim','chef'].includes(kindOf(me))&&semaineDe(0).some(d=>planDe(me.id,d).includes(id));} /* Ethan 10/10 : « juste les personnes pointées au planning sur un chantier » */
/* chantiers « à moi » (chef / conducteur) ou de mon secteur — pour déclencher un quart d'heure sécurité sur « mes chantiers » */
/* 31/10 (Ethan) : la pastille du compte (bandeau) = l'avatar de la personne (même médaillon que dans l'appli), sinon null → initiales */
export function espaceAvatarHTML(size){try{if(!A||!A.current)return null;if(!DATA)DATA=buildData();const acc=A.current();if(!acc)return null;const me=DATA.personnes.find(p=>p.id===personKey(acc));if(!me||!KIT||!avPoste(me))return null;const m=avM(me);return avatarMedaillon(m.cfg,size||34,m.fond);}catch(e){return null;}}
export function espaceMesSites(){if(!DATA)DATA=buildData();const acc=A.current();const me=DATA.personnes.find(p=>p.id===personKey(acc))||null;if(!me)return [];const mine=mesSites(me);if(mine.length)return mine.map(c=>c.id);const sect=mySecteur(me);return DATA.chantiers.filter(c=>!c.bureau&&(!sect||c.secteur===sect)).map(c=>c.id);}
/* ── ESPACE EXPLOITATION (encadrement : conducteurs, responsables, direction ; chef de chantier : version réduite) ── */
/* ═══ 12/10 — NOUVELLE VENTILATION (maquette_ventilation.html validée par Ethan : « pars là-dessus ») ═══
   Plus d'onglet « Exploitation » fourre-tout : deux territoires. 👥 ÉQUIPES = les gens et le temps (Planning & objectifs · Heures · Sécurité · Gens) ;
   🏢 ENTREPRISE = pilotage, commerce & achats, flotte, documents & RH, outils (traceur, administration). Les sous-vues (xsub) sont les mêmes qu'avant, rangées autrement :
   rien n'est supprimé. Le bouton « ‹ » ramène au territoire d'où l'on vient (S.tab). */
/* 12/10 soir (Ethan) : « Entreprise est un fourre-tout » → six onglets : Aujourd'hui · Chantiers (cartes + Équipes & heures + Sécurité) · Moi · Commerce · Parc · Entreprise (annuaire, documents, communication, présentation).
   HUB_OF : l'onglet d'accueil de chaque sous-vue (retour « ‹ … » et re-rendu). */
const HUB_OF={rgpd:'entreprise',aff:'commerce',flotte:'parc',annu:'entreprise',docs:'entreprise',info:'entreprise',presentation:'entreprise',qhs:'expl',controles:'expl',accident:'expl',habsEq:'expl',cmd:'affaire',comptes:'affaire',frais:'expl'}; /* 10/12 (Ethan : « les notes de frais c'est pas trop dans Affaire ») : leur validation part dans Pilotage */ /* 31/10 : Sécurité dans Pilotage ; achats et comptes dans Affaire */
const HUB_LABEL={expl:'Pilotage',secu:'Pilotage',commerce:'Commerce',affaire:'Affaire',parc:'Flotte',entreprise:'Équipe',rh:'Ressources humaines'}; /* 31/10 : un onglet = un module */
/* 19/11 nuit (Ethan : « dans Pilotage il ne doit pas y avoir Variables de paie · rapport RH, on l'a dans le module RH ; Grands déplacements pareil, je préfère une section dans
   le module RH ; Compteurs d'heures pareil ») — ces trois écrans vivent dans Tracé Ressources humaines : sections « gd », « cpt » et « paie » (le rapport de la semaine et ses CSV).
   Rien n'est retiré : mêmes écrans, mêmes droits qu'avant (rhPeut). Module RH éteint pour l'entreprise (ou pas d'onglet RH pour la personne) : les trois lignes restent dans Pilotage. */
const RH_SECT={gd:'gd',cpt:'cpt',rapport:'paie'};
const rhOn=me=>!!me&&(can(me,'pointage.self')||can(me,'team.view'))&&me.poste!=='visiteur'&&EXTS().some(m=>m.id==='rh')&&(!A.moduleOn||A.moduleOn('rh'))&&featOn('rh'); /* la même condition que l'onglet RH */
const rhDir=me=>accueilType(me)==='rh'||accueilType(me)==='direction'||!!me.admin;
const rhPeut=(me,k)=>!!me&&(k==='gd'?(can(me,'planning.edit')||rhDir(me)):k==='cpt'?rhVoir(me):k==='rapport'||k==='paie'?(can(me,'pointage.validate')&&(can(me,'planning.edit')||rhDir(me))):false); /* les conditions des lignes de Pilotage, telles quelles */
const rhVueHTML=(me,k,opt)=>!rhPeut(me,k)?'<div class="card"><div class="eq-s">Pas d\'accès pour toi.</div></div>':k==='gd'?vGD(me,opt):k==='cpt'?vCompteurs(me):vHeuresProd(me); /* 24/11 : opt.pop = la population affichée dans le module RH (tous · sal · int) — les grands déplacements la suivent */
/* 23/12 (tour de contrôle avant la rentrée) : les bons de commande s'ouvrent dans Affaire (planning / affaires), sinon dans Pilotage (chef de chantier), sinon dans Magasin
   (référent magasin). Avant, la sous-vue était remise à zéro à l'affichage (son module d'origine = Affaire) : le bouton du chef n'ouvrait rien, le magasin n'avait pas d'accès. */
const cmdHome=()=>{let m=null;try{m=DATA&&S.me?pers(S.me):null;}catch(e){}if(!m)return 'affaire';const pl=can(m,'planning.edit');if((pl||can(m,'affaires.edit')||m.admin)&&moduleOn('affaire')&&featOn('affaire'))return 'affaire';return (pl||can(m,'pointage.validate')||can(m,'qse.manage')||m.admin)&&moduleOn('pilotage')?'expl':'parc';};
const subHome=x=>x==='cmd'?cmdHome():xsubHome(x);
const xsubHome=x=>!x?null:String(x).startsWith('dash:')?'expl':String(x).startsWith('x:')?((EXTS().find(m=>m.id===String(x).split(':')[1])||{}).hub||'expl'):(HUB_OF[x]||'expl');
function vSub(me){const x=S.xsub;if(!x)return null;const back=t=>`<button class="ac-back" data-act="xsub" data-v="">‹ ${S.tab==='parc'&&S.parcLock==='magasin'?'Magasin':HUB_LABEL[S.tab]||'Pilotage'}</button>${t?`<h2 class="vt">${t}</h2>`:''}`;
  if(String(x).startsWith('x:')){const [,id,...r]=String(x).split(':');const m=EXTS().find(y=>y.id===id);let h='';try{h=m&&m.xview?m.xview(r.join(':'),me,extCtx(me)):'';}catch(e){console.warn(e);h=`<div class="card"><div class="eq-s">Erreur d'affichage : ${esc(e.message)}</div></div>`;}return back('')+(h||'');}
  if(x==='annu')return back('')+vAnnuaire(me);
  if(x==='rgpd')return back('')+`<div class="card">${rgpdHTML(rgpdCtx(me,false))}</div>`; /* 26/11 (RGPD) */
  if(x==='orga'){if(can(me,'planning.edit')){S.xsub='plan';return back('')+piPlan(me,piX());}return back('')+vPlanning(me);} /* les vues ont leur propre titre ; 01/11 soir : l'ancien planning détaillé mène au planning unique */
  if(x==='plan')return back('')+(can(me,'planning.edit')?piPlan(me,piX()):vPlanning(me)); /* 01/11 soir (Ethan) : UN SEUL planning — l'écran en 3 touchers avec les options du détaillé */ /* 31/10 (lot PI) : planning simplifié (« Plus d'options » → orga = le planning détaillé d'avant) */
  if(x==='chantiers')return vMesChantiersX(me);
  if(x&&x.startsWith('dash:'))return vDash(x.slice(5),me);
  if(x==='valid')return back('Pointages à valider')+(can(me,'pointage.validate')?`<div class="eq-cols eq-1"><div>${cValidation(me)}</div></div>`:'<div class="card"><div class="eq-s">Pas de validation pour toi.</div></div>');
  if(x==='flotte')return (can(me,'flotte.manage')?back('')+flotteView(flCtx(me)):back('Flotte')+'<div class="card"><div class="eq-s">Pas d\'accès à la flotte.</div></div>');
  if(x==='gd')return back('Grands déplacements')+vGD(me);
  if(x==='agenda'){if(!S.agWho)agAutoSync(me);return back('')+vAgenda(me);} /* 12/10 : composer ma semaine ; synchro Outlook en arrière-plan si reliée */
  if(x==='aff')return (can(me,'affaires.view')?back('')+affView(me,affCtx(me)):back('Commerce')+'<div class="card"><div class="eq-s">Pas d\'accès aux affaires.</div></div>');
  if(x==='cmd'||x==='comptes'||x==='frais'){const cs=cmdState();const lab=cs.tab==='db'?'Notes de frais à valider':cs.tab==='comptes'?'Comptes chantier':'Bons de commande';return (cs.tab==='cmdfiche'&&x==='cmd'?'':back(lab))+cmdView(cmdCtx(me));} /* 23/12 : dans un bon, un seul retour, vers la liste */ /* 12/10 soir : achats & comptes dans Chantiers — une seule vue à trois volets (bons · notes de frais · comptes) ; la ligne du hub choisit le volet (goX), les volets se changent dedans */
  if(x==='accident')return back('')+vAccidents(me); /* 12/10 soir : déclarer un accident (v1, champs à confirmer avec la RH) */
  if(x==='info')return back('Communication interne')+vInfos(me);
  if(x==='presentation')return back('')+vPresentation(me);
  if(x==='rapport')return back('Variables de paie · rapport RH')+vHeuresProd(me);
  if(x==='cpt')return back('Compteurs d\'heures')+vCompteurs(me); /* 13/10 (f) */
  if(x==='prodEq')return back('')+vProdEquipes(me); /* 12/10 soir : production par équipe, classée comme le planning, heures + production + objectifs */
  if(x==='obj')return back('Objectifs des équipes')+vObjectifs(me);
  if(x==='docs')return back('Documents d\'entreprise')+hubSec('📗','Accueil des nouveaux','',extHub('docs',me))+docsAdminHTML(DATA.personnes.map(p=>p._acc).filter(Boolean)); /* 31/10 (Ethan) : Accueil RH (livret, documents d'accueil, passeport) rangé ici */
  if(x==='controles')return back('Contrôles chantier')+vControles(me);
  if(x==='qhs')return back('Quart d\'heure sécurité')+vQhs(me);
  if(x==='habsEq')return back('Habilitations de l\'équipe')+`<div class="eq-cols eq-1"><div>${can(me,'qse.manage')?cTableHabs(me):cEchEquipe(me)||'<div class="card"><div class="eq-s">Rien à signaler.</div></div>'}</div></div>`;
  if(x==='annul'){const P0=perim(me);const nets=netsLocal().filter(n=>P0.site(n.id));const rows=[];nets.forEach(net=>liveMsgs(net).filter(m=>m.kind==='undo'&&m.undo&&m.undo.status==='pending').forEach(m=>rows.push({net,m})));
    return back('Demandes d\'annulation')+(rows.length?rows.map(r=>`<button class="ac-row" data-act="opensite" data-v="${esc(r.net.id)}|conv"><span class="ic" style="background:#fdebe3">${ICO.undo}</span><span class="tx"><b>${esc(r.m.by||'')} · ${esc(r.m.undo.weldId||'soudure')}</b><small>${esc(r.net.name||r.net.id)} · ${esc(String(r.m.text||r.m.undo.reason||'').slice(0,80))}</small></span><span class="chev">${CHEV}</span></button>`).join('')+'<div class="hint">Tu tranches dans la conversation du chantier (accepter / refuser) — tout est journalisé.</div>':'<div class="ac-empty">✓ Aucune demande en attente sur les chantiers de cet appareil.</div>');}
  return null;}
const hubRow=(t,s,ic,bg,go,n,nc,soon)=>`<button class="ac-row${soon?' soon':''}" data-act="${soon?'sim':'xgo'}" data-v="${esc(soon?t:go)}"><span class="ic" style="background:${bg}">${ic}</span><span class="tx"><b>${esc(t)}</b><small>${esc(s)}</small></span>${n?`<span class="ac-n ${nc||''}">${n}</span>`:''}${soon?'<span class="eq-tag">bientôt</span>':''}<span class="chev">${CHEV}</span></button>`;
const hubSec=(ic,t,s,rows)=>{const R=rows.filter(Boolean);return R.length?`<section class="eq-hubsec"><div class="ac-h"><b>${ic} ${esc(t)}</b>${s?`<span>${esc(s)}</span>`:''}</div><div class="eq-hubrows">${R.join('')}</div></section>`:'';};
const extHub=(tab,me,f)=>EXTS().filter(m=>!f||f(m)).flatMap(m=>{try{return (m.hubRows&&m.hubRows(tab,me,Object.assign(extCtx(me),{row:hubRow})))||[];}catch(e){console.warn(e);return [];}}); /* 14/10 nuit : lignes de hub des modules */
const kpi=(v,l,k)=>`<div class="eq-kpi ${k||''}"><b>${v}</b><small>${esc(l)}</small></div>`;
function vExpl(me){const sub=vSub(me);if(sub!==null)return sub;if(S.hubSeg==='secu')return vSecu(me);
  NOTIFS=notifsFor(me);const nV=NOTIFS.filter(n=>n.act&&n.ic===ICO.check).reduce((a,n)=>a+(parseInt(n.t)||0),0),nM=NOTIFS.filter(n=>n.act&&n.ic===ICO.clock).reduce((a,n)=>a+(parseInt(n.t)||0),0),nA=NOTIFS.filter(n=>n.act&&n.ic===ICO.undo).reduce((a,n)=>a+(parseInt(n.t)||0),0),nP=NOTIFS.filter(n=>n.act&&n.ic===ICO.cal).reduce((a,n)=>a+(parseInt(n.t.replace(/^[^:]*:\s*/,''))||0),0);
  const row=hubRow;const chef=!can(me,'planning.edit')&&!['rh','direction'].includes(accueilType(me)); /* 05/11 soir (tournage n° 12) : RH / direction sans droit planning ≠ chef de chantier */const sect=mySecteur(me);const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);const aff=(PLANNING[wk]||{}).aff||{};const gens=plGens().filter(p=>!sect||secteurDe(p)===sect||!secteurDe(p));const places=gens.filter(p=>js.every(d=>isFerie(d)||((aff[p.id]||{})[d]||[]).length)).length;
  const nObj=(()=>{const t=todayIso();const P0=perim(me);return DATA.chantiers.filter(c=>!c.bureau&&P0.site(c.id)).reduce((a,c)=>a+missionsOf(netOf(c.id),t).length,0);})();const nF=(can(me,'pil.frais')||me.admin)?fraisAVoir(me).length:0;
  const achats=can(me,'planning.edit')||can(me,'affaires.edit')||me.admin;const rh=accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin;
  return m3dTop('pilotage',me)+`<h2 class="vt">Pilotage <span class="hint">· ${chef?'chef de chantier':sect?'secteur '+esc(SECTEURS[sect]||sect):'tous les secteurs'} · semaine ${numSemaine(js[0])}</span></h2>
    <div class="eq-kpis">${chef?kpi(equipeIds(me).size,'dans ton équipe'):kpi(places+'/'+gens.length,'placés toute la semaine',places<gens.length?'bad':'ok')}${kpi((nV+nM)||0,'pointages à valider',nM?'bad':(nV?'warn':''))}${featOn('objectifs')?kpi(nObj,'objectifs du jour posés',nObj?'':'warn'):''}${kpi(nA,'demandes d\'annulation',nA?'warn':'ok')}</div>
    ${hubSec('📅','Planning & objectifs','placer, viser, composer',[
      !featOn('planning')?'':chef?row('Mon planning et mon équipe','Qui est avec toi, quels jours, sur quels chantiers — fait par ton conducteur',ICO.cal,'#fdebe3','orga'):row('Planning de la semaine','Qui est où chaque jour · 🔍 chercher quelqu\'un · placer en 3 touchers · nouvelle personne · équipes · copier la semaine dernière',ICO.cal,'#fdebe3','plan',nP?nP+' à placer S'+numSemaine(semaineDe(1)[0]):null,'bad') /* 01/11 soir (Ethan) : UN SEUL planning — le détaillé y est fondu (plus de pli « Plus d'options ») */,
      featOn('objectifs')&&can(me,'pil.objectifs')?row('Objectifs des équipes','Par chantier → équipe → jour : missions en heures estimées, soudures ou tronçon sur le plan, DN — pas un plafond',ICO.flag,'#fdebe3','obj',nObj||null):'',
      !can(me,'pil.agenda')?'':row('Ma semaine','Composer ta semaine : visites, réunions, rendez-vous · import / export Outlook · la semaine de ceux qui dépendent de toi',ICO.cal,'#e8f0fb','agenda',(()=>{const n=agWeek(me,semaineDe(0)).length;return n||null;})()),''])}
    ${hubSec('⏱',rhOn(me)?'Heures & production':'Heures & paie',rhOn(me)?'pointages, production, annulations':'pointages, variables de paie, production, déplacements',[
      row('Pointages à valider','Heures de l\'équipe, correction avec motif · pointages manquants',ICO.check,'#e6f5ec','valid',(nV+nM)||null,nM?'bad':''),
      featOn('production')&&can(me,'pil.prod')?row('Production par équipe','Comme le planning : chantier → équipe → personne · heures de chacun, production de chacun → production de l\'équipe, face aux objectifs',ICO.flag,'#efeafb','prodEq',null):'',
      (!rhOn(me)&&can(me,'pointage.validate')&&(can(me,'planning.edit')||rh)&&can(me,'pil.paie'))?row('Variables de paie · rapport RH','La vue pour la paie : heures validées (conducteur), définitives, visées chef, à valider, pauses, grands déplacements — par jour (CSV)',ICO.clock,'#e6f5ec','rapport',(()=>{const R=rapportSemaine(-1);const a=R.rows.reduce((x,r)=>x+(r.att>0?1:0),0);return a||null;})(),'bad'):'',
      (!rhOn(me)&&(can(me,'planning.edit')||rh)&&can(me,'pil.gd'))?row('Grands déplacements','Cas 1 à 4 selon la distance domicile → chantier, cycle par personne, détentes, nuitées, repas, indemnités',ICO.home,'#fff4d6','gd',null):'',
      (!rhOn(me)&&rhVoir(me))?row('Compteurs d\'heures','Contrat, compteur (plafond, solde), heures à reporter, cas forcés — import du compteur existant',ICO.clock,'#e8f0fb','cpt',null):'',
      row('Demandes d\'annulation','Soudures à annuler au-delà des crédits — tu tranches',ICO.undo,'#fdebe3','annul',nA||null),
      (nF!==null&&(can(me,'pil.frais')||me.admin)&&featOn('frais'))?row('Notes de frais à valider','Les notes de frais des équipes : valider en les classant (dépense du chantier ou hors chantier), refuser, rembourser',ICO.cart,'#ececea','frais',nF||null,'bad'):''])}
    ${hubSec('🧰','Matériel & véhicules','demandes des équipes, dépôt, véhicules, bons de commande',[featOn('magasin')?magHubRow(me,[...equipeIds(me)],row):'',featOn('parc')?vehHubRow(me,extCtx(me)):'',(can(me,'achats.bdc')||me.admin)?row('Bons de commande','Faire un bon de commande (plafond de ton poste ; au-delà, ton N+1 valide) · suivre les tiens et ceux de tes chantiers',ICO.cart,'#fff4d6','cmd',(()=>{try{const n=bdcAValider(me,cmdCtx(me)).length;return n||null;}catch(e){return null;}})(),'bad'):'',...extHub('achats',me)])} <!-- 10/12 : bons de commande aussi depuis Pilotage (chef de chantier, magasin) -->
    ${secuHubSec(me,row)}`;} /* 31/10 (Ethan) : bons de commande et comptes chantier → module Affaire (« on ne met pas ça avec le suivi opérationnel ») ; Sécurité → ici ; véhicules / magasin seulement si leur module est pris (featOn suit les modules de l'entreprise) */ /* 31/10 (lot CC) : + lignes des modules (demandes de matériel, compte d'un chantier) */
/* 31/10 (Ethan : « sécurité, passe-le dans Pilotage ») : la section Sécurité du hub Pilotage (mêmes écrans qu'avant) */
function secuHubSec(me,row){if(!can(me,'pil.secu')&&!me.admin&&!can(me,'qse.sign'))return ''; /* 10/12 : la rubrique Sécurité de Pilotage suit son droit (Accès par fonction) */const q=(can(me,'qse.manage')&&can(me,'pil.secu'))||me.admin;const late=q?ctrlRecap().late.length:null;const nQ=qhsRuns().filter(r=>r.date===todayIso()).length;const hab=alertesHab(equipeDe(me),0).length;const acc=featOn('accident')?accidentsAll().filter(x=>x.status!=='traite').length:0;
  return hubSec('⛑️','Sécurité','quarts d\'heure, contrôles, accidents, habilitations',[
    q?row('Quart d\'heure sécurité','Déclencher un sujet du jour sur un chantier ou tous — sujet, questions, émargement de tous',ICO.hat,'#fdebe3','qhs',nQ||null):'',
    q?row('Contrôles chantier','Qui contrôle, à quelle fréquence, où ça traîne · NC ouvertes / levées — objectif : un contrôle par chantier actif toutes les 2 semaines',ICO.check,'#fff4d6','controles',late||null,'bad'):'',
    featOn('accident')?row('Déclarer un accident','Accident, presque-accident ou soin bénin : qui, où, quand, circonstances, photos — la RH est prévenue',ICO.alert,'#fdeae7','accident',acc||null,'bad'):'',
    row('Habilitations de l\'équipe','Échéances, recyclages à programmer',ICO.badge,'#fff4d6','habsEq',hab||null,'bad')].concat(extHub('secu',me)));}
/* 31/10 (Ethan : « on renomme Affaires en Commerce et on crée Affaire pour tout le suivi financier du chantier ») : hub du module AFFAIRE — bons de commande, notes de frais,
   comptes chantier, compte d'un chantier (sortis de Pilotage : le suivi opérationnel ne mélange plus le financier) */
function vAffaire(me){const sub=vSub(me);if(sub!==null)return sub;const row=hubRow;const achats=can(me,'planning.edit')||can(me,'affaires.edit')||me.admin;const nF=achats&&featOn('frais')?fraisAVoir(me).length:0;
  if(!achats)return `<h2 class="vt">Affaire</h2><div class="card"><div class="eq-s">Le suivi financier est réservé au conducteur, au bureau et à la direction.</div></div>`;
  {const m=EXTS().find(x=>x.id==='af');if(m&&m.pageHTML){let h='';try{h=m.pageHTML(me,extCtx(me));}catch(e){console.warn('affaire',e);h='';}if(h)return h;}} /* 10/11 soir (lot A) : Tracé Affaire = la maquette validée (reporting, fiche, débours, réglages) ; sa nav reprend Bons de commande et Notes de frais */
  return `<h2 class="vt">Affaire <span class="hint">· suivi financier des chantiers</span></h2>
    <div class="eq-kpis">${featOn('frais')?kpi(nF,'notes de frais à valider',nF?'warn':'ok'):''}${kpi(cmdAll().filter(c=>c&&c.etat==='envoyee').length,'bons de commande envoyés','')}</div>
    ${hubSec('🧾','Achats','bons de commande, notes de frais',[
      row('Bons de commande','Commandes fournisseurs : fournisseur, objet, affaire, type de dépense (chiffrage), location début / fin, bon imprimable',ICO.cart,'#ececea','cmd',null),
      featOn('frais')?row('Notes de frais à valider','Les notes de frais des équipes : valider, refuser, rembourser (chacun saisit les siennes dans Compagnon)',ICO.cart,'#ececea','frais',nF||null,'bad'):''])}
    ${hubSec('💶','Comptes','par chantier',[
      row('Comptes chantier','Par chantier : chiffré, facturé, soudures, heures, main-d\'œuvre, dépenses, résultat indicatif',ICO.ruler,'#e3f3f3','comptes',null),...extHub('affaire',me)])}`;}
/* Chantiers › Sécurité (12/10 soir) : quarts d'heure, contrôles, accidents, habilitations */
function vSecu(me){const sub=vSub(me);if(sub!==null)return sub;const row=hubRow;const q=can(me,'qse.manage')||me.admin;const late=q?ctrlRecap().late.length:null;const today=todayIso();
  const nQ=qhsRuns().filter(r=>r.date===today).length;const P0=perim(me);const ncOpen=netsLocal().filter(n=>P0.site(n.id)).reduce((a,net)=>a+controlesOf(net).reduce((b,c)=>b+Object.values(c.items||{}).filter(i=>i.e==='NC'&&!i.fix).length,0),0);const hab=alertesHab(equipeDe(me),0).length;const acc=accidentsAll().filter(x=>x.status!=='traite').length;
  return `<h2 class="vt">Sécurité <span class="hint">· quarts d'heure, contrôles, accidents, habilitations</span></h2>
    <div class="eq-kpis">${kpi(nQ,'quart'+(nQ>1?'s':'')+' d\'heure aujourd\'hui',nQ?'ok':'')}${late!==null?kpi(late,'contrôles en retard',late?'bad':'ok'):kpi(hab,'habilitations à traiter',hab?'bad':'ok')}${kpi(ncOpen,'NC ouvertes',ncOpen?'bad':'ok')}${featOn('accident')?kpi(acc,'accident'+(acc>1?'s':'')+' à traiter',acc?'bad':'ok'):''}</div>
    ${hubSec('⛑️','Sur le terrain','',[
      q?row('Quart d\'heure sécurité','Déclencher un sujet du jour sur un chantier ou tous — sujet, questions, émargement de tous',ICO.hat,'#fdebe3','qhs',nQ||null):'',
      q?row('Contrôles chantier','Qui contrôle, à quelle fréquence, où ça traîne · NC ouvertes / levées — objectif : un contrôle par chantier actif toutes les 2 semaines',ICO.check,'#fff4d6','controles',late||null,'bad'):'',
      featOn('accident')?row('Déclarer un accident','Accident, presque-accident ou soin bénin : qui, où, quand, circonstances, photos — la RH est prévenue',ICO.alert,'#fdeae7','accident',acc||null,'bad'):''])}
    ${hubSec('🎖','Les gens','',[
      row('Habilitations de l\'équipe','Échéances, recyclages à programmer',ICO.badge,'#fff4d6','habsEq',hab||null,'bad')].concat(extHub('secu',me)))}`;}
function hubEntreprise(me){const row=hubRow;const t=accueilType(me);const dir=t==='direction'||t==='rh'||me.admin;const q=can(me,'qse.manage')||me.admin;
  const nInfo=docsAll().filter(d=>d.kind==='info').length;const nDocsTodo=q?(()=>{const all=DATA.personnes.map(p=>p._acc).filter(Boolean);return all.filter(a=>docsTodo(a).length).length;})():0;
  return m3dTop('entreprise',me)+`<h2 class="vt">SCR <span class="hint">· notre équipe, nos documents, nos actus</span></h2>
    ${hubSec('👥','Les gens','',[ /* 14/12 (Ethan, Word du 10/12 L37) : une rubrique = son droit (acces.js ONGLETS, « ong.equipe.* » ; sans réglage : tout le monde) */
      !can(me,'ong.equipe.annu')?'':row('Annuaire','Toute l\'entreprise par poste : fiche, téléphone, adresse, ancienneté',ICO.home,'#ececea','annu',DATA.personnes.filter(p=>p.active).length),
      !can(me,'ong.equipe.rgpd')?'':row('Données personnelles (RGPD)','Ce que Tracé garde sur chacun, pourquoi, qui le voit, combien de temps',ICO.home,'#e8f0fb','rgpd')])}
    ${hubSec('📄','Documents & communication','',[
      !can(me,'ong.equipe.docs')?'':q?row('Documents d\'entreprise','Règlement intérieur, notes de service, flash info, documents d\'accueil — qui a signé, qui est à relancer (échéance 7 jours)',ICO.doc,'#e8f0fb','docs',nDocsTodo||null,'bad'):row('Documents d\'entreprise','Règlement intérieur, notes de service, flash info — ce que tu dois lire et signer',ICO.doc,'#e8f0fb','docs'),
      !can(me,'ong.equipe.info')?'':row('Communication interne','Infos publiées à tout le monde : actualités, résultats, événements — à lire, sans signature',ICO.msg,'#e3f3f3','info',nInfo||null)])}
    ${extHub('entreprise',me).length?hubSec('🗂','Administratif','',extHub('entreprise',me)) /* 31/10 : Accueil RH passé dans Documents d'entreprise ; restent les documents administratifs (offres) et le pack */:''}
    ${hubSec('🛠','Outils','',[
      me.admin?`<button class="ac-row" data-act="tabgo" data-v="admin"><span class="ic" style="background:#15140f;color:#fff">⚙</span><span class="tx"><b>Administration</b><small>Comptes et accès · postes · qui peut quoi · 🧪 bac à sable</small></span><span class="chev">${CHEV}</span></button>`:''])}`;}
/* ── 10/10 (retour Ethan) : SUIVI DES CONTRÔLES CHANTIER — « la direction et le responsable d'exploitation ont un visuel de qui a fait des contrôles, à quelle fréquence ; on va mettre des objectifs là-dessus » ── */
const CTRL_OBJ_DAYS=14; /* objectif : un contrôle par chantier actif toutes les 2 semaines */
function ctrlRecap(){const P0=perim(pers(S.me));const nets=netsLocal().filter(n=>P0.site(n.id)); /* 23/12 : périmètre */const today=todayIso();const all=[];nets.forEach(net=>controlesOf(net).forEach(c=>all.push({c,net})));all.sort((a,b)=>String(b.c.at||'').localeCompare(String(a.c.at||'')));
  const since=k=>{const d=D(today);d.setDate(d.getDate()-k);return iso(d);};const d28=since(28),d84=since(84);
  const byWho={};all.forEach(x=>{const w=x.c.by||'?';const o=byWho[w]=byWho[w]||{who:w,n28:0,n84:0,n:0,nc:0,last:null};o.n++;if((x.c.at||'')>=d28)o.n28++;if((x.c.at||'')>=d84)o.n84++;o.nc+=controleNC(x.c);if(!o.last||x.c.at>o.last)o.last=x.c.at;});
  const planned=new Set(semaineDe(0).flatMap(d=>DATA.personnes.filter(p=>p.active).flatMap(p=>planDe(p.id,d))));const active=DATA.chantiers.filter(c=>!c.bureau&&(planned.has(c.id)||(netOf(c.id)&&controlesOf(netOf(c.id)).length)));
  const sites=active.map(c=>{const net=netOf(c.id);const L=net?controlesOf(net).slice().sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))):[];const last=L[0]||null;const days=last?Math.round((Date.parse(today)-Date.parse(String(last.at).slice(0,10)))/86400e3):null;return {c,last,days,ncOpen:L.length?controleNC(L[0]):0,n:L.length};}).sort((a,b)=>(b.days===null?1e9:b.days)-(a.days===null?1e9:a.days));
  return {all,who:Object.values(byWho).sort((a,b)=>b.n84-a.n84),sites,late:sites.filter(x=>x.days===null||x.days>CTRL_OBJ_DAYS)};}
function vControles(me){const R=ctrlRecap();const today=todayIso();
  const who=R.who.length?`<div class="card" style="padding:4px 10px"><table class="rc" style="font-size:12px"><tr><th>Encadrant</th><th>4 sem.</th><th>12 sem.</th><th>Total</th><th>NC relevées</th><th>Dernier</th></tr>${R.who.map(w=>`<tr><td><b>${esc(w.who)}</b></td><td>${w.n28}</td><td>${w.n84}</td><td>${w.n}</td><td style="color:${w.nc?'#a01212':'inherit'}">${w.nc}</td><td class="dim">${w.last?fDate(String(w.last).slice(0,10)):'—'}</td></tr>`).join('')}</table></div>`:'<div class="ac-empty">Aucun contrôle enregistré sur les chantiers de cet appareil.</div>';
  const sites=R.sites.length?`<div class="card" style="padding:4px 10px"><table class="rc" style="font-size:12px"><tr><th>Chantier</th><th>Dernier contrôle</th><th>Il y a</th><th>NC</th></tr>${R.sites.map(x=>`<tr><td><b>${esc(x.c.nom)}</b><div class="dim" style="font-size:11px">${esc(x.c.ville||'')}${x.c.chef?' · chef '+esc(pers(x.c.chef).prenom):''}</div></td><td>${x.last?fDate(String(x.last.at).slice(0,10))+' <span class="dim">· '+esc(x.last.by||'')+'</span>':'<span style="color:#a01212;font-weight:700">jamais</span>'}</td><td style="font-weight:700;color:${x.days===null||x.days>CTRL_OBJ_DAYS?'#a01212':x.days>CTRL_OBJ_DAYS-4?'#7a5a00':'#15673a'}">${x.days===null?'—':x.days+' j'}</td><td style="color:${x.ncOpen?'#a01212':'inherit'}">${x.ncOpen||'—'}</td></tr>`).join('')}</table></div>`:'<div class="ac-empty">Aucun chantier actif cette semaine.</div>';
  const list=R.all.slice(0,40).map(x=>{const nc=controleNC(x.c);const open=Object.values(x.c.items||{}).filter(i=>i.e==='NC'&&!i.fix).length;return `<button class="ac-row" data-act="ctopen" data-v="${esc(x.net.id)}|${esc(x.c.id)}"><span class="ic" style="background:${open?'#fdeae7':'#e6f5ec'}">${open?'✗':'✓'}</span><span class="tx"><b>${fDate(String(x.c.at).slice(0,10))} · ${esc(x.net.name||x.net.id)}</b><small>${esc(x.c.by||'')} · ${Object.keys(x.c.items||{}).length} points · <b>${nc}</b> NC${nc?(open?' · <b style="color:#9b2c22">'+open+' ouverte'+(open>1?'s':'')+'</b>':' · toutes levées ✓'):''}${x.c.risque?' · situation à risque notée':''}${x.c.presents?' · présents : '+esc(String(x.c.presents).slice(0,60)):''}</small></span><span class="chev">${CHEV}</span></button>`;}).join('');
  return `<div class="hint" style="margin:0 0 8px">Objectif : <b>un contrôle par chantier actif toutes les ${CTRL_OBJ_DAYS/7} semaines</b> (à ajuster avec la direction). Les contrôles se font depuis l'onglet QSE du chantier (encadrement). Chantiers actifs = du monde placé cette semaine (ou déjà contrôlés).</div>
    <div class="ac-h"><b>Par encadrant</b><span>12 dernières semaines</span></div>${who}
    <div class="ac-h"><b>Par chantier actif</b><span>${R.late.length?R.late.length+' en retard':'✓ tous dans l\'objectif'}</span></div>${sites}
    <div class="ac-h"><b>Derniers contrôles</b><span>${R.all.length}</span></div>${list||'<div class="ac-empty">Rien pour l\'instant.</div>'}`;}
/* ── 10/10 : QUART D'HEURE SÉCURITÉ (Exploitation) — déclencher, suivre ── */
function vQhs(me){return `<div class="hint" style="margin:0 0 8px">Un quart d'heure sécurité = un sujet à dérouler en entier, un quiz vrai / faux, « je m'engage » signé au doigt (+ retour de l'échange), puis retour et signature de l'animateur — pour tout le monde placé sur le(s) chantier(s) ce jour-là (chefs de chantier compris). Sujets : les 12 quarts d'heure SCR (annexe 5 du guide sécurité) : contexte, objectifs, chiffres clés, vrai / faux, notions clés, « je m'engage ».</div>
    <div class="eq-acts" style="margin:0 0 8px"><button class="btn primary" data-act="qhsnew">⛑️ Déclencher un quart d'heure sécurité</button></div>
    <div class="ac-h"><b>Déclenchés</b><span>40 derniers</span></div>${qhsRecapHTML(DATA.chantiers)}`;}
/* ── Sous-onglets selon les droits ── */
/* 31/10 (Ethan : « de meilleures icônes pour passer d'Accueil à Documents dans Compagnon ») : chaque rubrique = une tuile à icône (même langage que les lignes de Pilotage) — l'icône est dessinée en CSS (data-ic), le texte du bouton reste son nom */
const SUB_ICO={moi:['🏠','#e8f0fb'],docs:['📄','#e8f0fb'],planning:['📅','#fdebe3'],chantiers:['📍','#e6f5ec'],prod:['📈','#efeafb'],frais:['🧾','#ececea'],heures:['⏱','#e6f5ec'],habs:['🎖','#fff4d6'],avatar:['🙂','#efeafb'],dem:['📦','#fff3d6'],mag:['📦','#fff3d6'],vlaisse:['🚐','#e3f3f3'],vx:['🚐','#e3f3f3'],outils:['🧰','#fdebd3'],conges:['🏖','#e6f5ec']}; /* 04/12 : + Mes congés (module RH) */ /* 11/11 nuit : + Outils de tuyauterie */
function subsFor(me){
  if(S.tab!=='moi')return [];
  const equipes=can(me,'planning.edit')||can(me,'pointage.validate')||can(me,'qse.manage'); /* 12/10 (Ethan) : Moi = mes affaires ; ce qui concerne l'équipe vit dans Équipes — pas de doublon */
  return [['moi','Accueil'],['docs','Documents'],featOn('planning')&&['planning','Planning'],mesSites(me).length&&!equipes&&['chantiers','Chantiers'],featOn('production')&&OPERATEURS.includes(me.poste)&&prodIds(me)&&['prod','Productions'],featOn('frais')&&['frais','Notes de frais'],can(me,'pointage.self')&&['heures','Heures'] /* 14/12 : + le droit de l'onglet (un administrateur qui ne pointe pas n'a pas d'Heures : « Pointer sa journée » reste la règle) */, /* 12/10 (Ethan) : un encadrant au forfait ne pointe pas → pas de « Pointages » dans Moi ; la validation de l'équipe vit dans Équipes → Pointages à valider */['habs','Passeport'],...extSubs(me).map(x=>[x[0],x[1]]),KIT&&avPoste(me)&&['avatar','Avatar']].filter(Boolean).filter(x=>!ONG_CP.has(x[0])||can(me,'ong.compagnon.'+x[0])); /* 14/12 (Ethan, Word du 10/12 L37) : un onglet = son droit (acces.js ONGLETS ; sans réglage : comme avant) */
}
const ONG_CP=new Set(['moi','docs','planning','chantiers','prod','frais','heures','habs']);
function badge(me,k){
  const val=can(me,'pointage.validate'),qse=can(me,'qse.manage');
  const nV=()=>ptsAValider(me).length; /* 31/10 (lot PI) */
  const nP=()=>habsDe(me).filter(x=>x.etat==='expiree'||x.etat==='echeance').length;
  const nE=()=>alertesHab(equipeDe(me),0).length;
  let n=0,r=false;
  if(k==='docs'){n=me._acc?docsTodo(me._acc).length:0;r=true;}
  else if((k==='heures'||k==='valid')&&val)n=nV();
  else if(k==='meshabs'||k==='habs')n=nP(); /* 12/10 : Moi → Habilitations = les miennes */
  else if(k==='ech'){n=nE();r=true}
  else{const x=extSubs(me).find(y=>y[0]===k);if(x){n=+x[2]||0;r=!!x[3];}}
  return n?` <span class="eq-badge${r?' eq-rouge':''}">${n}</span>`:'';
}
function fix(me){const s=subsFor(me).map(x=>x[0]);if(s.length&&!s.includes(S.sub))S.sub=s[0];const we=[0,6].includes(D(todayIso()).getDay())?1:0;if(S.plWeek===undefined)S.plWeek=we;if(S.objWeek===undefined)S.objWeek=we;if(S.planSem===undefined)S.planSem=we;} /* 11/10 : le week-end, « cette semaine » n'a plus de jours devant elle → planning, objectifs et Ta semaine s'ouvrent sur la semaine qui arrive (c'est aussi pour ça que la météo — prévisions à 7 jours — n'y apparaissait pas le dimanche) */
/* 10/11 soir (Ethan : « un module Ressources humaines, dans mes modules ») : l'onglet RH = tracerh.js, qui a ses rubriques (tableau de bord, navettes, absences…) ; une sous-vue x:rh:<k> est sa rubrique */
function vRh(me){const m=EXTS().find(x=>x.id==='rh');if(!m)return `<div class="card"><div class="eq-s">Module Ressources humaines indisponible.</div></div>`;const x=String(S.xsub||'');const k=x.startsWith('x:rh:')?x.slice(5):(RH_SECT[x]||'home');
  try{return m.xview(k,me,extCtx(me))||'';}catch(e){console.warn(e);return `<div class="card"><div class="eq-s">Erreur d'affichage : ${esc(e.message)}</div></div>`;}}
function vue(me){
  if(S.tab==='entreprise')return vEntreprise(me);
  if(S.tab==='accueil')return vAccueil(me);
  if(S.tab==='expl')return vExpl(me);
  if(S.tab==='commerce')return vCommerce(me);
  if(S.tab==='affaire')return vAffaire(me); /* 31/10 : module Affaire */
  if(S.tab==='parc')return vParc(me);
  if(S.tab==='rh')return vRh(me); /* 10/11 soir : module Ressources humaines */
  switch(S.sub){
    case 'moi':return vMoi(me);
    case 'planning':return vPlanning(me);
    case 'orga':return can(me,'planning.edit')?piPlan(me,piX()):vPlanning(me); /* 01/11 soir : planning unique */
    case 'prod':return vProd(me);
    case 'chantiers':return vChantiers(me);
    case 'heures':return vHeures(me);
    case 'habs':return vHabs(me,true,false); /* 12/10 (Ethan) : dans Moi, seulement les miennes — celles de l'équipe sont dans Équipes → Habilitations de l'équipe (pas de doublon) */
    case 'avatar':return vAvatar(me);
    case 'docs':return rgpdCarte(me,true)+(me._acc?docsListHTML(me._acc):''); /* 26/11 (RGPD) */
    case 'frais':{cmdState().tab='db';return `<h2 class="vt">Mes notes de frais</h2>`+dbListHTML(cmdCtx(me),true);} /* 12/10 soir : les notes de frais se traitent dans Moi */
  }
  for(const m of EXT){if(!m.view)continue;try{const h=m.view(S.sub,me,extCtx(me));if(h!=null)return h;}catch(e){console.warn(e);return `<div class="card"><div class="eq-s">Erreur d'affichage (${esc(m.id)}) : ${esc(e.message)}</div></div>`;}}
  return '';
}
/* ═══ 04/12/2026 (Ethan : « Pilotage, c'est plein de sous-parties en boutons au centre ; Flotte, des boutons sur le côté et l'affichage au centre ; ailleurs encore
   différent… je veux une harmonie dans la construction des modules ») — CADRE COMMUN DES MODULES, celui de Flotte et Affaire (maquettes validées le 10/11) :
   sur grand écran, le menu des sous-parties à gauche (rubriques titrées) et l'écran au centre ; au téléphone, ce menu devient une rangée de grosses pastilles
   en haut. ESSAI avec l'habillage premium (« ✨ Habillage premium (essai) ») : sans lui, rien ne change. Les boutons du menu SONT ceux du module (mêmes
   data-act / data-v, mêmes badges), simplement rangés à gauche : aucune fonction retirée. Flotte et Affaire ont déjà ce cadre (af-nav) : on n'y touche pas. ═══ */
const MC_GRP=[['Ma journée',['moi','heures','planning','chantiers','prod']],['Mes demandes',['conges','dem','mag','vlaisse','vx','frais']],['Mes papiers',['docs','habs']]];
const MC_RH=[['Heures & paie',['home','ctl','nav','gd','cpt']],['Absences & compétences',['abs','hab','form']],['Dossiers',['pv','mut','acc']]];
const MC_LAST={}; /* le dernier menu lu d'un module : il reste affiché sur un écran du module qui n'a pas sa barre (ex. une affaire ouverte dans Commerce) */
/* « 📋 Demandes <span class="eq-badge">3</span> » → icône, libellé, badge */
function mcIc(lab){let s=String(lab||'').trim();let n='';const b=/\s*(<span class="eq-badge[^"]*">[^<]*<\/span>)\s*$/.exec(s);if(b){n=b[1];s=s.slice(0,b.index).trim();}
  let m=/^(<svg[\s\S]*?<\/svg>)\s*([\s\S]*)$/.exec(s);if(m)return {ic:m[1],t:m[2],n};m=/^((?:\p{Extended_Pictographic}|\p{Emoji_Presentation})[️‍\p{Extended_Pictographic}]*)\s+([\s\S]*)$/u.exec(s);if(m)return {ic:m[1],t:m[2],n};
  m=/^([^\p{L}\p{N}\s<&'"(])\s+([\s\S]*)$/u.exec(s);return m?{ic:m[1],t:m[2],n}:{ic:'',t:s,n};} /* « ✓ Terminés · perdus » : un symbole seul en tête = l'icône */
/* le badge d'une rubrique dans le menu : le nombre seul (« 43 à placer S50 » → 43, le texte entier au survol) */
const mcBadge=(txt,rouge)=>{const t=String(txt||'').trim();if(!t)return '';const k=/^\d[\d\s]*/.exec(t);const court=k&&k[0].trim()!==t?k[0].trim():t;return `<span class="eq-badge${rouge?' eq-rouge':''}"${court!==t?` title="${esc(t)}"`:''}>${esc(court)}</span>`;};
/* le bandeau : son sous-titre passe sous le titre, sans le « · » du début (il suivait le titre sur la même ligne). Le « · » reste dans la page, à
   l'identique (même texte qu'avant pour la recherche, les lecteurs d'écran et les tests) : il est seulement caché dans le bandeau (premium.js, .mc-sep) */
const mcBandeau=h=>String(h).replace(/(<h2 class="vt[^"]*"[^>]*>(?:(?!<\/h2>)[\s\S])*?<span class="hint">)(\s*·\s*)/,'$1<span class="mc-sep">$2</span>');
const mcIt=o=>`<button type="button" class="mc-it" data-act="${esc(o.act)}" data-v="${esc(o.v)}"${o.cur?' aria-current="page"':''}>${o.ic?`<span class="mc-ic" aria-hidden="true">${o.ic}</span>`:''}<span class="mc-t">${o.t}</span>${o.n||''}</button>`;
const mcNav=secs=>`<nav class="mc-nav" aria-label="Rubriques du module">${secs.filter(s=>s.items.length).map(s=>(s.t?`<div class="mc-nav__titre">${esc(s.t)}</div>`:'')+s.items.map(mcIt).join('')).join('')}</nav>`;
const mcGroupe=(items,G,reste)=>{const pris=new Set();const secs=G.map(([t,ks])=>({t,items:ks.flatMap(k=>items.filter(it=>it.k===k&&!pris.has(it)).map(it=>{pris.add(it);return it;}))}));secs.push({t:reste,items:items.filter(it=>!pris.has(it))});return secs;};
const mcBoutons=(inner,re)=>[...String(inner).matchAll(re)];
/* 04/12 (navigation plus rapide) : quand une rubrique de Pilotage / Équipe est ouverte, le menu (les lignes du hub et leurs pastilles) est repris du dernier calcul
   si on ne fait QUE naviguer (menu, Accueil, rubrique) — au lieu de recalculer tout le hub à chaque toucher. Toute autre action (valider, corriger, enregistrer…)
   ou une donnée reçue recalcule le menu, pastilles comprises. */
let MC_NAV=false;const MC_NAV_ACTS=new Set(['xsub','xgo','sub','go','tab','close']);let MC_HUB={k:null,secs:null};
/* COMPATIBILITÉ : l'ancienne navigation d'un module n'est pas retirée de la page, elle est CACHÉE (et placée après le menu) — les automatismes et tests qui la
   pilotent marchent toujours, les tutoriels ne prennent que ce qui se voit (tuto.js, target), rien n'est supprimé */
const mcCache=h=>String(h).replace(/^<div class="/,'<div aria-hidden="true" class="mc-cache ');
const mcAncien=h=>h?`<div class="mc-ancien" hidden aria-hidden="true">${h}</div>`:'';
const mcSansCourant=L=>L.map(i=>Object.assign({},i,{cur:false}));
function mcModele(me,body){
  if(!premiumOn())return null;
  try{
    /* Compagnon : ses sous-onglets */
    if(S.tab==='moi'){const subs=subsFor(me);if(subs.length<2)return null;
      const items=subs.map(([k,t])=>{const x=SUB_ICO[k]?{ic:SUB_ICO[k][0],t:esc(t)}:(y=>({ic:y.ic,t:esc(y.t)}))(mcIc(t));return {k,t:x.t,ic:x.ic,act:'sub',v:k,cur:S.sub===k,n:badge(me,k)};});
      return {secs:mcGroupe(items,MC_GRP,'Outils & perso'),html:body};}
    /* Pilotage (et sa Sécurité), Équipe : les rubriques de leur page d'accueil → le menu ; l'accueil garde le bandeau, les chiffres clés et « En un coup d'œil » */
    if(S.tab==='expl'||S.tab==='entreprise'){const x=S.xsub||'';const hk=[S.tab,S.hubSeg||'',me.id].join('|');
      if(x&&MC_NAV&&MC_HUB.k===hk&&MC_HUB.secs){const secs=MC_HUB.secs.map(s=>({t:s.t,items:s.items.map(it=>Object.assign({},it,{cur:it.v===x}))}));secs.unshift({t:'',items:[{t:'Accueil',ic:'🏠',act:'xsub',v:'',cur:false}]});return {secs,html:body};}
      let hub=body;
      if(x){S.xsub=null;try{hub=S.tab==='expl'?vExpl(me):vEntreprise(me);}catch(e){hub='';}finally{S.xsub=x;}}
      const tpl=document.createElement('template');tpl.innerHTML=hub;const F=tpl.content;
      const secs=[...F.querySelectorAll('.eq-hubsec')].map(s=>({t:mcIc((s.querySelector('.ac-h b')||{}).textContent||'').t,items:[...s.querySelectorAll('.ac-row')].map(r=>{const n=r.querySelector('.ac-n');
        const y=mcIc((r.querySelector('.tx b')||{}).textContent||'');return {t:esc(y.t),ic:(r.querySelector('.ic')||{}).innerHTML||y.ic,act:r.dataset.act||'xgo',v:r.dataset.v||'',cur:!!x&&r.dataset.v===x,n:n?mcBadge(n.textContent,/\bbad\b/.test(n.className)):''};})}));
      if(!secs.some(s=>s.items.length)){MC_HUB={k:null,secs:null};return null;}
      MC_HUB={k:hk,secs:secs.map(s=>({t:s.t,items:s.items.map(it=>Object.assign({},it,{cur:false}))}))};
      secs.unshift({t:'',items:[{t:'Accueil',ic:'🏠',act:'xsub',v:'',cur:!x}]});
      if(x)return {secs,html:body};
      const vus=[...F.querySelectorAll('.eq-hubsec .ac-row')].filter(r=>r.querySelector('.ac-n'));const oeil=vus.map(r=>`<button type="button" class="mc-oeil-it" data-act="${esc(r.dataset.act||'xgo')}" data-v="${esc(r.dataset.v||'')}">${r.innerHTML}</button>`).join('');
      let ancien='';F.querySelectorAll('.eq-hubsec').forEach(s=>{ancien+=s.outerHTML;s.remove();});
      const d=document.createElement('div');d.appendChild(F);
      return {secs,html:d.innerHTML+`<section class="mc-oeil"><div class="ac-h"><b>En un coup d'œil</b><span>${vus.length?'les rubriques où il y a quelque chose':'rien en attente'}</span></div>${vus.length?`<div class="mc-oeil-grille">${oeil}</div>`:`<div class="card"><div class="eq-s">Rien n'attend de ta part. Toutes les rubriques sont dans le menu.</div></div>`}</section>`+mcAncien(ancien)};}
    /* RH : ses onglets */
    if(S.tab==='rh'){const m=/<div class="eq-tabs rh-tabs"[^>]*>([\s\S]*?)<\/div>/.exec(body);
      const items=m?mcBoutons(m[1],/<button class="btn sm( primary)?" data-act="x" data-v="([^"]+)">([\s\S]*?)<\/button>/g).map(b=>{const y=mcIc(b[3]);return {k:b[2].split('|').pop(),t:y.t,ic:y.ic,n:y.n,act:'x',v:b[2],cur:!!b[1]};}):[];
      if(items.length){MC_LAST.rh=items;return {secs:mcGroupe(items,MC_RH,'Autres'),html:body.replace(m[0],mcCache(m[0]))};}
      return MC_LAST.rh?{secs:mcGroupe(mcSansCourant(MC_LAST.rh),MC_RH,'Autres'),html:body}:null;}
    /* Commerce : ses segments (Reporting, Devis & chiffrage, Dossiers…) */
    if(S.tab==='commerce'){const m=/<div class="eq-filtres af-segs">([\s\S]*?)<\/div>/.exec(body);
      const items=m&&/data-v="seg\|/.test(m[1])?mcBoutons(m[1],/<button class="chip( active)?" data-act="af" data-v="(seg\|[^"]+)">([\s\S]*?)<\/button>/g).map(b=>{const y=mcIc(b[3]);return {t:y.t,ic:y.ic,n:y.n,act:'af',v:b[2],cur:!!b[1]};}):[];
      if(items.length){MC_LAST.com=items;return {secs:[{t:'Commerce',items}],html:body.replace(m[0],mcCache(m[0]))};}
      return MC_LAST.com?{secs:[{t:'Commerce',items:mcSansCourant(MC_LAST.com)}],html:body}:null;}
    /* Magasin : Magasin / Matériel, puis les rubriques du magasin (Demandes, Fiches type, Stock…) */
    if(S.tab==='parc'&&S.parcLock==='magasin'){const divs=[...body.matchAll(/<div class="eq-filtres">([\s\S]*?)<\/div>/g)];const d1=divs.find(d=>/data-act="parcseg"/.test(d[1])),d2=divs.find(d=>/data-v="(?:mag\|mseg|dem\|mtab)\|/.test(d[1]));
      const re=/<button class="chip( active)?" data-act="(parcseg|x)" data-v="([^"]+)">([\s\S]*?)<\/button>/g;const it=b=>{const y=mcIc(b[4]);return {t:y.t,ic:y.ic,n:y.n,act:b[2],v:b[3],cur:!!b[1]};};
      const i1=d1?mcBoutons(d1[1],re).map(it):[],i2=d2?mcBoutons(d2[1],re).map(it):[];if(!i1.length&&!i2.length)return null;
      let h=body;if(d1)h=h.replace(d1[0],mcCache(d1[0]));if(d2)h=h.replace(d2[0],mcCache(d2[0]));
      return {secs:i2.length?[{t:'Magasin',items:i2},{t:'Atelier',items:i1.filter(i=>i.v!=='magasin')}].filter(s=>s.items.length):[{t:'Magasin',items:i1}],html:h};}
  }catch(e){console.warn('cadre des modules',e);}
  return null;}
/* ── Rendu dans l'accueil (#homeBody) : sous-onglets, vue, panneau de fiche ── */
/* 23/12 (Ethan : « corriger ce genre de bug pour toutes les fonctionnalités ») : redessiner pendant qu'on passe d'un champ à l'autre ne fait plus perdre la main — le champ
   où la personne est arrivée reste actif (avec ce qu'elle y tape). Un formulaire envoyé (clic, Entrée) se vide comme avant. */
function render(){const ev=typeof window!=='undefined'?window.event:null;const sk0=LAST_SK;avecGarde(ROOT,render0,{focus:true,val:!(ev&&/^(key|submit|click|pointer|mouse)/.test(ev.type||'')),si:()=>LAST_SK===sk0});}
function render0(){
  if(!ROOT)return;AVM={};AVA=[];
  DATA=buildData();if(!S.per.m)S.per.m=DATA.today.slice(0,7);const acc=A.current();S.me=personKey(acc);const me=DATA.personnes.find(p=>p.id===S.me);
  if(!me){ROOT.innerHTML=`<div class="eq-app" id="eq-app"><div class="card"><h3>Compagnon</h3><div class="eq-s">Connecte-toi avec ton compte pour voir ton espace.</div></div></div>`;return;}
  fix(me);meteoEnsure();
  if(!viewing()){for(const m of EXT){if(!m.gate)continue;let g=null;try{g=m.gate(me,extCtx(me));}catch(e){console.warn(e);}if(g){ROOT.innerHTML=`<div class="eq-app" id="eq-app"><div class="eq-scroll">${g}</div></div>`;return;}}} /* 14/10 nuit : écran bloquant d'un module (documents d'accueil à la 1re connexion) */
  const subs=subsFor(me),panneau=!!S.fiche;
  const sy=ROOT.scrollTop;const snap=scrollSnap();const sk=screenKey(); /* 14/10 nuit (sync) : même écran → on garde la position (#homeBody, page, fiche ouverte, listes internes) ; écran changé → en haut */
  const ecranNeuf=sk!==LAST_SK;if(ecranNeuf)scrollTop0(); /* 04/12 (navigation plus rapide) : un NOUVEL écran est remis en haut AVANT d'écrire son contenu (la page est encore « propre » : pas de mise en page forcée) ; même écran : position remise après, comme avant */
  const subsH=subs.length?`<div class="eq-subs icoNav">${subs.map(([k,t])=>{const ic=SUB_ICO[k]||['•','#ececea'];return `<button class="chip${S.sub===k?' active':''}" data-act="sub" data-v="${k}" data-ic="${ic[0]}" style="--icbg:${ic[1]}">${t}${badge(me,k)}</button>`;}).join('')}</div>`:'';
  const body=vue(me);const mc=mcModele(me,body); /* 04/12 : cadre commun des modules (essai premium) — sans habillage premium, mc = null et le rendu est celui d'avant */
  if(mc)mc.html=mcBandeau(mc.html);
  ROOT.innerHTML=`<div class="eq-app${mc?' eq-cadre':''}" id="eq-app">
    ${mc?'':subsH}
    ${LOADED?'':'<div class="hint" style="padding:4px 0">Chargement des fiches…</div>'}
    ${mc?`<div class="mc">${mcNav(mc.secs)}<div class="eq-scroll mc-main">${mc.html}</div></div>${mcAncien(subsH)}`:`<div class="eq-scroll">${body}</div>`}
    ${panneau?`<button class="eq-sheet-bg" data-act="close" aria-label="Fermer"></button><div class="eq-sheet"><div class="eq-poignee"></div>
      <div class="eq-sheet-top"><h3 style="margin:0">Fiche</h3><button class="btn" data-act="close">✕ Fermer</button></div>${blocsFiche(pers(S.fiche),me).join('')}</div>`:''}</div>${ptHors(me)}`;
  if(S.tab==='affaire'&&premiumOn()){try{const m=ROOT.querySelector('#af-main');const al=m?[...m.children].filter(e=>e.classList.contains('tr-alerte')):[];const t=m&&m.querySelector('.af-page>.af-titre');if(al.length&&t)t.after(...al);}catch(e){}} /* 04/12 (essai premium) : Affaire — l'alerte « Aucune grille de taux horaires » passe sous le bandeau, comme ailleurs */
  try{if(A.onView)A.onView(espaceViewKey());}catch(e){} /* 31/10 : tutoriels — écran affiché (module ou option) ; 31/10 matin : AVANT de remettre la position — le « ? » ajouté au titre après coup décalait la page (ancrage du défilement) quand une donnée arrivait */
  try{ROOT.querySelectorAll('.eq-corrform[data-pfx]').forEach(corrResMaj);}catch(e){} /* 04/12 : résultat de la correction / de la saisie */
  if(!ecranNeuf){ROOT.scrollTop=sy;scrollBack(snap);}LAST_SK=sk;LAST_FICHE=S.fiche||null;if(S.plQ&&$id('pl-tray'))plFilterTray(S.plQ);if(S.plQ&&$id('pi-q'))piFilter(S.plQ);if(S.plQ&&$id('pg-q'))pgFilter(S.plQ); /* 24/11 : + la grille */ /* la recherche du planning survit au re-rendu */
  try{bandeauxVue(ROOT);}catch(e){console.warn(e);} /* 07/12 : la puce active (le jour affiché) visible dans son bandeau */
  try{cadFigeSoon(cadX());}catch(e){console.warn(e);} /* 16/11 (lot CA) : semaines de cadence terminées figées par l'appareil d'un responsable (au plus toutes les 10 min, hors « voir comme ») */
}
/* 07/12 (Ethan, capture : « un bug dans le défilement des dates » — Pointages à valider, Par jour : les jours partent à droite, sans barre ni ▶ visibles sur ordinateur,
   la molette ne les fait pas défiler, et le jour affiché pouvait être hors de vue). Pour TOUS les bandeaux de puces (eq-filtres) : la puce active est ramenée dans la vue,
   la molette (ou le pavé) les fait défiler de gauche à droite, une barre fine apparaît sur ordinateur ; le bandeau des jours garde ◀ ▶ à ses deux bouts. */
function bandeauxVue(root){(root||document).querySelectorAll('.eq-filtres').forEach(s=>{if(s.scrollWidth<=s.clientWidth+2)return;const a=s.querySelector('.chip.active');if(!a)return;const sr=s.getBoundingClientRect(),ar=a.getBoundingClientRect();const l=ar.left-sr.left+s.scrollLeft,r=l+ar.width;if(l<s.scrollLeft||r>s.scrollLeft+s.clientWidth)s.scrollLeft=Math.max(0,l-(s.clientWidth-ar.width)/2);});}
if(typeof document!=='undefined'&&!document.__eqMolette){document.__eqMolette=true;
  document.addEventListener('wheel',e=>{const s=e.target&&e.target.closest?e.target.closest('.eq-filtres'):null;if(!s||e.ctrlKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;const max=s.scrollWidth-s.clientWidth;if(max<=2)return;const nx=Math.max(0,Math.min(max,s.scrollLeft+e.deltaY));if(Math.abs(nx-s.scrollLeft)<1)return;e.preventDefault();s.scrollLeft=nx;},{passive:false});
  try{const st=document.createElement('style');st.id='css-bandeaux-0712';st.textContent='.eq-jours{display:flex;align-items:center;gap:6px;margin:0 0 4px}.eq-jours>.eq-jnav{flex:0 0 auto}.eq-jours>.eq-jlist{flex:1 1 auto;min-width:0;margin:0}@media (hover:hover) and (pointer:fine){html body .eq-filtres,html.premium body .eq-filtres{scrollbar-width:thin;scrollbar-color:rgba(28,61,107,.35) transparent}.eq-filtres::-webkit-scrollbar{height:6px}.eq-filtres::-webkit-scrollbar-thumb{background:rgba(28,61,107,.35);border-radius:3px}}';document.head.appendChild(st);}catch(e){}}
/* 31/10 (tutoriels par option) : clé de l'écran affiché — « module » (hub) ou « module:option » (rubrique de Compagnon, sous-vue d'un hub, segment) */
export function espaceViewKey(){const T=({moi:'compagnon',expl:S.hubSeg==='secu'?'pilotage':'pilotage',affaire:'affaire',commerce:'commerce',parc:S.parcLock==='magasin'?'magasin':'flotte',entreprise:'equipe',accueil:'accueil',rh:'rh'})[S.tab]||null;if(!T)return null;
  if(S.xsub){const x=String(S.xsub);if(S.tab==='rh'){const k=x.startsWith('x:rh:')?x.slice(5):(RH_SECT[x]||'');if(k==='home')return 'rh';if(/^[a-z]+$/.test(k))return 'rh:'+k; /* 24/11 nuit : chaque onglet du module a son tutoriel (tutos_rh.js) — avant : gd, cpt, paie seulement */} /* 19/11 nuit : leurs tutoriels les suivent dans le module RH */const r=T+':'+(x.startsWith('x:')?x.split(':').slice(0,2).join(':'):x.startsWith('dash:')?'dash':x.split(':')[0]);return r==='pilotage:plan'&&S.plVue==='grille'?'pilotage:grille':r;} /* 24/11 nuit : la vue « 📅 Grille » du planning a son tutoriel */
  if(S.tab==='commerce'){try{const as=affState();if(as&&as.view==='fiche'&&as.cur)return 'commerce:aff';}catch(e){}} /* 31/10 (lot cm) : une affaire ouverte depuis la liste = son tutoriel */
  if(S.tab==='expl'&&S.hubSeg==='secu')return 'pilotage:secu';
  if(S.tab==='affaire'&&T==='affaire'){try{const AFm=typeof window!=='undefined'?window.AF:null;if(AFm&&AFm.route&&typeof document!=='undefined'&&document.getElementById('af-main')){const pg=String((AFm.route()||{}).page||'');if(pg==='fiche'||pg==='reglages')return 'affaire:'+pg;}}catch(e){}} /* 24/11 nuit : la fiche d'une affaire et les Réglages du module Affaire ont leur tutoriel */
  if(S.tab==='parc'&&T==='flotte'){try{const FLm=typeof window!=='undefined'?window.FL:null;if(FLm&&FLm.route&&typeof document!=='undefined'&&document.getElementById('fl-main')){const pg=String(FLm.route().page||'accueil');if(['vehicules','fiche','qui','calendrier','mouvements','journal'].includes(pg))return 'flotte:'+pg;}}catch(e){}} /* 24/11 nuit : le module Flotte (11/11) — une page du module = son tutoriel (tutos_commerce.js) ; l'accueil, le parking et les réglages = la vue d'ensemble */
  if(S.tab==='moi'&&S.sub&&S.sub!=='moi')return T+':'+S.sub;
  if(S.tab==='parc'&&S.parcLock==='magasin'&&S.parcSeg==='materiel')return 'magasin:materiel';
  return T;}
/* 14/10 nuit (sync) — Ethan : « la page qui se rafraîchit et qui te remet en haut ». Un re-rendu provoqué par une donnée reçue, une action ou le contrôle périodique
   garde la position de défilement ; seul un changement d'écran (onglet, sous-onglet, sous-vue, segment, fiche) remet en haut. On mémorise l'élément qui défile vraiment
   (#homeBody aujourd'hui ; la page entière si l'affichage téléphone change) et les listes internes repérées par un id. */
let LAST_SK=null;
let LAST_FICHE=null;const screenKey=()=>[S.tab,S.sub,S.xsub||'',S.hubSeg||''].join('|'); /* la fiche (panneau du bas) n'en fait pas partie : l'ouvrir ne bouge pas la page derrière */
function scrollSnap(){const o={root:ROOT?ROOT.scrollTop:0,win:(document.scrollingElement||document.documentElement).scrollTop,par:ROOT&&ROOT.parentElement?ROOT.parentElement.scrollTop:0,ids:{}};
  try{const sh=document.querySelector('#eq-app .eq-sheet');if(sh)o.sheet=sh.scrollTop;ROOT.querySelectorAll('#eq-app [id]').forEach(el=>{if(el.scrollTop>0)o.ids[el.id]=el.scrollTop;});}catch(e){}return o;}
function scrollBack(o){if(!o)return;try{if(ROOT&&o.root)ROOT.scrollTop=o.root;if(ROOT&&ROOT.parentElement&&o.par)ROOT.parentElement.scrollTop=o.par;const se=document.scrollingElement||document.documentElement;if(o.win&&Math.abs(se.scrollTop-o.win)>1)se.scrollTop=o.win;
  if(o.sheet&&S.fiche&&S.fiche===LAST_FICHE){const sh=document.querySelector('#eq-app .eq-sheet');if(sh)sh.scrollTop=o.sheet;}Object.entries(o.ids).forEach(([id,y])=>{const el=document.getElementById(id);if(el)el.scrollTop=y;});}catch(e){}}
function scrollTop0(){try{if(ROOT)ROOT.scrollTop=0;if(ROOT&&ROOT.parentElement)ROOT.parentElement.scrollTop=0;window.scrollTo(0,0);}catch(e){}}
// point d'entrée : app.js appelle espaceRender(#homeBody, 'moi' | 'entreprise') ; relance le chargement serveur si pas encore fait
export function espaceRender(el,tab){ROOT=el;const tab0=S.tab,seg0=S.hubSeg,lock0=S.parcLock;const seg=tab==='secu'?'secu':tab==='expl'?'eq':null;if(seg)S.hubSeg=seg;S.parcLock=tab==='magasin'?'magasin':null; /* 31/10 : onglet Magasin = la vue Parc verrouillée sur son segment */if(tab==='magasin')tab='parc';S.tab=tab==='secu'?'expl':['entreprise','accueil','expl','commerce','affaire','parc','rh'].includes(tab)?tab:'moi';if(S.parcLock!==lock0)S.xsub=null;const home=subHome(S.xsub);if(S.xsub&&!(home===S.tab||(home==='secu'&&S.tab==='expl'&&S.hubSeg==='secu')))S.xsub=null; /* une sous-vue ne survit que dans son onglet ; un re-rendu (modale fermée, données reçues) ne renvoie pas au hub */if(S.tab!==tab0||S.hubSeg!==seg0)S.fiche=null; /* 13/10 : une fiche ouverte reste ouverte quand des données arrivent (registre enregistré, ex. compteurs d'heures) — elle se ferme en changeant d'onglet */S.corr=null;S.edit=false;render();if(!LOADED&&!loading){loading=true;espaceLoad().catch(e=>console.warn(e)).finally(()=>{loading=false;});}}
let loading=false;
export function espaceOpenFiche(key){S.fiche=key;render();}
/* 08/12 (lot C) : la vue grille du planning n'est plus proposée à l'écran (Ethan : « garde que le par chantier ») ; les tests l'ouvrent encore par ici */
export function espacePlVue(v){S.plGrilleOk=v==='grille';S.plVue=v==='grille'?'grille':'chantiers';render();}
/* 07/12 nuit (lot C, Ethan, Word v2 L4) : Administration → 🏛 Organisation — le tableau du module RH (tracerh.js : orga), avec ce que seul l'espace connaît :
   le chantier où la personne est placée (chef, conducteur de ce chantier : son N+1 d'après le métier) et l'écriture du secteur de rattachement. */
export function espaceOrgaRender(el){if(!el)return;try{if(!DATA)DATA=buildData();const acc=A.current?A.current():null;const key=acc?personKey(acc):'';
    const me=DATA.personnes.find(p=>p.id===key)||(acc?{id:key,admin:!!acc.admin,poste:acc.poste,prenom:acc.prenom||acc.name||'',nom:acc.nom||'',active:true}:null);
    const m=EXTS().find(x=>x.id==='rh');if(!m||!m.orga){el.innerHTML='<div class="card muted">Organisation indisponible (module RH absent).</div>';return;}
    const ouEst=p=>{if(!p||!DATA)return null;let c=siteJour(p);if(!c){for(const d of semaineDe(0)){const id=planDe(p.id,d)[0];if(id){c=site(id);break;}}}return c&&c.id?c:null;};
    const persDe=id=>id?DATA.personnes.find(q=>q.id===id&&q.active!==false)||null:null;
    const c=Object.assign(extCtx(me),{render:()=>espaceOrgaRender(el),
      chefDe:p=>{const s=ouEst(p);return s&&s.chef&&s.chef!==p.id?persDe(s.chef):null;},
      conducDe:p=>{const s=ouEst(p);return s&&s.conducteur&&s.conducteur!==p.id?persDe(s.conducteur):null;},
      chantierDe:p=>{const s=ouEst(p);return s?s.nom||'':'';},
      setSecteur:(id,v)=>{savePeoplePart(id,'secteur',v||null);DATA=null;}});
    m.orga(el,me,c);}catch(e){console.warn('organisation',e);el.innerHTML=`<div class="card muted">Organisation : affichage impossible (${esc(String(e&&e.message||e))}).</div>`;}}
export function espaceSub(k){if(k==='orga'){S.tab='expl';S.xsub='orga';if(A.homeTab){A.homeTab('expl');return;}render();return;}S.tab='moi';S.sub=k;render();}
/* ── Actions (clics délégués) : tout ce qui modifie est enregistré ── */
const GO={mesheures:['moi','heures'],valid:['moi','heures'],meshabs:['moi','habs'],ech:['moi','habs'],annu:['entreprise','moi'],planning:['moi','planning'],prod:['moi','prod'],chantiers:['moi','chantiers'],avatar:['moi','avatar']};
function validerPt(x){x.status='valide';const v={by:S.me,at:DATA.today+'T'+DATA.now};if(A.via&&A.via())v.via=A.via();x.val.push(v);savePointage(x);}
function msg(t){A.toast(t);}
const affCtx=me=>({ong:k=>can(me,k) /* 14/12 (L37) : droits des onglets */,cadCard:base=>{try{return cadAdminHTML(cadX(),base);}catch(e){console.warn(e);return '';}}, /* 16/11 (lot CA) : carte « Cadences de production » de la page Base de prix */canEdit:can(me,'affaires.edit')&&!viewing(),canPrix:(can(me,'prix.edit')||!!me.admin)&&!viewing(),render,sites:(A.sites&&A.sites())||[],traceAgg:A.traceAgg,tracePhases:A.tracePhases,traceQty:A.traceQty,traceViewer:A.traceViewer,traceStale:A.traceStale,tronconsMount:A.tronconsMount /* 09/12 (lot D) : 4 · Tronçons */,people:DATA.personnes.filter(p=>p.active).map(p=>({name:nomC(p),poste:p.poste,prenom:p.prenom,nom:p.nom}))});
const AGENCE_OF={ouest:'OUEST',idf:'IDF',sudouest:'SUD OUEST',sudest:'SUD'};
const flCtx=me=>({ong:k=>can(me,k) /* 14/12 (L37) */,canEdit:can(me,'flotte.manage')&&!viewing(),render,people:DATA.personnes.map(p=>p._acc).filter(Boolean),agence:(me.poste==='resp_exploitation'||me.poste==='conducteur')?(AGENCE_OF[mySecteur(me)]||''):''}); /* 12/10 : le responsable d'exploitation voit les échéances de son secteur */
const cmdCtx=me=>({comptesHTML:()=>EXTS().some(x=>x.id==='af')?`<div class="card"><h3>Comptes chantier</h3><div class="eq-s">Les comptes des chantiers sont maintenant dans <b>Tracé Affaire</b> : reporting des chantiers, fiche de l'affaire, débours par nature (une seule règle de calcul : heures × coût complet du poste, bons de commande, notes de frais, dépenses).</div><div class="eq-acts"><button class="btn primary" data-act="xsub" data-v="">Ouvrir le reporting</button></div></div>`:cComptesChantier(me), /* 10/11 soir (lot A) : l'ancien tableau (taux unique) est remplacé par le module ; le code reste en repli */canEdit:(can(me,'achats.bdc')||can(me,'planning.edit')||can(me,'affaires.edit')||me.admin)&&!viewing(),canValidate:(can(me,'pil.frais')||me.admin)&&!viewing(), /* 10/12 : droit « Notes de frais à valider » (sans réglage : planning ou affaires, comme avant) */render,
  canBdc:(can(me,'achats.bdc')||me.admin)&&!viewing(),bdcTous:!!(can(me,'achats.bdcTous')||me.admin),people:(DATA.personnes||[]).filter(p=>p&&p.id&&p.active!==false),chantiers:DATA.chantiers.filter(c=>!c.bureau).map(c=>({id:c.id,conducteur:c.conducteur||null,chef:c.chef||null,secteur:c.secteur||null})),
  secteurDe:p=>secteurDe(p),secteurs:SECTEURS,nomDe:p=>nomC(p),posteLab:k=>((POSTES_DEF.find(d=>d[0]===k)||[])[1]||k||''),n1:id=>{try{const H=window.TRACE&&window.TRACE.rh&&window.TRACE.rh.n1&&window.TRACE.rh.n1();return (H&&H.n1&&H.n1[id])||'';}catch(e){return '';}},n2:id=>{try{const H=window.TRACE&&window.TRACE.rh&&window.TRACE.rh.n1&&window.TRACE.rh.n1();return (H&&H.n2&&H.n2[id])||'';}catch(e){return '';}}, /* 23/12 : N+2 réglé */ /* 10/12 : circuit des bons de commande (plafonds, N+1, périmètre) */sites:DATA.chantiers.filter(c=>!c.bureau).map(c=>({id:c.id,name:c.nom})),adrDe:id=>{try{return adrChantier(id);}catch(e){return '';}},contactDe:id=>{try{const c=site(id)||{};const p=(c.chef&&pers(c.chef))||(c.conducteur&&pers(c.conducteur))||null;return p?{nom:nomC(p),tel:p.tel||''}:null;}catch(e){return null;}}, /* 23/12 : adresse de livraison et contact sur place du bon imprimé */affaires:affAll(),me,key:me.id,name:nomC(me),siteDefault:planDe(me.id,todayIso())[0]||null});
const ACT={
  rgpd(){const me=pers(S.me);if(me)rgpdOpen(me);}, /* 26/11 : « 🔒 Tes données dans Tracé » */
  rgpdexport(){const me=pers(S.me);if(me)rgpdExporter(me);},
  x(v,el){const me=pers(S.me);if(!me)return;const i=String(v).indexOf('|');const id=i<0?v:v.slice(0,i);const m=EXTS().find(y=>y.id===id);if(m&&m.act)m.act(i<0?'':v.slice(i+1),el,me,extCtx(me));}, /* 14/10 nuit : actions des modules branchés */
  tab(v){S.tab=v;S.fiche=null;S.sub='moi';if(A.homeTab)A.homeTab(v==='entreprise'?'entreprise':'espace');else render()},
  tabgo(v,el){if(String(v||'').startsWith('x:')){goX(v);return;} /* 10/11 : une tuile peut ouvrir directement un module (RH) */if(v==='traceur'){if(A.traceur)A.traceur(el&&el.dataset?el.dataset.aff:'');return;} /* 12/10 : depuis l'affaire → le chantier tracé se lie à l'affaire */if(v==='admin'||v==='sites'||v==='expl'||v==='secu'||v==='espace'||v==='entreprise'||v==='commerce'||v==='affaire'||v==='parc'||v==='magasin'||v==='rh'){if(v==='expl'||v==='secu'||v==='affaire')S.xsub=null; /* 31/10 matin : + Affaire */if(A.homeTab)A.homeTab(v);return;}},
  notif(v){const n=NOTIFS[+v];if(n&&n.go)n.go();},
  af(v,el){const me=pers(S.me);if(!can(me,'affaires.view'))return;affAct(v,el,affCtx(me));},
  cmd(v,el){const me=pers(S.me);if(viewing()&&!/^(open|back|tab|etat|sect)\|/.test(String(v))){viewOnly();return;}cmdAct(v,el,cmdCtx(me));},
  fl(v,el){const me=pers(S.me);if(viewing()&&!String(v).startsWith('open|')&&!String(v).startsWith('back|')){viewOnly();return;}flotteAct(v,el,flCtx(me));},
  gdweek(v){S.gdWeek=+v;render()},
  gdmode(v){S.gdMode=v==='personne'?'personne':'semaine';render()},
  gdpers(v){S.gdMode='personne';S.gdPid=v;S.gdMonth=ymOf(semaineDe(S.gdWeek||0)[0]);render()},
  gdmonth(v){S.gdMonth=String(v).slice(0,7);render()},
  gdacc(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'planning.edit')||accueilType(me)==='rh'||me.admin)){msg('Réservé à l\'encadrement / RH');return;}const [pid,k]=String(v).split('|');const p=pers(pid);const w=gdWeekOf(p,+k||0);if(!w||!w.g.ok){msg('Rien à accorder (pas planifié ou adresse non localisée)');return;}
    regSet('gdx','acc|'+pid+'|'+w.wk,{p:pid,week:w.wk,accord:gdSnap(w),by:nomC(me),at:new Date().toISOString(),deleted:null},String(pid).includes('@')?undefined:{local:true});render();msg('✓ Semaine '+numSemaine(w.js[0])+' accordée — '+nomC(p))},
  gdaccx(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'planning.edit')||accueilType(me)==='rh'||me.admin))return;const [pid,wk]=String(v).split('|');if(!confirm('Retirer l\'accord de cette semaine ?'))return;regSet('gdx','acc|'+pid+'|'+wk,{deleted:true},String(pid).includes('@')?undefined:{local:true});render()},
  gdaccall(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'planning.edit')||accueilType(me)==='rh'||me.admin))return;let n=0;gdPeople().forEach(p=>{const w=gdWeekOf(p,+v||0);if(!w||!w.g.ok||w.g.cas.n<2||gdAccOf(p.id,w.wk))return;regSet('gdx','acc|'+p.id+'|'+w.wk,{p:p.id,week:w.wk,accord:gdSnap(w),by:nomC(me),at:new Date().toISOString(),deleted:null},String(p.id).includes('@')?undefined:{local:true});n++;});render();msg('✓ '+n+' grand'+(n>1?'s':'')+' déplacement'+(n>1?'s':'')+' accordé'+(n>1?'s':''))},
  gdaccmois(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'planning.edit')||accueilType(me)==='rh'||me.admin))return;const [pid,ym]=String(v).split('|');const p=pers(pid);let n=0;gdMonthWeeks(ym).forEach(({k})=>{const w=gdWeekOf(p,k);if(!w||!w.g.ok||w.g.cas.n<2||gdAccOf(pid,w.wk))return;regSet('gdx','acc|'+pid+'|'+w.wk,{p:pid,week:w.wk,accord:gdSnap(w),by:nomC(me),at:new Date().toISOString(),deleted:null},String(pid).includes('@')?undefined:{local:true});n++;});render();msg('✓ '+n+' semaine'+(n>1?'s':'')+' accordée'+(n>1?'s':''))},
  gdcsv(v){const [pid,ym]=String(v).split('|');const p=pers(pid);const L=[['Semaine','Du','Au','Chantier(s)','Jours','Km','Cas','Cycle','Détente','Nuitées','Repas','A/R','Indemnités €','Accordé par','Le','Écart planning','dont nuitées Île-de-France']];
    gdMonthWeeks(ym).forEach(({mon,k})=>{const w=gdWeekOf(p,k);const js=semaineDe(k);const a=gdAccOf(pid,weekKey(mon));const cur=w&&w.g.ok?gdSnap(w):null;const src=a?a.accord:cur;L.push(['S'+numSemaine(mon),fDate(js[0]),fDate(js[4]),w?w.ids.map(id=>site(id).nom).join(' + '):'',src?src.jours:0,src?src.km:'',src?src.cas:'',src&&src.cycle>1?(src.idx+1)+'/'+src.cycle:'',src&&src.detente?'oui':'',src?src.nuits:0,src?src.repas:0,src?src.ar:0,src?String(src.eur).replace('.',','):0,a?a.by:'',a?fDate(String(a.at).slice(0,10)):'',a&&cur&&gdDiff(a.accord,cur)?'planning changé':'',(()=>{try{return src&&+src.cas>1?Math.min(+src.nuits||0,gdSplitDays(p,mon,gdWeekDays(p,mon,k).days).idf):0;}catch(e){return 0;}})()]);});
    const csv='\ufeff'+L.map(r=>r.map(x=>{const t=String(x??'');return /[;"\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;}).join(';')).join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const el=document.createElement('a');el.href=u;el.download='GD_'+(p.nom||'').replace(/[^A-Za-z0-9]/g,'')+'_'+ym+'.csv';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg('⬇ CSV du mois prêt')},
  gdday(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'planning.edit')||accueilType(me)==='rh'||me.admin)){msg('Réservé à l\'encadrement / RH');return;}const [pid,d]=String(v).split('|');gdDayModal(me,pid,d);},
  /* 19/11 nuit : « non concerné par le grand déplacement » (droit RH « modifier », comme le cas forcé — registre gdx « force|… », cas 1 marqué nc) */
  gdnc(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const p=pers(pid);const f=gdForce(pid);
    A.openModal(`<h3 style="margin-top:0">🚫 Non concerné par le grand déplacement — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">Aucune indemnité de déplacement (nuitées, repas, trajets) n'est calculée pour cette personne, quelle que soit la distance (planning, accords, navettes), et son adresse n'est plus demandée dans « Adresses à vérifier ». ${f&&!f.nc?'Son cas '+f.cas+' forcé est remplacé. ':''}Tu peux revenir en arrière à tout moment.</div>
      <label class="f">Motif</label><input class="f" id="nc-n" value="${esc(f&&f.nc&&f.note||'')}" placeholder="ex. logé sur place, sédentaire, pris en charge par l'agence…">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="nc-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('nc-ok').onclick=()=>{const demo=!String(pid).includes('@');regSet('gdx','force|'+pid,{p:pid,cas:1,nc:true,note:($id('nc-n').value||'').trim(),by:nomC(me),at:new Date().toISOString(),deleted:false},demo?{local:true}:undefined);A.closeModal();render();msg('🚫 '+nomC(p)+' : non concerné par le grand déplacement');};},
  /* 24/11 : montants du grand déplacement (nuit province, nuit Île-de-France, repas) — réglés une fois par les RH, relus par les écrans (jamais par la navette Excel, qui compte) */
  gdbareme(){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const b=gdBareme()||{np:0,ni:0,rp:0};const f=v=>v?String(v).replace('.',','):'';
    A.openModal(`<h3 style="margin-top:0">💶 Montants du grand déplacement</h3><div class="hint" style="margin:0 0 6px">Ils servent à chiffrer les nuitées et les repas dans les écrans (Grands déplacements, « Toutes les navettes »). Les règles de calcul ne changent pas ; l'indemnité de trajet reste celle du livret (15 / 30 / 50 € par aller-retour). Laisse vide ce que tu ne veux pas chiffrer.</div>
      <label class="f">Nuit d'hôtel · province (€)</label><input class="f" id="gb-np" inputmode="decimal" value="${f(b.np)}" placeholder="en euros">
      <label class="f">Nuit d'hôtel · Île-de-France (€)</label><input class="f" id="gb-ni" inputmode="decimal" value="${f(b.ni)}" placeholder="en euros">
      <label class="f">Repas (€)</label><input class="f" id="gb-rp" inputmode="decimal" value="${f(b.rp)}" placeholder="en euros">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="gb-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('gb-ok').onclick=()=>{const n=id=>{const v=parseFloat(String($id(id).value||'').replace(/\s/g,'').replace(',','.'));return isFinite(v)&&v>0?Math.round(v*100)/100:0;};const o={np:n('gb-np'),ni:n('gb-ni'),rp:n('gb-rp')};if(o.np>2000||o.ni>2000||o.rp>500){msg('Montant trop élevé : vérifie la saisie (en euros, par nuit et par repas)');return;}
      const id=gdBaremeId();regSet('gdx',id,Object.assign(o,{by:nomC(me),at:new Date().toISOString(),deleted:!(o.np||o.ni||o.rp)}),id==='bareme'?undefined:{local:true});A.closeModal();render();msg(o.np||o.ni||o.rp?'💶 Montants enregistrés':'Montants retirés : les écrans comptent sans chiffrer');};},
  gdncx(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const p=pers(pid);if(!confirm('Remettre '+nomC(p)+' dans le régime de grand déplacement (cas selon la distance) ?'))return;const demo=!String(pid).includes('@');
    regSet('gdx','force|'+pid,{p:pid,cas:0,nc:false,deleted:true,by:nomC(me),at:new Date().toISOString()},demo?{local:true}:undefined);render();msg(nomC(p)+' : cas de déplacement selon la distance');},
  gdretry(v){const k=String(v||'');if(k in GEOCODE){delete GEOCODE[k];kvSet('trace:geocode',GEOCODE);}if(GEOQ[k]){delete GEOQ[k];kvSet('trace:geocodeQ',GEOQ);}delete GD_TRIED[k];render();msg('Localisation relancée…');},
  cpton(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');render();return;}const [pid,k]=String(v).split('|');const c=cptRow(pid);cptSave(pid,{on:Object.assign({},c.on,{[k]:!c.on[k]})});render();msg((c.on[k]?'Compteur retiré : ':'Compteur suivi : ')+((cptList(c).find(x=>x.k===k)||{}).label||k));},
  /* solde de départ : arrêté à la FIN D'UNE NAVETTE (les semaines suivantes s'y ajoutent) — 13/10 (f) */
  cptsolde(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const [pid,k]=String(v).split('|');const p=pers(pid);const c=cptRow(pid);const lab=(cptList(c).find(x=>x.k===k)||{}).label||k;const cur=c.soldes[k]||{};
    const auto=k==='recup'||k==='report';const curYm=cur.mois||ymOfNavEnd(cur.at);const def=curYm||ymAdd(ymOf(todayIso()),-1);const yms=[];for(let i=0;i<=24;i++)yms.push(ymAdd(ymOf(todayIso()),-i));if(curYm&&!yms.includes(curYm))yms.push(curYm);
    const opts=yms.map(y=>`<option value="${y}"${y===def?' selected':''}>fin de la navette ${deMois(y)} (${fDate(navEnd(y)).slice(0,5)})</option>`).join('')+(cur.at&&!curYm?`<option value="d:${esc(cur.at)}" selected>au ${fDate(cur.at)} (date saisie)</option>`:'');
    A.openModal(`<h3 style="margin-top:0">${esc(lab)} — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">${auto?(k==='report'?'Solde des heures à reporter à la fin d\'une navette : les semaines au-delà de '+HEBDO_MAX+' h pointées ensuite s\'y ajoutent (× 1,5), les primes et les heures replacées s\'en retirent.':'Solde du compteur à la fin d\'une navette (celui de ton classeur) : les heures sup des semaines suivantes s\'y ajoutent majorées, les repos s\'en retirent.'):'Solde du compteur à la fin d\'une navette.'}</div>
      <div class="eq-2sel"><div><label class="f">Solde (heures)</label><input class="f" id="cs-h" type="number" step="0.25" value="${cur.h!==undefined&&cur.h!==null?esc(cur.h):''}"></div><div><label class="f">Arrêté à</label><select class="f" id="cs-m">${opts}</select></div></div>
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cs-ok">Enregistrer le solde</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('cs-ok').onclick=()=>{const h=$id('cs-h').value,m=$id('cs-m').value;if(h===''||!isFinite(+h)){msg('Le solde en heures');return;}if(!m){msg('La navette de fin');return;}const at=m.startsWith('d:')?m.slice(2):navEnd(m);const mois=m.startsWith('d:')?null:m;
      cptSave(pid,{soldes:Object.assign({},c.soldes,{[k]:{h:Math.round(+h*100)/100,at,mois,by:nomC(me)}}),on:Object.assign({},c.on,{[k]:true})});A.closeModal();render();msg('✓ '+lab+' : '+nb(+h)+' h '+(mois?'à la fin de la navette '+deMois(mois):'au '+fDate(at)));};},
  cptplafond(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const p=pers(pid);const c=cptRow(pid);
    A.openModal(`<h3 style="margin-top:0">Plafond du compteur — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">Quand le compteur est plein, les heures sup suivantes sont payées sur la navette du mois. Vide = sans plafond.</div><label class="f">Plafond (heures)</label><input class="f" id="cpl-h" type="number" step="0.5" min="0" value="${c.plafond!==null?esc(c.plafond):''}" placeholder="ex. 70">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cpl-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('cpl-ok').onclick=()=>{const t=$id('cpl-h').value;const h=t===''?null:+t;if(h!==null&&!(h>0)){msg('Un nombre d\'heures (ou vide)');return;}cptSave(pid,{plafond:h});A.closeModal();render();msg(h?'Plafond du compteur : '+nb(h)+' h':'Compteur sans plafond');};},
  /* mouvement daté : repos pris (le gars), posé par l'entreprise (pas de travail), heures à reporter replacées sur une semaine plus légère */
  cptmvt(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const [pid,type]=String(v).split('|');const p=pers(pid);const c=cptRow(pid);if(!['repos','pose','replace'].includes(type))return;
    const T=cptTL(p);const C=c.contrat;const rep=type==='replace';const sol=rep?T.rep.solde:T.cpt.solde;const free=mon=>Math.max(0,Math.round((C-weekHours(pid,mon))*100)/100);const mon0=cptMonday(todayIso());
    const titre=rep?'↪ Replacer des heures à reporter':type==='repos'?'🏖 Repos pris sur le compteur':'🏢 Heures posées par l\'entreprise';
    const hint=rep?`Sur une semaine plus légère : ces heures s'ajoutent à ses heures de la semaine (navette) et sortent des heures à reporter (<b>${fh(sol)} h</b>). Au plus de quoi atteindre son contrat (${nb(C)} h).`:type==='repos'?`La personne pose des heures de son compteur, comme des congés (35 h = une semaine chez lui). Compteur : <b>${fh(sol)} h</b>.`:`Pas de travail : l'entreprise pose des heures du compteur. Compteur : <b>${fh(sol)} h</b>.`;
    A.openModal(`<h3 style="margin-top:0">${titre} — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">${hint}</div>
      <div class="eq-2sel"><div><label class="f">${rep?'Semaine (un jour de la semaine)':'Date (1er jour)'}</label><input class="f" id="cm-d" type="date" value="${esc(rep?mon0:todayIso())}"></div><div><label class="f">Heures</label><input class="f" id="cm-h" type="number" step="0.25" min="0" value="${rep?esc(Math.min(Math.max(sol,0),free(mon0))):''}"></div></div>
      ${rep?'<div class="hint" id="cm-free"></div>':`<div class="eq-acts" style="margin:6px 0 0"><button class="btn sm" type="button" id="cm-j">1 jour (${fh(C/5)} h)</button><button class="btn sm" type="button" id="cm-s">1 semaine (${fh(C)} h)</button></div>`}
      <label class="f">${type==='pose'?'Motif':'Note'}</label><input class="f" id="cm-n" placeholder="${type==='pose'?'ex. intempéries, pas de chantier':rep?'ex. semaine de 30 h':'ex. congé'}">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cm-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
    const upd=()=>{if(!rep)return;const d=$id('cm-d').value;const el=$id('cm-free');if(!d||!el)return;const m=cptMonday(d);const w=weekHours(pid,m);el.textContent='Semaine du '+fDate(m)+' : '+fh(w)+' h pointées → de quoi atteindre le contrat : '+fh(free(m))+' h.';};upd();if(rep)$id('cm-d').onchange=()=>{upd();const m=cptMonday($id('cm-d').value);$id('cm-h').value=Math.min(Math.max(sol,0),free(m));};
    if(!rep){$id('cm-j').onclick=()=>{$id('cm-h').value=Math.round(C/5*100)/100;};$id('cm-s').onclick=()=>{$id('cm-h').value=C;};}
    $id('cm-ok').onclick=()=>{const d=$id('cm-d').value,h=+$id('cm-h').value;if(!d){msg('La date');return;}if(!(h>0)){msg('Le nombre d\'heures');return;}
      if(rep&&h>sol+1e-9){msg('Plus que les heures à reporter ('+fh(sol)+' h)');return;}if(rep&&h>free(cptMonday(d))+1e-9&&!confirm('Avec '+fh(h)+' h, cette semaine dépasse son contrat ('+nb(C)+' h) : les heures au-delà deviendraient des heures sup. Continuer ?'))return;
      const m={id:'M'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),k:rep?'report':'recup',type,at:rep?cptMonday(d):d,h:Math.round(h*100)/100,note:($id('cm-n').value||'').trim(),by:nomC(me),le:todayIso()};
      cptSave(pid,{mvts:((c.raw.mvts)||[]).concat([m])});A.closeModal();render();const after=Math.round((sol-h)*100)/100;msg((rep?'↪ '+fh(h)+' h replacées sur la semaine du '+fDate(m.at)+' — à reporter : ':(type==='repos'?'🏖 ':'🏢 ')+fh(h)+' h — compteur : ')+fh(after)+' h'+(after<0?' (négatif)':''));};},
  cptmvtx(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const [pid,id]=String(v).split('|');const c=cptRow(pid);const raw=c.raw;
    const inM=(raw.mvts||[]).some(x=>x&&x.id===id),inP=(raw.primes||[]).some(x=>x&&x.id===id);if(!inM&&!inP)return;if(!confirm('Retirer ce mouvement ? Le solde est recalculé.'))return;
    const mark=L=>(L||[]).map(x=>x&&x.id===id?Object.assign({},x,{deleted:true,delBy:nomC(me),delAt:new Date().toISOString()}):x);cptSave(pid,inM?{mvts:mark(raw.mvts)}:{primes:mark(raw.primes)});render();msg('Mouvement retiré');},
  cptprime(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const p=pers(pid);const c=cptRow(pid);const s=cptSolde(p,'report');
    A.openModal(`<h3 style="margin-top:0">💶 Payer en prime — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">Heures à reporter (au-delà de ${HEBDO_MAX} h / semaine, majorées × 1,5) : <b>${fh(s.h)} h</b> aujourd'hui. Les heures payées en prime sortent du compteur ; la navette du mois les montre (« payées en prime ce mois »).</div>
      <div class="eq-2sel"><div><label class="f">Heures payées en prime</label><input class="f" id="cp-h" type="number" step="0.25" min="0" value="${esc(s.h)}"></div><div><label class="f">Date (paie)</label><input class="f" id="cp-d" type="date" value="${esc(todayIso())}"></div></div><label class="f">Note</label><input class="f" id="cp-n" placeholder="ex. prime de fin de chantier">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cp-ok">Enregistrer la prime</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('cp-ok').onclick=()=>{const h=+$id('cp-h').value,d=$id('cp-d').value;if(!(h>0)){msg('Le nombre d\'heures payées');return;}if(!d){msg('La date');return;}cptSave(pid,{primes:(c.raw.primes||[]).concat([{id:'P'+Date.now().toString(36),at:d,h:Math.round(h*100)/100,by:nomC(me),note:($id('cp-n').value||'').trim()}])});A.closeModal();render();msg('💶 '+fh(h)+' h payées en prime — à reporter : '+fh(Math.round((s.h-h)*100)/100)+' h');};},
  cptnew(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const c=cptRow(pid);
    A.openModal(`<h3 style="margin-top:0">Autre compteur d'heures</h3><div class="hint" style="margin:0 0 6px">Un compteur que la personne a et que l'appli ne connaît pas encore (ex. modulation). Son solde se saisit ensuite (✏️ solde).</div><label class="f">Nom du compteur</label><input class="f" id="cn-l" placeholder="ex. Modulation">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cn-ok">Ajouter</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('cn-ok').onclick=()=>{const l=($id('cn-l').value||'').trim();if(!l){msg('Le nom du compteur');return;}const k='x_'+(l.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,24)||Date.now().toString(36));cptSave(pid,{labels:Object.assign({},c.labels,{[k]:l}),on:Object.assign({},c.on,{[k]:true})});A.closeModal();render();msg('Compteur ajouté : '+l);};},
  cptcontrat(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const p=pers(pid);const c=cptRow(pid);
    A.openModal(`<h3 style="margin-top:0">Contrat — ${esc(nomC(p))}</h3><label class="f">Heures par semaine</label><input class="f" id="cc-h" type="number" step="0.5" min="1" max="48" value="${esc(c.contrat)}"><div class="hint">Les heures sup commencent au-delà (rang : 125 % jusqu'à la 43e heure, 150 % de la 44e à la ${HEBDO_MAX}e) ; la navette l'affiche (« CONTRAT xxH »).</div>
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cc-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('cc-ok').onclick=()=>{const h=+$id('cc-h').value;if(!(h>0&&h<=48)){msg('Entre 1 et 48 h');return;}cptSave(pid,{contrat:h});A.closeModal();render();msg('Contrat : '+nb(h)+' h / semaine');};},
  /* cas de déplacement forcé (registre gdx « force|… ») */
  cptcas(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const pid=String(v);const p=pers(pid);const f=gdForce(pid);
    A.openModal(`<h3 style="margin-top:0">Cas de déplacement — ${esc(nomC(p))}</h3><div class="hint" style="margin:0 0 6px">Forcé : ce cas s'applique à toutes ses semaines, quelle que soit la distance (planning, accords, navettes). La mention « forcé » n'est visible que du gérant, de la direction et des RH.</div>
      <label class="f">Cas</label><select class="f" id="cf-c"><option value="0">Selon la distance (automatique)</option>${GD_CAS.map(x=>`<option value="${x.n}"${f&&!f.nc&&+f.cas===x.n?' selected':''}>Cas ${x.n} · ${esc(x.label)} — ${esc(x.crit)}</option>`).join('')}<option value="nc"${f&&f.nc?' selected':''}>Non concerné par le grand déplacement — aucune indemnité, adresse non demandée</option></select>
      <label class="f">Motif</label><input class="f" id="cf-n" value="${esc(f&&f.note||'')}" placeholder="ex. accord à l'embauche">
      <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cf-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
    $id('cf-ok').onclick=()=>{const nc=$id('cf-c').value==='nc';const n=nc?1:+$id('cf-c').value;const demo=!String(pid).includes('@');regSet('gdx','force|'+pid,n?{p:pid,cas:n,nc:nc,note:($id('cf-n').value||'').trim(),by:nomC(me),at:new Date().toISOString(),deleted:false}:{p:pid,cas:0,nc:false,deleted:true,by:nomC(me),at:new Date().toISOString()},demo?{local:true}:undefined);A.closeModal();render();msg(nc?nomC(p)+' : non concerné par le grand déplacement':n?'Cas '+n+' forcé pour '+nomC(p):'Cas de '+nomC(p)+' : selon la distance');};},
  cptimpread(){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const t=($id('cpt-paste')||{}).value||'';if(!t.trim()){msg('Colle le tableau (en-tête compris)');return;}S.cptImp=cptParse(splitPaste(t),'tableau collé');render();},
  cptimpx(){S.cptImp=null;render();},
  cptimpok(){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!rhEdit(me)){msg('Réservé aux RH');return;}const I=S.cptImp;if(!I||!I.ok.length)return;let n=0,nc=0;const now=new Date().toISOString();
    I.ok.forEach(o=>{const c=cptRow(o.pid);const patch={};const sol=Object.assign({},c.soldes);const on=Object.assign({},c.on);
      if(o.solde!==undefined){sol.recup={h:o.solde,at:o.at,mois:ymOfNavEnd(o.at),by:nomC(me),src:'import'};on.recup=true;}
      if(o.report!==undefined){const at2=o.atRep||o.at;sol.report={h:o.report,at:at2,mois:ymOfNavEnd(at2),by:nomC(me),src:'import'};}
      ['cp','rtt'].forEach(k=>{if(o[k]!==undefined)sol[k]={j:o[k],at:o.at,mois:ymOfNavEnd(o.at),by:nomC(me),src:'import'};}); /* 04/12 (L41) : soldes CP / RTT en jours (pas des compteurs d'heures : jamais dans la frise) */
      if(o.solde!==undefined||o.report!==undefined){patch.soldes=sol;patch.on=on;}else if(o.cp!==undefined||o.rtt!==undefined)patch.soldes=sol;
      if(o.plafond!==undefined){patch.plafond=o.plafond>0?o.plafond:null;if(o.plafond>0){on.recup=true;patch.on=on;}}
      if(o.contrat!==undefined)patch.contrat=o.contrat;
      if(Object.keys(patch).length){cptSave(o.pid,patch);n++;}
      if(o.cas!==undefined){const demo=!String(o.pid).includes('@');const f=gdForce(o.pid);if(o.cas&&!(f&&+f.cas===o.cas)){regSet('gdx','force|'+o.pid,{p:o.pid,cas:o.cas,nc:false,note:'import',by:nomC(me),at:now,deleted:false},demo?{local:true}:undefined);nc++;}else if(!o.cas&&f){regSet('gdx','force|'+o.pid,{p:o.pid,cas:0,deleted:true,by:nomC(me),at:now},demo?{local:true}:undefined);nc++;}}});
    S.cptImp=null;render();msg('✓ '+n+' personne'+(n>1?'s':'')+' mise'+(n>1?'s':'')+' à jour'+(nc?' · '+nc+' cas de déplacement':''));},
  cptxls(){const me=pers(S.me);if(!rhVoir(me)){msg('Réservé au gérant, à la direction et aux RH');return;}cptXls().catch(e=>msg('Export impossible : '+(e&&e.message||e)));},
  mynavm(v){S.navM=String(v);render();},
  async mynav(v){const me=pers(S.me);if(!me)return;const ym=String(v);try{const N=navetteOf(me,ym);const LG=await navLogo();await navDownload([navetteSheet(N,nomC(me),{logo:LG})],'Navette_'+navFile(me.nom+'_'+me.prenom)+'_'+ym+'.xlsx',LG);msg('⬇ Ta navette de '+MOIS_L[+ym.slice(5)-1]+' (Excel)');}catch(e){console.warn(e);msg('Navette impossible : '+(e&&e.message||e));}},
  async gdnavx(v){const [pid,ym]=String(v).split('|');const p=pers(pid);try{const N=navetteOf(p,ym);const LG=await navLogo();await navDownload([navetteSheet(N,nomC(p),{logo:LG})],'Navette_'+navFile(p.nom+'_'+p.prenom)+'_'+ym+'.xlsx',LG);msg('⬇ Navette de '+nomC(p)+' prête (Excel, format SCR)');}catch(e){console.warn(e);msg('Navette impossible : '+(e&&e.message||e));}},
  async gdnavall(v){const [ym,grp]=String(v).split('|');const L=navPeople(ym).filter(p=>grp==='int'?p.type==='interim':grp==='sal'?p.type!=='interim':true); /* 19/11 nuit : « ym|sal » = les salariés, « ym|int » = les intérimaires, « ym » = tout le monde (comme avant) */if(!L.length){msg(grp==='int'?'Aucun intérimaire planifié ni pointé sur les semaines de ce mois':grp==='sal'?'Aucun salarié planifié ni pointé sur les semaines de ce mois':'Personne n\'est planifié ni pointé sur les semaines de ce mois');return;}try{const LG=await navLogo();const sheets=L.map(p=>navetteSheet(navetteOf(p,ym),nomC(p),{logo:LG}));await navDownload(sheets,'Navettes_'+ym+(grp==='int'?'_interimaires':grp==='sal'?'_salaries':'')+'.xlsx',LG);msg('⬇ '+L.length+' navette'+(L.length>1?'s':'')+' du mois'+(grp==='int'?' (intérimaires)':grp==='sal'?' (salariés)':'')+' — un onglet par personne');}catch(e){console.warn(e);msg('Navettes impossibles : '+(e&&e.message||e));}},
  gdnavcsv(v){const [pid,ym]=String(v).split('|');const p=pers(pid);const M=gdMonthDays(p,ym);const NAV=gdNavRows(p,ym,M);const a=p.adresse||{};
    const head=[['Navette grands déplacements',nomC(p),(POSTES_ESP[p.poste]||{}).label||p.poste,MOIS_L[+ym.slice(5)-1]+' '+ym.slice(0,4)],['Domicile',[a.voie,a.cp,a.ville].filter(Boolean).join(' ')],['Nuitées accordées',M.T.acc.N,'Repas accordés',M.T.acc.R,'Trajets A/R',String(M.T.acc.ar).replace('.',','),'Indemnités trajet €',String(M.T.acc.eur).replace('.',',')],['À accorder (calculé)','nuitées',M.T.calc.N,'repas',M.T.calc.R,'A/R',String(M.T.calc.ar).replace('.',',')],[]];
    const L=head.concat([['',...NAV.ds.map(d=>+d.slice(8)),'Total']]).concat(NAV.rows);
    const csv='\ufeff'+L.map(r=>r.map(x=>{const t=String(x??'');return /[;"\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;}).join(';')).join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const el=document.createElement('a');el.href=u;el.download='Navette_GD_'+nomC(p).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'')+'_'+ym+'.csv';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg('⬇ Navette du mois prête (Excel)');},
  rpweek(v){S.rpWeek=+v;render()},
  rpcsv(v){const csv=rapportCSV(v);const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const u=URL.createObjectURL(blob);const el=document.createElement('a');el.href=u;el.download=(v==='paie'?'variables_paie_S':'rapport_S')+numSemaine(semaineDe(S.rpWeek||0)[0])+'.csv';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg('Export CSV prêt (Excel, séparateur ;)')},
  objgo(v){const [id,mid]=v.split('|');if(A.objFocus)A.objFocus(id,mid);},
  meteo(){Object.values(METEO_STORE).forEach(m=>{if(m){delete m.failAt;delete m.at;}});METEO_ERR='';msg('Météo : mise à jour…');meteoRefresh().then(()=>{const L=(DATA?DATA.chantiers:[]).filter(c=>!c.bureau);const ok=L.filter(c=>METEO_STORE[c.id]&&METEO_STORE[c.id].days);const miss=L.filter(c=>!(METEO_STORE[c.id]&&METEO_STORE[c.id].days));render();msg(miss.length?'Météo : '+ok.length+' chantier'+(ok.length>1?'s':'')+' à jour · sans météo : '+miss.slice(0,4).map(c=>c.nom+(c.ll||c.ville?'':' (ni position ni ville dans la fiche)')).join(', ')+(METEO_ERR?' · erreur : '+METEO_ERR:''):'Météo à jour pour '+ok.length+' chantier'+(ok.length>1?'s':''));}).catch(e=>msg('Météo : '+(e&&e.message||e)));}, /* 11/10 (Ethan : « je ne vois plus la météo ») : rechargement à la main + diagnostic */ /* raccourci « voir sur le plan » depuis Ta semaine / l'accueil */
  objweek(v){S.objWeek=Math.max(-8,Math.min(8,+v));S.objDay=null;S.objSite=null;render()},
  objday(v){S.objDay=v;S.objSite=null;render()},
  objaddsem(v){if(viewing()){viewOnly();return;}const [site,team]=String(v||'').split('|');S.objSite=site||null;S.objTeam=team||'';S.objTeamSel=null;S.objSem=!!site;render();if(site)setTimeout(()=>{const f=document.querySelector('#eq-app .eq-objform');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'});},50)}, /* 09/12 (lot D) */
  objadd(v){if(viewing()){viewOnly();return;}const [site,team]=String(v||'').split('|');S.objSite=site||null;S.objTeam=team||'';S.objTeamSel=null;S.objSem=false;render();if(site)setTimeout(()=>{const f=document.querySelector('#eq-app .eq-objform');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'});},50)},
  objok(v){if(viewing()){viewOnly();return;}const net=netOf(v);if(!net)return;const d=objDraft(v);if(!d)return;
    d.days.forEach(day=>saveMissions(v,day,missionsOf(net,day).concat([newMission(d,d.sem?{sem:true}:null)])));S.objSite=null;S.objTeam='';S.objTeamSel=null;S.objSem=false;render();msg((d.sem?'Objectif de la semaine posé':'Objectif posé')+(d.days.length>1?' sur '+d.days.length+' jours':'')+' — visible sur l\'accueil de '+(d.team?'l\'équipe '+d.team:d.who.length?d.who.map(x=>pers(x).prenom).join(', '):'l\'équipe'))},
  objteam(v){const [site,t]=v.split('|');const boxes=[...document.querySelectorAll('#eq-app [data-objwho]')];const on=S.objTeamSel!==t;boxes.forEach(b=>{if(b.dataset.objteamof===t)b.checked=on;});S.objTeamSel=on?t:null;document.querySelectorAll('#eq-app .eq-tb[data-act=objteam]').forEach(b=>b.classList.toggle('on',b.dataset.v===site+'|'+t&&on));},
  objplan(v){if(viewing()){viewOnly();return;}const net=netOf(v);if(!net)return;const d=objDraft(v);if(!d)return;const day=d.sem?d.days[0]:(S.objDay||todayIso());S.objSite=null;S.objTeam='';S.objTeamSel=null;S.objSem=false;if(A.objPose)A.objPose(v,day,d);},
  objmap(v){const [id,mid]=v.split('|');const net=netOf(id);if(!net)return;const day=objKeyOf(net,mid);const m=missionsOf(net,day).find(x=>x.id===mid);if(!m)return;
    if(objOnPlan(m)){if(A.objFocus)A.objFocus(id,mid);return;}if(viewing()){viewOnly();return;}if(A.objPose)A.objPose(id,day,Object.assign({},m,{mid}));},
  objrm(v){if(viewing()){viewOnly();return;}const [id,mid]=v.split('|');const net=netOf(id);if(!net)return;const day=objKeyOf(net,mid);saveMissions(id,day,missionsOf(net,day).filter(m=>m.id!==mid));render()},
  objdone(v){if(viewing()){viewOnly();return;}const [id,mid]=v.split('|');const net=netOf(id);if(!net)return;const day=objKeyOf(net,mid);saveMissions(id,day,missionsOf(net,day).map(m=>m.id===mid?Object.assign({},m,{done:m.done?null:{at:new Date().toISOString(),by:nomC(pers(S.me))}}):m));render()},
  docopen(v){const me=pers(S.me);if(viewing()){viewOnly();return;}docOpen(v,me&&me._acc);},
  docadm(v){docAdminOpen(v,DATA.personnes.map(p=>p._acc).filter(Boolean));},
  docnew(v){if(viewing()){viewOnly();return;}docNewOpen(v||'note');},
  doclate(){const w=window.open('','_blank');if(!w){msg('Autorise la fenêtre pop-up pour imprimer');return;}w.document.write(docsLateHTML(DATA.personnes.map(p=>p._acc).filter(Boolean)));w.document.close();},
  qhsnew(){if(viewing()){viewOnly();return;}qhsTriggerOpen({sites:espaceMesSites(),after:()=>render()});},
  ctopen(v){const [id,cid]=String(v).split('|');const net=netOf(id);const c=net?controlesOf(net).find(x=>x.id===cid):null;if(!c){msg('Contrôle introuvable sur cet appareil');return;}const w=window.open('','_blank');if(!w){msg('Autorise la fenêtre pop-up pour afficher le rapport');return;}w.document.write(controleReportHTML(c,net));w.document.close();},
  xsub(v){S.xsub=v||null;S.fiche=null;render();window.scrollTo(0,0)},
  xgo(v){if(RH_SECT[v]&&rhOn(pers(S.me))){goX(v);return;} /* 19/11 nuit : grands déplacements, compteurs d'heures, variables de paie → module RH */if(v==='cmd')cmdState().tab='cmd';else if(v==='comptes')cmdState().tab='comptes';else if(v==='frais')cmdState().tab='db'; /* 31/10 (lot pl) : depuis le hub Affaire, « Notes de frais » / « Comptes chantier » ouvraient le dernier volet vu */if(v==='sites'||v==='traceur'){ACT.tabgo(v);return;}const h=xsubHome(v);if(!(h===S.tab||(h==='secu'&&S.tab==='expl'&&S.hubSeg==='secu'))){goX(v);return;} /* la sous-vue vit dans un autre onglet → on y va */S.xsub=v;S.fiche=null;render()},
  sub(v){S.sub=v;S.fiche=null;S.corr=null;render()},
  go(v){const g=GO[v];if(!g)return;const me=pers(S.me);const equipes=me&&(can(me,'planning.edit')||can(me,'pointage.validate')||can(me,'qse.manage'));if(g[1]==='heures'&&me&&!can(me,'pointage.self')){goX('valid');return;} /* 12/10 : encadrant au forfait → validation dans Équipes */if(v==='ech'){goX('habsEq');return;}if(g[1]==='prod'&&me&&!OPERATEURS.includes(me.poste)){goX('prodEq');return;}if(g[1]==='chantiers'&&equipes){goX('chantiers');return;} /* 12/10 : équipe, production des équipes, mes chantiers → Équipes */S.sub=g[1];S.fiche=null;if(g[0]!==S.tab){S.tab=g[0];if(A.homeTab){A.homeTab(g[0]==='entreprise'?'entreprise':'espace');return}}render()},
  pointer(k){const me=pers(S.me),st=siteActuel(me),at=DATA.today+'T'+DATA.now;let x=ptDe(me.id,DATA.today);
    { /* 19/11 soir : chaque geste n'a de sens que dans son état — un double appui ne crée pas deux événements (deux débuts de trajet, deux pauses…) */
      const c0=x?calc(x):null,e0=c0?(c0.fin?'f':c0.etat):null,deja=x&&(x.events||[]).some(z=>z.t==='start');
      const ok=k==='start'?!deja:k==='pause'?(e0==='w'||e0==='i'):k==='resume'?e0==='p':k==='leave'?e0==='w':k==='arrive'?e0==='i':k==='end'?(!!x&&e0!=='f'&&deja):true;if(!ok){render();return;} }
    if(k==='start'&&x&&!(x.events||[]).some(z=>z.t==='start')){const ch=$id('pt-site');if(ch&&ch.value)x.site=ch.value;else if(!x.site&&st)x.site=st.id;S.ptAutre=false;} /* 23/12 : la route a été déclarée avant de commencer */
    if(!x){const ch=$id('pt-site');x={p:me.id,d:DATA.today,site:(k==='start'&&ch&&ch.value)||(st?st.id:null),status:'declare',corr:null,events:[],val:[]};S.ptAutre=false;} /* 19/11 : un autre chantier que celui du planning, choisi sur la carte */
    const e={t:k,at};let txt='Pointage « '+EVT[k]+' » à '+fHeure(at);
    if(k==='arrive'){const lv=x.events.filter(z=>z.t==='leave').pop(),sel=$id('pt-dest'),v=(sel&&sel.value)||(lv&&lv.vers)||'';if(v){e.site=v;if(lv&&lv.vers!==v){lv.vers=v;delete lv.auto;delete lv.libre;}}S.ptArr=false; /* 19/11 soir : arrivé → le chantier choisi en route (ou celui du planning) ; rien de choisi : la carte le demande, sans bloquer */
      txt=v?'📍 Arrivé sur '+site(v).nom+' à '+fHeure(at)+' — tu repasses en heures chantier':'📍 Fin de trajet à '+fHeure(at)+' — indique sur quel chantier tu es';}
    if(A.via&&A.via())e.via=A.via(); /* 12/10 : admin qui agit comme la personne → qui a réellement pointé */x.events.push(e);
    if(k==='leave'){const r=calc(x).route;if(r&&r.vers&&r.auto){e.vers=r.vers;e.auto=true;} /* le chantier suivant du planning, figé au départ (à confirmer en route) */txt='🚐 Trajet commencé à '+fHeure(at)+(r&&r.vers?' vers '+site(r.vers).nom:'')+' — il compte dans tes heures';}
    S.ptLock=Date.now();savePointage(x);render();msg(txt);setTimeout(()=>{try{document.querySelectorAll('.ptc[data-ptlock]').forEach(el=>el.removeAttribute('data-ptlock'));}catch(err){}},900); /* 19/11 soir : 0,9 s sans geste de pointage après un geste (double appui avec des gants : le 2e tombait sur le bouton suivant) */
    if((k==='start'||k==='end'||k==='leave'||k==='arrive')&&navigator.geolocation)try{navigator.geolocation.getCurrentPosition(pos=>{e.pos=[+pos.coords.latitude.toFixed(3),+pos.coords.longitude.toFixed(3)];savePointage(x);} /* 26/11 (RGPD) : position arrondie à ≈ 100 m (3 décimales) au lieu de ≈ 1 m — assez pour le chantier et les km d'un trajet, pas plus */,()=>{},{timeout:8000,maximumAge:(k==='leave'||k==='arrive')?0:60000});}catch(err){} /* position ponctuelle au début et à la fin de la journée, au départ et à l'arrivée d'un trajet (19/11 soir : relevé frais pour un trajet, pas celui d'il y a une minute) — une trace de l'endroit, jamais un suivi */},
  /* 19/11 (Ethan, recette) : autre chantier au départ · changer de chantier en journée · déclarer un trajet à la main.
     19/11 soir : « Changer de chantier → Partir maintenant » est devenu « 🚐 Début de trajet » en un geste (pointer('leave')), le chantier se choisit en route (ptdest) ;
     ptvers / ptpartir restent définis (plus de bouton), au cas où un lien ou un tutoriel les appelle encore. */
  ptautre(){S.ptAutre=!S.ptAutre;render();},
  ptarr(){S.ptArr=!S.ptArr;render();}, /* 19/11 soir : changer le chantier d'arrivée du dernier trajet */
  ptvers(){S.ptVers=!S.ptVers;render();},
  ptroutedecl(){S.ptRoute=!S.ptRoute;render();},
  /* 23/12 : ouvrir / fermer le pointage plein écran ; la route entre deux chantiers, pas à pas */
  ptopen(){if(viewing()){viewOnly();return;}S.ptOuvert=true;S.ptRt=null;S.ptAutre=false;render();},
  ptclose(){S.ptOuvert=false;S.ptRt=null;S.ptAutre=false;S.ptArr=false;render();},
  ptrt(v){const me=pers(S.me);const E=ptEtat(me);if(!E)return;const [k,a]=String(v).split('|');const R=S.ptRt;
    if(!E.libre){msg('Déjà vu par ton chef : demande-lui d\'ajouter ou de corriger la route');return;}
    if(k==='oui'){const d=routeDefaut(me,E);const q=E.q;if(q){d.de=q.de||d.de;d.vers=q.vers||d.vers;}const km=d.de&&d.vers&&d.de!==d.vers?kmEntre(d.de,d.vers):null;S.ptRt=Object.assign(d,{min:km?Math.max(15,Math.min(ROUTE_MAX,Math.round(km.min/15)*15)):0});render();return;}
    if(k==='edit'){const r=E.rd||{};const d=routeDefaut(me,E);S.ptRt=Object.assign(d,r.non?{}:{de:r.de||d.de,vers:r.vers||d.vers,min:+r.min||0,mom:r.mom||d.mom},{});if(S.ptRt.min===undefined)S.ptRt.min=0;render();return;}
    if(k==='annuler'){S.ptRt=null;render();return;}
    const poser=e=>{let x=E.x;if(!x){x={p:me.id,d:DATA.today,site:e.vers||(E.ch?E.ch.id:null),status:'declare',corr:null,events:[],val:[]};}if(A.via&&A.via())e.via=A.via();x.events=(x.events||[]).filter(z=>z.t!=='route');x.events.push(e);S.ptRt=null;savePointage(x);render();};
    if(k==='non'){poser({t:'route',at:DATA.today+'T'+DATA.now,quand:E.k==='done'?'soir':'matin',de:null,vers:null,non:true});msg('✓ Pas de route entre deux chantiers');return;}
    if(!R)return;
    if(k==='mom'){R.mom=a;render();return;}if(k==='set'){R.min=+a;render();return;}if(k==='min'){R.min=Math.max(0,Math.min(ROUTE_MAX,(R.min||0)+(+a)));render();return;}
    if(k==='ok'){if(!R.de){msg('Choisis le chantier d\'où tu es parti');$id('pt-rt-de')&&$id('pt-rt-de').focus();return;}if(!R.vers){msg('Choisis le chantier où tu es arrivé');return;}if(R.de===R.vers){msg('Le même chantier au départ et à l\'arrivée : change l\'un des deux');return;}if(!(R.min>=15)){msg('Combien de temps de route ?');return;}
      const soir=E.k==='done';const x=E.x;let ch='';if(!soir&&x&&x.site!==R.vers&&!(x.events||[]).some(z=>z.t==='leave')){x.site=R.vers;ch=' — ta journée est sur « '+site(R.vers).nom+' »';} /* il travaille là où il est arrivé */
      poser({t:'route',at:DATA.today+'T'+DATA.now,quand:soir?'soir':'matin',mom:R.mom,de:R.de,vers:R.vers,min:R.min});msg('✓ Route de '+fMin(R.min)+' enregistrée, payée à part'+ch);}},
  ptpartir(){const me=pers(S.me);const x=me&&ptDe(me.id,DATA.today);if(!x||calc(x).etat!=='w'){msg('Tu dois être au travail pour partir sur un autre chantier');return;}const el=$id('pt-vers');const v=el&&el.value;if(!v){msg('Choisis le chantier où tu vas');return;}
    const e={t:'leave',at:DATA.today+'T'+DATA.now,vers:v};if(A.via&&A.via())e.via=A.via();x.events.push(e);S.ptVers=false;savePointage(x);render();msg('🚐 Départ vers '+site(v).nom+' à '+fHeure(e.at)+' — le trajet compte dans tes heures');},
  /* 10/11 nuit : trajet inter-chantier entre deux journées — le gars sur SON pointage du jour (le soir après la fin, le matin après le début) */
  ptroute(v){const me=pers(S.me);const x=me&&ptDe(me.id,DATA.today);if(!x){msg('Commence d\'abord ta journée');return;}if(x.val.length||x.corr){msg('Déjà vu par ton chef : demande-lui d\'ajouter le trajet');return;}
    const [m,quand,de,vers]=String(v).split('|');const e={t:'route',at:DATA.today+'T'+DATA.now,quand:quand==='soir'?'soir':'matin',de:de||null,vers:vers||null};if(m==='non')e.non=true;else{e.min=Math.max(0,Math.min(ROUTE_MAX,+m||0));if(!e.min){msg('Durée du trajet ?');return;}}
    if(A.via&&A.via())e.via=A.via();x.events=x.events.filter(z=>z.t!=='route');x.events.push(e);savePointage(x);render();msg(e.non?'✓ Pas de trajet inter-chantier':'✓ Trajet inter-chantier de '+fMin(e.min)+' déclaré (payé à part)');},
  ptrouteno(){const me=pers(S.me);const x=me&&ptDe(me.id,DATA.today);if(!x)return;if(x.val.length||x.corr){msg('Déjà vu par ton chef : demande-lui de corriger');return;}x.events=x.events.filter(z=>z.t!=='route');savePointage(x);render();},
  /* … et le chef / conducteur, depuis « Pointages à valider » (anomalie « trajet inter-chantier non déclaré ») */
  ptroutechef(v){const me=pers(S.me);if(!me||!can(me,'pointage.validate')){msg('Réservé au chef / conducteur');return;}const parts=String(v).split('|');const x=ptParId(parts[0]+'|'+parts[1]);if(!x)return;
    const [m,quand,de,vers]=parts.slice(2);const st=(x.events||[]).find(z=>z.t==='start');const e={t:'route',at:st?st.at:x.d+'T07:00',quand:quand==='soir'?'soir':'matin',de:de||null,vers:vers||null,by:me.id,le:DATA.today+'T'+DATA.now};if(m==='non')e.non=true;else{e.min=Math.max(0,Math.min(ROUTE_MAX,+m||0));if(!e.min){msg('Durée du trajet ?');return;}}
    if(A.via&&A.via())e.via=A.via();x.events=x.events.filter(z=>z.t!=='route');x.events.push(e);x.events.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);savePointage(x);render();msg(e.non?'✓ Pas de trajet inter-chantier pour '+pers(x.p).prenom:'✓ Trajet de '+fMin(e.min)+' ajouté pour '+pers(x.p).prenom+' (payé à part)');},
  tache(v){if(!DATA.taches)return;const t=DATA.taches[+v];if(t){t.fait=!t.fait;render()}},
  periode(v){S.per.mode=v;render()},
  pernav(v){const p=S.per;if(p.mode==='sem')p.k=Math.max(KMIN,Math.min(0,p.k+ +v));else{const ms=moisDispo(),i=Math.max(0,Math.min(ms.length-1,ms.indexOf(p.m)+ +v));p.m=ms[i]}render()},
  sem(v,el){S.semOpen[v]=el.getAttribute('aria-expanded')!=='true';render()},
  plansem(v){S.planSem=+v;S.planJour=null;render()},
  planjour(v){S.planJour=v;render()},
  entvue(v){S.entVue=v;render()},
  ancmois(v){S.ancM=String(v)==='0'?0:(+S.ancM||0)+(+v||0);render()}, /* 07/12 : mois des paliers d'ancienneté */
  fiche(v){S.fiche=v;render()},
  close(){S.fiche=null;render()},
  opensite(v){const [id,tab]=String(v).split('|');if(A.openSite)A.openSite(id,tab||undefined);},
  jour(v){S.open[v]=!S.open[v];render()},
  pephotos(v){const [pid,k,J1]=String(v||'').split('|');if(pid)photosModal(pid,k,J1||'');}, /* 09/12 (lot D) */
  valmode(v){S.valMode=v;S.corr=null;render()},
  pttous(v){S.ptTous=v==='1';render()}, /* 23/12 : administrateur aussi responsable : son secteur ou tous */
  valjour(v){if(!v)return;S.valJour=v;S.corr=null;render()},
  valpers(v){S.valPers=v;S.corr=null;render()},
  valider(v){const x=ptParId(v);if(!x)return;validerPt(x);render();msg('Pointage validé')},
  toutvalider(v){const l=v.split(',');let n=0;l.forEach(id=>{const x=ptParId(id);if(x){validerPt(x);n++}});render();msg(n+' pointage'+(n>1?'s':'')+' validé'+(n>1?'s':''))},
  corr(v){S.corr=v;render()},
  corrno(){S.corr=null;render()},
  corrok(v){
    const x=ptParId(v);if(!x)return;const g=k=>($id('eq-c-'+k)||{}).value||'';
    {const fm=document.querySelector('#eq-app .eq-corrform[data-pfx="eq-c-"]');if(fm&&fm.dataset.mode==='direct'){corrDirect(x);return;}} /* 07/12 (L5) : heures par chantier */
    const h0=g('h0'),h1=g('h1'),p0=g('p0'),pd=+g('pd')||0,m=g('m');const nuit=!!($id('eq-c-nuit')||{}).checked; /* 07/12 (L16) : fin le lendemain */
    if(!/^\d{2}:\d{2}$/.test(h0)||!/^\d{2}:\d{2}$/.test(h1)){msg('Indique le début et la fin');return}
    /* 07/12 : les heures en minutes depuis le début du jour ; de nuit, ce qui est avant l'heure de début est le lendemain (+ 24 h) — une journée de jour : comme avant */
    const H0=mOf(h0),H1=mOf(h1)+(nuit?1440:0),T=t=>{const mm=mOf(t);return nuit&&mm<H0?mm+1440:mm;},AT=mm=>atOfM(x.d,mm);
    if(H1<=H0){msg('La fin est avant le début : vérifie les heures (travail de nuit ? coche « 🌙 Fin le lendemain »)');return}if(H1-H0>=1440){msg('Plus de 24 h entre le début et la fin : vérifie les heures');return}
    const P0=pd?T(p0):NaN,R=pd?P0+pd:NaN,r=pd?hmOfM(R):'';if(pd&&(!/^\d{2}:\d{2}$/.test(p0)||!(P0>H0)||!(R<H1))){msg('La pause doit être entre le début et la fin');return}
    /* 19/11 soir : les trajets de la journée (champs absents de l'écran = rien ne change) — lus et contrôlés AVANT toute modification */
    const TJ=[];{const Tq=calc(x).trajets,hh=t=>t?String(t).slice(-5):'',okH=t=>/^\d{2}:\d{2}$/.test(t);
      for(let i=0;i<=Tq.length;i++){const ea=$id('eq-c-t'+i+'a');if(!ea)continue;const a=ea.value||'',b=g('t'+i+'b'),sv=g('t'+i+'s'),q=Tq[i]||null;
        if(!q){if(!a&&!b&&!sv)continue;if(!okH(a)||!okH(b)||!sv){msg('Trajet à ajouter : indique le départ, l\'arrivée et le chantier d\'arrivée');return}TJ.push({add:true,a,b,sv});continue;}
        const a0=hh(q.at),b0=q.ev1?hh(q.fin):'',s0=q.vers||'';if(($id('eq-c-t'+i+'x')||{}).checked){TJ.push({rm:true,q,a:a0,b:b0});continue;}
        if(a===a0&&b===b0&&sv===s0)continue; /* pas touché : on n'y regarde pas */
        if(!okH(a)||!okH(b)){msg('Trajet : indique l\'heure de départ et l\'heure d\'arrivée');return}TJ.push({q,a,b,sv,a0,b0,s0});}
      const tous=Tq.map(q=>{const k=TJ.find(z=>z.q===q);return k?(k.rm?null:{a:k.a,b:k.b,touche:true}):(q.ev1?{a:hh(q.at),b:hh(q.fin)}:null);}).filter(Boolean).concat(TJ.filter(z=>z.add).map(z=>({a:z.a,b:z.b,touche:true})));
      for(const k of tous){if(!k.touche&&!(pd&&(p0!==pointeDe(x).p0||pd!==pointeDe(x).pd)))continue;const A1=T(k.a),B1=T(k.b);
        if(k.touche){if(B1<=A1){msg('Trajet : l\'arrivée doit être après le départ');return}if(A1<=H0||B1>=H1){msg('Trajet : il doit être dans la journée, après le début et avant la fin');return}
          if(tous.some(o=>o!==k&&A1<=T(o.b)&&T(o.a)<=B1)){msg('Deux trajets se chevauchent ou se touchent : décale d\'une minute');return}}
        if(pd&&!(R<A1||B1<P0||(A1<P0&&R<B1))){msg('La pause et un trajet se chevauchent ou se touchent : décale d\'une minute');return}} }
    const P=pointeDe(x),chg=[];
    if(h0!==P.h0){const e=x.events.filter(e=>e.t==='start').pop();if(e)e.at=x.d+'T'+h0;else x.events.push({t:'start',at:x.d+'T'+h0});chg.push('début '+h0+(P.h0?' au lieu de '+P.h0:''));}
    {const e=x.events.filter(e=>e.t==='end').pop();const nv=AT(H1);const meme=!!e&&String(e.at).slice(0,10)===nv.slice(0,10)&&String(e.at).slice(11,16)===h1; /* 07/12 : la fin compare aussi le jour (de nuit : le lendemain) */
      if(!meme){const avL=!!e&&String(e.at).slice(0,10)>x.d;if(e){e.at=nv;delete e.late;}else x.events.push({t:'end',at:nv});chg.push('fin '+h1+(nuit?' le lendemain':'')+(P.h1?' au lieu de '+P.h1+(avL?' le lendemain':''):' (manquante)'));}}
    if(pd){if(p0!==P.p0||pd!==P.pd){const pa=x.events.filter(e=>e.t==='pause').pop();const rs=pa?x.events.find(e=>e.t==='resume'&&e.at>pa.at):null;if(pa)pa.at=AT(P0);else x.events.push({t:'pause',at:AT(P0)});if(rs)rs.at=AT(R);else x.events.push({t:'resume',at:AT(R)});chg.push('pause '+p0+' → '+r+(P.p0?' au lieu de '+P.p0+(P.pd?' ('+fDuree(P.pd)+')':''):' (non pointée)'));}}
    else if(P.p0){x.events=x.events.filter(e=>e.t!=='pause'&&e.t!=='resume');chg.push('pause retirée (pointée '+P.p0+')');}
    const at=DATA.today+'T'+DATA.now;
    { /* 19/11 : le chantier et le trajet inter-chantier se corrigent aussi (champs absents de l'écran = rien ne change) */ const elS=$id('eq-c-site'),elR=$id('eq-c-rt');
      if(elS&&elS.value&&elS.value!==(x.site||'')){chg.push('chantier '+site(elS.value).nom+(x.site?' au lieu de '+site(x.site).nom:' (aucun chantier pointé)'));x.site=elS.value;}
      if(elR){const t=setRouteChef(x,+elR.value||0,S.me,at);if(t)chg.push(t);} }
    TJ.forEach(k=>{const lab=(a,b,sv)=>a+' → '+b+(sv?' vers '+site(sv).nom:'');
      if(k.add){x.events.push({t:'leave',at:AT(T(k.a)),vers:k.sv,by:S.me},{t:'arrive',at:AT(T(k.b)),site:k.sv,by:S.me});chg.push('trajet '+lab(k.a,k.b,k.sv)+' (ajouté)');return;}
      const q=k.q;if(k.rm){x.events=x.events.filter(e=>e!==q.ev0&&e!==q.ev1);chg.push('trajet '+k.a+(k.b?' → '+k.b:'')+' retiré');return;}
      q.ev0.at=AT(T(k.a));let e1=q.ev1;if(e1)e1.at=AT(T(k.b));else{e1={t:'arrive',at:AT(T(k.b)),by:S.me};x.events.push(e1);}
      delete q.ev0.auto;if(k.sv){q.ev0.vers=k.sv;e1.site=k.sv;delete q.ev0.libre;}else{delete q.ev0.vers;delete e1.site;q.ev0.libre=true;}
      chg.push('trajet '+lab(k.a,k.b,k.sv)+' au lieu de '+k.a0+' → '+(k.b0||'arrivée non pointée')+(k.s0!==k.sv?(k.s0?' vers '+site(k.s0).nom:' (chantier à préciser)'):''));});
    if(!chg.length){msg('Rien à corriger : les heures, le chantier et les trajets sont ceux pointés');return}
    x.events.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);
    const prev=x.corr?Object.assign({},x.corr):null;if(prev)delete prev.hist;const hist=x.corr?(x.corr.hist||[]).concat([prev]).slice(-10):[]; /* trace : qui a corrigé, quand ; les corrections d'avant sont gardées */
    x.status='corrige';x.corr=Object.assign({t:'jour',heure:h0+' → '+h1+(nuit?' (le lendemain)':''),chg,avant:P,apres:Object.assign({h0,h1,p0:pd?p0:'',pd},nuit?{nuit:true}:{}),motif:m,by:S.me,at},hist.length?{hist}:{});if(!x.val.some(v=>v.by===S.me)){const v2={by:S.me,at};if(A.via&&A.via())v2.via=A.via();x.val.push(v2);}savePointage(x);
    S.corr=null;render();msg('Pointage corrigé et validé'+(chg.length>1?' ('+chg.length+' changements)':''));
  },
  demande(v){if(!DATA.demandes)return;const [id,e]=v.split('|');const d=DATA.demandes.find(d=>d.id===id);if(d){d.etat=e;render()}},
  edit(){S.edit=!S.edit;render()},
  editok(){const me=pers(S.me);const g=k=>{const i=$id('eq-urg-'+k);return i?i.value.trim():''};const u={nom:g('nom'),lien:g('lien'),tel:g('tel')};
    if(!u.nom&&!u.tel){msg('Indique au moins un nom et un téléphone');return}
    savePeoplePart(me.id,'urgence',u);S.edit=false;render();msg('Contact d\'urgence enregistré')},
  habf(v){S.habF=v;render()},
  ffam(v){S.fFam=v;render()},
  binome(v){if(!DATA.equipes)return;const [t,s]=v.split('|');let b=binome(t,DATA.today);
    if(!b){b={d:DATA.today,tuyauteur:t,soudeurs:[]};DATA.equipes.push(b)}
    b.soudeurs=b.soudeurs.includes(s)?b.soudeurs.filter(x=>x!==s):b.soudeurs.concat(s);render()},
  av(v){const patch=AVA[+v];if(!patch)return;avApply(pers(S.me),patch);render()},
  avhasard(){const me=pers(S.me);let g=avMe(me).groupes;const pioche=l=>l[Math.floor(Math.random()*l.length)];
    ['peaux','couleurs','coiffures','barbes','lunettes','fonds','hauts','bas','chaussures','coiffes'].forEach(k=>{if(g[k]&&g[k].length)avApply(me,pioche(g[k]).patch)});
    g=avMe(me).groupes;['hautTeintes','basTeintes','chaussuresTeintes'].forEach(k=>{if(g[k]&&g[k].length)avApply(me,pioche(g[k]).patch)});render()},
  avreinit(){const me=pers(S.me);DATA.avatars[me.id]={};AVM={};savePeoplePart(me.id,'avatar',null);render();msg('Avatar réinitialisé (le poste est conservé)')},
  /* planning équipe */
  plweek(v){S.plWeek=Math.max(-8,Math.min(8,+v));S.plSel=null;S.plEdit=null;render()},
  plsel(v){S.plSel=S.plSel===v?null:v;S.plEdit=null;render()},
  plenc(){S.plEnc=!S.plEnc;if(!S.plEnc&&S.plPoste==='enc')S.plPoste='';render()},
  gdx(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'planning.edit')||accueilType(me)==='rh'||me.admin)){msg('Réservé à l\'encadrement');return;}const [pid,wk,mode]=String(v).split('|');const id=pid+'|'+wk;const demo=!String(pid).includes('@');
    if(mode==='reset')regSet('gdx',id,{deleted:true,detente:null},demo?{local:true}:undefined);else regSet('gdx',id,{p:pid,week:wk,detente:mode==='1',by:nomC(me),at:new Date().toISOString(),deleted:null},demo?{local:true}:undefined);render();msg(mode==='reset'?'Exception retirée — cycle normal':mode==='1'?'🏠 Détente cette semaine pour '+nomC(pers(pid)):'✗ Pas de détente cette semaine pour '+nomC(pers(pid)))},
  adr(v){if(viewing()){viewOnly();return;}S.adrEdit=v||null;render()},
  adrok(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!can(me,'dossier.edit')){msg('Réservé aux RH / bureau');return;}const g=k=>{const i=$id('adr-'+k);return i?i.value.trim():'';};const a={voie:g('voie'),cp:g('cp'),ville:g('ville')};if(!a.ville){msg('La ville au moins (grands déplacements)');return;}savePeoplePart(v,'adresse',a);S.adrEdit=null;render();msg('✓ Adresse enregistrée')},
  peweek(v){S.peWeek=+v;S.peDay=null;render()},
  pejour(v){S.peDay=/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:null;render()}, /* 04/12 (Ethan : « avec l'option de zoomer sur une journée ») */
  parcseg(v){S.parcSeg=v;render()},
  accnew(){if(viewing()){viewOnly();return;}accidentForm(pers(S.me))},
  acctraite(v){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'qse.manage')||accueilType(me)==='rh'||accueilType(me)==='direction'||me.admin)){msg('Réservé à la RH / direction / QSE');return;}const x=regGet('accident',v);if(!x)return;regSet('accident',v,{status:'traite',traitePar:nomC(me),traiteAt:new Date().toISOString()},String(me.id).includes('@')?undefined:{local:true});render();msg('✓ Déclaration marquée traitée')},
  infonew(){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!infoPub(me)){msg('Publier une info : réservé à la communication, à la direction et aux responsables d\'exploitation');return;}infoNew(me)},
  presedit(){if(viewing()){viewOnly();return;}presentationEdit(pers(S.me))},
  agweek(v){S.agWeek=+v;S.agNew=null;render()},
  agday(v){const el=$id('ag-d-'+v);if(!el)return;el.scrollIntoView({block:'start',behavior:'smooth'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),900)},
  agics1(v){const me=pers(S.me);const e=agAll(me).find(x=>x.id===v);if(!e)return;const txt=agIcs(me,[e.d],{only:v});try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar;charset=utf-8'}));a.download='TRACE_rdv_'+e.d+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}catch(x){console.warn(x);}S.agLastIcs=txt;msg('⬇ Rendez-vous exporté (.ics) — ouvre le fichier : il s\'ajoute dans ton Outlook')}, /* 13/10 : TRACÉ → Outlook, un rendez-vous à la fois */
  aglink(){if(viewing()){viewOnly();return;}const me=pers(S.me);const cur=((PEOPLE[me.id]||{}).outlook||{}).ics||'';const u=prompt('Lien ICS de ton calendrier Outlook publié (commence par https://outlook.office365.com/owa/calendar/… et finit par .ics) :',cur);if(u===null)return;const url=String(u).trim();if(!/^https:\/\/.+\.ics(\?.*)?$/i.test(url)&&!/^webcal:/i.test(url)){msg('Ce n\'est pas un lien de calendrier (.ics)');return;}savePeoplePart(me.id,'outlook',Object.assign({},(PEOPLE[me.id]||{}).outlook,{ics:url.replace(/^webcal:/i,'https:'),at:new Date().toISOString()}));render();msg('🔗 Lien enregistré — synchro…');setTimeout(()=>agSync(me,false),900)},
  agunlink(){if(viewing()){viewOnly();return;}const me=pers(S.me);if(!confirm('Délier Outlook ? Les rendez-vous déjà importés restent.'))return;savePeoplePart(me.id,'outlook',null);render()},
  agsync(){if(viewing()){viewOnly();return;}agSync(pers(S.me),false)},
  agnew(v){if(viewing()){viewOnly();return;}S.agNew={d:v};render();setTimeout(()=>{const f=$id('ag-form');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'});},50)},
  agx(){S.agNew=null;render()},
  agok(v){if(viewing()){viewOnly();return;}const me=pers(S.me);const g=k=>{const i=$id('ag-'+k);return i?i.value.trim():'';};const e={d:v,type:g('type')||'autre',site:g('site')||null,title:g('title'),h0:g('h0'),h1:g('h1'),note:g('note')};if(e.h1&&e.h0&&e.h1<e.h0){const x=e.h0;e.h0=e.h1;e.h1=x;}agSave(me,e);S.agNew=null;render();msg('✓ Ajouté à ta semaine'+(e.site?' · '+site(e.site).nom:''))},
  agrm(v){if(viewing()){viewOnly();return;}const me=pers(S.me);regSet('agenda',me.id+'|'+v,{deleted:true,deletedAt:new Date().toISOString()},String(me.id).includes('@')?undefined:{local:true});render()},
  agics(v){const me=pers(S.me);const js=semaineDe(+v||0);const txt=agIcs(me,js);try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar;charset=utf-8'}));a.download='TRACE_semaine_'+numSemaine(js[0])+'_'+(me.prenom||'')+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}catch(e){console.warn(e);}S.agLastIcs=txt;msg('⬇ Semaine '+numSemaine(js[0])+' exportée (.ics) — ouvre le fichier dans Outlook')},
  plnew(){if(viewing()){viewOnly();return;}S.plNew=S.plNew?null:{};render();setTimeout(()=>{const i=$id('pn-prenom');if(i)i.focus();},50)},
  plnewx(){S.plNew=null;render()},
  async plnewok(){if(viewing()){viewOnly();return;}const me=pers(S.me);const d=plNewRead();S.plNew=Object.assign({},d);const r=await provCreate(d,me);if(r.error){S.plNew.err=r.error;render();return;}
    S.plNew=null;DATA=buildData();S.plPoste='';S.plQ='';if($id('pi-q')){S.plSel=null;S.pi={wk:weekKey(semaineDe(S.plWeek||0)[0]),open:true,who:[r.key],site:null,days:null,team:null,leave:false,edit:false};render();setTimeout(()=>{const el=$id('pi-panel');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'});},30);msg(r.where==='acces'?'✓ Accès créé : '+d.prenom+' '+d.nom+' ('+d.email+') — choisis son chantier':'✓ '+d.prenom+' '+d.nom+' créé'+(d.email?' — un administrateur finalise son accès':' — sans e-mail : un administrateur devra finaliser son accès')+' · choisis son chantier');return;} /* 01/11 soir : planning unique → panneau « Placer » ouvert sur elle */S.plSel=r.key;render();msg(r.where==='acces'?'✓ Accès créé : '+d.prenom+' '+d.nom+' se connecte avec '+d.email+' — touche un chantier pour le placer':'✓ '+d.prenom+' '+d.nom+' est dans « À placer » — touche un chantier. '+(d.email?'Un administrateur finalise son accès ('+d.email+').':'Sans e-mail : un administrateur devra finaliser son accès.'));},
  plposte(v){S.plPoste=v||'';render();const q=$id('pl-q');if(q&&S.plQ)plFilterTray(S.plQ)},
  plteam(v){const [site,t]=v.split('|');S.plTeamOf=S.plTeamOf||{};S.plTeamOf[site]=t||'';render()},
  plsetteam(v){const [key,site,t]=v.split('|');const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);const o=Object.assign({},((PLANNING[wk]||{}).aff||{})[key]||{});if(t)o['eq:'+site]=t;else delete o['eq:'+site];savePlanning(wk,{[key]:Object.keys(o).length?o:null});render();msg(t?pers(key).prenom+' → équipe '+t:pers(key).prenom+' : sans équipe')},
  plstrict(){const me=pers(S.me);if(!me.admin)return;const strict=!PL_RULES.strict;savePlanningRules({strict}).then(ok=>{render();if(ok)msg(strict?'Règle stricte : un opérateur qui n\'est pas placé ne peut ouvrir aucun chantier':'Règle souple : un opérateur qui n\'est pas placé voit tous les chantiers')})},
  pledit(v){S.plEdit=S.plEdit===v?null:v;S.plSel=null;render()},
  plput(site){const key=S.plSel;if(!key)return;const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);const o=Object.assign({},((PLANNING[wk]||{}).aff||{})[key]||{});const fd=js.filter(d=>!(o[d]||[]).length);
    if(!fd.length&&!js.some(d=>(o[d]||[]).includes(site))){S.plSplit={key,site};S.plSel=null;render();msg(pers(key).prenom+' est déjà placé'+(pers(key).genre==='femme'?'e':'')+' toute la semaine : coche les jours pour ce chantier (ils s\'ajoutent à l\'autre chantier)');return;} /* 10/10 (Ethan) : un gars sur deux chantiers dans sa semaine → on choisit les jours (déplacés, ou en plus pour un chef en autonomie) */
    if(!fd.length){S.plEdit=key+'|'+site;S.plSel=null;render();msg('Déjà sur ce chantier : règle ses jours');return;} /* jamais écraser le reste de sa semaine */
    fd.forEach(d=>{o[d]=[site];}); /* ③ : ne remplit que les jours libres */const tt=(S.plTeamOf||{})[site];if(tt)o['eq:'+site]=tt;savePlanning(wk,{[key]:o});S.plSel=null;const p=pers(key),c=site_(site);if(!secteurDe(p)&&c.secteur&&String(key).includes('@'))savePeoplePart(key,'secteur',c.secteur); /* premier placement : la personne est rattachée au secteur du chantier */render();msg(p.prenom+' placé'+(p.genre==='femme'?'e':'')+' sur '+c.nom+(js.every(d=>(o[d]||[]).includes(site))?' toute la semaine':' : '+js.filter(d=>(o[d]||[]).includes(site)).map(d=>fJour(d).slice(0,4)).join(', ')))},
  plsplit(v){S.plSplit=null;S.plEdit=null;render()},
  plvue(v){S.plVue=v==='grille'?'grille':'chantiers';S.plSel=null;S.plEdit=null;render()}, /* 24/11 : vue « Grille : les gars × les jours » */
  plcell(v){const i=v.indexOf('|');plCellModal(v.slice(0,i),v.slice(i+1));},
  plcellvoir(v){const i=v.indexOf('|');const p=pers(v.slice(0,i));const d=v.slice(i+1);const ids=planDe(v.slice(0,i),d);msg((p?p.prenom:'')+' · '+fJour(d)+' : '+(ids.length?ids.map(id=>site_(id).nom).join(' + '):'libre'));},
  plcellok(v){const me=pers(S.me);if(!(can(me,'planning.edit')||me.admin)){msg('Réservé à qui fait le planning');return;}const [key,d,site]=v.split('|');const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);if(!js.includes(d))return;
    const o=Object.assign({},((PLANNING[wk]||{}).aff||{})[key]||{});const sem=!!($id('pg-sem')&&$id('pg-sem').checked);
    if(site){o[d]=[site];if(sem)js.forEach(x=>{if(x!==d&&!(o[x]||[]).length&&!isFerie(x)&&!absDe(key,x))o[x]=[site];});const p=pers(key),c=site_(site);if(p&&!secteurDe(p)&&c.secteur&&String(key).includes('@'))savePeoplePart(key,'secteur',c.secteur);}
    else{delete o[d];Object.keys(o).filter(k=>k.startsWith('eq:')).forEach(k=>{const id=k.slice(3);if(!js.some(x=>(o[x]||[]).includes(id)))delete o[k];});}
    savePlanning(wk,{[key]:Object.keys(o).length?o:null});A.closeModal();render();const p=pers(key);msg(site?(p?p.prenom:'')+' → '+site_(site).nom+(sem?' (et les jours libres)':' · '+fJour(d)):(p?p.prenom:'')+' : '+fJour(d)+' libéré');},
  plpub(v){const me=pers(S.me);if(!(can(me,'planning.edit')||me.admin)){msg('Réservé à qui fait le planning');return;}const [wk,sec]=v.split('|');const js=semaineDe(S.plWeek||0);if(weekKey(js[0])!==wk)return;const sect=sec==='*'?'':sec;const n=plSecteurGens(wk,js,sect).length;
    A.openModal(`<h3 style="margin-top:0">📣 Publier la semaine ${numSemaine(js[0])} · ${esc(plSectLab(sect))}</h3><div class="eq-s">${n} compagnon${n>1?'s':''} placé${n>1?'s':''}. Une fois publiée, chacun voit son chantier et son équipe de la semaine ; les changements suivants sont visibles tout de suite.</div>
      <div class="actions" style="margin-top:10px"><button class="btn primary block" data-act="plpubok" data-v="${wk}|${sec}">📣 Publier</button><button class="btn block" data-close>Pas encore</button></div>`);modalActs();},
  plpubok(v){const me=pers(S.me);if(!(can(me,'planning.edit')||me.admin)){msg('Réservé à qui fait le planning');return;}const [wk,sec]=v.split('|');const js=semaineDe(S.plWeek||0);const sect=sec==='*'?'':sec;
    regSet('planpub',wk+'|'+(sec||'*'),{wk,sect:sec||'*',at:new Date().toISOString(),by:nomC(me),n:plSecteurGens(wk,js,sect).length});A.closeModal();DATA=null;render();msg('📣 Semaine '+numSemaine(js[0])+' publiée ('+plSectLab(sect)+') : chacun voit sa semaine');setTimeout(()=>{try{plMailModal(wk,sect);}catch(e){console.warn(e);}},250);},
  plunpub(v){const me=pers(S.me);if(!(can(me,'planning.edit')||me.admin)){msg('Réservé à qui fait le planning');return;}const [wk,sec]=v.split('|');if(!confirm('Retirer la publication ? Les compagnons ne verront plus cette semaine tant qu\'elle n\'est pas republiée.'))return;regDelete('planpub',wk+'|'+(sec||'*'));DATA=null;render();msg('Publication retirée');},
  plfull(v){const [wk,sec]=v.split('|');const js=semaineDe(S.plWeek||0);if(weekKey(js[0])!==wk){msg('Semaine changée : rouvre');return;}const h=plExportHTML(wk,js,sec==='*'?'':sec,{full:true});try{const w=window.open('','_blank');if(w){w.document.open();w.document.write(h);w.document.close();try{w.focus();}catch(e){}return;}}catch(e){}msg('Autorise l\'ouverture de fenêtres pour le plein écran');}, /* 09/12 soir (L22) : le planning en grand, sans lancer l'impression */
  plexport(v){const [wk,sec]=v.split('|');const js=semaineDe(S.plWeek||0);if(weekKey(js[0])!==wk){msg('Semaine changée : rouvre l\'export');return;}const h=plExportHTML(wk,js,sec==='*'?'':sec);try{const w=window.open('','_blank');if(w){w.document.open();w.document.write(h);w.document.close();setTimeout(()=>{try{w.focus();w.print();}catch(e){}},400);return;}}catch(e){}
    try{const b=new Blob([h],{type:'text/html'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Planning_S'+numSemaine(js[0])+'_'+(sec==='*'?'tous':sec)+'.html';document.body.appendChild(a);a.click();a.remove();}catch(e){msg('Export impossible sur cet appareil');}},
  plmail(v){const [wk,sec]=v.split('|');plMailModal(wk,sec==='*'?'':sec);},
  plcopymail(v){const [wk,sec]=v.split('|');const js=semaineDe(S.plWeek||0);const D2=plDest(wk,js,sec==='*'?'':sec);const t='À : '+D2.to.map(D2.mail).join('; ')+(D2.cc.length?'\nCc : '+D2.cc.map(D2.mail).join('; '):'');try{navigator.clipboard.writeText(t).then(()=>msg('Adresses copiées'),()=>msg(t.slice(0,140)));}catch(e){msg(t.slice(0,140));}},
  plpubregle(){const me=pers(S.me);if(!me.admin)return;const publier=PL_RULES.publier===false;savePlanningRules({publier}).then(ok=>{DATA=null;render();if(ok)msg(publier?'📣 Publication obligatoire : une semaine à venir est cachée aux compagnons tant qu\'elle n\'est pas publiée':'Publication libre : les compagnons voient le planning dès qu\'il est fait');});},
  pladd(v){plDayToggle(v)},
  plday(v){plDayToggle(v)},
  plrm(v){const [key,site]=v.split('|');const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);const o=Object.assign({},((PLANNING[wk]||{}).aff||{})[key]||{});js.forEach(d=>{if(o[d]){o[d]=o[d].filter(x=>x!==site);if(!o[d].length)delete o[d];}});delete o['eq:'+site];savePlanning(wk,{[key]:Object.keys(o).length?o:null});S.plEdit=null;render()},
  plcopy(wk){const js=semaineDe(S.plWeek||0),jp=semaineDe((S.plWeek||0)-1),wp=weekKey(jp[0]);const prev=(PLANNING[wp]||{}).aff||{},cur=(PLANNING[wk]||{}).aff||{};const patch={};let n=0;
    plGens().forEach(p=>{if(cur[p.id]&&Object.keys(cur[p.id]).some(d=>js.includes(d)))return;const o=prev[p.id];if(!o)return;const nv={};jp.forEach((d,i)=>{if(o[d]&&o[d].length&&!isFerie(js[i]) /* 31/10 (lot PI) : pas de copie sur un jour férié */)nv[js[i]]=o[d].slice();});if(Object.keys(nv).length){Object.keys(o).filter(k=>k.startsWith('eq:')).forEach(k=>{nv[k]=o[k];}); /* l'équipe suit */patch[p.id]=Object.assign({},cur[p.id]||{},nv);n++;}});
    if(!n){msg('Rien à reprendre : la semaine passée est vide ou tout le monde est déjà placé');return}savePlanning(wk,patch);render();msg(n+' personne'+(n>1?'s':'')+' reprise'+(n>1?'s':'')+' de la semaine passée')},
  sim(v){msg('Pas encore branché : '+v)},
  pi(v,el){const me=pers(S.me);if(me)piAct(v,el,me,piX());}, /* 31/10 (lot PI) : planning simplifié, production (jour / semaine, A4), fin indiquée après coup, journée saisie — les écritures vérifient « vue seule » dans pilotage.js */
  ptunend(){const me=pers(S.me);const x=me&&ptDe(me.id,DATA.today);if(!x)return;if(x.val.length||x.corr){msg('Déjà vu par ton chef : demande-lui de corriger');return;}const i=x.events.map(e=>e.t).lastIndexOf('end');if(i<0)return;x.events.splice(i,1);savePointage(x);render();msg('↩ Fin annulée : ta journée continue');}, /* 31/10 (lot PI) : « Fin de journée » touché par erreur (avec des gants…) — tant que personne n'a validé */
  tel(){}
};
let bound=false;
// 👁 vue d'une autre personne (administrateur, « voir l'appli comme ») : on regarde, on ne modifie rien à sa place (pointage, avatar, contact, validation, planning)
const viewing=()=>{const a=A.current();return !!(a&&a.test);};
/* 10/10 : recherche dans « À placer » — filtre les cartes en place (nom, prénom, poste ; accents ignorés) */
function plFilterTray(q){const nq=norm(q).trim();const hit=c=>!nq||nq.split(/\s+/).every(w=>(c.dataset.q||'').includes(w));const tray=$id('pl-tray');let n=0;if(tray){[...tray.querySelectorAll('.eq-plchip')].forEach(c=>{const ok=hit(c);c.style.display=ok?'':'none';if(ok)n++;});const none=$id('pl-none');if(none)none.style.display=n?'none':'';}
  [...document.querySelectorAll('#eq-app .eq-plsite .eq-plchip')].forEach(c=>c.classList.toggle('dim',!!nq&&!hit(c))); /* sur les chantiers : les autres s'estompent, la personne cherchée ressort */}
const RW=new Set(['pointer','editok','av','avhasard','avreinit','valider','toutvalider','corrok','plput','plday','plrm','plcopy','plstrict','pladd','plsetteam','tache','demande','binome','ptunend','plcellok','plpubok','plunpub','plpubregle']); /* 24/11 : + grille et publication du planning */
function viewOnly(){const me=pers(S.me);msg('👁 Tu regardes la vue de '+(me.prenom||me.nom||'cette personne')+' : rien n\'est modifié à sa place. Reviens sur ton compte, ou passe en « ✍ Agir comme » depuis l\'accueil.');}
function bind(){if(bound)return;bound=true;
  document.addEventListener('click',e=>{const app=e.target.closest&&e.target.closest('#eq-app,#pt-hors');if(!app)return;{const cm=e.target.closest('[data-cmode]');if(cm){e.preventDefault();const f=cm.closest('.eq-corrform');if(f){f.dataset.mode=cm.dataset.cmode;f.querySelectorAll('[data-cmode]').forEach(b=>b.classList.toggle('active',b===cm));corrResMaj(f);}return;} /* 07/12 (L5) : façon de corriger, sans redessiner (ce qui est tapé reste) */
    const ca=e.target.closest('[data-cdadd]');if(ca){e.preventDefault();const pf=ca.dataset.cdadd;for(let i=0;i<4;i++){const r=document.getElementById(pf+'dr'+i);if(r&&r.hidden){r.hidden=false;if(i===3)ca.hidden=true;break;}}const f=ca.closest('.eq-corrform');if(f)corrResMaj(f);return;}}
    const dc=e.target.closest('[data-objday]');if(dc){e.preventDefault();dc.classList.toggle('active');if(!dc.parentElement.querySelector('.chip.active'))dc.classList.add('active');return;} /* jours du formulaire d'objectif : au moins un */const el=e.target.closest('[data-act]');if(!el)return;if(el.tagName==='A'&&el.dataset.act==='tel')return;if(RW.has(el.dataset.act)&&viewing()){e.preventDefault();viewOnly();return;}const f=ACT[el.dataset.act];if(f){e.preventDefault();if(!DATA)DATA=buildData(); /* 14/10 nuit : données invalidées (comptes / chantiers reçus) sans re-rendu → reconstruites avant l'action, sinon le clic plantait (DATA null) */MC_NAV=MC_NAV_ACTS.has(el.dataset.act);try{f(el.dataset.v,el);}finally{MC_NAV=false;}}});
  /* 13/10 : glisser à gauche / à droite sur le navigateur de semaine ou sur la zone qu'il pilote (.eq-wkzone) = semaine suivante / précédente */
  let swX=0,swY=0,swOn=false;document.addEventListener('touchstart',e=>{const z=e.target.closest&&e.target.closest('#eq-app .eq-wkswipe, #eq-app .eq-wkzone');swOn=!!z;if(!z)return;swX=e.touches[0].clientX;swY=e.touches[0].clientY;},{passive:true});
  document.addEventListener('touchend',e=>{if(!swOn)return;swOn=false;const t=e.changedTouches&&e.changedTouches[0];if(!t)return;const dx=t.clientX-swX,dy=t.clientY-swY;if(Math.abs(dx)<70||Math.abs(dy)>60||Math.abs(dx)<Math.abs(dy)*1.5)return;const nav=document.querySelector('#eq-app .eq-wknav');if(!nav)return;const f=ACT[nav.dataset.wknav];if(f)f(String((+nav.dataset.k||0)+(dx<0?1:-1)));},{passive:true});
  document.addEventListener('keydown',e=>{if(!ROOT||!document.contains(ROOT))return;if(e.key==='Enter'&&e.target.matches&&e.target.matches('#eq-app [role=button][data-act]'))e.target.click();if(e.key==='Escape'&&S.fiche)ACT.close();});
  const extIn=(e,type)=>{const xi=e.target&&e.target.dataset&&e.target.dataset.xin;if(!xi)return false;const me=pers(S.me);if(!me)return true;const i=xi.indexOf('|');const m=EXTS().find(y=>y.id===(i<0?xi:xi.slice(0,i)));if(m&&m.input)try{m.input(i<0?'':xi.slice(i+1),e.target,me,extCtx(me),type);}catch(x){console.warn(x);}return true;}; /* 14/10 nuit : champs des modules branchés (data-xin) */
  document.addEventListener('change',e=>{if(!e.target.closest||!e.target.closest('#eq-app,#pt-hors'))return;if(extIn(e,'change'))return;if(e.target.dataset&&e.target.dataset.cptimp!==undefined&&e.target.files){const f=e.target.files[0];e.target.value='';if(!f)return;if(viewing()){viewOnly();return;}cptImportFile(f);return;}if(e.target.dataset&&e.target.dataset.chg==='cptMois'){S.cptMois=e.target.value||null;if(S.cptImp&&S.cptImp.rows)S.cptImp=cptParse(S.cptImp.rows,S.cptImp.src);render();return;} /* 13/10 (f) : compteurs d'heures — import */if(e.target.dataset&&e.target.dataset.gdpdf!==undefined&&e.target.files){const f=e.target.files[0];e.target.value='';if(!f)return;if(viewing()){viewOnly();return;}const me=pers(S.me);if(!(can(me,'dossier.edit')||can(me,'planning.edit')||me.admin)){msg('Réservé aux RH / encadrement');return;}gdPdfUpload(me,f);return;}if(e.target.dataset&&e.target.dataset.agimport!==undefined&&e.target.files){const f=e.target.files[0];e.target.value='';if(!f)return;const me=pers(S.me);if(viewing()){viewOnly();return;}const rd=new FileReader();rd.onload=()=>{const r=agImportIcs(me,rd.result);render();msg(r.err?'Import impossible : '+r.err:'✓ Outlook importé : '+r.n+' nouveau'+(r.n>1?'x':'')+(r.upd?' · '+r.upd+' mis à jour':'')+(r.n||r.upd?'':' — rien dans la période (semaine passée → 10 semaines)'));};rd.readAsText(f);return;} /* 12/10 : import Outlook (.ics) */if(e.target.dataset&&e.target.dataset.chg==='agWho'){S.agWho=e.target.value||null;S.agNew=null;render();return;}if(e.target.dataset&&e.target.dataset.chg==='gdPid'){S.gdPid=e.target.value||null;render();return;}if(e.target.dataset&&e.target.dataset.flphoto!==undefined&&e.target.files){const f=e.target.files[0];e.target.value='';const me=pers(S.me);if(viewing()){viewOnly();return;}flottePhoto(e.target.dataset.flphoto,f,can(me,'flotte.manage')||me.admin);return;} /* 13/10 : photo du vrai véhicule */if(e.target.dataset&&e.target.dataset.affile!==undefined&&e.target.files){const me=pers(S.me);affFiles(e.target.dataset.affile,e.target.files,affCtx(me),{open:e.target.dataset.afopen==='1'});e.target.value='';return;} /* 12/10 : dépôt de fichiers du DCE (zip, PDF) */if(e.target.id==='pn-type'){const w=$id('pn-agw');if(w)w.style.display=e.target.value==='interim'?'':'none';return;}const ds=e.target.dataset||{};if(ds.afdpgf!==undefined&&e.target.files){const f=e.target.files[0];e.target.value='';const me=pers(S.me);if(f&&me)dpgfFile(ds.afdpgf,f,affCtx(me));return;} /* 13/10 : DPGF du client (.xlsx / .csv) */if(ds.afin!==undefined||ds.afz!==undefined||ds.afc!==undefined||ds.afb!==undefined||ds.aff!==undefined||ds.afs!==undefined||ds.afzn!==undefined||ds.afcs!==undefined||ds.afq!==undefined||ds.afqr!==undefined||ds.afm!==undefined||ds.afdp!==undefined||ds.afx!==undefined||ds.afprix!==undefined||ds.afctrl!==undefined||ds.afpt!==undefined||ds.afdoc!==undefined||ds.afdm!==undefined){const me=pers(S.me);if(me)affInput(e.target,affCtx(me));return;}if(ds.flin!==undefined||ds.flf!==undefined){const me=pers(S.me);if(me)flotteInput(e.target,flCtx(me));return;}if(ds.cmdf!==undefined||ds.cmdl!==undefined||ds.cmdq!==undefined||ds.cmdmt!==undefined){const me=pers(S.me);if(me)cmdInput(e.target,cmdCtx(me));return;}const k=e.target.dataset&&e.target.dataset.chg;if(!k)return;
    if((k==='plfiche'||k==='plpers'||k==='avpays')&&viewing()){viewOnly();render();return;}
    if(k==='ptdest'||k==='ptarr'){if(viewing()){viewOnly();render();return;}ptDestSet(k,e.target.value);return}
    if(k==='ptrtde'||k==='ptrtvers'){const R=S.ptRt;if(R){R[k==='ptrtde'?'de':'vers']=e.target.value;if(!R.min&&R.de&&R.vers&&R.de!==R.vers){const km=kmEntre(R.de,R.vers);if(km)R.min=Math.max(15,Math.min(ROUTE_MAX,Math.round(km.min/15)*15));}render();}return} /* 23/12 : route entre deux chantiers */
    if(k==='ptsite'){if(viewing()){viewOnly();render();return;}const me=pers(S.me);const x=me&&ptDe(me.id,DATA.today);const v=e.target.value;if(x&&v&&!x.val.length&&!x.corr){x.site=v;S.ptAutre=false;savePointage(x);render();msg('📍 Ta journée est sur « '+site(v).nom+' »');}else render();return} /* 23/12 : pas le bon chantier, journée déjà commencée */ /* 19/11 soir : chantier d'arrivée d'un trajet */
    if(k==='perk'){S.per.k=+e.target.value;render();return}
    if(k==='perm'){S.per.m=e.target.value;render();return}
    if(k==='avpays'){if(e.target.value){const me=pers(S.me);avApply(me,{[avMe(me).bandanaCle]:e.target.value});render()}return}
    if(k==='plfiche'){const id=e.target.dataset.site,kk=e.target.dataset.k;if(A.saveSiteFiche)A.saveSiteFiche(id,{[kk]:e.target.value||null}).then(()=>render());return}
    if(k==='plpers'){const key=e.target.dataset.p,kk=e.target.dataset.k;savePeoplePart(key,kk,e.target.value||null);render();return}
    S[k]=e.target.value;render();});
  document.addEventListener('toggle',e=>{const t=e.target;if(!t||!t.dataset)return;if(t.dataset.gdnav)S.gdNav=t.open;if(t.dataset.gdaddr)S.gdAddrOpen=t.open;},true); /* 13/10 soir : navette / adresses à vérifier : ouvert ou fermé, gardé au re-rendu */
  document.addEventListener('input',e=>{{const fc=e.target.closest&&e.target.closest('.eq-corrform[data-pfx]');if(fc)corrResMaj(fc);} /* 04/12 : résultat de la journée corrigée, en direct */if(e.target.dataset&&e.target.dataset.ecart!==undefined){const el=$id(e.target.dataset.ecart);const pt=e.target.dataset.pointe||'';if(el)el.innerHTML=pt?'pointé '+esc(pt)+(e.target.value&&e.target.value!==pt?' · <b>'+ecartTxt(pt,e.target.value)+'</b>':''):'<span style="color:#9b2c22">rien de pointé</span>';return;} /* 10/11 : écart correction / pointé */if(e.target.closest&&e.target.closest('#eq-app,#pt-hors')&&extIn(e,'input'))return;if(e.target.id==='pl-q'){S.plQ=e.target.value;plFilterTray(S.plQ);return;}if(e.target.id==='pg-q'){S.plQ=e.target.value;pgFilter(S.plQ);return;}if(e.target.id==='pi-q'){S.plQ=e.target.value;piFilter(S.plQ);return;}if(e.target.id!=='eq-q')return;S.q=e.target.value;const l=$id('eq-annu-liste');if(l)l.innerHTML=listeEnt(pers(S.me));});
  document.addEventListener('dragstart',e=>{const el=e.target.closest&&e.target.closest('#eq-app [data-drag]');if(!el)return;S.plSel=el.dataset.drag;try{e.dataTransfer.setData('text/plain',el.dataset.drag);e.dataTransfer.effectAllowed='move';}catch(x){}el.classList.add('dragging');});
  document.addEventListener('dragend',e=>{const el=e.target.closest&&e.target.closest('#eq-app [data-drag]');if(el)el.classList.remove('dragging');});
  document.addEventListener('dragover',e=>{const z=e.target.closest&&e.target.closest('#eq-app [data-drop]');if(!z)return;e.preventDefault();z.classList.add('over');});
  document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('#eq-app [data-drop]');if(z)z.classList.remove('over');});
  document.addEventListener('drop',e=>{const z=e.target.closest&&e.target.closest('#eq-app [data-drop]');if(!z)return;e.preventDefault();if(viewing()){viewOnly();return;}const key=S.plSel||(e.dataTransfer&&e.dataTransfer.getData('text/plain'));if(!key)return;z.classList.remove('over');if(z.dataset.pidrop){S.plSel=null;const me=pers(S.me);if(me)piAct('drop|'+key+'|'+z.dataset.drop,null,me,piX());return;} /* 01/11 soir : planning unique */S.plSel=key;
    if(z.dataset.drop==='tray'){const js=semaineDe(S.plWeek||0),wk=weekKey(js[0]);const o=Object.assign({},((PLANNING[wk]||{}).aff||{})[key]||{});js.forEach(d=>{delete o[d];});savePlanning(wk,{[key]:Object.keys(o).length?o:null});S.plSel=null;render();}
    else ACT.plput(z.dataset.drop);});
  document.addEventListener('toggle',e=>{const d=e.target&&e.target.dataset&&e.target.dataset.det;if(d)S[d]=e.target.open;},true);
}
if(typeof document!=='undefined')bind(); /* 19/10 (assemblage DB) : chargé aussi par les tests Node via debours.js → pas de document hors navigateur */
