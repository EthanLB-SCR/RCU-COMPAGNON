// e2e_lien_gz_0712.mjs — 07/12/2026 soir (Ethan, capture : « Lien impossible : The object exceeded the maximum allowed size »). Le plan interactif part compressé
// (.html.gz) : 5 à 10 fois plus léger, sous la taille maximale d'un fichier du stockage ; plan.html le décompresse. Stockage simulé, chantier de démo, rien ne part au serveur.
//  g1  sharePack : le .html.gz est au moins 4 fois plus petit que le .html, il commence par 1f 8b, et redonne exactement le même texte
//  g2  🔗 avec un stockage qui rend un chemin .html.gz : le lien plan.html#p=…html.gz&t=… est accepté (fenêtre « Lien du plan interactif »)
//  g3  plan.html ouvre le .html.gz : le plan s'affiche dans le cadre isolé (svg, soudures) ; un ancien lien .html (non compressé) s'ouvre toujours
//  g4  refus « taille maximale » : le message dit le poids et quoi faire (décocher le fond de plan) ; plus de renvoi vers le .zip ; console propre
import { chromium } from 'playwright'; import { gunzipSync, strFromU8 } from 'fflate';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const SB = 'https://pghftlepduvfazbiavhq.supabase.co';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.accept().catch(() => { }));
await page.route(/supabase\.co\/(rest|auth|realtime)|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2500);
await page.evaluate(() => { const T = window.TRACE; try { T.tuto.close(null); } catch (e) { } T.state.tab = 'export'; T.renderAll(); }); await page.waitForTimeout(600);
// g1 : compression
const g1 = await page.evaluate(() => { const T = window.TRACE; const D = T.doe.data(); const html = T.doe.viewer(D, {}); const pk = T.doe.sharePack(html); return { n: html.length, raw: pk.raw, gz: pk.size, magic: [pk.bytes[0], pk.bytes[1]], ext: pk.ext, b64: btoa(Array.from(pk.bytes, c => String.fromCharCode(c)).join('')), html }; });
const back = strFromU8(gunzipSync(Buffer.from(g1.b64, 'base64')));
console.log('g1) compression :', J({ n: g1.n, raw: g1.raw, gz: g1.gz, ratio: +(g1.raw / g1.gz).toFixed(1), magic: g1.magic, ext: g1.ext, same: back === g1.html }));
C.g1 = g1.raw / g1.gz >= 4 && g1.magic[0] === 0x1f && g1.magic[1] === 0x8b && g1.ext === '.html.gz' && back === g1.html;
// g2 : 🔗 avec un stockage qui rend un .html.gz (le faux stockage compresse comme le vrai)
await page.evaluate(() => { window.__GZ = null; window.TRACE.doe.shareHook(async (id, name, html) => { const pk = window.TRACE.doe.sharePack(html); window.__GZ = btoa(Array.from(pk.bytes, c => String.fromCharCode(c)).join('')); window.__RAW = html; const path = id + '/partages/1796700000000_' + name + pk.ext;
  return { path, url: 'https://pghftlepduvfazbiavhq.supabase.co/storage/v1/object/sign/photos/' + encodeURI(path) + '?token=eyJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJwaG90b3MvZ3oifQ.c2lnbmF0dXJlX2ZpY3RpdmVfZ3o' }; }); });
await page.click('#doeLink'); await page.waitForTimeout(900);
const g2 = await page.evaluate(() => { const b = document.querySelector('#modal.show .box'); const ta = b && b.querySelector('#shLink'); return { h: b ? b.querySelector('h3').textContent : '', link: ta ? ta.value : '' }; });
console.log('g2) lien :', J({ h: g2.h, link: g2.link.slice(0, 140) + '…' }));
C.g2 = /Lien du plan interactif/.test(g2.h) && /plan\.html#p=[^&]+\.html\.gz&t=eyJ/.test(g2.link);
// g3 : plan.html ouvre le .html.gz ; puis un ancien lien .html
const gz = Buffer.from(await page.evaluate(() => window.__GZ), 'base64'); const raw = await page.evaluate(() => window.__RAW);
await ctx.route(u => u.href.startsWith(SB + '/storage/v1/object/sign/photos/'), r => { const u = r.request().url(); const isGz = /\.html\.gz\?/.test(u);
  r.fulfill({ status: 200, contentType: isGz ? 'application/gzip' : 'text/plain; charset=utf-8', headers: { 'access-control-allow-origin': '*' }, body: isGz ? gz : raw }); });
const P = await ctx.newPage(); const plogs = []; P.on('pageerror', e => plogs.push(e.message.slice(0, 200)));
const ouvre = async link => { await P.goto('about:blank'); await P.goto(link); await P.waitForTimeout(1800);
  const v = await P.evaluate(() => { const f = document.getElementById('v'); return { title: document.title, shown: f.style.display === 'block', msg: document.getElementById('msg').textContent }; });
  const fr = P.frames().find(f => f !== P.mainFrame()); v.inside = fr ? await fr.evaluate(() => ({ svg: document.querySelectorAll('svg').length, welds: (document.body.innerText.match(/S-\d{4}/g) || []).length })).catch(e => ({ err: e.message })) : null; return v; };
const vGz = await ouvre(g2.link); const vOld = await ouvre(g2.link.replace('.html.gz&', '.html&'));
console.log('g3) ouverture :', J({ vGz, vOld, plogs }));
C.g3 = vGz.shown && /Plan interactif/.test(vGz.title) && vGz.inside && vGz.inside.svg > 0 && vOld.shown && vOld.inside && vOld.inside.svg > 0 && !plogs.length;
await P.close();
// g4 : refus « taille maximale »
await page.evaluate(() => { const c = document.querySelector('#shClose'); if (c) c.click(); window.TRACE.doe.shareHook(async () => ({ err: 'plan trop lourd pour le stockage, même compressé (61.2 Mo) : décoche « fond de plan » dans ③ et refais 🔗, ou relève la taille maximale des fichiers dans les réglages du stockage Supabase' })); });
await page.click('#doeLink'); await page.waitForTimeout(700);
const t4 = await page.evaluate(() => (document.querySelector('#toast,.toast') || {}).textContent || ''); await page.evaluate(() => window.TRACE.doe.shareHook(null));
console.log('g4) refus :', J({ t4, logs }));
C.g4 = /Lien impossible : plan trop lourd pour le stockage, même compressé \(61\.2 Mo\) : décoche « fond de plan »/.test(t4) && /③ Dossier DOE complet/.test(t4) && !/\.zip/.test(t4) && !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
