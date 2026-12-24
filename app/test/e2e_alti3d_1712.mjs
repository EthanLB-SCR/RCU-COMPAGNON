// e2e_alti3d_1712.mjs — 17/12/2026 (Ethan : « ça doit pas se jouer sur la prof, je dois pouvoir mettre lyre verticale ou en passage sur la vue 3D, pouvoir bouger
// à la souris l'altimétrie, orienter mes coudes, des soudures… je dois pouvoir dessiner ça »). Réseau FICTIF, sans profondeur de pose saisie, rien ne part au serveur.
//  e1  🧊 sans profondeur : grille au niveau des conduites ; boutons « ＋ Lyre verticale », « ＋ Passage », ↶ ↷ ; fiche d'aide
//  e2  « ＋ Lyre verticale » puis clic sur la conduite → lyre posée, centrée sur le clic (H 2 m, W 3 m au DN100), sélectionnée, fiche ouverte ; le moteur compte 4 coudes 90° par conduite
//  e3  la souris tire le ● du fond vers le bas → la lyre est plus profonde (H augmente, PK inchangé) ; recalcul (tube + 2H)
//  e4  la souris tire le ◆ de fin le long de la ligne → plus large (W augmente)
//  e5  fiche : coudes 45° → passage (4 coudes 45°, jambes inclinées) ; « ↑ Dessus » → vers le haut ; H saisi 1,5 m
//  e6  une soudure entre deux tubes : clic (sa fiche), puis glissée le long du tube → soudure coulissée (coupe), barres recalculées
//  e7  Ctrl+Z dans la 3D annule (la coupe disparaît), Ctrl+Y rétablit
//  e8  clic sur un coude du passage → sa fiche, « Régler le passage » ; Suppr supprime le passage, ↶ le remet ; Échap désélectionne puis ferme
//  e9  plan 2D : repère « passage ↑ 1,5 m (45°) » ; clic → 3D avec le passage déjà sélectionné ; « Pièce » propose « Passage » (coudes 45° / 30° / 15°) ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await W(800);
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM'; S.prof = null;
  S.lines = [{ id: 'L1', name: 'Ligne fictive 3D', dn: 100, bar: 12, inv: false, pts: [[0, 0], [120, 0]], specials: [], parent: null, startType: 'sousstation', endType: 'kit' }];
  S.seq = 2; window.MAQ.setMode('select'); S.view = { k: 6, tx: 280, ty: 420 }; window.MAQ.applyView(); window.MAQ.rebuild(); });
const st = () => page.evaluate(() => window.__vue3d && window.__vue3d.etat());
const spec = () => page.evaluate(() => JSON.parse(JSON.stringify((window.MAQ.state.lines[0].specials || []).filter(s => s.type === 'lyreV'))));
const built = () => page.evaluate(() => { const B = window.MAQ.state.built.L1; return ['A', 'R'].map(c => ({ lv: B[c].pieces.filter(p => p.lyreV).map(p => p.angle), sumL: +B[c].pieces.reduce((s, p) => s + (p.L || 0), 0).toFixed(2), zmin: B[c].p3 ? Math.min(...B[c].p3.map(q => q[2])) : 0, zmax: B[c].p3 ? Math.max(...B[c].p3.map(q => q[2])) : 0 })); });
const drag = async (from, dx, dy) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); await page.mouse.move(from[0] + dx * 0.3, from[1] + dy * 0.3, { steps: 4 }); await page.mouse.move(from[0] + dx, from[1] + dy, { steps: 6 }); await page.mouse.up(); await W(500); };
// e1
await page.click('#z3d'); await W(500);
const e1 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), btn: [...document.querySelectorAll('.v3d .v3h button')].map(b => b.textContent.trim()), pane: (document.querySelector('.v3d .v3p') || {}).textContent || '', info: (document.querySelector('.v3d .v3i') || {}).textContent || '' }));
console.log('e1) 3D éditable :', J({ ...e1, pane: e1.pane.slice(0, 120), info: e1.info.slice(0, 90) }));
C.e1 = e1.open && ['＋ Lyre verticale', '＋ Passage', '↶', '↷', 'Dessus', 'Biais', 'Côté'].every(t => e1.btn.includes(t)) && /Dessiner : « ＋ Lyre verticale », « ＋ Passage » ou « ⇕ Tronçon », puis la conduite/.test(e1.pane) /* 23/12 : aide en trois lignes */ && /grille au niveau des conduites/.test(e1.info) && !/profondeur de pose non renseignée/.test(e1.info);
// e2 : poser une lyre au clic
await page.evaluate(() => window.__vue3d.centrer(60, 0, 0)); await page.evaluate(() => window.__vue3d.zoom(14)); await W(200);
await page.click('.v3d button[data-e="lyre"]'); await W(200); const m2 = (await st()).mode;
const p60 = await page.evaluate(() => window.__vue3d.ecran(60, 0.175, 0));
await page.mouse.click(p60[0], p60[1]); await W(700);
const s2 = await spec(); const b2 = await built(); const e2 = await st(); const pane2 = await page.evaluate(() => document.querySelector('.v3d .v3p').textContent);
console.log('e2) poser :', J({ m2, s2, b2, sel: e2.sel, msg: e2.msg, pane: pane2.slice(0, 80) }));
C.e2 = m2 === 'lyre' && s2.length === 1 && s2[0].H === 2 && s2[0].W === 3 && Math.abs(s2[0].m - 58.5) < 0.6 && s2[0].dir === 'down' && !s2[0].A && e2.sel && e2.sel.kind === 'obj' && e2.sel.id === s2[0].id && e2.mode === null
  && /⇅ Lyre verticale — Ligne fictive 3D/.test(pane2) && b2.every(c => J(c.lv) === J([90, 90, 90, 90]) && Math.abs(c.sumL - 124) < 0.02 && c.zmin === -2);
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti3d_pose.png' });
// e3 : tirer le fond vers le bas
let h = await page.evaluate(() => window.__vue3d.poignees());
await drag(h.bas, 0, 70);
const s3 = await spec(); const b3 = await built();
console.log('e3) fond tiré :', J({ s3, b3 }));
C.e3 = s3.length === 1 && s3[0].H > 2.3 && s3[0].dir === 'down' && Math.abs(s3[0].m - s2[0].m) < 0.31 && b3.every(c => Math.abs(c.sumL - (120 + 2 * s3[0].H)) < 0.05 && Math.abs(c.zmin + s3[0].H) < 0.01);
// e4 : tirer le bout de fin le long de la ligne
h = await page.evaluate(() => window.__vue3d.poignees());
const dir4 = await page.evaluate(() => { const a = window.__vue3d.ecran(60, 0, 0), b = window.__vue3d.ecran(61, 0, 0); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; });
await drag(h.fin, dir4[0] * dir4[2] * 2, dir4[1] * dir4[2] * 2);
const s4 = await spec();
console.log('e4) bout tiré :', J({ s4, dir4 }));
C.e4 = s4.length === 1 && s4[0].W > 4.5 && s4[0].W < 5.5 && Math.abs(s4[0].m - s3[0].m) < 0.01;
// e5 : fiche — 45° (passage), dessus, H 1,5
await page.click('.v3d .v3p button[data-p="A"][data-v="45"]'); await W(500);
await page.click('.v3d .v3p button[data-p="dir"][data-v="up"]'); await W(500);
await page.fill('.v3d .v3p input[data-p="H"]', '1.5'); await page.dispatchEvent('.v3d .v3p input[data-p="H"]', 'change'); await W(500);
const s5 = await spec(); const b5 = await built(); const pane5 = await page.evaluate(() => document.querySelector('.v3d .v3p').textContent);
console.log('e5) fiche :', J({ s5, b5, pane: pane5.slice(0, 90) }));
C.e5 = s5.length === 1 && s5[0].A === 45 && s5[0].dir === 'up' && s5[0].H === 1.5 && b5.every(c => J(c.lv) === J([45, 45, 45, 45]) && c.zmax === 1.5) && /⇅ Passage — Ligne fictive 3D/.test(pane5);
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti3d_passage.png' });
// e6 : une soudure entre deux tubes, glissée le long du tube
await page.evaluate(() => { window.__vue3d.centrer(24, 0, 0); window.__vue3d.zoom(22); }); await W(200);
const w6 = await page.evaluate(() => { const ws = window.__vue3d.soudures().filter(w => w.glisse && Math.abs(w.p[0] - 24) < 0.6); return ws.length ? window.__vue3d.soudure(ws[0].id) : null; });
let e6 = null;
if (w6) { await page.mouse.click(w6.ecran[0], w6.ecran[1]); await W(300); const sel6 = (await st()).sel; const pane6 = await page.evaluate(() => document.querySelector('.v3d .v3p').textContent);
  const d6 = await page.evaluate(() => { const a = window.__vue3d.ecran(24, 0, 0), b = window.__vue3d.ecran(25, 0, 0); return [b[0] - a[0], b[1] - a[1]]; });
  await drag(w6.ecran, d6[0] * 2, d6[1] * 2);
  const cuts = await page.evaluate(() => JSON.parse(JSON.stringify(window.MAQ.state.lines[0].cuts || [])));
  const near = await page.evaluate(() => window.MAQ.state.built.L1.A.welds.map(w => +w.m.toFixed(2)).filter(m => m > 20 && m < 30));
  e6 = { id: w6.id, sel6, pane: pane6.slice(0, 120), cuts, near, msg: (await st()).msg }; }
console.log('e6) soudure glissée :', J(e6));
C.e6 = !!e6 && e6.sel6 && e6.sel6.kind === 'weld' && /Entre deux tubes : glisse le rond/.test(e6.pane) && e6.cuts.length === 1 && e6.cuts[0].m > 25 && e6.cuts[0].m < 27 && e6.near.some(m => Math.abs(m - e6.cuts[0].m) < 0.3) && /Soudure coulissée/.test(e6.msg);
// e7 : Ctrl+Z / Ctrl+Y dans la 3D
await page.keyboard.press('Control+z'); await W(500); const c7a = await page.evaluate(() => (window.MAQ.state.lines[0].cuts || []).length);
await page.keyboard.press('Control+y'); await W(500); const c7b = await page.evaluate(() => (window.MAQ.state.lines[0].cuts || []).length);
console.log('e7) annuler / rétablir :', J({ c7a, c7b }));
C.e7 = c7a === 0 && c7b === 1;
// e8 : clic sur un coude du passage → sa fiche ; Suppr ; ↶ ; Échap
await page.evaluate(() => { window.__vue3d.centrer(60, 0, 0); window.__vue3d.zoom(22); }); await W(200);
const c8 = await page.evaluate(() => { const B = window.MAQ.state.built.L1.A; const p = B.pieces.find(x => x.lyreV && x.lyreV.k === 2); return p ? window.__vue3d.ecran(...p.c3) : null; });
let pane8 = '';
if (c8) { await page.evaluate(() => { const S = window.__vue3d; }); await page.mouse.click(c8[0], c8[1]); await W(300); pane8 = await page.evaluate(() => document.querySelector('.v3d .v3p').textContent); }
const sel8 = (await st()).sel;
await page.evaluate(() => { const b = document.querySelector('.v3d .v3p button[data-p="objsel"]'); if (b) b.click(); }); await W(250);
await page.keyboard.press('Delete'); await W(500); const d8 = (await spec()).length;
await page.click('.v3d button[data-e="undo"]'); await W(500); const u8 = (await spec()).length;
{ const bas = await page.evaluate(() => { const B = window.MAQ.state.built.L1.A; const ps = B.pieces.filter(x => x.lyreV); if (!ps.length) return null; const a = ps[1].c3, b = ps[2].c3; return window.__vue3d.ecran((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2); }); if (bas) { await page.mouse.click(bas[0], bas[1]); await W(250); } }
const selA = (await st()).sel;
await page.keyboard.press('Escape'); await W(200); const esc1 = await page.evaluate(() => !!document.querySelector('.v3d') && window.__vue3d.etat().sel);
await page.keyboard.press('Escape'); await W(250); const esc2 = await page.evaluate(() => !document.querySelector('.v3d'));
console.log('e8) coude / suppr / annuler / échap :', J({ pane8: pane8.slice(0, 160), sel8, d8, u8, selA, esc1, esc2 }));
C.e8 = !!c8 && sel8 && sel8.kind === 'coude' && /coude 2\/4 d'un passage/.test(pane8) && /Régler le passage/.test(pane8) && d8 === 0 && u8 === 1 && selA && selA.kind === 'obj' && esc1 === null && esc2;
// e9 : plan 2D, repère → 3D sélectionnée ; fenêtre « Pièce »
const r9 = await page.evaluate(() => [...document.querySelectorAll('#svg g.alti')].map(g => ({ k: g.dataset.kind, sid: g.dataset.sid || null, t: (g.querySelector('title') || {}).textContent || '' })));
const pos9 = await page.evaluate(() => { const g = document.querySelector('#svg g.alti[data-kind="lyreV"]'); if (!g) return null; const t = g.querySelector('.lyH') || g.querySelector('text'); const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
let sel9 = null; if (pos9) { await page.mouse.click(pos9[0], pos9[1]); await W(500); sel9 = (await st()).sel; await page.keyboard.press('Escape'); await W(150); await page.keyboard.press('Escape'); await W(250); }
await page.evaluate(() => { window.MAQ.state.sel = { kind: 'line', id: 'L1' }; window.MAQ.openAddModal('L1', 90); }); await W(200);
await page.evaluate(() => { const s = document.getElementById('addType'); s.value = 'passage'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await W(150);
const m9 = await page.evaluate(() => ({ A: document.getElementById('addLvA') ? [...document.getElementById('addLvA').options].map(o => o.value) : null, H: +(document.getElementById('addLvH') || {}).value, m: +document.getElementById('addM').value }));
await page.evaluate(() => document.getElementById('addCancel').click()); await W(150);
console.log('e9) plan 2D :', J({ r9, sel9, m9 }));
const spid = (await spec())[0].id;
C.e9 = r9.some(x => x.k === 'lyreV' && x.sid === spid && /Passage : la conduite monte de 1,5 m \(coudes 45°\)/.test(x.t)) && sel9 && sel9.kind === 'obj' && sel9.id === spid && J(m9.A) === J(['45', '30', '15']) && m9.H === 1.41 && Math.abs(m9.m - (90 - (3 + 2 * 1.41) / 2)) < 0.05 && !errs.length;
console.log('erreurs console :', J(errs));
console.log('RÉSULTAT', J(C)); const ok = Object.values(C).every(Boolean); console.log(ok ? 'OK' : 'ÉCHEC'); await b.close(); process.exit(ok ? 0 : 1);
