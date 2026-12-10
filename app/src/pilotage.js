// pilotage.js — 31/10/2026 (lot PI) : PILOTAGE V1 (module du bandeau « Tracé Pilotage »).
//  · Planning simplifié (option « planning_simple ») : UN écran — la semaine, un bloc par chantier, une ligne par personne, qui est où chaque jour (fériés, hors contrat,
//    autre chantier) ; placer en 3 touchers (personne ou équipe → chantier → « Placer », jours libres cochés d'office) ; « Copier la semaine dernière » ;
//    le planning détaillé d'avant (secteurs, équipes A–J, glisser-déposer, nouvelle personne) reste derrière « Plus d'options ».
//  · « Demain : chantier X » dans Moi (Compagnon) et sur l'accueil du gars.
//  · Production par équipe (option « prod_tableau ») : tableau jour / semaine par équipe (soudures, manchons, ml si connus, heures), objectif vs réalisé + barre,
//    chantiers comptés DITS à l'écran (fiches de soudure présentes sur l'appareil — aucune lecture serveur nouvelle), impression A4 (charte docHTML).
//  · Pointage : états en 3 étapes (déclaré → chef → conducteur), anomalies (fin manquante, pas de pause, journée > 12 h, fin ajoutée après coup), trace (qui a validé / corrigé).
// Les données restent celles d'espace.js : X = contexte fourni par espace.js à CHAQUE appel (données du rendu courant), jamais gardé ici.
import {docHTML,LOGO_PNG} from './charte.js'; /* 08/12 (lot C) : le planning porte le logo SCR */
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nb=n=>Number(n).toLocaleString('fr-FR');
const r1=n=>Math.round((+n||0)*10)/10;
const JL=['L','M','M','J','V'];
/* 08/12 (lot C, Ethan, Word v2 L8 : « pas plus joli ni plus pratique : garde que le par chantier, et pars sur quelque chose de beaucoup plus design, le logo SCR ») :
   le planning aux couleurs de la charte SCR (anthracite #3a3636, orange #e8501c) — bandeau de la semaine avec le logo, une carte par chantier (en-tête sombre, liseré
   orange, nombre de personnes), une pastille aux initiales par personne, ✓ sur les jours du chantier. Mêmes boutons, mêmes actions : seul l'habillage change. */
const FAMC={direction:'#6b4bd6',encadrement:'#1f6fd0',terrain:'#eb6834',support:'#2a9d5c',exterieur:'#8a877f'};
let PLCSS=false;function planCss(){if(PLCSS||typeof document==='undefined')return;PLCSS=true;const st=document.createElement('style');st.id='css-planning-0812';st.textContent=`
.pi-brand{display:flex;align-items:center;gap:14px;margin:6px 0 10px;padding:12px 16px;border-radius:16px;background:#fff;border:1px solid #e7e3df;box-shadow:0 1px 2px rgba(34,31,31,.05),0 8px 22px rgba(34,31,31,.06)}
.pi-brand .pi-logo{width:74px;height:auto;flex:0 0 auto}.pi-brand .pi-bt{flex:1;min-width:0}.pi-brand .k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#e8501c;font-weight:800}
.pi-brand .t{font-size:20px;font-weight:800;color:#221f1f;line-height:1.15}.pi-brand .t span{font-size:13px;font-weight:600;color:#766f6f}
.pi-brand+.pi-sum,.pi-brand+div+.pi-sum{display:none}.pi-kpis{display:flex;gap:8px;flex-wrap:wrap}.pi-kpis span{display:flex;flex-direction:column;align-items:center;min-width:76px;padding:6px 10px;border-radius:12px;background:#f7f4f1;font-size:11px;color:#766f6f}
.pi-kpis b{font-size:18px;color:#221f1f;line-height:1.1}.pi-kpis .bad{background:#fdf0ea}.pi-kpis .bad b{color:#c2410c}
@media(max-width:640px){.pi-brand{flex-wrap:wrap}.pi-brand .pi-logo{width:56px}.pi-kpis{width:100%}.pi-kpis span{flex:1;min-width:0}}
.pi-sites{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,430px),1fr));gap:14px;align-items:start}
.pi-site{padding:0!important;overflow:hidden;border-radius:16px!important;border:1px solid #e7e3df!important;box-shadow:0 1px 2px rgba(34,31,31,.05),0 8px 22px rgba(34,31,31,.06)}
.pi-site>*:not(.pi-sh){margin-left:12px;margin-right:12px}.pi-site>.pi-row,.pi-site>button.pi-row{width:calc(100% - 24px)!important;box-sizing:border-box}.pi-site>.pi-add{margin:8px 12px 12px;width:calc(100% - 24px);border-style:dashed}
.pi-enc{display:flex;flex-wrap:wrap;gap:6px;margin:-2px 0 8px}.pi-enc span{font-size:13px;padding:4px 10px;border-radius:999px;background:#fff1ea;color:#221f1f}.pi-enc em{font-style:normal;font-weight:800;color:#b8400f;margin-right:4px}
.pi-site .pi-sh{display:flex!important;align-items:center;gap:10px;margin:0 0 8px!important;padding:12px 14px 11px 18px;background:linear-gradient(135deg,#3a3636,#221f1f);color:#fff;position:relative}
.pi-site .pi-sh::before{content:'';position:absolute;left:0;top:0;bottom:0;width:6px;background:#e8501c}
.pi-sht{flex:1;min-width:0;display:flex;flex-direction:column}.pi-site .pi-sh b{font-size:16px!important;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pi-site .pi-sh .hint{color:#d9d2cf!important;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pi-site .pi-sh .n{margin-left:auto!important;flex:0 0 auto;min-width:32px;height:32px;border-radius:999px;background:#e8501c;color:#fff!important;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:14px}
.pi-row{grid-template-columns:30px minmax(0,1fr) repeat(5,34px)!important}.pi-row.pi-head,.pi-row.pi-met{grid-template-columns:minmax(0,1fr) repeat(5,34px)!important}
@media(min-width:700px){.app.wide .pi-row{grid-template-columns:30px minmax(0,1fr) repeat(5,44px)!important}.app.wide .pi-row.pi-head,.app.wide .pi-row.pi-met{grid-template-columns:minmax(0,1fr) repeat(5,44px)!important}}
.pi-av{width:28px;height:28px;border-radius:50%;background:var(--c,#8a877f);color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;letter-spacing:.02em}
.pi-c.on{background:#e8501c;color:#fff;box-shadow:inset 0 -2px 0 rgba(0,0,0,.12)}.pi-c.h.today{color:#e8501c}.pi-c.h.today b{color:#e8501c}
.pi-team{display:inline-flex!important;margin:8px 0 2px;padding:3px 10px;border-radius:999px;background:#fdf0ea;color:#9a3410;font-weight:700;font-size:11.5px;border:0}
.pi-site .eq-plfd summary{font-size:12px}`;document.head.appendChild(st);}
const CSS=`
/* 31/10 (lot PI) : affichage étroit sur grand écran (.app sans « affichage large ») — les grilles qui suivent la largeur de l'ÉCRAN (hub, compteurs) restent en une colonne */
.app:not(.wide) .eq-hubrows{grid-template-columns:1fr}.app:not(.wide) .eq-kpis{grid-template-columns:repeat(2,1fr)}
.eq-hubmore{grid-column:1/-1;margin:-4px 0 4px}.eq-hubmore[open]>summary{color:var(--ink,#222)}
.pi-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}.pi-vue{display:inline-flex;flex-wrap:wrap;gap:6px}.pi-vue .chip{min-height:44px}.pi-bar .btn{min-height:44px}.pi-bar .btn.sm{min-height:36px;font-size:13px}
.pi-sum{font-size:13px;color:var(--ink2,#555);margin:0 0 8px}.pi-sum b{color:var(--ink,#222)}.pi-sum .bad{color:#9a3410}
.pi-panel{border:2px solid #e8501c;border-radius:16px;padding:12px;margin:0 0 10px;background:var(--surface,#fff)}
.pi-panel h3{margin:0 0 6px;font-size:15px}.pi-step{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#777);font-weight:700;margin:8px 0 4px}
.pi-who{display:flex;flex-wrap:wrap;gap:6px}.pi-pick{display:grid;grid-template-columns:1fr;gap:6px}
.pi-pick .btn,.pi-who .btn{min-height:44px;text-align:left;justify-content:flex-start;white-space:normal;line-height:1.2}
@media(min-width:700px){.app.wide .pi-pick{grid-template-columns:repeat(2,1fr)}}
.pi-days{display:flex;gap:6px;flex-wrap:wrap}.pi-days .chip{min-height:44px;min-width:58px;justify-content:center;flex-direction:column;line-height:1.1;display:inline-flex;align-items:center}
.pi-days .chip small{font-size:10.5px;opacity:.8;font-weight:400}.pi-days .chip.fer{border-style:dashed}
.pi-go{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.pi-go .btn{min-height:44px}.pi-go .btn.primary{flex:1 1 220px}
.pi-tray{display:flex;flex-wrap:wrap;gap:6px}.pi-chip{display:inline-flex;flex-direction:column;align-items:flex-start;min-height:44px;padding:6px 12px;border-radius:14px;border:1px solid var(--line,#ddd);background:var(--surface,#fff);text-align:left;font:inherit;color:inherit;max-width:100%}
.pi-chip b{font-size:13.5px}.pi-chip small{font-size:11.5px;color:var(--ink2,#666)}.pi-chip.team{border-color:#e9b9a4;background:#fdf3ee}.pi-chip.sel{border-color:#e8501c;box-shadow:0 0 0 2px #e8501c inset}
.pi-sites{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:900px){.app.wide .pi-sites{grid-template-columns:repeat(2,1fr)}}@media(min-width:1300px){.app.wide .pi-sites{grid-template-columns:repeat(3,1fr)}}
.pi-site{margin:0}.pi-site .pi-sh{display:flex;align-items:baseline;gap:8px;margin:0 0 6px}.pi-site .pi-sh b{font-size:15px}.pi-site .pi-sh .n{margin-left:auto;font-weight:700;color:#e8501c}
.pi-row{display:grid;grid-template-columns:minmax(0,1fr) repeat(5,34px);gap:4px;align-items:center;width:100%;min-height:44px;padding:2px 0;border:0;border-top:1px solid var(--line,#eee);background:none;font:inherit;color:inherit;text-align:left}
@media(min-width:700px){.app.wide .pi-row{grid-template-columns:minmax(0,1fr) repeat(5,44px)}}.pi-short{display:none}@media(max-width:520px){.pi-full{display:none}.pi-short{display:inline}}
.pi-panel .eq-tb{min-width:44px;min-height:40px;font-size:14px}
.pi-row.pi-head{min-height:0;border-top:0;padding:0 0 2px}.pi-row .pi-n{min-width:0;overflow:hidden}.pi-row .pi-n b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pi-row .pi-n small{display:block;font-size:11px;color:var(--ink2,#666);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pi-c{display:flex;align-items:center;justify-content:center;height:30px;border-radius:8px;background:var(--plane,#f1f0ec);font-size:12px;font-weight:700;color:var(--muted,#888)}
.pi-c.on{background:#e8501c;color:#fff}.pi-c.on.warn{background:#b8740f}.pi-c.abs{background:#dbe8fb;color:#173f7d;font-size:13px}.pi-absc .eq-row{min-height:0;padding:6px 0}.pi-absc .bad{color:#9b2c22;font-weight:700} /* 03/12 : absents (congés accordés, absences posées) */.pi-c.oth{background:#e8e4f6;color:#3b2d7a;font-size:10px;font-weight:600}.pi-c.fer{background:repeating-linear-gradient(135deg,#eceae3 0 5px,#f7f6f2 5px 10px);color:#8a8578}.pi-c.on.fer{background:#e8501c;color:#fff}.pi-c.out{background:none;color:#bbb}
.pi-c.h{background:none;height:auto;flex-direction:column;font-size:10.5px;font-weight:600;color:var(--ink2,#666);line-height:1.1}.pi-c.h b{font-size:13px;color:var(--ink,#222)}.pi-c.h i{font-style:normal;font-size:9.5px;color:#9a3410}.pi-c.h.today b{color:#e8501c}
.pi-team{font-size:11.5px;font-weight:700;color:var(--ink2,#555);margin:6px 0 0;display:flex;align-items:center;gap:6px;min-height:34px;border:0;background:none;padding:0;font-family:inherit}
.pi-add{margin-top:6px;min-height:44px;width:100%}
/* 01/11 soir : planning UNIQUE — recherche, filtres, options, fiche, météo, glisser-déposer */
.pi-q{width:100%;min-height:48px;font-size:16px;margin:0 0 8px}.pi-qn{margin:-4px 0 8px;font-weight:700}
.pi-opt{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.pi-opt .btn{min-height:40px;font-size:13px}
.pi-poste{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.pi-poste .chip{min-height:40px}
@media(max-width:620px){.pi-poste{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px;scrollbar-width:thin}.pi-poste .chip{flex:none}} /* téléphone : une seule ligne qui défile */
.pi-more{margin:0 0 8px}.pi-more>summary{min-height:44px;display:flex;align-items:center;cursor:pointer}.pi-more[open]>summary{margin-bottom:4px}
.pi-site.over{outline:3px dashed #e8501c;outline-offset:2px}.pi-chip.dragging{opacity:.45}
.pi-row.pi-met{min-height:0;border-top:0;padding:0 0 2px}.pi-row.pi-met .pi-c{background:none;height:auto;flex-direction:column;font-size:13px;line-height:1.1;color:var(--ink2,#555)}.pi-row.pi-met .pi-c b{font-size:10.5px;font-weight:600}
.pi-site .eq-plfd{margin:0 0 6px}
.pi-mag{display:block;white-space:normal}.pi-mag .mag-pb{min-height:30px;font-size:12px;margin:2px 4px 0 0}
.pi-autres{margin-top:8px}.pi-autres>summary{min-height:44px;display:flex;align-items:center;cursor:pointer}
.pi-leg{display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;color:var(--ink2,#666);margin:8px 0 0}.pi-leg span{display:inline-flex;align-items:center;gap:4px}.pi-leg .pi-c{width:18px;height:18px;font-size:10px}
.pi-dem{display:flex;gap:10px;align-items:flex-start}.pi-dem .ic{font-size:22px;line-height:1}.pi-dem b{font-size:15px}.pi-dem .eq-s{margin-top:2px}
.pi-et{display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11.5px;margin-top:3px}.pi-et span{display:inline-flex;align-items:center;gap:3px;padding:1px 8px;border-radius:999px;border:1px solid var(--line,#ddd);color:var(--ink2,#666);background:var(--surface,#fff)}
.pi-et span.ok{border-color:#9bd3b0;background:#e6f5ec;color:#15673a}.pi-et span.bad{border-color:#f0b9b4;background:#fdeeec;color:#8a1f1f}.pi-et span.ink{border-color:#c9c2ee;background:#efecfb;color:#3b2d7a}.pi-et i{font-style:normal;color:#bbb}
.pi-ano{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.pi-ano span{font-size:11.5px;padding:1px 8px;border-radius:999px;background:#fff4d6;border:1px solid #f0c76a;color:#7a5200}.pi-ano span.bad{background:#fdeeec;border-color:#f0b9b4;color:#8a1f1f}
.pi-trace{font-size:11.5px;color:var(--ink2,#666);margin-top:3px;line-height:1.35}
.pi-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 0}.pi-form label{font-size:12px;color:var(--ink2,#666);display:block}.pi-form input,.pi-form select{width:100%;min-height:44px}.pi-form .full{grid-column:1/-1}.eq-cbloc{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:6px 0 -2px;padding-top:8px;border-top:1px solid var(--line,#e5e2da)}.eq-cbloc:first-of-type{border-top:0}.eq-cbloc b{font-size:13.5px;color:var(--ink,#1B1530)}.eq-cbloc span{font-size:12px;color:var(--muted,#6b6880)}
.eq-cres{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 12px;border-radius:12px;background:var(--plane,#f4f2ee);border:1px solid var(--line,#e5e2da)}.eq-cres>div{display:flex;flex-direction:column;gap:2px;min-width:0}.eq-cres span{font-size:12px;color:var(--muted,#6b6880)}.eq-cres b{font-size:14px;color:var(--ink,#1B1530);font-variant-numeric:tabular-nums}.eq-cres .eq-cres-apres b{color:#1f6f3f}.eq-cres b.eq-cres-ko{color:#9b2c22}.eq-cnote{font-weight:400;color:var(--muted,#6b6880);font-size:12px}
@media (max-width:480px){.eq-cres{grid-template-columns:1fr}}
.eq-cmode{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 0}.eq-cmode .chip{min-height:44px;flex:1 1 140px;justify-content:center}
.eq-corrform[data-mode="direct"] .eq-cm-h{display:none!important}.eq-corrform:not([data-mode="direct"]) .eq-cm-d{display:none!important}
.eq-cdrow{display:grid;grid-template-columns:1fr 150px;gap:8px}.eq-cdrow[hidden]{display:none}@media (max-width:480px){.eq-cdrow{grid-template-columns:1fr 120px}}
.eq-cdh{display:block;font-size:11.5px;color:var(--muted,#6b6880);margin-top:2px;line-height:1.3}
.eq-cnuit{display:flex!important;align-items:center;gap:8px;min-height:44px;font-size:13px!important;color:var(--ink,#1B1530)!important}.eq-cnuit input{width:22px!important;height:22px;min-height:0!important;flex:0 0 auto}
.pe-nomw{display:flex;align-items:center;gap:6px}.pe-nomw .pe-nom{flex:1;min-width:0}.pe-ph{flex:0 0 auto;min-height:40px;min-width:52px;white-space:nowrap}.pe-nom{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:2px 0;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}.pe-nom:hover b{text-decoration:underline}.pe-voir{color:var(--mod,#5E46B8);font-weight:600}
.pe-ouvert>td{background:color-mix(in srgb,var(--mod,#5E46B8) 6%,transparent)}.pe-det>td{background:var(--plane,#f6f5f1);padding:6px 10px!important}.pe-j{padding:5px 0;border-bottom:1px dashed var(--line,#e5e2da);font-size:13px;line-height:1.4}.pe-j:last-child{border-bottom:0}.pe-j-ko{color:#9b2c22}
.pe-nuit{display:inline-block;font-size:11.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#1f2a4d;color:#fff}.pe-jours{margin:0 0 6px}.pe-jours .chip[disabled]{opacity:.45}.pe-tab summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px;list-style:none}.pe-tab summary::-webkit-details-marker{display:none}.pe-tab summary::before{content:'▸';margin-right:4px}.pe-tab[open] summary::before{content:'▾'}
.pi-pts .eq-row{min-height:44px}
.pi-pm{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.pi-pm .chip{min-height:40px}
.pi-tab{width:100%;border-collapse:collapse;font-size:13px}.pi-tab th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink2,#666);text-align:right;padding:4px 4px;font-weight:700}.pi-tab th:first-child{text-align:left}
.pi-tab td{padding:6px 4px;border-top:1px solid var(--line,#eee);text-align:right;font-variant-numeric:tabular-nums;vertical-align:top}.pi-tab td:first-child{text-align:left;min-width:0;word-break:break-word}.pi-tab td:first-child small{display:block;color:var(--ink2,#666);font-size:11px}
.pi-tab th:not(:first-child),.pi-tab tr:not(.bar)>td:not(:first-child){width:54px;white-space:nowrap;padding-left:6px}.pi-tab th:last-child,.pi-tab tr:not(.bar)>td:last-child{width:64px}@media(max-width:400px){.pi-tab{font-size:12.5px}.pi-tab th{font-size:10px;padding:4px 2px}.pi-tab td{padding:6px 2px}.pi-tab th:not(:first-child),.pi-tab tr:not(.bar)>td:not(:first-child){width:44px;padding-left:5px}.pi-tab th:last-child,.pi-tab tr:not(.bar)>td:last-child{width:60px}}
.pi-tab tr.bar td{border-top:0;padding-top:0;text-align:left}.pi-tab tr.tot td{font-weight:700;border-top:2px solid var(--ink,#333)}
.pi-g{height:10px;border-radius:6px;background:var(--plane,#eee);overflow:hidden;margin:2px 0}.pi-g i{display:block;height:100%;background:#e8501c;border-radius:6px}.pi-g.rel i{background:#9b93c9}.pi-g.ok i{background:#1f9d55}
.pi-gl{font-size:11.5px;color:var(--ink2,#666)}
.pi-scope{font-size:12px;color:var(--ink2,#555);line-height:1.45;margin:6px 0 0}.pi-scope .ok{color:#15673a}.pi-scope .no{color:#9a3410}.pi-scope .btn{min-height:34px;padding:4px 10px;font-size:12.5px;margin:4px 6px 0 0}
`;
let cssDone=false;
export function piInit(){if(cssDone||typeof document==='undefined')return;cssDone=true;try{const st=document.createElement('style');st.id='css-lot-pi';st.textContent=CSS;document.head.appendChild(st);}catch(e){}}

/* ═══ POINTAGE : états, anomalies, trace ═══ */
/* 3 étapes visibles par tous (le gars d'abord) : déclaré → validé chef → validé conducteur ; le pointage d'un chef (ou d'un chantier sans chef) n'a pas d'étape « chef »
   07/12 nuit (lot C, Ethan Word v2 L18) : + la validation DÉFINITIVE (responsable d'exploitation et au-dessus) ; le conducteur peut valider sans le visa du chef (l'étape
   « chef » reste alors en ○, sautée) ; chaque étape dit qui. */
export function piEtapes(x,X,court){const c=X.calc(x);const chef=X.valChefOnly(x),fin=X.valFinal(x),def=X.valDef?X.valDef(x):false;const noChef=X.estChef(x.p)||X.sansChef(x);
  if(c.enCours)return `<span class="pi-et"><span>⏱ en cours</span></span>`;
  const d1=c.manque&&!fin&&!chef?'<span class="bad">⚠ fin manquante</span>':'<span class="ok">✓ déclaré</span>';
  const niv=v=>X.vNiv?X.vNiv(v):(X.estChef(v.by)?1:2);
  const vc=x.val.filter(v=>niv(v)===1).pop(),vf=x.val.filter(v=>niv(v)===2).pop()||null,vd=x.val.filter(v=>niv(v)===3).pop()||null;
  const who=v=>{if(!v)return '';const p=X.pers(v.by);return court?'':' '+esc(p.prenom||'');};
  const d2=noChef?'':(chef?`<span class="ok">✓ chef${who(vc)}</span>`:fin||def?'<span title="validé sans le visa du chef">– chef</span>':'<span>○ chef</span>');
  const d3=vf?`<span class="ok">✓ ${X.pers(vf.by).poste==='conducteur'?'conducteur':'validé'}${who(vf)}</span>`:def?'<span title="validé définitivement sans le conducteur">– conducteur</span>':'<span>○ conducteur</span>';
  const d4=def?`<span class="ok">✓ définitif${who(vd)}</span>`:'<span>○ définitif</span>';
  return `<span class="pi-et" title="Déclaré → visé par le chef de chantier → validé par le conducteur → validé définitivement (responsable d'exploitation)">${d1}${d2?'<i>›</i>'+d2:''}<i>›</i>${d3}<i>›</i>${d4}${x.corr?'<span class="ink">✏️ corrigé</span>':''}</span>`;}
/* anomalies : ce qui empêche « Tout valider » (la ligne se traite à part, avec son bouton) */
export function piAnomalies(x,X){const c=X.calc(x);const out=[];if(c.enCours)return out;
  if(c.manque)out.push(['bad','fin manquante']);
  if(c.fin&&c.total>=360&&!c.pa)out.push(['','pas de pause pointée']);
  if(c.total>720)out.push(['','journée de plus de 12 h']);
  const late=(x.events||[]).find(e=>e.t==='end'&&e.late);if(late)out.push(['','fin ajoutée après coup'+(late.by?' par '+X.pers(late.by).prenom:'')]);
  if(c.debut&&c.fin&&c.fin<c.debut)out.push(['bad','fin avant le début']);
  if((c.trajets||[]).some(r=>r.sans&&!r.ouvert))out.push(['','chantier d\'arrivée du trajet à préciser']); /* 19/11 soir : trajet dans la journée sans chantier d'arrivée (ni choisi, ni au planning) */
  if((c.trajets||[]).some(r=>r.ouvert))out.push(['','journée finie en route : fin de trajet non pointée']);
  const ij=X.interJour?X.interJour(x):null;if(ij)out.push(['',ij.km===null?'chantier changé depuis la veille : trajet inter-chantier à vérifier':'trajet inter-chantier non déclaré ('+ij.km+' km depuis la veille)']); /* 10/11 nuit (Ethan) : chantier changé, plus de 20 km, rien de déclaré */
  return out;}
export const piAnoHTML=L=>L.length?`<span class="pi-ano">${L.map(([k,t])=>`<span class="${k}">⚠ ${esc(t)}</span>`).join('')}</span>`:'';
/* trace : qui a validé, qui a corrigé quoi (corrections successives gardées dans corr.hist) */
export function piTrace(x,X){const L=[];const dt=at=>{const s=String(at||'');return s.length>=16?X.fJour(s.slice(0,10)).slice(5)+' '+s.slice(11,16).replace(':',' h '):'';};
  (x.val||[]).forEach(v=>{const p=X.pers(v.by);const n=X.vNiv?X.vNiv(v):(X.estChef(v.by)?1:2);L.push('✅ '+(n===1?'visa du chef':n===3?'validation définitive':p.poste==='conducteur'?'conducteur':'validé')+' : '+X.nomC(p)+(v.at?' · '+dt(v.at):'')+(v.via?' (saisi par '+v.via+')':''));});
  const cs=x.corr?(x.corr.hist||[]).concat([x.corr]):[];cs.forEach(k=>{if(!k)return;L.push('✏️ '+(k.t==='jour'?'corrigé : '+((k.chg||[]).join(' · ')||k.heure||''):k.t==='saisie'?'journée saisie':k.t==='pause'?'pause '+(k.heure||'')+(k.fin?' → '+k.fin:''):(X.EVT[k.t]||'heure')+' '+(k.heure||'')+(k.avant?' au lieu de '+k.avant:''))+(k.motif?' — '+k.motif:'')+(k.by?' · par '+X.nomC(X.pers(k.by)):'')+(k.at?' · '+dt(k.at):''));});
  const late=(x.events||[]).find(e=>e.t==='end'&&e.late);if(late)L.push('🕓 fin '+String(late.at).slice(11,16)+' indiquée après coup'+(late.by?' par '+X.nomC(X.pers(late.by)):'')+' · '+dt(late.late));
  (x.events||[]).filter(e=>e.t==='route').forEach(e=>{const m=Math.round(+e.min||0);L.push('🚐 '+(e.non?'pas de trajet inter-chantier':'trajet inter-chantier '+(m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):''))+' (payé à part)')+(e.by?' · ajouté par '+X.nomC(X.pers(e.by)):' · déclaré '+(e.quand==='soir'?'le soir':'le matin')));}); /* 10/11 nuit */
  return L.length?`<div class="pi-trace">${L.map(esc).join('<br>')}</div>`:'';}
/* le gars : ses derniers pointages (14 jours), l'état de chacun, et la fin manquante à indiquer lui-même (elle part au chef, signalée « après coup ») */
export function piMesPointages(me,X,n){const S=X.S;const t=X.DATA.today;const d0=X.addDays(t,-14);
  const L0=X.DATA.pointages.filter(x=>x.p===me.id&&x.d<t&&x.d>=d0).sort((a,b)=>a.d<b.d?1:-1);if(!L0.length)return '';
  const miss=L0.filter(x=>X.calc(x).manque&&!x.val.length&&!x.corr);const L=L0.filter((x,i)=>i<(n||6)||miss.includes(x)); /* Moi : les 3 derniers jours (+ toute fin oubliée) ; Heures : 6 */
  return `<div class="card pi-pts"><h3>Tes derniers pointages <span class="hint">· ${miss.length?'<b style="color:#9b2c22">'+miss.length+' fin'+(miss.length>1?'s':'')+' à indiquer</b>':'déclaré → chef → conducteur'}</span></h3><div class="eq-list">${L.map(x=>{const c=X.calc(x);const id=x.p+'|'+x.d;const m=miss.includes(x);
    return `<div class="eq-vrow"><div class="eq-row"><span class="eq-grow"><span class="eq-t">${esc(X.fJour(x.d))} <span class="eq-s">· ${esc(X.sitesTxt?X.sitesTxt(x,c):X.site(x.site).nom)}</span></span><span class="eq-s">${c.debut?esc(X.fHeure(c.debut)+' → '+(c.fin?X.fHeure(c.fin):'—')+' · '+X.fDuree(c.total)):''}${(()=>{const r=(x.events||[]).find(e=>e.t==='route');if(!r)return '';const mm=Math.round(+r.min||0);return esc(' · 🚐 '+(r.non?'pas de trajet inter-chantier':'trajet inter-chantier '+(mm<60?mm+' min':Math.floor(mm/60)+' h'+(mm%60?' '+String(mm%60).padStart(2,'0'):''))+' (payé à part)'));})() /* 10/11 nuit */}</span>${piEtapes(x,X)}</span></div>
      ${m?(S.piFin===id?`<div class="pi-form"><div><label for="pi-fin-h">Heure de fin</label><input class="f" type="time" id="pi-fin-h" value="${esc(X.finHabituelle(me,x))}"></div><div><label>&nbsp;</label><button class="btn primary" style="width:100%;min-height:44px" data-act="pi" data-v="finok|${esc(id)}">Envoyer</button></div><div class="full hint">Ton chef la voit « indiquée après coup » et la valide (ou la corrige).</div></div>`:`<div class="eq-acts"><button class="btn primary" data-act="pi" data-v="fin|${esc(id)}">🕓 Indiquer l'heure de fin</button></div>`):''}</div>`;}).join('')}</div></div>`;}
/* le chef / conducteur : saisir la journée d'un gars qui n'a rien pointé (« pointage manquant ») */
export function piSaisieHTML(p,d,X){const id=p.id+'|'+d;if(X.S.piSaisie!==id)return `<div class="eq-acts"><button class="btn" data-act="pi" data-v="saisie|${esc(id)}">✏️ Saisir ses heures</button></div>`;
  const h=X.horairesDe(p,d),R='<span class="eq-s eq-ecart" style="color:#9b2c22">rien de pointé</span>'; /* 10/11 (Ethan) : même format que la correction d'un pointage (début · fin · pause · durée · motif), pré-rempli avec ses horaires habituels */
  const B=X.corrBloc||(()=>''),RES=X.corrResHTML?X.corrResHTML('pi-s-',null,''):''; /* 04/12 : mêmes blocs et même résultat en direct que la correction */
  const MODE=X.corrModeHTML?X.corrModeHTML('horaires'):'',DIR=X.corrDirectHTML?X.corrDirectHTML('pi-s-',p.id,d,null,0,h[0]):''; /* 07/12 (L5) : « 🧮 Heures par chantier » ; (L16) fin le lendemain */
  return `<div class="pi-form eq-corrform" data-pfx="pi-s-" data-mode="horaires">${RES}${MODE}${DIR}<div class="eq-cm-h" style="display:contents">${B('①','Horaires','début et fin de sa journée')}<div><label for="pi-s-h0">Début</label><input class="f" type="time" id="pi-s-h0" value="${esc(h[0])}">${R}</div><div><label for="pi-s-h1">Fin</label><input class="f" type="time" id="pi-s-h1" value="${esc(h[1])}">${R}</div>
    <label class="full eq-cnuit"><input type="checkbox" id="pi-s-nuit"> 🌙 Fin le lendemain <span class="eq-cnote">(travail de nuit : heures et production comptées ce jour-là)</span></label>
    ${B('②','Pause','')}<div><label for="pi-s-p0">Pause à</label><input class="f" type="time" id="pi-s-p0" value="12:00">${R}</div><div><label for="pi-s-pd">Durée de la pause</label><select class="f" id="pi-s-pd">${[[0,'pas de pause'],[30,'30 min'],[45,'45 min'],[60,'1 h'],[90,'1 h 30']].map(([v,t])=>`<option value="${v}"${v===60?' selected':''}>${t}</option>`).join('')}</select><span class="eq-s eq-ecart">pas de pause pointée</span></div>
    ${X.siteOpts?`${B('③','Chantier et trajets','où il a travaillé, et ses trajets')}<div><label for="pi-s-site">Chantier</label><select class="f" id="pi-s-site">${X.siteOpts(p.id,d,(X.planDe(p.id,d)||[])[0]||'')}</select><span class="eq-s eq-ecart">celui du planning, à changer s'il était ailleurs</span></div></div><div class="eq-cm-d" style="display:contents">${B('②','Trajet entre deux journées','')}</div><div><label for="pi-s-rt">Trajet inter-chantier <span class="eq-cnote">(entre deux journées)</span></label><select class="f" id="pi-s-rt">${X.routeOpts(0)}</select><span class="eq-s eq-ecart">payé à part, hors journée</span></div>
    <details class="full pt-ctadd eq-cm-h"><summary>＋ Il a changé de chantier dans la journée : ajoute le trajet entre les deux</summary><div class="pi-form" style="margin-top:6px"><div><label for="pi-s-ta">Départ</label><input class="f" type="time" id="pi-s-ta" value=""></div><div><label for="pi-s-tb">Arrivée</label><input class="f" type="time" id="pi-s-tb" value=""></div>
      <div class="full"><label for="pi-s-ts">Chantier d'arrivée</label><select class="f" id="pi-s-ts">${X.siteOpts(p.id,d,'')}</select><span class="hint">Le trajet compte dans les heures de la journée ; les heures d'après vont sur le chantier d'arrivée.</span></div></div></details>`:'</div>'}
    <div class="eq-cm-h" style="display:contents">${B('④','Motif','')}</div><div class="eq-cm-d" style="display:contents">${B('③','Motif','')}</div><div class="full"><label for="pi-s-m">Motif</label><select class="f" id="pi-s-m">${['Oubli de pointage','Téléphone en panne / sans réseau','Pas de compte encore','Autre'].map(m=>`<option>${m}</option>`).join('')}</select></div>
    <div class="full eq-acts" style="margin:0"><button class="btn primary" data-act="pi" data-v="saisieok|${esc(id)}">Enregistrer et valider</button><button class="btn" data-act="pi" data-v="saisiex|">Annuler</button></div></div>`;}

/* ═══ PLANNING (UNIQUE) ═══ */
/* 01/11 soir (Ethan : « le mélange planning détaillé / planning en 3 clics, j'aime pas : il faut mélanger les deux pour avoir le plus d'options possible, mais pas
   qu'il y ait deux plannings différents » ; « il faut absolument maintenir la recherche par nom, sinon c'est infaisable ») : UN SEUL écran. Celui en 3 touchers reçoit ce
   que le détaillé avait : 🔍 recherche par nom (À placer, « Qui ? », lignes des chantiers), filtres par métier, ＋ Nouvelle personne, encadrement, autres secteurs,
   fiche du chantier (secteur, chef, conducteur, horaires, rassemblement), météo, règle « non placé », glisser-déposer (PC). Le détaillé n'a plus d'entrée. */
const norm=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const short=c=>{const s=String((c&&(c.ville||c.nom))||'?').replace(/^(chantier|ch\.)\s+/i,'');return s.slice(0,3);};
const POSTE_CHIPS=[['','Tous'],['soudeur','Soudeurs'],['tuyauteur','Tuyauteurs'],['manchonneur','Manchonneurs'],['activites_specifiques','Act. spéc.'],['chauffeur_engin','Chauffeurs'],['autre','Aides'],['chef','Chefs'],['interim','Intérim']];
function planModel(me,X){const S=X.S;const k=S.plWeek||0;const js=X.semaineDe(k),wk=X.weekKey(js[0]);const jp=X.semaineDe(k-1),wp=X.weekKey(jp[0]);
  const aff=X.aff(wk),prev=X.aff(wp);const sect=S.plSect===undefined?X.mySecteur(me):S.plSect;
  const chantiers=X.DATA.chantiers.filter(c=>!c.bureau);const inS=c=>!sect||!c.secteur||c.secteur===sect;
  const gens=X.plGens();const mine=gens.filter(p=>!sect||!X.secteurDe(p)||X.secteurDe(p)===sect);const autres=gens.filter(p=>sect&&X.secteurDe(p)&&X.secteurDe(p)!==sect);
  const sitesOf=(p,d)=>((aff[p.id]||{})[d]||[]);const hors=(p,d)=>(p.entree&&d<p.entree)||(p.contrat&&p.contrat.fin&&d>p.contrat.fin);
  const fer=d=>X.isFerie(d);
  /* 03/12 (Ethan, L28 : « lors de la constitution du planning, une section absences : les gars qui ne peuvent pas être là, les jours où ils sont absents ») :
     un jour d'absence (congé accordé, absence posée par la RH) n'est pas « libre » : il ne compte pas « à placer », il n'est pas coché d'office au placement */
  const absL=(p,d)=>X.absDe?X.absDe(p.id,d):null;const abs=(p,d)=>!!absL(p,d);
  const libre=(p,d)=>!fer(d)&&!hors(p,d)&&!sitesOf(p,d).length&&!abs(p,d);
  return {k,js,wk,jp,wp,aff,prev,sect,chantiers,inS,gens,mine,autres,sitesOf,hors,fer,libre,abs,absL};}
const qOf=(p,X)=>norm([p.prenom,p.nom,X.poste(p).label,p.type==='interim'?'interim '+(p.agence||''):'',p.email||''].join(' '));
export function piPlan(me,X){const S=X.S;if(S.plVue==='grille'&&!S.plGrilleOk)S.plVue='chantiers'; /* 08/12 (lot C, Ethan, Word v2 L8 : « garde que le par chantier ») : la vue grille n'est plus proposée */planCss();const M=planModel(me,X);X.ensureWeeks([M.wk,M.wp]);const {js,aff}=M;const today=X.DATA.today;
  let P=S.pi;if(!P||P.wk!==M.wk)P=S.pi={wk:M.wk,open:false,who:[],site:null,days:null,team:null,leave:false,edit:false};
  const edit=X.can(me,'planning.edit')&&!X.viewing();const pOk=p=>!X.plPosteOk||X.plPosteOk(p);
  const libresDe=p=>js.filter(d=>M.libre(p,d)).length;const tri=(a,b)=>libresDe(b)-libresDe(a)||X.nomC(a).localeCompare(X.nomC(b),'fr');
  const aPlacerAll=M.mine.filter(p=>js.some(d=>M.libre(p,d))).sort(tri);const aPlacer=aPlacerAll.filter(pOk);const aPlacerAutres=M.autres.filter(p=>js.some(d=>M.libre(p,d))&&pOk(p)).sort(tri);
  const ouvP=p=>js.filter(d=>!M.fer(d)&&!M.hors(p,d));const absTout=p=>{const o=ouvP(p);return o.length>0&&o.every(d=>M.abs(p,d));};
  const complets=M.mine.filter(p=>!js.some(d=>M.libre(p,d))&&!absTout(p)).length;const nMine=M.mine.filter(p=>!absTout(p)).length;const jl=aPlacerAll.reduce((a,p)=>a+js.filter(d=>M.libre(p,d)).length,0);
  const fers=js.filter(M.fer);
  /* chantiers à l'écran : ceux qui ont quelqu'un cette semaine ou la semaine passée, ceux à mon nom (fiche), celui qu'on est en train de remplir ; les autres sont pliés */
  const actif=c=>X.DATA.personnes.some(p=>js.some(d=>M.sitesOf(p,d).includes(c.id))||M.jp.some(d=>((M.prev[p.id]||{})[d]||[]).includes(c.id)))||c.chef===me.id||c.conducteur===me.id||P.site===c.id;
  const sites=M.chantiers.filter(c=>actif(c)&&(M.inS(c)||X.DATA.personnes.some(p=>js.some(d=>M.sitesOf(p,d).includes(c.id)))));
  const libTxt=p=>{const f=js.filter(d=>M.libre(p,d));const ouv=js.filter(d=>!M.fer(d)&&!M.hors(p,d));const ab=ouv.filter(d=>M.abs(p,d));
    if(!ab.length)return f.length===ouv.length?'libre toute la semaine':f.length?'libre '+f.map(d=>X.fJour(d).slice(0,4)).join(', '):'complet';
    return (f.length?'libre '+f.map(d=>X.fJour(d).slice(0,4)).join(', ')+' · ':'')+'🏖 absent '+(ab.length===ouv.length?'toute la semaine':ab.map(d=>X.fJour(d).slice(0,4)).join(', '));};
  const repos=p=>{try{const r=X.cptRow(p.id);const m=(r.mvts||[]).filter(x=>x&&!x.deleted&&(x.type==='repos'||x.type==='pose')&&js.includes(String(x.at).slice(0,10)));return m.length?' · 🏖 '+m.map(x=>(x.type==='repos'?'repos':'posé')+' le '+X.fJour(String(x.at).slice(0,10)).slice(0,4)+' ('+r1(x.h)+' h)').join(', '):'';}catch(e){return '';}};
  const mag=p=>{const h=X.magBadge?X.magBadge(p.id):'';return h?`<span class="pi-mag">${h}</span>`:'';}; /* pastille magasin (demandes prêtes, en préparation…) — comme sur l'ancien planning */
  const tags=p=>(p.type==='interim'?' · intérim'+(p.agence?' '+esc(p.agence):''):'')+(p.prov?' · <span style="color:#9a3410">⏳ accès à finaliser</span>':p.invite?' · <span style="color:#1c3d6b">invité</span>':'');
  /* équipes de la semaine passée dont des membres sont encore à placer : « équipe → chantier → jours » */
  const teams={};M.mine.forEach(p=>{const o=M.prev[p.id]||{};Object.keys(o).filter(x=>x.startsWith('eq:')).forEach(x=>{const s=x.slice(3),t=o[x];if(!t||!M.jp.some(d=>(o[d]||[]).includes(s)))return;const key=s+'|'+t;(teams[key]=teams[key]||[]).push(p);});});
  const teamChips=Object.entries(teams).filter(([,L])=>L.length>=2&&L.filter(p=>aPlacer.includes(p)).length>=2).map(([key,L])=>{const [s,t]=key.split('|');const Lp=L.filter(p=>aPlacer.includes(p));
    return `<button class="pi-chip team" data-act="pi" data-v="team|${esc(s)}|${esc(t)}|${esc(Lp.map(p=>p.id).join(','))}" data-q="${esc(norm('equipe '+t+' '+X.site(s).nom+' '+Lp.map(p=>p.prenom+' '+p.nom).join(' ')))}"><b>👥 Équipe ${esc(t)} · ${esc(X.site(s).nom)}</b><small>semaine passée : ${esc(Lp.map(p=>p.prenom).join(', '))}</small></button>`;}).join('');
  const chip=p=>`<button class="pi-chip${P.who.includes(p.id)?' sel':''}" data-act="pi" data-v="who|${esc(p.id)}" data-q="${esc(qOf(p,X))}" data-p="${esc(p.id)}"${edit?` draggable="true" data-drag="${esc(p.id)}"`:''}><b>${esc(p.prenom)} ${esc(p.nom)}</b><small>${esc(X.poste(p).label)} · ${esc(libTxt(p))}${esc(repos(p))}${tags(p)}</small>${mag(p)}</button>`;
  const cell=(p,c,d)=>{const L=M.sitesOf(p,d);const here=L.includes(c.id);const oth=L.filter(x=>x!==c.id);const tt=esc(X.fJour(d))+(oth.length?' · aussi : '+esc(oth.map(x=>X.site(x).nom).join(', ')):'');
    if(M.hors(p,d))return `<span class="pi-c out" title="${esc(X.fJour(d))} : hors contrat">—</span>`;
    const ab=M.absL(p,d);
    if(here&&ab)return `<span class="pi-c on warn" title="${tt} · ⚠ absent ce jour-là (${esc(ab)})">🏖</span>`;
    if(here)return `<span class="pi-c on${oth.length?' warn':''}${M.fer(d)?' fer':''}" title="${tt}">${oth.length?'⚠':'✓'}</span>`;
    if(ab&&!oth.length&&!M.fer(d))return `<span class="pi-c abs" title="${esc(X.fJour(d))} : absent (${esc(ab)})">🏖</span>`;
    if(oth.length)return `<span class="pi-c oth" title="${tt}">${esc(short(X.site(oth[0])))}</span>`;
    if(M.fer(d))return `<span class="pi-c fer" title="${esc(X.fJour(d))} : férié">F</span>`;
    return `<span class="pi-c" title="${esc(X.fJour(d))} : libre"></span>`;};
  const head=(n,c)=>`<div class="pi-row pi-head" aria-hidden="true"><span class="pi-n"><small>${n} personne${n>1?'s':''}</small></span>${js.map((d,i)=>{const nd=X.DATA.personnes.filter(p=>M.sitesOf(p,d).includes(c.id)).length;return `<span class="pi-c h${M.fer(d)?' fer':''}${d===today?' today':''}">${JL[i]}<b>${+d.slice(8,10)}</b>${M.fer(d)?'<i>férié</i>':`<i style="color:var(--ink2,#666)">${nd||''}</i>`}</span>`;}).join('')}</div>`;
  const met=c=>{if(!X.meteoDe||!js.some(d=>X.meteoDe(c.id,d)))return '';return `<div class="pi-row pi-met" aria-label="Météo"><span class="pi-n"><small>météo</small></span>${js.map(d=>{const mt=X.meteoDe(c.id,d);const W=mt&&X.METEO&&X.METEO[mt.k];return `<span class="pi-c" title="${esc(X.fJour(d))}${W?' · '+esc(W[1])+' '+mt.t+' °C'+(mt.mm?' · '+mt.mm+' mm':''):''}">${W?W[0]+'<b>'+mt.t+'°</b>':'·'}</span>`;}).join('')}</div>`;};
  const row=(p,c)=>{const t=X.teamOf(aff,p.id,c.id);const oth=[...new Set(js.flatMap(d=>{const L=M.sitesOf(p,d);return L.includes(c.id)?L.filter(x=>x!==c.id):[];}))];const multi=oth.length>0;const ou=esc(oth.map(x=>X.site(x).ville||X.site(x).nom).join(', ')); /* deux chantiers le même jour : chef « en autonomie » (voulu), sinon à vérifier */
    return `<button class="pi-row" data-act="pi" data-v="edit|${esc(p.id)}|${esc(c.id)}" data-q="${esc(qOf(p,X))}" data-p="${esc(p.id)}" title="Toucher pour changer ses jours, son équipe ou son chantier"><span class="pi-av" style="--c:${FAMC[(X.poste(p)||{}).fam]||'#8a877f'}" aria-hidden="true">${esc((String(p.prenom||'').charAt(0)+String(p.nom||'').charAt(0)).toUpperCase())}</span><span class="pi-n"><b><span class="pi-full">${esc(p.prenom)} ${esc(p.nom)}</span><span class="pi-short">${esc(p.prenom)} ${esc(String(p.nom||'').slice(0,1))}.</span></b><small>${esc(X.poste(p).label)}${t?' · équipe '+esc(t):''}${multi?(p.poste==='chef'?' · <b>en autonomie</b> (aussi sur '+ou+')':' · <b style="color:#9a3410">⚠ aussi sur '+ou+'</b>'):''}${tags(p)}</small>${mag(p)}</span>${js.map(d=>cell(p,c,d)).join('')}</button>`;};
  const carte=c=>{const ici=X.DATA.personnes.filter(p=>(p.active||p.invite)&&js.some(d=>M.sitesOf(p,d).includes(c.id)));
    const sorted=L=>L.slice().sort((a,b)=>(a.poste==='chef'?0:1)-(b.poste==='chef'?0:1)||X.nomC(a).localeCompare(X.nomC(b),'fr'));
    const chefs0=ici.filter(p=>p.poste==='chef'&&!X.teamOf(aff,p.id,c.id));const reste=ici.filter(p=>!chefs0.includes(p)); /* le chef de chantier sans équipe toujours en tête (10/10) */
    const letters=[...new Set(reste.map(p=>X.teamOf(aff,p.id,c.id)))].sort((a,b)=>a===''?1:b===''?-1:a.localeCompare(b));
    const body=sorted(chefs0).map(p=>row(p,c)).join('')+(letters.length>1||letters[0]?letters.map(t=>{const L=sorted(reste.filter(p=>X.teamOf(aff,p.id,c.id)===t));return `<button class="pi-team" data-act="pi" data-v="teamsel|${esc(c.id)}|${esc(t)}" title="Choisir toute l'équipe (pour la placer ailleurs)">${t?'Équipe '+esc(t):'Sans équipe'} · ${L.length} ›</button>`+L.map(p=>row(p,c)).join('');}).join(''):sorted(reste).map(p=>row(p,c)).join(''));
    const adr=X.adrChantier?X.adrChantier(c.id):'';
    const encL=[[c.chef,'Chef de chantier'],[c.conducteur,'Conducteur de travaux']].map(([id,lab])=>{const q=id&&X.pers?X.pers(id):null;return q&&(q.prenom||q.nom)?`<span><em>${esc(q.poste&&q.poste!=='chef'&&q.poste!=='conducteur'?(X.poste(q)||{}).label||lab:lab)}</em> ${esc(q.prenom||'')} ${esc(q.nom||'')}</span>`:'';}).filter(Boolean).join(''); /* 09/12 soir (L22) : l'encadrement du chantier, poste en toutes lettres, sans emoji */
    return `<div class="card pi-site" data-site="${esc(c.id)}"${edit?` data-drop="${esc(c.id)}" data-pidrop="1"`:''}><div class="pi-sh"><span class="pi-sht"><b>${esc(c.nom)}</b><span class="hint">${esc([c.ville,adr&&adr!==c.ville?adr:''].filter(Boolean).join(' · '))}</span></span><span class="n" title="personnes sur ce chantier cette semaine">${ici.length}</span></div>${encL?`<div class="pi-enc">${encL}</div>`:''}${X.can(me,'planning.edit')&&X.plFicheHTML?X.plFicheHTML(c):''}${met(c)}${ici.length?head(ici.length,c)+body:'<div class="eq-s">Personne cette semaine.</div>'}${edit?`<button class="btn pi-add" data-act="pi" data-v="here|${esc(c.id)}">＋ Placer quelqu'un ici</button>`:''}</div>`;};
  /* le panneau « Placer » : 1 qui → 2 où → 3 quels jours */
  const posteLab=(POSTE_CHIPS.concat([['enc','Encadrement']]).find(x=>x[0]===(S.plPoste||''))||['',''])[1];
  let panel='';if(P.open&&edit){const who=P.who.map(X.pers);
    const whoH=who.length?`<div class="pi-who">${who.map(p=>`<button class="btn" data-act="pi" data-v="unwho|${esc(p.id)}" title="Retirer de la sélection">${esc(p.prenom)} ${esc(p.nom)} ✕</button>`).join('')}</div>`:'';
    let step='';const wbtn=(p,inTray)=>`<button class="btn" data-act="pi" data-v="who|${esc(p.id)}" data-q="${esc(qOf(p,X))}" data-p="${esc(p.id)}"><b>${esc(p.prenom)} ${esc(p.nom)}</b> <span class="hint">· ${esc(X.poste(p).label)} · ${inTray?esc(libTxt(p)):'complet'}${tags(p)}</span></button>`;
    if(!who.length){const L=aPlacer.concat(M.mine.filter(p=>!aPlacerAll.includes(p)&&pOk(p)));const L2=M.autres.filter(pOk);
      step=`<div class="pi-step">1 · Qui ?${S.plPoste?` <span class="hint" style="text-transform:none;letter-spacing:0;font-weight:400">· filtre ${esc(posteLab)}</span>`:''}</div><div class="hint" style="margin:0 0 6px">Cherche par nom dans la case 🔍 en haut.</div><div class="pi-pick">${L.map(p=>wbtn(p,aPlacerAll.includes(p))).join('')||'<div class="eq-s">Personne dans ce secteur'+(S.plPoste?' avec ce filtre':'')+'.</div>'}</div>${L2.length?`<div class="pi-step">Autres secteurs</div><div class="pi-pick">${L2.map(p=>wbtn(p,js.some(d=>M.libre(p,d)))).join('')}</div>`:''}`;}
    else if(!P.site){const last=new Set(who.flatMap(p=>M.jp.flatMap(d=>((M.prev[p.id]||{})[d]||[]))));const rk=c=>(last.has(c.id)?0:4)+(sites.includes(c)?0:2)+(M.inS(c)?0:1);const L=M.chantiers.slice().sort((a,b)=>rk(a)-rk(b)||String(a.nom).localeCompare(String(b.nom),'fr'));
      step=`<div class="pi-step">2 · Sur quel chantier ?</div><div class="pi-pick">${L.map(c=>`<button class="btn" data-act="pi" data-v="site|${esc(c.id)}"><b>📍 ${esc(c.nom)}</b>${last.has(c.id)?' <span class="hint">· comme la semaine passée</span>':''}${c.ville?' <span class="hint">· '+esc(c.ville)+'</span>':''}</button>`).join('')}</div>`;}
    else{const c=X.site(P.site);const days=P.days||[];const conf=js.filter(d=>days.includes(d)&&who.some(p=>M.sitesOf(p,d).some(x=>x!==c.id)));
      const others=[...new Set(conf.flatMap(d=>who.flatMap(p=>M.sitesOf(p,d).filter(x=>x!==c.id))))];
      const used=[...new Set(Object.keys(aff).map(k=>X.teamOf(aff,k,c.id)).filter(Boolean))].sort();const nextT='ABCDEFGHIJ'.split('').find(t=>!used.includes(t));const tch=used.concat(nextT?[nextT]:[]).concat(P.team&&!used.includes(P.team)&&P.team!==nextT?[P.team]:[]); /* 01/11 soir : toujours l'équipe suivante (créer une équipe en modifiant quelqu'un), comme l'ancien planning */
      step=`<div class="pi-step">${P.edit?'Jours sur':'3 · Quels jours sur'} 📍 ${esc(c.nom)} ? <button class="btn sm" style="min-height:34px;margin-left:6px" data-act="pi" data-v="resite|">Changer de chantier</button></div>
        <div class="pi-days">${js.map((d,i)=>{const on=days.includes(d);const oth=who.flatMap(p=>M.sitesOf(p,d).filter(x=>x!==c.id));const hc=who.some(p=>M.hors(p,d));const ab=who.some(p=>M.abs(p,d));return `<button class="chip${on?' active':''}${M.fer(d)?' fer':''}" data-act="pi" data-v="day|${d}" aria-pressed="${on}"${hc?' disabled':''}>${['lun.','mar.','mer.','jeu.','ven.'][i]} ${+d.slice(8,10)}<small>${hc?'hors contrat':M.fer(d)?'férié':ab?'🏖 absent':oth.length?esc(short(X.site(oth[0]))):on?'✓':'libre'}</small></button>`;}).join('')}</div>
        ${conf.length?`<div class="eq-s" style="margin-top:6px;color:#7a5200">⚠ ${esc(conf.map(d=>X.fJour(d).slice(0,4)).join(', '))} : déjà sur ${esc(others.map(x=>X.site(x).nom).join(', '))}.</div><div class="pi-days" style="margin-top:4px"><button class="chip${P.leave?' active':''}" data-act="pi" data-v="leave|" aria-pressed="${!!P.leave}">${P.leave?'✓ ':''}Le${who.length>1?'s':''} retirer de l'autre chantier ces jours-là</button></div>`:''}
        <div class="pi-step">Équipe sur ce chantier <span class="hint" style="text-transform:none;letter-spacing:0;font-weight:400">· facultatif</span></div><div class="eq-teams"><button class="eq-tb${!P.team?' on':''}" data-act="pi" data-v="tteam|" title="Sans équipe">—</button>${tch.map(t=>`<button class="eq-tb t-${t}${P.team===t?' on':''}" data-act="pi" data-v="tteam|${t}" title="Équipe ${t}">${t}</button>`).join('')}</div>`;}
    const sectH=who.length===1&&X.SECTEURS&&Object.keys(X.SECTEURS).length?`<div class="pi-step">Secteur de rattachement <span class="hint" style="text-transform:none;letter-spacing:0;font-weight:400">· ${esc(who[0].prenom)}</span></div><select class="f" data-chg="plpers" data-k="secteur" data-p="${esc(who[0].id)}" style="min-height:44px;max-width:260px"><option value="">—</option>${Object.keys(X.SECTEURS).map(k=>`<option value="${k}"${X.secteurDe(who[0])===k?' selected':''}>${esc(X.SECTEURS[k])}</option>`).join('')}</select>`:'';
    const okTxt=P.site&&who.length?(P.edit?'Enregistrer':'Placer '+(who.length>1?who.length+' personnes':esc(who[0].prenom))+' · '+((P.days||[]).length===js.filter(d=>!M.fer(d)).length?'toute la semaine'+(js.some(M.fer)?' (sauf férié)':''):(P.days||[]).map(d=>X.fJour(d).slice(0,4)).join(', ')||'aucun jour')):'';
    const accH=who.length===1&&who[0].invite&&X.firstAccess?`<div class="pi-step">Jamais connecté</div><button class="btn" data-act="pi" data-v="access|${esc(who[0].id)}" style="min-height:44px">📲 Envoyer son accès (lien par SMS ou mail)</button>`:''; /* 01/11 soir : chef / conducteur / administrateur */
    panel=`<div class="pi-panel" id="pi-panel"><h3>${P.edit?'Modifier':'Placer'}</h3>${whoH}${step}${P.site?sectH:''}${accH}<div class="pi-go">${okTxt?`<button class="btn primary" data-act="pi" data-v="ok|"${(P.days||[]).length||P.edit?'':' disabled'}>${okTxt}</button>`:''}${P.edit&&P.site?`<button class="btn" data-act="pi" data-v="rm|">Retirer de ce chantier</button>`:''}<button class="btn" data-act="pi" data-v="close|">Annuler</button></div></div>`;}
  const sect=M.sect;const sectSel=Object.keys(X.SECTEURS).length?`<select class="f" data-chg="plSect" aria-label="Secteur" style="min-height:44px;max-width:220px"><option value=""${!sect?' selected':''}>Tous les secteurs</option>${Object.keys(X.SECTEURS).map(x=>`<option value="${x}"${sect===x?' selected':''}>${esc(X.SECTEURS[x])}</option>`).join('')}</select>`:'';
  const hors=M.chantiers.filter(c=>!sites.includes(c));const rules=X.plRules?X.plRules():{};
  const opts=X.can(me,'planning.edit')?`<details class="pi-more" data-det="piMore"${S.piMore||S.plEnc?' open':''}><summary class="eq-s">⚙ Options : encadrement, météo${me.admin?', accès des non placés':''}${S.plEnc?' · <b>encadrement affiché</b>':''}</summary><div class="pi-opt"><button class="btn sm${S.plEnc?' primary':''}" data-act="plenc" title="Ajoute les chefs, conducteurs et l'encadrement à « À placer »">${S.plEnc?'✓ ':''}Avec l'encadrement</button><button class="btn sm" data-act="meteo" title="Recharger la météo des chantiers (Open-Meteo)">☀ Météo</button>${me.admin?`<button class="btn sm" data-act="plstrict" title="Règle d'accès des personnes qui ne sont pas placées">${rules.strict?'🔒 Non placé = rien':'🔓 Non placé = tout voir'}</button>`:''}</div></details>`:'';
  const nouv=edit&&X.plNewHTML?(S.plNew?X.plNewHTML(me):`<button class="btn" data-act="plnew" title="Nouvel intérimaire, nouvel embauché : nom, prénom, poste — il se place tout de suite, l'accès se finalise après">＋ Nouvelle personne</button>`):'';
  const posteChips=`<div class="pi-poste">${POSTE_CHIPS.concat(S.plEnc?[['enc','Encadrement']]:[]).map(([v,t])=>`<button class="chip${(S.plPoste||'')===v?' active':''}" data-act="plposte" data-v="${v}">${t}</button>`).join('')}</div>`;
  const nTray=aPlacer.length+aPlacerAutres.length;
  const absents=M.mine.filter(p=>js.some(d=>!M.fer(d)&&!M.hors(p,d)&&M.abs(p,d))).sort((a,b)=>X.nomC(a).localeCompare(X.nomC(b),'fr'));
  const absCard=absents.length?`<div class="card pi-absc" id="pi-abs"><h3>🏖 Absents cette semaine <span class="hint">· ${absents.length} · congés accordés et absences posées par la RH : ces jours-là, pas à placer</span></h3><div class="eq-list">${absents.map(p=>{const ds=js.filter(d=>!M.fer(d)&&!M.hors(p,d)&&M.abs(p,d));const typ=[...new Set(ds.map(d=>M.absL(p,d)))];const pl=ds.filter(d=>M.sitesOf(p,d).length);
    return `<div class="eq-row" data-q="${esc(qOf(p,X))}" data-pabs="${esc(p.id)}"><span class="eq-grow"><span class="eq-t"><b>${esc(p.prenom)} ${esc(p.nom)}</b> <span class="eq-s">· ${esc(X.poste(p).label)}${p.type==='interim'?' · intérim':''}</span></span><span class="eq-s">${esc(typ.join(', '))} : ${ds.length===ouvP(p).length?'toute la semaine':esc(ds.map(d=>X.fJour(d).slice(0,4)).join(', '))}${pl.length?` · <span class="bad">⚠ placé quand même ${esc(pl.map(d=>X.fJour(d).slice(0,4)).join(', '))} : à vérifier</span>`:''}</span></span></div>`;}).join('')}</div></div>`:'';
  return `<h2 class="vt">Planning de la semaine <span class="hint">· semaine ${X.numSemaine(js[0])} · du ${X.fDate(js[0]).slice(0,5)} au ${X.fDate(js[4])}</span></h2>
    ${X.weekNav({k:M.k,js,act:'plweek',marks:d=>X.DATA.personnes.filter(p=>M.sitesOf(p,d).length).length})}
    <input class="f pi-q" id="pi-q" type="search" placeholder="🔍 Chercher quelqu'un (nom, poste, agence)…" value="${esc(S.plQ||'')}" autocomplete="off" aria-label="Chercher quelqu'un"><div class="eq-s pi-qn" id="pi-qn" style="display:none"></div>
    <div class="pi-bar">${edit?`<button class="btn primary" data-act="pi" data-v="open|">＋ Placer</button><button class="btn" data-act="pi" data-v="copy|">↩ Copier la semaine dernière</button>`:''}${S.plNew?'':nouv}${sectSel}</div>
    ${S.plNew?nouv:''}${opts}
    <div class="pi-brand"><img src="${LOGO_PNG}" alt="SCR" class="pi-logo"><div class="pi-bt"><div class="k">Planning des équipes</div><div class="t">Semaine ${X.numSemaine(js[0])} <span>· du ${esc(X.fDate(js[0]).slice(0,5))} au ${esc(X.fDate(js[4]))}</span></div></div><div class="pi-kpis"><span><b>${sites.length}</b>chantier${sites.length>1?'s':''}</span><span><b>${complets}/${nMine}</b>placés</span><span class="${jl?'bad':''}"><b>${jl}</b>jour${jl>1?'s':''} à pourvoir</span>${absents.length?`<span><b>${absents.length}</b>absent${absents.length>1?'s':''}</span>`:''}</div></div>${fers.length?`<div class="hint" style="margin:-4px 0 8px">Férié : ${fers.map(d=>esc(X.fJour(d))).join(', ')}</div>`:''}
    <div class="pi-sum"><b>${complets} / ${nMine}</b> placé${complets>1?'s':''} toute la semaine${jl?` · <b class="bad">${jl} jour${jl>1?'s':''} à pourvoir</b>`:nMine?' · 🎉 tout le monde est placé':''}${absents.length?` · 🏖 ${absents.length} absent${absents.length>1?'s':''}`:''}${fers.length?' · férié : '+fers.map(d=>esc(X.fJour(d))).join(', '):''}</div>
    ${panel}
    ${X.plPubHTML?X.plPubHTML(me,M.wk,js,M.sect,aff):'' /* 24/11 (Ethan) : publier la semaine par secteur, export, mail */}
    ${absCard}
    ${S.plVue==='grille'&&X.plGrilleHTML?X.plGrilleHTML(me,M.wk,js,M.sect,aff,M.mine.concat(S.plEnc?[]:[]),{embed:true,chips:`<div style="margin:0 0 8px">${posteChips}</div>`}):`
    <div class="card pi-trayc"><h3>À placer <span class="hint">· ${aPlacer.length}${S.plPoste?' · filtre '+esc(posteLab):''}</span></h3>${posteChips}
      ${aPlacer.length||teamChips?`<div class="pi-tray" id="pi-tray">${teamChips}${aPlacer.map(chip).join('')}</div>${edit?'<div class="hint" style="margin-top:6px">Touche une personne (ou une équipe), puis le chantier : ses jours libres sont cochés, « Placer ». Sur PC, tu peux aussi la glisser sur un chantier.</div>':''}`:`<div class="eq-s">${M.mine.length?(S.plPoste?'Personne à placer avec ce filtre.':'🎉 Tout le monde est placé cette semaine.'):'Personne dans ce secteur : choisis « Tous les secteurs ».'}</div>`}
      ${aPlacerAutres.length?`<details class="pi-autres" data-det="piAutres"${S.piAutres?' open':''}><summary class="eq-s">Autres secteurs · ${aPlacerAutres.length} à placer</summary><div class="pi-tray">${aPlacerAutres.map(chip).join('')}</div></details>`:''}</div>
    <div class="pi-sites">${sites.map(carte).join('')||'<div class="card"><div class="eq-s">Aucun chantier dans ce secteur.</div></div>'}</div>
    ${hors.length?`<details class="card" data-det="piHors"${S.piHors?' open':''}><summary class="eq-s" style="min-height:44px;display:flex;align-items:center;cursor:pointer">Autres chantiers · ${hors.length} <span class="hint">&nbsp;(personne ces deux semaines, ou autre secteur)</span></summary><div class="pi-sites" style="margin-top:8px">${hors.map(carte).join('')}</div></details>`:''}
    `}<div class="pi-leg"><span><i class="pi-c on">●</i> sur ce chantier</span><span><i class="pi-c oth">Abc</i> sur un autre</span><span><i class="pi-c on warn">⚠</i> deux chantiers le même jour</span><span><i class="pi-c fer">F</i> férié</span><span><i class="pi-c abs">🏖</i> absent</span><span><i class="pi-c out">—</i> hors contrat</span></div>`;}
/* 🔍 recherche par nom : filtre en place (sans re-rendu, la saisie garde le clavier) — À placer, « Qui ? », lignes et cartes des chantiers ; accents ignorés */
export function piFilter(q){if(typeof document==='undefined')return;const root=document.getElementById('eq-app');if(!root||!root.querySelector('#pi-q'))return;
  const W=norm(q).trim().split(/\s+/).filter(Boolean);const hit=el=>!W.length||W.every(w=>(el.dataset.q||'').includes(w));const found=new Set();
  root.querySelectorAll('.pi-tray [data-q], #pi-panel .pi-pick [data-q]').forEach(c=>{const ok=hit(c);c.style.display=ok?'':'none';if(ok&&W.length&&c.dataset.p)found.add(c.dataset.p);});
  root.querySelectorAll('.pg tbody tr[data-q]').forEach(r=>{const ok=hit(r);r.style.display=ok?'':'none';if(ok&&W.length&&r.dataset.pgp)found.add(r.dataset.pgp);}); /* 24/11 : la grille gars × jours */
  root.querySelectorAll('.pi-site').forEach(card=>{let n=0;card.querySelectorAll('.pi-row[data-q]').forEach(r=>{const ok=hit(r);r.style.display=ok?'':'none';if(ok){n++;if(W.length)found.add(r.dataset.p);}});
    card.querySelectorAll('.pi-team').forEach(t=>{let e=t.nextElementSibling,vis=false;while(e&&!e.classList.contains('pi-team')){if(e.classList.contains('pi-row')&&e.style.display!=='none')vis=true;e=e.nextElementSibling;}t.style.display=!W.length||vis?'':'none';});
    card.style.display=!W.length||n?'':'none';});
  root.querySelectorAll('details[data-det="piHors"], details[data-det="piAutres"]').forEach(d=>{const any=[...d.querySelectorAll('.pi-site, [data-q]')].some(c=>c.style.display!=='none');if(W.length&&any&&!d.open)d.open=true;d.style.display=!W.length||any?'':'none';});
  const qn=document.getElementById('pi-qn');if(qn){if(!W.length)qn.style.display='none';else{const n=found.size;qn.style.display='';qn.textContent=n?n+' personne'+(n>1?'s':'')+' trouvée'+(n>1?'s':'')+(n<=3?' : '+[...found].map(id=>{const r=root.querySelector('[data-p="'+(window.CSS&&CSS.escape?CSS.escape(id):id)+'"]');const b=r&&(r.querySelector('.pi-full')||r.querySelector('b'));return b?b.textContent.replace(/^🦺\s*/,'').trim():'';}).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(', '):''):'Personne ne correspond à « '+String(q).trim()+' ».';}}}
/* actions du planning (data-act="pi" data-v="commande|…") */
function planAct(cmd,a,me,X){const S=X.S;const M=planModel(me,X);const P=S.pi||(S.pi={wk:M.wk,open:false,who:[],site:null,days:null,team:null,leave:false,edit:false});const js=M.js;
  const defDays=()=>{const who=P.who.map(X.pers);if(P.edit&&who.length===1)return js.filter(d=>M.sitesOf(who[0],d).includes(P.site));const f=js.filter(d=>who.every(p=>M.libre(p,d)));return f.length?f:js.filter(d=>!M.fer(d)&&who.every(p=>!M.hors(p,d)&&!M.abs(p,d))&&who.every(p=>!M.sitesOf(p,d).length||M.sitesOf(p,d).includes(P.site)));};
  const defTeam=()=>{const who=P.who.map(X.pers);const t=who.map(p=>X.teamOf(M.aff,p.id,P.site)||X.teamOf(M.prev,p.id,P.site)).find(Boolean);return t||null;};
  const W=['ok','rm','copy'];if(W.includes(cmd)&&(X.viewing()||!X.can(me,'planning.edit'))){if(X.viewing())X.viewOnly();else X.msg('Réservé à l\'encadrement (planning)');return;}
  if(cmd==='open'){Object.assign(P,{open:true,who:[],site:null,days:null,team:null,leave:false,edit:false});}
  else if(cmd==='close'){Object.assign(P,{open:false,who:[],site:null,days:null,team:null,leave:false,edit:false});}
  else if(cmd==='who'){if(P.edit)Object.assign(P,{who:[],site:null,days:null,edit:false});P.open=true;if(!P.who.includes(a))P.who.push(a);if(P.site){P.days=defDays();P.team=defTeam();}}
  else if(cmd==='unwho'){P.who=P.who.filter(x=>x!==a);if(!P.who.length)Object.assign(P,{site:P.edit?null:P.site,days:null,edit:false});else if(P.site)P.days=defDays();}
  else if(cmd==='here'){Object.assign(P,{open:true,who:[],site:a,days:null,team:null,leave:false,edit:false});}
  else if(cmd==='site'){P.site=a;P.days=defDays();P.team=defTeam();}
  else if(cmd==='resite'){P.site=null;P.days=null;P.edit=false;}
  else if(cmd==='team'){const [s,t,ids]=a.split('|');Object.assign(P,{open:true,who:ids.split(',').filter(Boolean),site:s,edit:false,leave:false});P.days=defDays();P.team=t||null;}
  else if(cmd==='teamsel'){const [s,t]=a.split('|');const ids=X.DATA.personnes.filter(p=>js.some(d=>M.sitesOf(p,d).includes(s))&&X.teamOf(M.aff,p.id,s)===t).map(p=>p.id);Object.assign(P,{open:true,who:ids,site:null,days:null,team:t||null,leave:false,edit:false});}
  else if(cmd==='edit'){const [pid,s]=a.split('|');Object.assign(P,{open:true,who:[pid],site:s,edit:true,leave:false});P.days=defDays();P.team=X.teamOf(M.aff,pid,s)||null;}
  else if(cmd==='access'){if(X.firstAccess)X.firstAccess(a);return;} /* 01/11 soir : 1er accès (lien SMS / mail) */
  else if(cmd==='drop'){const [pid,s0]=a.split('|');const p0=X.pers(pid);const already=!!p0&&js.some(d=>M.sitesOf(p0,d).includes(s0));Object.assign(P,{open:true,who:[pid],site:s0,edit:already,leave:false});P.days=defDays();P.team=already?(X.teamOf(M.aff,pid,s0)||null):defTeam();} /* 01/11 soir : glissée sur un chantier (PC) → le panneau s'ouvre, jours libres cochés : un toucher pour confirmer */
  else if(cmd==='day'){const d=a;const L=P.days||[];P.days=L.includes(d)?L.filter(x=>x!==d):L.concat([d]).sort();}
  else if(cmd==='leave'){P.leave=!P.leave;}
  else if(cmd==='tteam'){P.team=a||null;}
  else if(cmd==='ok'){if(!P.site||!P.who.length)return;const days=P.days||[];const patch={};const c=X.site(P.site);
    P.who.forEach(key=>{const o=Object.assign({},M.aff[key]||{});js.forEach(d=>{let L=(o[d]||[]).slice();const on=days.includes(d);if(on&&!L.includes(P.site))L.push(P.site);if(!on&&P.edit)L=L.filter(x=>x!==P.site);if(on&&P.leave)L=[P.site];if(L.length)o[d]=L;else delete o[d];});
      if(js.some(d=>(o[d]||[]).includes(P.site))){if(P.team)o['eq:'+P.site]=P.team;else delete o['eq:'+P.site];}else delete o['eq:'+P.site];
      patch[key]=Object.keys(o).length?o:null;const p=X.pers(key);if(!X.secteurDe(p)&&c.secteur&&String(key).includes('@'))X.savePeoplePart(key,'secteur',c.secteur);});
    X.savePlanning(M.wk,patch);const n=P.who.length,w1=X.pers(P.who[0]);Object.assign(P,{open:false,who:[],site:null,days:null,team:null,leave:false,edit:false});S.plQ=''; /* la recherche a servi : on revoit tout le planning */
    X.render();X.msg((n>1?n+' personnes':w1.prenom)+' · '+c.nom+' : '+(days.length?days.map(d=>X.fJour(d).slice(0,4)).join(', '):'plus aucun jour'));return;}
  else if(cmd==='rm'){if(!P.site||!P.who.length)return;const patch={};const c=X.site(P.site);P.who.forEach(key=>{const o=Object.assign({},M.aff[key]||{});js.forEach(d=>{if(o[d]){o[d]=o[d].filter(x=>x!==P.site);if(!o[d].length)delete o[d];}});delete o['eq:'+P.site];patch[key]=Object.keys(o).length?o:null;});
    X.savePlanning(M.wk,patch);const w1=X.pers(P.who[0]);Object.assign(P,{open:false,who:[],site:null,days:null,team:null,leave:false,edit:false});X.render();X.msg(w1.prenom+' retiré'+(w1.genre==='femme'?'e':'')+' de '+c.nom+' cette semaine');return;}
  else if(cmd==='copy'){const r=X.copyPrev(M.wk,M.mine.map(p=>p.id));X.render();X.msg(r.n?r.n+' personne'+(r.n>1?'s':'')+' reprise'+(r.n>1?'s':'')+' de la semaine '+X.numSemaine(M.jp[0])+(r.fer.length?' · '+r.fer.map(d=>X.fJour(d)).join(', ')+' férié : pas repris':''):'Rien à reprendre : la semaine passée est vide ou tout le monde est déjà placé');return;}
  X.render();if(['who','here','site','team','teamsel','edit','open','drop'].includes(cmd))setTimeout(()=>{const el=document.getElementById('pi-panel');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'});},30);}

/* ═══ « DEMAIN : CHANTIER X » (Moi / accueil du gars) ═══ */
const JOURS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
export function piDemain(me,X,compact){const t=X.DATA.today;let d=X.addDays(t,1);while([0,6].includes(X.D(d).getDay()))d=X.addDays(d,1);
  const lab=d===X.addDays(t,1)?'Demain':JOURS[X.D(d).getDay()];const fer=X.isFerie(d);const ids=X.planDe(me.id,d);
  let d2=null,ids2=[];if(fer){d2=X.addDays(d,1);while([0,6].includes(X.D(d2).getDay())||X.isFerie(d2))d2=X.addDays(d2,1);ids2=X.planDe(me.id,d2);}
  const ligne=(ids,dd)=>ids.length?ids.map(i=>{const c=X.site(i);const avec=X.avecMoi(me,i,dd).map(p=>p.prenom);const fi=X.ficheDe(i);return `📍 <b>${esc(c.nom)}</b>${c.ville&&!c.nom.includes(c.ville)?' <span class="eq-s" style="display:inline">· '+esc(c.ville)+'</span>':''}${!compact&&avec.length?`<div class="eq-s">avec ${esc(avec.join(', '))}</div>`:''}${!compact&&fi.horaires?`<div class="eq-s">🕗 ${esc(fi.horaires)}</div>`:''}`;}).join('<br>'):'<span class="eq-s" style="display:inline">pas encore de chantier prévu</span>';
  const quand=lab==='Demain'?'Demain · '+X.fJour(d):lab+' '+X.fJour(d).slice(5); /* « Demain · mar. 10/11 » ; le vendredi : « Lundi 16/11 » */
  const html=fer?`<b>${esc(quand)}</b> : férié${d2?`<div style="margin-top:4px"><b>${esc(X.fJour(d2))}</b> : ${ligne(ids2,d2)}</div>`:''}`:`<b>${esc(quand)}</b> : ${ligne(ids,d)}`;
  if(compact)return `<div class="ac-team pi-demain" style="display:block;margin-top:6px">${html}</div>`;
  return `<div class="card pi-demain"><div class="pi-dem"><span class="ic">🗓️</span><div class="eq-grow">${html}${!ids.length&&!(fer&&ids2.length)?'<div class="eq-s">Ton conducteur n\'a pas encore fait le planning — tu le verras ici dès qu\'il est fait.</div>':''}</div></div></div>`;}

/* ═══ PRODUCTION PAR ÉQUIPE : tableau jour / semaine ═══ */
function prodModel(me,X){const S=X.S;const k=S.peWeek||0;const js=X.semaineDe(k),wk=X.weekKey(js[0]);const today=X.DATA.today;const aff=X.aff(wk);
  const mode=S.piPm==='jour'?'jour':'sem';const past=js.filter(d=>d<=today);const day=js.includes(S.piPd)&&S.piPd<=today?S.piPd:(past[past.length-1]||js[0]);
  const days=mode==='jour'?[day]:past;const sc=X.objScope(me,js);const PS=X.prodParSite();const obj=X.featOn('objectifs');
  const sites=sc.sites.map(c=>{const net=X.netOf(c.id);const loaded=!!(net&&net._lines);
    const people=X.DATA.personnes.filter(p=>p.active&&days.some(d=>X.planDe(p.id,d).includes(c.id)));
    const letters=[...new Set(people.map(p=>X.teamOf(aff,p.id,c.id)))].filter(t=>!sc.teams[c.id]||t===sc.teams[c.id]).sort((a,b)=>a===''?1:b===''?-1:a.localeCompare(b));
    const teams=letters.map(t=>{const L=people.filter(p=>X.teamOf(aff,p.id,c.id)===t);const tot={soudures:0,retractions:0,fils:0,ml:0,h:0};const per=L.map(p=>{const o={soudures:0,retractions:0,fils:0,ml:0,h:0};
        days.forEach(d=>{if(!X.planDe(p.id,d).includes(c.id))return;const pr=(((PS[c.id]||{})[p.id])||{})[d]||{};['soudures','retractions','fils','ml'].forEach(x=>{o[x]+=+pr[x]||0;});const x=X.ptDe(p.id,d);if(x&&(x.site===c.id||!x.site||X.planDe(p.id,d).length===1))o.h+=X.calc(x).total;});
        Object.keys(tot).forEach(x=>{tot[x]+=o[x];});return {p,o};});
      /* objectif = missions de l'équipe sur la période : soudures / manchons visés sur le plan (et faits, lus sur le plan : objProgress), heures estimées */
      const ms=obj?days.flatMap(d=>X.missionsOf(net,d)).filter(m=>(m.team||'')===t||(!t&&!m.team)):[];let oS=0,oSd=0,oM=0,oMd=0,oH=0;ms.forEach(m=>{oH+=+m.h||0;let pr=null;try{pr=X.objOnPlan(m)&&X.A.objProgress?X.A.objProgress(c.id,m):null;}catch(e){}if(pr){if(m.type==='manch'){oM+=pr.n;oMd+=pr.done;}else if(m.type==='soud'){oS+=pr.n;oSd+=pr.done;}}});
      return {t,L,per,tot,obj:ms.length?{n:ms.length,s:oS,sd:oSd,m:oM,md:oMd,h:oH}:null};});
    return {c,loaded,net,teams,people};});
  return {k,js,wk,mode,day,days,sites,today};}
const gauge=(v,max,cls)=>{const pc=max>0?Math.max(0,Math.min(100,Math.round(v/max*100))):0;return `<div class="pi-g${cls?' '+cls:''}" role="img" aria-label="${pc} %"><i style="width:${pc}%"></i></div>`;};
/* barre de l'équipe : réalisé / objectif quand un objectif chiffré existe (soudures, manchons, sinon heures estimées), sinon comparée à la meilleure équipe (gris) */
function teamBar(T,maxU){const o=T.obj,t=T.tot;if(o&&(o.s||o.m)){const goal=o.s+o.m,val=o.sd+o.md;const pc=Math.round(val/goal*100);
    const lab=[o.s?`${nb(o.sd)} / ${nb(o.s)} soudures`:'',o.m?`${nb(o.md)} / ${nb(o.m)} manchons`:''].filter(Boolean).join(' · ');
    return gauge(val,goal,pc>=100?'ok':'')+`<span class="pi-gl">🎯 objectif : ${lab} · <b>${pc} %</b>${o.h?' · '+r1(o.h)+' h estimées':''}</span>`;}
  if(o&&o.h)return gauge(t.h/60,o.h,t.h/60>=o.h?'ok':'')+`<span class="pi-gl">🎯 objectif : ${r1(o.h)} h estimées · ${r1(t.h/60)} h pointées</span>`;
  const u=t.soudures+t.retractions;return gauge(u,maxU,'rel')+`<span class="pi-gl">${u?nb(t.soudures)+' soudure'+(t.soudures>1?'s':'')+' · '+nb(t.retractions)+' manchon'+(t.retractions>1?'s':''):'rien de compté'} · pas d'objectif posé</span>`;}
const hh=m=>{m=Math.round(+m||0);return m?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):'—';};
const mlTxt=v=>v>0?nb(Math.round(v)):'—';
export function piProd(me,X){if(!X.featOn('prod_tableau'))return '';const M=prodModel(me,X);const maxU=Math.max(1,...M.sites.flatMap(s=>s.teams.map(T=>T.tot.soudures+T.tot.retractions)));
  const per=M.mode==='jour'?X.fJour(M.day):'semaine '+X.numSemaine(M.js[0])+(M.days.length<5?' (jusqu\'à '+X.fJour(M.days[M.days.length-1]||M.js[0]).slice(0,4)+')':'');
  const tabs=M.sites.filter(s=>s.teams.length).map(s=>`<div class="card pi-site"><h3>📍 ${esc(s.c.nom)} <span class="hint">· ${s.people.length} personne${s.people.length>1?'s':''}${s.loaded?'':' · <b style="color:#9a3410">fiches pas chargées : production non comptée</b>'}</span></h3>
    <div style="overflow-x:auto"><table class="pi-tab"><tr><th>Équipe</th><th>Soud.</th><th>Manch.</th><th>ml</th><th>Heures</th></tr>${s.teams.map(T=>`<tr><td><b>${T.t?'Équipe '+esc(T.t):s.teams.length>1?'Sans équipe':'Tout le chantier'}</b><small>${esc(T.L.map(p=>p.prenom+' ('+(X.poste(p).label||'').toLowerCase()+')').join(', '))}</small></td><td>${nb(T.tot.soudures)}</td><td>${nb(T.tot.retractions)}</td><td>${mlTxt(T.tot.ml)}</td><td>${hh(T.tot.h)}</td></tr><tr class="bar"><td colspan="5">${teamBar(T,maxU)}</td></tr>`).join('')}
    ${s.teams.length>1?`<tr class="tot"><td>Chantier</td><td>${nb(s.teams.reduce((a,T)=>a+T.tot.soudures,0))}</td><td>${nb(s.teams.reduce((a,T)=>a+T.tot.retractions,0))}</td><td>${mlTxt(s.teams.reduce((a,T)=>a+T.tot.ml,0))}</td><td>${hh(s.teams.reduce((a,T)=>a+T.tot.h,0))}</td></tr>`:''}</table></div></div>`).join('');
  const SC=M.sites.filter(s=>s.teams.length); /* les chantiers concernés (quelqu'un y est placé sur la période) */
  const scope=SC.length?`<div class="pi-scope">Calcul sur les fiches de soudure présentes sur cet appareil : ${SC.map(s=>s.loaded?`<span class="ok">✓ ${esc(s.c.nom)}</span>`:`<span class="no">✗ ${esc(s.c.nom)} (pas chargé)</span>`).join(' · ')}.${SC.some(s=>!s.loaded)?`<br>Pour compter un chantier ✗ : ouvre-le une fois sur cet appareil, puis reviens ici. ${SC.filter(s=>!s.loaded).slice(0,4).map(s=>`<button class="btn" data-act="opensite" data-v="${esc(s.c.id)}">Ouvrir ${esc(s.c.nom)}</button>`).join('')}`:''}</div>`:'';
  return `<div class="card pi-prod"><h3>Tableau par équipe <span class="hint">· ${esc(per)}</span></h3>
    <div class="pi-pm"><button class="chip${M.mode==='sem'?' active':''}" data-act="pi" data-v="pm|sem">Semaine</button><button class="chip${M.mode==='jour'?' active':''}" data-act="pi" data-v="pm|jour">Jour</button>${M.mode==='jour'?M.js.filter(d=>d<=M.today).map(d=>`<button class="chip${d===M.day?' active':''}" data-act="pi" data-v="pd|${d}">${esc(X.fJour(d))}</button>`).join(''):''}<button class="btn" style="margin-left:auto;min-height:40px" data-act="pi" data-v="print|">🖨 Imprimer (A4)</button></div>
    ${scope}</div>${tabs?`<div class="pi-sites">${tabs}</div>`:`<div class="card"><div class="eq-s">${M.days.length?'Personne de placé sur tes chantiers pour cette période.':'Période pas encore commencée.'}</div></div>`}
    <div class="hint" style="margin:4px 0 10px">Soudures et manchons : fiches de soudure signées au nom de chacun, le jour où il est placé sur ce chantier ; ml = longueur de tube de part et d'autre des soudures faites (aller et retour comptés, « — » si le plan n'a pas les longueurs) ; heures = pointages (déclarés, validés) ; objectif = missions posées pour l'équipe${X.featOn('objectifs')?'':' (option Objectifs non active)'}. Détail par personne ci-dessous.</div>`;}
function prodPrint(me,X){const M=prodModel(me,X);const per=M.mode==='jour'?X.fJourLong(M.day):'Semaine '+X.numSemaine(M.js[0])+' · du '+X.fDate(M.js[0])+' au '+X.fDate(M.js[4]);
  const body=M.sites.filter(s=>s.teams.length).map(s=>`<h2>${esc(s.c.nom)}${s.c.ville?' · '+esc(s.c.ville):''}</h2>${s.loaded?'':'<div class="card notice">Fiches de soudure pas chargées sur l\'appareil qui imprime : production non comptée pour ce chantier.</div>'}
    <table><tr><th>Équipe</th><th>Personnes</th><th class="n">Soudures</th><th class="n">Manchons</th><th class="n">ml</th><th class="n">Heures</th><th>Objectif</th></tr>${s.teams.map(T=>{const o=T.obj;const ob=o?[o.s?nb(o.sd)+' / '+nb(o.s)+' soud.':'',o.m?nb(o.md)+' / '+nb(o.m)+' manch.':'',o.h?r1(o.h)+' h estimées':''].filter(Boolean).join(' · '):'—';
      return `<tr><td><b>${T.t?'Équipe '+esc(T.t):s.teams.length>1?'Sans équipe':'Tout le chantier'}</b></td><td>${esc(T.L.map(p=>X.nomC(p)+' ('+(X.poste(p).label||'').toLowerCase()+')').join(', '))}</td><td class="n">${nb(T.tot.soudures)}</td><td class="n">${nb(T.tot.retractions)}</td><td class="n">${mlTxt(T.tot.ml)}</td><td class="n">${hh(T.tot.h)}</td><td>${esc(ob)}</td></tr>`;}).join('')}${s.teams.length>1?`<tr><td><b>Chantier</b></td><td></td><td class="n"><b>${nb(s.teams.reduce((a,T)=>a+T.tot.soudures,0))}</b></td><td class="n"><b>${nb(s.teams.reduce((a,T)=>a+T.tot.retractions,0))}</b></td><td class="n"><b>${mlTxt(s.teams.reduce((a,T)=>a+T.tot.ml,0))}</b></td><td class="n"><b>${hh(s.teams.reduce((a,T)=>a+T.tot.h,0))}</b></td><td></td></tr>`:''}</table>
    <h3>Détail par personne</h3><table><tr><th>Personne</th><th>Équipe</th><th class="n">Soudures</th><th class="n">Manchons</th><th class="n">ml</th><th class="n">Heures</th></tr>${s.teams.flatMap(T=>T.per.map(({p,o})=>`<tr><td>${esc(X.nomC(p))}</td><td>${T.t?esc(T.t):'—'}</td><td class="n">${nb(o.soudures)}</td><td class="n">${nb(o.retractions)}</td><td class="n">${mlTxt(o.ml)}</td><td class="n">${hh(o.h)}</td></tr>`)).join('')}</table>`).join('')||'<p>Personne de placé sur la période.</p>';
  const html=docHTML({title:'Production par équipe — '+(M.mode==='jour'?X.fDate(M.day):'S'+X.numSemaine(M.js[0])),h1:'Production par équipe',kicker:'Pilotage · production',sub:esc(per),meta:[['Période',esc(per)],['Chantiers comptés',esc(M.sites.filter(s=>s.loaded&&s.teams.length).map(s=>s.c.nom).join(', ')||'aucun')],['Pas chargés',esc(M.sites.filter(s=>!s.loaded&&s.teams.length).map(s=>s.c.nom).join(', '))],['Édité par',esc(X.nomC(me))]],body:body+'<p class="muted" style="margin-top:14px;font-size:11px">Calcul sur les fiches de soudure présentes sur l\'appareil qui imprime (soudures et manchons signés au nom de chacun, le jour où il est placé sur le chantier) ; ml = longueur de tube de part et d\'autre des soudures faites (aller et retour) ; heures = pointages.</p>',footLeft:'Production par équipe'});
  let w=null;try{w=window.open('','_blank');}catch(e){}if(!w){X.msg('Autorise la fenêtre pop-up pour imprimer');return;}w.document.write(html);w.document.close();}

/* ═══ actions (data-act="pi" data-v="commande|arguments") ═══ */
export function piAct(v,el,me,X){const s=String(v||'');const i=s.indexOf('|');const cmd=i<0?s:s.slice(0,i),a=i<0?'':s.slice(i+1);const S=X.S;
  if(cmd==='pm'){S.piPm=a==='jour'?'jour':'sem';X.render();return;}
  if(cmd==='pd'){S.piPd=a;S.piPm='jour';X.render();return;}
  if(cmd==='print'){prodPrint(me,X);return;}
  if(cmd==='fin'){S.piFin=a;X.render();setTimeout(()=>{const e=document.getElementById('pi-fin-h');if(e)e.focus();},30);return;}
  if(cmd==='finok'){if(X.viewing()){X.viewOnly();return;}const h=(document.getElementById('pi-fin-h')||{}).value||'';X.finManquante(a,h);return;}
  if(cmd==='saisie'){S.piSaisie=a;X.render();return;}
  if(cmd==='saisiex'){S.piSaisie=null;X.render();return;}
  if(cmd==='saisieok'){if(X.viewing()){X.viewOnly();return;}const g=k=>(document.getElementById('pi-s-'+k)||{}).value||'';const fm=document.querySelector('.eq-corrform[data-pfx="pi-s-"]');const direct=fm&&fm.dataset.mode==='direct'&&X.directLu?X.directLu('pi-s-'):null; /* 07/12 (L5) : heures par chantier ; (L16) fin le lendemain */
    X.saisieJour(a,{h0:g('h0'),h1:g('h1'),p0:g('p0'),pd:+g('pd')||0,motif:g('m'),site:g('site'),rt:+g('rt')||0,tr:{a:g('ta'),b:g('tb'),sv:g('ts')},nuit:!!(document.getElementById('pi-s-nuit')||{}).checked,direct});return;} /* 04/12 : + changement de chantier dans la journée */
  planAct(cmd,a,me,X);}
