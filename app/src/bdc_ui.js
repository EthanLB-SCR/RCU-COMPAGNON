// bdc_ui.js — 23/12/2026 : LES ÉCRANS DU BON DE COMMANDE. Ethan (Word du 23/12, V4) : « je crée un bon jusqu'à l'étape d'envoi mais après retour en arrière il n'existe plus ;
// plus de clarté dans créer un bon ; valider le brouillon, pouvoir le télécharger, l'envoyer ; un raccourci pour l'envoyer par mail : si le mail du contact est renseigné ça le
// remplit, le bon en pièce jointe, et dans le mail "vous trouverez ci-joint notre BDC correspondant à votre devis …" avec la référence renseignée ; un BDC doit contenir les
// infos légales » ; « le numéro doit être construit comme ça : InitialesJJMMAA-00 » ; « c'est où que je définis les plafonds ? ».
//   TROIS ÉTAPES : 1 Remplir (tout s'enregistre au fur et à mesure dans « À finir ») → 2 Valider (soi-même sous son plafond, sinon le N+1) → 3 Envoyer (PDF, mail, ou déjà parti).
// Les données et la règle des plafonds restent dans commandes.js ; ici : la liste, la fiche, le PDF, le mail et le réglage des plafonds.
import {BC_ETATS,BDC_PLAF_DEF,DEPENSES_OF,affairesDuSite,bcGet,bcSet,bcNew,bcNumLibre,bcManque,bdcBesoinVal,bdcFinDe,bdcJours,bdcPeutValider,bdcPlafInfo,bdcPlafSave,bdcPlafondDe,bdcPlafonds,bdcValideur,bdcVisible,bdcCherche,bonFacturesDe,cmdAll,cmdTotal,parseEur} from './commandes.js';
import {pdfDoc} from './pdf.js';
let A=null;export function initBdc(api){A=api;}
let CS={};export const bdcEtat=cs=>{CS=cs;}; /* état de l'écran, partagé avec commandes.js (qui l'appelle au chargement) */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nb=(x,d=2)=>(+x||0).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const nq=x=>(+x||0).toLocaleString('fr-FR',{maximumFractionDigits:3});
const eur=x=>nb(x)+'\u00a0€';const eur0=x=>Math.round(+x||0).toLocaleString('fr-FR')+'\u00a0€';
const dFR=x=>x?new Date(x).toLocaleDateString('fr-FR'):'';
const say=t=>{if(A&&A.toast)A.toast(t);};
const nomP=(q,ctx)=>q?(ctx.nomDe?ctx.nomDe(q):q.id):'';
const tel=()=>{try{return window.matchMedia('(pointer:coarse)').matches&&Math.min(window.innerWidth,window.innerHeight)<820;}catch(e){return false;}};
const ent=()=>{try{return (A&&A.ent&&A.ent())||{};}catch(e){return {};}};
export const legalDe=()=>String((ent().bdc||{}).legal||'').replace(/\s*\r?\n\s*/g,'\n').trim();
const facturDe=()=>String((ent().bdc||{}).factur||'').trim();
/* ── étape où en est un bon : 1 remplir · 2 valider · 3 envoyer · 4 envoyé · 5 reçu / facturé ── */
const etapeDe=c=>({brouillon:1,refusee:1,a_valider:2,validee:3,envoyee:4,partielle:4,recue:5,facturee:5}[c.etat]||0);
const etat=k=>BC_ETATS.find(e=>e[0]===k)||BC_ETATS[0];
const tag=k=>{const e=etat(k);return `<span class="af-tag" style="background:${e[2]}">${esc(k==='validee'?'À envoyer':e[1])}</span>`;};
const siteNom=(id,ctx)=>((ctx.sites||[]).find(s=>s.id===id)||{}).name||'';
const siteDe=(id,ctx)=>(ctx.chantiers||[]).find(x=>x.id===id)||null;
const sectDe=(c,ctx)=>{const s=siteDe(c.site,ctx);return (s&&s.secteur)||c.secteur||'';};
const simple=c=>{const L=c.lignes||[];return c.detail!==true&&L.length<=1;};

/* ══════════ LISTE ══════════ */
export function bdcListe(ctx){const me=ctx.me;const all=cmdAll().filter(c=>!me||bdcVisible(c,me,ctx));const aVal=me?all.filter(c=>bdcPeutValider(c,me,ctx)):[];const mien=c=>!!me&&c.byId===me.id;
  const tous=!!(me&&(me.admin||ctx.bdcTous));const SN=ctx.secteurs||{};let L=all;if(CS.sect)L=L.filter(c=>sectDe(c,ctx)===CS.sect);if(CS.q)L=L.filter(c=>bdcCherche(c,CS.q,id=>siteNom(id,ctx)));
  const row=c=>`<button class="bdc-row" data-act="cmd" data-v="open|${esc(c.id)}"><span class="bdc-r1"><b>${esc(c.fournisseur||'Fournisseur à remplir')}</b><b class="bdc-m">${cmdTotal(c)?eur(cmdTotal(c)):'—'}</b></span>
    <span class="bdc-r2">${esc(c.objet||'sans intitulé')} · ${esc(siteNom(c.site,ctx)||(c.horsCh?'hors chantier':'chantier à choisir'))}</span>
    <span class="bdc-r3">${tag(c.etat)} <span>${esc(c.num)}</span><span>· ${esc(c.by||'')} · ${dFR(c.at)}</span>${c.etat==='a_valider'&&c.val&&c.val.aNom?`<b>· attend ${esc(c.val.aNom)}</b>`:''}${c.etat==='refusee'&&c.val&&c.val.motif?`<b class="bdc-ko">· ${esc(c.val.motif)}</b>`:''}${c.facture&&+c.facture.montant&&Math.abs(+c.facture.montant-cmdTotal(c))>0.5?`<b>· facturé ${eur(+c.facture.montant)}</b>`:''}${c.envoyeA?`<span>· ${esc(c.envoyeA)}</span>`:''}</span></button>`;
  const sec=(k,t,s,M,o={})=>{if(!M.length&&!o.vide)return '';const corps=M.map(row).join('')||`<div class="eq-s" style="padding:4px 2px 8px">${o.vide}</div>`;
    return o.plie?`<details class="bdc-sec" data-bdcsec="${k}"><summary><b>${t}</b> <span class="eq-badge">${M.length}</span> <span class="hint">${s}</span></summary>${corps}</details>`:`<section class="bdc-sec" data-bdcsec="${k}"><h3>${t} <span class="eq-badge">${M.length}</span> <span class="hint">${s}</span></h3>${corps}</section>`;};
  const e=k=>L.filter(c=>k.includes(c.etat));
  const parSect=tous?Object.entries(all.reduce((o,c)=>{const k=sectDe(c,ctx);const x=o[k]||(o[k]={n:0,eng:0});x.n++;if(['envoyee','partielle','recue','facturee'].includes(c.etat))x.eng+=cmdTotal(c);return o;},{})):[];
  const pl=me?bdcPlafondDe(me):null;
  const corps=CS.etat==='pourmoi'?sec('pourmoi','✋ À valider pour toi','au-dessus du plafond de qui l\'a fait',L.filter(c=>aVal.some(x=>x.id===c.id)),{vide:'Rien à valider.'})+`<button class="btn" data-act="cmd" data-v="etat|">Voir tous les bons</button>`
    :CS.q?`<section class="bdc-sec"><h3>Résultats <span class="eq-badge">${L.length}</span></h3>${L.map(row).join('')||`<div class="ac-empty">Aucun bon ne correspond à « ${esc(CS.q)} ».</div>`}</section>`
    :(aVal.length?sec('pourmoi','✋ À valider pour toi','au-dessus du plafond de qui l\'a fait',L.filter(c=>aVal.some(x=>x.id===c.id))):'')
      +sec('finir','📝 À finir','brouillons, enregistrés tout seuls',e(['brouillon','refusee']))
      +sec('envoyer','📤 Validés, à envoyer','au fournisseur',e(['validee']))
      +sec('attente','⏳ En attente de validation','chez le N+1',e(['a_valider']).filter(c=>!aVal.some(x=>x.id===c.id)))
      +sec('envoyes','🚚 Envoyés','ils comptent au débours du chantier',e(['envoyee','partielle']))
      +sec('finis','✓ Reçus, facturés','',e(['recue','facturee']),{plie:true})+sec('annules','Annulés','',e(['annulee']),{plie:true});
  return `<div class="bdc">${ctx.canBdc?`<button class="btn primary bdc-new" data-act="cmd" data-v="new|">＋ Nouveau bon de commande</button>`:''}
    ${me&&ctx.canBdc?`<div class="bdc-plaf"><span>Ton plafond : <b>${pl===null?'aucune limite':eur0(pl)+' HT'}</b>${pl===null?'':' · au-dessus, le bon part en validation'}</span>${me.admin?'<button class="btn sm" data-act="cmd" data-v="plafonds|">⚙ Régler les plafonds</button>':''}</div>`:''}
    <input type="search" class="f bdc-q" data-cmdq value="${esc(CS.q||'')}" placeholder="🔍 N° de bon, fournisseur, intitulé, chantier, montant, n° de facture" aria-label="Chercher un bon de commande">
    ${tous&&parSect.length>1?`<div class="eq-filtres"><button class="chip${CS.sect?'':' active'}" data-act="cmd" data-v="sect|">Tous les secteurs</button>${parSect.map(([k,x])=>`<button class="chip${CS.sect===k?' active':''}" data-act="cmd" data-v="sect|${esc(k)}">${esc(SN[k]||k||'Sans secteur')} · ${x.n} · ${eur0(x.eng)} engagés</button>`).join('')}</div>`:''}
    ${corps||`<div class="ac-empty">Aucun bon de commande${CS.sect?' dans ce secteur':''}.${ctx.canBdc?' « ＋ Nouveau bon de commande » pour commencer.':''}</div>`}</div>`;}

/* ══════════ FICHE ══════════ */
function pasHTML(c){const n=etapeDe(c);if(!n)return `<div class="bdc-pas"><span class="ko">Annulé</span></div>`;const P=[[1,'Remplir'],[2,'Valider'],[3,'Envoyer']];
  return `<div class="bdc-pas" aria-label="Où en est ce bon">${P.map(([i,t])=>`<span class="${i<n?'fait':i===n?'cur':''}"><i>${i<n?'✓':i}</i>${t}</span>`).join('')}${n>=4?`<span class="${c.etat==='recue'||c.etat==='facturee'?'fait':'cur'}"><i>${n>=5?'✓':'4'}</i>${c.etat==='partielle'?'Reçu en partie':'Reçu'}</span>${c.etat==='facturee'?'<span class="fait"><i>✓</i>Facturé</span>':''}`:''}</div>`;}
/** le formulaire (étape 1), aussi montré plié quand le bon est validé ou envoyé */
function formHTML(c,ctx,ro){const dis=ro?'disabled':'';const perOk=ro&&ctx.canEdit&&['envoyee','partielle','recue','facturee'].includes(c.etat);const disP=perOk?'':dis; /* une location se prolonge après l'envoi : la période reste modifiable */const sites=(ctx.sites||[]).slice();const P=ctx.perim?ctx.perim(true):null;const pr=s=>P&&P.k!=='tout'?(P.site(s.id)?0:1):0;sites.sort((a,b)=>pr(a)-pr(b)||String(a.name||'').localeCompare(String(b.name||''),'fr'));
  const affs=c.site?affairesDuSite(c.site,ctx.affaires||[]):[];const sect=sectDe(c,ctx);const SN=ctx.secteurs||{};const L=c.lignes||[];const smp=simple(c);const m=cmdTotal(c);
  const F=(k,l,o={})=>`<div${o.w?` style="grid-column:span ${o.w}"`:''}><label class="f" for="bc-${k}">${l}</label><input class="f" id="bc-${k}" data-cmdf="${k}" type="${o.type||'text'}" value="${esc(c[k]==null?'':c[k])}" ${o.per?disP:dis}${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.list?` list="${o.list}" autocomplete="off"`:''}${o.im?` inputmode="${o.im}"`:''}></div>`;
  const four=[...new Map(cmdAll().filter(x=>x.fournisseur).map(x=>[String(x.fournisseur).trim().toLowerCase(),String(x.fournisseur).trim()])).values()].sort((a,b)=>a.localeCompare(b,'fr')).slice(0,200);
  const nj=bdcJours(c.debut,c.fin);const plus=!!(c.livraison||c.debut||c.fin||c.duree||c.adresse||c.notes||c.typeDepense);
  return `<div class="bdc-form">
    <fieldset><legend>Pour quel chantier</legend><select class="f" id="bc-site" data-cmdf="site" ${dis}><option value="">— choisir —</option><option value="__hors"${c.horsCh?' selected':''}>Hors chantier (agence, dépôt)</option>${sites.map(s=>`<option value="${esc(s.id)}"${c.site===s.id?' selected':''}>${esc(s.name||s.id)}</option>`).join('')}</select>
      <div class="bdc-auto">${c.site?`${sect?'Secteur <b>'+esc(SN[sect]||sect)+'</b> · ':''}${affs.length>1?'':affs.length?'Affaire <b>'+esc(affs[0].num)+'</b> '+esc(affs[0].nom||''):(c.affaire?'Affaire <b>'+esc(c.affaire)+'</b>':'chantier sans affaire')}`:c.horsCh?'Compté hors chantier.':''}</div>
      ${affs.length>1?`<label class="f" for="bc-affaire">Affaire (ce chantier en a ${affs.length})</label><select class="f" id="bc-affaire" data-cmdf="affaire" ${dis}><option value="">—</option>${affs.map(a=>`<option value="${esc(a.num)}"${c.affaire===a.num?' selected':''}>${esc(a.num)} · ${esc(a.nom||'')}</option>`).join('')}</select>`:''}</fieldset>
    <fieldset><legend>Chez qui</legend><div class="bdc-g">${F('fournisseur','Fournisseur',{list:'bc-fours',ph:'ex. Loueur Exemple'})}${F('mail','Mail du contact',{type:'email',ph:'facultatif : remplit le mail d\'envoi'})}${F('contact','Nom du contact',{ph:'facultatif'})}${F('refFournisseur','Référence de leur devis',{ph:'ex. DEV-2612-034'})}</div><datalist id="bc-fours">${four.map(f=>`<option value="${esc(f)}">`).join('')}</datalist></fieldset>
    <fieldset><legend>Quoi, combien</legend>${F('objet','Intitulé',{ph:'ex. Location nacelle 12 m, 2 semaines'})}
      ${smp?`<div class="bdc-g" style="align-items:end"><div><label class="f" for="bc-montant">Montant HT (€)</label><input class="f bdc-mt" id="bc-montant" data-cmdmt inputmode="decimal" autocomplete="off" value="${m?esc(nb(m)):''}" placeholder="0,00" ${dis}></div>${ro?'':`<button class="btn" data-act="cmd" data-v="detail|1" type="button">Détailler en lignes</button>`}</div>`
      :`<label class="f" style="margin-top:6px">Lignes</label><div class="bdc-tabw"><table class="rc af-tab bdc-tab"><tr><th>Désignation</th><th>Qté</th><th>Unité</th><th>PU HT</th><th>Total</th><th></th></tr>${L.map((l,i)=>`<tr><td><input class="f" data-cmdl="${i}|designation" value="${esc(l.designation||'')}" ${dis} aria-label="Désignation" style="min-width:150px"></td><td><input class="f af-n" type="number" step="any" data-cmdl="${i}|qte" value="${esc(l.qte===0?0:(l.qte||''))}" ${dis} aria-label="Quantité"></td><td><input class="f" data-cmdl="${i}|unite" value="${esc(l.unite||'')}" ${dis} aria-label="Unité" style="width:58px"></td><td><input class="f af-n" type="number" step="0.01" data-cmdl="${i}|pu" value="${esc(l.pu===0?0:(l.pu||''))}" ${dis} aria-label="Prix unitaire HT"></td><td class="num">${nb((+l.qte||0)*(+l.pu||0))}</td><td>${ro?'':`<button class="btn sm" data-act="cmd" data-v="lrm|${i}" title="Retirer la ligne" style="color:#9b2c22">✕</button>`}</td></tr>`).join('')}<tr class="tot"><td colspan="4">Total HT</td><td class="num">${nb(m)}</td><td></td></tr></table></div>
        ${ro?'':`<div class="eq-acts" style="margin-top:6px"><button class="btn" data-act="cmd" data-v="ladd|" type="button">＋ Ligne</button>${L.length<=1?'<button class="btn" data-act="cmd" data-v="detail|0" type="button">Un seul montant</button>':''}</div>`}`}</fieldset>
    <details class="bdc-plus" data-bdcplus="1"${plus?' open':''}><summary>Livraison, durée de location, notes <span class="hint">· si besoin</span></summary>
      <div class="bdc-g">${F('livraison','Livraison prévue',{type:'date'})}${F('adresse','Adresse de livraison',{ph:(ctx.adrDe&&c.site?ctx.adrDe(c.site):'')||'celle du chantier'})}
        <div><label class="f" for="bc-typeDepense">Type de dépense (débours)</label><select class="f" id="bc-typeDepense" data-cmdf="typeDepense" ${dis}><option value="">—</option>${DEPENSES_OF().map(([k,l])=>`<option value="${k}"${c.typeDepense===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div></div>
      <div class="bdc-g">${F('debut','Location, prestation : du',{type:'date',per:1})}${F('fin','au'+(perOk?' (prolongée ? change la date)':''),{type:'date',per:1})}<div><label class="f" for="bc-duree">ou durée</label><div style="display:flex;gap:4px"><input class="f" id="bc-duree" data-cmdf="duree" type="number" min="0" step="any" value="${esc(c.duree==null?'':c.duree)}" ${disP} style="min-width:0;flex:1"><select class="f" data-cmdf="dureeU" ${disP} aria-label="Unité de la durée" style="min-width:0;flex:1">${[['j','jours'],['sem','semaines'],['mois','mois']].map(([k,l])=>`<option value="${k}"${(c.dureeU||'j')===k?' selected':''}>${l}</option>`).join('')}</select></div></div></div>
      ${nj?`<div class="hint bdc-per">${nj} jour${nj>1?'s':''} calendaire${nj>1?'s':''}, du ${dFR(c.debut)} au ${dFR(c.fin)}.</div>`:''}
      <label class="f" for="bc-notes">Notes (imprimées sur le bon)</label><textarea class="f" id="bc-notes" data-cmdf="notes" ${dis} style="min-height:48px">${esc(c.notes||'')}</textarea></details></div>`;}
/** ce qu'il reste à faire, avec le bouton de l'étape */
function actionHTML(c,ctx){const me=ctx.me;const tot=cmdTotal(c);const v=c.val||{};const pl=me?bdcPlafondDe(me):null;const b=(v2,t,cls,x)=>`<button class="btn ${cls||''}" data-act="cmd" data-v="${v2}" ${x||''}>${t}</button>`;
  if(c.etat==='brouillon'||c.etat==='refusee'){const ref=c.etat==='refusee'?`<div class="warnbox" style="margin:0 0 8px">Refusé par <b>${esc(v.par||'')}</b>${v.le?' le '+dFR(v.le):''}${v.motif?' : '+esc(v.motif):''}. Corrige, puis redemande la validation.</div>`:'';
    if(!ctx.canBdc)return ref+'<div class="eq-s">Lecture seule : tu n\'as pas le droit de faire des bons de commande.</div>';
    const M=bcManque(c);if(M.length)return ref+`<div class="bdc-act"><div class="bdc-dit">Il reste à remplir : <b>${esc(M.join(', '))}</b>.</div>${b('valider1|','✓ Valider le bon','primary','disabled')}</div>`;
    if(bdcBesoinVal(c,me)){const q=bdcValideur(c,ctx);return ref+`<div class="bdc-act"><div class="bdc-dit"><b>${eur(tot)} HT</b>, au-dessus de ton plafond (${eur0(pl)}). ${q?'<b>'+esc(nomP(q,ctx))+'</b> ('+esc(ctx.posteLab?ctx.posteLab(q.poste):q.poste)+') doit valider.':'Aucun valideur trouvé : règle les N+1 (Équipe → Administration → Organisation) ou les plafonds.'}</div>${b('demander|','✋ Demander la validation'+(q?' à '+esc(nomP(q,ctx).split(' ')[0]):''),'primary',q?'':'disabled')}</div>`;}
    return ref+`<div class="bdc-act"><div class="bdc-dit">Tout y est : <b>${eur(tot)} HT</b>${pl===null?'':', dans ton plafond de '+eur0(pl)}.</div>${b('valider1|','✓ Valider le bon','primary')}</div>`;}
  if(c.etat==='a_valider'){const p=bdcPeutValider(c,me,ctx);return `<div class="bdc-act"><div class="bdc-dit">${p?`<b>${esc(v.demandePar||c.by||'')}</b> te demande de valider <b>${eur(tot)} HT</b>.`:`En attente de <b>${esc(v.aNom||'son N+1')}</b> depuis le ${dFR(v.demandeLe)}. Il le voit dans ses tâches.`}</div>${p?b('valider|','✓ Valider ce bon','primary')+b('refuser|','Refuser…','','style="color:#9b2c22"'):me&&c.byId===me.id?b('reprendre|','↩ Le reprendre pour le modifier'):''}</div>`;}
  if(c.etat==='validee'){return `<div class="bdc-act"><div class="bdc-dit">✓ Validé${v.auto?'':' par <b>'+esc(v.par||'')+'</b> le '+dFR(v.le)}. Il reste à l'envoyer à <b>${esc(c.fournisseur||'')}</b>${c.mail?' ('+esc(c.mail)+')':''}.</div>
      ${ctx.canBdc?`${b('mail|','✉ Envoyer par mail','primary')}${b('pdf|','⤓ Télécharger le PDF')}${b('envoyer|','✓ Je l\'ai envoyé autrement')}`:b('pdf|','⤓ Télécharger le PDF')}</div>`;}
  if(c.etat==='envoyee'||c.etat==='partielle')return `<div class="bdc-act"><div class="bdc-dit">Envoyé${c.envoyeLe?' le '+dFR(c.envoyeLe):''}${c.envoyePar?' par '+esc(c.envoyePar):''}${c.envoyeA?' à <b>'+esc(c.envoyeA)+'</b>':''}. Il compte au débours du chantier.</div>${ctx.canEdit?b('recu|','📦 C\'est livré','primary'):''}${b('pdf|','⤓ PDF')}${ctx.canBdc?b('mail|','✉ Renvoyer'):''}</div>`;
  if(c.etat==='recue'||c.etat==='facturee')return `<div class="bdc-act"><div class="bdc-dit">${c.etat==='facturee'?'Facturé : le débours prend le montant facturé.':'Livré'+(c.recuLe?' le '+dFR(c.recuLe):'')+'. Reste la facture du fournisseur, rapprochée par la compta.'}</div>${b('pdf|','⤓ PDF')}</div>`;
  return `<div class="bdc-act"><div class="bdc-dit">Annulé : il ne compte nulle part.</div>${ctx.canBdc?b('reprendre|','↩ Le reprendre'):''}</div>`;}
function facturesHTML(c){if(!['envoyee','partielle','recue','facturee'].includes(c.etat))return '';const F=bonFacturesDe(c),t=F.reduce((s,f)=>s+(+f.ht||0),0),tot=cmdTotal(c);
  return `<details class="card bdc-fac" data-bdcfac="1"${F.length?' open':''}><summary><b>Factures du fournisseur</b> <span class="hint">· ${F.length?eur(t)+' HT sur '+eur(tot):'aucune pour l\'instant'}</span></summary>${F.length?`<table class="rc af-tab"><tr><th>Date</th><th>Pièce</th><th>Montant HT</th><th></th></tr>${F.map(f=>`<tr><td>${dFR(f.date)}</td><td>${esc(f.piece||'—')}</td><td class="num">${eur(+f.ht||0)}</td><td>${f.solde?'<span class="hint">dernière facture</span>':''}</td></tr>`).join('')}</table>${Math.abs(tot-t)>0.5?`<div class="eq-s" style="margin-top:4px">${t<tot?'Reste à facturer '+eur(tot-t)+' HT':'Facturé au-dessus du bon de '+eur(t-tot)+' HT'}.</div>`:''}`:`<div class="eq-s" style="margin-top:6px">La compta les rattache dans Tracé Affaire → Factures fournisseurs.${c.facture&&+c.facture.montant?' Saisi à la main : '+eur(c.facture.montant)+' HT'+(c.facture.num?' · '+esc(c.facture.num):'')+'.':''}</div>`}</details>`;}
export function bdcFiche(ctx){const c=bcGet(CS.cur);if(!c||c.deleted)return '<div class="card"><div class="eq-s">Ce bon n\'existe plus.</div></div>';if(ctx.me&&!bdcVisible(c,ctx.me,ctx))return '<div class="card"><div class="eq-s">Ce bon de commande n\'est pas dans ton périmètre.</div></div>';
  const n=etapeDe(c);const ro=!ctx.canEdit||n!==1;const peutMod=ctx.canBdc&&c.etat==='validee';const dbl=n===1&&!bcNumLibre(c);
  const ETS=['brouillon','a_valider','validee','refusee'].includes(c.etat)?BC_ETATS.filter(e=>e[0]===c.etat||e[0]==='annulee'):BC_ETATS.filter(e=>['envoyee','partielle','recue','facturee','annulee'].includes(e[0])||e[0]===c.etat);
  return `<div class="bdc"><div class="card bdc-tete"><div class="bdc-t1"><div><div class="af-num">Bon de commande</div><h2 class="vt" style="margin:0">${esc(c.num)}</h2></div><div class="bdc-t2"><b>${cmdTotal(c)?eur(cmdTotal(c)):'—'}</b><small>HT</small></div></div>
      ${n===1?'':`<div class="eq-s" style="margin:2px 0 4px"><b>${esc(c.fournisseur||'')}</b> · ${esc(c.objet||'')} · ${esc(siteNom(c.site,ctx)||(c.horsCh?'hors chantier':''))}</div>`}
      ${pasHTML(c)}${dbl?'<div class="hint">Ce numéro vient d\'être pris par un autre bon : il sera renuméroté à la validation.</div>':''}
      ${n===1?`<div class="bdc-sv">${ctx.canBdc?'💾 Enregistré tout seul : tu le retrouves dans « À finir ».':''}</div>`:actionHTML(c,ctx)}</div>
    ${n===1?`<div class="card">${formHTML(c,ctx,ro)}</div><div class="card bdc-bas">${actionHTML(c,ctx)}</div>`
      :`<details class="card bdc-vu" data-bdcvu="1"><summary><b>Voir le bon</b> <span class="hint">· chantier, fournisseur, lignes</span></summary>${formHTML(c,ctx,true)}</details>`}
    ${facturesHTML(c)}
    <div class="bdc-pied">${n&&cmdTotal(c)?`<button class="btn" data-act="cmd" data-v="print|">👁 Aperçu</button>`:''}${peutMod?'<button class="btn" data-act="cmd" data-v="reprendre|">✎ Modifier</button>':''}${c.affaire?`<button class="btn" data-act="cmd" data-v="aff|${esc(c.affaire)}">Débours de l'affaire ${esc(c.affaire)}</button>`:''}${ctx.canEdit?'<button class="btn" data-act="cmd" data-v="del|" style="color:#9b2c22">🗑 Supprimer</button>':''}
      ${ctx.canEdit&&n>=3?`<details class="bdc-etat"><summary class="hint">Changer l'état à la main</summary><select class="f" data-cmdf="etat" aria-label="État du bon">${ETS.map(e=>`<option value="${e[0]}"${c.etat===e[0]?' selected':''}>${e[1]}</option>`).join('')}</select></details>`:''}</div></div>`;}

/* ══════════ PDF (le bon qui part chez le fournisseur) ══════════ */
const nomFichier=c=>('BDC_'+c.num+(c.fournisseur?'_'+c.fournisseur:'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'').slice(0,80)+'.pdf';
export const bdcAdresse=(c,ctx)=>c.adresse||(ctx.adrDe&&c.site?ctx.adrDe(c.site):'')||'';
export async function bdcPdf(c,ctx){const legal=legalDe(),fac=facturDe();const E=ent();
  const pied=(d,i,n)=>{const L=(legal||(E.name||'')).split('\n').join(' · ').split(/\s*\|\s*/).filter(Boolean).join(' · ');const mots=L.split(' ');const lig=[];let cur='';mots.forEach(m=>{const t=cur?cur+' '+m:m;if(d.measure(t,6.8)<=d.W-2*d.M-46)cur=t;else{lig.push(cur);cur=m;}});if(cur)lig.push(cur);const l3=lig.slice(0,3);
    d.line(d.M,d.H-22-8.6*l3.length,d.W-d.M,d.H-22-8.6*l3.length,{color:'#cfcbdc',w:.6});l3.forEach((t,k)=>d.text(d.M,d.H-14-8.6*(l3.length-1-k),t,{size:6.8,color:'#5b566b'}));d.text(d.W-d.M,d.H-14,'page '+i+' / '+n,{size:6.8,color:'#5b566b',align:'right'});};
  const D=pdfDoc({footer:pied,margin:42});const W=D.W-2*D.M;
  await D.brandHead({kicker:'Bon de commande',title:c.num,sub:'du '+dFR(c.envoyeLe||(c.val&&c.val.le)||c.at)});
  const s=siteNom(c.site,ctx);const ct=ctx.contactDe&&c.site?ctx.contactDe(c.site):null;const adr=bdcAdresse(c,ctx);const col=(W-14)/2;const y0=D.y;
  const boite=(x,titre,L)=>{D.y=y0;D.text(x,D.y+8,titre.toUpperCase(),{size:7.2,bold:true,color:'#8a5a12',tc:.8});D.y+=14;L.filter(l=>l&&l[0]).forEach(([t,o])=>{D.para(t,Object.assign({x,w:col,size:9.6},o||{}));});return D.y;};
  const y1=boite(D.M,'Fournisseur',[[c.fournisseur||'—',{bold:true,size:11.5}],[c.contact?'À l\'attention de '+c.contact:''],[c.mail||''],[c.refFournisseur?'Votre devis : '+c.refFournisseur:'',{bold:true}]]);
  const y2=boite(D.M+col+14,'Chantier et livraison',[[s||(c.horsCh?'Hors chantier':'—'),{bold:true,size:11.5}],[c.affaire?'Affaire '+c.affaire:''],[adr],[ct?'Contact sur place : '+ct.nom+(ct.tel?' · '+ct.tel:''):''],[c.livraison?'Livraison prévue le '+dFR(c.livraison):'',{bold:true}],[c.debut||c.fin?'Période '+(c.debut?'du '+dFR(c.debut):'')+(c.fin?' au '+dFR(c.fin):'')+(bdcJours(c.debut,c.fin)?' ('+bdcJours(c.debut,c.fin)+' jours)':''):'']]);
  D.y=Math.max(y1,y2)+12;if(c.objet)D.para(c.objet,{size:11.5,bold:true});D.y+=4;
  const L=(c.lignes||[]).filter(l=>(l.designation||'').trim()||+l.pu);const w=[W-46-52-78-84,46,52,78,84];const num=t=>({t,align:'right'});
  D.table([['Désignation',{t:'Qté',align:'right'},'Unité',{t:'PU HT',align:'right'},{t:'Total HT',align:'right'}]].concat(L.map(l=>[l.designation||c.objet||'',num(nq(l.qte)),l.unite||'',num(nb(l.pu)),num(nb((+l.qte||0)*(+l.pu||0)))])).concat([[{t:'Total HT',span:4,bold:true,align:'right'},{t:eur(cmdTotal(c)),bold:true,align:'right'}]]),w,{head:true,size:9.5});
  D.para('TVA en sus, au taux en vigueur.',{size:8,color:'#5b566b'});if(c.notes){D.y+=6;D.para(c.notes,{size:9.5});}
  D.y+=10;D.need(56);const yb=D.y;const T=[`N° ${c.num} à rappeler sur le bon de livraison et sur la facture.`,fac?'Facture à envoyer à : '+fac.split('\n').join(', '):''].filter(Boolean);D.roundRect(D.M,yb,W,16+13*T.length,8,{fill:'#fdf3e7',stroke:'#f0c998',w:.8});D.y=yb+7;T.forEach((t,i)=>D.para(t,{x:D.M+12,w:W-24,size:9.6,bold:!i,lh:13}));D.y=yb+16+13*T.length+14;
  const v=c.val||{};D.need(30);D.para('Commandé par '+(c.by||'')+(v.ok&&!v.auto&&v.par&&v.par!==c.by?', validé par '+v.par+' le '+dFR(v.le):'')+'.',{size:9.5});
  return {blob:D.blob(),nom:nomFichier(c)};}
function telecharger(blob,nom){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);}

/* ══════════ MAIL ══════════ */
export function bdcMail(c,ctx){const s=siteNom(c.site,ctx);const me=ctx.me||{};const adr=bdcAdresse(c,ctx);
  const sujet='Bon de commande '+c.num+(s?' · '+s:'')+(c.refFournisseur?' · votre devis '+c.refFournisseur:'');
  const texte=['Bonjour'+(c.contact?' '+c.contact:'')+',','',
    'Vous trouverez ci-joint notre bon de commande n° '+c.num+(c.refFournisseur?', correspondant à votre devis « '+c.refFournisseur+' »':'')+'.','',
    (c.objet?c.objet+' : ':'Montant : ')+eur(cmdTotal(c))+' HT.',
    c.livraison||adr?'Livraison'+(c.livraison?' le '+dFR(c.livraison):'')+(adr?' : '+adr:'')+'.':'',
    'Merci de rappeler le n° '+c.num+' sur le bon de livraison et sur la facture.','','Cordialement,',ctx.name||(A.userName?A.userName():''),[ctx.posteLab&&me.poste?ctx.posteLab(me.poste):'',(ent().name||'')].filter(Boolean).join(' · '),me.tel||''].filter((l,i,T)=>l!==''||T[i-1]!=='').join('\n').replace(/\n+$/,'');
  return {a:c.mail||'',sujet,texte};}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/(.{76})/g,'$1\r\n');};
const u8=s=>new TextEncoder().encode(s);const enTete=s=>'=?UTF-8?B?'+b64(u8(s)).replace(/\r\n/g,'')+'?=';
/** brouillon .eml (Outlook classique : s'ouvre prêt à partir, PDF joint) — tout en base64 : aucun accent dans le fichier */
export async function bdcEml(m,pdf){const lim='----trace-'+Date.now().toString(36);const bytes=new Uint8Array(await pdf.blob.arrayBuffer());
  return new Blob([['X-Unsent: 1','To: '+m.a,'Subject: '+enTete(m.sujet),'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+lim+'"','','--'+lim,'Content-Type: text/plain; charset="utf-8"','Content-Transfer-Encoding: base64','',b64(u8(m.texte.replace(/\n/g,'\r\n'))),'--'+lim,'Content-Type: application/pdf; name="'+pdf.nom+'"','Content-Transfer-Encoding: base64','Content-Disposition: attachment; filename="'+pdf.nom+'"','',b64(bytes),'--'+lim+'--',''].join('\r\n')],{type:'message/rfc822'});}
async function mailModal(c,ctx){const pdf=await bdcPdf(c,ctx);let m=bdcMail(c,ctx);const file=(()=>{try{return new File([pdf.blob],pdf.nom,{type:'application/pdf'});}catch(e){return null;}})();const share=!!(tel()&&file&&navigator.canShare&&navigator.canShare({files:[file]}));
  A.openModal(`<div class="bdc-mail"><h3 style="margin-top:0">✉ Envoyer ${esc(c.num)}</h3>
    ${legalDe()?'':`<div class="warnbox" style="margin:0 0 8px">Les mentions légales de l'entreprise ne sont pas encore remplies : elles sont obligatoires sur un bon de commande. ${ctx.me&&ctx.me.admin?'<button class="btn sm" id="bm-legal">Les remplir</button>':'Demande à l\'administrateur (Équipe → Administration → Entreprise).'}</div>`}
    <label class="f" for="bm-a">À</label><input class="f" id="bm-a" type="email" value="${esc(m.a)}" placeholder="mail du fournisseur">
    <label class="f" for="bm-s">Objet</label><input class="f" id="bm-s" value="${esc(m.sujet)}">
    <label class="f" for="bm-t">Message</label><textarea class="f" id="bm-t" style="min-height:210px">${esc(m.texte)}</textarea>
    <div class="bdc-pj">📎 ${esc(pdf.nom)}</div>
    <div class="actions" style="margin-top:8px">${share?'<button class="btn primary block" id="bm-share">✉ Envoyer, PDF joint</button>':`<button class="btn primary block" id="bm-to">✉ Ouvrir le mail <small>le PDF se télécharge, glisse-le dedans</small></button><button class="btn block" id="bm-eml">Outlook classique <small>mail prêt, PDF déjà joint</small></button>`}
      <div id="bm-ok" hidden><div class="okbox" style="margin:6px 0">Le mail est parti ?</div><button class="btn primary block" id="bm-oui">✓ Oui, marquer « envoyé »</button></div><button class="btn block" data-close>Fermer</button></div></div>`);
  const g=id=>document.getElementById(id);const lu=()=>{m={a:String((g('bm-a')||{}).value||'').trim(),sujet:String((g('bm-s')||{}).value||''),texte:String((g('bm-t')||{}).value||'')};if(m.a&&m.a!==c.mail)bcSet(c.id,{mail:m.a});return m;};
  const parti=()=>{const o=g('bm-ok');if(!o)return;if(['envoyee','partielle','recue','facturee'].includes(c.etat))return;o.hidden=false;try{o.scrollIntoView({block:'nearest'});}catch(e){}};
  if(g('bm-legal'))g('bm-legal').onclick=()=>legalModal(ctx,()=>mailModal(bcGet(c.id),ctx));
  if(g('bm-share'))g('bm-share').onclick=async()=>{const x=lu();try{if(x.a&&navigator.clipboard)await navigator.clipboard.writeText(x.a).then(()=>say('Adresse copiée : colle-la dans « À »')).catch(()=>{});await navigator.share({files:[file],title:x.sujet,text:x.texte});parti();}catch(e){if(!e||e.name!=='AbortError')say('Partage impossible : télécharge le PDF');}};
  if(g('bm-to'))g('bm-to').onclick=()=>{const x=lu();telecharger(pdf.blob,pdf.nom);const h='mailto:'+encodeURIComponent(x.a).replace(/%40/g,'@')+'?subject='+encodeURIComponent(x.sujet)+'&body='+encodeURIComponent(x.texte.replace(/\n/g,'\r\n'));window.__bdcMailto=h;setTimeout(()=>{const a=document.createElement('a');a.href=h;document.body.appendChild(a);a.click();a.remove();},350);parti();};
  if(g('bm-eml'))g('bm-eml').onclick=async()=>{const x=lu();telecharger(await bdcEml(x,pdf),pdf.nom.replace(/\.pdf$/,'.eml'));say('Ouvre le fichier téléchargé : le mail est prêt dans Outlook');parti();};
  if(g('bm-oui'))g('bm-oui').onclick=()=>{envoye(c.id,ctx,lu().a);A.closeModal();if(ctx.render)ctx.render();};}
function envoye(id,ctx,mail){const c=bcGet(id);if(!c)return;bcSet(id,{etat:'envoyee',envoyeLe:new Date().toISOString(),envoyePar:A.userName?A.userName():'',envoyeA:mail||null});say('Bon '+c.num+' envoyé : il compte au débours du chantier');}

/* ══════════ RÉGLAGES : plafonds, mentions ══════════ */
const PLAF_POSTES=['chef','referent_magasin','conducteur','resp_exploitation','resp_secteur','resp_operations','dir_technique','dir_adjointe','gerant'];
export function plafondsModal(ctx){if(!ctx.me||!ctx.me.admin){say('Réglage réservé à l\'administrateur');return;}const P=bdcPlafonds();const I=bdcPlafInfo();const lab=k=>ctx.posteLab?ctx.posteLab(k):k;const autres=Object.keys(P).filter(k=>!PLAF_POSTES.includes(k));
  A.openModal(`<div class="bdc-plm"><h3 style="margin-top:0">⚙ Plafonds des bons de commande</h3><div class="eq-s" style="margin-bottom:8px">Montant HT qu'une personne peut commander seule, selon son poste. Au-dessus, le bon part chez son N+1, puis son N+2, jusqu'à quelqu'un dont le plafond suffit. Case vide = sans limite. Un administrateur de l'appli n'a pas de limite.</div>
    <div class="bdc-pll">${PLAF_POSTES.concat(autres).map(k=>`<label><span>${esc(lab(k))}</span><span class="bdc-pli"><input class="f" data-plaf="${esc(k)}" inputmode="decimal" value="${P[k]==null||P[k]===''?'':esc(String(P[k]))}" placeholder="sans limite"> €</span></label>`).join('')}</div>
    <div class="hint" style="margin-top:6px">${I&&I.at?'Dernier réglage le '+dFR(I.at)+(I.par?' par '+esc(I.par):'')+'. ':''}Les N+1 et N+2 se règlent dans Équipe → Administration → Organisation.</div>
    <div class="actions" style="margin-top:10px"><button class="btn primary block" id="pl-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div></div>`);
  const ok=document.getElementById('pl-ok');if(ok)ok.onclick=async()=>{const p={};let ko='';document.querySelectorAll('[data-plaf]').forEach(i=>{const t=String(i.value||'').trim();if(!t){p[i.dataset.plaf]=null;return;}const m=parseEur(t);if(!(m>=0)){ko=i.dataset.plaf;return;}p[i.dataset.plaf]=m;});if(ko){say('Montant illisible : '+lab(ko));return;}ok.disabled=true;const err=await bdcPlafSave(p,A.userName?A.userName():'');ok.disabled=false;if(err){say('Pas enregistré : '+err);return;}A.closeModal();say('✓ Plafonds enregistrés');if(ctx.render)ctx.render();};}
/** mentions légales et adresse de facturation, imprimées sur les bons (réglage partagé « entreprise ») */
export function legalModal(ctx,apres){if(!ctx.me||!ctx.me.admin){say('Réglage réservé à l\'administrateur');return;}
  A.openModal(`<h3 style="margin-top:0">🏢 Mentions de l'entreprise</h3><div class="eq-s" style="margin-bottom:8px">Imprimées en bas de chaque bon de commande. Obligatoires : nom et forme de la société, capital, siège, SIREN, RCS et ville du greffe. Utiles : téléphone, mail, n° de TVA.</div>
    <label class="f" for="lg-t">Mentions légales</label><textarea class="f" id="lg-t" style="min-height:110px" placeholder="Nom de la société, SARL au capital de … € | adresse du siège | SIRET … | RCS Ville … | TVA FR…">${esc(legalDe())}</textarea>
    <label class="f" for="lg-f" style="margin-top:6px">Où le fournisseur envoie sa facture</label><textarea class="f" id="lg-f" style="min-height:54px" placeholder="adresse ou mail de la compta">${esc(facturDe())}</textarea>
    <div class="actions" style="margin-top:10px"><button class="btn primary block" id="lg-ok">Enregistrer</button><button class="btn block" data-close>Annuler</button></div>`);
  const ok=document.getElementById('lg-ok');if(ok)ok.onclick=async()=>{if(!A.entSave){say('Indisponible');return;}const e=ent();ok.disabled=true;const r=await A.entSave({name:e.name||'',logo:e.logo||null,bdc:{legal:document.getElementById('lg-t').value,factur:document.getElementById('lg-f').value}});ok.disabled=false;if(r&&r.error){say('Refusé : '+r.error);return;}A.closeModal();say('✓ Mentions enregistrées'+(r&&r.where?' ('+r.where+')':''));if(apres)apres();else if(ctx.render)ctx.render();};}

/* ══════════ ACTIONS ══════════ */
/** renvoie vrai si l'action est à lui (commandes.js garde les notes de frais et la navigation) ; 'rendu' = redessiner */
export function bdcAct(k,arg,ctx){const c=CS.cur?bcGet(CS.cur):null;const now=()=>new Date().toISOString();const par=()=>A.userName?A.userName():'';
  switch(k){
    case 'new':{if(!ctx.canBdc){say('Pas de droit « Faire des bons de commande » (Accès par fonction)');return true;}const af=arg?(ctx.affaires||[]).find(x=>x.num===arg):null;CS.cur=bcNew({site:(af&&(af.sites||[])[0])||ctx.siteDefault||null,affaire:af?af.num:null,byId:ctx.me?ctx.me.id:null},ctx.me);CS.tab='cmdfiche';return 'rendu';}
    case 'back':{/* un brouillon où rien n'a été écrit ne reste pas dans la liste */if(c&&c.etat==='brouillon'&&!c.fournisseur&&!c.objet&&!cmdTotal(c)&&!c.notes&&!c.refFournisseur&&!c.mail)bcSet(c.id,{deleted:true,deletedAt:now(),vide:true});CS.cur=null;CS.tab='cmd';return 'rendu';}
    case 'valider1':{if(!c||!ctx.canBdc||!['brouillon','refusee'].includes(c.etat))return true;const M=bcManque(c);if(M.length){say('Il reste à remplir : '+M.join(', '));return true;}if(bdcBesoinVal(c,ctx.me)){say('Au-dessus de ton plafond : demande la validation');return true;}
      const num=bcNumLibre(c)?c.num:bcNumLibre(c,true);bcSet(c.id,{num,etat:'validee',val:{ok:true,auto:true,par:par(),parId:ctx.me?ctx.me.id:null,le:now(),montant:Math.round(cmdTotal(c)*100)/100}});say('Bon '+num+' validé : envoie-le');return 'haut';}
    case 'demander':{if(!c||!ctx.canBdc)return true;const M=bcManque(c);if(M.length){say('Il reste à remplir : '+M.join(', '));return true;}const q=bdcValideur(c,ctx);if(!q){say('Aucun valideur trouvé : règle les N+1 (Organisation) ou les plafonds');return true;}
      const num=bcNumLibre(c)?c.num:bcNumLibre(c,true);bcSet(c.id,{num,etat:'a_valider',val:{a:q.id,aNom:nomP(q,ctx),demandeLe:now(),demandePar:par(),montant:Math.round(cmdTotal(c)*100)/100,ok:false}});say('Demande envoyée à '+nomP(q,ctx));return 'haut';}
    case 'valider':{if(!c||!bdcPeutValider(c,ctx.me,ctx)){say('Tu ne peux pas valider ce bon (plafond ou périmètre)');return true;}bcSet(c.id,{etat:'validee',val:Object.assign({},c.val||{},{ok:true,par:par(),parId:ctx.me?ctx.me.id:null,le:now(),montant:Math.round(cmdTotal(c)*100)/100,motif:null})});say('Bon '+c.num+' validé : '+(c.by||'son auteur')+' peut l\'envoyer');return 'haut';}
    case 'refuser':{if(!c||!bdcPeutValider(c,ctx.me,ctx))return true;const m=prompt('Pourquoi tu refuses ce bon ? (la personne le verra)','');if(m===null)return true;bcSet(c.id,{etat:'refusee',val:Object.assign({},c.val||{},{ok:false,par:par(),parId:ctx.me?ctx.me.id:null,le:now(),motif:String(m).trim()||'sans motif'})});say('Bon '+c.num+' refusé');return 'haut';}
    case 'reprendre':{if(!c||!ctx.canBdc)return true;if(['envoyee','partielle','recue','facturee'].includes(c.etat))return true;bcSet(c.id,{etat:'brouillon',val:null});return 'haut';}
    case 'envoyer':{if(!c||!(ctx.canBdc||ctx.canEdit))return true;if(c.etat!=='validee'){say('Valide d\'abord le bon');return true;}envoye(c.id,ctx,null);return 'haut';}
    case 'recu':{if(!c||!ctx.canEdit)return true;bcSet(c.id,{etat:'recue',recuLe:now(),recuPar:par()});return 'haut';}
    case 'pdf':{if(c)bdcPdf(c,ctx).then(p=>{telecharger(p.blob,p.nom);say('PDF téléchargé : '+p.nom);}).catch(e=>{console.warn(e);say('PDF impossible : '+(e&&e.message||e));});return true;}
    case 'mail':{if(c)mailModal(c,ctx).catch(e=>{console.warn(e);say('Mail impossible : '+(e&&e.message||e));});return true;}
    case 'del':{if(!ctx.canEdit||!c)return true;if(!confirm('Supprimer le bon '+c.num+' ?'))return true;bcSet(c.id,{deleted:true,deletedAt:now()});CS.cur=null;CS.tab='cmd';return 'rendu';}
    case 'detail':{if(!c||!ctx.canEdit)return true;const L=c.lignes||[];bcSet(c.id,arg==='1'?{detail:true,lignes:L.length?L.map(l=>Object.assign({},l,{designation:l.designation||c.objet||''})):[{designation:c.objet||'',qte:1,unite:'u',pu:''}]}:{detail:null,lignes:[{designation:c.objet||'',qte:1,unite:'ens.',pu:Math.round(cmdTotal(c)*100)/100||''}]});return 'rendu';}
    case 'ladd':{if(!ctx.canEdit||!c)return true;bcSet(c.id,{detail:true,lignes:(c.lignes||[]).concat([{designation:'',qte:1,unite:'u',pu:''}])});return 'rendu';}
    case 'lrm':{if(!ctx.canEdit||!c)return true;bcSet(c.id,{lignes:(c.lignes||[]).filter((l,i)=>i!==+arg)});return 'rendu';}
    case 'plafonds':plafondsModal(ctx);return true;
    case 'legal':legalModal(ctx);return true;
  }
  return false;}
/** saisie d'un champ de la fiche : enregistrée tout de suite */
export function bdcInput(el,ctx){const d=el.dataset;const c=CS.cur?bcGet(CS.cur):null;if(!c)return false;const re=()=>{if(ctx.render)ctx.render();};
  if(d.cmdmt!==undefined){const t=String(el.value||'').trim();const m=t?parseEur(t):0;if(t&&!(m>=0)){say('Montant illisible : écris par exemple 1 250,50');el.classList.add('bdc-err');return true;}bcSet(c.id,{lignes:[{designation:c.objet||'',qte:1,unite:'ens.',pu:t?m:''}]});re();return true;}
  if(d.cmdf){let v=el.value===''?null:(d.cmdf==='duree'?+el.value:String(el.value).trim());const patch={[d.cmdf]:v};
    if(d.cmdf==='etat'&&['envoyee','partielle','recue','facturee'].includes(el.value)&&['brouillon','a_valider','refusee'].includes(c.etat)){say('L\'envoi passe par « Valider » puis « Envoyer » (plafond, validation)');re();return true;}
    if(d.cmdf==='site'){const hors=el.value==='__hors';patch.site=hors?null:v;patch.horsCh=hors?true:null;patch.secteur=hors&&ctx.me&&ctx.secteurDe?ctx.secteurDe(ctx.me)||null:null;const L=patch.site?affairesDuSite(patch.site,ctx.affaires||[]):[];patch.affaire=L.length===1?L[0].num:(L.some(a=>a.num===c.affaire)?c.affaire:null);}
    if(d.cmdf==='objet'&&simple(c)&&(c.lignes||[]).length)patch.lignes=[Object.assign({},c.lignes[0],{designation:v||''})];
    if(d.cmdf==='mail'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))say('Ce mail a l\'air incomplet');
    if(d.cmdf==='fournisseur'&&v&&(!c.mail||!c.contact)){const p=cmdAll().find(x=>x.id!==c.id&&(x.mail||x.contact)&&String(x.fournisseur||'').trim().toLowerCase()===v.toLowerCase());if(p){if(!c.mail&&p.mail)patch.mail=p.mail;if(!c.contact&&p.contact)patch.contact=p.contact;}} /* même fournisseur que la dernière fois : son contact */
    const x=Object.assign({},c,patch);if(['debut','duree','dureeU'].includes(d.cmdf)&&x.debut&&+x.duree>0)patch.fin=bdcFinDe(x.debut,x.duree,x.dureeU||'j');else if(d.cmdf==='fin'&&x.debut&&x.fin){const n=bdcJours(x.debut,x.fin);if(n>0){patch.duree=n;patch.dureeU='j';}}
    bcSet(c.id,patch);re();return true;}
  if(d.cmdl){const [i,k]=d.cmdl.split('|');const L=(c.lignes||[]).map((l,j)=>j===+i?Object.assign({},l,{[k]:k==='qte'||k==='pu'?(el.value===''?'':+el.value):el.value}):l);bcSet(c.id,{lignes:L});re();return true;}
  return false;}
/** tâches de l'auteur d'un bon : validé par un autre (à envoyer), refusé (à corriger) */
export function bdcPourMoi(me){if(!me)return [];return cmdAll().filter(c=>c.byId===me.id&&((c.etat==='validee'&&c.val&&!c.val.auto)||c.etat==='refusee'));}
export const bdcTest={pdf:bdcPdf,mail:bdcMail,eml:bdcEml,etape:etapeDe};
/* ══════════ STYLE ══════════ */
export function bdcCss(){if(typeof document==='undefined'||document.getElementById('css-bdc-2312'))return;const s=document.createElement('style');s.id='css-bdc-2312';s.textContent=`
.bdc{max-width:920px}.bdc-new{width:100%;min-height:52px;font-size:16px;margin:2px 0 8px}
.bdc-plaf{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13.5px;margin:0 0 8px}.bdc-q{width:100%;min-height:44px;margin:0 0 8px}
.bdc-sec{margin:12px 0 0}.bdc-sec>h3,.bdc-sec>summary{text-transform:none;letter-spacing:0;color:var(--ink);font-size:15px;margin:0 0 6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bdc-sec>summary{min-height:44px;cursor:pointer}.bdc-sec .hint{font-weight:400;margin:0;text-transform:none;letter-spacing:0}.bdc details>summary{list-style:none}.bdc details>summary::-webkit-details-marker{display:none}.bdc details>summary::before{content:'▸';color:var(--ink2);font-size:14px;display:inline-block;transition:transform .15s}.bdc details[open]>summary::before{transform:rotate(90deg)}
.bdc-row{display:block;width:100%;text-align:left;background:var(--surface,#fff);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 0 6px;font:inherit;color:inherit;cursor:pointer}.bdc-row:hover{border-color:#b9b1d3}
.bdc-r1{display:flex;justify-content:space-between;gap:10px;font-size:15px}.bdc-m{white-space:nowrap}.bdc-r2{display:block;font-size:13px;color:var(--ink2);margin:2px 0 4px;overflow-wrap:anywhere}.bdc-r3{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-size:12px;color:var(--ink2)}.bdc-ko{color:#9b2c22}
.bdc-t1{display:flex;justify-content:space-between;gap:12px;align-items:flex-end}.bdc-t2{text-align:right;line-height:1.1}.bdc-t2 b{font-size:21px;white-space:nowrap}.bdc-t2 small{color:var(--ink2);margin-left:4px}
.bdc-pas{display:flex;gap:6px;margin:10px 0 8px;flex-wrap:wrap}.bdc-pas span{flex:1 1 80px;display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;color:var(--ink2);border-top:3px solid var(--line);padding:7px 0 0}.bdc-pas i{font-style:normal;display:inline-grid;place-items:center;width:23px;height:23px;border-radius:50%;background:#eceaf3;font-size:12px;flex:none}
.bdc-pas .cur{color:var(--ink);border-color:#2b1b5a}.bdc-pas .cur i{background:#2b1b5a;color:#fff}.bdc-pas .fait{color:#1f6b3a;border-color:#2e9d57}.bdc-pas .fait i{background:#2e9d57;color:#fff}.bdc-pas .ko{color:#9b2c22;border-color:#e5a79c}
.bdc-sv{font-size:12.5px;color:var(--ink2)}
.bdc-act{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.bdc-act .bdc-dit{flex:1 1 100%;font-size:14.5px;margin:0;color:var(--ink)}.bdc-act .btn{min-height:48px;flex:1 1 190px}.bdc-act .btn.primary{flex-grow:2}
.bdc-bas{position:sticky;bottom:0;z-index:3;box-shadow:0 -6px 18px rgba(30,20,60,.08)}
.bdc-form fieldset{border:0;border-top:1px solid var(--line);margin:12px 0 0;padding:10px 0 0;min-width:0}.bdc-form fieldset:first-child{border-top:0;margin-top:0;padding-top:0}.bdc-form legend{float:left;width:100%;font-weight:800;font-size:15px;padding:0;margin:0 0 4px}.bdc-form legend+*{clear:both}
.bdc-form .f{min-height:44px}.bdc-form label.f{min-height:0}.bdc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 10px;clear:both}.bdc-auto{font-size:13px;color:var(--ink2);margin:4px 0 0;min-height:18px}
.bdc-mt{font-size:19px;font-weight:700}.bdc-err{border-color:#d03b3b!important}.bdc-tabw{overflow:auto}.bdc-tab .f{min-height:40px}.bdc-plus{border-top:1px solid var(--line);margin-top:12px;padding-top:4px}.bdc-plus>summary,.bdc-vu>summary,.bdc-fac>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.bdc-pied{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 24px;align-items:center}.bdc-pied .btn{min-height:44px}.bdc-etat{font-size:13px}.bdc-pj{font-size:13px;margin:8px 0 0;padding:8px 10px;border-radius:10px;background:#f3f1f8}.bdc-mail .btn small{display:block;font-weight:400;opacity:.85;font-size:12px}
.bdc-pll label{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid var(--line);font-size:14px}.bdc-pli{display:flex;align-items:center;gap:6px;white-space:nowrap}.bdc-pli .f{width:120px;text-align:right;min-height:42px}
@media(max-width:560px){.bdc-bas{margin-left:-2px;margin-right:-2px}.bdc-t2 b{font-size:18px}.bdc-pas span{font-size:12.5px;gap:5px}}`;document.head.appendChild(s);}
