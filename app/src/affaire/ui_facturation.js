/* Tracé Affaire — copie de la maquette validée (10/11) : tableau d'aide à la facturation (remplace l'onglet mensuel du Suivi_facturation).
   10/12 (Ethan : « avec aussi le suivi de facturation comme on avait déjà fait ») : intégré dans l'appli. Seules les écritures changent — étapes cochées,
   circuit avoir, « rien ce mois » enregistrés en base (D.ecrire.suivi → registre afaff, une clé par étape : deux personnes qui cochent en même temps ne s'écrasent pas) ;
   l'auteur d'une étape = le compte connecté. */
(function () {
  var AF = window.AF, C = window.AFC, D = window.AFD;
  var ETATS = { a_traiter: ['bloque', 'À traiter'], en_cours: ['en-cours', 'En cours'], facture: ['ok', 'Facturé'], rien: ['horsligne', 'Rien ce mois'] };

  function etapes(l, liste) {
    var ok = AF.peut('etapes');
    return '<div class="af-etapes">' + liste.map(function (e) {
      var f = l.suivi.etapes && l.suivi.etapes[e.id];
      var titre = e.nom + (f ? ' · fait par ' + AF.nomPers(f[0]) + ' le ' + C.date(f[1]) : ' · à faire');
      return '<button type="button" class="af-etape' + (f ? ' af-etape--fait' : '') + '" data-act="etape" data-k="' + C.cleLot(l.a.code, l.lot.id) + '" data-e="' + e.id + '" title="' + AF.esc(titre) + '" aria-label="' + AF.esc(titre) + '" aria-pressed="' + !!f + '"' + (ok ? '' : ' disabled') + '>' + (f ? AF.ico('ok', 18) : AF.esc(e.court)) + '</button>';
    }).join('') + '</div>';
  }

  /* 14/12 (Ethan, Word factures L17 : « les factures cédées etc., c'est au cas par cas chaque mois, pas forcément pareil tous les mois sur le même chantier ») :
     l'envoi et la cession se choisissent sur la ligne du mois ; proposés d'après le mois d'avant, sinon l'habituel des Paramètres de l'affaire */
  var MODES = ['Chorus', 'Plateforme client', 'Mail'];
  function moisAvant(m) { var p = m.split('-').map(Number), k = p[0] * 12 + p[1] - 2; return Math.floor(k / 12) + '-' + ('0' + (k % 12 + 1)).slice(-2); }
  function envoiDe(l) {
    var mois = AF.etat.moisFact, cle = C.cleLot(l.a.code, l.lot.id);
    if (l.suivi && l.suivi.envoi) { return { mode: l.suivi.envoi.mode || '', cedee: !!l.suivi.envoi.cedee, choisi: true }; }
    for (var i = 0, m = moisAvant(mois); i < 12; i++, m = moisAvant(m)) { var s = D.suivi[m] && D.suivi[m][cle]; if (s && s.envoi) { return { mode: s.envoi.mode || '', cedee: !!s.envoi.cedee, choisi: false, d: 'comme ' + C.moisNom(m) }; } }
    return { mode: l.a.envoi.mode || '', cedee: !!l.a.envoi.cedee, choisi: false, d: l.a.envoi.mode ? 'habituel' : '' };
  }
  AF.envoiDe = envoiDe;
  function envoiCell(l) {
    var v = envoiDe(l), k = C.cleLot(l.a.code, l.lot.id), ok = AF.peut('etapes') || AF.peut('facture');
    if (l.etat === 'rien') { return '<span class="af-sec">—</span>'; }
    if (!ok) { return (v.mode ? AF.esc(v.mode) : '<i>à choisir</i>') + (v.cedee ? '<br>' + AF.pastille('info', 'Cédée') : ''); }
    return '<select data-chg="envoiMois" data-k="' + k + '" aria-label="Envoi de la facture du mois" style="min-width:130px"><option value=""' + (v.mode ? '' : ' selected') + '>— à choisir —</option>' +
      MODES.map(function (x) { return '<option' + (v.mode === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' +
      '<label class="af-coche" style="margin:4px 0 0"><input type="checkbox" data-chg="cedeeMois" data-k="' + k + '"' + (v.cedee ? ' checked' : '') + '><span>Cédée</span></label>' +
      (!v.choisi && v.d ? '<span class="af-sec" style="font-size:12px">' + v.d + '</span>' : '');
  }
  AF.actions.chg_envoiMois = function (el) {
    var l = C.lignesFacturation(AF.etat.moisFact, true).find(function (x) { return C.cleLot(x.a.code, x.lot.id) === el.dataset.k; }); if (!l) { return; }
    var v = envoiDe(l), x = { mode: el.value, cedee: v.cedee }; C.suiviLot(AF.etat.moisFact, el.dataset.k).envoi = x; D.ecrire.suivi(AF.etat.moisFact, el.dataset.k, { envoi: x }); AF.render();
  };
  AF.actions.chg_cedeeMois = function (el) {
    var l = C.lignesFacturation(AF.etat.moisFact, true).find(function (x) { return C.cleLot(x.a.code, x.lot.id) === el.dataset.k; }); if (!l) { return; }
    var v = envoiDe(l), x = { mode: v.mode, cedee: el.checked }; C.suiviLot(AF.etat.moisFact, el.dataset.k).envoi = x; D.ecrire.suivi(AF.etat.moisFact, el.dataset.k, { envoi: x }); AF.render();
  };

  AF.pages.facturation = function () {
    var e = AF.etat, mois = e.moisFact;
    var lignes = C.lignesFacturation(mois, e.tous).filter(function (l) { return AF.dansAgence(l.a.agence) && AF.visible(l.a); }); /* 10/12 (lot F) : « Toutes les agences » */
    var cpt = { a_traiter: 0, en_cours: 0, facture: 0, rien: 0 }, total = 0;
    lignes.forEach(function (l) { cpt[l.etat]++; total += l.factMois; });
    var h = '<div class="af-page"><div class="af-titre"><h1>Facturation du mois</h1><label class="af-filtres" style="gap:6px"><select data-chg="moisFact" aria-label="Mois">' +
      D.mois.map(function (m) { return '<option value="' + m + '"' + (m === mois ? ' selected' : '') + '>' + C.moisNom(m) + '</option>'; }).join('') + '</select></label>' + AF.choixAgence() +
      '<div class="af-actions">' + AF.btn('Copier pour Excel', 'copierExcel', { i: 'plan' }) + '</div></div>';
    h += '<p class="af-note" style="margin:0">Aide au suivi, pas de calcul de situation : les situations restent sur Excel, on reporte ici le facturé et son équivalent produit. Les lignes se créent toutes seules (affaires avec des heures déclarées dans le mois).</p>';
    h += '<div class="af-kpis"><div class="af-kpi"><span>Lignes</span><b>' + lignes.length + '</b></div><div class="af-kpi af-kpi--ok"><span>Facturées</span><b>' + cpt.facture + '</b></div><div class="af-kpi"><span>En cours</span><b>' + cpt.en_cours + '</b></div>' +
      '<div class="af-kpi"><span>Rien ce mois</span><b>' + cpt.rien + '</b></div><div class="af-kpi ' + (cpt.a_traiter ? 'af-kpi--bloque' : '') + '"><span>À traiter</span><b>' + cpt.a_traiter + '</b></div><div class="af-kpi"><span>Facturé du mois</span><b>' + C.eur(total) + '</b></div></div>';
    h += '<div class="af-filtres"><label><input type="checkbox" data-chg="tous"' + (e.tous ? ' checked' : '') + '> Toutes les affaires en cours, même sans heures ce mois</label>' +
      (AF.peut('etapes') ? '' : '<span class="af-note">Étapes cochées par la facturation et la direction : lecture seule pour toi.</span>') + '</div>';
    var ent = '<div class="af-etapes-tete">' + D.etapes.map(function (x) { return '<span title="' + AF.esc(x.nom) + '">' + x.court + '</span>'; }).join('') + '</div>';
    h += '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>Affaire · lot</th><th>Repères du mois</th><th>Facture du mois</th><th>Étapes' + ent + '</th><th>Envoi</th><th>État</th></tr></thead><tbody>';
    if (!lignes.length) { h += '<tr><td colspan="6" class="af-vide">Aucune ligne ce mois-ci.</td></tr>'; }
    lignes.forEach(function (l) {
      var a = l.a, reste = l.prodAvancement != null ? l.prodAvancement - l.prodAffaire : null, fin = C.statut(a) === 'travaux_finis';
      h += '<tr><td><span class="af-code">' + a.code + '</span>' + (l.nLots > 1 ? ' · <b>' + AF.esc(l.lot.nom) + '</b>' : '') + '<br><button type="button" class="af-lien" data-act="affaire" data-code="' + a.code + '">' + AF.esc(a.nom) + '</button><br><span class="af-sec">' + AF.esc(a.client) + '</span>' +
        (fin ? '<br>' + AF.pastille('a-valider', 'Travaux finis · attente RG') : '') + '</td>';
      h += '<td class="af-sec" style="min-width:190px">' + (l.premier ? C.nb(l.heures) + ' h · débours ' + C.eur(l.debours) + '<br>Avancement Tracé ' + C.pct(l.avancement) + '<br>Produit cumulé ' + C.eur(l.prodAffaire) + (reste != null ? '<br><b style="color:var(--nuit)">Reste à facturer estimé ' + C.eur(Math.max(0, reste)) + '</b>' : '') : '↑ repères de l\'affaire') + '</td>';
      h += '<td>' + (l.factures.length ? l.factures.map(function (f) { return '<b>' + f.num + '</b> · ' + C.typeNom(f.type) + '<br>Facturé ' + C.eur(f.fact) + ' · produit ' + C.eur(f.prod) + (f.rg ? ' · RG ' + C.eur(f.rg) : ''); }).join('<br>') : '') +
        (AF.peut('facture') && l.etat !== 'rien' ? '<div style="margin-top:6px">' + AF.btn(l.factures.length ? 'Autre facture' : 'Saisir la facture', 'facture', { s: true, v: l.factures.length ? 'secondaire' : 'principal', d: { code: a.code, lot: l.lot.id } }) + '</div>' : '') + '</td>';
      h += '<td>' + (l.etat === 'rien' ? '<span class="af-sec">—</span>' : etapes(l, D.etapes) + (l.suivi.avoir ? '<div class="af-sec" style="margin-top:6px">Circuit avoir</div>' + etapes(l, D.etapesAvoir) : (AF.peut('etapes') ? '<button type="button" class="af-lien" style="font-size:13px;margin-top:6px" data-act="avoir" data-k="' + C.cleLot(a.code, l.lot.id) + '">＋ circuit avoir</button>' : ''))) + '</td>';
      h += '<td class="af-sec" title="Destinataires : ' + AF.esc(a.envoi.dest) + '">' + envoiCell(l) + '</td>';
      h += '<td style="min-width:140px">' + AF.pastille(ETATS[l.etat][0], ETATS[l.etat][1]) + (l.etat === 'rien' ? '<br><span class="af-sec">' + AF.esc(l.suivi.rien) + '</span><br><button type="button" class="af-lien" data-act="rienAnnule" data-k="' + C.cleLot(a.code, l.lot.id) + '">Annuler</button>' :
        (l.etat === 'a_traiter' && AF.peut('facture') ? '<br><button type="button" class="af-lien" style="margin-top:6px" data-act="rien" data-k="' + C.cleLot(a.code, l.lot.id) + '">Rien ce mois</button>' : '')) + '</td></tr>';
    });
    h += '</tbody></table></div><p class="af-note">Survole une case pour voir qui l\'a cochée et quand. « Reporting » est coché tout seul : chaque facture saisie part dans le reporting et le compte d\'agence.</p></div>';
    return h;
  };

  AF.actions.etape = function (el) {
    var s = C.suiviLot(AF.etat.moisFact, el.dataset.k), id = el.dataset.e;
    s.etapes = s.etapes || {};
    if (s.etapes[id]) { delete s.etapes[id]; } else { s.etapes[id] = [D.moi.id, D.aujourdhui]; }
    D.ecrire.suivi(AF.etat.moisFact, el.dataset.k, { etape: id, val: s.etapes[id] || null }); /* appli : enregistré en base */
    AF.render();
  };
  AF.actions.avoir = function (el) { C.suiviLot(AF.etat.moisFact, el.dataset.k).avoir = true; D.ecrire.suivi(AF.etat.moisFact, el.dataset.k, { avoir: true }); AF.render(); };
  AF.actions.rien = function (el) {
    AF.ouvrir('Rien à facturer ce mois', '<div class="af-champ"><label for="r-motif">Pourquoi</label><select id="r-motif">' + D.motifsRien.map(function (m) { return '<option>' + AF.esc(m) + '</option>'; }).join('') + '</select></div><p class="af-note">La ligne est traitée pour le mois : elle ne reste pas « à traiter ».</p>',
      AF.btn('Marquer « rien ce mois »', 'rienOk', { v: 'principal', d: { k: el.dataset.k } }));
  };
  AF.actions.rienOk = function (el) { var m = AF.val('r-motif'); C.suiviLot(AF.etat.moisFact, el.dataset.k).rien = m; D.ecrire.suivi(AF.etat.moisFact, el.dataset.k, { rien: m }); AF.fermer(); AF.render(); };
  AF.actions.rienAnnule = function (el) { delete C.suiviLot(AF.etat.moisFact, el.dataset.k).rien; D.ecrire.suivi(AF.etat.moisFact, el.dataset.k, { rien: null }); AF.render(); };
  AF.actions.copierExcel = function () {
    var mois = AF.etat.moisFact, l = C.lignesFacturation(mois, AF.etat.tous).filter(function (x) { return AF.dansAgence(x.a.agence) && AF.visible(x.a); }); /* 10/12 (lot F) : « Toutes les agences » */
    var t = [['# Chantier', 'Libellé', 'Lot', '# Facture', 'Montant HT', 'Produit HT'].concat(D.etapes.map(function (e) { return e.nom; })).concat(['Modalités d\'envoi', 'Destinataires', 'État']).join('\t')];
    l.forEach(function (x) {
      var f = x.factures[0] || {};
      t.push([x.a.code, x.a.nom, x.lot.nom, f.num || '', f.fact || '', f.prod || ''].concat(D.etapes.map(function (e) { var s = x.suivi.etapes && x.suivi.etapes[e.id]; return s ? 'OK ' + C.date(s[1]) : ''; }))
        .concat([(function (v) { return (v.mode || 'à choisir') + (v.cedee ? ' · cédée' : ''); })(envoiDe(x)), x.a.envoi.dest, ETATS[x.etat][1]]).join('\t'));
    });
    var txt = t.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { AF.message('Tableau de ' + C.moisNom(mois) + ' copié : colle-le dans Excel.'); }, function () { AF.message('Copie refusée par le navigateur.'); });
    } else { AF.message('Copie indisponible ici.'); }
  };
})();
