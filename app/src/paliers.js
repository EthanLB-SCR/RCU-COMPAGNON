// paliers.js — PALIERS D'ACCÈS AUX OPTIONS (30/10/2026, lot 2910h). Ethan : « un seul logiciel, pas deux versions : ceux qui n'ont accès qu'à la première livraison (V1,
// janvier) ne voient pas le reste ; le Sud-Ouest et moi testons toutes les options pendant un an ; fin 2027 on ouvre à tout le monde ; que ce soit facile de gérer qui voit quoi ».
// · Une OPTION = une clé (ci-dessous), rangée dans un groupe, avec son palier par défaut : « socle » (tout SCR) ou « labo » (testeurs).
// · Le PALIER d'une option et celui d'une PERSONNE se règlent dans l'appli (Administrateur → Options), pas dans le code : réglage partagé (app_settings « paliers »),
//   copie sur l'appareil. Une personne « labo » voit tout ; une personne « socle » ne voit que le socle, plus / moins ses options personnelles.
// · Interrupteur général `on` : tant qu'il est éteint, RIEN ne change (tout le monde voit tout, comme aujourd'hui) — on l'allume pour la livraison de janvier.
// · Ce qui est caché est caché à l'écran (onglets, tuiles, boutons) ; les droits d'écriture restent ceux des postes (acces.js). Caché n'est pas secret.
// · Règle de rigueur : toute nouveauté naît en « labo » ; un onglet ou une tuile sans clé connue n'est jamais caché (on ne casse pas l'existant), mais le test
//   unit_paliers le signale.
// · 23/12 (Ethan, Word du 23/12, V1 et V2 : « au final tout en Socle, pour tout le monde ; je verrai après si ce n'est pas prêt pour passer en Labo ») : TOUTES les options sont
//   en Socle d'office. L'interrupteur n'a plus à être touché : passer une option en Labo la cache tout de suite à qui n'est pas testeur. Un réglage préparé avant cette date
//   (version 1) ne compte plus que pour la liste des testeurs.
export const PALIERS={socle:'Socle — tout SCR',labo:'Labo — testeurs (Sud-Ouest)'};
export const GROUPES={chantier:'Chantier',pilotage:'Pilotage',commerce:'Commerce',affaire:'Affaire',affaires:'Commerce',flotte:'Flotte',magasin:'Magasin',compagnon:'Compagnon',equipe:'Équipe',transverse:'Sans module',
  /* anciens groupes (jusqu'au 30/10) : toujours acceptés, rangés dans leur module à l'écran */ equipes:'Pilotage',secu:'Sans module',scr:'Équipe',moi:'Compagnon'};
/* 31/10 (Ethan : « la réorganisation éventuelle des options par module ») : l'écran 🧪 Options range les options par MODULE (charte « Tracé ») — Chantier, Pilotage,
   Affaires, Flotte, Magasin, Compagnon, Équipe, puis ce qui n'a pas de module (Conversation… : transverse) ; un groupe inconnu tombe dans « Autres ». */
export const MOD_ORDER=['chantier','pilotage','commerce','affaire','flotte','magasin','compagnon','equipe','transverse','autres']; /* 31/10 : Affaires → Commerce ; + Affaire (suivi financier) */
export const MOD_LABEL={chantier:'Tracé Chantier',pilotage:'Tracé Pilotage',commerce:'Tracé Commerce',affaire:'Tracé Affaire',flotte:'Tracé Flotte',magasin:'Tracé Magasin',compagnon:'Tracé Compagnon',equipe:'Tracé Équipe',transverse:'Sans module (transverse)',autres:'Autres'};
const GROUPE_MODULE={equipes:'pilotage',secu:'transverse',scr:'equipe',moi:'compagnon',affaires:'commerce'};
const FEAT_MODULE={commerce:'commerce',parc:'flotte',magasin:'magasin',frais:'pilotage',comptechantier:'affaire'}; /* 10/12 : les notes de frais se valident dans Pilotage (plus dans Affaire) */ /* 31/10 : notes de frais et compte chantier = module Affaire (suivi financier) */ // anciennes options du groupe « SCR, Commerce, Parc »
// [clé, libellé, groupe, palier par défaut, ce que ça cache]
export const FEATURES=[
 ['bouclage','Détection d\'humidité','chantier','socle','onglet Détection d\'humidité : mesures, localisation de défaut, bouclages temporaires'],
 ['hydro','Hydraulique','chantier','socle','onglet Hydraulique : essais, bornes incendie, procès-verbaux, calendrier'],
 ['stock','Stock du chantier','chantier','socle','onglet Fournitures et stock : recevoir un camion, les zones et le stock, les prélèvements, la vérification'],
 ['fourniture','Commandes fournisseur','chantier','socle','onglet Fournitures et stock : le besoin, la commande du fournisseur, les écarts, les camions à prévoir'],
 ['phasage','Phasage','chantier','socle','onglet Phasage : phases, planning du chantier, marché'],
 ['modifs','Modifications / TS','chantier','socle','onglet Modifications : comparaison marché / réel, modifications déclarées (TS) pointées sur le plan, partie Modifications du DOE'],
 ['points','Points de contrôle','chantier','socle','onglet Points de contrôle : vannes, purges, vidanges, sous-stations, raccordements — état et photos datées'],
 ['conv','Conversation','chantier','socle','onglet Conversation : messages, notes sur le plan, tâches'],
 ['qse','QSE du chantier','chantier','socle','onglet QSE : quarts d\'heure, accueils, émargements'],
 ['dossier','Dossier du chantier','chantier','socle','onglet Dossier : pièces obligatoires (DT / DICT, PPSPS, voirie, habilitations, plans d’exé), lien vers le Drive du chantier'],
 ['export','DOE et exports','chantier','socle','onglet DOE et exports : carnet de soudage, plan, maquette, lien du plan interactif, zip DOE'],
 ['mutu','Chantier partagé par affaire','chantier','socle','rattacher une seconde affaire à un chantier, dossiers séparés par affaire'],
 ['planning','Planning des équipes','pilotage','socle','Pilotage → Planning de la semaine, Ma semaine'],
 ['objectifs','Objectifs des équipes','pilotage','socle','Pilotage → Objectifs du jour par équipe'],
 ['production','Production par équipe','pilotage','socle','Pilotage → heures et production, rapport de semaine'],
 ['tutos','Tutoriels','transverse','socle','tutoriel de chaque module et de chaque option, la 1re fois qu\'on y entre ; « ? » pour le revoir ; 📚 Tous les tutoriels'], /* 31/10 (lot MO) */
 ['accident','Déclaration d\'accident','transverse','socle','Pilotage → Sécurité : déclarer un accident / presque-accident'],
 ['commerce','Commerce','commerce','socle','module Commerce : affaires à l\'étude, DCE, chiffrage, mémoire technique, DPGF, offre, situations'],
 ['parc','Parc / véhicules','scr','socle','onglet Parc : flotte, réception et restitution de véhicule, Moi → Mon véhicule'],
 ['magasin','Magasin et matériel','scr','socle','demandes de matériel, préparation, stock du dépôt'],
 ['frais','Notes de frais','affaire','socle','Moi → Mes notes de frais, validation des notes'],
 ['plansexe','Plans d\'exécution','chantier','socle','Dossier → plans d\'exé (planches, indices, zones), « 📄 Plan d\'exé » des fiches soudure, « 📄 Mes plans » sur le plan, calque Plans d\'exé'], /* 31/10 (lot DX) */
 ['planning_simple','Planning simplifié (semaine par chantier)','pilotage','socle','Pilotage → « Planning de la semaine » (qui est où chaque jour, placer en 3 touchers, copier la semaine dernière) ; « Demain : chantier X » dans Compagnon — sans elle : le planning détaillé comme avant'], /* 31/10 (lot PI) */
 ['prod_tableau','Production : tableau jour / semaine','pilotage','socle','Pilotage → Production par équipe → tableau par équipe (jour / semaine : soudures, manchons, ml, objectif vs réalisé, barres), chantiers comptés, impression A4 — sans elle : l\'écran d\'avant seul'], /* 31/10 (lot PI) */
 ['demandes','Demandes de matériel (sans magasin)','compagnon','socle','Accueil → Demander du matériel ; module Magasin : à préparer, prêtes, reliquats, et chacun ses demandes'], /* 31/10 (lot CC) */
 ['comptechantier','Compte chantier','affaire','socle','Bureau du chantier → 💶 : la fiche de l\'affaire du chantier, dans Tracé Affaire'], /* 31/10 (lot CC) */
 ['cadence','Cadence : heures débloquées par la production','compagnon','socle','Compagnon → Productions : carte « ⚡ Cadence » (heures débloquées par la production pointée, selon les cadences de la base de prix, face aux heures pointées ; détail du calcul), étincelles et paliers de l\'avatar calculés, Pilotage → Production par équipe : colonne « ⚡ Débloqué », Commerce → Base de prix : publier les cadences'], /* 16/11 (lot CA) */
 /* 23/12 : options qui n'avaient pas de réglage (Ethan : « tout en Socle, et je verrai après si ce n'est pas prêt pour passer en Labo ») */
 ['tranchees','Tranchées','chantier','socle','onglet Tranchées : réception et livraison avec le terrassier, PV, registre'],
 ['concepteur','Concepteur','chantier','socle','Tracé Concepteur : dessiner ou modifier le réseau (boutons « Concepteur », « Nouveau chantier », « Modifier le tracé »)'],
 ['affaire','Affaire : comptes et facturation','affaire','socle','module Affaire : reporting des chantiers, facturation du mois, débours'],
 ['bdc','Bons de commande','affaire','socle','bons de commande : en faire, valider, suivre (Pilotage, Affaire, Magasin)'],
 ['rh','Ressources humaines','equipe','socle','module RH : absences, navettes, grands déplacements, habilitations'],
];
export const FEAT_KEYS=FEATURES.map(f=>f[0]);
export const featDef=k=>FEATURES.find(f=>f[0]===k)||null;
// 31/10 (lot MO) : module d'une option (écran 🧪 Options) : son groupe s'il est un module ; sinon l'ancien groupe traduit ; inconnu → « autres »
export const featModule=f=>{const d=Array.isArray(f)?f:featDef(f);if(!d)return 'autres';if(FEAT_MODULE[d[0]])return FEAT_MODULE[d[0]];const g=d[2];if(MOD_ORDER.includes(g))return g;return GROUPE_MODULE[g]||'autres';};
// 31/10 : libellés aux noms des modules pour les options dont la ligne ci-dessus reste telle quelle (fin du registre : les lots parallèles y ajoutent leurs clés)
[['parc','Flotte de véhicules','module Flotte : véhicules, réception et restitution de véhicule, Compagnon → Mon véhicule'],['frais','Notes de frais','Compagnon → Mes notes de frais, validation des notes (Affaire)']].forEach(([k,l,d])=>{const f=featDef(k);if(f){f[1]=l;f[4]=d;}});
/* ── 31/10 (Ethan : « si les modules Magasin ou Flotte ne sont pas pris, ça ne doit pas apparaître ») : MODULES DE L'ENTREPRISE ──
   Réglage partagé app_settings « modules » {off:[…]} (Administrateur → 🏢 Entreprise), copie sur l'appareil. Un module que l'entreprise n'a pas pris disparaît PARTOUT :
   son onglet, sa ligne du menu des modules et toutes ses options, y compris leurs accès depuis un autre module (ex. véhicules dans Pilotage) — interrupteur des
   paliers éteint ou allumé. Chantier, Compagnon et Équipe sont toujours là (marque.js : MODULES_OPTION). Par défaut : tout est pris (rien ne change). */
const MKEY='trace:modules';let MODOFF=new Set();try{const v=JSON.parse(localStorage.getItem(MKEY)||'null');if(v&&Array.isArray(v.off))MODOFF=new Set(v.off.filter(x=>typeof x==='string'));}catch(e){}
/* 09/12 soir (Ethan : « tout ce qui est flotte et qui touche au véhicule, on enlève pour le moment ; garder en mémoire mais plus rien dessus » ; « le magasin, on ne
   gère que les demandes et le suivi des demandes, pas le magasin en lui-même pour l'instant ») : Flotte et Magasin MASQUÉS pour tout le monde, quel que soit le réglage
   de l'entreprise — code et données gardés ; les demandes de matériel restent (option « demandes » : Compagnon → Mes demandes, Pilotage → Demandes de matériel,
   sans magasin). localStorage 'trace:modAll' = '1' les ré-affiche sur un appareil (essais). */
export const MOD_MASK=['flotte','magasin'];
export const moduleMasked=m=>{try{if(localStorage.getItem('trace:modAll')==='1')return false;}catch(e){}return MOD_MASK.includes(m);};
export const moduleOn=m=>!m||(!MODOFF.has(m)&&!moduleMasked(m));
/* 10/12 (Ethan, Word du 09/12 soir, L12 : « le magasin doit quand même exister pour la réception des commandes, les déclarer prêtes, suivre les reliquats — mais pas
   de stock ») : le module Magasin complet (stock, inventaire, mouvements, catalogue) reste masqué ; l'onglet Magasin revient SANS STOCK (demandes.js : demandes,
   réceptions des bons de commande, reliquats) pour le référent magasin et l'administrateur — sauf si l'entreprise n'a pas pris le module */
export const magLite=()=>!MODOFF.has('magasin'); /* 23/12 : vaut pour qui n'a pas le magasin complet (option « magasin ») — masqué, ou en Labo */
export const modulesOff=()=>[...MODOFF];
export function setModulesLocal(v){MODOFF=new Set(v&&Array.isArray(v.off)?v.off.filter(x=>typeof x==='string'):[]);try{localStorage.setItem(MKEY,JSON.stringify({off:[...MODOFF],at:(v&&v.at)||null,by:(v&&v.by)||''}));}catch(e){}}
export async function loadModules(){if(!A||!A.sync||!A.sync.getSetting||!A.state.cloudUser)return false;try{const v=await A.sync.getSetting('modules');if(v&&typeof v==='object'){setModulesLocal(v);return true;}}catch(e){console.warn(e);}return false;}
export async function saveModules(off){const v={off:[...new Set((off||[]).filter(x=>typeof x==='string'))],at:new Date().toISOString(),by:(A&&A.userName&&A.userName())||''};let where='appareil';
  if(A&&A.state.cloudUser&&A.sync&&A.sync.setSetting){const err=await A.sync.setSetting('modules',v);if(err)return {error:err==='hors ligne'?'connexion au serveur perdue — rien n\'a changé (🩺 Diagnostic)':err};where='serveur';}
  setModulesLocal(v);return {ok:true,where};}
/* ── réglage partagé ── */
const KEY='trace:paliers';let CFG=null;let A=null;
export function initPaliers(api){A=api;CFG=loadLocal();}
function loadLocal(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return norm(v);}catch(e){return norm(null);}}
function norm(v){const o=v&&typeof v==='object'&&!Array.isArray(v)?v:{};const feat={};Object.entries(o.feat||{}).forEach(([k,p])=>{if(featDef(k)&&PALIERS[p])feat[k]=p;});
  const people={};Object.entries(o.people||{}).forEach(([id,p])=>{if(PALIERS[p]&&p!=='socle')people[String(id)]=p;});const extra={};Object.entries(o.extra||{}).forEach(([id,m])=>{if(!m||typeof m!=='object')return;const x={};Object.entries(m).forEach(([k,b])=>{if(featDef(k)&&typeof b==='boolean')x[k]=b;});if(Object.keys(x).length)extra[String(id)]=x;});
  if(+o.v>=2)return {v:2,on:o.on!==false,feat,people,extra,at:o.at||null,by:o.by||''};
  return {v:2,on:true,feat:{},people,extra:{},at:null,by:''};} /* 23/12 : avant la version 2, rien n'était appliqué → tout en Socle, testeurs gardés */
export const paliersCfg=()=>CFG||(CFG=norm(null));
export async function loadPaliers(){if(!A||!A.sync||!A.sync.getSetting||!A.state.cloudUser)return false;try{const v=await A.sync.getSetting('paliers');if(v&&typeof v==='object'){CFG=norm(v);try{localStorage.setItem(KEY,JSON.stringify(CFG));}catch(e){}return true;}}catch(e){console.warn(e);}return false;}
export async function savePaliers(patch){const next=norm(Object.assign({},paliersCfg(),patch,{at:new Date().toISOString(),by:(A&&A.userName&&A.userName())||''}));let where='appareil';
  if(A&&A.state.cloudUser&&A.sync&&A.sync.setSetting){const err=await A.sync.setSetting('paliers',next);if(err)return {error:err==='hors ligne'?'connexion au serveur perdue — rien n\'a changé (🩺 Diagnostic)':err};where='serveur';}
  CFG=next;try{localStorage.setItem(KEY,JSON.stringify(CFG));}catch(e){}return {ok:true,where};}
/* ── lecture ── */
export const palierOf=k=>{const c=paliersCfg();if(c.feat[k])return c.feat[k];const d=featDef(k);return d?d[3]:'socle';};
export const idsOf=acc=>acc?[acc.id,acc.email].filter(Boolean).map(String):[];
export const personPalier=acc=>{const c=paliersCfg();const ids=idsOf(acc);return ids.some(id=>c.people[id]==='labo')?'labo':'socle';};
export const personExtra=(acc,k)=>{const c=paliersCfg();for(const id of idsOf(acc)){const x=c.extra[id];if(x&&typeof x[k]==='boolean')return x[k];}return null;};
/* la personne voit-elle l'option ? — interrupteur général éteint : oui, toujours ; clé inconnue : oui (on ne casse pas l'existant) ; sinon : réglage personnel, puis palier */
export function featFor(acc,k){const c=paliersCfg();if(featDef(k)&&!moduleOn(featModule(k)))return false; /* 31/10 : module non pris → l'option disparaît, paliers éteints ou non */if(!c.on)return true;if(!featDef(k))return true;const x=personExtra(acc,k);if(x!==null)return x;if(personPalier(acc)==='labo')return true;return palierOf(k)==='socle';}
export function featsOf(acc){const out={};FEAT_KEYS.forEach(k=>{out[k]=featFor(acc,k);});return out;}
export const paliersOn=()=>paliersCfg().on;
export const laboPeople=()=>Object.entries(paliersCfg().people).filter(([,p])=>p==='labo').map(([id])=>id);
/* ── réglages (administrateur) ── */
export function setFeatPalier(k,p){if(!featDef(k)||!PALIERS[p])return Promise.resolve({error:'option inconnue'});const feat=Object.assign({},paliersCfg().feat);if(p===featDef(k)[3])delete feat[k];else feat[k]=p;return savePaliers({feat});}
export function setPersonPalier(acc,p){const people=Object.assign({},paliersCfg().people);idsOf(acc).forEach(id=>{delete people[id];});if(p==='labo'&&acc&&acc.id!=null)people[String(acc.id)]='labo';return savePaliers({people});}
export function setPersonExtra(acc,k,val){const extra=Object.assign({},paliersCfg().extra);const id=acc&&acc.id!=null?String(acc.id):null;if(!id)return Promise.resolve({error:'compte sans identifiant'});const x=Object.assign({},extra[id]||{});if(val===null||val===undefined)delete x[k];else x[k]=!!val;if(Object.keys(x).length)extra[id]=x;else delete extra[id];idsOf(acc).filter(o=>o!==id).forEach(o=>{delete extra[o];});return savePaliers({extra});}
export const setPaliersOn=on=>savePaliers({on:!!on});
/* résumé pour l'écran : combien d'options en labo, qui teste */
export function paliersSummary(accounts){const labo=FEAT_KEYS.filter(k=>palierOf(k)==='labo');const people=(accounts||[]).filter(a=>personPalier(a)==='labo');return {on:paliersOn(),labo,socle:FEAT_KEYS.filter(k=>palierOf(k)==='socle'),people};}
