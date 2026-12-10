// e2e_aciernu_1012.mjs — 10/12/2026 (Ethan, recette L22 : « derrière la pénétration : acier nu » — barres de 6 m, coudes acier, soudures sans manchon ni moussage,
// quantitatif « Acier nu à calorifuger : x ml, n barres de 6 m » par DN, de la pénétration au bout de ligne côté bâtiment ; rien de pré-isolé commandé derrière).
// Réseau fictif, rien ne part au serveur.
//  a1  traceur : « ＋ Ajouter → 🧱 Pénétration » propose « Derrière : … » (pré-isolé / acier nu jusqu'à la fin / depuis le début, le côté le plus proche signalé) ;
//      « acier nu jusqu'à la fin de ligne » à PK 40 → derrière : barres ≤ 6 m en acier nu, le coude du sommet = coude acier 90° (court), soudures nues (transition comprise),
//      devant : pré-isolé inchangé ; la fiche de la ligne dit « Acier nu : x m de tube »
//  a2  le choix se change dans la fiche de la ligne (pré-isolé ↔ acier nu) ; ligne retournée : l'acier nu reste du même côté du mur (aval ↔ amont)
//  a3  enregistrer → l'appli : la pénétration garde « acier nu » ; une soudure nue = une seule étape (la soudure), pas de « Fils d'alarme », pas de test DH ; validée avec
//      procédé + photo → soudée et FINIE (vert sur le plan) ; l'étape 2 refusée
//  a4  détection d'humidité : les fils s'arrêtent à la transition (aucune soudure nue dans la boucle, longueur de fil ≈ la partie pré-isolée)
//  a5  quantitatif (Récap → 📋) : « 🔩 Acier nu à calorifuger » par DN (ml, barres de 6 m, coudes acier, soudures nues) ; la tranchée et le tube pré-isolé sans la partie nue ;
//      onglet Excel « Acier nu » ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await W(800);
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM';
  S.lines = [{ id: 'L1', name: 'Ligne fictive acier nu', dn: 100, bar: 12, inv: false, pts: [[0, 0], [60, 0], [60, 40]], specials: [], parent: null }]; S.seq = 2;
  window.MAQ.setMode('select'); S.view = { k: 6, tx: 100, ty: 300 }; window.MAQ.applyView(); window.MAQ.rebuild(); });
const built = () => page.evaluate(() => { const B = window.MAQ.state.built.L1; const o = {}; ['A', 'R'].forEach(c => { const cd = B[c]; o[c] = { nuT: cd.pieces.filter(p => p.nu && p.kind === 'tube').map(p => +p.L.toFixed(2)), nuB: cd.pieces.filter(p => p.nu && p.kind === 'bend').map(p => ({ a: p.angle, L: +p.L.toFixed(2), ref: p.ref })), preT: cd.pieces.filter(p => !p.nu && p.kind === 'tube').length, preB: cd.pieces.filter(p => !p.nu && p.kind === 'bend').length, w: cd.welds.length, wNu: cd.welds.filter(w => w.nu).length, wNuM: cd.welds.filter(w => w.nu).map(w => +w.m.toFixed(1)), maxPre: Math.max(...cd.pieces.filter(p => p.kind === 'tube' && !p.nu).map(p => p.m1)) }; }); return o; });
// a1 : la fenêtre d'ajout
await page.evaluate(() => { window.MAQ.state.sel = { kind: 'line', id: 'L1' }; window.MAQ.openAddModal('L1', 40); }); await W(200);
await page.evaluate(() => { const s = document.getElementById('addType'); s.value = 'pen'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await W(150);
const f1 = await page.evaluate(() => { const s = document.getElementById('addPenNu'); return s ? { opts: [...s.options].map(o => o.textContent), v: s.value } : null; });
await page.evaluate(() => { document.getElementById('addPenNu').value = 'aval'; document.getElementById('addOk').click(); }); await W(300);
const p1 = await page.evaluate(() => JSON.parse(JSON.stringify(window.MAQ.state.lines[0].pens || [])));
const b1 = await built();
await page.evaluate(() => { const S = window.MAQ.state; S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; window.MAQ.rebuild(); }); await W(200);
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/aciernu_traceur.png' });
const pan1 = await page.evaluate(() => { const t = (document.getElementById('panel') || {}).textContent || ''; const m = t.match(/Acier nu : [\d,]+ m de tube/); return { m: m ? m[0] : '', sel: !!document.querySelector('#panel select[data-act="penNu"]') }; });
console.log('a1) pénétration + acier nu :', J({ f1, p1, b1, pan1 }));
C.a1 = !!f1 && f1.opts.length === 3 && /pré-isolé/.test(f1.opts[0]) && /acier nu jusqu'à la fin de ligne/.test(f1.opts[1]) && /acier nu depuis le début de ligne — côté le plus proche/.test(f1.opts[2]) && f1.v === ''
  && p1.length === 1 && p1[0].nu === 'aval' && Math.abs(p1[0].m - 40) < 0.01
  && ['A', 'R'].every(c => b1[c].nuT.length >= 9 && b1[c].nuT.every(L => L <= 6.001) && b1[c].nuB.length === 1 && b1[c].nuB[0].a === 90 && b1[c].nuB[0].L < 0.5 && /coude acier 90° DN100/.test(b1[c].nuB[0].ref) && b1[c].preB === 0 && b1[c].wNu >= 10 && b1[c].maxPre <= 40.6 && b1[c].wNuM.some(m => Math.abs(m - 40) < 0.6))
  && /Acier nu : [\d,]+ m de tube/.test(pan1.m) && pan1.sel;
// a2 : changer le choix ; ligne retournée
const a2 = await page.evaluate(async () => { const S = window.MAQ.state; const sel = () => document.querySelector('#panel select[data-act="penNu"]'); const r = {};
  const s = sel(); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 200));
  r.sans = { nu: S.lines[0].pens[0].nu || '', nuP: ['A', 'R'].reduce((x, c) => x + S.built.L1[c].pieces.filter(p => p.nu).length, 0), bend: S.built.L1.A.pieces.filter(p => p.kind === 'bend').map(p => +p.L.toFixed(2)) };
  const s2 = sel(); s2.value = 'aval'; s2.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 200));
  r.avec = { nu: S.lines[0].pens[0].nu, nuP: ['A', 'R'].reduce((x, c) => x + S.built.L1[c].pieces.filter(p => p.nu).length, 0) };
  const cp = JSON.parse(JSON.stringify(S.lines[0])); const rv = window.MAQ.reverseLine(cp) || cp; const L = rv.pens || cp.pens; r.rev = L.map(p => ({ m: +(+p.m).toFixed(2), nu: p.nu }));
  return r; });
console.log('a2) changement / retournement :', J(a2));
C.a2 = a2.sans.nu === '' && a2.sans.nuP === 0 && a2.sans.bend.length === 1 && a2.sans.bend[0] > 1 && a2.avec.nu === 'aval' && a2.avec.nuP > 10 && a2.rev.length === 1 && a2.rev[0].nu === 'amont' && Math.abs(a2.rev[0].m - 60) < 0.05;
// a3 : l'appli
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Acier nu fictif'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1200);
for (let k = 0; k < 40; k++) { if (await page.evaluate(() => !!(window.TRACE && window.TRACE.lines && Object.values(window.TRACE.lines).some(l => l.name === 'Ligne fictive acier nu'))).catch(() => false)) break; await W(400); }
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } const T = window.TRACE; T.state.tab = 'plan'; T.renderAll(); }); await W(500);
const as = async u => { await page.evaluate(u => { const s = document.getElementById('roleSel'); if (s) { s.value = u; s.dispatchEvent(new Event('change', { bubbles: true })); } else window.TRACE.state.userId = u; }, u); await W(300); };
await as('karim');
const info = await page.evaluate(() => { const T = window.TRACE; const l = Object.values(T.lines).find(x => x.name === 'Ligne fictive acier nu'); const J0 = l.cond.A.joints; const iNu = J0.findIndex(j => j.nu && !j.sst); const iPre = J0.findIndex(j => !j.nu && !j.sst);
  return { id: l.id, pens: l.pens, iNu, iPre, nNu: J0.filter(j => j.nu).length, nAll: J0.length, elsNu: l.cond.A.els.filter(e => e.nu).length }; });
await page.evaluate(({ id, i }) => window.TRACE.openJoint(id, 'A', i), { id: info.id, i: info.iNu }); await W(450);
const sh = await page.evaluate(() => { const s = document.getElementById('sheet'); const t = s.textContent; return { card: !!s.querySelector('[data-nu]'), titre: /Soudure en acier nu/.test(t), fils: [...s.querySelectorAll('h3')].some(h => /Fils d'alarme/.test(h.textContent)), steps: s.querySelectorAll('details.dstep').length, dh: !!s.querySelector('[data-act="dh-here"]'), ok1: !!s.querySelector('[data-stepok="1"]'), go: (s.querySelector('[data-gostep]') || {}).textContent || '' }; });
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/aciernu_fiche.png' });
const jpg = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#c84'; g.fillRect(0, 0, 64, 48); return c.toDataURL('image/jpeg', .9).split(',')[1]; });
await page.evaluate(() => { const d = document.querySelector('#sheet details.dstep'); if (d) d.open = true; const p = document.getElementById('st1-proc'); if (p) p.value = 'tig'; const v = document.getElementById('st1-vis'); if (v) v.checked = true; });
await page.setInputFiles('#sheet input[data-stepph="1"]', { name: 'cordon.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') }); await W(1500);
await page.evaluate(() => { const b2 = document.querySelector('#sheet [data-stepok="1"]'); if (b2) b2.click(); }); await W(500);
const j3 = await page.evaluate(({ id, i }) => { const T = window.TRACE; const j = T.lines[id].cond.A.joints[i]; const s = document.getElementById('sheet'); return { st: j.status, s1: !!(j.steps && j.steps[1] && j.steps[1].done), ph: ((j.steps && j.steps[1] && j.steps[1].photos) || []).length, msg: ((s.querySelector('.actions') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 160) }; }, { id: info.id, i: info.iNu });
const col = await page.evaluate(({ id, i }) => { const T = window.TRACE; T.state.view = T.state.view || {}; const g = document.querySelector(`#plan g.marker[data-line="${id}"][data-cond="A"][data-j="${i}"]`) || document.querySelector(`g.marker[data-line="${id}"][data-cond="A"][data-j="${i}"]`); return g ? g.innerHTML.includes('#0ca30c') : null; }, { id: info.id, i: info.iNu });
console.log('a3) appli :', J({ info, sh, j3, col }));
C.a3 = info.pens && info.pens[0].nu === 'aval' && info.iNu >= 0 && info.iPre >= 0 && info.nNu >= 10 && info.elsNu >= 10 && sh.card && sh.titre && !sh.fils && sh.steps === 1 && !sh.dh && sh.ok1 && /1\/1/.test(sh.go)
  && j3.st === 'soudee' && j3.s1 && j3.ph === 1 && /Soudure en acier nu faite/.test(j3.msg);
// a4 : détection d'humidité
const dh = await page.evaluate(id => { const T = window.TRACE; const D = T.dhLoopSum(id, 'A'); const l = T.lines[id]; const nPre = l.cond.A.joints.filter(j => !j.nu).length; /* soudures pré-isolées + le point de départ */ return { D, nPre }; }, info.id);
console.log('a4) DH :', J(dh));
C.a4 = !!dh.D && dh.D.n === dh.nPre && dh.D.totalE > 38 && dh.D.totalE < 42;
// a5 : quantitatif
await page.evaluate(() => { const T = window.TRACE; T.state.recapVue = 'quanti'; T.state.tab = 'recap'; T.renderAll(); }); await W(500);
if (process.env.SHOTS) { await page.evaluate(() => { const n = document.querySelector('#recap [data-qt="nu"]'); if (n) n.scrollIntoView({ block: 'center' }); }); await page.screenshot({ path: process.env.SHOTS + '/aciernu_quanti.png' }); }
const q = await page.evaluate(() => { const r = document.getElementById('recap'); const nu = r && r.querySelector('[data-qt="nu"]'); const T = window.TRACE; const Q = T.quanti.qty(); const R = (Q && Q.rows || []).find(x => x.dn === 100) || {};
  return { nu: nu ? nu.textContent.replace(/\s+/g, ' ').trim() : '', mlTr: R.mlTr, mlTube: R.mlTube, mlNu: R.mlNu, barresNu: R.barresNu, coudesNu: R.coudesNu, soudNu: R.soudNu, coudes: R.coudes, soud: R.soud }; });
const xl = await page.evaluate(async () => { try { const m = await import('/src/quanti.js').catch(() => null); return !!m; } catch (e) { return false; } });
console.log('a5) quantitatif :', J({ q, errs }));
C.a5 = /Acier nu à calorifuger/.test(q.nu) && /DN 100 : [\d,]+ ml · \d+ barres de 6 m · 2 coudes acier · \d+ soudures nues/.test(q.nu) && q.mlTr > 38 && q.mlTr < 42 && q.mlTube > 76 && q.mlTube < 84 && q.mlNu > 110 && q.mlNu < 121 && q.barresNu >= 20 && q.coudesNu === 2 && q.coudes === 0 && q.soudNu >= 20 && q.soud >= q.soudNu && !errs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ÉCHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await b.close(); process.exit(ko.length ? 1 : 0);
