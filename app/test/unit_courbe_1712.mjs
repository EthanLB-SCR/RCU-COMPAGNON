// unit_courbe_1712.mjs — 17/12/2026 soir (Ethan : « rue en cintre, flexion des tubes ; si je dessine tel quel ça me met des coudes partout, rajoute des soudures,
// alors que je n'aurais aucun coude sur cette partie ») — moteur (maquette/traceur.js) : COURBE CINTRÉE (o.courbes = [[a, b]] en PK) → ni coude, ni fausse coupe,
// ni soudure aux sommets de la courbe ; barres de 12 m le long de la courbe ; rayon contrôlé (rayon mini de flexion élastique du DN). Réseau fictif.
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`import fs from 'fs';export async function load(url,ctx,next){if(url.endsWith('.json')){return {format:'module',source:'export default '+fs.readFileSync(new URL(url),'utf8')+';',shortCircuit:true};}return next(url,ctx);}`));
const { buildConduit, polyLen, RAYON_CINTRAGE } = await import('../maquette/traceur.js');
const { catalogFor } = await import('../src/catalog.js');
const fs = await import('fs');
const rules = JSON.parse(fs.readFileSync(new URL('../maquette/regles.json', import.meta.url)));
const cat = catalogFor('AXIOM', 1);
let n = 0, ko = 0; const ok = (c, m) => { n++; if (!c) { ko++; console.log('ÉCHEC', m); } else console.log('ok', m); };
const J = x => JSON.stringify(x);
const run = o => buildConduit({ dn: 100, cat, rules, bar: 12, endStart: 'sousstation', endEnd: 'kit', ...o });
// tracé : 30 m tout droit (est), un arc de rayon R tourné à droite (y vers le bas) dessiné par cordes de ~10 m sur `ang` degrés, puis 30 m tout droit
function rue(R, ang, corde) { const pts = [[0, 0], [30, 0]]; const n = Math.max(1, Math.round(R * ang * Math.PI / 180 / corde)); const phi = ang * Math.PI / 180 / n;
  for (let k = 1; k <= n; k++) { const a = k * phi; pts.push([30 + R * Math.sin(a), R * (1 - Math.cos(a))]); }
  const a = n * phi, last = pts[pts.length - 1]; pts.push([last[0] + 30 * Math.cos(a), last[1] + 30 * Math.sin(a)]); return { pts, n, a0: 30, a1: 30 + n * 2 * R * Math.sin(phi / 2) }; }
const coudes = r => r.pieces.filter(p => p.kind === 'bend');
const devW = r => r.welds.filter(w => Math.abs(w.dev || 0) > 0.05).length;
ok(RAYON_CINTRAGE[100] === 77 && RAYON_CINTRAGE[200] === 150, 'k0 table des rayons mini (Brugg PRE 6.265) : DN100 77 m, DN200 150 m');
// k1 : rue en courbe de rayon 100 m sur 40°, cordes de 10 m — sans courbe cintrée : des coudes / fausses coupes et une soudure à chaque sommet
{ const T = rue(100, 40, 10); const r0 = run({ pts: T.pts });
  const r = run({ pts: T.pts, courbes: [[T.a0, T.a1]] }); const L = polyLen(T.pts);
  const nb0 = coudes(r0).length + devW(r0), w0 = r0.welds.length, w = r.welds.length;
  ok(nb0 >= T.n - 1, `k1a sans courbe : ${coudes(r0).length} coudes + ${devW(r0)} déviations / fausses coupes, ${w0} soudures`);
  ok(coudes(r).length === 0 && devW(r) === 0, 'k1b courbe cintrée : aucun coude, aucune déviation aux soudures');
  const tubes = r.pieces.filter(p => p.kind === 'tube'); const sumL = tubes.reduce((s, p) => s + p.L, 0);
  ok(Math.abs(sumL - (L - r.pieces.filter(p => p.kind !== 'tube').reduce((s, p) => s + (p.L || 0), 0))) < 0.05 && tubes.filter(p => p.std).length >= Math.floor(L / 12) - 2, `k1c barres de 12 m le long de la courbe (${tubes.length} tubes, ${tubes.filter(p => p.std).length} barres entières, ${r.welds.length} soudures contre ${w0})`);
  ok(w < w0 && tubes.some(p => p.path.length > 2), 'k1d moins de soudures ; une barre qui passe des sommets est dessinée le long de la courbe');
  const c = r.courbes && r.courbes[0]; ok(c && c.n === T.n + 1 && c.ok && Math.abs(c.R - 100) < 2 && Math.abs(c.dev - 40) < 0.2, 'k1e rayon de la courbe ≈ 100 m, 40° en tout, ' + c.n + ' sommets ' + J(c));
  ok(r.notes.some(x => x.kind === 'info' && /courbe cintrée du PK 30 au PK .* sans coude ni soudure .* rayon ≈ 100 m — repère indicatif DN100 : 77 m/.test(x.txt)) && !r.notes.some(x => x.kind === 'err'), 'k1f note : ' + (r.notes.find(x => /courbe cintrée/.test(x.txt)) || {}).txt); }
// k2 : courbe plus serrée que le repère (rayon 40 m) → 23/12 : « à valider », jamais une erreur (Ethan : « je n'ai pas de rayon officiel »)
{ const T = rue(40, 40, 8); const r = run({ pts: T.pts, courbes: [[T.a0, T.a1]] }); const e = r.notes.find(x => x.kind === 'warn' && /courbe cintrée/.test(x.txt));
  ok(coudes(r).length === 0 && e && /rayon ≈ 40 m au sommet \d+, plus serré que le repère indicatif \(DN100 : 77 m\) — à valider avec le fabricant/.test(e.txt) && !r.notes.some(x => x.kind === 'err') && r.courbes[0].ok === false, 'k2 plus serrée que le repère : ' + (e && e.txt)); }
// k3 : un sommet hors de la courbe garde son coude ; la courbe à 0,5 m près de ses sommets
{ const pts = [[0, 0], [30, 0], [40, 1], [50, 3], [80, 3], [80, 40]]; const r = run({ pts, courbes: [[29.6, 50.4]] });
  ok(coudes(r).length === 1 && coudes(r)[0].vertex === 4 && r.courbes[0].n === 3, 'k3 seul le coin du sommet 4 (hors courbe) fait un coude ; 3 sommets lissés'); }
// k4 : DN hors table (DN 300) : 620 × Ø extérieur ; règle remplaçable
{ const T = rue(150, 30, 12); const r = run({ pts: T.pts, dn: 300, courbes: [[T.a0, T.a1]] }); const r2 = buildConduit({ dn: 100, cat, rules: { ...rules, rayonCintrageMin: { 100: 120 } }, bar: 12, pts: rue(100, 40, 10).pts, endStart: 'sousstation', endEnd: 'kit', courbes: [[30, rue(100, 40, 10).a1]] });
  ok(r.courbes && r.courbes[0].Rmin > 180 && r.courbes[0].Rmin < 220 && r2.courbes[0].Rmin === 120 && r2.courbes[0].ok === false, `k4 DN300 : rayon mini ${r.courbes && r.courbes[0].Rmin} m ; règle rayonCintrageMin prise en compte`); }
// k5 : sans courbe, rien ne change (mêmes pièces qu'avant)
{ const T = rue(100, 40, 10); const a = run({ pts: T.pts }), b = run({ pts: T.pts, courbes: [] }); ok(J(a.pieces) === J(b.pieces) && J(a.welds) === J(b.welds) && b.courbes === undefined, 'k5 sans courbe : strictement identique'); }
console.log(`${n - ko}/${n} ${ko ? 'ÉCHEC' : 'ok'}`); process.exit(ko ? 1 : 0);
