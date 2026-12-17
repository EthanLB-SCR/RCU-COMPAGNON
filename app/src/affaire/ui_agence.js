/* Tracé Affaire — copie de la maquette validée (10/11) : compte d'agence (somme des chantiers), puis banques provisionnées pour info.
   10/12 (Ethan : « compte d'agence en prenant toutes les dépenses d'une agence et son CA, on améliore ça bien ») : + « Le compte de l'agence » en tête — le CA
   (facturé, produit) et TOUTES les dépenses connues de l'appli (main-d'œuvre des chantiers, équipements, achats, frais généraux saisis hors chantier), les FG
   saisis comparés aux FG chantier provisionnés par les heures ; l'import du grand-livre (réel de la compta) reste à venir : pas de bouton tant qu'il n'existe pas. */
(function () {
  var AF = window.AF, C = window.AFC, D = window.AFD;

  /* Périodes : un mois, le cumul de l'année (ici depuis le démarrage de l'appli en septembre), ou depuis le début des affaires (avec la reprise). */
  function per() { var p = AF.etat.agPer, a = C.mois(D.aujourdhui); return p === 'cumul' ? C.periode(D.mois[0], a) : p === 'tout' ? C.periode(null, a, true) : C.periode(p, p); }
  function moisDe(p) { return D.mois.filter(function (m) { return C.dansPeriode(p.ouverture ? C.periode(D.mois[0], p.a) : p, m); }); }

  AF.pages.agence = function () {
    if (!AF.onglet('agence')) { return '<div class="af-carte af-vide">Réservé au responsable d\'agence et à la direction.</div>'; }
    var e = AF.etat, p = per(), ag = C.agence(e.agence, p), t = ag.total, nomAg = e.agence === '*' ? 'toutes agences' : AF.nomAgence(); /* 10/12 (lot F) */
    var h = '<div class="af-page"><div class="af-titre"><h1>Compte d\'agence ' + AF.esc(nomAg) + '</h1>' + AF.choixAgence() + '<label class="af-filtres"><select data-chg="agPer" aria-label="Période"><option value="cumul"' + (e.agPer === 'cumul' ? ' selected' : '') + '>Cumul depuis ' + C.moisNom(D.mois[0]) + '</option><option value="tout"' + (e.agPer === 'tout' ? ' selected' : '') + '>Depuis le début des affaires (avec la reprise)</option>' +
      D.mois.map(function (m) { return '<option value="' + m + '"' + (e.agPer === m ? ' selected' : '') + '>' + C.moisNom(m) + '</option>'; }).join('') + '</select></label></div>';
    h += toutesDepenses(e.agence, p);
    /* 10/12 : les quatre chiffres de la maquette (facturé, produit, débours, résultat) sont dans « Le compte de l'agence », détaillés : plus de doublon */
    h += '<div class="af-carte"><h2>Somme des chantiers</h2><div class="af-tabwrap"><table class="af-table"><thead><tr><th>Affaire</th><th class="n">Facturé</th><th class="n">Produit</th><th class="n">Débours</th><th class="n">Résultat</th><th class="n">Marge</th></tr></thead><tbody>' +
      ag.lignes.map(function (l) {
        return '<tr class="af-clic" data-act="affaire" data-code="' + l.a.code + '"><td><span class="af-code">' + l.a.code + '</span> ' + AF.esc(l.a.nom) + (l.a.type === 'sav' ? ' <span class="af-sec">· SAV</span>' : '') + (l.a.statut === 'termine' ? ' <span class="af-sec">· terminée</span>' : '') + '</td><td class="n">' + C.eur(l.fact) + '</td><td class="n">' + C.eur(l.prod) + '</td><td class="n">' + C.eur(l.deb) + '</td><td class="n ' + AF.montantCl(l.res) + '"><b>' + C.eur(l.res) + '</b></td><td class="n">' + C.pct(l.prod ? l.res / l.prod : null) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>Total ' + AF.esc(nomAg) + '</td><td class="n">' + C.eur(t.fact) + '</td><td class="n">' + C.eur(t.prod) + '</td><td class="n">' + C.eur(t.deb) + '</td><td class="n ' + AF.montantCl(t.res) + '">' + C.eur(t.res) + '</td><td class="n">' + C.pct(t.prod ? t.res / t.prod : null) + '</td></tr></tfoot></table></div>' +
      '<p class="af-note">Résultat = produit − débours ; le facturé est à côté pour la trésorerie (un acompte est facturé sans production, une RG retenue est produite sans être facturée). Un gars en renfort sur un autre secteur : 100 % de sa dépense va à l\'agence du chantier où il a travaillé.' +
      (ag.hors.length ? ' Hors somme : ' + ag.hors.map(function (l) { return l.a.code + ' (' + C.eur(l.deb) + ', banque sinistre)'; }).join(', ') + '.' : '') + '</p></div>';
    if (AF.peut('banques')) { h += banques(e.agence, p); }
    return h + '</div>';
  };

  /* 10/12 : le compte de l'agence — son CA et toutes ses dépenses connues de l'appli */
  function toutesDepenses(ag, p) {
    var t = C.toutAgence(ag, p), res = t.resChantiers;
    var lig = function (lib, montant, sous, cl) { return '<tr' + (cl ? ' class="' + cl + '"' : '') + '><td>' + lib + (sous ? ' <span class="af-sec">· ' + sous + '</span>' : '') + '</td><td class="n">' + (cl === 'af-cpt-total' ? '<b>' + C.eur(montant) + '</b>' : C.eur(montant)) + '</td></tr>'; };
    var fgL = Object.keys(t.fgDetail.parNature).map(function (k) { return t.fgDetail.parNature[k]; }).sort(function (x, y) { return y.total - x.total; });
    var h = '<div class="af-2col"><div class="af-carte"><h2>Le compte de l\'agence <span class="af-sec">· CA et toutes les dépenses connues de l\'appli</span></h2><table class="af-table af-cpt"><tbody>' +
      lig('Chiffre d\'affaires facturé', t.fact, t.nCh + ' chantier' + (t.nCh > 1 ? 's' : '')) +
      lig('Produit (travaux faits, équivalent des factures)', t.prod, 'c\'est lui qu\'on compare aux dépenses') +
      lig('− Main-d\'œuvre des chantiers', t.mo, C.nb(t.h) + ' h au coût complet : salaire + FG chantier + FG structure + sinistre') +
      (t.equip ? lig('− Équipements partagés', t.equip, 'jours au planning × taux') : '') +
      lig('− Achats des chantiers', t.achats, 'bons de commande, dépenses, notes de frais classées « chantier »') +
      lig('= Résultat de l\'agence', res, C.pct(t.prod ? res / t.prod : null) + ' du produit', 'af-cpt-total') +
      '</tbody></table><p class="af-note">Les frais généraux (carburant, consommables, notes de frais hors chantier…) sont payés par la part FG de chaque heure : ils ne sont pas retirés une deuxième fois. À droite, ce qui est saisi contre ce que les heures provisionnent.' +
      (t.hHors ? ' Heures hors chantier (dépôt, atelier) : ' + C.nb(t.hHors) + ' h, non valorisées.' : '') + (t.sinistre ? ' Sinistres : ' + C.eur(t.sinistre) + ' (banque sinistre, hors somme).' : '') + '</p></div>';
    h += '<div class="af-carte"><h2>Frais généraux de l\'agence</h2><table class="af-table af-cpt"><tbody>' +
      lig('FG chantier provisionnés par les heures', t.provFgch, 'dans le coût complet') + lig('FG saisis dans l\'appli', t.fg, t.fgDetail.lignes.length + ' ligne' + (t.fgDetail.lignes.length > 1 ? 's' : '')) +
      '<tr class="af-cpt-total"><td>Écart (provisionné − saisi)</td><td class="n ' + AF.montantCl(t.ecartFg) + '"><b>' + (t.ecartFg > 0 ? '+' : '') + C.eur(t.ecartFg) + '</b></td></tr></tbody></table>' +
      (fgL.length ? '<table class="af-table" style="margin-top:10px"><thead><tr><th>Nature</th><th class="n">Lignes</th><th class="n">Montant HT</th></tr></thead><tbody>' + fgL.map(function (x) { return '<tr><td>' + AF.esc(x.nature.nom) + '</td><td class="n">' + x.lignes.length + '</td><td class="n">' + C.eur(x.total) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="af-vide">Aucun frais général saisi sur la période.</div>') +
      '<p class="af-note">Vert = les heures provisionnent plus que ce qui est saisi. Le vrai réel (salaires, sections dépôt, intérim) viendra du grand-livre de la compta.</p></div></div>';
    return h;
  }

  function banques(ag, p) {
    var mois = moisDe(p), comp = { prov: { part: 0, fgch: 0, fgst: 0, sin: 0 }, reel: { part: 0, fgch: 0, sin: 0 }, enc: 0, hc: 0 }, attente = [], provAttente = 0;
    mois.forEach(function (m) {
      var b = C.banques(ag, C.periode(m, m));
      comp.hc += b.horsChantier;
      if (b.moisGL.length) {
        ['part', 'fgch', 'fgst', 'sin'].forEach(function (k) { comp.prov[k] += b.prov[k]; });
        comp.reel.part += b.reel.part; comp.reel.fgch += b.reel.fgch; comp.reel.sin += b.reel.sin; comp.enc += b.encadrement;
      } else { attente.push(m); provAttente += b.prov.part + b.prov.fgch + b.prov.fgst + b.prov.sin; }
    });
    var lignes = [
      ['Main-d\'œuvre (part poste)', comp.prov.part, comp.reel.part, 'Grand-livre : salaires chargés + paie (déplacements) + intérim' + (comp.enc ? ', moins l\'encadrement (' + C.eur(comp.enc) + ')' : '')],
      ['FG chantier', comp.prov.fgch, comp.reel.fgch, 'Grand-livre : divers, dépôt, vêtements, carburants, gaz, déchets, consommables'],
      ['FG structure', comp.prov.fgst, null, 'Pas dans la compta : source à trouver'],
      ['Sinistre', comp.prov.sin, comp.reel.sin, 'Appli : débours des affaires « Sinistre »']
    ];
    var ecarts = 0;
    var h = '<div class="af-carte"><h2>Pour info · banque des coûts provisionnés</h2><p class="af-note" style="margin-top:0">Chaque heure pointée provisionne la part du poste, les FG chantier, les FG structure et le sinistre. On compare au réel de la compta. Le grand-livre ne sert qu\'ici : jamais dans le débours d\'un chantier.</p>';
    h += '<div class="af-filtres" style="margin-bottom:10px">' + mois.map(function (m) {
      var gl = D.grandLivre[m];
      return gl ? AF.pastille('ok', 'Grand-livre ' + C.moisNom(m) + ' importé le ' + C.date(gl.importeLe)) : AF.pastille('a-valider', 'Grand-livre ' + C.moisNom(m) + ' à importer');
    }).join(' ') + (D.grandLivreOctobre && attente.indexOf('2026-10') >= 0 ? AF.btn('Importer le grand-livre d\'octobre (Excel)', 'importGL', { s: true, v: 'principal', i: 'plus' }) : '<span class="af-note">Import du grand-livre (Excel de la compta) : à venir, il me faut un premier export.</span>') + '</div>';
    if (mois.length === attente.length) { return h + '<div class="af-vide">Aucun grand-livre importé sur cette période : rien à comparer.</div></div>'; }
    h += '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>Banque</th><th class="n">Provisionné</th><th class="n">Réel</th><th class="n">Écart</th><th>D\'où vient le réel</th></tr></thead><tbody>' +
      lignes.map(function (l) {
        var ec = l[2] == null ? null : l[1] - l[2]; if (ec != null) { ecarts += ec; }
        return '<tr><td><b>' + l[0] + '</b></td><td class="n">' + C.eur(l[1]) + '</td><td class="n">' + (l[2] == null ? '—' : C.eur(l[2])) + '</td><td class="n ' + (ec == null ? '' : AF.montantCl(ec)) + '"><b>' + (ec == null ? '—' : (ec > 0 ? '+' : '') + C.eur(ec)) + '</b></td><td class="af-sec">' + l[3] + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>Total des écarts connus</td><td></td><td></td><td class="n ' + AF.montantCl(ecarts) + '">' + (ecarts > 0 ? '+' : '') + C.eur(ecarts) + '</td><td class="af-sec">vert = plus provisionné que dépensé</td></tr></tfoot></table></div>';
    h += '<ul class="af-note" style="margin:10px 0 0;padding-left:18px"><li>Sur ' + mois.filter(function (m) { return attente.indexOf(m) < 0; }).map(C.moisNom).join(', ') + ' seulement (mois dont le grand-livre est importé)' + (attente.length ? ' ; ' + C.eur(provAttente) + ' provisionnés en ' + attente.map(C.moisNom).join(', ') + ' attendent leur grand-livre' : '') + '.</li>' +
      '<li>Heures hors chantier (dépôt, atelier) : <b>' + C.nb(comp.hc) + ' h</b>. Elles coûtent sans rien provisionner : elles expliquent une partie d\'un écart négatif sur la main-d\'œuvre.</li>' +
      '<li>FG structure sans réel : la ligne de lecture « résultat des chantiers + écarts » reste partielle tant que la source n\'est pas trouvée.</li><li>À lire en cumul : au mois, congés payés, primes et 13e mois faussent la main-d\'œuvre.</li></ul></div>';
    return h;
  }
  AF.actions.importGL = function () {
    var g = D.grandLivreOctobre; g.importeLe = D.aujourdhui; D.grandLivre['2026-10'] = g;
    AF.render(); AF.message('Grand-livre d\'octobre importé : ' + g.lignes + ' lignes, réparties sur les banques.');
  };
})();
