/* sw.js — 03/12/2026 (audit rapidité, « préparer l'arrivée de 100 personnes ») : Tracé s'ouvre même sans réseau, et sans attendre un réseau lent.
   · Pages (index.html, traceur.html, plan.html) : RÉSEAU D'ABORD, 4 s au plus. Au-delà, ou hors réseau : la dernière copie gardée sur l'appareil ;
     la page en cours de téléchargement remplace la copie dès qu'elle arrive (le bandeau « Nouvelle version » propose de recharger).
     Réseau correct : rien ne change (la page vient du serveur comme avant).
   · Polices, icônes, bibliothèques (fonts/, icons/, vendor/), favicon, manifeste : copie de l'appareil d'abord, mise à jour en arrière-plan.
   · Jamais en cache : version.json (le contrôle de version voit toujours le serveur), sw.js, et tout ce qui n'est pas sur ce site (Supabase, cartes IGN, météo…).
   Arrêt d'urgence : version.json {"sw":"off"} ou l'adresse « …?nosw » → l'appli désinscrit ce service et vide ses copies (voir app.js, MAJ). */
const PAGES = 'trace-pages-v1', STATIQUE = 'trace-statique-v1', DELAI = 4000;
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil((async () => { const garder = [PAGES, STATIQUE]; for (const k of await caches.keys()) if (k.startsWith('trace-') && !garder.includes(k)) await caches.delete(k); await self.clients.claim(); })()); });
const cle = u => { const x = new URL(u); x.search = ''; x.hash = ''; if (x.pathname.endsWith('/')) x.pathname += 'index.html'; return x.href; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== self.location.origin) return;
  if (/\/(version\.json|sw\.js)$/.test(u.pathname)) return;
  if (r.mode === 'navigate') { e.respondWith(page(e, r)); return; }
  if (/\/(fonts|icons|vendor)\//.test(u.pathname) || /\/(favicon\.svg|manifest\.webmanifest)$/.test(u.pathname)) e.respondWith(statique(e, r));
});
async function page(e, r) {
  const c = await caches.open(PAGES); const k = cle(r.url);
  const reseau = fetch(r).then(async res => { if (res && res.ok && res.type === 'basic') await c.put(k, res.clone()); return res; });
  const copie = await c.match(k);
  if (!copie) return reseau; /* première ouverture sur cet appareil : on attend le serveur */
  e.waitUntil(reseau.catch(() => { }));
  return Promise.race([reseau.catch(() => copie), new Promise(ok => setTimeout(() => ok(copie), DELAI))]);
}
async function statique(e, r) {
  const c = await caches.open(STATIQUE); const k = cle(r.url); const copie = await c.match(k);
  const reseau = fetch(r).then(async res => { if (res && res.ok && res.type === 'basic') await c.put(k, res.clone()); return res; });
  if (copie) { e.waitUntil(reseau.catch(() => { })); return copie; }
  return reseau;
}
