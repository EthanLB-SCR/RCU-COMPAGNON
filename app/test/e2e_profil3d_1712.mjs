// e2e_profil3d_1712.mjs — 17/12/2026 soir (Ethan : « je dois pouvoir monter et descendre en altimétrie et glisser mes angles, réorienter mon coude en face, à gauche,
// à droite » ; choix : profil en 3D, plan fixe). Réseau FICTIF, sans profondeur de pose, rien ne part au serveur.
//  p1  « ⇕ Tronçon » : appuyer sur la conduite du tronçon du milieu et tirer vers le bas → tout le tronçon entre ses deux coins descend : jambes posées sur les
//      coins (c1, c2), 4 coudes 90° par conduite, plus de coude de plan aux sommets 1 et 2 ; la lyre est choisie
//  p2  fiche : « jambe de départ sur le coin du sommet 1 : le coude du bas part à droite (virage de 90°) », « jambe de fin … du haut part à gauche »
//  p3  ◆ coude du haut glissé de 5 m le long du tronçon → la jambe quitte le coin (le coude de plan revient) ; ramené près du coin → l'aimant l'y repose
//  p4  ● coude du bas de la jambe de fin tiré vers le bas → plus profond, la jambe reste sur son coin
//  p5  vue Dessus : le carré du sommet 2 glissé de 5 m → le sommet bouge, la jambe posée dessus suit (ancre, largeur)
//  p6  clic sur une conduite (autre ligne) → fiche « Tronçon » ; « ↑ Monter » de 1,5 m → jambe de fin sur le coin, jambe de départ à ~1 m du départ
//  p7  plan 2D : fiche de la lyre → « Décrocher du coin » puis « Poser sur le coin » ; ligne retournée : les jambes gardent leurs coins (inversés)
//  p8  coudes 45° (passage) → les jambes quittent les coins (message) ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await W(800);
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM'; S.prof = null;
  S.lines = [{ id: 'L1', name: 'Ligne fictive coin', dn: 100, bar: 12, inv: false, pts: [[0, 0], [40, 0], [40, 30], [80, 30]], specials: [], parent: null, startType: 'sousstation', endType: 'kit' },
    { id: 'L2', name: 'Ligne fictive deux', dn: 100, bar: 12, inv: false, pts: [[0, 70], [50, 70], [50, 110]], specials: [], parent: null, startType: 'sousstation', endType: 'kit' }];
  S.seq = 3; window.MAQ.setMode('select'); S.view = { k: 6, tx: 280, ty: 200 }; window.MAQ.applyView(); window.MAQ.rebuild(); });
const spec = id => page.evaluate(id => JSON.parse(JSON.stringify((window.MAQ.state.lines.find(l => l.id === id).specials || []).filter(s => s.type === 'lyreV'))), id);
const built = id => page.evaluate(id => { const B = window.MAQ.state.built[id]; return ['A', 'R'].map(c => ({ c, bends: B[c].pieces.filter(p => p.kind === 'bend').map(p => (p.lyreV ? 'k' + p.lyreV.k : 'v' + p.vertex)), zmin: B[c].p3 ? Math.min(...B[c].p3.map(q => q[2])) : 0, err: B[c].notes.filter(n => n.kind === 'err').map(n => n.txt.slice(0, 120)) })); }, id);
const st = () => page.evaluate(() => window.__vue3d && window.__vue3d.etat());
const ecr = (x, y, z) => page.evaluate(([x, y, z]) => window.__vue3d.ecran(x, y, z || 0), [x, y, z]);
const pane = () => page.evaluate(() => (document.querySelector('.v3d .v3p') || {}).textContent || '');
const drag = async (from, to, n = 10) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); for (let i = 1; i <= n; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n); await W(120); await page.mouse.up(); await W(600); };
const vue = async (v, cx, cy, k) => { await page.evaluate(([v, cx, cy, k]) => { window.__vue3d.vue(v); window.__vue3d.centrer(cx, cy, 0); window.__vue3d.zoom(k); }, [v, cx, cy, k]); await W(200); };
// p1 : ⇕ Tronçon, tiré vers le bas
await page.click('#tb3d'); await W(500);
await vue('biais', 40, 15, 10);
await page.click('.v3d button[data-e="troncon"]'); await W(200);
const m1 = (await st()).mode; const a1 = await ecr(40, 15, 0);
await drag(a1, [a1[0], a1[1] + 60]);
const s1 = await spec('L1'); const b1 = await built('L1'); const e1 = await st();
console.log('p1) tronçon tiré :', J({ m1, s1, b1, sel: e1.sel, msg: e1.msg }));
C.p1 = m1 === 'troncon' && s1.length === 1 && J(s1[0].c1) === J([40, 0]) && J(s1[0].c2) === J([40, 30]) && s1[0].dir === 'down' && s1[0].H >= 2 && s1[0].H <= 2.7 && Math.abs(s1[0].m - 40) < 0.01 && Math.abs(s1[0].W - 30) < 0.01
  && b1.every(c => J(c.bends) === J(['k1', 'k2', 'k3', 'k4']) && Math.abs(c.zmin + s1[0].H) < 0.01 && !c.err.length) && e1.sel && e1.sel.kind === 'obj' && e1.sel.id === s1[0].id && /coudes prennent le virage/.test(e1.msg) && e1.mode === null;
const lv = s1[0] ? s1[0].id : null;
// p2 : fiche
const pn2 = await pane();
console.log('p2) fiche :', pn2.replace(/\s+/g, ' ').slice(0, 400));
C.p2 = /jambe de départ sur le coin du sommet 1 : le coude du bas part à droite \(virage de 90°\)/.test(pn2) && /jambe de fin sur le coin du sommet 2 : le coude du haut part à gauche \(virage de 90°\)/.test(pn2) && /Décrocher/.test(pn2);
// p3 : ◆ du haut de la jambe de départ glissé de 5 m le long du tronçon, puis ramené près du coin
let h = await page.evaluate(() => window.__vue3d.poignees());
await drag(h.debut, await ecr(40, 5, 0));
const s3 = await spec('L1'); const b3 = await built('L1');
h = await page.evaluate(() => window.__vue3d.poignees());
await drag(h.debut, await ecr(40, 0.6, 0));
const s3b = await spec('L1'); const b3b = await built('L1');
console.log('p3) jambe glissée puis reposée :', J({ s3, b3: b3.map(c => c.bends), s3b, b3b: b3b.map(c => c.bends) }));
C.p3 = s3.length === 1 && !s3[0].c1 && J(s3[0].c2) === J([40, 30]) && Math.abs(s3[0].m - 45) < 0.3 && Math.abs(s3[0].W - 25) < 0.3 && b3.every(c => c.bends.includes('v1') && c.bends.filter(x => x[0] === 'k').length === 4)
  && J(s3b[0].c1) === J([40, 0]) && Math.abs(s3b[0].m - 40) < 0.01 && Math.abs(s3b[0].W - 30) < 0.01 && b3b.every(c => J(c.bends) === J(['k1', 'k2', 'k3', 'k4']));
// p4 : ● coude du bas de la jambe de fin tiré vers le bas
h = await page.evaluate(() => window.__vue3d.poignees());
const H0 = s3b[0].H; const e4 = await st(); const dH = 40 / (e4.ex * Math.cos(e4.pitch) * e4.s); // 40 px vers le bas → ΔH attendu à cette échelle
await drag(h.k3, [h.k3[0], h.k3[1] + 40]);
const s4 = await spec('L1');
console.log('p4) plus profond :', J({ s4, H0, dH: +dH.toFixed(3) }));
C.p4 = s4.length === 1 && Math.abs(s4[0].H - H0 - dH) < 0.1 && J(s4[0].c1) === J([40, 0]) && J(s4[0].c2) === J([40, 30]) && Math.abs(s4[0].W - 30) < 0.01;
// p5 : vue Dessus, sommet 2 glissé de 5 m vers l'est
await page.keyboard.press('Escape'); await W(200);
await vue('dessus', 40, 30, 10);
const so = await page.evaluate(() => window.__vue3d.sommets().filter(q => q.line === 'L1'));
const v2 = so.find(q => q.i === 2);
await drag(v2.ecran, [v2.ecran[0] + 50, v2.ecran[1]]);
const p5 = await page.evaluate(() => { const l = window.MAQ.state.lines.find(x => x.id === 'L1'); const sp = l.specials.find(s => s.type === 'lyreV'); const d = Math.hypot(l.pts[2][0] - l.pts[1][0], l.pts[2][1] - l.pts[1][1]); return { pts: l.pts, c2: sp.c2, W: sp.W, d }; });
console.log('p5) sommet glissé :', J({ n: so.length, v2: v2 && [v2.x, v2.y], p5 }));
C.p5 = so.length === 4 && p5.pts[2][0] > 42 && J(p5.c2) === J(p5.pts[2]) && Math.abs(p5.W - p5.d) < 0.01;
// p6 : clic sur la conduite de L2 → fiche Tronçon → ↑ Monter 1,5 m
await vue('biais', 30, 70, 10);
const a6 = await ecr(30, 70, 0); /* entre deux soudures (barres de 12 m) */ await page.mouse.click(a6[0], a6[1]); await W(400);
const pn6 = await pane(); const e6 = await st();
await page.fill('.v3d .v3p input[data-p="trH"]', '1.5'); await page.click('.v3d .v3p button[data-p="tr"][data-v="up"]'); await W(600);
const s6 = await spec('L2'); const b6 = await built('L2');
console.log('p6) tronçon de L2 :', J({ sel: e6.sel && e6.sel.kind, pn6: pn6.replace(/\s+/g, ' ').slice(0, 160), s6, b6 }));
C.p6 = e6.sel && e6.sel.kind === 'tube' && /Tronçon — Ligne fictive deux/.test(pn6) && /du départ au sommet 1/.test(pn6) && s6.length === 1 && s6[0].dir === 'up' && Math.abs(s6[0].H - 1.5) < 1e-6 && !s6[0].c1 && J(s6[0].c2) === J([50, 70])
  && s6[0].m >= 1 && s6[0].m <= 2.5 && b6.every(c => J(c.bends) === J(['k1', 'k2', 'k3', 'k4']) && !c.err.length);
// p7 : plan 2D — fiche de la lyre de L1 : décrocher puis reposer la jambe de départ ; ligne retournée (copie) : coins inversés
await page.keyboard.press('Escape'); await W(200); await page.keyboard.press('Escape'); await W(300);
const open7 = await page.evaluate(() => !!document.querySelector('.v3d'));
await page.evaluate(() => { const sp = window.MAQ.state.lines.find(x => x.id === 'L1').specials.find(s => s.type === 'lyreV'); const b = document.createElement('button'); b.dataset.act = 'lvEdit'; b.dataset.line = 'L1'; b.dataset.sid = sp.id; b.id = 'tmpLvEdit'; document.getElementById('panel').appendChild(b); b.click(); }); await W(400); // même chemin que « régler la lyre » du plan
const vis7 = await page.evaluate(() => { const e = document.querySelector('[data-act="lvCoin"][data-k="1"]'); if (!e) return 'absent'; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? 'visible' : 'caché'; });
const card7 = await page.evaluate(() => (document.getElementById('panel').innerText.match(/jambe de départ[^\n]*/) || [''])[0]);
await page.click('[data-act="lvCoin"][data-k="1"]'); await W(400);
const s7a = await spec('L1'); const card7b = await page.evaluate(() => (document.getElementById('panel').innerText.match(/jambe de départ[^\n]*/) || [''])[0]);
await page.click('[data-act="lvCoin"][data-k="1"]'); await W(400);
const s7b = await spec('L1');
const rev = await page.evaluate(() => { const l = window.MAQ.state.lines.find(x => x.id === 'L1'); const c = window.MAQ.reverseLine(JSON.parse(JSON.stringify(l))); const sp = (c.specials || []).find(s => s.type === 'lyreV'); return { c1: sp && sp.c1, c2: sp && sp.c2, a: l.specials.find(s => s.type === 'lyreV') }; });
console.log('p7) plan 2D :', J({ vis7, open7, card7, s7a: s7a[0] && [s7a[0].c1, s7a[0].m], card7b, s7b: s7b[0] && s7b[0].c1, rev }));
C.p7 = vis7 === 'visible' && !open7 && /jambe de départ sur le coin du sommet 1 : le coude du bas part à droite/.test(card7) && !s7a[0].c1 && Math.abs(s7a[0].m - 42.1) < 0.01 && /jambe de départ à 2,1 m du coin du sommet 1/.test(card7b) && J(s7b[0].c1) === J([40, 0]) && Math.abs(s7b[0].m - 40) < 0.01 && rev && J(rev.c1) === J(rev.a.c2) && J(rev.c2) === J(rev.a.c1);
// p8 : coudes 45° → les jambes quittent les coins
await page.evaluate(() => window.MAQ.open3D({ x: 40, y: 15 }, false, window.MAQ.state.lines.find(x => x.id === 'L1').specials.find(s => s.type === 'lyreV').id)); await W(600);
await page.click('.v3d .v3p button[data-p="A"][data-v="45"]'); await W(600);
const s8 = await spec('L1'); const e8 = await st();
console.log('p8) passage :', J({ s8, msg: e8.msg }));
C.p8 = s8.length === 1 && s8[0].A === 45 && !s8[0].c1 && !s8[0].c2 && /jambes décrochées des coins/.test(e8.msg);
console.log('erreurs console :', J(errs)); C.console = errs.length === 0;
await b.close();
const ok = Object.values(C).every(Boolean);
console.log('RÉSULTAT', J(C)); console.log(ok ? 'OK' : 'ÉCHEC'); process.exit(ok ? 0 : 1);
