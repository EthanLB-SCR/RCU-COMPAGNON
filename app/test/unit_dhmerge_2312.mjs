// unit_dhmerge_2312.mjs — 23/12/2026 : fusion de la détection d'humidité entre deux appareils (src/dhmerge.js), sur des données fictives
import { fusDh, fusListe, fusObj } from '../src/dhmerge.js';
let ko = 0; const t = (n, ok, d) => { console.log((ok ? 'ok ' : 'KO ') + n + (ok ? '' : ' → ' + JSON.stringify(d))); if (!ok) ko++; };
const plan = (tees, cuts = [], ok = null) => ({ tees, cuts, boxes: [], src: 'scr', ok });
const B = { ends: { 'L1:P9': { state: 'coiffe' } }, temps: { 'S-0008': { by: 'A' } }, mesures: [{ at: '2026-01-01', weldId: 'S-0001', cond: 'A', loop: 1 }], plan: plan({ L2: 'isole', L3: 'serie' }) };
const c = x => JSON.parse(JSON.stringify(x));
{ // u1 : le chef change une antenne, le manchonneur (copie d'avant) enregistre une mesure → les deux restent
  const srv = c(B); srv.plan.tees.L3 = 'isole'; const ici = c(B); ici.mesures.push({ at: '2026-01-02', weldId: 'S-0004', cond: 'A', loop: 2 });
  const f = fusDh(B, ici, srv); t('u1 plan du chef + mesure du manchonneur', f.plan.tees.L3 === 'isole' && f.plan.tees.L2 === 'isole' && f.mesures.length === 2, f); }
{ // u2 : la même antenne changée des deux côtés → celle d'ici (la dernière touchée sur cet appareil)
  const srv = c(B); srv.plan.tees.L2 = 'serie'; const ici = c(B); ici.plan.tees.L2 = 'serie'; ici.plan.tees.L3 = 'isole'; const f = fusDh(B, ici, srv);
  t('u2 même antenne', f.plan.tees.L2 === 'serie' && f.plan.tees.L3 === 'isole', f.plan); }
{ // u3 : retraits — un pont retiré ici, une coupure retirée là-bas
  const b = c(B); b.plan.cuts = [{ line: 'L1', m: 40 }]; const srv = c(b); srv.plan.cuts = []; srv.temps['S-0010'] = { by: 'B' }; const ici = c(b); delete ici.temps['S-0008'];
  const f = fusDh(b, ici, srv); t('u3 retraits', !f.temps['S-0008'] && !!f.temps['S-0010'] && f.plan.cuts.length === 0, f); }
{ // u4 : appli relancée (pas de base) → rien ne se perd
  const srv = c(B); srv.temps['S-0010'] = { by: 'B' }; srv.mesures.push({ at: '2026-01-03', weldId: 'S-0005', cond: 'R', loop: 3 }); const ici = c(B); ici.plan.tees.L4 = 'isole';
  const f = fusDh(null, ici, srv); t('u4 sans base', !!f.temps['S-0010'] && f.mesures.length === 2 && f.plan.tees.L4 === 'isole' && f.plan.tees.L2 === 'isole', f); }
{ // u5 : plan validé là-bas pendant qu'on le changeait ici → plus validé ; validé sans changement ici → reste validé
  const srv = c(B); srv.plan.ok = { by: 'Chef' }; const ici = c(B); ici.plan.tees.L3 = 'isole'; t('u5 validé puis changé', fusDh(B, ici, srv).plan.ok === null, fusDh(B, ici, srv).plan);
  const ici2 = c(B); ici2.mesures = []; t('u5b validé, mesure retirée ici', fusDh(B, ici2, srv).plan.ok && fusDh(B, ici2, srv).mesures.length === 0, fusDh(B, ici2, srv)); }
{ // u6 : bords — serveur vide, plan absent d'un côté, clés inconnues gardées
  t('u6 serveur vide', JSON.stringify(fusDh(null, B, null)) === JSON.stringify(B), 0); const s = c(B); delete s.plan; const i = c(B); t('u6b plan seulement ici', !!fusDh({ ends: {}, temps: {}, mesures: [] }, i, s).plan, 0);
  const i2 = c(B); delete i2.plan; t('u6c plan seulement là-bas', !!fusDh({ ends: {}, temps: {}, mesures: [] }, i2, c(B)).plan, 0); const s3 = c(B); s3.autre = 5; t('u6d clé inconnue', fusDh(B, c(B), s3).autre === 5, 0); }
{ // u7 : idempotent — fusionner deux fois ne change rien
  const srv = c(B); srv.plan.tees.L9 = 'serie'; const ici = c(B); ici.plan.tees.L3 = 'isole'; const f = fusDh(B, ici, srv); t('u7 idempotent', JSON.stringify(fusDh(srv, f, srv)) === JSON.stringify(f), [f, fusDh(srv, f, srv)]); }
t('u8 briques', fusObj({ a: 1 }, { a: 1, b: 2 }, { a: 3 }).a === 3 && fusListe([], [{ k: 1 }], [{ k: 2 }], x => x.k).length === 2, 0);
console.log(ko ? 'RESULTAT: ECHEC ' + ko : 'RESULTAT: TOUT VERT'); process.exit(ko ? 1 : 0);
