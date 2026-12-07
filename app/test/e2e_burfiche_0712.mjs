// e2e_burfiche_0712.mjs — 07/12/2026 (Ethan : « dans Bureau, il faut pouvoir saisir l'adresse du chantier, changer de chef ou autre — c'est au planning que ça se
// passe ? il faudrait que jusqu'au chef de chantier ça puisse être capable de changer ça »). La fiche du chantier (déjà là : « ✎ Fiche ») prend l'adresse, les horaires
// et le rassemblement, et s'ouvre au chef de chantier. Chantier de démo, rien ne part au serveur.
//  f1  Bureau du chantier : « ✎ Fiche du chantier · ajouter l'adresse » ; la fenêtre : adresse, ville, CP, chef de chantier, conducteur, secteur, horaires, rassemblement
//  f2  enregistrer : le Bureau montre l'adresse + « 🗺 Itinéraire », le nouveau chef ; la fiche du chantier est à jour (la même que la ⚙ du planning)
//  f3  droits : un soudeur → pas de bouton ; compte serveur « chef » (chef de chantier, sans droit planning ni traceur) → le bouton
//  f4  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2200);
await page.evaluate(() => { const T = window.TRACE; try { T.tuto.close(null); } catch (e) { } T.state.tab = 'bureau'; T.renderAll(); }); await page.waitForTimeout(600);
const btn = () => page.evaluate(() => { const b = document.querySelector('#bureau [data-nc-fiche]'); return b ? b.textContent.trim() : null; });
const f1 = { btn: await btn() };
await page.click('#bureau [data-nc-fiche]'); await page.waitForTimeout(400);
f1.form = await page.evaluate(() => ['#nc-adr', '#nc-ville', '#nc-cp', '#nc-chef', '#nc-cond', '#nc-secteur', '#nc-hor', '#nc-ras'].map(s => !!document.querySelector('#modal ' + s)));
f1.chefs = await page.evaluate(() => [...document.querySelectorAll('#modal #nc-chef option')].map(o => o.value).filter(Boolean).length);
console.log('f1) fiche :', J(f1)); C.f1 = /Fiche du chantier · ajouter l'adresse/.test(f1.btn || '') && f1.form.every(Boolean) && f1.chefs >= 1;
// f2 : enregistrer
const choix = await page.evaluate(() => { const s = document.querySelector('#modal #nc-chef'); const o = [...s.options].find(x => x.value && !x.selected); s.value = o.value; return { id: o.value, nom: o.textContent }; });
await page.fill('#modal #nc-adr', '12 rue des Essais'); await page.fill('#modal #nc-ville', 'Villefictive'); await page.fill('#modal #nc-hor', '7 h 30 – 16 h 30'); await page.fill('#modal #nc-ras', 'base vie fictive');
await page.click('#modal #nc-ok'); await page.waitForTimeout(900);
const f2 = await page.evaluate(() => { const T = window.TRACE; const T2 = T.state.tab; if (T2 !== 'bureau') { T.state.tab = 'bureau'; T.renderAll(); } const f = (T.sites.bain || {}).fiche || {}; const adr = document.querySelector('#bureau [data-nc-adr]'); const a = adr && adr.querySelector('a');
  return { fiche: { adresse: f.adresse, chef: f.chef, horaires: f.horaires, ras: f.rassemblement, ville: f.ville }, adr: adr ? adr.textContent : '', href: a ? a.getAttribute('href') : '', target: a ? a.getAttribute('target') : '', stats: [...document.querySelectorAll('#bureau .ac-stat')].map(x => x.textContent.trim()).join(' | '), kv: (document.querySelector('#bureau .ac-bhero .kv') || {}).textContent || '', btn: (document.querySelector('#bureau [data-nc-fiche]') || {}).textContent || '' }; });
console.log('f2) enregistré :', J({ choix, f2 }));
C.f2 = f2.fiche.adresse === '12 rue des Essais' && f2.fiche.chef === choix.id && f2.fiche.horaires === '7 h 30 – 16 h 30' && f2.fiche.ras === 'base vie fictive' && /12 rue des Essais/.test(f2.adr) && /google\.com\/maps/.test(f2.href) && /12 rue des Essais, Villefictive/.test(decodeURIComponent(f2.href)) && f2.target === '_blank' && f2.stats.includes(choix.nom.split(' ')[0]) && /7 h 30/.test(f2.kv) && /base vie fictive/.test(f2.kv) && !/ajouter l'adresse/.test(f2.btn);
// f3 : droits
const f3 = {};
f3.soudeur = await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'karim'; T.renderAll(); await new Promise(z => setTimeout(z, 300)); return !!document.querySelector('#bureau [data-nc-fiche]'); });
f3.chef = await page.evaluate(async () => { const T = window.TRACE; T.state.cloudUser = { id: 'u-fictif', email: 'fictif@exemple.fr' }; T.state.profile = Object.assign({}, T.state.profile || {}, { role: 'chef', admin: false }); T.renderAll(); await new Promise(z => setTimeout(z, 300)); return !!document.querySelector('#bureau [data-nc-fiche]'); });
f3.soudeurSrv = await page.evaluate(async () => { const T = window.TRACE; T.state.profile = Object.assign({}, T.state.profile || {}, { role: 'soudeur' }); T.renderAll(); await new Promise(z => setTimeout(z, 300)); return !!document.querySelector('#bureau [data-nc-fiche]'); });
await page.evaluate(() => { const T = window.TRACE; T.state.cloudUser = null; T.state.userId = 'ethan'; T.renderAll(); });
console.log('f3) droits :', J(f3)); C.f3 = f3.soudeur === false && f3.chef === true && f3.soudeurSrv === false;
console.log('f4) console :', J(logs)); C.f4 = !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
