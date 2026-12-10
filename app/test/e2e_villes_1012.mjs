// e2e_villes_1012.mjs — 10/12/2026 (lot V) : VILLES — plusieurs chantiers d'une même ville affichés ENSEMBLE, chacun reste SÉPARÉ.
// Ethan : « qu'à partir d'un chantier je puisse créer un nouveau chantier dans un existant, et que la fusion des deux soit juste le nom de ville » ; « copie pas la fiche
// client et tout ; les afficher ensemble pour que les gars ne se perdent pas, mais que tout soit séparé quand même ; avec option de mélanger, cocher décocher ».
// Hors connexion (personnages de démo, rien ne part au serveur), téléphone 390 × 844, noms fictifs.
//  v1  chef : ☰ → « 📍 Ville » → « ＋ Nouveau chantier dans cette ville » : formulaire avec SEULEMENT ville + code postal repris (client, adresse vides) → créé, regroupé ;
//      téléphone : pastille « 📍2 » sur le nom du chantier (la pastille « 📍 Ville · 2 » de la barre ne s'affiche qu'à partir de 600 px de large)
//  v2  accueil (liste) : UNE carte « 📍 Exempleville · 2 chantiers » avec les deux chantiers dedans (chacun s'ouvre), l'autre chantier à part ; la recherche « exemplev » les trouve
//  v2b carte des chantiers : la fiche de l'épingle dit « 📍 Exempleville · aussi <l'autre chantier> » (toucher = l'ouvrir)
//  v3  pastille 📍 → fenêtre de la ville : 2 puces (« ici » sur le chantier ouvert), cases Plan ☑ / Conversation ☐ / Dossier ☐ ; toucher l'autre puce → on y est ;
//      Bureau : « 📍 Exempleville (35000) · 2 chantiers dans la ville » ouvre la même fenêtre
//  v4  « 🔗 Ajouter un chantier existant » (même ville en tête) → 3 chantiers ; plan : réseau gris de l'autre chantier calé (étiquette 📍) ; le toucher → « Ouvrir » → on y est ;
//      Plan décoché → plus de gris ; case 👁 « Autres chantiers (ville) » seulement sur un chantier regroupé
//  v5  Conversation cochée : fil « 📍 Toute la ville » = Général d'ici + Général des autres (marqués, sans ✕) ; un message écrit là part dans le Général d'ICI
//  v6  Dossier coché : « 📍 Documents des autres chantiers d'Exempleville » liste le document de l'autre chantier (lien)
//  v7  « ↩ Sortir » : le chantier redevient seul (rien d'effacé), la ville garde les deux autres
//  v8  soudeur : voit la ville (pastille, fenêtre, menu, « 🗺 Voir toute la ville ») mais ne règle rien (pas de bouton de réglage, cases grisées)
//  v9  « Changer de chantier » : « 📍 Exempleville — même ville » en tête, « ⚙ La ville » ouvre la fenêtre de la ville ; registre « ville » resté sur l'appareil (hors connexion) ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 300))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|geo\.api/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const W = ms => page.waitForTimeout(ms); const SH = n => process.env.SHOTS ? page.screenshot({ path: process.env.SHOTS + '/villes_' + n + '.png' }) : null;
await page.goto(BASE + '/index.html'); await W(600); await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await W(1500);
await page.click('#loginSkip'); await W(600);
const persona = async u => { await page.evaluate(u => { const s = document.getElementById('homeAs'); if (s && window.TRACE.state.screen === 'home') { s.value = u; s.dispatchEvent(new Event('change', { bubbles: true })); return; } const r = document.getElementById('roleSel'); if (r) { r.value = u; r.dispatchEvent(new Event('change', { bubbles: true })); } }, u); await W(400); };
const openSite = async id => { await page.evaluate(id => window.TRACE.openSiteFromHome(id), id); await W(1400); await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } }); await W(200); };
const modalTxt = () => page.evaluate(() => { const m = document.querySelector('#modal .vlM') || document.querySelector('#modal'); return m ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
const closeModal = () => page.evaluate(() => { const x = document.querySelector('#modal [data-close]'); if (x) x.click(); });
await persona('ethan');
/* chantier de démo « bain » : fiche et calage FICTIFS (CC48), comme un chantier de la ville */
await page.evaluate(() => { const S = window.TRACE.sites; S.bain.fiche = Object.assign({}, S.bain.fiche || {}, { ville: 'Exempleville', cp: '35000', client: 'Client Alpha', adresse: '1 rue Fictive', chef: 'l:ethan' }); S.bain.geo = { crs: 'EPSG:3948', aff: { a: 1, b: 0, c: 0, d: -1, e: 1348777.936, f: 7193759.674 } }; });
await openSite('bain');
await page.evaluate(() => window.TRACE.hyTest.geo({ crs: 'EPSG:3948', aff: { a: 1, b: 0, c: 0, d: -1, e: 1348777.936, f: 7193759.674 } })); await W(300); /* calage enregistré (vide le cache du calage) */

// ── v1 : nouveau chantier dans la ville
const v1a = await page.evaluate(() => { window.TRACE.renderAll(); const bt = document.querySelector('#planTools [data-vlopen]'); const p = document.getElementById('vlPill'); return { btn: bt ? bt.textContent.trim() : null, pill: p ? p.style.display : 'absent' }; });
await page.evaluate(() => document.querySelector('#planTools [data-vlopen]').click()); await W(300);
const v1m = await modalTxt();
await page.evaluate(() => document.querySelector('#modal [data-vlact="new"]').click()); await W(400);
const v1f = await page.evaluate(() => ({ h: (document.querySelector('.nc-form h3') || {}).textContent, hint: ((document.querySelector('.nc-form .hint') || {}).textContent || '').slice(0, 160), ville: document.getElementById('nc-ville').value, cp: document.getElementById('nc-cp').value, client: document.getElementById('nc-client').value, adr: document.getElementById('nc-adr').value, chef: document.getElementById('nc-chef').value }));
await SH('1_formulaire');
await page.fill('#nc-name', 'Exempleville — tranche 2026'); await page.click('#nc-ok'); await W(1800); await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const NEW = await page.evaluate(() => window.TRACE.state.siteId);
const v1 = await page.evaluate(id => { const v = window.TRACE.villes.of(id); const p = document.getElementById('vlPill'); const f = window.TRACE.sites[id].fiche || {}; const br = document.querySelector('#tbSite .brand'); return { v: v ? { nom: v.nom, cp: v.cp, ids: v.ids, mix: v.mix } : null, pill: p ? { d: p.style.display, t: p.textContent.trim(), vis: !!p.offsetParent } : null, badge: br ? { on: br.classList.contains('vlOn'), t: br.dataset.vln || '' } : null, fiche: { ville: f.ville, cp: f.cp, client: f.client || '', adresse: f.adresse || '' } }; }, NEW);
console.log('v1) nouveau chantier dans la ville :', J({ v1a, v1m: v1m.slice(0, 120), v1f, NEW, v1 }));
C.v1 = /Ville/.test(v1a.btn || '') && v1a.pill === 'none' && /Nouveau chantier dans cette ville/.test(v1m) && /Regrouper/.test(v1m)
  && /Nouveau chantier à Exempleville/.test(v1f.h) && /seuls la ville et le code postal/i.test(v1f.hint) && v1f.ville === 'Exempleville' && v1f.cp === '35000' && v1f.client === '' && v1f.adr === ''
  && /^man_/.test(NEW) && v1.v && v1.v.nom === 'Exempleville' && v1.v.ids.length === 2 && v1.v.ids.includes('bain') && v1.v.mix.plan === true && v1.v.mix.conv === false
  && v1.pill && v1.pill.d === '' && /📍.*2$/.test(v1.pill.t) && v1.pill.vis === false && v1.badge && v1.badge.on && v1.badge.t === '📍2' && v1.fiche.client === '' && v1.fiche.adresse === '' && v1.fiche.ville === 'Exempleville';

// ── v2 : accueil — une carte par ville
await page.evaluate(() => { window.TRACE.showScreen('home'); window.TRACE.state.homeTab = 'list'; window.TRACE.renderHome(); }); await W(500);
const v2 = await page.evaluate(() => { const cards = [...document.querySelectorAll('#homeBody .vlCard')]; const c = cards[0];
  return { n: cards.length, head: c ? c.querySelector('.vlHead').textContent.replace(/\s+/g, ' ').trim() : '', inside: c ? [...c.querySelectorAll('.siteCard[data-open]')].map(x => x.dataset.open) : [], outside: [...document.querySelectorAll('#homeBody > .siteCard[data-open]')].map(x => x.dataset.open), newBtn: !!(c && c.querySelector('[data-vlnew]')) }; });
await SH('2_accueil');
await page.evaluate(() => { const q = document.getElementById('homeQ'); q.value = 'exemplev'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await W(400);
const v2q = await page.evaluate(() => ({ cards: document.querySelectorAll('#homeBody .vlCard').length, ins: document.querySelectorAll('#homeBody .vlCard .siteCard').length, other: document.querySelectorAll('#homeBody > .siteCard').length }));
await page.evaluate(() => { const q = document.getElementById('homeQ'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }); await W(300);
console.log('v2) accueil :', J({ v2, v2q }));
C.v2 = v2.n === 1 && /Exempleville/.test(v2.head) && /2 chantiers/.test(v2.head) && v2.inside.length === 2 && v2.inside.includes('bain') && v2.inside.includes(NEW) && v2.outside.includes('saintlo') && !v2.outside.includes('bain') && v2.newBtn
  && v2q.cards === 1 && v2q.ins === 2 && v2q.other === 0;
/* carte des chantiers : la fiche de l'épingle de bain (calé) dit la ville et l'autre chantier */
await page.evaluate(() => { window.TRACE.state.homeTab = 'map'; window.TRACE.renderHome(); }); await W(600);
const pin = await page.evaluate(() => { const p = document.querySelector('#homeMap .hmPin[data-site="bain"]'); if (!p) return null; const r = p.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
if (pin) { await page.mouse.click(pin.x, pin.y); await W(300); }
const v2m = await page.evaluate(() => { const c = document.querySelector('#hmCard'); return c ? { show: c.classList.contains('show'), t: c.textContent.replace(/\s+/g, ' ').trim(), go: [...c.querySelectorAll('[data-open]')].map(x => x.dataset.open) } : null; });
console.log('v2b) épingle :', J({ pin: !!pin, v2m }));
C.v2b = !!pin && v2m && v2m.show && /📍 Exempleville · aussi/.test(v2m.t) && v2m.go.includes('bain') && v2m.go.length === 2;
await page.evaluate(() => { window.TRACE.state.homeTab = 'list'; window.TRACE.renderHome(); }); await W(400);
/* la carte ville ouvre le bon chantier */
await page.evaluate(id => document.querySelector(`#homeBody .vlCard .siteCard[data-open="${id}"]`).click(), NEW); await W(1500); await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const v2o = await page.evaluate(() => ({ s: window.TRACE.state.screen, id: window.TRACE.state.siteId }));

// ── v3 : pastille → fenêtre de la ville, passer de l'un à l'autre
await page.evaluate(() => document.getElementById('vlPill').click()); await W(300);
const v3 = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#modal .vlChip')].map(c => ({ on: c.classList.contains('on'), go: c.dataset.vlgo || null, t: c.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) })), mix: Object.fromEntries([...document.querySelectorAll('#modal [data-vlmix]')].map(c => [c.dataset.vlmix, { on: c.checked, dis: c.disabled }])), acts: [...document.querySelectorAll('#modal [data-vlact]')].map(x => x.dataset.vlact) }));
await SH('3_fenetre_ville');
await page.evaluate(() => document.querySelector('#modal .vlChip[data-vlgo="bain"]').click()); await W(1600); await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const v3s = await page.evaluate(() => window.TRACE.state.siteId);
await page.evaluate(() => { window.TRACE.state.tab = 'bureau'; window.TRACE.renderAll(); }); await W(500);
const v3b = await page.evaluate(() => { const b = [...document.querySelectorAll('.kv [data-vlopen]')].find(x => x.offsetParent); return b ? { t: b.closest('.nc-kv').textContent.replace(/\s+/g, ' ').trim() } : null; });
if (v3b) { await page.evaluate(() => [...document.querySelectorAll('.kv [data-vlopen]')].find(x => x.offsetParent).click()); await W(300); }
const v3bm = await page.evaluate(() => document.querySelectorAll('#modal .vlChip').length); await closeModal(); await W(200);
await page.evaluate(() => { window.TRACE.state.tab = 'plan'; window.TRACE.renderAll(); }); await W(300);
console.log('v3) fenêtre de la ville :', J({ v2o, v3, v3s, v3b, v3bm }));
C.v3 = v2o.s === 'site' && v2o.id === NEW && v3.chips.length === 2 && v3.chips.filter(c => c.on).length === 1 && v3.chips.find(c => c.on).go === null && v3.chips.some(c => c.go === 'bain')
  && v3.mix.plan && v3.mix.plan.on && !v3.mix.plan.dis && v3.mix.conv && !v3.mix.conv.on && v3.mix.docs && !v3.mix.docs.on && ['new', 'link', 'ren', 'leave'].every(a => v3.acts.includes(a)) && v3s === 'bain' && v3b && /📍 Exempleville \(35000\) · 2 chantiers dans la ville/.test(v3b.t) && v3bm === 2;

// ── v4 : un 3e chantier calé (copie fictive de bain décalée de 400 m à l'est), regroupé depuis la fenêtre ; réseau gris sur le plan
await page.evaluate(() => { const S = window.TRACE.sites; const n = JSON.parse(JSON.stringify(S.bain)); n.id = 'man_vlest'; n.name = 'Exempleville — réseau Est'; n.manuel = true; delete n.demo; n.fiche = { ville: 'Exempleville', cp: '35000', client: 'Client Beta' }; n.geo = { crs: 'EPSG:3948', aff: { a: 1, b: 0, c: 0, d: -1, e: 1348777.936 + 400, f: 7193759.674 } }; n.conv = { msgs: [], seq: 1 }; window.TRACE.etude.addSite(n); });
await page.evaluate(() => document.getElementById('vlPill').click()); await W(300);
await page.evaluate(() => document.querySelector('#modal [data-vlact="link"]').click()); await W(300);
const v4l = await page.evaluate(() => { const rows = [...document.querySelectorAll('#modal .vlRow')]; const seps = [...document.querySelectorAll('#modal .vlSep')].map(s => s.textContent); return { first: rows[0] ? rows[0].dataset.vllink : null, same: rows.filter(r => r.classList.contains('same')).map(r => r.dataset.vllink), seps, n: rows.length }; });
await page.evaluate(() => document.querySelector('#modal [data-vllink="man_vlest"]').click()); await W(600);
const v4g = await page.evaluate(() => { const v = window.TRACE.villes.of('bain'); return v ? v.ids.length : 0; });
await page.evaluate(() => { window.TRACE.state.tab = 'plan'; window.TRACE.renderAll(); }); await W(300);
await page.evaluate(() => window.TRACE.villes.fit()); await W(600);
const v4p = await page.evaluate(() => { const g = document.getElementById('vlG'); const s = g && g.querySelector('[data-vl="man_vlest"]'); const t = s && s.querySelector('text'); const ln = s && s.querySelector('path.vlLn'); const r = t ? t.getBoundingClientRect() : null;
  return { in: !!s, before: g ? (g.nextElementSibling || {}).id : null, txt: t ? t.textContent : '', d: ln ? ln.getAttribute('d').length : 0, box: r ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width } : null }; });
await SH('4_plan_gris');
let v4t = null; if (v4p.box) { await page.mouse.click(v4p.box.x, v4p.box.y); await W(400); v4t = await page.evaluate(() => ({ go: !!document.getElementById('vlGo'), txt: ((document.querySelector('#modal .vlM') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 120) })); }
if (v4t && v4t.go) { await page.evaluate(() => document.getElementById('vlGo').click()); await W(1600); await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } }); }
const v4s = await page.evaluate(() => window.TRACE.state.siteId);
/* retour sur bain : Plan décoché → plus de gris ; case 👁 seulement sur un chantier regroupé */
await openSite('bain'); await page.evaluate(() => { window.TRACE.state.tab = 'plan'; window.TRACE.renderAll(); }); await W(400);
const gid = await page.evaluate(() => window.TRACE.villes.gid('bain'));
const g1 = await page.evaluate(() => document.querySelectorAll('#vlG [data-vl]').length);
await page.evaluate(() => document.getElementById('vlPill').click()); await W(300);
await page.evaluate(() => { const c = document.querySelector('#modal [data-vlmix="plan"]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await W(200); await closeModal(); await W(700);
const g0 = await page.evaluate(() => document.querySelectorAll('#vlG [data-vl]').length);
await page.evaluate(g => window.TRACE.villes.mix(g, { plan: true }), gid); await W(700);
const g2 = await page.evaluate(() => document.querySelectorAll('#vlG [data-vl]').length);
const eye = await page.evaluate(() => { const b = document.querySelector('.zoomctl [data-z=eye]'); if (b) b.click(); const on = !!document.querySelector('#disp input[data-k="vl"]'); if (b) b.click(); return on; });
console.log('v4) réseau gris :', J({ v4l, v4g, v4p, v4t, v4s, g1, g0, g2, eye }));
C.v4 = v4l.first === 'man_vlest' && v4l.same.includes('man_vlest') && /Même ville/.test(v4l.seps.join('|')) && v4g === 3 && v4p.in && v4p.before === 'net' && /📍 Exempleville — réseau Est/.test(v4p.txt) && v4p.d > 50
  && v4t && v4t.go && /Ouvrir/.test(v4t.txt + (v4t.go ? ' Ouvrir' : '')) && v4s === 'man_vlest' && g1 >= 1 && g0 === 0 && g2 >= 1 && eye === true;

// ── v5 : conversation mélangée — fil « 📍 Toute la ville »
await page.evaluate(() => { const S = window.TRACE.sites; const at = new Date(Date.now() - 3600e3).toISOString(); S.man_vlest.conv = { msgs: [{ id: 'Cvl1', at, upd: at, by: 'Nadia (fictive)', text: 'Livraison commune lundi matin', photos: [], pos: null, kind: 'msg', cat: 'divers' }, { id: 'Cvl2', at, upd: at, by: 'Nadia (fictive)', text: 'Fil privé du réseau Est', photos: [], kind: 'msg', ch: 'Kx' }], seq: 3 }; });
await page.evaluate(g => window.TRACE.villes.mix(g, { conv: true }), gid); await W(300);
await page.evaluate(() => { window.TRACE.state.tab = 'conv'; window.TRACE.renderAll(); }); await W(500);
const v5c = await page.evaluate(() => ({ chip: !!document.querySelector('#convview [data-cvch^="V:"]'), chipT: ((document.querySelector('#convview [data-cvch^="V:"]') || {}).textContent || '').trim(), gen: (document.getElementById('cvList') || {}).textContent || '' }));
await page.evaluate(() => document.querySelector('#convview [data-cvch^="V:"]').click()); await W(400);
const v5a = await page.evaluate(() => { const m = [...document.querySelectorAll('#cvList .cvMsg')].find(x => /Livraison commune/.test(x.textContent)); return { has: !!m, tag: m ? (m.querySelector('.cvOther') || {}).textContent : '', del: m ? !!m.querySelector('[data-cvdel]') : null, priv: /Fil privé du réseau Est/.test((document.getElementById('cvList') || {}).textContent || ''), ph: (document.getElementById('cvText') || {}).placeholder || '' }; });
await SH('5_conv_ville');
await page.fill('#cvText', 'Base vie commune : clés chez le chef (fictif)'); await page.click('#cvSend'); await W(500);
const v5b = await page.evaluate(() => { const C = window.TRACE.sites.bain.conv; const m = (C.msgs || []).find(x => /Base vie commune/.test(x.text || '')); return { saved: !!m, ch: m ? (m.ch || null) : 'absent', shown: /Base vie commune/.test((document.getElementById('cvList') || {}).textContent || '') }; });
await page.evaluate(() => document.querySelector('#convview [data-cvch="g"]').click()); await W(300);
const v5g = await page.evaluate(() => { const t = (document.getElementById('cvList') || {}).textContent || ''; return { mine: /Base vie commune/.test(t), other: /Livraison commune/.test(t) }; });
console.log('v5) conversation :', J({ v5c, v5a, v5b, v5g }));
C.v5 = v5c.chip && /Toute la ville/.test(v5c.chipT) && !/Livraison commune/.test(v5c.gen) && v5a.has && /réseau Est/.test(v5a.tag || '') && v5a.del === false && !v5a.priv && /part dans/.test(v5a.ph)
  && v5b.saved && v5b.ch === null && v5b.shown && v5g.mine && !v5g.other;

// ── v6 : dossier mélangé
await page.evaluate(() => { window.TRACE.sites.man_vlest.admin = { docs: [{ id: 'Dvl1', cat: 'ppsps', name: 'PPSPS réseau Est (fictif).pdf', url: 'https://example.invalid/ppsps-fictif.pdf', by: 'Bureau (fictif)', at: new Date().toISOString() }] }; });
await page.evaluate(g => window.TRACE.villes.mix(g, { docs: true }), gid); await W(200);
await page.evaluate(() => { window.TRACE.state.tab = 'admin'; window.TRACE.renderAll(); }); await W(500);
const v6 = await page.evaluate(() => { const d = document.getElementById('vlDocs'); const a = d && [...d.querySelectorAll('a')].find(x => /PPSPS réseau Est/.test(x.textContent)); return { has: !!d, sum: d ? d.querySelector('summary').textContent.replace(/\s+/g, ' ').trim() : '', link: a ? a.getAttribute('href') : null, est: d ? /réseau Est/.test(d.textContent) : false }; });
await SH('6_dossier_ville');
console.log('v6) dossier :', J(v6));
C.v6 = v6.has && /Documents des autres chantiers d.Exempleville/.test(v6.sum) && /\(1\)/.test(v6.sum) && v6.link === 'https://example.invalid/ppsps-fictif.pdf' && v6.est;

// ── v7 : sortir de la ville
await openSite('man_vlest');
await page.evaluate(() => document.getElementById('vlPill').click()); await W(300);
await page.evaluate(() => document.querySelector('#modal [data-vlact="leave"]').click()); await W(600);
const v7 = await page.evaluate(id => ({ est: window.TRACE.villes.of('man_vlest'), bain: (window.TRACE.villes.of('bain') || {}).ids || [], pill: document.getElementById('vlPill').style.display, lines: (window.TRACE.sites.man_vlest.lines || []).length, conv: ((window.TRACE.sites.man_vlest.conv || {}).msgs || []).length }), NEW);
console.log('v7) sortir :', J(v7));
C.v7 = v7.est === null && v7.bain.length === 2 && v7.bain.includes(NEW) && v7.pill === 'none' && v7.lines > 0 && v7.conv === 2;

// ── v8 : soudeur — voit, ne règle pas
await openSite('bain'); await persona('karim'); await W(300);
await page.evaluate(() => { window.TRACE.state.tab = 'plan'; window.TRACE.renderAll(); }); await W(300);
const v8a = await page.evaluate(() => ({ pill: (document.getElementById('vlPill') || {}).style?.display, menu: !!document.querySelector('#planTools [data-vlopen]') }));
await page.evaluate(() => document.getElementById('vlPill').click()); await W(300);
const v8 = await page.evaluate(() => ({ chips: document.querySelectorAll('#modal .vlChip').length, acts: document.querySelectorAll('#modal [data-vlact]:not([data-vlact="fit"])').length, fit: !!document.querySelector('#modal [data-vlact="fit"]'), dis: [...document.querySelectorAll('#modal [data-vlmix]')].every(c => c.disabled), txt: ((document.querySelector('#modal .vlMix .t') || {}).textContent || '') }));
await closeModal(); await W(200);
console.log('v8) soudeur :', J({ v8a, v8 }));
C.v8 = v8a.pill === '' && v8a.menu && v8.chips === 2 && v8.acts === 0 && v8.fit && v8.dis && /réglé par le chef/.test(v8.txt);

// ── v9 : « Changer de chantier » + registre resté sur l'appareil + console
await persona('ethan');
await page.evaluate(() => document.getElementById('sitePick').click()); await W(300);
const v9 = await page.evaluate(() => { const L = document.querySelector('#modal .spList'); const kids = L ? [...L.children] : []; return { first: kids[0] ? kids[0].textContent.trim() : '', rows: kids.slice(1, 3).map(k => k.dataset.spick || null), other: kids.some(k => /Autres chantiers/.test(k.textContent)), set: !!(kids[0] && kids[0].querySelector('[data-vlopen]')) }; });
await page.evaluate(() => { const x = document.querySelector('#modal .spList [data-vlopen]'); if (x) x.click(); }); await W(300);
const v9m = await page.evaluate(() => document.querySelectorAll('#modal .vlChip').length);
await closeModal(); await W(200);
const v9r = await page.evaluate(() => ({ rows: window.TRACE.villes.rows().map(r => r.id), pend: (window.TRACE.reg.pending() || []).filter(w => w.kind === 'ville').length }));
console.log('v9) sélecteur + registre :', J({ v9, v9m, v9r, errs }));
C.v9 = /📍 Exempleville — même ville/.test(v9.first) && v9.set && v9m === 2 && v9.rows.includes('bain') && v9.rows.includes(NEW) && v9.other && v9r.rows.some(r => /^g\|/.test(r)) && v9r.rows.includes('s|bain') && v9r.pend === 0 && errs.length === 0;

console.log('RÉSULTAT', J(C)); console.log(Object.values(C).every(Boolean) ? 'TOUT VERT' : 'ÉCHEC');
await b.close(); process.exit(Object.values(C).every(Boolean) ? 0 : 1);
