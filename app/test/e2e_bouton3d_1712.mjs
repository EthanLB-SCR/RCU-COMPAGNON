// e2e_bouton3d_1712.mjs — 17/12/2026 soir (Ethan : « franchement je n'arrive pas à trouver la 3D ») : la vue 3D a un bouton écrit en toutes lettres
// dans la barre du haut du Concepteur (« Vue 3D », à côté de Fond). Réseau FICTIF, rien ne part au serveur.
//  k1  à chaque largeur d'écran (grand écran → téléphone) : le bouton ne fait ni passer la barre à la ligne (même hauteur avec et sans lui) ni sortir « Enregistrer »
//      de l'écran ; aux largeurs courantes d'un PC (1250 → 1920 px, hors 1301–1350 où la barre est pleine), il est écrit en entier « Vue 3D », visible et cliquable ;
//      ailleurs il se replie (« 3D », icône) ou se cache, et le 🧊 de la colonne de zoom reste visible ; aucun autre bouton de la barre n'est tassé (le « ? » l'était)
//  k2  clic sur « Vue 3D » → la vue 3D s'ouvre en mode dessin (« ＋ Lyre verticale », « ＋ Passage ») ; Échap la ferme
//  k3  plan vide : « Vue 3D » ne casse rien (pas d'erreur), la 3D s'ouvre ou un message explique quoi faire ; console propre
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8765'; const J = x => JSON.stringify(x); const C = {}; const errs = [];
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await b.newContext({ viewport: { width: 1536, height: 730 } }); const page = await ctx.newPage();
page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('dialog', d => d.accept().catch(() => { }));
page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|tile|nominatim|open-meteo/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/, r => r.abort());
const W = ms => page.waitForTimeout(ms);
await page.goto(BASE + '/traceur.html'); await W(600); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(900);
const plan = async vide => page.evaluate(vide => { const t = document.getElementById('tuto'); if (t) t.remove(); const S = window.MAQ.state; S.supplier = 'AXIOM'; S.prof = null;
  S.lines = vide ? [] : [{ id: 'L1', name: 'Ligne fictive', dn: 100, bar: 12, inv: false, pts: [[0, 0], [120, 0]], specials: [{ type: 'lyreV', id: 'sp1', m: 58.5, W: 3, H: 2, dir: 'down' }], parent: null, startType: 'sousstation', endType: 'kit' }];
  S.seq = 3; window.MAQ.setMode('select'); S.view = { k: 6, tx: 220, ty: 330 }; window.MAQ.applyView(); window.MAQ.rebuild(); }, vide);
await plan(false);
// k1 : toutes les largeurs
const tailles = [[1920, 1000], [1800, 900], [1760, 900], [1759, 900], [1700, 900], [1680, 900], [1640, 900], [1600, 900], [1536, 730], [1440, 800], [1366, 650], [1320, 700], [1301, 700], [1280, 720], [1250, 700], [1200, 700], [1140, 700], [1101, 700], [1100, 700], [1024, 700], [800, 700], [600, 800], [390, 800]];
const k1 = [];
for (const [w, h] of tailles) {
  await page.setViewportSize({ width: w, height: h }); await W(250);
  k1.push(await page.evaluate(([w, h]) => {
    const hd = document.getElementById('tbar'), bt = document.getElementById('tb3d'), sv = document.getElementById('bSave'), z = document.getElementById('z3d'); if (!bt) return { w, absent: true };
    const q = bt.getBoundingClientRect(), cs = getComputedStyle(bt), txt = cs.display === 'none' ? '' : bt.innerText.replace(/\s+/g, ' ').trim();
    const larg = () => [...hd.children].filter(e => e !== bt && !e.classList.contains('sp')).map(e => Math.round(e.getBoundingClientRect().width));
    const avec = hd.getBoundingClientRect().height, svR = sv.getBoundingClientRect().right, la = larg();
    const nx = bt.nextSibling; bt.remove(); const sans = hd.getBoundingClientRect().height, svR0 = sv.getBoundingClientRect().right, l0 = larg(); hd.insertBefore(bt, nx);
    const tasse = la.map((x, i) => x < l0[i] - 0.5 ? i + ':' + l0[i] + '→' + x : '').filter(Boolean);
    const top = q.width ? document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2) : null, zq = z.getBoundingClientRect(), zt = document.elementFromPoint(zq.x + zq.width / 2, zq.y + zq.height / 2);
    return { w, txt, cls: bt.className, vis: cs.display !== 'none' && q.width > 20, dedans: q.left >= 0 && q.right <= w + 0.5 && q.top >= 0 && q.bottom <= h, cliquable: !!top && bt.contains(top),
      avec: Math.round(avec), sans: Math.round(sans), tasse, save: Math.round(svR), save0: Math.round(svR0), saveDedans: svR <= w - parseFloat(getComputedStyle(hd).paddingRight) + 0.5 || svR <= svR0 + 0.5, zoom3d: !!zt && z.contains(zt) };
  }, [w, h]));
}
console.log('k1) largeurs :', J(k1));
const courant = w => w >= 1250 && w <= 1920 && !(w >= 1301 && w <= 1350);
C.k1 = k1.every(r => !r.absent && r.avec === r.sans && !r.tasse.length && r.saveDedans && r.zoom3d && (!r.vis || (r.dedans && r.cliquable)) && (!courant(r.w) || (r.txt === 'Vue 3D' && r.vis && r.cliquable)));
// k2 : ouvrir, fermer
await page.setViewportSize({ width: 1536, height: 730 }); await W(250);
await page.click('#tb3d'); await W(600);
const k2 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), btn: [...document.querySelectorAll('.v3d .v3h button')].map(b => b.textContent.trim()) }));
await page.keyboard.press('Escape'); await W(300);
const k2f = await page.evaluate(() => !!document.querySelector('.v3d'));
console.log('k2) ouvrir :', J({ ...k2, fermee: !k2f }));
C.k2 = k2.open && ['＋ Lyre verticale', '＋ Passage'].every(t => k2.btn.includes(t)) && !k2f;
// k3 : plan vide
await plan(true); await W(300);
const e0 = errs.length;
await page.click('#tb3d'); await W(600);
const k3 = await page.evaluate(() => ({ open: !!document.querySelector('.v3d'), info: ((document.querySelector('.v3d .v3i') || {}).textContent || '').slice(0, 140), pane: ((document.querySelector('.v3d .v3p') || {}).textContent || '').slice(0, 140), flash: ((document.querySelector('#flash,.flash,.toast') || {}).textContent || '').slice(0, 140) }));
await page.keyboard.press('Escape'); await W(300);
console.log('k3) plan vide :', J(k3));
C.k3 = errs.length === e0 && (k3.open || k3.flash.length > 0);
console.log('erreurs console :', J(errs));
C.console = errs.length === 0;
await b.close();
const ok = Object.values(C).every(Boolean);
console.log(J(C)); console.log(ok ? 'OK e2e_bouton3d_1712' : 'ÉCHEC e2e_bouton3d_1712'); process.exit(ok ? 0 : 1);
