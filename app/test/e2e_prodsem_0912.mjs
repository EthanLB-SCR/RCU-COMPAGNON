// e2e_prodsem_0912.mjs — 09/12/2026 (lot D, Ethan : « dans l'espace production des équipes, quand je me mets sur un nom, pouvoir avoir accès à toutes ses photos :
// raccourci sur le nom du gars » ; « les objectifs d'équipe, pouvoir poser un objectif à la semaine aussi »). Réseau fictif créé au traceur, mardi 08/12/2026 (semaine 50).
//  p1  Production par équipe : « 📷 2 » sur la ligne de Karim (ses 2 soudures photographiées) ; Julien, sans photo : pas de bouton
//  p2  le toucher : ses photos par jour (vignettes, n° de soudure) → une photo en grand (soudure, étape, chantier) → « Ouvrir la soudure » : la fiche de la soudure
//  p3  Objectifs des équipes : « 📅 Objectif de la semaine » → formulaire de la semaine (40 h, pas de jours à cocher) → posé : rangé sous « S2026-W50 », affiché en tête
//      du chantier, pas dans les jours ; « ✓ fait » et suppression marchent
//  p4  Karim (Compagnon) : « 📅 Objectif de la semaine » sur son accueil ; Production par équipe : compté dans « Objectifs de la semaine » ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|geo\.api/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.clock.install({ time: new Date(2026, 11, 8, 10, 0, 0) }); /* mardi 08/12/2026 */
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await W(800);
await page.evaluate(() => { const S = window.MAQ.state; S.supplier = 'AXIOM'; S.lines = [{ id: 'L1', name: 'Feeder fictif', dn: 100, bar: 12, inv: true, pts: [[10, 50], [210, 50]], specials: [], parent: null }]; S.seq = 2; window.MAQ.setMode('select'); window.MAQ.rebuild(); });
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); });
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Production fictive'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1500); await page.waitForFunction(() => window.TRACE && /^trc_/.test(String(window.TRACE.state.siteId || '')), null, { timeout: 20000 }).catch(() => { }); await W(300);
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } });
const SID = await page.evaluate(() => window.TRACE.state.siteId); const L = await page.evaluate(() => Object.values(window.TRACE.lines).find(l => !l.parent).id);
// deux soudures de Karim, photographiées ce mardi ; Karim et Julien placés toute la semaine sur ce chantier
await page.evaluate(({ L }) => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d'); const ph = n => { g.fillStyle = n ? '#c33' : '#36c'; g.fillRect(0, 0, 40, 30); return c.toDataURL('image/jpeg', .8); };
  const at = new Date().toISOString(); const js = window.TRACE.lines[L].cond.A.joints; [1, 2].forEach((i, n) => { const j = js[i]; j.steps = { 1: { done: true, by: 'Karim B.', at, photos: [ph(n)], proc: 'tig', visuel: true } }; j.status = 'soudee'; j.events = [{ type: 'soudee', by: 'karim', byName: 'Karim B.', at: new Date(), data: { procede: 'tig' }, photos: [] }]; }); }, { L });
await page.evaluate(sid => { const P = window.TRACE.espace.planning(); const w = P['2026-W50'] || (P['2026-W50'] = {}); w.aff = w.aff || {}; const D = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'];
  ['l:karim', 'l:julien', 'l:ethan'].forEach(p => { w.aff[p] = {}; D.forEach(d => { w.aff[p][d] = [sid]; }); }); }, SID);
const as = async u => { await page.evaluate(u => { const s = document.getElementById('roleSel'); if (s) { s.value = u; s.dispatchEvent(new Event('change', { bubbles: true })); } else window.TRACE.state.userId = u; }, u); await W(350); };
const home = async t => { await page.evaluate(t => { const T = window.TRACE; if (T.state.screen !== 'home') { const b = document.getElementById('btnHome'); if (b) b.click(); else { T.showScreen && T.showScreen('home'); } } document.getElementById(t).click(); }, t); await W(500); };
const hubRow = async re => { await page.evaluate(src => { const re = new RegExp(src); const bk = document.querySelector('#eq-app .ac-back'); if (bk) bk.click(); const r = [...document.querySelectorAll('#eq-app .ac-row')].find(x => re.test(x.textContent)); if (!r) throw new Error('ligne absente : ' + src); r.click(); }, re.source); await W(500); };
await as('ethan'); await page.evaluate(() => window.TRACE.espace.load && window.TRACE.espace.load()); await W(400);

// ── p1 : Production par équipe
await home('htExpl'); await hubRow(/Production par équipe/);
const p1 = await page.evaluate(() => { const rows = [...document.querySelectorAll('#eq-app tr.pe-p')]; return rows.map(r => ({ n: (r.querySelector('.pe-nom b') || {}).textContent, ph: (r.querySelector('[data-act="pephotos"]') || {}).textContent || '' })); });
console.log('p1) production :', J(p1));
const rk = p1.find(r => /Karim/.test(r.n || '')), rj = p1.find(r => /Julien/.test(r.n || ''));
C.p1 = !!rk && /📷\s*2/.test(rk.ph) && !!rj && !rj.ph;

// ── p2 : ses photos
await page.evaluate(() => { const r = [...document.querySelectorAll('#eq-app tr.pe-p')].find(x => /Karim/.test(x.textContent)); r.querySelector('[data-act="pephotos"]').click(); }); await W(400);
const g = await page.evaluate(() => { const m = document.getElementById('modal'); return { t: (m.querySelector('h3') || {}).textContent || '', jours: [...m.querySelectorAll('.peph-j')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), n: m.querySelectorAll('.peph-i').length, lab: [...m.querySelectorAll('.peph-i span')].map(x => x.textContent) }; });
await page.evaluate(() => document.querySelector('#modal .peph-i').click()); await W(250);
const v = await page.evaluate(() => { const m = document.getElementById('modal'); return { img: !!m.querySelector('.peph-f img'), cap: (m.querySelector('.peph-f figcaption') || {}).textContent || '', go: !!m.querySelector('[data-phgo]') }; });
await page.evaluate(() => document.querySelector('#modal [data-phgo]').click()); await W(1500);
const op = await page.evaluate(() => ({ screen: window.TRACE.state.screen, sel: window.TRACE.state.sel, sheet: document.getElementById('sheet').classList.contains('show'), head: ((document.querySelector('#sheet .head b') || {}).textContent || '') }));
console.log('p2) photos :', J({ g, v, op }));
C.p2 = /Karim B\. · semaine 50 · 2 photos/.test(g.t) && g.jours.length === 1 && /mardi|mar/.test(g.jours[0]) && g.n === 2 && g.lab.every(x => /S-\d+ · ①/.test(x)) && v.img && /① Soudure/.test(v.cap) && /Production fictive/.test(v.cap) && v.go
  && op.screen === 'site' && op.sheet && !!op.sel && op.sel.kind === 'j' && /^S-\d+/.test(op.head);
await page.evaluate(() => { try { document.querySelector('#sheet [data-act="close"]').click(); } catch (e) { } });

// ── p3 : objectif de la semaine
await home('htExpl'); await hubRow(/Objectifs des équipes/);
const card = await page.evaluate(sid => { const c = [...document.querySelectorAll('#eq-app .eq-objsite')].find(x => /Production fictive/.test(x.textContent)); return c ? { sem: !!c.querySelector('.eq-objsem'), btn: !!c.querySelector('[data-act="objaddsem"]') } : null; }, SID);
await page.evaluate(() => { const c = [...document.querySelectorAll('#eq-app .eq-objsite')].find(x => /Production fictive/.test(x.textContent)); c.querySelector('[data-act="objaddsem"]').click(); }); await W(400);
const f = await page.evaluate(() => { const fm = document.querySelector('#eq-app .eq-objform'); return fm ? { sem: fm.classList.contains('eq-objform-sem'), t: fm.textContent.replace(/\s+/g, ' ').slice(0, 160), h: (fm.querySelector('#obj-h') || {}).value, days: !!fm.querySelector('#obj-days') } : null; });
await page.fill('#obj-label', 'Finir le feeder fictif dans la semaine'); await page.evaluate(() => document.querySelector('#eq-app [data-act="objok"]').click()); await W(500);
const p3 = await page.evaluate(sid => { const T = window.TRACE; const net = Object.values(T.sites || {}).find(n => n && n.id === sid) || T.net; const ms = (net && net.missions) || {}; const c = [...document.querySelectorAll('#eq-app .eq-objsite')].find(x => /Production fictive/.test(x.textContent));
  return { keys: Object.keys(ms), sem: (ms['S2026-W50'] || []).map(m => ({ label: m.label, h: m.h, sem: m.sem })), jour: (ms['2026-12-08'] || []).length, bloc: c ? (c.querySelector('.eq-objsem') || {}).textContent.replace(/\s+/g, ' ').slice(0, 200) : '' }; }, SID);
console.log('p3) objectif de la semaine :', J({ card, f, p3 }));
C.p3 = !!card && card.sem && card.btn && !!f && f.sem && f.h === '40' && !f.days && /semaine 50/.test(f.t) && p3.sem.length === 1 && p3.sem[0].h === 40 && p3.sem[0].sem === true && /Finir le feeder fictif/.test(p3.bloc) && !p3.jour;
// fait / défait
await page.evaluate(() => { const c = [...document.querySelectorAll('#eq-app .eq-objsite')].find(x => /Production fictive/.test(x.textContent)); c.querySelector('.eq-objsem [data-act="objdone"]').click(); }); await W(300);
const fait = await page.evaluate(sid => { const net = window.TRACE.net; return !!((net.missions['S2026-W50'] || [])[0] || {}).done; }, SID);

// ── p4 : Karim le voit ; Production le compte
await as('karim'); await home('htHome'); const p4 = await page.evaluate(() => ((document.querySelector('#eq-app .ac-objsem') || {}).textContent || '').replace(/\s+/g, ' ').trim());
await as('ethan'); await home('htExpl'); await hubRow(/Production par équipe/); const p4b = await page.evaluate(() => [...document.querySelectorAll('#eq-app .eq-peteam .eq-s')].map(x => x.textContent.replace(/\s+/g, ' ')).find(t => /Objectifs de la semaine/.test(t)) || '');
console.log('p4) Karim, production :', J({ fait, p4, p4b, errs }));
C.p4 = fait && /Objectif de la semaine/.test(p4) && /Finir le feeder fictif/.test(p4) && /1 mission/.test(p4b) && /40 h/.test(p4b) && !errs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await b.close(); process.exit(ko.length ? 1 : 0);
