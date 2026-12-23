// dxfexport.js — 09/12/2026 (lot D) — EXPORT DXF DE NOTRE DESSIN. Ethan : « on importe un DXF, on calque dessus ; est-on capable de sortir un DXF de notre dessin ?
// j'imagine qu'il ne sera pas mélangé au DXF importé à la base, ça ne va pas dessiner dessus ? »
// → Un fichier À PART, avec NOS calques seulement : le DXF du BE n'est jamais modifié. Aux coordonnées d'ORIGINE du DWG (l'origine gardée à l'import du DXF :
//   X = x0 + x, Y = y1 − y) : le fichier se superpose au plan du BE (en XREF, ou copier-coller au point 0,0). Sans DXF d'origine : le calage GPS enregistré
//   (Lambert 93…), sinon les coordonnées du plan (repère local, signalé).
// Format DXF R12 (AC1009, texte) : lu par AutoCAD, BricsCAD, DraftSight, LibreCAD, QGIS… ; unités : mètres (défaut) ou millimètres.
// Calques : SCR_ALLER (rouge) · SCR_RETOUR (bleu) · SCR_SOUDURES (n° + cercle) · SCR_EXTREMITES (SST, raccordements, fins de ligne) · SCR_PIECES (coudes, tés,
// réductions, vannes, kits) · SCR_TEXTES (nom et DN des lignes) · SCR_TRONCONS (bande + nom de chaque tronçon) — 10/12 (Ethan : « les phases par-dessus le
// réseau, on s'en fiche ») : SCR_TRONCONS seulement si on le demande (case décochée d'office), le calque n'est même pas déclaré sinon.
// LOGIQUE PURE (testée dans Node : test/unit_troncons.mjs). Entrée : {lines (lignes de session : cond.A / cond.R → els [{kind, dn, m0, m1, axis:[[{x,y}…]]}], joints
// [{idx, weldId, sst, endType}]), name, origin {x0, y1} | null, geo {aff:{a,b,c,d,e,f}} | null, troncons [{id, name, color, tr}], opts {soudures, pieces, textes,
// troncons, extremites, mm}} → le texte du fichier.
import {endLabel} from './qtrace.js';
import {ivPath,polyLen,axisSub,trToBy} from './trcalc.js';
const num=v=>v===null||v===undefined||v===''?0:(isFinite(+v)?+v:0);
export const DXF_LAYERS=[['SCR_ALLER',1,'Conduite aller'],['SCR_RETOUR',5,'Conduite retour'],['SCR_SOUDURES',7,'Soudures (n°)'],['SCR_EXTREMITES',6,'Extrémités (SST, raccordements, fins de ligne)'],
  ['SCR_PIECES',3,'Pièces (coudes, tés, réductions, vannes, kits)'],['SCR_TEXTES',8,'Noms et DN des lignes'],['SCR_TRONCONS',30,'Tronçons']];
const TR_ACI=[5,3,1,6,30,4,140,200,40,170,94,230];
/* texte DXF : une ligne, caractères hors ASCII en \U+XXXX (AutoCAD, BricsCAD, LibreCAD, GDAL) */
export const dxfTxt=s=>String(s==null?'':s).replace(/[\r\n]+/g,' ').replace(/[^\x20-\x7e]/g,c=>'\\U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0'));
/* la transformation plan → fichier : origine du DXF importé (prioritaire : c'est le DWG du BE), sinon calage GPS, sinon repère local (y vers le haut) */
export function dxfTransform(o){o=o||{};const k=o.opts&&o.opts.mm?1000:1;const O=o.origin;
  if(O&&isFinite(+O.x0)&&isFinite(+O.y1))return {kind:'origine',f:(x,y)=>[(+O.x0+x)*k,(+O.y1-y)*k]};
  const A=o.geo&&o.geo.aff;if(A&&['a','b','c','d','e','f'].every(c=>isFinite(+A[c])))return {kind:'geo',f:(x,y)=>[(A.a*x+A.b*y+A.e)*k,(A.c*x+A.d*y+A.f)*k]};
  return {kind:'local',f:(x,y)=>[x*k,-y*k]};}
export function dxfOf(o){o=o||{};const opts=Object.assign({soudures:true,pieces:true,textes:true,troncons:false,extremites:true,mm:false},o.opts||{});const TF=dxfTransform(Object.assign({},o,{opts}));const k=opts.mm?1000:1;
  const dec=opts.mm?1:3;const F=v=>(Math.round(v*Math.pow(10,dec))/Math.pow(10,dec)).toFixed(dec);
  const out=[];const P=(c,v)=>{out.push(String(c));out.push(String(v));};let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;const ext=(X,Y)=>{if(X<x0)x0=X;if(Y<y0)y0=Y;if(X>x1)x1=X;if(Y>y1)y1=Y;};
  const ents=[];const E=(c,v)=>{ents.push(String(c));ents.push(String(v));};
  const poly=(layer,pts,o2)=>{const q=pts.map(p=>TF.f(p.x,p.y));if(q.length<2)return;E(0,'POLYLINE');E(8,layer);if(o2&&o2.aci)E(62,o2.aci);E(66,1);E(10,'0.0');E(20,'0.0');E(30,'0.0');E(70,0);if(o2&&o2.w){E(40,F(o2.w*k));E(41,F(o2.w*k));}
    q.forEach(([X,Y])=>{ext(X,Y);E(0,'VERTEX');E(8,layer);E(10,F(X));E(20,F(Y));E(30,'0.0');});E(0,'SEQEND');E(8,layer);};
  const circle=(layer,p,r)=>{const [X,Y]=TF.f(p.x,p.y);ext(X,Y);E(0,'CIRCLE');E(8,layer);E(10,F(X));E(20,F(Y));E(30,'0.0');E(40,F(r*k));};
  const text=(layer,p,h,s,rotDeg,o2)=>{const [X,Y]=TF.f(p.x,p.y);ext(X,Y);E(0,'TEXT');E(8,layer);if(o2&&o2.aci)E(62,o2.aci);E(10,F(X));E(20,F(Y));E(30,'0.0');E(40,F(h*k));E(1,dxfTxt(s));if(rotDeg)E(50,(Math.round(rotDeg*100)/100).toFixed(2));E(72,1);E(73,2);E(11,F(X));E(21,F(Y));E(31,'0.0');};
  /* angle lisible (−90° < a ≤ 90°) d'une direction du plan, dans le repère du fichier */
  const angOf=(a,b)=>{const p=TF.f(a.x,a.y),q=TF.f(b.x,b.y);let d=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;if(d>90)d-=180;if(d<=-90)d+=180;return d;};
  const lines=(o.lines||[]).filter(l=>l&&l.cond);const stat={lines:0,welds:0,pieces:0,troncons:0,kind:TF.kind,raccords:0,serres:0};
  /* 16/12 (lot H) : conduite avec une lyre verticale → le DXF prend son vrai plan (polyligne 3D projetée : la lyre est sur l'axe) ; 19/12 : l'appli la dessine aussi sur l'axe (un chantier enregistré avant garde l'ancien dessin rabattu jusqu'au prochain enregistrement du Concepteur) */
  const lvOf=cd=>!!(cd&&Array.isArray(cd.p3)&&cd.p3.length>1&&(cd.els||[]).some(e=>e&&(e.lyreV||e.lv)));
  const condPts=cd=>{if(lvOf(cd)){const pts=[];cd.p3.forEach(q=>{const L=pts[pts.length-1];if(L&&Math.hypot(L.x-q[0],L.y-q[1])<0.001)return;pts.push({x:+q[0],y:+q[1]});});return pts;}const pts=[];(cd.els||[]).forEach(e=>{const pl=e&&e.axis&&e.axis[0];if(!pl||!pl.length)return;pl.forEach(p=>{const L=pts[pts.length-1];if(L&&Math.hypot(L.x-p.x,L.y-p.y)<0.001)return;pts.push({x:+p.x,y:+p.y});});});return pts;};
  const endOf=e=>{const pl=e&&e.axis&&e.axis[0];return pl&&pl.length?pl[pl.length-1]:null;};
  /* 14/12 (Ethan, Word du 10/12 L13 : « les noms des pièces en vert et les numéros de soudure se superposent par endroits ; travaille le dessin des tés, il y a du vide ») :
     ① PLACEMENT SANS CHEVAUCHEMENT : une grille de 2 m garde ce qui est déjà dessiné (conduites, cercles des soudures et des pièces, textes, traits de rappel) ;
        chaque étiquette essaie des places de plus en plus éloignées et prend la première libre (sinon la moins encombrée, comptée dans stat.serres) :
        n° de soudure LE LONG de la conduite, côté extérieur (l'aller d'un côté, le retour de l'autre), décalé le long du tube au besoin, avec un trait de rappel
        dès qu'il s'éloigne ; noms des pièces autour de la pièce (d'abord côté extérieur), reliés à leur pièce par un trait ;
     ② TÉS : une antenne est raccordée à sa conduite mère (aller sur aller, retour sur retour) quand un vide reste entre le départ de l'antenne et la conduite. */
  const dirOf=(a,b)=>{const L=Math.hypot(b.x-a.x,b.y-a.y);return L>1e-6?{x:(b.x-a.x)/L,y:(b.y-a.y)/L}:{x:1,y:0};};
  const dirEnd=pl=>pl&&pl.length>1?dirOf(pl[pl.length-2],pl[pl.length-1]):{x:1,y:0};
  const off=(p,n,d)=>({x:p.x+n.x*d,y:p.y+n.y*d});
  const outN=(d,s)=>({x:-d.y*s,y:d.x*s});
  const rot=(n,deg)=>{const r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return {x:n.x*c-n.y*s,y:n.x*s+n.y*c};};
  const ptSeg=(p,u,v)=>{const vx=v.x-u.x,vy=v.y-u.y,L2=vx*vx+vy*vy;let t=L2>0?((p.x-u.x)*vx+(p.y-u.y)*vy)/L2:0;t=Math.max(0,Math.min(1,t));return {x:u.x+vx*t,y:u.y+vy*t};};
  const dPS=(p,u,v)=>{const q=ptSeg(p,u,v);return Math.hypot(q.x-p.x,q.y-p.y);};
  const crs=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const segD=(a,b,c,d)=>{const d1=crs(c,d,a),d2=crs(c,d,b),d3=crs(a,b,c),d4=crs(a,b,d);if(((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0)))return 0;return Math.min(dPS(a,c,d),dPS(b,c,d),dPS(c,a,b),dPS(d,a,b));};
  const nearest=(pl,p)=>{let best=null,bd=Infinity;for(let i=0;i+1<pl.length;i++){const q=ptSeg(p,pl[i],pl[i+1]);const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;best=q;}}return best?{q:best,d:bd}:null;};
  const rayHit=(pl,p,u,maxD)=>{let best=null;for(let i=0;i+1<pl.length;i++){const a=pl[i],b=pl[i+1];const ex=b.x-a.x,ey=b.y-a.y;const den=u.x*ey-u.y*ex;if(Math.abs(den)<1e-9)continue;
    const t=((a.x-p.x)*ey-(a.y-p.y)*ex)/den,s=((a.x-p.x)*u.y-(a.y-p.y)*u.x)/den;if(t>0.02&&t<=maxD&&s>=-1e-6&&s<=1+1e-6&&(!best||t<best.t))best={t,q:{x:p.x+u.x*t,y:p.y+u.y*t}};}return best;};
  const CS=2,GR=new Map();let stamp=0;const cellK=(i,j)=>(i+500000)*1000003+(j+500000);
  const gAdd=it=>{it.v=0;const L=Math.hypot(it.b.x-it.a.x,it.b.y-it.a.y);const n=Math.max(1,Math.ceil(L/(CS/2)));let last=null;
    for(let s=0;s<=n;s++){const t=s/n;const k=cellK(Math.floor((it.a.x+(it.b.x-it.a.x)*t)/CS),Math.floor((it.a.y+(it.b.y-it.a.y)*t)/CS));if(k===last)continue;last=k;let c=GR.get(k);if(!c){c=[];GR.set(k,c);}if(c[c.length-1]!==it)c.push(it);}};
  const gNear=(a,b,m,f)=>{stamp++;const i0=Math.floor((Math.min(a.x,b.x)-m)/CS)-1,i1=Math.floor((Math.max(a.x,b.x)+m)/CS)+1,j0=Math.floor((Math.min(a.y,b.y)-m)/CS)-1,j1=Math.floor((Math.max(a.y,b.y)+m)/CS)+1;
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=GR.get(cellK(i,j));if(!c)continue;for(let x=0;x<c.length;x++){const it=c[x];if(it.v===stamp)continue;it.v=stamp;if(f(it))return true;}}return false;};
  const GAP=0.05;const hit=(a,b,h,it)=>segD(a,b,it.a,it.b)<(h+it.h)/2+GAP;
  const free=(a,b,h,ld,noPipe)=>!gNear(a,b,h,it=>!(noPipe&&it.t==='p')&&hit(a,b,h,it))&&!(ld&&gNear(ld[0],ld[1],0.1,it=>it.t==='t'&&hit(ld[0],ld[1],0.03,it)));
  const nConf=(a,b,h,ld)=>{let n=0;gNear(a,b,h,it=>{if(hit(a,b,h,it))n++;return false;});if(ld)gNear(ld[0],ld[1],0.1,it=>{if(it.t==='t'&&hit(ld[0],ld[1],0.03,it))n++;return false;});return n;};
  /* trait de rappel : de la pièce (ou de la soudure) vers le point le plus proche du texte, arrêté avant le texte ; aucun si le texte est tout près */
  const leadOf=(p,a,b,h,r0)=>{const q=ptSeg(p,a,b);const L=Math.hypot(q.x-p.x,q.y-p.y);const u=dirOf(p,q);const e=L-(h/2+0.08);return e-r0<0.15?null:[off(p,u,r0),off(p,u,e)];};
  const placeLab=(p,lab,h,d,cands,r0)=>{const hl=String(lab).length*h*0.47;const at=q=>{const c={x:p.x+q.n.x*q.k+d.x*q.t,y:p.y+q.n.y*q.k+d.y*q.t};const a=off(c,d,-hl),b=off(c,d,hl);return {c,a,b,ld:leadOf(p,a,b,h,r0)};};
    let best=null;for(let i=0;i<cands.length&&!best;i++){const z=at(cands[i]);if(free(z.a,z.b,h,z.ld))best=z;}
    /* zone très dense : un trait de rappel peut passer sous un autre texte, deux textes jamais */
    for(let i=0;i<cands.length&&!best;i++){const z=at(cands[i]);if(free(z.a,z.b,h,null))best=z;}
    if(!best){let bn=Infinity;cands.forEach(q=>{const z=at(q);const n=nConf(z.a,z.b,h,z.ld);if(n<bn){bn=n;best=z;}});stat.serres++;}
    gAdd({a:best.a,b:best.b,h,t:'t'});if(best.ld)gAdd({a:best.ld[0],b:best.ld[1],h:0.03,t:'l'});return best;};
  const WC=[];[0.45,0.8,1.15,1.5,1.9].forEach(k=>[0,0.45,-0.45,0.9,-0.9].forEach(t=>WC.push({k,t,g:0,c:k+Math.abs(t)*0.9})));WC.sort((x,y)=>x.c-y.c);
  /* zone dense (coudes enchaînés) : ensuite tout autour de la soudure, plus loin, avec un trait de rappel */
  [1.3,1.8,2.4,3.1,3.9].forEach(k=>[30,-30,60,-60,90,-90,120,-120,150,-150,180].forEach(g=>WC.push({k,t:0,g,c:10+k+Math.abs(g)/60})));
  const PC=[];[1.4,1.9,2.5,3.2,4,5].forEach(k=>[0,25,-25,50,-50,80,-80,110,-110,140,-140,180].forEach(g=>PC.push({k,g,c:k+Math.abs(g)/45})));PC.sort((x,y)=>x.c-y.c);
  const midOf=e=>{const pl=e&&e.axis&&e.axis[0];if(!pl||!pl.length)return null;const L=polyLen(pl);const s=axisSub(pl,0,L/2);return {p:s.length?s[s.length-1]:pl[0],a:pl[0],b:pl[pl.length-1]};};
  /* 1. conduites (et raccords des tés) : dessinées et posées dans la grille ; on note les soudures, les extrémités, les pièces et les noms à placer */
  const W=[],SST=[],PQ=[],NM=[];const pipeIn=pts=>{for(let i=0;i+1<pts.length;i++)gAdd({a:pts[i],b:pts[i+1],h:0.1,t:'p'});};
  lines.forEach(l=>{let any=false;const pA0=condPts(l.cond.A||{}),pR0=condPts(l.cond.R||{});let sideR=1;if(pA0.length>1&&pR0.length){const d0=dirOf(pA0[0],pA0[1]),n0=outN(d0,1);sideR=((pR0[0].x-pA0[0].x)*n0.x+(pR0[0].y-pA0[0].y)*n0.y)>=0?1:-1;}
    [['A','SCR_ALLER',pA0],['R','SCR_RETOUR',pR0]].forEach(([c,lay,pts])=>{const cd=l.cond[c];if(!cd)return;if(pts.length>1){poly(lay,pts);pipeIn(pts);any=true;}
      const lvC=lvOf(cd);if(opts.soudures||opts.extremites)(cd.joints||[]).forEach(j=>{const e=(cd.els||[])[+j.idx];const p=lvC&&Array.isArray(j.p3)?{x:+j.p3[0],y:+j.p3[1]}:endOf(e);if(!p)return; /* 16/12 : soudure d'une lyre verticale → à sa place en plan */
        if(j.sst){if(!opts.extremites)return;SST.push({p,c,j});return;}
        if(!opts.soudures)return;W.push({p,e,c,j,sideR});});});
    if(!any)return;stat.lines++;const A=l.cond.A||l.cond.R;const els=(A&&A.els)||[];
    if(opts.pieces){const lvs={};els.forEach(e=>{if(e&&e.lyreV&&e.lyreV.id!=null&&Array.isArray(e.c3))(lvs[e.lyreV.id]=lvs[e.lyreV.id]||[]).push(e);});Object.values(lvs).forEach(g=>{const lv=g[0].lyreV;const pa=g[0].c3,pb=g[g.length-1].c3;const p={x:(+pa[0]+ +pb[0])/2,y:(+pa[1]+ +pb[1])/2};PQ.push({m:{p,a:{x:+pa[0],y:+pa[1]},b:{x:+pb[0],y:+pb[1]}},lab:((+lv.A||90)<89.9?'Passage ':'Lyre V ')+(lv.dir==='up'?'+':'-')+String(lv.H).replace('.',',')+' m · 4 C'+Math.round(+lv.A||90)+' DN'+(num(g[0].dn)||num(l.dn)),sideR});stat.pieces++;});} /* 16/12 (lot H) : une étiquette par lyre verticale */
    if(opts.pieces)els.forEach(e=>{if(!e||e.kind==='pipe'||e.kind==='endpoint'||(e.lyreV&&Array.isArray(e.c3)))return;const m=midOf(e);if(!m)return;const dn=num(e.dn)||num(l.dn);
      const lab=e.kind==='bend'?'C'+Math.abs(num(e.angle)||90)+' DN'+dn:e.kind==='steelbend'?'CA'+Math.abs(num(e.angle)||0)+' DN'+dn:e.kind==='tee'?'T DN'+dn+(num(e.dnb)?'/'+num(e.dnb):'')+(e.vert?(e.vert==='down'?' vidange':' purge'):''):e.kind==='reducer'?'R DN'+dn+'/'+(num(e.dn2)||'?'):e.kind==='valve'?'V DN'+dn:e.kind==='endcap'?'Kit DN'+dn:e.kind==='bypass'||e.kind==='bypassEnd'?'By-pass DN'+dn:'';
      if(!lab)return;PQ.push({m,lab,sideR});stat.pieces++;});
    if(opts.textes&&els.length){const LL=num(els[els.length-1].m1);const pl=Array.isArray(l.pts)&&l.pts.length>1?l.pts:condPts(A);const L=polyLen(pl);if(L>0.5)NM.push({pl,L,sideR,lab:(l.name||l.id)+' · DN'+(num(l.dn)||num((els.find(e=>num(e&&e.dn))||{}).dn))+(LL?' · '+Math.round(LL)+' m':'')});}});
  lines.forEach(l=>{if(!l.parent)return;const par=lines.find(x=>String(x.id)===String(l.parent));if(!par)return;
    [['A','SCR_ALLER'],['R','SCR_RETOUR']].forEach(([c,lay])=>{const cc=condPts(l.cond[c]||{}),pc=condPts(par.cond[c]||{});if(!cc.length||pc.length<2)return;
      /* l'antenne est PROLONGÉE dans son axe jusqu'à la conduite mère (≤ 4 m) ; à défaut, le vide est fermé au plus court s'il est petit (≤ 1,5 m)
         ou presque dans l'axe de l'antenne (≤ 4 m, écart < 25°) — jamais de grande diagonale */
      const p0=cc[0];const p1=cc.find(q=>Math.hypot(q.x-p0.x,q.y-p0.y)>0.3);const u=p1?dirOf(p1,p0):null;let q=null;
      if(u){const r=rayHit(pc,p0,u,4);if(r)q=r.q;}
      if(!q){const r=nearest(pc,p0);if(r&&r.d>0.02&&(r.d<1.5||(r.d<4&&u&&(((r.q.x-p0.x)*u.x+(r.q.y-p0.y)*u.y)/r.d)>0.9)))q=r.q;}
      if(q&&Math.hypot(q.x-p0.x,q.y-p0.y)>0.02){poly(lay,[q,p0]);pipeIn([q,p0]);stat.raccords++;}});});
  /* 2. repères (cercles) : posés avant les textes, pour qu'aucun texte ne les couvre */
  W.forEach(w=>{circle('SCR_SOUDURES',w.p,0.12);gAdd({a:w.p,b:w.p,h:0.24,t:'m'});stat.welds++;});
  SST.forEach(s=>{circle('SCR_EXTREMITES',s.p,0.3);gAdd({a:s.p,b:s.p,h:0.6,t:'m'});});
  PQ.forEach(q=>{circle('SCR_PIECES',q.m.p,0.2);gAdd({a:q.m.p,b:q.m.p,h:0.4,t:'m'});});
  /* 3. noms des lignes (au milieu, décalés le long de la ligne s'il y a mieux), extrémités, n° de soudure, puis noms des pièces */
  /* noms des lignes : À CÔTÉ de la paire de conduites (côté retour, puis côté aller), au milieu de la ligne ou décalés le long de la ligne s'il y a mieux ;
     sur l'axe (comme avant) seulement si rien n'est libre */
  NM.forEach(z=>{const h=0.6,hl=z.lab.length*h*0.47;const at=(s0,k,side)=>{const s=axisSub(z.pl,0,s0);const p=s.length?s[s.length-1]:z.pl[0];const s2=axisSub(z.pl,Math.max(0,s0-1),Math.min(z.L,s0+1));
      const d=s2.length>1?dirOf(s2[0],s2[s2.length-1]):{x:1,y:0};const c=k?off(p,outN(d,side),k):p;return {p:c,d,s2,a:off(c,d,-hl),b:off(c,d,hl)};};
    let best=null;for(const side of [z.sideR,-z.sideR]){for(const k of [1.1,1.6,2.2]){for(const ds of [0,4,-4,8,-8,12,-12,16,-16]){const s0=z.L/2+ds;if(ds&&(s0<hl||s0>z.L-hl))continue;const c=at(s0,k,side);if(free(c.a,c.b,h)){best=c;break;}}if(best)break;}if(best)break;}
    if(!best)best=at(z.L/2,0,1);
    text('SCR_TEXTES',{x:best.p.x,y:best.p.y},h,z.lab,best.s2.length>1?angOf(best.s2[0],best.s2[best.s2.length-1]):0);gAdd({a:best.a,b:best.b,h,t:'t'});});
  SST.forEach(s=>{if(s.c!=='A')return;const q={x:s.p.x,y:s.p.y-0.9};const lab=endLabel(s.j.endType||'sousstation'),hl=lab.length*0.35*0.47;text('SCR_EXTREMITES',q,0.35,lab,0);gAdd({a:{x:q.x-hl,y:q.y},b:{x:q.x+hl,y:q.y},h:0.35,t:'t'});});
  W.forEach(w=>{if(!w.j.weldId)return;const pl=w.e.axis[0];const d=dirEnd(pl);const n=outN(d,w.c==='A'?-w.sideR:w.sideR);const z=placeLab(w.p,w.j.weldId,0.2,d,WC.map(q=>({n:q.g?rot(n,q.g):n,k:q.k,t:q.t})),0.14);
    text('SCR_SOUDURES',z.c,0.2,w.j.weldId,pl.length>1?angOf(pl[pl.length-2],pl[pl.length-1]):0);if(z.ld)poly('SCR_SOUDURES',z.ld);});
  PQ.forEach(({m,lab,sideR})=>{const d=dirOf(m.a,m.b),n0=outN(d,-sideR);const z=placeLab(m.p,lab,0.25,d,PC.map(q=>({n:rot(n0,q.g),k:q.k,t:0})),0.22);
    if(z.ld)poly('SCR_PIECES',z.ld);text('SCR_PIECES',z.c,0.25,lab,angOf(m.a,m.b));});
  if(opts.troncons)(o.troncons||[]).forEach((t,i)=>{if(!t)return;const by=trToBy(t.tr);const aci=TR_ACI[i%TR_ACI.length];let best=null;
    Object.keys(by).forEach(id=>{const l=lines.find(x=>String(x.id)===String(id));const A=l&&(l.cond.A||l.cond.R);if(!A)return;by[id].forEach(([a,b])=>{ivPath(A.els,a,b).forEach(pl=>{poly('SCR_TRONCONS',pl,{aci,w:0.8});const L=polyLen(pl);if(!best||L>best.L)best={L,pl};});});});
    if(best){const s=axisSub(best.pl,0,best.L/2);const p=s.length?s[s.length-1]:best.pl[0];text('SCR_TRONCONS',{x:p.x,y:p.y+1.6},1.0,t.name||('Tronçon '+(i+1)),0,{aci});stat.troncons++;}});
  if(!isFinite(x0)){x0=y0=0;x1=y1=1;}
  /* 09/12 (retour Ethan : « un DXF mais aucun dessin dessus, pas de tube, rien ») — deux causes corrigées :
     ① la VUE D'OUVERTURE : AutoCAD, TrueView, BricsCAD ouvrent sur la vue enregistrée (table VPORT « *ACTIVE ») ; sans elle, la vue par défaut est près de 0,0
        et le dessin, aux coordonnées réelles (X ≈ 1 355 000, Y ≈ 7 210 000), est hors écran → on enregistre une vue centrée sur le dessin, qui le montre en entier
        ($VIEWCTR / $VIEWSIZE aussi, $LIMMIN / $LIMMAX = l'emprise) ;
     ② un VRAI réseau (des dizaines de milliers de sommets) faisait déborder la pile (out.push(...ents) → « Maximum call stack size exceeded ») : copie en boucle.
     En-tête strictement R12 (comme ezdxf, éprouvé sur AutoCAD) : pas de $INSUNITS / $MEASUREMENT (variables R2000) — les unités sont dans le commentaire et le nom. */
  const cx=(x0+x1)/2,cy=(y0+y1)/2,AR=1.2,vh=Math.max(y1-y0,(x1-x0)/AR,k)*1.1;stat.ext=[x0,y0,x1,y1];stat.view={cx,cy,h:vh};
  P(999,dxfTxt('Trace (SCR) — '+(o.name||'trace')+' — '+(TF.kind==='origine'?'coordonnees du DXF d\'origine':TF.kind==='geo'?'coordonnees du calage GPS':'repere local du plan')+' — '+(opts.mm?'millimetres':'metres')));
  P(0,'SECTION');P(2,'HEADER');P(9,'$ACADVER');P(1,'AC1009');P(9,'$DWGCODEPAGE');P(3,'ANSI_1252');P(9,'$INSBASE');P(10,'0.0');P(20,'0.0');P(30,'0.0');
  P(9,'$EXTMIN');P(10,F(x0));P(20,F(y0));P(30,'0.0');P(9,'$EXTMAX');P(10,F(x1));P(20,F(y1));P(30,'0.0');
  P(9,'$LIMMIN');P(10,F(x0));P(20,F(y0));P(9,'$LIMMAX');P(10,F(x1));P(20,F(y1));P(9,'$VIEWCTR');P(10,F(cx));P(20,F(cy));P(9,'$VIEWSIZE');P(40,F(vh));P(0,'ENDSEC');
  P(0,'SECTION');P(2,'TABLES');
  P(0,'TABLE');P(2,'VPORT');P(70,1);P(0,'VPORT');P(2,'*ACTIVE');P(70,0);P(10,'0.0');P(20,'0.0');P(11,'1.0');P(21,'1.0');P(12,F(cx));P(22,F(cy));P(13,'0.0');P(23,'0.0');
    P(14,'1.0');P(24,'1.0');P(15,'1.0');P(25,'1.0');P(16,'0.0');P(26,'0.0');P(36,'1.0');P(17,'0.0');P(27,'0.0');P(37,'0.0');P(40,F(vh));P(41,AR.toFixed(2));P(42,'50.0');P(43,'0.0');P(44,'0.0');P(50,'0.0');P(51,'0.0');
    P(71,0);P(72,1000);P(73,1);P(74,3);P(75,0);P(76,0);P(77,0);P(78,0);P(0,'ENDTAB');
  P(0,'TABLE');P(2,'LTYPE');P(70,1);P(0,'LTYPE');P(2,'CONTINUOUS');P(70,0);P(3,'Solid line');P(72,65);P(73,0);P(40,'0.0');P(0,'ENDTAB');
  const LAYS=DXF_LAYERS.filter(([n])=>n!=='SCR_TRONCONS'||opts.troncons);
  P(0,'TABLE');P(2,'LAYER');P(70,LAYS.length+1);P(0,'LAYER');P(2,'0');P(70,0);P(62,7);P(6,'CONTINUOUS');LAYS.forEach(([n,c])=>{P(0,'LAYER');P(2,n);P(70,0);P(62,c);P(6,'CONTINUOUS');});P(0,'ENDTAB');
  P(0,'TABLE');P(2,'STYLE');P(70,1);P(0,'STYLE');P(2,'STANDARD');P(70,0);P(40,'0.0');P(41,'1.0');P(50,'0.0');P(71,0);P(42,'2.5');P(3,'txt');P(4,'');P(0,'ENDTAB');
  P(0,'TABLE');P(2,'APPID');P(70,1);P(0,'APPID');P(2,'ACAD');P(70,0);P(0,'ENDTAB');
  P(0,'ENDSEC');P(0,'SECTION');P(2,'BLOCKS');P(0,'ENDSEC');
  P(0,'SECTION');P(2,'ENTITIES');for(let i=0;i<ents.length;i++)out.push(ents[i]);P(0,'ENDSEC');P(0,'EOF');
  const txt=out.join('\r\n')+'\r\n';dxfOf.last=stat;return txt;}
