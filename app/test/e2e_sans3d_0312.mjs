// e2e_sans3d_0312.mjs — 03/12/2026 soir (Ethan : « enlève du logiciel tout ce qui est 3D hors bureau de l'écran d'accueil ; garde-le en mémoire »).
// La 3D est retirée de l'appli SAUF le bureau 3D de l'accueil ; le code reste (interrupteur M3D_HORS_BUREAU dans monde_gl.js, forçage « trace:3d-tout » par appareil).
// PC large, démo hors connexion, Monde 3D allumé pour le personnage de démo « ethan » (testeur, administrateur) — données fictives, rien ne part au serveur.
//  t1  accueil : le bureau 3D est toujours là (scène + toile), pas de carte « Monde 3D allumé, mais pas visible »
//  t2  Commerce et Magasin : plus de 3D en tête (ni scène, ni « Vue classique »)
//  t3  Flotte : plus de « Parking 3D » ni de « Silhouettes 3D » dans le menu, plus de lien « Parking 3D › » ; route « parking » → accueil du module ;
//      la fiche d'un véhicule n'a pas « Voir au parking » ; « Paramètres » reste avec « Pack véhicules »
//  t4  Équipe : plus de « Visite des dépôts » ni de « Monde 3D · Labo » ; « 🪑 Bureau 3D · réglage » (administrateur) → seulement le réglage du bureau, qui marche (non → oui)
//  t5  Compagnon → « 🪑 Mon bureau 3D » toujours là (personnalisation), sans « ce que tes collègues voient de toi dans le dépôt »
//  t6  adresse directe de la visite des dépôts → message « retirée de l'appli »
//  t7  forçage « trace:3d-tout » : tout revient (Commerce en 3D, Parking 3D, Visite des dépôts, Monde 3D · Labo) — le code est intact
//  t8  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://127.0.0.1:8800'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();await page.addInitScript(()=>{try{localStorage.setItem('trace:modAll','1');localStorage.setItem('trace:rhAll','1');}catch(e){}}); /* 09/12 soir : Flotte, Magasin et RH (contraventions, mutuelle, accidents) sont masqués par défaut — ce test vérifie le code gardé */
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|fonts.googleapis/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.dismiss().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.clock.install({ time: new Date(2026, 11, 1, 9, 0, 0) });
const prep = async tout => {
  await page.goto(BASE + '/index.html'); await W(500);
  await page.evaluate(t => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); localStorage.setItem('trace:monde', JSON.stringify({ v: 1, on: true, testeurs: ['ethan', 'l:ethan'], depots: { ouest: { nom: 'Dépôt A', ville: 'Ville A' }, idf: { nom: 'Dépôt B', ville: 'Ville B' } }, magasin: 'ouest' })); if (t) localStorage.setItem('trace:3d-tout', '1'); }, tout);
  await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
  await page.reload(); await W(1400); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await W(700); }
  await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); }); await W(500);
};
const tab = async id => { await page.evaluate(i => { const b = document.getElementById(i); if (b) b.click(); }, id); await W(1800); };
const txt = () => page.evaluate(() => (document.getElementById('eq-app') || document.body).innerText);
const slots = () => page.evaluate(() => ({ slot: document.querySelectorAll('#eq-app .m3d-slot').length, canvas: document.querySelectorAll('#eq-app canvas').length }));
await prep(false);
/* t1 */
await tab('htHome'); await W(1500);
let o = await slots(); o.bureau = await page.evaluate(() => !!document.querySelector('#eq-app .m3d-acc3d')); o.diag = /Monde 3D allumé/.test(await page.evaluate(() => document.body.innerText));
console.log('t1) accueil :', J(o)); C.t1 = o.bureau && o.canvas >= 1 && !o.diag;
/* t2 */
await tab('htCom'); const com = Object.assign(await slots(), { vc: /Vue classique/.test(await txt()) });
await tab('htMag'); const mag = Object.assign(await slots(), { vc: /Vue classique/.test(await txt()) });
console.log('t2) Commerce :', J(com), '· Magasin :', J(mag)); C.t2 = !com.slot && !com.canvas && !com.vc && !mag.slot && !mag.canvas && !mag.vc;
/* t3 */
await tab('htParc'); let t = await txt();
o = { menuParking: /Parking 3D/.test(t), menuSil: /Silhouettes 3D/.test(t), lien: await page.evaluate(() => !!document.querySelector('[data-act="aller"][data-h="parking"]')), param: await page.evaluate(() => [...document.querySelectorAll('.af-nav .af-nav__titre')].map(x => x.textContent.trim())), pack: /Pack véhicules/.test(t) };
await page.evaluate(() => { const FL = window.FL; if (FL && FL.aller) FL.aller('parking'); }); await W(1200);
o.route = await page.evaluate(() => { const m = document.getElementById('fl-main'); return m ? (m.querySelector('.af-titre h1') || {}).textContent || '' : ''; }); o.slotParking = (await slots()).slot;
/* « Voir au parking » (fiche véhicule) n'apparaît que si le pont donne parking3d : il ne le donne plus */
o.pont = await page.evaluate(() => { const A = window.FLD && window.FLD.app; return A ? { sans3d: A.sans3d, parking3d: !!A.parking3d } : null; }); o.voir = !!(o.pont && o.pont.parking3d);
console.log('t3) Flotte :', J(o)); C.t3 = !o.menuParking && !o.menuSil && !o.lien && o.param.includes('Paramètres') === o.pack && o.route === 'Flotte' && !o.slotParking && !o.voir && !!o.pont && o.pont.sans3d === true;
/* t4 */
await tab('htEnt'); t = await txt();
o = { visite: /Visite des dépôts/.test(t), labo: /Monde 3D · Labo/.test(t), reglage: /Bureau 3D · réglage/.test(t) };
await page.evaluate(() => { const b = document.querySelector('#eq-app [data-act="xgo"][data-v="x:monde:cfg"]'); if (b) b.click(); }); await W(1000);
t = await txt(); o.titre = (t.match(/🪑 Bureau 3D[^\n]*/) || [''])[0].trim(); o.testeurs = /testeurs/i.test(t); o.depots = /Secteur Ouest|Qui est dans quel dépôt/.test(t);
const btn = () => page.evaluate(() => { const b = document.querySelector('#eq-app [data-v^="monde|bureau|"]'); return b ? b.textContent.trim() : ''; });
o.b0 = await btn(); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v^="monde|bureau|"]'); if (b) b.click(); }); await W(900); o.b1 = await btn();
await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v^="monde|bureau|"]'); if (b) b.click(); }); await W(900); o.b2 = await btn();
console.log('t4) Équipe :', J(o)); C.t4 = !o.visite && !o.labo && o.reglage && /^🪑 Bureau 3D/.test(o.titre) && !o.testeurs && !o.depots && /oui/.test(o.b0) && /non/.test(o.b1) && /oui/.test(o.b2);
/* t5 */
await tab('htEspace'); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-act="sub"][data-v="bureau3d"]'); if (b) b.click(); }); await W(2500);
t = await txt(); o = Object.assign(await slots(), { titre: /Mon bureau 3D/.test(t), depot: /dans le dépôt/.test(t), hint: /Ce que tu arranges ici est ton accueil/.test(t) });
console.log('t5) Mon bureau 3D :', J(o)); C.t5 = o.titre && o.hint && !o.depot && o.slot === 1;
/* t6 */
await tab('htEnt');
o = await page.evaluate(async () => { const b = document.createElement('button'); b.dataset.act = 'xgo'; b.dataset.v = 'x:monde:depot'; b.style.display = 'none'; document.getElementById('eq-app').appendChild(b); b.click(); await new Promise(r => setTimeout(r, 900)); return { txt: (document.getElementById('eq-app') || {}).innerText || '', slot: document.querySelectorAll('#eq-app .m3d-slot').length }; });
o.txt = (o.txt.match(/La visite 3D[^\n]*/) || [''])[0];
console.log('t6) visite des dépôts en direct :', J(o)); C.t6 = /retirée de l'appli/.test(o.txt) && !o.slot;
/* t7 */
await prep(true);
await tab('htCom'); const com2 = await slots();
await tab('htParc'); t = await txt(); const fl2 = { parking: /Parking 3D/.test(t), sil: /Silhouettes 3D/.test(t), pont: await page.evaluate(() => !!(window.FLD && window.FLD.app && window.FLD.app.parking3d)) };
await tab('htEnt'); t = await txt(); const eq2 = { visite: /Visite des dépôts/.test(t), labo: /Monde 3D · Labo/.test(t) };
console.log('t7) forçage trace:3d-tout :', J({ com2, fl2, eq2 })); C.t7 = com2.slot === 1 && fl2.parking && fl2.sil && fl2.pont && eq2.visite && eq2.labo;
console.log('t8) console :', J(logs)); C.t8 = !logs.length;
console.log('RÉSULTATS', J(C)); const ok = Object.values(C).every(Boolean); console.log('RESULTAT:', ok ? 'TOUT VERT' : 'ÉCHEC ' + Object.keys(C).filter(k => !C[k]).join(' ')); await browser.close(); process.exit(ok ? 0 : 1);
