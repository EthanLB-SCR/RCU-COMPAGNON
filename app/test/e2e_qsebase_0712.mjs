// e2e_qsebase_0712.mjs — 07/12/2026 (Ethan : « dans QSE, qu'il y ait bien l'accueil chantier et le PPSPS, que les deux soient signés : c'est la base de chaque chantier »).
// Chantier de démo, PDF fictifs, rien ne part au serveur.
//  b1  QSE : carte « La base de chaque chantier » : ① Accueil chantier (à faire ; le bouton « Faire mon accueil chantier » juste dessous), ② PPSPS « pas au Dossier » (+ 🗂 Dossier)
//  b2  PPSPS déjà au Dossier (d'avant ce lot) : vu par un soudeur → « pas encore à signer », rien de créé ; dès qu'un chef / bureau ouvre QSE, il part à signer TOUT SEUL
//      (07/12 soir, Ethan L31 : plus de « Mettre le PPSPS à signer », plus de « déroulé pendant l'accueil » — c'était contradictoire) : document obligatoire, « Lire et signer »
//  b3  signer le PPSPS (au doigt) : ② « ✓ signé » ; l'accueil reste à faire (deux signatures distinctes)
//  b4  nouvelle version du PPSPS déposée au Dossier : elle est à signer d'office (② « à signer » de nouveau), l'ancienne reste avec ses émargements
//  b5  ③ DICT (07/12 soir, L31) : « pas au Dossier » → une DICT déposée au Dossier (catégorie DT / DICT) : « ✓ à consulter », lien vers la pièce, pas de signature
//  b6  une version retirée exprès (supprimée dans QSE) ne revient pas toute seule
//  b7  console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket|pdf\.js|pdfjs/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.accept().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2200);
const qse = () => page.evaluate(() => { const T = window.TRACE; try { T.tuto.close(null); } catch (e) { } T.state.tab = 'qse'; T.renderAll(); });
const base = () => page.evaluate(() => { const c = document.querySelector('#qse [data-qse-base]'); if (!c) return null; const rows = [...c.querySelectorAll('.qb-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim());
  return { rows, acc: !!document.getElementById('qse-parcours'), btns: [...c.querySelectorAll('[data-qbase]')].map(b => b.dataset.qbase), docs: ((window.TRACE.net.qse || {}).docs || []).filter(d => d.kind === 'ppsps').map(d => ({ id: d.id, req: d.required, sigs: (d.sigs || []).length, src: !!(d.url || d.data) })) }; });
await qse(); await page.waitForTimeout(400);
const b1 = await base(); console.log('b1) base :', J(b1));
C.b1 = !!b1 && /① 🦺 Accueil chantier\s*● à faire/.test(b1.rows[0]) && /② 📄 PPSPS\s*● pas au Dossier/.test(b1.rows[1]) && /③ 📍 DICT\s*● pas au Dossier/.test(b1.rows[2]) && b1.btns.includes('dossier') && b1.acc && !b1.docs.length;
// b2 : PPSPS au Dossier d'avant (posé directement dans la fiche, comme un ancien dépôt)
await page.evaluate(pdf => { const T = window.TRACE; const N = T.net; N.admin = N.admin || { docs: [] }; N.admin.docs = N.admin.docs || []; N.admin.docs.push({ id: 'Dancien1', cat: 'ppsps', name: 'PPSPS_fictif_v1.pdf', size: 300, data: 'data:application/pdf;base64,' + pdf, by: 'Test', at: '2026-11-20T08:00:00Z' }); }, PDF.toString('base64'));
await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'karim'; }); await qse(); await page.waitForTimeout(300); const b2a = await base();
await page.evaluate(() => { const T = window.TRACE; T.state.userId = 'ethan'; }); await qse(); await page.waitForTimeout(400); const b2b = await base();
const b2t = await page.evaluate(() => document.getElementById('qse').textContent);
console.log('b2) à signer tout seul :', J({ b2a, b2b, contradiction: /déroulé pendant l.accueil|Mettre le PPSPS à signer/.test(b2t) }));
C.b2 = /② 📄 PPSPS\s*● pas encore à signer\s*il part à signer dès que le chef ou le bureau ouvre QSE/.test(b2a.rows[1]) && !b2a.docs.length && !b2a.btns.includes('ppnew')
  && b2b.docs.length === 1 && b2b.docs[0].id === 'PPSPS-Dancien1' && b2b.docs[0].req === true && b2b.docs[0].src && /● à signer/.test(b2b.rows[1]) && b2b.btns.includes('pp') && !b2b.btns.includes('ppnew') && !/déroulé pendant l.accueil|Mettre le PPSPS à signer/.test(b2t);
// b3 : signer au doigt
await page.evaluate(() => document.querySelector('#qse [data-qbase="pp"]').click()); await page.waitForTimeout(500);
await page.evaluate(() => document.getElementById('qse-sign').click()); await page.waitForTimeout(400);
await page.evaluate(() => { const n = document.getElementById('sig-name'); if (n && !n.value) n.value = 'Ethan L.'; });
const pad = await page.evaluate(() => { const c = document.getElementById('sig-pad'); const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
await page.mouse.move(pad.x + 30, pad.y + pad.h / 2); await page.mouse.down(); await page.mouse.move(pad.x + pad.w / 2, pad.y + 30, { steps: 6 }); await page.mouse.move(pad.x + pad.w - 30, pad.y + pad.h - 30, { steps: 6 }); await page.mouse.up();
await page.evaluate(() => document.getElementById('sig-ok').click()); await page.waitForTimeout(500);
await page.evaluate(() => { const m = document.getElementById('modal'); const x = m && m.querySelector('[data-close]'); if (x && m.classList.contains('show')) x.click(); }); await page.waitForTimeout(200);
await qse(); await page.waitForTimeout(300); const b3 = await base(); console.log('b3) signé :', J(b3));
C.b3 = b3.docs[0].sigs === 1 && /② 📄 PPSPS\s*✓ signé/.test(b3.rows[1]) && /① 🦺 Accueil chantier\s*● à faire/.test(b3.rows[0]);
// b4 : nouvelle version déposée au Dossier (onglet Dossier, catégorie PPSPS) → à signer d'office
await page.evaluate(() => { const T = window.TRACE; T.state.tab = 'admin'; T.renderAll(); }); await page.waitForTimeout(500);
await page.evaluate(() => { document.getElementById('adm-cat').value = 'ppsps'; });
await page.setInputFiles('#adm-file', { name: 'PPSPS_fictif_v2.pdf', mimeType: 'application/pdf', buffer: PDF }); await page.waitForTimeout(900);
await qse(); await page.waitForTimeout(300); const b4 = await base(); console.log('b4) nouvelle version :', J(b4));
C.b4 = b4.docs.length === 2 && b4.docs[0].sigs === 1 && b4.docs[1].sigs === 0 && b4.docs[1].req === true && /② 📄 PPSPS\s*● à signer/.test(b4.rows[1]) && !b4.btns.includes('ppnew');
// b5 : ③ DICT déposée au Dossier → à consulter, avec le lien
await page.evaluate(() => { const T = window.TRACE; T.state.tab = 'admin'; T.renderAll(); }); await page.waitForTimeout(500);
await page.evaluate(() => { document.getElementById('adm-cat').value = 'dt'; });
await page.setInputFiles('#adm-file', { name: 'DICT_fictive_reseau_eau.pdf', mimeType: 'application/pdf', buffer: PDF }); await page.waitForTimeout(900);
await qse(); await page.waitForTimeout(300); const b5 = await base();
b5.lien = await page.evaluate(() => { const a = document.querySelector('#qse [data-qbase-dict] a[data-qdict]'); return a ? { txt: a.textContent, href: (a.getAttribute('href') || '').slice(0, 30), dl: a.getAttribute('download') || '', target: a.getAttribute('target') } : null; });
console.log('b5) DICT :', J(b5)); C.b5 = /③ 📍 DICT\s*✓ à consulter\s*1 pièce au Dossier · pas de signature/.test(b5.rows[2]) && !!b5.lien && /DICT_fictive_reseau_eau/.test(b5.lien.txt) && /^data:application\/pdf/.test(b5.lien.href) && b5.lien.dl === 'DICT_fictive_reseau_eau.pdf' && b5.docs.length === 2;
// b6 : une version retirée exprès (supprimée dans QSE) ne revient pas
await page.evaluate(() => { const T = window.TRACE; const d = T.net.qse.docs.filter(x => x.kind === 'ppsps').slice(-1)[0]; d.deleted = true; d.upd = new Date().toISOString(); }); await qse(); await page.waitForTimeout(300); const b6 = await base();
b6.all = await page.evaluate(() => window.TRACE.net.qse.docs.filter(x => x.kind === 'ppsps').map(x => ({ id: x.id, del: !!x.deleted })));
console.log('b6) version retirée :', J(b6)); C.b6 = b6.all.length === 2 && !b6.all[0].del && b6.all[1].del && /② 📄 PPSPS\s*✓ signé/.test(b6.rows[1]) && !b6.btns.includes('ppnew');
console.log('b7) console :', J(logs)); C.b7 = !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
