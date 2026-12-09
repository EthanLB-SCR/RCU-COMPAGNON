// e2e_orga_0812.mjs — 08/12/2026 (lot C, Word v2 d'Ethan : L4 « Administration → Organisation : tout le monde, son poste, son N+1 » ; L16 « accès par fonction :
// rien / lecture / écriture, dont Communication interne : publier »). Démo hors connexion, personnages fictifs (Ethan L., Julien R., Karim B., Sophie M.).
//  o1  Administration : menu « 🏛 Organisation » et « 🔐 Accès par fonction » ; Organisation = une ligne par personne, la chaîne (opérateur → … → gérant), un N+1 par
//      personne (« D'après le métier : … » par défaut)
//  o2  N+1 : Karim → Ethan (barre « 1 changement ») ; Ethan → Sophie puis Sophie → Ethan refusé (boucle) ; un opérateur n'est proposé comme N+1 de personne ;
//      Annuler efface ; enregistrer → réglage gardé, « réglé », « Dernier réglage … par Ethan L. »
//  o3  secteur : Karim → Ouest, enregistré ; filtres (recherche, famille, secteur, « seulement réglés à la main »)
//  o4  téléphone (390 px) : des cartes (pas de tableau), rien ne déborde
//  o5  Accès par fonction : recherche « publier » → « Communication interne : publier » ; soudeur Lit → Publie (réglage du poste, « ≠ SCR »), retour à Lit ;
//      RH (rien / lecture / écriture) ; nouveaux postes (Responsable de secteur, Référent DH national) dans la liste et dans « Créer un accès » ; console propre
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
await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); }); await page.waitForTimeout(500);
// les toasts (texte de chacun)
await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const x = t.textContent; if (x && window.__toasts[window.__toasts.length - 1] !== x) window.__toasts.push(x); }).observe(t, { childList: true, characterData: true, subtree: true }); });
const toasts = () => page.evaluate(() => window.__toasts.slice());
const admin = async v => { await page.evaluate(() => document.getElementById('htAdmin').click()); await page.waitForTimeout(900);
  if (v) { await page.evaluate(v => { const b = [...document.querySelectorAll('#homeBody [data-av]')].find(b => b.dataset.av === v); if (b) b.click(); }, v); await page.waitForTimeout(900); } };
const setSel = (sel, v) => page.evaluate(([sel, v]) => { const s = document.querySelector(sel); if (!s) return false; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, v]);
const orga = () => page.evaluate(() => { const o = document.querySelector('#admOrga .org[data-orga]'); if (!o) return null;
  const rows = [...o.querySelectorAll('[data-orgp]')].map(r => ({ id: r.dataset.orgp, chg: r.classList.contains('chg'), man: !!r.querySelector('.man'), n1: (r.querySelector('select[data-orgn1]') || {}).value, sect: (r.querySelector('select[data-orgsect]') || {}).value, t: r.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) }));
  const s0 = o.querySelector('select[data-orgn1]'); const bar = o.querySelector('.org-bar');
  return { rows, ids: rows.map(r => r.id), pcs: o.querySelectorAll('.org-ch .pc').length, chaine: (o.querySelector('.org-ch') || {}).textContent || '', d0: s0 ? s0.options[0].textContent : '', table: !!o.querySelector('table.org-tab'), cartes: o.querySelectorAll('.org-it').length, bar: bar ? bar.textContent.replace(/\s+/g, ' ').trim() : '', info: ((o.textContent.match(/Dernier réglage des N\+1 : [^.]*\./) || [])[0] || '') }; });

// ── o1 : Administration → Organisation
await admin();
const nav = await page.evaluate(() => [...document.querySelectorAll('#homeBody [data-av]')].map(b => b.dataset.av + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
await admin('orga');
const o1 = await orga();
console.log('o1) Organisation :', J({ nav, o1: o1 && { ids: o1.ids, pcs: o1.pcs, chaine: o1.chaine.replace(/\s+/g, ' '), d0: o1.d0, table: o1.table, bar: o1.bar } }));
C.o1 = nav.some(x => /^orga:🏛\s*Organisation/.test(x)) && nav.some(x => /^who:🔐\s*Accès par fonction/.test(x)) && !!o1 && o1.ids.length === 4 && ['l:ethan', 'l:julien', 'l:karim', 'l:sophie'].every(i => o1.ids.includes(i))
  && o1.pcs === 6 && /Opérateur.*→.*Chef de chantier.*→.*Conducteur.*→.*exploitation.*→.*secteur.*→.*Gérant/i.test(o1.chaine.replace(/\s+/g, ' ')) && /^D'après le métier : /.test(o1.d0) && o1.table && !o1.bar;

// ── o2 : N+1, boucle refusée, annuler, enregistrer
await setSel('#admOrga select[data-orgn1="l:karim"]', 'l:ethan'); await page.waitForTimeout(300);
const a1 = await orga();
const opts = await page.evaluate(() => [...document.querySelectorAll('#admOrga select[data-orgn1="l:ethan"] option')].map(o => o.value));
await setSel('#admOrga select[data-orgn1="l:ethan"]', 'l:sophie'); await page.waitForTimeout(300); const a1b = await orga();
const okBoucle = await setSel('#admOrga select[data-orgn1="l:sophie"]', 'l:ethan'); await page.waitForTimeout(300);
const a2 = await orga(); const t2 = await toasts(); const rs = r => (r && r.rows.find(x => x.id === 'l:sophie')) || {};
await page.evaluate(() => document.getElementById('orgUndo').click()); await page.waitForTimeout(300);
const a3 = await orga();
await setSel('#admOrga select[data-orgn1="l:karim"]', 'l:ethan'); await page.waitForTimeout(300);
await page.evaluate(() => document.getElementById('orgSave').click()); await page.waitForTimeout(800);
const a4 = await orga(); const t4 = await toasts(); const ls = await page.evaluate(() => JSON.parse(localStorage.getItem('trace:hierarchie') || 'null'));
const rk = r => (r && r.rows.find(x => x.id === 'l:karim')) || {}; const re = r => (r && r.rows.find(x => x.id === 'l:ethan')) || {};
console.log('o2) N+1 :', J({ a1: { bar: a1.bar, k: rk(a1) }, opts, a1b: a1b.bar, boucle: { ok: okBoucle, e: re(a2).n1, s: rs(a2).n1, toast: t2.filter(x => /boucle/.test(x)) }, a3: { bar: a3.bar, k: rk(a3).n1 }, a4: { bar: a4.bar, k: rk(a4), info: a4.info }, t4: t4.slice(-1), ls: ls && ls.n1 }));
C.o2 = /^1 changement/.test(a1.bar) && rk(a1).chg && rk(a1).n1 === 'l:ethan' && !opts.includes('l:karim') && !opts.includes('l:julien') && opts.includes('l:sophie') && /^2 changements/.test(a1b.bar)
  && okBoucle && re(a2).n1 === 'l:sophie' && rs(a2).n1 === '' && t2.some(x => /Refusé : ça ferait une boucle \(Ethan L\. → Sophie M\. → Ethan L\.\)/.test(x))
  && !a3.bar && rk(a3).n1 === '' && !a4.bar && rk(a4).man && rk(a4).n1 === 'l:ethan' && /par Ethan L\./.test(a4.info) && t4.some(x => /✓ Organisation enregistrée \(1 N\+1 réglé à la main\)/.test(x)) && !!ls && J(ls.n1) === J({ 'l:karim': 'l:ethan' });

// ── o3 : secteur + filtres
await setSel('#admOrga select[data-orgsect="l:karim"]', 'ouest'); await page.waitForTimeout(300);
const s1 = await orga();
await page.evaluate(() => document.getElementById('orgSave').click()); await page.waitForTimeout(900);
const t5 = await toasts();
await admin('orga'); const s2 = await orga();
await setSel('#orgSect', 'ouest'); await page.waitForTimeout(300); const f1 = (await orga()).ids;
await setSel('#orgSect', '_'); await page.waitForTimeout(300); const f2 = (await orga()).ids;
await setSel('#orgSect', ''); await page.waitForTimeout(200);
await page.evaluate(() => { const q = document.getElementById('orgQ'); q.value = 'soph'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(300); const f3 = (await orga()).ids;
await page.evaluate(() => { const q = document.getElementById('orgQ'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(200);
await page.evaluate(() => { const c = document.getElementById('orgMan'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(300); const f4 = (await orga()).ids;
await page.evaluate(() => { const c = document.getElementById('orgMan'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(200);
console.log('o3) secteur, filtres :', J({ s1: { bar: s1.bar, k: rk(s1).sect }, toast: t5.slice(-1), s2: rk(s2).sect, f1, f2, f3, f4 }));
C.o3 = /^1 changement/.test(s1.bar) && t5.some(x => /1 secteur/.test(x)) && rk(s2).sect === 'ouest' && J(f1) === J(['l:karim']) && !f2.includes('l:karim') && f2.length === 3 && J(f3) === J(['l:sophie']) && J(f4) === J(['l:karim']);

// ── o4 : téléphone
await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400); await admin('orga');
const o4 = await orga(); const deb = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
await page.screenshot({ path: '/tmp/orga_tel.png' });
console.log('o4) téléphone :', J({ table: o4.table, cartes: o4.cartes, deb }));
C.o4 = !o4.table && o4.cartes === 4 && deb <= 1;
await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(300);

// ── o5 : Accès par fonction
await admin('who');
await page.evaluate(() => { const q = document.getElementById('fnQ'); q.value = 'publier'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(300);
const liste = await page.evaluate(() => [...document.querySelectorAll('[data-fn]')].map(b => b.dataset.fn));
await page.evaluate(() => document.querySelector('[data-fn="com"]').click()); await page.waitForTimeout(400);
const seg = () => page.evaluate(() => { const c = document.querySelector('[data-fnone]'); if (!c) return null; const on = [...c.querySelectorAll('[data-fnp][aria-pressed="true"]')].map(b => b.dataset.fnp);
  const pos = [...new Set([...c.querySelectorAll('[data-fnp]')].map(b => b.dataset.fnp.split('|')[0]))]; const lab = [...c.querySelectorAll('[data-fnp^="soudeur|"]')].map(b => b.textContent.trim());
  const sou = [...c.querySelectorAll('.fnP')].find(x => x.querySelector('[data-fnp^="soudeur|"]')); return { fn: c.dataset.fnone, titre: (c.querySelector('h3') || {}).textContent, on, pos, lab, souT: sou ? sou.textContent.replace(/\s+/g, ' ') : '' }; });
const c1 = await seg();
await page.evaluate(() => document.querySelector('[data-fnp="soudeur|ecriture"]').click()); await page.waitForTimeout(600);
const c2 = await seg(); const pr2 = await page.evaluate(() => JSON.parse(localStorage.getItem('trace:posteRights') || 'null'));
await page.evaluate(() => document.querySelector('[data-fnp="soudeur|lecture"]').click()); await page.waitForTimeout(600);
const c3 = await seg(); const pr3 = await page.evaluate(() => JSON.parse(localStorage.getItem('trace:posteRights') || 'null'));
await page.evaluate(() => { const q = document.getElementById('fnQ'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(200);
await page.evaluate(() => document.querySelector('[data-fn="rh"]').click()); await page.waitForTimeout(400);
const r1 = await seg();
await page.evaluate(() => document.querySelector('[data-fnp="soudeur|lecture"]').click()); await page.waitForTimeout(600);
const pr4 = await page.evaluate(() => JSON.parse(localStorage.getItem('trace:posteRights') || 'null'));
await page.evaluate(() => document.querySelector('[data-fnp="soudeur|rien"]').click()); await page.waitForTimeout(600);
const pr5 = await page.evaluate(() => JSON.parse(localStorage.getItem('trace:posteRights') || 'null'));
await admin('people');
const nouv = await page.evaluate(async () => { const b = document.getElementById('admNew'); if (!b) return null; b.click(); await new Promise(r => setTimeout(r, 400)); const s = document.getElementById('an-poste'); const o = s ? [...s.options].map(x => x.value + ':' + x.textContent) : []; const c = document.querySelector('#modal [data-close], #modal .close, #modalClose'); if (c) c.click(); return o.filter(x => /resp_secteur|referent_dh/.test(x)); });
console.log('o5) accès par fonction :', J({ liste, c1: c1 && { titre: c1.titre, on: c1.on.filter(x => /^(soudeur|gerant|resp_secteur|referent_dh)\|/.test(x)), lab: c1.lab, nPos: c1.pos.length }, c2: c2 && { on: c2.on.filter(x => /^soudeur\|/.test(x)), souT: c2.souT.slice(0, 80) }, pr2, c3: c3 && c3.on.filter(x => /^soudeur\|/.test(x)), pr3, r1: r1 && { lab: r1.lab, on: r1.on.filter(x => /^soudeur\|/.test(x)) }, pr4, pr5, nouv, logs }));
C.o5 = J(liste) === J(['com']) && !!c1 && c1.fn === 'com' && /Communication interne : publier/.test(c1.titre) && J(c1.lab) === J(['Lit', 'Publie']) && c1.on.includes('soudeur|lecture') && c1.on.includes('gerant|ecriture') && c1.on.includes('resp_secteur|ecriture') && c1.on.includes('referent_dh|lecture')
  && c1.pos.includes('resp_secteur') && c1.pos.includes('referent_dh') && !!c2 && c2.on.includes('soudeur|ecriture') && /≠ SCR \(Lit\)/.test(c2.souT) && !!pr2 && pr2.soudeur && pr2.soudeur['com.publier'] === true
  && !!c3 && c3.on.includes('soudeur|lecture') && !(pr3 && pr3.soudeur) && !!r1 && J(r1.lab) === J(['Rien', 'Lecture', 'Écriture']) && r1.on.includes('soudeur|rien') && !!pr4 && pr4.soudeur && pr4.soudeur['rh.voir'] === true && !(pr5 && pr5.soudeur)
  && !!nouv && nouv.length === 2 && !logs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(ko.length ? 1 : 0);
