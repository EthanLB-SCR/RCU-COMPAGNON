// acces.js — COMPTES ET ACCÈS v2 (Ethan 08/10 : les VRAIS postes de SCR, droits d'un POSTE ajustables dans l'onglet Administrateur, toujours
// corrigeables PERSONNE par personne ; recherche, filtres par poste / type / état ; « qui peut quoi ? » ; création de plusieurs accès d'un coup).
// Le droit effectif = droits du POSTE (défauts SCR + ajustements du poste, partagés par tous les appareils), plafonnés par le TYPE de compte
// (salarié / intérimaire / visiteur), puis corrigés compte par compte (ajustements personnels). L'administrateur (★, drapeau par personne) a tout.
// Sans serveur (ou sans sql/comptes_acces_v2.sql) : comptes et ajustements gardés sur l'appareil (démo) — l'appli ne casse jamais.
import {premiumOn} from './premium.js'; /* 04/12 : cadre commun des modules (essai premium) — Réglages aussi */ import {logoTrace,entHTML,entName,MODULES,MODULES_OPTION} from './marque.js'; import {tuileModule} from './icones.js'; /* 01/11 soir : icônes des modules */ import {qrSVG} from './qr.js'; import {lienAcces} from './connexion.js'; import {docHTML} from './charte.js'; /* 01/11 soir : lien / QR de 1re connexion, codes en série */ // 30/10 : charte « Tracé » (aperçu du bandeau, écran Entreprise)
import {moduleOn,moduleMasked,magLite,modulesOff,saveModules,FEATURES,FEAT_KEYS,GROUPES,MOD_ORDER,MOD_LABEL,featModule,PALIERS,featDef,initPaliers,loadPaliers,paliersCfg,paliersOn,palierOf,personPalier,personExtra,featFor,setFeatPalier,setPersonPalier,setPersonExtra,setPaliersOn,paliersSummary} from './paliers.js'; // 30/10 (lot 2910h) : paliers d'accès aux options (socle / labo)
let A=null;
export function initAcces(api){A=api;loadLocalPR();initPaliers(api);}
export {loadPaliers,paliersOn,palierOf,personPalier,featFor,paliersCfg,setPersonPalier,setPersonExtra,setFeatPalier,setPaliersOn} from './paliers.js';
/* 30/10 : la personne courante (ou celle qu'on « voit comme ») voit-elle cette option ? — s'ajoute aux droits (can) : feat dit ce qu'on VOIT, can ce qu'on PEUT faire */
export function feat(k){if(!A)return true;return featFor(currentAccount(),k);}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9@.\-]+/g,' ').replace(/\s+/g,' ').trim();
/* ---------- POSTES (liste d'Ethan, 08/10) ---------- */
export const FAMILLES={direction:'Direction',encadrement:'Encadrement travaux',terrain:'Terrain',support:'Bureau & support',exterieur:'Extérieur'};
export const FAM_COLOR={direction:'#6b4bd6',encadrement:'#1f6fd0',terrain:'#eb6834',support:'#2a9d5c',exterieur:'#8a877f'};
// [clé, libellé, famille, abrégé (colonnes du tableau), alias reconnus au collage d'une liste]
export const POSTES_DEF=[
 ['gerant','Gérant','direction','Gérant',['gerant','gerante','dirigeant','pdg']],
 ['dir_adjointe','Directrice adjointe','direction','Dir. adj.',['directrice adjointe','directeur adjoint','dir adjointe','dir adjoint','dga']],
 ['dir_technique','Directeur technique','direction','Dir. tech.',['directeur technique','directrice technique','dir technique']],
 ['resp_secteur','Responsable de secteur','encadrement','Resp. secteur',['responsable de secteur','responsable secteur','resp secteur','resp de secteur','directeur de secteur']], // 07/12 nuit (lot C, Ethan L4) : au-dessus du responsable d'exploitation
 ['resp_exploitation','Responsable d\'exploitation','encadrement','Resp. exploit.',['responsable d exploitation','responsable exploitation','resp exploitation','resp exploit','exploitation']],
 ['resp_operations','Responsable des opérations','encadrement','Resp. opé.',['responsable des operations','responsable operations','resp operations','resp ope','operations']],
 ['conducteur','Conducteur de travaux','encadrement','Cond. trav.',['conducteur de travaux','conductrice de travaux','conducteur','cdt']],
 ['chef','Chef de chantier','encadrement','Chef chant.',['chef de chantier','cheffe de chantier','chef chantier','chef']],
 ['referent_dh','Référent DH national','encadrement','Réf. DH',['referent dh national','referente dh nationale','referent dh','referente dh','referent detection','dh national']], // 07/12 nuit (lot C, Ethan L4) : référent national de la détection (DH)
 ['soudeur','Soudeur','terrain','Soudeur',['soudeur','soudeuse','soudeur tig']],
 ['tuyauteur','Tuyauteur','terrain','Tuyauteur',['tuyauteur','tuyauteuse']],
 ['manchonneur','Manchonneur','terrain','Manchon.',['manchonneur','manchonneuse','manchonnage']],
 ['activites_specifiques','Activités spécifiques RCU','terrain','Act. spéc.',['activites specifiques rcu','activites specifiques','activite specifique','referent activites specifiques','chef d equipe activites specifiques','technicien activites specifiques','asr']],
 ['chauffeur_engin','Chauffeur d\'engin','terrain','Chauffeur',['chauffeur d engin','chauffeur d engins','chauffeur','conducteur d engin','conducteur d engins','pelleteur']],
 ['autre','Aide de chantier / autre','terrain','Aide',['aide de chantier','aide','manoeuvre','terrassier','autre']],
 ['resp_rh','Responsable RH','support','Resp. RH',['responsable rh','responsable ressources humaines','rrh','drh']],
 ['assist_rh','Assistante RH','support','Assist. RH',['assistante rh','assistant rh','assistante ressources humaines']],
 ['charge_dev_rh','Chargée de développement RH','support','Dév. RH',['chargee de developpement rh','charge de developpement rh','developpement rh','chargee developpement rh']],
 ['resp_admin_fin','Responsable administrative et financière','support','Admin / fin.',['responsable administrative et financiere','responsable administratif et financier','raf','administrative et financiere','responsable administrative']],
 ['resp_commercial','Responsable commercial','support','Commercial',['responsable commercial','responsable commerciale','commercial','commerciale']],
 ['charge_affaires','Chargé d\'affaires','support','Ch. affaires',['charge d affaires','chargee d affaires','charge d affaire','chargee d affaire','charge affaires','bureau d etudes','bureau']],
 ['resp_flotte','Responsable flotte','support','Flotte',['responsable flotte','resp flotte','flotte','parc materiel','responsable parc']],
 ['referent_magasin','Référent magasin','support','Magasin',['referent magasin','referente magasin','magasinier','magasiniere','magasin']],
 ['visiteur','Visiteur (client, maître d\'œuvre)','exterieur','Visiteur',['visiteur','visiteuse','client','maitre d oeuvre','moe','invite']],
];
export const POSTES=Object.fromEntries(POSTES_DEF.map(p=>[p[0],p[1]]));
export const POSTE_FAM=Object.fromEntries(POSTES_DEF.map(p=>[p[0],p[2]]));
export const POSTE_SHORT=Object.fromEntries(POSTES_DEF.map(p=>[p[0],p[3]]));
const LEGACY={bureau:'charge_affaires',terrassier:'autre'}; // anciens postes v1 (08/10 matin) ; « admin » = drapeau administrateur, voir normAccount
export const TYPES={salarie:'Salarié SCR',interim:'Intérimaire / invité',visiteur:'Visiteur',stagiaire:'Stagiaire (lecture seule)'}; // 05/11 (lot 6) : voit tout ce que son poste voit, n'enregistre rien
export const posteLabel=p=>POSTES[p]||(p==='admin'?'Administrateur':p||'');
export const famColor=p=>FAM_COLOR[POSTE_FAM[p]]||FAM_COLOR.exterieur;
/* ---------- DROITS ---------- */
// [clé, libellé, groupe]
export const PERMS=[
 ['weld.step1','Étape ① soudure','🔥 Chantier · soudures et terrain'],
 ['weld.step1.for','Étape ① pour le compte du soudeur : prendre la photo de la soudure et la valider au nom du soudeur de l\'équipe','🔥 Chantier · soudures et terrain'], // 01/11 soir (Ethan : « le tuyauteur, le manchonneur ou le pelleur de l'équipe peuvent prendre la photo de la soudure et dire c'est XX qui a soudé »)
 ['weld.step2','Étape ② fils raccordés + DH','🔥 Chantier · soudures et terrain'],
 ['weld.step3','Étape ③ manchon posé','🔥 Chantier · soudures et terrain'],
 ['weld.step4','Étape ④ moussage + finition','🔥 Chantier · soudures et terrain'],
 ['weld.extra','Ajouter une soudure supplémentaire sur le plan','🔥 Chantier · soudures et terrain'],
 ['weld.transfer','Transférer / échanger l\'avancement d\'une soudure','🔥 Chantier · soudures et terrain'],
 ['dh.measure','DH : mesures, localisation de défaut, bouclage','🔥 Chantier · soudures et terrain'],
 ['conv.post','Conversation : écrire, notes sur le plan, photos','💬 Chantier · conversation'],
 ['undo.own','Annuler ses propres saisies (étape, soudure ajoutée) dans la limite de ses crédits — au-delà : demande au chef','↶ Chantier · annulations'],
 ['undo.validate','Valider les demandes d\'annulation des autres, redonner des crédits','↶ Chantier · annulations'],
 ['plan.view','Voir le plan, les fiches de soudure, le récap','📐 Chantier · plan et suivi'],
 ['weld.admin','Corriger une fiche : contrôle, annuler une étape, remettre « à souder », transférer une fiche vide','📐 Chantier · plan et suivi'],
 ['conv.task','Conversation : créer et assigner des tâches','💬 Chantier · conversation'],
 ['hydro','Hydro : essais, hydrants, calendrier','📐 Chantier · plan et suivi'],
 ['stock.edit','Stock : livraisons, zones, prélèvements','📐 Chantier · plan et suivi'],
 ['phasage.edit','Phasage : phases, planning, marché','📐 Chantier · plan et suivi'],
 ['ts.qualify','Modifications : qualifier (TS / compris / mémoire), re-figer le marché','📐 Chantier · plan et suivi'],
 ['dossier.edit','Dossier administratif : déposer / retirer des documents','📐 Chantier · plan et suivi'],
 ['export.doe','Export DOE (carnet, plan, photos, zip)','📐 Chantier · plan et suivi'],
 ['qse.sign','QSE : émarger les documents','🦺 QSE'],
 ['qse.manage','QSE : créer accueils et quarts d\'heure, déposer des documents','🦺 QSE'],
 ['pointage.self','Pointer sa journée','⏱ Pointage'],
 ['pointage.validate','Valider les pointages de l\'équipe','⏱ Pointage'],
 ['site.tracer','Traceur : créer / modifier un réseau, calepinage, import DXF / PDF','✏️ Concepteur'],
 ['site.versions','Versions du plan (historique, restauration)','✏️ Concepteur'],
 ['site.delete','Supprimer un chantier','✏️ Concepteur'],
 ['team.view','Voir l\'équipe (noms, postes)','👥 Équipe et planning'],
 ['planning.edit','Planning : placer les équipes sur les chantiers de la semaine, fiche chantier (secteur, chef, conducteur)','👥 Équipe et planning'], // 09/10 soir : conducteurs, responsables d'exploitation, direction — pas le chef de chantier (planning imposé)
 ['rh.voir','RH : voir les contrats (heures / semaine), compteurs d\'heures et cas de déplacement forcés — d\'office : gérant, direction, RH','🧑‍💼 Ressources humaines'], // 13/10 (Ethan) : « visibles que par le gérant et la direction, moi et RH »
 ['rh.edit','RH : modifier les contrats, compteurs d\'heures (soldes, plafond, repos, primes, import) et cas de déplacement forcés — d\'office : RH','🧑‍💼 Ressources humaines'], // « … et modifiables que par moi et RH » (Ethan = administrateur)
 ['rh.abs','RH : saisir les absences et congés de l\'équipe, accorder ou refuser les demandes de congé (module Ressources humaines) — d\'office : responsables d\'exploitation, RH, assistante RH','🧑‍💼 Ressources humaines'], // 10/11 (Ethan)
 ['rh.nav','RH : contrôler les navettes (semaines lissées, réglage à la main, choix « reporter ou prime » en fin de mois) — d\'office : responsables d\'exploitation, RH, assistante RH','🧑‍💼 Ressources humaines'], // 10/11 nuit (Ethan : « la RH ou le responsable d'exploitation »)
 ['affaires.view','Affaires : voir les affaires, chiffrages, situations et facturation','💼 Affaire et commerce'], // nuit 09→10/10 : volet commerce (chargés d'affaires, direction, exploitation)
 ['affaires.edit','Affaires : créer et modifier (affaire, DCE, chiffrage, situations, facturation)','💼 Affaire et commerce'],
 ['achats.bdc','Bons de commande : en faire (au-delà du plafond du poste, réglé dans Affaire → Réglages, le bon part en validation chez le N+1) — d\'office : chefs de chantier, conducteurs, responsables d\'exploitation, de secteur, des opérations, directeur technique, gérant, référent magasin','💼 Affaire et commerce'], // 10/12 (Ethan, Word 09/12 soir L25)
 ['achats.bdcTous','Bons de commande : voir tous les bons de toutes les agences — d\'office : responsable des opérations','💼 Affaire et commerce'],
 ['aff.ses','Affaire : voir les comptes de ses chantiers (lecture : reporting et fiche du chantier) — d\'office : chefs de chantier ; sans les factures fournisseurs, la facturation ni les réglages','💼 Affaire et commerce'], // 10/12 (lot F, Ethan : « le chef qui veut ses comptes »)
 /* 10/12 (Ethan, Word du 09/12 soir, L15 : « Chantier est détaillé avec 23 sous-catégories mais que 2 dans Pilotage, alors qu'il y a bien plus d'onglets ») : une fonction
    par rubrique de Pilotage. Sans réglage, chacune suit les droits d'aujourd'hui (DERIV) : rien ne change tant que l'administrateur ne la règle pas */
 ['pil.objectifs','Pilotage : objectifs des équipes (missions par chantier, équipe, jour)','🧭 Pilotage'],
 ['pil.agenda','Pilotage : « Ma semaine » (visites, réunions, rendez-vous, Outlook)','🧭 Pilotage'],
 ['pil.prod','Pilotage : production par équipe (heures, production, objectifs)','🧭 Pilotage'],
 ['pil.paie','Pilotage : variables de paie, rapport RH','🧭 Pilotage'],
 ['pil.gd','Pilotage : grands déplacements','🧭 Pilotage'],
 ['pil.frais','Pilotage : notes de frais à valider et classer','🧭 Pilotage'],
 ['pil.dem','Magasin : préparer les demandes de matériel (préparer, dire que c\'est prêt, remettre, suivre les reliquats)','📦 Magasin'],
 ['pil.secu','Pilotage : sécurité (quart d\'heure, contrôles chantier, habilitations de l\'équipe)','🧭 Pilotage'], // 10/12 (Ethan : « une vue spéciale pour voir tous les BDC, tous les secteurs »)
 ['prix.edit','Base de prix SCR : modifier (taux, cadences, fournitures, paramètres, paniers) — d\'office : le gérant ; les autres au cas par cas','💼 Affaire et commerce'], // 13/10 (Ethan) : « consultable et modifiable par moi, [le responsable commercial] et le gérant »
 ['flotte.manage','Flotte : parc véhicules, contrôles, affectations, alertes','🚐 Flotte'], // nuit 09→10/10 : responsable flotte, direction, exploitation
 ['mag.manage','Magasin : préparer et remettre les demandes, stock, réceptions, inventaire, catalogue et prix — d\'office : le référent magasin','📦 Magasin'], // 14/10 nuit : module magasin (Parc → Magasin)
 ['com.publier','Communication interne : publier une info (actualités, résultats, événements) — d\'office : le gérant, les responsables d\'exploitation ; la communication et les autres au cas par cas (ajustement personnel)','📣 Communication interne'], // 07/12 (Ethan : « publier une info doit être réservé à la com, [une personne du bureau], le DG, les responsables d'exploitation et de secteur ; les autres, que de la consultation »)
];
/* 14/12 (Ethan, Word du 10/12 L37 : « les droits onglet par onglet sont faits pour Pilotage ; je peux faire pareil pour d'autres modules. Lesquels ? » → « tous ») :
   UN DROIT PAR ONGLET dans chaque module (clé « ong.<module>.<onglet> » ; Pilotage a déjà les siens, pil.*). Sans réglage (ni du poste, ni de la personne),
   l'onglet suit la règle d'aujourd'hui — le défaut ci-dessous, calculé sur les autres droits et le poste : rien ne change tant que l'administrateur n'y touche pas.
   Réglé : « Oui » l'affiche, « Non » le masque, pour ceux qui ouvrent le module (qui ouvre quel module ne change pas). Rien côté serveur : c'est l'affichage. */
const T_=()=>true;const anyR=(...ks)=>o=>ks.some(k=>o[k]);
/* rôle dans Tracé Affaire — même règle que affaire_donnees.js (roleDe) */
export const afRoleDe=(o,acc)=>{acc=acc||{};const p=acc.poste,fam=POSTE_FAM[p]||'';if(acc.admin||fam==='direction'||['resp_exploitation','resp_secteur','resp_operations'].includes(p))return 'direction';
  if(p==='charge_affaires'||p==='resp_commercial')return 'ca';if(p==='conducteur')return 'cond';if(p==='chef')return 'chef';if(o['affaires.edit']||o['planning.edit'])return 'fact';return null;};
const afR=(...rs)=>(o,acc)=>rs.includes(afRoleDe(o,acc));
const rhDirP=acc=>!!acc&&(!!acc.admin||['resp_rh','assist_rh','charge_dev_rh','resp_exploitation','resp_secteur','resp_operations'].includes(acc.poste)||POSTE_FAM[acc.poste]==='direction'); /* = espace.js rhDir (accueil « rh » ou « direction ») */
// [module, onglet, libellé, défaut (droits, compte) → oui / non, qui l'a sans réglage]
export const ONGLETS=[
 ['chantier','bureau','Bureau',T_,'tout le monde'],
 ['chantier','conv','Conversation',anyR('conv.post'),'qui écrit dans la conversation'],
 ['chantier','qse','QSE',anyR('qse.sign','qse.manage'),'qui émarge ou gère le QSE'],
 ['chantier','admin','Dossier',anyR('qse.sign','dossier.edit'),'qui émarge ou dépose au dossier'],
 ['chantier','export','DOE et exports',anyR('export.doe'),'qui a l\'export DOE'],
 ['chantier','bouclage','Détection d\'humidité',anyR('dh.measure'),'qui mesure la DH'],
 ['chantier','hydro','Hydraulique',anyR('hydro'),'qui a l\'hydro'],
 ['chantier','stock','Fournitures et stock : livraisons, stock',anyR('stock.edit'),'qui gère le stock du chantier'],
 ['chantier','fourniture','Fournitures et stock : commandes',anyR('stock.edit','phasage.edit'),'stock ou tronçons'],
 ['chantier','troncons','Tronçons',anyR('phasage.edit'),'qui découpe les tronçons'],
 ['chantier','tranchees','Tranchées',(o,acc)=>!!o['phasage.edit']||(!!acc&&acc.poste==='soudeur'),'soudeurs (réception), chefs de chantier, conducteurs, responsables (réception et livraison avec le terrassier)'], // 17/12 soir : onglet Tranchées ; 23/12 (Ethan, Word V7 : « autorise au soudeur stp ») : la réception aussi pour les soudeurs — la livraison pour remblai reste au chef et au-dessus
 ['chantier','ts','Modifications',anyR('ts.qualify'),'qui qualifie les modifications'],
 ['chantier','points','Points de contrôle',T_,'tout le monde'],
 ['chantier','recap','Récap (avec la liste des soudures)',T_,'tout le monde'], // 23/12 : Liste rangée dans le Récap, Catalogue retiré
 ['affaire','reporting','Reporting des chantiers',T_,'tout le monde'],
 ['affaire','facturation','Facturation du mois',afR('direction','ca','cond','fact'),'tous sauf le chef de chantier'],
 ['affaire','rg','RG à facturer',afR('direction','ca','cond','fact'),'tous sauf le chef de chantier'],
 ['affaire','bdc','Bons de commande',afR('direction','ca','cond','fact'),'tous sauf le chef de chantier'],
 ['affaire','factures','Factures fournisseurs',afR('direction','fact'),'direction, exploitation, facturation'],
 ['affaire','agence','Compte d\'agence',afR('direction'),'direction, exploitation'],
 ['affaire','reprise','Reprise des chantiers',afR('direction','ca'),'direction, exploitation, chargés d\'affaires'],
 ['affaire','reglages','Réglages',afR('direction'),'direction, exploitation'],
 ['commerce','rep','Reporting',T_,'tout le monde'],
 ['commerce','devis','Devis & chiffrage',T_,'tout le monde'],
 ['commerce','cours','Dossiers en cours',T_,'tout le monde'],
 ['commerce','fin','Terminés · perdus',T_,'tout le monde'],
 ['commerce','prix','Base de prix SCR',T_,'tout le monde (la modifier : droit « Base de prix »)'],
 ['commerce','dossier','Affaire · Dossier',T_,'tout le monde'],
 ['commerce','lecture','Affaire · Lecture',T_,'tout le monde'],
 ['commerce','quantites','Affaire · Quantités',T_,'tout le monde'],
 ['commerce','troncons','Affaire · Tronçons',T_,'tout le monde'],
 ['commerce','offre','Affaire · Offre',T_,'tout le monde'],
 ['commerce','sites','Affaire · Tracé & chantiers',T_,'tout le monde'],
 ['rh','home','Tableau de bord',T_,'tout le monde'],
 ['rh','ctl','Contrôle',anyR('rh.voir','rh.edit','rh.nav'),'RH, responsables d\'exploitation'],
 ['rh','nav','Navettes',anyR('rh.voir','rh.edit','rh.nav'),'RH, responsables d\'exploitation'],
 ['rh','gd','Grands déplacements',(o,acc)=>!!o['planning.edit']||rhDirP(acc),'planning, RH, direction'],
 ['rh','cpt','Compteurs d\'heures',anyR('rh.voir','rh.edit'),'RH, direction'],
 ['rh','abs','Absences · congés',T_,'tout le monde (les siennes)'],
 ['rh','hab','Habilitations',T_,'tout le monde (les siennes)'],
 ['rh','form','Formation',T_,'tout le monde (les siennes)'],
 ['rh','pv','Contraventions',T_,'tout le monde (les siennes)'],
 ['rh','mut','Mutuelle',T_,'tout le monde (la sienne)'],
 ['rh','acc','Accidents',anyR('rh.voir','rh.edit'),'RH, direction'],
 ['flotte','list','Véhicules',T_,'tout le monde'],
 ['flotte','agenda','Échéances & interventions',T_,'tout le monde'],
 ['flotte','mouv','Mouvements',T_,'tout le monde'],
 ['flotte','qui','Qui a quoi',T_,'tout le monde'],
 ['flotte','hist','Historique',T_,'tout le monde'],
 ['magasin','dem','Demandes',T_,'tout le monde'],
 ['magasin','fiches','Fiches type',T_,'tout le monde'],
 ['magasin','stock','Stock',T_,'tout le monde'],
 ['magasin','cmd','À commander',T_,'tout le monde'],
 ['magasin','mvt','Mouvements',T_,'tout le monde'],
 ['magasin','cat','Catalogue',T_,'tout le monde'],
 ['compagnon','moi','Accueil',T_,'tout le monde'],
 ['compagnon','docs','Documents',T_,'tout le monde'],
 ['compagnon','planning','Planning',T_,'tout le monde'],
 ['compagnon','chantiers','Chantiers',T_,'tout le monde'],
 ['compagnon','prod','Productions',T_,'les opérateurs'],
 ['compagnon','frais','Notes de frais',T_,'tout le monde'],
 ['compagnon','heures','Heures',anyR('pointage.self'),'qui pointe sa journée (l\'onglet demande aussi le droit « Pointer sa journée »)'],
 ['compagnon','habs','Passeport',T_,'tout le monde'],
 ['equipe','annu','Annuaire',T_,'tout le monde'],
 ['equipe','rgpd','Données personnelles (RGPD)',T_,'tout le monde'],
 ['equipe','docs','Documents d\'entreprise',T_,'tout le monde'],
 ['equipe','info','Communication interne',T_,'tout le monde'],
];
export const ONG_MOD={chantier:'Tracé Chantier',affaire:'Tracé Affaire',commerce:'Tracé Commerce',rh:'Ressources humaines',flotte:'Tracé Flotte',magasin:'Tracé Magasin',compagnon:'Tracé Compagnon',equipe:'Tracé Équipe'};
export const ongKey=(m,o)=>'ong.'+m+'.'+o;
ONGLETS.forEach(([m,o,lab])=>PERMS.push([ongKey(m,o),ONG_MOD[m]+' : onglet « '+lab+' »','🗂 Onglets · '+ONG_MOD[m]]));
export const STEP_PERMS=['weld.step1','weld.step2','weld.step3','weld.step4'];
export const PENDING=new Set([]); // 09/10 : tous les droits déclarés sont appliqués (plan.view à l'ouverture, dh.measure sur les états DH, pointage.*, qse.sign / manage, team.view sur la liste des personnes)
const GROUPS=[...new Set(PERMS.map(p=>p[2]))]; /* 24/11 (Ethan, L35 : « réorganiser tout ce qui est droit admin, par module / fonctionnalité des modules ») : un groupe = un module */
const G_ANNUL='↶ Chantier · annulations';
/* 10/12 : droits « dérivés » — tant qu'un poste (ou une personne) ne les règle pas, ils valent ce que donnaient les droits d'avant (l'un des droits de la liste) ;
   absents des défauts des postes (ALL, pick) */
const PIL_ANY=['planning.edit','pointage.validate','qse.manage']; /* 10/12 (régression) : ceux qui ouvrent Pilotage (app.js okX) — objectifs, agenda, production et sécurité s'y affichaient pour tous */
export const DERIV={'pil.objectifs':PIL_ANY,'pil.agenda':PIL_ANY,'pil.prod':PIL_ANY,'pil.paie':['planning.edit','rh.voir','rh.edit'],'pil.gd':['planning.edit','rh.voir','rh.edit'],'pil.frais':['planning.edit','affaires.edit'],'pil.dem':['planning.edit','affaires.edit','mag.manage'],'pil.secu':PIL_ANY};
ONGLETS.forEach(([m,o,,d])=>{DERIV[ongKey(m,o)]=d;}); /* 14/12 : défaut d'un onglet = la règle d'aujourd'hui */
const derivVal=(k,o,acc)=>{const d=DERIV[k];return typeof d==='function'?!!d(o,acc):d.some(x=>o[x]);};
const DERIVK=new Set(Object.keys(DERIV));
const ALL=Object.fromEntries(PERMS.filter(([k])=>!DERIVK.has(k)).map(([k])=>[k,true]));
const pick=(...ks)=>Object.fromEntries(PERMS.filter(([k])=>!DERIVK.has(k)||ks.includes(k)).map(([k])=>[k,ks.includes(k)]));
const SOCLE=['plan.view','conv.post','qse.sign','team.view']; // ce que tout salarié a — le pointage n'en fait plus partie (Ethan 09/10 soir : « seuls certains chefs de chantier et tous les opérateurs pointent des heures, tous les autres non »)
const PT=['pointage.self']; // opérateurs : soudeur, tuyauteur, manchonneur, activités spécifiques, chauffeur d'engin, aide ; chef de chantier : compte par compte (ajustement personnel dans Administrateur)
const NOPT={'pointage.self':false};
const OPS=['undo.own']; // un opérateur annule ses propres erreurs (dans ses crédits)
// crédits d'annulation par semaine glissante (7 jours) : au-delà, la demande part au chef. Les postes qui ont « corriger une fiche » (weld.admin) sont illimités.
export const DEFAULT_CREDITS={soudeur:3,tuyauteur:3,manchonneur:3,activites_specifiques:3,chauffeur_engin:1,autre:1,chef:10,conducteur:10};
const ENC={...ALL,'site.delete':false,...NOPT,'affaires.edit':false}; // conducteur : voit les affaires (montants, situations) sans les modifier ; ne pointe pas
const CHEF={...ENC,'planning.edit':false,'affaires.view':false,'flotte.manage':false}; // le chef de chantier a tout l'encadrement sauf le planning (imposé), les affaires et la flotte ; pointage : par compte
// défauts SCR de chaque poste (salarié) — modifiables dans l'onglet Administrateur (écarts gardés sur le serveur, clé app_settings.poste_rights)
export const DEFAULT_RIGHTS={
 gerant:{...ALL,...NOPT},dir_adjointe:{...ALL,...NOPT},dir_technique:{...ALL,...NOPT},
 resp_secteur:{...ALL,...NOPT},resp_exploitation:{...ALL,...NOPT},resp_operations:{...ALL,...NOPT}, // 07/12 nuit (lot C) : responsable de secteur = les droits du responsable d'exploitation
 conducteur:ENC,chef:CHEF,
 referent_dh:pick(...SOCLE,...PT,'dh.measure','weld.step2','export.doe','conv.task','hydro'), // 07/12 nuit (lot C) : référent DH national — mesures DH, fils raccordés, export, tâches, hydro ; pointe ses heures (réglable dans Postes)
 soudeur:pick(...SOCLE,...PT,...OPS,'weld.step1','weld.step1.for','weld.extra','weld.transfer','dh.measure'),
 tuyauteur:pick(...SOCLE,...PT,...OPS,'weld.step1','weld.step1.for','weld.transfer'),
 manchonneur:pick(...SOCLE,...PT,...OPS,'weld.step1.for','weld.step2','weld.step3','weld.step4','weld.transfer','dh.measure'),
 activites_specifiques:pick(...SOCLE,...PT,...OPS,...STEP_PERMS,'weld.step1.for','weld.extra','weld.transfer','dh.measure'), // équipe Activités spécifiques RCU (Ethan 08/10) : tous les droits opérationnels du terrain
 chauffeur_engin:pick(...SOCLE,...PT,...OPS,'weld.step1.for'),autre:pick(...SOCLE,...PT,...OPS,'weld.step1.for'), // 01/11 soir : le pelleur, l'aide prennent la photo pour le soudeur
 resp_rh:pick(...SOCLE,'pointage.validate','qse.manage','dossier.edit'),assist_rh:pick(...SOCLE,'pointage.validate','qse.manage','dossier.edit'),charge_dev_rh:pick(...SOCLE,'pointage.validate','qse.manage'),
 resp_admin_fin:pick(...SOCLE,'pointage.validate','export.doe','dossier.edit','site.versions','affaires.view','affaires.edit'), // facturation, situations
 resp_commercial:pick(...SOCLE,'ts.qualify','export.doe','dossier.edit','phasage.edit','affaires.view','affaires.edit'),
 charge_affaires:{...ALL,'pointage.self':false,'weld.step1':false,'weld.step1.for':false,'weld.step2':false,'weld.step3':false,'weld.step4':false,'undo.own':false},
 resp_flotte:pick(...SOCLE,'stock.edit','flotte.manage'),referent_magasin:pick(...SOCLE,'stock.edit'),
 visiteur:pick('plan.view'),
};
Object.keys(DEFAULT_RIGHTS).forEach(k=>{if(k!=='gerant')DEFAULT_RIGHTS[k]={...DEFAULT_RIGHTS[k],'prix.edit':false};}); // base de prix : le gérant d'office ; l'administrateur a tout ; [le responsable commercial] & co : ajustement personnel
const RH_VOIR=['gerant','dir_adjointe','dir_technique','resp_rh','assist_rh','charge_dev_rh'],RH_EDIT=['resp_rh','assist_rh','charge_dev_rh']; /* mêmes listes côté serveur : sql/retours_13-10f.sql, can_rh() */
Object.keys(DEFAULT_RIGHTS).forEach(k=>{DEFAULT_RIGHTS[k]={...DEFAULT_RIGHTS[k],'rh.voir':RH_VOIR.includes(k),'rh.edit':RH_EDIT.includes(k)};});
const RH_ABS=['resp_secteur','resp_exploitation','resp_rh','assist_rh','charge_dev_rh'];Object.keys(DEFAULT_RIGHTS).forEach(k=>{DEFAULT_RIGHTS[k]={...DEFAULT_RIGHTS[k],'rh.abs':RH_ABS.includes(k),'rh.nav':RH_ABS.includes(k)};}); /* 10/11 nuit : rh.nav = même liste (sql/navettes_1011.sql, can_rh()) */ /* 10/11 (Ethan) : absences et congés saisis par le responsable d'exploitation, la RH et l'assistante RH — même liste côté serveur : sql/rh_1011.sql, can_rh() */ // contrats, compteurs, cas forcés : gérant + direction voient, RH modifient ; l'administrateur (Ethan) a tout
Object.keys(DEFAULT_RIGHTS).forEach(k=>{DEFAULT_RIGHTS[k]={...DEFAULT_RIGHTS[k],'mag.manage':k==='referent_magasin'};});
const BDC_FAIT=['gerant','dir_technique','resp_secteur','resp_exploitation','resp_operations','conducteur','chef','referent_magasin'];Object.keys(DEFAULT_RIGHTS).forEach(k=>{DEFAULT_RIGHTS[k]={...DEFAULT_RIGHTS[k],'achats.bdc':BDC_FAIT.includes(k),'achats.bdcTous':k==='resp_operations'};}); /* 10/12 (Ethan, L25) : qui fait des bons de commande ; la vue de tous les bons : le responsable des opérations (les autres au cas par cas) */
const COM_PUB=['gerant','resp_secteur','resp_exploitation'];Object.keys(DEFAULT_RIGHTS).forEach(k=>{DEFAULT_RIGHTS[k]={...DEFAULT_RIGHTS[k],'com.publier':COM_PUB.includes(k)};}); // 07/12 : publier dans Communication interne — d'office le gérant et les responsables d'exploitation ; les noms (communication, bureau) : ajustement personnel dans Réglages → Accès (aucun nom dans le code) // 14/10 nuit : magasin = le référent magasin d'office ; l'administrateur a tout ; les autres par ajustement (Administrateur)
// plafond par type de compte : un intérimaire garde le pur opérationnel, un visiteur regarde
export const TYPE_CAP={
 salarie:null,
 interim:pick('plan.view',...STEP_PERMS,'weld.step1.for','weld.extra','weld.transfer','dh.measure','conv.post','pointage.self','qse.sign','undo.own'), // undo.own avec 0 crédit = toujours une demande au chef
 visiteur:pick('plan.view','export.doe'), // un visiteur regarde (plan, export) : il ne touche à rien, pas même la conversation (Ethan 08/10)
 stagiaire:pick('plan.view','export.doe','team.view','affaires.view','site.versions'), // 05/11 (lot 6) : regarde tout ce que son poste regarde ; AUCUNE écriture (bloquée aussi dans sync.js)
};
export const ADMIN_SEED=['elebihan@scr-soudure.fr']; // Ethan : administrateur d'office, quoi qu'il arrive côté serveur
/* ---------- droits des postes : défauts SCR + écarts (serveur app_settings.poste_rights, miroir sur l'appareil) ---------- */
const PRKEY='trace:posteRights';let PR={};let prVer=0;
function loadLocalPR(){try{PR=JSON.parse(localStorage.getItem(PRKEY)||'{}')||{};}catch(e){PR={};}if(typeof PR!=='object'||Array.isArray(PR))PR={};prVer++;}
export async function loadPosteRights(){if(!A||!A.sync||!A.sync.getSetting||!A.state.cloudUser)return false;try{const v=await A.sync.getSetting('poste_rights');if(v&&typeof v==='object'&&!Array.isArray(v)){PR=v;try{localStorage.setItem(PRKEY,JSON.stringify(PR));}catch(e){}prVer++;cache.key='';return true;}}catch(e){console.warn(e);}return false;}
const posteExplicit=(poste,k)=>(PR[poste]||{})[k]!==undefined||(DEFAULT_RIGHTS[poste]||DEFAULT_RIGHTS.autre)[k]!==undefined;
export function posteRights(poste){const b=DEFAULT_RIGHTS[poste]||DEFAULT_RIGHTS.autre;const o=PR[poste]||{};const out={};PERMS.forEach(([k])=>out[k]=o[k]!==undefined?!!o[k]:!!b[k]);
  Object.keys(DERIV).forEach(k=>{if(!posteExplicit(poste,k))out[k]=derivVal(k,out,{poste});});return out;}
export const posteDiff=poste=>Object.keys(PR[poste]||{}).filter(k=>k==='undo.credits'||PERMS.some(p=>p[0]===k)); // droits du poste qui s'écartent des défauts SCR
export const defaultCredits=poste=>DEFAULT_CREDITS[poste]!==undefined?DEFAULT_CREDITS[poste]:0;
export function posteCredits(poste){const o=PR[poste]||{};const v=o['undo.credits'];return typeof v==='number'&&isFinite(v)?Math.max(0,Math.round(v)):defaultCredits(poste);}
export async function setPosteCredits(poste,n){const o={...(PR[poste]||{})};n=n===null||n===''||!isFinite(+n)?null:Math.max(0,Math.round(+n));if(n===null||n===defaultCredits(poste))delete o['undo.credits'];else o['undo.credits']=n;const next={...PR};if(Object.keys(o).length)next[poste]=o;else delete next[poste];return savePR(next);}
// crédits effectifs d'une personne : illimités pour l'administrateur et pour qui « corrige une fiche » ; ajustement personnel sinon ; intérimaire plafonné à 0 (toujours une demande)
export function effectiveCredits(acc){if(!acc||acc.active===false)return 0;if(acc.admin)return Infinity;const e=effectiveRights(acc);if(e['weld.admin'])return Infinity;if(!e['undo.own'])return 0;
  const pv=acc.rights&&acc.rights['undo.credits'];if(typeof pv==='number'&&isFinite(pv))return Math.max(0,Math.round(pv));if(acc.type==='interim')return 0;return posteCredits(acc.poste);}
export function creditsOrigin(acc){if(!acc)return '';if(acc.admin)return 'illimités (administrateur)';const e=effectiveRights(acc);if(e['weld.admin'])return 'illimités (corrige les fiches)';if(!e['undo.own'])return 'aucune annulation';const pv=acc.rights&&acc.rights['undo.credits'];if(typeof pv==='number')return 'ajustement personnel';if(acc.type==='interim')return 'plafond intérimaire : toujours une demande au chef';return 'par le poste';}
async function savePR(next){let where='appareil';if(A.state.cloudUser&&A.sync.setSetting){const err=await A.sync.setSetting('poste_rights',next);if(err)return {error:err};where='serveur';}
  PR=next;try{localStorage.setItem(PRKEY,JSON.stringify(PR));}catch(e){}prVer++;cache.key='';return {ok:true,where};}
/* 14/12 : défaut d'un droit pour un poste — pour un droit DÉRIVÉ (pil.*, onglets), la règle d'aujourd'hui sur les autres droits du poste (avant : comparé à « non »,
   un « Non » sur un dérivé qui vaut « oui » n'était jamais enregistré) */
const posteDefault=(poste,key)=>DERIVK.has(key)?derivVal(key,posteRights(poste),{poste}):!!(DEFAULT_RIGHTS[poste]||{})[key];
export async function setPosteRight(poste,key,val){const o={...(PR[poste]||{})};const b=posteDefault(poste,key);if(val===null||!!val===b)delete o[key];else o[key]=!!val;const next={...PR};if(Object.keys(o).length)next[poste]=o;else delete next[poste];return savePR(next);}
/* 07/12 nuit (lot C) : plusieurs droits d'un poste en un seul enregistrement (accès par fonction : lecture + écriture) */
export async function setPosteRightsMulti(poste,patch){const o={...(PR[poste]||{})};const B=Object.fromEntries(Object.keys(patch||{}).map(k=>[k,posteDefault(poste,k)]));Object.entries(patch||{}).forEach(([key,val])=>{const b=B[key];if(val===null||!!val===b)delete o[key];else o[key]=!!val;});const next={...PR};if(Object.keys(o).length)next[poste]=o;else delete next[poste];return savePR(next);}
export async function resetPoste(poste){const next={...PR};delete next[poste];return savePR(next);}
/* ---------- comptes ---------- */
function migrateRights(r){if(!r||typeof r!=='object'||Array.isArray(r))return {};const o={...r};if(o['weld.steps']!==undefined){STEP_PERMS.forEach(k=>{if(o[k]===undefined)o[k]=!!o['weld.steps'];});delete o['weld.steps'];}delete o['accounts.manage'];if(o['undo.credits']!==undefined&&!(typeof o['undo.credits']==='number'&&isFinite(o['undo.credits'])))delete o['undo.credits'];return o;}
// compte normalisé : {id,email,nom,prenom,name,poste,admin,role,type,rights,sites,active,local}
export function normAccount(p){if(!p)return null;const email=(p.email||'').toLowerCase();const isSeed=ADMIN_SEED.includes(email);let poste=p.poste||p.role||'soudeur';let admin=!!p.admin||isSeed;
  if(poste==='admin'){admin=true;poste=isSeed?'resp_exploitation':'chef';}if(LEGACY[poste])poste=LEGACY[poste];if(!POSTES[poste])poste='autre';
  return {id:p.id||(p.invite?'inv:'+email:undefined),email,nom:p.nom||'',prenom:p.prenom||'',name:p.name||[p.prenom,p.nom].filter(Boolean).join(' ')||email,poste,admin:p.invite?false:admin,invite:!!p.invite,role:p.role||'soudeur',type:TYPES[p.type]?p.type:(poste==='visiteur'?'visiteur':'salarie'),rights:migrateRights(p.rights),sites:Array.isArray(p.sites)&&p.sites.length?p.sites:null,active:p.active!==false,local:!!p.local,created_at:p.created_at||null};}
export function effectiveRights(acc){const out={};if(!acc||acc.active===false){PERMS.forEach(([k])=>out[k]=false);return out;}
  if(acc.admin){PERMS.forEach(([k])=>out[k]=true);return out;}
  const base=posteRights(acc.poste);const cap=TYPE_CAP[acc.type]||null;
  PERMS.forEach(([k])=>{let v=!!base[k];if(cap&&cap[k]===false)v=false;if(acc.rights&&acc.rights[k]!==undefined)v=!!acc.rights[k];out[k]=v;}); // un ajustement personnel passe au-dessus du plafond : c'est l'administrateur qui décide
  Object.keys(DERIV).forEach(k=>{if(!(acc.rights&&acc.rights[k]!==undefined)&&!posteExplicit(acc.poste,k))out[k]=derivVal(k,out,acc);}); /* 10/12 : dérivé des droits EFFECTIFS (plafond et ajustements compris) */
  return out;}
// d'où vient un droit : admin · perso+ · perso- · plafond · poste · poste-
export function rightOrigin(acc,k){if(!acc||acc.active===false)return 'inactif';if(acc.admin)return 'admin';if(acc.rights&&acc.rights[k]!==undefined)return acc.rights[k]?'perso+':'perso-';if(!posteRights(acc.poste)[k])return 'poste-';const cap=TYPE_CAP[acc.type];if(cap&&cap[k]===false)return 'plafond';return 'poste';}
const ORIGIN_LABEL={admin:'★ administrateur','perso+':'ajout personnel','perso-':'retiré pour lui',plafond:'plafond du type',poste:'par le poste','poste-':'pas dans le poste',inactif:'compte inactif'};
// rôle « serveur » (ancienne colonne role, règles RLS du 18/08 : chef = tout, bureau = plans sans suppression, soudeur/manchonneur = fiches) déduit des droits effectifs
export function roleFor(acc){const e=effectiveRights(acc);if(acc.admin||e['site.delete'])return 'chef';
  if(['site.tracer','site.versions','stock.edit','phasage.edit','ts.qualify','weld.admin','hydro','conv.task','qse.manage','dossier.edit','export.doe','pointage.validate','affaires.edit','flotte.manage'].some(k=>e[k]))return 'bureau';
  return acc.poste==='manchonneur'?'manchonneur':'soudeur';}
// compte RÉEL (profil serveur), sans tenir compte d'un personnage de test
export function realAccount(){if(!A||!A.state.profile)return null;return normAccount(A.state.profile);}
const persona=u=>normAccount({id:'l:'+u.id,name:u.name,role:u.role,poste:u.poste||u.role,admin:u.id==='ethan',type:'salarie',active:true,local:true});
// compte courant : profil serveur si connecté — sauf 🧪 MODE TEST : un ADMINISTRATEUR connecté qui choisit un personnage (sélecteur du chantier) voit l'appli avec
// les droits de ce personnage (Ethan 08/10 : « avec un profil soudeur j'ai pu en supprimer 4 sans parler de crédit » — le personnage changeait la signature, pas les droits).
// Un compte non administrateur ne peut pas jouer un personnage (il resterait lui-même). Hors connexion : le personnage de démo (Ethan L. = administrateur).
/* 22/10 (Ethan : « j'arrive sur des profils test quand ça charge… même sur l'ordi d'un collègue, il faut enlever ça, que ça n'arrive jamais à personne : c'est ton
   compte ou rien » ; « alors que je suis connecté avec mon compte je n'ai pas la vraie appli ») : les PERSONNAGES DE DÉMO n'existent plus sur le site publié —
   seulement en local (localhost / 127.0.0.1 : développement, tests automatiques) ou avec ?demo=1 dans l'adresse. Connecté sans profil encore chargé : un compte
   « en chargement » SANS AUCUN DROIT d'écriture (visiteur), jamais un personnage. */
export const demoOK=()=>{try{const h=String(location.hostname||'');return /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(h)||location.protocol==='file:'||/[?&]demo=1(&|$)/.test(location.search||'');}catch(e){return true;}};
const PENDING_ACC={id:'pending',name:'Ton compte (chargement…)',email:'',role:'visiteur',poste:'visiteur',type:'visiteur',admin:false,active:true,pending:true};
export function currentAccount(){if(!A)return null;const S=A.state;
  if(S.profile){const real=normAccount(S.profile);if(S.userId==='__me'||!real.admin)return real;
    if(String(S.userId).startsWith('acc:')){const id=String(S.userId).slice(4);const acc=(S.accounts||[]).find(a=>String(a.id)===id);if(!acc)return real;return {...acc,test:!S.actAs,acting:!!S.actAs,via:real.name};} // 🧪 voir comme une VRAIE personne (lecture seule) — ou, 12/10 (Ethan : « que je puisse aussi faire des choses comme si j'étais la personne »), AGIR comme elle (state.actAs) : tout est signé de son nom, le serveur garde qui a réellement écrit (updated_by)
    const u=(A.users()||[]).find(x=>x.id===S.userId);if(!u)return real;const p=persona(u);p.test=!S.sandbox;p.sandbox=!!S.sandbox;return p;} /* bac à sable (10/10) : on AGIT comme le personnage de démo (rien ne part au serveur) ; sinon lecture seule */
  if(S.cloudUser)return normAccount(PENDING_ACC); /* 22/10 : connecté, profil pas encore là → lecture seule, jamais un personnage */
  if(!demoOK())return null; /* site publié, pas connecté : personne (l'écran de connexion) */
  const u=(A.users()||[]).find(x=>x.id===S.userId)||(A.users()||[])[0];if(!u)return null;return persona(u);}
export const isTesting=()=>{const a=currentAccount();return !!(a&&a.test);};
let cache={key:'',rights:null};
/* 23/12 : options nées aujourd'hui (Concepteur, bons de commande) — passées en Labo, leurs écrans disparaissent pour qui n'est pas testeur ; les droits du serveur ne bougent pas */
const OPT_DU_DROIT={'site.tracer':'concepteur','achats.bdc':'bdc','achats.bdcTous':'bdc'};
export function can(key){if(OPT_DU_DROIT[key]&&A&&!feat(OPT_DU_DROIT[key]))return false;if(!A)return true;const acc=currentAccount();const ck=acc?acc.id+'|'+acc.poste+'|'+acc.type+'|'+acc.admin+'|'+JSON.stringify(acc.rights||{})+'|'+acc.active+'|'+prVer:'none';if(cache.key!==ck){cache={key:ck,rights:effectiveRights(acc)};}return !!cache.rights[key];}
export const isAdmin=()=>{const a=currentAccount();return !!(a&&a.admin&&a.active!==false);};
export const canStep=n=>can('weld.admin')||can('weld.step'+n);
// chantiers autorisés (intérimaire / visiteur avec liste) : null = tous
/* 01/11 soir (Ethan : « l'intérimaire, plutôt que de cocher à quel chantier il a accès : comme les opérateurs, accès au chantier où il est au planning — pas la même
   logique qu'un compte invité d'une autre entreprise ») : la liste de chantiers ne vaut plus que pour un VISITEUR ; l'intérimaire suit le planning (espacePlannedSites). */
export function allowedSites(){const acc=currentAccount();if(!acc||acc.admin||!acc.sites||acc.type==='interim')return null;return acc.sites;}
/* ---------- magasin des comptes : serveur (profiles + invites via sql/comptes_acces_v2.sql) sinon appareil ---------- */
const LKEY='trace:accounts';
function localList(){try{return JSON.parse(localStorage.getItem(LKEY)||'[]')||[];}catch(e){return [];}}
function localSave(list){try{localStorage.setItem(LKEY,JSON.stringify(list));}catch(e){}}
export async function listAccounts(){let rows=[];let server=false;try{if(A.state.cloudUser){const r=await A.sync.listProfiles();if(r&&r.length){rows=r.map(normAccount);server=true;}
    if(server&&A.sync.listInvites){let inv=await A.sync.listInvites();if(!(inv&&inv.length)&&!isAdmin()&&A.sync.listInvitesPublic)inv=await A.sync.listInvitesPublic(); /* 13/10 soir : un compte non administrateur voit aussi les invités (annuaire : nom, poste) — sinon « prenom.nom » (début de l'adresse) et des équipes vides au planning */(inv||[]).forEach(i=>{const em=(i.email||'').toLowerCase();if(!em||rows.some(r=>r.email===em))return;rows.push(normAccount({...i,invite:true,active:true}));});}}}catch(e){console.warn(e);} // invitation = accès créé, personne pas encore connectée (table invites) : elle doit se voir et se régler comme les autres
  if(A.state.cloudUser&&!server&&Array.isArray(A.state.accounts)&&A.state.accounts.some(a=>a&&!a.local))return {rows:A.state.accounts,server:false,stale:true}; /* 30/10 soir (2910k) : lecture du serveur ratée (coupure) → on GARDE la dernière liste connue (Agir comme, annuaire, planning) au lieu de la vider */
  const loc=localList().map(x=>normAccount({...x,local:true}));const all=[...rows,...loc.filter(l=>!rows.some(r=>r.email&&r.email===l.email))];A.state.accounts=all;if(A.onAccounts)try{A.onAccounts(all);}catch(e){}return {rows:all,server};}
export async function createAccess(o){const email=String(o.email||'').trim().toLowerCase();if(!email.includes('@')||/\s/.test(email))return {error:'adresse e-mail invalide'};if(!o.nom&&!o.prenom)return {error:'nom ou prénom manquant'};if(!POSTES[o.poste])return {error:'poste inconnu'};
  const acc={email,nom:o.nom||'',prenom:o.prenom||'',poste:o.poste,type:TYPES[o.type]?o.type:(o.poste==='visiteur'?'visiteur':'salarie'),rights:o.rights||{},sites:o.sites&&o.sites.length?o.sites:null,active:true,admin:false,created_at:new Date().toISOString(),created_by:A.userName()};
  acc.role=roleFor(normAccount(acc));
  let where='appareil';if(A.state.cloudUser&&A.sync.inviteAccess){let err=null;try{err=await A.sync.inviteAccess(acc);}catch(e){err=String(e&&e.message||e);}if(!err)where='serveur';else{console.warn('invite',err);return {error:'pas créé — le serveur a répondu : '+(err==='hors ligne'?'connexion au serveur perdue (🩺 Diagnostic)':err)};}} /* 2910j : connecté, un refus du serveur ne crée plus un compte « sur cet appareil » en douce */
  if(where==='appareil'){const list=localList().filter(x=>x.email!==email);list.push({...acc,id:'loc:'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)});localSave(list);}
  cache.key='';return {ok:true,where};}
export async function updateAccount(acc,patch){patch={...patch};
  if(acc.invite){if('admin' in patch)return {error:'★ possible quand la personne se sera connectée une première fois'};if('active' in patch)return {error:'une invitation se retire (✕), elle ne se désactive pas'};const p={};['nom','prenom','poste','type','rights','sites'].forEach(k=>{if(k in patch)p[k]=patch[k];});if(!A.sync.updateInvite)return {error:'hors ligne'};const err=await A.sync.updateInvite(acc.email,p);if(err)return {error:err};cache.key='';return {ok:true,where:'serveur'};}
  const merged=normAccount({...acc,...patch});const role=roleFor(merged);if(role!==acc.role&&!acc.local)patch.role=role; // la colonne role suit les droits (règles serveur)
  let where='appareil';if(A.state.cloudUser&&!acc.local&&A.sync.adminSetProfile){try{const err=await A.sync.adminSetProfile(acc.id,patch);if(!err)where='serveur';else return {error:err};}catch(e){return {error:String(e)};}}
  if(where==='appareil'){const list=localList();const i=list.findIndex(x=>x.email===acc.email||x.id===acc.id);if(i>=0)list[i]={...list[i],...patch};else list.push({...acc,...patch,id:acc.id||('loc:'+Date.now().toString(36))});localSave(list);}
  if(A.state.profile&&acc.id===A.state.profile.id)Object.assign(A.state.profile,patch);cache.key='';return {ok:true,where};}
// après un changement de droits de poste : la colonne role des comptes du serveur suit (silencieux, au plus quelques appels)
export async function removeInvite(acc){if(!acc.invite||!A.sync.deleteInvite)return {error:'pas une invitation'};const err=await A.sync.deleteInvite(acc.email);return err?{error:err}:{ok:true};}
async function syncRoles(rows){if(!A.state.cloudUser||!A.sync.adminSetProfile)return 0;let n=0;for(const r of rows){if(r.local||r.invite)continue;const want=roleFor(r);if(want!==r.role){try{const err=await A.sync.adminSetProfile(r.id,{role:want});if(!err){r.role=want;n++;}}catch(e){console.warn(e);}}}return n;}
/* ---------- onglet ADMINISTRATEUR (écran d'accueil) ---------- */
const AD={view:'people',q:'',fam:'',poste:'',type:'',etat:'',sort:'name',pv:'list',pp:'soudeur',who:'site.delete',fn:'dossier',fnq:''};
let admRows=[],admServer=false,admEl=null,admMetas=[];
const ini=n=>String(n||'?').trim().split(/[\s.@_\-]+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
const chip=(t,bg,fg)=>`<span class="admChip" style="background:${bg};color:${fg}">${t}</span>`;
const typeChip=t=>t==='interim'?chip('intérim','#fff0e3','#b8560f'):t==='visiteur'?chip('visiteur','#eef0f3','#555'):'';
const countBy=poste=>admRows.filter(r=>r.poste===poste).length;
const posteOptions=sel=>Object.entries(FAMILLES).map(([f,fl])=>`<optgroup label="${esc(fl)}">${POSTES_DEF.filter(p=>p[2]===f).map(p=>`<option value="${p[0]}" ${sel===p[0]?'selected':''}>${esc(p[1])}</option>`).join('')}</optgroup>`).join('');
function filtered(){const q=norm(AD.q);let rows=admRows.filter(r=>{if(AD.fam&&POSTE_FAM[r.poste]!==AD.fam)return false;if(AD.poste&&r.poste!==AD.poste)return false;if(AD.type&&r.type!==AD.type)return false;
    if(AD.etat==='actif'&&!r.active)return false;if(AD.etat==='inactif'&&r.active)return false;if(AD.etat==='ajuste'&&!Object.keys(r.rights||{}).length&&!r.sites)return false;if(AD.etat==='admin'&&!r.admin)return false;if(AD.etat==='invite'&&!r.invite)return false;if(AD.etat==='connecte'&&r.invite)return false;
    if(q&&!norm(r.name+' '+r.prenom+' '+r.nom+' '+r.email+' '+posteLabel(r.poste)+' '+TYPES[r.type]).includes(q))return false;return true;});
  const pi=p=>POSTES_DEF.findIndex(x=>x[0]===p);
  const nk=a=>((a.nom||a.name)+' '+(a.prenom||'')).trim(); /* tri par NOM de famille puis prénom (liste RH) */
  rows.sort(AD.sort==='poste'?(a,b)=>(pi(a.poste)-pi(b.poste))||nk(a).localeCompare(nk(b),'fr'):AD.sort==='recent'?(a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||nk(a).localeCompare(nk(b),'fr'):(a,b)=>nk(a).localeCompare(nk(b),'fr'));return rows;}
export async function renderAdminHome(el){if(!el)return;if(!isAdmin()){el.innerHTML='<div class="card muted">Réservé à l\'administrateur.</div>';return;}
  admEl=el;el.innerHTML='<div class="card muted">Chargement des comptes…</div>';const {rows,server}=await listAccounts();admRows=rows;admServer=server;admMetas=(A.metas&&A.metas())||[];
  if(A.state.cloudUser&&!server&&A.srvCheck)try{A.srvCheck(true);}catch(e){} /* 2910j : connecté mais liste non lue → bandeau « connexion perdue » tout de suite */
  if(server){const n=await syncRoles(rows);if(n)console.info('rôles serveur réalignés :',n);}
  if(admEl!==el||(A.state&&(A.state.screen!=='home'||A.state.homeTab!=='admin')))return; /* 31/10 (lot co) : écran quitté pendant le chargement → ne rien peindre par-dessus Aujourd'hui */
  paint();}
/* 30/10 soir (2910j) : connecté mais la liste des comptes n'a pas pu être lue (serveur muet, session morte) — on le DIT, et on ne propose pas « Créer un accès »
   (qui aurait créé un compte sur l'appareil seulement) */
const srvKo=()=>!!(A&&A.state&&A.state.cloudUser)&&!admServer;
function srvKoHTML(){return `<div class="card admSrvKo"><b style="font-size:15px">⚠️ Liste des comptes non lue</b><div style="margin:4px 0 8px;font-size:13px">Le serveur n'a pas répondu à ta session. Les comptes sont toujours sur le serveur : ils reviennent dès que la connexion revient. Rien n'est créé ni modifié ici en attendant.</div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" data-srv="retry" style="min-height:44px">↻ Réessayer la connexion</button><button class="btn" data-srv="diag" style="min-height:44px">🩺 Diagnostic</button><button class="btn" id="admReload" style="min-height:44px">⟳ Relire la liste</button></div></div>`;}
function paint(){paint0();try{if(A&&A.tuHelp)A.tuHelp();}catch(e){}} /* 31/10 : « ? » des Réglages (tutoriel) après chaque rendu */
/* 04/12 (Ethan : « une harmonie dans la construction des modules ») : avec l'habillage premium (essai), les Réglages prennent le cadre commun des modules —
   rubriques à gauche (pastilles au téléphone), écran au centre. Mêmes boutons (data-av), mêmes écrans, même liaison (bind) ; sans premium, l'écran d'avant. */
function paintCadre(el,me){const v=AD.view;
  const NAV=[['people','👥','Personnes',`<b class="eq-badge">${admRows.length}</b>`],['orga','🏛','Organisation',''],['postes','🧩','Postes',''],['who','🔐','Accès par fonction',''],['options','🧪','Options',paliersOn()?' <b>●</b>':''],['entreprise','🏢','Entreprise','']].concat(A.sandboxHTML?[['sandbox','🧪','Bac à sable',A.state&&A.state.sandbox?' <b>●</b>':'']]:[]);
  const hint=admServer?'Comptes du serveur — ce que tu règles ici vaut sur tous les appareils.':srvKo()?'<b>Serveur muet</b> : tu es connecté, mais la liste des comptes n\'a pas pu être lue.':'<b>Hors connexion</b> : comptes et réglages gardés sur cet appareil ; ils seront sur tous les appareils une fois connecté.';
  el.innerHTML=`<div class="eq-app mc-adm"><div class="mc"><nav class="mc-nav admNav" aria-label="Rubriques des réglages"><div class="mc-nav__titre">Réglages</div>${NAV.map(([k,ic,t,x])=>`<button type="button" data-av="${k}" class="mc-it${v===k?' on':''}"${v===k?' aria-current="page"':''}><span class="mc-ic" aria-hidden="true">${ic}</span><span class="mc-t">${t}</span>${x}</button>`).join('')}</nav>
    <div class="mc-main"><div class="admHead"><div><h3 style="margin:0">⚙ Administrateur</h3><div class="hint">${hint}</div></div></div>
    ${srvKo()&&v!=='sandbox'?srvKoHTML():''}${srvKo()&&v==='people'?'':v==='people'?peopleHTML(me):v==='orga'?orgaHTML():v==='postes'?postesHTML():v==='options'?optionsHTML(me):v==='entreprise'?entrepriseHTML():v==='sandbox'&&A.sandboxHTML?A.sandboxHTML():whoHTML()}</div></div></div>`;
  bind(el,me);if(v==='sandbox'&&A.sandboxBind)A.sandboxBind(el);}
function paint0(){const el=admEl;if(!el)return;const me=currentAccount();
  if(premiumOn()){paintCadre(el,me);return;}
  el.innerHTML=`<div class="admHead"><div><h3 style="margin:0">⚙ Administrateur</h3><div class="hint">${admServer?'Comptes du serveur — ce que tu règles ici vaut sur tous les appareils.':srvKo()?'<b style="color:#b3261e">Serveur muet</b> : tu es connecté, mais la liste des comptes n\'a pas pu être lue.':'<b>Hors connexion</b> : comptes et réglages gardés sur cet appareil ; ils seront sur tous les appareils une fois connecté.'}</div></div>
    <div class="admNav"><button data-av="people" class="${AD.view==='people'?'on':''}">👥 Personnes <b>${admRows.length}</b></button><button data-av="orga" class="${AD.view==='orga'?'on':''}">🏛 Organisation</button><button data-av="postes" class="${AD.view==='postes'?'on':''}">🧩 Postes</button><button data-av="who" class="${AD.view==='who'?'on':''}">🔐 Accès par fonction</button><button data-av="options" class="${AD.view==='options'?'on':''}">🧪 Options${paliersOn()?' <b>●</b>':''}</button><button data-av="entreprise" class="${AD.view==='entreprise'?'on':''}">🏢 Entreprise</button>${A.sandboxHTML?`<button data-av="sandbox" class="${AD.view==='sandbox'?'on':''}">🧪 Bac à sable${A.state&&A.state.sandbox?' <b>●</b>':''}</button>`:''}</div></div>
    ${srvKo()&&AD.view!=='sandbox'?srvKoHTML():''}${srvKo()&&AD.view==='people'?'':AD.view==='people'?peopleHTML(me):AD.view==='orga'?orgaHTML():AD.view==='postes'?postesHTML():AD.view==='options'?optionsHTML(me):AD.view==='entreprise'?entrepriseHTML():AD.view==='sandbox'&&A.sandboxHTML?A.sandboxHTML():whoHTML()}`;
  bind(el,me);if(AD.view==='sandbox'&&A.sandboxBind)A.sandboxBind(el);} /* 10/10 : bac à sable (données de test injectables / retirables, jamais envoyées au serveur) */
/* ----- vue PERSONNES ----- */
function peopleHTML(me){const rows=filtered();const nI=admRows.filter(r=>r.type==='interim').length,nV=admRows.filter(r=>r.type==='visiteur').length,nOff=admRows.filter(r=>!r.active).length,nAdm=admRows.filter(r=>r.admin).length,nInv=admRows.filter(r=>r.invite).length;
  const prov=(A.provTodo&&A.provTodo())||[]; /* 12/10 : personnes créées depuis le planning (raccourci rapide), accès à finaliser ici */
  return `${palBannerHTML('people')}${prov.length?`<div class="card" style="border-color:#f0c48a;background:#fff8ee"><h3 style="margin:0 0 6px">⏳ ${prov.length} accès à finaliser</h3><div class="hint" style="margin:0 0 8px">Créé${prov.length>1?'s':''} depuis le planning pour placer tout de suite. Avec l'e-mail, l'accès part en une touche ; sans, demande-le (la personne ne peut rien faire dans l'appli tant qu'elle n'a pas d'accès).</div>
    ${prov.map(p=>`<div class="admAcc" data-prov="${esc(p.provId)}"><div class="admTop"><span class="ini" style="background:${famColor(p.poste)}">${esc(ini(p.name))}</span><div class="admWho"><b>${esc(p.name)}</b>${typeChip(p.type)}${p.agence?chip(esc(p.agence),'#fff0e3','#b8560f'):''}<br><span class="dim">${esc(posteLabel(p.poste))} · ${p.email?esc(p.email):'<b style=\"color:#9b2c22\">sans e-mail</b>'}${p.by?' · créé par '+esc(p.by):''}</span></div><button class="btn sm primary" data-admprov="${esc(p.provId)}">${p.email?'✓ Créer l\'accès':'✉ Finaliser'}</button><button class="btn sm" data-admprovx="${esc(p.provId)}" title="Retirer (erreur, doublon)" style="color:#d03b3b">✕</button></div></div>`).join('')}</div>`:''}<div class="card"><div class="admActions"><button class="btn primary" id="admNew">➕ Créer un accès</button><button class="btn" id="admBulk">📋 Plusieurs d'un coup</button>${admServer&&admRows.some(r=>r.invite)?`<button class="btn" id="admCodes" title="Un code de 1re connexion pour chaque personne jamais connectée de la liste affichée — QR à scanner, fiche à imprimer">🔐 Codes en série</button>`:''}</div>
   <div class="admTools"><input class="f" id="admQ" placeholder="🔍 Nom, e-mail, poste…" value="${esc(AD.q)}" autocomplete="off">
    <select class="f" id="admFam"><option value="">Toutes les familles</option>${Object.entries(FAMILLES).map(([k,v])=>`<option value="${k}" ${AD.fam===k?'selected':''}>${esc(v)}</option>`).join('')}</select>
    <select class="f" id="admPoste"><option value="">Tous les postes</option>${POSTES_DEF.filter(p=>!AD.fam||p[2]===AD.fam).map(p=>`<option value="${p[0]}" ${AD.poste===p[0]?'selected':''}>${esc(p[1])} (${countBy(p[0])})</option>`).join('')}</select>
    <select class="f" id="admType"><option value="">Tous les types</option>${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${AD.type===k?'selected':''}>${esc(v)}</option>`).join('')}</select>
    <select class="f" id="admEtat"><option value="">Tous les états</option><option value="actif" ${AD.etat==='actif'?'selected':''}>Actifs</option><option value="inactif" ${AD.etat==='inactif'?'selected':''}>Inactifs</option><option value="ajuste" ${AD.etat==='ajuste'?'selected':''}>Droits ou chantiers ajustés</option><option value="admin" ${AD.etat==='admin'?'selected':''}>Administrateurs</option><option value="invite" ${AD.etat==='invite'?'selected':''}>Invités (jamais connectés)</option><option value="connecte" ${AD.etat==='connecte'?'selected':''}>Déjà connectés</option></select>
    <select class="f" id="admSort"><option value="name" ${AD.sort==='name'?'selected':''}>Tri : nom de famille A → Z</option><option value="poste" ${AD.sort==='poste'?'selected':''}>Tri : poste</option><option value="recent" ${AD.sort==='recent'?'selected':''}>Tri : plus récents</option></select></div>
   <div class="admCount" id="admCount"><span id="admCountN">${countTxt(rows.length)}</span> · ${admRows.length} au total${nAdm?' · '+nAdm+' admin':''}${nI?' · '+nI+' intérim.':''}${nV?' · '+nV+' visiteur'+(nV>1?'s':''):''}${nOff?' · '+nOff+' inactif'+(nOff>1?'s':''):''}${nInv?' · <b>'+nInv+' invité'+(nInv>1?'s':'')+'</b> jamais connecté'+(nInv>1?'s':''):''}</div>
   <div class="admList" id="admList">${listHTML(rows,me)}</div>
   <div class="hint" style="margin-top:8px">Un salarié se connecte avec son e-mail entreprise, un intérimaire ou un visiteur avec son e-mail personnel. Première connexion (ou mot de passe oublié) : <b>🔐 code de connexion</b> sur sa carte — tu le lui donnes, il choisit son mot de passe sur l'écran d'accueil (sans e-mail). ★ = administrateur (tout, et cet onglet). Un compte inactif ne voit plus rien.</div></div>`;}
const countTxt=n=>n===0?'Personne ne correspond':n===1?'1 personne':n+' personnes';
function listHTML(rows,me){if(!rows.length)return `<div class="hint" style="padding:10px 2px">${admRows.length?'Aucun compte avec ces filtres.':'Aucun compte pour l\'instant — « Créer un accès », ou colle ta liste avec « Plusieurs d\'un coup ».'}</div>`;
  return rows.map(r=>{const eff=effectiveRights(r);const n=Object.values(eff).filter(Boolean).length;const ov=Object.keys(r.rights||{}).length;const isMe=me&&r.id===me.id;
   return `<div class="admAcc ${r.active?'':'off'}" data-acc="${esc(r.id)}"><div class="admTop"><span class="ini" style="background:${famColor(r.poste)}">${esc(ini(r.name))}</span><div class="admWho"><b>${esc(r.name)}</b>${isMe?chip('moi','#fff5cc','#6b5300'):''}${r.admin?chip('★ admin','#f3eefc','#6b4bd6'):''}${typeChip(r.type)}${r.invite?chip('invité · jamais connecté','#e8f0fb','#1c3d6b'):''}${r.active?'':chip('inactif','#fdecec','#a01212')}${personPalier(r)==='labo'?chip('🧪 labo','#e6f7ea','#1b6b36'):''}<br><span class="dim">${esc(r.email)}${r.local?' · sur cet appareil':''}</span></div><button class="admStar ${r.admin?'on':''}" data-admflag="${esc(r.id)}" title="${r.invite?'★ possible après sa première connexion':r.admin?'Retirer les pouvoirs d\'administrateur':'Donner les pouvoirs d\'administrateur (tout, et cet onglet)'}" ${r.invite?'disabled style="opacity:.35"':''}>★</button></div>
     <div class="admRow"><label>Poste <select class="f" data-adm="poste" data-id="${esc(r.id)}">${posteOptions(r.poste)}</select></label><label>Type <select class="f" data-adm="type" data-id="${esc(r.id)}">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${r.type===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label></div>
     <div class="admRow">${r.type==='interim'?`<span class="btn sm" style="cursor:default;opacity:.85" title="Comme un opérateur : les chantiers où il est au planning (semaine précédente, en cours, suivante)">📅 chantiers : selon le planning</span>`:`<button class="btn sm" data-admsites="${esc(r.id)}">🏗 ${r.sites?r.sites.length+' chantier'+(r.sites.length>1?'s':''):'tous les chantiers'}</button>`}<button class="btn sm" data-admrights="${esc(r.id)}">🔑 ${r.admin?'tout':n+' / '+PERMS.length}${ov?' · '+ov+' ajusté'+(ov>1?'s':''):''}</button><button class="btn sm${personPalier(r)==='labo'?' on':''}" data-admpalier="${esc(r.id)}" title="${personPalier(r)==='labo'?'Testeur Labo : voit toutes les options — repasser au Socle':'Socle : ne voit que la V1 — passer en Labo (voit toutes les options)'}">${personPalier(r)==='labo'?'🧪 Labo':'Socle'}</button>${codeBtn(r,isMe)}${r.invite?`<button class="btn sm" style="margin-left:auto;color:#d03b3b" data-admuninvite="${esc(r.id)}" title="Retirer l'invitation (la personne ne pourra pas se connecter)">✕ Retirer</button>`:`<label class="btn sm" style="margin-left:auto"><input type="checkbox" data-adm="active" data-id="${esc(r.id)}" ${r.active?'checked':''}> actif</label>`}</div></div>`;}).join('');}
/* ----- vue OPTIONS (paliers) — 30/10 (lot 2910h) ----- */
/* 30/10 soir (2910i, Ethan : « je suis affiché en Socle mais je vois quand même tout ») : l'état ALLUMÉ / ÉTEINT est la première chose qu'on voit, sur Options ET sur Personnes —
   éteint = tout le monde voit tout, les choix Socle / Labo sont préparés mais pas appliqués. */
function palBannerHTML(where){const on=paliersOn();const S=paliersSummary(admRows);const nL=S.labo.length,nP=S.people.length;
  return `<div class="card admPalBan ${on?'on':'off'}"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b style="font-size:15px">${on?(nL?'🧪 '+nL+' option'+(nL>1?'s':'')+' en Labo':'✓ Tout est en Socle'):'⏻ Paliers ÉTEINTS'}</b><div class="hint" style="margin:3px 0 0">${on?(nL?`Réservée${nL>1?'s':''} aux testeurs : <b>${nP} personne${nP>1?'s':''}</b> (voi${nP>1?'ent':'t'} tout) · les autres ne voient que le Socle.`:'Chacun voit tout ce que son poste permet. Une option pas prête ? Passe-la en 🧪 Labo : seuls les testeurs la verront, tout de suite.'):`Aujourd'hui <b>tout le monde voit tout</b>, toi compris. Les choix Socle / 🧪 Labo ${where==='people'?'des personnes (bouton de chaque fiche)':'ci-dessous'} sont préparés mais <b>pas appliqués</b> tant que c'est éteint.`}</div></div>
    ${on&&!nL?'':`<label class="btn ${on?'':'primary'}" style="min-height:44px;white-space:nowrap"><input type="checkbox" id="admPalOn" ${on?'checked':''}> ${on?'Éteindre : tout le monde voit tout':'Allumer les paliers'}</label>`}</div></div>`;}
function bindPalSwitch(el){const t=el.querySelector('#admPalOn');if(t)t.onchange=async()=>{const on=t.checked;if(on&&!confirm('Allumer les paliers : les personnes Socle ne verront plus les options Labo (onglets, tuiles, boutons). Toi aussi, sauf si tu te passes en 🧪 Labo. Continuer ?')){t.checked=false;return;}const res=await setPaliersOn(on);A.toast(res.error?('Refusé : '+res.error):(on?'Paliers allumés ('+res.where+') — chacun voit son palier':'Paliers éteints : tout le monde voit tout ('+res.where+')'));if(A.onPaliers)A.onPaliers();paint();};}
function optionsHTML(me){const S=paliersSummary(admRows);const on=paliersOn();const cfg=paliersCfg();
  const grp=MOD_ORDER.map(g=>{const rows=FEATURES.filter(f=>featModule(f)===g);if(!rows.length)return '';const ml=MOD_LABEL[g]||g;return `<div class="card admOptMod" data-mod="${g}" style="margin-top:8px"><div class="admModH">${/^Tracé /.test(ml)?logoTrace(22)+'<b>Tracé <i>'+esc(ml.slice(6))+'</i></b>':'<b>'+esc(ml)+'</b>'}<span class="dim">${rows.length} option${rows.length>1?'s':''}</span></div>${rows.map(f=>{ /* 31/10 (Ethan) : options rangées par MODULE */const k=f[0],p=palierOf(k),d=f[3];const nSee=admRows.filter(r=>r.active!==false&&featFor(r,k)).length;
    return `<div class="admOpt"><div class="admOptT"><b>${esc(f[1])}</b>${p!==d?' <span class="dim">(défaut : '+esc(PALIERS[d].split(' — ')[0])+')</span>':''}<div class="dim">${esc(f[4])}</div></div><div class="admOptS"><button class="btn sm${p==='socle'?' on':''}" data-admfeat="${k}:socle" title="Tout SCR voit cette option">Socle</button><button class="btn sm${p==='labo'?' on':''}" data-admfeat="${k}:labo" title="Seuls les testeurs Labo (et les personnes qui l'ont en plus) la voient">🧪 Labo</button><span class="dim" style="font-size:11.5px;white-space:nowrap">${on?nSee+' pers.':'tous'}</span></div></div>`;}).join('')}</div>`;}).join('');
  const labo=S.people.slice().sort((a,b)=>(a.name||'').localeCompare(b.name||'','fr'));
  return `${palBannerHTML('options')}<div class="card"><b>🧪 Paliers d'accès aux options</b><div class="hint" style="margin:2px 0 0">Un seul logiciel : le <b>Socle</b> (tout SCR) et le <b>Labo</b> (les options pas prêtes, pour les testeurs). Une option Labo n'existe pas à l'écran pour une personne Socle. Les droits des postes (🔑) ne changent pas.</div>
    ${on?'':'<div class="hint" style="margin-top:6px">Range d\'abord les options, désigne les testeurs (toi le premier, sinon tu ne verras plus que le Socle), puis allume.</div>'}
    <div style="margin-top:8px"><b>Testeurs Labo (${labo.length})</b> <span class="hint">— voient toutes les options · bouton « Socle / 🧪 Labo » dans la fiche de chaque personne (Personnes)</span><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${labo.length?labo.map(a=>`<span class="chip" style="background:#e6f7ea;color:#1b6b36">${esc(a.name)} <button class="mdX" data-admpalier="${esc(a.id)}" title="repasser au Socle" style="margin-left:4px">✕</button></span>`).join(''):'<span class="hint">personne pour l\'instant — pense à toi</span>'}</div></div>
    <div class="dim" style="margin-top:8px;font-size:12px">Options personnelles (une option en plus ou en moins pour une personne) : fiche de la personne → 🔑 droits → bas de la fenêtre.${cfg.at?' · Dernier réglage : '+esc(new Date(cfg.at).toLocaleString('fr-FR'))+(cfg.by?' par '+esc(cfg.by):''):''}</div></div>${grp}`;}
function bindOptions(el){bindPalSwitch(el);
  el.querySelectorAll('[data-admfeat]').forEach(b=>b.onclick=async()=>{const [k,p]=b.dataset.admfeat.split(':');if(p==='labo'&&palierOf(k)!=='labo'){const me=currentAccount();const n=admRows.filter(r=>r.active!==false&&personPalier(r)!=='labo').length;if(!confirm('Passer « '+((featDef(k)||[])[1]||k)+' » en Labo : elle disparaît pour '+n+' personne'+(n>1?'s':'')+(me&&personPalier(me)!=='labo'?', toi compris (passe-toi en 🧪 Labo pour la garder)':'')+'. Continuer ?'))return;}const res=await setFeatPalier(k,p);const d=featDef(k);A.toast(res.error?('Refusé : '+res.error):`${d?d[1]:k} → ${PALIERS[p].split(' — ')[0]} (${res.where})`);if(A.onPaliers)A.onPaliers();paint();});
  el.querySelectorAll('[data-admpalier]').forEach(b=>b.onclick=async()=>{const r=rowOf(b.dataset.admpalier);if(!r)return;const to=personPalier(r)==='labo'?'socle':'labo';const res=await setPersonPalier(r,to);A.toast(res.error?('Refusé : '+res.error):`${r.name} : ${to==='labo'?'🧪 Labo':'Socle'} (${res.where})`);if(A.onPaliers)A.onPaliers();paint();});}
/* ----- vue ENTREPRISE — 30/10 (charte « Tracé ») : logo et nom affichés à droite du bandeau, chez tout le monde (réglage partagé « entreprise ») ----- */
let ENTP={}; // saisie en cours (nom, logo) tant que ce n'est pas enregistré
const entCur=()=>{const e=(A&&A.entGet&&A.entGet())||{};return {name:ENTP.name!==undefined?ENTP.name:(e.name||''),logo:ENTP.logo!==undefined?ENTP.logo:(e.logo||null)};};
function entPrevHTML(){const v=entCur();const co=entHTML(v);
  return `<div class="entPrev" style="width:360px;max-width:100%"><div class="tb"><div class="tbBand"><span class="tbLogo">${logoTrace(34)}</span><span class="tbMod"><span class="tbName">Tracé</span><span class="tbModName">Concepteur</span></span><span class="tbCo">${co}</span></div><div class="tbCtx"><b style="color:#2B1B5A">Téléphone · 360 px</b></div></div></div>
   <div class="entPrev tbPc" style="width:640px;max-width:100%"><div class="tb"><div class="tbBand"><span class="tbLogo">${logoTrace(40)}</span><span class="tbMod"><span class="tbName">Tracé</span><span class="tbModName">Affaires</span><span class="tbChev">▾</span></span><span class="tbCo">${co}</span><span class="ava" style="display:flex">EL</span></div><div class="tbCtx"><b style="color:#2B1B5A">Ordinateur · affichage large</b></div></div></div>`;}
function entrepriseHTML(){const v=entCur();const e=(A&&A.entGet&&A.entGet())||{};
  return `<div class="card"><b>🏢 L'entreprise</b><div class="hint" style="margin:2px 0 8px">Logo et nom affichés <b>à droite du bandeau</b>, sur tous les écrans, chez tout le monde. PNG, SVG, JPG ou WebP, 200 Ko au plus : réduit pour tenir (112 × 36 px au téléphone, 132 × 40 px sur ordinateur), jamais rogné. Sans logo : le nom en texte.</div>
   <label class="f" for="entName">Nom de l'entreprise</label><input class="f" id="entName" maxlength="60" value="${esc(v.name)}" placeholder="SCR">
   <label class="f" for="entFile" style="margin-top:8px;display:block">Logo</label><input type="file" id="entFile" accept="image/png,image/svg+xml,image/jpeg,image/webp" style="min-height:44px">
   <div class="hint" id="entMsg" style="margin-top:4px">${ENTP.logo!==undefined||ENTP.name!==undefined?'Pas encore enregistré : « Enregistrer » pour l\'appliquer à tout le monde.':e.at?'Enregistré le '+esc(new Date(e.at).toLocaleString('fr-FR'))+(e.by?' par '+esc(e.by):''):''}</div>
   <div id="entPrevs" style="display:flex;flex-direction:column;gap:10px;margin-top:10px">${entPrevHTML()}</div>
   <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" id="entOk" style="min-height:44px">Enregistrer</button>${v.logo?'<button class="btn" id="entDel" style="min-height:44px">Retirer le logo</button>':''}${ENTP.logo!==undefined||ENTP.name!==undefined?'<button class="btn" id="entUndo" style="min-height:44px">Annuler</button>':''}</div></div>${bdcEntHTML(e)}${signEntHTML(e)}${modulesEntHTML()}`;}
/* 23/12 (Ethan : « un BDC doit contenir les infos légales de l'entreprise, non ? » — oui) : imprimées en bas de chaque bon de commande */
function bdcEntHTML(e){const B=e.bdc||{};return `<div class="card" id="entBdcCard"><b>🧾 Bons de commande : mentions de l'entreprise</b><div class="hint" style="margin:2px 0 8px">Imprimées en bas de chaque bon. Obligatoires : nom et forme de la société, capital, siège, SIREN, RCS et ville du greffe. Utiles : téléphone, mail, n° de TVA.</div><label class="f" for="entLegal">Mentions légales</label><textarea class="f" id="entLegal" maxlength="900" style="min-height:96px" placeholder="Nom de la société, SARL au capital de … € | adresse du siège | SIRET … | RCS Ville … | TVA FR…">${esc(B.legal||'')}</textarea><label class="f" for="entFactur" style="margin-top:6px">Où le fournisseur envoie sa facture</label><input class="f" id="entFactur" maxlength="300" value="${esc(B.factur||'')}" placeholder="adresse ou mail de la compta"><div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" id="entBdcOk" style="min-height:44px">Enregistrer</button></div></div>`;}
/* 01/11 soir (Ethan : « la note RGPD était au nom du profil, pas du DG ») : qui signe les courriers de l'entreprise et qui est le référent RGPD — ils remplissent les
   « [[À COMPLÉTER : nom du gérant / du signataire / du référent RGPD]] » des documents à signer (jamais le nom du lecteur) */
function signEntHTML(e){const S=e.sign||{},R=e.rgpd||{};return `<div class="card" id="entSignCard"><b>✍ Signataire des courriers et référent RGPD</b><div class="hint" style="margin:2px 0 8px">Ils complètent les documents à signer (lettres du dirigeant, note RGPD…). Sans réglage, le repère « à compléter » reste affiché — jamais le nom de la personne qui lit.</div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div><label class="f" for="entSignNom">Signataire (nom)</label><input class="f" id="entSignNom" maxlength="120" value="${esc(S.nom||'')}" placeholder="Prénom NOM du dirigeant"></div><div><label class="f" for="entSignTitre">Sa fonction</label><input class="f" id="entSignTitre" maxlength="120" value="${esc(S.titre||'')}" placeholder="Directeur général"></div>
   <div><label class="f" for="entRgpdNom">Référent RGPD (nom)</label><input class="f" id="entRgpdNom" maxlength="120" value="${esc(R.nom||'')}" placeholder="Prénom NOM"></div><div><label class="f" for="entRgpdMail">Son e-mail</label><input class="f" id="entRgpdMail" type="email" maxlength="120" value="${esc(R.email||'')}" placeholder="rgpd@…"></div>
   <div style="grid-column:1/-1"><label class="f" for="entRgpdHeb">Hébergement des données (région du serveur Supabase)</label><input class="f" id="entRgpdHeb" maxlength="120" value="${esc(R.heberg||'')}" placeholder="ex. Union européenne — Paris (eu-west-3)"><div class="hint" style="margin:2px 0 0">Affiché dans « 🔒 Tes données dans Tracé ». À lire dans Supabase : la région du projet.</div></div></div>
   <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" id="entSignOk" style="min-height:44px">Enregistrer</button><span class="hint" id="entSignMsg"></span></div></div>`;}
/* 31/10 (Ethan : « si les modules Magasin ou Flotte ne sont pas pris, ça ne doit pas apparaître ») : les MODULES DE L'ENTREPRISE — un module décoché disparaît pour tout le monde, partout (son onglet, le menu des modules, ses options et leurs accès depuis les autres modules) */
function modulesEntHTML(){const off=new Set(modulesOff());const row=k=>{const m=MODULES[k];if(!m)return '';const msk=k!=='magasin'&&moduleMasked(k); /* 23/12 : Magasin est pris (les demandes de matériel) ; seul son stock est masqué */const on=!off.has(k)&&!msk;return `<label class="admModEnt" style="display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 4px;border-bottom:1px solid #EEE${msk?';opacity:.6':''}"><input type="checkbox" data-modent="${k}" ${on?'checked':''}${msk?' disabled':''} style="width:24px;height:24px;flex:none">${tuileModule(k,32)}<span style="flex:1;min-width:0"><b>Tracé ${esc(m.label)}</b><br><small class="hint">${esc(m.desc)}</small></span><span class="hint" style="flex:none">${msk?'masqué pour l\'instant':on?'pris':'non pris'}</span></label>`;}; /* 09/12 soir : Flotte et Magasin masqués (paliers.js : MOD_MASK) */
  return `<div class="card" id="modEntCard"><b>🧩 Modules de l'entreprise</b><div class="hint" style="margin:2px 0 8px">Ce que l'entreprise a pris. Un module décoché disparaît <b>pour tout le monde et partout</b> : son onglet, le menu des modules, ses options (y compris leurs accès depuis Pilotage ou Compagnon). Tracé Chantier, Compagnon et Équipe sont toujours là.</div>${MODULES_OPTION.map(row).join('')}<div class="hint" id="modEntMsg" style="margin-top:6px"></div></div>`;}
function bindEntreprise(el){const nm=el.querySelector('#entName');if(nm)nm.oninput=()=>{ENTP.name=nm.value;const p=el.querySelector('#entPrevs');if(p)p.innerHTML=entPrevHTML();};
  const msg=t=>{const m=el.querySelector('#entMsg');if(m)m.textContent=t;};
  const f=el.querySelector('#entFile');if(f)f.onchange=()=>{const file=f.files&&f.files[0];if(!file)return;
    if(!/^image\/(png|svg\+xml|jpeg|webp)$/.test(file.type)){msg('Format refusé : PNG, SVG, JPG ou WebP.');return;}
    if(file.size>200*1024){msg('Trop lourd ('+Math.round(file.size/1024)+' Ko) : 200 Ko au plus.');return;}
    const r=new FileReader();r.onload=()=>{const url=String(r.result||'');const img=new Image();img.onload=()=>{ENTP.logo=url;paint();};img.onerror=()=>msg('Image illisible.');img.src=url;};r.onerror=()=>msg('Fichier illisible.');r.readAsDataURL(file);};
  const ok=el.querySelector('#entOk');if(ok)ok.onclick=async()=>{if(!A.entSave){A.toast('Indisponible');return;}ok.disabled=true;const res=await A.entSave(entCur());ok.disabled=false;
    A.toast(res.error?'Refusé : '+res.error:`${entName(entCur())} : bandeau à jour (${res.where})`);if(!res.error){ENTP={};paint();}};
  const del=el.querySelector('#entDel');if(del)del.onclick=()=>{ENTP.logo=null;paint();};
  const so=el.querySelector('#entSignOk');if(so)so.onclick=async()=>{if(!A.entSave){A.toast('Indisponible');return;}const g=id=>(el.querySelector('#'+id)||{}).value||'';const e0=(A.entGet&&A.entGet())||{};so.disabled=true;
    const res=await A.entSave({name:e0.name||'',logo:e0.logo||null,sign:{nom:g('entSignNom'),titre:g('entSignTitre')},rgpd:{nom:g('entRgpdNom'),email:g('entRgpdMail'),heberg:g('entRgpdHeb')}}); /* 26/11 : + région d'hébergement (page « Tes données ») */so.disabled=false;
    A.toast(res.error?'Refusé : '+res.error:'✍ Signataire et référent RGPD enregistrés ('+res.where+') : les documents à signer les affichent');};
  const bo=el.querySelector('#entBdcOk');if(bo)bo.onclick=async()=>{if(!A.entSave){A.toast('Indisponible');return;}const g=id=>(el.querySelector('#'+id)||{}).value||'';const e0=(A.entGet&&A.entGet())||{};bo.disabled=true;const res=await A.entSave({name:e0.name||'',logo:e0.logo||null,bdc:{legal:g('entLegal'),factur:g('entFactur')}});bo.disabled=false;A.toast(res.error?'Refusé : '+res.error:'✓ Mentions des bons de commande enregistrées ('+res.where+')');}; /* 23/12 */
  const un=el.querySelector('#entUndo');if(un)un.onclick=()=>{ENTP={};paint();};
  el.querySelectorAll('[data-modent]').forEach(cb=>cb.onchange=async()=>{const off=new Set(modulesOff());if(cb.checked)off.delete(cb.dataset.modent);else off.add(cb.dataset.modent);cb.disabled=true;const res=await saveModules([...off]);cb.disabled=false;
    if(res.error){cb.checked=!cb.checked;A.toast('Refusé : '+res.error);return;}A.toast((cb.checked?'Module pris : ':'Module retiré : ')+'Tracé '+((MODULES[cb.dataset.modent]||{}).label||cb.dataset.modent)+' ('+res.where+')');if(A.renderHome)A.renderHome();else paint();});}
/* ----- vue POSTES ----- */
function postesHTML(){const diffAll=POSTES_DEF.filter(p=>posteDiff(p[0]).length).length;
  return `<div class="card"><div class="hint" style="margin-top:0">Les droits d'un poste valent pour toutes les personnes de ce poste (sauf ajustement personnel, bouton 🔑 de la personne). Un intérimaire est en plus plafonné au terrain, un visiteur au regard. Coche / décoche : c'est enregistré tout de suite.${diffAll?' <b>'+diffAll+' poste'+(diffAll>1?'s':'')+' modifié'+(diffAll>1?'s':'')+'</b> par rapport aux défauts SCR.':''}</div>
   <div class="admSeg"><button data-pv="list" class="${AD.pv==='list'?'on':''}">Par poste</button><button data-pv="table" class="${AD.pv==='table'?'on':''}">Tableau complet</button></div>
   ${AD.pv==='list'?posteListHTML():posteTableHTML()}
   <div class="hint" style="margin-top:8px">◌ = droit prévu, pas encore vérifié par l'appli (réglable dès maintenant, appliqué quand la fonction arrivera).</div></div>`;}
function posteListHTML(){const p=AD.pp;const rights=posteRights(p);const diff=posteDiff(p);const base=DEFAULT_RIGHTS[p]||{};const n=countBy(p);
  return `<div class="admFams">${Object.entries(FAMILLES).map(([f,fl])=>`<div class="admFam"><div class="admFamT"><span class="famDot" style="background:${FAM_COLOR[f]}"></span>${esc(fl)}</div><div class="admChips">${POSTES_DEF.filter(x=>x[2]===f).map(x=>`<button class="pchip ${AD.pp===x[0]?'on':''}" data-pp="${x[0]}" style="--c:${FAM_COLOR[f]}">${esc(x[1])}${countBy(x[0])?' <b>'+countBy(x[0])+'</b>':''}${posteDiff(x[0]).length?' <i title="modifié par rapport aux défauts SCR">●</i>':''}</button>`).join('')}</div></div>`).join('')}</div>
   <div class="admPoste"><div class="admPosteH"><span class="ini" style="background:${famColor(p)}">${esc(POSTE_SHORT[p].slice(0,2))}</span><div style="flex:1;min-width:0"><h3 style="margin:0">${esc(POSTES[p])}</h3><div class="dim">${n?n+' personne'+(n>1?'s':''):'personne pour l\'instant'} · ${Object.values(rights).filter(Boolean).length} / ${PERMS.length} droits${diff.length?' · <b>'+diff.length+' écart'+(diff.length>1?'s':'')+' avec les défauts SCR</b>':' · défauts SCR'}</div></div>${diff.length?`<button class="btn sm" id="admPReset">↺ Défauts SCR</button>`:''}</div>
    ${GROUPS.map(g=>`<div class="admGrp">${esc(g)}</div>`+PERMS.filter(x=>x[2]===g).map(([k,lab])=>`<label class="admPerm"><input type="checkbox" data-pr="${k}" ${rights[k]?'checked':''}><span>${esc(lab)}${PENDING.has(k)?' <span class="dim" title="prévu">◌</span>':''}${diff.includes(k)?' '+chip('≠ SCR : '+(base[k]?'oui':'non'),'#fff0e3','#b8560f'):''}</span></label>`).join('')+(g===G_ANNUL?`<div class="admPerm" style="align-items:center"><input type="number" min="0" max="99" class="f" data-pcred value="${posteCredits(p)}" style="width:64px;padding:4px 6px;text-align:center" ${rights['weld.admin']?'disabled':''}><span><b>Crédits d'annulation par semaine</b> (7 jours glissants) — au-delà, demande au chef${rights['weld.admin']?' · <span class="dim">sans objet : ce poste corrige les fiches, illimité</span>':''}${diff.includes('undo.credits')?' '+chip('≠ SCR : '+defaultCredits(p),'#fff0e3','#b8560f'):' <span class="dim">· défaut SCR : '+defaultCredits(p)+'</span>'}<br><span class="dim" style="font-size:10.5px">Intérimaire : toujours 0 (chaque annulation passe par le chef). Réglable aussi personne par personne (🔑).</span></span></div>`:'')).join('')}
   </div>`;}
function posteTableHTML(){const caps=[['interim','Intérim.','plafond intérimaire (fixe)'],['visiteur','Visit.','plafond visiteur (fixe)']];
  return `<div class="admMxWrap"><table class="admMx"><thead><tr><th class="mxl">Droit</th>${POSTES_DEF.map(p=>`<th style="border-top:3px solid ${FAM_COLOR[p[2]]}" title="${esc(p[1])}${posteDiff(p[0]).length?' — modifié':''}"><span>${esc(p[3])}</span><small>${countBy(p[0])||'·'}</small></th>`).join('')}${caps.map(c=>`<th class="mxcap" title="${c[2]}"><span>${c[1]}</span><small>plaf.</small></th>`).join('')}</tr></thead><tbody>
   ${GROUPS.map(g=>`<tr class="mxg"><td colspan="${POSTES_DEF.length+3}">${esc(g)}</td></tr>`+PERMS.filter(x=>x[2]===g).map(([k,lab])=>`<tr><td class="mxl" title="${esc(lab)}">${esc(lab.length>38?lab.slice(0,37)+'…':lab)}${PENDING.has(k)?' <span class="dim">◌</span>':''}</td>${POSTES_DEF.map(p=>{const on=posteRights(p[0])[k];const mod=(PR[p[0]]||{})[k]!==undefined;return `<td class="mxc ${on?'on':''} ${mod?'mod':''}" data-mx="${p[0]}|${k}" title="${esc(p[1])} — ${esc(lab)}${mod?' (modifié, défaut SCR : '+((DEFAULT_RIGHTS[p[0]]||{})[k]?'oui':'non')+')':''}">${on?'✓':'·'}</td>`;}).join('')}${caps.map(c=>`<td class="mxcap">${TYPE_CAP[c[0]][k]?'<span class="ok">✓</span>':'<span class="ko">✕</span>'}</td>`).join('')}</tr>`).join('')).join('')}<tr class="mxg"><td colspan="${POSTES_DEF.length+3}">Crédits d'annulation / semaine</td></tr><tr><td class="mxl" title="au-delà, demande au chef ; illimité pour qui corrige les fiches">Crédits / semaine</td>${POSTES_DEF.map(p=>{const r=posteRights(p[0]);const mod=(PR[p[0]]||{})['undo.credits']!==undefined;return r['weld.admin']?`<td class="mxcap" title="illimité (corrige les fiches)">∞</td>`:`<td class="mxc mxn ${mod?'mod':''}" data-mxc="${p[0]}" title="${esc(p[1])} — crédits par semaine (défaut SCR : ${defaultCredits(p[0])})">${posteCredits(p[0])}</td>`;}).join('')}<td class="mxcap" title="intérimaire : toujours une demande">0</td><td class="mxcap">—</td></tr></tbody></table></div>
   <div class="hint">Touche une case pour changer le droit du poste. Point orange = modifié par rapport aux défauts SCR. Les deux dernières colonnes sont les plafonds des intérimaires et des visiteurs (fixes).</div>`;}
/* ----- vue ORGANISATION — 07/12 nuit (lot C, Ethan, Word v2 L4 : « un tableau clair de tout le monde et qui est son N+1 ; dans Administration, pas dans RH ») :
   le tableau vient du module RH (tracerh.js : N+1 réglés, règles par métier, qui accorde les congés), par app.js → espace.js (espaceOrgaRender) ----- */
function orgaHTML(){return `<div id="admOrga"><div class="card muted">Chargement de l'organisation…</div></div>`;}
/** 07/12 nuit : ouvrir une rubrique de l'administration depuis un autre module (RH → « Régler dans Administration → Organisation ») */
export function adminView(v){if(['people','orga','postes','who','options','entreprise','sandbox'].includes(v))AD.view=v;}
/* ----- vue QUI PEUT QUOI ----- */
/* 24/11 (Ethan, L35 : « réorganiser tout ce qui est droit admin, par module / fonctionnalité ») : la liste par module — chaque droit, combien de personnes l'ont ; touche → le détail dessous */
function whoModsHTML(){const k=AD.who;return `<div class="card" data-whomods="1"><h3 style="margin:0 0 4px">Par module</h3><div class="hint" style="margin-bottom:6px">Chaque module, ses droits et le nombre de personnes qui les ont. Touche un droit : le détail (postes, personnes, d'où vient le droit) s'affiche dessous.</div>${GROUPS.map(g=>{const L=PERMS.filter(x=>x[2]===g);return `<details class="admMod" data-whog="${esc(g)}"${L.some(x=>x[0]===k)?' open':''}><summary><b>${esc(g)}</b> <span class="dim">· ${L.length} droit${L.length>1?'s':''}</span></summary>${L.map(([kk,l])=>{const n=admRows.filter(r=>effectiveRights(r)[kk]).length;return `<button type="button" class="admWhoR${kk===k?' on':''}" data-whok="${kk}" title="${esc(l)}"><span>${esc(l.split(' — ')[0])}</span><b>${n}</b></button>`;}).join('')}</details>`;}).join('')}</div>`;}
/* ----- vue ACCÈS PAR FONCTION — 07/12 nuit (lot C, Ethan, Word v2 L16 : « dans Administration, l'inverse : chercher une fonctionnalité, puis à partir de celle-ci
   décider quel poste ou qui y a accès ; le qui peut quoi a l'air de le faire mais c'est pas super clair et très détaillé — qui peut poser des docs, qui juste en lecture,
   qui voit rien ») : une fonction = un droit de LECTURE et / ou un droit d'ÉCRITURE de la liste des droits (rien de nouveau côté serveur) ; trois niveaux
   (rien · lecture · écriture), réglés poste par poste (défauts des postes, app_settings.poste_rights) et en exception personne par personne (ajustement personnel). ----- */
// {id, t (titre), r (droit de lecture ; null = tout le monde lit), w (droit d'écriture ; null = rien à écrire), L (libellés des niveaux), d (ce que ça veut dire)}
const FN=[
 {id:'chantier',t:'Voir les chantiers',r:'plan.view',w:null,d:'Le plan, les fiches de soudure, le récap. « Rien » : ne voit aucun chantier.'},
 {id:'dossier',t:'Dossier administratif du chantier (DICT, PPSPS, plans d\'exé…)',r:'plan.view',w:'dossier.edit',d:'Lecture : ouvre les pièces. Écriture : dépose et retire des pièces.'},
 {id:'conv',t:'Conversation du chantier',r:'plan.view',w:'conv.post',d:'Lecture : lit les messages. Écriture : écrit, notes sur le plan, photos.'},
 {id:'taches',t:'Tâches de la conversation',r:'plan.view',w:'conv.task',d:'Écriture : crée et assigne des tâches.'},
 {id:'s1',t:'Soudure : étape 1 (la soudure)',r:'plan.view',w:'weld.step1',d:'Écriture : prend la photo de sa soudure et la valide.'},
 {id:'s1for',t:'Étape 1 pour le compte du soudeur',r:'plan.view',w:'weld.step1.for',d:'Écriture : prend la photo et la valide au nom du soudeur de l\'équipe.'},
 {id:'s2',t:'Soudure : étape 2 (fils raccordés + DH)',r:'plan.view',w:'weld.step2'},
 {id:'s3',t:'Soudure : étape 3 (manchon posé)',r:'plan.view',w:'weld.step3'},
 {id:'s4',t:'Soudure : étape 4 (moussage + finition)',r:'plan.view',w:'weld.step4'},
 {id:'extra',t:'Ajouter une soudure sur le plan',r:'plan.view',w:'weld.extra'},
 {id:'transfer',t:'Transférer l\'avancement d\'une soudure',r:'plan.view',w:'weld.transfer'},
 {id:'dh',t:'DH : mesures, défauts, bouclage',r:'plan.view',w:'dh.measure'},
 {id:'corr',t:'Corriger une fiche de soudure',r:'plan.view',w:'weld.admin',d:'Écriture : contrôle, annuler une étape, remettre « à souder ».'},
 {id:'undo',t:'Annuler ses propres saisies',r:null,w:'undo.own',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'undoval',t:'Valider les annulations des autres',r:null,w:'undo.validate',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'hydro',t:'Hydro : essais, hydrants, calendrier',r:'plan.view',w:'hydro'},
 {id:'stock',t:'Stock du chantier : livraisons, zones',r:'plan.view',w:'stock.edit'},
 {id:'phasage',t:'Tronçons : découpe, dates, cadences',r:'plan.view',w:'phasage.edit',d:'Écriture : découpe le chantier en tronçons, dates, cadences du chantier (le Phasage est masqué : même droit).'},
 {id:'modifs',t:'Modifications du tracé (TS, compris, mémoire)',r:'plan.view',w:'ts.qualify'},
 {id:'doe',t:'Export DOE (carnet, plan, photos)',r:null,w:'export.doe',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'qse',t:'QSE : accueils, quarts d\'heure, documents',r:'qse.sign',w:'qse.manage',L:{lecture:'Émarge'},d:'Lecture : lit et émarge. Écriture : crée les accueils et quarts d\'heure, dépose les documents.'},
 {id:'pointer',t:'Pointer sa journée',r:null,w:'pointage.self',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'valider',t:'Valider les pointages de l\'équipe',r:null,w:'pointage.validate',L:{lecture:'Non',ecriture:'Oui'},d:'Le niveau (visa du chef, validation du conducteur, validation définitive) vient du poste.'},
 {id:'tracer',t:'Traceur : créer / modifier un réseau',r:'plan.view',w:'site.tracer'},
 {id:'versions',t:'Versions du plan (historique, restauration)',r:'plan.view',w:'site.versions'},
 {id:'delete',t:'Supprimer un chantier',r:null,w:'site.delete',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'equipe',t:'Équipe et planning',r:'team.view',w:'planning.edit',d:'Lecture : voit l\'équipe (noms, postes). Écriture : place les équipes, fiche chantier.'},
 {id:'rh',t:'RH : contrats et compteurs d\'heures',r:'rh.voir',w:'rh.edit'},
 {id:'abs',t:'Absences et congés : saisir, accorder',r:null,w:'rh.abs',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'nav',t:'Navettes de paie : contrôler',r:null,w:'rh.nav',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'affaires',t:'Affaires : chiffrages, situations, facturation',r:'affaires.view',w:'affaires.edit'},
 {id:'prix',t:'Base de prix SCR',r:null,w:'prix.edit',L:{lecture:'Non',ecriture:'Modifie'}},
 {id:'bdc',t:'Bons de commande : en faire',r:null,w:'achats.bdc',L:{lecture:'Non',ecriture:'Oui'},d:'Au-delà du plafond du poste (Affaire → Réglages → Plafonds), le bon part en validation chez le N+1 (Organisation).'},
 {id:'bdcTous',t:'Bons de commande : voir ceux de toutes les agences',r:null,w:'achats.bdcTous',L:{lecture:'Non',ecriture:'Oui'},d:'Sans ce droit : ses bons, ceux de ses chantiers, de son secteur (responsables) et ceux à valider.'},
 {id:'flotte',t:'Flotte : véhicules, contrôles, affectations',r:null,w:'flotte.manage',L:{lecture:'Non',ecriture:'Gère'}},
 {id:'mag',t:'Magasin : demandes, stock, réceptions',r:null,w:'mag.manage',L:{lecture:'Non',ecriture:'Gère'}},
 {id:'objectifs',t:'Objectifs des équipes',r:null,w:'pil.objectifs',L:{lecture:'Non',ecriture:'Oui'},d:'Missions par chantier → équipe → jour. Sans réglage : comme « Planning » (écriture).'},
 {id:'agenda',t:'Ma semaine (agenda, Outlook)',r:null,w:'pil.agenda',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'prod',t:'Production par équipe',r:null,w:'pil.prod',L:{lecture:'Non',ecriture:'Oui'},d:'Heures de chacun, production de l\'équipe face aux objectifs.'},
 {id:'paie',t:'Variables de paie · rapport RH',r:null,w:'pil.paie',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'gd',t:'Grands déplacements',r:null,w:'pil.gd',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'frais',t:'Notes de frais à valider et classer',r:null,w:'pil.frais',L:{lecture:'Non',ecriture:'Oui'},d:'Valider, classer en dépense du chantier ou hors chantier.'},
 {id:'dem',t:'Demandes de matériel : préparer, remettre',r:null,w:'pil.dem',L:{lecture:'Non',ecriture:'Oui'},d:'À préparer, prêtes, reliquats. Tout le monde peut demander et suivre ses demandes ; le chef et le conducteur voient celles de leurs chantiers.'},
 {id:'secu',t:'Sécurité : quart d\'heure, contrôles chantier, habilitations',r:null,w:'pil.secu',L:{lecture:'Non',ecriture:'Oui'}},
 {id:'com',t:'Communication interne : publier',r:null,w:'com.publier',L:{lecture:'Lit',ecriture:'Publie'},d:'Tout le monde lit. « Publie » : publie une info (actualités, résultats, événements).'},
];
ONGLETS.forEach(([m,o,lab,,qui])=>FN.push({id:'ong_'+m+'_'+o,t:'Onglet « '+lab+' »',r:null,w:ongKey(m,o),L:{lecture:'Non',ecriture:'Oui'},d:'Sans réglage : '+qui+', comme avant. « Non » masque l\'onglet ; « Oui » l\'affiche (pour qui ouvre le module).'})); /* 14/12 (L37) */
FN.forEach(f=>{f.g=((PERMS.find(p=>p[0]===(f.w||f.r))||[])[2])||'Autres';});
/* 09/12 soir (Ethan, L20 : « le principe est vraiment bien mais il faut que ce soit classé par module, un peu mieux rangé ») : les fonctions RANGÉES PAR MODULE
   (l'ordre du menu des modules), et dans Tracé Chantier par thème ; les modules masqués ou non pris n'apparaissent pas. */
const FN_MOD=[['chantier',[['Plan, dossier, conversation',['chantier','dossier','conv','taches']],['Soudures',['s1','s1for','s2','s3','s4','extra','transfer','corr','undo','undoval']],['Technique',['dh','hydro','stock','phasage','modifs']],['DOE et sécurité',['doe','qse']],['Administration du chantier',['versions','delete']]]],
  ['concepteur',[['',['tracer']]]],['pilotage',[['Planning & objectifs',['equipe','objectifs','agenda']],['Heures & production',['valider','prod','paie','gd','frais']],['Sécurité',['secu']]]],['compagnon',[['',['pointer']]]],['rh',[['',['rh','abs','nav']]]],['commerce',[['',['affaires','prix']]]],['affaire',[['',['bdc','bdcTous']]]],['equipe',[['',['com']]]],['flotte',[['',['flotte']]]],['magasin',[['',['dem','mag']]]]];
Object.keys(ONG_MOD).forEach(m=>{const ids=ONGLETS.filter(x=>x[0]===m).map(x=>'ong_'+m+'_'+x[1]);const e=FN_MOD.find(x=>x[0]===m);if(e)e[1].push(['Onglets du module',ids]);else FN_MOD.push([m,[['Onglets du module',ids]]]);}); /* 14/12 (L37) */
const fnModOf=id=>{for(const [m,G] of FN_MOD)for(const [,ids] of G)if(ids.includes(id))return m;return 'autres';};
const FN_LAB={rien:'Rien',lecture:'Lecture',ecriture:'Écriture'};
const fnShared=f=>f.r==='plan.view'&&f.id!=='chantier'; /* la lecture vient de « Voir les chantiers » */
const fnLevels=f=>(f.w?[]:['rien','lecture']).concat(f.w?(f.r&&!fnShared(f)?['rien','lecture','ecriture']:['lecture','ecriture']):[]);
const fnLab=(f,l)=>(f.L&&f.L[l])||FN_LAB[l];
const fnLvl=(f,E)=>{const r=f.r?!!E[f.r]:true,w=f.w?!!E[f.w]:false;return w?'ecriture':r?'lecture':'rien';};
const fnPatch=(f,l)=>{const o={};if(f.w)o[f.w]=l==='ecriture';if(f.r){if(l==='rien')o[f.r]=false;else if(l==='ecriture'||!fnShared(f))o[f.r]=true;}return o;};
const capRights=(acc)=>{const base=posteRights(acc.poste);const cap=TYPE_CAP[acc.type]||null;const o={};PERMS.forEach(([k])=>{o[k]=!!base[k]&&!(cap&&cap[k]===false);});return o;};
let CSSFN=false;function cssFn(){if(CSSFN||typeof document==='undefined')return;CSSFN=true;const st=document.createElement('style');st.id='css-fn-0812';st.textContent=`
.fnL{display:flex;flex-direction:column}.fnL button{display:flex;justify-content:space-between;gap:10px;align-items:center;width:100%;text-align:left;border:0;border-top:1px solid var(--line,#eee);background:none;padding:10px 12px;min-height:44px;font-size:13.5px;cursor:pointer}
.fnL button.on{background:#eef4fd;font-weight:700}.fnSub{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#8a877f;padding:10px 12px 4px;border-top:1px solid var(--line,#eee)}.fnMod>summary{display:flex;align-items:center;gap:8px;min-height:48px;cursor:pointer}.fnMod>summary svg,.fnMod>summary img{flex:none}.fnL button .n{font-size:11.5px;color:#6b6960;white-space:nowrap}.fnL button .n b{color:#1c3d6b}
.fnSeg{display:inline-flex;border:1.5px solid #c9d6e8;border-radius:10px;overflow:hidden}.fnSeg button{min-height:40px;min-width:74px;padding:0 10px;border:0;border-left:1px solid #dbe3ef;background:#fff;font-size:12.5px;font-weight:700;color:#3b3a36;cursor:pointer}
.fnSeg button:first-child{border-left:0}.fnSeg button.on.rien{background:#fdecec;color:#a01212}.fnSeg button.on.lecture{background:#e8f0fb;color:#1c3d6b}.fnSeg button.on.ecriture{background:#e6f6ea;color:#1d7a3a}
.fnP{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 2px;border-bottom:1px solid #eeece6}.fnP .dim{font-size:11.5px}
.fnW{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fnW>div{border:1px solid #e3e1da;border-radius:10px;padding:8px}.fnW h4{margin:0 0 4px;font-size:12.5px}
@media(max-width:640px){.fnW{grid-template-columns:1fr}.fnSeg button{min-width:64px}}
.fnGrid{container-type:inline-size}@container (min-width:860px){.fnGrid>.fnListe{position:sticky;top:8px;max-height:calc(100vh - 40px);overflow:auto}}
@supports (container-type:inline-size){.fnGrid{display:block}}@container (min-width:860px){.fnIn{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:12px;align-items:start}}`;document.head.appendChild(st);}
function fnHTML(){cssFn();const f=FN.find(x=>x.id===AD.fn)||FN.find(x=>x.id==='dossier');AD.fn=f.id;const q=norm(AD.fnq||'');
  const rows=admRows.filter(r=>r.active!==false&&!r.invite);const cnt=(F,l)=>rows.filter(r=>fnLvl(F,effectiveRights(r))===l).length;
  const okQ=x=>!q||norm(x.t+' '+(x.d||'')+' '+x.g+' '+((PERMS.find(p=>p[0]===x.w)||[])[1]||'')+' '+((PERMS.find(p=>p[0]===x.r)||[])[1]||'')).includes(q); /* 08/12 : la recherche lit aussi le libellé des droits (« publier » → Communication interne) */
  const btnFn=x=>`<button type="button" data-fn="${x.id}" class="${x.id===f.id?'on':''}"><span>${esc(x.t)}</span><span class="n">${x.w?'✎ <b>'+cnt(x,'ecriture')+'</b> · ':''}👁 <b>${cnt(x,'lecture')}</b></span></button>`;
  const autres=FN.filter(x=>fnModOf(x.id)==='autres'&&okQ(x));
  const stockM=moduleMasked('magasin'),LIGHT=['dem']; /* 23/12 : Magasin = les demandes (le stock est masqué, ses droits aussi) */
  const liste=FN_MOD.filter(([m])=>moduleOn(m)||(m==='magasin'&&magLite())).map(([m,G0])=>[m,m==='magasin'&&stockM?G0.map(([s,ids])=>[s,ids.filter(id=>LIGHT.includes(id))]):G0]).map(([m,G])=>{const parts=G.map(([sub,ids])=>{const L=ids.map(id=>FN.find(x=>x.id===id)).filter(x=>x&&okQ(x));return L.length?(sub?`<div class="fnSub">${esc(sub)}</div>`:'')+L.map(btnFn).join(''):'';}).filter(Boolean);if(!parts.length)return '';
    const n=G.reduce((a,[,ids])=>a+ids.filter(id=>{const x=FN.find(y=>y.id===id);return x&&okQ(x);}).length,0);const open=q||G.some(([,ids])=>ids.includes(f.id));
    return `<details class="admMod fnMod"${open?' open':''}><summary>${tuileModule(m,24)}<b>Tracé ${esc((MODULES[m]||{}).label||m)}</b> <span class="dim">· ${n}</span></summary><div class="fnL">${parts.join('')}</div></details>`;}).join('')
    +(autres.length?`<details class="admMod fnMod"${q||autres.some(x=>x.id===f.id)?' open':''}><summary><b>Autres</b> <span class="dim">· ${autres.length}</span></summary><div class="fnL">${autres.map(btnFn).join('')}</div></details>`:'')||'<div class="hint">Aucune fonction ne correspond.</div>';
  const lv=fnLevels(f);
  const postes=POSTES_DEF.filter(p=>p[0]!=='visiteur').map(p=>{const k=p[0];const cur=fnLvl(f,posteRights(k));const def=fnLvl(f,DEFAULT_RIGHTS[k]||{});const n=countBy(k);
    return `<div class="fnP"><div><span class="famDot" style="background:${FAM_COLOR[p[2]]};display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px"></span><b>${esc(p[1])}</b> <span class="dim">· ${n} pers.${cur!==def?' · <b style="color:#b8560f">≠ SCR ('+esc(fnLab(f,def))+')</b>':''}</span></div>
      <div class="fnSeg" role="group" aria-label="${esc(p[1])}">${lv.map(l=>`<button type="button" class="${l}${cur===l?' on':''}" data-fnp="${k}|${l}" aria-pressed="${cur===l}">${esc(fnLab(f,l))}</button>`).join('')}</div></div>`;}).join('');
  const exc=rows.filter(r=>!r.admin&&((f.r&&r.rights&&r.rights[f.r]!==undefined)||(f.w&&r.rights&&r.rights[f.w]!==undefined)));
  const excH=exc.length?exc.map(r=>{const l=fnLvl(f,effectiveRights(r)),lp=fnLvl(f,capRights(r));return `<div class="fnP"><div><b>${esc(r.name)}</b> <span class="dim">· ${esc(posteLabel(r.poste))} · son poste : ${esc(fnLab(f,lp))}</span></div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="admChip" style="background:${l==='ecriture'?'#e6f6ea':l==='lecture'?'#e8f0fb':'#fdecec'}">${esc(fnLab(f,l))}</span><button type="button" class="btn sm" data-fnx="${esc(r.id)}">↺ comme son poste</button></div></div>`;}).join(''):'<div class="dim" style="padding:4px 2px">aucune : chacun a ce que donne son poste</div>';
  const cand=rows.filter(r=>!r.admin).sort((a,b)=>(a.name||'').localeCompare(b.name||'','fr'));
  const add=`<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><select class="f" id="fnAddP" style="flex:2;min-width:180px;min-height:44px"><option value="">＋ Une exception pour…</option>${cand.map(r=>`<option value="${esc(r.id)}">${esc(r.name)} · ${esc(posteLabel(r.poste))}</option>`).join('')}</select><select class="f" id="fnAddL" style="flex:1;min-width:120px;min-height:44px">${lv.map(l=>`<option value="${l}">${esc(fnLab(f,l))}</option>`).join('')}</select><button type="button" class="btn primary" id="fnAddOk" style="min-height:44px">Ajouter</button></div>`;
  const qui=lv.slice().reverse().map(l=>{const L=rows.filter(r=>fnLvl(f,effectiveRights(r))===l);return `<div><h4>${esc(fnLab(f,l))} · ${L.length}</h4>${L.length?L.map(r=>`<div class="dim" style="font-size:12.5px;color:#3b3a36">${esc(r.name)}${r.admin?' ★':''} <span class="dim">· ${esc(posteLabel(r.poste))}</span></div>`).join(''):'<div class="dim">personne</div>'}</div>`;}).join('');
  return `<div class="fnGrid"><div class="fnIn"><div class="card fnListe"><h3 style="margin:0 0 4px">🔐 Accès par fonction</h3><div class="hint" style="margin-bottom:8px">Choisis une fonction : tu vois, poste par poste, qui n'y a pas accès, qui la consulte, qui peut écrire — et tu changes en un toucher (enregistré tout de suite). Une personne peut avoir une exception, en plus ou en moins de son poste. ★ administrateur : tout.</div>
    <input class="f" id="fnQ" placeholder="🔍 Chercher une fonction (dossier, congés, planning, publier…)" value="${esc(AD.fnq||'')}" autocomplete="off" style="min-height:44px;margin-bottom:8px">${liste}</div>
    <div class="card" data-fnone="${f.id}"><h3 style="margin:0 0 2px">${esc(f.t)}</h3><div class="hint" style="margin:0 0 6px">${esc(f.g)}${f.d?' · '+esc(f.d):''}${fnShared(f)?' Lecture : tous ceux qui voient les chantiers (fonction « Voir les chantiers »).':''}</div>
    <div class="admGrp">Par poste</div>${postes}
    <div class="admGrp">Exceptions personnelles (${exc.length})</div>${excH}${add}
    <div class="admGrp">Qui a quoi aujourd'hui</div><div class="fnW">${qui}</div></div></div></div>`;}
function bindFn(el){const f=FN.find(x=>x.id===AD.fn);if(!f)return;
  const q=el.querySelector('#fnQ');if(q)q.oninput=()=>{AD.fnq=q.value;const pos=q.selectionStart;paint();const q2=document.getElementById('fnQ');if(q2){q2.focus();try{q2.setSelectionRange(pos,pos);}catch(e){}}};
  el.querySelectorAll('[data-fn]').forEach(b=>b.onclick=()=>{AD.fn=b.dataset.fn;paint();setTimeout(()=>{try{const d=document.querySelector('[data-fnone]');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}},60);});
  el.querySelectorAll('[data-fnp]').forEach(b=>b.onclick=async()=>{const [p,l]=b.dataset.fnp.split('|');if(fnLvl(f,posteRights(p))===l)return;const r=await setPosteRightsMulti(p,fnPatch(f,l));if(r.error){A.toast('Refusé : '+r.error);return;}A.toast(`${POSTES[p]} · ${f.t} : ${fnLab(f,l)} (${r.where})`);await syncRoles(admRows);paint();});
  const setPers=async(acc,l)=>{const pt=fnPatch(f,l);const base=capRights(acc);const rights={...(acc.rights||{})};Object.entries(pt).forEach(([k,v])=>{if(v===!!base[k])delete rights[k];else rights[k]=v;});const r=await updateAccount(acc,{rights});if(r.error){A.toast('Refusé : '+r.error);return false;}acc.rights=rights;return r;};
  el.querySelectorAll('[data-fnx]').forEach(b=>b.onclick=async()=>{const acc=rowOf(b.dataset.fnx);if(!acc)return;const rights={...(acc.rights||{})};if(f.r)delete rights[f.r];if(f.w)delete rights[f.w];const r=await updateAccount(acc,{rights});if(r.error){A.toast('Refusé : '+r.error);return;}acc.rights=rights;A.toast(acc.name+' · '+f.t+' : comme son poste');paint();});
  const ok=el.querySelector('#fnAddOk');if(ok)ok.onclick=async()=>{const id=el.querySelector('#fnAddP').value,l=el.querySelector('#fnAddL').value;const acc=rowOf(id);if(!acc){A.toast('Choisis une personne');return;}const r=await setPers(acc,l);if(r){A.toast(acc.name+' · '+f.t+' : '+fnLab(f,l)+' ('+r.where+')');paint();}};}
function whoHTML(){return fnHTML();} /* 07/12 nuit (lot C) : « Qui peut quoi ? » devient « Accès par fonction » ; whoModsHTML / whoOneHTML gardés (plus affichés) */
function whoOneHTML(){const k=AD.who;const lab=(PERMS.find(p=>p[0]===k)||[])[1]||k;const have=admRows.filter(r=>effectiveRights(r)[k]);const not=admRows.filter(r=>!effectiveRights(r)[k]);const postes=POSTES_DEF.filter(p=>posteRights(p[0])[k]);
  const line=r=>{const o=rightOrigin(r,k);return `<div class="admWhoL"><span class="ini sm" style="background:${famColor(r.poste)}">${esc(ini(r.name))}</span><span style="flex:1;min-width:0"><b>${esc(r.name)}</b> <span class="dim">· ${esc(posteLabel(r.poste))}${r.type!=='salarie'?' · '+esc(TYPES[r.type]):''}</span></span>${chip(ORIGIN_LABEL[o]||o,o==='admin'?'#f3eefc':o==='perso+'?'#e6f6ea':o==='perso-'?'#fdecec':o==='plafond'?'#fff0e3':'#f1f0eb',o==='admin'?'#6b4bd6':o==='perso+'?'#1d7a3a':o==='perso-'?'#a01212':o==='plafond'?'#b8560f':'#555')}</div>`;};
  return `<div class="card"><label class="f">Un droit</label><select class="f" id="admWho">${GROUPS.map(g=>`<optgroup label="${esc(g)}">${PERMS.filter(x=>x[2]===g).map(([kk,l])=>`<option value="${kk}" ${kk===k?'selected':''}>${esc(l)}</option>`).join('')}</optgroup>`).join('')}</select>
   <div class="hint">${esc(lab)}${PENDING.has(k)?' — ◌ prévu, pas encore vérifié par l\'appli':''}</div>
   <div class="admGrp">Postes qui l'ont par défaut (${postes.length})</div><div class="admChips">${postes.length?postes.map(p=>`<button class="pchip on" data-ppgo="${p[0]}" style="--c:${FAM_COLOR[p[2]]}" title="régler ce poste">${esc(p[1])}</button>`).join(''):'<span class="dim">aucun poste</span>'}</div>
   <div class="admGrp">Personnes qui l'ont (${have.length})</div>${have.length?have.map(line).join(''):'<div class="dim" style="padding:4px 2px">personne</div>'}
   <div class="admGrp">Ne l'ont pas (${not.length})</div>${not.length?not.map(line).join(''):'<div class="dim" style="padding:4px 2px">personne</div>'}</div>`;}
/* ----- liaisons ----- */
function rowOf(id){return admRows.find(r=>String(r.id)===String(id));}
function bind(el,me){const rerender=async()=>{const {rows,server}=await listAccounts();admRows=rows;admServer=server;paint();};
  el.querySelectorAll('[data-av]').forEach(b=>b.onclick=()=>{AD.view=b.dataset.av;paint();});
  if(AD.view==='orga'){const o=el.querySelector('#admOrga');if(o){if(A.orgaRender)A.orgaRender(o);else o.innerHTML='<div class="card muted">Organisation indisponible.</div>';}return;} /* 07/12 nuit (lot C) */{const rl=el.querySelector('#admReload');if(rl)rl.onclick=async()=>{rl.disabled=true;rl.textContent='Lecture…';await rerender();};}if(AD.view==='options'){bindOptions(el);return;}if(AD.view==='entreprise'){bindEntreprise(el);return;}if(AD.view==='people')bindPalSwitch(el); /* 2910i : la bannière des paliers est aussi en tête des Personnes */
  const q=el.querySelector('#admQ');if(q){q.oninput=()=>{AD.q=q.value;const rows=filtered();el.querySelector('#admList').innerHTML=listHTML(rows,me);el.querySelector('#admCountN').textContent=countTxt(rows.length);bindList(el,me,rerender);};}
  [['admFam','fam'],['admPoste','poste'],['admType','type'],['admEtat','etat'],['admSort','sort']].forEach(([id,k])=>{const s=el.querySelector('#'+id);if(s)s.onchange=()=>{AD[k]=s.value;if(k==='fam'&&AD.poste&&POSTE_FAM[AD.poste]!==AD.fam)AD.poste='';paint();};});
  const bn=el.querySelector('#admNew');if(bn)bn.onclick=()=>admNewModal(rerender);const bb=el.querySelector('#admBulk');if(bb)bb.onclick=()=>admBulkModal(rerender);const bcs=el.querySelector('#admCodes');if(bcs)bcs.onclick=()=>admCodesBatch(rerender);
  el.querySelectorAll('[data-admprov]').forEach(b=>b.onclick=()=>{const p=((A.provTodo&&A.provTodo())||[]).find(x=>x.provId===b.dataset.admprov);if(!p)return;admNewModal(rerender,{prenom:p.prenom,nom:p.nom,email:p.email,poste:p.poste,type:p.type,provId:p.provId});});
  el.querySelectorAll('[data-admprovx]').forEach(b=>b.onclick=()=>{if(!confirm('Retirer cette personne provisoire du planning ?'))return;if(A.provDrop)A.provDrop(b.dataset.admprovx);rerender();});
  bindList(el,me,rerender);
  el.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{AD.pv=b.dataset.pv;paint();});
  el.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{AD.pp=b.dataset.pp;paint();});
  el.querySelectorAll('[data-ppgo]').forEach(b=>b.onclick=()=>{AD.pp=b.dataset.ppgo;AD.view='postes';AD.pv='list';paint();});
  el.querySelectorAll('[data-pr]').forEach(cb=>cb.onchange=async()=>{const k=cb.dataset.pr;const r=await setPosteRight(AD.pp,k,cb.checked);if(r.error){A.toast('Refusé : '+r.error);cb.checked=!cb.checked;return;}const lab=(PERMS.find(p=>p[0]===k)||[])[1];A.toast(`${POSTES[AD.pp]} : « ${lab} » → ${cb.checked?'autorisé':'retiré'} (${r.where})`);await syncRoles(admRows);paint();});
  const pc=el.querySelector('[data-pcred]');if(pc)pc.onchange=async()=>{const r=await setPosteCredits(AD.pp,pc.value);if(r.error){A.toast('Refusé : '+r.error);return;}A.toast(POSTES[AD.pp]+' : '+posteCredits(AD.pp)+' crédit'+(posteCredits(AD.pp)>1?'s':'')+' d\'annulation par semaine ('+r.where+')');paint();};
  el.querySelectorAll('[data-mxc]').forEach(td=>td.onclick=()=>{const p=td.dataset.mxc;A.openModal(`<h3 style="margin-top:0">Crédits d'annulation — ${esc(POSTES[p])}</h3><div class="hint" style="margin-top:0">Nombre d'annulations (étape, soudure ajoutée) qu'une personne de ce poste peut faire seule par semaine glissante. Au-delà : demande au chef. Défaut SCR : <b>${defaultCredits(p)}</b>.</div><input type="number" min="0" max="99" class="f" id="mc-n" value="${posteCredits(p)}" style="margin:8px 0;text-align:center;font-size:18px"><div class="actions"><button class="btn primary block" id="mc-ok">Enregistrer</button><button class="btn block" id="mc-def">Défaut SCR (${defaultCredits(p)})</button><button class="btn block" data-close>Annuler</button></div>`);
    const md=document.getElementById('modal');md.querySelector('#mc-ok').onclick=async()=>{const r=await setPosteCredits(p,md.querySelector('#mc-n').value);A.closeModal();A.toast(r.error?('Refusé : '+r.error):(POSTES[p]+' : '+posteCredits(p)+' crédits / semaine'));paint();};md.querySelector('#mc-def').onclick=async()=>{const r=await setPosteCredits(p,null);A.closeModal();A.toast(r.error?('Refusé : '+r.error):(POSTES[p]+' : défaut SCR'));paint();};});
  const pr=el.querySelector('#admPReset');if(pr)pr.onclick=async()=>{const r=await resetPoste(AD.pp);A.toast(r.error?('Refusé : '+r.error):POSTES[AD.pp]+' : défauts SCR rétablis');await syncRoles(admRows);paint();};
  el.querySelectorAll('[data-mx]').forEach(td=>td.onclick=async()=>{const [p,k]=td.dataset.mx.split('|');const on=!posteRights(p)[k];const r=await setPosteRight(p,k,on);if(r.error){A.toast('Refusé : '+r.error);return;}A.toast(`${POSTES[p]} : « ${(PERMS.find(x=>x[0]===k)||[])[1]} » → ${on?'autorisé':'retiré'}`);await syncRoles(admRows);const wrap=el.querySelector('.admMxWrap');const sl=wrap?wrap.scrollLeft:0,st=wrap?wrap.scrollTop:0;paint();const w2=el.querySelector('.admMxWrap');if(w2){w2.scrollLeft=sl;w2.scrollTop=st;}});
  if(AD.view==='who')bindFn(el); /* 07/12 nuit (lot C) : accès par fonction */
  const who=el.querySelector('#admWho');if(who)who.onchange=()=>{AD.who=who.value;paint();};
  el.querySelectorAll('[data-whok]').forEach(b=>b.onclick=()=>{AD.who=b.dataset.whok;paint();setTimeout(()=>{try{const d=document.getElementById('admWho');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}},60);}); /* 24/11 : la liste par module */}
function bindList(el,me,rerender){
  el.querySelectorAll('[data-admpalier]').forEach(b=>b.onclick=async()=>{const r=rowOf(b.dataset.admpalier);if(!r)return;const to=personPalier(r)==='labo'?'socle':'labo';const res=await setPersonPalier(r,to);A.toast(res.error?('Refusé : '+res.error):`${r.name} : ${to==='labo'?'🧪 Labo — voit toutes les options':'Socle — ne voit que la V1'} (${res.where})`);if(A.onPaliers)A.onPaliers();paint();}); /* 30/10 : palier de la personne */
  el.querySelectorAll('[data-adm]').forEach(x=>x.onchange=async()=>{const r=rowOf(x.dataset.id);if(!r)return;const k=x.dataset.adm;const v=x.type==='checkbox'?x.checked:x.value;
    if(k==='active'&&!v&&me&&r.id===me.id){x.checked=true;A.toast('Tu ne peux pas désactiver ton propre compte.');return;}
    const patch={[k]:v};if(k==='poste'&&v==='visiteur'&&r.type==='salarie')patch.type='visiteur';
    const res=await updateAccount(r,patch);A.toast(res.error?('Refusé : '+res.error):(r.name+' : '+(k==='poste'?posteLabel(v):k==='type'?TYPES[v]:v?'actif':'inactif')+' ('+res.where+')'));rerender();});
  el.querySelectorAll('[data-admrights]').forEach(b=>b.onclick=()=>{const r=rowOf(b.dataset.admrights);if(r)admRightsModal(r,rerender);});
  el.querySelectorAll('[data-admsites]').forEach(b=>b.onclick=()=>{const r=rowOf(b.dataset.admsites);if(r)admSitesModal(r,admMetas,rerender);});
  el.querySelectorAll('[data-admcode]').forEach(b=>b.onclick=()=>{const r=rowOf(b.dataset.admcode);if(r)admCodeModal(r,rerender);});
  el.querySelectorAll('[data-admuninvite]').forEach(b=>b.onclick=()=>{const r=rowOf(b.dataset.admuninvite);if(!r)return;
    A.openModal(`<h3 style="margin-top:0">Retirer l'invitation</h3><p>${esc(r.name)} — ${esc(r.email)} ne pourra plus créer son accès (rien d'autre n'est touché ; tu peux la recréer plus tard).</p><div class="actions"><button class="btn primary block" id="ai-ok" style="background:#d03b3b;border-color:#d03b3b">Retirer l'invitation</button><button class="btn block" data-close>Annuler</button></div>`);
    document.getElementById('ai-ok').onclick=async()=>{const res=await removeInvite(r);A.closeModal();A.toast(res.error?('Refusé : '+res.error):('Invitation retirée — '+r.email));rerender();};});
  el.querySelectorAll('[data-admflag]').forEach(b=>b.onclick=()=>{const r=rowOf(b.dataset.admflag);if(!r)return;if(r.invite){A.toast('★ possible quand '+r.name+' se sera connecté une première fois.');return;}
    if(r.admin&&((me&&r.id===me.id)||ADMIN_SEED.includes(r.email))){A.toast(me&&r.id===me.id?'Tu ne peux pas te retirer tes propres pouvoirs.':'Cette adresse est administratrice d\'office.');return;}
    A.openModal(`<h3 style="margin-top:0">${r.admin?'Retirer':'Donner'} les pouvoirs d'administrateur</h3><p>${esc(r.name)} — ${esc(posteLabel(r.poste))}.</p><p>${r.admin?'Ses droits redeviendront ceux de son poste (et ses ajustements personnels).':'Un administrateur a <b>tous les droits</b>, voit cet onglet, crée les accès et règle les droits des postes et des personnes.'}</p><div class="actions"><button class="btn primary block" id="af-ok">${r.admin?'Retirer':'Donner'} les pouvoirs</button><button class="btn block" data-close>Annuler</button></div>`);
    document.getElementById('af-ok').onclick=async()=>{const res=await updateAccount(r,{admin:!r.admin});A.closeModal();A.toast(res.error?('Refusé : '+res.error):(r.name+(r.admin?' n\'est plus administrateur':' est administrateur')+' ('+res.where+')'));rerender();};});}
/* ----- code de connexion (13/10) : sans e-mail — Supabase sans SMTP n'écrit qu'aux membres de son organisation. Fonction serveur « acces-code »
   (supabase/functions/acces-code) : le code devient le mot de passe PROVISOIRE de la personne (compte créé si besoin, repère must_change) ; à sa connexion,
   l'appli lui fait choisir son propre mot de passe. Pas pour soi-même ni pour un administrateur (refusé aussi par le serveur). ----- */
const CODE_ABC='abcdefghjkmnpqrstuvwxyz23456789'; // ni i, l, o, 0, 1 : rien à confondre, même au téléphone avec des gants
export function genCode(n=8){let s='';for(let g=0;g<60;g++){const out=[];const buf=new Uint8Array(1);while(out.length<n){crypto.getRandomValues(buf);if(buf[0]<248)out.push(CODE_ABC[buf[0]%31]);}s=out.join('');const d=(s.match(/[0-9]/g)||[]).length;if(d>=2&&n-d>=2)return s;}return s;} /* tirage uniforme (rejet au-delà de 248 = 8 × 31), au moins 2 lettres et 2 chiffres */
export const codeShow=c=>String(c||'').replace(/(.{4})(?=.)/g,'$1 ');
const codeOk=(r,isMe)=>admServer&&!!r&&!r.local&&!isMe&&!r.admin&&r.active!==false&&!ADMIN_SEED.includes(r.email);
const codeBtn=(r,isMe)=>codeOk(r,isMe)?`<button class="btn sm" data-admcode="${esc(r.id)}" title="${r.invite?'Code pour sa première connexion : il crée son mot de passe sur l\'écran d\'accueil, sans e-mail':'Mot de passe oublié : nouveau code (remplace son mot de passe)'}">🔐 ${r.invite?'Code de 1re connexion':'Nouveau code'}</button>`:'';
/* 01/11 soir (Ethan : « un conducteur ou un chef, sans être administrateur, doit pouvoir envoyer le lien de 1re connexion aux gars de son chantier ») :
   la même fenêtre (code → lien SMS / mail / QR), ouverte depuis le planning sur une personne jamais connectée ; le serveur vérifie qui a le droit
   (administrateur, ou chef / conducteur du chantier où elle est placée). */
export function firstAccessModal(email){const em=String(email||'').toLowerCase();if(!em.includes('@')){A.toast('Pas d\'e-mail pour cette personne : complète son accès d\'abord');return;}
  const rows=(admRows&&admRows.length?admRows:(A.state.accounts||[]));const r=rows.find(x=>String(x.email||'').toLowerCase()===em)||{email:em,name:em,invite:true};admCodeModal({...r,invite:true},null);}
function admCodeModal(r,done){let code=genCode();const first=!!r.invite;const pre=String(r.prenom||String(r.name||'').split(' ')[0]||'la personne');
  const step1=()=>{A.openModal(`<h3 style="margin-top:0">🔐 ${first?'Code de 1re connexion':'Nouveau code'} — ${esc(r.name||r.email)}</h3><div class="dim" style="font-size:12.5px">${esc(r.email)}</div>
      <div class="codeBig" id="ac-code">${esc(codeShow(code))}</div><div style="text-align:center"><button class="btn sm" id="ac-new">↻ Autre code</button></div>
      <div class="hint" style="margin-top:8px">${first?`Avec ce code, ${esc(pre)} crée son mot de passe sur l'écran d'accueil (« Première connexion ») — pas besoin d'e-mail.`:`Mot de passe oublié : ce code <b>remplace</b> son mot de passe actuel ; ${esc(pre)} en choisit un nouveau en se connectant.`} Valable jusqu'à ce qu'il s'en serve ; un nouveau code annule le précédent.</div>
      <div id="ac-err" style="color:#d03b3b;font-size:12.5px;margin-top:4px"></div>
      <div class="actions"><button class="btn primary block" id="ac-ok">Activer ce code</button><button class="btn block" data-close>Annuler</button></div>`);
    const m=document.getElementById('modal');m.querySelector('#ac-new').onclick=()=>{code=genCode();m.querySelector('#ac-code').textContent=codeShow(code);};
    m.querySelector('#ac-ok').onclick=async()=>{const b=m.querySelector('#ac-ok'),er=m.querySelector('#ac-err');if(b.disabled)return;b.disabled=true;b.textContent='Activation…';er.textContent='';
      const res=A.sync&&A.sync.invokeFn?await A.sync.invokeFn('acces-code',{email:r.email,code}):{ok:false,error:'hors ligne'};
      if(res&&res.ok){step2(!!res.created);done&&done();return;}
      b.disabled=false;b.textContent='Activer ce code';
      er.innerHTML=res&&res.missing?'La fonction serveur « acces-code » n\'est pas encore installée dans Supabase (5 min, comme outlook-sync) : voir <code>app/supabase/functions/acces-code/README.md</code>.':'Refusé : '+esc(res&&res.error||'hors ligne');};};
  const step2=created=>{const url=(A.appUrl&&A.appUrl())||location.href.split('#')[0];const link=lienAcces(url,{email:r.email,code,prenom:pre});const msg=codeMsg(r,code,link,url);
    const tel=String((A.telOf&&A.telOf(r.email))||'').replace(/[^\d+]/g,'');
    A.openModal(`<h3 style="margin-top:0">✓ Code actif — ${esc(r.name||r.email)}</h3>
      <div class="hint" style="margin-top:0">Envoie-lui <b>son lien</b> par SMS ou par mail : il le touche, Tracé s'ouvre avec son e-mail et son code déjà remplis, il choisit son mot de passe (que toi tu ne connais pas). Ce lien est à lui seul : ne le transfère pas à un autre.${created?' Compte créé.':' Son ancien mot de passe ne marche plus.'}</div>${avLocal(url)}
      <textarea class="f" id="ac-msg" rows="4" readonly style="margin-top:6px;font-size:12.5px">${esc(msg)}</textarea>
      <div class="actions"><a class="btn primary block" id="ac-sms" href="${esc(smsHref(tel,msg))}">💬 Envoyer par SMS${tel?'':' (choisir le contact)'}</a><a class="btn primary block" id="ac-mail" href="${esc(mailHref(r.email,msg))}">✉ Envoyer par mail</a><button class="btn block" id="ac-copy">📋 Copier le message</button></div>
      <div class="codeBig">${esc(codeShow(code))}</div><div class="hint" style="text-align:center;margin-top:0">Le code seul, à dicter si besoin : « Première connexion » → son e-mail → ce code.</div>
      <details class="acQrD"><summary>📷 QR à scanner, si ${esc(pre)} est à côté de toi</summary><div class="acQr">${qrSVG(link,232,{label:'QR de première connexion — '+(r.name||r.email)})}</div></details>
      <div class="actions"><button class="btn block" data-close>Terminé</button></div>`);
    const m=document.getElementById('modal');m.querySelector('#ac-copy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(msg);ok=true;}catch(e){try{const t=m.querySelector('#ac-msg');t.select();ok=document.execCommand('copy');}catch(e2){}}A.toast(ok?'Message copié — colle-le dans un SMS ou WhatsApp':'Copie impossible : sélectionne le message et copie-le');};};
  step1();}
/* 01/11 soir (Ethan : « demain je le mets en test sur deux chantiers : il faut que chacun puisse accéder à son compte, créer son mot de passe… le plus simple ») :
   le message du code porte le LIEN de 1re connexion (e-mail + code après le #, cf. connexion.js) ; en série : un code pour chaque personne jamais connectée de la liste
   affichée (filtres compris), puis une fiche à imprimer ou les QR à faire défiler sur le téléphone du chef, un par un. */
function codeMsg(r,code,link,url){return `Tracé (SCR) : ton accès est prêt. Touche ce lien sur ton téléphone puis choisis ton mot de passe : ${link}\n(Sinon : ouvre ${url} → « Première connexion » → ton e-mail ${r.email} et le code ${codeShow(code)}.)`;}
const prenomOf=r=>String(r.prenom||String(r.name||'').split(' ')[0]||'');
/* 01/11 soir (Ethan : « j'envoie des liens par mail ou SMS ») : même message, prêt dans Messages ou dans la messagerie (Outlook…), adressé à la personne */
const smsHref=(tel,msg)=>`sms:${String(tel||'').replace(/[^\d+]/g,'')}?&body=${encodeURIComponent(msg)}`;
const mailHref=(email,msg)=>`mailto:${String(email||'').trim()}?subject=${encodeURIComponent('Tracé (SCR) — ton accès')}&body=${encodeURIComponent(String(msg).replace(/\r?\n/g,'\r\n'))}`;
/* adresse locale (localhost, réseau privé, fichier) : le lien et le QR ne marcheraient pas sur le téléphone d'un compagnon → on prévient avant d'imprimer */
const urlLocale=u=>{const s=String(u||'');return !/^https?:/i.test(s)||/^https?:\/\/(localhost|127\.|\[::1\]|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(s);};
const avLocal=u=>urlLocale(u)?`<div class="err" style="margin:6px 0">⚠ Adresse locale (${esc(String(u).slice(0,60))}) : ce lien et ce QR ne marchent que sur cet ordinateur. Crée les codes depuis l'appli en ligne.</div>`:'';
function admCodesBatch(done){const me=currentAccount();const L=filtered().filter(r=>r.invite&&codeOk(r,me&&r.id===me.id));
  if(!admServer){A.toast('Hors serveur : les codes se créent sur le serveur (connecte-toi)');return;}
  if(!L.length){A.toast('Personne à qui faire un code dans cette liste : les codes en série sont pour les personnes jamais connectées (filtre « Invités »)');return;}
  const url0=(A.appUrl&&A.appUrl())||location.href.split('#')[0];
  A.openModal(`<h3 style="margin-top:0">🔐 Codes de 1re connexion en série</h3><div class="hint" style="margin-top:0">Un code pour chacune des <b>${L.length}</b> personne${L.length>1?'s':''} jamais connectée${L.length>1?'s':''} de la liste affichée (tes filtres comptent). Un code déjà donné à l'une d'elles est remplacé.</div>${avLocal(url0)}
    <div class="row" style="gap:6px;margin-top:6px;align-items:center;flex-wrap:nowrap"><span class="dim" style="flex:1;min-width:0;font-size:12.5px">Décoche ceux d'un autre chantier :</span><button class="btn sm" id="acb-all" style="flex:none">Tous</button><button class="btn sm" id="acb-none" style="flex:none">Aucun</button></div>
    <div class="acList">${L.map((r,i)=>`<label class="acChk"><input type="checkbox" data-acb="${i}" checked> ${esc(r.name||r.email)} <span class="dim">· ${esc(posteLabel(r.poste))}</span></label>`).join('')}</div>
    <label class="f" style="margin-top:6px">Nom de la fiche (chantier ou équipe, facultatif)</label><input class="f" id="acb-lab" placeholder="ex. Chantier de la gare — équipe de Karim" maxlength="80">
    <div id="acb-st" class="hint" style="margin-top:6px"></div><div class="actions"><button class="btn primary block" id="acb-go">Créer les ${L.length} code${L.length>1?'s':''}</button><button class="btn block" data-close>Annuler</button></div>`);
  const m=document.getElementById('modal');const go=m.querySelector('#acb-go'),st=m.querySelector('#acb-st');
  const picked=()=>L.filter((r,i)=>{const c=m.querySelector(`[data-acb="${i}"]`);return !c||c.checked;});const upd=()=>{const n=picked().length;go.textContent=n?`Créer ${n===1?'le code':'les '+n+' codes'}`:'Coche au moins une personne';go.disabled=!n;};
  m.querySelectorAll('[data-acb]').forEach(c=>c.onchange=upd);m.querySelector('#acb-all').onclick=()=>{m.querySelectorAll('[data-acb]').forEach(c=>c.checked=true);upd();};m.querySelector('#acb-none').onclick=()=>{m.querySelectorAll('[data-acb]').forEach(c=>c.checked=false);upd();};
  go.onclick=async()=>{if(go.disabled)return;const P=picked();if(!P.length)return;go.disabled=true;const lab=(m.querySelector('#acb-lab').value||'').trim();const url=url0;const out=[];
    for(let i=0;i<P.length;i++){const r=P[i];st.textContent=`Code ${i+1} / ${P.length} — ${r.name||r.email}…`;const code=genCode();
      let res;try{res=A.sync&&A.sync.invokeFn?await A.sync.invokeFn('acces-code',{email:r.email,code}):{ok:false,error:'hors ligne'};}catch(e){res={ok:false,error:String(e&&e.message||e)};}
      if(res&&res.missing){st.innerHTML='La fonction serveur « acces-code » n\'est pas encore installée dans Supabase : voir <code>app/supabase/functions/acces-code/README.md</code>.';go.disabled=false;return;}
      out.push({r,code,ok:!!(res&&res.ok),err:res&&res.ok?'':String(res&&res.error||'refusé'),link:lienAcces(url,{email:r.email,code,prenom:prenomOf(r)})});}
    done&&done();admCodesResult(out,url,lab);};}
function admCodesResult(out,url,lab){const ok=out.filter(x=>x.ok),ko=out.filter(x=>!x.ok);let i=0;const sent=new Set(); /* envoyés (SMS ou mail touché) : repère pour ne sauter personne */
  const card=x=>{const pre=esc(prenomOf(x.r)||'cette personne');const msg=codeMsg(x.r,x.code,x.link,url);const tel=String((A.telOf&&A.telOf(x.r.email))||'');
    return `<div class="acCard"><b>${esc(x.r.name||x.r.email)}</b>${sent.has(i)?' <span class="acSent">✓ envoyé</span>':''}<div class="dim" style="font-size:12px">${esc(posteLabel(x.r.poste))} · ${esc(x.r.email)}</div><div class="codeBig" style="font-size:22px;margin:2px 0">${esc(codeShow(x.code))}</div>
      <div class="actions" style="margin-top:4px"><a class="btn primary block" id="acr-sms" href="${esc(smsHref(tel,msg))}">💬 SMS à ${pre}</a><a class="btn primary block" id="acr-mail" href="${esc(mailHref(x.r.email,msg))}">✉ Mail à ${pre}</a></div>
      <details class="acQrD"><summary>📷 QR à scanner, si ${pre} est à côté de toi</summary><div class="acQr">${qrSVG(x.link,200,{label:'QR de première connexion — '+(x.r.name||x.r.email)})}</div></details></div>`;};
  const show=()=>{const x=ok[i];A.openModal(`<h3 style="margin-top:0">✓ ${ok.length} code${ok.length>1?'s':''} actif${ok.length>1?'s':''}${ko.length?` · <span style="color:#b3261e">${ko.length} refusé${ko.length>1?'s':''}</span>`:''}</h3>
      ${ok.length?`<div class="hint" style="margin-top:0">Envoie à chacun <b>son</b> lien (SMS ou mail), puis « Suivant › ». Personne ${i+1} / ${ok.length}<span id="acr-st">${sent.size?` · ${sent.size} envoyé${sent.size>1?'s':''}`:''}</span>.</div>${card(x)}
      <div class="row" style="gap:6px;justify-content:center;margin:6px 0"><button class="btn" id="acr-prev" ${i?'':'disabled'}>‹ Précédent</button><button class="btn primary" id="acr-next" ${i<ok.length-1?'':'disabled'}>Suivant ›</button></div>`:''}
      ${ko.length?`<div class="err" style="margin:6px 0">Refusé : ${ko.map(y=>esc(y.r.name||y.r.email)+' ('+esc(y.err)+')').join(' · ')}</div>`:''}
      <div class="actions">${ok.length?`<button class="btn block" id="acr-print">🖨 Fiche à imprimer (un code par personne)</button>`:''}<button class="btn block" data-close>Terminé</button></div>`);
    const m=document.getElementById('modal');const pv=m.querySelector('#acr-prev'),nx=m.querySelector('#acr-next');if(pv)pv.onclick=()=>{if(i>0){i--;show();}};if(nx)nx.onclick=()=>{if(i<ok.length-1){i++;show();}};
    m.querySelectorAll('#acr-sms,#acr-mail').forEach(a=>a.addEventListener('click',()=>{sent.add(i);const s=m.querySelector('#acr-st');if(s)s.textContent=` · ${sent.size} envoyé${sent.size>1?'s':''}`;}));
    const pr=m.querySelector('#acr-print');if(pr)pr.onclick=()=>admCodesPrint(ok,url,lab);};
  show();}
function admCodesPrint(ok,url,lab){const w=window.open('','_blank');if(!w){A.toast('Fenêtre bloquée par le navigateur : autorise les fenêtres pour imprimer la fiche');return;}
  const body=`<div class="acGrid">${ok.map(x=>`<div class="acP"><b>${esc(x.r.name||x.r.email)}</b><small>${esc(posteLabel(x.r.poste))}</small>${qrSVG(x.link,170,{label:'QR — '+(x.r.name||x.r.email)})}<div class="cd">Code : ${esc(codeShow(x.code))}</div><small>${esc(x.r.email)}</small></div>`).join('')}</div>
    <p class="hint">Scanne ton QR avec l'appareil photo de ton téléphone : Tracé s'ouvre, choisis ton mot de passe (6 caractères minimum). Sans appareil photo : ouvre ${esc(url)} → « Première connexion » → ton e-mail et ton code. Chaque code ne sert qu'une fois : découpe et donne à chacun le sien, puis jette la fiche.</p>`;
  w.document.write(docHTML({title:'Codes de première connexion'+(lab?' — '+lab:''),h1:'Codes de première connexion — Tracé',kicker:'Accès',sub:(lab?esc(lab)+' · ':'')+new Date().toLocaleDateString('fr-FR')+' · '+ok.length+' personne'+(ok.length>1?'s':''),body,css:'.acGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.acP{border:1.5px dashed #999;border-radius:10px;padding:10px;text-align:center;break-inside:avoid;page-break-inside:avoid}.acP b{display:block;font-size:14px}.acP small{display:block;color:#555;font-size:11px}.acP svg{width:150px;height:150px;margin:6px auto;display:block}.acP .cd{font:700 16px ui-monospace,monospace;letter-spacing:.08em}'}));w.document.close();}
/* ----- modales ----- */
function admNewModal(done,pre){pre=pre||{};A.openModal(`<h3 style="margin-top:0">${pre.provId?'Finaliser l\'accès':'Créer un accès'}</h3><div class="hint" style="margin-top:0">${pre.provId?'Personne créée depuis le planning : vérifie, complète l\'e-mail, crée l\'accès. Son planning la suit.':'La personne se connecte ensuite avec cet e-mail et choisit son mot de passe. Ses droits suivent son poste et son type de compte.'}</div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0"><div><label class="f">Prénom</label><input class="f" id="an-prenom" value="${esc(pre.prenom||'')}"></div><div><label class="f">Nom</label><input class="f" id="an-nom" value="${esc(pre.nom||'')}"></div>
   <div style="grid-column:1/3"><label class="f">E-mail</label><input class="f" id="an-email" type="email" value="${esc(pre.email||'')}" placeholder="prenom.nom@scr-soudure.fr (ou perso pour un intérimaire / visiteur)"></div>
   <div><label class="f">Poste</label><select class="f" id="an-poste">${posteOptions(pre.poste||'soudeur')}</select></div>
   <div><label class="f">Type de compte</label><select class="f" id="an-type">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}"${(pre.type||'salarie')===k?' selected':''}>${v}</option>`).join('')}</select></div></div>
   <div id="an-sites" style="display:none"><label class="f">Chantiers autorisés (visiteur d'une autre entreprise)</label><div style="max-height:160px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:6px">${admMetas.length?admMetas.map(m=>`<label style="display:block;font-size:12.5px"><input type="checkbox" data-ansite="${esc(m.id)}"> ${esc(m.name)}</label>`).join(''):'<span class="hint">aucun chantier connu sur cet appareil</span>'}</div><div class="hint">Rien de coché = tous les chantiers.</div></div>
   <div id="an-err" style="color:#d03b3b;font-size:12.5px;margin-top:4px"></div>
   <div class="actions"><button class="btn primary block" id="an-ok">Créer l'accès</button><button class="btn block" data-close>Annuler</button></div>`);
  const m=document.getElementById('modal');const typeSel=m.querySelector('#an-type'),posteSel=m.querySelector('#an-poste');const sync2=()=>{m.querySelector('#an-sites').style.display=typeSel.value==='visiteur'?'':'none'; /* 01/11 soir : intérimaire = selon le planning */if(posteSel.value==='visiteur')typeSel.value='visiteur';};typeSel.onchange=sync2;posteSel.onchange=sync2;sync2();
  m.querySelector('#an-ok').onclick=async()=>{const o={prenom:m.querySelector('#an-prenom').value.trim(),nom:m.querySelector('#an-nom').value.trim(),email:m.querySelector('#an-email').value.trim(),poste:posteSel.value,type:typeSel.value,sites:typeSel.value==='visiteur'?[...m.querySelectorAll('[data-ansite]:checked')].map(x=>x.dataset.ansite):[]};
    const r=await createAccess(o);if(r.error){m.querySelector('#an-err').textContent=r.error;return;}if(pre.provId&&A.provDone)try{A.provDone(pre.provId,o.email);}catch(e){console.warn(e);} /* 12/10 : la personne provisoire devient ce compte, son planning suit */A.closeModal();A.toast('Accès créé ('+r.where+') — '+o.prenom+' '+o.nom+' se connecte avec '+o.email+(r.where==='serveur'?' · 🔐 son code de connexion : sur sa carte':''));done&&done();};}
// collage d'une liste (Excel, mail…) : une personne par ligne — nom, prénom, e-mail, poste dans n'importe quel ordre, séparés par tabulation / ; / ,
export function matchPoste(n){n=norm(n);if(!n)return null;let best=null,bl=0;POSTES_DEF.forEach(p=>{p[4].forEach(a=>{if((n===a||(' '+n+' ').includes(' '+a+' '))&&a.length>bl){best=p[0];bl=a.length;}});});return best;}
const isEmail=w=>/^[^\s@;,]+@[^\s@;,]+\.[^\s@;,]+$/.test(w);
export function parsePeople(text){const out=[];String(text||'').split(/\r?\n/).forEach(raw=>{const line=raw.trim();if(!line)return;
    const sep=line.includes('\t')?'\t':line.includes(';')?';':line.includes(',')?',':null;
    let words=(sep?line.split(sep):[line]).flatMap(c=>c.split(/\s+/)).map(w=>w.trim()).filter(Boolean);
    let email='',poste='',type='salarie';words=words.filter(w=>{if(!email&&isEmail(w)){email=w.toLowerCase();return false;}return true;});
    // jetons normalisés (un mot d'origine peut en donner plusieurs : « d'exploitation » → « d », « exploitation ») ; on consomme par mot d'origine
    const toks=[];words.forEach((w,wi)=>norm(w).split(' ').filter(Boolean).forEach(n=>toks.push({n,wi})));const used=new Set();
    toks.forEach(t=>{if(/^(interimaire|interim)$/.test(t.n)){type='interim';used.add(t.wi);}});
    let best=null;POSTES_DEF.forEach(p=>p[4].forEach(a=>{const aw=a.split(' ');for(let i=0;i+aw.length<=toks.length;i++){if(aw.every((x,j)=>toks[i+j].n===x&&!used.has(toks[i+j].wi))){if(!best||a.length>best.len)best={p:p[0],i,n:aw.length,len:a.length};}}}));
    if(best){poste=best.p;for(let j=0;j<best.n;j++)used.add(toks[best.i+j].wi);}
    const rest=words.filter((_,i)=>!used.has(i));let prenom='',nom='';
    if(rest.length){const caps=rest.filter(w=>w.length>1&&w===w.toUpperCase()&&/[A-ZÀ-Ý]/.test(w));if(caps.length&&caps.length<rest.length){nom=caps.join(' ');prenom=rest.filter(w=>!caps.includes(w)).join(' ');}else{prenom=rest[0];nom=rest.slice(1).join(' ');}}
    if(poste==='visiteur')type='visiteur';
    out.push({prenom,nom,email,poste,type,raw:line,ok:!!email&&!!(prenom||nom)&&!!poste});});return out;}
function admBulkModal(done){A.openModal(`<h3 style="margin-top:0">Plusieurs accès d'un coup</h3><div class="hint" style="margin-top:0">Colle ta liste (depuis Excel, un mail…) : <b>une personne par ligne</b> — prénom, nom, e-mail, poste, dans n'importe quel ordre, séparés par tabulation, « ; » ou « , ». Écris « intérimaire » ou « visiteur » sur la ligne pour ces types de compte. Le poste est reconnu d'après son intitulé ; tu corriges ce qui manque dans l'aperçu.</div>
   <textarea class="f" id="ab-txt" rows="7" placeholder="Karim BENALI ; karim.benali@scr-soudure.fr ; soudeur&#10;Julie MARTIN ; julie.martin@scr-soudure.fr ; assistante RH&#10;Marc DUPONT ; marc.dupont@gmail.com ; manchonneur ; intérimaire"></textarea>
   <div class="actions" style="margin-top:6px"><button class="btn primary block" id="ab-parse">Analyser la liste</button><button class="btn block" data-close>Annuler</button></div><div id="ab-prev"></div>`);
  const m=document.getElementById('modal');let people=[];
  const prev=()=>{const box=m.querySelector('#ab-prev');if(!people.length){box.innerHTML='<div class="hint">Rien de lisible.</div>';return;}
    const known=admRows.map(r=>r.email);box.innerHTML=`<div class="admGrp">Aperçu — ${people.length} ligne${people.length>1?'s':''}</div><div class="abList">${people.map((p,i)=>{const dup=known.includes(p.email);return `<div class="abRow ${p.email&&(p.prenom||p.nom)?'':'ko'}"><div class="abCells"><input class="f" data-ab="prenom" data-i="${i}" value="${esc(p.prenom)}" placeholder="Prénom"><input class="f" data-ab="nom" data-i="${i}" value="${esc(p.nom)}" placeholder="NOM"><input class="f" data-ab="email" data-i="${i}" value="${esc(p.email)}" placeholder="e-mail"><select class="f" data-ab="poste" data-i="${i}"><option value="">poste ?</option>${posteOptions(p.poste)}</select><select class="f" data-ab="type" data-i="${i}">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${p.type===k?'selected':''}>${v}</option>`).join('')}</select></div>${dup?'<div class="dim" style="font-size:11px">déjà un compte avec cet e-mail : il sera mis à jour</div>':!p.email?'<div style="color:#d03b3b;font-size:11px">e-mail manquant</div>':!p.poste?'<div style="color:#b8560f;font-size:11px">poste non reconnu — choisis-le</div>':''}</div>`;}).join('')}</div>
     <div id="ab-err" style="color:#d03b3b;font-size:12.5px;margin-top:4px"></div><div class="actions" style="margin-top:6px"><button class="btn primary block" id="ab-ok">Créer ${people.length} accès</button><button class="btn block" data-close>Annuler</button></div>`;
    box.querySelectorAll('[data-ab]').forEach(x=>x.onchange=()=>{people[+x.dataset.i][x.dataset.ab]=x.value.trim();});
    box.querySelector('#ab-ok').onclick=async()=>{const btn=box.querySelector('#ab-ok');if(btn.disabled)return;btn.disabled=true;const errs=[];let n=0,i=0;for(const p of people){i++;btn.textContent=`Création… ${i} / ${people.length}`;if(!p.email||!(p.prenom||p.nom)||!p.poste){errs.push((p.email||p.raw.slice(0,30))+' : '+(!p.email?'e-mail manquant':!p.poste?'poste manquant':'nom manquant'));continue;}const r=await createAccess(p);if(r.error)errs.push(p.email+' : '+r.error);else n++;}btn.disabled=false;btn.textContent='Créer '+people.length+' accès'; /* 120 personnes = 120 appels serveur : on voit avancer, pas de double clic */
      if(errs.length){box.querySelector('#ab-err').innerHTML=`<b>${n} créé${n>1?'s':''}</b>, ${errs.length} refusé${errs.length>1?'s':''} :<br>${errs.map(esc).join('<br>')}`;done&&done();return;}A.closeModal();A.toast(n+' accès créé'+(n>1?'s':''));done&&done();};};
  m.querySelector('#ab-parse').onclick=()=>{people=parsePeople(m.querySelector('#ab-txt').value);prev();};}
function admRightsModal(acc,done){const eff=effectiveRights(acc);const base=posteRights(acc.poste);const cap=TYPE_CAP[acc.type]||null;const ov=Object.keys(acc.rights||{}).length;
  A.openModal(`<h3 style="margin-top:0">🔑 Droits — ${esc(acc.name)}</h3><div class="hint" style="margin-top:0">${esc(posteLabel(acc.poste))} · ${esc(TYPES[acc.type]||acc.type)}${acc.admin?' · <b>★ administrateur : tout, sans ajustement.</b>':'. Coché = autorisé. Une case différente de ce que donne son poste est un <b>ajustement personnel</b> (il reste même si le poste change).'}${ov?' <b>'+ov+' ajustement'+(ov>1?'s':'')+'</b> en place.':''}</div>
   <div style="max-height:60vh;overflow:auto">${GROUPS.map(g=>`<div class="admGrp">${esc(g)}</div>`+PERMS.filter(x=>x[2]===g).map(([k,lab])=>{const o=rightOrigin(acc,k);return `<label class="admPerm"><input type="checkbox" data-rk="${k}" ${eff[k]?'checked':''} ${acc.admin?'disabled':''}><span>${esc(lab)}${PENDING.has(k)?' <span class="dim" title="prévu">◌</span>':''}${o==='perso+'?' '+chip('ajout perso','#e6f6ea','#1d7a3a'):o==='perso-'?' '+chip('retiré perso','#fdecec','#a01212'):''}<br><span class="dim" style="font-size:10.5px">${acc.admin?'administrateur':'son poste : '+(base[k]?'oui':'non')+(cap&&cap[k]===false?' · hors plafond '+esc(TYPES[acc.type]):'')}</span></span></label>`;}).join('')).join('')}</div>
   ${acc.admin?'':`<div class="admGrp">Crédits d'annulation par semaine</div><div class="admPerm" style="align-items:center"><input type="number" min="0" max="99" class="f" id="ar-cred" value="${typeof (acc.rights||{})['undo.credits']==='number'?acc.rights['undo.credits']:''}" placeholder="${effectiveCredits(acc)===Infinity?'∞':effectiveCredits(acc)}" style="width:64px;padding:4px 6px;text-align:center"><span>Vide = ${esc(creditsOrigin({...acc,rights:{...(acc.rights||{}),'undo.credits':undefined}}))}${acc.type==='interim'?' (0)':effectiveRights(acc)['weld.admin']?'':' ('+posteCredits(acc.poste)+')'}. Un nombre = ajustement personnel, même pour un intérimaire.</span></div>`}
   <div class="admGrp">🧪 Options (paliers) — ${personPalier(acc)==='labo'?'<b>testeur Labo</b> : voit toutes les options':'Socle : voit la V1'}</div><div class="hint" style="margin:0 0 4px">Par option : <b>suivant son palier</b>, ou en plus / en moins pour cette personne seulement. ${paliersOn()?'':'<b>Paliers éteints</b> pour l\'instant (tout le monde voit tout) : le réglage s\'appliquera à l\'allumage.'}</div>
   <div style="max-height:30vh;overflow:auto">${FEATURES.map(f=>{const k=f[0];const x=personExtra(acc,k);const p=palierOf(k);return `<label class="admPerm" style="align-items:center"><span style="flex:1"><b>${esc(f[1])}</b> <span class="dim">· ${p==='labo'?'🧪 labo':'socle'}</span></span><select class="f" data-pk="${k}" style="width:auto"><option value="" ${x===null?'selected':''}>suivant palier${x===null?' ('+(featFor(acc,k)?'voit':'ne voit pas')+')':''}</option><option value="1" ${x===true?'selected':''}>en plus (voit)</option><option value="0" ${x===false?'selected':''}>en moins (ne voit pas)</option></select></label>`;}).join('')}</div>
   <div class="actions"><button class="btn primary block" id="ar-ok" ${acc.admin?'disabled':''}>Enregistrer</button><button class="btn block" id="ar-reset" ${acc.admin?'disabled':''}>Revenir aux droits du poste</button><button class="btn block" data-close>Annuler</button></div>`);
  const m=document.getElementById('modal');
  m.querySelectorAll('[data-pk]').forEach(sel=>sel.onchange=async()=>{const k=sel.dataset.pk;const v=sel.value===''?null:sel.value==='1';const r=await setPersonExtra(acc,k,v);A.toast(r.error?('Refusé : '+r.error):`${acc.name} · ${(featDef(k)||[])[1]||k} : ${v===null?'suivant palier':v?'en plus':'en moins'} (${r.where})`);if(A.onPaliers)A.onPaliers();}); /* 30/10 : options personnelles, enregistrées tout de suite (pas liées au bouton Enregistrer des droits) */
  m.querySelector('#ar-ok').onclick=async()=>{const rights={};m.querySelectorAll('[data-rk]').forEach(cb=>{const k=cb.dataset.rk;const def=!!base[k]&&!(cap&&cap[k]===false);if(cb.checked!==def)rights[k]=cb.checked;});const ci=m.querySelector('#ar-cred');if(ci&&ci.value.trim()!==''&&isFinite(+ci.value))rights['undo.credits']=Math.max(0,Math.round(+ci.value));const r=await updateAccount(acc,{rights});A.closeModal();A.toast(r.error?('Refusé : '+r.error):'Droits enregistrés ('+r.where+')');done&&done();};
  m.querySelector('#ar-reset').onclick=async()=>{const r=await updateAccount(acc,{rights:{}});A.closeModal();A.toast(r.error?('Refusé : '+r.error):'Droits du poste rétablis');done&&done();};}
function admSitesModal(acc,metas,done){A.openModal(`<h3 style="margin-top:0">🏗 Chantiers — ${esc(acc.name)}</h3><div class="hint" style="margin-top:0">Rien de coché = tous les chantiers (normal pour un salarié). Pour un intérimaire ou un visiteur, coche seulement ses chantiers.</div>
   <div style="max-height:50vh;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:6px;margin:8px 0">${metas.length?metas.map(m=>`<label style="display:block;font-size:12.5px"><input type="checkbox" data-as="${esc(m.id)}" ${acc.sites&&acc.sites.includes(m.id)?'checked':''}> ${esc(m.name)}</label>`).join(''):'<span class="hint">aucun chantier connu sur cet appareil</span>'}</div>
   <div class="actions"><button class="btn primary block" id="as-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
  const m=document.getElementById('modal');m.querySelector('#as-ok').onclick=async()=>{const sites=[...m.querySelectorAll('[data-as]:checked')].map(x=>x.dataset.as);const r=await updateAccount(acc,{sites:sites.length?sites:null});A.closeModal();A.toast(r.error?('Refusé : '+r.error):'Chantiers enregistrés');done&&done();};}
