// premium.js — 03/12/2026 (Ethan : « rendre le logiciel premium luxe, tant sur le visuel que sur la cohérence de tous les modules entre eux… même
// construction pour tous les modules, mais chaque module très adapté à son métier »). ESSAI À VALIDER : un habillage commun posé PAR-DESSUS l'existant,
// uniquement quand <html class="premium"> (interrupteur « ✨ Habillage premium (essai) » du menu des modules, gardé sur l'appareil : trace:premium).
// Rien n'est retiré ni déplacé : mêmes écrans, mêmes boutons, mêmes identifiants ; seules les apparences changent. Interrupteur éteint = appli inchangée.
// Règles (kit Tracé du 31/10, poussé plus loin) : une seule construction pour tous les modules —
//   · titre du module en bandeau (dégradé Nuit → couleur du module, titre Barlow, sous-titre clair), le « ? » dedans ;
//   · une seule navigation : pastilles qui défilent au téléphone (onglets RH, sous-onglets Compagnon, Commerce, Magasin, menu latéral Flotte / Affaire) ;
//   · cartes blanches à coins de 16 px, ombre légère ; chiffres clés en Barlow ; lignes de liste avec pastille d'icône ; boutons principaux Nuit ;
//   · une couleur par module (Chantier orange, Pilotage bleu, RH violet, Flotte vert, Affaire bleu nuit, Commerce améthyste, Magasin bronze…) —
//     seulement pour le bandeau, l'onglet actif et les repères, jamais pour le texte : lisibilité au soleil et avec des gants conservée (cibles ≥ 44 px).
const CSS = `
html.premium{--page:#F4F3F8;--surface:#FFFFFF;--plane:#ECEAF3;--line:#E4E1EC;--ink:#17142B;--ink2:#4A4660;--muted:#85819A;
  --pr-nuit:#2B1B5A;--pr-lav:#EEEAF8;--pr-lav2:#F6F4FC;--pr-sh1:0 1px 2px rgba(23,16,48,.06),0 1px 1px rgba(23,16,48,.03);--pr-sh2:0 14px 34px rgba(23,16,48,.14),0 3px 8px rgba(23,16,48,.06);
  --mod:#5E46B8;--mod2:#2B1B5A}
html.premium[data-mod="chantier"]{--mod:#E8501C;--mod2:#7A2A10}html.premium[data-mod="pilotage"]{--mod:#1F6FD0;--mod2:#16336E}
html.premium[data-mod="compagnon"]{--mod:#EB6834;--mod2:#6E2A12}html.premium[data-mod="rh"]{--mod:#5E46B8;--mod2:#2B1B5A}
html.premium[data-mod="flotte"]{--mod:#0E7C66;--mod2:#0B3D35}html.premium[data-mod="affaire"]{--mod:#2D5BA8;--mod2:#14284F}
html.premium[data-mod="commerce"]{--mod:#7A4FD6;--mod2:#2B1B5A}html.premium[data-mod="magasin"]{--mod:#A0661C;--mod2:#4A2E0B}
html.premium[data-mod="equipe"]{--mod:#4A6FB5;--mod2:#2B1B5A}html.premium[data-mod="aujourdhui"]{--mod:#5E46B8;--mod2:#2B1B5A}
html.premium,html.premium body{background:var(--page)}
html.premium .app{background:var(--page)}
/* ── titres de module : un bandeau, la même construction partout (eq- : Compagnon, Pilotage, Équipe, Commerce… ; af- : Flotte, Affaire ; Magasin) ── */
html.premium #eq-app .eq-scroll>h2.vt:first-of-type,html.premium #eq-app .af-titre,html.premium #eq-app .mag-head{
  position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:2px 0 12px;padding:16px 18px;border-radius:18px;color:#fff;
  background:linear-gradient(135deg,var(--mod2) 0%,var(--mod) 100%);box-shadow:0 14px 30px -20px var(--mod2)}
html.premium #eq-app .eq-scroll>h2.vt:first-of-type{padding-right:60px;font:700 25px/1.12 'Barlow Semi Condensed',system-ui,sans-serif;letter-spacing:.005em}
html.premium #eq-app .af-titre h1,html.premium #eq-app .mag-head h2.vt{margin:0;color:#fff;font:700 25px/1.12 'Barlow Semi Condensed',system-ui,sans-serif;letter-spacing:.005em}
html.premium #eq-app .eq-scroll>h2.vt:first-of-type .hint,html.premium #eq-app .eq-scroll>h2.vt:first-of-type small,html.premium #eq-app .af-titre .af-sous,html.premium #eq-app .mag-head h2.vt .hint{
  color:rgba(255,255,255,.8);font:500 13.5px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;flex-basis:100%;margin:0}
html.premium #eq-app .af-titre .af-sous{order:2}html.premium #eq-app .af-titre .af-actions{order:3;flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
html.premium #eq-app .eq-scroll>h2.vt:first-of-type .tuHelp{position:absolute;right:12px;top:50%;transform:translateY(-50%)}
html.premium #eq-app .eq-scroll>h2.vt:first-of-type .tuHelp,html.premium #eq-app .af-titre .tuHelp,html.premium #eq-app .mag-head .btn,html.premium #eq-app .mag-head .tuHelp{
  background:rgba(255,255,255,.16)!important;color:#fff!important;border-color:rgba(255,255,255,.38)!important;box-shadow:none!important}
html.premium #eq-app .af-titre .af-actions .tr-btn,html.premium #eq-app .af-titre .af-actions .af-btn{background:rgba(255,255,255,.14)!important;color:#fff!important;border:1px solid rgba(255,255,255,.4)!important;border-radius:12px!important;min-height:42px}
html.premium .app.wide #eq-app .eq-scroll>h2.vt:first-of-type,html.premium .app.wide #eq-app .af-titre h1,html.premium .app.wide #eq-app .mag-head h2.vt{font-size:30px}
html.premium .app.wide #eq-app .eq-scroll>h2.vt:first-of-type,html.premium .app.wide #eq-app .af-titre,html.premium .app.wide #eq-app .mag-head{padding:20px 24px}
html.premium .app.wide #eq-app .eq-scroll>h2.vt:first-of-type{padding-right:64px}
html.premium .rh2 .rh-head{background:linear-gradient(135deg,var(--mod2) 0%,var(--mod) 100%);border-radius:18px}
html.premium .app.wide #eq-app>h2.vt:first-of-type{font-size:30px;padding:20px 64px 20px 24px}
html.premium .ac-hi{font:700 30px/1.1 'Barlow Semi Condensed',system-ui,sans-serif;color:var(--pr-nuit)}
/* ── navigation : pastilles, partout ── */
html.premium .eq-subs,html.premium .rh-tabs,html.premium .af-segs,html.premium .eq-filtres,html.premium .mag-tabs{display:flex;flex-wrap:nowrap;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 2px 6px;margin:0 0 10px}
html.premium .eq-subs::-webkit-scrollbar,html.premium .rh-tabs::-webkit-scrollbar,html.premium .af-segs::-webkit-scrollbar,html.premium .af-nav::-webkit-scrollbar{display:none}
/* 04/12 (défaut pour tous) : les HAUTEURS MINIMALES de l'habillage ne passent jamais devant celles qu'un module a choisies (:where = priorité nulle) —
   l'habillage ne rapetisse donc jamais un bouton (gants) : là où le module ne dit rien, c'est la hauteur premium ; là où il dit, c'est la sienne, comme avant */
:where(html.premium .chip,html.premium .rh-tabs .btn,html.premium .eq-subs .chip){min-height:42px}
html.premium .chip,html.premium .rh-tabs .btn,html.premium .eq-subs .chip{flex:none;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink2);font-weight:600;font-size:14px;box-shadow:var(--pr-sh1);white-space:nowrap}
html.premium .chip.active,html.premium .rh-tabs .btn.on,html.premium .rh-tabs .btn.primary,html.premium .eq-subs .chip.active{background:var(--pr-nuit);color:#fff;border-color:var(--pr-nuit);box-shadow:0 6px 14px -8px var(--pr-nuit)}
html.premium .eq-subs.icoNav .chip{min-height:46px}
/* menu latéral Flotte / Affaire : au téléphone, une rangée de pastilles qui défile ; sur grand écran, une colonne sobre.
   04/12 : pastilles de menu à 48 px au téléphone, partout (= l'ancien menu d'Affaire ; gants : jamais plus petit qu'avant) */
@media (max-width:760px){
  html.premium .af-nav{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;overflow-x:auto;gap:8px;width:auto!important;max-width:100%!important;height:auto!important;min-height:0!important;padding:2px 2px 8px!important;margin:0 0 10px!important;background:none!important;border:0!important;box-shadow:none!important;position:static!important}
  html.premium .af-nav .af-nav__titre,html.premium .af-nav .af-nav__pied{display:none!important}
  html.premium .af-nav a,html.premium .af-nav button{flex:none!important;width:auto!important;min-height:48px!important;padding:0 16px!important;border-radius:999px!important;border:1px solid var(--line)!important;background:var(--surface)!important;color:var(--ink2)!important;font-weight:600!important;white-space:nowrap!important;box-shadow:var(--pr-sh1)!important}
  html.premium .af-nav [aria-current="page"],html.premium .af-nav .on,html.premium .af-nav .actif{background:var(--pr-nuit)!important;color:#fff!important;border-color:var(--pr-nuit)!important}
}
@media (min-width:761px){html.premium .af-nav{background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--pr-sh1)}
  html.premium .af-nav [aria-current="page"],html.premium .af-nav .on,html.premium .af-nav .actif{background:var(--pr-lav)!important;color:var(--pr-nuit)!important;box-shadow:inset 3px 0 0 var(--mod)}}
/* ── 04/12 : CADRE COMMUN DES MODULES (espace.js, mcModele) — la construction de Flotte et Affaire pour tous : menu des sous-parties à gauche sur grand écran,
   rangée de grosses pastilles en haut au téléphone (toujours visible : collée en haut quand on fait défiler). Mêmes repères que le menu de Flotte / Affaire. ── */
html.premium .mc-nav{display:flex;flex-direction:row;flex-wrap:nowrap;gap:8px;overflow-x:auto;scrollbar-width:none;padding:4px 2px 10px;margin:0 0 6px;position:sticky;top:0;z-index:6;background:var(--page)}
html.premium .mc-nav::-webkit-scrollbar{display:none}
html.premium .mc-nav__titre{display:none}
html.premium .mc-it{flex:none;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px 0 8px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink2);font:600 14px/1.15 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:var(--pr-sh1);cursor:pointer;white-space:nowrap;text-align:left}
html.premium .mc-it[aria-current="page"]{background:var(--pr-nuit);color:#fff;border-color:var(--pr-nuit);box-shadow:0 6px 14px -8px var(--pr-nuit)}
html.premium .mc-ic{flex:none;display:grid;place-items:center;width:24px;height:24px;color:var(--pr-nuit);font-size:16px;line-height:1} /* comme Flotte / Affaire : l'icône seule, sans pastille de fond */
html.premium .mc-ic svg{width:17px;height:17px}
html.premium .mc-it[aria-current="page"] .mc-ic{color:#fff}
html.premium .mc-it .eq-badge{margin-left:2px}
html.premium .mc-main{min-width:0}
html.premium .eq-cadre .ac-back[data-act="xsub"][data-v=""]{display:none} /* « ‹ Pilotage » : l'accueil du module est dans le menu */
html.premium .mc-cache,html.premium .mc-ancien{display:none!important}
html.premium #eq-app .eq-scroll>h2.vt:first-of-type .mc-sep,html.premium #eq-app .mag-head h2.vt .mc-sep,html.premium .rh2 .rh-head h2.vt .mc-sep{display:none}
html.premium .mc-oeil{margin-top:4px}
html.premium .mc-oeil-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}
html.premium .mc-oeil-it{display:flex;align-items:center;gap:12px;width:100%;min-height:66px;padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:var(--pr-sh1);text-align:left;font:inherit;color:inherit;cursor:pointer;transition:transform .12s ease,box-shadow .12s ease}
html.premium .mc-oeil-it:hover{transform:translateY(-1px);box-shadow:var(--pr-sh2)}
html.premium .mc-oeil-it .ic{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;flex:none;font-size:20px;background:var(--pr-lav)!important;color:var(--pr-nuit)}
html.premium .mc-oeil-it .tx{flex:1;min-width:0}html.premium .mc-oeil-it .tx b{display:block;font-size:15px}html.premium .mc-oeil-it .tx small{display:block;font-size:12.5px;color:var(--ink2);margin-top:1px}
html.premium .mc-oeil-it .chev{color:var(--muted);flex:none}
@container eq (min-width:880px){
  html.premium .mc{display:grid;grid-template-columns:252px minmax(0,1fr);gap:20px;align-items:start}
  html.premium .mc-nav{flex-direction:column;gap:2px;overflow:auto;position:sticky;top:10px;max-height:calc(100vh - 120px);padding:10px;margin:0;background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--pr-sh1)}
  html.premium .mc-nav__titre{display:block;font:700 11px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);padding:14px 10px 4px}
  html.premium .mc-it{width:100%;min-height:46px;padding:0 10px 0 8px;border:0;border-radius:12px;background:transparent;box-shadow:none;color:var(--ink);white-space:normal}
  html.premium .mc-it:hover{background:var(--pr-lav2)}
  html.premium .mc-it[aria-current="page"]{background:var(--pr-lav);color:var(--pr-nuit);box-shadow:inset 3px 0 0 var(--mod)}
  html.premium .mc-it[aria-current="page"] .mc-ic{color:var(--pr-nuit)}
  html.premium .mc-ic svg{width:20px;height:20px}
  html.premium .mc-t{flex:1;min-width:0}
  html.premium .mc-it .eq-badge{margin-left:auto}
}
html.premium .mc-oeil-grille{grid-template-columns:repeat(auto-fill,minmax(360px,1fr))}
/* RH : son bandeau a la même taille de titre que les autres, sous-titre dessous */
html.premium .rh2 .rh-head{padding:16px 18px}
html.premium .rh2 .rh-head h2.vt{display:block;font:700 25px/1.12 'Barlow Semi Condensed',system-ui,sans-serif;letter-spacing:.005em}
html.premium .rh2 .rh-head h2.vt .hint{display:block;margin-top:3px;font:500 13.5px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:rgba(255,255,255,.8)}
/* Flotte / Affaire sur grand écran : même alignement que le cadre commun (menu collé en haut à gauche, bandeau en haut de l'écran, même largeur de menu) ;
   le bandeau passe devant les alertes (Affaire : « Aucune grille de taux horaires » s'affichait au-dessus — déplacée sous le bandeau par espace.js, render) */
@container eq (min-width:880px){
  html.premium #eq-app .af-cadre{margin:0;column-gap:20px;grid-template-columns:252px minmax(0,1fr)}
  html.premium #eq-app .af-nav{top:10px}
  html.premium #eq-app .af-main{padding:0 0 80px}
}
/* Réglages (acces.js, paintCadre) : le même cadre ; le titre en bandeau comme les autres modules */
html.premium .app.wide .mc-adm{max-width:1240px;margin:0 auto}
html.premium .mc-adm .admHead h3{text-transform:none!important}
html.premium .mc-adm .admHead{position:relative;margin:2px 0 12px;padding:16px 18px;border-radius:18px;color:#fff;background:linear-gradient(135deg,var(--mod2) 0%,var(--mod) 100%);box-shadow:0 14px 30px -20px var(--mod2)}
html.premium .mc-adm .admHead h3{color:#fff;font:700 25px/1.12 'Barlow Semi Condensed',system-ui,sans-serif;letter-spacing:.005em}
html.premium .mc-adm .admHead .hint{color:rgba(255,255,255,.82);margin-top:4px}html.premium .mc-adm .admHead .hint b{color:#fff}
html.premium .mc-adm .admHead .tuHelp{position:absolute;right:12px;top:14px;background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.35)}
html.premium .mc-nav.admNav{flex:none;min-width:0;border-radius:0;font-size:inherit}
@container eq (min-width:880px){html.premium .mc-nav.admNav{border-radius:18px}}
/* Flotte / Affaire au téléphone : leur rangée de pastilles reste en haut, comme les autres modules */
@media (max-width:760px){html.premium .af-nav{position:sticky!important;top:0;z-index:6;background:var(--page)!important}}
/* ── cartes, tuiles, lignes ── */
html.premium .card:not(#cad-card),html.premium .af-carte,html.premium .rh2 .rh-c{background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--pr-sh1)}
html.premium .card h3,html.premium .af-carte h3{font:600 13px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
html.premium .ac-stat,html.premium .eq-tile,html.premium .af-kpi{background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:var(--pr-sh1)}
html.premium .ac-stat b,html.premium .eq-tile b,html.premium .af-kpi b,html.premium .af-kpi strong{font-family:'Barlow Semi Condensed',system-ui,sans-serif;font-weight:700;font-size:28px;color:var(--pr-nuit);font-variant-numeric:tabular-nums;letter-spacing:.01em}
html.premium .ac-row{background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:var(--pr-sh1);min-height:64px;margin:0 0 8px;transition:transform .12s ease,box-shadow .12s ease}
html.premium .ac-row:hover{transform:translateY(-1px);box-shadow:var(--pr-sh2)}
html.premium .ac-row .ic{border-radius:12px;background:var(--pr-lav)!important;color:var(--pr-nuit)}
html.premium .eq-row{border-radius:12px}
/* ── boutons et champs ── */
:where(html.premium .btn){min-height:44px}
:where(html.premium .btn.sm){min-height:38px}
:where(html.premium input.f,html.premium select.f,html.premium textarea.f){min-height:44px}
html.premium .btn{border-radius:12px;border-color:#D9D5E6;font-weight:600;font-size:14.5px;background:var(--surface);color:var(--pr-nuit);transition:background .12s ease,box-shadow .12s ease}
html.premium .btn:hover{background:var(--pr-lav2)}
html.premium .btn.primary,html.premium .tr-btn.primary,html.premium .af-btn.primary{background:var(--pr-nuit)!important;border-color:var(--pr-nuit)!important;color:#fff!important;box-shadow:0 8px 18px -12px var(--pr-nuit)}
html.premium .btn.primary:hover{background:#3A2775!important}
html.premium .btn.sm{font-size:13.5px}
html.premium input.f,html.premium select.f,html.premium textarea.f{border-radius:12px;border-color:#D9D5E6;background:#fff}
html.premium input.f:focus,html.premium select.f:focus,html.premium textarea.f:focus{outline:0;border-color:var(--mod);box-shadow:0 0 0 3px color-mix(in srgb,var(--mod) 22%,transparent)}
/* ── fenêtres ── */
html.premium #modal>div,html.premium .modal>div{border-radius:22px;box-shadow:var(--pr-sh2)}
/* ── grand écran : une colonne de lecture centrée ── */
html.premium .app.wide #eq-app{max-width:1240px;margin-left:auto;margin-right:auto}
@media (prefers-reduced-motion:reduce){html.premium .ac-row,html.premium .btn{transition:none}}
`;
/* 04/12 (Ethan : « le nouveau visuel des modules, comme ça tous pareil, c'est nickel : mets ça en par défaut définitif ») : l'habillage premium et le cadre commun
   des modules sont l'affichage de TOUT LE MONDE. L'interrupteur d'essai (trace:premium) n'est plus lu et n'est plus dans le menu des modules. L'ancien affichage
   reste dans le code, en secours seulement (jamais proposé dans l'appli) : localStorage « trace:classique » = « 1 » sur un appareil, puis recharger. */
const KEY = 'trace:classique';
export function premiumOn() { try { return localStorage.getItem(KEY) !== '1'; } catch (e) { return true; } }
export function premiumApply(on) { try { document.documentElement.classList.toggle('premium', !!on); } catch (e) { } }
export function premiumToggle() { const on = !premiumOn(); try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1'); } catch (e) { } premiumApply(on); return on; } /* secours / tests seulement : plus de bouton dans l'appli */
export function premiumMod(k) { try { const h = document.documentElement; const v = k || 'aujourdhui'; if (h.dataset.mod !== v) h.dataset.mod = v; } catch (e) { } }
export function premiumInit() { try { if (!document.getElementById('premium-css')) { const s = document.createElement('style'); s.id = 'premium-css'; s.textContent = CSS; document.head.appendChild(s); } premiumApply(premiumOn()); } catch (e) { } }
