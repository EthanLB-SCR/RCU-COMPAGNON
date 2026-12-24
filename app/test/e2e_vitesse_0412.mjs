// e2e_vitesse_0412.mjs — 04/12/2026 (Ethan : « ce n'est pas tant le démarrage que je trouvais long, c'est la navigation dedans »). Démo hors connexion, chantier de démo.
//  v1  chantier : passer sur Liste / Récap / Stock ne redessine plus le plan caché ; revenir sur Plan le redessine (à jour)
//  v2  ouvrir la fiche d'une soudure : la fiche s'affiche tout de suite (avant le redessin du plan) ; le plan suit juste après (soudure en surbrillance)
//  v3  fermer la fiche : fermée tout de suite ; le plan suit juste après
//  v4  Pilotage : naviguer dans le menu (Accueil → Pointages à valider → Production → Accueil) garde le même menu (mêmes rubriques, mêmes pastilles) que l'accueil
//  v5  console propre
import { chromium, devices } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500);
await page.evaluate(() => { localStorage.clear(); });
await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await page.waitForTimeout(1500); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); }); await page.waitForTimeout(600);
// ── v4 d'abord (accueil des modules) : Pilotage
const menu = () => page.evaluate(() => [...document.querySelectorAll('#eq-app .mc-nav .mc-it')].filter(b => b.dataset.act !== 'xsub').map(b => b.dataset.v + '=' + ((b.querySelector('.eq-badge') || {}).textContent || '')));
await page.evaluate(() => document.getElementById('htExpl').click()); await page.waitForTimeout(700);
const m0 = await menu(); const clic = async v => { await page.evaluate(v => { const b = [...document.querySelectorAll('#eq-app .mc-nav .mc-it')].find(x => x.dataset.v === v); if (b) b.click(); }, v); await page.waitForTimeout(500); };
await clic('valid'); const m1 = await menu(); const cur1 = await page.evaluate(() => (document.querySelector('#eq-app .mc-it[aria-current="page"]') || {}).dataset?.v || '');
await clic('prodEq'); const m2 = await menu(); const cur2 = await page.evaluate(() => (document.querySelector('#eq-app .mc-it[aria-current="page"]') || {}).dataset?.v || '');
await page.evaluate(() => { const b = document.querySelector('#eq-app .mc-it[data-act="xsub"][data-v=""]'); if (b) b.click(); }); await page.waitForTimeout(500); const m3 = await menu();
console.log('v4) menu de Pilotage :', J({ n: m0.length, m0: m0.slice(0, 4), egal: [J(m1) === J(m0), J(m2) === J(m0), J(m3) === J(m0)], cur1, cur2 }));
C.v4 = m0.length >= 5 && J(m1) === J(m0) && J(m2) === J(m0) && J(m3) === J(m0) && cur1 === 'valid' && cur2 === 'prodEq';
// ── chantier de démo (le plus gros)
const info = await page.evaluate(async () => { const T = window.TRACE; const ids = Object.keys(T.sites || {}); let best = null, nb = -1; for (const id of ids) { const s = T.sites[id]; const n = +((s && s.nw) || 0); if (n >= nb) { nb = n; best = id; } } await T.openSiteFromHome(best); return { best, ids: ids.length }; });
await page.waitForTimeout(2500);
const st = await page.evaluate(() => { const T = window.TRACE; const L = Object.values(T.lines || {}); return { lines: L.length, joints: L.reduce((a, l) => a + Object.values(l.cond || {}).reduce((b, c) => b + (c.joints || []).length, 0), 0) }; });
// nombre de redessins du plan (crochet de test window.TRACE.planDessins)
let dern = 0; const muta = () => page.evaluate(() => window.TRACE.planDessins()).then(n => { const d = n - dern; dern = n; return d; });
const onglet = async t => { await page.evaluate(t => document.querySelector(`[data-tab="${t}"]`).click(), t); await page.waitForTimeout(400); };
await onglet('plan'); await muta();
await onglet('bouclage'); const mListe = await muta(); await onglet('recap'); const mRecap = await muta(); await onglet('fourniture'); const mStock = await muta(); /* 23/12 : liste dans le Récap, Stockage dans Fournitures et stock */
await onglet('plan'); const mPlan = await muta();
console.log('v1) plan caché pas redessiné :', J({ info, st, mListe, mRecap, mStock, mPlan }));
C.v1 = st.joints > 50 && mListe === 0 && mRecap === 0 && mStock === 0 && mPlan > 0;
// v2 : ouvrir une fiche — synchrone : fiche affichée, plan pas encore touché ; ensuite : plan redessiné
await muta();
const o2 = await page.evaluate(() => { const T = window.TRACE; const L = Object.values(T.lines).find(l => !l.parent && l.cond && l.cond.A && l.cond.A.joints.length > 4); const n0 = T.planDessins();
  T.openJoint(L.id, 'A', 3); const show = document.getElementById('sheet').classList.contains('show'); const avant = T.planDessins() - n0; return { show, avant, sel: !!T.state.sel }; });
await page.waitForTimeout(600); const apres2 = await muta() ;
console.log('v2) fiche d\'abord, plan ensuite :', J({ ...o2, apres: apres2 }));
C.v2 = o2.show && o2.sel && o2.avant === 0 && apres2 > 0;
await muta();
const o3 = await page.evaluate(() => { const T = window.TRACE; const n0 = T.planDessins(); T.closeSheet(); return { show: document.getElementById('sheet').classList.contains('show'), avant: T.planDessins() - n0 }; });
await page.waitForTimeout(600); const apres3 = await muta();
console.log('v3) fermer : tout de suite, plan ensuite :', J({ ...o3, apres: apres3 }));
C.v3 = !o3.show && o3.avant === 0 && apres3 > 0;
console.log('v5) console :', J(logs)); C.v5 = !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
