// e2e_planning_0812.mjs — 08/12/2026 (lot C, Word v2 d'Ethan, L8 + L20 : « le planning par chantier seulement » ; « beaucoup plus de design, avec le logo SCR »).
// Personnages de démo, chantiers fictifs, aujourd'hui mardi 24/11/2026 → semaine prochaine = S49 (30/11 → 04/12).
//  q1  Pilotage → Planning de la semaine : plus de bouton « Grille » (par chantier seulement) ; bandeau au logo SCR (« Planning des équipes », « Semaine 49 · du 30/11 au
//      04/12/2026 », chiffres : chantiers, placés, jours à pourvoir)
//  q2  une carte par chantier : en-tête sombre (nom, ville · adresse), le nombre de personnes ; une ligne par personne avec son pastille (initiales) ; ✓ les jours placés
//  q3  export (🖨) : le logo SCR, une carte par chantier (sa table Lun.→Ven.), le pied « SCR — Soudure Construction Réseaux », A4 paysage, aucune page « par compagnon »
//  q4  téléphone 390 px : bandeau et cartes sans débordement ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message.slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.accept().catch(() => { })); const wait = ms => page.waitForTimeout(ms);
await page.route(u => /(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$|open-meteo\.com$/.test(u.hostname), route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ type: 'FeatureCollection', features: [], results: [], daily: { time: [], weathercode: [], temperature_2m_max: [], precipitation_sum: [], precipitation_probability_max: [] } }) }));
await page.route(/supabase\.co/, r => r.abort());
await page.clock.install({ time: new Date(2026, 10, 24, 8, 30, 0) }); /* mardi 24/11/2026 */
await page.goto(BASE + '/index.html'); await wait(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await wait(1200); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await wait(700); }
await page.evaluate(() => { const T = window.TRACE; const src = T.sites[Object.keys(T.sites).find(k => k !== '__vide' && T.sites[k] && T.sites[k].lines)]; const mk = (id, name, ville, sect, adr) => { const x = JSON.parse(JSON.stringify(src)); x.id = id; x.name = name; x.fiche = { ville, secteur: sect, chef: 'l:ethan', adresse: adr }; x.conv = { msgs: [], seq: 1 }; x.qse = { docs: [] }; delete x.geo; T.sites[id] = x; };
  mk('demo_vf', 'Villefictive — Centre', 'Caen', 'ouest', '12 rue Fictive'); mk('demo_vn', 'Villefictive — Nord', 'Rennes', 'ouest', ''); T.state.userId = 'ethan'; T.renderHome(); }); await wait(400);
const openPlanning = async () => { await page.evaluate(async () => { const T = window.TRACE; document.getElementById('htHome').click(); T.renderHome(); document.getElementById('htExpl').click(); await new Promise(r => setTimeout(r, 250)); [...document.querySelectorAll('#eq-app .ac-row')].find(x => /Planning de la semaine/.test(x.textContent)).click(); }); await wait(400);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#eq-app [data-act="plweek"]')].find(x => x.dataset.v === '1'); if (b) b.click(); }); await wait(400); };
// Karim placé lundi → jeudi sur Villefictive — Centre, Julien mardi sur Villefictive — Nord (le planning de la démo, sur l'appareil)
await openPlanning();
await page.evaluate(() => { const P = window.TRACE.espace.planning(); const w = P['2026-W49'] || (P['2026-W49'] = {}); w.aff = w.aff || {};
  w.aff['l:karim'] = { '2026-11-30': ['demo_vf'], '2026-12-01': ['demo_vf'], '2026-12-02': ['demo_vf'], '2026-12-03': ['demo_vf'] }; w.aff['l:julien'] = { '2026-12-01': ['demo_vn'] }; });
await page.evaluate(() => window.TRACE.espace.plVue('chantiers')); await wait(500);
// q1 : bandeau, pas de grille
const q1 = await page.evaluate(() => { const b = document.querySelector('#eq-app .pi-brand'); const img = b && b.querySelector('img.pi-logo');
  return { brand: !!b, img: img ? img.src.slice(0, 22) : '', w: img ? Math.round(img.getBoundingClientRect().width) : 0, t: b ? b.textContent.replace(/\s+/g, ' ').trim() : '', grille: !!document.querySelector('#eq-app [data-act="plvue"][data-v="grille"]') || /📅 Grille/.test(document.getElementById('eq-app').textContent), table: !!document.querySelector('#eq-app table.pg') }; });
console.log('q1) bandeau :', J(q1));
C.q1 = q1.brand && q1.img === 'data:image/png;base64,' && q1.w >= 50 && /Planning des équipes/.test(q1.t) && /Semaine 49 · du 30\/11 au 04\/12\/2026/.test(q1.t) && /\d+\s*chantiers?/.test(q1.t) && /placés/.test(q1.t) && /à pourvoir/.test(q1.t) && !q1.grille && !q1.table;
// q2 : les cartes
const q2 = await page.evaluate(() => { const cards = [...document.querySelectorAll('#eq-app .pi-site')]; const vf = cards.find(c => c.dataset.site === 'demo_vf'); if (!vf) return { n: cards.length };
  const h = vf.querySelector('.pi-sh'); const r = [...vf.querySelectorAll('button.pi-row')].find(x => x.dataset.p === 'l:karim');
  return { n: cards.length, nom: (h.querySelector('.pi-sht b') || {}).textContent, sous: (h.querySelector('.pi-sht .hint') || {}).textContent, nb: (h.querySelector('.n') || {}).textContent, bg: getComputedStyle(h).backgroundImage.match(/rgba?\([^)]*\)/) ? getComputedStyle(h).backgroundImage.match(/rgba?\([^)]*\)/)[0] : getComputedStyle(h).backgroundColor, /* dégradé sombre : sa première couleur */
    av: r ? (r.querySelector('.pi-av') || {}).textContent : null, ok: r ? [...r.querySelectorAll('.pi-c')].map(c => c.textContent.trim()) : null, rowH: r ? Math.round(r.getBoundingClientRect().height) : 0 }; });
console.log('q2) cartes :', J(q2));
const sombre = c => { const m = String(c || '').match(/\d+/g); return !!m && (+m[0] + +m[1] + +m[2]) / 3 < 110; };
C.q2 = q2.n >= 2 && q2.nom === 'Villefictive — Centre' && /Caen · 12 rue Fictive/.test(q2.sous || '') && q2.nb === '1' && sombre(q2.bg) && /^KB$/i.test((q2.av || '').trim()) && !!q2.ok && q2.ok.filter(x => x === '✓').length === 4 && q2.rowH >= 44;
// q3 : l'export
const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null), page.evaluate(() => { const b = document.querySelector('#eq-app [data-act="plexport"]'); if (b) b.click(); return b ? b.dataset.v : null; })]);
let q3 = { pop: !!pop }; if (pop) { await pop.waitForLoadState().catch(() => { }); await pop.waitForTimeout(400);
  q3 = Object.assign(q3, await pop.evaluate(() => ({ t: document.title, logo: ((document.querySelector('.top img') || {}).src || '').slice(0, 22), ch: [...document.querySelectorAll('section.ch h2')].map(h => h.textContent), lignes: [...document.querySelectorAll('section.ch tbody tr')].map(r => r.textContent.replace(/\s+/g, ' ').trim()),
    a4: [...document.querySelectorAll('style')].map(s => s.textContent).join('').includes('A4 landscape'), pied: (document.querySelector('.p') || {}).textContent || '', parComp: /par compagnon/i.test(document.body.textContent), ok: document.querySelectorAll('.ok').length })));
  await pop.screenshot({ path: '/tmp/planning_export.png', fullPage: true }).catch(() => { }); await pop.close().catch(() => { }); }
console.log('q3) export :', J(q3));
C.q3 = q3.pop && /Planning des équipes — semaine 49/.test(q3.t || '') && q3.logo === 'data:image/png;base64,' && q3.ch.includes('Villefictive — Centre') && q3.ch.includes('Villefictive — Nord') && q3.lignes.some(l => /Karim B\./.test(l)) && q3.lignes.some(l => /Julien R\./.test(l)) && q3.ok === 5 && q3.a4 && /SCR — Soudure Construction Réseaux/.test(q3.pied) && !q3.parComp;
// q4 : téléphone
await page.setViewportSize({ width: 390, height: 844 }); await wait(400); await openPlanning(); await page.evaluate(() => window.TRACE.espace.plVue('chantiers')); await wait(400);
const q4 = await page.evaluate(() => { const b = document.querySelector('#eq-app .pi-brand'); const c = document.querySelector('#eq-app .pi-site'); return { doc: document.documentElement.scrollWidth, b: b ? Math.round(b.getBoundingClientRect().right) : 999, c: c ? Math.round(c.getBoundingClientRect().right) : 999 }; });
await page.screenshot({ path: '/tmp/planning_tel.png' });
console.log('q4) téléphone :', J(q4), 'console :', J(logs));
C.q4 = q4.doc <= 390 && q4.b <= 390 && q4.c <= 390 && !logs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(ko.length ? 1 : 0);
