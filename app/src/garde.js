// garde.js — 23/12/2026 : ce qui est OUVERT ou en train d'être REMPLI survit au redessin d'un écran.
// Ethan (Word du 23/12, ligne 6) : « quand je veux renseigner des infos dans l'en-tête PV, ça se ferme souvent à la synchronisation, faut rouvrir 5 fois pour pouvoir
// tout saisir ; à corriger pour toutes les fonctionnalités où ça pourrait le faire ».
// L'appli redessine un écran en remplaçant son contenu : un panneau dépliant (<details>) reprenait son état d'origine et un champ rempli mais pas encore enregistré se vidait.
//  · panneaux : ce que la personne a ouvert ou fermé est remis après chaque redessin, quelle qu'en soit la cause, tant qu'elle reste sur le même écran ;
//  · avecGarde(écran, fn) : pour un redessin venu de la SYNCHRO, remet aussi les champs remplis, le curseur et le défilement ;
//  · Tab : passer au champ suivant marche même quand l'enregistrement du champ quitté redessine l'écran.
// QUAND redessiner est décidé dans app.js (renderSync) : jamais pendant une saisie, sous une fenêtre ouverte ou doigt posé.
let CTX = () => '', ROOTS = () => [], ctx0 = null; const CHOIX = new Map();
const texte = s => String(s || '').replace(/[\d.,]+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 70);
/* un panneau se reconnaît à son identifiant, sinon à sa classe et à son titre (chiffres retirés : « Historique (3) » reste le même panneau à 4) */
const cleDe = d => { if (d.id) return '#' + d.id; const a = d.getAttributeNames().filter(n => n.startsWith('data-')).map(n => n + '=' + d.getAttribute(n)).join('|'); const s = d.querySelector('summary');
  return a ? '@' + a : d.className + '|' + texte(s && (s.querySelector('b') || s).textContent); };
const rootDe = el => ROOTS().find(r => r && r.contains(el)) || null;
/* rang parmi les panneaux de même clé dans l'écran (deux « Calendrier » sur la même page) */
const cles = root => { const n = {}; return [...root.querySelectorAll('details')].map(d => { const k = cleDe(d); n[k] = (n[k] || 0) + 1; return { d, k: k + '~' + n[k] }; }); };
function meme() { const c = CTX(); if (c !== ctx0) { ctx0 = c; CHOIX.clear(); } }
function noter(d) { const root = rootDe(d); if (!root) return; meme(); const x = cles(root).find(o => o.d === d); if (x) CHOIX.set((root.id || '') + '¤' + x.k, d.open); }
function remettre(root) { meme(); if (!CHOIX.size) return; const pre = (root.id || '') + '¤'; cles(root).forEach(({ d, k }) => { const v = CHOIX.get(pre + k); if (v !== undefined && d.open !== v) d.open = v; }); }
/* un écran change de contexte (autre chantier, autre onglet) : on repart des réglages d'origine */
export function gardeInit(o) {
  if (typeof document === 'undefined' || window.__garde) return; window.__garde = true; CTX = o.ctx || CTX; ROOTS = o.roots || ROOTS;
  document.addEventListener('click', e => { const s = e.target && e.target.closest ? e.target.closest('summary') : null; const d = s && s.parentElement; if (!d || d.tagName !== 'DETAILS') return; setTimeout(() => { if (d.isConnected) noter(d); }, 0); }, true);
  document.addEventListener('keydown', tabFiable, true);
  const vus = new Set(); const mo = new MutationObserver(L => { const R = new Set(); L.forEach(m => { const r = m.addedNodes.length ? rootDe(m.target) : null; if (r) R.add(r); }); R.forEach(remettre); });
  ROOTS().forEach(r => { if (r && !vus.has(r)) { vus.add(r); mo.observe(r, { childList: true, subtree: true }); } });
}
/* ── champs remplis, pas encore enregistrés ── */
const CH = 'input:not([type=file]):not([type=button]):not([type=submit]):not([type=hidden]),textarea,select';
const sigC = el => el.id ? '#' + el.id : [el.tagName, el.name || '', el.type || ''].concat(el.getAttributeNames().filter(n => n.startsWith('data-') || n === 'placeholder' || n === 'aria-label').map(n => n + '=' + el.getAttribute(n))).join('|');
const coche = el => el.type === 'checkbox' || el.type === 'radio';
const defSel = el => { const i = [...el.options].findIndex(o => o.defaultSelected); return i < 0 ? 0 : i; };
const lire = el => coche(el) ? el.checked : el.value, defaut = el => coche(el) ? el.defaultChecked : el.tagName === 'SELECT' ? ((el.options[defSel(el)] || {}).value || '') : el.defaultValue;
function champs(root) { const n = {}; return [...root.querySelectorAll(CH)].map(el => { const k = sigC(el); n[k] = (n[k] || 0) + 1; return { el, k: k + '~' + n[k] }; }); }
/** redessine (fn) l'écran `root` en gardant ses champs remplis, le curseur et le défilement ; un champ que la synchro a changé entre-temps prend la nouvelle valeur.
    o.focus : seulement le champ actif (redessin demandé par la personne : un formulaire envoyé doit se vider) · o.val === false : le champ actif reprend la main, pas son texte ·
    o.si : fonction, vraie si l'écran est resté le même */
export function avecGarde(root, fn, o) {
  o = o || {}; let S = null; try { if (root) { const a = document.activeElement; const L = o.focus ? (a && root.contains(a) && a.matches(CH) ? champs(root).filter(x => x.el === a) : []) : champs(root).filter(({ el }) => el === a || lire(el) !== defaut(el));
    S = { top: root.scrollTop, left: root.scrollLeft, ch: L.map(({ el, k }) => { let s = null, e = null; if (el === a) { try { s = el.selectionStart; e = el.selectionEnd; } catch (x) { } } return { k, v: lire(el), d: defaut(el), foc: el === a, s, e }; }) }; } } catch (e) { S = null; }
  const r = fn(); if (!S) return r;
  try { if (o.si && !o.si()) return r;
    if (S.ch.length) { const m = new Map(champs(root).map(x => [x.k, x.el])); S.ch.forEach(c => { const el = m.get(c.k); if (!el || el.disabled) return; if (o.val !== false && defaut(el) === c.d && lire(el) !== c.v) { if (coche(el)) el.checked = c.v; else el.value = c.v; }
      if (c.foc && document.activeElement !== el && (!document.activeElement || document.activeElement === document.body)) { try { el.focus({ preventScroll: true }); if (c.s != null) el.setSelectionRange(c.s, c.e); } catch (x) { } } }); }
    if (!o.focus) { if (root.scrollTop !== S.top) root.scrollTop = S.top; if (root.scrollLeft !== S.left) root.scrollLeft = S.left; }
  } catch (e) { console.warn('garde', e); }
  return r;
}
/* ── Tab : enregistrer un champ redessine l'écran PENDANT le passage au suivant → le suivant avait disparu, et ce qu'on tapait ensuite partait dans le vide. On note le champ
   visé avant, et on reprend la main sur son double (même identité, même rang). ── */
const FOC = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]';
const sigF = el => el.matches(CH) ? sigC(el) : [el.tagName, el.id, el.className].concat(el.getAttributeNames().filter(n => n.startsWith('data-')).map(n => n + '=' + el.getAttribute(n)), texte(el.textContent)).join('|');
const visable = root => [...root.querySelectorAll(FOC)].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
function tabFiable(e) {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return; const a = document.activeElement; if (!a || !a.matches || !a.matches(CH)) return;
  const zone = a.closest('#modal,#sheet,.view,#homeBody') || document.body; const L = visable(zone); const n = L[L.indexOf(a) + (e.shiftKey ? -1 : 1)]; if (!n || L.indexOf(a) < 0) return;
  const sig = sigF(n), rang = L.filter(x => sigF(x) === sig).indexOf(n);
  setTimeout(() => { if (n.isConnected) return; const act = document.activeElement; if (act && act !== document.body) return; const M = visable(zone.isConnected ? zone : document.body).filter(x => sigF(x) === sig); const d = M[rang] || M[0]; if (!d) return;
    d.focus(); if (d.tagName === 'INPUT' && d.select) try { d.select(); } catch (x) { } }, 0);
}
export const gardeEtat = () => ({ ctx: ctx0, choix: [...CHOIX.entries()] }); /* tests */
