/* Tracé Affaire — ui_achats.js (10/12, lot F) : FACTURES FOURNISSEURS.
   Ethan (10/12) : « il faut pouvoir créer un rapprochement entre les factures reçues et un bon de commande fait, attribuer les factures à quelque chose toujours,
   parce que pour se contrôler on va importer les comptes comme je fais actuellement avec mes débours ».
   La compta importe son export (grand-livre analytique ou journal des achats, Excel ou CSV). Chaque ligne d'achat finit attribuée : à un bon de commande
   (rapprochement : le bon prend le montant facturé), à un chantier sans bon, aux frais généraux de l'agence, ou écartée (paie, intérim, note de frais déjà
   comptée…). L'appli propose (n° de bon, fournisseur + montant, section retenue, compte « toujours FG »), la compta valide. Objectif : « À attribuer » = 0
   à la clôture du mois. Données : affaire_donnees.js (AFD.cpt, AFD.ecrire.cptImport / cptAttribuer / cptSection / cptAnnulerImport). */
(function () {
  var AF = window.AF, C = window.AFC, D = window.AFD;
  var IMP = null, CHG = false;
  var FILTRES = [['a_attribuer', 'À attribuer'], ['sures', 'Sûres'], ['verifier', 'À vérifier'], ['bc', 'Sur un bon'], ['ch', 'Chantier sans bon'], ['fg', 'FG agence'], ['ign', 'Écartées'], ['toutes', 'Toutes']];
  function coche(id, on, html, extra) { return '<label class="af-coche"><input type="checkbox"' + (id ? ' id="' + id + '"' : '') + (extra || '') + (on ? ' checked' : '') + '><span>' + html + '</span></label>'; }
  function kpi(t, ht, n, cl) { return '<div class="af-kpi' + (cl ? ' ' + cl : '') + '"><span>' + t + '</span><b>' + C.eur(ht) + '</b><small>' + C.nb(n) + ' ligne' + (n > 1 ? 's' : '') + '</small></div>'; }

  function etat() { var e = AF.etat; if (!e.cptF) { e.cptF = 'a_attribuer'; } if (e.cptMois == null) { e.cptMois = ''; } if (e.cptQ == null) { e.cptQ = ''; } if (!e.cptMax) { e.cptMax = 200; } return e; }
  function ch(site) { return (D.chantiers || []).find(function (c) { return c.id === site; }) || null; }
  function aff(code) { return code ? D.affaires.find(function (a) { return a.code === code; }) || null : null; }
  function natNom(id) { var n = D.natures.find(function (x) { return x.id === id; }); return n ? n.nom : (id || '—'); }
  function agNom(id) { var g = D.agences.find(function (x) { return x.id === id; }); return g ? g.nom : (id || '—'); }
  function e2(n) { return C.eur(n, true); }
  function ligne(id) { return (D.cpt || []).find(function (l) { return l.id === id; }) || null; }
  function att(p) { if (!p) { return null; } var a = Object.assign({}, p); delete a.sur; delete a.pourquoi; return a; }

  /* texte d'une attribution (faite ou proposée) */
  function attTexte(a) {
    if (!a) { return ''; }
    if (a.t === 'bc') { var b = C.bc(a.bc), c = b && b.site ? ch(b.site) : null; return 'Bon <b>' + AF.esc(a.bc) + '</b>' + (b ? ' · ' + AF.esc(b.objet || b.fournisseur || '') : ' <span class="af-neg">(bon introuvable)</span>') + (c ? ' · ' + AF.esc(c.nom) : (b && b.a ? ' · ' + b.a : '')) + (a.solde ? ' · <i>dernière facture</i>' : ''); }
    if (a.t === 'ch') { var c2 = a.site ? ch(a.site) : null, af = aff(a.a || (c2 && c2.a)); return 'Chantier <b>' + AF.esc(c2 ? c2.nom : (af ? af.nom : '—')) + '</b>' + (af ? ' · ' + af.code : ' · <span class="af-neg">sans affaire</span>') + ' · ' + AF.esc(natNom(a.nature)); }
    if (a.t === 'fg') { return 'Frais généraux <b>' + AF.esc(agNom(a.ag)) + '</b> · ' + AF.esc(natNom(a.nature)); }
    if (a.t === 'ign') { return 'Écartée : ' + AF.esc(C.motifNom(a.motif)); }
    return '';
  }
  function cherche(l, q, qn) {
    if (isFinite(qn) && qn > 0 && Math.abs(Math.abs(l.ht) - qn) < 0.5) { return true; }
    var a = l.att || {}, c = a.site ? ch(a.site) : null;
    return C.normTiers([l.piece, l.tiers, l.lib, l.compte, l.section, l.ref, a.bc, a.a, c && c.nom, String(l.ht).replace('.', ',')].join(' ')).indexOf(q) >= 0;
  }
  function montantSaisi(s) { var v = String(s || '').replace(/[\s  €]/g, '').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(v) ? Math.abs(+v) : NaN; }
  /* lignes de l'agence, du mois et de la recherche (avant le filtre d'état) */
  function vue() {
    var e = etat(), q = C.normTiers(e.cptQ), qn = montantSaisi(e.cptQ);
    return (D.cpt || []).filter(function (l) {
      var ag = C.cptAg(l);
      if (ag && !AF.dansAgence(ag)) { return false; }
      if (e.cptMois && l.date.slice(0, 7) !== e.cptMois) { return false; }
      return !q || cherche(l, q, qn);
    });
  }
  function classe(l, p) { if (l.att) { return l.att.t; } return p ? (p.sur ? 'sures' : 'verifier') : 'a_attribuer'; }
  function garde(f, l, p) {
    if (f === 'toutes') { return true; }
    if (f === 'a_attribuer') { return !l.att; }
    if (f === 'sures') { return !l.att && p && p.sur; }
    if (f === 'verifier') { return !l.att && p && !p.sur; }
    return l.att && l.att.t === f;
  }

  AF.pages.factures = function () {
    if (!AF.onglet('factures')) { return '<div class="af-carte af-vide">Factures fournisseurs : réservé à la compta, à la facturation et à la direction.</div>'; }
    var e = etat();
    var h = '<div class="af-page"><div class="af-titre"><h1>Factures fournisseurs</h1>' + AF.choixAgence();
    if (!D.cptCharge) {
      if (!CHG && D.app && D.app.charger) { CHG = Date.now(); D.app.charger('afcpt'); }
      return h + '</div><div class="af-carte af-vide">Chargement des factures de la compta…' + (CHG && Date.now() - CHG > 8000 ? '<br>' + AF.btn('Réessayer', 'cptRecharger', { s: true }) : '') + '</div></div>';
    }
    var V = vue(), P = {}, k = { n: 0, ht: 0, a: 0, aht: 0, s: 0, sht: 0, bc: 0, bcht: 0, ch: 0, chht: 0, fg: 0, fght: 0, ign: 0, ignht: 0, v: 0 };
    V.forEach(function (l) {
      var p = l.att ? null : C.cptPropose(l); P[l.id] = p;
      k.n++; k.ht += l.ht;
      if (!l.att) { k.a++; k.aht += l.ht; if (p && p.sur) { k.s++; k.sht += l.ht; } else if (p) { k.v++; } return; }
      k[l.att.t]++; k[l.att.t + 'ht'] += l.ht;
    });
    var mois = []; (D.cpt || []).forEach(function (l) { var m = l.date.slice(0, 7); if (mois.indexOf(m) < 0) { mois.push(m); } }); mois.sort().reverse();
    h += '<label class="af-filtres" style="gap:6px"><select data-chg="cptMois" aria-label="Mois"><option value="">Tous les mois</option>' + mois.map(function (m) { return '<option value="' + m + '"' + (m === e.cptMois ? ' selected' : '') + '>' + C.moisNom(m) + '</option>'; }).join('') + '</select></label>' +
      '<div class="af-actions">' + AF.btn('Importer les comptes', 'cptImporter', { v: 'principal', i: 'plus' }) + (V.length ? AF.btn('Copier pour Excel', 'cptCopier', { i: 'plan' }) : '') + '</div></div>';
    h += '<p class="af-note" style="margin:0">Les achats de la compta (export du grand-livre ou du journal des achats). Chaque ligne finit <b>attribuée</b> : à un bon de commande (le bon prend le montant facturé), à un chantier sans bon, aux frais généraux de l\'agence, ou écartée (paie, intérim, note de frais déjà comptée…). À la clôture du mois, « À attribuer » = 0.</p>';
    if (!(D.cpt || []).length) {
      return h + '<div class="af-carte af-vide">Aucune ligne importée. <b>Importer les comptes</b> : l\'export Excel ou CSV de la compta, tel quel ; l\'appli reconnaît les colonnes (date, pièce, fournisseur, libellé, montant ou débit / crédit, compte, section).</div>' + journal() + '</div>';
    }
    h += '<div class="af-kpis">' + kpi('Compta (HT)', k.ht, k.n) + kpi('À attribuer', k.aht, k.a, k.a ? 'af-kpi--bloque' : 'af-kpi--ok') + kpi('Sur un bon', k.bcht, k.bc) + kpi('Chantier sans bon', k.chht, k.ch) + kpi('Frais généraux', k.fght, k.fg) + kpi('Écartées', k.ignht, k.ign) + '</div>';
    /* le contrôle : chaque euro de la compta a une place */
    h += '<p class="af-note" style="margin:0">Contrôle' + (e.cptMois ? ' de ' + C.moisNom(e.cptMois) : '') + ' : compta <b>' + e2(k.ht) + '</b> = bons ' + e2(k.bcht) + ' + chantiers sans bon ' + e2(k.chht) + ' + frais généraux ' + e2(k.fght) + ' + écartées ' + e2(k.ignht) +
      ' + <b' + (k.a ? ' class="af-neg"' : '') + '>à attribuer ' + e2(k.aht) + '</b>.</p>';
    h += '<div class="af-filtres"><div class="af-onglets" role="tablist">' + FILTRES.map(function (f) {
      var n = f[0] === 'a_attribuer' ? k.a : f[0] === 'sures' ? k.s : f[0] === 'verifier' ? k.v : f[0] === 'toutes' ? k.n : k[f[0]];
      return '<button type="button" role="tab" data-act="onglet" data-k="cptF" data-v="' + f[0] + '" aria-selected="' + (e.cptF === f[0]) + '">' + f[1] + (n ? ' <span class="af-badge">' + n + '</span>' : '') + '</button>';
    }).join('') + '</div></div>';
    h += '<div class="af-filtres"><label class="af-cherche"><input type="search" data-chg="cptQ" value="' + AF.esc(e.cptQ) + '" placeholder="Chercher : n° de pièce ou de bon, fournisseur, montant, chantier" aria-label="Chercher une facture"></label>' +
      (k.s ? AF.btn('✓ Valider les ' + k.s + ' propositions sûres', 'cptValiderSures', { v: 'principal' }) : '') + '</div>';
    var L = V.filter(function (l) { return garde(e.cptF, l, P[l.id]); });
    h += '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>Date</th><th>Fournisseur · pièce</th><th>Libellé · compte · section</th><th class="n">HT</th><th>Attribution</th><th></th></tr></thead><tbody>';
    if (!L.length) { h += '<tr><td colspan="6" class="af-vide">' + (e.cptF === 'a_attribuer' ? 'Rien à attribuer ici : tout a sa place.' : 'Aucune ligne.') + '</td></tr>'; }
    L.slice(0, e.cptMax).forEach(function (l) {
      var p = P[l.id], cl = classe(l, p);
      h += '<tr data-cpt="' + AF.esc(l.id) + '"><td>' + C.date(l.date) + '</td><td><b>' + AF.esc(l.tiers || '—') + '</b>' + (l.piece ? '<br><span class="af-sec">' + AF.esc(l.piece) + '</span>' : '') + '</td>' +
        '<td>' + AF.esc(l.lib || '—') + '<br><span class="af-sec">' + AF.esc([l.compte, l.section].filter(Boolean).join(' · ') || '—') + '</span></td><td class="n">' + e2(l.ht) + '</td><td style="min-width:220px">';
      if (l.att) {
        h += AF.pastille(l.att.t === 'ign' ? 'horsligne' : 'ok', l.att.t === 'bc' ? 'Rapprochée' : l.att.t === 'ign' ? 'Écartée' : 'Attribuée') + '<br>' + attTexte(l.att) + '<br><span class="af-sec">' + AF.esc(l.att.par || '') + (l.att.le ? ' · ' + C.date(String(l.att.le).slice(0, 10)) : '') + '</span>';
      } else if (p) {
        h += AF.pastille(p.sur ? 'en-cours' : 'a-valider', p.sur ? 'Proposée' : 'À vérifier') + '<br>' + attTexte(p) + '<br><span class="af-sec">' + AF.esc(p.pourquoi) + '</span>';
      } else { h += AF.pastille('bloque', 'À attribuer'); }
      h += '</td><td style="white-space:nowrap">' + (l.att ? AF.btn('Changer', 'cptChoisir', { s: true, d: { id: l.id } }) :
        (p ? AF.btn('✓ Valider', 'cptValider', { s: true, v: cl === 'sures' ? 'principal' : 'secondaire', d: { id: l.id } }) + ' ' + AF.btn('Choisir…', 'cptChoisir', { s: true, d: { id: l.id } }) : AF.btn('Attribuer…', 'cptChoisir', { s: true, v: 'principal', d: { id: l.id } }))) + '</td></tr>';
    });
    h += '</tbody></table></div>';
    if (L.length > e.cptMax) { h += '<div class="af-filtres">' + AF.btn('Afficher les ' + Math.min(200, L.length - e.cptMax) + ' suivantes (' + (L.length - e.cptMax) + ' restantes)', 'cptPlus', { s: true }) + '</div>'; }
    h += sections() + journal() + '</div>';
    return h;
  };

  /* sections de la compta retenues (section → chantier, frais généraux ou écartée) */
  function sections() {
    var S = D.cptSections || {}, ks = Object.keys(S).sort();
    if (!ks.length) { return '<p class="af-note">Astuce : en attribuant une ligne qui a une section analytique, coche « Retenir pour la section » — ses prochaines lignes seront proposées pareil.</p>'; }
    return '<details class="af-carte" style="margin-top:12px"><summary><b>Sections retenues (' + ks.length + ')</b> <span class="af-sec">— leurs lignes sont proposées toutes seules</span></summary><table class="af-table" style="margin-top:8px"><tbody>' +
      ks.map(function (k) { var s = S[k], a = s.t === 'a' ? { t: 'ch', a: s.a, site: s.site, nature: '' } : s.t === 'fg' ? { t: 'fg', ag: s.ag, nature: '' } : { t: 'ign', motif: s.motif };
        return '<tr><td><span class="af-code">' + AF.esc(s.nom || k) + '</span></td><td>' + attTexte(a).replace(/ · (<span class="af-neg">)?[^·]*$/, '') + '</td><td>' + AF.btn('Oublier', 'cptSecOublier', { s: true, v: 'discret', d: { k: s.nom || k } }) + '</td></tr>'; }).join('') + '</tbody></table></details>';
  }
  /* derniers imports (annulables) */
  function journal() {
    var J = (D.cptImports || []).slice(0, 8);
    if (!J.length) { return ''; }
    return '<details class="af-carte" style="margin-top:12px"><summary><b>Derniers imports</b></summary><table class="af-table" style="margin-top:8px"><tbody>' + J.map(function (j) {
      return '<tr><td>' + C.date(String(j.at || '').slice(0, 10)) + '</td><td>' + AF.esc(j.fichier || '—') + '<br><span class="af-sec">' + AF.esc(j.par || '') + ' · ' + AF.esc(agNom(j.ag)) + '</span></td><td class="n">' + C.nb(j.n) + ' lignes<br>' + C.eur(j.ht) + '</td><td>' +
        (j.annule ? '<span class="af-sec">Annulé le ' + C.date(String(j.annule).slice(0, 10)) + '</span>' : AF.btn('Annuler cet import', 'cptAnnuler', { s: true, v: 'discret', d: { imp: j.imp } })) + '</td></tr>';
    }).join('') + '</tbody></table></details>';
  }

  /* ---------- attribuer ---------- */
  AF.actions.cptValider = function (el) {
    var l = ligne(el.dataset.id); if (!l) { return; }
    var p = C.cptPropose(l); if (!p) { AF.actions.cptChoisir(el); return; }
    D.ecrire.cptAttribuer(l.id, att(p), D.moi.nom); AF.render();
  };
  AF.actions.cptValiderSures = function () {
    var n = 0; vue().forEach(function (l) { if (l.att) { return; } var p = C.cptPropose(l); if (p && p.sur) { D.ecrire.cptAttribuer(l.id, att(p), D.moi.nom); n++; } });
    AF.message(n + ' ligne' + (n > 1 ? 's' : '') + ' attribuée' + (n > 1 ? 's' : '') + '.'); AF.render();
  };
  function opt(v, t, sel) { return '<option value="' + AF.esc(v) + '"' + (sel ? ' selected' : '') + '>' + AF.esc(t) + '</option>'; }
  function agBc(b) { var af = aff(b.a); if (af) { return af.agence; } var c = b.site ? ch(b.site) : null; return c ? c.secteur : ''; }
  AF.actions.cptChoisir = function (el) {
    var l = ligne(el.dataset.id); if (!l) { return; }
    var a = l.att || C.cptPropose(l) || {}, natC = C.natureDuCompte(l.compte), sec = l.section ? C.section(l.section) : null;
    var corps = '<p class="af-sec" style="margin-top:0">' + C.date(l.date) + (l.piece ? ' · pièce ' + AF.esc(l.piece) : '') + ' · <b>' + e2(l.ht) + ' HT</b></p>' +
      '<div class="af-carte" style="margin-bottom:12px"><b>' + AF.esc(l.tiers || '—') + '</b><br>' + AF.esc(l.lib || '—') + '<br><span class="af-sec">Compte ' + AF.esc(l.compte || '—') + (l.section ? ' · section ' + AF.esc(l.section) : '') + (l.ref ? ' · réf. ' + AF.esc(l.ref) : '') + '</span>' +
      (l.att ? '<br>' + AF.pastille('ok', 'Aujourd\'hui') + ' ' + attTexte(l.att) : (a.t ? '<br>' + AF.pastille(a.sur ? 'en-cours' : 'a-valider', 'Proposé') + ' ' + attTexte(a) + ' <span class="af-sec">(' + AF.esc(a.pourquoi || '') + ')</span>' : '')) + '</div>';
    /* 1. bon de commande : même fournisseur d'abord */
    var bcs = (D.bdc || []).filter(function (b) { return ['brouillon', 'a_valider', 'refusee', 'annulee'].indexOf(b.etat) < 0 || (a.t === 'bc' && a.bc === b.num); });
    var memes = bcs.filter(function (b) { return C.memeTiers(b.fournisseur, l.tiers) || C.memeTiers(b.fournisseur, l.lib); });
    var autres = bcs.filter(function (b) { return memes.indexOf(b) < 0 && (AF.dansAgence(agBc(b)) || (a.t === 'bc' && a.bc === b.num)); }).sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }).slice(0, 300);
    var selBc = a.t === 'bc' ? a.bc : (memes[0] && memes[0].num);
    var libBc = function (b) { var c = b.site ? ch(b.site) : null; return b.num + ' · ' + (b.fournisseur || '—') + ' · ' + String(b.objet || '').slice(0, 40) + (c ? ' · ' + c.nom : '') + ' · ' + C.eur(b.ht) + (b.factHt ? ' (facturé ' + C.eur(b.factHt) + ')' : ''); };
    corps += '<span class="af-large" hidden></span><div class="af-choix' + (a.t === 'bc' ? ' af-choix--prop' : '') + '"><h3>1. Un bon de commande <span class="af-sec">— rapprochement</span></h3>' + (bcs.length ? '<div class="af-champ"><select id="cpt-bc" aria-label="Bon de commande">' + (selBc ? '' : opt('', '— choisir un bon —', true)) +
      (memes.length ? '<optgroup label="Même fournisseur">' + memes.map(function (b) { return opt(b.num, libBc(b), b.num === selBc); }).join('') + '</optgroup>' : '') +
      (autres.length ? '<optgroup label="Autres bons' + (AF.etat.agence === '*' ? '' : ' de l\'agence') + '">' + autres.map(function (b) { return opt(b.num, libBc(b), b.num === selBc); }).join('') + '</optgroup>' : '') + '</select></div>' +
      coche('cpt-solde', a.t === 'bc' && a.solde, 'Dernière facture de ce bon : il passe « Facturé » et le débours prend le facturé, même s\'il reste un écart') +
      '<div>' + AF.btn('Rattacher au bon', 'cptBc', { v: a.t === 'bc' ? 'principal' : 'secondaire', s: true, d: { id: l.id } }) + '</div>' : '<p class="af-sec">Aucun bon de commande envoyé.</p>') + '</div>';
    /* 2. chantier sans bon */
    var chs = (D.chantiers || []).filter(function (c) { return AF.dansAgence(c.secteur) || (a.site === c.id); }).sort(function (x, y) { return String(x.nom).localeCompare(String(y.nom), 'fr'); });
    var affSans = D.affaires.filter(function (x) { return !x.sites.length && AF.dansAgence(x.agence); });
    var selCh = a.t === 'ch' ? (a.site || (a.a ? 'a:' + a.a : '')) : (sec && sec.t === 'a' ? (sec.site || 'a:' + sec.a) : '');
    var natsCh = D.natures.filter(function (n) { return !n.fg; }), selNatCh = a.t === 'ch' && a.nature ? a.nature : (natC && !natC.fg ? natC.id : 'divers');
    corps += '<div class="af-choix' + (a.t === 'ch' ? ' af-choix--prop' : '') + '"><h3>2. Un chantier, sans bon</h3><div class="af-grille"><div class="af-champ"><select id="cpt-ch" aria-label="Chantier">' + opt('', '— choisir un chantier —', !selCh) +
      chs.map(function (c) { return opt(c.id, c.nom + (c.a ? ' · ' + c.a : ' · sans affaire'), c.id === selCh); }).join('') + affSans.map(function (x) { return opt('a:' + x.code, x.code + ' · ' + x.nom + ' (affaire sans chantier)', 'a:' + x.code === selCh); }).join('') + '</select></div>' +
      '<div class="af-champ"><select id="cpt-natch" aria-label="Nature">' + natsCh.map(function (n) { return opt(n.id, n.nom, n.id === selNatCh); }).join('') + '</select></div></div>' +
      '<div>' + AF.btn('Mettre au chantier', 'cptCh', { v: a.t === 'ch' ? 'principal' : 'secondaire', s: true, d: { id: l.id } }) + '</div></div>';
    /* 3. frais généraux */
    var selAg = a.t === 'fg' ? a.ag : (l.ag || (AF.etat.agence !== '*' ? AF.etat.agence : '')), selNatFg = a.t === 'fg' && a.nature ? a.nature : (natC ? natC.id : 'divers');
    var natsFg = D.natures.filter(function (n) { return n.fg; }).concat(D.natures.filter(function (n) { return !n.fg; }));
    corps += '<div class="af-choix' + (a.t === 'fg' ? ' af-choix--prop' : '') + '"><h3>3. Les frais généraux de l\'agence</h3><div class="af-grille"><div class="af-champ"><select id="cpt-ag" aria-label="Agence">' + D.agences.map(function (g) { return opt(g.id, g.nom, g.id === selAg); }).join('') + '</select></div>' +
      '<div class="af-champ"><select id="cpt-natfg" aria-label="Nature">' + natsFg.map(function (n) { return opt(n.id, n.nom + (n.fg ? ' (toujours FG)' : ''), n.id === selNatFg); }).join('') + '</select></div></div>' +
      '<div>' + AF.btn('Mettre en frais généraux', 'cptFg', { v: a.t === 'fg' ? 'principal' : 'secondaire', s: true, d: { id: l.id } }) + '</div></div>';
    /* 4. écarter */
    corps += '<div class="af-choix' + (a.t === 'ign' ? ' af-choix--prop' : '') + '"><h3>4. Pas un achat du chantier</h3><div class="af-champ"><select id="cpt-motif" aria-label="Motif">' + C.MOTIFS_IGN.map(function (m) { return opt(m[0], m[1], a.t === 'ign' && a.motif === m[0]); }).join('') + '</select></div>' +
      '<div>' + AF.btn('Écarter', 'cptIgn', { v: a.t === 'ign' ? 'principal' : 'secondaire', s: true, d: { id: l.id } }) + '</div></div>';
    if (l.section) {
      corps += '<div style="margin-top:12px">' + coche('cpt-sec', !sec, 'Retenir pour la section <b>' + AF.esc(l.section) + '</b> : ses prochaines lignes seront proposées pareil (chantier, frais généraux ou écartée' + (sec ? ' — aujourd\'hui : ' + AF.esc(sec.t === 'a' ? 'affaire ' + (sec.a || '') : sec.t === 'fg' ? 'FG ' + agNom(sec.ag) : C.motifNom(sec.motif)) : '') + ')') + '</div>';
    }
    AF.ouvrir('Attribuer la ligne', corps, l.att ? AF.btn('Remettre « à attribuer »', 'cptDetacher', { v: 'discret', d: { id: l.id } }) : '');
  };
  function retenir(l, map) { var c = document.getElementById('cpt-sec'); if (l && l.section && c && c.checked) { D.ecrire.cptSection(l.section, map); } }
  function fin(l, a, msg) { D.ecrire.cptAttribuer(l.id, a, D.moi.nom); AF.fermer(); AF.message(msg); AF.render(); }
  AF.actions.cptBc = function (el) {
    var l = ligne(el.dataset.id), bc = AF.val('cpt-bc'); if (!l) { return; }
    if (!bc) { AF.message('Choisis le bon de commande.'); return; }
    var s = document.getElementById('cpt-solde');
    fin(l, { t: 'bc', bc: bc, solde: !!(s && s.checked) }, 'Facture rapprochée du bon ' + bc + '.');
  };
  AF.actions.cptCh = function (el) {
    var l = ligne(el.dataset.id), v = AF.val('cpt-ch'); if (!l) { return; }
    if (!v) { AF.message('Choisis le chantier.'); return; }
    var a = v.indexOf('a:') === 0 ? { t: 'ch', a: v.slice(2), site: null } : { t: 'ch', site: v, a: (ch(v) || {}).a || '' };
    a.nature = AF.val('cpt-natch') || 'divers';
    retenir(l, { t: 'a', a: a.a || '', site: a.site || null });
    fin(l, a, 'Facture mise au chantier.');
  };
  AF.actions.cptFg = function (el) {
    var l = ligne(el.dataset.id); if (!l) { return; }
    var a = { t: 'fg', ag: AF.val('cpt-ag'), nature: AF.val('cpt-natfg') || 'divers' };
    retenir(l, { t: 'fg', ag: a.ag });
    fin(l, a, 'Facture mise en frais généraux (' + agNom(a.ag) + ').');
  };
  AF.actions.cptIgn = function (el) {
    var l = ligne(el.dataset.id); if (!l) { return; }
    var a = { t: 'ign', motif: AF.val('cpt-motif') || 'autre' };
    retenir(l, { t: 'ign', motif: a.motif });
    fin(l, a, 'Ligne écartée : ' + C.motifNom(a.motif) + '.');
  };
  AF.actions.cptDetacher = function (el) { var l = ligne(el.dataset.id); if (!l) { return; } fin(l, null, 'Ligne remise « à attribuer ».'); };
  AF.actions.cptSecOublier = function (el) { D.ecrire.cptSection(el.dataset.k, null); AF.message('Section « ' + el.dataset.k + ' » oubliée.'); AF.render(); };
  AF.actions.cptRecharger = function () { CHG = 0; AF.render(); };
  AF.actions.cptPlus = function () { etat().cptMax += 200; AF.render(); };
  AF.actions.cptAnnuler = function (el) {
    var j = (D.cptImports || []).find(function (x) { return x.imp === el.dataset.imp; }); if (!j) { return; }
    var n = (D.cpt || []).filter(function (l) { return l.imp === j.imp; }), na = n.filter(function (l) { return l.att; }).length;
    AF.ouvrir('Annuler l\'import', '<p>Import du ' + C.date(String(j.at).slice(0, 10)) + ' (' + AF.esc(j.fichier || '—') + ') : <b>' + n.length + ' lignes</b> encore là' + (na ? ', dont <b>' + na + ' déjà attribuées</b> (leurs rapprochements et dépenses sont retirés aussi)' : '') + '.</p><p class="af-note">À faire si le fichier était le mauvais ou les colonnes mal reconnues : réimporte ensuite le bon fichier.</p>',
      AF.btn('Annuler l\'import', 'cptAnnulerOk', { v: 'principal', d: { imp: j.imp } }));
  };
  AF.actions.cptAnnulerOk = function (el) { var n = D.ecrire.cptAnnulerImport(el.dataset.imp); AF.fermer(); AF.message(n + ' ligne' + (n > 1 ? 's' : '') + ' retirée' + (n > 1 ? 's' : '') + '.'); AF.render(); };
  AF.actions.cptCopier = function () {
    var e = etat(), L = vue(), t = [['Date', 'Fournisseur', 'Pièce', 'Libellé', 'Compte', 'Section', 'Montant HT', 'Attribution', 'Bon', 'Chantier', 'Affaire', 'Agence', 'Nature', 'Par', 'Le'].join('\t')];
    L.forEach(function (l) {
      var a = l.att || {}, b = a.t === 'bc' ? C.bc(a.bc) : null, c = a.site ? ch(a.site) : (b && b.site ? ch(b.site) : null);
      var quoi = !l.att ? 'À attribuer' : a.t === 'bc' ? 'Bon de commande' : a.t === 'ch' ? 'Chantier sans bon' : a.t === 'fg' ? 'Frais généraux' : 'Écartée : ' + C.motifNom(a.motif);
      t.push([C.date(l.date), l.tiers, l.piece, l.lib, l.compte, l.section, String(l.ht).replace('.', ','), quoi, a.bc || '', c ? c.nom : '', a.a || (b && b.a) || (c && c.a) || '', agNom(C.cptAg(l)), a.nature ? natNom(a.nature) : '', a.par || '', a.le ? C.date(String(a.le).slice(0, 10)) : ''].map(function (x) { return String(x == null ? '' : x).replace(/[\t\n]/g, ' '); }).join('\t'));
    });
    var txt = t.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(function () { AF.message(L.length + ' lignes copiées : colle-les dans Excel.'); }, function () { AF.message('Copie refusée par le navigateur.'); }); }
    else { AF.message('Copie indisponible ici.'); }
    return e;
  };

  /* ---------- importer l'export de la compta ---------- */
  var CHAMPS = [
    { k: 'date', nom: 'Date', ob: true, re: [/^date$/, /^date (de )?(la )?(piece|facture|ecriture|compta|comptable|operation)/, /^date/, /\bdate\b/] },
    { k: 'debit', nom: 'Débit', re: [/^debit/, /\bdebit\b/] },
    { k: 'credit', nom: 'Crédit', re: [/^credit/, /\bcredit\b/] },
    { k: 'ht', nom: 'Montant HT', re: [/montant ht|total ht|^ht$|net ht|hors tax/, /^montant$/, /^montant(?! (ttc|tva))/] },
    { k: 'piece', nom: 'N° de pièce / facture', re: [/^(n|no|num|numero)? ?(de )?piece/, /^(n|no|num|numero) ?(de )?facture|^facture( n| no| numero)?$/, /\bpiece\b/, /^ref(erence)? (piece|facture|fournisseur)|^document|^(n|no) ?doc/] },
    { k: 'compte', nom: 'Compte', re: [/^(n|no|num|numero)? ?(de )?compte( general| comptable| g)?$/, /^compte gen|^cpt( gen(eral)?)?$|^(n|no)? ?cpte$/, /^(n|no)? ?compte(?!.*(tiers|fourn))/] },
    { k: 'tiers', nom: 'Fournisseur', re: [/^fournisseur$|^nom (du )?fournisseur|^raison sociale/, /fournisseur/, /(intitule|nom|libelle).*tiers/, /tiers/] },
    { k: 'lib', nom: 'Libellé', re: [/^libelle( (ecriture|de l ecriture|mouvement|operation))?$/, /^libelle(?!.*(compte|tiers|section|journal))/, /designation|objet|description|^intitule(?!.*(compte|tiers|section|journal))/] },
    { k: 'section', nom: 'Section analytique', re: [/^section/, /analytique|^axe|^code (chantier|affaire|section)|^chantier$|^affaire$/] },
    { k: 'ref', nom: 'Réf. commande', re: [/(n|no|numero)? ?(de )?(bon de )?commande|^bc$|^(n|no) ?bc|^ref(erence)? commande/] }
  ];
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function nTitre(v) { return txt(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function montant(v) {
    var s = String(v == null ? '' : v).replace(/[\s  €]/g, ''); if (!s) { return NaN; }
    var neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s); s = s.replace(/[()]/g, '').replace(/^-|-$/g, '');
    var lc = s.lastIndexOf(','), lp = s.lastIndexOf('.');
    if (lc >= 0 && lp >= 0) { s = lc > lp ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); } else if (lc >= 0) { s = (s.split(',').length > 2) ? s.replace(/,/g, '') : s.replace(',', '.'); }
    if (!/^\d+(\.\d+)?$/.test(s)) { return NaN; }
    return neg ? -Number(s) : Number(s);
  }
  function dateIso(v) {
    var s = txt(v); if (!s) { return ''; }
    var y, m, d, x;
    if (/^\d{5}(\.\d+)?$/.test(s)) { var n = +s; if (n > 20000 && n < 80000) { return new Date(Math.round((Math.floor(n) - 25569) * 864e5)).toISOString().slice(0, 10); } return ''; }
    if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) { y = +x[1]; m = +x[2]; d = +x[3]; }
    else if ((x = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})\b/.exec(s))) { d = +x[1]; m = +x[2]; y = x[3].length === 2 ? 2000 + +x[3] : +x[3]; }
    else { return ''; }
    if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) { return ''; }
    return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  /* texte collé ou CSV : séparateur deviné (tabulation, point-virgule, virgule), guillemets gérés */
  function lignesTexte(t) {
    t = String(t || '').replace(/\r\n?/g, '\n'); var tete = t.split('\n').slice(0, 5).join('\n');
    var sep = tete.indexOf('\t') >= 0 ? '\t' : ((tete.match(/;/g) || []).length >= (tete.match(/,/g) || []).length / 2 && tete.indexOf(';') >= 0 ? ';' : ',');
    var R = [], row = [], cell = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else { q = false; } } else { cell += c; } continue; }
      if (c === '"' && cell === '') { q = true; } else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); R.push(row); row = []; cell = ''; } else { cell += c; }
    }
    if (cell !== '' || row.length) { row.push(cell); R.push(row); }
    return R.filter(function (r) { return r.some(function (x) { return txt(x); }); });
  }
  function devine(rows) {
    var best = { n: -1, hdr: 0, map: {} };
    rows.slice(0, 25).forEach(function (r, i) {
      var T = r.map(nTitre), map = {}, pris = {}, n = 0;
      CHAMPS.forEach(function (f) {
        map[f.k] = -1;
        for (var z = 0; z < f.re.length && map[f.k] < 0; z++) { for (var j = 0; j < T.length; j++) { if (!pris[j] && T[j] && f.re[z].test(T[j])) { map[f.k] = j; pris[j] = 1; n++; break; } } }
      });
      if ((map.date >= 0 || map.ht >= 0 || map.debit >= 0) && n > best.n) { best = { n: n, hdr: i, map: map }; }
    });
    return best;
  }
  function ouvrirImport() {
    if (!IMP || !IMP.rows) {
      AF.ouvrir('Importer les comptes', '<p style="margin-top:0">L\'export de la compta <b>tel quel</b> : grand-livre analytique ou journal des achats, en Excel (.xlsx) ou CSV. Une ligne déjà importée n\'est jamais doublée : tu peux réimporter un mois complet.</p>' +
        '<div class="af-champ"><label for="cpt-fic">Fichier</label><input type="file" id="cpt-fic" accept=".xlsx,.csv,.txt" data-chg="cptFichier"></div>' +
        '<div class="af-champ"><label for="cpt-colle">Ou colle ici les lignes copiées dans Excel (avec la ligne des titres)</label><textarea id="cpt-colle" rows="5" style="width:100%;font:inherit"></textarea></div>',
        AF.btn('Lire le collage', 'cptColler', { v: 'principal' }));
      return;
    }
    var M = IMP.map, R = IMP.rows, T = R[IMP.hdr] || [], res = construire();
    var cols = '<option value="-1">— aucune —</option>' + T.map(function (t, j) { return '<option value="' + j + '">' + AF.esc((String.fromCharCode(65 + (j % 26)) + (j >= 26 ? String(Math.floor(j / 26)) : '')) + ' · ' + (txt(t) || '(sans titre)')) + '</option>'; }).join('');
    var sel = function (k) { return cols.replace('value="' + M[k] + '"', 'value="' + M[k] + '" selected'); };
    var corps = '<span class="af-large" hidden></span><p class="af-sec" style="margin-top:0">' + AF.esc(IMP.nom) + ' · ' + R.length + ' lignes lues · titres en ligne ' + (IMP.hdr + 1) + '</p>';
    corps += '<div class="af-champ"><label for="cpt-imp-ag">Agence de ces comptes *</label><select id="cpt-imp-ag" data-chg="cptImpAg">' + opt('', '— choisir l\'agence —', !IMP.ag) + D.agences.map(function (g) { return opt(g.id, g.nom, g.id === IMP.ag); }).join('') + '</select></div>';
    corps += '<p class="af-note" style="margin:8px 0 0">Colonnes reconnues : vérifie, corrige si besoin.</p><div class="af-grille">' + ['date', 'piece', 'tiers', 'lib', 'compte', 'section', 'ht', 'debit', 'credit', 'ref'].map(function (k) {
      var f = CHAMPS.find(function (x) { return x.k === k; });
      return '<div class="af-champ"><label for="cpt-m-' + f.k + '">' + f.nom + (f.ob ? ' *' : '') + '</label><select id="cpt-m-' + f.k + '" data-chg="cptMap" data-k="' + f.k + '">' + sel(f.k) + '</select></div>';
    }).join('') + '</div>';
    corps += '<p class="af-note" style="margin:4px 0">Montant : la colonne « Montant HT », sinon débit − crédit (un avoir est négatif).</p>';
    var off = M.compte < 0 && !IMP.ctx ? ' disabled' : '';
    corps += coche('', IMP.only6, 'Seulement les comptes d\'achats et de charges (6…)', ' data-chg="cptOpt" data-k="only6"' + off) +
      coche('', IMP.sansPaie, 'Laisser de côté la paie et l\'intérim (64…, 621…) : déjà comptés par les heures pointées', ' data-chg="cptOpt" data-k="sansPaie"' + off);
    var c = res.cote, cote = [];
    if (c.hors6) { cote.push(c.hors6 + ' hors comptes 6'); } if (c.paie) { cote.push(c.paie + ' de paie / intérim (' + C.eur(c.paieHt) + ')'); } if (c.vide) { cote.push(c.vide + ' sans date ou sans montant (titres, totaux)'); }
    var tot = res.lignes.reduce(function (s, l) { return s + l.ht; }, 0);
    corps += '<div class="tr-alerte tr-alerte--' + (res.lignes.length ? 'info' : 'attention') + '" style="margin:8px 0"><div class="tr-alerte__corps"><span class="tr-alerte__titre">' + res.lignes.length + ' ligne' + (res.lignes.length > 1 ? 's' : '') + ' à importer · ' + e2(tot) + ' HT</span><span class="tr-alerte__texte">' + (cote.length ? 'Laissées de côté : ' + cote.join(' · ') + '.' : 'Aucune ligne laissée de côté.') + (M.date < 0 ? ' <b>Choisis la colonne Date.</b>' : '') + (M.ht < 0 && M.debit < 0 && M.credit < 0 ? ' <b>Choisis la colonne du montant (ou débit / crédit).</b>' : '') + '</span></div></div>';
    if (res.lignes.length) {
      corps += '<div class="af-tabwrap"><table class="af-table"><thead><tr><th>Date</th><th>Fournisseur</th><th>Pièce</th><th>Libellé</th><th>Compte</th><th>Section</th><th class="n">HT</th></tr></thead><tbody>' + res.lignes.slice(0, 6).map(function (l) {
        return '<tr><td>' + C.date(l.date) + '</td><td>' + AF.esc(l.tiers || '—') + '</td><td>' + AF.esc(l.piece) + '</td><td>' + AF.esc(String(l.lib).slice(0, 50)) + '</td><td>' + AF.esc(l.compte) + '</td><td>' + AF.esc(l.section) + '</td><td class="n">' + e2(l.ht) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (res.lignes.length > 6 ? '<p class="af-sec">… et ' + (res.lignes.length - 6) + ' autres.</p>' : '');
    }
    AF.ouvrir('Importer les comptes', corps, AF.btn('Importer ' + res.lignes.length + ' lignes', 'cptImportOk', { v: 'principal', off: !res.lignes.length ? 'Aucune ligne à importer' : (!IMP.ag ? 'Choisis l\'agence' : '') }) + ' ' + AF.btn('Autre fichier', 'cptImportRaz', { v: 'discret' }));
  }
  /* les lignes du fichier selon les colonnes choisies */
  function construire() {
    var M = IMP.map, R = IMP.rows.slice(IMP.hdr + 1), out = [], cote = { hors6: 0, paie: 0, paieHt: 0, vide: 0 }, parPiece = {}, ctx = false;
    var cpt = function (r) { return M.compte >= 0 ? txt(r[M.compte]).replace(/\s/g, '') : ''; };
    /* fournisseur manquant sur la ligne d'achat : pris sur la ligne fournisseur (401…) de la même pièce */
    if (M.piece >= 0) { R.forEach(function (r) { var p = txt(r[M.piece]), t = M.tiers >= 0 ? txt(r[M.tiers]) : '', cp = cpt(r); if (!t && /^40/.test(cp) && M.lib >= 0) { t = txt(r[M.lib]); } if (p && t && !/^6/.test(cp) && !parPiece[p]) { parPiece[p] = t; } }); }
    /* grand-livre « par groupes » : le compte et la section en ligne de titre au-dessus de leurs écritures ; la date parfois sur la 1re ligne de la pièce seulement */
    var ctxC = '', ctxS = '', lastD = '', lastP = '';
    R.forEach(function (r) {
      if (!r.some(function (x) { return txt(x); })) { return; }
      var piece = M.piece >= 0 ? txt(r[M.piece]) : '', d = M.date >= 0 ? dateIso(r[M.date]) : '', ht = NaN;
      if (!d && piece && piece === lastP) { d = lastD; }
      if (M.ht >= 0) { ht = montant(r[M.ht]); } else if (M.debit >= 0 || M.credit >= 0) { var de = M.debit >= 0 ? montant(r[M.debit]) : NaN, cr = M.credit >= 0 ? montant(r[M.credit]) : NaN; if (isFinite(de) || isFinite(cr)) { ht = (isFinite(de) ? de : 0) - (isFinite(cr) ? cr : 0); } }
      if (!d || !isFinite(ht) || Math.abs(ht) < 0.005) {
        var t0 = txt(r.find(function (x) { return txt(x); }));
        var mc = M.compte < 0 ? /^(?:compte\s*:?\s*)?(\d{4,12})\b/i.exec(t0) : null; if (mc && !d) { ctxC = mc[1]; ctx = true; }
        var ms = M.section < 0 ? /^section\s*(?:analytique)?\s*:?\s*([A-Za-z0-9][\w\-]*)/i.exec(t0) : null; if (ms) { ctxS = ms[1]; }
        cote.vide++; return;
      }
      lastD = d; lastP = piece;
      var cp = M.compte >= 0 ? cpt(r) : ctxC;
      if (IMP.only6 && cp && !/^6/.test(cp)) { cote.hors6++; return; }
      if (IMP.sansPaie && /^(64|621)/.test(cp)) { cote.paie++; cote.paieHt += ht; return; }
      var tiers = M.tiers >= 0 ? txt(r[M.tiers]) : '';
      if (!tiers && piece && parPiece[piece]) { tiers = parPiece[piece]; }
      out.push({ date: d, piece: piece, tiers: tiers, lib: M.lib >= 0 ? txt(r[M.lib]) : '', ht: Math.round(ht * 100) / 100, compte: cp, section: M.section >= 0 ? txt(r[M.section]) : ctxS, ref: M.ref >= 0 ? txt(r[M.ref]) : '', ag: IMP.ag || '' });
    });
    IMP.ctx = ctx;
    return { lignes: out, cote: cote };
  }
  function lu(nom, rows) {
    if (!rows || !rows.length) { AF.message('Rien à lire dans ' + nom + '.'); return; }
    var g = devine(rows);
    IMP = { nom: nom, rows: rows, hdr: g.hdr, map: g.map, ag: AF.etat.agence && AF.etat.agence !== '*' ? AF.etat.agence : '', only6: false, sansPaie: false };
    construire(); IMP.only6 = IMP.sansPaie = g.map.compte >= 0 || !!IMP.ctx;
    ouvrirImport();
  }
  AF.actions.cptImporter = function () { IMP = null; ouvrirImport(); };
  AF.actions.cptImportRaz = function () { IMP = null; ouvrirImport(); };
  AF.actions.chg_cptFichier = function (el) {
    var f = el.files && el.files[0]; if (!f) { return; }
    if (/\.xls$/i.test(f.name)) { AF.message('Ancien format Excel (.xls) : enregistre-le en .xlsx ou en CSV, puis réessaie.'); return; }
    var p = /\.xlsx$/i.test(f.name) ? D.app.lireTableur(f) : f.arrayBuffer().then(function (b) { var t = new TextDecoder('utf-8').decode(b); if (t.indexOf('�') >= 0) { t = new TextDecoder('windows-1252').decode(b); } return lignesTexte(t); });
    Promise.resolve(p).then(function (rows) { lu(f.name, (rows || []).map(function (r) { return Array.prototype.slice.call(r); })); }, function (e) { console.warn(e); AF.message('Fichier illisible : ' + (e && e.message || e)); });
  };
  AF.actions.cptColler = function () { var t = AF.val('cpt-colle'); if (!t.trim()) { AF.message('Colle d\'abord les lignes (avec la ligne des titres).'); return; } lu('Collage du ' + C.date(D.aujourdhui), lignesTexte(t)); };
  AF.actions.chg_cptMap = function (el) { if (!IMP) { return; } var v = +el.value, k = el.dataset.k; Object.keys(IMP.map).forEach(function (x) { if (x !== k && IMP.map[x] === v && v >= 0) { IMP.map[x] = -1; } }); IMP.map[k] = v; if (k === 'compte') { construire(); IMP.only6 = IMP.sansPaie = v >= 0 || !!IMP.ctx; } ouvrirImport(); };
  AF.actions.chg_cptImpAg = function (el) { if (IMP) { IMP.ag = el.value; ouvrirImport(); } };
  AF.actions.chg_cptOpt = function (el) { if (IMP) { IMP[el.dataset.k] = el.checked; ouvrirImport(); } };
  AF.actions.cptImportOk = function () {
    if (!IMP) { return; }
    if (!IMP.ag) { AF.message('Choisis l\'agence de ces comptes.'); return; }
    var res = construire(); if (!res.lignes.length) { AF.message('Aucune ligne à importer.'); return; }
    var r = D.ecrire.cptImport(res.lignes, { par: D.moi.nom, fichier: IMP.nom, ag: IMP.ag });
    var mois = {}; res.lignes.forEach(function (l) { mois[l.date.slice(0, 7)] = 1; }); var ms = Object.keys(mois).sort();
    IMP = null; AF.fermer();
    AF.etat.cptF = 'a_attribuer'; if (ms.length === 1) { AF.etat.cptMois = ms[0]; }
    AF.message(r.n + ' ligne' + (r.n > 1 ? 's' : '') + ' importée' + (r.n > 1 ? 's' : '') + (r.d ? ' · ' + r.d + ' déjà là (pas doublées)' : '') + '.');
    AF.render();
  };
  /* tests : lecture d'un texte sans passer par la fenêtre */
  AF.cptTest = { lignesTexte: lignesTexte, devine: devine, montant: montant, dateIso: dateIso };
})();
