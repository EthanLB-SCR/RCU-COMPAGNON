// cases.js — 18/12/2026 (Ethan : « pouvoir tout décocher / cocher plus rapidement ») : listes de calques à cocher du Concepteur
// (calques à importer d'un DXF, ◧ Calques affichés, ⚙ calques du réseau, 🪄 dessin auto).
//  · clic n'importe où sur la ligne (plus seulement sur la petite case) ;
//  · Maj + clic : toute la plage depuis le dernier clic prend le même état ;
//  · appuyer puis glisser sur les lignes : elles prennent toutes l'état de la première (cocher / décocher d'un geste) ;
//  · boutons « Tout cocher · Tout décocher · Inverser » (barreCases) là où la fenêtre n'a pas déjà les siens.
// Chaque case changée émet un « change » normal : la fenêtre met à jour ce qu'elle affiche comme pour un clic.
// Au doigt : pas de glisser (la liste défile), un appui sur la ligne coche / décoche ; le clavier (espace) reste comme avant.
const boxOf = tr => tr && tr.querySelector('input[type=checkbox]:not([disabled])');
const setBox = (cb, v) => { if (!cb || cb.disabled || cb.checked === v) return false; cb.checked = v; cb.dispatchEvent(new Event('change', { bubbles: true })); return true; };
const horsCase = t => t.closest('select,button,a,textarea,label') || (t.tagName === 'INPUT' && t.type !== 'checkbox');
export function casesRapides(root) {
  if (!root || root.dataset.casesRapides) return; root.dataset.casesRapides = '1';
  const rows = () => [...root.querySelectorAll('tr')].filter(tr => boxOf(tr));
  let last = null, handled = false;
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.pointerType === 'touch') return; const t = e.target; if (horsCase(t)) return;
    const tr = t.closest('tr'); const cb = boxOf(tr); if (!cb || !root.contains(tr)) return;
    e.preventDefault(); handled = true; const v = !cb.checked; const R = rows(); const i = R.indexOf(tr);
    if (e.shiftKey && last !== null && R[last]) { const a = Math.min(last, i), b = Math.max(last, i); for (let k = a; k <= b; k++) setBox(boxOf(R[k]), v); } else setBox(cb, v);
    last = i;
    const move = ev => { const el = document.elementFromPoint(ev.clientX, ev.clientY); const tr2 = el && el.closest && el.closest('tr'); if (tr2 && root.contains(tr2) && boxOf(tr2)) { setBox(boxOf(tr2), v); last = rows().indexOf(tr2); } };
    const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); setTimeout(() => { handled = false; }, 0); };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  root.addEventListener('click', e => {
    const t = e.target; const isBox = t.tagName === 'INPUT' && t.type === 'checkbox';
    if (handled) { handled = false; if (isBox) e.preventDefault(); return; } // déjà fait à l'appui (souris) : le clic ne rebascule pas la case
    if (isBox || horsCase(t) || !e.detail) return; // appui direct sur la case (doigt) ou clavier : comportement normal
    const tr = t.closest('tr'); const cb = boxOf(tr); if (cb && root.contains(tr)) { setBox(cb, !cb.checked); last = rows().indexOf(tr); }
  }, true);
}
// barre « Tout cocher · Tout décocher · Inverser » posée juste avant la liste
export function barreCases(root, o = {}) {
  if (!root || !root.parentNode || (root.previousElementSibling && root.previousElementSibling.classList.contains('casesBar'))) return;
  const b = document.createElement('div'); b.className = 'casesBar';
  b.innerHTML = `<button type="button" class="btn sm" data-cases="1">☑ Tout cocher</button><button type="button" class="btn sm" data-cases="0">☐ Tout décocher</button><button type="button" class="btn sm" data-cases="inv">⇄ Inverser</button><span class="casesAide">Maj + clic : une plage · appuyer et glisser : plusieurs d'un coup</span>`;
  b.addEventListener('click', e => { const k = e.target.closest('[data-cases]'); if (!k) return; const m = k.dataset.cases;
    [...root.querySelectorAll('tr')].forEach(tr => { const cb = boxOf(tr); if (cb) setBox(cb, m === 'inv' ? !cb.checked : m === '1'); }); if (o.after) o.after(); });
  root.parentNode.insertBefore(b, root); css();
}
export function aideCases(root) { if (!root || !root.parentNode || (root.nextElementSibling && root.nextElementSibling.classList.contains('casesAide'))) return; const d = document.createElement('div'); d.className = 'casesAide'; d.textContent = 'Clic sur la ligne · Maj + clic : une plage · appuyer et glisser : plusieurs d\'un coup'; root.parentNode.insertBefore(d, root.nextSibling); css(); }
function css() { if (document.getElementById('casesCss')) return; const s = document.createElement('style'); s.id = 'casesCss'; s.textContent = '.casesBar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 4px}.casesAide{color:#6b7280;font-size:11.5px}div.casesAide{margin:2px 0 4px}[data-cases-rapides] tr{cursor:pointer;user-select:none}'; document.head.appendChild(s); }
