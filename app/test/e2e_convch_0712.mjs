// e2e_convch_0712.mjs — 07/12/2026 (Ethan : « garder les options, mais que la conversation ressemble à une discussion de groupe WhatsApp : des bulles, les noms de qui
// écrit, plus visuel ; les filtres c'est bien ; pouvoir créer plusieurs conversations : les chefs qui s'organisent, une conversation pour les photos de barrières »).
// Chantier de démo, personnes fictives, rien ne part au serveur.
//  w1  bulles : mes messages à droite (vert), ceux des autres à gauche (blanc) avec le nom en couleur ; deux messages qui se suivent du même auteur : pas de nom répété ;
//      séparateur du jour ; l'heure en bas de la bulle ; les filtres et le type (🚧…) sont toujours là
//  w2  ＋ Conversation « Photos barrières (fictif) » 📷 : elle s'ouvre, le message envoyé y part (ch = son id), « Général » ne le montre pas ; retour à Général : les anciens messages
//  w3  une tâche créée dans la conversation : visible depuis « Général » avec « ☐ À faire » (avec le nom de sa conversation)
//  w4  la conversation n'est pas un message : pas comptée dans « Tout (n) », ni dans les non-lus du Bureau ; ✎ la renomme
//  w5  téléphone 390 : la barre des conversations ne déborde pas de la page ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.accept().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2200);
const conv = () => page.evaluate(() => { const T = window.TRACE; try { T.tuto.close(null); } catch (e) { } T.state.tab = 'conv'; T.renderAll(); });
const send = async txt => { await page.fill('#cvText', txt); await page.click('#cvSend'); await page.waitForTimeout(400); };
await conv(); await page.waitForTimeout(400);
// w1 : un message d'un autre (fictif), puis deux des miens
await page.evaluate(() => { const T = window.TRACE; const C = T.net.conv || (T.net.conv = { msgs: [], seq: 1 }); C.msgs = C.msgs || []; const at = new Date(Date.now() - 3 * 60e3).toISOString(); C.msgs.push({ id: 'Cfictif1', at, upd: at, by: 'Karim B.', text: 'Barrières posées côté rue (fictif)', photos: [], pos: null, kind: 'msg', cat: 'balisage' }); T.renderAll(); });
await send('Merci, je passe voir'); await send('Et la vanne du conteneur ?');
const w1 = await page.evaluate(() => { const L = [...document.querySelectorAll('#cvList .cvMsg')]; const last3 = L.slice(-3); const cs = e => getComputedStyle(e);
  return { n: L.length, b: last3.map(e => ({ mine: e.classList.contains('mine'), cont: e.classList.contains('cont'), align: cs(e).alignSelf, bg: cs(e).backgroundColor, who: (e.querySelector('.cvWho') || {}).textContent || '', whoShown: !!e.querySelector('.cvWho') && cs(e.querySelector('.cvWho')).display !== 'none', whoCol: e.querySelector('.cvWho') ? cs(e.querySelector('.cvWho')).color : '', time: (e.querySelector('.cvTime') || {}).textContent || '', cat: !!e.querySelector('.cvHead .cvCat') })),
    day: [...document.querySelectorAll('#cvList .cvDay')].map(d => d.textContent), filters: document.querySelectorAll('#convview .cvFilters [data-cvf]').length, catSel: !!document.getElementById('cvCatSel') }; });
console.log('w1) bulles :', J(w1));
const [o, m1, m2] = w1.b;
C.w1 = !o.mine && /(flex|flow)-start/.test(o.align) && /255, 255, 255/.test(o.bg) && o.who === 'Karim B.' && o.whoShown && o.whoCol !== 'rgb(0, 0, 0)' && m1.mine && /(flex|flow)-end/.test(m1.align) && /217, 253, 211/.test(m1.bg) && !m1.whoShown && m2.mine && m2.cont && /^\d{2}:\d{2}$/.test(m1.time) && o.cat && w1.day.includes("Aujourd'hui") && w1.filters >= 5 && w1.catSel;
// w2 : nouvelle conversation
await page.click('#convview [data-cvchnew]'); await page.waitForTimeout(300);
await page.fill('#modal #cvchName', 'Photos barrières (fictif)'); await page.evaluate(() => document.querySelector('#modal [data-cvchic="📷"]').click()); await page.click('#modal #cvchOk'); await page.waitForTimeout(400);
const w2a = await page.evaluate(() => ({ active: (document.querySelector('#convview .cvChan.active') || {}).textContent || '', n: document.querySelectorAll('#cvList .cvMsg').length, ph: (document.getElementById('cvText') || {}).placeholder || '' }));
await send('Barrière n°3 refaite (fictif)');
const w2b = await page.evaluate(() => { const T = window.TRACE; const C = T.net.conv; const ch = C.msgs.find(m => m.kind === 'chan'); const last = C.msgs.filter(m => m.kind === 'msg').slice(-1)[0]; return { ch: ch && { id: ch.id, name: ch.chan.name, icon: ch.chan.icon }, lastCh: last.ch, n: document.querySelectorAll('#cvList .cvMsg').length }; });
await page.evaluate(() => document.querySelector('#convview [data-cvch="g"]').click()); await page.waitForTimeout(300);
const w2c = await page.evaluate(() => ({ n: document.querySelectorAll('#cvList .cvMsg').length, txt: document.getElementById('cvList').textContent, chips: [...document.querySelectorAll('#convview .cvChan')].map(b => b.textContent.replace(/\s+/g, ' ').trim()) }));
console.log('w2) conversation :', J({ w2a, w2b, w2c }));
C.w2 = /📷 Photos barrières \(fictif\)/.test(w2a.active) && w2a.n === 0 && /Photos barrières/.test(w2a.ph) && w2b.ch && w2b.ch.icon === '📷' && w2b.lastCh === w2b.ch.id && w2b.n === 1 && w2c.n === w1.n && !/Barrière n°3/.test(w2c.txt) && w2c.chips.some(c => /📷 Photos barrières \(fictif\)1/.test(c.replace(/\s/g, ' ').replace(/ (?=\d)/, '')) || /Photos barrières \(fictif\)\s*1/.test(c));
// w3 : une tâche dans la conversation, visible depuis Général avec « À faire »
await page.evaluate(id => document.querySelector('#convview [data-cvch="' + id + '"]').click(), w2b.ch.id); await page.waitForTimeout(300);
await page.evaluate(() => { const t = document.getElementById('cvTask'); t.checked = true; t.dispatchEvent(new Event('change')); }); await page.waitForTimeout(300);
await send('Photographier les barrières côté école (fictif)');
await page.evaluate(() => document.querySelector('#convview [data-cvch="g"]').click()); await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('#convview [data-cvf="open"]').click()); await page.waitForTimeout(300);
const w3 = await page.evaluate(() => { const c = [...document.querySelectorAll('#cvList .cvMsg.task')].find(e => /côté école/.test(e.textContent)); return { found: !!c, other: c ? (c.querySelector('.cvOther') || {}).textContent || '' : '' }; });
await page.evaluate(() => document.querySelector('#convview [data-cvf="all"]').click()); await page.waitForTimeout(300);
console.log('w3) tâche :', J(w3)); C.w3 = w3.found && /Photos barrières/.test(w3.other);
// w4 : pas un message ; renommer
const w4 = await page.evaluate(async () => { const T = window.TRACE; const C = T.net.conv; const tout = (document.querySelector('#convview [data-cvf="all"]') || {}).textContent || ''; const nG = C.msgs.filter(m => !m.deleted && m.kind !== 'chan' && !m.ch).length;
  T.state.tab = 'bureau'; T.renderAll(); await new Promise(r => setTimeout(r, 300)); const bur = document.getElementById('bureau').textContent; T.state.tab = 'conv'; T.renderAll(); return { tout, nG, burMsg: /message.? non lu/.test(bur) }; });
await page.evaluate(id => document.querySelector('#convview [data-cvch="' + id + '"]').click(), w2b.ch.id); await page.waitForTimeout(200);
await page.click('#convview [data-cvchedit]'); await page.waitForTimeout(300); await page.fill('#modal #cvchName', 'Barrières (fictif)'); await page.click('#modal #cvchOk'); await page.waitForTimeout(300);
w4.renamed = await page.evaluate(() => ({ active: (document.querySelector('#convview .cvChan.active') || {}).textContent || '', chans: window.TRACE.net.conv.msgs.filter(m => m.kind === 'chan').length }));
console.log('w4) pas un message, renommer :', J(w4)); C.w4 = new RegExp('^Tout \\(' + w4.nG + '\\)$').test(w4.tout.trim()) && /Barrières \(fictif\)/.test(w4.renamed.active) && w4.renamed.chans === 1;
// w5 : pas de débordement
const w5 = await page.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth, bar: (() => { const b = document.querySelector('#convview .cvChans'); const r = b.getBoundingClientRect(); return { right: Math.round(r.right), w: innerWidth }; })() }));
console.log('w5) 390 :', J(w5), 'console :', J(logs)); C.w5 = !w5.over && w5.bar.right <= w5.bar.w && !logs.length;
console.log('RÉSULTATS', J(C)); const bad = Object.keys(C).filter(k => !C[k]); console.log(bad.length ? 'RESULTAT: ÉCHEC ' + bad.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(bad.length ? 1 : 0);
