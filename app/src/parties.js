// parties.js — 23/12/2026 : UN ONGLET RANGÉ EN PARTIES, UNE SEULE À L'ÉCRAN.
// Ethan (23/12) : « ce que tu as fait pour l'onglet DH, pareil pour Fourniture fusionnée avec Stockage, Hydraulique et Modification : chaque fonctionnalité clairement séparée,
// simple à comprendre ». Même dessin partout (celui de la Détection d'humidité) :
//   titre (et ⚙ réglages à droite) · de gros boutons, un par partie, avec où on en est · une phrase qui dit à quoi sert la partie · des étapes numérotées · une ligne « à faire ».
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** titre de l'onglet, avec ce qui va à droite (réglages) */
export const ptTete=(titre,droite)=>`<div class="dhTete"><h2 class="vt">${titre}</h2>${droite||''}</div>`;
/** les gros boutons : P=[[clé, icône, verbe]…], etat={clé:'où on en est'}, alerte={clé:true} (pastille orange) */
export const ptNav=(id,P,cur,etat,alerte)=>`<div class="dhNav n${P.length}" id="${id}" role="tablist">${P.map(([k,ic,t])=>`<button type="button" role="tab" aria-selected="${k===cur}" class="dhN${k===cur?' on':''}${alerte&&alerte[k]?' al':''}" data-ptgo="${k}"><i aria-hidden="true">${ic}</i><b>${t}</b><small>${esc((etat||{})[k]||'')}</small></button>`).join('')}</div>`;
/** la phrase de la partie : [à quoi ça sert, comment] */
export const ptPourquoi=w=>w?`<div class="dhWhy"><b>${w[0]}</b> ${w[1]}</div>`:'';
/** une étape numérotée (dans une carte) */
export const ptPas=(n,t,s)=>`<div class="dhPas"><i>${n}</i><h3>${t}</h3>${s?`<span class="dim">${s}</span>`:''}</div>`;
/** la prochaine chose à faire, avec son bouton : {t:'texte', b:'libellé', a:'attributs du bouton', cls:'ko'|'ok'|''} */
export const ptSuite=x=>x?`<div class="ptSuite${x.cls?' '+x.cls:''}"><span>${x.t}</span>${x.b?`<button type="button" class="btn${x.cls==='ok'?'':' primary'}" ${x.a||''}>${x.b}</button>`:''}</div>`:'';
/** une jauge : libellé, fait, total, unité */
export const ptJauge=(lab,n,tot,txt,cls)=>`<div class="ptJ${cls?' '+cls:''}"><div><span>${lab}</span><b>${txt}</b></div><span class="dhJauge"><i style="width:${tot>0?Math.max(0,Math.min(100,Math.round(100*n/tot))):0}%"></i></span></div>`;
