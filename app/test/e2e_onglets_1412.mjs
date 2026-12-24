// e2e_onglets_1412.mjs — 14/12/2026 (Word du 10/12 d'Ethan, L37 : « les droits onglet par onglet sont faits pour Pilotage ; je peux faire pareil pour d'autres
// modules. Lesquels ? » → « tous »). Démo hors connexion, personnages fictifs (Ethan L. administrateur, Karim B. soudeur, Sophie M. chargée d'affaires).
//  n1  Accès par fonction : chaque module a ses « Onglets du module » ; « Onglet « Compte d'agence » » : chef Non, resp. d'exploitation Oui (défauts = la règle d'avant)
//  n2  sans réglage, rien ne change : les onglets du chantier valent l'ancienne règle (TAB_RIGHT) pour le soudeur, le manchonneur, la chargée d'affaires ;
//      RH du soudeur : tableau de bord, absences, habilitations, formation
//  n3  soudeur → « Conversation » du chantier : Non (réglage du poste enregistré) → l'onglet disparaît chez Karim ; Oui → retour au défaut (réglage effacé)
//  n4  chargé d'affaires → « Compte d'agence » : Oui → l'entrée du menu et la page (plus de « réservé ») ; « Facturation du mois » : Non → disparaît
//  n5  Commerce : « Base de prix SCR » Non pour le chargé d'affaires → la rubrique disparaît, les autres restent
//  n6  RH : « Navettes » Oui pour le soudeur → l'onglet apparaît chez Karim ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.dismiss().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const W = ms => page.waitForTimeout(ms); const T = (f, a) => page.evaluate(f, a);
await page.goto(BASE + '/index.html'); await W(500);
await T(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); localStorage.setItem('trace:rhAll', '1'); });
await T(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await W(1500); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await W(600); }
const asUser = async id => { await T(i => { const Tr = window.TRACE; if (Tr.state.screen === 'site') Tr.showScreen('home'); Tr.state.userId = i; Tr.renderHome(); }, id); await W(600); };
await asUser('ethan');
const admin = async v => { await T(() => document.getElementById('htAdmin').click()); await W(900);
  if (v) { await T(v => { const b = [...document.querySelectorAll('#homeBody [data-av]')].find(b => b.dataset.av === v); if (b) b.click(); }, v); await W(900); } };
const fnCherche = async q => { await T(q => { const i = document.getElementById('fnQ'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); }, q); await W(300); };
const fnOuvre = async id => { await T(id => document.querySelector('[data-fn="' + id + '"]').click(), id); await W(400); };
const fnSeg = () => T(() => { const c = document.querySelector('[data-fnone]'); if (!c) return null; return { fn: c.dataset.fnone, titre: (c.querySelector('h3') || {}).textContent, on: [...c.querySelectorAll('[data-fnp][aria-pressed="true"]')].map(b => b.dataset.fnp), lab: [...c.querySelectorAll('[data-fnp^="chef|"]')].map(b => b.textContent.trim()), hint: (c.querySelector('.hint') || {}).textContent || '' }; });
const fnPose = async (poste, niv) => { await T(k => document.querySelector('[data-fnp="' + k + '"]').click(), poste + '|' + niv); await W(700); };
const PR = () => T(() => JSON.parse(localStorage.getItem('trace:posteRights') || '{}'));
const TAB_RIGHT = { bouclage: ['dh.measure'], hydro: ['hydro'], stock: ['stock.edit'], fourniture: ['stock.edit', 'phasage.edit'], troncons: ['phasage.edit'], ts: ['ts.qualify'], conv: ['conv.post'], qse: ['qse.sign', 'qse.manage'], export: ['export.doe'], admin: ['qse.sign', 'dossier.edit'], bureau: null, points: null, recap: null }; // 23/12 : Catalogue retiré, Liste dans le Récap

// ── n1 : Accès par fonction → les onglets de chaque module
await admin('who');
await fnCherche('');
const groupes = await T(() => [...document.querySelectorAll('.fnSub')].map(x => x.textContent.trim()).filter(t => /Onglets du module/.test(t)).length);
await fnCherche('agence');
const liste1 = await T(() => [...document.querySelectorAll('[data-fn]')].map(b => b.dataset.fn));
await fnOuvre('ong_affaire_agence'); const c1 = await fnSeg();
console.log('n1) accès par fonction :', J({ groupes, liste1, c1 }));
C.n1 = groupes >= 5 && liste1.includes('ong_affaire_agence') && !!c1 && /Compte d'agence/.test(c1.titre) && c1.on.includes('chef|lecture') && c1.on.includes('resp_exploitation|ecriture') && J(c1.lab) === J(['Non', 'Oui']) && /Sans réglage/.test(c1.hint);

// ── n2 : sans réglage, la règle d'avant
const regle = async id => { await asUser(id); return T(TR => { const can = k => !!window.TRACE.acces.can(k); const o = {}; Object.entries(TR).forEach(([t, r]) => { o[t] = [can('ong.chantier.' + t), r ? r.some(can) : true]; }); return o; }, TAB_RIGHT); };
const n2 = { karim: await regle('karim'), julien: await regle('julien'), sophie: await regle('sophie') };
const ecarts = Object.entries(n2).flatMap(([u, o]) => Object.entries(o).filter(([, v]) => v[0] !== v[1]).map(([t]) => u + ':' + t));
await asUser('karim'); await T(() => document.getElementById('htRh').click()); await W(900);
const rhK = await T(() => [...document.querySelectorAll('#eq-app .rh-tabs .btn')].map(b => b.dataset.v.split('|').pop()));
console.log('n2) défauts :', J({ ecarts, rhK, karimConv: n2.karim.conv, karimTroncons: n2.karim.troncons }));
C.n2 = ecarts.length === 0 && J(rhK) === J(['home', 'abs', 'hab', 'form', 'pv', 'mut']);

// ── n3 : soudeur → Conversation du chantier : Non puis Oui
await asUser('ethan'); await admin('who'); await fnCherche('Conversation'); await fnOuvre('ong_chantier_conv');
const c3a = await fnSeg(); await fnPose('soudeur', 'lecture'); const c3b = await fnSeg(); const pr3b = await PR();
await asUser('karim'); const k3 = await T(() => !!window.TRACE.acces.can('ong.chantier.conv'));
await T(async id => { const Tr = window.TRACE; Tr.renderHome(); await Tr.openSiteFromHome(id); }, 'bain'); await W(1800);
const tab3 = await T(() => { const b = document.querySelector('#tabbar [data-tab="conv"]'); const q = document.querySelector('#tabbar [data-tab="qse"]'); return { conv: b ? b.style.display : 'absent', qse: q ? q.style.display : 'absent', site: window.TRACE.state.siteId }; });
await asUser('ethan'); await admin('who'); await fnCherche('Conversation'); await fnOuvre('ong_chantier_conv'); await fnPose('soudeur', 'ecriture');
const c3c = await fnSeg(); const pr3c = await PR(); await asUser('karim'); const k3c = await T(() => !!window.TRACE.acces.can('ong.chantier.conv'));
console.log('n3) conversation du soudeur :', J({ avant: c3a && c3a.on.filter(x => /^soudeur/.test(x)), non: c3b && c3b.on.filter(x => /^soudeur/.test(x)), pr: pr3b.soudeur, k3, tab3, oui: c3c && c3c.on.filter(x => /^soudeur/.test(x)), pr2: pr3c.soudeur || null, k3c }));
C.n3 = !!c3a && c3a.on.includes('soudeur|ecriture') && c3b.on.includes('soudeur|lecture') && !!pr3b.soudeur && pr3b.soudeur['ong.chantier.conv'] === false && k3 === false
  && tab3.site === 'bain' && tab3.conv === 'none' && tab3.qse !== 'none' && c3c.on.includes('soudeur|ecriture') && !(pr3c.soudeur && 'ong.chantier.conv' in pr3c.soudeur) && k3c === true;

// ── n4 : chargé d'affaires → Compte d'agence Oui, Facturation du mois Non
const navAff = async () => { await T(() => { const T0 = window.TRACE; T0.renderHome(); }); await W(300); await T(() => document.getElementById('htAff').click()); await W(1000);
  return T(() => [...document.querySelectorAll('#eq-app .af-nav button')].map(b => b.textContent.trim())); };
await asUser('sophie'); const nav4a = await navAff();
await asUser('ethan'); await admin('who'); await fnCherche('agence'); await fnOuvre('ong_affaire_agence'); await fnPose('charge_affaires', 'ecriture');
await fnCherche('Facturation du mois'); await fnOuvre('ong_affaire_facturation'); await fnPose('charge_affaires', 'lecture');
await asUser('sophie'); const nav4b = await navAff();
await T(() => { const b = [...document.querySelectorAll('#eq-app .af-nav button')].find(x => /Compte d'agence/.test(x.textContent)); if (b) b.click(); }); await W(800);
const page4 = await T(() => (document.querySelector('#eq-app .af-root') || {}).textContent.replace(/\s+/g, ' ').slice(0, 300));
console.log('n4) Tracé Affaire de la chargée d\'affaires :', J({ nav4a, nav4b, page4: page4.slice(0, 160) }));
C.n4 = nav4a.some(t => /Facturation du mois/.test(t)) && !nav4a.some(t => /Compte d'agence/.test(t)) && nav4b.some(t => /Compte d'agence/.test(t)) && !nav4b.some(t => /Facturation du mois/.test(t))
  && nav4b.some(t => /Reporting des chantiers/.test(t)) && !/Réservé au responsable d'agence/.test(page4);

// ── n5 : Commerce → Base de prix SCR : Non pour le chargé d'affaires
const segs = async () => { await T(() => { window.TRACE.renderHome(); }); await W(300); await T(() => document.getElementById('htCom').click()); await W(900);
  return T(() => [...document.querySelectorAll('#eq-app .af-segs .chip')].map(b => b.textContent.trim())); };
await asUser('sophie'); const s5a = await segs();
await asUser('ethan'); await admin('who'); await fnCherche('Base de prix'); await fnOuvre('ong_commerce_prix'); await fnPose('charge_affaires', 'lecture');
await asUser('sophie'); const s5b = await segs();
console.log('n5) Commerce :', J({ s5a, s5b }));
C.n5 = s5a.some(t => /Base de prix/.test(t)) && !s5b.some(t => /Base de prix/.test(t)) && s5b.some(t => /Reporting/.test(t)) && s5b.length === s5a.length - 1;

// ── n6 : RH → Navettes : Oui pour le soudeur
await asUser('ethan'); await admin('who'); await fnCherche('Navettes'); await fnOuvre('ong_rh_nav'); await fnPose('soudeur', 'ecriture');
await asUser('karim'); await T(() => document.getElementById('htRh').click()); await W(900);
const rh6 = await T(() => [...document.querySelectorAll('#eq-app .rh-tabs .btn')].map(b => b.dataset.v.split('|').pop()));
console.log('n6) RH du soudeur :', J({ rh6 }), 'console :', J(logs));
C.n6 = rh6.includes('nav') && rh6.includes('home') && logs.length === 0;

console.log('RÉSULTATS', J(C)); const ko = Object.entries(C).filter(([, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT'); await browser.close(); process.exit(ko.length ? 1 : 0);
