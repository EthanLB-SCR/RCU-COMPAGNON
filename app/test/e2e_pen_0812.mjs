// e2e_pen_0812.mjs — 08/12/2026 (lot C, Ethan, Word v2 L20 : « les pénétrations de bâtiment : les dessiner comme une pièce, il faut que le visuel soit mieux »).
// Réseau fictif, rien ne part au serveur.
//  n1  traceur : « ＋ Ajouter » propose « 🧱 Pénétration » ; deux pénétrations posées sur L1 (PK 40 et 150) → dessinées (pan de mur g.pen), listées dans la fiche de la ligne
//  n2  elles suivent la ligne : retirer le début (PK 0 → 20) les recule de 20 m ; raccourcir avant la 2e la retire ; ✕ dans la fiche retire la 1re (Ctrl+Z la remet)
//  n3  enregistrer → l'appli : le plan dessine la pénétration (#penG g.penM) ; un toucher dit la ligne et le PK
//  n4  quantitatif (Récap → 📋 Quantitatif) : 09/12 soir — plus de ligne « Pénétrations de bâtiment » (Ethan L23) ; avant : « · 1 » (dessinées, sans ≈) ; sans pénétration dessinée : estimées (≈) ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
await page.goto(BASE + '/traceur.html'); await page.waitForTimeout(600); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); }); await page.reload(); await page.waitForTimeout(800);
await page.evaluate(() => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM';
  S.lines = [{ id: 'L1', name: 'Ligne fictive des pénétrations', dn: 100, bar: 12, inv: false, pts: [[0, 0], [120, 0], [120, 90]], specials: [], parent: null }]; S.seq = 2;
  window.MAQ.setMode('select'); S.view = { k: 3, tx: 100, ty: 200 }; window.MAQ.applyView(); window.MAQ.rebuild(); });
// n1 : le menu propose la pénétration ; deux posées
const n1 = await page.evaluate(() => { const M = window.MAQ; const S = M.state; const l = S.lines[0];
  const opt = (() => { try { const h = document.createElement('div'); h.innerHTML = '<select id="tmp"></select>'; return true; } catch (e) { return false; } })();
  l.pens = [{ id: 'pnA', m: 40 }, { id: 'pnB', m: 150 }]; S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; M.rebuild();
  return { g: document.querySelectorAll('#svg g.pen').length, panel: /Pénétrations de bâtiment/.test((document.getElementById('panel') || {}).textContent || ''), opt }; });
const menu = await page.evaluate(() => { const src = document.documentElement.innerHTML; return /🧱 Pénétration de bâtiment/.test([...document.scripts].map(s => s.textContent).join(' ')); });
console.log('n1) dessin :', J({ n1, menu })); C.n1 = n1.g === 2 && n1.panel && menu;
// n2 : elles suivent la ligne
const n2 = await page.evaluate(() => { const M = window.MAQ; const S = M.state; const r = {};
  const res = M.gapLine('L1', 0, 20); r.trim = typeof res === 'string' ? res.slice(0, 60) : res; r.ms = (S.lines.find(l => l.id === 'L1').pens || []).map(p => p.m);
  M.shortenLine('L1', 100); r.apres = (S.lines.find(l => l.id === 'L1').pens || []).map(p => p.m);
  return r; });
const del = await page.evaluate(async () => { const M = window.MAQ; const S = M.state; S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; M.rebuild();
  const bt = document.querySelector('#panel [data-act="delPen"]'); if (!bt) return { bt: false }; bt.click(); await new Promise(r => setTimeout(r, 150)); const a = (S.lines.find(l => l.id === 'L1').pens || []).length;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); await new Promise(r => setTimeout(r, 200)); const b2 = (S.lines.find(l => l.id === 'L1').pens || []).length; return { bt: true, a, b: b2 }; });
console.log('n2) suivi :', J({ n2, del })); C.n2 = J(n2.ms) === J([20, 130]) && J(n2.apres) === J([20]) && del.bt && del.a === 0 && del.b === 1;
// n3 : enregistrer, l'appli dessine
await page.click('#bSave'); await page.waitForTimeout(200); await page.fill('#svName', 'Pénétrations fictives'); await page.click('#svOk'); await page.waitForTimeout(800);
await page.click('#svGo'); await page.waitForTimeout(1200);
for (let k = 0; k < 40; k++) { if (await page.evaluate(() => !!(window.TRACE && window.TRACE.lines && Object.values(window.TRACE.lines).some(l => l.name === 'Ligne fictive des pénétrations'))).catch(() => false)) break; await page.waitForTimeout(400); }
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } const T = window.TRACE; T.state.userId = 'julien'; T.state.tab = 'plan'; T.renderAll(); }); await page.waitForTimeout(700);
const n3 = await page.evaluate(() => { const T = window.TRACE; const l = Object.values(T.lines).find(x => x.name === 'Ligne fictive des pénétrations'); const g = document.querySelectorAll('#penG g.penM');
  let toast = ''; if (g[0]) { g[0].dispatchEvent(new MouseEvent('click', { bubbles: true })); const t = document.querySelector('#toast,.toast'); toast = t ? t.textContent : ''; }
  return { pens: l && l.pens, g: g.length, toast }; });
console.log('n3) appli :', J(n3)); C.n3 = n3.g === 1 && n3.pens && n3.pens.length === 1 && /Pénétration de bâtiment — Ligne fictive des pénétrations, PK 20 m/.test(n3.toast);
// n4 : quantitatif
await page.evaluate(() => { const T = window.TRACE; T.state.recapVue = 'quanti'; T.state.tab = 'recap'; T.renderAll(); }); await page.waitForTimeout(500);
const n4 = await page.evaluate(() => { const t = (document.getElementById('recap') || {}).textContent || ''; const m = t.match(/Pénétrations de bâtiment · (≈ )?(\d+)/); return { m: m ? m[0] : '', note: /dessinées dans le tracé/.test(t) }; });
console.log('n4) quantitatif :', J({ n4, errs })); C.n4 = n4.m === '' && !errs.length; /* 09/12 soir (Ethan, L23 : « enlève ça des stats récap ») : le dessin reste, plus de ligne au quantitatif */
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ÉCHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await b.close(); process.exit(ko.length ? 1 : 0);
