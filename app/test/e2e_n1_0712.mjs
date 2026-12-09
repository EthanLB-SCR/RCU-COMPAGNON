// e2e_n1_0712.mjs — 07/12/2026 (Ethan, Word du 04/12 soir, L8 : « un espace où je peux définir qui est N+1 de qui, pour tout ce qui est contrôle, supervision, validation
// des congés etc. »). Démo hors connexion, personnes fictives.
//  m1  circuit : un N+1 réglé passe avant la règle du poste (soudeur → responsable commercial réglé) ; N+1 réglé sans le droit « Absences » → la RH (jamais bloqué) ;
//      sans N+1 réglé → la règle du 04/12, inchangée
//  m2  Ethan (administrateur) : RH → Absences → « Qui accorde les congés » : tableau « N+1 de chacun » (d'après le poste), « 🏛 Régler dans Administration → Organisation »
//      (08/12, lot C) → le tableau Organisation (« D'après le métier : … ») → un N+1 choisi, enregistré (réglage partagé ; ici hors connexion : gardé sur l'appareil) → « réglé » dans RH
//  m3  un non-administrateur voit le tableau sans le bouton ; console propre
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

const r1 = { soud: await cir('p:soud'), rien: null };
await page.evaluate(() => window.TRACE.rh.n1({ v: 1, n1: { 'p:soud': 'p:rc', 'p:ca': 'p:arh' } }));
const r2 = { soud: await cir('p:soud'), ca: await cir('p:ca'), soud2: await cir('p:soud2') };
await page.evaluate(() => window.TRACE.rh.n1(null)); r1.rien = await cir('p:soud');
console.log('m1) circuit avec N+1 :', J({ avant: r1.soud, avec: r2, apres: r1.rien }));
/* 08/12 (lot C) : un N+1 réglé SANS le droit « Absences » ne renvoie plus à la RH : on monte (sa règle du poste : assistante RH → bureau → le gérant, qui accorde) */
C.m1 = r1.soud.q === 'p:reo' && r2.soud.q === 'p:rc' && r2.soud.voulu === 'p:rc' && /N\+1 réglé/.test(r2.soud.pourquoi) && r2.ca.q === 'p:ger' && /N\+1 réglé : .*sans le droit « Absences ».*→/.test(r2.ca.pourquoi) && r2.soud2.q === null && r1.rien.q === 'p:reo';
// ── m2 : Ethan règle un N+1
await tab('htRh'); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v="rh|tab|abs"]'); if (b) b.click(); }); await page.waitForTimeout(700);
const avant = await page.evaluate(() => { const c = document.querySelector('#eq-app .rh-n1'); return c ? { n: c.dataset.rhn1, lignes: c.querySelectorAll('tr').length - 1, btn: !!c.querySelector('[data-v="rh|orgago"]'), t: c.textContent.replace(/\s+/g, ' ').slice(0, 300) } : null; });
/* 08/12 (lot C, Ethan L4 : « dans Administration, pas dans RH ») : le bouton mène à Administration → 🏛 Organisation, où se règlent les N+1 */
await page.evaluate(() => document.querySelector('#eq-app [data-v="rh|orgago"]').click()); await page.waitForTimeout(900);
const fen = await page.evaluate(() => { const L = [...document.querySelectorAll('#admOrga select[data-orgn1]')]; return { n: L.length, d: L[0] ? L[0].options[0].textContent : '', pid: L[0] ? L[0].dataset.orgn1 : '', opts: L[0] ? L[0].options.length : 0, tab: window.TRACE.state.homeTab }; });
const choix = await page.evaluate(() => { const s = document.querySelector('#admOrga select[data-orgn1]'); const o = s.options[s.options.length - 1]; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return { pid: s.dataset.orgn1, n1: o.value }; });
await page.waitForTimeout(300); await page.evaluate(() => document.getElementById('orgSave').click()); await page.waitForTimeout(800);
await tab('htRh'); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v="rh|tab|abs"]'); if (b) b.click(); }); await page.waitForTimeout(700);
const apres = await page.evaluate(() => { const c = document.querySelector('#eq-app .rh-n1'); return c ? { n: c.dataset.rhn1, regle: c.querySelectorAll('.rh-chip.ok').length } : null; });
const ls = await page.evaluate(() => JSON.parse(localStorage.getItem('trace:hierarchie') || 'null'));
console.log('m2) Ethan règle un N+1 (Administration → Organisation) :', J({ avant, fen, choix, apres, ls: ls && ls.n1 }));
C.m2 = !!avant && avant.n === '0' && avant.lignes >= 3 && avant.btn && /N\+1 de chacun/.test(avant.t) && fen.tab === 'admin' && fen.n >= 3 && /^D'après le métier : /.test(fen.d) && fen.opts >= 2 && !!apres && apres.n === '1' && apres.regle === 1 && !!ls && ls.n1[choix.pid] === choix.n1;
// ── m3 : non-administrateur
await as('karim'); await tab('htRh'); await page.evaluate(() => { const b = document.querySelector('#eq-app [data-v="rh|tab|abs"]'); if (b) b.click(); }); await page.waitForTimeout(600);
const m3 = await page.evaluate(() => ({ btn: !!document.querySelector('#eq-app [data-v="rh|orgago"]') }));
console.log('m3) non-administrateur :', J(m3), 'console :', J(logs)); C.m3 = !m3.btn && !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
