// e2e_menage_0912.mjs — 09/12/2026 soir (fin du Word de recette d'Ethan) — le MÉNAGE et les retouches. Démo hors connexion, personnages fictifs.
//  m1  Flotte masquée (onglets du haut, menu des modules) ; Magasin = les DEMANDES de matériel, pour tous (23/12 : plus dans Compagnon)
//  m2  RH : onglets Tableau de bord, Contrôle, Navettes, Grands déplacements, Compteurs, Absences, Habilitations, Formation — plus de Contraventions, Mutuelle, Accidents
//  m3  Administration → Entreprise : Flotte et Magasin « masqué pour l'instant » (case grisée)
//  m4  Accès par fonction rangé PAR MODULE (Tracé Chantier en premier, sous-thème « Soudures »), plus de section Flotte / Magasin ; « Tronçons » à la place de Phasage
//  m5  (informatif hors connexion) Organisation : un compte pas encore actif (invité) est listé, avec « compte pas encore actif »
//  m6  Conversation privée : recherche, une rubrique par poste avec « Tout cocher / Tout décocher », compteur des personnes choisies
//  m7  Planning de la semaine : « ⛶ Plein écran » → la page en grand, cadrée, encadrants avec leur poste écrit (« Chef de chantier », « Conducteur de travaux »),
//      aucun emoji de poste (🦺 📋 🕗 🚩) ; « 🖨 Imprimer » dans la page ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.dismiss().catch(() => { }));
await page.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.href) && /^https?:/.test(u.href), r => r.fulfill({ status: 204, body: '' }));
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/index.html'); await W(500);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); });
await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await W(1500); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await W(600); }
const asUser = async id => { await page.evaluate(id => { const T = window.TRACE; T.state.userId = id; T.renderHome(); }, id); await W(500); };
await asUser('ethan');
// ── m1 : modules
const m1 = await page.evaluate(() => ({ tabs: [...document.querySelectorAll('#homeTabs button')].filter(b => b.style.display !== 'none').map(b => b.id), mods: window.TRACE.band.modules() }));
await asUser('karim'); await page.evaluate(() => document.getElementById('htEspace').click()); await W(700);
const m1b = await page.evaluate(() => [...document.querySelectorAll('#eq-app .eq-subs .chip')].map(c => c.dataset.v + ':' + c.textContent.trim()));
console.log('m1) modules :', J({ m1, m1b }));
/* 10/12 (Ethan, L12 : « le magasin doit quand même exister pour la réception des commandes, les déclarer prêtes, les reliquats — pas de stock ») : l'onglet Magasin revient SANS stock */
C.m1 = !m1.tabs.includes('htParc') && m1.tabs.includes('htMag') && m1.tabs.includes('htRh') && !m1.mods.includes('flotte') && m1.mods.includes('magasin') && !m1b.some(x => /^dem:/.test(x)) /* 23/12 : les demandes sont sur l'accueil et dans Magasin */ && !m1b.some(x => /^(mag|vlaisse|vx):/.test(x));
// ── m2 : RH
await asUser('ethan'); await page.evaluate(() => document.getElementById('htRh').click()); await W(900);
const m2 = await page.evaluate(() => ({ tabs: [...document.querySelectorAll('.rh-tabs .btn')].map(b => b.textContent.trim()), txt: (document.getElementById('eq-app') || document.body).innerText }));
console.log('m2) RH :', J({ tabs: m2.tabs }));
C.m2 = J(m2.tabs) === J(['🏠 Tableau de bord', '✅ Contrôle', '🧾 Navettes', '🧳 Grands déplacements', '⏱ Compteurs d\'heures', '🏖 Absences · congés', '🎖 Habilitations', '🎓 Formation']) && !/contravention|mutuelle/i.test(m2.txt);
// ── m3, m4, m5 : Administration
const admin = async v => { await page.evaluate(() => document.getElementById('htAdmin').click()); await W(900); if (v) { await page.evaluate(v => { const b = [...document.querySelectorAll('#homeBody [data-av]')].find(b => b.dataset.av === v); if (b) b.click(); }, v); await W(900); } };
await admin();
const avs = await page.evaluate(() => [...document.querySelectorAll('#homeBody [data-av]')].map(b => b.dataset.av));
const entV = avs.find(v => /ent/.test(v)) || 'entreprise'; await admin(entV);
const m3 = await page.evaluate(() => [...document.querySelectorAll('#modEntCard .admModEnt')].map(l => ({ k: (l.querySelector('[data-modent]') || {}).dataset ? l.querySelector('[data-modent]').dataset.modent : '', dis: !!(l.querySelector('[data-modent]') || {}).disabled, t: l.textContent.replace(/\s+/g, ' ').trim().slice(-30) })));
console.log('m3) modules de l\'entreprise :', J({ avs, entV, m3 }));
C.m3 = m3.some(x => x.k === 'flotte' && x.dis && /masqué pour l'instant/.test(x.t)) && m3.some(x => x.k === 'magasin' && !x.dis && /pris/.test(x.t)) /* 23/12 : Magasin (les demandes) se prend ou non */ && m3.some(x => x.k === 'rh' && !x.dis);
await admin('who');
const m4 = await page.evaluate(() => ({ mods: [...document.querySelectorAll('#homeBody details.fnMod > summary')].map(s => s.textContent.replace(/\s+/g, ' ').trim()), subs: [...document.querySelectorAll('#homeBody .fnSub')].map(s => s.textContent.trim()), tr: [...document.querySelectorAll('#homeBody [data-fn]')].map(b => b.textContent.replace(/\s+/g, ' ').trim()).filter(t => /Tronçons|Phasage/.test(t)) }));
console.log('m4) accès par module :', J(m4));
C.m4 = /^Tracé Chantier/.test(m4.mods[0] || '') && m4.mods.some(x => /^Tracé Ressources humaines/.test(x)) && !m4.mods.some(x => /Flotte/.test(x)) && m4.mods.some(x => /^Tracé Magasin · 1$/.test(x)) /* 23/12 : le droit de préparer les demandes */ && m4.subs.includes('Soudures') && m4.tr.some(t => /^Tronçons/.test(t)) && !m4.tr.some(t => /^Phasage/.test(t));
// m5 : un compte invité (jamais connecté)
const inv = await page.evaluate(async () => { const T = window.TRACE; const r = await T.acces.create({ prenom: 'Ivan', nom: 'INVITEFICTIF', poste: 'soudeur', email: 'ivan.invitefictif@exemple.fr' }); const L = await T.acces.list(); const a = (Array.isArray(L) ? L : (L && L.rows) || []).find(x => x.email === 'ivan.invitefictif@exemple.fr'); let u = null; if (a) { try { u = await T.acces.update(a, { invite: true }); } catch (e) { u = String(e); } } try { T.espace.load && await T.espace.load(); } catch (e) { } return { r: r && (r.error || r.ok || 'ok'), a: !!a, u }; });
await page.reload(); await W(1500); { const s0 = await page.$('#loginSkip'); if (s0 && await s0.isVisible()) await s0.click(); await W(600); } await asUser('ethan');
await admin('orga'); const m5 = await page.evaluate(() => { const r = [...document.querySelectorAll('#admOrga [data-orgp]')].find(x => /INVITEFICTIF/i.test(x.textContent)); return r ? r.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : null; });
console.log('m5) organisation :', J({ inv, m5 }));
/* m5 : en démo hors connexion, l'annuaire vient des personnages de démo (pas des comptes créés sur l'appareil) — l'affichage d'un invité se vérifie connecté ; ici, informatif */
// ── m6 : conversation privée
await page.evaluate(async () => { const T = window.TRACE; await T.go(); T.state.tab = 'conv'; T.renderAll(); }); await W(1200);
const okNew = await page.evaluate(() => { const b = document.querySelector('[data-cvchnew]'); if (b) { b.click(); return true; } return false; }); await W(500);
await page.evaluate(() => { const c = document.getElementById('cvchPriv'); if (c) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } }); await W(200);
const m6a = await page.evaluate(() => { const md = document.getElementById('modal'); return { groups: [...md.querySelectorAll('.cvMemG .cvMemGh b')].map(b => b.textContent.trim()), ga: md.querySelectorAll('[data-cvga]').length, n: (md.querySelector('#cvmN') || {}).textContent || '', search: !!md.querySelector('#cvmQ'), mem: md.querySelectorAll('[data-cvm]').length }; });
await page.evaluate(() => { const b = document.querySelector('#modal [data-cvga]'); if (b) b.click(); }); await W(150);
const m6b = await page.evaluate(() => { const md = document.getElementById('modal'); const b = md.querySelector('[data-cvga]'); return { n: (md.querySelector('#cvmN') || {}).textContent || '', lab: b ? b.textContent : '', checked: md.querySelectorAll('[data-cvm]:checked').length }; });
console.log('m6) conversation privée :', J({ okNew, m6a, m6b }));
C.m6 = okNew && m6a.groups.length >= 1 && m6a.ga === m6a.groups.length && m6a.mem >= 1 && /Personne de choisi|choisie/.test(m6a.n) && m6b.checked >= 1 && /choisie/.test(m6b.n) && /Tout décocher/.test(m6b.lab);
await page.evaluate(() => { const b = document.querySelector('#modal [data-close]'); if (b) b.click(); }); await W(200);
// ── m7 : planning plein écran
await page.evaluate(() => { const T = window.TRACE; T.showScreen && T.showScreen('home'); T.renderHome(); }); await W(400);
await page.evaluate(() => document.getElementById('htExpl').click()); await W(900);
await page.evaluate(() => { const b = [...document.querySelectorAll('#eq-app [data-act]')].find(x => /Planning/.test(x.textContent || '') && /plan|sub|xgo/.test(x.dataset.act || '')); if (b) b.click(); }); await W(900);
const hasFull = await page.evaluate(() => !!document.querySelector('#eq-app [data-act="plfull"]'));
let m7 = null; if (hasFull) { const [pop] = await Promise.all([page.waitForEvent('popup', { timeout: 8000 }).catch(() => null), page.evaluate(() => document.querySelector('#eq-app [data-act="plfull"]').click())]);
  if (pop) { await pop.waitForLoadState('domcontentloaded'); await pop.waitForTimeout(300); m7 = await pop.evaluate(() => ({ page: !!document.querySelector('.page'), print: !!document.querySelector('.bar button.pr'), emo: /🦺|📋|🕗|🚩/.test(document.body.innerText), enc: [...document.querySelectorAll('.tags span em')].map(e => e.textContent), cards: document.querySelectorAll('section.ch').length, border: getComputedStyle(document.querySelector('.page') || document.body).borderTopWidth })); await pop.close(); } }
console.log('m7) planning plein écran :', J({ hasFull, m7 }));
C.m7 = hasFull && !!m7 && m7.page && m7.print && !m7.emo && m7.border === '2px' && (m7.cards === 0 || !m7.enc.length || m7.enc.every(t => !/[🦺📋]/u.test(t)));
console.log('console :', J(logs)); C.m8 = !logs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(',') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(ko.length ? 1 : 0);
