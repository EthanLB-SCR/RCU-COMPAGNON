// e2e_soldes_0412.mjs — 04/12/2026 (Ethan, recette L41 : soldes CP et RTT en direct dans la demande de congé, la RH les saisit comme le compteur d'heures, en jours,
// à chaque paie → « ok sur le principe »). Personnages de démo, rien ne part au serveur.
//  s1  RH → ⏱ Compteurs d'heures → import : colonnes « Solde CP (j) », « Solde RTT (j) » reconnues (une colonne « CP » = code postal est ignorée, rien n'est refusé) ;
//      l'aperçu les montre ; après import : soldes enregistrés (jours, arrêtés à la fin de la navette) ; le tableau a une colonne « Congés »
//  s2  tableau Excel pré-rempli : les 8 premières colonnes inchangées, puis « Solde CP (j) », « Solde RTT (j) » (valeurs arrêtées à la même date)
//  s3  demande de Karim : « Congés payés : 18,5 j au 29/11/2026 (solde saisi par la RH) » → « il resterait 14,5 j » ; 1 j sur le compteur d'heures → 15,5 j ;
//      RTT 4 j sur un solde de 3 j → avertissement ; la demande part
//  s4  ce qui est posé APRÈS la date du solde (absence CP du 02/12) et la demande en attente sont retirés ; une absence AVANT la date ne l'est pas
//  s5  Ethan accorde : la fenêtre de décision montre le solde et ce qu'il reste après la demande
//  s6  console propre
import { chromium } from 'playwright';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { openXlsx } from '../src/xlsx.js';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 }, acceptDownloads: true }); const page = await ctx.newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.accept().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
const wait = ms => page.waitForTimeout(ms);
await page.clock.install({ time: new Date(2026, 11, 1, 8, 30, 0) }); /* mardi 01/12/2026 : navette de novembre finie le dimanche 29/11 */
await page.goto(BASE + '/index.html'); await wait(600);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('trace:wide', '1'); });
await page.evaluate(() => new Promise(r => { try { const q = indexedDB.deleteDatabase('trace-kv'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (e) { r(); } }));
await page.reload(); await wait(1300); { const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await wait(700); }
const as = async id => { await page.evaluate(u => { const T = window.TRACE; T.state.userId = u; T.renderHome(); }, id); await wait(500); };
const goRh = async t => { await page.evaluate(async t => { const w = ms => new Promise(r => setTimeout(r, ms)); document.getElementById('htRh').click(); await w(350); const b = document.querySelector('#eq-app [data-act="x"][data-v="rh|tab|' + t + '"]'); if (b) { b.click(); await w(500); } }, t); };
const set = (sel, v) => page.evaluate(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
const sold = () => page.$eval('#dm-sold', e => e.textContent.replace(/\s+/g, ' '));
const mtxt = () => page.evaluate(() => { const m = document.querySelector('#modal.show'); return m ? m.textContent.replace(/\s+/g, ' ') : ''; });
const closeM = () => page.evaluate(() => { const b = document.querySelector('#modal.show [data-close]'); if (b) b.click(); });
const sign = async id => { const b = await page.locator('#' + id).boundingBox(); if (!b) return false; await page.mouse.move(b.x + 20, b.y + b.height * 0.6); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + 20 + i * (b.width - 40) / 12, b.y + b.height * (0.6 + 0.25 * Math.sin(i))); await page.mouse.up(); return true; };
const demNew = async () => { if (!(await page.$('[data-act="x"][data-v="rh|demnew"]'))) { await page.click('[data-act="x"][data-v="rh|moiconges"]'); await wait(500); } await page.click('[data-act="x"][data-v="rh|demnew"]'); await wait(400); };
// ── s1 : import (Ethan, administrateur : droit RH)
await as('ethan'); await goRh('cpt');
const mois = await page.evaluate(() => (document.querySelector('#eq-app select[data-chg=cptMois]') || {}).value);
await page.evaluate(() => { document.getElementById('cpt-paste').value = ['Soldes SCR fin novembre', 'Nom\tPrénom\tCP\tCompteur (h)\tSolde CP (j)\tSolde RTT (j)', 'B.\tKarim\t35000\t42\t18,5\t3', 'R.\tJulien\t14000\t\t20 j\t'].join('\n'); });
await page.click('#eq-app [data-act=cptimpread]'); await wait(400);
const p1 = await page.evaluate(() => ({ th: [...document.querySelectorAll('#eq-app table.cpt-prev tr:first-child th')].map(x => x.textContent.trim()), rows: [...document.querySelectorAll('#eq-app table.cpt-prev tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.replace(/\s+/g, ' ').trim()).join('|')), bad: [...document.querySelectorAll('#eq-app details.cpt-imp .eq-s')].map(x => x.textContent.trim()).filter(t => /^Ligne/.test(t)), hint: ((document.querySelector('#eq-app details.cpt-imp .hint') || {}).textContent || '') }));
await page.click('#eq-app [data-act=cptimpok]'); await wait(500);
const a1 = await page.evaluate(() => { const g = id => (window.TRACE.reg.all('cpth').find(x => x.id === id) || {}).soldes || {}; const K = g('l:karim'), Ju = g('l:julien');
  return { k: [K.cp && K.cp.j, K.cp && K.cp.at, K.rtt && K.rtt.j, K.recup && K.recup.h], ju: [Ju.cp && Ju.cp.j, !!Ju.rtt, !!Ju.recup], th: [...document.querySelectorAll('#eq-app table.cpt-tab tr:first-child th')].map(x => x.textContent.trim()),
    tab: [...document.querySelectorAll('#eq-app table.cpt-tab tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.replace(/\s+/g, ' ').trim()).join('|')).filter(t => /Karim|Julien/.test(t)) }; });
console.log('s1) import des soldes CP / RTT :', J({ mois, p1, a1 }));
C.s1 = mois === '2026-11' && p1.th.includes('Solde CP') && p1.th.includes('Solde RTT') && p1.bad.length === 0 && p1.rows.length === 2 && p1.rows.some(r => /^3\|Karim B\.\|42 h\|.*\|29\/11\/2026\|18,5 j\|3 j$/.test(r)) && p1.rows.some(r => /^4\|Julien R\.\|—\|.*\|29\/11\/2026\|20 j\|—$/.test(r))
  && /Solde CP \(j\)/.test(p1.hint) && a1.k[0] === 18.5 && a1.k[1] === '2026-11-29' && a1.k[2] === 3 && a1.k[3] === 42 && a1.ju[0] === 20 && !a1.ju[1] && !a1.ju[2]
  && a1.th.includes('Congés') && a1.tab.some(t => /Karim.*CP 18,5 j · RTT 3 j ?au 29\/11\/2026/.test(t)) && a1.tab.some(t => /Julien.*CP 20 j ?au 29\/11\/2026/.test(t));
// ── s2 : tableau Excel pré-rempli
const dlP = page.waitForEvent('download', { timeout: 8000 }).catch(() => null); await page.evaluate(() => [...document.querySelectorAll('#eq-app [data-act=cptxls]')].pop().click()); const dl = await dlP;
let o2 = { name: dl && dl.suggestedFilename() };
if (dl) { const f = path.join(os.tmpdir(), 'soldes_' + process.pid + '.xlsx'); fs.copyFileSync(await dl.path(), f); const wb = await openXlsx(new Uint8Array(fs.readFileSync(f)).buffer); const sh = await wb.sheet(wb.sheets[0].name);
  const row = r => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => sh.at(c, r)); o2.head = row(2); o2.rows = []; for (let r = 3; r <= sh.maxR; r++) { const x = row(r); if (x[1] === 'Karim' || x[1] === 'Julien') o2.rows.push(x); } try { fs.unlinkSync(f); } catch (e) { } }
console.log('s2) tableau Excel :', J(o2));
C.s2 = o2.name === 'Compteurs_heures_2026-11.xlsx' && o2.head && o2.head[0] === 'Nom' && o2.head[3] === 'Compteur (h)' && o2.head[7] === 'Arrêté au' && o2.head[8] === 'Solde CP (j)' && o2.head[9] === 'Solde RTT (j)'
  && o2.rows.some(x => x[1] === 'Karim' && x[8] === 18.5 && x[9] === 3) && o2.rows.some(x => x[1] === 'Julien' && x[8] === 20 && (x[9] === null || x[9] === ''));
// ── s3 : demande de Karim (Compagnon → Mes congés)
await as('karim'); await goRh('abs'); await demNew();
await set('#dm-du', '2026-12-21'); await set('#dm-au', '2026-12-25'); await wait(150);
const o3 = { j: await page.$eval('#dm-j', e => e.value), cp0: await sold() };
await set('#dm-cpt', '1'); await wait(100); o3.cp1 = await sold();
await set('#dm-cpt', '0'); await page.selectOption('#dm-type', 'rtt'); await wait(120); o3.rtt = await sold();
await page.selectOption('#dm-type', 'cp'); await wait(120); await sign('dm-pad'); await page.click('#dm-ok'); await wait(600);
o3.dem = await page.evaluate(() => { const d = window.TRACE.rh.dem().find(r => r.t === 'dem' && r.p === 'l:karim' && r.du === '2026-12-21'); return d ? { type: d.type, jours: d.jours, jCpt: d.jCpt, statut: d.statut } : null; });
console.log('s3) demande de Karim :', J(o3));
C.s3 = o3.j === '4' && /Congés payés : 18,5 j au 29\/11\/2026 \(solde saisi par la RH\)/.test(o3.cp0) && /ta demande en prend 4 j : il resterait 14,5 j/.test(o3.cp0) && !/fiche de paie/.test(o3.cp0)
  && /Ton compteur d'heures : 42 h/.test(o3.cp0) && /ta demande en prend 3 j : il resterait 15,5 j/.test(o3.cp1) && /RTT : 3 j au 29\/11\/2026/.test(o3.rtt) && /⚠ ta demande prend 4 j : 1 j de plus que ton solde/.test(o3.rtt)
  && !!o3.dem && o3.dem.type === 'cp' && o3.dem.jours === 4 && o3.dem.statut === 'demande';
// ── s4 : posé après la date du solde (02-03/12, 2 j) retiré ; posé avant (19-20/11) pas retiré ; la demande en attente (4 j) retirée
await page.evaluate(() => { const T = window.TRACE; T.rh.testSet('rhabs', 'l:karim|s0412a', { p: 'l:karim', pKey: 'l:karim', type: 'cp', du: '2026-12-02', au: '2026-12-03', jours: 2, at: new Date().toISOString(), by: 'test' }); T.rh.testSet('rhabs', 'l:karim|s0412b', { p: 'l:karim', pKey: 'l:karim', type: 'cp', du: '2026-11-19', au: '2026-11-20', jours: 2, at: new Date().toISOString(), by: 'test' }); });
await demNew(); await set('#dm-du', '2027-01-04'); await set('#dm-au', '2027-01-05'); await wait(150); const o4 = await sold(); await closeM(); await wait(300);
console.log('s4) posé depuis, en attente :', J(o4));
C.s4 = /Congés payés : 18,5 j au 29\/11\/2026/.test(o4) && /− 2 j posés depuis − 4 j en attente = 12,5 j disponibles/.test(o4) && /ta demande en prend 2 j : il resterait 10,5 j/.test(o4);
// ── s5 : Ethan ouvre la demande (RH → Absences → demande à traiter)
await as('ethan'); await goRh('abs'); const btn = await page.$('#eq-app [data-dem] [data-act="x"][data-v^="rh|demv|"]'); if (btn) { await btn.click(); await wait(400); }
const o5 = await mtxt(); await closeM(); await wait(200);
console.log('s5) décision :', J(o5.slice(0, 600)));
C.s5 = !!btn && /Congés payés : 18,5 j au 29\/11\/2026/.test(o5) && /− 2 j posés depuis = 16,5 j disponibles/.test(o5) && /après cette demande \(4 j\) : 12,5 j/.test(o5);
console.log('s6) console :', J(logs)); C.s6 = !logs.length;
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close();
