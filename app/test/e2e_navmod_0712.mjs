// e2e_navmod_0712.mjs — 07/12/2026 (Ethan : « j'ouvre un chantier dans Tracé Chantier, je passe dans le module Pilotage, je reviens sur Tracé Chantier : je suis
// toujours sur le chantier, mais le bouton pour revenir au menu de Tracé Chantier (la carte) me renvoie sur Tracé Pilotage au lieu de l'accueil des chantiers »).
// Chantier de démo, rien ne part au serveur.
//  m1  téléphone : carte des chantiers → un chantier → menu des modules → Pilotage → menu des modules → Chantier (le même chantier) → ⌂ : l'accueil des chantiers (carte), module Chantier
//  m2  PC (affichage large, cadre du chantier) : le même parcours
//  m3  inchangé : un chantier ouvert DEPUIS Pilotage (lien) → ⌂ revient à Pilotage ; depuis la liste → ⌂ revient à la liste
//  m4  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = [];
const ouvrir = async (vp, wide) => { const ctx = await browser.newContext({ viewport: vp }); const page = await ctx.newPage();
  page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
  await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(500);
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('trace:wide', w ? '1' : '0'); }, wide);
  await page.reload(); await page.waitForTimeout(1400); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
  await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); }); await page.waitForTimeout(300);
  return { ctx, page }; };
const etat = page => page.evaluate(() => { const T = window.TRACE; const nm = id => (document.getElementById(id) || {}).textContent || '';
  return { screen: T.state.screen, tab: T.state.homeTab, site: T.state.siteId || '', mod: (T.state.screen === 'site' ? nm('tbSiteModName') : nm('tbHomeModName')).trim() }; });
const menu = async (page, re) => { const id = await page.evaluate(() => window.TRACE.state.screen === 'site' ? 'tbSiteMod' : 'tbHomeMod');
  await page.evaluate(i => document.getElementById(i).click(), id); await page.waitForTimeout(350);
  const ok = await page.evaluate(src => { const re = new RegExp(src); const b = [...document.querySelectorAll('#modal .modList button')].find(x => re.test((x.querySelector('b') || x).textContent.replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, re.source);
  await page.waitForTimeout(1500); return ok; };
const parcours = async (vp, wide) => { const { ctx, page } = await ouvrir(vp, wide); const R = {};
  await page.evaluate(() => document.getElementById('htSites').click()); await page.waitForTimeout(400);
  const id = await page.evaluate(async () => { const T = window.TRACE; const ids = Object.keys(T.sites || {}).filter(k => k !== '__vide'); await T.openSiteFromHome(ids[0]); return ids[0]; }); await page.waitForTimeout(1800);
  R.a = await etat(page);
  R.pil = await menu(page, /^Tracé Pilotage$/); R.b = await etat(page);
  R.ch = await menu(page, /^Tracé Chantier$/); R.c = await etat(page);
  await page.evaluate(() => document.getElementById('btnHome').click()); await page.waitForTimeout(700); R.d = await etat(page);
  R.carte = await page.evaluate(() => { const v = document.getElementById('htMap'); return !!v && (v.classList.contains('on') || v.classList.contains('active') || window.TRACE.state.homeTab === 'map'); });
  R.id = id; await ctx.close(); return R; };
const okP = R => R.a.screen === 'site' && R.pil && R.b.screen === 'home' && R.b.tab === 'expl' && R.ch && R.c.screen === 'site' && R.c.site === R.id && R.d.screen === 'home' && (R.d.tab === 'map' || R.d.tab === 'list') && /Chantier/.test(R.d.mod);
// m1 téléphone
const m1 = await parcours({ width: 390, height: 844 }, false); console.log('m1) téléphone :', J(m1)); C.m1 = okP(m1);
// m2 PC
const m2 = await parcours({ width: 1534, height: 728 }, true); console.log('m2) PC :', J(m2)); C.m2 = okP(m2);
// m3 inchangé : depuis Pilotage (lien direct) → ⌂ = Pilotage ; depuis la liste → ⌂ = la liste
{ const { ctx, page } = await ouvrir({ width: 390, height: 844 }, false); const R = {};
  await page.evaluate(() => document.getElementById('htExpl').click()); await page.waitForTimeout(500);
  await page.evaluate(async () => { const T = window.TRACE; const ids = Object.keys(T.sites || {}).filter(k => k !== '__vide'); await T.openSiteFromHome(ids[0]); }); await page.waitForTimeout(1800);
  R.a = await etat(page); await page.evaluate(() => document.getElementById('btnHome').click()); await page.waitForTimeout(600); R.b = await etat(page);
  await page.evaluate(() => { document.getElementById('htSites').click(); }); await page.waitForTimeout(300); await page.evaluate(() => document.getElementById('htList').click()); await page.waitForTimeout(300);
  await page.evaluate(async () => { const T = window.TRACE; const ids = Object.keys(T.sites || {}).filter(k => k !== '__vide'); await T.openSiteFromHome(ids[0]); }); await page.waitForTimeout(1800);
  await page.evaluate(() => document.getElementById('btnHome').click()); await page.waitForTimeout(600); R.c = await etat(page);
  console.log('m3) inchangé :', J(R)); C.m3 = R.a.screen === 'site' && R.b.screen === 'home' && R.b.tab === 'expl' && R.c.screen === 'home' && R.c.tab === 'list'; await ctx.close(); }
console.log('m4) console :', J(logs)); C.m4 = !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
