// tutos_commerce.js — 31/10/2026 : TUTORIELS DÉTAILLÉS (Ethan : « un tuto par module qui décrit toutes les options, puis des tutos par option, vastes, pour que tout le monde
// sache se servir de toutes les options »). Déclaratif, lu par tuto.js : clé « module » = vue d'ensemble du module (une étape par option), « module:option » = le
// tutoriel détaillé de l'option. Une étape = {sel:'cible CSS (la 1re visible est surlignée ; sans cible → carte au centre)', titre:'…', texte:'…', si:(api)=>bool}
// (api.can(droit), api.feat(option)). Le nom affiché de chaque option est dans NOMS.
//
// 31/10 (lot cm) : Commerce, Flotte, Magasin. Les clés sont celles que donne TRACE.tuto.where() sur chaque écran (relevées dans l'appli) :
//   commerce          Commerce (liste des affaires, ses 5 rubriques) — vaut aussi pour une affaire ouverte depuis la liste (where() reste « commerce »)
//   commerce:aff      une affaire ouverte depuis Aujourd'hui (« Offre … à remettre ») ou tout lien qui ouvre la sous-vue « aff »
//   flotte            Parc véhicules (Véhicules, Échéances, Mouvements, Qui a quoi, Historique, fiche d'un véhicule) ; « flotte:flotte » (le parc ouvert en sous-vue,
//                     ex. alertes d'Aujourd'hui, « 🕓 Historique complet ») retombe sur cette vue d'ensemble
//   flotte:x:veh      états des lieux : assistant de remise / restitution / véhicule laissé, validation, changement de conducteur, ⚙ Pack véhicules
//   magasin           Magasin (Demandes, Fiches type, Stock, À commander, Mouvements, Catalogue ; une demande ouverte) — where() ne distingue pas les rubriques
//   magasin:materiel  la rubrique 🔧 Matériel
// Barres de puces qui défilent à l'horizontale au téléphone (rubriques Commerce, onglets d'une affaire, rubriques Magasin) : une puce hors écran n'est pas surlignée
// par le moteur → on vise la puce quand elle est toujours dans l'écran (les 2-3 premières), sinon la barre entière (« glisse la barre » dans le texte).
const C=(a,k)=>!a||!a.can||a.can(k);      /* a le droit (vrai sans API : catalogue, tests) */
const F=(a,k)=>!a||!a.feat||a.feat(k);    /* option ouverte */
const NC=(a,k)=>!!a&&!!a.can&&!a.can(k);  /* n'a PAS le droit */
const SEGS='#homeBody .mc-nav, #homeBody .af-segs'; /* 04/12 : le menu à gauche (cadre commun), ou l'ancienne barre */                                                                      /* Commerce : 📊 Reporting · 📝 Devis… · ⚙ Base de prix SCR */
const ONGLETS='#homeBody .eq-filtres:has([data-v="tab|dossier"]), #homeBody .af-head + .eq-filtres';  /* une affaire : 1 · Dossier (fiche comprise) · 2 · Lecture … Tracé & chantiers (10/12) */
const RUBR='#homeBody .mc-nav:has([data-v="mag|mseg|dem"]), #homeBody .eq-filtres:has([data-v="mag|mseg|dem"])';                                      /* Magasin : 📋 Demandes … ⚙ Catalogue */
const LITE=a=>!!(a&&a.feat&&!a.feat('magasin')),PLEIN=a=>!LITE(a); /* 23/12 : Magasin = les demandes de matériel (sans stock), pour tout le monde ; l'ancien écran avec stock garde ses étapes */
const dm=v=>`#homeBody [data-act="x"][data-v="dem|mtab|${v}"]`,vuM=q=>{try{return !!document.querySelector(q);}catch(e){return false;}},surMag=a=>{try{return a.where()==='magasin';}catch(e){return false;}};
const dmS=(k,f)=>a=>LITE(a)&&(surMag(a)?vuM(dm(k)):f(a));
const af=v=>`#homeBody [data-act="af"][data-v="${v}"]`,fl=v=>`#homeBody [data-act="fl"][data-v="${v}"]`,mag=v=>`#homeBody [data-act="x"][data-v="mag|mseg|${v}"]`;

/* 24/11 nuit : Flotte — le module (11/11) pour qui a « gérer la flotte » (administrateur compris), l'ancien écran pour les autres (et l'écran de test du serveur local) : flotte_donnees.js → peut / ANCIEN */
const ANCIEN_FL=()=>{try{return typeof localStorage!=='undefined'&&typeof location!=='undefined'&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&localStorage.getItem('trace:flotteAncien')==='1';}catch(e){return false;}};
const NEUF=a=>C(a,'flotte.manage')&&!ANCIEN_FL(),VIEUX=a=>!NEUF(a);
export const NOMS={'commerce:aff':'Une affaire ouverte','flotte:x:veh':'États des lieux','magasin:materiel':'Matériel','flotte:vehicules':'Véhicules','flotte:fiche':'La fiche d\'un véhicule','flotte:qui':'Qui a quoi','flotte:calendrier':'Calendrier des échéances','flotte:mouvements':'À traiter','flotte:journal':'Journal et historique'}; /* 24/11 nuit : + les écrans du module Flotte (11/11) */

export default {
 /* ── COMMERCE : vue d'ensemble (une étape par rubrique, + créer, + ouvrir une affaire) ── */
 commerce:[
  {titre:'Commerce',texte:'L\'écran Affaires : de la consultation à l\'offre, puis le suivi des affaires gagnées. Pour les chargés d\'affaires, la direction et le bureau.'},
  {sel:af('seg|rep')+', '+SEGS,titre:'📊 Reporting',texte:'Toutes les affaires d\'un coup d\'œil : CA mensuel par secteur, gagné, facturé, restant à facturer, débours, et « ⬇ Export CSV » pour Excel.'},
  {sel:af('seg|devis')+', '+SEGS,titre:'📝 Devis & chiffrage',texte:'Les affaires à l\'étude, en préconsultation ou en devis : DCE, chiffrage en versions, mémoire, offre remise.'},
  {sel:SEGS,titre:'🏗 Dossiers en cours',texte:'Les affaires gagnées, à débuter ou en cours : facturation, situations, débours ; au téléphone, glisse la barre des rubriques pour la voir.'},
  {sel:SEGS,titre:'✓ Terminés · perdus',texte:'Les dossiers clos : le chiffrage, le facturé et les documents restent consultables.'},
  {sel:SEGS,titre:'⚙ Base de prix SCR',texte:'Taux, équipes, cadences, fournitures, contrôles CND, paniers : la base commune qui alimente chaque nouveau chiffrage.'},
  {sel:af('new|'),titre:'➕ Affaire',texte:'Crée une affaire : numéro proposé (lettre du secteur, année-mois, rang), nom, client, état, puis « Créer l\'affaire » pour l\'ouvrir.',si:a=>C(a,'affaires.edit')},
  {sel:'#homeBody .af-row, #homeBody [data-afin="q"]',titre:'Ouvrir une affaire',texte:'Cherche par numéro, client ou ville et touche l\'affaire pour l\'ouvrir ; son guide pas à pas est dans 📚 Tous les tutoriels.'}
 ],
 /* ── COMMERCE : une affaire ouverte, dans l'ordre du dossier (DCE → offre → facturation, débours) ── */
 'commerce:aff':[
  {sel:'#homeBody .af-head',titre:'L\'affaire en un coup d\'œil',texte:'Numéro, état en couleur, client ; montant du devis, facturé et restant à facturer. Dessous, les onglets suivent le dossier : au téléphone, fais-les glisser.'},
  {sel:'#homeBody [data-afin="etat"], '+af('tab|dossier'),titre:'1 · Dossier : l\'état de l\'affaire',texte:'En haut du Dossier, la fiche : préconsultation → devis → à débuter → en cours → terminé, ou perdu. Chaque champ s\'enregistre quand tu le quittes, même hors connexion (envoyé ensuite).'}, /* 10/12 : la Fiche est dans 1 · Dossier */
  {sel:af('tab|dossier')+', '+ONGLETS,titre:'1 · Dossier',texte:'Sous la fiche : les dates de la consultation, les tâches, les pièces du DCE.'},
  {sel:af('tab|lecture')+', '+ONGLETS,titre:'2 · Lecture',texte:'La visionneuse : ouvre une pièce, surligne un passage, il devient une note pour le chiffrage, le mémoire ou une question.'}, /* 10/12 : la Lecture retrouve son onglet */
  {sel:ONGLETS,titre:'3 · Quantités',texte:'Le quantitatif du tracé lié (linéaire par DN, soudures, SST, pièces) ou une étude fournisseur, comparés, avec leur export Excel.'},
  {sel:ONGLETS,titre:'4 · Tronçons',texte:'Découpe le tracé en tronçons (début → fin sur le plan) : métré, pièces, jours de soudure, dates et coefficient. Ils suivent le chantier si l\'affaire est gagnée.'}, /* 09/12 (lot D) */
  {sel:ONGLETS,titre:'Chiffrage, mémoire, DPGF masqués',texte:'Masqués pour l\'instant, rien n\'est perdu : « ⋯ » au bout des onglets les ré-affiche.'},
  {sel:ONGLETS,titre:'5 · Offre',texte:'Coche les pièces à remettre, « 📦 Dossier de remise (.zip) », puis « 📤 Marquer l\'offre remise ». Aujourd\'hui te rappelle la remise à J-3, J-1 et le jour J.'},
  {sel:ONGLETS,titre:'Facturation et 💶 Débours',texte:'Plus ici : ils se suivent dans Tracé Affaire (facturation du mois, débours, marge). « ⋯ » au bout des onglets les ré-affiche, rien n\'est perdu.'}, /* 14/12 (Word du 10/12 L14) */
  {sel:ONGLETS,titre:'Tracé & chantiers',texte:'« ✎ Dessiner le projet (traceur) », puis « Lier » l\'affaire à ses chantiers : leurs heures et leurs achats remontent dans les débours.'}
 ],
 /* ── FLOTTE : vue d'ensemble (une étape par vue du parc, + ajouter, + états des lieux) ── */
 /* ── FLOTTE (24/11 nuit) : le module du 11/11 (menu Accueil · Calendrier · Véhicules · Qui a quoi · À traiter · Journal). L'ancien tutoriel décrivait l'écran retiré le 24/11 :
    il reste sous « flotte:ancien » (écran de test sur serveur local seulement). Cibles : #fl-main (page du module) et ses data-act. ── */
 flotte:[
  /* l'ancien écran (sans le droit « gérer la flotte », ou écran de test sur serveur local) : ses étapes d'avant, inchangées */
  {titre:'Flotte',texte:'Le parc véhicules de SCR : qui conduit quoi, contrôles techniques, vidanges, états des lieux. Pour le responsable flotte, la direction et le bureau.',si:VIEUX},
  {sel:fl('vue|list'),titre:'🚐 Véhicules',texte:'Le parc, alertes en couleur (rouge bloquant, orange à surveiller) ; touche un véhicule pour sa fiche : CT, vidange, contrôles, signalements.',si:VIEUX},
  {sel:fl('alert|'),titre:'⚠ alertes',texte:'Ne garde que les véhicules à traiter ; filtre aussi par agence ou par type, ou cherche une immatriculation.',si:VIEUX},
  {sel:fl('vue|agenda'),titre:'📅 Échéances & interventions',texte:'CT, vidanges, contrats et restitutions à venir, les retards d\'abord, avec les interventions programmées depuis les fiches.',si:VIEUX},
  {sel:fl('vue|mouv'),titre:'↔ Mouvements',texte:'Remises, véhicules laissés, changements de conducteur : ce qui attend une signature ou une décision, et les mouvements contestés.',si:VIEUX},
  {sel:fl('vue|qui'),titre:'🧑 Qui a quoi',texte:'Chaque véhicule et son conducteur aujourd\'hui, à imprimer en A4.',si:VIEUX},
  {sel:fl('vue|hist'),titre:'🕓 Historique',texte:'Qui avait quel véhicule à une date donnée, par véhicule ou par personne.',si:VIEUX},
  {sel:fl('new|'),titre:'➕ Véhicule',texte:'Ajoute un véhicule par son immatriculation, puis remplis sa fiche : type, contrôle technique, kilométrage, conducteur.',si:a=>VIEUX(a)&&(C(a,'flotte.manage'))},
  {sel:'#homeBody .fl-row, #homeBody [data-v^="veh|recep|"]',titre:'États des lieux',texte:'Remettre un véhicule, le reprendre ou le laisser à un collègue : depuis sa fiche, un état des lieux guidé, signé sur le téléphone.',si:VIEUX},
  {sel:'#homeBody [data-act="parcseg"][data-v="magasin"]',titre:'📦 Magasin',texte:'Les fiches type du matériel par poste, en lecture ; tes demandes au dépôt se font dans Compagnon → Magasin.',si:a=>VIEUX(a)&&(NC(a,'mag.manage')&&F(a,'magasin'))} /* sans le droit Magasin, le dépôt est une puce de la Flotte */,
  /* le module (11/11), pour qui a « gérer la flotte » */
  {titre:'Tracé Flotte',texte:'Le parc de véhicules (échéances, entretiens, qui conduit quoi, mouvements à traiter), pour le responsable flotte, la direction et le bureau.',si:NEUF},
  {sel:'#eq-app .af-nav',titre:'Le menu du module',texte:'Accueil, calendrier des échéances, véhicules, qui a quoi, à traiter, journal ; un chiffre = ce qui attend.',si:NEUF},
  {sel:'#fl-main .fl-sp',titre:'À faire',texte:'En retard et les 7 prochains jours (CT, vidanges, entretiens, rendez-vous) : touche une ligne pour la fiche du véhicule.',si:NEUF},
  {sel:'#fl-main [data-act="aller"][data-h="mouvements"].tr-btn, #eq-app .af-nav [data-h="mouvements"]',titre:'Mouvements à traiter',texte:'Remises, changements de conducteur, véhicules laissés, contestations : « Traiter » pour trancher ou valider.',si:NEUF},
  {sel:'#fl-main [data-act="vehFiltre"][data-e="alerte"], #fl-main .fl-sp',titre:'Alertes du parc',texte:'Rouge = bloquant, orange = à surveiller ; « Voir la liste » ne garde que ces véhicules.',si:NEUF},
  {sel:'#fl-main [data-flou]',titre:'Où sont les véhicules',texte:'Attribués à un collaborateur, affectés à un chantier, au dépôt, laissés à prendre : touche un chiffre pour la liste.',si:NEUF},
  {sel:'#fl-main [data-act="rdvNouveau"]',titre:'Programmer une intervention',texte:'Vidange, CT, entretien, réparation : le rendez-vous s\'inscrit au calendrier des échéances.',si:NEUF},
  {sel:'#fl-main [data-act="existant"][data-x="new"]',titre:'Ajouter un véhicule',texte:'Une immatriculation, puis la fiche se complète : contrat, kilométrage, entretiens, conducteur.',si:a=>NEUF(a)&&(C(a,'flotte.manage'))}
 ],
 'flotte:vehicules':[
  {sel:'#fl-main input[data-in="vehQ"]',titre:'Chercher un véhicule',texte:'Immatriculation, modèle ou conducteur : la liste se filtre pendant que tu tapes.'},
  {sel:'#fl-main select[data-chg="vehEtat"]',titre:'Les filtres',texte:'Par poste, par état (bloquant, à surveiller), par situation (chantier, dépôt, atelier, laissé) et « Confié ».'},
  {sel:'#fl-main select[data-chg="vehAttr"]',titre:'Confié',texte:'À un collaborateur, à un chantier, au dépôt, laissé à prendre : la même répartition que « Où sont les véhicules ».'},
  {sel:'#fl-main tr[data-immat]',titre:'Une ligne = un véhicule',texte:'Son conducteur, son modèle, ses alertes. Touche la ligne pour ouvrir sa fiche.'}
 ],
 'flotte:fiche':[
  {sel:'#fl-main [data-act="onglet"][data-k="ficheOnglet"]',titre:'Les onglets de la fiche',texte:'Résumé, Entretien, États des lieux, Conducteurs, Fiche : tout le véhicule au même endroit.'},
  {sel:'#fl-main [data-act="rdvNouveau"]',titre:'Programmer',texte:'Un entretien, un CT, une réparation : le rendez-vous s\'inscrit au calendrier des échéances.'},
  {sel:'#fl-main [data-act="existant"][data-x="switch"], #fl-main [data-act="existant"][data-x="lache"]',titre:'Changer de mains',texte:'« Laisser à… » ou « Changement de conducteur » : l\'état des lieux se fait en même temps, photos et signatures.'},
  {sel:'#fl-main [data-confie]',titre:'Confié à',texte:'Le collaborateur, le chantier ou le dépôt. « Affecter à un chantier » : il reste sur le chantier, sous la responsabilité de son chef.'},
  {sel:'#fl-main [data-act="onglet"][data-v="conducteurs"]',titre:'Entre quelles mains',texte:'L\'onglet Conducteurs : les conducteurs successifs, du … au …, et les chantiers où il a été affecté.'},
  {sel:'#fl-main [data-act="existant"][data-x="ancienne"]',titre:'Fiche complète (modifier)',texte:'Pour changer les informations du véhicule : contrat, kilométrage, photo, conducteur habituel.'}
 ],
 'flotte:qui':[
  {sel:'#fl-main input[data-in="quiQ"]',titre:'Chercher une personne',texte:'Un nom ou un prénom, accents ou pas : tous les véhicules qu\'elle a eus, de tel jour à tel jour.'},
  {titre:'La frise d\'une personne',texte:'Chaque véhicule et sa période sur une frise. Une ligne ouvre la fiche du véhicule, sur ses conducteurs successifs.'},
  {sel:'#fl-main tr[data-immat]',titre:'Qui conduit quoi',texte:'Le tableau des véhicules et de leur conducteur aujourd\'hui. Touche une ligne pour la fiche.'},
  {sel:'#fl-main [data-act="existant"][data-x="quiprint"]',titre:'Imprimer (A4)',texte:'La liste « qui a quoi » à afficher au dépôt.'}
 ],
 'flotte:calendrier':[
  {sel:'#fl-main [data-act="calNav"]',titre:'Changer de mois',texte:'‹ › pour avancer ou reculer, « Aujourd\'hui » pour revenir.'},
  {sel:'#fl-main [data-act="onglet"][data-k="calVue"]',titre:'Mois ou liste',texte:'Le mois en grille, ou la liste des échéances dans l\'ordre, les retards d\'abord.'},
  {sel:'#fl-main .fl-ev, #fl-main [data-act="calNav"]',titre:'Une échéance',texte:'📋 CT, 🛢 vidange, 🔧 rendez-vous ; en rouge = en retard. Touche-la pour programmer, déplacer ou marquer fait.'},
  {sel:'#fl-main [data-act="rdvNouveau"]',titre:'Programmer une intervention',texte:'Véhicule, type, date : le rendez-vous s\'inscrit au calendrier. Un CT fait recalcule le suivant tout seul.'}
 ],
 'flotte:mouvements':[
  {titre:'Ce qui attend une décision',texte:'Les remises, reprises, véhicules laissés et changements de conducteur qui ne sont pas réglés, les contestations d\'abord.'},
  {sel:'#fl-main [data-act="mvTrancher"], #fl-main [data-act="mvValider"], #fl-main [data-act="mvRelancer"]',titre:'Trancher, valider, relancer',texte:'Une contestation se tranche, une remise complète se valide, une signature manquante se relance.'},
  {sel:'#fl-main [data-act="mvAttribuer"], #fl-main [data-act="mvValider"]',titre:'Un véhicule laissé',texte:'Laissé sur un chantier ou au dépôt sans repreneur : « Attribuer à… » le confie à quelqu\'un.'},
  {sel:'#fl-main [data-act="existant"][data-x="switch"]',titre:'Déclarer un changement',texte:'Un conducteur a changé sans passer par l\'appli ? Déclare-le ici : l\'historique reste juste.'}
 ],
 'flotte:journal':[
  {sel:'#fl-main [data-act="onglet"][data-v="fil"]',titre:'Toutes les déclarations',texte:'Remises, retours, états des lieux, signalements : le fil de tout ce qui s\'est passé, le plus récent en haut.'},
  {sel:'#fl-main select[data-chg="jrVeh"]',titre:'Un seul véhicule',texte:'Choisis une immatriculation pour ne garder que son histoire.'},
  {sel:'#fl-main [data-act="onglet"][data-v="date"]',titre:'Qui avait quoi à une date',texte:'Une date : qui conduisait chaque véhicule ce jour-là (une contravention, un accrochage).'}
 ],
 /* ── FLOTTE : états des lieux (assistant de remise / restitution / véhicule laissé ; même clé pour ⚙ Pack véhicules et la validation) ── */
 'flotte:x:veh':[
  {titre:'États des lieux du véhicule',texte:'Remise, restitution, véhicule laissé à un collègue : un état des lieux guidé, signé sur le téléphone, rangé dans la fiche. Ses points viennent du pack véhicules de SCR.'},
  {sel:'#homeBody .veh-wiz .veh-h',titre:'Une étape à la fois',texte:'En haut, l\'étape (1/10…) et la barre qui avance. Remise : conducteur, permis, kilométrage, points d\'état, photos, inventaire, cartes, charte, signatures.'},
  {sel:'#homeBody [data-v="veh|qui|avec"]',titre:'Le responsable et moi',texte:'Le responsable est à côté du conducteur : il vérifie avec lui et signe à la fin, sur ce téléphone.'},
  {sel:'#homeBody [data-v="veh|qui|seul"]',titre:'Je suis seul',texte:'Personne sur place : le conducteur fait tout l\'état des lieux et signe, puis un responsable relit les photos et les écarts, et valide.'},
  {titre:'Relevés, photos, inventaire',texte:'Ok ou Non ok en gros boutons, photos imposées une à une, un impact avec sa zone. À l\'inventaire du métier, un manque devient un écart.'},
  {titre:'Charte et signatures',texte:'Le conducteur lit la charte jusqu\'en bas et la signe au doigt dans le cadre. Au récapitulatif, chacun signe dans son cadre.'},
  {sel:'#veh-next',titre:'Continuer ›',texte:'S\'il manque quelque chose, l\'appli te dit quoi. Sans réseau, tout reste sur le téléphone ; « ▶ Reprendre » sur la fiche repart de la même étape.'},
  {titre:'Après l\'enregistrement',texte:'Remis : le véhicule passe au nom du conducteur, qui le retrouve dans Compagnon. Rendu : l\'appli compare, et les différences vont au responsable flotte.'}
 ],
 /* ── MAGASIN : vue d'ensemble (la file, préparer, remettre, puis une étape par rubrique, + Matériel) ── */
 magasin:[
  {titre:'Magasin',texte:'Tu demandes, le magasin prépare et te prévient quand c\'est prêt. Chacun voit ses demandes ; les chefs, celles de leurs chantiers.',si:LITE},
  {sel:dm('prep'),titre:'📋 À préparer',texte:'Touche une demande : mets ce qui est là, « Pas là » pour ce qui manque, puis « ✅ C\'est prêt ». Le demandeur et ses chefs le voient aussitôt.',si:dmS('prep',a=>C(a,'pil.dem'))},
  {sel:dm('pret'),titre:'✅ Prêtes',texte:'Les commandes qui attendent d\'être prises : ouvre, vérifie les quantités, puis « ✓ Remis ».',si:dmS('pret',a=>C(a,'pil.dem'))},
  {sel:dm('reste')+', #homeBody .mc-nav, #homeBody .eq-filtres',titre:'⏳ Reliquats',texte:'Ce qui manque encore, article par article puis demande par demande. Quand c\'est arrivé, ouvre la demande : « Préparer le reste ».',si:dmS('reste',a=>C(a,'pil.dem'))},
  {sel:dm('equipe')+', #homeBody .mc-nav, #homeBody .eq-filtres',titre:'👷 Mes chantiers',texte:'Les demandes de tes équipes, sur tes chantiers : où elles en sont, ce qui est prêt à prendre.',si:a=>LITE(a)&&surMag(a)&&vuM(dm('equipe'))},
  {sel:dm('moi')+', #homeBody [data-v="dem|new|"], #homeBody .mc-nav, #homeBody .eq-filtres',titre:'📦 Mes demandes',texte:'Tes demandes et leur état. « ＋ Demander du matériel » en ouvre une nouvelle, comme le bouton de l\'accueil.',si:LITE},
  {titre:'Faire une demande',texte:'1/2 : ce qu\'il te faut et combien. 2/2 : pour quel chantier, ⚡ urgent si besoin, une photo, une note, puis « 📤 Envoyer la demande ».',si:LITE},
  {titre:'Hors réseau',texte:'Sans réseau, la demande reste sur le téléphone (« ⏳ pas encore partie ») et part toute seule au retour du réseau.',si:LITE},
  {titre:'Magasin',texte:'Le dépôt de SCR : les demandes des équipes arrivent ici, tu prépares, tu remets, le stock se tient tout seul. Pour le référent magasin.',si:PLEIN},
  {sel:mag('dem')+', '+RUBR,titre:'📋 Demandes',texte:'La file : à préparer (⚡ urgentes en tête), en préparation, prêtes à remettre, reliquats ; elles arrivent des téléphones, par Compagnon → Magasin.',si:PLEIN},
  {sel:'#homeBody [data-v^="mag|mopen|"], #homeBody .mag-kp',titre:'Préparer',texte:'Touche une demande, « ▶ Commencer la préparation », mets les quantités, puis « ✓ Prête » (ou « ✓ Déclarer prête cette partie » s\'il manque un article).',si:PLEIN},
  {sel:'#homeBody [data-v^="mag|mopen|"], #homeBody .mag-kp',titre:'Remettre',texte:'« Qui retire ? », puis « 📤 Remis — enregistrer les sorties » : le stock se met à jour tout seul, et le demandeur suit chaque état sur son téléphone.',si:PLEIN},
  {sel:mag('fiches')+', '+RUBR,titre:'🧰 Fiches type',texte:'Le matériel nécessaire par poste : à retoucher, à imprimer, ou pour équiper un véhicule avec une demande pré-remplie.',si:PLEIN},
  {sel:mag('stock')+', '+RUBR,titre:'📦 Stock',texte:'Le stock du dépôt, article par article ; touche un article pour une réception fournisseur, un inventaire, le tampon, l\'emplacement ou le prix.',si:PLEIN},
  {sel:RUBR,titre:'🛒 À commander',texte:'Ce qui passe sous le tampon (tampon − stock), trié par fournisseur, avec les reliquats ; au téléphone, glisse les rubriques pour la voir.',si:PLEIN},
  {sel:RUBR,titre:'↕ Mouvements',texte:'Le journal des entrées et sorties ; « ＋ Entrée de stock » ou « − Sortie de stock » pour plusieurs articles d\'un coup, sur un bon imprimable.',si:PLEIN},
  {sel:RUBR,titre:'⚙ Catalogue',texte:'Le pack magasin (catalogue, listes par métier, dotations camion) ; « ⬆ Importer le pack (.json) » le met à jour sans toucher au stock.',si:PLEIN},
  {sel:'#homeBody [data-act="parcseg"][data-v="materiel"]',titre:'🔧 Matériel',texte:'Postes à souder, groupes, outillage, engins : la rubrique se prépare, son guide dit où trouver le reste en attendant.',si:PLEIN}
 ],
 /* ── MAGASIN : la rubrique Matériel (écran « Pas encore là » aujourd'hui) ── */
 'magasin:materiel':[
  {sel:'#homeBody h2.vt',titre:'🔧 Matériel',texte:'Ici viendra le matériel du dépôt : postes à souder, groupes, outillage, engins, avec leur affectation, leurs contrôles, leur entretien et leurs pannes.'},
  {titre:'En attendant',texte:'Le stock d\'un chantier (livraisons, prélèvements) est dans le chantier, Technique → Stock. Le consommable du dépôt est dans 📦 Magasin.'},
  {sel:'#homeBody [data-act="parcseg"][data-v="magasin"]',titre:'Retour au dépôt',texte:'Touche 📦 Magasin pour retrouver les demandes, le stock et les commandes.'}
 ]
};
