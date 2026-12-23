// dhmerge.js — 23/12/2026 : deux appareils sur la détection d'humidité du même chantier ne s'écrasent plus.
// Ethan : « quand tu changes le statut d'une antenne en série ou isolé, des fois le clic saute, ça revient sur le statut d'avant ».
// Le serveur REMPLACE la partie « dhData » entière (site_set_part) : le chef règle le plan de bouclage, un manchonneur enregistre une mesure avec sa copie d'il y a
// une heure → le plan du chef repartait en arrière. Avant chaque envoi, l'appli relit la version du serveur et réunit les deux, élément par élément :
//   base = la dernière version du serveur que cet appareil connaissait · ici = la sienne · srv = celle du serveur maintenant
//   changé ici depuis `base` → la version d'ici gagne (retrait compris) ; pas touché ici → celle du serveur est reprise (retrait compris).
// Sans `base` (appli relancée) : tout ce qui existe ici est gardé, ce que seul le serveur connaît est ajouté — rien ne se perd.
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
/* même contenu, quel que soit l'ordre des clés : le serveur (jsonb) les range autrement — une comparaison de textes voyait un changement à chaque enregistrement */
export function pareil(a, b) {
  if (a === b || (a == null && b == null)) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const K = o => Object.keys(o).filter(k => o[k] !== undefined); const ka = K(a); return ka.length === K(b).length && ka.every(k => pareil(a[k], b[k]));
}
const eq = pareil;
export function fusObj(base, ici, srv) {
  base = obj(base); ici = obj(ici); srv = obj(srv); const out = {};
  new Set([...Object.keys(srv), ...Object.keys(ici)]).forEach(k => { const v = eq(ici[k], base[k]) ? srv[k] : ici[k]; if (v !== undefined) out[k] = v; });
  return out;
}
// listes sans identifiant (mesures, coupures, boîtiers) : réunies par leur clé ; l'ordre d'ici est gardé, les nouveaux du serveur viennent ensuite
export function fusListe(base, ici, srv, cle) {
  const m = L => { const o = {}; (Array.isArray(L) ? L : []).forEach(x => { if (x) o[cle(x)] = x; }); return o; };
  const f = fusObj(m(base), m(ici), m(srv)); const vus = new Set(); const out = [];
  [...(Array.isArray(ici) ? ici : []), ...(Array.isArray(srv) ? srv : [])].forEach(x => { if (!x) return; const k = cle(x); if (vus.has(k) || f[k] === undefined) return; vus.add(k); out.push(f[k]); });
  return out;
}
const kPt = x => x.line + '@' + (Math.round((+x.m || 0) * 10) / 10);
const kMes = x => [x.at || '', x.weldId || '', x.cond || ''].join('|');
const sans = (o, L) => { const r = Object.assign({}, obj(o)); L.forEach(k => { delete r[k]; }); return r; };
function fusPlan(b, i, s) {
  if (!i && !s) return undefined; b = obj(b); const I = obj(i), S = obj(s); if (!s) return i; if (!i) return Object.keys(b).length ? undefined : s;
  const out = fusObj(sans(b, ['tees', 'cuts', 'boxes']), sans(I, ['tees', 'cuts', 'boxes']), sans(S, ['tees', 'cuts', 'boxes']));
  out.tees = fusObj(b.tees, I.tees, S.tees); out.cuts = fusListe(b.cuts, I.cuts, S.cuts, kPt); out.boxes = fusListe(b.boxes, I.boxes, S.boxes, kPt);
  /* validé là-bas pendant qu'on le changeait ici : ce n'est plus le plan validé */
  if (out.ok && !eq([out.tees, out.cuts, out.boxes], [obj(S.tees), S.cuts || [], S.boxes || []]) && !eq([obj(b.tees), b.cuts || [], b.boxes || []], [obj(I.tees), I.cuts || [], I.boxes || []])) out.ok = null;
  return out;
}
export function fusDh(base, ici, srv) {
  if (!srv) return ici; if (!ici) return srv; const N = ['ends', 'temps', 'mesures', 'plan']; const b = obj(base);
  const out = fusObj(sans(b, N), sans(ici, N), sans(srv, N));
  out.ends = fusObj(b.ends, ici.ends, srv.ends); out.temps = fusObj(b.temps, ici.temps, srv.temps);
  out.mesures = fusListe(b.mesures, ici.mesures, srv.mesures, kMes).sort((x, y) => String(x.at || '').localeCompare(String(y.at || '')));
  const p = fusPlan(b.plan, ici.plan, srv.plan); if (p) out.plan = p;
  return out;
}
