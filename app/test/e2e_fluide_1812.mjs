// e2e_fluide_1812.mjs — 18/12/2026 (Ethan : « c'est mieux mais c'est toujours lourd le dessin, dans Commerce Saint-Lô phase 2 zone rouge notamment, zoomer,
// dézoomer, déplacer les pièces » ; « pouvoir tout décocher / cocher plus rapidement ») — Tracé Concepteur, réseau et plan FICTIFS écrits par le test.
//  g1 fenêtre : zoomé sur une rue, seules les lignes autour de l'écran sont dessinées ; glisser loin → les lignes de là-bas arrivent
//  g2 glisser une soudure : seule sa ligne est recalculée et redessinée (les autres lignes gardent leur dessin) ; au lâcher, numéros de soudure uniques
//  g3 glisser un sommet d'une rue : ses branchements suivent (départ toujours sur la rue), dessin partiel pendant le geste
//  g4 dézoomé : pas de ronds de soudure sous 0,8 px/m, pas de zones de prise sous 1,5 px/m ; zoomé : tout est là
//  g5 listes de calques : ◧ Calques (Tout masquer, Inverser, clic sur la ligne, Maj + clic, glisser sur plusieurs lignes ; fond refait une fois)
//  g6 ⚙ calques du réseau et 🪄 dessin auto : Tout cocher / Tout décocher / Inverser
//  g7 aucune erreur de page
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
const BASE = process.env.BASE || 'http://localhost:8826';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1366, height: 820 } }); const logs = [];
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message.slice(0, 300))); page.on('dialog', d => { logs.push('DIALOG: ' + d.message().slice(0, 200)); d.accept(); });
const C = {}; const ok = (k, c, m) => { C[k] = C[k] === undefined ? !!c : (C[k] && !!c); console.log(c ? 'ok' : 'ÉCHEC', k, m || ''); };
await page.goto(BASE + '/traceur.html'); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('trace-kv'); }); await page.reload(); await page.waitForTimeout(700);
// réseau fictif : 12 rues de 320 m, 4 branchements chacune, une vanne par ligne
const NR = 12, NA = 4;
await page.evaluate(({ NR, NA }) => { const S = window.MAQ.state; const L = []; let id = 1;
  for (let r = 0; r < NR; r++) { const y0 = 40 + r * 60; const pts = []; for (let j = 0; j <= 10; j++) pts.push([20 + j * 32, y0 + (j % 2 ? 2 : 0)]);
    const lid = 'L' + (id++); L.push({ id: lid, name: 'Rue ' + lid, dn: [100, 150, 200][r % 3], bar: 12, pts, specials: [{ id: 'v' + lid, type: 'valve', m: 12 }], parent: null, inv: true });
    for (let a = 0; a < NA; a++) { const m = 40 + a * 70; const x = 20 + m, y = y0 + (Math.floor(m / 32) % 2 ? 2 : 0) * 0; const P = pts.reduce((best, p, j) => best, null);
      const q = (() => { let acc = 0; for (let j = 1; j < pts.length; j++) { const s = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); if (acc + s >= m) { const t = (m - acc) / s; return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t]; } acc += s; } return pts[pts.length - 1]; })();
      const sg = a % 2 ? 1 : -1; const aid = 'L' + (id++); L.push({ id: aid, name: 'Br ' + aid, dn: [50, 65][a % 2], bar: 12, pts: [q, [q[0], q[1] + sg * 14], [q[0] + 5, q[1] + sg * 22]], specials: [], parent: { line: lid, m, side: sg }, inv: true }); } }
  S.lines = L; S.seq = id; window.MAQ.setMode('select'); window.MAQ.rebuild(); }, { NR, NA });
await page.waitForTimeout(400);
const groups = () => page.evaluate(() => [...document.querySelectorAll('#netLines > g[data-lg]')].map(g => g.getAttribute('data-lg')));
const view = (k, cx, cy) => page.evaluate(({ k, cx, cy }) => { const S = window.MAQ.state; const W = document.querySelector('#svg').clientWidth, H = document.querySelector('#svg').clientHeight; S.view.k = k; S.view.tx = W / 2 - cx * k; S.view.ty = H / 2 - cy * k; window.MAQ.applyView(); }, { k, cx, cy });
// g1 fenêtre
const total = await page.evaluate(() => window.MAQ.state.lines.length);
await view(8, 120, 40); await page.waitForTimeout(600);
let G = await groups(); const far = await page.evaluate(() => window.MAQ.state.lines.find(l => l.name === 'Rue L56').id);
ok('g1', G.length > 0 && G.length < total / 3 && !G.includes(far), `zoomé : ${G.length} lignes dessinées sur ${total}, la rue du bas (${far}) pas dessinée`);
await view(8, 120, 40 + 11 * 60); await page.waitForTimeout(700);
G = await groups(); ok('g1', G.includes(far), 'glisser jusqu\'à la rue du bas : elle est dessinée');
// g2 glisser une soudure : dessin partiel
await view(10, 120, 40); await page.waitForTimeout(700);
const prep = await page.evaluate(() => { const S = window.MAQ.state; const l = S.lines[0]; const B = S.built[l.id]; const w = B.A.welds.find(x => { const a = B.A.pieces[x.i], b = B.A.pieces[x.i + 1]; return a && b && a.kind === 'tube' && b.kind === 'tube' && x.m > 50 && x.m < 130; });
  const other = [...document.querySelectorAll('#netLines > g[data-lg]')].find(g => g.getAttribute('data-lg') !== l.id && g.firstElementChild); other.firstElementChild.__marque = 1;
  const el = [...document.querySelectorAll('#net circle.weld.hit')].find(e => e.dataset.id === w.id); const r = el.getBoundingClientRect(); return { line: l.id, other: other.getAttribute('data-lg'), x: r.left + r.width / 2, y: r.top + r.height / 2, renders: window.MAQ.perf.net() }; });
await page.mouse.move(prep.x, prep.y); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(prep.x + i * 3, prep.y);
const mid = await page.evaluate(({ other }) => { const g = [...document.querySelectorAll('#netLines > g[data-lg]')].find(x => x.getAttribute('data-lg') === other); return { kept: !!(g && g.firstElementChild && g.firstElementChild.__marque), renders: window.MAQ.perf.net() }; }, prep);
await page.mouse.up(); await page.waitForTimeout(400);
const after = await page.evaluate(id => { const S = window.MAQ.state; const l = S.lines.find(x => x.id === id); const ids = []; Object.values(S.built).forEach(B => ['A', 'R'].forEach(c => B[c].welds.forEach(w => ids.push(w.id)))); return { cuts: (l.cuts || []).map(c => c.m), uniq: new Set(ids).size === ids.length, n: ids.length }; }, prep.line);
ok('g2', mid.kept && mid.renders > prep.renders, 'pendant le glisser : les autres lignes gardent leur dessin, seule la ligne de la soudure est redessinée');
ok('g2', after.cuts.length === 1 && after.uniq, `soudure coulissée (PK ${after.cuts[0]}), ${after.n} n° de soudure tous différents après le lâcher`);
// g3 glisser un sommet d'une rue : les branchements suivent
await page.evaluate(id => { const S = window.MAQ.state; S.sel = { kind: 'line', id }; S.selV = []; window.MAQ.rebuild(); }, prep.line); await page.waitForTimeout(300);
const vt = await page.evaluate(id => { const el = document.querySelector(`#net .vtx[data-line="${id}"][data-i="2"]`); if (!el) return null; const r = el.getBoundingClientRect(); const other = [...document.querySelectorAll('#netLines > g[data-lg]')].find(g => { const lid = g.getAttribute('data-lg'); const L = window.MAQ.state.lines.find(x => x.id === lid); return lid !== id && L && !(L.parent && L.parent.line === id) && g.firstElementChild; }); if (other) other.firstElementChild.__marque = 2; return { x: r.left + r.width / 2, y: r.top + r.height / 2, other: other && other.getAttribute('data-lg') }; }, prep.line);
await page.mouse.move(vt.x, vt.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(vt.x, vt.y + i * 3);
const midV = await page.evaluate(other => { const g = [...document.querySelectorAll('#netLines > g[data-lg]')].find(x => x.getAttribute('data-lg') === other); return !!(g && g.firstElementChild && g.firstElementChild.__marque === 2); }, vt.other);
await page.mouse.up(); await page.waitForTimeout(400);
const att = await page.evaluate(id => { const S = window.MAQ.state; const P = S.lines.find(x => x.id === id); const kids = S.lines.filter(l => l.parent && l.parent.line === id); const pr = (pts, q) => { let best = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const vx = b[0] - a[0], vy = b[1] - a[1]; const L2 = vx * vx + vy * vy; let t = ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L2; t = Math.max(0, Math.min(1, t)); best = Math.min(best, Math.hypot(q[0] - a[0] - vx * t, q[1] - a[1] - vy * t)); } return best; };
  return { moved: Math.abs(P.pts[2][1] - (40 + 0)) > 2, kids: kids.length, onLine: kids.every(k => pr(P.pts, k.pts[0]) < 1e-3), built: kids.every(k => !!S.built[k.id]) }; }, prep.line);
ok('g3', vt && midV && att.moved && att.kids === NA && att.onLine && att.built, 'sommet glissé : dessin partiel pendant le geste, les 4 branchements restent accrochés à la rue : ' + JSON.stringify(att));
// g4 niveaux de détail
const lod = async k => { await view(k, 180, 360); await page.waitForTimeout(600); return page.evaluate(() => ({ welds: document.querySelectorAll('#net circle.weld:not(.hit)').length, hits: document.querySelectorAll('#net circle.weld.hit').length, phit: document.querySelectorAll('#net path.piece.hit').length })); };
const l05 = await lod(0.5), l1 = await lod(1), l3 = await lod(3);
console.log('détail', JSON.stringify({ l05, l1, l3 }));
ok('g4', l05.welds === 0 && l05.hits === 0 && l1.welds > 0 && l1.hits === 0 && l1.phit === 0 && l3.hits > 0 && l3.phit > 0, 'dézoomé : sans ronds (0,5), ronds sans zones de prise (1), tout (3)');
// g5 listes de calques : plan fictif à 8 calques
const E = []; const f = v => (+v).toFixed(3); const LAYS = ['VOIRIE', 'BATI', 'CADASTRE', 'TEXTES', 'ARBRES', 'EAU', 'GAZ', 'RCU_AXE'];
LAYS.forEach((lay, i) => { for (let k = 0; k < 6; k++) E.push('0', 'LINE', '8', lay, '10', f(300000 + k * 20), '20', f(6700000 + i * 15), '30', '0', '11', f(300000 + k * 20 + 15), '21', f(6700000 + i * 15 + 5), '31', '0'); });
const file = join(tmpdir(), 'trace_e2e_fluide.dxf'); writeFileSync(file, ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...E, '0', 'ENDSEC', '0', 'EOF'].join('\n'));
await page.setInputFiles('#bgAdd', file); await page.waitForFunction(() => { const b = window.MAQ.state.bg; return b && b.plans && b.plans[0] && b.plans[0].drawing && !document.querySelector('#prog'); }, null, { timeout: 30000 });
await page.evaluate(() => { const d = document.querySelector('#autoInvite [data-ab="invNo"]'); if (d) d.click(); });
const pid = await page.evaluate(() => window.MAQ.state.bg.plans[0].id);
await page.evaluate(id => window.MAQ.perf.vis(id), pid); await page.waitForSelector('#modalBody .dxfVisLay');
const visState = () => page.evaluate(() => ({ boxes: [...document.querySelectorAll('#modalBody .dxfVisLay')].map(c => c.checked), hide: (window.MAQ.state.bg.plans[0].hide || []).length, bg: window.MAQ.perf.bg() }));
const nL = (await visState()).boxes.length;
await page.click('#modalBody [data-v="none"]'); await page.waitForTimeout(100); let vs = await visState();
ok('g5', nL >= 8 && vs.boxes.every(b => !b) && vs.hide === nL, `☐ Tout masquer : ${nL} calques masqués`);
await page.click('#modalBody [data-v="inv"]'); await page.waitForTimeout(100); vs = await visState(); ok('g5', vs.boxes.every(b => b) && vs.hide === 0, '⇄ Inverser : tout revient');
const rowCell = i => page.evaluate(i => { const tr = document.querySelectorAll('#modalBody .dxfLays tr')[i + 1]; const td = tr.children[1]; const r = td.getBoundingClientRect(); return [r.left + 10, r.top + r.height / 2]; }, i);
const bg0 = (await visState()).bg;
let p0 = await rowCell(0); await page.mouse.click(p0[0], p0[1]); await page.waitForTimeout(50);
vs = await visState(); ok('g5', vs.boxes[0] === false && vs.boxes.slice(1).every(b => b), 'clic sur le nom du calque : il se décoche');
let p3 = await rowCell(3); await page.keyboard.down('Shift'); await page.mouse.click(p3[0], p3[1]); await page.keyboard.up('Shift'); await page.waitForTimeout(50);
vs = await visState(); ok('g5', vs.boxes.slice(0, 4).every(b => !b) && vs.boxes.slice(4).every(b => b), 'Maj + clic : les calques 1 à 4 décochés d\'un coup');
const p4 = await rowCell(4), p6 = await rowCell(6); await page.mouse.move(p4[0], p4[1]); await page.mouse.down(); await page.mouse.move(p4[0], (p4[1] + p6[1]) / 2, { steps: 4 }); await page.mouse.move(p6[0], p6[1], { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(50);
vs = await visState(); ok('g5', vs.boxes.slice(0, 7).every(b => !b) && vs.boxes.slice(7).every(b => b), 'appuyer et glisser sur 3 calques : décochés d\'un geste');
await page.waitForTimeout(400); vs = await visState();
ok('g5', vs.hide === 7 && vs.bg - bg0 <= 2, `fond refait une fois après la série (pas à chaque case) : ${vs.bg - bg0} redessin(s), ${vs.hide} masqués`);
await page.click('#dxfVisOk');
// g6 ⚙ et 🪄
await page.evaluate(() => document.querySelector('#bgLayers').click()); await page.waitForSelector('#modalBody .dxfLay', { timeout: 5000 });
const bar = await page.evaluate(() => !!document.querySelector('#modalBody .casesBar [data-cases="0"]'));
await page.click('#modalBody .casesBar [data-cases="1"]'); const allOn = await page.evaluate(() => [...document.querySelectorAll('#modalBody .dxfLay')].every(c => c.checked));
await page.click('#modalBody .casesBar [data-cases="0"]'); const allOff = await page.evaluate(() => [...document.querySelectorAll('#modalBody .dxfLay')].every(c => !c.checked));
await page.click('#dxfCancel');
await page.evaluate(() => window.MAQ.auto.open(window.MAQ.state.bg.plans[0])); await page.waitForSelector('#autoGo', { timeout: 5000 });
const autoBar = await page.evaluate(() => !!document.querySelector('#modalBody .casesBar'));
await page.click('#modalBody .casesBar [data-cases="inv"]'); const inv = await page.evaluate(() => [...document.querySelectorAll('#modalBody .autoLay')].map(c => c.checked));
await page.click('#autoCancel');
ok('g6', bar && allOn && allOff && autoBar && inv.length > 0, `⚙ : Tout cocher / Tout décocher ; 🪄 : barre présente, Inverser (${inv.filter(Boolean).length}/${inv.length} cochés)`);
console.log(logs); ok('g7', !logs.some(l => /PAGEERROR/.test(l)), 'aucune erreur de page');
await browser.close();
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(Object.entries(C).map(([k, v]) => k + (v ? ' ✓' : ' ✗')).join('  '));
console.log(ko.length ? 'ÉCHECS : ' + ko.join(', ') : 'TOUT VERT');
process.exit(ko.length ? 1 : 0);
