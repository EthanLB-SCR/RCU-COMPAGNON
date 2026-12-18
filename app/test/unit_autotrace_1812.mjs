// unit_autotrace_1812.mjs — 18/12/2026 (Ethan : « tenter le dessin automatique, contrôler, et si c'est foiré tout enlever pour partir sur le dessin manuel,
// parce que je doute de la lecture de tous les DN ») — moteur du dessin automatique (maquette/autotrace.js), plans DXF FICTIFS écrits par le test.
//  u1 aller + retour dessinés à part → une ligne par paire, au milieu ; antennes accrochées ; DN lus sûrs
//  u2 axe unique : arc du plan → courbe cintrée ; DN150 puis DN100 avec bloc de réduction → réduction sûre ; DN douteux (pas d'étiquette, contradictoires,
//     hors catalogue) avec leur raison ; ligne déjà dessinée à la main : pas refaite, ses étiquettes ne sont pas volées, l'antenne qui en part s'y accroche
//  u3 « seulement ce qui est à l'écran »
//  u4 règle du chef et arcs (simplifyArcs) : arc dense repéré avec son rayon ; facettes à 15° et bruit : pas d'arc
//  u5 DN au catalogue (nearestDn)
//  u6 DXF en millimètres sans unité, plan calé à la main (échelle, rotation) ; u7 plan à pièces dessinées (JBTP / Mensura)
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`import fs from 'fs';export async function load(url,ctx,next){if(url.endsWith('.json')){return {format:'module',source:'export default '+fs.readFileSync(new URL(url),'utf8')+';',shortCircuit:true};}return next(url,ctx);}`));
const { parseDXF, analyze } = await import('../src/dxfimport.js');
const { autoTrace, autoCandidates, simplifyArcs, nearestDn } = await import('../maquette/autotrace.js');
const { polyLen, projOnPoly, RAYON_CINTRAGE } = await import('../maquette/traceur.js');
const { catalogFor } = await import('../src/catalog.js');
const cat = catalogFor('AXIOM', 1);const dns = cat.dns();
let n = 0, ko = 0; const C = {}; const ok = (k, c, m) => { n++; C[k] = C[k] === undefined ? !!c : (C[k] && !!c); if (!c) { ko++; console.log('ÉCHEC', k, m); } else console.log('ok', k, m); };
const f = v => (+v).toFixed(3);
const dxfOf = E => ['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES',...E,'0','ENDSEC','0','EOF'].join('\n');
const poly = (E, lay, pts) => { E.push('0','LWPOLYLINE','8',lay,'90',String(pts.length),'70','0'); pts.forEach(p => { E.push('10',f(p[0]),'20',f(p[1])); if (p[2]) E.push('42',f(p[2])); }); };
const text = (E, lay, x, y, t) => E.push('0','TEXT','8',lay,'10',f(x),'20',f(y),'30','0','40','1','1',t);
const ins = (E, lay, name, x, y) => E.push('0','INSERT','8',lay,'2',name,'10',f(x),'20',f(y),'30','0');
const rmin = d => RAYON_CINTRAGE[d] || 620 * cat.od(d);
const run = (dxfTxt, o = {}) => { const dxf = parseDXF(dxfTxt); const an = analyze(dxf); const ctx = { dxf, an }; const cd = autoCandidates(ctx);
  const layers = (o.layers || cd.rows.filter(r => r.checked)).map(r => ({ layer: r.layer, role: r.role }));
  const plan = { origin: o.origin, transform: { tx: 0, ty: 0, rot: 0, k: 1 } };
  return { cd, R: autoTrace({ ctx, plan, layers, jbtp: cd.jbtp, dns, defaultDn: 100, rmin, existing: o.existing || [], view: o.view || null, catLabel: 'AXIOM série 1' }) }; };

/* ── u1 : quartier fictif, réseau aller / retour (le retour décalé de 0,5 m en x et en y), un DN par tronçon en texte ── */
{ const X0 = 300000, Y0 = 6700000, B = 80, N = 12, Wd = N * B; const E = [];
  const tube = (pts, dn) => { poly(E, 'RCU_PROJET_ALLER', pts); poly(E, 'RCU_PROJET_RETOUR', pts.map(([x, y]) => [x + 0.5, y + 0.5])); const [a, b] = pts; text(E, 'RCU_TEXTE', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.2, 'DN' + dn); };
  const yA = Y0 + 5 * B; tube([[X0 + B, yA], [X0 + Wd - B, yA]], 200);
  for (let i = 1; i < N - 1; i++) { const xa = X0 + i * B + B / 2, sg = i % 2 ? 1 : -1; tube([[xa, yA], [xa, yA + sg * B * 0.8], [xa + (i % 3) * 8, yA + sg * B * 1.6]], i % 2 ? 80 : 65); }
  const origin = { x0: X0 - 30, y1: Y0 + Wd + 30 }; const { cd, R } = run(dxfOf(E), { origin });
  console.log('u1 calques', JSON.stringify(cd.rows.map(r => [r.layer, r.role, r.checked])), 'rep', JSON.stringify(R.rep));
  const L = R.lines; const main = L.find(l => !l.parent); const ant = L.filter(l => l.parent);
  ok('u1', L.length === 11, `11 lignes (1 + 10 antennes) : ${L.length}`);
  ok('u1', main && main.dn === 200 && Math.abs(main.len - 800) < 1.5, `ligne principale DN200, 800 m : DN${main && main.dn}, ${main && main.len} m`);
  const yAxe = origin.y1 - (yA + 0.25); ok('u1', main && main.pts.every(p => Math.abs(p[1] - yAxe) < 0.02), 'la ligne passe au milieu de l\'aller et du retour');
  ok('u1', ant.length === 10 && ant.every(a => a.parent.key === main.key && a.parent.m > 0.5 && a.parent.m < 799.5), 'les 10 antennes partent de la ligne principale');
  ok('u1', ant.every(a => { const xa = Math.round(a.pts[0][0] - 0.25 + origin.x0 - X0 - B / 2); const i = Math.round(xa / B); return a.dn === (i % 2 ? 80 : 65); }), 'DN des antennes : 80 / 65 lus');
  ok('u1', L.every(l => !l.dnWhy.length && !l.why.length), 'aucun doute (étiquettes toutes lues) : ' + JSON.stringify(L.filter(l => l.dnWhy.length || l.why.length).map(l => [l.key, l.dnWhy, l.why])));
  ok('u1', R.rep.pairs === 11 && R.rep.alone === 0, `11 paires aller / retour : ${R.rep.pairs}`);
  ok('u1', ant.every(a => a.pts[0].length === 2 && projOnPoly(main.pts, a.pts[0]).d < 0.01), 'départ de chaque antenne posé SUR la ligne principale');
}

/* ── u2 : axe unique « PROJET RCU - Tracé » (repère Lambert fictif) ── */
const X0 = 500000, Y0 = 6600000; const origin2 = { x0: X0 - 30, y1: Y0 + 230 };
const plan2 = () => { const E = []; const LAY = 'PROJET RCU - Tracé', TX = 'PROJET RCU - Textes';
  const b = Math.tan(30 * Math.PI / 180 / 4); // arrondi de 30° (R 200 m) entre deux droites
  poly(E, LAY, [[X0, Y0], [X0 + 300, Y0, b], [X0 + 400, Y0 + 26.795], [X0 + 573.205, Y0 + 126.795]]);
  text(E, TX, X0 + 70, Y0 + 1.5, 'DN150'); text(E, TX, X0 + 200, Y0 + 1.5, 'DN150'); text(E, TX, X0 + 485.85, Y0 + 78.1, 'DN100'); text(E, TX, X0 + 537.8, Y0 + 108.1, 'DN100');
  ins(E, 'PROJET RCU - Equipements', 'Réduction DN150x100', X0 + 425.98, Y0 + 41.795);
  poly(E, LAY, [[X0 + 150, Y0], [X0 + 150, Y0 - 60]]); text(E, TX, X0 + 151.5, Y0 - 30, 'DN80');            // A1 : déjà dessinée à la main (E1)
  poly(E, LAY, [[X0 + 250, Y0], [X0 + 250, Y0 + 40], [X0 + 280, Y0 + 40]]);                                   // A2 : sans étiquette
  poly(E, LAY, [[X0 + 100, Y0], [X0 + 100, Y0 - 80]]); text(E, TX, X0 + 101.5, Y0 - 20, 'DN65'); text(E, TX, X0 + 101.5, Y0 - 40, 'DN80'); text(E, TX, X0 + 101.5, Y0 - 60, 'DN65'); // A3 : contradictoires
  poly(E, LAY, [[X0 + 50, Y0], [X0 + 50, Y0 + 30]]); text(E, TX, X0 + 51.5, Y0 + 15, 'DN110');              // A4 : hors catalogue
  poly(E, LAY, [[X0 + 150, Y0 - 40], [X0 + 190, Y0 - 40]]); text(E, TX, X0 + 170, Y0 - 38.5, 'DN50');       // A6 : part de A1
  return dxfOf(E); };
const W2 = (x, y) => [x - origin2.x0, origin2.y1 - y];
const E1 = { id: 'L9', name: 'Ligne L9', pts: [W2(X0 + 150, Y0), W2(X0 + 150, Y0 - 60)], dn: 80, specials: [] };
{ const { cd, R } = run(plan2(), { origin: origin2, existing: [E1] });
  console.log('u2 calques', JSON.stringify(cd.rows.map(r => [r.layer, r.role, r.checked])), 'rep', JSON.stringify(R.rep));
  R.lines.forEach(l => console.log('  ', l.key, 'DN' + l.dn, l.len + ' m', l.parent ? 'mère ' + (l.parent.key || l.parent.id) + ' PK ' + l.parent.m : '', JSON.stringify(l.reducers), JSON.stringify(l.courbes), '| doutes', JSON.stringify(l.dnWhy.concat(l.why)), '| info', JSON.stringify(l.info)));
  const L = R.lines; const main = L.find(l => !l.parent && l.len > 500);
  const at = x => L.find(l => l.parent && Math.abs(l.pts[0][0] - (x - origin2.x0)) < 0.6 && l !== main);
  ok('u2', main && main.dn === 150 && Math.abs(main.len - 604.7) < 1, `principale DN150, ≈ 604,7 m : ${main && main.dn} / ${main && main.len}`);
  ok('u2', main && main.reducers.length === 1 && main.reducers[0].dn2 === 100 && Math.abs(main.reducers[0].m - 434.7) < 3 && !main.dnWhy.length, 'réduction DN150 → DN100 au bloc du plan, sans doute : ' + JSON.stringify(main && main.reducers));
  ok('u2', main && main.courbes.length === 1 && Math.abs(main.courbes[0].m0 - 300) < 1 && Math.abs(main.courbes[0].m1 - 404.7) < 1.5 && Math.abs(main.courbes[0].R - 200) < 6, 'arc du plan → courbe cintrée PK 300 → 404,7, R ≈ 200 : ' + JSON.stringify(main && main.courbes));
  ok('u2', main && main.pts.length <= 12, `règle du chef : peu de sommets (${main && main.pts.length})`);
  const A2 = at(X0 + 250), A3 = at(X0 + 100), A4 = at(X0 + 50), A6 = L.find(l => l.parent && l.parent.id === 'L9');
  ok('u2', A2 && A2.dn === 150 && /ligne mère/.test(A2.dnWhy.join()), 'sans étiquette : DN de la ligne mère, signalé : ' + JSON.stringify(A2 && A2.dnWhy));
  ok('u2', A3 && A3.dn === 65 && /contradictoires/.test(A3.dnWhy.join()), 'étiquettes contradictoires : DN65 ×2 retenu, signalé : ' + JSON.stringify(A3 && A3.dnWhy));
  ok('u2', A4 && A4.dn === 100 && /catalogue/.test(A4.dnWhy.join()), 'DN110 hors catalogue → DN100, signalé : ' + JSON.stringify(A4 && A4.dnWhy));
  ok('u2', !L.some(l => l.parent && Math.abs(l.pts[0][0] - (150 + 30)) < 0.6 && polyLen(l.pts) > 55), 'antenne déjà dessinée à la main (L9) : pas refaite');
  ok('u2', R.rep.skippedM === 1 && R.rep.labelsManual >= 1, `1 ligne laissée à la main, son étiquette pas volée : ${R.rep.skippedM} / ${R.rep.labelsManual}`);
  ok('u2', A6 && A6.dn === 50 && !A6.dnWhy.length && Math.abs(A6.parent.m - 40) < 0.6, 'l\'antenne qui part de la ligne dessinée à la main s\'y accroche (PK 40) : ' + JSON.stringify(A6 && A6.parent));
  ok('u2', L.length === 5, `5 lignes (principale + 4 antennes) : ${L.length}`);
}
/* ── u3 : seulement ce qui est à l'écran ── */
{ const { R } = run(plan2(), { origin: origin2, view: [0, 150, 120, 300] });
  const L = R.lines; ok('u3', L.length === 2 && L.some(l => !l.parent) && L.some(l => l.parent && l.dn === 100), `principale + antenne DN110→100 seulement : ${L.length} (${L.map(l => l.key).join(', ')})`);
  ok('u3', R.rep.offView >= 3, `lignes hors écran écartées : ${R.rep.offView}`);
}
/* ── u4 : règle du chef et arcs ── */
{ const arc = []; const Rr = 150; for (let a = 0; a <= 40; a += 2) { const t = a * Math.PI / 180; arc.push([Rr * Math.sin(t), Rr - Rr * Math.cos(t)]); }
  const P = [[-100, 0]].concat(arc, [[arc[arc.length - 1][0] + 80 * Math.cos(40 * Math.PI / 180), arc[arc.length - 1][1] + 80 * Math.sin(40 * Math.PI / 180)]]);
  const r = simplifyArcs(P); ok('u4', r.arcs.length === 1 && Math.abs(r.arcs[0].R - Rr) < 3 && Math.abs(r.arcs[0].dev - 40) < 1, 'arc dense (2° par sommet) : 1 arc, R ≈ 150, 40° : ' + JSON.stringify(r.arcs));
  const fac = [[0, 0], [30, 0], [30 + 30 * Math.cos(Math.PI / 12), 30 * Math.sin(Math.PI / 12)], [30 + 30 * Math.cos(Math.PI / 12) + 30 * Math.cos(Math.PI / 6), 30 * Math.sin(Math.PI / 12) + 30 * Math.sin(Math.PI / 6)]];
  ok('u4', simplifyArcs(fac).arcs.length === 0 && simplifyArcs(fac).pts.length === 4, 'facettes à 15° : de vrais coudes, pas d\'arc');
  const noisy = []; for (let x = 0; x <= 100; x += 2) noisy.push([x, (x % 4 ? 0.05 : -0.05)]); const rn = simplifyArcs(noisy);
  ok('u4', rn.arcs.length === 0 && rn.pts.length === 2, `bruit du dessin (±5 cm) : une droite (${rn.pts.length} sommets, ${rn.arcs.length} arc)`);
}
/* ── u6 : DXF en millimètres sans unité, plan calé à la main (échelle 1/1000, rotation 30°, déplacé) : même lecture qu'en mètres ── */
{ const mm = plan2().replace(/\$INSUNITS\n70\n6\n/, '$INSUNITS\n70\n0\n').split('\n'); for (let i = 0; i < mm.length - 1; i += 2) { const c = +mm[i]; if ([10, 20, 11, 21].includes(c)) mm[i + 1] = (+mm[i + 1] * 1000).toFixed(1); }
  const dxf = parseDXF(mm.join('\n')); const an = analyze(dxf); const cd = autoCandidates({ dxf, an });
  const TF = { tx: 5, ty: 7, rot: 30, k: 0.001 }; const plan = { origin: { x0: origin2.x0 * 1000, y1: origin2.y1 * 1000 }, transform: TF };
  const R = autoTrace({ ctx: { dxf, an }, plan, layers: cd.rows.filter(r => r.checked).map(r => ({ layer: r.layer, role: r.role })), dns, defaultDn: 100, rmin, existing: [] });
  const main = R.lines.find(l => !l.parent && l.len > 500);
  ok('u6', main && Math.abs(main.len - 604.7) < 1 && main.dn === 150 && main.reducers.length === 1 && main.courbes.length === 1 && R.lines.length === 6, `mm + échelle 1/1000 + rotation : ${R.lines.length} lignes, principale ${main && main.len} m DN${main && main.dn}`);
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6); const p0 = [X0 - origin2.x0, origin2.y1 - Y0]; const w0 = [5 + c * p0[0] - s * p0[1], 7 + s * p0[0] + c * p0[1]];
  ok('u6', main && Math.min(Math.hypot(main.pts[0][0] - w0[0], main.pts[0][1] - w0[1]), Math.hypot(main.pts[main.pts.length - 1][0] - w0[0], main.pts[main.pts.length - 1][1] - w0[1])) < 0.05, 'la ligne est posée sur le plan calé (position, rotation)');
}
/* ── u7 : plan à pièces dessinées (profil JBTP / Mensura) : barres en blocs « Présentation » ALLER / RETOUR ── */
{ const B = ['0','SECTION','2','BLOCKS','0','BLOCK','8','0','2','BARRE12','70','0','10','0','20','0','30','0','3','BARRE12','0','LINE','8','Tube','10','0','20','-0.08','30','0','11','12','21','-0.08','31','0','0','LINE','8','Tube','10','0','20','0.08','30','0','11','12','21','0.08','31','0','0','ENDBLK','8','0','0','ENDSEC'];
  const E = []; for (let k = 0; k < 6; k++) { ins(E, 'Présentation ALLER', 'BARRE12', X0 + 12 * k, Y0); ins(E, 'Présentation RETOUR', 'BARRE12', X0 + 12 * k, Y0 + 0.6); }
  text(E, 'TEXTE ALLER', X0 + 20, Y0 - 1.2, 'DN125'); text(E, 'TEXTE RETOUR', X0 + 50, Y0 + 1.8, 'DN125');
  const txt = ['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC',...B,'0','SECTION','2','ENTITIES',...E,'0','ENDSEC','0','EOF'].join('\n');
  const dxf = parseDXF(txt); const an = analyze(dxf); const cd = autoCandidates({ dxf, an });
  const R = autoTrace({ ctx: { dxf, an }, plan: { origin: origin2, transform: { tx: 0, ty: 0, rot: 0, k: 1 } }, layers: [], jbtp: cd.jbtp, dns, defaultDn: 100, rmin, existing: [] });
  console.log('u7', an.profile, JSON.stringify(R.rep), JSON.stringify(R.lines.map(l => [l.key, l.dn, l.len, l.dnWhy])));
  ok('u7', cd.jbtp && R.lines.length === 1 && Math.abs(R.lines[0].len - 72) < 1.5 && R.lines[0].dn === 125 && !R.lines[0].dnWhy.length, 'pièces dessinées : 6 barres aller + 6 retour → 1 ligne de 72 m, DN125 lu');
  const yAx = origin2.y1 - (Y0 + 0.3); ok('u7', R.lines[0] && R.lines[0].pts.every(p => Math.abs(p[1] - yAx) < 0.05), 'entre l\'aller et le retour');
}
/* ── u5 : DN au catalogue ── */
ok('u5', nearestDn(110, dns) === 100 && nearestDn(175, dns) === 200 && nearestDn(150, dns) === 150 && nearestDn(15, dns) === 20, 'DN110 → 100, DN175 → 200 (à égalité : le plus gros), DN150 → 150, DN15 → 20');

console.log(Object.entries(C).map(([k, v]) => k + (v ? ' ✓' : ' ✗')).join('  '));
console.log(ko ? `${ko} ÉCHEC(S) sur ${n}` : `TOUT VERT (${n} contrôles)`);
process.exit(ko ? 1 : 0);
