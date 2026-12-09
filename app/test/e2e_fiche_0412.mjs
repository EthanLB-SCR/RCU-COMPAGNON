// e2e_fiche_0412.mjs — 04/12/2026 (Ethan, fiche d'une soudure sur iPhone : « il faut rendre ce menu un peu meilleur pour que rien ne bouge quand tu cliques
// une orientation du tube etc., là ça remonte en haut quand tu cliques, ça fait pas premium »). Démo hors connexion, chantier fictif créé dans le traceur.
//  f1  téléphone (iPhone 13) : on fait défiler la fiche jusqu'aux rotations du tube, on touche « tourner » → le bouton reste sous le doigt (±2 px), la fiche ne remonte pas
//  f2  on touche un fil → ce qu'on a touché reste sous le doigt
//  f3  une étape ouverte à la main (étape 1 terminée) reste ouverte après un toucher ; l'étape en cours reste ouverte
//  f4  la rotation est bien enregistrée (rien de cassé), et une autre soudure s'ouvre normalement
//  f5  console propre
import { chromium, devices } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('trace:saisie', 'complete'); } catch (e) { } }); /* 09/12 (lot D) : ce test vise la fiche COMPLÈTE (le téléphone a maintenant la saisie terrain par défaut) */ const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/traceur.html'); await page.waitForTimeout(600);
await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await page.waitForTimeout(700);
await page.evaluate(() => { const S = window.MAQ.state; S.supplier = 'AXIOM'; S.lines = [{ id: 'L1', name: 'Feeder', dn: 100, bar: 12, pts: [[10, 50], [110, 50]], specials: [], parent: null }]; S.seq = 2; window.MAQ.setMode('select'); window.MAQ.rebuild(); });
await page.evaluate(() => document.getElementById('bSave').click()); await page.waitForTimeout(300);
await page.fill('#svName', 'Fiche test'); await page.evaluate(() => document.getElementById('svOk').click()); await page.waitForTimeout(900);
await page.evaluate(() => document.getElementById('svGo').click()); await page.waitForTimeout(1800);
await page.evaluate(() => { const s = document.getElementById('roleSel'); if (s) { s.value = 'ethan'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await page.waitForTimeout(400);
const L = await page.evaluate(() => Object.values(window.TRACE.lines).find(l => !l.parent).id);
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
await page.evaluate(({ L, PNG }) => { const j = window.TRACE.lines[L].cond.A.joints[1]; j.steps = { 1: { done: true, at: new Date().toISOString(), by: 'Test', proc: 'arc', photos: [PNG], visuel: true } }; j.status = 'soudee'; window.TRACE.renderAll(); }, { L, PNG });
await page.evaluate(({ L }) => window.TRACE.openJoint(L, 'A', 1), { L }); await page.waitForTimeout(700);
const etat = sel => page.evaluate(sel => { const s = document.getElementById('sheet'); const ds = [...s.querySelectorAll('details.dstep')]; const b = s.querySelector(sel); const r = b ? b.getBoundingClientRect() : null; const sr = s.getBoundingClientRect();
  return { top: Math.round(s.scrollTop), open: ds.map(d => d.open ? 1 : 0).join(''), y: r ? Math.round(r.top - sr.top) : null }; }, sel);
// l'étape 1 (terminée) ouverte à la main, puis on descend jusqu'aux rotations
await page.evaluate(() => { const d = document.querySelector('#sheet details.dstep'); if (d) d.open = true; }); await page.waitForTimeout(200);
await page.evaluate(() => { const s = document.getElementById('sheet'); const b = s.querySelector('[data-rota="90"]'); if (b) { const sr = s.getBoundingClientRect(), r = b.getBoundingClientRect(); s.scrollTop += (r.top - sr.top) - 220; } }); await page.waitForTimeout(300);
const o = { avant: await etat('[data-rota="90"]') };
{ const b = await page.$('#sheet [data-rota="90"]'); if (b) await b.tap(); } await page.waitForTimeout(700);
o.rot = await etat('[data-rota="90"]'); o.rotVal = await page.evaluate(({ L }) => window.TRACE.lines[L].cond.A.els[1].rot || 0, { L });
console.log('f1) rotation au doigt :', J({ avant: o.avant, apres: o.rot, rot: o.rotVal }));
C.f1 = o.avant.y != null && o.rot.y != null && Math.abs(o.rot.y - o.avant.y) <= 2 && o.rot.top > 300;
const wsel = await page.evaluate(() => { const w = document.querySelector('#sheet [data-wire]'); return w ? '[data-wire="' + w.getAttribute('data-wire') + '"]' : null; });
let w0 = null, w1 = null; if (wsel) { w0 = await etat(wsel); const w = await page.$('#sheet ' + wsel); if (w) await w.tap(); await page.waitForTimeout(700); w1 = await etat(wsel); }
console.log('f2) fil au doigt :', J({ wsel, w0, w1 }));
C.f2 = !!wsel && !!w0 && !!w1 && w0.y != null && w1.y != null && Math.abs(w1.y - w0.y) <= 2 && w1.top > 300;
console.log('f3) étapes ouvertes :', J({ avant: o.avant.open, apresRot: o.rot.open, apresFil: w1 && w1.open }));
C.f3 = o.avant.open[0] === '1' && o.avant.open[1] === '1' && o.rot.open === o.avant.open && !!w1 && w1.open === o.avant.open;
await page.evaluate(({ L }) => { window.TRACE.closeSheet(); window.TRACE.openJoint(L, 'A', 2); }, { L }); await page.waitForTimeout(600);
o.autre = await page.evaluate(() => { const s = document.getElementById('sheet'); return { show: s.classList.contains('show'), txt: /Manchon — 4 sous-étapes/.test(s.textContent) }; });
console.log('f4) rotation enregistrée, autre soudure :', J({ rot: o.rotVal, autre: o.autre }));
C.f4 = o.rotVal === 90 && o.autre.show && o.autre.txt;
console.log('f5) console :', J(logs)); C.f5 = !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
