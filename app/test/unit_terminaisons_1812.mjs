// unit_terminaisons_1812.mjs — 18/12/2026 (Ethan : « code aussi des nouvelles terminaisons de réseau, vidange déportée et purges déportées ») — dans Node, données FICTIVES.
//  e1 catalogue des extrémités : « Purge déportée », « Vidange déportée » en fin de ligne, pièce de bout = kit
//  e2 moteur : kit fin de ligne + té de purge (branche vers le haut) / vidange (vers le bas) collé au kit, marqué déporté ; le té ajoute une soudure sur la conduite
//  e3 quantités d'un tracé : purges / vidanges « dont déportées », extrémités, pièces (té de purge déportée)
//  e4 chiffrage d'une zone : toutes déportées → « déporté » coché ; une partie → signalé ; plus aucune → décoché (si le tracé l'avait coché)
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`import fs from 'fs';export async function load(url,ctx,next){if(url.endsWith('.json')){return {format:'module',source:'export default '+fs.readFileSync(new URL(url),'utf8')+';',shortCircuit:true};}return next(url,ctx);}`));
const { buildConduit, polyLen } = await import('../maquette/traceur.js');
const { endKindOf, endLabel, endInfo, endOptionsHTML, endAbbr } = await import('../maquette/extremites.js');
const { traceQtyOf, END_TYPES } = await import('../src/qtrace.js');
const { qOfTrace, fillZone, typeFor } = await import('../src/qfill.js');
const { catalogFor } = await import('../src/catalog.js');
const fs = await import('fs');
const rules = JSON.parse(fs.readFileSync(new URL('../maquette/regles.json', import.meta.url)));
const cat = catalogFor('AXIOM', 1);
let n = 0, ko = 0; const C = {}; const ok = (k, c, m) => { n++; C[k] = C[k] === undefined ? !!c : (C[k] && !!c); if (!c) { ko++; console.log('ÉCHEC', k, m); } else console.log('ok', k, m); };
const J = x => JSON.stringify(x);
// e1
ok('e1', endKindOf('purge_dep') === 'endcap' && endKindOf('vidange_dep') === 'endcap' && endLabel('purge_dep') === 'Purge déportée' && endLabel('vidange_dep') === 'Vidange déportée' && endInfo('purge_dep').group === 'fin' && endAbbr('vidange_dep') === 'Vid. dép.', 'deux fins de ligne, pièce de bout = kit');
const opts = endOptionsHTML(false, 'purge_dep', s => s); ok('e1', /<option value="purge_dep" selected>Purge déportée<\/option>/.test(opts) && /value="vidange_dep"/.test(opts), 'proposées dans la liste « Fin de ligne » de la fiche');
ok('e1', END_TYPES.some(t => t[0] === 'purge_dep' && t[2] === 'fin') && END_TYPES.some(t => t[0] === 'vidange_dep'), 'connues des quantités (extrémités)');
// e2 : 40 m tout droit, fin « purge déportée » — le té est posé par le Concepteur (main.js) : spécial atEnd + dep
const pts = [[0, 0], [40, 0]]; const L = polyLen(pts);
const mk = (et, pk) => { const sp = { id: 'end:pvdep:end', type: 'tee', vert: pk === 'purge' ? 'up' : 'down', pvKind: pk, dep: true, atEnd: true }; const T = cat.tee(100, pk === 'purge' ? (rules.purgeDN || 25) : (rules.vidangeDN || 40), rules.teeTypeParDefaut); sp.m = Math.max(T.L / 2, L - (cat.endcap(100).L || 0.3) - T.L / 2);
  return buildConduit({ dn: 100, cat, rules, bar: 12, pts, endStart: 'sousstation', endEnd: et, specials: [sp] }); };
const rP = mk('purge_dep', 'purge'), rV = mk('vidange_dep', 'vidange'), rK = buildConduit({ dn: 100, cat, rules, bar: 12, pts, endStart: 'sousstation', endEnd: 'kit', specials: [] });
const last = r => r.pieces[r.pieces.length - 1], prev = r => r.pieces[r.pieces.length - 2];
ok('e2', last(rP).kind === 'endcap' && last(rP).sub === 'purge_dep' && /kit fin de ligne DN100 .* purge déportée/.test(last(rP).ref), 'au bout : le kit fin de ligne (« purge déportée »)');
ok('e2', prev(rP).kind === 'tee' && prev(rP).vert === 'up' && prev(rP).dep === true && /té de purge DN100\/\d+ .* purge déportée vers un regard/.test(prev(rP).ref), 'collé au kit : le té de purge, branche vers le haut, déporté : ' + prev(rP).ref);
ok('e2', prev(rV).kind === 'tee' && prev(rV).vert === 'down' && prev(rV).dep === true && last(rV).sub === 'vidange_dep', 'vidange déportée : té branche vers le bas');
ok('e2', rP.welds.length === rK.welds.length + 1 && rP.welds.filter(w => w.sst).length === rK.welds.filter(w => w.sst).length, `soudures : le té collé au kit en ajoute une sur la conduite (${rK.welds.length} → ${rP.welds.length}), la soudure contre le kit reste le point de bout de ligne`);
// e3 : quantités d'un tracé (remise du traceur : els d'une conduite + soudures)
const els = rP.pieces.map(p => ({ kind: p.kind === 'tube' ? 'pipe' : p.kind, dn: p.dn, len: p.L, sub: p.sub, vert: p.vert, pvKind: p.pvKind, dnb: p.dnb, dep: p.dep }));
const line = { id: 'L1', els, joints: rP.welds.map((w, i) => ({ idx: w.i, sst: w.sst })), endType: 'purge_dep', startType: 'sousstation', dn: 100 };
const lineV = { id: 'L2', els: rV.pieces.map(p => ({ kind: p.kind === 'tube' ? 'pipe' : p.kind, dn: p.dn, len: p.L, sub: p.sub, vert: p.vert, pvKind: p.pvKind, dnb: p.dnb, dep: p.dep })), joints: [], endType: 'vidange_dep', startType: 'sousstation', dn: 100 };
const q = traceQtyOf({ lines: [line, lineV], meta: [line, lineV] });
const tot = k => q.rows.reduce((s, r) => s + (+r[k] || 0), 0);
console.log('e3', J(q.ext), J(q.rows.map(r => ({ dn: r.dn, purges: r.purges, purgesDep: r.purgesDep, vidanges: r.vidanges, vidangesDep: r.vidangesDep }))), J((q.pcs || []).filter(p => p.kind === 'tee')));
ok('e3', tot('purges') === 1 && tot('purgesDep') === 1 && tot('vidanges') === 1 && tot('vidangesDep') === 1, '1 purge (dont 1 déportée), 1 vidange (dont 1 déportée)');
ok('e3', q.ext.purge_dep && q.ext.purge_dep['100'] === 1 && q.ext.vidange_dep && q.ext.vidange_dep['100'] === 1, 'extrémités : purge déportée DN100 × 1, vidange déportée DN100 × 1');
ok('e3', (q.pcs || []).some(p => p.kind === 'tee' && p.pv === 'purge' && p.dep) && (q.pcs || []).some(p => p.kind === 'kit'), 'pièces : té de purge déportée, kit fin de ligne');
// e4 : chiffrage d'une zone
const Q = qOfTrace(q); ok('e4', Q.pvDep && Q.pvDep.purges && Object.values(Q.pvDep.purges).reduce((s, x) => s + x, 0) === 1, 'les déportées suivent jusqu\'au chiffrage');
ok('e4', typeFor(null, 'purge_dep') === null && typeFor(null, 'vidange_dep') === null, 'pas un panier de sous-station ni de raccordement (elles vont aux purges / vidanges)');
const z = { purges: { dn: 25, paires: 0, deporte: false }, vidanges: { dn: 40, type: 'gravite', paires: 0, deporte: false } };
let r = fillZone(z, Q, null, {}); ok('e4', z.purges.paires === 1 && z.purges.deporte === true && z.vidanges.deporte === true && r.notes.some(t => /toutes déportées/.test(t)), 'toutes déportées : « déporté » coché (purges et vidanges)');
const Q2 = { pv: { purges: { 25: 3 }, vidanges: {} }, pvDep: { purges: { 25: 1 }, vidanges: {} } }; r = fillZone(z, Q2, null, {});
ok('e4', z.purges.paires === 3 && r.warn.some(t => /1 purge déportée sur 3 .*réglage « déporté »/.test(t)), 'une partie seulement : signalé — ' + r.warn.join(' | '));
const z3 = { purges: { dn: 25, paires: 2, deporte: true }, qtInfo: { pvDep: { purges: 2 } } }; r = fillZone(z3, { pv: { purges: { 25: 2 }, vidanges: {} } }, null, {});
ok('e4', z3.purges.deporte === false, 'plus aucune déportée au tracé : décoché (c\'est le tracé qui l\'avait coché)');
const z4 = { purges: { dn: 25, paires: 2, deporte: true } }; fillZone(z4, { pv: { purges: { 25: 2 }, vidanges: {} } }, null, {});
ok('e4', z4.purges.deporte === true, 'coché à la main (pas par le tracé) : gardé');
console.log(Object.entries(C).map(([k, v]) => k + (v ? ' ✓' : ' ✗')).join('  '));
console.log(ko ? `${ko} ÉCHEC(S) sur ${n}` : `TOUT VERT (${n} contrôles)`);
process.exit(ko ? 1 : 0);
