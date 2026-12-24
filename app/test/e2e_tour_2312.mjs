// e2e_tour_2312.mjs — 23/12/2026 (tour de contrôle de tous les écrans, rôle par rôle, avant la rentrée). Démo hors connexion, personnages FICTIFS.
//  t1  accueil de Pilotage : plus de commentaire du code affiché (« /* 10/12 (Ethan)… */ », visible par tous depuis le 10/12)
//  t2  chef de chantier : Pilotage → « Bons de commande » s'ouvre (avant : le bouton ne faisait rien) ; au-dessus de son plafond → « Demander la validation »
//  t3  une autre personne, conductrice : le bon se valide et s'envoie ; ses bons restent dans Affaire
//  t4  bon imprimé pour le fournisseur : quantité exacte (2,5 — avant « 3 »), adresse de livraison, contact du chantier, n° à rappeler ; plus de mentions internes
//  t5  référent magasin : Magasin → « Bons de commande » (avant : le droit, mais aucun écran) ; ‹ Magasin ramène aux demandes ; « ➕ » crée un bon
//  t6  soudeur : pas de bons de commande ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined }); const page = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept('ok').catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|geo\.api/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort()); const W = ms => page.waitForTimeout(ms); const T = (f, a) => page.evaluate(f, a);
await page.goto(BASE + '/index.html'); await W(500); await T(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); });
await T(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } })); await page.reload(); await W(1500);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await W(600); }
const noTuto = () => T(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const as = async (id, poste) => { await T(([id, p]) => { const Tr = window.TRACE; if (Tr.state.screen === 'site') Tr.showScreen('home'); if (p) Tr.demoPoste(id, p); Tr.state.userId = id; Tr.renderHome(); }, [id, poste]); await W(450); await noTuto(); };
const mod = async id => { await T(id => document.getElementById(id).click(), id); await W(600); await noTuto(); };
const txt = () => T(() => document.getElementById('homeBody').innerText.replace(/\s+/g, ' '));
const ouvre = async () => { const l = page.locator('#homeBody [data-act="xgo"][data-v="cmd"]').first(); await l.click({ timeout: 4000 }); await W(600); await noTuto(); };
const champ = async (sel, v) => { await T(([s, v]) => { const e = document.querySelector(s); if (!e) throw new Error('absent ' + s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]); await W(200); };
const clic = async v => { await T(v => { const x = document.querySelector('#homeBody [data-act="cmd"][data-v="' + v + '"]'); if (!x) throw new Error('absent ' + v); x.click(); }, v); await W(450); };
// t1
const t1 = {}; for (const p of ['chef', 'conducteur', 'resp_exploitation', 'gerant', 'resp_rh']) { await as('karim', p); await mod('htExpl'); const t = await txt(); t1[p] = /\/\*|\*\//.test(t); }
console.log('t1) commentaire affiché :', J(t1)); C.t1 = Object.values(t1).every(x => x === false);
// t2 : le chef fait un bon au-dessus de son plafond (1 500 €)
await T(() => { const n = window.TRACE.sites.bain; if (n) n.fiche = Object.assign({}, n.fiche || {}, { adresse: '1 rue Fictive', ville: 'Villefictive', chef: 'l:karim' }); });
await as('karim', 'chef'); await mod('htExpl'); await ouvre(); const t2a = await txt(); await clic('new|');
const site = await T(() => { const L = [...document.querySelector('[data-cmdf=site]').options].map(o => o.value).filter(Boolean); return L.includes('bain') ? 'bain' : L[0]; });
await champ('[data-cmdf=fournisseur]', 'LOUEUR FICTIF'); await champ('[data-cmdf=objet]', 'Nacelle 12 m'); await champ('[data-cmdf=site]', site); await clic('detail|1'); /* 23/12 : un seul montant d'office, les lignes se demandent */
await champ('[data-cmdl="0|designation"]', 'Nacelle à la journée'); await champ('[data-cmdl="0|qte"]', '2.5'); await champ('[data-cmdl="0|unite"]', 'j'); await champ('[data-cmdl="0|pu"]', '800');
const circ = await T(() => { const c = document.querySelector('.bdc-act .bdc-dit'); const x = document.querySelector('#homeBody [data-v="demander|"]'); return { t: c ? c.innerText.replace(/\s+/g, ' ') : '', btn: x ? x.textContent.trim() : '', off: x ? x.disabled : null }; });
const [num, bid] = await T(() => { const c = window.TRACE.commandes.all()[0]; return [c.num, c.id]; });
console.log('t2) chef :', J({ ouvre: /Ton plafond : 1 500/.test(t2a.replace(/\u202f|\u00a0/g, ' ')), circ, num, bid })); C.t2 = /Ton plafond/.test(t2a) && /^[A-Z]{2,4}\d{6}-01$/.test(num) && /au-dessus de ton plafond/.test(circ.t) && /Demander la validation/.test(circ.btn);
// t3 : le conducteur valide puis envoie (N+1 absent en démo : la demande est posée pour lui)
await T(([n]) => window.TRACE.reg.set('commande', n, { etat: 'a_valider', val: { a: 'l:sophie', aNom: 'Sophie (fictive)', demandeLe: new Date().toISOString(), demandePar: 'Chef fictif', montant: 2000, ok: false } }), [bid]);
await as('sophie', 'conducteur'); await mod('htAff'); await ouvre(); await clic('open|' + bid); const v0 = await T(() => ({ val: !!document.querySelector('#homeBody [data-v="valider|"]'), mod: window.TRACE.state.homeTab }));
await clic('valider|'); await clic('envoyer|'); const e3 = await T(n => window.TRACE.reg.get('commande', n).etat, bid);
console.log('t3) conducteur :', J({ v0, e3 })); C.t3 = v0.val && v0.mod === 'affaire' && e3 === 'envoyee';
// t4 : le bon imprimé
const html = await T(() => { const o = window.open; let h = ''; window.open = () => ({ document: { write: x => { h += x; }, close() { } } }); document.querySelector('#homeBody [data-act="cmd"][data-v="print|"]').click(); window.open = o; window.__bon = h; return h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); });
const t4 = { q: /Nacelle à la journée 2,5 j/.test(html), adr: /Adresse de livraison 1 rue Fictive/.test(html), ct: /Contact sur place/.test(html), rap: html.includes('N° ' + num + ' à rappeler'), interne: /Type de dépense|Stock du chantier/.test(html), tot: /2[\s\u202f\u00a0]?000,00/.test(html) };
console.log('t4) bon imprimé :', J(t4)); C.t4 = t4.q && t4.adr && t4.ct && t4.rap && !t4.interne && t4.tot;
// t5 : le référent magasin
await as('karim', 'referent_magasin'); await mod('htMag'); const m5 = await txt(); await ouvre(); const t5 = await T(() => ({ mod: window.TRACE.state.homeTab, h: (document.querySelector('#homeBody h2.vt') || {}).textContent || '', nouveau: !!document.querySelector('#homeBody [data-act="cmd"][data-v="new|"]'), ret: ((document.querySelector('#homeBody .ac-back') || {}).textContent || '').trim() }));
await clic('new|'); await champ('[data-cmdf=fournisseur]', 'FOURNISSEUR FICTIF'); const n5 = await T(() => window.TRACE.commandes.all().length); await T(() => document.querySelector('#homeBody .ac-back').click()); await W(450); const r5 = await txt();
console.log('t5) magasin :', J({ ligne: /bons de commande/i.test(m5), ...t5, n5, retour: /demandes de matériel/.test(r5) || /Bons de commande/.test(r5) })); C.t5 = /bons de commande/i.test(m5) && t5.mod === 'magasin' && /Bons de commande/.test(t5.h) && t5.nouveau && /Magasin/.test(t5.ret) && n5 === 2;
// t6 : le soudeur
await as('karim', 'soudeur'); const t6 = await T(() => ({ pil: document.getElementById('htExpl').style.display, aff: document.getElementById('htAff').style.display, droit: !!window.TRACE.acces.can('achats.bdc') }));
console.log('t6) soudeur :', J({ t6, errs })); C.t6 = t6.pil === 'none' && t6.aff === 'none' && !t6.droit && errs.length === 0;
console.log(J(C)); await b.close(); const ko = Object.entries(C).filter(([, v]) => !v).map(([k]) => k); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(',') : 'RESULTAT: TOUT VERT'); process.exit(ko.length ? 1 : 0);
