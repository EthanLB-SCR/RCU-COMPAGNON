// e2e_lyre2d_1912.mjs — 19/12/2026 (Ethan, capture : « il faut absolument revoir le dessin des lyres verticales »). Réseau FICTIF, rien ne part au serveur.
// 19/12 : vue de DESSUS, les conduites restent sur leur tracé. 23/12 (Ethan, Word : « ok mais le dessin reste catastrophique ») : plus de bande, de flèches ni de soudures empilées —
// un signe aux deux jambes, le fond en tirets (dessous) ou à liseré (dessus), et la VUE DE CÔTÉ à côté, avec chaque soudure (src/lyre2d.js ; calcul : unit_lyre2d_2312).
//  l1  Concepteur : lyre longue (W 40 m) → aucune pièce à plus d'un demi-entraxe de l'axe (plus d'écart entre aller et retour)
//  l2  le signe : ⊗ aux deux jambes vers le bas, ⊙ vers le haut ; plus aucune bande ni flèche
//  l3  tirets seulement au fond d'une lyre vers le bas ; liseré blanc pour une lyre vers le haut
//  l4  de près : la vue de côté, toutes les soudures dedans, aucune en double sur le plan ; un clic sur l'une la sélectionne
//  l5  jambe sur un coin : la lyre suit le tracé (pas de pièce hors de la conduite), un signe au coin
//  l6  de loin : une étiquette « ⇅ Lyre ↓ 2 m », hors de la conduite et des autres étiquettes
//  l7  enregistrer → l'appli : même dessin, avancement « 0 / n » ; au doigt, la lyre en grand puis la soudure ; à la souris, la soudure directement ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await W(800);
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM'; S.prof = 1.2;
  S.lines = [{ id: 'L1', name: 'Rue fictive lyres', dn: 150, bar: 12, inv: false, pts: [[0, 0], [200, 0]], specials: [
      { id: 'lvA', type: 'lyreV', m: 20, W: 6, H: 2.6, dir: 'down' }, { id: 'lvB', type: 'lyreV', m: 100, W: 40, H: 2, dir: 'down' }, { id: 'lvC', type: 'lyreV', m: 170, W: 6, H: 2, dir: 'up' }], parent: null, endType: 'kit' },
    { id: 'L2', name: 'Rue fictive coin', dn: 100, bar: 12, inv: false, pts: [[0, 60], [40, 60], [40, 100]], specials: [{ id: 'lvK', type: 'lyreV', m: 40, W: 6, H: 2, dir: 'down', c1: [40, 60] }], parent: null, endType: 'kit' }];
  S.seq = 5; window.MAQ.setMode('select'); window.MAQ.rebuild(); });
const view = (k, x, y) => page.evaluate(([k, x, y]) => { const S = window.MAQ.state; const r = document.getElementById('svg').getBoundingClientRect(); S.view = { k, tx: r.width / 2 - x * k, ty: r.height / 2 - y * k }; window.MAQ.applyView(); if (window.MAQ.render) window.MAQ.render(); }, [k, x, y]);
await view(8, 100, 0); await W(300);
// l1 : rien ne s'écarte de l'axe
let o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L1; const e = B.e; let dmax = 0; ['A', 'R'].forEach(c => B[c].pieces.forEach(p => p.path.forEach(q => { dmax = Math.max(dmax, Math.abs(q[1])); }))); const errs = ['A', 'R'].flatMap(c => B[c].notes.filter(n => n.kind === 'err').map(n => n.txt));
  return { e: +e.toFixed(3), dmax: +dmax.toFixed(3), lv: (B.A.lyresV || []).map(L => L.id), errs }; });
console.log('l1) sur le tracé :', J(o)); C.l1 = o.lv.length === 3 && o.errs.length === 0 && o.dmax <= o.e / 2 + 0.01;
// l2 : le signe
o = await page.evaluate(() => { const g = id => [...document.querySelectorAll(`#netLines .lyLeg[data-sid="${id}"]`)].map(x => x.querySelector('.lyX') ? 'x' : x.querySelector('.lyPt') ? 'o' : '?').join('');
  return { anciens: document.querySelectorAll('#netLines .lvBand, #netLines .lvLeg, #netLines .lvBar').length, A: g('lvA'), B: g('lvB'), Cup: g('lvC'), tip: (document.querySelector('#netLines .lyLeg title') || {}).textContent || '' }; });
console.log('l2) signe :', J(o)); C.l2 = o.anciens === 0 && o.A === 'xx' && o.B === 'xx' && o.Cup === 'oo' && /descend ici de 2,6 m/.test(o.tip);
// l3 : tirets au fond seulement
o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L1; const dash = id => { const el = document.querySelector(`#netLines path.piece[data-cond="A"][data-id="${id}"]`); return el ? el.hasAttribute('stroke-dasharray') : null; };
  const lv = B.A.pieces.filter(p => p.lyreV && p.lyreV.id === 'lvB'); const dos = B.A.pieces.filter(p => p.lv && p.lv.id === 'lvB' && p.lv.part === 'dos');
  return { top: lv.filter(p => p.lyreV.k === 1 || p.lyreV.k === 4).map(p => dash(p.id)), bas: lv.filter(p => p.lyreV.k === 2 || p.lyreV.k === 3).map(p => dash(p.id)), dos: dos.map(p => dash(p.id)), haut: document.querySelectorAll('#netLines .lyHaut').length, tiretsC: ['A'].flatMap(c => B[c].pieces.filter(p => p.lyreV && p.lyreV.id === 'lvC' && (p.lyreV.k === 2 || p.lyreV.k === 3)).map(p => dash(p.id))) }; });
console.log('l3) tirets :', J(o)); C.l3 = o.top.length === 2 && o.top.every(x => x === false) && o.bas.length === 2 && o.bas.every(x => x === true) && o.dos.length > 0 && o.dos.every(x => x === true) && o.haut >= 4 && o.tiretsC.length === 2 && o.tiretsC.every(x => x === false);
// l4 : de près, la vue de côté de la lyre A (H 2,6 m : coude 1 m + manchette 0,6 m + coude 1 m → 2 soudures par jambe)
await view(24, 23, 0); await W(300);
o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L1; const g = document.querySelector('#netPost .lyVig[data-sid="lvA"]'); if (!g) return null; const ids = [...g.querySelectorAll('.lyW[data-wid]')].map(x => x.dataset.wid);
  const dedans = ['A', 'R'].flatMap(c => { const P = B[c].pieces; const i1 = P.findIndex(p => p.lyreV && p.lyreV.id === 'lvA' && p.lyreV.k === 1), i4 = P.findIndex(p => p.lyreV && p.lyreV.id === 'lvA' && p.lyreV.k === 4); return B[c].welds.filter(w => w.i >= i1 && w.i < i4).map(w => w.id); });
  const plan = [...document.querySelectorAll('#netLines circle.weld:not(.hit)')].map(x => x.dataset.id); const r = g.querySelector('rect').getBoundingClientRect(); const t = [...g.querySelectorAll('text')].map(x => x.textContent);
  const W2 = g.querySelector('.lyW[data-wid] circle').getBoundingClientRect(); return { n: ids.length, uniques: new Set(ids).size, dedans: dedans.length, manque: dedans.filter(x => !ids.includes(x)), doublons: dedans.filter(x => plan.includes(x)), u: g.querySelectorAll('.lyU').length, w: Math.round(r.width), h: Math.round(r.height), t, wid: ids[0], clic: [W2.left + W2.width / 2, W2.top + W2.height / 2] }; });
let sel4 = null; if (o) { await page.mouse.click(o.clic[0], o.clic[1]); await W(250); sel4 = await page.evaluate(() => window.MAQ.state.sel); await page.evaluate(() => { window.MAQ.state.sel = null; window.MAQ.rebuild(); }); }
console.log('l4) vue de côté :', J({ ...o, sel4 }));
C.l4 = !!o && o.n === o.uniques && o.dedans === 12 && !o.manque.length && !o.doublons.length && o.n === 16 && o.u === 2 && o.w < 230 && o.h < 150 && o.t.some(x => /↕ 2,6 m/.test(x)) && o.t.some(x => /↔ 6 m/.test(x)) && sel4 && sel4.kind === 'weld' && sel4.id === o.wid;
// l5 : jambe sur le coin du sommet 1 (L2)
await view(14, 40, 70); await W(300);
o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L2; const e = B.e; const P = [[0, 60], [40, 60], [40, 100]]; const dist = q => { let d = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; const vx = b[0] - a[0], vy = b[1] - a[1]; const L2 = vx * vx + vy * vy; let t = ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(q[0] - (a[0] + vx * t), q[1] - (a[1] + vy * t))); } return d; };
  let dmax = 0; ['A', 'R'].forEach(c => B[c].pieces.filter(p => p.lyreV || p.lv).forEach(p => p.path.forEach(q => { dmax = Math.max(dmax, dist(q)); })));
  const errs = ['A', 'R'].flatMap(c => B[c].notes.filter(n => n.kind === 'err').map(n => n.txt)); const coin = B.A.pieces.filter(p => p.lyreV && p.lyreV.coin).length;
  return { e: +e.toFixed(3), dmax: +dmax.toFixed(3), errs, coin, legs: [...document.querySelectorAll('#netLines .lyLeg[data-sid="lvK"]')].map(x => x.querySelector('.lyX') ? 'x' : '?').join('') }; });
console.log('l5) coin :', J(o)); C.l5 = o.errs.length === 0 && o.coin >= 1 && o.dmax <= o.e / 2 * Math.SQRT2 + 0.02 && o.legs === 'xx'; /* au coin à 90°, la conduite décalée passe à e/2 × √2 du sommet */
// l6 : de loin, l'étiquette
await view(8, 100, 0); await W(300);
o = await page.evaluate(() => { const k = window.MAQ.state.view.k; const L = [...document.querySelectorAll('#netPost .lyVig')].map(g => { const r = g.querySelector('rect').getBoundingClientRect(); return { sid: g.dataset.sid, t: g.querySelector('text').textContent, y0: r.top, y1: r.bottom, x0: r.left, x1: r.right, u: g.querySelectorAll('.lyU').length }; }); const s = document.getElementById('svg').getBoundingClientRect(); const y = s.top + window.MAQ.state.view.ty;
  const nom = document.querySelector('.t1-lname[data-line="L1"]'); const n = nom ? nom.getBoundingClientRect() : null; const B = L.find(x => x.sid === 'lvB');
  return { t: L.map(x => x.sid + ' ' + x.t), dist: B ? Math.round(Math.min(Math.abs(B.y0 - y), Math.abs(B.y1 - y))) : null, u: B && B.u, nom: !!(n && L.some(x => x.x0 < n.right && x.x1 > n.left && x.y0 < n.bottom && x.y1 > n.top)), entre: L.some((a, i) => L.some((b, j) => j > i && a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0)) }; });
console.log('l6) étiquette :', J(o)); C.l6 = o.t.includes('lvB ⇅ Lyre ↓ 2 m') && o.t.includes('lvC ⇅ Lyre ↑ 2 m') && o.u === 0 && o.dist >= 6 && o.dist <= 60 && !o.nom && !o.entre;
if (process.env.SHOTS) { await view(8, 100, 0); await W(300); await page.screenshot({ path: process.env.SHOTS + '/lyre2d_concepteur.png' }); }
// l7 : l'appli
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Lyres fictives'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1200);
for (let k = 0; k < 40; k++) { if (await page.evaluate(() => !!(window.TRACE && window.TRACE.lines && Object.values(window.TRACE.lines).some(l => l.name === 'Rue fictive lyres'))).catch(() => false)) break; await W(400); }
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } const T = window.TRACE; T.state.tab = 'plan'; T.renderAll(); }); await W(600);
o = await page.evaluate(() => { const T = window.TRACE; const l = Object.values(T.lines).find(x => x.name === 'Rue fictive lyres'); const P = l.pts; const y0 = P[0].y; let dmax = 0; ['A', 'R'].forEach(c => l.cond[c].els.forEach(e => (e.axis || []).forEach(pl => pl.forEach(q => { dmax = Math.max(dmax, Math.abs(q.y - y0)); }))));
  return { dmax: +dmax.toFixed(3), half: +(l.axisHalf || 0), anciens: document.querySelectorAll('#altiG .lvBand, #altiG .lvLeg').length, legs: document.querySelectorAll('#altiG .lyLeg').length }; });
const id7 = await page.evaluate(() => Object.values(window.TRACE.lines).find(x => x.name === 'Rue fictive lyres').id);
const appView = (k, x, y) => page.evaluate(([k, x, y]) => { const T = window.TRACE; const v = T.state.view; v.k = k; T.centerOn(x, y, k); }, [k, x, y]);
await appView(9, 100, 0); await W(600); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/lyre2d_appli_vue.png' }); const loin = await page.evaluate(() => [...document.querySelectorAll('#altiG .lyVig')].map(g => g.querySelector('text').textContent));
await appView(24, 23, 0); await W(700); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/lyre2d_appli.png' });
const pres = await page.evaluate(id => { const T = window.TRACE; const g = [...document.querySelectorAll('#altiG .lyVig')].find(x => /lvA/.test(x.dataset.ly)); if (!g) return null; const W2 = [...g.querySelectorAll('[data-lyj]')]; const cle = W2.map(x => x.dataset.lyj); const plan = [...document.querySelectorAll(`#net g.marker[data-line="${id}"]`)].map(x => id + '|' + x.dataset.cond + '|' + x.dataset.j);
  const r = W2[3].querySelector('circle').getBoundingClientRect(); return { n: cle.length, t: [...g.querySelectorAll('text')].map(x => x.textContent), doublons: cle.filter(k => { const p = k.split('|'); const j = T.lines[p[0]].cond[p[1]].joints[+p[2]]; return plan.includes(k) && j.z != null && j.z < -0.5; }).length, vise: cle[3], clic: [r.left + r.width / 2, r.top + r.height / 2] }; }, id7);
/* à la souris : la soudure visée s'ouvre */
let souris = null; if (pres) { await page.mouse.click(pres.clic[0], pres.clic[1]); await W(500); souris = await page.evaluate(() => { const s = window.TRACE.state.sel; return s && s.kind === 'j' ? [s.line, s.cond, s.i].join('|') : null; }); await page.evaluate(() => window.TRACE.closeSheet()); await W(300); }
/* au doigt : la lyre en grand, puis la soudure */
const doigt = await page.evaluate(async id => { const w = ms => new Promise(r => setTimeout(r, ms)); const g = [...document.querySelectorAll('#altiG .lyVig')].find(x => /lvA/.test(x.dataset.ly)); const c = g.querySelector('.lyH'); const r = c.getBoundingClientRect(); const o = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.left + 4, clientY: r.top + 4, button: 0 };
  c.dispatchEvent(new PointerEvent('pointerdown', o)); await w(60); c.dispatchEvent(new PointerEvent('pointerup', o)); await w(400); const M = document.getElementById('modal'); const L = [...M.querySelectorAll('[data-lyj]')]; const res = { titre: (M.querySelector('h3') || {}).textContent, profils: M.querySelectorAll('.lyG').length, n: L.length, nums: [...M.querySelectorAll('.lyN')].map(x => x.textContent), prise: Math.min(...L.map(x => x.querySelector('circle').getBoundingClientRect().width)) };
  const b = L[5]; res.vise = b.dataset.lyj; b.dispatchEvent(new MouseEvent('click', { bubbles: true })); await w(500); const s = window.TRACE.state.sel; res.ouvre = s && s.kind === 'j' ? [s.line, s.cond, s.i].join('|') : null; return res; }, id7);
console.log('l7) appli :', J({ ...o, loin, pres, souris, doigt }));
C.l7 = o.dmax <= Math.max(o.half, 0.3) + 0.05 && o.anciens === 0 && o.legs >= 6 && loin.some(t => /⇅ Lyre ↓ 2,6 m · 0 \/ 16/.test(t)) && !!pres && pres.n === 16 && pres.doublons === 0 && pres.t.includes('0 / 16') && souris === pres.vise && /Lyre verticale/.test(doigt.titre) && doigt.profils === 2 && doigt.n === 16 && new Set(doigt.nums).size === 16 && doigt.prise >= 40 && doigt.ouvre === doigt.vise && errs.length === 0;
if (errs.length) console.log('erreurs :', errs.slice(0, 5));
console.log(J(C)); await b.close(); process.exit(Object.values(C).every(Boolean) ? 0 : 1);
