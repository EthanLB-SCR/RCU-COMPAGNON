// tutos_technique.js — 31/10/2026 : TUTORIELS DÉTAILLÉS (Ethan : « un tuto par module qui décrit toutes les options, puis des tutos par option, vastes, pour que tout le monde
// sache se servir de toutes les options »). Déclaratif, lu par tuto.js : clé « module » = vue d'ensemble du module (une étape par option), « module:option » = le
// tutoriel détaillé de l'option. Une étape = {sel:'cible CSS (la 1re visible est surlignée ; sans cible → carte au centre)', titre:'…', texte:'…', si:(api)=>bool}
// (api.can(droit), api.feat(option)). Le nom affiché de chaque option est dans NOMS.
// 31/10 (lot TE) : onglets « 🔧 Technique » d'un chantier (clé = 'chantier:' + onglet, lue par TRACE.tuto.where()) + le traceur (clé « concepteur », bouton ? du traceur).
//  · 1re étape de chaque onglet = l'onglet lui-même dans la barre du bas (où le retrouver) ; puis l'ordre du travail réel (préparer → poser → pointer → retrouver / exporter).
//  · Cibles : ids et data-* posés par le code de l'écran ; ce qui vit dans un pli <details> est visé par « details[open] … » d'abord, sinon par le titre du pli
//    (« > summary ») — un élément d'un pli fermé n'est jamais surligné. Ce qui n'est pas à l'écran (fiche d'une soudure, fenêtre, barre de pose) = carte au centre.
//  · Aucun attribut ajouté dans le code (data-tu) : tout a une cible stable.
//  · Le traceur n'a pas de droits ni de paliers (initTuto sans can / feat) : aucune étape « si » dans « concepteur ».
//  · Le moteur ne fait défiler que si la cible sort de la FENÊTRE : une cible coincée sous la barre d'onglets (ou le bandeau) serait « surlignée » invisible.
//    Cibles choisies pour rester visibles au 1er passage (390 et 360 px, chantier vide ou rempli) : blocs plutôt que petits boutons en bas d'écran, plis du bas de page
//    en carte au centre. Vérifié par test/e2e_tuto_te_3110.mjs (toucher réel de la cible).
const enc=a=>!a||!a.can||a.can('weld.admin'); /* encadrement (chef, bureau, administrateur) : même règle que ptseq.js (isMgr) */
export const NOMS={
 'chantier:bouclage':'Détection d\'humidité',
 'chantier:hydro':'Hydraulique',
 'chantier:fourniture':'Fournitures et stock', /* 23/12 : un seul onglet, quatre parties */
 'chantier:troncons':'Tronçons', /* 09/12 (lot D) */
 'chantier:tranchees':'Tranchées', /* 23/12 */
 'chantier:phasage':'Phasage',
 'chantier:ts':'Modifications',
 'chantier:points':'Points de contrôle',
 'chantier:fzcheck':'Ai-je la fourniture ?' /* 24/11 nuit : la vérification sur le plan (« ? » dans sa barre) */
};
export default {
 /* ── 💧 Détection d'humidité (droit « DH : mesures » : soudeurs, manchonneurs, encadrement) ── */
 'chantier:bouclage':[ /* 23/12 (Ethan : « quelle partie sert à quoi ») : l'onglet en quatre parties, une étape par partie */
  {sel:'#tabbar [data-tab="bouclage"]',titre:'Détection d\'humidité',texte:'Quatre parties, dans l\'ordre où elles servent : préparer le bouclage, suivre les fils sur le chantier, mesurer une boucle, localiser un défaut.'},
  {sel:'#dhNav [data-dhgo="plan"]',titre:'🗺️ Préparer',texte:'Avant de raccorder, le chef ou le bureau choisit chaque antenne « Isolée » ou « En série », les coupures ✂ et le boîtier ▣, puis « ✓ Valider le plan ». L\'équipe voit la consigne au té.'},
  {sel:'#dhNav [data-dhgo="suivi"]',titre:'🔌 Suivre',texte:'Pendant le chantier : manchons raccordés, prochain à faire, ponts ⟲ posés, et si chaque antenne est faite comme prévu. Touche un manchon sur la carte pour ouvrir sa fiche.'},
  {sel:'#dhNav [data-dhgo="mesure"]',titre:'Ω Mesurer',texte:'Touche le manchon où tu es branché, choisis la boucle, tape les ohms et l\'isolement, puis « Comparer » : vert = conforme, jaune = à vérifier. « 💾 Enregistrer » garde la mesure et le bouclage du moment.'},
  {sel:'#dhNav [data-dhgo="loc"]',titre:'🎯 Localiser',texte:'Si l\'isolement est mauvais, dis où l\'appareil est branché, sur quel fil et la distance annoncée. « 📍 Voir sur le plan » montre l\'endroit.'},
  {sel:'.dhTete [data-dhreg]',titre:'⚙ Réglages',texte:'Résistance du fil, isolement mini, tolérance : les mêmes pour tout SCR, tenus par l\'administrateur.'}
 ],
 /* ── 🌊 Hydraulique (droit « Hydro » : chef, bureau) ── */
 'chantier:hydro':[ /* 23/12 : quatre parties, une étape par partie */
  {sel:'#tabbar [data-tab="hydro"]',titre:'Hydraulique',texte:'Quatre parties, dans l\'ordre des essais : préparer, calculer, planifier, réaliser. La ligne au-dessus dit la prochaine chose à faire, avec son bouton.'},
  {sel:'#hyNav [data-ptgo="prep"]',titre:'🧩 Préparer',texte:'Choisis les essais (épreuve, rinçage, passivation, remplissage), puis un outil et touche la carte : ✂ Couper, 💧 Point d\'eau, 🚰 Remplissage, ⬛ Skid. Retouche pour enlever.'},
  {sel:'#hydro [data-hyoutil="skid"]',titre:'⬛ La taille du skid',texte:'Touche un skid : tire un coin ou un côté pour l\'agrandir ou le rétrécir, tire dedans pour le déplacer, ↻ pour le tourner. Ou tape sa longueur et sa largeur sous la carte.'},
  {sel:'#hyNav [data-ptgo="calc"]',titre:'🧮 Calculer',texte:'Volumes, débit de rinçage, pompe, temps de remplissage et pièces à poser aux bouts, tronçon par tronçon. « 📄 Dossier de préparation » sort le tout en PDF.'},
  {sel:'#hyNav [data-ptgo="plan"]',titre:'📅 Planifier',texte:'Choisis l\'opération, le tronçon et le jour, puis « ＋ Ajouter ». Ou glisse l\'opération sur le jour du calendrier.'},
  {sel:'#hyNav [data-ptgo="real"]',titre:'✅ Réaliser',texte:'L\'état des vannes, les étapes que le terrain coche, puis une fiche par essai : relevés, photo du manomètre, conforme ou non. « 📄 Rapport et procès-verbaux » sort les PV.'},
  {sel:'.dhTete [data-hyreg]',titre:'⚙ Réglages',texte:'Vitesse de rinçage, débit de la borne ou du skid, taille d\'un skid neuf.'}
 ],
 /* ── 📦 Fournitures et stock (23/12 : un seul onglet ; droits « Stock » ou « Phasage ») ── */
 'chantier:fourniture':[
  {sel:'#tabbar [data-tab="fourniture"]',titre:'Fournitures et stock',texte:'Quatre parties, dans l\'ordre du chantier : commander, recevoir, stocker, vérifier. La ligne au-dessus dit la prochaine chose à faire, avec son bouton.'},
  {sel:'#matNav [data-ptgo="cmd"]',titre:'🧾 Commander',texte:'Tracé compte les pièces du réseau. « 📥 Importer la commande » lit l\'accusé de réception du fournisseur, et chaque écart se règle ici : informer le fournisseur, ou commander le complément.',si:a=>!a||!a.can||a.can('ong.chantier.fourniture')},
  {sel:'#matNav [data-ptgo="liv"]',titre:'🚚 Recevoir',texte:'« ＋ Nouvelle livraison » : le bon (PDF ou photo) se lit tout seul. Quand le camion arrive, « 📦 Il est arrivé » : photo, quantités réelles, zone de déchargement.'},
  {titre:'⭕ Prévoir les suivants',texte:'Dans Recevoir, entoure ce que tu vas souder, ou prends les tronçons : Tracé sort ce qui est déjà sur place, ce qui manque, et les camions à faire venir. « Annoncer » les met dans les camions attendus.',si:a=>!a||!a.can||a.can('ong.chantier.fourniture')},
  {sel:'#matNav [data-ptgo="stock"]',titre:'📦 Stocker',texte:'Les zones sur le plan, et ce qu\'il reste dans chacune. Au manchonnage, chacun touche la zone où il prend sa pièce : le reste se compte tout seul.',si:a=>!a||!a.can||a.can('ong.chantier.stock')},
  {sel:'#matNav [data-ptgo="verif"]',titre:'🔍 Vérifier',texte:'Avant de lancer une équipe : tout le réseau, une ligne, ou une partie entourée sur le plan. Tracé dit s\'il manque quelque chose, camions attendus compris.'},
  {sel:'.dhTete [data-matreg]',titre:'⚙ Réglages',texte:'Le délai avant le début d\'une zone, la taille des camions, comment les pièces sont comptées.',si:a=>!a||!a.can||a.can('ong.chantier.fourniture')}
 ],
 /* ── ✂️ Tronçons (09/12, lot D ; droit « Phasage ») : découper le réseau — métré, jours de soudure, dates ; 09/12 soir : début → fin, coefficient, cadences, le Phasage masqué ── */
 'chantier:troncons':[
  {sel:'#tabbar [data-tab="troncons"]',titre:'Tronçons',texte:'Découpe le chantier en tronçons : métré, soudures, pièces, jours de soudure, dates et coefficient d\'équipes de chacun. Ceux du Commerce sont repris tels quels.'},
  {sel:'#troncons .trc-new',titre:'➕ Nouveau tronçon',texte:'Crée un tronçon, puis montre sur le plan la partie du réseau qu\'il couvre. Il prend une couleur et un numéro ; la barre au-dessus du plan passe d\'un tronçon à l\'autre (🔎 le cadre).'},
  {sel:'#troncons .trc-modes',titre:'📍 Début → fin',texte:'Comme un objectif : touche la conduite au début, puis à la fin ; une antenne, touche-la jusqu\'où tu vas (près d\'un té, elle est proposée entière). Puis « ✓ Ajouter » ; Entourer et Ligne entière en option.'},
  {sel:'#troncons .trc-svgw',titre:'Le plan des tronçons',texte:'Chaque tronçon a sa couleur et son numéro ; trait épais = gros DN, DN écrits sur les lignes, soudures au zoom. 🛰 Photo met la vue aérienne dessous ; deux doigts pour zoomer.'},
  {sel:'#troncons .trc-side',titre:'Dates et coefficient',texte:'Pose les dates de soudure, ou « ⟳ Caler la fin » pour une équipe. Coefficient = jours de soudure ÷ jours ouvrés : 1 = une équipe pile, 1,5 = il en faut deux (cadences : ⚙ Cadences).'},
  {titre:'Le détail d\'un tronçon',texte:'Touche un tronçon : linéaire et soudures par DN, SST, raccordements, purges, vidanges, pénétrations, pièces pré-isolées et calcul des jours de soudure.'},
  {sel:'#troncons .trc-ex',titre:'Excel, PDF et DXF',texte:'⤓ Excel et 📄 PDF pour partager la découpe ; 📐 DXF : notre dessin pour le BE, dans un fichier à part, aux coordonnées du plan d\'origine.'}
 ],
 /* ── 🚧 Tranchées (23/12 : réception par les soudeurs aussi, livraison par le chef et au-dessus) ── */
 'chantier:tranchees':[
  {sel:'#tabbar [data-tab="tranchees"]',titre:'Tranchées',texte:'Le terrassier te remet la tranchée (réception), le chef la lui rend pour le remblai (livraison). Chaque étape fait un PV signé au doigt par les deux.'},
  {sel:'#tranchees [data-trn="new"]',titre:'＋ Réceptionner une tranchée',texte:'Touche la conduite au début puis à la fin, et « Valider la tranchée ». L\'adresse est lue sur la carte : rien à écrire.',si:a=>!a||!a.can||a.can('ong.chantier.tranchees')},
  {titre:'Contrôler et signer',texte:'Choisis le terrassier, puis conforme ou non conforme (écris la réserve), photos. Touche le nom de celui qui signe, il signe, tu signes.'},
  {sel:'#tranchees .trn-card, #tranchees .trn-empty',titre:'Où en est chaque tranchée',texte:'Bleu : reçue ; rouge : réserve à lever ; vert : livrée. « 📄 PV » sort la réception seule ou le PV complet, avec les logos.'},
  {sel:'#tranchees [data-trn="reg"], #tranchees .trn-head',titre:'📋 Registre',texte:'Toutes les tranchées sur une page : schéma, adresse, dates, signataires, réserves. Une tranchée livrée malgré une réserve y garde sa trace.'},
  {sel:'#tranchees .trn-set > summary',titre:'⚙ Terrassiers et en-tête',texte:'Un ou plusieurs terrassiers, chacun avec son logo et ses signataires. L\'en-tête des PV se remplit une fois.',si:a=>!a||!a.can||a.can('phasage.edit')}
 ],
 /* ── 📅 Phasage (droit « Phasage » : chef, conducteur, bureau) ── */
 'chantier:phasage':[
  {sel:'#tabbar [data-tab="phasage"]',titre:'Phasage',texte:'Découpe le chantier en phases réelles, prises sur le plan, avec leurs dates : Tracé en déduit les soudures par jour et les fournitures. Pour le chef, le conducteur et le bureau.'},
  {sel:'#phasage [data-phnew]',titre:'➕ Nouvelle phase',texte:'Touche la conduite au début du tronçon, puis à la fin (même au milieu d\'une barre) ; pour une antenne, touche-la jusqu\'où tu veux aller. Puis « Créer ».'},
  {sel:'#phasage .phMini, #phasage [data-phens="plan"]',titre:'Les phases sur le plan',texte:'Vue d\'ensemble, « 🗺 Plan » : chaque phase EXE y prend sa couleur et son numéro, les phases marché sont en gris. Touche un tronçon pour ouvrir sa phase.'},
  {titre:'Les dates d\'une phase',texte:'Touche une phase pour la déplier : son nom, ses 4 périodes (tranchée, soudure, remblaiement, enrobé), puis la présence : décoche les jours où la soudure ou le terrassement ne viennent pas.'},
  {sel:'#phasage [data-phwk]',titre:'Semaine de soudure',texte:'« 4 j (lun → jeu) » ou « 5 j (lun → ven) », jours fériés déduits. Tracé en tire les soudures par jour et par DN, les mètres ouverts et remblayés par jour (ou sur les jours cochés).'},
  {sel:'#phImport',titre:'＋ Phase marché',texte:'Le planning du marché : pose-la sur le plan comme une phase, avec sa période, puis « 🔒 Figer (référence des écarts) ». Les phases EXE s\'y rattachent seules, par leur position.'},
  {sel:'#phasage [data-phlv]',titre:'EXE, Marché, Tout',texte:'Filtre la liste des phases ; coche des phases EXE puis « Σ Grouper les cochées » pour suivre un secteur. « 📊 Semaines », en haut, compare chaque marché à ses phases.'},
  {sel:'#phExport',titre:'📄 Exporter le phasage',texte:'Une page imprimable (PDF) : le plan, le planning, puis une section par phase avec ses soudures et ses fournitures, à partager avec les équipes.'}
 ],
 /* ── ✍️ Modifications (droit « Modifications » : chef, conducteur, bureau) ── */
 'chantier:ts':[ /* 23/12 : trois parties */
  {sel:'#tabbar [data-tab="ts"]',titre:'Modifications',texte:'Le tracé du marché est figé, Tracé compte ce qui a bougé depuis. Tout est compris par défaut : tu déclares seulement ce que tu veux faire payer ou garder en mémoire.'},
  {sel:'#tsNav [data-ptgo="comp"]',titre:'⚖️ Comparer',texte:'Quantité par quantité : le marché, le réel et l\'écart. Touche 👁 pour voir sur le plan ce qui est ajouté ou retiré.'},
  {sel:'#tsNav [data-ptgo="decl"]',titre:'✍️ Déclarer',texte:'Ce que Tracé a vu et que personne n\'a déclaré, puis « ＋ Déclarer une modif » : son nom, ses quantités, son devis, ses photos. Tu la pointes sur le plan.'},
  {titre:'Les états',texte:'TS proposé (jaune), TS commandé (orange, n° de devis obligatoire), Pour mémoire (vert), Compris (violet), Oubli du dessin (gris). Le repère sur le plan prend sa couleur.'},
  {sel:'#tsNav [data-ptgo="suivi"]',titre:'💶 Suivre',texte:'Où en est chaque modif, et les TS sans devis. « 📄 Dossier des modifications » : le plan numéroté et une fiche par modif, à envoyer au client.'},
  {sel:'.dhTete [data-mod="reg"]',titre:'⚙ Réglages',texte:'« 🔒 Re-figer… » : le tracé d\'aujourd\'hui devient la référence (avenant, ou tracé de base fini après coup). L\'ancien marché est gardé.'}
 ],
 /* ── 📍 Points de contrôle (toute l'équipe ; écrire = droit « Conversation ») ── */
 'chantier:points':[
  {sel:'#tabbar [data-tab="points"]',titre:'Points de contrôle',texte:'Les vannes, purges, vidanges, sous-stations et raccordements du tracé : leur état et leurs photos datées, pour le suivi et le DOE. Pour toute l\'équipe du chantier.'},
  {sel:'#points .pt-kpi',titre:'Ce qui reste à faire',texte:'Les vannes sans état et les points sans photo, en rouge tant qu\'il en manque. Juste en dessous, les filtres (Sans photo, Vannes, Purges / vidanges…) ne montrent qu\'eux.'},
  {sel:'#points .pt-row',titre:'Ouvrir un point',texte:'Touche une ligne : la fiche du point s\'ouvre. « 📐 Plan » montre la pièce sur le plan, avec sa pastille.'},
  {titre:'Ouverte ou fermée',texte:'Dans la fiche d\'une vanne, d\'une purge ou d\'une vidange : « 🔓 Ouverte » ou « 🔒 Fermée ». C\'est daté, à ton nom, et l\'appli te demande aussitôt la photo.'},
  {titre:'Les constats photo',texte:'« 📷 Ajouter des photos », puis le contexte : pénétration, pièce posée, épreuve, fuite… Sans réseau, les photos attendent sur le téléphone et partent toutes seules.'},
  {titre:'Les pastilles sur le plan',texte:'À côté de chaque pièce : vert = ouverte, rouge = fermée, bleu = photos, gris = rien encore, orange = à voir (vanne de coupe ouverte pendant un essai).'},
  {sel:'#points [data-moterrain]',titre:'Mode opératoire hydraulique',texte:'Quand le bureau a préparé un essai, il s\'affiche en haut : « Suivre sur le plan » montre chaque étape (vannes, remplissage, purges). Coche « ✓ Fait » au fur et à mesure.',si:a=>!a||!a.feat||a.feat('hydro')},
  {titre:'Suivre une autre pièce',texte:'Encadrement : dans la fiche d\'une pièce, « 📍 Suivre ce point (photos, état) » l\'ajoute à cette liste, filtre « Autres suivis ».',si:enc}
 ],
 /* ── Tracé Concepteur (le traceur, traceur.html — bouton ?) : vue d'ensemble, une étape par option ── */
 /* 24/11 nuit : « 🔍 Ai-je la fourniture ? » — la vérification sur le plan (Fournitures et stock › Vérifier, ou les outils du plan) ; lancé par le « ? » de sa barre (le tableau est une fenêtre : pas de tutoriel par-dessus) */
 'chantier:fzcheck':[
  {titre:"Entoure une zone",texte:"Touche les coins de la partie à vérifier (3 au moins), puis ✓ : le calcul porte sur ce que tu as entouré. Rien n'est enregistré."},
  {sel:'#fzChkMsg',titre:"Le résultat",texte:"Ce qui manque dans les zones entourées, en une ligne ; sur le plan, les zones se colorent."},
  {sel:'#fzChkTab',titre:"📋 Le tableau",texte:"Pièce par pièce : total, posé, reste à poser, livré, disponible, Δ. Les manques d'abord, en rouge."},
  {titre:"🗺 Voir sur le plan",texte:"Dans le tableau : zones en couleur (manque, ok, posé) et repères là où il manque des pièces."},
  {sel:'#fzChkClr',titre:"Recommencer",texte:"Efface tes zones et recommence autant que tu veux."}
 ],
 concepteur:[
  {titre:'Tracé Concepteur',texte:'On dessine ici le réseau (lignes, pièces) sur un plan de fond, puis on l\'envoie dans le chantier. Pour le bureau et l\'encadrement, plutôt sur ordinateur.'},
  {sel:'#mTrace',titre:'✎ Tracer une ligne',texte:'Clique les sommets de l\'axe un à un, puis Entrée (ou « Terminer ») ; ou saisis longueur et angle, puis « Ajouter ». Les soudures se placent toutes seules.'},
  {sel:'#supplier',titre:'Fournisseur, série, DN, barre',texte:'À régler avant ou pendant le tracé : la ligne prend ces valeurs quand tu la valides. « prof. » = profondeur de pose par défaut, modifiable ligne par ligne.'}, /* « Tracer une ligne » reste la 2e étape (e2e_mo_3110 c6) */
  {sel:'#mSelect',titre:'☝ Sélection',texte:'Touche une ligne, une soudure ou une pièce pour sa fiche ; glisse un sommet pour retoucher. « ◐ Un seul côté » ne bouge qu\'une conduite.'},
  {sel:'#mAdd',titre:'Les pièces',texte:'Le bouton « Pièce » : té, vanne, réduction, lyre ou drapeau ; choisis la pièce et son DN, puis touche la ligne à l\'endroit voulu.'},
  {sel:'#bUndo',titre:'Annuler, rétablir',texte:'↶ annule la dernière retouche (Ctrl+Z), ↷ la rétablit (Ctrl+Y), plans de fond compris.'},
  {sel:'label:has(> #bgAdd), #tbFond',titre:'＋ Plan (DXF, PDF, image)',texte:'Dans le menu « Fond » : ajoute un ou plusieurs plans de fond, DXF du bureau d\'études, PDF (une page = un plan), image ou scan. Chaque plan se cale ensuite.'},
  {sel:'#bgTools #bgCal2, #bgTools #bgScale, aside .tabs [data-tab="fond"]',titre:'Caler un plan',texte:'« 📏 Échelle » : deux points de distance connue ; « 1/N » pour un PDF ; « ✥ Déplacer » ; « ⟲ 2 points » le cale d\'un coup sur le tracé. Sur ordinateur : onglet Fond.'},
  {sel:'#bAer, #tbFond',titre:'📍 Vue aérienne',texte:'Menu « Fond » : tape une adresse, la photo IGN se met en fond, derrière les plans. Puis « ⌖ Caler sur la vue aérienne » : 1 point pour placer, 2 pour tourner aussi.'},
  {sel:'#bgTools #bgAuto, #tbFond',titre:'🪄 Dessin auto',texte:'Menu « Fond », sur un plan DXF : le réseau se trace tout seul. « ▶ Comparer une par une » met chaque ligne face au plan : tu gardes, tu enlèves, ou tu corriges sur le dessin.'},
  {sel:'#tb3d, #z3d',titre:'🧊 Vue 3D',texte:'Pose une lyre ou un passage, descends un tronçon. Clique un sommet, puis « en plan » ou « en hauteur » ; clique un té à saut, puis par-dessus ou par-dessous.'},
  {sel:'#t1Zones',titre:'▦ Zones de chiffrage',texte:'« ▭ Sélection » : entoure des lignes d\'un rectangle, puis « Mettre dans la zone… ». « ▦ Zones » liste chaque zone avec son nom, ses lignes et ses ml.'},
  {sel:'#tbVers',titre:'🕑 Versions',texte:'Dans une étude (Commerce), « 🕑 Versions » montre ce qui a été ajouté, modifié ou supprimé à chaque version ; touche une version pour voir ses changements.'},
  {sel:'#bSave',titre:'💾 Enregistrer dans Tracé',texte:'Donne le nom du chantier, ou mets à jour l\'existant (soudures déjà faites gardées). Le réseau part dans le chantier, soudures numérotées, et au serveur si tu es connecté.'}
 ]
};
