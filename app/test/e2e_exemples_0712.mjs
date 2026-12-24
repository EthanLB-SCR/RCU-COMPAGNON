// e2e_exemples_0712.mjs — 07/12/2026 soir (Ethan, Word v2 L24 : ses photos d'exemple à montrer dans les étapes de la fiche soudure). Chantier de démo.
//  x1  fiche d'une soudure : « 👁 Voir un exemple » sous la consigne photo des 4 étapes (soudure, fils, manchon, moussage)
//  x2  toucher → fenêtre « 📷 Exemple — Soudure » avec la photo (chargée, servie à côté de l'appli : exemples/…jpg) et ce qu'on attend ; moussage : 2 photos ① ②
//  x3  téléphone 390 : la photo tient dans l'écran ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2200);
await page.evaluate(() => { const T = window.TRACE; try { T.tuto.close(null); } catch (e) { } const l = Object.values(T.lines).find(x => x.cond && x.cond.A && x.cond.A.joints.some(j => !j.sst)); const i = l.cond.A.joints.findIndex(j => !j.sst); T.openJoint(l.id, 'A', i); }); await page.waitForTimeout(600);
const x1 = await page.evaluate(() => [...document.querySelectorAll('#sheet [data-exemple]')].map(b => b.dataset.exemple));
console.log('x1) boutons :', J(x1)); C.x1 = J(x1) === J(['soudure', 'filsEns', 'isolement', 'etancheite', 'moussage']); /* 23/12 : un exemple par photo des fils */
const ouvre = async k => { await page.evaluate(k => document.querySelector('#sheet [data-exemple="' + k + '"]').click(), k); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const m = document.getElementById('modal'); const imgs = [...m.querySelectorAll('img')]; return { h: (m.querySelector('h3') || {}).textContent || '', imgs: imgs.map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, w: Math.round(i.getBoundingClientRect().width) })), caps: [...m.querySelectorAll('figcaption')].map(f => f.textContent) }; });
  await page.evaluate(() => { const x = document.querySelector('#modal [data-close]'); if (x) x.click(); }); await page.waitForTimeout(200); return r; };
const s = await ouvre('soudure'), m = await ouvre('moussage');
console.log('x2) fenêtres :', J({ s, m }));
C.x2 = /Exemple — Soudure/.test(s.h) && s.imgs.length === 1 && s.imgs[0].ok && s.imgs[0].src === 'exemples/ex_soudure.jpg' && /cordon/.test(s.caps[0]) && m.imgs.length === 2 && m.imgs.every(i => i.ok) && /①/.test(m.caps[0]) && /②/.test(m.caps[1]);
console.log('x3) 390 :', J({ w: s.imgs[0] && s.imgs[0].w, logs })); C.x3 = s.imgs[0].w <= 390 && s.imgs[0].w >= 250 && !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
