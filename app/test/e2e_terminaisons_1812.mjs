// e2e_terminaisons_1812.mjs — 18/12/2026 (Ethan : « code aussi des nouvelles terminaisons de réseau, vidange déportée et purges déportées ») — Tracé Concepteur, réseau FICTIF.
//  d1 fiche de la ligne → Extrémités : « Purge déportée » et « Vidange déportée » proposées en fin de ligne
//  d2 fin « Purge déportée » : kit + té de purge collé au kit sur chaque conduite (déporté), symbole de purge sur le plan, fiche du té expliquée
//  d3 « Vidange déportée » : té branche vers le bas ; au départ d'une ligne : té au début
//  d4 la ligne a déjà une purge de bout choisie à la main : pas de deuxième té ; retour à « Kit fin de ligne » : le té disparaît
//  d5 aucune erreur de page ; d6 enregistré dans Tracé : l'appli la compte (purges dont déportées, extrémités)
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8826';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1366, height: 820 } }); const logs = [];
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message.slice(0, 300))); page.on('dialog', d => { logs.push('DIALOG: ' + d.message().slice(0, 200)); d.accept(); });
const C = {}; const ok = (k, c, m) => { C[k] = C[k] === undefined ? !!c : (C[k] && !!c); console.log(c ? 'ok' : 'ÉCHEC', k, m || ''); };
await page.goto(BASE + '/traceur.html'); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('trace-kv'); }); await page.reload(); await page.waitForTimeout(700);
await page.evaluate(() => { const S = window.MAQ.state; S.lines = [{ id: 'L1', name: 'Ligne L1', dn: 100, bar: 12, pts: [[20, 40], [80, 40], [80, 70]], specials: [], parent: null, inv: true }, { id: 'L2', name: 'Ligne L2', dn: 80, bar: 12, pts: [[20, 120], [90, 120]], specials: [], parent: null, inv: true }]; S.seq = 3; window.MAQ.setMode('select'); S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; window.MAQ.rebuild();
  const W = document.querySelector('#svg').clientWidth, H = document.querySelector('#svg').clientHeight; S.view.k = 9; S.view.tx = W / 2 - 60 * 9; S.view.ty = H / 2 - 70 * 9; window.MAQ.applyView(); window.MAQ.rebuild(); });
await page.waitForTimeout(400);
const endSel = '#panel #lineEnd';
const opts = await page.evaluate(s => { const el = document.querySelector(s); return el ? [...el.querySelectorAll('optgroup')].map(g => [g.label, [...g.querySelectorAll('option')].map(o => o.value)]) : null; }, endSel);
ok('d1', opts && opts[0][0] === 'Fin de ligne' && opts[0][1].includes('purge_dep') && opts[0][1].includes('vidange_dep'), 'Extrémités → fin : ' + JSON.stringify(opts && opts[0]));
const built = id => page.evaluate(id => { const B = window.MAQ.state.built[id]; const f = c => { const P = B[c].pieces; return { last: P[P.length - 1] && { kind: P[P.length - 1].kind, sub: P[P.length - 1].sub }, prev: P[P.length - 2] && { kind: P[P.length - 2].kind, vert: P[P.length - 2].vert, dep: !!P[P.length - 2].dep, id: P[P.length - 2].id }, first: P[0] && { kind: P[0].kind }, second: P[1] && { kind: P[1].kind, vert: P[1].vert, dep: !!P[1].dep }, pv: P.filter(p => p.kind === 'tee' && p.vert).length }; }; return { A: f('A'), R: f('R') }; }, id);
await page.selectOption(endSel, 'purge_dep'); await page.waitForTimeout(400);
let b = await built('L1');
ok('d2', ['A', 'R'].every(c => b[c].last.kind === 'endcap' && b[c].last.sub === 'purge_dep' && b[c].prev.kind === 'tee' && b[c].prev.vert === 'up' && b[c].prev.dep && b[c].pv === 1), 'aller et retour : kit au bout, té de purge collé, déporté : ' + JSON.stringify(b));
const sym = await page.evaluate(() => document.querySelectorAll('#net [data-lg="L1"] polygon.pv.purge').length);
ok('d2', sym === 2, `symbole de purge sur le plan (aller + retour) : ${sym}`);
await page.evaluate(id => { const S = window.MAQ.state; const B = S.built.L1; const p = B.A.pieces[B.A.pieces.length - 2]; S.sel = { kind: 'piece', line: 'L1', cond: 'A', id: p.id }; S.tab = 'sel'; window.MAQ.rebuild(); }, b.A.prev.id); await page.waitForTimeout(300);
const card = await page.evaluate(() => document.querySelector('#panel').textContent);
ok('d2', /Purge déportée — posée d'office par la terminaison de la ligne/.test(card) && /purge déportée vers un regard/.test(card), 'fiche du té : « posée d\'office par la terminaison »');
// d3 vidange déportée + départ
await page.evaluate(() => { const S = window.MAQ.state; S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; window.MAQ.rebuild(); }); await page.waitForTimeout(200);
await page.selectOption(endSel, 'vidange_dep'); await page.waitForTimeout(300); b = await built('L1');
ok('d3', ['A', 'R'].every(c => b[c].prev.kind === 'tee' && b[c].prev.vert === 'down' && b[c].prev.dep && b[c].last.sub === 'vidange_dep'), 'vidange déportée : branche vers le bas');
await page.evaluate(() => { const S = window.MAQ.state; S.lines.find(l => l.id === 'L2').startType = 'purge_dep'; window.MAQ.rebuild(); }); await page.waitForTimeout(200); b = await built('L2');
ok('d3', ['A', 'R'].every(c => b[c].first.kind === 'endcap' && b[c].second.kind === 'tee' && b[c].second.vert === 'up' && b[c].second.dep), 'au départ d\'une ligne : kit puis té de purge');
// d4 purge de bout déjà choisie à la main ; retour au kit
await page.evaluate(() => { const S = window.MAQ.state; const l = S.lines.find(x => x.id === 'L1'); l.endType = 'purge_dep'; l.specials = [{ id: 'pvm', type: 'tee', vert: 'up', pvKind: 'purge', atEnd: true, m: 85 }]; window.MAQ.rebuild(); }); await page.waitForTimeout(200); b = await built('L1');
ok('d4', b.A.pv === 1 && b.R.pv === 1 && !b.A.prev.dep, 'purge de bout déjà choisie : un seul té (le sien)');
await page.evaluate(() => { const S = window.MAQ.state; const l = S.lines.find(x => x.id === 'L1'); l.specials = []; S.sel = { kind: 'line', id: 'L1' }; window.MAQ.rebuild(); }); await page.waitForTimeout(200);
await page.selectOption(endSel, 'kit'); await page.waitForTimeout(300); b = await built('L1');
ok('d4', b.A.pv === 0 && b.R.pv === 0 && b.A.last.sub === 'kit', 'retour à « Kit fin de ligne » : plus de té');
// d6 enregistré dans Tracé : l'appli compte la purge déportée (quantitatif : purges dont déportées, extrémités)
await page.evaluate(() => { const S = window.MAQ.state; const l = S.lines.find(x => x.id === 'L1'); l.endType = 'purge_dep'; window.MAQ.rebuild(); }); await page.waitForTimeout(200);
await page.click('#bSave'); await page.waitForSelector('#svOk', { timeout: 5000 }); await page.click('#svOk'); await page.waitForSelector('#svGo', { timeout: 20000 }); await page.click('#svGo');
await page.waitForFunction(() => window.TRACE && window.TRACE.quanti && document.querySelector('#siteSel') && document.querySelector('#siteSel').value, null, { timeout: 30000 }); await page.waitForTimeout(1500);
const q = await page.evaluate(() => { const q = window.TRACE.quanti.qty(); return q ? { ext: q.ext, pd: q.rows.reduce((s, r) => s + (+r.purgesDep || 0), 0), p: q.rows.reduce((s, r) => s + (+r.purges || 0), 0) } : null; });
console.log('appli', JSON.stringify(q));
ok('d6', q && q.ext && q.ext.purge_dep && q.ext.purge_dep['100'] === 1 && q.ext.purge_dep['80'] === 1 && q.p === 2 && q.pd === 2, 'appli : 2 purges déportées (fin de L1, départ de L2) comptées avec les purges, extrémités « purge déportée » DN100 et DN80');
console.log(logs); ok('d5', !logs.some(l => /PAGEERROR/.test(l)), 'aucune erreur de page');
await browser.close();
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(Object.entries(C).map(([k, v]) => k + (v ? ' ✓' : ' ✗')).join('  '));
console.log(ko.length ? 'ÉCHECS : ' + ko.join(', ') : 'TOUT VERT');
process.exit(ko.length ? 1 : 0);
