// e2e_lyre2d_1912.mjs — 19/12/2026 (Ethan, capture : « il faut absolument revoir le dessin des lyres verticales »). Réseau FICTIF, rien ne part au serveur.
// Avant : lyre verticale « rabattue » — chaque conduite partait de son côté sur toute la lyre (on croyait la conduite déviée, ou une lyre horizontale).
// Maintenant : vue de DESSUS — les conduites restent sur leur tracé ; bande violette sur l'emprise, ▼ / ▲ aux jambes, fond en tirets, repère ⇅ ;
// les soudures d'une jambe verticale (même point du plan) s'écartent en échelle vers l'extérieur.
//  l1  Concepteur : lyre longue (W 40 m) → aucune pièce à plus d'un demi-entraxe de l'axe (plus d'écart entre aller et retour)
//  l2  bande violette (1 par lyre), traits de jambe (2), ▼ puis ▲ (lyre vers le bas) ; ▲ puis ▼ (lyre vers le haut)
//  l3  tirets seulement au fond (tubes du dos, coudes 2/4 et 3/4) ; coudes 1/4 et 4/4 pleins
//  l4  soudures empilées (H 2,6 m : 2 soudures par jambe) : écartées vers l'extérieur, la plus haute sur la conduite, trait violet de jambe
//  l5  jambe sur un coin : la lyre suit le tracé (pas de pièce hors de la conduite), ▼ au coin
//  l6  repère ⇅ près de la ligne (plus d'écart « au-delà du dessin rabattu »)
//  l7  enregistrer → l'appli : conduites sur leur tracé, bande + ▼ ▲ sur le plan, pastilles des soudures empilées écartées ; console propre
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
// l2 : bande, traits de jambe, ▼ ▲
o = await page.evaluate(() => { const g = id => [...document.querySelectorAll(`#netLines [data-sid="${id}"].lvLeg`)].map(x => ((x.querySelector('text') || {}).textContent || '').trim()).join('');
  return { bands: [...document.querySelectorAll('#netLines .lvBand')].map(x => x.dataset.sid), bars: document.querySelectorAll('#netLines .lvBar').length, A: g('lvA'), B: g('lvB'), Cup: g('lvC'), tip: (document.querySelector('#netLines .lvLeg title') || {}).textContent || '' }; });
console.log('l2) bande + jambes :', J(o)); C.l2 = o.bands.filter(x => /^lv[ABC]$/.test(x)).length === 3 && o.bars >= 8 && o.A === '▼▲' && o.B === '▼▲' && o.Cup === '▲▼' && /descend ici/.test(o.tip);
// l3 : tirets au fond seulement
o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L1; const dash = id => { const el = document.querySelector(`#netLines path.piece[data-cond="A"][data-id="${id}"]`); return el ? el.hasAttribute('stroke-dasharray') : null; };
  const lv = B.A.pieces.filter(p => p.lyreV && p.lyreV.id === 'lvB'); const dos = B.A.pieces.filter(p => p.lv && p.lv.id === 'lvB' && p.lv.part === 'dos');
  return { top: lv.filter(p => p.lyreV.k === 1 || p.lyreV.k === 4).map(p => dash(p.id)), bas: lv.filter(p => p.lyreV.k === 2 || p.lyreV.k === 3).map(p => dash(p.id)), dos: dos.map(p => dash(p.id)) }; });
console.log('l3) tirets :', J(o)); C.l3 = o.top.length === 2 && o.top.every(x => x === false) && o.bas.length === 2 && o.bas.every(x => x === true) && o.dos.length > 0 && o.dos.every(x => x === true);
// l4 : soudures empilées de la lyre A (jambes de 2,6 m : coude 1 m + manchette 0,6 m + coude 1 m)
await view(60, 20, 0); await W(300);
o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L1; const st = B.A.welds.filter(w => w.z != null && w.z < -0.5 && w.z > -2.5 && Math.abs(w.x - 20) < 0.01);
  const scr = id => { const el = document.querySelector(`#netLines circle.weld:not(.hit)[data-id="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
  const pts = st.map(w => ({ id: w.id, z: w.z, s: scr(w.id) })); const pipe = (() => { const r = document.getElementById('svg').getBoundingClientRect(); const v = S.view; return [r.left + 20 * v.k + v.tx, r.top + st[0].y * v.k + v.ty]; })();
  return { n: st.length, pts, pipe, ticks: [...document.querySelectorAll('#netLines path')].filter(p => (p.getAttribute('stroke') || '').toLowerCase() === '#6b3fa0' || p.getAttribute('opacity') === '.85').length }; });
const sep = o.pts.length === 2 && o.pts.every(p => p.s) ? Math.hypot(o.pts[0].s[0] - o.pts[1].s[0], o.pts[0].s[1] - o.pts[1].s[1]) : 0;
const top = o.pts.length === 2 ? o.pts.slice().sort((a, b) => Math.abs(a.z) - Math.abs(b.z))[0] : null; const onPipe = top && top.s ? Math.hypot(top.s[0] - o.pipe[0], top.s[1] - o.pipe[1]) : 99;
console.log('l4) soudures empilées :', J({ n: o.n, sep: +sep.toFixed(1), onPipe: +onPipe.toFixed(1), r: o.pts[0] && o.pts[0].s && +o.pts[0].s[2].toFixed(1) }));
C.l4 = o.n === 2 && sep >= 1.8 * (o.pts[0].s[2] || 5) && onPipe < 2;
// l5 : jambe sur le coin du sommet 1 (L2)
await view(14, 40, 70); await W(300);
o = await page.evaluate(() => { const S = window.MAQ.state; const B = S.built.L2; const e = B.e; const P = [[0, 60], [40, 60], [40, 100]]; const dist = q => { let d = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; const vx = b[0] - a[0], vy = b[1] - a[1]; const L2 = vx * vx + vy * vy; let t = ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(q[0] - (a[0] + vx * t), q[1] - (a[1] + vy * t))); } return d; };
  let dmax = 0; ['A', 'R'].forEach(c => B[c].pieces.filter(p => p.lyreV || p.lv).forEach(p => p.path.forEach(q => { dmax = Math.max(dmax, dist(q)); })));
  const errs = ['A', 'R'].flatMap(c => B[c].notes.filter(n => n.kind === 'err').map(n => n.txt)); const coin = B.A.pieces.filter(p => p.lyreV && p.lyreV.coin).length;
  return { e: +e.toFixed(3), dmax: +dmax.toFixed(3), errs, coin, legs: [...document.querySelectorAll('#netLines [data-sid="lvK"].lvLeg')].map(x => ((x.querySelector('text') || {}).textContent || '').trim()).join('') }; });
console.log('l5) coin :', J(o)); C.l5 = o.errs.length === 0 && o.coin >= 1 && o.dmax <= o.e / 2 * Math.SQRT2 + 0.02 && o.legs === '▼▲'; /* au coin à 90°, la conduite décalée passe à e/2 × √2 du sommet */
// l6 : repère ⇅ près de la ligne
await view(8, 100, 0); await W(300);
o = await page.evaluate(() => { const g = [...document.querySelectorAll('#netLines g.alti')].find(x => x.dataset.sid === 'lvB'); if (!g) return null; const c = g.querySelectorAll('circle')[1]; return { y: +(+c.getAttribute('cy')).toFixed(2), k: window.MAQ.state.view.k }; });
console.log('l6) repère ⇅ :', J(o)); C.l6 = !!o && Math.abs(o.y) <= Math.max(0.4 / 2 + 0.9, 22 / o.k) + 0.6;
if (process.env.SHOTS) { await view(8, 100, 0); await W(300); await page.screenshot({ path: process.env.SHOTS + '/lyre2d_concepteur.png' }); }
// l7 : l'appli
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Lyres fictives'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1200);
for (let k = 0; k < 40; k++) { if (await page.evaluate(() => !!(window.TRACE && window.TRACE.lines && Object.values(window.TRACE.lines).some(l => l.name === 'Rue fictive lyres'))).catch(() => false)) break; await W(400); }
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } const T = window.TRACE; T.state.tab = 'plan'; T.renderAll(); }); await W(600);
o = await page.evaluate(() => { const T = window.TRACE; const l = Object.values(T.lines).find(x => x.name === 'Rue fictive lyres'); const P = l.pts; const y0 = P[0].y; let dmax = 0; ['A', 'R'].forEach(c => l.cond[c].els.forEach(e => (e.axis || []).forEach(pl => pl.forEach(q => { dmax = Math.max(dmax, Math.abs(q.y - y0)); }))));
  return { dmax: +dmax.toFixed(3), half: +(l.axisHalf || 0), bands: document.querySelectorAll('#altiG .lvBand').length, legs: [...document.querySelectorAll('#altiG .lvLeg')].length }; });
// pastilles : zoom sur la jambe de la lyre A, les soudures empilées n'ont pas la même pastille
const pz = await page.evaluate(() => { const T = window.TRACE; const l = Object.values(T.lines).find(x => x.name === 'Rue fictive lyres'); const cA = l.cond.A; const js = cA.joints.filter(j => j.z != null && j.z < -0.5 && j.z > -2.5 && j.p3 && Math.abs(j.p3[0] - 20) < 0.05); return { id: l.id, idx: js.map(j => j.idx), p3: js.map(j => j.p3 && j.p3.slice(0, 2)) }; });
const appView = (k, x, y) => page.evaluate(([k, x, y]) => { const T = window.TRACE; const cv = document.querySelector('#canvas'); const cw = cv.clientWidth, ch = cv.clientHeight; const tx = cw / 2 - x * k, ty = ch / 2 - y * k; T.state.view = { k, tx, ty }; T.renderPlan(); document.getElementById('world').setAttribute('transform', `scale(${k}) translate(${tx / k} ${ty / k})`); }, [k, x, y]);
if (process.env.SHOTS) { await appView(9, 100, 0); await W(500); await page.screenshot({ path: process.env.SHOTS + '/lyre2d_appli_vue.png' }); }
await appView(40, (pz.p3[0] || [20, 0])[0], (pz.p3[0] || [20, 0])[1]); await W(500);
const pm = await page.evaluate(([id, idx]) => { const ms = idx.map(i => { const g = document.querySelector(`#net g.marker[data-line="${id}"][data-cond="A"][data-j="${i}"] g[transform]`) || document.querySelector(`g.marker[data-line="${id}"][data-cond="A"][data-j="${i}"] g[transform*="translate"]`); if (!g) return null; const r = g.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return ms; }, [pz.id, pz.idx]);
const psep = pm.length === 2 && pm[0] && pm[1] ? Math.hypot(pm[0][0] - pm[1][0], pm[0][1] - pm[1][1]) : 0;
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/lyre2d_appli.png' });
console.log('l7) appli :', J({ ...o, stacked: pz.idx.length, psep: +psep.toFixed(1) }));
C.l7 = o.dmax <= Math.max(o.half, 0.3) + 0.05 && o.bands >= 3 && o.legs >= 6 && pz.idx.length === 2 && psep >= 14 && errs.length === 0;
if (errs.length) console.log('erreurs :', errs.slice(0, 5));
console.log(J(C)); await b.close(); process.exit(Object.values(C).every(Boolean) ? 0 : 1);
