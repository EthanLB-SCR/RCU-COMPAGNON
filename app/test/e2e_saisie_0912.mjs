// e2e_saisie_0912.mjs — 09/12/2026 (lot D, Ethan : « améliorer le menu de saisie de soudure et manchons pour les gars […] le principal bouton c'est démarrer l'étape ;
// quand il démarre l'étape c'est sous forme de questions : quel procédé, qui a soudé, as-tu autocontrôlé oui / non, la photo, une validation générale ; même principe pour
// les autres étapes ; plein écran, bien visible »). Réseau fictif créé au traceur, téléphone 390 px, rien ne part au serveur.
//  s1  Karim (soudeur) touche une soudure : avancement des 4 étapes, gros « ▶ Démarrer l'étape 1 · Soudure », en petit : Test DH, Problème, Fiche complète ;
//      la fiche complète est repliée (et se déplie au toucher)
//  s2  étape 1 en plein écran : procédé (TIG) → qui a soudé (Moi) → autocontrôle (Oui) → photo (l'appareil s'ouvre, « 1/1 ») → récap → Valider : étape 1 faite, procédé, contrôle visuel,
//      photo, statut « soudée », historique (même enregistrement que la fiche complète) ; écran « ✓ Étape 1 validée »
//  s3  Julien (manchonneur) : étape 2 (mesure + attendu, masse, continuité, 2 photos), « Enchaîner l'étape 3 » (rétracté, pression OK, photo), étape 4 (2 photos)
//      → manchonnée ; « Non » au test de pression : bloqué, message
//  s4  pour le compte du soudeur : Julien sur une autre soudure → « Qui a soudé ? » sans « Moi » → Karim → signée Karim, déclarée par Julien
//  s5  PC (affichage large) : la fiche complète comme avant, pas de bloc terrain ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|geo\.api/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await W(800);
await page.evaluate(() => { const S = window.MAQ.state; S.supplier = 'AXIOM'; S.lines = [{ id: 'L1', name: 'Feeder fictif', dn: 100, bar: 12, inv: true, pts: [[10, 50], [210, 50]], specials: [], parent: null }]; S.seq = 2; window.MAQ.setMode('select'); window.MAQ.rebuild(); });
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); });
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Saisie terrain fictive'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1500); await page.waitForFunction(() => window.TRACE && /^trc_/.test(String(window.TRACE.state.siteId || '')), null, { timeout: 20000 }).catch(() => { }); await W(300);
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const L = await page.evaluate(() => Object.values(window.TRACE.lines).find(l => !l.parent).id);
const as = async u => { await page.evaluate(u => { const s = document.getElementById('roleSel'); if (s) { s.value = u; s.dispatchEvent(new Event('change', { bubbles: true })); } else window.TRACE.state.userId = u; }, u); await W(300); };
const open = async i => { await page.evaluate(({ L, i }) => window.TRACE.openJoint(L, 'A', i), { L, i }); await W(450); };
const st = () => page.evaluate(() => window.TRACE.saisie.state());
const tap = async sel => { await page.evaluate(sel => { const e = document.querySelector(sel); if (!e) throw new Error('absent : ' + sel); e.click(); }, sel); await W(250); };
const tapA = v => tap(`#stw [data-stwa="${v}"]`);
const jpg = async n => Buffer.from((await page.evaluate(n => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = `hsl(${(n * 67) % 360},70%,50%)`; g.fillRect(0, 0, 64, 48); g.fillStyle = '#fff'; g.fillText('P' + n, 10, 25); return c.toDataURL('image/jpeg', .9).split(',')[1]; }, n)), 'base64');
let nPh = 0; const photo = async () => { const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), tapA('cam')]); await fc.setFiles({ name: 'p' + (++nPh) + '.jpg', mimeType: 'image/jpeg', buffer: await jpg(nPh) }); for (let k = 0; k < 30; k++) { await W(200); const s = await st(); if (!/⏳/.test(await page.evaluate(() => (document.getElementById('stw') || {}).textContent || ''))) break; } await W(200); };
const jt = i => page.evaluate(({ L, i }) => { const j = window.TRACE.lines[L].cond.A.joints[i]; return { st: j.status, steps: JSON.parse(JSON.stringify(j.steps || {}, (k, v) => k === 'photos' ? (v || []).length : k === 'ph' ? undefined : v)), ev: (j.events || []).map(e => e.type + ':' + JSON.stringify(e.data || {})) }; }, { L, i });

// ── s1 : la fiche terrain
await as('karim'); await open(1);
const s1 = await page.evaluate(() => { const sh = document.getElementById('sheet'); const t = sh.querySelector('.stT'); const go = sh.querySelector('.stT-go'); const d = sh.querySelector('details.stFull');
  return { t: !!t, go: go ? go.textContent.trim() : '', goH: go ? Math.round(go.getBoundingClientRect().height) : 0, mini: [...sh.querySelectorAll('.stT-mini .btn')].map(x => x.textContent.trim()), steps: [...sh.querySelectorAll('.stT-st')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), full: d ? d.open : null, stepok: !!sh.querySelector('[data-stepok="1"]') }; });
await tap('#sheet [data-stwfull]'); const s1b = await page.evaluate(() => document.querySelector('#sheet details.stFull').open); await tap('#sheet [data-stwfull]');
console.log('s1) fiche terrain :', J({ s1, ouvre: s1b }));
C.s1 = s1.t && /▶ Démarrer l'étape 1 · Soudure/.test(s1.go) && s1.goH >= 60 && s1.mini.some(x => /Test DH/.test(x)) && s1.mini.some(x => /Problème/.test(x)) && s1.mini.some(x => /Fiche complète/.test(x)) && s1.steps.length === 4 && s1.full === false && s1.stepok && s1b === true;

// ── s2 : étape 1 en plein écran
await tap('#sheet .stT-go'); const a0 = await st(); const ov = await page.evaluate(() => { const e = document.getElementById('stw'); const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), q: (e.querySelector('.stw-q') || {}).textContent, tiles: [...e.querySelectorAll('.stw-t')].map(t => ({ t: t.textContent.trim(), h: Math.round(t.getBoundingClientRect().height) })) }; });
await tapA('proc|tig'); const aw = await st(); const qw = await page.evaluate(() => ({ q: document.querySelector('#stw .stw-q').textContent, t: [...document.querySelectorAll('#stw .stw-t')].map(t => t.textContent.replace(/\s+/g, ' ').trim()) })); await tapA('who|'); const a1 = await st(); const q1 = await page.evaluate(() => document.querySelector('#stw .stw-q').textContent);
await tapA('vis|1'); const a2 = await st();
const fwd0 = await page.evaluate(() => { const b = document.querySelector('#stw [data-stwa="fwd"]'); return b ? b.disabled : null; });
await photo(); const a3 = await st(); const cnt = await page.evaluate(() => document.querySelector('#stw .stw-q').textContent);
await tapA('fwd'); const a4 = await st(); const rec = await page.evaluate(() => [...document.querySelectorAll('#stw .stw-rec > div')].map(d => d.textContent.replace(/\s+/g, ' ').trim()));
await tapA('ok'); await W(300); const a5 = await st(); const done1 = await page.evaluate(() => (document.querySelector('#stw .stw-done') || {}).textContent || '');
const j1 = await jt(1);
console.log('s2) étape 1 :', J({ ov, a0: a0.screen, aw: aw.screen, qw, q1, a1: a1.screen, a2: a2.screen, fwd0, a3: a3.screen, cnt, rec, a5: { done: a5.done, msg: a5.msg }, done1: done1.replace(/\s+/g, ' ').trim(), j1 }));
C.s2 = ov.w === 390 && ov.h >= 800 && a0.screen === 'proc' && ov.tiles.length === 2 && ov.tiles.every(t => t.h >= 64) && aw.screen === 'who' && /Qui a soudé/.test(qw.q) && qw.t.some(t => /^Moi/.test(t)) && a1.screen === 'vis' && /autocontrôlé/.test(q1) && a2.screen === 'photo' && fwd0 === true && /La photo/.test(cnt) && a4.screen === 'recap'
  && rec.some(r => /Procédé\s*TIG/.test(r)) && rec.some(r => /Autocontrôle\s*Oui/.test(r)) && rec.some(r => /Photos\s*1 \/ 1/.test(r)) && a5.done && /Étape 1 validée/.test(done1)
  && j1.st === 'soudee' && j1.steps[1].done && j1.steps[1].proc === 'tig' && j1.steps[1].visuel === true && j1.steps[1].photos === 1 && /^Karim/.test(j1.steps[1].by) && !j1.steps[1].decl && j1.ev.some(e => /^soudee:.*"procede":"tig".*"visuel":true/.test(e));
await tapA('close');

// ── s3 : Julien, étapes 2 → 4
await as('julien'); await open(1);
const g2 = await page.evaluate(() => (document.querySelector('#sheet .stT-go') || {}).textContent || '');
await tap('#sheet .stT-go'); const b00 = await st(); await tapA('fwd'); const b0 = await st(); /* 23/12 : « Place-toi face au tube » d'abord */
/* 09/12 soir : l'étape 2 commence par « Les fils » — schéma amont / aval en grand, rotation des bouts, raccordement */
const fv = await page.evaluate(({ L }) => { const T = window.TRACE; const j = T.lines[L].cond.A.joints[1]; const e = T.lines[L].cond.A.els[j.idx]; return { svg: !!document.querySelector('#stw .stw-wire svg'), aa: (document.querySelector('#stw .stw-aa') || {}).textContent || '', rot: document.querySelectorAll('#stw .stw-rot .btn').length, h: Math.min(...[...document.querySelectorAll('#stw .stw-rot .btn,#stw .stw-t')].map(b => b.getBoundingClientRect().height)), tiles: [...document.querySelectorAll('#stw .stw-t')].map(t => t.textContent.replace(/\s+/g, ' ').trim()), r0: e.rot || 0 }; }, { L });
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/saisie_fils.png' });
await tapA('rot|a|90'); await W(250); const fr = await page.evaluate(({ L }) => { const T = window.TRACE; const j = T.lines[L].cond.A.joints[1]; return { rot: T.lines[L].cond.A.els[j.idx].rot || 0, scr: T.saisie.state().screen, sh: (document.querySelector('#stw .stw-sh') || {}).textContent || '' }; }, { L });
await tapA('rot|a|-90'); await W(200); await tapA('fwd'); const fr2 = await page.evaluate(() => ({ scr: window.TRACE.saisie.state().screen, q: (document.querySelector('#stw .stw-q') || {}).textContent || '', rot: document.querySelectorAll('#stw .stw-rot .btn').length, tiles: document.querySelectorAll('#stw .stw-t').length, svg: !!document.querySelector('#stw .stw-wire svg') }));
await tapA('conn|inv'); await W(250); const fc = await page.evaluate(() => ({ E: (document.querySelector('#sheet select[data-conn="E"]') || {}).value, N: (document.querySelector('#sheet select[data-conn="N"]') || {}).value, on: (document.querySelector('#stw .stw-t.on') || {}).textContent || '', desc: (document.querySelector('#stw .stw-desc') || {}).textContent || '' }));
await tapA('conn|droit'); await W(250); const fd = await page.evaluate(() => ({ E: (document.querySelector('#sheet select[data-conn="E"]') || {}).value, N: (document.querySelector('#sheet select[data-conn="N"]') || {}).value }));
await tapA('fwd'); const bm = await st();
console.log('s3a) les fils :', J({ b0: b0.screen, fv, fr, fr2, fc, fd, bm: bm.screen }));
/* 10/12 : deux écrans — ① position (schéma + rotation, pas de tuiles), ② raccordement (schéma + 2 tuiles, pas de rotation) */
C.s3a = b00.screen === 'filsPlace' && b0.screen === 'filsPos' && fv.svg && /AMONT/.test(fv.aa) && /AVAL/.test(fv.aa) && fv.rot === 10 && fv.h >= 55 && fv.tiles.length === 0 && fr.rot === (fv.r0 + 90) % 360 && fr.scr === 'filsPos' && /tourné de 90°/.test(fr.sh)
  && fr2.scr === 'filsRac' && /② Comment as-tu relié les fils/.test(fr2.q) && fr2.rot === 0 && fr2.tiles === 2 && fr2.svg && fc.E === 'N' && fc.N === 'E' && /Inversés/.test(fc.on) && fd.E === 'E' && fd.N === 'N' && bm.screen === 'mesure';
await page.fill('#stw #stw-meas', '12.5'); await page.fill('#stw #stw-iso', '500'); await W(150); const chk = await page.evaluate(() => ({ att: (document.querySelector('#stw .stw-att') || {}).textContent || '', chk: (document.querySelector('#stw #stw-chk') || {}).textContent || '' }));
await tapA('fwd'); await tapA('masse|1'); await tapA('cont|1'); const b1 = await st(); await photo(); const c1 = await page.evaluate(() => document.querySelector('#stw .stw-q').textContent); await photo(); const c2 = await page.evaluate(() => document.querySelector('#stw .stw-q').textContent);
await tapA('fwd'); await tapA('ok'); await W(300); const b2 = await st(); const nxt = await page.evaluate(() => (document.querySelector('#stw [data-stwa="next"]') || {}).textContent || '');
const j2 = await jt(1);
await tapA('next'); const b3 = await st(); await tapA('type|retracte'); await tapA('press|0'); const blk = await page.evaluate(() => ({ s: window.TRACE.saisie.state().screen, ko: (document.querySelector('#stw .stw-ko') || {}).textContent || '', fwd: (document.querySelector('#stw [data-stwa="fwd"]') || {}).disabled }));
await tapA('press|1'); await photo(); await tapA('fwd'); await tapA('ok'); await W(300); const b4 = await st();
await tapA('next'); await photo(); await photo(); await tapA('fwd'); await tapA('ok'); await W(300); const b5 = await st(); const j4 = await jt(1);
console.log('s3) étapes 2 à 4 :', J({ g2: g2.trim(), b0: b0.screen, chk, b1: b1.screen, c1, c2, b2: b2.done, nxt: nxt.trim(), s2: j2.steps[2], b3: b3.screen, blk, b4: b4.done, b5: b5.done, j4: { st: j4.st, s3: j4.steps[3], s4: j4.steps[4] } }));
C.s3 = /Démarrer l'étape 2 · Fils raccordés/.test(g2) && b0.screen === 'filsPos' && b1.screen === 'photo' && /\(1\/2\)/.test(c1) && /\(2\/2\)/.test(c2) && b2.done && /Enchaîner l'étape 3 · Manchon/.test(nxt)
  && j2.steps[2].done && j2.steps[2].meas === 12.5 && j2.steps[2].iso === 500 && j2.steps[2].masse === true && j2.steps[2].cont === true && j2.steps[2].photos === 2
  && b3.screen === 'type' && blk.s === 'press' && /ne se valide pas/.test(blk.ko) && blk.fwd === true && b4.done && b5.done && j4.st === 'manchonnee' && j4.steps[3].type === 'retracte' && j4.steps[3].press === true && j4.steps[3].photos === 1 && j4.steps[4].done && j4.steps[4].photos === 2;
await tapA('close');

// ── s4 : pour le compte du soudeur
await open(2); const g4 = await page.evaluate(() => (document.querySelector('#sheet .stT-go') || {}).textContent || '');
await tap('#sheet .stT-go'); await tapA('proc|cellu'); const w0 = await page.evaluate(() => ({ s: window.TRACE.saisie.state().screen, tiles: [...document.querySelectorAll('#stw .stw-t')].map(t => t.textContent.replace(/\s+/g, ' ').trim()) }));
const kar = w0.tiles.find(t => /^Karim/.test(t)); if (kar) await page.evaluate(() => { const b = [...document.querySelectorAll('#stw .stw-t')].find(t => /^Karim/.test(t.textContent.trim())); b.click(); }); await W(250);
await tapA('vis|0'); await photo(); await tapA('fwd'); const rec4 = await page.evaluate(() => ({ rec: [...document.querySelectorAll('#stw .stw-rec > div')].map(d => d.textContent.replace(/\s+/g, ' ').trim()), btn: (document.querySelector('#stw [data-stwa="ok"]') || {}).textContent || '' }));
await tapA('ok'); await W(300); const d4 = await st(); const jx = await jt(2);
console.log('s4) pour le compte :', J({ g4: g4.trim(), w0, rec4, d4: d4.done, jx: jx.steps[1] }));
C.s4 = /Déclarer sa soudure/.test(g4) && w0.s === 'who' && !w0.tiles.some(t => /^Moi/.test(t)) && !!kar && rec4.rec.some(r => /Soudé par\s*Karim/.test(r)) && /soudée par Karim/.test(rec4.btn) && d4.done
  && /^Karim/.test(jx.steps[1].by) && jx.steps[1].decl && /^Julien/.test(jx.steps[1].decl.by) && jx.steps[1].proc === 'cellu' && jx.steps[1].visuel === false;
await tapA('close');

// ── s5 : PC large → fiche complète comme avant
await page.setViewportSize({ width: 1280, height: 900 }); await page.evaluate(() => { localStorage.setItem('trace:wide', '1'); document.getElementById('app').classList.add('wide'); }); await as('karim'); await open(3);
const s5 = await page.evaluate(() => { const sh = document.getElementById('sheet'); return { t: !!sh.querySelector('.stT'), full: !!sh.querySelector('details.stFull'), go: !!sh.querySelector('[data-gostep="1"]'), step: !!sh.querySelector('[data-stepok="1"]') }; });
console.log('s5) PC :', J({ s5, errs }));
C.s5 = !s5.t && !s5.full && s5.go && s5.step && !errs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await b.close(); process.exit(ko.length ? 1 : 0);
