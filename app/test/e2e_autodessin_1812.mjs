// e2e_autodessin_1812.mjs — 18/12/2026 (Ethan : « Il y avait l'option importer DXF et ça dessine seul ? sauf que quand on fait je ne peux pas modifier derrière,
// ça doit coexister, pas l'un ou l'autre : pouvoir tenter le dessin automatique, contrôler, et si c'est foiré tout enlever pour partir sur le dessin manuel,
// parce que je doute de la lecture de tous les DN ») — 🪄 Dessin auto dans Tracé Concepteur, sur un plan DXF FICTIF écrit par le test.
//  a1 import du DXF → invitation « Essayer le dessin auto » → fenêtre : calques aller / retour cochés
//  a2 essai : 14 lignes normales (1 + 13 antennes) marquées auto, pièces calculées, encadré 🪄, halos et étiquettes ⚠ sur le plan
//  a3 DN : 3 douteux avec leur raison (pas d'étiquette, contradictoires, hors catalogue), les autres lus ; côté aller repris du plan
//  a4 contrôle : DN corrigé dans l'encadré → plus signalé ; ✓ garder une ligne ; fiche de la ligne (🪄) ; onglet Lignes (badge) ; avertissement à l'enregistrement
//  a5 coexistence : antenne tracée à la main sur une ligne auto → 🗑 Tout enlever (2 clics) : les lignes auto partent, la ligne gardée et l'antenne à la main restent
//  a6 Ctrl+Z remet l'essai ; ↻ Relancer remplace l'essai : la ligne gardée n'est pas refaite, l'antenne à la main se raccroche
//  a7 ✓ Tout garder (2 clics avec des doutes) : plus aucune ligne auto, encadré fermé
//  a8 après F5, DXF plus en mémoire : 🪄 demande le fichier, le relit, la fenêtre s'ouvre
//  a9 aucune erreur de page
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
const BASE = process.env.BASE || 'http://localhost:8826';
const X0 = 300000, Y0 = 6700000, B = 80, N = 12, Wd = N * B, yA = Y0 + 5 * B;
function planFictif() {
  const f = v => (+v).toFixed(3); const E = [];
  const line = (lay, x1, y1, x2, y2) => E.push('0', 'LINE', '8', lay, '10', f(x1), '20', f(y1), '30', '0', '11', f(x2), '21', f(y2), '31', '0');
  const poly = (lay, pts, closed) => { E.push('0', 'LWPOLYLINE', '8', lay, '90', String(pts.length), '70', closed ? '1' : '0'); pts.forEach(([x, y]) => E.push('10', f(x), '20', f(y))); };
  const text = (lay, x, y, h, t) => E.push('0', 'TEXT', '8', lay, '10', f(x), '20', f(y), '30', '0', '40', f(h), '1', t);
  for (let i = 0; i <= N; i++) { const c = i * B; for (let k = 0; k < N; k++) { const a = k * B + 6, b = (k + 1) * B - 6; line('VOIRIE_BORDURE', X0 + a, Y0 + c - 6, X0 + b, Y0 + c - 6); line('VOIRIE_BORDURE', X0 + a, Y0 + c + 6, X0 + b, Y0 + c + 6); line('VOIRIE_BORDURE', X0 + c - 6, Y0 + a, X0 + c - 6, Y0 + b); line('VOIRIE_BORDURE', X0 + c + 6, Y0 + a, X0 + c + 6, Y0 + b); }
    text('TEXTE_RUES', X0 + Wd / 2, Y0 + c + 1, 3, 'Rue fictive ' + (i + 1)); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = X0 + i * B + 6, y = Y0 + j * B + 6, s = B - 12; poly('BATI', [[x + 3, y + 3], [x + s / 2, y + 3], [x + s / 2, y + s / 2], [x + 3, y + s / 2]], true); }
  const tube = (pts, dn) => { poly('RCU_PROJET_ALLER', pts, false); poly('RCU_PROJET_RETOUR', pts.map(([x, y]) => [x + 0.5, y + 0.5]), false); const [a, b] = pts; if (dn) text('RCU_TEXTE', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.2, 1, 'DN' + dn); };
  tube([[X0 + B, yA], [X0 + Wd - B, yA]], 200);
  for (let i = 1; i < N - 1; i++) { const xa = X0 + i * B + B / 2, sg = i % 2 ? 1 : -1; tube([[xa, yA], [xa, yA + sg * B * 0.8], [xa + (i % 3) * 8, yA + sg * B * 1.6]], i % 2 ? 80 : 65); }
  tube([[X0 + 160, yA], [X0 + 160, yA + 40]], null);                                                     // sans étiquette
  tube([[X0 + 240, yA], [X0 + 240, yA - 50]], null); [15, 30, 45].forEach((d, k) => text('RCU_TEXTE', X0 + 241.2, yA - d, 1, k === 1 ? 'DN80' : 'DN65')); // contradictoires
  tube([[X0 + 320, yA], [X0 + 320, yA + 40]], null); text('RCU_TEXTE', X0 + 321.2, yA + 20, 1, 'DN110');   // hors catalogue
  const file = join(tmpdir(), 'trace_e2e_autodessin.dxf');
  writeFileSync(file, ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...E, '0', 'ENDSEC', '0', 'EOF'].join('\n')); return file;
}
const FILE = planFictif();
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); const logs = [];
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message.slice(0, 300))); page.on('dialog', d => { logs.push('DIALOG: ' + d.message().slice(0, 200)); d.accept(); });
const C = {}; const ok = (k, c, m) => { C[k] = C[k] === undefined ? !!c : (C[k] && !!c); console.log(c ? 'ok' : 'ÉCHEC', k, m || ''); };
const S = () => page.evaluate(() => { const st = window.MAQ.state; return { n: st.lines.length, auto: st.lines.filter(l => l.auto).length, ids: st.lines.map(l => l.id), lines: st.lines.map(l => ({ id: l.id, name: l.name, dn: l.dn, auto: !!l.auto, open: window.MAQ.auto.doubts(l).length, parent: l.parent ? l.parent.line : null, startType: l.startType || null, inv: l.inv, len: Math.round(l.pts.reduce((s, p, i, a) => i ? s + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0, 0)) })) }; });
await page.goto(BASE + '/traceur.html'); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('trace-kv'); }); await page.reload(); await page.waitForTimeout(600);
await page.evaluate(() => { const t = document.querySelector('#tutoSkip,#tutoClose,.tuto [data-close]'); if (t) t.click(); });
// a1 import + invitation
await page.setInputFiles('#bgAdd', FILE);
await page.waitForFunction(() => { const b = window.MAQ.state.bg; const P = b && b.plans && b.plans[0]; return P && P.drawing && P.drawing.length && !document.querySelector('#prog'); }, null, { timeout: 60000 });
await page.waitForSelector('#autoInvite', { timeout: 5000 }).catch(() => {});
const inv = await page.evaluate(() => { const d = document.querySelector('#autoInvite'); return d ? d.textContent : ''; });
await page.screenshot({ path: new URL('./e2e_autodessin_invite.png', import.meta.url).pathname });
ok('a1', /Réseau repéré/.test(inv) && /RCU_PROJET_ALLER/.test(inv), 'invitation : ' + inv.slice(0, 90));
await page.click('#autoInvite [data-ab="invGo"]'); await page.waitForSelector('#autoGo', { timeout: 5000 });
const opt = await page.evaluate(() => [...document.querySelectorAll('#modalBody .autoLay')].map(c => { const tr = c.closest('tr'); return [tr.children[1].textContent, tr.querySelector('select').value, c.checked]; }));
ok('a1', opt.some(r => /ALLER/.test(r[0]) && r[1] === 'A' && r[2]) && opt.some(r => /RETOUR/.test(r[0]) && r[1] === 'R' && r[2]) && !opt.some(r => /VOIRIE|BATI/.test(r[0]) && r[2]), 'fenêtre : aller + retour cochés, le reste non : ' + JSON.stringify(opt));
await page.screenshot({ path: new URL('./e2e_autodessin_fenetre.png', import.meta.url).pathname });
// a2 essai
await page.click('#autoGo'); await page.waitForFunction(() => window.MAQ.state.lines.length > 0, null, { timeout: 30000 }); await page.waitForTimeout(500);
let s = await S(); const main = s.lines.find(l => !l.parent && l.len > 700);
const box = await page.evaluate(() => { const b = document.querySelector('#autoBox'); return b ? { rows: b.querySelectorAll('.abRow').length, open: b.querySelectorAll('.abRow.open').length, txt: b.querySelector('.abSum') ? b.querySelector('.abSum').textContent : '' } : null; });
const svgc = await page.evaluate(() => ({ halo: document.querySelectorAll('#net .autoUnder path').length, tags: document.querySelectorAll('#net .autoTags g').length, built: Object.keys(window.MAQ.state.built).length, pieces: Object.values(window.MAQ.state.built).reduce((n, B) => n + B.A.pieces.length + B.R.pieces.length, 0) }));
console.log('essai', JSON.stringify({ n: s.n, auto: s.auto, box, svgc }));
ok('a2', s.n === 14 && s.auto === 14 && main && main.dn === 200, `14 lignes auto, principale DN200 : ${s.n} / ${s.auto}`);
ok('a2', s.lines.filter(l => l.parent === (main && main.id)).length === 13, '13 antennes accrochées à la principale');
ok('a2', svgc.built === 14 && svgc.pieces > 100, `pièces calculées comme pour des lignes à la main : ${svgc.pieces}`);
ok('a2', box && box.rows === 14 && /14 lignes/.test(box.txt), 'encadré 🪄 : une ligne par tracé : ' + JSON.stringify(box));
ok('a2', svgc.halo === 14 && svgc.tags === 3, `halos (14) et étiquettes ⚠ (3) sur le plan : ${svgc.halo} / ${svgc.tags}`);
await page.screenshot({ path: new URL('./e2e_autodessin_essai.png', import.meta.url).pathname });
// a3 DN douteux + côté aller
const why = await page.evaluate(() => window.MAQ.state.lines.filter(l => window.MAQ.auto.doubts(l).length).map(l => ({ id: l.id, dn: l.dn, why: window.MAQ.auto.doubts(l) })));
console.log('doutes', JSON.stringify(why));
ok('a3', why.length === 3 && why.some(w => w.dn === 200 && /ligne mère/.test(w.why.join())) && why.some(w => w.dn === 65 && /contradictoires/.test(w.why.join())) && why.some(w => w.dn === 100 && /catalogue/.test(w.why.join())), '3 doutes : sans étiquette (DN200 de la mère), contradictoires (DN65), DN110 → 100');
ok('a3', s.lines.filter(l => l.parent && !why.some(w => w.id === l.id)).every(l => l.dn === 80 || l.dn === 65), 'les 10 antennes étiquetées : DN80 / DN65 lus');
const side = await page.evaluate(({ y1, yA }) => { const st = window.MAQ.state; const m = st.lines.find(l => !l.parent && l.pts.length >= 2); const B = st.built[m.id]; const ax = m.pts[0][1]; const ay = B.A.pts[Math.floor(B.A.pts.length / 2)][1]; const yAller = y1 - yA; return { axe: ax, aller: ay, dxfAller: yAller, same: Math.sign(ay - ax) === Math.sign(yAller - ax) }; }, { y1: await page.evaluate(() => window.MAQ.state.bg.plans[0].origin.y1), yA });
ok('a3', side.same, 'conduite aller dessinée du côté de l\'aller du plan : ' + JSON.stringify(side));
// a4 contrôle
const wDn = why.find(w => /contradictoires/.test(w.why.join()));
await page.selectOption(`#autoBox select[data-abdn="${wDn.id}"]`, '80'); await page.waitForTimeout(300);
s = await S(); let L = s.lines.find(l => l.id === wDn.id);
let open = await page.evaluate(() => document.querySelectorAll('#autoBox .abRow.open').length);
ok('a4', L.dn === 80 && L.open === 0 && open === 2, `DN corrigé (DN80) : plus signalé, 2 à vérifier : ${L.dn} / ${open}`);
const keepId = s.lines.find(l => l.parent && !why.some(w => w.id === l.id)).id;
await page.click(`#autoBox [data-ab="focus"][data-id="${keepId}"]`); await page.waitForTimeout(300);
const fiche = await page.evaluate(() => { const c = document.querySelector('#panel .autoCard'); return c ? c.textContent : ''; });
ok('a4', /Ligne du dessin auto/.test(fiche) && /Garder/.test(fiche), 'fiche de la ligne : encart 🪄 avec ✓ Garder / ✕ Enlever');
await page.click(`#autoBox [data-ab="keep"][data-id="${keepId}"]`); await page.waitForTimeout(300);
s = await S(); ok('a4', !s.lines.find(l => l.id === keepId).auto && s.auto === 13, `✓ garder : la ligne n'est plus auto (${s.auto} restent)`);
await page.evaluate(() => { window.MAQ.state.tab = 'lignes'; document.querySelector('.tabs button[data-tab="lignes"]').click(); });
const badges = await page.evaluate(() => [...document.querySelectorAll('#panel tr')].filter(tr => /🪄/.test(tr.textContent)).length);
ok('a4', badges === 13, `onglet Lignes : 🪄 sur les 13 lignes auto (${badges})`);
await page.click('#bSave'); await page.waitForSelector('#svCancel', { timeout: 5000 });
const sv = await page.evaluate(() => document.querySelector('#modalBody').textContent);
ok('a4', /13 lignes du dessin auto pas encore gardées/.test(sv) && /2 à vérifier/.test(sv), 'enregistrer : avertissement « 13 lignes … dont 2 à vérifier »');
await page.click('#svCancel'); await page.waitForTimeout(200);
// a5 coexistence : antenne « tracée à la main » sur une ligne auto, puis 🗑 Tout enlever
const autoPar = s.lines.find(l => l.auto && l.parent && l.len > 100);
await page.evaluate(id => { const st = window.MAQ.state; const p = st.lines.find(l => l.id === id); const q = p.pts[1]; const nid = 'L' + (st.seq++); st.lines.push({ id: nid, name: 'Antenne ' + nid + ' (main)', dn: 50, bar: 12, pts: [[q[0], q[1]], [q[0] + 25, q[1]]], specials: [], inv: true, parent: { line: id, m: Math.hypot(q[0] - p.pts[0][0], q[1] - p.pts[0][1]), side: 1 } }); window.MAQ.rebuild(); }, autoPar.id);
s = await S(); const manId = s.lines[s.lines.length - 1].id; const n0 = s.n;
await page.click('#autoBox [data-ab="dropAll"]'); await page.waitForTimeout(150);
const armed = await page.evaluate(() => document.querySelector('#autoBox [data-ab="dropAll"]').textContent);
s = await S(); ok('a5', /Confirmer/.test(armed) && s.n === n0, '1er clic : demande de confirmation, rien d\'enlevé : ' + armed);
await page.click('#autoBox [data-ab="dropAll"]'); await page.waitForTimeout(400);
s = await S(); const man = s.lines.find(l => l.id === manId);
ok('a5', s.auto === 0 && s.n === 2 && s.lines.some(l => l.id === keepId) && man && man.parent === null && man.startType === 'libre', `2e clic : lignes auto enlevées ; gardée + antenne à la main restent (détachée, départ libre) : ${JSON.stringify(s.lines.map(l => [l.id, l.parent, l.startType]))}`);
ok('a5', !(await page.$('#autoBox')), 'encadré fermé quand il n\'y a plus de ligne auto');
// a6 annuler puis relancer
await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
s = await S(); ok('a6', s.auto === 13 && s.lines.find(l => l.id === manId).parent === autoPar.id, `Ctrl+Z : l'essai revient (13 auto), l'antenne à la main raccrochée : ${s.auto}`);
await page.click('#autoBox [data-ab="rerun"]'); await page.waitForSelector('#autoGo', { timeout: 5000 });
const warnPrev = await page.evaluate(() => document.querySelector('#modalBody').textContent);
await page.click('#autoGo'); await page.waitForTimeout(800);
s = await S(); const man2 = s.lines.find(l => l.id === manId); const kept = s.lines.find(l => l.id === keepId);
const dup = s.lines.filter(l => l.auto && Math.abs(l.len - kept.len) < 2 && l.parent && !l.open).length;
console.log('relance', JSON.stringify({ n: s.n, auto: s.auto, man2, rep: await page.evaluate(() => document.querySelector('#hint').textContent) }));
ok('a6', /sera remplacé/.test(warnPrev) && s.auto === 13 && s.n === 15, `↻ Relancer : l'essai est remplacé (13 auto + gardée + antenne à la main = 15) : ${s.n}`);
ok('a6', man2 && man2.parent && s.lines.find(l => l.id === man2.parent).auto && !man2.startType, 'l\'antenne à la main se raccroche à la ligne du nouvel essai : ' + JSON.stringify(man2));
ok('a6', /déjà dessinée/.test(await page.evaluate(() => document.querySelector('#hint').textContent)), 'la ligne gardée n\'est pas refaite (« déjà dessinée »)');
// a7 tout garder
await page.click('#autoBox [data-ab="keepAll"]'); await page.waitForTimeout(150);
const armK = await page.evaluate(() => document.querySelector('#autoBox [data-ab="keepAll"]').textContent);
await page.click('#autoBox [data-ab="keepAll"]'); await page.waitForTimeout(400);
s = await S(); ok('a7', /Garder malgré 3 à vérifier/.test(armK) && s.auto === 0 && s.n === 15 && !(await page.$('#autoBox')), `✓ Tout garder (2 clics, 3 doutes) : 15 lignes normales : ${armK} / ${s.auto}`);
await page.screenshot({ path: new URL('./e2e_autodessin_garde.png', import.meta.url).pathname });
// a8 après F5 : DXF à relire
await page.reload(); await page.waitForTimeout(2500);
await page.waitForFunction(() => { const b = window.MAQ.state.bg; return b && b.plans && b.plans[0] && b.plans[0].drawing && b.plans[0].drawing.length; }, null, { timeout: 30000 }).catch(() => {});
await page.evaluate(() => window.MAQ.auto.open(window.MAQ.state.bg.plans[0]));
const ask = await page.evaluate(() => !!document.querySelector('#autoFile') && document.querySelector('#modalBody').textContent);
await page.setInputFiles('#autoFile', FILE); await page.waitForSelector('#autoGo', { timeout: 30000 }).catch(() => {});
const reopened = await page.evaluate(() => !!document.querySelector('#autoGo') && document.querySelectorAll('#modalBody .autoLay').length);
ok('a8', /plus en mémoire/.test(ask || '') && reopened >= 2, `F5 : 🪄 demande le fichier, le relit, la fenêtre s'ouvre (${reopened} calques)`);
await page.click('#autoCancel').catch(() => {});
// a9
console.log(logs); ok('a9', !logs.some(l => /PAGEERROR/.test(l)), 'aucune erreur de page');
await browser.close();
const ko = Object.entries(C).filter(([k, v]) => !v).map(([k]) => k);
console.log(Object.entries(C).map(([k, v]) => k + (v ? ' ✓' : ' ✗')).join('  '));
console.log(ko.length ? 'ÉCHECS : ' + ko.join(', ') : 'TOUT VERT');
process.exit(ko.length ? 1 : 0);
