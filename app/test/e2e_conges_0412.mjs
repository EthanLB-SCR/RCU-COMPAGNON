// e2e_conges_0412.mjs — 04/12/2026 (Ethan, recette : « demander un congé devrait être dans l'espace compagnon de chacun, pas dans RH : déclarer une absence et
// demander un congé côte à côte, ce n'est pas simple ; ça va chez les responsables d'exploitation pour les gars de chantier, chefs et conducs ; les gens du bureau,
// c'est pour le gérant, sauf commerce → le responsable du commerce ; le responsable du commerce et les responsables d'agence → le gérant »). Démo hors connexion.
//  c1  circuit (d'après le poste, aucun nom dans l'appli) : soudeur de l'Ouest → responsable d'exploitation de l'Ouest ; secteur sans responsable (2 responsables ailleurs)
//      → personne de désigné (RH) ; chargé d'affaires → responsable commercial ; bureau → gérant ; responsable commercial, responsable d'exploitation → gérant ;
//      le gérant lui-même → personne (RH) ; responsable commercial SANS le droit « Absences » → personne de désigné (la demande ne reste jamais bloquée)
//  c2  Karim (soudeur) : Compagnon → « Mes congés » dans le menu (groupe Mes demandes) → la page : « ＋ Demander un congé », à qui partent ses demandes, ses absences
//  c3  RH → Absences : plus de « ＋ Demander un congé » à côté de « ＋ Absence » ; « 🏖 Mes congés » mène au Compagnon → Mes congés
//  c4  Ethan (administrateur) : RH → Absences → « Qui accorde les congés » (règles, et ce qui manque : poste, droit)
//  c5  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.dismiss().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); });
await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await page.waitForTimeout(1500); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
const as = async who => { await page.evaluate(w => { const T = window.TRACE; T.state.userId = w; T.renderHome(); }, who); await page.waitForTimeout(500); };
const tab = async id => { await page.evaluate(i => document.getElementById(i).click(), id); await page.waitForTimeout(700); };
const txt = () => page.evaluate(() => (document.getElementById('eq-app') || document.body).textContent.replace(/\s+/g, ' '));
await as('ethan'); await tab('htRh');
// ── c1 : le circuit, personnes fictives
const P = [{ id: 'p:soud', poste: 'soudeur', secteur: 'ouest' }, { id: 'p:soud2', poste: 'soudeur', secteur: 'sudest' }, { id: 'p:reo', poste: 'resp_exploitation', secteur: 'ouest' }, { id: 'p:rei', poste: 'resp_exploitation', secteur: 'idf' },
  { id: 'p:ca', poste: 'charge_affaires' }, { id: 'p:rc', poste: 'resp_commercial' }, { id: 'p:arh', poste: 'assist_rh' }, { id: 'p:ger', poste: 'gerant', admin: true }];
const D = { 'p:reo': ['rh.abs'], 'p:rei': ['rh.abs'], 'p:rc': ['rh.abs'] };
const cir = (pid, droits) => page.evaluate(([P, pid, D]) => window.TRACE.rh.circuit(P, pid, D), [P, pid, droits || D]);
const r1 = { soud: await cir('p:soud'), soud2: await cir('p:soud2'), ca: await cir('p:ca'), arh: await cir('p:arh'), rc: await cir('p:rc'), reo: await cir('p:reo'), ger: await cir('p:ger'), caSansDroit: await cir('p:ca', { 'p:reo': ['rh.abs'] }) };
console.log('c1) circuit :', J(r1));
C.c1 = r1.soud.k === 'chantier' && r1.soud.q === 'p:reo' && r1.soud2.k === 'chantier' && r1.soud2.q === null && r1.ca.k === 'commerce' && r1.ca.q === 'p:rc' && r1.arh.k === 'bureau' && r1.arh.q === 'p:ger'
  && r1.rc.k === 'resp' && r1.rc.q === 'p:ger' && r1.reo.k === 'resp' && r1.reo.q === 'p:ger' && r1.ger.q === null && r1.caSansDroit.voulu === 'p:rc' && r1.caSansDroit.q === null && /droit « Absences »/.test(r1.caSansDroit.pourquoi);
// ── c2 : Karim, Compagnon → Mes congés
await as('karim'); await tab('htEspace');
const menu = await page.evaluate(() => { const nav = document.querySelector('#eq-app .mc-nav'); if (!nav) return null; let grp = ''; const out = []; [...nav.children].forEach(el => { if (el.classList.contains('mc-nav__titre')) grp = el.textContent.trim(); else if (el.dataset.v === 'conges') out.push(grp); }); return out; });
await page.evaluate(() => { const b = document.querySelector('#eq-app .mc-it[data-act="sub"][data-v="conges"]') || document.querySelector('#eq-app [data-act="sub"][data-v="conges"]'); if (b) b.click(); }); await page.waitForTimeout(600);
const c2 = { menu, h2: await page.evaluate(() => (document.querySelector('#eq-app h2.vt') || {}).textContent || ''), btn: !!(await page.$('#eq-app [data-v="rh|demnew"]')), t: (await txt()) };
console.log('c2) Karim — Mes congés :', J({ menu: c2.menu, h2: c2.h2, btn: c2.btn, part: /Tes demandes partent à/.test(c2.t), abs: /Mes absences en 20\d\d/.test(c2.t) }));
C.c2 = J(c2.menu) === J(['Mes demandes']) && /Mes congés/.test(c2.h2) && c2.btn && /Tes demandes partent à/.test(c2.t) && /Mes absences en 20\d\d/.test(c2.t);
// ── c3 : RH → Absences (Karim)
await tab('htRh'); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v="rh|tab|abs"]'); if (b) b.click(); }); await page.waitForTimeout(600);
const c3 = { demnew: !!(await page.$('#eq-app [data-v="rh|demnew"]')), lien: !!(await page.$('#eq-app [data-v="rh|moiconges"]')) };
await page.evaluate(() => document.querySelector('#eq-app [data-v="rh|moiconges"]').click()); await page.waitForTimeout(800);
c3.apres = await page.evaluate(() => ({ h2: (document.querySelector('#eq-app h2.vt') || {}).textContent || '', cur: (document.querySelector('#eq-app .mc-it[aria-current="page"]') || {}).dataset?.v || '', btn: !!document.querySelector('#eq-app [data-v="rh|demnew"]') }));
console.log('c3) RH → Absences → Mes congés :', J(c3));
C.c3 = !c3.demnew && c3.lien && /Mes congés/.test(c3.apres.h2) && c3.apres.btn && (c3.apres.cur === 'conges' || c3.apres.cur === '');
// ── c4 : Ethan (administrateur) — qui accorde
await as('ethan'); await tab('htRh'); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v="rh|tab|abs"]'); if (b) b.click(); }); await page.waitForTimeout(700);
const t4 = await txt(); const c4 = { carte: /Qui accorde les congés/.test(t4), regles: ['Chantier', 'Commerce', 'Bureau', 'Responsables d\'exploitation', 'Autres responsables et direction'].every(x => t4.includes(x)) /* 08/12 (lot C) : les responsables d'exploitation → le responsable de secteur */, absBtn: !!(await page.$('#eq-app [data-v="rh|new|rhabs"]')) };
console.log('c4) Ethan — qui accorde :', J(c4)); C.c4 = c4.carte && c4.regles && c4.absBtn;
console.log('c5) console :', J(logs)); C.c5 = !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
