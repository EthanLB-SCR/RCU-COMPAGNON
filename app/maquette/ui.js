// ui.js — 03/12/2026 : MISE EN PAGE ALLÉGÉE du Concepteur (Ethan : « alléger le traceur quand l'écran n'est pas grand, l'espace de travail prend trop peu de place…
// moderne, ventilé »). Ne touche à aucun outil : les boutons gardent leurs identifiants et leurs actions (main.js, fonds.js…), ils sont seulement rangés.
//  · menus « Fond ▾ » (plans de fond, vue aérienne, calage du plan actif) et « ⋯ » (JSON de secours, tout effacer) : un seul ouvert à la fois ; Échap, un clic
//    ailleurs ou un outil choisi le ferment (l'outil armé — échelle, 2 points, déplacer — se fait ensuite sur le dessin) ; curseur d'opacité et « afficher » le laissent ouvert ;
//    le guide pas à pas (src/tuto.js) ouvre le menu quand l'étape montre un outil rangé dedans (window.TUTO_OPEN_POP)
//  · « Fond » montre le nombre de plans ; le lien « onglet Fond » ouvre le panneau sur cet onglet
//  · panneau de droite repliable par la poignée du bord du dessin — choix gardé sur ce poste ; une alerte de dilatation touchée dans la barre d'état le rouvre (onglet Notes)
//  · onglets du panneau : une icône au-dessus du nom (les 7 onglets tiennent dans 340 px)
//  · légende repliable en pastille (repliée d'office sur les écrans de portable) — choix gardé sur ce poste ; les versions d'une étude restent affichées
//  · barre d'état sur une ligne : la molette la fait défiler, un fondu à droite dit qu'il y a la suite
const $=s=>document.querySelector(s);
const LS={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
const K_PANNEAU='trace:maquette:panneau',K_LEGENDE='trace:maquette:legende';
const resize=()=>{try{window.dispatchEvent(new Event('resize'));}catch(e){}};
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

/* ── menus ── */
const POPS=[['#tbFond','#popFond'],['#tbPlus','#popPlus']];
function closePops(except){POPS.forEach(([b,p])=>{const B=$(b),P=$(p);if(!B||!P||P===except)return;P.classList.remove('show');B.classList.remove('open');B.setAttribute('aria-expanded','false');});}
function openPop(p){const pair=POPS.find(x=>x[1]===p);if(!pair)return;const B=$(pair[0]),P=$(p);if(!P)return;closePops(P);P.classList.add('show');if(B){B.classList.add('open');B.setAttribute('aria-expanded','true');}if(p==='#popFond')fondSync();}
function initPops(){
  POPS.forEach(([b,p])=>{const B=$(b),P=$(p);if(!B||!P)return;
    B.addEventListener('click',e=>{e.stopPropagation();if(P.classList.contains('show'))closePops();else openPop(p);});
    // un outil choisi (bouton) ferme le menu APRÈS son action ; un fichier choisi aussi ; curseur, case à cocher et étiquette du fichier : le menu reste ouvert
    P.addEventListener('click',e=>{const t=e.target.closest('button');if(t&&P.contains(t))setTimeout(()=>closePops(),0);});
    P.addEventListener('change',e=>{if(e.target&&e.target.type==='file')setTimeout(()=>closePops(),0);});});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('.popw'))closePops();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePops();});
  // lien « onglet Fond » : panneau ouvert sur l'onglet Fond
  document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('[data-go-tab]');if(!g)return;panneau(true);const t=document.querySelector(`.tabs button[data-tab="${g.dataset.goTab}"]`);if(t)t.click();});
}
/* « Fond » : nombre de plans (bgToolsSync de main.js montre / cache #bgTools à chaque changement de plans) */
function fondSync(){let n=0;try{n=window.MAQ&&window.MAQ.bg&&window.MAQ.bg.plans?window.MAQ.bg.plans().length:0;}catch(e){n=0;}
  const c=$('#tbFondN');if(c){c.textContent=n?String(n):'';c.hidden=!n;}const a=$('#popFondAct');if(a)a.hidden=!n;
  const b=$('#tbFond');if(b)b.title='plans de fond'+(n?` (${n} plan${n>1?'s':''})`:'')+' : ajouter un plan (DXF, PDF, image), vue aérienne, caler le plan actif';}
function initFond(){const t=$('#bgTools');if(t&&window.MutationObserver)new MutationObserver(fondSync).observe(t,{attributes:true,attributeFilter:['style']});fondSync();}

/* ── panneau de droite ── */
function panneau(ouvert){const app=$('.app');if(!app)return;const off=!ouvert;const chg=app.classList.contains('aside-off')!==off;app.classList.toggle('aside-off',off);
  const t=$('#asideTog');if(t){const lab=off?'Ouvrir le panneau de droite (sélection, lignes, soudures, nomenclature, notes, fond, règles)':'Replier le panneau de droite : le dessin prend toute la largeur';t.title=lab;t.setAttribute('aria-label',lab);t.setAttribute('aria-expanded',String(!off));}
  if(chg)resize();}
function initPanneau(){const t=$('#asideTog');
  if(t)t.addEventListener('click',()=>{const off=!$('.app').classList.contains('aside-off');LS.set(K_PANNEAU,off?'replie':'ouvert');panneau(!off);});
  const f=$('#foot');if(f)f.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-dx]')&&window.innerWidth>800)panneau(true);}); /* alerte de dilatation → onglet Notes visible */
  panneau(LS.get(K_PANNEAU)!=='replie');}
const TAB_IC={sel:'<path d="M6 3.5l12.5 6.2-5.6 1.7-2.2 5.6z"/><path d="M12.9 11.4l4.6 4.6"/>',lignes:'<path d="M3.5 17l5-6 4 3 8-8.5"/><circle cx="3.5" cy="17" r="1.4"/><circle cx="20.5" cy="5.5" r="1.4"/>',
  soud:'<circle cx="12" cy="12" r="5.5"/><path d="M2.5 12h4M17.5 12h4"/>',nomen:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle class="fi" cx="4.8" cy="6.5" r="1.3"/><circle class="fi" cx="4.8" cy="12" r="1.3"/><circle class="fi" cx="4.8" cy="17.5" r="1.3"/>',
  notes:'<path d="M5.5 3.5h9l4 4v13h-13z"/><path d="M14.5 3.5v4h4"/><path d="M8.5 12h7M8.5 16h5"/>',fond:'<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.8L12 17.3l8.5-4.5"/><path d="M3.5 16.6L12 21l8.5-4.4"/>',
  regles:'<path d="M3.5 15.5L15.5 3.5l5 5-12 12z"/><path d="M7.5 11.5l2 2M10.5 8.5l2 2M13.5 5.5l2 2"/>'};
function initOnglets(){document.querySelectorAll('.tabs button[data-tab]').forEach(b=>{if(b.querySelector('svg'))return;const ic=TAB_IC[b.dataset.tab];if(!ic)return;
  const txt=b.textContent.trim();if(!b.title)b.title=txt;const court={nomen:'Nomencl.'}[b.dataset.tab]||txt;b.setAttribute('aria-label',txt);
  b.innerHTML=svg(ic)+`<span class="tl">${court.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</span>`;});}

/* ── légende ── */
function initLegende(){const L=document.querySelector('main .legend');if(!L)return;
  const b=document.createElement('button');b.type='button';b.className='legTog';b.setAttribute('aria-expanded','true');
  L.insertBefore(b,L.firstChild);
  const set=fold=>{L.classList.toggle('fold',fold);b.setAttribute('aria-expanded',String(!fold));
    b.innerHTML=fold?svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle class="fi" cx="12" cy="7.8" r="1.1"/>')+'<span>Légende</span>':svg('<path d="M7 7l10 10M17 7L7 17"/>');
    b.title=fold?'afficher la légende (couleurs, soudures, fausses coupes) et les gestes de la souris':'replier la légende';};
  b.addEventListener('click',()=>{const fold=!L.classList.contains('fold');LS.set(K_LEGENDE,fold?'repliee':'ouverte');set(fold);});
  const pref=LS.get(K_LEGENDE);const petit=window.innerHeight<=760||window.innerWidth<=1440;
  set(pref?pref==='repliee':petit);}

/* ── barre d'état ── */
function initPied(){const f=$('#foot');if(!f)return;
  const more=()=>{f.classList.toggle('more',f.scrollWidth-f.clientWidth-f.scrollLeft>2);};
  f.addEventListener('wheel',e=>{if(f.scrollWidth<=f.clientWidth)return;if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){f.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
  f.addEventListener('scroll',more,{passive:true});window.addEventListener('resize',more);
  if(window.MutationObserver)new MutationObserver(more).observe(f,{childList:true,subtree:true,characterData:true});more();}

function init(){for(const [n,fn] of [['menus',initPops],['fond',initFond],['onglets',initOnglets],['panneau',initPanneau],['légende',initLegende],['pied',initPied]]){try{fn();}catch(e){console.warn('ui '+n,e);}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.TUTO_OPEN_POP=pop=>{const pair=POPS.find(([,p])=>$(p)===pop);if(pair)openPop(pair[1]);}; /* guide pas à pas (src/tuto.js) : montre un outil rangé dans un menu */
window.TUTO_CLOSE_POP=()=>closePops();
window.MAQ_UI={closePops,openPop,panneau,fondSync}; /* tests */
