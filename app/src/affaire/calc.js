/* Tracé Affaire — règles de calcul. Fonctions pures sur les données (window.AFD), sans affichage.
   C'est la partie à reprendre telle quelle dans l'appli (vues SQL ou module JS). Règles : claude/cadrage-module-affaire.md. */
(function () {
  var D = function () { return window.AFD; };
  var C = {};

  /* ---------- Outils ---------- */
  C.aff = function (code) { return D().affaires.find(function (a) { return a.code === code; }); };
  C.pers = function (id) { return D().personnes.find(function (p) { return p.id === id; }); };
  C.nature = function (id) { return D().natures.find(function (n) { return n.id === id; }); };
  C.posteNom = function (id) { var p = D().postes.find(function (x) { return x.id === id; }); return p ? p.nom : id; };
  C.mois = function (date) { return String(date).slice(0, 7); };
  /* Période = { de: 'AAAA-MM' | null, a: 'AAAA-MM', ouverture: bool }. ouverture = inclure les soldes repris avant l'appli. */
  C.periode = function (de, a, ouverture) { return { de: de, a: a, ouverture: !!ouverture }; };
  C.dansPeriode = function (per, mois) { return (!per.de || mois >= per.de) && mois <= per.a; };
  C.marche = function (a) { return (a.lots || []).reduce(function (s, l) { return s + (l.marche || 0); }, 0) + (a.avenants || 0); };
  C.facturable = function (a) { return a.type === 'marche' || a.type === 'regie'; };
  C.pctRG = function (a) { return a.caution ? 0 : (a.pctRG || 0); };
  /* 10/12 (lot F, Ethan : « moi comme le DG je dois tout voir ») : agence « * » = toutes les agences */
  C.inAg = function (x, ag) { return ag === '*' || x === ag; };

  /* ---------- Taux horaires datés ---------- */
  C.grilleAu = function (date) {
    var g = null;
    D().grilles.slice().sort(function (x, y) { return x.effet < y.effet ? -1 : 1; })
      .forEach(function (x) { if (x.effet <= date) { g = x; } });
    return g;
  };
  /* null = poste non valorisé (conducteur, bureau). */
  C.taux = function (poste, date) {
    var g = C.grilleAu(date), p = D().postes.find(function (x) { return x.id === poste; });
    if (!g || !p || p.nonValorise || g.part[poste] == null) { return null; }
    var t = { part: g.part[poste], fgch: g.fgch, fgst: g.fgst, sin: g.sin };
    t.complet = t.part + t.fgch + t.fgst + t.sin;
    return t;
  };
  /* Poste valorisé ce mois-là : le poste appris si la personne est « en apprentissage ». */
  C.posteDuMois = function (pers, mois) {
    var ap = pers.appr;
    if (ap && ap.debut.slice(0, 7) <= mois && ap.fin.slice(0, 7) >= mois) { return { poste: ap.poste, appr: true }; }
    return { poste: pers.poste, appr: false };
  };

  /* ---------- Main-d'œuvre d'un chantier ---------- */
  C.mo = function (code, per) {
    var a = C.aff(code), out = { lignes: [], h: 0, nv: 0, montant: 0, prov: { part: 0, fgch: 0, fgst: 0, sin: 0 }, nonValo: [], horsChantier: a && a.type === 'depot' };
    var idx = {};
    D().heures.forEach(function (e) {
      if (e.a !== code || !C.dansPeriode(per, e.m)) { return; }
      var pers = C.pers(e.p), pm = C.posteDuMois(pers, e.m), t = C.taux(pm.poste, e.m + '-01');
      out.h += e.h; out.nv += e.nv;
      if (!t || out.horsChantier) { out.nonValo.push({ p: e.p, h: e.h, poste: pers.poste, raison: out.horsChantier ? 'Dépôt / atelier : hors chantier' : 'Poste non valorisé (frais généraux)' }); return; }
      var k = pm.poste + (pm.appr ? '/appr' : '');
      var l = idx[k] || (idx[k] = { poste: pm.poste, appr: pm.appr, h: 0, nv: 0, montant: 0, taux: t.complet, gens: {} });
      l.h += e.h; l.nv += e.nv; l.montant += e.h * t.complet; l.gens[e.p] = (l.gens[e.p] || 0) + e.h;
      out.montant += e.h * t.complet;
      out.prov.part += e.h * t.part; out.prov.fgch += e.h * t.fgch; out.prov.fgst += e.h * t.fgst; out.prov.sin += e.h * t.sin;
    });
    var ordre = D().postes.map(function (p) { return p.id; });
    out.lignes = Object.keys(idx).map(function (k) { return idx[k]; })
      .sort(function (x, y) { return ordre.indexOf(x.poste) - ordre.indexOf(y.poste) || (x.appr ? 1 : -1); });
    return out;
  };

  /* ---------- Équipements partagés (planning de Pilotage) ---------- */
  C.equip = function (code, per, avecPrevu) {
    var out = { lignes: [], jours: 0, montant: 0 }, auj = D().aujourdhui;
    D().equipements.forEach(function (eq) {
      var pl = D().planning[eq.id] || {}, j = 0;
      Object.keys(pl).forEach(function (date) {
        if (pl[date] === code && C.dansPeriode(per, C.mois(date)) && (avecPrevu || date <= auj)) { j++; }
      });
      if (j) { out.lignes.push({ eq: eq, jours: j, taux: eq.tauxJour, montant: j * eq.tauxJour }); out.jours += j; out.montant += j * eq.tauxJour; }
    });
    return out;
  };

  /* ---------- Dépenses : règle « toujours FG » ---------- */
  C.versFG = function (d) { var n = C.nature(d.nature); return d.imput === 'fg' || (n && n.fg); };
  C.depenses = function (code, per) {
    var out = { chantier: [], fg: [], alertes: [] };
    D().depenses.forEach(function (d) {
      if (d.a !== code || !C.dansPeriode(per, C.mois(d.date))) { return; }
      (C.versFG(d) ? out.fg : out.chantier).push(d);
      if (d.gd) { out.alertes.push({ d: d, texte: 'Nuit d\'hôtel en note de frais un jour de grand déplacement : l\'hébergement est déjà payé par le taux horaire.' }); }
    });
    return out;
  };

  /* ---------- Débours d'un chantier = MO + équipements + dépenses imputées au chantier (+ soldes repris) ---------- */
  C.debours = function (code, per) {
    var mo = C.mo(code, per), eq = C.equip(code, per), dp = C.depenses(code, per);
    var parNature = {};
    dp.chantier.forEach(function (d) {
      var x = parNature[d.nature] || (parNature[d.nature] = { nature: C.nature(d.nature), lignes: [], total: 0 });
      x.lignes.push(d); x.total += d.ht;
    });
    var ouv = per.ouverture ? (D().soldesOuverture[code] || null) : null;
    var achats = dp.chantier.reduce(function (s, d) { return s + d.ht; }, 0);
    return { mo: mo, equip: eq, dep: dp, parNature: parNature, ouverture: ouv, achats: achats,
      total: mo.montant + eq.montant + achats + (ouv ? ouv.debours : 0), heures: mo.h + (ouv ? ouv.heures : 0) };
  };

  /* ---------- Facturation ---------- */
  C.factures = function (code, per, lot) {
    return D().factures.filter(function (f) { return f.a === code && (!lot || f.lot === lot) && (!per || C.dansPeriode(per, C.mois(f.date))); })
      .sort(function (x, y) { return x.date < y.date ? -1 : 1; });
  };
  C.cumul = function (code, per, lot) {
    var c = { fact: 0, prod: 0, rg: 0, rgLib: 0, acompte: 0, n: 0, derniere: null };
    C.factures(code, per, lot).forEach(function (f) {
      c.fact += f.fact; c.prod += f.prod; c.rg += f.rg || 0; c.n++; c.derniere = f;
      if (f.type === 'liberationRG') { c.rgLib += f.fact; }
      if (f.type === 'acompte') { c.acompte += f.fact; }
    });
    return c;
  };
  /* Aide au calcul du produit : une proposition, jamais écrite toute seule. */
  C.aideProduit = function (type, fact, a) {
    fact = Number(fact) || 0;
    if (type === 'situation') {
      var k = 1 - (a.pctAcompte || 0) / 100 - C.pctRG(a) / 100;
      return k > 0 ? Math.round(fact / k * 100) / 100 : null;
    }
    if (type === 'acompte' || type === 'liberationRG') { return 0; }
    if (type === 'avoir') { return -Math.abs(fact); }
    return fact;
  };
  C.aideRG = function (type, prod, a) { return type === 'situation' ? Math.round(prod * C.pctRG(a)) / 100 : 0; };
  C.typesFacture = [
    { id: 'situation', nom: 'Situation' }, { id: 'acompte', nom: 'Acompte (avance)' }, { id: 'liberationRG', nom: 'Libération de RG' },
    { id: 'regie', nom: 'Régie' }, { id: 'revision', nom: 'Révision de prix' }, { id: 'ts', nom: 'Fourniture complémentaire / TS' }, { id: 'avoir', nom: 'Avoir' }
  ];
  C.typeNom = function (id) { var t = C.typesFacture.find(function (x) { return x.id === id; }); return t ? t.nom : id; };

  /* Avancement donné par Tracé Chantier. */
  C.avancement = function (a) { return a.avancement && a.avancement.total ? a.avancement.fait / a.avancement.total : null; };

  /* ---------- Résultat d'un chantier ---------- */
  C.compte = function (code, per) {
    var a = C.aff(code), c = C.cumul(code, per.ouverture ? C.periode(null, per.a) : per), d = C.debours(code, per);
    return { a: a, cumul: c, debours: d, resultat: c.prod - d.total, marge: c.prod ? (c.prod - d.total) / c.prod : null };
  };

  /* ---------- Cycle de vie ---------- */
  C.statut = function (a) {
    if (a.statut === 'termine') { return 'termine'; }
    if (a.travauxFinis) { return 'travaux_finis'; }
    return 'en_cours';
  };
  /* Terminé = facturé à 100 % du marché + avenants, RG comprise (ou dernière situation si caution). */
  C.proposerTermine = function (a) {
    if (!C.facturable(a) || a.statut === 'termine') { return false; }
    var m = C.marche(a); return m > 0 && C.cumul(a.code, null).fact >= m - 0.5;
  };
  C.rgAFacturer = function () {
    return D().affaires.filter(function (a) { return C.facturable(a) && a.statut !== 'termine' && !a.caution; }).map(function (a) {
      var c = C.cumul(a.code, null), reste = c.rg - c.rgLib, ech = null;
      if (a.travauxFinis) { var d = new Date(a.travauxFinis + 'T12:00:00'); d.setFullYear(d.getFullYear() + 1); ech = d.toISOString().slice(0, 10); }
      return { a: a, retenue: c.rg, liberee: c.rgLib, reste: reste, reception: a.travauxFinis || null, echeance: ech, echue: ech && ech <= D().aujourdhui };
    }).filter(function (x) { return x.reste > 0.5; });
  };

  /* ---------- Tableau d'aide à la facturation ---------- */
  C.cleLot = function (code, lot) { return code + '/' + lot; };
  C.suiviLot = function (mois, cle) { var s = D().suivi[mois] = D().suivi[mois] || {}; return s[cle] = s[cle] || { etapes: {} }; };
  C.etatLigne = function (mois, a, lot) {
    var s = C.suiviLot(mois, C.cleLot(a.code, lot.id)), fs = C.factures(a.code, C.periode(mois, mois), lot.id);
    if (s.rien) { return 'rien'; }
    var n = D().etapes.filter(function (e) { return s.etapes && s.etapes[e.id]; }).length;
    if (fs.length && n >= D().etapes.length - (C.pctRG(a) ? 0 : 1)) { return 'facture'; }
    if (fs.length || n) { return 'en_cours'; }
    return 'a_traiter';
  };
  C.lignesFacturation = function (mois, tous) {
    var per = C.periode(mois, mois), lignes = [];
    D().affaires.forEach(function (a) {
      if (!C.facturable(a) || a.statut === 'termine') { return; }
      var mo = C.mo(a.code, per), fm = C.factures(a.code, per), s = D().suivi[mois] || {};
      var actif = mo.h > 0 || fm.length || a.lots.some(function (l) { return s[C.cleLot(a.code, l.id)]; });
      if (!actif && !tous) { return; }
      var deb = C.debours(a.code, per), cumPrec = C.cumul(a.code, C.periode(null, mois)), av = C.avancement(a);
      a.lots.forEach(function (l, i) {
        var fl = C.factures(a.code, per, l.id), cl = C.cumul(a.code, C.periode(null, mois), l.id);
        lignes.push({ a: a, lot: l, premier: i === 0, nLots: a.lots.length, heures: mo.h, debours: deb.total, factures: fl,
          factMois: fl.reduce(function (s2, f) { return s2 + f.fact; }, 0), prodCumul: cl.prod, marcheLot: l.marche,
          prodAffaire: cumPrec.prod, avancement: av, prodAvancement: av != null ? (C.marche(a)) * av : null,
          etat: C.etatLigne(mois, a, l), suivi: C.suiviLot(mois, C.cleLot(a.code, l.id)) });
      });
    });
    return lignes;
  };

  /* ---------- Compte d'agence ---------- */
  C.typesDansSomme = ['marche', 'regie', 'sav'];
  C.agence = function (ag, per) {
    var lignes = [], tot = { fact: 0, prod: 0, deb: 0, res: 0 }, hors = [];
    D().affaires.forEach(function (a) {
      if (!C.inAg(a.agence, ag)) { return; }
      var c = C.cumul(a.code, per.ouverture ? C.periode(null, per.a) : per), d = C.debours(a.code, per);
      if (!c.n && !d.total) { return; }
      var l = { a: a, fact: c.fact, prod: c.prod, deb: d.total, res: c.prod - d.total };
      if (C.typesDansSomme.indexOf(a.type) < 0) { hors.push(l); return; }
      lignes.push(l); tot.fact += l.fact; tot.prod += l.prod; tot.deb += l.deb; tot.res += l.res;
    });
    return { lignes: lignes, total: tot, hors: hors, banques: C.banques(ag, per) };
  };
  /* Banques : chaque heure valorisée provisionne 4 banques à l'agence du CHANTIER. Réel = grand-livre (MO, FG chantier), appli (sinistre). */
  C.banques = function (ag, per) {
    var prov = { part: 0, fgch: 0, fgst: 0, sin: 0 }, horsCh = 0, moisGL = [], manque = [];
    D().affaires.forEach(function (a) {
      if (!C.inAg(a.agence, ag)) { return; }
      var mo = C.mo(a.code, C.periode(per.de || D().mois[0], per.a));
      if (mo.horsChantier) { horsCh += mo.h; return; }
      ['part', 'fgch', 'fgst', 'sin'].forEach(function (k) { prov[k] += mo.prov[k]; });
    });
    var reel = { part: 0, fgch: 0, fgst: null, sin: 0 }, encadrement = 0;
    D().mois.forEach(function (m) {
      if (!C.dansPeriode(C.periode(per.de || D().mois[0], per.a), m)) { return; }
      var gl = D().grandLivre[m];
      if (gl && C.inAg(gl.agence, ag)) { reel.part += gl.mo - gl.encadrement; reel.fgch += gl.fgch; encadrement += gl.encadrement; moisGL.push(m); } else { manque.push(m); }
    });
    D().affaires.forEach(function (a) { if (C.inAg(a.agence, ag) && a.type === 'sinistre') { reel.sin += C.debours(a.code, C.periode(per.de || D().mois[0], per.a)).total; } });
    return { prov: prov, reel: reel, horsChantier: horsCh, moisGL: moisGL, manque: manque, encadrement: encadrement };
  };

  /* ---------- 10/12 (Ethan : « par chantier via le reporting, mais clair et facile à comprendre : état des chantiers, à démarrer, en cours, en cours de
     finalisation, finalisé ; quand on rentre dans un chantier, les comptes du chantier, le facturé réel, le facturé produit, les heures et dépenses, des comptes
     par mois, les BDC ») — les 4 états se calculent tout seuls :
     · finalisé = Terminé (facturé à 100 %, RG comprise, bascule validée) ;
     · en finalisation = « travaux finis » posé (réception) : reste la RG, les réserves, la dernière facture ;
     · à démarrer = gagnée, rien de pointé, rien de facturé (une commande passée avant le démarrage ne compte pas : c'est la préparation) ;
     · en cours = le reste. */
  C.ETATS4 = [
    { id: 'a_demarrer', nom: 'À démarrer', un: 'À démarrer', pt: 'info' },
    { id: 'en_cours', nom: 'En cours', un: 'En cours', pt: 'en-cours' },
    { id: 'finalisation', nom: 'En finalisation', un: 'En finalisation', pt: 'a-valider' },
    { id: 'finalise', nom: 'Finalisés', un: 'Finalisé', pt: 'ok' }
  ];
  C.activite = function (a) {
    var code = a.code;
    return D().heures.some(function (e) { return e.a === code && e.h > 0; }) || D().factures.some(function (x) { return x.a === code; }) || !!D().soldesOuverture[code];
  };
  C.etat4 = function (a) {
    if (a.statut === 'termine') { return 'finalise'; }
    if (a.travauxFinis) { return 'finalisation'; }
    return C.activite(a) ? 'en_cours' : 'a_demarrer';
  };
  C.etat4Nom = function (id) { var e = C.ETATS4.find(function (x) { return x.id === id; }); return e ? e.un : id; };
  /* Production à l'avancement de Tracé (indicatif) et reste à facturer estimé = ce qui est produit sur le terrain et pas encore passé en facture. */
  C.prodAvancement = function (a) { var av = C.avancement(a); return av == null ? null : C.marche(a) * av; };
  C.aFacturer = function (a) { var p = C.prodAvancement(a); return p == null ? null : p - C.cumul(a.code, null).prod; };
  /* Les comptes du chantier MOIS PAR MOIS : heures, main-d'œuvre, équipements, achats, débours, facturé, produit, résultat (produit − débours), cumul. */
  C.parMois = function (code) {
    var auj = D().aujourdhui, ms = {};
    D().heures.forEach(function (e) { if (e.a === code) { ms[e.m] = 1; } });
    D().depenses.forEach(function (d) { if (d.a === code && d.date) { ms[C.mois(d.date)] = 1; } });
    D().factures.forEach(function (f) { if (f.a === code && f.date) { ms[C.mois(f.date)] = 1; } });
    D().equipements.forEach(function (eq) { var pl = D().planning[eq.id] || {}; Object.keys(pl).forEach(function (j) { if (pl[j] === code && j <= auj) { ms[C.mois(j)] = 1; } }); });
    var cum = 0;
    return Object.keys(ms).filter(function (m) { return /^\d{4}-\d{2}$/.test(m); }).sort().map(function (m) {
      var per = C.periode(m, m), d = C.debours(code, per), c = C.cumul(code, per);
      var x = { m: m, h: d.mo.h, nv: d.mo.nv, mo: d.mo.montant, equip: d.equip.montant, achats: d.achats, deb: d.total, fact: c.fact, prod: c.prod, nFact: c.n };
      x.res = x.prod - x.deb; cum += x.res; x.cumRes = cum; return x;
    });
  };
  /* Dépenses de l'agence hors débours des chantiers : frais généraux saisis dans l'appli (natures « toujours FG », dépenses ou notes de frais imputées aux FG,
     notes de frais hors chantier). Les FG chantier sont aussi provisionnés par chaque heure (dans le coût complet) : on compare les deux. */
  C.agenceDe = function (d) { if (d.ag) { return d.ag; } var a = d.a ? C.aff(d.a) : null; return a ? a.agence : ''; };
  C.fgAgence = function (ag, per) {
    var out = { lignes: [], total: 0, parNature: {} };
    D().depenses.forEach(function (d) {
      if (!C.inAg(C.agenceDe(d), ag) || !d.date || !C.dansPeriode(per, C.mois(d.date))) { return; }
      if (d.a && C.aff(d.a) && !C.versFG(d)) { return; }
      out.lignes.push(d); out.total += d.ht;
      var x = out.parNature[d.nature] || (out.parNature[d.nature] = { nature: C.nature(d.nature) || { id: d.nature, nom: d.nature }, lignes: [], total: 0 });
      x.lignes.push(d); x.total += d.ht;
    });
    return out;
  };
  /* Toutes les dépenses et le CA d'une agence sur la période : chantiers (main-d'œuvre au coût complet, équipements, achats) + frais généraux saisis. */
  C.toutAgence = function (ag, per) {
    var t = { fact: 0, prod: 0, mo: 0, h: 0, equip: 0, achats: 0, provFgch: 0, provFgst: 0, provSin: 0, hHors: 0, sinistre: 0, nCh: 0 };
    D().affaires.forEach(function (a) {
      if (!C.inAg(a.agence, ag)) { return; }
      var d = C.debours(a.code, per), c = C.cumul(a.code, per.ouverture ? C.periode(null, per.a) : per);
      if (a.type === 'depot') { t.hHors += d.mo.h; return; }
      if (a.type === 'sinistre') { t.sinistre += d.total; return; }
      if (!c.n && !d.total) { return; }
      t.nCh++; t.fact += c.fact; t.prod += c.prod; t.mo += d.mo.montant; t.h += d.mo.h; t.equip += d.equip.montant; t.achats += d.achats + (d.ouverture ? d.ouverture.debours : 0);
      t.provFgch += d.mo.prov.fgch; t.provFgst += d.mo.prov.fgst; t.provSin += d.mo.prov.sin;
    });
    var fg = C.fgAgence(ag, per);
    t.fg = fg.total; t.fgDetail = fg; t.debChantiers = t.mo + t.equip + t.achats; t.resChantiers = t.prod - t.debChantiers; t.ecartFg = t.provFgch - t.fg;
    return t;
  };
  /* Bons de commande d'un chantier (adaptateur : D.bdc) */
  C.bdcDe = function (code) { return (D().bdc || []).filter(function (b) { return b.a === code; }).sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }); };

  /* ---------- Formats ---------- */
  var f0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }), f2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  C.eur = function (n, dec) { if (n == null || isNaN(n)) { return '—'; } return (dec || (Math.abs(n) < 100 && n % 1) ? f2.format(n) : f0.format(Math.round(n))) + ' €'; };
  C.nb = function (n) { return n == null ? '—' : f0.format(Math.round(n)); };
  C.pct = function (x) { return x == null || !isFinite(x) ? '—' : f0.format(Math.round(x * 100)) + ' %'; };
  C.date = function (d) { if (!d) { return '—'; } var p = d.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  C.moisNom = function (m) { var p = m.split('-'); return MOIS[+p[1] - 1] + ' ' + p[0]; };

  /* ---------- 10/12 (lot F) : FACTURES FOURNISSEURS — proposition d'attribution d'une ligne importée de la compta ----------
     1. un n° de bon de commande écrit dans la ligne (pièce, libellé, section) → ce bon (sûr) ;
     2. même fournisseur qu'un bon engagé pas encore (tout) facturé, montant à 2 % près de ce qui reste à facturer → ce bon (sûr) ; à 15 % près → ce bon (à vérifier) ;
     3. un code d'affaire ou le nom d'un chantier dans la section ou le libellé → ce chantier, sans bon (à vérifier) ;
     4. un compte de nature « toujours frais généraux » (carburant, gaz, consommables, déchets) → frais généraux (sûr si le compte est exact) ;
     sinon : à attribuer. La compta valide d'un clic ou choisit elle-même ; rien n'est attribué sans elle. */
  var NT = new Map();
  C.normTiers = function (s) { s = String(s || ''); var r = NT.get(s); if (r !== undefined) { return r; } r = normTiers0(s); if (NT.size > 5000) { NT.clear(); } NT.set(s, r); return r; };
  var normTiers0 = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\b(SAS|SARL|SA|SASU|EURL|SNC|ETS|ETABLISSEMENTS|STE|SOCIETE|GROUPE|FRANCE)\b/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); };
  C.memeTiers = function (a, b) { a = C.normTiers(a); b = C.normTiers(b); if (!a || !b) { return false; } if (a === b) { return true; } var c = a.length < b.length ? a : b, l = a.length < b.length ? b : a; return c.length >= 4 && (' ' + l + ' ').indexOf(' ' + c + ' ') >= 0; };
  /* 23/12 : numéros « ELB231226-01 » (initiales, jour, rang du jour) ; les anciens « BC-2612-07 » restent lus */
  C.bcNum = function (txt) { var k = /\b([A-Z]{2,4})[\s\-_]?(\d{6})[\s\-_]?(\d{1,2})\b/i.exec(String(txt || '')); if (k) { return k[1].toUpperCase() + k[2] + '-' + (k[3].length < 2 ? '0' + k[3] : k[3]); } var m = /\bBC[\s\-_]?(\d{2})(\d{2})[\s\-_]?(\d{1,3})\b/i.exec(String(txt || '')); return m ? 'BC-' + m[1] + m[2] + '-' + (m[3].length < 2 ? '0' + m[3] : m[3]) : null; };
  /* bons de commande par numéro (facturé = factures de la compta rattachées, sinon montant saisi) */
  var BCI = { src: null, idx: {} };
  C.bc = function (num) { var L = D().bdc || []; if (BCI.src !== L) { BCI.src = L; BCI.idx = {}; L.forEach(function (b) { BCI.idx[b.num] = b; }); } return BCI.idx[num] || null; };
  C.bcFacture = function (num) { var b = C.bc(num); return b && b.factHt ? b.factHt : 0; };
  C.bcRestant = function (b) { return Math.round((b.ht - C.bcFacture(b.num)) * 100) / 100; };
  C.natureDuCompte = function (compte) { var c = String(compte || '').replace(/\D/g, ''); if (!c) { return null; } var best = null; D().natures.forEach(function (n) { var k = String(n.compte || '').replace(/\D/g, ''); if (k && c.indexOf(k) === 0 && (!best || k.length > String(best.compte).replace(/\D/g, '').length)) { best = n; } }); return best; };
  /* lignes de la compta qui ne sont pas des achats du chantier */
  C.MOTIFS_IGN = [['ndf', 'Note de frais (déjà comptée par l\'appli)'], ['paie', 'Paie (comptée par les heures pointées)'], ['interim', 'Intérim (compté par les heures pointées)'], ['saisie', 'Déjà saisie à la main dans le chantier'], ['interne', 'Pas un achat (virement interne, régularisation, immobilisation…)'], ['autre', 'Autre']];
  C.motifNom = function (m) { var x = C.MOTIFS_IGN.find(function (y) { return y[0] === m; }); return x ? x[1] : (m || 'Écartée'); };
  C.section = function (s) { var k = D().secCle ? D().secCle(s) : String(s || '').toUpperCase(); return k ? (D().cptSections || {})[k] || null : null; };
  /* proposition d'attribution d'une ligne de la compta (sur = à valider en lot ; sinon à vérifier) — dans l'ordre :
     1 n° de bon dans la ligne · 2 paie / intérim · 3 même fournisseur et montant qu'un bon ouvert · 4 section retenue · 5 code d'affaire ou nom de chantier dans la ligne ·
     6 compte « toujours FG » · 7 note de frais */
  C.cptPropose = function (l) {
    var bcs = D().bdc || [], txt = [l.piece, l.lib, l.section, l.ref].join(' ');
    var n = C.bcNum(txt), b = n ? C.bc(n) : null;
    if (b) { return { t: 'bc', bc: b.num, sur: true, pourquoi: 'n° de bon dans la ligne' }; }
    var cp = String(l.compte || '').replace(/\D/g, '');
    if (/^64/.test(cp)) { return { t: 'ign', motif: 'paie', sur: true, pourquoi: 'compte de paie ' + l.compte }; }
    if (/^621/.test(cp)) { return { t: 'ign', motif: 'interim', sur: true, pourquoi: 'compte d\'intérim ' + l.compte }; }
    var ouverts = bcs.filter(function (x) { return ['envoyee', 'partielle', 'recue', 'facturee', 'validee'].indexOf(x.etat) >= 0 && (C.memeTiers(x.fournisseur, l.tiers) || C.memeTiers(x.fournisseur, l.lib)); });
    var best = null, ecart = 1e9;
    var proches = 0;
    ouverts.forEach(function (x) { var r = C.bcRestant(x); if (r <= 0.5 && l.ht > 0) { return; } var base = r > 0.5 ? r : x.ht, e = Math.abs(l.ht - base) / Math.max(1, Math.abs(base)); if (e <= 0.02) { proches++; } if (e < ecart) { ecart = e; best = x; } });
    if (best && ecart <= 0.02) { return { t: 'bc', bc: best.num, sur: proches === 1, pourquoi: proches === 1 ? 'même fournisseur, même montant' : 'même fournisseur, même montant (' + proches + ' bons possibles)' }; }
    if (best && ecart <= 0.15) { return { t: 'bc', bc: best.num, sur: false, pourquoi: 'même fournisseur, écart ' + Math.round(ecart * 100) + ' %' }; }
    var nat = C.natureDuCompte(l.compte), sec = l.section ? C.section(l.section) : null;
    if (sec) {
      var pq = 'section ' + l.section + ' retenue';
      if (sec.t === 'ign') { return { t: 'ign', motif: sec.motif || 'autre', sur: true, pourquoi: pq }; }
      if (sec.t === 'fg') { return { t: 'fg', ag: sec.ag || l.ag || '', nature: nat ? nat.id : 'divers', sur: true, pourquoi: pq }; }
      var afs = sec.a ? D().affaires.find(function (a) { return a.code === sec.a; }) : null;
      if (afs || sec.site) {
        if (nat && nat.fg) { return { t: 'fg', ag: afs ? afs.agence : (l.ag || ''), nature: nat.id, sur: true, pourquoi: pq + ', compte toujours FG' }; }
        return { t: 'ch', a: afs ? afs.code : '', site: sec.site || (afs && afs.sites[0]) || null, nature: nat ? nat.id : 'divers', sur: true, pourquoi: pq };
      }
    }
    if (best && ecart <= 0.5) { return { t: 'bc', bc: best.num, sur: false, pourquoi: 'même fournisseur, écart ' + Math.round(ecart * 100) + ' %' }; }
    var nt = C.normTiers(l.section + ' ' + l.lib);
    var af = D().affaires.find(function (a) { return a.code && (' ' + nt + ' ').indexOf(' ' + C.normTiers(a.code) + ' ') >= 0; });
    var site = af && af.sites && af.sites.length === 1 ? af.sites[0] : null;
    if (!site) { var ch = (D().chantiers || []).find(function (c) { var k = C.normTiers(c.nom); return k.length >= 6 && (' ' + nt + ' ').indexOf(' ' + k + ' ') >= 0; }); if (ch) { site = ch.id; af = af || (ch.a ? D().affaires.find(function (a) { return a.code === ch.a; }) : null); } }
    if (site || af) {
      if (nat && nat.fg) { return { t: 'fg', ag: af ? af.agence : (l.ag || ''), nature: nat.id, sur: false, pourquoi: 'chantier dans la ligne, compte toujours FG' }; }
      return { t: 'ch', a: af ? af.code : '', site: site || (af && af.sites[0]) || null, nature: nat && !nat.fg ? nat.id : 'divers', sur: false, pourquoi: 'code d\'affaire ou chantier dans la ligne' };
    }
    if (nat && nat.fg) { return { t: 'fg', ag: l.ag || '', nature: nat.id, sur: true, pourquoi: 'compte ' + l.compte + ' : ' + nat.nom }; }
    if (/\bN ?D ?F\b|NOTES? DE FRAIS/.test(C.normTiers(l.lib + ' ' + l.piece + ' ' + l.tiers))) { return { t: 'ign', motif: 'ndf', sur: false, pourquoi: 'note de frais : déjà comptée par l\'appli' }; }
    return null;
  };
  C.cptEtat = function (l) { if (l.att) { return l.att.t === 'ign' ? 'ignoree' : 'attribuee'; } return 'a_attribuer'; };
  /* agence d'une ligne : celle de son attribution, sinon celle de l'import */
  C.cptAg = function (l) {
    var a = l.att;
    if (a && a.t === 'fg') { return a.ag || l.ag; }
    if (a && a.t === 'ch') { var af = a.a ? D().affaires.find(function (x) { return x.code === a.a; }) : null; if (af) { return af.agence; } var ch = (D().chantiers || []).find(function (c) { return c.id === a.site; }); return (ch && ch.secteur) || l.ag; }
    if (a && a.t === 'bc') { var b = C.bc(a.bc), af2 = b && b.a ? D().affaires.find(function (x) { return x.code === b.a; }) : null; if (af2) { return af2.agence; } var ch2 = b && b.site ? (D().chantiers || []).find(function (c) { return c.id === b.site; }) : null; return (ch2 && ch2.secteur) || l.ag; }
    return l.ag;
  };

  window.AFC = C;
})();
