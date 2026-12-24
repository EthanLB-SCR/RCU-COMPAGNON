// e2e_fils_1012.mjs — 10/12/2026 (Ethan, recette L11 : « il y a quand même trop d'infos, quitte à découper en deux étapes pour que ce soit plus clair, et qu'il n'y ait pas
// à scroller : position des fils amont aval, tourner, simple ; puis après comment tu les as reliés […] ; une option cochable par chantier de demande de la position des fils
// et photos d'ensemble des fils ; on peut désactiver ça »). Réseau fictif créé au traceur, téléphone, rien ne part au serveur.
//  f1  téléphone 390 × 844 : étape 2 → ① « Où sont les fils ? » (schéma + tourner, pas de tuiles) puis ② « Comment as-tu relié les fils ? » (schéma + 2 tuiles) — aucun des deux ne défile
//  f0  23/12 (Ethan, Word du 23/12, ligne 3) : l'étape s'ouvre sur « Place-toi face au tube » — dessin tourné (le tube à plat, amont à gauche), repères des deux côtés avec leur distance, « J'y suis »
//  f6  « Ne plus me montrer cet écran » : gardé sur le téléphone, « 🧍 Revoir où me placer » le ramène ; chaque photo a SON exemple (vue d'ensemble = le dessin de la soudure ; testeur = la photo)
//  f2  petit téléphone 375 × 667 : les deux écrans tiennent aussi sans défiler ; les boutons gardent ≥ 52 px (gants)
//  f3  ✎ Fiche du chantier : la case « Étape fils : position des fils + photo d'ensemble » est cochée par défaut ; la décocher → enregistrée (fiche.filsDoc = false)
//  f4  option décochée : l'étape 2 commence par « Comment as-tu relié les fils ? » (sans ①), 1 seule photo (le testeur), récap « Photos 1 / 1 » sans « Rotation » → étape validée avec 1 photo
//  f5  fiche complète : « 1 photo obligatoire » ; option recochée → « 2 photos obligatoires » et l'écran ① revient ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|geo\.api/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await W(800);
await page.evaluate(() => { const S = window.MAQ.state; S.supplier = 'AXIOM'; S.lines = [{ id: 'L1', name: 'Feeder fictif', dn: 100, bar: 12, inv: true, pts: [[10, 50], [250, 50]], specials: [], parent: null }]; S.seq = 2; window.MAQ.setMode('select'); window.MAQ.rebuild(); });
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); });
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Fils terrain fictif'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1500); await page.waitForFunction(() => window.TRACE && /^trc_/.test(String(window.TRACE.state.siteId || '')), null, { timeout: 20000 }).catch(() => { }); await W(300);
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const L = await page.evaluate(() => Object.values(window.TRACE.lines).find(l => !l.parent).id);
const as = async u => { await page.evaluate(u => { const s = document.getElementById('roleSel'); if (s) { s.value = u; s.dispatchEvent(new Event('change', { bubbles: true })); } else window.TRACE.state.userId = u; }, u); await W(300); };
const open = async i => { await page.evaluate(({ L, i }) => window.TRACE.openJoint(L, 'A', i), { L, i }); await W(450); };
const st = () => page.evaluate(() => window.TRACE.saisie.state());
const tap = async sel => { await page.evaluate(sel => { const e = document.querySelector(sel); if (!e) throw new Error('absent : ' + sel); e.click(); }, sel); await W(250); };
const tapA = v => tap(`#stw [data-stwa="${v}"]`);
const jpg = async n => Buffer.from((await page.evaluate(n => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = `hsl(${(n * 67) % 360},70%,50%)`; g.fillRect(0, 0, 64, 48); g.fillStyle = '#fff'; g.fillText('P' + n, 10, 25); return c.toDataURL('image/jpeg', .9).split(',')[1]; }, n)), 'base64');
let nPh = 0; const photo = async () => { const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), tapA('cam')]); await fc.setFiles({ name: 'p' + (++nPh) + '.jpg', mimeType: 'image/jpeg', buffer: await jpg(nPh) }); for (let k = 0; k < 30; k++) { await W(200); if (!/⏳/.test(await page.evaluate(() => (document.getElementById('stw') || {}).textContent || ''))) break; } await W(200); };
const jt = i => page.evaluate(({ L, i }) => { const j = window.TRACE.lines[L].cond.A.joints[i]; return { st: j.status, steps: JSON.parse(JSON.stringify(j.steps || {}, (k, v) => k === 'photos' ? (v || []).length : k === 'ph' ? undefined : v)) }; }, { L, i });
/* l'écran de l'assistant défile-t-il ? (contenu plus haut que la zone visible) + plus petit bouton touchable */
const scr = () => page.evaluate(() => { const e = document.querySelector('#stw .stw-b0'); const bt = [...document.querySelectorAll('#stw .stw-b0 .btn, #stw .stw-b0 .stw-t, #stw .stw-f .btn')].filter(x => x.offsetParent);
  return { s: window.TRACE.saisie.state().screen, q: (document.querySelector('#stw .stw-q') || {}).textContent || '', sh: e ? e.scrollHeight : 0, ch: e ? e.clientHeight : 0, rot: document.querySelectorAll('#stw .stw-rot .btn').length, tiles: document.querySelectorAll('#stw .stw-t').length, svg: !!document.querySelector('#stw .stw-wire svg'), map: !!document.querySelector('#stw details.stw-map'), minH: bt.length ? Math.round(Math.min(...bt.map(x => x.getBoundingClientRect().height))) : 0, dots: document.querySelectorAll('#stw .stw-dots i').length }; });
const noScroll = x => x.sh <= x.ch + 1;
/* étape 1 faite par le soudeur (assistant terrain) */
const step1 = async i => { await as('karim'); await open(i); await tap('#sheet .stT-go'); await tapA('proc|tig'); await tapA('who|'); await tapA('vis|1'); await photo(); await tapA('fwd'); await tapA('ok'); await W(300); await tapA('close'); };

// ── f1 : 390 × 844
await step1(1);
await as('julien'); await open(1); await tap('#sheet .stT-go');
const f0 = Object.assign(await scr(), await page.evaluate(() => { const s = document.querySelector('#stw .ftSvg'); const g = s && s.querySelector('g[transform^="rotate"]'); return { map0: !!s, tr: g ? g.getAttribute('transform').slice(0, 40) : '', am: (document.querySelector('#stw .ftCotes .am') || {}).textContent || '', av: (document.querySelector('#stw .ftCotes .av') || {}).textContent || '', go: (document.querySelector('#stw [data-stwa="fwd"]') || {}).textContent || '', toi: s ? /TOI/.test(s.textContent) && /AMONT/.test(s.textContent) && /AVAL/.test(s.textContent) : false }; }));
console.log('f0) se placer :', J(f0)); C.f0 = f0.s === 'filsPlace' && /Place-toi face au tube/.test(f0.q) && f0.map0 && f0.toi && /^rotate\(-?0(\.00)?\)/.test(f0.tr) && /S-0001/.test(f0.am) && /à 12 m/.test(f0.am) && /soudure S-0003 à 12 m/.test(f0.av) && /J'y suis/.test(f0.go) && noScroll(f0) && f0.dots === 8;
await tapA('fwd'); const p1 = await scr(); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/fils_1_position.png' });
await tapA('fwd'); const r1 = await scr(); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/fils_2_raccord.png' });
console.log('f1) 390 × 844 :', J({ p1, r1 }));
C.f1 = p1.s === 'filsPos' && /① Où sont les fils/.test(p1.q) && p1.svg && p1.rot === 10 && p1.tiles === 0 && p1.map && noScroll(p1)
  && r1.s === 'filsRac' && /② Comment as-tu relié les fils/.test(r1.q) && r1.svg && r1.rot === 0 && r1.tiles === 2 && noScroll(r1) && p1.dots === 8;

// ── f2 : 375 × 667
await page.setViewportSize({ width: 375, height: 667 }); await W(300);
const r2 = await scr(); await tapA('back'); const p2 = await scr(); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/fils_1_position_se.png' });
console.log('f2) 375 × 667 :', J({ p2, r2 }));
await tapA('back'); const o2p = await scr(); await tapA('fwd');
C.f2 = o2p.s === 'filsPlace' && noScroll(o2p) && p2.s === 'filsPos' && noScroll(p2) && p2.minH >= 52 && r2.s === 'filsRac' && noScroll(r2) && r2.minH >= 52;
await tapA('close'); await page.setViewportSize({ width: 390, height: 844 }); await W(300);

// ── f3 : l'option dans la fiche du chantier
await as('sophie'); await page.evaluate(() => { const b = document.querySelector('#planTools [data-nc-fiche]'); if (!b) throw new Error('pas de ✎ Fiche du chantier'); b.click(); }); await W(400);
const o0 = await page.evaluate(() => { const c = document.getElementById('nc-filsdoc'); const l = c && c.closest('label'); return { has: !!c, on: c ? c.checked : null, lab: l ? l.textContent.replace(/\s+/g, ' ').trim() : '' }; });
await page.evaluate(() => { document.getElementById('nc-filsdoc').checked = false; document.getElementById('nc-ok').click(); }); await W(800);
const o1 = await page.evaluate(() => ({ on: window.TRACE.filsDoc(), modal: !!document.getElementById('nc-filsdoc') }));
await page.evaluate(() => { const b = document.querySelector('#planTools [data-nc-fiche]'); b.click(); }); await W(400); const o2 = await page.evaluate(() => document.getElementById('nc-filsdoc').checked); await page.evaluate(() => { const x = document.querySelector('#modal [data-close]'); if (x) x.click(); }); await W(300);
console.log('f3) option :', J({ o0, o1, o2 }));
C.f3 = o0.has && o0.on === true && /position des fils/.test(o0.lab) && /photo d'ensemble des fils/.test(o0.lab) && o1.on === false && !o1.modal && o2 === false;

// ── f4 : option décochée — pas d'écran ①, 1 photo
await step1(2);
await as('julien'); await open(2); await tap('#sheet .stT-go');
const q4 = await scr(); await page.fill('#stw #stw-meas', '12.5'); await page.fill('#stw #stw-iso', '500'); await tapA('fwd'); await tapA('masse|1'); await tapA('cont|1');
const ph4 = await page.evaluate(() => ({ s: window.TRACE.saisie.state().screen, q: (document.querySelector('#stw .stw-q') || {}).textContent || '', labs: [...document.querySelectorAll('#stw .stw-ph li')].map(x => x.textContent.trim()), fwd: (document.querySelector('#stw [data-stwa="fwd"]') || {}).disabled }));
await photo(); const ph4b = await page.evaluate(() => ({ fwd: (document.querySelector('#stw [data-stwa="fwd"]') || {}).disabled }));
await tapA('fwd'); const rec4 = await page.evaluate(() => [...document.querySelectorAll('#stw .stw-rec > div')].map(d => d.textContent.replace(/\s+/g, ' ').trim()));
await tapA('ok'); await W(300); const d4 = await st(); const j4 = await jt(2); await tapA('close');
console.log('f4) sans position ni photo d\'ensemble :', J({ q4, ph4, ph4b, rec4, d4: { done: d4.done, msg: d4.msg }, s2: j4.steps[2] }));
/* 14/12 (Ethan, Word du 10/12 L22 : « décochée : ne demande même pas comment les fils ont été reliés ») : on arrive directement sur les mesures */
C.f4 = q4.s === 'mesure' && q4.tiles === 0 && q4.dots === 5 && ph4.s === 'photo' && /^La photo/.test(ph4.q) && ph4.labs.length === 1 && /testeur/.test(ph4.labs[0]) && ph4.fwd === true && ph4b.fwd === false
  && rec4.some(r => /Photos\s*1 \/ 1/.test(r)) && !rec4.some(r => /^Rotation/.test(r)) && !rec4.some(r => /^Raccordement/.test(r)) && d4.done && j4.steps[2].done && j4.steps[2].photos === 1;

// ── f5 : fiche complète + option recochée
await step1(3);
await as('julien'); await open(3); await tap('#sheet [data-stwfull]'); const h5 = await page.evaluate(() => { const d = [...document.querySelectorAll('#sheet details.dstep')][1]; const h = d && [...d.querySelectorAll('.hint')].find(x => /obligatoire/.test(x.textContent)); return h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; });
await as('sophie'); await page.evaluate(() => { document.querySelector('#planTools [data-nc-fiche]').click(); }); await W(400); await page.evaluate(() => { document.getElementById('nc-filsdoc').checked = true; document.getElementById('nc-ok').click(); }); await W(800);
const on5 = await page.evaluate(() => window.TRACE.filsDoc());
await as('julien'); await open(3); const h5b = await page.evaluate(() => { const d = [...document.querySelectorAll('#sheet details.dstep')][1]; const h = d && [...d.querySelectorAll('.hint')].find(x => /obligatoire/.test(x.textContent)); return h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; });
await tap('#sheet .stT-go'); const s50 = await scr();
/* f6 : l'écran se passe et se retrouve ; un exemple par photo */
await tapA('placeoff'); const o6 = { apres: (await scr()).s, dots: (await scr()).dots, revoir: await page.evaluate(() => !!document.querySelector('#stw [data-stwa="placeon"]')) }; const s5 = await scr(); await tapA('close'); await open(3); await tap('#sheet .stT-go'); o6.garde = (await scr()).s; await tapA('placeon'); o6.retour = (await scr()).s;
await tapA('fwd'); await tapA('fwd'); await tapA('fwd'); await page.fill('#stw #stw-meas', '12.5'); await tapA('fwd'); await tapA('masse|1'); await tapA('cont|1'); o6.photo = (await scr()).s;
const exemple = async k => { await tapA('ex|' + k); await W(500); const r = await page.evaluate(() => { const m = document.getElementById('modal'); return { h: (m.querySelector('h3') || {}).textContent || '', svg: !!m.querySelector('.ftCadre svg'), img: [...m.querySelectorAll('img')].map(i => i.getAttribute('src')), t: m.textContent.replace(/\s+/g, ' ') }; }); await page.evaluate(() => { const x = document.querySelector('#modal [data-close]'); if (x) x.click(); }); await W(200); return r; };
o6.ens = await exemple('filsEns'); o6.test = await exemple('isolement'); await tapA('close');
console.log('f6) passer, revoir, exemples :', J({ s50: s50.s, o6 }));
C.f6 = s50.s === 'filsPlace' && o6.apres === 'filsPos' && o6.dots === 7 && o6.revoir && o6.garde === 'filsPos' && o6.retour === 'filsPlace' && o6.photo === 'photo' && /Vue d'ensemble des fils/.test(o6.ens.h) && o6.ens.svg && !o6.ens.img.length && /deux bouts de mousse/.test(o6.ens.t) && /testeur/i.test(o6.test.h) && o6.test.img.join() === 'exemples/ex_isolement.jpg' && !o6.test.svg;
console.log('f5) fiche complète :', J({ h5, on5, h5b, s5: s5.s, errs }));
C.f5 = /1 photo obligatoire/.test(h5) && /testeur/.test(h5) && /pas demandée sur ce chantier/.test(h5) && on5 === true && /2 photos obligatoires/.test(h5b) && s5.s === 'filsPos' && !errs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await b.close(); process.exit(ko.length ? 1 : 0);
