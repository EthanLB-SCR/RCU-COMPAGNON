// e2e_cadre_0412.mjs — 04/12/2026 (Ethan : « Pilotage, plein de sous-parties en boutons au centre ; Flotte, boutons sur le côté et l'affichage au centre ;
// ailleurs encore différent… je veux une harmonie dans la construction des modules » → choix : menu à gauche partout, comme Flotte / Affaire).
// CADRE COMMUN (espace.js mcModele, acces.js paintCadre, premium.js) — PAR DÉFAUT pour tout le monde depuis le 04/12 (Ethan : « mets ça en par défaut définitif »).
// L'ancien affichage reste en secours (localStorage trace:classique = 1). Démo hors connexion, données fictives.
//  c1  PC large, par défaut : Compagnon, Pilotage, RH, Commerce, Magasin, Équipe, Réglages ont TOUS le menu à gauche (.mc-nav à gauche du contenu, en haut),
//      et l'ancienne navigation n'est plus dans le contenu (pas de doublon) ; Flotte et Affaire gardent leur menu (af-nav), aligné pareil
//  c2  les boutons du menu marchent (mêmes actions qu'avant) : Pilotage → Pointages à valider → Accueil ; Compagnon → Documents ; RH → Navettes ;
//      Commerce → Reporting ; Magasin → Stock puis Matériel ; Équipe → Annuaire ; Réglages → Postes — et le bouton actif est marqué (aria-current)
//  c3  téléphone (390 px), par défaut : le menu devient une rangée de pastilles AU-DESSUS du contenu (Pilotage, RH, Compagnon)
//  c4  secours trace:classique = 1 : l'affichage d'avant (pas de .mc-nav ; Compagnon a ses puces .eq-subs, RH ses onglets .rh-tabs)
//  c5  par défaut, sans rien régler : html.premium et le cadre ; le menu des modules n'a plus de bouton d'essai
//  c6  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://127.0.0.1:8801'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = [];
const ouvrir = async (vp, premium, mobile) => {
  const ctx = await browser.newContext(mobile ? { viewport: vp, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: vp }); const page = await ctx.newPage();await page.addInitScript(()=>{try{localStorage.setItem('trace:modAll','1');localStorage.setItem('trace:rhAll','1');}catch(e){}}); /* 09/12 soir : Flotte, Magasin et RH (contraventions, mutuelle, accidents) sont masqués par défaut — ce test vérifie le code gardé */
  page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|fonts.googleapis/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
  page.on('dialog', d => d.dismiss().catch(() => { }));
  await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
  await page.clock.install({ time: new Date(2026, 11, 1, 9, 0, 0) });
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(500);
  await page.evaluate(([w, p]) => { localStorage.clear(); if (w) localStorage.setItem('trace:wide', '1'); if (!p) localStorage.setItem('trace:classique', '1'); }, [!mobile, premium]);
  await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
  await page.reload(); await page.waitForTimeout(1400); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
  await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); }); await page.waitForTimeout(400);
  return { ctx, page };
};
const MODS = [['Compagnon', 'htEspace'], ['Pilotage', 'htExpl'], ['RH', 'htRh'], ['Commerce', 'htCom'], ['Magasin', 'htMag'], ['Équipe', 'htEnt'], ['Réglages', 'htAdmin']];
const etat = page => page.evaluate(() => {
  const box = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
  const nav = document.querySelector('#homeBody .mc-nav'), main = document.querySelector('#homeBody .mc-main'), af = document.querySelector('#eq-app .af-nav'), afm = document.querySelector('#eq-app .af-main');
  const cur = nav ? [...nav.querySelectorAll('[aria-current="page"]')].map(b => (b.querySelector('.mc-t') || b).textContent.trim()) : [];
  return { nav: box(nav), main: box(main), af: box(af), afm: box(afm), n: nav ? nav.querySelectorAll('.mc-it').length : 0, cur, dir: nav ? getComputedStyle(nav).flexDirection : '',
    /* l'ancienne navigation reste dans la page pour la compatibilité, mais CACHÉE : rien de visible en double */
    vieux: (() => { const vu = s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length > 0); return { subs: vu('#eq-app .eq-subs'), rh: vu('#eq-app .mc-main .rh-tabs'), segs: vu('#eq-app .mc-main .af-segs [data-v^="seg|"]'), mseg: vu('#eq-app .mc-main [data-v^="mag|mseg|"]'), hub: vu('#eq-app .mc-main .eq-hubsec') }; })() };
});
const clic = (page, re) => page.evaluate(src => { const R = new RegExp(src); const b = [...document.querySelectorAll('#homeBody .mc-nav .mc-it')].find(x => R.test((x.querySelector('.mc-t') || x).textContent)); if (b) b.click(); return !!b; }, re.source);
const va = async (page, id) => { await page.evaluate(i => { const b = document.getElementById(i); if (b) b.click(); }, id); await page.waitForTimeout(1300); };
/* c1 + c2 : PC large, premium */
{ const { ctx, page } = await ouvrir({ width: 1366, height: 860 }, true, false); const R = {}; let ok = true;
  for (const [nom, id] of MODS) { await va(page, id); const e = await etat(page); R[nom] = { n: e.n, cote: !!(e.nav && e.main && e.nav.x + e.nav.w <= e.main.x + 2 && Math.abs(e.nav.y - e.main.y) <= 24), vieux: Object.values(e.vieux).some(Boolean), cur: e.cur };
    if (!(R[nom].n >= 2 && R[nom].cote && !R[nom].vieux && R[nom].cur.length === 1)) ok = false; }
  for (const [nom, id] of [['Flotte', 'htParc'], ['Affaire', 'htAff']]) { await va(page, id); const e = await etat(page); R[nom] = { af: !!e.af, cote: !!(e.af && e.afm && e.af.x + e.af.w <= e.afm.x + 2 && Math.abs(e.af.y - e.afm.y) <= 24) }; if (!R[nom].af || !R[nom].cote) ok = false; }
  console.log('c1) cadre sur PC :', J(R)); C.c1 = ok;
  /* c2 */
  const A = {};
  await va(page, 'htExpl'); A.pil1 = await clic(page, /^Pointages à valider/); await page.waitForTimeout(900); A.pilCur = (await etat(page)).cur;
  A.pilH = await page.evaluate(() => ((document.querySelector('#eq-app .mc-main h2.vt') || {}).textContent || '').trim().slice(0, 40));
  await clic(page, /^Accueil$/); await page.waitForTimeout(800); A.pilAcc = (await etat(page)).cur;
  await va(page, 'htEspace'); await clic(page, /^Documents$/); await page.waitForTimeout(900); A.docs = (await etat(page)).cur;
  await va(page, 'htRh'); await clic(page, /^Navettes$/); await page.waitForTimeout(1200); A.rh = (await etat(page)).cur;
  await va(page, 'htCom'); await clic(page, /^Reporting$/); await page.waitForTimeout(900); A.com = (await etat(page)).cur;
  await va(page, 'htMag'); await clic(page, /^Stock$/); await page.waitForTimeout(900); A.mag = (await etat(page)).cur; await clic(page, /^Matériel$/); await page.waitForTimeout(900); A.mat = (await etat(page)).cur; A.matH = await page.evaluate(() => ((document.querySelector('#eq-app .mc-main h2.vt') || {}).textContent || '').trim().slice(0, 20));
  await va(page, 'htEnt'); await clic(page, /^Annuaire$/); await page.waitForTimeout(900); A.eq = (await etat(page)).cur;
  await va(page, 'htAdmin'); await clic(page, /^Postes$/); await page.waitForTimeout(900); A.adm = (await etat(page)).cur;
  console.log('c2) boutons du menu :', J(A));
  C.c2 = A.pil1 && J(A.pilCur) === J(['Pointages à valider']) && /Pointages|valider/i.test(A.pilH) && J(A.pilAcc) === J(['Accueil']) && J(A.docs) === J(['Documents']) && J(A.rh) === J(['Navettes'])
    && J(A.com) === J(['Reporting']) && J(A.mag) === J(['Stock']) && J(A.mat) === J(['Matériel']) && /Matériel/.test(A.matH) && J(A.eq) === J(['Annuaire']) && J(A.adm) === J(['Postes']);
  await ctx.close(); }
/* c3 : téléphone, premium */
{ const { ctx, page } = await ouvrir({ width: 390, height: 844 }, true, true); const R = {}; let ok = true;
  for (const [nom, id] of [['Pilotage', 'htExpl'], ['RH', 'htRh'], ['Compagnon', 'htEspace']]) { await va(page, id); const e = await etat(page); R[nom] = { n: e.n, dessus: !!(e.nav && e.main && e.nav.y + e.nav.h <= e.main.y + 2), dir: e.dir, debord: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1) };
    if (!(R[nom].n >= 2 && R[nom].dessus && R[nom].dir === 'row' && !R[nom].debord)) ok = false; }
  console.log('c3) téléphone :', J(R)); C.c3 = ok; await ctx.close(); }
/* c4 : le secours « classique » ; c5 : par défaut, sans rien régler */
{ const { ctx, page } = await ouvrir({ width: 1366, height: 860 }, false, false); const R = {};
  await va(page, 'htEspace'); R.comp = await page.evaluate(() => ({ mc: !!document.querySelector('#homeBody .mc-nav'), subs: !!document.querySelector('#eq-app .eq-subs') }));
  await va(page, 'htRh'); R.rh = await page.evaluate(() => ({ mc: !!document.querySelector('#homeBody .mc-nav'), tabs: !!document.querySelector('#eq-app .rh-tabs') }));
  console.log('c4) secours classique :', J(R)); C.c4 = !R.comp.mc && R.comp.subs && !R.rh.mc && R.rh.tabs;
  await ctx.close(); }
{ const { ctx, page } = await ouvrir({ width: 1366, height: 860 }, true, false);
  await page.evaluate(() => localStorage.removeItem('trace:classique')); await va(page, 'htRh');
  const def = await page.evaluate(() => ({ premium: document.documentElement.classList.contains('premium'), mc: !!document.querySelector('#homeBody .mc-nav'), tabs: [...document.querySelectorAll('#eq-app .mc-main .rh-tabs')].some(e => e.getClientRects().length > 0), cles: Object.keys(localStorage).filter(k => /premium|classique/.test(k)) }));
  await page.evaluate(() => { const b = document.getElementById('tbHomeMod'); if (b) b.click(); }); await page.waitForTimeout(600);
  const menu = await page.evaluate(() => { const m = document.getElementById('modal'); return { ouvert: !!(m && m.classList.contains('show')), essai: !!(m && m.querySelector('[data-mod="premium"]')), texte: /Habillage premium/.test((m && m.innerText) || '') }; });
  console.log('c5) par défaut :', J({ def, menu })); C.c5 = def.premium && def.mc && !def.tabs && !def.cles.length && menu.ouvert && !menu.essai && !menu.texte;
  await ctx.close(); }
console.log('c6) console :', J(logs)); C.c6 = !logs.length;
console.log('RÉSULTATS', J(C)); const ok = Object.values(C).every(Boolean); console.log('RESULTAT:', ok ? 'TOUT VERT' : 'ÉCHEC ' + Object.keys(C).filter(k => !C[k]).join(' ')); await browser.close(); process.exit(ok ? 0 : 1);
