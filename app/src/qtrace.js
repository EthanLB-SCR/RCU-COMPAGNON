// qtrace.js — QUANTITÉS D'UN TRACÉ (14/10/2026 soir, lot Q). Le calcul de traceQty (app.js) sorti en fonction PURE (testée dans Node), composée pour le total,
// les tranches (ferme / option n) et les zones dessinées dans le traceur. Ethan (14/10 soir) : « comme ça ça compte aussi le nombre de sst, de raccordements etc.
// pour le tableau de chiffrage » ; « tu sélectionnes une ou plusieurs lignes et tu peux créer les zones du chiffrage… ça remplit les bonnes quantités dans chaque
// zone : purges, vidanges, sst, soudures… ».
// Entrée : {lines, sess, meta, zones}
//   · lines : lignes de SESSION (chantier ouvert : els d'une conduite, cond.A / cond.R.joints) ou lignes BRUTES du chantier (sites, remise du traceur : els + joints,
//     ou — tracé jamais ouvert sur l'appareil — cond.A / cond.R.els + welds, lus ici comme le fait l'ouverture du chantier) ;
//   · meta : lignes brutes du chantier (extrémités C1 : ends, sinon startType / endType ; tranche C2 : tranche / option) — une ligne de session ne les porte pas ;
//   · zones : site.traceur.zones (C4) = [{id, nom, lines:[ids]}].
// Sortie (inchangée pour les champs d'avant) : {rows:[{dn, barres, mlTube, mlTr, soud, coudes, tes, piq, red, vannes, kits, purges, vidanges, src}], tot, ext,
//   byTranche?, byZone?, pcs (27/10 soir : les pièces variante par variante [{kind, dn, dn2?, angle?, pv?, sub?, n}] pour le comparatif fournisseur — qcompare.js)} — purges / vidanges : 1 par té vertical (= une PAIRE aller + retour, l'unité des paniers PURGE / VIDANGE), au DN de la BRANCHE (dnb : le
//   DN du panier PURGE de la zone, z.purges = {dn, paires}) ; ext = extrémités {type:{dn:nombre}} au DN de la conduite à ce bout.
export const END_TYPES=[['pec','PEC (piquage en charge)','racc'],['insertion','Insertion de tés','racc'],['attente','Sur attente existante','racc'],
  ['kit','Kit fin de ligne','fin'],['bypass_extrusion','By-pass extrusion','fin'],['bypass_regard','By-pass nu en regard','fin'],['fondbombe_regard','Fond bombé nu en regard','fin'],['purge_dep','Purge déportée','fin'],['vidange_dep','Vidange déportée','fin'],['provisoire','Fin provisoire à reprendre','fin'],
  ['chaufferie','Raccordement en chaufferie','chauff'],['attente_chaufferie','Attente en chaufferie','chauff'],['sousstation','Sous-station','sst']];
export const END_GROUPS={racc:'Raccordement sur existant',fin:'Fin de ligne',chauff:'Chaufferie',sst:'Sous-station'};
export const endLabel=t=>(END_TYPES.find(x=>x[0]===t)||[t,t])[1];
export const endType=t=>{t=String(t||'').trim();return t==='bypass'?'bypass_regard':t;}; /* C1 : l'ancienne valeur « bypass » = by-pass nu en regard */
const num=v=>v===null||v===undefined||v===''?0:(isFinite(+v)?+v:0);
/* 28/10 (Ethan : « pas de soudure ni de manchon sur les bouts de ligne ») : une soudure contre une pièce de bout (raccordement, kit / fond bombé / fin provisoire, by-pass) ou la soudure
   du by-pass = POINT DE BOUT DE LIGNE, hors comptage — reconnu au drapeau sst du traceur (28/10+) ou, pour une remise d'avant, à la pièce voisine. Même règle que l'ouverture du chantier (app.js). */
export const isEndEl=e=>!!e&&(e.kind==='endpoint'||e.kind==='endcap'||e.kind==='bypass'||e.kind==='bypassEnd');
export const isEndWeld=(w,els,idx)=>!!(w&&(w.sst||w.bypass))||isEndEl(els&&els[idx])||isEndEl(els&&els[idx+1]);
const r1=x=>Math.round(x*10)/10;
const BAR_NU=6; /* 10/12 (L22) : longueur des barres d'acier nu (rules.barreNu du traceur) */
/* clé de tranche d'une ligne (C2) : 'ferme' (défaut) | 'option n' */
export const trancheOf=m=>m&&m.tranche==='option'?'option '+Math.max(1,Math.round(num(m.option))||1):'ferme';
export const trancheLabel=k=>k==='ferme'?'Tranche ferme':String(k).replace(/^option (\d+)$/,'Option $1');
const trSort=(a,b)=>a==='ferme'?-1:b==='ferme'?1:(parseInt(String(a).replace(/\D/g,''))||0)-(parseInt(String(b).replace(/\D/g,''))||0);
/* une ligne remise à plat : éléments d'UNE conduite (els), soudures par conduite (jc) ou par joint × conduites, méta de la ligne brute */
function norm(l,sess,m){let els=Array.isArray(l.els)?l.els:[];let cond=null,jc=false;
  if(sess){if(l.cond){cond=l.cond;jc=true;}}
  else if(l.traceur&&l.cond&&typeof l.cond==='object'&&!els.length){ /* remise du traceur jamais ouverte sur l'appareil : comme setupTraceurLine (app.js) — conduite A (sinon R), soudures de chaque conduite */
    const c0=l.cond.A||l.cond.R;els=c0&&Array.isArray(c0.els)?c0.els:[];cond={};
    ['A','R'].forEach(c=>{const cd=l.cond[c];if(!cd)return;const E=Array.isArray(cd.els)?cd.els:[];cond[c]={els:E,joints:(cd.welds||[]).map((w,k)=>{const idx=w.idx!==undefined?w.idx:k;return {idx,dn:w.dn,sst:isEndWeld(w,E,idx)?true:undefined,nu:w.nu?true:undefined};}).filter(j=>j.idx>=0&&j.idx<E.length)};});jc=true;}
  const meta=m||l;return {id:l.id,l,els,cond,jc,nC:l.single?1:2,meta,tr:trancheOf(meta)};}
/* les quantités d'un ensemble de lignes (ids = toutes les lignes du chantier : un piquage compte si l'antenne part d'une ligne du chantier) */
function qtyLines(L,ids){let nPen=0;const by={};const g=dn=>by[dn]||(by[dn]={dn,soud:0,mlTr:0,mlTube:0,mlPipe:0,coudes:0,tes:0,piq:0,red:0,vannes:0,kits:0,purges:0,vidanges:0,purgesDep:0,vidangesDep:0,runs:[],mlNu:0,coudesNu:0,soudNu:0,pcNu:0,runsNu:[]});const ext={};
  /* 27/10 soir (lot 2710i, Ethan : « toutes les pièces en face d'un quantitatif fournisseur ») : LES PIÈCES variante par variante — coude / courbe acier (angle), té (DN de la branche,
     purge / vidange), réduction (DN 2), vanne, by-pass, kit fin de ligne (fin provisoire signalée) — × 2 conduites (1 si simple) ; coude nu / vanne nue d'une remontée SST : pas une pièce pré-isolée */
  const pc={};const addPc=(o,n)=>{const key=[o.kind,o.dn,o.dn2||'',o.angle||'',o.pv||'',o.sub||'',o.dep||''].join(':');(pc[key]=pc[key]||Object.assign({n:0},o)).n+=n;};
  const pcOf=(e,dn)=>{if(!e||e.nu)return null;const k=e.kind;if(k==='bend'||k==='steelbend')return {kind:k,dn,angle:Math.abs(+e.angle||90)};if(k==='tee')return {kind:'tee',dn,dn2:+e.dnb||undefined,pv:e.vert?(e.pvKind||(e.vert==='down'?'vidange':'purge')):undefined,dep:e.vert&&e.dep?1:undefined};
    if(k==='reducer')return {kind:'reducer',dn,dn2:+e.dn2||undefined};if(k==='valve')return {kind:'valve',dn};if(k==='bypass')return {kind:'bypass',dn};if(k==='endcap')return {kind:'kit',dn,sub:e.sub==='provisoire'?'provisoire':undefined};return null;};
  /* 14/10 (Ethan : « le nombre doit être environ le ml/12, des barres ENTAMÉES, sans rajouter de soudure : on ne prend pas 6 chutes de 2 m pour faire un tube ») :
     les barres se comptent par TRONÇON CONTINU de tube (une pièce — coude, té, vanne, réduction — ou un changement de DN coupe le tronçon) : barres pleines + UNE chute
     par tronçon ; les chutes resservent pour les petites longueurs du même DN (2 chutes tiennent dans une même barre SANS soudure en plus), jamais aboutées. */
  const addRun=(dn,len,bar,n)=>{if(!(len>0.01)||!dn)return;g(dn).runs.push({len,bar:+bar||12,n:n||1});};
  const barresOf=runs=>{const B={};runs.forEach(r=>{const b=B[r.bar]=B[r.bar]||{full:0,rems:[]};for(let c=0;c<r.n;c++){const f=Math.floor(r.len/r.bar+1e-9);b.full+=f;const rem=r.len-r.bar*f;if(rem>0.05)b.rems.push(rem);}});
    let tot=0;Object.keys(B).forEach(k=>{const b=B[k];b.rems.sort((x,y)=>y-x);const bins=[];b.rems.forEach(r=>{let i=-1;for(let j=0;j<bins.length;j++)if(bins[j]+r<=+k+1e-9){i=j;break;}if(i<0)bins.push(r);else bins[i]+=r;});tot+=b.full+bins.length;});return tot;};
  const addExt=(t,dn)=>{t=endType(t);if(!t||t==='libre'||!dn)return;const o=ext[t]||(ext[t]={});o[dn]=(o[dn]||0)+1;};
  L.forEach(x=>{const l=x.l;const els=x.els;const nC=x.nC;const dnOf=i=>{for(let k=0;k<els.length;k++){const a=els[i-k],b=els[i+k];if(a&&+a.dn)return +a.dn;if(b&&+b.dn)return +b.dn;}return +l.dn||0;};
    els.forEach((e,i)=>{if(!e)return;const dn=dnOf(i);if(!dn)return;const r=g(dn);const len=+e.len||0;
      /* 10/12 (Ethan, recette L22) : ACIER NU derrière une pénétration (dans le bâtiment) — ni tranchée, ni tube / pièce pré-isolés : à part (« acier nu à calorifuger ») */
      if(e.nu){if(e.kind==='pipe')r.mlNu+=len*nC;else if(e.kind==='bend'||e.kind==='steelbend')r.coudesNu+=nC;else if(e.kind==='tee'||e.kind==='valve'||e.kind==='reducer')r.pcNu+=nC;return;}
      if(!e.riser)r.mlTr+=len;r.mlTube+=len*nC;{const o=pcOf(e,dn);if(o)addPc(o,nC);} /* 27/10 : coude de remontée SST = pièce pré-isolée (tube) mais pas de tranchée */if(e.kind==='pipe')r.mlPipe+=len*nC;else if(e.kind==='bend'||e.kind==='steelbend')r.coudes+=nC;else if(e.kind==='tee')r.tes+=nC;else if(e.kind==='reducer')r.red+=nC;else if(e.kind==='valve')r.vannes+=nC;else if(e.kind==='endcap')r.kits+=nC;
      if(e.kind==='tee'&&e.vert){const pv=e.pvKind||(e.vert==='down'?'vidange':'purge');const G=g(+e.dnb||dn);G[pv==='vidange'?'vidanges':'purges']++;if(e.dep)G[pv==='vidange'?'vidangesDep':'purgesDep']++;}}); /* 18/12 : dont déportées (terminaison « purge / vidange déportée ») */ /* C8 : té vertical = purge / vidange (nature : pvKind, sinon vert), au DN de sa branche */
    {let run=null;const endRun=()=>{if(run){addRun(run.dn,run.len,l.bar,nC);run=null;}};
      els.forEach((e,i)=>{if(!e)return;const dn=dnOf(i);const len=+e.len||0;
        if(e.kind==='pipe'&&dn&&!e.nu){if(run&&run.dn===dn)run.len+=len;else{endRun();run={dn,len};}}else endRun();});endRun();} /* tronçons continus de tube (barres entamées) */
    {let run=null;const endRun=()=>{if(run){if(run.len>0.01)g(run.dn).runsNu.push({len:run.len,bar:BAR_NU,n:nC});run=null;}}; /* 10/12 : acier nu — barres de 6 m entamées, même règle */
      els.forEach((e,i)=>{if(!e)return;const dn=dnOf(i);const len=+e.len||0;
        if(e.kind==='pipe'&&dn&&e.nu){if(run&&run.dn===dn)run.len+=len;else{endRun();run={dn,len};}}else endRun();});endRun();}
    if(!els.length&&+l.dn&&+l.length){const r=g(+l.dn);r.mlTr+=+l.length;r.mlTube+=(+l.length)*nC;r.mlPipe+=(+l.length)*nC;addRun(+l.dn,+l.length,l.bar,nC);}
    if(l.parent&&ids.has(l.parent)){const d0=dnOf(0);if(d0)g(d0).piq+=nC;}
    if(x.jc){['A','R'].forEach(c=>{const C=x.cond[c];if(!C||!Array.isArray(C.joints))return;C.joints.forEach(j=>{if(j.sst)return; /* 27/10 soir : point SST, pas une soudure */const e=Array.isArray(C.els)?C.els[j.idx]:null;const dn=+(j.dn||(e&&e.dn)||dnOf(j.idx||0))||0;if(dn){g(dn).soud++;if(j.nu)g(dn).soudNu++;}});});}
    else if(Array.isArray(l.joints))l.joints.forEach(j=>{const dn=dnOf(+j.idx||0);if(dn)g(dn).soud+=nC;});
    /* C1 : extrémités — ends {start:{type,dn}|null, end:{type,dn}} ; ancien tracé : startType / endType + DN du premier / dernier élément (une antenne n'a pas de départ) */
    const m=x.meta||{};const last=Math.max(0,els.length-1);if(Array.isArray(m.pens))nPen+=m.pens.length; /* 08/12 (lot C) : pénétrations dessinées */
    if(m.ends&&typeof m.ends==='object'){const s=m.ends.start,e=m.ends.end;if(s&&s.type)addExt(s.type,+s.dn||dnOf(0));if(e&&e.type)addExt(e.type,+e.dn||dnOf(last));}
    else{if(m.startType&&!m.parent)addExt(m.startType,dnOf(0));if(m.endType)addExt(m.endType,dnOf(last));}});
  const rows=Object.values(by).filter(r=>r.soud||r.mlTr||r.purges||r.vidanges||r.mlNu).sort((x,y)=>y.dn-x.dn).map(r=>Object.assign({dn:r.dn,barres:r.runs.length?barresOf(r.runs):Math.ceil(r.mlPipe/12-1e-9),mlTube:r1(r.mlTube),mlTr:r1(r.mlTr),soud:r.soud,coudes:r.coudes,tes:r.tes,piq:r.piq,red:r.red,vannes:r.vannes,kits:r.kits,purges:r.purges,vidanges:r.vidanges,purgesDep:r.purgesDep,vidangesDep:r.vidangesDep,src:'tracé'},
    r.mlNu>0.01||r.soudNu||r.coudesNu?{mlNu:r1(r.mlNu),barresNu:r.runsNu.length?barresOf(r.runsNu):Math.ceil(r.mlNu/BAR_NU-1e-9),coudesNu:r.coudesNu,soudNu:r.soudNu,pcNu:r.pcNu}:{})); /* 10/12 (L22) : acier nu à calorifuger, à part */
  const T=k=>rows.reduce((s,r)=>s+(r[k]||0),0);const KO={bend:1,steelbend:2,tee:3,reducer:4,valve:5,kit:6,bypass:7};
  const pcs=Object.values(pc).sort((a,b)=>(b.dn-a.dn)||((KO[a.kind]||9)-(KO[b.kind]||9))||((a.dn2||a.angle||0)-(b.dn2||b.angle||0))||String(a.pv||'').localeCompare(String(b.pv||'')));
  const tot={barres:T('barres'),mlTube:T('mlTube'),mlTr:r1(T('mlTr')),soud:T('soud'),coudes:T('coudes'),tes:T('tes'),piq:T('piq'),red:T('red'),vannes:T('vannes'),kits:T('kits'),purges:T('purges'),vidanges:T('vidanges')};
  if(rows.some(r=>r.mlNu||r.soudNu||r.coudesNu))Object.assign(tot,{mlNu:r1(T('mlNu')),barresNu:T('barresNu'),coudesNu:T('coudesNu'),soudNu:T('soudNu'),pcNu:T('pcNu')}); /* 10/12 (L22) */
  return {pen:nPen,rows,tot,ext,pcs};}
export function traceQtyOf(o){o=o||{};const src=o.lines||[];if(!src.length)return null;const M={};(o.meta||[]).forEach(m=>{if(m&&m.id!==undefined&&!M[m.id])M[m.id]=m;});
  const L=src.filter(l=>l&&!l.ghost).map(l=>norm(l,!!o.sess,M[l.id]));const ids=new Set(L.map(x=>x.id)); /* 16/10 soir (lot TB, K3) : ce qui a été supprimé entre deux versions n'est jamais compté — tronçons (traceur.lines[].del) et lignes fantômes (traceur.ghosts, ghost:true) ne sont pas dans site.lines ; une ligne « ghost » passée par erreur est écartée ici */
  const all=qtyLines(L,ids);const out={rows:all.rows,tot:all.tot,ext:all.ext,pcs:all.pcs,pen:all.pen}; /* 27/10 soir : pcs = les pièces variante par variante (comparatif fournisseur) */
  /* C2 : par tranche (seulement s'il y a des options) */
  if(L.some(x=>x.tr!=='ferme')){out.byTranche={};[...new Set(L.map(x=>x.tr))].sort(trSort).forEach(k=>{const q=qtyLines(L.filter(x=>x.tr===k),ids);out.byTranche[k]={rows:q.rows,tot:q.tot,ext:q.ext,pcs:q.pcs};});}
  /* C4 : par zone dessinée dans le traceur (une ligne dans une seule zone : la première qui la cite) + « hors zone » s'il reste des lignes */
  const Z=(Array.isArray(o.zones)?o.zones:[]).filter(z=>z&&Array.isArray(z.lines));
  if(Z.length){const seen=new Set();out.byZone=Z.map((z,i)=>{const ls=L.filter(x=>z.lines.includes(x.id)&&!seen.has(x.id));ls.forEach(x=>seen.add(x.id));const q=qtyLines(ls,ids);return {id:String(z.id||('z'+(i+1))),nom:String(z.nom||('Zone '+(i+1))),ch:z.ch?String(z.ch):undefined,rows:q.rows,tot:q.tot,ext:q.ext,pcs:q.pcs,lines:ls.map(x=>x.id)};});
    const rest=L.filter(x=>!seen.has(x.id));if(rest.length){const q=qtyLines(rest,ids);out.byZone.push({id:'_hors',nom:'Hors zone',hors:true,rows:q.rows,tot:q.tot,ext:q.ext,pcs:q.pcs,lines:rest.map(x=>x.id)});}}
  return out;}
/* ── outils communs (Quantités, chiffrage) ── */
/* somme d'extrémités {type:{dn:n}} */
export function extAdd(a,b){const o={};[a,b].forEach(E=>Object.keys(E||{}).forEach(t=>{const D=E[t]||{};Object.keys(D).forEach(dn=>{if(!num(D[dn]))return;(o[t]=o[t]||{})[dn]=((o[t]||{})[dn]||0)+num(D[dn]);});}));return o;}
export const extCount=E=>Object.values(E||{}).reduce((s,D)=>s+Object.values(D||{}).reduce((x,n)=>x+num(n),0),0);
/* purges / vidanges par DN {dn:n} depuis les lignes par DN */
export const pvOf=(rows,k)=>{const o={};(rows||[]).forEach(r=>{if(num(r[k]))o[r.dn]=(o[r.dn]||0)+num(r[k]);});return o;};
/* RÉPARTITION AU PLUS FORT RESTE : un total entier réparti selon des poids, la somme est conservée (égalité de restes → la première zone) */
export function splitLR(total,weights){const W=(weights||[]).map(w=>Math.max(0,num(w)));const S=W.reduce((s,w)=>s+w,0);const n=W.length;if(!n)return [];const T=Math.round(num(total));
  if(!(S>0)){const eq=W.map(()=>1);return splitLR(T,eq);}
  const ex=W.map(w=>T*w/S);const fl=ex.map(x=>Math.floor(x+1e-9));let rest=T-fl.reduce((s,x)=>s+x,0);
  const ord=ex.map((x,i)=>({i,f:x-fl[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);for(let k=0;rest>0&&k<ord.length;k++,rest--)fl[ord[k].i]++;
  for(let k=ord.length-1;rest<0&&k>=0;k--,rest++)fl[ord[k].i]--;return fl;}
/* en dixièmes (ml) */
export const splitLR1=(total,weights)=>splitLR(Math.round(num(total)*10),weights).map(x=>x/10);
/* ═════════ 09/12/2026 (lot D) — QUANTITÉS PAR TRONÇON ═════════
   Ethan : « entourer une partie du plan ou sélectionner comme pour poser un objectif, et que ça sorte le linéaire par DN, le nombre de soudures, vidanges, purges, SST,
   raccordements… les pièces pré-isolées ; plusieurs tronçons pour découper tout le chantier ». Un tronçon = des plages de PK par ligne [{line, m0, m1}] (les phases
   d'exécution du Phasage ont déjà cette forme). Même calcul que le tracé entier (qtyLines), restreint à la plage :
   · un élément compte si son MILIEU est dans la plage ; un TUBE compte pour sa longueur DANS la plage (coupé au besoin) ;
   · une soudure si son PK (fin de l'élément qui la précède, comme le Phasage) est dans [m0, m1[ — bout de ligne compris ;
   · une extrémité (SST, raccordement, fin de ligne) si la plage touche ce bout ; un piquage avec le départ de l'antenne ; une pénétration à son PK ;
   · + SOUDURES DE REPRISE : une plage qui commence au milieu d'un tube = 1 soudure par conduite (la jonction avec le tronçon d'à côté, comptée une seule fois).
   traceQtyRanges(o, groups) — o comme traceQtyOf, groups = [{id, tr:[{line, m0, m1}]}] → {groups:[{id, rows, tot, ext, pcs, pen, len, reprise, lines}], hors:{…}|null}
   (hors = ce qui n'est dans AUCUN tronçon, mêmes champs ; null s'il ne reste rien). */
function pkOf(els){const m0=[],m1=[];const ok=els.length>0&&els.every(e=>e&&isFinite(+e.m0)&&isFinite(+e.m1)&&e.m0!==null&&e.m1!==null);let acc=0;
  els.forEach((e,i)=>{if(ok){m0[i]=+e.m0;m1[i]=+e.m1;}else{const l=num(e&&e.len);m0[i]=acc;acc+=l;m1[i]=acc;}});return {m0,m1,L:els.length?Math.max(...m1):0};}
/* plages d'un tronçon par ligne, fusionnées et triées : {lineId:[[a,b],…]} */
export function trByLine(tr){const by={};(tr||[]).forEach(t=>{if(!t||t.line===undefined||t.line===null)return;const a=Math.min(num(t.m0),num(t.m1)),b=Math.max(num(t.m0),num(t.m1));if(!(b-a>0.02))return;(by[String(t.line)]=by[String(t.line)]||[]).push([a,b]);});
  Object.keys(by).forEach(k=>{by[k]=ivMergeQ(by[k]);});return by;}
function ivMergeQ(I){const s=(I||[]).filter(x=>x&&x[1]-x[0]>0.02).map(x=>[x[0],x[1]]).sort((x,y)=>x[0]-y[0]);const out=[];s.forEach(iv=>{const L=out[out.length-1];if(L&&iv[0]<=L[1]+0.05)L[1]=Math.max(L[1],iv[1]);else out.push(iv);});return out;}
/* une ligne remise à plat (norm) restreinte à des plages de PK → ligne « coupée » pour qtyLines, + les soudures de reprise */
function cutLine(x,I0){const els=x.els||[];const P=pkOf(els);const LL=P.L||num(x.l&&x.l.length);if(!(LL>0.02))return null;
  const I=ivMergeQ((I0||[]).map(([a,b])=>[Math.max(0,a),Math.min(LL,b)]));if(!I.length)return null;
  const inIv=m=>I.some(([a,b])=>(m>=a-0.01&&m<b-0.01)||(b>=LL-0.01&&m>=a-0.01&&m<=LL+0.01));
  const startIn=I.some(([a])=>a<=0.05),endIn=I.some(([,b])=>b>=LL-0.05);
  const E=[];els.forEach((e,i)=>{if(!e)return;const a0=P.m0[i],b0=P.m1[i];
    if(e.kind==='pipe'&&b0-a0>0.01){let ov=0;I.forEach(([a,b])=>{ov+=Math.max(0,Math.min(b,b0)-Math.max(a,a0));});if(ov>=(b0-a0)-0.01)E.push(e);else if(ov>0.01)E.push(Object.assign({},e,{len:num(e.len)*ov/(b0-a0)}));}
    else if(inIv((a0+b0)/2))E.push(e);});
  let cond=null;
  if(x.jc&&x.cond){cond={};['A','R'].forEach(c=>{const C=x.cond[c];if(!C)return;const CE=Array.isArray(C.els)?C.els:[];const PC=pkOf(CE);cond[c]={els:CE,joints:(C.joints||[]).filter(j=>{const k=+j.idx;const m=PC.m1[k];return m!==undefined&&inIv(m);})};});}
  else if(Array.isArray(x.l&&x.l.joints)){const J=x.l.joints.filter(j=>{const m=P.m1[+j.idx||0];return m!==undefined&&inIv(m);}).map(j=>({idx:+j.idx||0}));cond={A:{els,joints:J}};if(x.nC>1)cond.R={els,joints:J};}
  /* reprises : une plage qui démarre au milieu d'un tube (hors soudure ± 5 cm) — 1 par conduite, au DN du tube */
  let rep=0;const repDn={};I.forEach(([a])=>{if(a<=0.05||a>=LL-0.05)return;if(P.m1.some(m=>Math.abs(m-a)<0.05))return;const i=els.findIndex((e,k)=>e&&a>P.m0[k]+0.02&&a<P.m1[k]-0.02);const e=els[i];if(!e||e.kind!=='pipe')return;
    let dn=num(e.dn);for(let k=1;!dn&&k<els.length;k++){const p=els[i-k],q=els[i+k];dn=num(p&&p.dn)||num(q&&q.dn);}dn=dn||num(x.l&&x.l.dn);if(!dn)return;rep+=x.nC;repDn[dn]=(repDn[dn]||0)+x.nC;});
  const m=x.meta||{};const meta=Object.assign({},m);
  if(m.ends&&typeof m.ends==='object')meta.ends={start:startIn?m.ends.start:null,end:endIn?m.ends.end:null};else{if(!startIn)delete meta.startType;if(!endIn)delete meta.endType;}
  if(Array.isArray(m.pens))meta.pens=m.pens.filter(p=>p&&isFinite(+p.m)&&inIv(+p.m));
  const l2=Object.assign({},x.l,{parent:startIn?(x.l&&x.l.parent):null,joints:undefined});if(!els.length)l2.length=I.reduce((s,[a,b])=>s+Math.max(0,b-a),0);
  return {x:{id:x.id,l:l2,els:E,cond,jc:!!cond,nC:x.nC,meta,tr:x.tr},rep,repDn,len:I.reduce((s,[a,b])=>s+(b-a),0)};}
export function traceQtyRanges(o,groups){o=o||{};const src=o.lines||[];const M={};(o.meta||[]).forEach(m=>{if(m&&m.id!==undefined&&!M[m.id])M[m.id]=m;});
  const L=src.filter(l=>l&&!l.ghost).map(l=>norm(l,!!o.sess,M[l.id]));const ids=new Set(L.map(x=>x.id));
  const lenOf=x=>pkOf(x.els||[]).L||num(x.l&&x.l.length);
  const one=byLine=>{const cuts=[];let rep=0;const repDn={};let len=0;const lines=[];
    L.forEach(x=>{const I=byLine[String(x.id)];if(!I||!I.length)return;const c=cutLine(x,I);if(!c)return;cuts.push(c.x);rep+=c.rep;len+=c.len;lines.push(String(x.id));Object.keys(c.repDn).forEach(dn=>{repDn[dn]=(repDn[dn]||0)+c.repDn[dn];});});
    const q=qtyLines(cuts,ids);const rows=q.rows.map(r=>Object.assign({},r));
    Object.keys(repDn).forEach(dn=>{const d=+dn;let r=rows.find(x=>x.dn===d);if(!r){r={dn:d,barres:0,mlTube:0,mlTr:0,soud:0,coudes:0,tes:0,piq:0,red:0,vannes:0,kits:0,purges:0,vidanges:0};rows.push(r);rows.sort((a,b)=>b.dn-a.dn);}r.soud+=repDn[dn];r.reprise=(r.reprise||0)+repDn[dn];});
    const tot=Object.assign({},q.tot,{soud:q.tot.soud+rep});return {rows,tot,ext:q.ext,pcs:q.pcs,pen:q.pen,len:r1(len),reprise:rep,lines};};
  const G=(groups||[]).map(g=>Object.assign({id:g&&g.id},one(trByLine(g&&g.tr))));
  /* hors tronçon : le complément de TOUS les tronçons, ligne par ligne */
  const U={};(groups||[]).forEach(g=>{const b=trByLine(g&&g.tr);Object.keys(b).forEach(k=>{(U[k]=U[k]||[]).push(...b[k]);});});
  const H={};let hl=0;L.forEach(x=>{const LL=lenOf(x);if(!(LL>0.05))return;const I=ivMergeQ(U[String(x.id)]||[]);let cur=0;const gaps=[];I.forEach(([a,b])=>{if(a-cur>0.05)gaps.push([cur,a]);cur=Math.max(cur,b);});if(LL-cur>0.05)gaps.push([cur,LL]);if(gaps.length){H[String(x.id)]=gaps;hl+=gaps.reduce((s,[a,b])=>s+(b-a),0);}});
  return {groups:G,hors:hl>0.05?Object.assign({id:'_hors'},one(H)):null};}
