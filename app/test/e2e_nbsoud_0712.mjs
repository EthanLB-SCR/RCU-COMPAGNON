// e2e_nbsoud_0712.mjs — 07/12/2026 (Ethan : « un nombre différent entre le total des soudures du Commerce et l'avancement 263/495 avec le % : le même nombre
// de soudures partout sur un chantier »). Chantier de démo (rien ne part au serveur) ; on y pose des points de bout de ligne (◆, drapeau sst) et un compte serveur gonflé.
//  s1  le chantier ouvert : en-tête « fait/total », Récap (KPI + ligne « le même total partout »), quantitatif (Commerce / Récap) : le MÊME total, sans les points de bout de ligne
//  s2  Récap : les points de bout de ligne comptés à part (n, dont pris) ; le CSV des soudures les garde tous (rien de retiré)
//  s3  accueil (liste) : le chantier ouvert garde le total du plan (et son %), même si le serveur compte plus de lignes (points, soudures hors du plan) ; un plan importé
//      (DWG) jamais ouvert sur l'appareil : le compte du serveur, comme avant, « soudées » plafonné au total
//  s4  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2500);
// des points de bout de ligne (◆) : le dernier joint de 3 lignes, aller et retour ; 2 pris
const pose = await page.evaluate(() => { const T = window.TRACE; const L = Object.values(T.lines).filter(l => l.cond && l.cond.A && l.cond.R).slice(0, 3); let n = 0, pris = 0;
  L.forEach((l, i) => ['A', 'R'].forEach(c => { const cd = l.cond[c]; const j = cd.joints[cd.joints.length - 1]; if (!j) return; j.sst = true; n++; if (i === 0) { j.status = 'soudee'; pris++; } }));
  T.renderAll(); let p2 = 0; Object.values(T.lines).forEach(l => ['A', 'R'].forEach(c => { const cd = l.cond && l.cond[c]; if (cd) cd.joints.forEach(j => { if (j.sst && ['soudee', 'controlee', 'manchonnee'].includes(j.status)) p2++; }); })); return { n, pris: p2 }; }); await page.waitForTimeout(400);
const s1 = await page.evaluate(async () => { const T = window.TRACE; T.state.tab = 'recap'; T.renderAll(); await new Promise(r => setTimeout(r, 400));
  const head = (document.getElementById('shStat') || {}).textContent || ''; const hb = /(\d[\d\s]*)\/(\d[\d\s]*)/.exec(head.replace(/ | /g, ' '));
  const nb = document.querySelector('#recap [data-recap-nb]'); const kpi = [...document.querySelectorAll('#recap .kpi')].map(k => k.textContent.replace(/\s+/g, ' ').trim());
  const q = T.quanti.qty(T.state.siteId); let joints = 0, sst = 0; Object.values(T.lines).forEach(l => ['A', 'R'].forEach(c => { const cd = l.cond && l.cond[c]; if (cd) cd.joints.forEach(j => { joints++; if (j.sst) sst++; }); }));
  return { head, headTot: hb ? +hb[2].replace(/\s/g, '') : null, headDone: hb ? +hb[1].replace(/\s/g, '') : null, recapTot: nb ? +nb.dataset.recapNb : null, nbTxt: nb ? nb.textContent : '', kpiSoud: (kpi.find(t => /soudures$/.test(t)) || ''), quanti: q && q.tot ? q.tot.soud : null, joints, sst }; });
console.log('s1) totaux :', J(s1));
const attendu = s1.joints - s1.sst;
C.s1 = s1.sst === pose.n && s1.headTot === attendu && s1.recapTot === attendu && s1.quanti === attendu && parseInt(s1.kpiSoud.replace(/[\s\u202f\u00a0]/g, ''), 10) === attendu;
// s2 : à part dans le Récap ; le CSV garde tout
const dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null); await page.evaluate(() => document.getElementById('csvWelds').click()); const d = await dl;
let csvN = -1; if (d) { const p = await d.path(); const fs = await import('node:fs'); const t = fs.readFileSync(p, 'utf8'); csvN = t.trim().split(/\r?\n/).length - 1; }
console.log('s2) à part + CSV :', J({ txt: s1.nbTxt, csvN, joints: s1.joints, pose }));
C.s2 = new RegExp('points de bout de ligne[^:]*: ' + pose.n + ', dont ' + pose.pris + ' pris').test(s1.nbTxt.replace(/\s+/g, ' ')) && csvN === s1.joints;
// s3 : accueil — serveur gonflé
const s3 = await page.evaluate(async attendu => { const T = window.TRACE; T.state.homeStats = { bain: { total: attendu + 40, soud: attendu + 30, manch: 0 }, saintlo: { total: 5000, soud: 4000, manch: 0 } };
  document.getElementById('btnHome').click(); await new Promise(r => setTimeout(r, 500)); document.getElementById('htSites').click(); await new Promise(r => setTimeout(r, 300)); document.getElementById('htList').click(); await new Promise(r => setTimeout(r, 600));
  const card = id => { const c = document.querySelector('.siteCard[data-open="' + id + '"]'); return c ? c.textContent.replace(/\s+/g, ' ') : ''; };
  return { bain: card('bain'), saintlo: card('saintlo') }; }, attendu);
console.log('s3) accueil :', J(s3));
const nbOf = t => { const m = /(\d[\d\s]*) soudures/.exec(t.replace(/ | /g, ' ')); return m ? +m[1].replace(/\s/g, '') : null; };
const pctOf = t => { const m = /(\d+) % soudé/.exec(t); return m ? +m[1] : null; };
C.s3 = nbOf(s3.bain) === attendu && nbOf(s3.saintlo) === 5000 && pctOf(s3.saintlo) === 80 && pctOf(s3.bain) === Math.round(100 * s1.headDone / attendu); /* plan importé (DWG) jamais ouvert : le compte du serveur, comme avant ; « soudées » plafonné */
console.log('s4) console :', J(logs)); C.s4 = !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
