// unit_coin_1712.mjs — 17/12/2026 soir (Ethan : « je dois pouvoir monter et descendre en altimétrie et glisser mes angles, réorienter mon coude en face, à gauche,
// à droite » ; choix : profil en 3D, plan fixe) — moteur (maquette/traceur.js) : une jambe VERTICALE de lyre posée sur un coin du plan prend le virage (le coude
// qui part dans la nouvelle direction est tourné) : pas de coude de plan en plus. Réseau fictif. Lancer : node test/unit_coin_1712.mjs
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`import fs from 'fs';export async function load(url,ctx,next){if(url.endsWith('.json')){return {format:'module',source:'export default '+fs.readFileSync(new URL(url),'utf8')+';',shortCircuit:true};}return next(url,ctx);}`));
const { buildConduit } = await import('../maquette/traceur.js');
const { catalogFor } = await import('../src/catalog.js');
const fs = await import('fs');
const rules = JSON.parse(fs.readFileSync(new URL('../maquette/regles.json', import.meta.url)));
const cat = catalogFor('AXIOM', 1);
let n = 0, ko = 0; const ok = (c, m) => { n++; if (!c) { ko++; console.log('ÉCHEC', m); } else console.log('ok', m); };
const J = x => JSON.stringify(x);
const run = o => buildConduit({ dn: 100, cat, rules, bar: 12, endStart: 'sousstation', endEnd: 'kit', ...o });
const coudes = r => r.pieces.filter(p => p.kind === 'bend');
const L1 = [[0, 0], [56, 0], [56, 40]]; // est puis sud (y vers le bas, comme le plan) : virage à DROITE de 90°
// u1 : jambe de départ sur le coin
{ const r = run({ pts: L1, specials: [{ id: 'lv1', type: 'lyreV', m: 56, W: 3, H: 2, dir: 'down' }] }); const c = coudes(r);
  ok(c.length === 4 && c.every(p => p.lyreV && p.plane === 'V' && p.angle === 90), 'u1a 4 coudes 90° de la lyre, pas de coude de plan au sommet 1 : ' + c.map(p => p.angle + '/' + (p.plane || 'plan')).join(' '));
  ok(J(r.p3) === J([[0, 0, 0], [56, 0, 0], [56, 0, -2], [56, 3, -2], [56, 3, 0], [56, 40, 0]]), 'u1b descente AU coin, le fond part dans la nouvelle direction ' + J(r.p3));
  const k2 = c.find(p => p.lyreV.k === 2); ok(k2 && /au coin du sommet 1 : part à droite \(virage de 90°\)/.test(k2.lyreTxt) && /en bas de la lyre/.test(k2.lyreTxt), 'u1c le coude du bas (2/4) part à droite : ' + (k2 && k2.lyreTxt));
  ok(r.lyresV && J(r.lyresV[0].coin1) === J({ vertex: 1, t: 90 }) && !r.lyresV[0].coin2 && !r.notes.some(x => x.kind === 'err'), 'u1d lyre listée avec son coin, aucune erreur ' + J(r.lyresV)); }
// u2 : jambe de fin sur le coin (le coude du haut 4/4 part dans la nouvelle direction)
{ const r = run({ pts: L1, specials: [{ id: 'lv1', type: 'lyreV', m: 53, W: 3, H: 2, dir: 'down' }] }); const c = coudes(r);
  ok(c.length === 4 && J(r.p3) === J([[0, 0, 0], [53, 0, 0], [53, 0, -2], [56, 0, -2], [56, 0, 0], [56, 40, 0]]), 'u2a remontée au coin ' + J(r.p3));
  const k4 = c.find(p => p.lyreV.k === 4); ok(k4 && /au niveau de la ligne\) — au coin du sommet 1 : part à droite/.test(k4.lyreTxt), 'u2b le coude du haut (4/4) part à droite : ' + (k4 && k4.lyreTxt)); }
// u3 : tout un tronçon entre deux coins (droite puis gauche)
{ const pts = [[0, 0], [40, 0], [40, 30], [80, 30]]; const r = run({ pts, specials: [{ id: 'lv1', type: 'lyreV', m: 40, W: 30, H: 1.5, dir: 'down' }] }); const c = coudes(r);
  ok(c.length === 4 && c.every(p => p.lyreV), 'u3a 4 coudes en tout, les deux virages sont pris par les jambes : ' + c.map(p => p.angle + '/' + (p.plane || 'plan')).join(' '));
  ok(J(r.p3) === J([[0, 0, 0], [40, 0, 0], [40, 0, -1.5], [40, 30, -1.5], [40, 30, 0], [80, 30, 0]]), 'u3b ' + J(r.p3));
  const t2 = c.find(p => p.lyreV.k === 2).lyreTxt, t4 = c.find(p => p.lyreV.k === 4).lyreTxt; ok(/sommet 1 : part à droite/.test(t2) && /sommet 2 : part à gauche/.test(t4), 'u3c droite au sommet 1, gauche au sommet 2 : ' + t2 + ' | ' + t4); }
// u4 : coin DANS le fond (entre les jambes) : coude de plan à la cote du fond
{ const r = run({ pts: L1, specials: [{ id: 'lv1', type: 'lyreV', m: 50, W: 12, H: 2, dir: 'down' }] }); const c = coudes(r); const pl = c.filter(p => !p.lyreV);
  ok(pl.length === 1 && pl[0].vertex === 1 && Array.isArray(pl[0].c3) && Math.abs(pl[0].c3[2] + 2) < 1e-6, 'u4 coude de plan au fond, à −2 m : ' + J(pl.map(p => p.c3))); }
// u5 : passage (jambes inclinées) avec un coin sur une jambe : signalé
{ const r = run({ pts: L1, specials: [{ id: 'lv1', type: 'lyreV', m: 55, W: 3, H: 1, A: 45, dir: 'down' }] });
  ok(r.notes.some(x => x.kind === 'err' && /tombe sur une jambe inclinée/.test(x.txt)), 'u5 passage : coin sur une jambe inclinée signalé'); }
// u6 : lyre vers le HAUT posée sur le coin : le coude 2/4 (en haut) part à droite
{ const r = run({ pts: L1, specials: [{ id: 'lv1', type: 'lyreV', m: 56, W: 3, H: 2, dir: 'up' }] }); const k2 = coudes(r).find(p => p.lyreV && p.lyreV.k === 2);
  ok(k2 && /en haut de la lyre\) — au coin du sommet 1 : part à droite/.test(k2.lyreTxt) && J(r.p3[2]) === J([56, 0, 2]), 'u6 vers le haut : ' + (k2 && k2.lyreTxt)); }
// u7 : petit coin (8°, sans coude : déviation au manchon / fausse coupe) sous une jambe : rien en plus, la jambe le prend aussi
{ const a = 8 * Math.PI / 180; const pts = [[0, 0], [50, 0], [50 + 40 * Math.cos(a), 40 * Math.sin(a)]];
  const r0 = run({ pts, specials: [] }), r = run({ pts, specials: [{ id: 'lv1', type: 'lyreV', m: 50, W: 3, H: 2, dir: 'down' }] });
  const dev0 = r0.welds.filter(w => Math.abs(w.dev || 0) > 0.05).length, dev = r.welds.filter(w => Math.abs(w.dev || 0) > 0.05).length;
  ok(coudes(r).length === 4 && dev0 >= 1 && dev === 0, `u7 coin de 8° sous la jambe : plus de déviation à la soudure (${dev0} → ${dev})`); }
// u8 : sans jambe sur un coin, rien ne change (coude de plan habituel)
{ const r = run({ pts: L1, specials: [] }); ok(coudes(r).length === 1 && coudes(r)[0].vertex === 1 && !coudes(r)[0].plane, 'u8 sans lyre : le coude de plan habituel'); }
console.log(`${n - ko}/${n} ${ko ? 'ÉCHEC' : 'ok'}`); process.exit(ko ? 1 : 0);
