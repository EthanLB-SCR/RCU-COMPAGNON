// e2e_convprive_0812.mjs — 08/12/2026 (lot C, Word v2 d'Ethan, L34 : « conversation réservée : oui carrément — donc un chef qui crée une conv peut décider de qui la voit ? »).
// Chantier de démo, personnes fictives ; la partie « serveur » est un faux serveur dans la page (mêmes règles que sql/lot_c_0812.sql) : rien ne part sur Internet.
// A. Hors connexion (démo, gardé sur l'appareil)
//  a1  ＋ Conversation → « 🔒 Privée » → les personnes (pas moi) → Karim coché → créée : puce 🔒, « 2 membres : toi, Karim B. » ; le message y part, pas dans la conversation du chantier
//  a2  Julien (pas membre) : ni la puce ni le message ; Karim (membre) : les voit, répond, pas de ✎ (seule la personne qui l'a créée la règle)
//  a3  Ethan : la réponse de Karim ; ✎ → Karim retiré, Sophie ajoutée → Karim ne la voit plus, Sophie oui ; Supprimer → partie de l'appareil
// B. Connecté (faux serveur)
//  b1  table absente (SQL pas passé) : l'administrateur voit « passe sql/lot_c_0812.sql » ; créer → « le réglage du serveur manque », rien n'est créé
//  b2  u1 crée « Soudure (fictif) » avec u2 : l'appel serveur porte p_membres (u2 + u1), le message part SANS position ni marque d'attente
//  b3  u3 (pas membre) : le serveur ne lui renvoie rien → aucune trace (puce, texte, copie de l'appareil) ; u2 (membre) : la voit et répond
//  b4  plus de réseau : le message de u2 attend (⏳, file de l'appareil) puis part au retour ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {};
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const logs = []; const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text())) logs.push(m.text().slice(0, 200)); });
page.on('dialog', d => d.accept().catch(() => { }));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api/, r => r.abort());
await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1400);
{ const s = await page.$('#loginSkip'); if (s && await s.isVisible()) await s.click(); await page.waitForTimeout(600); }
await page.evaluate(async () => { const T = window.TRACE; T.state.userId = 'ethan'; T.renderHome(); await T.openSiteFromHome('bain'); }); await page.waitForTimeout(2200);
await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const x = t.textContent; if (x && window.__toasts[window.__toasts.length - 1] !== x) window.__toasts.push(x); }).observe(t, { childList: true, characterData: true, subtree: true }); });
const toasts = () => page.evaluate(() => window.__toasts.slice());
const conv = async who => { await page.evaluate(w => { const T = window.TRACE; try { T.tuto.close(null); } catch (e) { } if (w) T.state.userId = w; T.state.tab = 'conv'; T.renderAll(); }, who); await page.waitForTimeout(500); };
const send = async txt => { await page.fill('#cvText', txt); await page.click('#cvSend'); await page.waitForTimeout(500); };
const vue = () => page.evaluate(() => ({ chips: [...document.querySelectorAll('#convview .cvChan')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), active: ((document.querySelector('#convview .cvChan.active') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
  info: ((document.querySelector('#convview .cvPrivInfo') || {}).textContent || '').replace(/\s+/g, ' ').trim(), edit: !!document.querySelector('#convview [data-cvchedit]'), txt: (document.getElementById('cvList') || {}).textContent || '', page: document.getElementById('convview').textContent }));
const chipPriv = () => page.evaluate(() => { const b = [...document.querySelectorAll('#convview .cvChan')].find(x => /🔒/.test(x.textContent)); if (b) { b.click(); return b.dataset.cvch; } return null; });
const ls = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^trace:convPriv/.test(k)) o[k] = localStorage.getItem(k); } return o; });

// ══ A. hors connexion ══
await conv();
await page.click('#convview [data-cvchnew]'); await page.waitForTimeout(300);
const form = await page.evaluate(() => { const md = document.getElementById('modal'); const cb = md.querySelector('#cvchPriv'); const mem = md.querySelector('#cvchMem'); const av = mem ? getComputedStyle(mem).display : '?';
  cb.checked = true; cb.dispatchEvent(new Event('change')); return { av, ap: getComputedStyle(mem).display, gens: [...md.querySelectorAll('[data-cvm]')].map(x => x.dataset.cvm), quick: [...md.querySelectorAll('[data-cvq]')].map(b => b.textContent) }; });
await page.fill('#modal #cvchName', 'Chefs (fictif)'); await page.evaluate(() => document.querySelector('#modal [data-cvm="demo:karim"]').click());
await page.click('#modal #cvchOk'); await page.waitForTimeout(500);
const a1a = await vue(); const t1 = await toasts();
await send('Réunion des chefs demain 7 h (fictif)');
const a1b = await vue(); const a1c = await page.evaluate(() => { const T = window.TRACE; const pub = (T.net.conv && T.net.conv.msgs || []).filter(m => /Réunion des chefs/.test(m.text || '')).length; const L = JSON.parse(localStorage.getItem('trace:convPriv:bain') || '[]'); return { pub, rows: L.map(r => ({ nom: r.nom, membres: r.membres, cree_par: r.cree_par, n: (r.msgs || []).length, pos: (r.msgs || []).map(m => m.pos), ch: (r.msgs || []).map(m => m.ch === r.id) })) }; });
await page.evaluate(() => document.querySelector('#convview [data-cvch="g"]').click()); await page.waitForTimeout(300); const a1d = await vue();
console.log('a1) créer :', J({ form, a1a: { active: a1a.active, info: a1a.info }, t1: t1.slice(-1), a1b: { n: (a1b.txt.match(/Réunion des chefs/g) || []).length }, a1c, a1d: /Réunion des chefs/.test(a1d.txt) }));
C.a1 = form.av === 'none' && form.ap === 'block' && J(form.gens.slice().sort()) === J(['demo:julien', 'demo:karim', 'demo:sophie']) && form.quick.length === 4 && /🔒\s*Chefs \(fictif\)/.test(a1a.active) && /2 membres : toi, Karim B\./.test(a1a.info)
  && t1.some(x => /🔒 Conversation privée « Chefs \(fictif\) » créée \(2 membres\)/.test(x)) && (a1b.txt.match(/Réunion des chefs/g) || []).length === 1 && a1c.pub === 0 && a1c.rows.length === 1 && J(a1c.rows[0].membres.slice().sort()) === J(['demo:ethan', 'demo:karim'])
  && a1c.rows[0].cree_par === 'demo:ethan' && a1c.rows[0].n === 1 && a1c.rows[0].pos[0] === null && a1c.rows[0].ch[0] && !/Réunion des chefs/.test(a1d.txt);

// a2 : Julien (pas membre), Karim (membre)
await conv('julien'); const a2j = await vue();
await conv('karim'); const pid = await chipPriv(); await page.waitForTimeout(300); const a2k = await vue();
await send('Je serai là (fictif)'); const a2k2 = await vue();
console.log('a2) membres :', J({ julien: { chips: a2j.chips, txt: /Réunion des chefs|Chefs \(fictif\)/.test(a2j.page) }, karim: { pid, info: a2k.info, edit: a2k.edit, rep: /Je serai là/.test(a2k2.txt) } }));
C.a2 = !a2j.chips.some(c => /🔒/.test(c)) && !/Réunion des chefs|Chefs \(fictif\)/.test(a2j.page) && !!pid && /Réunion des chefs/.test(a2k.txt) && /2 membres/.test(a2k.info) && !a2k.edit && /Je serai là/.test(a2k2.txt);

// a3 : Ethan règle (Karim retiré, Sophie ajoutée), puis supprime
await conv('ethan'); await chipPriv(); await page.waitForTimeout(300); const a3e = await vue();
await page.click('#convview [data-cvchedit]'); await page.waitForTimeout(300);
await page.evaluate(() => { const md = document.getElementById('modal'); md.querySelector('[data-cvm="demo:karim"]').click(); md.querySelector('[data-cvm="demo:sophie"]').click(); md.querySelector('#cvchOk').click(); }); await page.waitForTimeout(500);
const a3r = await vue();
await conv('karim'); const a3k = await vue(); await conv('sophie'); const a3s0 = await chipPriv(); await page.waitForTimeout(300); const a3s = await vue();
await conv('ethan'); await chipPriv(); await page.waitForTimeout(300); await page.click('#convview [data-cvchedit]'); await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('#modal #cvchDel').click()); await page.waitForTimeout(500);
const a3d = await vue(); const lsA = await ls();
console.log('a3) régler, supprimer :', J({ e: /Je serai là/.test(a3e.txt), r: a3r.info, karim: a3k.chips.some(c => /🔒/.test(c)), sophie: { pid: a3s0, txt: /Réunion des chefs/.test(a3s.txt) }, apres: { chips: a3d.chips.filter(c => /🔒/.test(c)), ls: lsA } }));
C.a3 = /Je serai là/.test(a3e.txt) && /2 membres : toi, Sophie M\./.test(a3r.info) && !a3k.chips.some(c => /🔒/.test(c)) && !!a3s0 && /Réunion des chefs/.test(a3s.txt) && !a3d.chips.some(c => /🔒/.test(c)) && J(JSON.parse(lsA['trace:convPriv:bain'] || '[]')) === '[]';

// ══ B. connecté, faux serveur ══
await page.evaluate(() => { const T = window.TRACE; const F = window.__F = { rows: [], me: '', admin: false, calls: [], fail: false, absent: true };
  const cp = x => JSON.parse(JSON.stringify(x)); const vis = r => F.admin || r.membres.includes(F.me) || r.cree_par === F.me; const st = T.wq.syncStub;
  st('convPriveList', async site => { F.calls.push(['list', F.me, site]); if (F.absent) return { error: 'relation "public.conv_prive" does not exist', absent: true }; if (F.fail) return { error: 'TypeError: Failed to fetch' }; return { rows: cp(F.rows.filter(r => r.site_id === site && vis(r))) }; });
  st('convPriveRegler', async o => { F.calls.push(['regler', F.me, cp(o)]); if (F.absent) return { error: 'Could not find the function public.conv_prive_regler(p_icone, p_id, p_membres, p_nom, p_site) in the schema cache' };
    const m = [...new Set((o.membres || []).map(x => String(x).trim().toLowerCase()))]; let r = F.rows.find(x => x.id === o.id);
    if (r) { if (r.cree_par !== F.me && !F.admin) return { error: 'seule la personne qui a créé la conversation la règle' }; r.nom = o.nom || r.nom; r.icone = o.icone || r.icone; r.membres = [...new Set(m.concat([r.cree_par]))]; }
    else { r = { id: o.id, site_id: o.site, nom: o.nom || 'Conversation privée', icone: o.icone || null, membres: [...new Set(m.concat([F.me]))], cree_par: F.me, cree_le: new Date().toISOString(), msgs: [], maj: new Date().toISOString() }; F.rows.push(r); }
    return { row: cp(r) }; });
  st('convPrivePoster', async (id, msg) => { F.calls.push(['poster', F.me, id, cp(msg)]); if (F.fail) return { error: 'TypeError: Failed to fetch' }; const r = F.rows.find(x => x.id === id); if (!r) return { error: 'conversation inconnue' }; if (!vis(r)) return { error: 'pas membre de cette conversation' };
    const i = r.msgs.findIndex(x => x.id === msg.id); if (i < 0) r.msgs.push(cp(msg)); else if (String(msg.upd || msg.at || '') >= String(r.msgs[i].upd || r.msgs[i].at || '')) r.msgs[i] = cp(msg); return { at: new Date().toISOString() }; });
  st('convPriveSupprimer', async id => { F.calls.push(['suppr', F.me, id]); const r = F.rows.find(x => x.id === id); if (!r) return { ok: true }; if (r.cree_par !== F.me && !F.admin) return { error: 'seule la personne qui a créé la conversation la supprime' }; F.rows = F.rows.filter(x => x !== r); return { ok: true }; });
  const acc = (i, poste, admin) => ({ id: 'u' + i, email: 'u' + i + '@exemple.fr', name: ['', 'Chef Un', 'Chef Deux', 'Soudeur Trois', 'Admin Quatre'][i] + ' (fictif)', prenom: '', nom: '', poste, role: poste === 'soudeur' ? 'soudeur' : 'chef', type: 'salarie', admin: !!admin, active: true, rights: {}, sites: null });
  window.__ACC = [acc(1, 'chef'), acc(2, 'chef'), acc(3, 'soudeur'), acc(4, 'resp_exploitation', true)]; });
const asU = async i => { await page.evaluate(i => { const T = window.TRACE; const a = window.__ACC[i - 1]; window.__F.me = a.email; window.__F.admin = a.admin; T.state.cloudUser = { id: a.id, email: a.email }; T.state.profile = Object.assign({}, a); T.state.accounts = window.__ACC.map(x => Object.assign({}, x)); T.state.userId = '__me'; }, i); await conv(); await page.waitForTimeout(500); };
// b1 : SQL pas passé
await asU(4); const b1 = await vue();
await page.click('#convview [data-cvchnew]'); await page.waitForTimeout(300);
await page.evaluate(() => { const md = document.getElementById('modal'); const cb = md.querySelector('#cvchPriv'); cb.checked = true; cb.dispatchEvent(new Event('change')); md.querySelector('#cvchName').value = 'Essai (fictif)'; md.querySelector('[data-cvm="u1@exemple.fr"]').click(); md.querySelector('#cvchOk').click(); }); await page.waitForTimeout(500);
const t2 = await toasts(); const b1r = await page.evaluate(() => ({ rows: window.__F.rows.length, modal: !!document.querySelector('#modal #cvchOk') }));
await page.evaluate(() => { const c = document.querySelector('#modal [data-close]'); if (c) c.click(); }); await page.waitForTimeout(200);
console.log('b1) SQL absent :', J({ info: b1.page.match(/Conversations privées : passe[^.]*\./) ? 'oui' : 'non', toast: t2.slice(-1), b1r }));
C.b1 = /🔒 Conversations privées : passe sql\/lot_c_0812\.sql dans Supabase/.test(b1.page.replace(/\s+/g, ' ')) && t2.some(x => /le réglage du serveur manque \(sql\/lot_c_0812\.sql/.test(x)) && b1r.rows === 0 && b1r.modal;
// b2 : u1 crée avec u2, poste
await page.evaluate(() => { window.__F.absent = false; }); await asU(1);
await page.click('#convview [data-cvchnew]'); await page.waitForTimeout(300);
const b2g = await page.evaluate(() => { const md = document.getElementById('modal'); const cb = md.querySelector('#cvchPriv'); cb.checked = true; cb.dispatchEvent(new Event('change')); const g = [...md.querySelectorAll('[data-cvm]')].map(x => x.dataset.cvm);
  md.querySelector('#cvchName').value = 'Soudure (fictif)'; md.querySelector('[data-cvm="u2@exemple.fr"]').click(); md.querySelector('#cvchOk').click(); return g; }); await page.waitForTimeout(600);
const b2a = await vue();
await send('Contrôle des soudures du lot 3 jeudi (fictif)');
const b2 = await page.evaluate(() => { const F = window.__F; const reg = F.calls.filter(c => c[0] === 'regler').slice(-1)[0]; const po = F.calls.filter(c => c[0] === 'poster').slice(-1)[0]; return { reg: reg && reg[2], po: po && { by: po[1], id: po[2], msg: { ch: po[3].ch === po[2], pos: po[3].pos, out: '_out' in po[3], text: po[3].text } }, srv: F.rows.map(r => ({ membres: r.membres, n: r.msgs.length, cree_par: r.cree_par })) }; });
console.log('b2) u1 crée :', J({ gens: b2g, active: b2a.active, info: b2a.info, b2 }));
C.b2 = J(b2g.slice().sort()) === J(['u2@exemple.fr', 'u3@exemple.fr', 'u4@exemple.fr']) && /🔒\s*Soudure \(fictif\)/.test(b2a.active) && /2 membres : toi, Chef Deux \(fictif\)/.test(b2a.info) && !!b2.reg && b2.reg.site === 'bain' && J(b2.reg.membres.slice().sort()) === J(['u1@exemple.fr', 'u2@exemple.fr'])
  && !!b2.po && b2.po.by === 'u1@exemple.fr' && b2.po.msg.ch && b2.po.msg.pos === null && !b2.po.msg.out && b2.srv.length === 1 && b2.srv[0].n === 1 && b2.srv[0].cree_par === 'u1@exemple.fr';
// b3 : u3 ne reçoit rien ; u2 la voit et répond
await asU(3); await page.waitForTimeout(400); const b3u3 = await vue(); const lsU3 = await ls(); const nl3 = await page.evaluate(() => window.__F.calls.filter(c => c[0] === 'list' && c[1] === 'u3@exemple.fr').length);
await asU(2); await page.waitForTimeout(400); const pid2 = await chipPriv(); await page.waitForTimeout(300); const b3u2 = await vue();
await send('OK pour jeudi (fictif)'); const b3s = await page.evaluate(() => window.__F.rows[0].msgs.map(m => m.text));
console.log('b3) filtrage :', J({ u3: { chips: b3u3.chips.filter(c => /🔒/.test(c)), trace: /Contrôle des soudures|Soudure \(fictif\)/.test(b3u3.page), listes: nl3 }, u2: { pid2, txt: /Contrôle des soudures/.test(b3u2.txt), edit: b3u2.edit }, srv: b3s }));
C.b3 = nl3 >= 1 && !b3u3.chips.some(c => /🔒/.test(c)) && !/Contrôle des soudures|Soudure \(fictif\)/.test(b3u3.page) && !!pid2 && /Contrôle des soudures/.test(b3u2.txt) && !b3u2.edit && J(b3s) === J(['Contrôle des soudures du lot 3 jeudi (fictif)', 'OK pour jeudi (fictif)']);
// b4 : sans réseau, le message attend puis part
await page.evaluate(() => { window.__F.fail = true; }); await send('Je prends le testeur (fictif)');
const b4a = await page.evaluate(() => ({ out: JSON.parse(localStorage.getItem('trace:convPrivOut') || '[]').map(o => o.m.text), srv: window.__F.rows[0].msgs.length, txt: /Je prends le testeur/.test((document.getElementById('cvList') || {}).textContent || '') })); const t4 = await toasts();
await page.evaluate(() => { window.__F.fail = false; }); await asU(1); await asU(2); await page.waitForTimeout(800);
const b4b = await page.evaluate(() => ({ out: JSON.parse(localStorage.getItem('trace:convPrivOut') || '[]').length, srv: window.__F.rows[0].msgs.map(m => m.text) }));
console.log('b4) sans réseau :', J({ b4a, toast: t4.slice(-1), b4b, logs }));
C.b4 = J(b4a.out) === J(['Je prends le testeur (fictif)']) && b4a.srv === 2 && b4a.txt && t4.some(x => /⏳ Pas de réseau : le message part dès le retour du réseau/.test(x)) && b4b.out === 0 && b4b.srv.length === 3 && b4b.srv[2] === 'Je prends le testeur (fictif)' && !logs.length;
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ECHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT');
await browser.close(); process.exit(ko.length ? 1 : 0);
