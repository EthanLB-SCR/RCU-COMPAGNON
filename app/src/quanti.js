// quanti.js — 07/12/2026 (Ethan, Word du 04/12 soir, « Autres retours » : « le commerce commence à utiliser Tracé ; ils dessinent et veulent le nombre de soudures, de
// pièces… le quantitatif ; il faut un espace, une fois le dessin fait, avec toutes les infos propres : linéaire par DN, pièces, soudures, SST, pénétrations, vannes, purges…
// à la fois dans Commerce et dans Tracé Chantier »).
// LE QUANTITATIF D'UN TRACÉ, présenté proprement : par DN (linéaire de tranchée, tube, barres, soudures, coudes, tés, piquages, réductions, vannes, purges, vidanges, kits),
// les extrémités (sous-stations, raccordements, fins de ligne, by-pass, chaufferie), les pièces variante par variante (angle des coudes, DN des branches…), les pénétrations
// de bâtiment (pas dessinées : ESTIMÉES à une par sous-station / chaufferie, dit comme tel) ; export Excel.
// Le calcul reste celui de qtrace.js (traceQtyOf, inchangé, le même que l'onglet Quantités du commerce) : ici, seulement la présentation. Fonctions pures + HTML.
import {endLabel,END_TYPES,END_GROUPS} from './qtrace.js';
import {makeXlsx} from './xlsx.js';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v===null||v===undefined||v===''?0:(isFinite(+v)?+v:0);
const nb=(v,d)=>num(v).toLocaleString('fr-FR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
/* les colonnes « par DN » : clé, titre court, titre long, décimales */
export const QCOL=[['mlTr','Linéaire','ml de tranchée',1],['mlTube','Tube','ml de tube (aller + retour)',1],['barres','Barres','barres de tube entamées',0],['soud','Soudures','soudures à faire (hors points de bout de ligne)',0],
  ['coudes','Coudes','coudes',0],['tes','Tés','tés',0],['piq','Piquages','piquages (départs d\'antenne)',0],['red','Réductions','réductions',0],['vannes','Vannes','vannes',0],['purges','Purges','purges (paires)',0],['vidanges','Vidanges','vidanges (paires)',0],['kits','Kits fin de ligne','kits fin de ligne',0]];
const PC_LAB={bend:'Coude',steelbend:'Courbe acier',tee:'Té',reducer:'Réduction',valve:'Vanne',kit:'Kit fin de ligne',bypass:'By-pass'};
const GRP_ORD=['sst','chauff','racc','fin'];
/** le modèle du quantitatif : {vide, dns:[…], tot, ext:[{g, lab, n, items:[{t, lab, n, byDn}]}], nSst, nChauff, nRacc, nFin, pen:{n, note}, pcs:[{lab, dn, det, n}]} */
export function quantiModel(q){if(!q||!Array.isArray(q.rows)||!q.rows.length)return {vide:true};
  const dns=q.rows.slice().sort((a,b)=>num(b.dn)-num(a.dn)).map(r=>Object.assign({},r));const tot={};QCOL.forEach(([k])=>{tot[k]=dns.reduce((s,r)=>s+num(r[k]),0);});tot.mlTr=Math.round(tot.mlTr*10)/10;tot.mlTube=Math.round(tot.mlTube*10)/10;
  const grp=t=>(END_TYPES.find(x=>x[0]===t)||[t,t,'fin'])[2];const E=q.ext||{};const G={};
  Object.keys(E).forEach(t=>{const by=E[t]||{};const n=Object.values(by).reduce((s,x)=>s+num(x),0);if(!n)return;const g=grp(t);(G[g]=G[g]||{g,lab:END_GROUPS[g]||g,n:0,items:[]}).n+=n;G[g].items.push({t,lab:endLabel(t),n,byDn:by});});
  const ext=GRP_ORD.filter(g=>G[g]).map(g=>G[g]).concat(Object.keys(G).filter(g=>!GRP_ORD.includes(g)).map(g=>G[g]));
  const cnt=g=>(G[g]&&G[g].n)||0;const nSst=cnt('sst'),nChauff=cnt('chauff');
  const pcs=(q.pcs||[]).map(p=>({lab:(PC_LAB[p.kind]||p.kind)+(p.kind==='tee'&&p.pv?' ('+(p.pv==='vidange'?'vidange':'purge')+')':'')+(p.kind==='kit'&&p.sub==='provisoire'?' (provisoire)':''),dn:num(p.dn),det:p.kind==='bend'||p.kind==='steelbend'?(p.angle?p.angle+'°':''):p.kind==='tee'?(p.dn2?'branche DN '+p.dn2:''):p.kind==='reducer'?(p.dn2?'→ DN '+p.dn2:''):'',n:num(p.n)}));
  return {vide:false,dns,tot,ext,nSst,nChauff,nRacc:cnt('racc'),nFin:cnt('fin'),pen:num(q.pen)>0?{n:num(q.pen),dessin:true,note:'dessinées dans le tracé (traversée de mur : la paire aller + retour)'}:{n:nSst+nChauff,note:'pas dessinées dans le tracé : estimées à une par sous-station / chaufferie (la paire aller + retour), à ajuster — ou dessine-les : traceur → la ligne → ＋ Ajouter → 🧱 Pénétration'},pcs};} /* 08/12 (lot C, Ethan L20) : dessinées = compte exact */
/** le quantitatif en HTML (Tracé Chantier → Récap ; Commerce → affaire → Quantités) ; opt = {titre, sous, btn (HTML des boutons), id} */
export function quantiHTML(q,opt){opt=opt||{};const M=quantiModel(q);
  const head=`<div class="qt-h"><div><b>📋 ${esc(opt.titre||'Quantitatif du tracé')}</b>${opt.sous?`<span class="hint"> · ${esc(opt.sous)}</span>`:''}</div>${opt.btn||''}</div>`;
  if(M.vide)return `<div class="card qt" data-quanti="vide">${head}<div class="eq-s">${q&&q.loading?'⏳ Le tracé arrive…':'Rien de tracé pour l\'instant : dessine dans le traceur, le quantitatif se remplit tout seul.'}</div></div>`;
  const T=M.tot;const kpi=(v,l)=>`<div class="qt-k"><b>${v}</b><span>${l}</span></div>`;
  const kpis=`<div class="qt-ks">${kpi(nb(T.mlTr,1)+' m','de tranchée')}${kpi(nb(T.soud),'soudures')}${kpi(nb(M.nSst),'sous-station'+(M.nSst>1?'s':''))}${kpi(nb(T.vannes),'vannes')}${kpi(nb(T.purges+T.vidanges),'purges / vidanges')}${kpi(nb(T.coudes+T.tes+T.red),'coudes, tés, réductions')}</div>`;
  const cols=QCOL.filter(([k])=>k==='mlTr'||k==='soud'||num(T[k])); /* colonnes vides cachées (sauf linéaire et soudures) */
  const tab=`<div class="qt-tw"><table class="rc qt-t" data-qt="dn"><tr><th>DN</th>${cols.map(([,t,l])=>`<th title="${esc(l)}">${esc(t)}</th>`).join('')}</tr>${M.dns.map(r=>`<tr><td><b>DN ${esc(r.dn)}</b></td>${cols.map(([k,,,d])=>`<td class="num">${num(r[k])?nb(r[k],d):'<span class="dim">—</span>'}</td>`).join('')}</tr>`).join('')}<tr class="tot"><td>Total</td>${cols.map(([k,,,d])=>`<td class="num">${nb(T[k],d)}</td>`).join('')}</tr></table></div>`;
  const ext=M.ext.length?`<div class="qt-g" data-qt="ext">${M.ext.map(g=>`<div class="qt-gc"><b>${esc(g.lab)} · ${nb(g.n)}</b>${g.items.map(i=>`<div class="eq-s">${esc(i.lab)} : <b>${nb(i.n)}</b> <span class="dim">(${Object.keys(i.byDn).sort((a,b)=>num(b)-num(a)).map(dn=>'DN '+dn+(num(i.byDn[dn])>1?' × '+nb(i.byDn[dn]):'')).join(', ')})</span></div>`).join('')}</div>`).join('')}<div class="qt-gc" data-qt="pen"><b>Pénétrations de bâtiment · ${M.pen.dessin?'':'≈ '}${nb(M.pen.n)}</b><div class="eq-s">${esc(M.pen.note)}</div></div></div>`:'<div class="eq-s" data-qt="ext">Aucune extrémité réglée (sous-station, raccordement, fin de ligne) : à régler dans le traceur (fiche de la ligne → Extrémités).</div>';
  const pcs=M.pcs.length?`<details class="qt-d"><summary>Pièces variante par variante <span class="hint">· ${nb(M.pcs.reduce((s,p)=>s+p.n,0))} pièces, comptées aller + retour</span></summary><div class="qt-tw"><table class="rc qt-t" data-qt="pcs"><tr><th>Pièce</th><th>DN</th><th>Détail</th><th>Qté</th></tr>${M.pcs.map(p=>`<tr><td>${esc(p.lab)}</td><td>DN ${esc(p.dn)}</td><td>${esc(p.det)}</td><td class="num"><b>${nb(p.n)}</b></td></tr>`).join('')}</table></div></details>`:'';
  return `<div class="card qt" data-quanti="${esc(opt.id||'')}">${head}${kpis}${tab}${ext}${pcs}<div class="hint" style="margin-top:6px">Compté sur le tracé dessiné (le même calcul que Commerce → Quantités) : soudures hors points de bout de ligne ; tubes et pièces aller + retour ; purges et vidanges par paire. Un changement du tracé se retrouve ici tout de suite.</div></div>`;}
/** le classeur Excel du quantitatif : « Par DN », « Extrémités », « Pièces » */
export async function quantiXlsx(q,nom){const M=quantiModel(q);if(M.vide)throw new Error('rien de tracé');const T=M.tot;
  const r1=[[nom?'Quantitatif — '+nom:'Quantitatif du tracé'],['Compté sur le tracé dessiné · '+new Date().toLocaleDateString('fr-FR')],[],['DN'].concat(QCOL.map(([,,l])=>l.charAt(0).toUpperCase()+l.slice(1)))]
    .concat(M.dns.map(r=>['DN '+r.dn].concat(QCOL.map(([k,,,d])=>d?Math.round(num(r[k])*10)/10:num(r[k])))),[['Total'].concat(QCOL.map(([k,,,d])=>d?Math.round(num(T[k])*10)/10:num(T[k])))]);
  const r2=[['Extrémité','Type','DN','Quantité']];M.ext.forEach(g=>g.items.forEach(i=>Object.keys(i.byDn).sort((a,b)=>num(b)-num(a)).forEach(dn=>r2.push([g.lab,i.lab,'DN '+dn,num(i.byDn[dn])]))));r2.push([],[M.pen.dessin?'Pénétrations de bâtiment (dessinées)':'Pénétrations de bâtiment (estimées)',M.pen.dessin?'traversées de mur dessinées dans le tracé':'une par sous-station / chaufferie','',M.pen.n],['','à ajuster : pas dessinées dans le tracé']);
  const r3=[['Pièce','DN','Détail','Quantité (aller + retour)']].concat(M.pcs.map(p=>[p.lab,'DN '+p.dn,p.det,p.n]));
  return makeXlsx([{name:'Par DN',rows:r1,head:4,widths:[10,16,16,14,12,10,10,12,12,10,12,12,16]},{name:'Extrémités',rows:r2,head:1,widths:[30,34,10,12]},{name:'Pièces',rows:r3,head:1,widths:[26,10,18,22]}]);}
/* téléchargement du classeur (navigateur) */
export async function quantiDownload(q,nom){const bytes=await quantiXlsx(q,nom);const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const fn='Quantitatif_'+String(nom||'trace').replace(/[^\w.-]+/g,'_').slice(0,60)+'.xlsx';const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);return fn;}
export function quantiCss(){if(typeof document==='undefined'||document.getElementById('css-quanti-0712'))return;const st=document.createElement('style');st.id='css-quanti-0712';st.textContent=QUANTI_CSS;document.head.appendChild(st);}
export const QUANTI_CSS=`.qt-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}.qt-h b{font-size:15px}
.qt-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px;margin:0 0 8px}.qt-k{border:1px solid var(--line,#e5e2da);border-radius:10px;padding:6px 8px;background:var(--surface,#fff)}.qt-k b{display:block;font-size:16px;font-variant-numeric:tabular-nums}.qt-k span{font-size:11.5px;color:var(--muted,#6b6880)}
.qt-tw{overflow:auto;margin:0 0 8px}.qt-t td.num{text-align:right;font-variant-numeric:tabular-nums}.qt-t th{white-space:nowrap}
.qt-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;margin:0 0 8px}.qt-gc{border:1px solid var(--line,#e5e2da);border-left:4px solid #6b4bd6;border-radius:10px;padding:6px 8px}.qt-gc[data-qt=pen]{border-left-color:#b8560f}
.qt-d>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px}
.recapSeg{display:flex;gap:3px;padding:3px;background:#F1EFF8;border-radius:12px}.recapSeg button{flex:1;min-height:44px;border:0;border-radius:10px;background:none;font:inherit;font-size:14px;font-weight:700;color:var(--nuit,#2b1e5a);cursor:pointer}.recapSeg button.on{background:var(--nuit,#2b1e5a);color:#fff;box-shadow:0 2px 6px rgba(43,30,90,.25)}`;
