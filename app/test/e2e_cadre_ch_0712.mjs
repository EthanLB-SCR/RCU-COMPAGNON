// e2e_cadre_ch_0712.mjs — 07/12/2026 (Ethan, capture sur PC : « dans tout Tracé Chantier, la moitié de l'écran est prise par des menus ; l'espace de travail fait une
// bande horizontale fine »). Cadre commun du chantier en affichage large (≥ 1 024 px) : une barre en haut (familles dedans), les onglets de la famille à gauche,
// le Plan en plein écran. Mêmes boutons qu'avant (#facets, #tabbar), seulement déplacés. Chantier de démo, rien ne part au serveur.
//  k1  1534 × 728 (PC à 125 %) — Plan : une seule barre (≤ 60 px), les familles dedans, plus de bandeau noir, pas de colonne, le plan fait ≥ 660 px de haut
//  k2  Technique : les onglets en colonne à gauche (empilés, titre « Technique »), le contenu à droite sur toute la hauteur ; un vrai clic sur un onglet l'ouvre
//  k3  Vie du chantier : Bureau, Conversation… dans la colonne ; un vrai clic sur « Plan » (barre du haut) → plus de colonne
//  k4  fiche d'une soudure : toujours à droite, par-dessus
//  k5  téléphone et 900 px de large : la barre unique (07/12 soir, Ethan L21 : les familles DANS la barre, onglets en bas) ; secours « trace:classique » : affichage d'avant
//  k6  retour à la liste des chantiers : le cadre ne s'applique plus ; console propre
import { chromium, devices } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = [];
const ouvrir = async (opts, wide, extra) => { const ctx = await browser.newContext(opts); const page = await ctx.newPage();
  page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
  await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(500);
  await page.evaluate(([w, x]) => { localStorage.clear(); localStorage.setItem('trace:wide', w ? '1' : '0'); if (x) localStorage.setItem(x, '1'); }, [wide, extra || '']);
  await page.reload(); await page.waitForTimeout(1400); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
  await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); const ids = Object.keys(T.sites || {}).filter(k => k !== '__vide'); await T.openSiteFromHome(ids[0]); }); await page.waitForTimeout(2200);
  return { ctx, page }; };
const etat = page => page.evaluate(() => { const g = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display === 'none' || !b.height ? null : { t: Math.round(b.top), h: Math.round(b.height), l: Math.round(b.left), w: Math.round(b.width) }; };
  const a = document.getElementById('app'); const tb = [...document.querySelectorAll('#tabbar [data-tab]')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { t: b.dataset.tab, top: Math.round(r.top), l: Math.round(r.left) }; });
  return { cadre: a.classList.contains('chCadre'), onSite: a.classList.contains('onSite'), facIn: (document.getElementById('facets').parentNode.closest('#tbSite') ? 'barre' : document.getElementById('facets').parentNode.id), head: g('#tbSite'), siteHead: g('#siteHead'), main: g('main'), tabbar: g('#tabbar'), tabs: tb, fac: (document.getElementById('tabbar') || {}).dataset?.fac || '', tab: window.TRACE.state.tab, vh: innerHeight }; });
// ── k1 à k4 : PC 1534 × 728
{ const { ctx, page } = await ouvrir({ viewport: { width: 1534, height: 728 } }, true);
  const p = await etat(page);
  await page.click('#facets [data-facet="tech"]'); await page.waitForTimeout(500); const t = await etat(page);
  await page.click('#tabbar [data-tab="hydro"]'); await page.waitForTimeout(500); const t2 = await etat(page); const actif = await page.evaluate(() => (document.querySelector('#tabbar button.active') || {}).dataset?.tab || '');
  await page.click('#facets [data-facet="vie"]'); await page.waitForTimeout(500); const v = await etat(page);
  await page.click('#facets [data-facet="plan"]'); await page.waitForTimeout(500); const p2 = await etat(page);
  await page.evaluate(() => { const T = window.TRACE; const L = Object.values(T.lines).find(l => !l.parent); T.openJoint(L.id, 'A', 3); }); await page.waitForTimeout(700);
  const fiche = await page.evaluate(() => { const s = document.getElementById('sheet'); const r = s.getBoundingClientRect(); return { show: s.classList.contains('show'), l: Math.round(r.left), w: Math.round(r.width) }; });
  await page.evaluate(() => window.TRACE.closeSheet()); await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('btnHome').click()); await page.waitForTimeout(700); const home = await page.evaluate(() => ({ onSite: document.getElementById('app').classList.contains('onSite'), screen: window.TRACE.state.screen }));
  console.log('k1) plan :', J(p)); console.log('k2) technique :', J({ t, t2: { tab: t2.tab, main: t2.main }, actif })); console.log('k3) vie / plan :', J({ v: { fac: v.fac, tabs: v.tabs.map(x => x.t) }, p2: { tabbar: p2.tabbar, main: p2.main } })); console.log('k4) fiche :', J(fiche)); console.log('k6) retour :', J(home));
  C.k1 = p.cadre && p.onSite && p.facIn === 'barre' && p.head && p.head.h <= 60 && !p.siteHead && !p.tabbar && p.main && p.main.t <= 60 && p.main.h >= 660 && p.main.l === 0;
  const vert = t.tabs.length >= 4 && t.tabs.every((x, i) => i === 0 || x.top > t.tabs[i - 1].top) && t.tabs.every(x => x.l < 40);
  C.k2 = t.cadre && t.tabbar && t.tabbar.l === 0 && t.tabbar.w >= 190 && t.tabbar.w <= 240 && t.tabbar.t <= 60 && t.tabbar.h >= 660 && vert && t.fac === 'Technique' && t.main && t.main.l === t.tabbar.w && t.main.h >= 660 && t2.tab === 'hydro' && actif === 'hydro';
  C.k3 = v.fac === 'Vie du chantier' && v.tabs.some(x => x.t === 'bureau') && v.tabs.some(x => x.t === 'conv') && !v.tabs.some(x => x.t === 'hydro') && !p2.tabbar && p2.main.l === 0 && p2.main.h >= 660;
  C.k4 = fiche.show && fiche.l >= 1000;
  C.k6 = home.screen === 'home' && !home.onSite;
  await ctx.close(); }
// ── k5 : téléphone, 900 px, secours
{ const { ctx, page } = await ouvrir({ ...devices['iPhone 13'] }, false); await page.evaluate(() => document.querySelector('#facets [data-facet="tech"]').click()); await page.waitForTimeout(500); const tel = await etat(page); await ctx.close();
  const { ctx: c2, page: p9 } = await ouvrir({ viewport: { width: 900, height: 700 } }, true); await p9.evaluate(() => document.querySelector('#facets [data-facet="tech"]').click()); await p9.waitForTimeout(500); const e900 = await etat(p9); await c2.close();
  const { ctx: c3, page: pc } = await ouvrir({ viewport: { width: 1534, height: 728 } }, true, 'trace:classique'); await pc.evaluate(() => document.querySelector('#facets [data-facet="tech"]').click()); await pc.waitForTimeout(500); const cl = await etat(pc); await c3.close();
  console.log('k5) téléphone / 900 / classique :', J({ tel: { cadre: tel.cadre, facIn: tel.facIn, tabbar: tel.tabbar, vh: tel.vh }, e900: { cadre: e900.cadre, facIn: e900.facIn, tabbar: e900.tabbar }, cl: { cadre: cl.cadre, facIn: cl.facIn, tabbar: cl.tabbar } }));
  C.k5 = !tel.cadre && tel.facIn === 'barre' && tel.tabbar && tel.tabbar.t > tel.vh - 120 && !e900.cadre && e900.facIn === 'barre' && e900.tabbar && e900.tabbar.w >= 880 && !cl.cadre && cl.facIn === 'siteHead' && cl.tabbar && cl.tabbar.w >= 1500; }
console.log('k7) console :', J(logs)); C.k7 = !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
