/* Tracé Affaire — copie de la maquette validée (10/11) : reporting des chantiers, RG à facturer. */
(function () {
  var AF = window.AF, C = window.AFC, D = window.AFD;
  var A_DATE = function () { return C.periode(null, C.mois(D.aujourdhui), true); };

  /* 10/12 (Ethan : « travailler fort le Tracé Affaire : par chantier via le reporting, mais clair et facile à comprendre, état des chantiers pour y voir plus
     clair : à démarrer, en cours, en cours de finalisation, finalisé ») — quatre tuiles (une par état, avec leur compteur) qui servent d'onglets ; dessous, un
     tableau propre à l'état (ce qu'on regarde n'est pas le même au démarrage, en cours et à la fin) ; chaque ligne ouvre les comptes du chantier ; des repères
     simples par ligne (à facturer, marge négative, heures non validées, pas de facture depuis longtemps, bon de commande à valider). Les règles : calc.js (etat4). */
  var JOUR = 864e5;
  function joursDepuis(d) { if (!d) { return null; } return Math.round((Date.parse(D.aujourdhui + 'T12:00:00') - Date.parse(String(d).slice(0, 10) + 'T12:00:00')) / JOUR); }
  function chantierCell(a, extra) {
    return '<td class="af-rep__ch"><b>' + AF.esc(a.nom) + '</b> <span class="af-code">' + a.code + '</span><br><span class="af-sec">' + AF.esc(a.client) +
      (a.ca ? ' · ' + AF.esc(AF.nomPers(a.ca)) : '') + (a.cond ? ' · cond. ' + AF.esc(AF.nomPers(a.cond)) : '') + '</span>' + (extra || '') + '</td>';
  }
  function reperes(a, c, d) {
    var r = [], af = C.aFacturer(a), der = c.cumul.derniere, nbdc = C.bdcDe(a.code).filter(function (b) { return b.etat === 'a_valider'; }).length;
    if (af != null && af > 1000) { r.push(AF.pastille('a-valider', 'À facturer ≈ ' + C.eur(af))); }
    if (c.cumul.prod > 0 && c.resultat < 0) { r.push(AF.pastille('bloque', 'Marge négative')); }
    if (d.mo.nv > 0) { r.push(AF.pastille('en-cours', C.nb(d.mo.nv) + ' h non validées')); }
    if (!der && d.heures > 0 && C.etat4(a) === 'en_cours') { r.push(AF.pastille('a-valider', 'Pas encore facturé')); }
    else if (der && joursDepuis(der.date) > 45 && C.etat4(a) === 'en_cours') { r.push(AF.pastille('a-valider', 'Dernière facture il y a ' + joursDepuis(der.date) + ' j')); }
    if (nbdc) { r.push(AF.pastille('a-valider', nbdc + ' bon' + (nbdc > 1 ? 's' : '') + ' de commande à valider')); }
    return r.length ? '<div class="af-reperes">' + r.join('') + '</div>' : '';
  }
  var COLS = {
    a_demarrer: ['Chantier', 'Marché + avenants', 'Préparation', 'Ce qu\'il reste à faire'],
    en_cours: ['Chantier', 'Avancement', 'Marché', 'Facturé réel', 'Produit', 'À facturer (estimé)', 'Débours', 'Marge'],
    finalisation: ['Chantier', 'Réception', 'Facturé réel', 'Reste à facturer', 'RG à libérer', 'Marge'],
    finalise: ['Chantier', 'Terminé le', 'Marché', 'Facturé', 'Débours', 'Marge finale']
  };
  var NUM = { 'Marché + avenants': 1, 'Marché': 1, 'Facturé réel': 1, 'Produit': 1, 'À facturer (estimé)': 1, 'Débours': 1, 'Marge': 1, 'Heures': 1, 'Reste à facturer': 1, 'RG à libérer': 1, 'Facturé': 1, 'Marge finale': 1 };
  function ligne(etat, a, per, tot) {
    var c = C.compte(a.code, per), d = c.debours, m = C.marche(a), cT = C.cumul(a.code, null), tr = '<tr class="af-clic" data-act="affaire" data-code="' + a.code + '">';
    tot.n++; tot.m += m; tot.fact += cT.fact; tot.prod += c.cumul.prod; tot.deb += d.total; tot.h += d.heures;
    if (etat === 'a_demarrer') {
      var bc = C.bdcDe(a.code).filter(function (b) { return b.etat !== 'annulee'; }), mbc = bc.reduce(function (s, b) { return s + b.ht; }, 0);
      return tr + chantierCell(a) + '<td class="n">' + C.eur(m) + '</td><td>' + (bc.length ? bc.length + ' bon' + (bc.length > 1 ? 's' : '') + ' de commande · ' + C.eur(mbc) : '<span class="af-sec">Rien de commandé</span>') + '</td>' +
        '<td class="af-sec">' + (a.sites && a.sites.length ? 'Premières heures à pointer sur le chantier' : 'Créer ou rattacher le chantier (Commerce → l\'affaire → Tracé & chantiers)') + '</td></tr>';
    }
    if (etat === 'en_cours') {
      var af = C.aFacturer(a); if (af != null && af > 0) { tot.af += af; }
      return tr + chantierCell(a, reperes(a, c, d)) + '<td>' + AF.jauge(C.avancement(a)) + '</td><td class="n">' + C.eur(m) + '</td>' +
        '<td class="n">' + C.eur(cT.fact) + '<br><span class="af-sec">' + C.pct(m ? cT.fact / m : null) + '</span></td><td class="n">' + C.eur(c.cumul.prod) + '<br><span class="af-sec">' + C.pct(m ? c.cumul.prod / m : null) + '</span></td>' +
        '<td class="n">' + (af == null ? '<span class="af-sec">—</span>' : af > 0 ? '<b>' + C.eur(af) + '</b>' : '<span class="af-sec">rien</span>') + '</td>' +
        '<td class="n">' + C.eur(d.total) + '<br><span class="af-sec">' + C.nb(d.heures) + ' h</span></td><td class="n ' + AF.montantCl(c.resultat) + '"><b>' + C.eur(c.resultat) + '</b><br><span class="af-sec">' + C.pct(c.marge) + '</span></td></tr>';
    }
    if (etat === 'finalisation') {
      var rg = C.rgAFacturer().find(function (x) { return x.a.code === a.code; }), reste = Math.max(0, m - cT.fact);
      tot.reste += reste; tot.rg += rg ? rg.reste : 0;
      return tr + chantierCell(a, reperes(a, c, d)) + '<td>' + C.date(a.travauxFinis) + '</td><td class="n">' + C.eur(cT.fact) + '<br><span class="af-sec">' + C.pct(m ? cT.fact / m : null) + ' du marché</span></td>' +
        '<td class="n"><b>' + C.eur(reste) + '</b></td><td class="n">' + (rg ? C.eur(rg.reste) + '<br><span class="af-sec">' + (rg.echue ? 'échue' : 'le ' + C.date(rg.echeance)) + '</span>' : '<span class="af-sec">' + (a.caution ? 'caution' : '—') + '</span>') + '</td>' +
        '<td class="n ' + AF.montantCl(c.resultat) + '"><b>' + C.eur(c.resultat) + '</b><br><span class="af-sec">' + C.pct(c.marge) + '</span></td></tr>';
    }
    return tr + chantierCell(a) + '<td>' + C.date(a.termineLe) + '</td><td class="n">' + C.eur(m) + '</td><td class="n">' + C.eur(cT.fact) + '</td><td class="n">' + C.eur(d.total) + '</td>' +
      '<td class="n ' + AF.montantCl(c.resultat) + '"><b>' + C.eur(c.resultat) + '</b><br><span class="af-sec">' + C.pct(c.marge) + '</span></td></tr>';
  }
  function pied(etat, t) {
    var marge = t.prod ? (t.prod - t.deb) / t.prod : null, res = '<td class="n ' + AF.montantCl(t.prod - t.deb) + '"><b>' + C.eur(t.prod - t.deb) + '</b><br><span class="af-sec">' + C.pct(marge) + '</span></td>';
    if (etat === 'a_demarrer') { return '<tr><td>' + t.n + ' chantier' + (t.n > 1 ? 's' : '') + '</td><td class="n">' + C.eur(t.m) + '</td><td colspan="2"></td></tr>'; }
    if (etat === 'en_cours') { return '<tr><td>' + t.n + ' chantier' + (t.n > 1 ? 's' : '') + '</td><td></td><td class="n">' + C.eur(t.m) + '</td><td class="n">' + C.eur(t.fact) + '</td><td class="n">' + C.eur(t.prod) + '</td><td class="n">' + C.eur(t.af) + '</td><td class="n">' + C.eur(t.deb) + '<br><span class="af-sec">' + C.nb(t.h) + ' h</span></td>' + res + '</tr>'; }
    if (etat === 'finalisation') { return '<tr><td>' + t.n + ' chantier' + (t.n > 1 ? 's' : '') + '</td><td></td><td class="n">' + C.eur(t.fact) + '</td><td class="n">' + C.eur(t.reste) + '</td><td class="n">' + C.eur(t.rg) + '</td>' + res + '</tr>'; }
    return '<tr><td>' + t.n + ' chantier' + (t.n > 1 ? 's' : '') + '</td><td></td><td class="n">' + C.eur(t.m) + '</td><td class="n">' + C.eur(t.fact) + '</td><td class="n">' + C.eur(t.deb) + '</td>' + res + '</tr>';
  }
  var VIDE = { a_demarrer: 'Aucun chantier gagné en attente de démarrage.', en_cours: 'Aucun chantier en cours.', finalisation: 'Aucun chantier en finalisation (travaux finis, en attente de la RG ou de la dernière facture).', finalise: 'Aucun chantier finalisé.' };
  var AIDE = {
    a_demarrer: 'Gagnés dans Commerce, rien de pointé ni de facturé. Ils passent « en cours » tout seuls à la première heure pointée ou à la première facture.',
    en_cours: '« À facturer (estimé) » = marché × avancement Tracé − produit déjà facturé : ce qui est fait sur le terrain et pas encore passé en situation. Facturé et produit sont ceux saisis facture par facture.',
    finalisation: 'Travaux finis (réception posée) : il reste la retenue de garantie, les réserves ou la dernière facture. Le chantier passe « finalisé » quand il est facturé à 100 %, RG comprise.',
    finalise: 'Facturés à 100 %, RG comprise. Ils sont sortis de Tracé Chantier, du planning et du pointage ; tout reste consultable ici en lecture seule.'
  };

  AF.pages.reporting = function () {
    var e = AF.etat, per = A_DATE(), q = String(e.repQ || '').trim().toLowerCase();
    if (e.repOnglet === 'termine') { e.repOnglet = 'finalise'; }
    if (!C.ETATS4.some(function (x) { return x.id === e.repOnglet; })) { e.repOnglet = 'en_cours'; }
    var vis = D.affaires.filter(function (a) { return AF.dansAgence(a.agence) && AF.visible(a) && (!e.repCA || a.ca === e.repCA); }); /* 10/12 (lot F) : toutes les agences */
    var trouve = function (a) { return !q || (a.code + ' ' + a.nom + ' ' + a.client).toLowerCase().indexOf(q) >= 0; };
    var fact = vis.filter(C.facturable), internes = vis.filter(function (a) { return !C.facturable(a); });
    var par = { a_demarrer: [], en_cours: [], finalisation: [], finalise: [] };
    fact.forEach(function (a) { par[C.etat4(a)].push(a); });
    var h = '<div class="af-page"><div class="af-titre"><h1>Reporting des chantiers</h1><span class="af-sous">' + (D.moi.perimetre === 'perso' ? (D.moi.role === 'ca' ? 'Tes affaires' : 'Tes chantiers') : (AF.etat.agence === '*' ? 'Toutes les agences' : (AF.etat.agence === '?' ? 'Secteur non renseigné' : 'Agence ' + AF.esc(AF.nomAgence())))) + ' · à date du ' + C.date(D.aujourdhui) + '</span>' + AF.choixAgence() + '</div>';
    if (AF.persona().role === 'chef') { h += '<p class="af-note" style="margin:0">Les comptes de tes chantiers (ceux où tu es chef ou où tu as pointé), en lecture : clique un chantier pour voir sa synthèse (heures, achats, facturé, marge).</p>'; } /* 10/12 (lot F, Ethan : « le chef qui veut ses comptes ») */
    if (D.moi.perimetre === 'perso' && D.moi.role !== 'ca') { /* 14/12 (Word factures L15) : ses chantiers pas encore rattachés à une affaire : au moins les heures */
      var moiId = D.moi.id, libres = (D.sansAffaire || []).filter(function (x) { return (x.pointes || []).indexOf(moiId) >= 0 || x.chef === moiId || x.cond === moiId; });
      if (libres.length) { h += '<div class="af-carte" style="margin:8px 0"><b>Tes chantiers sans affaire</b> <span class="af-sec">— les heures pointées ; le compte complet (achats, facturé, marge) arrive quand le bureau rattache le chantier à son affaire</span><table class="af-table" style="margin-top:6px"><tbody>' +
        libres.map(function (x) { return '<tr><td>' + AF.esc(x.nom) + '</td><td class="n">' + C.nb(x.h) + ' h</td></tr>'; }).join('') + '</tbody></table></div>'; }
    }
    var sa = (D.sansAffaire || []).filter(function (x) { return !x.agence || AF.dansAgence(x.agence); }); /* appli : calculé par l'adaptateur (chantiers avec des heures, sans affaire) */
    if (AF.peut('parametres') && sa.length) {
      h += '<div class="tr-alerte tr-alerte--attention">' + AF.ico('attention', 24) + '<div class="tr-alerte__corps"><span class="tr-alerte__titre">' + sa.length + ' chantier' + (sa.length > 1 ? 's' : '') + ' de Tracé sans affaire</span>' +
        '<span class="tr-alerte__texte">' + (sa.length === 1 ? '« ' + AF.esc(sa[0].nom) + ' » a des heures pointées mais aucune affaire : elles ne vont dans aucun débours.' : sa.map(function (x) { return '« ' + AF.esc(x.nom) + ' » (' + C.nb(x.h) + ' h)'; }).join(', ') + ' : des heures pointées mais aucune affaire, elles ne vont dans aucun débours.') + '</span>' +
        '<div class="tr-alerte__actions">' + AF.btn('Rattacher à une affaire', 'rattacher', { v: 'principal', s: true }) + '</div></div></div>';
    }
    /* les quatre tuiles = les onglets */
    h += '<div class="af-etats" role="tablist" aria-label="État des chantiers">' + C.ETATS4.map(function (x) {
      var L = par[x.id], m = L.reduce(function (s, a) { return s + C.marche(a); }, 0), sous = '';
      if (x.id === 'a_demarrer') { sous = C.eur(m) + ' de marchés'; }
      else if (x.id === 'en_cours') { var pr = L.reduce(function (s, a) { return s + C.cumul(a.code, null).prod; }, 0); sous = C.pct(m ? pr / m : null) + ' produit · ' + C.eur(m); }
      else if (x.id === 'finalisation') { var rg = C.rgAFacturer().filter(function (r) { return L.indexOf(r.a) >= 0; }).reduce(function (s, r) { return s + r.reste; }, 0); sous = rg ? C.eur(rg) + ' de RG à libérer' : 'reste ' + C.eur(L.reduce(function (s, a) { return s + Math.max(0, C.marche(a) - C.cumul(a.code, null).fact); }, 0)) + ' à facturer'; }
      else { var pf = 0, df = 0; L.forEach(function (a) { var c = C.compte(a.code, per); pf += c.cumul.prod; df += c.debours.total; }); sous = 'marge ' + C.pct(pf ? (pf - df) / pf : null); }
      return '<button type="button" role="tab" class="af-etat af-etat--' + x.id + '" data-act="onglet" data-k="repOnglet" data-v="' + x.id + '" aria-selected="' + (e.repOnglet === x.id) + '"><span class="af-etat__nom">' + x.nom + '</span><b class="af-etat__n">' + L.length + '</b><span class="af-etat__sous">' + sous + '</span></button>';
    }).join('') + '</div>';
    h += '<div class="af-filtres"><label class="af-cherche"><input type="search" data-chg="repQ" value="' + AF.esc(e.repQ || '') + '" placeholder="Chercher un chantier, un client, un n°" aria-label="Chercher un chantier"></label>';
    if (AF.persona().role === 'direction' || AF.persona().role === 'fact') {
      var cas = []; vis.forEach(function (a) { if (a.ca && cas.indexOf(a.ca) < 0) { cas.push(a.ca); } }); /* appli : les chargés d'affaires des affaires visibles */
      h += '<label>Chargé d\'affaires <select data-chg="repCA"><option value="">Tous</option>' + cas.map(function (id) { return '<option value="' + AF.esc(id) + '"' + (e.repCA === id ? ' selected' : '') + '>' + AF.esc(AF.nomPers(id)) + '</option>'; }).join('') + '</select></label>';
    }
    h += '</div>';
    var et = e.repOnglet, L = par[et].filter(trouve), tot = { n: 0, m: 0, fact: 0, prod: 0, deb: 0, h: 0, af: 0, reste: 0, rg: 0 };
    var corps = L.map(function (a) { return ligne(et, a, per, tot); }).join('');
    h += '<p class="af-note" style="margin:0 0 8px">' + AIDE[et] + '</p>';
    h += '<div class="af-tabwrap"><table class="af-table af-rep af-rep--' + et + '"><thead><tr>' + COLS[et].map(function (t) { return '<th' + (NUM[t] ? ' class="n"' : '') + '>' + t + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (L.length ? corps : '<tr><td colspan="' + COLS[et].length + '" class="af-vide">' + (q ? 'Aucun chantier ne correspond à « ' + AF.esc(e.repQ) + ' ».' : VIDE[et]) + '</td></tr>') + '</tbody>' +
      (L.length > 1 ? '<tfoot>' + pied(et, tot) + '</tfoot>' : '') + '</table></div>';
    if (et === 'en_cours' && internes.length) {
      h += '<h3 style="margin:8px 0 0">Affaires internes de l\'agence</h3><div class="af-tabwrap"><table class="af-table"><thead><tr><th>Affaire</th><th>Type</th><th class="n">Heures</th><th class="n">Débours</th><th>Où ça va</th></tr></thead><tbody>' +
        internes.filter(trouve).map(function (a) {
          var d = C.debours(a.code, per), ou = { sav: 'Somme des chantiers (coût sans produit)', depot: 'Hors chantier : heures non provisionnées, 0 € au débours', sinistre: 'Réel de la banque sinistre (hors somme des chantiers)' }[a.type];
          return '<tr class="af-clic" data-act="affaire" data-code="' + a.code + '"><td><span class="af-code">' + a.code + '</span><br><b>' + AF.esc(a.nom) + '</b></td><td>' + { sav: 'SAV / garantie', depot: 'Dépôt / atelier', sinistre: 'Sinistre' }[a.type] + '</td><td class="n">' + C.nb(d.heures) + ' h</td><td class="n">' + C.eur(d.total) + '</td><td class="af-sec">' + ou + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return h + '</div>';
  };
  /* la recherche : « change » part au départ du champ (blur) — redessiner tout de suite retirerait le champ pendant son propre blur : au tour suivant */
  AF.actions.chg_repQ = function (el) { AF.etat.repQ = el.value; setTimeout(function () { AF.render(); }, 0); };
  /* appli (lot A) : le rattachement se fait dans Commerce → affaire → Chantiers liés ; l'écran dédié arrive avec le lot C */
  AF.actions.rattacher = function () { if (D.app && D.app.tabgo) { D.app.tabgo('commerce'); } AF.message('Rattache le chantier dans Commerce → l\'affaire → Chantiers liés.'); };

  /* ---------- RG à facturer ---------- */
  AF.pages.rg = function () {
    var l = C.rgAFacturer().filter(function (x) { return AF.visible(x.a) && AF.dansAgence(x.a.agence); });
    var h = '<div class="af-page"><div class="af-titre"><h1>RG à facturer</h1><span class="af-sous">Retenues de garantie gardées par les clients</span></div>';
    var tot = l.reduce(function (s, x) { return s + x.reste; }, 0), echu = l.filter(function (x) { return x.echue; });
    h += '<div class="af-kpis"><div class="af-kpi"><span>RG retenues</span><b>' + C.eur(tot) + '</b><small>' + l.length + ' affaires</small></div><div class="af-kpi af-kpi--bloque"><span>Échues, à facturer</span><b>' + C.eur(echu.reduce(function (s, x) { return s + x.reste; }, 0)) + '</b><small>' + echu.length + ' affaire(s)</small></div></div>';
    h += '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>Affaire</th><th class="n">RG retenue</th><th class="n">Déjà libérée</th><th class="n">Reste</th><th>Réception</th><th>Échéance</th><th>État</th><th></th></tr></thead><tbody>' +
      (l.length ? l.map(function (x) {
        var etat = x.echue ? AF.pastille('bloque', 'Échue · à facturer') : (x.echeance ? AF.pastille('en-cours', 'Échéance le ' + C.date(x.echeance)) : AF.pastille('info', 'Chantier en cours'));
        return '<tr><td><span class="af-code">' + x.a.code + '</span><br><b>' + AF.esc(x.a.nom) + '</b></td><td class="n">' + C.eur(x.retenue) + '</td><td class="n">' + C.eur(x.liberee) + '</td><td class="n"><b>' + C.eur(x.reste) + '</b></td><td>' + C.date(x.reception) + '</td><td>' + C.date(x.echeance) + '</td><td>' + etat + '</td><td>' +
          (AF.peut('facture') && x.reception ? AF.btn('Saisir la facture de RG', 'factureRG', { s: true, d: { code: x.a.code, m: x.reste } }) : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="8" class="af-vide">Aucune RG retenue.</td></tr>') + '</tbody></table></div>' +
      '<p class="af-note">Échéance = réception + 1 an. Quand la facture de libération est saisie et que le facturé atteint 100 % du marché, l\'appli propose de passer l\'affaire en Terminé. Les affaires sous caution bancaire n\'ont pas de RG.</p></div>';
    return h;
  };
  AF.actions.factureRG = function (el) { AF.ouvrirFacture(el.dataset.code, { type: 'liberationRG', fact: Number(el.dataset.m) }); };
})();
