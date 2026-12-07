// e2e_equipe_0712.mjs — 07/12/2026 (Ethan, retours sur Tracé Équipe). Personnages de démo, comptes fictifs (« …@interim.test »), rien ne part au serveur.
//  q1  Annuaire : les intérimaires à part, sous-section « Intérim », rangés par poste ; les salariés au-dessus, sans intérimaire dans leurs groupes
//  q2  Ancienneté & médailles : les paliers DU MOIS (décembre 2026 : un palier déjà passé le 03/12 est là ; pas celui de janvier) ; › → janvier 2027 (20 ans,
//      médaille d'honneur possible) ; « Ce mois-ci » revient
//  q3  Documents d'entreprise : rien en retard avant l'ouverture à tous (lundi 04/01/2027) → à signer avant le 11/01/2027 ; le 12/01/2027 : en retard de 1 j ;
//      sans date d'ouverture (règle d'avant) : en retard
//  q4  Pack SCR : plus de « le site de l'appli est public » ; « visibles qu'avec un compte »
//  q5  Communication interne : publier = le gérant, les responsables d'exploitation, l'administrateur, et qui a le droit « com.publier » (ajustement personnel) ;
//      RH, conducteur, chef, soudeur : lecture seule (pas de bouton, et le geste est refusé) ; un intérimaire ne l'a jamais d'office
//  q6  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.dismiss().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const wait = ms => page.waitForTimeout(ms);
await page.clock.install({ time: new Date(2026, 11, 7, 9, 0, 0) }); /* lundi 07/12/2026 */
await page.goto(BASE + '/index.html'); await wait(500);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); });
await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await wait(1400); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await wait(600); }
const as = async id => { await page.evaluate(u => { const T = window.TRACE; T.state.userId = u; T.renderHome(); }, id); await wait(400); };
const hubEnt = async () => { await page.evaluate(() => document.getElementById('htEnt').click()); await wait(500); const bk = await page.$('#eq-app .ac-back'); if (bk) { await bk.click(); await wait(200); } };
const ouvrir = async re => { await page.evaluate(src => { const r = new RegExp(src); const b = [...document.querySelectorAll('#eq-app .mc-it, #eq-app .ac-row')].find(x => r.test(x.textContent)); if (b) b.click(); }, re.source); await wait(600); };
const txt = () => page.evaluate(() => (document.getElementById('eq-app') || document.body).textContent.replace(/\s+/g, ' '));
// ── q2 : ancienneté — paliers du mois (dates d'entrée fictives sur les personnages de démo)
await as('ethan');
await page.evaluate(() => { const T = window.TRACE; const P = T.espace.state().people;
  P['l:karim'] = Object.assign({}, P['l:karim'] || {}, { entree: '2016-12-03' });  /* 10 ans le 03/12/2026 : déjà passé ce mois-ci */
  P['l:julien'] = Object.assign({}, P['l:julien'] || {}, { entree: '2007-01-20' }); /* 20 ans le 20/01/2027 : le mois prochain */
  P['l:sophie'] = Object.assign({}, P['l:sophie'] || {}, { entree: '2021-06-10' }); /* 5 ans en juin 2026 : ni décembre ni janvier */
  T.renderHome(); });
await wait(300); await hubEnt(); await ouvrir(/Annuaire/);
const carte = () => page.evaluate(() => { const c = [...document.querySelectorAll('#eq-app .card')].find(x => /Ancienneté & médailles/.test(x.textContent)); if (!c) return null; const m = c.querySelector('.anc-mois'); return { mois: m ? m.textContent.replace(/\s+/g, ' ').trim() : '', rows: [...c.querySelectorAll('.anc-pal .eq-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim()), vide: (c.querySelector(':scope > .eq-s') || {}).textContent || '' }; });
const q2 = { dec: await carte() };
await page.click('#eq-app [data-act="ancmois"][data-v="1"]'); await wait(300); q2.jan = await carte();
await page.click('#eq-app [data-act="ancmois"][data-v="1"]'); await wait(300); q2.fev = await carte();
await page.click('#eq-app [data-act="ancmois"][data-v="0"]'); await wait(300); q2.retour = await carte();
console.log('q2) paliers du mois :', J(q2));
C.q2 = !!q2.dec && /Paliers de décembre 2026/.test(q2.dec.mois) && q2.dec.rows.length === 1 && /^Karim B\. — 10 ans le 03\/12\/2026 ?entré le 03\/12\/2016 · 10 ans aujourd'hui$/.test(q2.dec.rows[0])
  && /Paliers de janvier 2027/.test(q2.jan.mois) && /Ce mois-ci/.test(q2.jan.mois) && q2.jan.rows.length === 1 && /^Julien R\. — 20 ans le 20\/01\/2027 ?entré le 20\/01\/2007 .*médaille d'honneur du travail possible/.test(q2.jan.rows[0])
  && /Paliers de février 2027/.test(q2.fev.mois) && !q2.fev.rows.length && /Aucun palier d'ancienneté en février 2027/.test(q2.fev.vide)
  && /Paliers de décembre 2026/.test(q2.retour.mois) && !/Ce mois-ci/.test(q2.retour.mois) && q2.retour.rows.length === 1;
// ── q3 : documents — échéance pas avant l'ouverture (04/01/2027) + 7 jours
const due = () => page.evaluate(() => { const T = window.TRACE; const acc = T.acces.current(); const d = T.docs.all().find(x => x.id === 'reglement_interieur') || T.docs.all()[0]; const u = d && T.docs.due(d, acc); return { doc: d && d.id, u }; });
await as('karim');
const q3 = { ouv: await page.evaluate(() => window.TRACE.docs.ouverture()), avant: await due() };
await page.evaluate(() => document.getElementById('htEspace').click()); await wait(500);
await page.evaluate(() => { const b = document.querySelector('#eq-app [data-act="sub"][data-v="docs"]') || [...document.querySelectorAll('#eq-app .mc-it')].find(x => /Documents/.test(x.textContent)); if (b) b.click(); }); await wait(500);
q3.ecran = (await txt()).match(/Documents · [^»]{0,60}/)?.[0] || ''; q3.retard = /en retard/.test(await txt()); q3.avant11 = /à signer avant le 11\/01\/2027/.test(await txt());
await page.clock.setFixedTime(new Date(2027, 0, 12, 9, 0, 0)); q3.apres = await due();
await page.clock.setFixedTime(new Date(2026, 11, 7, 9, 0, 0)); await page.evaluate(() => window.TRACE.docs.ouverture(null)); q3.sans = await due(); await page.evaluate(() => window.TRACE.docs.ouverture('2027-01-04'));
console.log('q3) documents :', J(q3));
C.q3 = q3.ouv === '2027-01-04' && !!q3.avant.u && q3.avant.u.due === '2027-01-11' && q3.avant.u.late === false && q3.avant.u.left === 35 && !q3.retard && q3.avant11
  && !!q3.apres.u && q3.apres.u.late === true && q3.apres.u.left === -1 && !!q3.sans.u && q3.sans.u.due < '2026-12-07' && q3.sans.u.late === true;
// ── q4 : Pack SCR (administrateur)
await as('ethan'); await hubEnt(); await ouvrir(/Pack SCR/);
const t4 = await txt(); const q4 = { public: /est public/.test(t4), compte: /ne sont visibles qu'avec un compte/.test(t4), demo: /démonstration aux données fictives/.test(t4), titre: /Pourquoi un pack/.test(t4) };
console.log('q4) Pack SCR :', J(q4)); C.q4 = q4.titre && !q4.public && q4.compte && q4.demo;
// ── q5 : Communication interne — qui publie
const R5 = await page.evaluate(() => { const r = (poste, type, rights) => !!window.TRACE.acces.rights({ poste, type: type || 'salarie', rights: rights || {}, active: true })['com.publier'];
  return { gerant: r('gerant'), rexp: r('resp_exploitation'), rops: r('resp_operations'), diradj: r('dir_adjointe'), rh: r('resp_rh'), arh: r('assist_rh'), cond: r('conducteur'), chef: r('chef'), ca: r('charge_affaires'), soud: r('soudeur'),
    rhPerso: r('resp_rh', 'salarie', { 'com.publier': true }), interim: r('soudeur', 'interim'), interimPerso: r('soudeur', 'interim', { 'com.publier': true }), admin: !!window.TRACE.acces.rights({ poste: 'soudeur', type: 'salarie', admin: true, active: true })['com.publier'] }; });
const btnInfo = async () => { await hubEnt(); await ouvrir(/Communication interne/); return page.evaluate(() => ({ btn: !!document.querySelector('#eq-app [data-act="infonew"]'), lire: /ici, tu les lis/.test(document.getElementById('eq-app').textContent) })); };
const V = {}; await as('ethan'); V.ethan = await btnInfo();
await as('karim'); V.karim = await btnInfo();
await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'infonew'; b.id = 'q5-force'; document.getElementById('eq-app').appendChild(b); }); await page.evaluate(() => document.getElementById('q5-force').click()); await wait(300);
V.forceModal = await page.evaluate(() => document.getElementById('modal').classList.contains('show') && /Publier une info/.test(document.getElementById('modal').textContent));
await page.evaluate(() => window.TRACE.demoPoste('sophie', 'resp_rh')); await as('sophie'); V.rh = await btnInfo();
await page.evaluate(() => window.TRACE.demoPoste('sophie', 'resp_exploitation')); await as('sophie'); V.rexp = await btnInfo();
await page.evaluate(() => window.TRACE.demoPoste('sophie', 'gerant')); await as('sophie'); V.ger = await btnInfo();
await page.evaluate(() => window.TRACE.demoPoste('sophie', null));
console.log('q5) qui publie :', J({ R5, V }));
C.q5 = R5.gerant && R5.rexp && !R5.rops && !R5.diradj && !R5.rh && !R5.arh && !R5.cond && !R5.chef && !R5.ca && !R5.soud && R5.rhPerso && !R5.interim && R5.interimPerso && R5.admin /* un intérimaire : jamais d'office ; un ajustement personnel explicite de l'administrateur l'emporte (règle des droits de l'appli) */
  && V.ethan.btn && !V.ethan.lire && !V.karim.btn && V.karim.lire && V.forceModal === false && !V.rh.btn && V.rexp.btn && V.ger.btn;
// ── q1 (en dernier : la liste des comptes injectée reste en cache pour l'annuaire) : 3 intérimaires (comptes locaux fictifs) + les personnages de démo
await as('ethan');
await page.evaluate(async () => { const T = window.TRACE;
  await T.acces.create({ prenom: 'Paul', nom: 'Exemple', email: 'p.exemple@interim.test', poste: 'soudeur', type: 'interim' });
  await T.acces.create({ prenom: 'Luc', nom: 'Fictif', email: 'l.fictif@interim.test', poste: 'manchonneur', type: 'interim' });
  await T.acces.create({ prenom: 'Anne', nom: 'Essai', email: 'a.essai@interim.test', poste: 'soudeur', type: 'interim' });
  const R = await T.acces.list(); T.state.accounts = (R.rows || []).concat(T.USERS.map(u => T.acces.norm({ id: 'l:' + u.id, name: u.name, poste: u.role === 'bureau' ? 'charge_affaires' : u.role, type: 'salarie', active: true, admin: u.id === 'ethan' })));
  T.renderHome(); });
await wait(400); await hubEnt(); await ouvrir(/Annuaire/);
const q1 = await page.evaluate(() => { const L = document.getElementById('eq-annu-liste'); if (!L) return null; const top = L.querySelector(':scope > .eq-ents'); const sec = L.querySelector('.eq-ent-sec[data-sec="interim"]');
  const grp = el => el ? [...el.querySelectorAll('.eq-ent-g')].map(g => ({ t: g.querySelector('.eq-ent-t').textContent.replace(/\s+/g, ' ').trim(), n: [...g.querySelectorAll('.eq-pers')].map(b => b.textContent.replace(/\s+/g, ' ').trim()) })) : [];
  return { top: grp(top), sec: sec ? { h: sec.querySelector('h3').textContent.replace(/\s+/g, ' ').trim(), g: grp(sec) } : null, ordre: top && sec ? !!(top.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING) : null }; });
console.log('q1) annuaire :', J(q1));
C.q1 = !!q1 && !!q1.sec && /^Intérim · 3 personnes · par poste$/.test(q1.sec.h) && J(q1.sec.g.map(g => g.t)) === J(['Soudeur · 2', 'Manchonneur · 1']) && q1.sec.g.every(g => g.n.every(n => /Intérim/.test(n)))
  && q1.top.length >= 3 && q1.top.every(g => g.n.every(n => !/Intérim/.test(n))) && q1.top.some(g => /^Soudeur · 1$/.test(g.t)) && q1.ordre === true;
console.log('q6) console :', J(logs)); C.q6 = !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
