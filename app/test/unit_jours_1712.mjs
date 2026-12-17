// unit_jours_1712.mjs — 17/12/2026 soir (Ethan : « pour tronçon, avant export, choisir d'arrondir au supérieur les nombres de jours de soudure, voire même faire
// + 1 aussi sur certains tronçons ») — src/trcalc.js : jRetenu(jours calculés, arrondi ?, marge) = jours retenus. Lancer : node test/unit_jours_1712.mjs
const { jRetenu, demiJ } = await import('../src/trcalc.js');
let n = 0, ko = 0; const ok = (c, m) => { n++; if (!c) { ko++; console.log('ÉCHEC', m); } else console.log('ok', m); };
ok(jRetenu(3.2, false, 0) === 3.2 && demiJ(3.2) === 3.2, 'sans option ni marge : les jours calculés (au dixième à l\'affichage)');
ok(jRetenu(3.2, true, 0) === 4 && jRetenu(3.95, true, 0) === 4, 'arrondi au jour supérieur : 3,2 → 4 ; 3,95 → 4');
ok(jRetenu(3, true, 0) === 3 && jRetenu(3.0000004, true, 0) === 3, 'un nombre entier reste entier (bruit de calcul ignoré)');
ok(jRetenu(3.2, true, 1) === 5 && jRetenu(3.2, false, 1) === 4.2 && jRetenu(3.2, true, 2) === 6, 'marge en jours entiers, après l\'arrondi : 3,2 → 5 (arrondi + 1) ; sans arrondi 4,2');
ok(jRetenu(7.53, true, 1 + 1) === 10, 'arrondi + 1 j de manchonnage + 1 j de marge : 7,53 → 10 (la page passe manchonnage + marge ensemble)');
ok(jRetenu(0, true, 0) === 0 && jRetenu(0, true, 1) === 1 && jRetenu(-2, true, 0) === 0 && jRetenu(2.5, true, -1) === 3 && jRetenu(2.5, true, 1.4) === 4, 'bornes : 0 reste 0, marge seule, négatifs ignorés, marge arrondie à l\'entier');
console.log(`${n - ko}/${n} ${ko ? 'ÉCHEC' : 'ok'}`); process.exit(ko ? 1 : 0);
