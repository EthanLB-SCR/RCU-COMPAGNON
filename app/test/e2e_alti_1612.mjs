// e2e_alti_1612.mjs — 16/12/2026 (lot H, Ethan : « jusque-là on est qu'en 2D ; la possibilité de voir les altimétries en 3D aussi… pour des lyres verticales
// par exemple, et qu'en 2D on voie quelque chose qui dit qu'il se passe quelque chose côté altimétrie »). Réseau FICTIF, rien ne part au serveur.
//  h1  Concepteur : « ＋ Pièce → Lyre verticale » : valeurs par défaut au DN (H = 2 jambes, W = 2 jambes + chute), centrée sur le clic ; H 2,5 m vers le bas →
//      4 coudes 90° en élévation par conduite, tube + 2 × H, jambes / dos comptés (manchette sur les jambes), soudures à leur cote, polyligne 3D (−2,5 m), PK en plan
//  h2  repères ⇅ violets sur le plan : lyre, remontée, drapeau (début / fin), purge — avec leur texte
//  h3  clic sur le repère de la lyre → vue 3D centrée sur la lyre (à sa cote, sous le terrain), relief ×3 par défaut, ×10, Côté (de profil), Dessus, tourner (glisser),
//      zoom (molette), ✕ ferme
//  h4  🧊 (colonne de zoom) → vue 3D du réseau ; Échap ferme
//  h5  fiche d'un coude de la lyre : sens / H / W / PK modifiables (Appliquer) ; la fiche de la ligne liste la lyre (✎ ✕) ; la fiche d'une soudure de la jambe donne sa cote
//  h6  ligne retournée : la lyre reste au même endroit du plan ; supprimer la lyre (fiche) → plus de repère
//  h7  enregistrer → l'appli : repères ⇅ sur le plan du chantier + légende, 🧊 3D (polyligne 3D exportée), toucher un repère → 3D centrée ; fiche soudure : « ⇅ −3 m … (lyre verticale) » ;
//      quantitatif : la lyre verticale compte pour une lyre ; console propre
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
  S.lines = [{ id: 'L1', name: 'Ligne fictive lyre', dn: 100, bar: 12, inv: false, pts: [[0, 0], [120, 0]], specials: [], parent: null, startType: 'sousstation', riserStart: true, endType: 'kit' },
    { id: 'L2', name: 'Ligne fictive drapeau', dn: 100, bar: 12, inv: false, pts: [[0, 40], [100, 40]], specials: [{ id: 'pv1', type: 'tee', vert: 'up', pvKind: 'purge', m: 70, dnb: 25 }], drapeaux: [{ id: 'dp1', m0: 20, m1: 50, top: 'A', angle: 15 }], parent: null, endType: 'kit' }];
  S.seq = 3; window.MAQ.setMode('select'); S.view = { k: 6, tx: 150, ty: 320 }; window.MAQ.applyView(); window.MAQ.rebuild(); });
const built = id => page.evaluate(id => { const B = window.MAQ.state.built[id]; const o = {}; ['A', 'R'].forEach(c => { const cd = B[c];
  o[c] = { lv: cd.pieces.filter(p => p.lyreV).map(p => ({ k: p.lyreV.k, plane: p.plane, a: p.angle, mc: +p.mc.toFixed(2) })), sumL: +cd.pieces.reduce((s, p) => s + (p.L || 0), 0).toFixed(2), lvT: cd.pieces.filter(p => p.lv).map(p => p.lv.part + ':' + (+p.L).toFixed(2) + (p.manchette ? 'M' : '')),
    wz: cd.welds.filter(w => w.z != null && w.z < 0).map(w => +w.z.toFixed(2)), wzPK: cd.welds.filter(w => w.z != null && w.z < 0).map(w => +w.m.toFixed(2)), zmin: cd.p3 ? Math.min(...cd.p3.map(q => q[2])) : null, zmax: cd.p3 ? Math.max(...cd.p3.map(q => q[2])) : null, lyresV: cd.lyresV || null,
    err: cd.notes.filter(n => n.kind === 'err').map(n => n.txt) }; }); return o; }, id);
// h1 : la fenêtre d'ajout
await page.evaluate(() => { window.MAQ.state.sel = { kind: 'line', id: 'L1' }; window.MAQ.openAddModal('L1', 60); }); await W(200);
await page.evaluate(() => { const s = document.getElementById('addType'); s.value = 'lyreV'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await W(150);
const f1 = await page.evaluate(() => ({ opt: !!document.querySelector('#addType option[value="lyreV"]'), H: document.getElementById('addLvH') && +document.getElementById('addLvH').value, Wd: document.getElementById('addLvW') && +document.getElementById('addLvW').value, m: +document.getElementById('addM').value, pos: [...document.getElementById('addPos').options].map(o => o.textContent), dir: document.getElementById('addLvDir') && [...document.getElementById('addLvDir').options].map(o => o.value), aide: (document.getElementById('addExtra') || {}).textContent || '' }));
await page.evaluate(() => { const h = document.getElementById('addLvH'); h.value = '2.5'; h.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('addLvDir').value = 'down'; document.getElementById('addOk').click(); }); await W(400);
const sp1 = await page.evaluate(() => JSON.parse(JSON.stringify((window.MAQ.state.lines[0].specials || []).filter(s => s.type === 'lyreV'))));
const b1 = await built('L1');
console.log('h1) lyre verticale :', J({ f1, sp1, b1 }));
C.h1 = f1.opt && f1.H === 2 && f1.Wd === 3 && Math.abs(f1.m - 58.5) < 0.01 && f1.pos.length === 2 && /centr(é|ée) sur le PK cliqué/.test(f1.pos[0]) && J(f1.dir) === J(['down', 'up']) && /4 coudes 90° DN100/.test(f1.aide)
  && sp1.length === 1 && Math.abs(sp1[0].m - 58.5) < 0.01 && sp1[0].W === 3 && sp1[0].H === 2.5 && sp1[0].dir === 'down'
  && ['A', 'R'].every(c => b1[c].lv.length === 4 && b1[c].lv.every(x => x.plane === 'V' && x.a === 90) && J(b1[c].lv.map(x => x.k)) === J([1, 2, 3, 4]) && Math.abs(b1[c].sumL - (120 + 5 + 2)) < 0.02
    && J(b1[c].lvT) === J(['jambe:0.50M', 'dos:1.00', 'jambe:0.50M']) && b1[c].wz.length === 6 && Math.min(...b1[c].wz) === -2.5 && b1[c].wzPK.every(m => m >= 58.4 && m <= 61.6)
    && b1[c].zmin === -2.5 && b1[c].zmax === 1 && b1[c].lyresV && b1[c].lyresV.length === 1 && !b1[c].err.length);
// h2 : repères ⇅ sur le plan
const r2 = await page.evaluate(() => [...document.querySelectorAll('#svg g.alti')].map(g => ({ l: g.dataset.line, k: g.dataset.kind, t: (g.querySelector('title') || {}).textContent || '' })));
console.log('h2) repères ⇅ :', J(r2));
const kinds = r2.map(x => x.l + ':' + x.k).sort();
C.h2 = J(kinds) === J(['L1:lyreV', 'L1:riser', 'L2:drap', 'L2:drap', 'L2:pv'].sort()) && r2.some(x => /Lyre verticale : la conduite descend de 2,5 m, 3 m au fond — clic : vue 3D/.test(x.t) /* 23/12 : vue de côté */) && r2.some(x => /drapeau : l'aller passe dessus/.test(x.t)) && r2.some(x => /purge ▲/.test(x.t)) && r2.some(x => /remontée ↑/.test(x.t))
  && await page.evaluate(() => /⇅ altimétrie/.test(document.querySelector('.legend').textContent));
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti_plan2d.png' });
// h3 : clic sur le repère de la lyre → vue 3D
const pos = await page.evaluate(() => { const g = document.querySelector('#svg g.alti[data-kind="lyreV"]'); const t = g.querySelector('.lyH') || g.querySelector('text'); const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await page.mouse.click(pos[0], pos[1]); await W(500);
const e3 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), st: window.__vue3d && window.__vue3d.etat(), info: (document.querySelector('.v3d .v3i') || {}).textContent || '', titre: (document.querySelector('.v3d .v3t') || {}).textContent || '' }));
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti_3d_biais.png' });
const clickB = async sel => { await page.click('.v3d ' + sel); await W(250); return page.evaluate(() => window.__vue3d.etat()); };
const x10 = await clickB('button[data-x="10"]'); const cote = await clickB('button[data-v="cote"]');
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti_3d_cote.png' });
const dessus = await clickB('button[data-v="dessus"]');
const bx = await page.evaluate(() => { const r = document.querySelector('.v3d svg').getBoundingClientRect(); return [r.left + r.width * 0.82, r.top + r.height * 0.2]; }); /* 17/12 : loin de la lyre sélectionnée (ses poignées se tirent) */
await page.mouse.move(bx[0], bx[1]); await page.mouse.down(); await page.mouse.move(bx[0] + 80, bx[1] - 60, { steps: 6 }); await page.mouse.up(); await W(200);
const tourne = await page.evaluate(() => window.__vue3d.etat());
await page.mouse.move(bx[0], bx[1]); await page.mouse.wheel(0, -300); await W(250); const zoom = await page.evaluate(() => window.__vue3d.etat());
await page.click('.v3d button[data-a="fermer"]'); await W(250); const ferme = await page.evaluate(() => !document.querySelector('.v3d'));
console.log('h3) vue 3D :', J({ e3: { open: e3.open, n: e3.st && e3.st.n, ex: e3.st && e3.st.ex, vue: e3.st && e3.st.vue, C: e3.st && e3.st.C, info: e3.info.slice(0, 160), titre: e3.titre }, x10: x10.ex, cote: [cote.vue, +cote.pitch.toFixed(3)], dessus: [dessus.vue, +dessus.pitch.toFixed(3)], tourne: [+tourne.yaw.toFixed(3), +tourne.pitch.toFixed(3)], zoom: [+dessus.s.toFixed(2), +zoom.s.toFixed(2)], ferme }));
C.h3 = e3.open && e3.st.n.reps === 5 && e3.st.n.segs > 8 && e3.st.ex === 3 && e3.st.vue === 'biais' && Math.abs(e3.st.C[0] - 60) < 1.5 && Math.abs(e3.st.C[1]) < 1.5 && e3.st.C[2] < -2 && e3.st.C[2] > -4
  && /Relief ×3/.test(e3.info) && /terrain naturel, conduites à 1,2 m/.test(e3.info) && /Vue 3D/.test(e3.titre)
  && x10.ex === 10 && cote.vue === 'cote' && cote.pitch < 0.2 && dessus.vue === 'dessus' && Math.abs(dessus.pitch - Math.PI / 2) < 1e-6 && (Math.abs(tourne.yaw - dessus.yaw) > 0.3 || Math.abs(tourne.pitch - dessus.pitch) > 0.3) && zoom.s > dessus.s * 1.1 && ferme;
// h4 : bouton 🧊 → vue du réseau ; Échap ferme
await page.click('#z3d'); await W(400); const o4 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), st: window.__vue3d.etat() }));
await page.keyboard.press('Escape'); await W(250); const f4 = await page.evaluate(() => !document.querySelector('.v3d'));
console.log('h4) 🧊 :', J({ open: o4.open, n: o4.st.n, f4 }));
C.h4 = o4.open && o4.st.n.segs > 8 && o4.st.n.reps === 5 && f4;
// h5 : fiche d'un coude de la lyre (modifier) ; fiche de la ligne ; fiche d'une soudure de la jambe
const pid = await page.evaluate(() => window.MAQ.state.built.L1.A.pieces.find(p => p.lyreV && p.lyreV.k === 2).id);
await page.evaluate(pid => { const S = window.MAQ.state; S.sel = { kind: 'piece', line: 'L1', cond: 'A', id: pid }; S.tab = 'sel'; window.MAQ.rebuild(); }, pid); await W(250);
const card = await page.evaluate(() => ({ t: (document.getElementById('panel').textContent || '').replace(/\s+/g, ' ').slice(0, 400), h: !!document.getElementById('lvH'), gen: [...document.querySelectorAll('#panel [data-act="delSpecial"]')].map(b => b.textContent) }));
await page.evaluate(() => { document.getElementById('lvH').value = '3'; document.getElementById('lvW').value = '4'; document.querySelector('#panel [data-act="lvSet"]').click(); }); await W(400);
const sp5 = await page.evaluate(() => JSON.parse(JSON.stringify(window.MAQ.state.lines[0].specials.find(s => s.type === 'lyreV')))); const b5 = await built('L1');
await page.evaluate(() => { const S = window.MAQ.state; S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; window.MAQ.rebuild(); }); await W(250);
const ligne = await page.evaluate(() => { const rows = [...document.querySelectorAll('#panel table tr')].map(r => r.textContent.replace(/\s+/g, ' ')); return { rows: rows.filter(r => /lyre verticale/.test(r)), ed: !!document.querySelector('#panel [data-act="lvEdit"]') }; });
const wid = await page.evaluate(() => window.MAQ.state.built.L1.A.welds.find(w => w.z != null && w.z < -2.9).id);
await page.evaluate(wid => { const S = window.MAQ.state; S.sel = { kind: 'weld', id: wid }; S.tab = 'sel'; window.MAQ.rebuild(); }, wid); await W(200);
const wcard = await page.evaluate(() => (document.getElementById('panel').textContent || '').replace(/\s+/g, ' '));
console.log('h5) fiches :', J({ card, sp5, b5A: b5.A, ligne, wcard: (wcard.match(/⇅ cote[^)]*\)/) || [''])[0] }));
C.h5 = /Lyre verticale — coude 2\/4/.test(card.t) && card.h && card.gen.every(t => /Supprimer la lyre/.test(t)) && card.gen.length === 1 && sp5.H === 3 && sp5.W === 4 && Math.abs(sp5.m - 58.5) < 0.01
  && Math.abs(b5.A.sumL - (120 + 6 + 2)) < 0.02 && b5.A.zmin === -3 && ligne.rows.length === 1 && /vers le bas ↓ 3 m · largeur 4 m/.test(ligne.rows[0]) && ligne.ed && /⇅ cote -3 m par rapport à la conduite \(altimétrie\)/.test(wcard);
// h6 : ligne retournée (copie) → la lyre reste au même endroit ; suppression
const r6 = await page.evaluate(() => { const l = JSON.parse(JSON.stringify(window.MAQ.state.lines[0])); const sp = l.specials.find(s => s.type === 'lyreV'); const c0 = sp.m + sp.W / 2; window.MAQ.reverseLine(l); const s2 = l.specials.find(s => s.type === 'lyreV'); const L = 120; const c1 = s2.m + s2.W / 2; return { m: s2.m, W: s2.W, x0: c0, x1: l.pts[0][0] + (l.pts[1][0] - l.pts[0][0]) * c1 / L }; });
await page.evaluate(() => { const S = window.MAQ.state; S.sel = { kind: 'line', id: 'L1' }; S.tab = 'sel'; window.MAQ.rebuild(); }); await W(200);
await page.evaluate(() => document.querySelector('#panel [data-act="delSpecial"][data-sid^="lv"]').click()); await W(350);
const d6 = await page.evaluate(() => ({ sp: window.MAQ.state.lines[0].specials.filter(s => s.type === 'lyreV').length, badges: [...document.querySelectorAll('#svg g.alti[data-line="L1"]')].map(g => g.dataset.kind), lv: window.MAQ.state.built.L1.A.pieces.filter(p => p.lyreV).length, flash: document.getElementById('hint').textContent }));
console.log('h6) retourner / supprimer :', J({ r6, d6 }));
C.h6 = Math.abs(r6.m - 57.5) < 0.01 && r6.W === 4 && Math.abs(r6.x0 - r6.x1) < 0.01 && d6.sp === 0 && J(d6.badges) === J(['riser']) && d6.lv === 0 && /lyre verticale PK 58,5 supprimée/.test(d6.flash);
// h6b : retirer un tronçon qui coupe une lyre / raccourcir dans une lyre → la lyre part (pas déplacée en douce)
const g6 = await page.evaluate(() => { const M = window.MAQ, S = M.state; S.lines.push({ id: 'L3', name: 'Ligne fictive coupe', dn: 100, bar: 12, inv: false, pts: [[0, 80], [60, 80]], specials: [{ id: 'lvG', type: 'lyreV', m: 20, W: 4, H: 2 }, { id: 'vG', type: 'valve', m: 45 }], parent: null, endType: 'kit' },
    { id: 'L4', name: 'Ligne fictive courte', dn: 100, bar: 12, inv: false, pts: [[0, 100], [60, 100]], specials: [{ id: 'lvS', type: 'lyreV', m: 40, W: 4, H: 2 }], parent: null, endType: 'kit' }); S.seq = 5; M.rebuild();
  const r1 = M.gapLine('L3', 22, 30); const r2 = M.shortenLine('L4', 42); const sp = S.lines.filter(l => l.id === 'L3' || l.id === 'L4' || /coupe/.test(l.name)).map(l => ({ id: l.id, sp: (l.specials || []).map(s => s.type + '@' + s.m) }));
  S.lines = S.lines.filter(l => l.id === 'L1' || l.id === 'L2'); M.rebuild(); return { r1: !!r1, r2: !!r2, sp }; });
console.log('h6b) tronçon / raccourcir :', J(g6));
C.h6b = g6.r1 && g6.r2 && g6.sp.every(x => !x.sp.some(t => /^lyreV/.test(t))) && g6.sp.some(x => x.sp.some(t => /^valve/.test(t)));
// remise de la lyre (H 3, W 4) pour l'appli
await page.evaluate(() => { const S = window.MAQ.state; S.lines[0].specials.push({ id: 'lvT', type: 'lyreV', m: 58.5, W: 4, H: 3, dir: 'down' }); S.sel = null; window.MAQ.rebuild(); }); await W(300);
// h7 : l'appli
await page.click('#bSave'); await W(200); await page.fill('#svName', 'Altimétrie fictive'); await page.click('#svOk'); await W(800);
await page.click('#svGo'); await W(1200);
for (let k = 0; k < 40; k++) { if (await page.evaluate(() => !!(window.TRACE && window.TRACE.lines && Object.values(window.TRACE.lines).some(l => l.name === 'Ligne fictive lyre'))).catch(() => false)) break; await W(400); }
await page.evaluate(() => { try { window.TRACE.tuto.close(null); } catch (e) { } const T = window.TRACE; T.state.tab = 'plan'; T.renderAll(); }); await W(600);
const a7 = await page.evaluate(() => { const T = window.TRACE; const l = Object.values(T.lines).find(x => x.name === 'Ligne fictive lyre'); const cA = l.cond.A;
  return { id: l.id, p3: cA.p3 ? { n: cA.p3.length, zmin: Math.min(...cA.p3.map(q => q[2])) } : null, lvEls: cA.els.filter(e => e.lyreV).length, jz: cA.joints.filter(j => j.z != null && j.z < 0).length, iz: cA.joints.findIndex(j => j.z != null && j.z < -2.9), prof: l.prof,
    badges: [...document.querySelectorAll('#altiG g.altiM')].length, leg: !!document.querySelector('#legend .legAlti') || !document.querySelector('#legend:not(.folded)'), btn: !!document.getElementById('btn3d') }; });
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti_appli_plan.png' });
await page.evaluate(() => document.getElementById('btn3d').click()); await W(500);
const v7 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), st: window.__vue3d && window.__vue3d.etat() }));
if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/alti_appli_3d.png' });
await page.keyboard.press('Escape'); await W(250);
// toucher le repère de la lyre sur le plan de l'appli
/* 23/12 : toucher la vue de côté → la lyre en grand, puis « 🧊 Voir en 3D » */
const tp = await page.evaluate(() => { const g = [...document.querySelectorAll('#altiG g.lyVig')].find(x => +x.dataset.alti.split('|')[1] > 55 && +x.dataset.alti.split('|')[1] < 65); if (!g) return null; const t = g.querySelector('.lyH') || g.querySelector('text'); const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
let t7 = null, g7 = null; if (tp) { await page.mouse.click(tp[0], tp[1]); await W(500); g7 = await page.evaluate(() => ({ titre: (document.querySelector('#modal h3') || {}).textContent || '', profils: document.querySelectorAll('#modal .lyG').length, sou: document.querySelectorAll('#modal [data-lyj]').length })); await page.evaluate(() => { const b3 = document.getElementById('ly3d'); if (b3) b3.click(); }); await W(500); t7 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), C: window.__vue3d && window.__vue3d.etat().C })); await page.keyboard.press('Escape'); await W(250); }
// fiche de la soudure au fond de la lyre
await page.evaluate(({ id, i }) => window.TRACE.openJoint(id, 'A', i), { id: a7.id, i: a7.iz }); await W(450);
const s7 = await page.evaluate(() => { const e = document.querySelector('#sheet [data-alti="1"]') || document.querySelector('[data-alti="1"]'); return e ? e.textContent : ''; });
// fiche d'un coude de la lyre (pièce)
const ie = await page.evaluate(id => window.TRACE.lines[id].cond.A.els.findIndex(e => e.lyreV && e.lyreV.k === 2), a7.id);
await page.evaluate(({ id, i }) => window.TRACE.openEl(id, 'A', i), { id: a7.id, i: ie }); await W(400);
const e7 = await page.evaluate(() => { const e = document.querySelector('#sheet [data-alti="1"]') || document.querySelector('[data-alti="1"]'); return e ? e.textContent : ''; });
console.log('h7) appli :', J({ a7, v7: { open: v7.open, n: v7.st && v7.st.n }, g7, t7, s7, e7 }));
C.h7 = !!a7.p3 && a7.p3.zmin === -3 && a7.lvEls === 4 && a7.jz >= 6 && a7.iz >= 0 && a7.prof === 1.2 && a7.badges === 5 && a7.btn && v7.open && v7.st.n.segs > 8 && v7.st.n.reps === 5
  && !!g7 && /Lyre verticale/.test(g7.titre) && g7.profils === 2 && g7.sou >= 12 && !!t7 && t7.open && Math.abs(t7.C[0] - 60.5) < 3 && /⇅ -3 m par rapport à la conduite \(lyre verticale\)/.test(s7) && /⇅ lyre verticale ↓ 3 m — coude 2\/4/.test(e7) && !errs.length;
console.log('erreurs console :', J(errs));
console.log('RÉSULTAT', J(C)); const ok = Object.values(C).every(Boolean); console.log(ok ? 'OK' : 'ÉCHEC'); await b.close(); process.exit(ok ? 0 : 1);
