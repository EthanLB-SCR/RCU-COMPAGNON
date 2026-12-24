// e2e_sommet3d_2312.mjs — 23/12/2026 (Ethan : « une fois en vue 3D, un sommet qu'on sélectionne et déplace on doit pouvoir choisir si on veut déplacer sa vue plan de haut ou
// altimétrie 3D […] que ça reste simple et clair ») — vue 3D du Concepteur. Réseau FICTIF, rien ne part au serveur.
//  s1 clic sur un sommet : deux boutons « ↔ En plan » (choisi d'office) et « ↕ En hauteur », flèches du sens choisi
//  s2 en plan : le sommet glissé bouge sur le plan, aucune altimétrie ; il reste choisi
//  s3 en hauteur : de dessus, la vue passe toute seule en biais ; le coin tiré vers le bas descend, sa place en plan ne bouge pas, le coude de plan est au fond ; pièces posables
//  s4 niveau au clavier (− 2,5), au-dessus (+ 1), « Remettre à niveau » ; ↶ annule
//  s5 tronçon d'à côté trop court : la jambe se pose sur le coin voisin ; bout de ligne : message clair
//  s6 vue de côté : le sommet se tire aussi en hauteur ; aucune erreur de page
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765';const J = x => JSON.stringify(x);const C = {};const errs = [];const SH = process.env.SHOTS || '';
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });const page = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200)));page.on('dialog', d => d.accept().catch(() => {}));page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);const shot = n => SH ? page.screenshot({ path: `${SH}/${n}.png` }) : null;
await page.goto(BASE + '/traceur.html');await W(600);await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); });await page.reload();await W(800);
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM'; S.prof = null;
  S.lines = [{ id: 'L1', name: 'Ligne fictive', dn: 100, bar: 12, inv: false, pts: [[0, 0], [40, 0], [40, 30], [43.5, 30], [80, 50]], specials: [], parent: null, startType: 'libre', endType: 'kit' }];
  S.seq = 2; window.MAQ.setMode('select'); S.view = { k: 6, tx: 280, ty: 200 }; window.MAQ.applyView(); window.MAQ.rebuild(); });
const spec = () => page.evaluate(() => JSON.parse(JSON.stringify((window.MAQ.state.lines[0].specials || []).filter(s => s.type === 'lyreV'))));const pts = () => page.evaluate(() => JSON.parse(JSON.stringify(window.MAQ.state.lines[0].pts)));
const built = () => page.evaluate(() => { const B = window.MAQ.state.built.L1; return ['A', 'R'].map(c => ({ c, k: B[c].pieces.filter(p => p.kind === 'bend').map(p => (p.lyreV ? 'k' + p.lyreV.k : 'v' + p.vertex)).join(' '), zmin: B[c].p3 ? Math.min(...B[c].p3.map(q => q[2])) : 0, zmax: B[c].p3 ? Math.max(...B[c].p3.map(q => q[2])) : 0, err: B[c].notes.filter(n => n.kind === 'err').map(n => n.txt.slice(0, 140)) })); });
const st = () => page.evaluate(() => window.__vue3d.etat());const pane = () => page.evaluate(() => (document.querySelector('.v3d .v3p') || {}).innerText || '');
const som = i => page.evaluate(i => { const q = window.__vue3d.sommets().find(x => x.i === i); return q ? q.ecran : null; }, i);const on = () => page.evaluate(() => (document.querySelector('.v3choix .on') || {}).textContent || '');
const clicS = async i => { const p = await som(i); await page.mouse.click(p[0], p[1]); await W(250); };const drag = async (from, to, n = 10) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); for (let i = 1; i <= n; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n); await W(120); if (SH) await shot('drag'); await page.mouse.up(); await W(500); };
// s1
await page.click('#b3D, [data-act="open3D"], button[title*="3D"]').catch(() => {});await W(600);if (!(await page.$('.v3d'))) await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find(e => /Vue 3D/.test(e.textContent)); if (x) x.click(); });await W(600);
await page.evaluate(() => { window.__vue3d.centrer(40, 10, 0); window.__vue3d.zoom(14); });await W(200);await clicS(1);const p1 = await pane(), o1 = await on();const fl = await page.evaluate(() => document.querySelectorAll('.v3d .v3fl').length);await shot('s1');console.log('s1) fiche :', J({ p1: p1.slice(0, 200), o1, fl }));
C.s1 = /Sommet 1/.test(p1) && /En plan/.test(p1) && /En hauteur/.test(p1) && /En plan/.test(o1) && fl === 4;
// s2 en plan
const P0 = await pts();const a = await som(1);const b2 = await page.evaluate(() => window.__vue3d.ecran(43, -3, 0));await drag(a, b2);const P1 = await pts();const e2 = await st();console.log('s2) en plan :', J({ avant: P0[1], apres: P1[1], sel: e2.sel, spec: await spec() }));
C.s2 = Math.hypot(P1[1][0] - P0[1][0], P1[1][1] - P0[1][1]) > 2 && (await spec()).length === 0 && e2.sel && e2.sel.kind === 'som' && e2.sel.i === 1;
await page.click('.v3d [data-e="undo"]');await W(400);
// s3 en hauteur
await page.click('.v3h [data-v="dessus"]');await W(200);await clicS(1);await page.click('[data-p="somM"][data-v="haut"]');await W(300);const e3 = await st();const o3 = await on();await page.evaluate(() => window.__vue3d.zoom(16));await W(150);const q0 = await som(1);await drag(q0, [q0[0], q0[1] + 60]);await shot('s3');const S3 = await spec(), B3 = await built(), P3 = await pts();const sp3 = S3[0] || {};
console.log('s3) en hauteur :', J({ vue: e3.vue, o3, S3, B3, memePlan: J(P3) === J(P0), pane: (await pane()).slice(0, 160) }));
C.s3 = e3.vue === 'biais' && /En hauteur/.test(o3) && S3.length === 1 && sp3.dir === 'down' && sp3.H > 0.5 && sp3.m < 40 && sp3.m + sp3.W > 40 && J(P3) === J(P0) && B3.every(x => /k1 k2 v1 k3 k4/.test(x.k) && Math.abs(x.zmin + sp3.H) < 0.01 && x.err.length === 0);
// s4 niveau au clavier
const niv = async v => { const i = await page.$('[data-p="somz"]'); await i.fill(v); await i.press('Enter'); await i.evaluate(x => x.blur()); await W(400); };
await niv('-2.5');const S4 = await spec();await niv('1');const S4b = await spec();const B4 = await built();await page.click('[data-p="som0"]');await W(400);const S4c = await spec();await page.click('.v3d [data-e="undo"]');await W(400);const S4d = await spec();console.log('s4) niveau :', J({ S4, S4b, zmax: B4.map(x => x.zmax), S4c, S4d }));
C.s4 = S4[0].H === 2.5 && S4[0].dir === 'down' && S4b[0].H === 1 && S4b[0].dir === 'up' && B4.every(x => Math.abs(x.zmax - 1) < 0.01) && S4c.length === 0 && S4d.length === 1;
await page.evaluate(() => { const l = window.MAQ.state.lines[0]; l.specials = []; window.MAQ.rebuild(); });await page.keyboard.press('Escape');await W(200);
// s5 tronçon court (3,5 m entre les sommets 2 et 3) + bout de ligne : vue rouverte sur le réseau remis à plat
await page.evaluate(() => { const v = document.querySelector('.v3d'); if (v) window.__vue3d.fermer(); const x = [...document.querySelectorAll('button')].find(e => /Vue 3D/.test(e.textContent)); x.click(); });await W(600);await page.evaluate(() => { window.__vue3d.vue('biais'); window.__vue3d.centrer(41, 28, 0); window.__vue3d.zoom(16); });await W(200);
await clicS(2);const m5 = await page.evaluate(() => window.__vue3d.sommetMode());await niv('-1.2');const S5 = await spec(), B5 = await built();await page.evaluate(() => { window.__vue3d.centrer(80, 50, 0); });await W(200);await clicS(4);await niv('-1').catch(() => {});const e5 = await st();await shot('s5');console.log('s5) court + bout :', J({ m5, S5, B5, msg: e5.msg }));
C.s5 = m5 === 'haut' && S5.length === 1 && S5[0].c2 && S5[0].c2[0] === 43.5 && !S5[0].c1 && B5.every(x => Math.abs(x.zmin + 1.2) < 0.01) && /bout de ligne/.test(e5.msg);
// s6 de côté
await page.evaluate(() => { const l = window.MAQ.state.lines[0]; l.specials = []; window.MAQ.rebuild(); window.__vue3d.fermer(); const x = [...document.querySelectorAll('button')].find(e => /Vue 3D/.test(e.textContent)); x.click(); });await W(600);await page.evaluate(() => { window.__vue3d.centrer(40, 0, 0); window.__vue3d.vue('cote'); window.__vue3d.zoom(16); });await W(200);const q6 = await som(1);await drag(q6, [q6[0], q6[1] - 50]);const S6 = await spec();await shot('s6');console.log('s6) de côté :', J({ S6, errs }));
C.s6 = S6.length === 1 && S6[0].dir === 'up' && S6[0].H > 0.5 && errs.length === 0;
await b.close();console.log(J(C));const ko = Object.entries(C).filter(([, v]) => !v).map(([k]) => k);console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(',') : 'RESULTAT: TOUT VERT');process.exit(ko.length ? 1 : 0);
