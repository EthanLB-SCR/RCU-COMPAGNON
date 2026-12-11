/* Tracé Affaire — copie de la maquette validée (10/11), écritures via l'adaptateur (D.ecrire) : fiche d'une affaire (compte du chantier, débours, factures, paramètres). */
(function () {
  var AF = window.AF, C = window.AFC, D = window.AFD;

  function perFiche() {
    var p = AF.etat.fichePer;
    return p === 'cumul' ? C.periode(null, C.mois(D.aujourdhui), true) : C.periode(p, p);
  }
  function statutPastille(a) { /* 10/12 : les 4 états du reporting */
    var s = C.etat4(a);
    if (s === 'finalise') { return AF.pastille('horsligne', 'Finalisé · terminé le ' + C.date(a.termineLe)); }
    if (s === 'finalisation') { return AF.pastille('a-valider', 'En finalisation · travaux finis le ' + C.date(a.travauxFinis)); }
    if (s === 'a_demarrer') { return AF.pastille('info', 'À démarrer'); }
    return AF.pastille('en-cours', 'En cours');
  }
  function nat(titre, montant, total, corps, ouvert, sous) {
    var part = total > 0 ? Math.max(0, Math.min(100, montant / total * 100)) : 0;
    return '<details class="af-nat"' + (ouvert ? ' open' : '') + '><summary><span class="af-chev">' + AF.ico('chevron', 18) + '</span><span>' + titre + (sous ? ' <span class="af-sec">· ' + sous + '</span>' : '') + '</span>' +
      '<span class="af-montant">' + C.eur(montant) + '</span><span class="af-part" title="Part du débours"><span style="width:' + part + '%"></span></span></summary>' + corps + '</details>';
  }
  function tableDep(lignes) {
    return '<table class="af-table"><thead><tr><th>Date</th><th>Libellé</th><th>Tiers</th><th>Source</th><th class="n">Montant HT</th></tr></thead><tbody>' +
      lignes.map(function (d) {
        var src = { bc: 'Bon de commande ' + d.ref, note: 'Note de frais · ' + d.ref.replace('NDF ', ''), saisie: 'Saisie · ' + AF.nomPers(d.par), facture: 'Facture ' + d.ref + ' (compta, sans bon)' }[d.src] || d.src;
        return '<tr><td>' + C.date(d.date) + '</td><td>' + AF.esc(d.lib) + '</td><td>' + AF.esc(d.tiers) + '</td><td class="af-sec">' + AF.esc(src) + '</td><td class="n">' + C.eur(d.ht) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  AF.pages.fiche = function (r) {
    var a = C.aff(r.code);
    if (!a || !AF.visible(a)) { return '<div class="af-carte af-vide">Affaire introuvable ou hors de tes droits.</div>'; }
    var e = AF.etat, per = perFiche(), c = C.compte(a.code, per), d = c.debours, m = C.marche(a), cTot = C.cumul(a.code, null);
    var h = '<div class="af-page"><div class="af-fil"><button type="button" data-act="aller" data-h="reporting">Reporting</button> › ' + a.code + '</div>';
    h += '<div class="af-titre"><h1>' + AF.esc(a.nom) + '</h1>' + statutPastille(a) + '<span class="af-sous"><span class="af-code">' + a.code + '</span> · ' + AF.esc(a.client) + ' · ' + AF.esc(AF.nomPers(a.ca)) + ' · ' + ((C.pers(a.cond) || {}).genre === 'femme' ? 'conductrice ' : 'conducteur ') + AF.esc(AF.nomPers(a.cond)) + '</span><div class="af-actions">';
    var ouverte = a.statut !== 'termine';
    if (ouverte && D.app && D.app.bdcPeut && D.app.bdcPeut()) { h += AF.btn('Bon de commande', 'bdcNouveau', { i: 'plus', d: { code: a.code } }); } /* 10/12 : les BDC du chantier, depuis ses comptes */
    if (ouverte && AF.peut('depense')) { h += AF.btn('Ajouter une dépense', 'depense', { i: 'plus', d: { code: a.code } }); }
    if (ouverte && C.facturable(a) && AF.peut('facture')) { h += AF.btn('Saisir une facture', 'facture', { v: 'principal', i: 'plus', d: { code: a.code } }); }
    if (ouverte && C.facturable(a) && !a.travauxFinis && AF.peut('travauxFinis')) { h += AF.btn('Travaux finis', 'travauxFinis', { d: { code: a.code } }); }
    if (!ouverte && AF.peut('termine')) { h += AF.btn('Rouvrir l\'affaire', 'rouvrir', { d: { code: a.code } }); }
    h += '</div></div>';
    if (C.proposerTermine(a)) {
      h += '<div class="tr-alerte tr-alerte--ok">' + AF.ico('ok', 24) + '<div class="tr-alerte__corps"><span class="tr-alerte__titre">Facturé à 100 % du marché, RG comprise</span><span class="tr-alerte__texte">L\'affaire peut passer en Terminé : le chantier sort de Tracé Chantier, tout reste ici en lecture seule.</span>' +
        (AF.peut('termine') ? '<div class="tr-alerte__actions">' + AF.btn('Passer en Terminé', 'terminer', { v: 'principal', s: true, d: { code: a.code } }) + '</div>' : '') + '</div></div>';
    } else if (a.travauxFinis && a.statut !== 'termine') {
      var rg = C.rgAFacturer().find(function (x) { return x.a.code === a.code; });
      h += '<div class="tr-alerte tr-alerte--info">' + AF.ico('info', 24) + '<div class="tr-alerte__corps"><span class="tr-alerte__titre">Travaux finis le ' + C.date(a.travauxFinis) + '</span><span class="tr-alerte__texte">' +
        (rg ? 'RG de ' + C.eur(rg.reste) + ' à facturer à partir du ' + C.date(rg.echeance) + '. ' : '') + 'Chantier replié en bas des listes de Tracé Chantier, sorti du planning, encore pointable pour les réserves.</span></div></div>';
    }
    if (!C.facturable(a)) {
      var txt = { sav: 'Affaire SAV / garantie : coût sans produit, compté dans la somme des chantiers de l\'agence.', depot: 'Dépôt / atelier : les heures pointées ici sont hors chantier. Elles ne sont pas valorisées et ne provisionnent rien.', sinistre: 'Sinistre : traité comme un chantier sans produit. Son débours est le réel de la banque sinistre de l\'agence ; il n\'entre pas dans la somme des chantiers.' }[a.type];
      h += '<div class="tr-alerte tr-alerte--info">' + AF.ico('info', 24) + '<div class="tr-alerte__corps"><span class="tr-alerte__texte">' + txt + '</span></div></div>';
    }
    var afact = C.aFacturer(a); /* 10/12 : facturé réel, produit, à facturer (estimé) en tête */
    h += '<div class="af-kpis">' + (C.facturable(a) ? '<div class="af-kpi"><span>Marché + avenants</span><b>' + C.eur(m) + '</b><small>avancement Tracé ' + C.pct(C.avancement(a)) + (a.avancement ? ' · ' + C.nb(a.avancement.fait) + ' / ' + C.nb(a.avancement.total) + ' soudures' : '') + '</small></div>' +
      '<div class="af-kpi"><span>Facturé réel</span><b>' + C.eur(cTot.fact) + '</b><small>' + C.pct(m ? cTot.fact / m : null) + ' du marché · ' + cTot.n + ' facture' + (cTot.n > 1 ? 's' : '') + '</small></div>' +
      '<div class="af-kpi"><span>Produit ' + (per.ouverture ? 'cumulé' : 'du mois') + '</span><b>' + C.eur(c.cumul.prod) + '</b><small>' + (per.ouverture ? C.pct(m ? c.cumul.prod / m : null) + ' du marché' : C.moisNom(per.a)) + '</small></div>' +
      '<div class="af-kpi' + (afact != null && afact > 1000 ? ' af-kpi--attention' : '') + '"><span>À facturer (estimé)</span><b>' + (afact == null ? '—' : C.eur(Math.max(0, afact))) + '</b><small>' + (afact == null ? 'sans avancement Tracé' : 'avancement × marché − produit') + '</small></div>' : '') +
      '<div class="af-kpi"><span>Débours</span><b>' + C.eur(d.total) + '</b><small>' + C.nb(d.heures) + ' h</small></div>' +
      (C.facturable(a) ? '<div class="af-kpi ' + (c.resultat >= 0 ? 'af-kpi--ok' : 'af-kpi--bloque') + '"><span>Marge</span><b>' + C.eur(c.resultat) + '</b><small>' + C.pct(c.marge) + ' du produit</small></div>' : '') + '</div>';
    var nf = C.factures(a.code, null).length, nb = C.bdcDe(a.code).length;
    var ONG = [['synthese', 'Synthèse'], ['mois', 'Par mois'], ['debours', 'Débours'], ['bdc', 'Bons de commande (' + nb + ')'], ['factures', 'Factures (' + nf + ')'], ['parametres', 'Paramètres']].filter(function (o) { return C.facturable(a) || ['synthese', 'mois', 'debours', 'bdc'].indexOf(o[0]) >= 0; });
    if (!ONG.some(function (o) { return o[0] === e.ficheOnglet; })) { e.ficheOnglet = 'synthese'; }
    h += '<div class="af-filtres"><div class="af-onglets" role="tablist">' + ONG.map(function (o) {
      return '<button type="button" role="tab" data-act="onglet" data-k="ficheOnglet" data-v="' + o[0] + '" aria-selected="' + (e.ficheOnglet === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    if (e.ficheOnglet === 'debours') {
      h += '<label>Période <select data-chg="fichePer"><option value="cumul"' + (e.fichePer === 'cumul' ? ' selected' : '') + '>Depuis le début (à date)</option>' +
        D.mois.map(function (mm) { return '<option value="' + mm + '"' + (e.fichePer === mm ? ' selected' : '') + '>' + C.moisNom(mm) + '</option>'; }).join('') + '</select></label>';
    }
    h += '</div>';
    if (e.ficheOnglet === 'factures' && C.facturable(a)) { h += ongletFactures(a); }
    else if (e.ficheOnglet === 'parametres' && C.facturable(a)) { h += ongletParametres(a); }
    else if (e.ficheOnglet === 'synthese') { h += ongletSynthese(a); }
    else if (e.ficheOnglet === 'mois') { h += ongletMois(a); }
    else if (e.ficheOnglet === 'bdc') { h += ongletBdc(a); }
    else { h += ongletDebours(a, d); }
    return h + '</div>';
  };

  /* 10/12 (Ethan : « quand on rentre dans un chantier : les comptes du chantier, le facturé réel, le facturé produit, les heures et dépenses pointées, des comptes
     par mois, les BDC ») — Synthèse : le compte en une page (produit − débours = marge), facturé réel contre produit, les heures, les bons de commande. */
  function ligneCompte(lib, montant, opts) {
    opts = opts || {};
    return '<tr' + (opts.total ? ' class="af-cpt-total"' : '') + '><td>' + (opts.signe || '') + ' ' + lib + (opts.sous ? ' <span class="af-sec">· ' + opts.sous + '</span>' : '') + '</td><td class="n ' + (opts.total ? AF.montantCl(montant) : '') + '">' + (opts.total ? '<b>' + C.eur(montant) + '</b>' : C.eur(montant)) + '</td></tr>';
  }
  function ongletSynthese(a) {
    var per = C.periode(null, C.mois(D.aujourdhui), true), c = C.compte(a.code, per), d = c.debours, m = C.marche(a), cT = C.cumul(a.code, null), fac = C.facturable(a);
    var h = '<div class="af-2col af-synthese"><div>';
    /* le compte */
    var achatsNat = D.natures.filter(function (n) { return !n.fg && d.parNature[n.id]; }).map(function (n) { return [n.nom, d.parNature[n.id].total, d.parNature[n.id].lignes.length]; });
    h += '<div class="af-carte"><h2>Le compte du chantier <span class="af-sec">· à date</span></h2><table class="af-table af-cpt"><tbody>' +
      (fac ? ligneCompte('Produit (équivalent produit des factures)', c.cumul.prod, { sous: C.pct(m ? c.cumul.prod / m : null) + ' du marché' }) : '') +
      ligneCompte('Main-d\'œuvre', d.mo.montant, { signe: '−', sous: C.nb(d.mo.h) + ' h au coût complet du poste' }) +
      (d.equip.montant ? ligneCompte('Équipements partagés', d.equip.montant, { signe: '−', sous: d.equip.jours + ' j au planning' }) : '') +
      (achatsNat.length ? achatsNat.map(function (x) { return ligneCompte(AF.esc(x[0]), x[1], { signe: '−', sous: x[2] + ' ligne' + (x[2] > 1 ? 's' : '') }); }).join('') : ligneCompte('Achats et dépenses', 0, { signe: '−', sous: 'aucune pour l\'instant : bons de commande, factures sans bon, notes de frais du chantier' })) + /* 10/12 (lot F, Ethan : « je ne vois pas les dépenses dans la synthèse ») */
      (d.ouverture ? ligneCompte('Repris avant l\'appli', d.ouverture.debours, { signe: '−', sous: C.nb(d.ouverture.heures) + ' h' }) : '') +
      ligneCompte(fac ? 'Marge' : 'Débours', fac ? c.resultat : d.total, { signe: '=', total: true, sous: fac ? C.pct(c.marge) + ' du produit' : 'coût sans produit' }) +
      '</tbody></table>' + (d.dep.fg.length ? '<p class="af-note">Hors compte : ' + C.eur(d.dep.fg.reduce(function (s, x) { return s + x.ht; }, 0)) + ' renvoyés aux frais généraux de l\'agence (carburant, consommables, notes de frais hors chantier…).</p>' : '') + '</div>';
    /* facturé réel / produit */
    if (fac) {
      var af = C.aFacturer(a), rgR = cT.rg - cT.rgLib;
      h += '<div class="af-carte"><h2>Facturé réel et produit</h2><table class="af-table af-cpt"><tbody>' +
        ligneCompte('Facturé réel', cT.fact, { sous: cT.n + ' facture' + (cT.n > 1 ? 's' : '') + (cT.derniere ? ' · dernière le ' + C.date(cT.derniere.date) : '') }) +
        ligneCompte('Produit', cT.prod, { sous: 'ce que les factures représentent en travaux faits' }) +
        (cT.acompte ? ligneCompte('dont acomptes facturés', cT.acompte, { sous: 'avance, sans production' }) : '') +
        (rgR > 0.5 ? ligneCompte('RG retenue, à libérer', rgR, { sous: a.travauxFinis ? 'à facturer un an après la réception' : 'libérée après la réception' }) : '') +
        ligneCompte('Reste à facturer sur le marché', Math.max(0, m - cT.fact), { sous: 'marché + avenants − facturé' }) +
        (af != null ? ligneCompte('À facturer (estimé)', Math.max(0, af), { total: true, sous: 'avancement Tracé ' + C.pct(C.avancement(a)) + ' × marché − produit déjà facturé' }) : '') +
        '</tbody></table></div>';
    }
    h += '</div><div>';
    /* heures */
    var tot = d.mo.h + d.mo.nonValo.reduce(function (s, x) { return s + x.h; }, 0), postes = {};
    d.mo.lignes.forEach(function (l) { var k = C.posteNom(l.poste) + (l.appr ? ' · en apprentissage' : ''); postes[k] = (postes[k] || 0) + l.h; });
    d.mo.nonValo.forEach(function (x) { var k = C.posteNom(x.poste) + ' · non valorisé'; postes[k] = (postes[k] || 0) + x.h; });
    var maxP = Math.max.apply(null, Object.keys(postes).map(function (k) { return postes[k]; }).concat([1]));
    h += '<div class="af-carte"><h2>Heures pointées <span class="af-sec">· ' + C.nb(d.mo.h) + ' h</span></h2>' + (d.mo.nv ? '<p class="af-note" style="margin-top:0">dont <b>' + C.nb(d.mo.nv) + ' h pas encore validées</b> (comptées quand même).</p>' : '') +
      (Object.keys(postes).length ? '<div class="af-barres">' + Object.keys(postes).sort(function (x, y) { return postes[y] - postes[x]; }).map(function (k) {
        return '<div class="af-barre"><span>' + AF.esc(k) + '</span><span class="af-barre__j"><i style="width:' + Math.round(postes[k] / maxP * 100) + '%"></i></span><b>' + C.nb(postes[k]) + ' h</b></div>';
      }).join('') + '</div>' : '<div class="af-vide">Aucune heure pointée.</div>') + (tot > d.mo.h ? '' : '') + '</div>';
    /* 10/12 (lot F) : les dépenses du chantier, ligne par ligne (les dernières), par source */
    var dl = d.dep.chantier.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }), parSrc = {};
    dl.forEach(function (x) { var k = x.src || 'autre'; parSrc[k] = (parSrc[k] || 0) + x.ht; });
    var SRC = { bc: 'Bons de commande (au montant facturé dès que la facture est rapprochée)', facture: 'Factures sans bon (compta)', note: 'Notes de frais classées « chantier »', saisie: 'Dépenses saisies' };
    h += '<div class="af-carte"><h2>Dépenses du chantier <span class="af-sec">· ' + dl.length + ' ligne' + (dl.length > 1 ? 's' : '') + '</span></h2>' + (dl.length ? '<table class="af-table af-cpt"><tbody>' +
      Object.keys(parSrc).map(function (k) { return ligneCompte(AF.esc(SRC[k] || k), parSrc[k]); }).join('') + '</tbody></table>' + tableDep(dl.slice(0, 6)) +
      (dl.length > 6 ? '<button type="button" class="af-lien" data-act="onglet" data-k="ficheOnglet" data-v="debours">Toutes les dépenses (' + dl.length + ')</button>' : '') :
      '<div class="af-vide">Aucune dépense pour l\'instant. Elles arrivent toutes seules : bons de commande envoyés, factures des fournisseurs rapprochées par la compta, notes de frais classées « chantier ».</div>') +
      (d.dep.fg.length ? '<p class="af-note">' + d.dep.fg.length + ' dépense' + (d.dep.fg.length > 1 ? 's' : '') + ' de ce chantier renvoyée' + (d.dep.fg.length > 1 ? 's' : '') + ' aux frais généraux (carburant, gaz, consommables, déchets).</p>' : '') + '</div>';
    /* bons de commande */
    var bc = C.bdcDe(a.code).filter(function (b) { return b.etat !== 'annulee'; }), eng = bc.filter(function (b) { return ['envoyee', 'partielle', 'recue', 'facturee'].indexOf(b.etat) >= 0; }), av = bc.filter(function (b) { return b.etat === 'a_valider'; });
    h += '<div class="af-carte"><h2>Bons de commande <span class="af-sec">· ' + bc.length + '</span></h2>' + (bc.length ? '<table class="af-table af-cpt"><tbody>' +
      ligneCompte('Engagés (envoyés, reçus, facturés)', eng.reduce(function (s, b) { return s + b.ht; }, 0), { sous: eng.length + ' bon' + (eng.length > 1 ? 's' : '') }) +
      (av.length ? ligneCompte('À valider', av.reduce(function (s, b) { return s + b.ht; }, 0), { sous: av.length + ' bon' + (av.length > 1 ? 's' : '') + ' en attente du N+1' }) : '') +
      '</tbody></table><button type="button" class="af-lien" data-act="onglet" data-k="ficheOnglet" data-v="bdc">Voir les bons de commande</button>' : '<div class="af-vide">Aucun bon de commande sur ce chantier.</div>') + '</div>';
    h += '</div></div>';
    return h;
  }
  /* Par mois : une ligne par mois où il s'est passé quelque chose (heures, dépenses, factures, équipements). */
  function ongletMois(a) {
    var L = C.parMois(a.code), ouv = D.soldesOuverture[a.code], fac = C.facturable(a), t = { h: 0, mo: 0, ach: 0, deb: 0, fact: 0, prod: 0, res: 0 };
    var cum = ouv ? -ouv.debours : 0; /* le débours repris avant l'appli ouvre le cumul : le total retombe sur la marge de la fiche */
    if (ouv) { t.h += ouv.heures; t.deb += ouv.debours; t.res -= ouv.debours; }
    L.forEach(function (x) { t.h += x.h; t.mo += x.mo; t.ach += x.equip + x.achats; t.deb += x.deb; t.fact += x.fact; t.prod += x.prod; t.res += x.res; });
    var h = '<div class="af-tabwrap"><table class="af-table af-mois"><thead><tr><th>Mois</th><th class="n">Heures</th><th class="n">Main-d\'œuvre</th><th class="n">Achats, équipements</th><th class="n">Débours</th>' +
      (fac ? '<th class="n">Facturé réel</th><th class="n">Produit</th><th class="n">Résultat</th><th class="n">Cumul</th>' : '') + '</tr></thead><tbody>';
    if (ouv) { h += '<tr class="af-sec"><td>Avant l\'appli <span class="af-sec">(repris le ' + C.date(ouv.date) + ')</span></td><td class="n">' + C.nb(ouv.heures) + ' h</td><td colspan="2"></td><td class="n">' + C.eur(ouv.debours) + '</td>' + (fac ? '<td></td><td></td><td class="n af-neg">' + C.eur(-ouv.debours) + '</td><td class="n af-neg">' + C.eur(cum) + '</td>' : '') + '</tr>'; }
    h += L.length ? L.map(function (x) {
      cum += x.res;
      return '<tr><td><b>' + C.moisNom(x.m) + '</b></td><td class="n">' + C.nb(x.h) + ' h' + (x.nv ? '<br><span class="af-sec">' + C.nb(x.nv) + ' h non val.</span>' : '') + '</td><td class="n">' + C.eur(x.mo) + '</td><td class="n">' + (x.equip + x.achats ? C.eur(x.equip + x.achats) : '—') + '</td><td class="n"><b>' + C.eur(x.deb) + '</b></td>' +
        (fac ? '<td class="n">' + (x.nFact ? C.eur(x.fact) : '—') + '</td><td class="n">' + (x.nFact ? C.eur(x.prod) : '—') + '</td><td class="n ' + AF.montantCl(x.res) + '">' + C.eur(x.res) + '</td><td class="n ' + AF.montantCl(cum) + '"><b>' + C.eur(cum) + '</b></td>' : '') + '</tr>';
    }).join('') : '<tr><td colspan="' + (fac ? 9 : 5) + '" class="af-vide">Rien encore sur ce chantier.</td></tr>';
    h += '</tbody>' + (L.length + (ouv ? 1 : 0) > 1 ? '<tfoot><tr><td>Total</td><td class="n">' + C.nb(t.h) + ' h</td><td class="n">' + C.eur(t.mo) + '</td><td class="n">' + C.eur(t.ach) + '</td><td class="n">' + C.eur(t.deb) + '</td>' +
      (fac ? '<td class="n">' + C.eur(t.fact) + '</td><td class="n">' + C.eur(t.prod) + '</td><td class="n ' + AF.montantCl(t.res) + '">' + C.eur(t.res) + '</td><td></td>' : '') + '</tr></tfoot>' : '') + '</table></div>';
    h += '<p class="af-note">Le produit compte le mois de la facture qui le porte (une situation de fin de mois produit le mois de sa date). Un mois sans facture a un résultat négatif : c\'est le cumul qui se lit.' + (ouv ? ' Le débours repris avant l\'appli ouvre le cumul.' : '') + '</p>';
    return h;
  }
  /* Bons de commande du chantier (registre des bons : Affaire → Bons de commande) */
  var BDC_ET = { brouillon: ['info', 'Brouillon'], a_valider: ['a-valider', 'À valider'], validee: ['ok', 'Validé'], refusee: ['bloque', 'Refusé'], envoyee: ['en-cours', 'Envoyé'], partielle: ['a-valider', 'Reçu en partie'], recue: ['ok', 'Reçu'], facturee: ['ok', 'Facturé'], annulee: ['horsligne', 'Annulé'] };
  function ongletBdc(a) {
    var L = C.bdcDe(a.code), peut = D.app && D.app.bdcPeut && D.app.bdcPeut();
    var h = (peut && a.statut !== 'termine' ? '<div class="af-filtres">' + AF.btn('Nouveau bon de commande', 'bdcNouveau', { v: 'principal', s: true, i: 'plus', d: { code: a.code } }) + '</div>' : '');
    var tot = L.filter(function (b) { return ['envoyee', 'partielle', 'recue', 'facturee'].indexOf(b.etat) >= 0; }).reduce(function (s, b) { return s + b.ht; }, 0);
    h += '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>N°</th><th>Date</th><th>Fournisseur · objet</th><th class="n">Montant HT</th><th>État</th><th>Par</th></tr></thead><tbody>' +
      (L.length ? L.map(function (b) {
        var et = BDC_ET[b.etat] || ['info', b.etat];
        return '<tr class="af-clic" data-act="bdc" data-num="' + AF.esc(b.num) + '"><td><span class="af-code">' + AF.esc(b.num) + '</span></td><td>' + C.date(b.date) + '</td><td><b>' + AF.esc(b.fournisseur || '—') + '</b><br><span class="af-sec">' + AF.esc(b.objet || '') + '</span></td><td class="n">' + C.eur(b.ht) + (b.factHt != null ? '<br><span class="af-sec">facturé ' + C.eur(b.factHt) + (Math.abs(b.factHt - b.ht) > 0.5 ? ' (' + (b.factHt > b.ht ? '+' : '') + C.eur(b.factHt - b.ht) + ')' : '') + '</span>' : '') + '</td>' +
          '<td>' + AF.pastille(et[0], et[1]) + (b.etat === 'a_valider' && b.valNom ? '<br><span class="af-sec">par ' + AF.esc(b.valNom) + '</span>' : '') + (b.etat === 'refusee' && b.motif ? '<br><span class="af-sec">' + AF.esc(b.motif) + '</span>' : '') + '</td><td class="af-sec">' + AF.esc(b.par || '') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="af-vide">Aucun bon de commande sur ce chantier.</td></tr>') + '</tbody>' +
      (L.length ? '<tfoot><tr><td colspan="3">Engagé (envoyés, reçus, facturés)</td><td class="n">' + C.eur(tot) + '</td><td colspan="2"></td></tr></tfoot>' : '') + '</table></div>' +
      '<p class="af-note">Un bon envoyé, reçu ou facturé entre au débours du chantier, au montant facturé dès que la compta a rapproché la facture du fournisseur. Au-delà du plafond de ton poste, le bon part en validation chez ton N+1.' + (AF.peut('reglages') ? ' <button type="button" class="af-lien" data-act="aller" data-h="reglages">Régler les plafonds par poste</button>' : ' Les plafonds par poste se règlent dans Affaire → Réglages (direction).') + '</p>'; /* 10/12 (lot F, L11) */
    return h;
  }
  AF.actions.bdc = function (el) { if (D.app && D.app.bdcOuvrir) { D.app.bdcOuvrir(el.dataset.num); } };
  AF.actions.bdcNouveau = function (el) { if (D.app && D.app.bdcNouveau) { D.app.bdcNouveau(el.dataset.code); } };

  function ongletDebours(a, d) {
    var h = '', tot = d.total;
    d.dep.alertes.forEach(function (x) {
      h += '<div class="tr-alerte tr-alerte--attention">' + AF.ico('attention', 24) + '<div class="tr-alerte__corps"><span class="tr-alerte__titre">À vérifier · ' + AF.esc(x.d.ref) + ' du ' + C.date(x.d.date) + ' (' + C.eur(x.d.ht) + ')</span><span class="tr-alerte__texte">' + AF.esc(x.texte) + '</span></div></div>';
    });
    if (d.ouverture) {
      h += nat('Repris avant l\'appli', d.ouverture.debours, tot, '<p class="af-note" style="padding:0 14px 12px">Solde du ' + C.date(d.ouverture.date) + ' (débours et ' + C.nb(d.ouverture.heures) + ' h), saisi à la reprise. Le détail est dans l\'ancien suivi.</p>', false, C.nb(d.ouverture.heures) + ' h');
    }
    var mo = d.mo;
    var moCorps = '<table class="af-table"><thead><tr><th>Poste</th><th>Qui</th><th class="n">Heures</th><th class="n">Dont non validées</th><th class="n">Coût complet</th><th class="n">Montant</th></tr></thead><tbody>' +
      mo.lignes.map(function (l) {
        return '<tr><td><b>' + C.posteNom(l.poste) + '</b>' + (l.appr ? ' · <span class="tr-pastille af-pt tr-pastille--info">en apprentissage</span>' : '') + '</td><td class="af-sec">' +
          Object.keys(l.gens).map(function (p) { return AF.esc(AF.nomPers(p)) + (C.pers(p).interim ? ' (intérim)' : '') + ' ' + l.gens[p] + ' h'; }).join(', ') + '</td><td class="n">' + C.nb(l.h) + '</td><td class="n">' + (l.nv ? l.nv + ' h' : '—') + '</td><td class="n">' + C.eur(l.taux) + '/h</td><td class="n">' + C.eur(l.montant) + '</td></tr>';
      }).join('') +
      mo.nonValo.map(function (x) { return '<tr><td class="af-sec">' + C.posteNom(x.poste) + '</td><td class="af-sec">' + AF.esc(AF.nomPers(x.p)) + ' ' + x.h + ' h</td><td class="n af-sec">' + x.h + '</td><td></td><td class="n af-sec">0 €</td><td class="af-sec">' + AF.esc(x.raison) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="6" class="af-sec" style="font-weight:600">Dont provisions : part poste ' + C.eur(mo.prov.part) + ' · FG chantier ' + C.eur(mo.prov.fgch) + ' · FG structure ' + C.eur(mo.prov.fgst) + ' · sinistre ' + C.eur(mo.prov.sin) + '</td></tr></tfoot></table>';
    h += nat('Main-d\'œuvre', mo.montant, tot, moCorps, true, C.nb(mo.h) + ' h' + (mo.nv ? ', dont ' + mo.nv + ' h non validées' : ''));
    if (d.equip.lignes.length) {
      h += nat('Équipements partagés', d.equip.montant, tot, '<table class="af-table"><thead><tr><th>Équipement</th><th class="n">Jours au planning</th><th class="n">Taux interne</th><th class="n">Montant</th></tr></thead><tbody>' +
        d.equip.lignes.map(function (l) { return '<tr><td><b>' + l.eq.id + '</b> · ' + AF.esc(l.eq.nom) + '</td><td class="n">' + l.jours + '</td><td class="n">' + C.eur(l.taux) + '/j</td><td class="n">' + C.eur(l.montant) + '</td></tr>'; }).join('') +
        '</tbody></table><p class="af-note" style="padding:0 14px 10px">Jours de présence au planning des équipements partagés (module Pilotage, lié au Magasin), jusqu\'à aujourd\'hui. <button type="button" class="af-lien" data-act="aller" data-h="equipements">Voir le planning dans Pilotage</button></p>', false, d.equip.jours + ' j');
    }
    D.natures.filter(function (n) { return !n.fg; }).forEach(function (n) {
      var x = d.parNature[n.id]; if (!x) { return; }
      h += nat(n.nom, x.total, tot, tableDep(x.lignes), false, x.lignes.length + ' ligne(s)');
    });
    if (d.dep.fg.length) {
      h += '<details class="af-nat"><summary><span class="af-chev">' + AF.ico('chevron', 18) + '</span><span>Renvoyé aux FG de l\'agence <span class="af-sec">· pas dans ce débours</span></span><span class="af-montant af-sec">' +
        C.eur(d.dep.fg.reduce(function (s, x) { return s + x.ht; }, 0)) + '</span></summary><table class="af-table"><thead><tr><th>Date</th><th>Libellé</th><th>Nature</th><th>Pourquoi</th><th class="n">Montant HT</th></tr></thead><tbody>' +
        d.dep.fg.map(function (x) { var n = C.nature(x.nature); return '<tr><td>' + C.date(x.date) + '</td><td>' + AF.esc(x.lib) + '</td><td>' + AF.esc(n.nom) + '</td><td class="af-sec">' + (n.fg ? 'Nature toujours en FG chantier (couverte par le taux horaire)' : 'Imputée aux FG de l\'agence à la saisie') + '</td><td class="n">' + C.eur(x.ht) + '</td></tr>'; }).join('') +
        '</tbody></table></details>';
    }
    if (!tot) { h += '<div class="af-carte af-vide">Aucun débours sur cette période.</div>'; }
    return h;
  }

  function ongletFactures(a) {
    var fs = C.factures(a.code, null), c = C.cumul(a.code, null);
    var h = '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>Date</th><th>N°</th>' + (a.lots.length > 1 ? '<th>Lot</th>' : '') + '<th>Type</th><th class="n">Facturé HT</th><th class="n">RG retenue</th><th class="n">Produit HT</th></tr></thead><tbody>' +
      (fs.length ? fs.map(function (f) {
        return '<tr><td>' + C.date(f.date) + '</td><td>' + f.num + '</td>' + (a.lots.length > 1 ? '<td>' + AF.esc(a.lots.find(function (l) { return l.id === f.lot; }).nom) + '</td>' : '') + '<td>' + C.typeNom(f.type) + '</td><td class="n">' + C.eur(f.fact) + '</td><td class="n">' + (f.rg ? C.eur(f.rg) : '—') + '</td><td class="n"><b>' + C.eur(f.prod) + '</b></td></tr>';
      }).join('') : '<tr><td colspan="7" class="af-vide">Aucune facture.</td></tr>') +
      '</tbody><tfoot><tr><td colspan="' + (a.lots.length > 1 ? 4 : 3) + '">Cumul</td><td class="n">' + C.eur(c.fact) + '</td><td class="n">' + C.eur(c.rg - c.rgLib) + ' restant</td><td class="n">' + C.eur(c.prod) + '</td></tr></tfoot></table></div>';
    h += '<p class="af-note">Facturé et produit sont saisis par l\'équipe depuis la situation Excel. Acompte de ' + (a.pctAcompte || 0) + ' %, RG de ' + C.pctRG(a) + ' %' + (a.caution ? ' (caution bancaire à la place de la RG)' : '') + '.</p>';
    return h;
  }

  function ongletParametres(a) {
    var ro = !AF.peut('parametres') || a.statut === 'termine', dis = ro ? ' disabled' : '';
    var h = '<div class="af-carte"><div class="af-grille">' +
      a.lots.map(function (l, i) { return '<div class="af-champ"><label for="p-lot' + i + '">' + AF.esc(l.nom) + ' · marché HT</label><input id="p-lot' + i + '" inputmode="decimal" value="' + l.marche + '"' + dis + '></div>'; }).join('') +
      '<div class="af-champ"><label for="p-av">Avenants HT</label><input id="p-av" inputmode="decimal" value="' + (a.avenants || 0) + '"' + dis + '></div>' +
      '<div class="af-champ"><label for="p-ac">Acompte (%)</label><input id="p-ac" inputmode="decimal" value="' + (a.pctAcompte || 0) + '"' + dis + '></div>' +
      '<div class="af-champ"><label for="p-rg">Retenue de garantie (%)</label><input id="p-rg" inputmode="decimal" value="' + (a.pctRG || 0) + '"' + dis + '></div>' +
      '<div class="af-champ"><label for="p-cau">Caution bancaire à la place de la RG</label><select id="p-cau"' + dis + '><option value="0">Non</option><option value="1"' + (a.caution ? ' selected' : '') + '>Oui</option></select></div>' +
      '<div class="af-champ"><label for="p-env">Envoi de la facture</label><select id="p-env"' + dis + '><option value=""' + (a.envoi.mode ? '' : ' selected') + '>— à choisir —</option>' + ['Chorus', 'Plateforme client', 'Mail'].map(function (x) { return '<option' + (a.envoi.mode === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
      '<div class="af-champ"><label for="p-ced">Facture cédée (factor / BPI)</label><select id="p-ced"' + dis + '><option value="0">Non</option><option value="1"' + (a.envoi.cedee ? ' selected' : '') + '>Oui</option></select></div>' +
      '<div class="af-champ plein"><label for="p-dest">Destinataires</label><input id="p-dest" value="' + AF.esc(a.envoi.dest) + '"' + dis + '><small>Repris tout seul dans le tableau d\'aide à la facturation : plus besoin de les retaper chaque mois.</small></div>' +
      '<div class="af-champ"><label for="p-rec">Date de réception (travaux finis)</label><input id="p-rec" type="date" value="' + (a.travauxFinis || '') + '"' + dis + '></div>' +
      '</div>' + (ro ? '' : '<div class="af-pied" style="margin-top:14px">' + AF.btn('Enregistrer les paramètres', 'paramOk', { v: 'principal', d: { code: a.code } }) + '</div>') + '</div>';
    return h;
  }
  AF.actions.paramOk = function (el) {
    var a = C.aff(el.dataset.code);
    a.lots.forEach(function (l, i) { var v = AF.num('p-lot' + i); if (!isNaN(v)) { l.marche = v; } });
    a.avenants = AF.num('p-av') || 0; a.pctAcompte = AF.num('p-ac') || 0; a.pctRG = AF.num('p-rg') || 0; a.caution = AF.val('p-cau') === '1';
    a.envoi = { mode: AF.val('p-env'), dest: AF.val('p-dest'), cedee: AF.val('p-ced') === '1' }; a.travauxFinis = AF.val('p-rec') || null;
    D.ecrire.affaire(a.code, { lots: a.lots, avenants: a.avenants, pctAcompte: a.pctAcompte, pctRG: a.pctRG, caution: a.caution, envoi: a.envoi, travauxFinis: a.travauxFinis }); /* appli : enregistré en base */
    AF.render(); AF.message('Paramètres de ' + a.code + ' enregistrés.');
  };

  /* ---------- Saisir une facture (aussi depuis le tableau d'aide et les RG) ---------- */
  AF.ouvrirFacture = function (code, pre) {
    pre = pre || {};
    var a = C.aff(code), opt = function (arr, v) { return arr.map(function (x) { return '<option value="' + x.id + '"' + (x.id === v ? ' selected' : '') + '>' + AF.esc(x.nom) + '</option>'; }).join(''); };
    var corps = '<div class="af-aide">' + AF.esc(a.code + ' · ' + a.nom) + ' — acompte ' + (a.pctAcompte || 0) + ' %, RG ' + C.pctRG(a) + ' %' + (a.caution ? ' (caution)' : '') + '. Tu saisis le facturé tel quel, depuis ta situation Excel.</div><div class="af-grille">' +
      (a.lots.length > 1 ? '<div class="af-champ"><label for="f-lot">Lot</label><select id="f-lot">' + opt(a.lots, pre.lot) + '</select></div>' : '<input type="hidden" id="f-lot" value="' + a.lots[0].id + '">') +
      '<div class="af-champ"><label for="f-type">Type</label><select id="f-type">' + opt(C.typesFacture, pre.type || (a.type === 'regie' ? 'regie' : 'situation')) + '</select></div>' +
      '<div class="af-champ"><label for="f-num">N° de facture</label><input id="f-num" value="FAC-D' + String(200 + D.factures.length).padStart(4, '0') + '"></div>' +
      '<div class="af-champ"><label for="f-date">Date</label><input id="f-date" type="date" value="' + (pre.date || D.moisFacturation + '-31') + '"></div>' +
      '<div class="af-champ"><label for="f-fact">Facturé HT (€)</label><input id="f-fact" inputmode="decimal" value="' + (pre.fact != null ? pre.fact : '') + '" placeholder="60 000"></div>' +
      '<div class="af-champ"><label for="f-rg">RG retenue sur cette facture (€)</label><input id="f-rg" inputmode="decimal" value=""></div>' +
      '<div class="af-champ plein"><label for="f-prod">Équivalent produit HT (€)</label><div class="tr-rang" style="gap:8px;flex-wrap:nowrap"><input id="f-prod" inputmode="decimal" value="" style="flex:1">' + AF.btn('Calculer le produit', 'aideProduit', { s: true, d: { code: code } }) + '</div><small id="f-aide">Le produit est une saisie. Le bouton propose un calcul avec l\'acompte et la RG de l\'affaire ; tu gardes ou tu corriges.</small></div>' +
      '</div><div id="f-err" class="tr-champ__erreur" style="display:none"></div>';
    AF.ouvrir('Saisir une facture', corps, AF.btn('Enregistrer la facture', 'factureOk', { v: 'principal', d: { code: code } }));
  };
  AF.actions.facture = function (el) { AF.ouvrirFacture(el.dataset.code, { lot: el.dataset.lot }); };
  AF.actions.aideProduit = function (el) {
    var a = C.aff(el.dataset.code), t = AF.val('f-type'), f = AF.num('f-fact');
    if (isNaN(f)) { document.getElementById('f-aide').textContent = 'Saisis d\'abord le montant facturé.'; return; }
    var p = C.aideProduit(t, f, a), rg = C.aideRG(t, p, a);
    document.getElementById('f-prod').value = String(p).replace('.', ',');
    if (!AF.val('f-rg')) { document.getElementById('f-rg').value = String(rg).replace('.', ','); }
    var why = { situation: C.eur(f) + ' ÷ (1 − ' + (a.pctAcompte || 0) + ' % − ' + C.pctRG(a) + ' %) = ' + C.eur(p), acompte: 'Un acompte est une avance : 0 € de produit.', liberationRG: 'La libération de RG ne produit rien : 0 €.', avoir: 'Un avoir retire du produit.' }[t] || 'Régie, révision, TS : produit = facturé.';
    document.getElementById('f-aide').textContent = 'Proposition : ' + why + ' Garde ou corrige.';
  };
  AF.actions.factureOk = function (el) {
    var a = C.aff(el.dataset.code), f = AF.num('f-fact'), p = AF.num('f-prod'), err = document.getElementById('f-err');
    if (isNaN(f) || isNaN(p)) { err.style.display = 'flex'; err.innerHTML = AF.ico('attention', 18) + 'Saisis le facturé et l\'équivalent produit (0 si c\'est un acompte).'; return; }
    var num = AF.val('f-num');
    var fx = { id: 'F' + (D.factures.length + 500), a: a.code, lot: AF.val('f-lot'), date: AF.val('f-date'), num: num, type: AF.val('f-type'), fact: f, prod: p, rg: AF.num('f-rg') || 0 };
    D.factures.push(fx); D.ecrire.facture(fx); /* appli : enregistrée en base */
    AF.fermer(); AF.render();
    AF.message('Facture ' + num + ' enregistrée : ' + C.eur(f) + ' facturé, ' + C.eur(p) + ' de produit.' + (C.proposerTermine(a) ? ' Facturé à 100 % : l\'affaire peut passer en Terminé.' : ''));
  };

  /* ---------- Ajouter une dépense ---------- */
  AF.actions.depense = function (el) {
    var code = el.dataset.code;
    var corps = '<div class="af-grille"><div class="af-champ"><label for="d-date">Date</label><input id="d-date" type="date" value="' + D.aujourdhui + '"></div>' +
      '<div class="af-champ"><label for="d-nat">Nature</label><select id="d-nat" data-chg="natureDep">' + D.natures.map(function (n) { return '<option value="' + n.id + '">' + AF.esc(n.nom) + (n.fg ? ' → FG agence' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="af-champ"><label for="d-tiers">Fournisseur / sous-traitant</label><input id="d-tiers" placeholder="Fournisseur Démo A"></div>' +
      '<div class="af-champ"><label for="d-ht">Montant HT (€)</label><input id="d-ht" inputmode="decimal" placeholder="1 240"></div>' +
      '<div class="af-champ plein"><label for="d-lib">Ce que c\'est</label><input id="d-lib" placeholder="Vannes nues DN 80 × 4"></div>' +
      '<div class="af-champ plein"><label for="d-imp">Imputation</label><select id="d-imp"><option value="chantier">Ce chantier (' + code + ')</option><option value="fg">Frais généraux de l\'agence</option></select></div></div>' +
      '<div id="d-fg" class="af-aide" style="display:none">Cette nature est toujours en FG chantier (couverte par le taux horaire) : elle ne comptera pas dans le débours du chantier.</div><div id="d-err" class="tr-champ__erreur" style="display:none"></div>';
    AF.ouvrir('Ajouter une dépense', corps, AF.btn('Ajouter la dépense', 'depenseOk', { v: 'principal', d: { code: code } }));
  };
  AF.actions.chg_natureDep = function (el) { var n = C.nature(el.value); document.getElementById('d-fg').style.display = n.fg ? 'block' : 'none'; };
  AF.actions.depenseOk = function (el) {
    var ht = AF.num('d-ht'), err = document.getElementById('d-err');
    if (isNaN(ht) || !AF.val('d-lib')) { err.style.display = 'flex'; err.innerHTML = AF.ico('attention', 18) + 'Dis ce que c\'est et saisis le montant HT.'; return; }
    var dx = { id: 'D' + (D.depenses.length + 500), a: el.dataset.code, date: AF.val('d-date'), nature: AF.val('d-nat'), tiers: AF.val('d-tiers') || '—', lib: AF.val('d-lib'), ht: ht, src: 'saisie', ref: '', par: D.moi.id, imput: AF.val('d-imp') };
    D.depenses.push(dx); D.ecrire.depense(dx); /* appli : enregistrée en base */
    var fg = C.versFG(D.depenses[D.depenses.length - 1]);
    AF.fermer(); AF.render(); AF.message(fg ? 'Dépense enregistrée en FG de l\'agence (hors débours du chantier).' : 'Dépense ajoutée au débours de ' + el.dataset.code + '.');
  };

  /* ---------- Cycle de vie ---------- */
  AF.actions.travauxFinis = function (el) {
    AF.ouvrir('Travaux finis', '<p>Le chantier sera replié en bas des listes de Tracé Chantier et sorti du planning. Il reste pointable pour les réserves. L\'affaire passera en Terminé quand la RG sera facturée.</p><div class="af-champ"><label for="t-rec">Date de réception</label><input id="t-rec" type="date" value="' + D.aujourdhui + '"></div>',
      AF.btn('Poser « travaux finis »', 'travauxFinisOk', { v: 'principal', d: { code: el.dataset.code } }));
  };
  AF.actions.travauxFinisOk = function (el) { var a = C.aff(el.dataset.code); a.travauxFinis = AF.val('t-rec'); D.ecrire.affaire(a.code, { travauxFinis: a.travauxFinis }); AF.fermer(); AF.render(); AF.message(a.code + ' : travaux finis le ' + C.date(a.travauxFinis) + '.'); };
  AF.actions.terminer = function (el) {
    var a = C.aff(el.dataset.code), c = C.cumul(a.code, null);
    AF.ouvrir('Passer ' + a.code + ' en Terminé ?', '<div class="tr-confirm__detail"><span>Marché + avenants : <b>' + C.eur(C.marche(a)) + '</b></span><span>Facturé, RG comprise : <b>' + C.eur(c.fact) + '</b></span><span>Produit : <b>' + C.eur(c.prod) + '</b></span></div>' +
      '<p>Le chantier sort de Tracé Chantier, du planning et du pointage. Plan, soudures, DOE, débours et factures restent ici en lecture seule. Tu peux rouvrir l\'affaire pour une réserve ou du SAV.</p>',
      AF.btn('Passer en Terminé', 'terminerOk', { v: 'principal', d: { code: a.code } }));
  };
  AF.actions.terminerOk = function (el) { var a = C.aff(el.dataset.code); a.statut = 'termine'; a.termineLe = D.aujourdhui; D.ecrire.affaire(a.code, { statut: 'termine', termineLe: a.termineLe }); AF.fermer(); AF.render(); AF.message(a.code + ' est terminée et archivée.'); };
  AF.actions.rouvrir = function (el) { var a = C.aff(el.dataset.code); a.statut = 'en_cours'; a.termineLe = null; D.ecrire.affaire(a.code, { statut: 'en_cours', termineLe: null }); AF.render(); AF.message(a.code + ' rouverte : le chantier revient dans Tracé Chantier.'); };
})();
