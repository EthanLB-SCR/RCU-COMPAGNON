// e2e_courbe_1712.mjs — 17/12/2026 soir (Ethan : « rue en cintre, flexion des tubes ; si je dessine tel quel ça me met des coudes partout, rajoute des soudures,
// alors que je n'aurais aucun coude sur cette partie »). Réseau FICTIF : une rue en arc (rayon 100 m, 40°, cordes de 10 m), rien ne part au serveur.
//  c1  fiche de la ligne → « 〰 Courbe cintrée » → clic au début de l'arc, clic à la fin (accrochés aux sommets) → la courbe est posée
//  c2  plus aucun coude ni fausse coupe dans la courbe, moins de soudures ; bande + étiquette « 〰 courbe cintrée R ≈ 100 m » sur le plan
//  c3  fiche : « Courbes cintrées » — sommets sans coude, rayon ≈ 100 m, repère indicatif 77 m ; « Supprimer la courbe » → les coudes reviennent ; Ctrl+Z → la courbe revient
//  c4  rue serrée (rayon 40 m) : « à valider » sur le plan et dans la fiche, aucune règle violée (23/12 : pas de rayon officiel) ; Échap annule un mode en cours ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
const rue = (R, ang, corde) => { const pts = [[0, 0], [30, 0]]; const n = Math.max(1, Math.round(R * ang * Math.PI / 180 / corde)); const phi = ang * Math.PI / 180 / n;
  for (let k = 1; k <= n; k++) { const a = k * phi; pts.push([30 + R * Math.sin(a), R * (1 - Math.cos(a))]); } const a = n * phi, last = pts[pts.length - 1]; pts.push([last[0] + 30 * Math.cos(a), last[1] + 30 * Math.sin(a)]); return { pts, n }; };
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await W(800);
const poser = async T => page.evaluate(pts => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM'; S.prof = null;
  S.lines = [{ id: 'L1', name: 'Rue fictive en courbe', dn: 100, bar: 12, inv: false, pts, specials: [], parent: null, startType: 'sousstation', endType: 'kit' }];
  S.seq = 2; window.MAQ.setMode('select'); S.view = { k: 6, tx: 120, ty: 160 }; window.MAQ.applyView(); window.MAQ.rebuild(); }, T.pts);
const ecr = (x, y) => page.evaluate(([x, y]) => { const r = document.getElementById('svg').getBoundingClientRect(); const v = window.MAQ.state.view; return [r.left + v.tx + x * v.k, r.top + v.ty + y * v.k]; }, [x, y]);
const etat = () => page.evaluate(() => { const l = window.MAQ.state.lines[0]; const B = window.MAQ.state.built.L1; return { courbes: JSON.parse(JSON.stringify(l.courbes || [])), mode: window.MAQ.state.mode,
  bends: ['A', 'R'].map(c => B[c].pieces.filter(p => p.kind === 'bend').length), dev: ['A', 'R'].map(c => B[c].welds.filter(w => Math.abs(w.dev || 0) > 0.05).length), welds: ['A', 'R'].map(c => B[c].welds.length),
  info: B.A.courbes || null, err: [...B.A.notes, ...B.R.notes].filter(n => n.kind === 'err').map(n => n.txt.slice(0, 160)) }; });
const carte = () => page.evaluate(() => document.getElementById('panel').innerText);
const ouvrirFiche = () => page.evaluate(() => { window.MAQ.state.sel = { kind: 'line', id: 'L1' }; window.MAQ.state.tab = 'sel'; window.MAQ.rebuild(); });
// c1
const T = rue(100, 40, 10); await poser(T); const e0 = await etat();
await ouvrirFiche(); await W(300);
await page.click('#panel [data-act="courbeLine"]'); await W(200); const m1 = (await etat()).mode; const hint1 = await page.evaluate(() => document.getElementById('hint').textContent);
const pA = await ecr(...T.pts[1]), pB = await ecr(...T.pts[T.pts.length - 2]);
await page.mouse.click(pA[0] + 4, pA[1] + 3); await W(250); await page.mouse.click(pB[0] - 3, pB[1] + 4); await W(500);
const e1 = await etat();
console.log('c1) courbe posée :', J({ m1, hint1: hint1.slice(0, 80), e0: { bends: e0.bends, dev: e0.dev, welds: e0.welds }, e1 }));
C.c1 = m1 === 'courbe' && /clique le DÉBUT de la courbe/.test(hint1) && e1.courbes.length === 1 && Math.abs(e1.courbes[0].m0 - 30) < 0.01 && e1.mode === 'select';
// c2
const plan2 = await page.evaluate(() => [...document.querySelectorAll('svg text')].map(t => t.textContent).filter(t => /courbe cintrée/.test(t)));
C.c2 = e0.dev[0] + e0.bends[0] >= T.n - 1 && e1.bends.every(x => x === 0) && e1.dev.every(x => x === 0) && e1.welds[0] < e0.welds[0] && plan2.some(t => /〰 courbe cintrée R ≈ 100 m/.test(t)) && !e1.err.length;
console.log('c2) plan :', J({ plan2 }));
// c3
const c3a = await carte();
await page.click('#panel [data-act="courbeDel"]'); await W(400); const e3 = await etat();
await page.keyboard.press('Control+z'); await W(500); const e3b = await etat();
console.log('c3) fiche :', J({ fiche: (c3a.match(/〰 PK[^\n]*/) || [''])[0].slice(0, 200), e3: { courbes: e3.courbes.length, dev: e3.dev }, e3b: { courbes: e3b.courbes.length, dev: e3b.dev } }));
C.c3 = /courbes cintrées/i.test(c3a) && /〰 PK 30 → .* m — \d+ sommets sans coude ni soudure, 40° en tout, rayon ≈ 100 m/.test(c3a) && /Repère indicatif pour ce DN : 77 m/.test(c3a) && !/À valider/.test(c3a) && e3.courbes.length === 0 && e3.dev[0] >= T.n - 1 && e3b.courbes.length === 1 && e3b.dev.every(x => x === 0);
// c4 : rue serrée + Échap
const T2 = rue(40, 40, 8); await poser(T2); await ouvrirFiche(); await W(300);
await page.click('#panel [data-act="courbeLine"]'); await W(200); await page.keyboard.press('Escape'); await W(200); const m4 = (await etat()).mode;
await page.click('#panel [data-act="courbeLine"]'); await W(200);
const qA = await ecr(...T2.pts[1]), qB = await ecr(...T2.pts[T2.pts.length - 2]);
await page.mouse.click(qA[0], qA[1]); await W(250); await page.mouse.click(qB[0], qB[1]); await W(500);
const e4 = await etat(); const plan4 = await page.evaluate(() => [...document.querySelectorAll('svg text')].map(t => t.textContent).filter(t => /courbe cintrée/.test(t)));
const fiche4 = await page.evaluate(() => { const S = window.MAQ.state; S.sel = { kind: 'line', id: S.lines[0].id }; S.tab = 'sel'; window.MAQ.rebuild(); return /À valider/.test(document.querySelector('#panel').innerText); });
console.log('c4) serrée :', J({ m4, courbes: e4.courbes, plan4, err: e4.err }));
C.c4 = m4 === 'select' && e4.courbes.length === 1 && plan4.some(t => /à valider/.test(t)) && !e4.err.some(t => /courbe cintrée/.test(t)) && fiche4;
console.log('erreurs console :', J(errs)); C.console = errs.length === 0;
await b.close();
const ok = Object.values(C).every(Boolean); console.log('RÉSULTAT', J(C)); console.log(ok ? 'OK' : 'ÉCHEC'); process.exit(ok ? 0 : 1);
