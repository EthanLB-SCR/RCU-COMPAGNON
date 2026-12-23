// unit_alti_1612.mjs — 16/12/2026 (lot H) : altimétrie du moteur de calepinage (maquette/traceur.js) — lyre verticale, cotes, polyligne 3D ; DXF ; quantitatif.
// Réseau fictif. Lancer : node test/unit_alti_1612.mjs (le catalogue est un JSON : chargé par un petit crochet d'import, ici même).
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`import fs from 'fs';export async function load(url,ctx,next){if(url.endsWith('.json')){return {format:'module',source:'export default '+fs.readFileSync(new URL(url),'utf8')+';',shortCircuit:true};}return next(url,ctx);}`));
const { buildConduit, offsetPoly } = await import('../maquette/traceur.js');
const { catalogFor } = await import('../src/catalog.js');
const { dxfOf } = await import('../src/dxfexport.js');
const { parseDXF } = await import('../src/dxfimport.js');
const { lineCounts } = await import('../src/marche.js');
const fs = await import('fs');
const rules = JSON.parse(fs.readFileSync(new URL('../maquette/regles.json', import.meta.url)));
const cat = catalogFor('AXIOM', 1);
let n = 0, ko = 0; const ok = (c, m) => { n++; if (!c) { ko++; console.log('ÉCHEC', m); } else console.log('ok', m); };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);
const run = o => buildConduit({ dn: 100, cat, rules, bar: 12, pts: [[0, 0], [100, 0]], endStart: 'sousstation', endEnd: 'kit', ...o });
const sumL = r => r.pieces.reduce((s, p) => s + (p.L || 0), 0);
// u1 : lyre 2 × 3 m vers le bas — coude contre coude sur les jambes, une chute de 1 m au dos
{ const r = run({ specials: [{ id: 'lv1', type: 'lyreV', m: 40, W: 3, H: 2, dir: 'down' }] }); const lv = r.pieces.filter(p => p.lyreV);
  ok(lv.length === 4 && lv.every(p => p.kind === 'bend' && p.plane === 'V' && p.angle === 90) && JSON.stringify(lv.map(p => p.lyreV.k)) === '[1,2,3,4]' && JSON.stringify(lv.map(p => p.mc)) === '[40,40,43,43]', 'u1a 4 coudes 90° en élévation, PK en plan 40 / 40 / 43 / 43');
  ok(near(sumL(r), 104, 1e-6), 'u1b le tube s\'allonge de 2 × H : ' + sumL(r));
  ok(lv.every(p => /^K – 100\/90$/.test(p.ref) || /100\/90/.test(p.ref)) && lv.every(p => /lyre verticale ↓ 2 m/.test(p.lyreTxt)), 'u1c référence catalogue (nomenclature) + rôle à part : ' + lv[0].ref + ' / ' + lv[0].lyreTxt);
  const wz = r.welds.filter(w => w.z != null).map(w => w.z); ok(JSON.stringify(wz) === '[-1,-2,-2,-1]', 'u1d soudures à leur cote ' + JSON.stringify(wz));
  ok(JSON.stringify(r.p3) === JSON.stringify([[0, 0, 0], [40, 0, 0], [40, 0, -2], [43, 0, -2], [43, 0, 0], [100, 0, 0]]), 'u1e polyligne 3D ' + JSON.stringify(r.p3));
  ok(r.pieces.filter(p => p.lv).map(p => p.lv.part).join(',') === 'dos' && r.lyresV && r.lyresV[0].H === 2 && !r.notes.some(x => x.kind === 'err'), 'u1f tube du dos repéré, lyre listée, aucune erreur');
  const cAll = r.pieces.filter(p => p.kind !== 'tube'); ok(cAll.every(p => Array.isArray(p.c3)) && near(lv[1].c3[2], -2) && near(lv[0].c3[2], 0), 'u1g centre 3D des pièces (coude du bas à −2 m)'); }
// u2 : vers le haut, 3 × 4 m (tube sur les jambes) ; 19/12 : en plan = vue de dessus (la lyre reste sur la conduite, une jambe verticale = un point)
{ const r = run({ specials: [{ id: 'lv1', type: 'lyreV', m: 40, W: 4, H: 3, dir: 'up' }], outSide: -1 }); const legs = r.pieces.filter(p => p.lv && p.lv.part === 'jambe');
  ok(legs.length === 2 && legs.every(p => near(p.L, 1) && near(p.m0, p.m1)), 'u2a une barre de 1 m par jambe verticale, PK de son pied');
  ok(JSON.stringify(r.welds.filter(w => w.z != null).map(w => w.z)) === '[1,2,3,3,2,1]', 'u2b soudures 1 / 2 / 3 m au-dessus');
  const ys = r.pieces.flatMap(p => p.path.map(q => q[1])); ok(ys.every(y => Math.abs(y) < 1e-9), 'u2c en plan, la lyre reste sur la conduite (plus de dessin rabattu)');
  const inLeg = r.welds.filter(w => w.z != null && w.z > 1e-6 && w.z < 3 - 1e-6); ok(inLeg.length === 4 && inLeg.every(w => (near(w.x, 40) || near(w.x, 44)) && Math.abs(w.y) < 1e-9), 'u2d soudures des jambes verticales au pied de la jambe (vue de dessus : empilées)'); }
// u3 : trop basse / trop large / qui chevauche / trop près du bout
{ const r = run({ specials: [{ id: 'lv1', type: 'lyreV', m: 40, W: 3, H: 0.8 }] }); ok(r.notes.filter(x => x.kind === 'err').length === 2 && r.notes.some(x => /lyre verticale : hauteur de 0,8 m trop courte pour deux coudes 90° DN100/.test(x.txt)), 'u3a hauteur trop courte : erreur claire');
  const r2 = run({ specials: [{ id: 'a', type: 'lyreV', m: 0, W: 120, H: 2 }] }); ok(r2.notes.some(x => /120 m de long en plan, la ligne n'en fait que 100/.test(x.txt)) && !r2.p3, 'u3b plus large que la ligne : refusée');
  const r3 = run({ specials: [{ id: 'a', type: 'lyreV', m: 10, W: 3, H: 2 }, { id: 'b', type: 'lyreV', m: 11, W: 3, H: 2 }] }); ok(r3.notes.some(x => /chevauche la lyre verticale ou le passage précédent/.test(x.txt)) && r3.pieces.filter(p => p.lyreV).length === 4, 'u3c deux lyres qui se chevauchent : la seconde refusée');
  const r4 = run({ specials: [{ id: 'a', type: 'lyreV', m: 99, W: 3, H: 2 }] }); ok(r4.notes.some(x => /coude 4\/4 de la lyre verticale et la fin de ligne|coude 4\/4 de la lyre verticale/.test(x.txt)), 'u3d collée au bout : les pièces ne rentrent pas (dit) ' + (r4.notes.find(x => x.kind === 'err') || {}).txt); }
// u4 : avec remontées, un sommet dans la lyre, une vanne sur le dos, une coupe, de l'acier nu, une soudure faite sur place
{ const r = run({ pts: [[0, 0], [50, 0], [50, 40]], endEnd: 'sousstation', riserStart: true, riserEnd: true, specials: [{ id: 'a', type: 'lyreV', m: 20, W: 8, H: 2 }, { id: 'v', type: 'valve', m: 24 }, { id: 'b', type: 'lyreV', m: 60, W: 3, H: 2.5, dir: 'up' }], cuts: [30], nuZones: [[80, 200]], splits: [{ m: 45, weldId: 'S-1' }] });
  ok(!r.notes.some(x => x.kind === 'err') && near(sumL(r), 90 + 4 + 5 + 4, 1e-6), 'u4a deux lyres + remontées : longueurs ' + sumL(r));
  const v = r.pieces.find(p => p.kind === 'valve'); ok(v && near(v.c3[2], -2) && near(v.mc, 24), 'u4b vanne sur le dos de la lyre : à −2 m, PK 24');
  ok(r.p3[0][2] === 1 && r.p3[r.p3.length - 1][2] === 1 && Math.min(...r.p3.map(q => q[2])) === -2 && Math.max(...r.p3.map(q => q[2])) === 2.5, 'u4c 3D : remontées +1 m, lyre −2 m, lyre +2,5 m');
  ok(r.welds.some(w => near(w.m, 45, 0.01)) && r.welds.some(w => near(w.m, 30, 0.01)), 'u4d coupe et soudure faite sur place à leur PK'); }
// u5 : sans altimétrie → rien de nouveau dans la sortie (pas de p3, pas de cote)
{ const r = run({}); ok(r.p3 === undefined && r.welds.every(w => w.z === undefined && w.p3 === undefined) && r.pieces.every(p => p.c3 === undefined) && r.lyresV === undefined, 'u5 ligne à plat : sortie inchangée (pas de p3 / z / c3)'); }
// u6 : drapeau (jeu de coudes) → rampe de +e entre les deux coudes du jeu, dz porté par le coude
{ const r = run({ pts: [[0, 0], [30, 0], [33.5, 0.5], [80, 0.5]], specials: [{ id: 'jeu:d1:31.7:1', type: 'bend3d', m: 30, angle: 15, dz: 0.4, jeu: true, cover: 2.4 }, { id: 'jeu:d1:31.7:2', type: 'bend3d', m: 33.6, angle: 15, dz: -0.4, jeu: true, cover: 2.4 }] });
  const b3 = r.pieces.filter(p => p.plane === '3D'); ok(b3.length === 2 && b3[0].dz === 0.4 && b3[1].dz === -0.4 && Math.max(...r.p3.map(q => q[2])) === 0.4 && r.p3[r.p3.length - 1][2] === 0.4, 'u6 drapeau : la conduite monte de 0,4 m et y reste ' + JSON.stringify(r.p3)); }
// u7 : DXF — la lyre verticale sur l'axe (pas le dessin rabattu), une étiquette ; quantitatif : une lyre
{ const mk = (pts, specials) => { const cond = {}; ['A', 'R'].forEach((c, i) => { const off = i ? -0.175 : 0.175; const r = buildConduit({ dn: 100, cat, rules, bar: 12, pts: offsetPoly(pts, off), endStart: 'sousstation', endEnd: 'kit', specials, outSide: Math.sign(off) });
    cond[c] = { els: r.pieces.map(p => ({ id: p.id, kind: p.kind === 'tube' ? 'pipe' : p.kind, dn: p.dn, angle: p.angle, m0: p.m0, m1: p.m1, lyreV: p.lyreV, lv: p.lv, c3: p.c3, axis: [p.path.map(q => ({ x: q[0], y: q[1] }))] })), joints: r.welds.map(w => ({ idx: w.i, weldId: 'S' + c + w.i, p3: w.p3, z: w.z, sst: w.sst })), p3: r.p3 }; });
    return { id: 'L1', name: 'Ligne fictive', dn: 100, cond, pts: pts.map(p => ({ x: p[0], y: p[1] })) }; };
  const L = mk([[0, 0], [100, 0]], [{ id: 'lv1', type: 'lyreV', m: 40, W: 4, H: 3, dir: 'down' }]);
  const D = parseDXF(dxfOf({ lines: [L], origin: { x0: 0, y1: 0 }, opts: { soudures: true, textes: true, pieces: true } }));
  const pa = D.ents.filter(e => e.layer === 'SCR_ALLER' && e.pts && e.pts.length); const ys = pa.flatMap(e => e.pts.map(p => p[1]));
  ok(pa.length && ys.every(y => near(y, ys[0], 1e-3)), 'u7a DXF : la conduite aller reste droite (lyre sur l\'axe, pas rabattue)');
  const tx = D.ents.filter(e => e.type === 'TEXT').map(e => e.text || ''); ok(tx.some(t => /Lyre V -3 m · 4 C90 DN100|Lyre V -3 m \\U\+00B7 4 C90 DN100/.test(t)) && !tx.some(t => /^C90 DN100$/.test(t)), 'u7b DXF : une étiquette « Lyre V −3 m · 4 C90 », pas 4 coudes ' + JSON.stringify(tx.filter(t => /Lyre|C90/.test(t))));
  const q = lineCounts(L, false); ok(q.lyres === 1 && q.coudes === 8, 'u7c quantitatif : 1 lyre, 8 coudes (4 par conduite) ' + JSON.stringify({ lyres: q.lyres, coudes: q.coudes })); }
// u8 : passage (17/12, Ethan : « lyre verticale ou en passage ») — coudes 45° : jambes inclinées, emprise en plan W + 2 H / tan A, tube + 2 (H / sin A − H / tan A)
{ const r = run({ specials: [{ id: 'ps', type: 'lyreV', m: 40, W: 3, H: 1.5, dir: 'down', A: 45 }] }); const lv = r.pieces.filter(p => p.lyreV);
  const Ld = 1.5 / Math.sin(Math.PI / 4), Lp = 1.5;
  ok(lv.length === 4 && lv.every(p => p.angle === 45 && p.plane === 'V') && JSON.stringify(lv.map(p => +p.mc.toFixed(2))) === JSON.stringify([40, 41.5, 44.5, 46]), 'u8a 4 coudes 45°, en plan aux PK 40 / 41,5 / 44,5 / 46 ' + JSON.stringify(lv.map(p => +p.mc.toFixed(2))));
  ok(near(sumL(r), 100 + 2 * (Ld - Lp), 1e-6), 'u8b tube + 2 (Ld − Lp) = ' + (sumL(r) - 100).toFixed(3) + ' m');
  ok(lv.every(p => /100\/45/.test(p.ref) || /45/.test(p.ref)) && /passage ↓ 1,5 m \(coudes 45°\)/.test(lv[1].lyreTxt) && /au fond du passage/.test(lv[1].lyreTxt), 'u8c référence coude 45°, rôle « passage » : ' + lv[1].ref + ' / ' + lv[1].lyreTxt);
  ok(JSON.stringify(r.p3) === JSON.stringify([[0, 0, 0], [40, 0, 0], [41.5, 0, -1.5], [44.5, 0, -1.5], [46, 0, 0], [100, 0, 0]]), 'u8d 3D : descente à 45° jusqu\'à −1,5 m, palier, remontée ' + JSON.stringify(r.p3));
  const wz = r.welds.filter(w => w.z != null); ok(wz.length >= 3 && wz.every(w => w.z < 0 && w.z >= -1.5) && wz.every(w => w.m > 40 && w.m < 46), 'u8e soudures du passage à leur cote et à leur PK en plan ' + JSON.stringify(wz.map(w => [+w.m.toFixed(2), w.z])));
  const ys = r.pieces.filter(p => p.lv || p.lyreV).flatMap(p => p.path.map(q => q[1])); ok(ys.every(y => Math.abs(y) < 1e-9), 'u8f en plan, le passage reste sur la ligne (pas de dessin rabattu)');
  ok(r.lyresV[0].A === 45 && near(r.lyresV[0].F, 6, 1e-3) && !r.notes.some(x => x.kind === 'err'), 'u8g sortie : angle 45°, emprise 6 m, aucune erreur'); }
// u9 : passage 30° (coude hors catalogue : sur mesure) ; vers le haut ; jambe trop courte
{ const r = run({ specials: [{ id: 'ps', type: 'lyreV', m: 30, W: 2, H: 1, dir: 'up', A: 30 }] });
  ok(r.notes.some(x => /coudes 30° sur mesure à commander/.test(x.txt)) && r.p3.some(q => q[2] === 1), 'u9a passage 30° vers le haut : coudes sur mesure signalés, +1 m');
  const r2 = run({ specials: [{ id: 'ps', type: 'lyreV', m: 30, W: 3, H: 0.5, A: 45 }] });
  ok(r2.notes.some(x => /passage : jambe inclinée de 0,71 m trop courte pour deux coudes 45° DN100/.test(x.txt)), 'u9b jambe inclinée trop courte : erreur claire ' + (r2.notes.find(x => x.kind === 'err') || {}).txt); }
// u10 : DXF et quantitatif d'un passage : étiquette « Passage », pas compté comme une lyre
{ const mk = (pts, specials) => { const cond = {}; ['A', 'R'].forEach((c, i) => { const off = i ? -0.175 : 0.175; const r = buildConduit({ dn: 100, cat, rules, bar: 12, pts: offsetPoly(pts, off), endStart: 'sousstation', endEnd: 'kit', specials, outSide: Math.sign(off) });
    cond[c] = { els: r.pieces.map(p => ({ id: p.id, kind: p.kind === 'tube' ? 'pipe' : p.kind, dn: p.dn, angle: p.angle, m0: p.m0, m1: p.m1, lyreV: p.lyreV, lv: p.lv, c3: p.c3, axis: [p.path.map(q => ({ x: q[0], y: q[1] }))] })), joints: r.welds.map(w => ({ idx: w.i, weldId: 'S' + c + w.i, p3: w.p3, z: w.z, sst: w.sst })), p3: r.p3 }; });
    return { id: 'L1', name: 'Ligne fictive', dn: 100, cond, pts: pts.map(p => ({ x: p[0], y: p[1] })) }; };
  const L = mk([[0, 0], [100, 0]], [{ id: 'ps', type: 'lyreV', m: 40, W: 3, H: 1.5, dir: 'down', A: 45 }]);
  const D = parseDXF(dxfOf({ lines: [L], origin: { x0: 0, y1: 0 }, opts: { soudures: true, textes: true, pieces: true } }));
  const tx = D.ents.filter(e => e.type === 'TEXT').map(e => e.text || ''); ok(tx.some(t => /Passage -1,5 m (·|\\U\+00B7) 4 C45 DN100/.test(t)), 'u10a DXF : « Passage −1,5 m · 4 C45 DN100 » ' + JSON.stringify(tx.filter(t => /Passage|Lyre|C45/.test(t))));
  const q = lineCounts(L, false); ok(q.lyres === 0 && q.coudes === 8, 'u10b quantitatif : un passage n\'est pas une lyre (4 coudes par conduite) ' + JSON.stringify({ lyres: q.lyres, coudes: q.coudes })); }
console.log(`${n - ko}/${n} ok`); process.exit(ko ? 1 : 0);
