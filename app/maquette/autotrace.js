// autotrace.js — 18/12/2026 : DESSIN AUTOMATIQUE (essai) dans Tracé Concepteur — moteur pur, sans DOM.
// Ethan : « Il y avait l'option importer DXF et ça dessine seul ? sauf que quand on fait je ne peux pas modifier derrière, ça doit coexister, pas l'un ou l'autre :
// pouvoir tenter le dessin automatique, contrôler, et si c'est foiré tout enlever pour partir sur le dessin manuel, parce que je doute de la lecture de tous les DN. »
// DXF lu (ctx.dxf + ctx.an) + plan de fond (repère, calage) → lignes du Concepteur, en coordonnées du dessin :
//  · lecture du réseau par le moteur de l'import de l'appli (buildSite / buildSiteJBTP : zone principale, traits recollés, trous < 4 m pontés, antennes, blocs) ;
//  · aller et retour dessinés à part → UNE ligne au milieu (axe de la paire, comme une ligne tracée à la main), côté aller repris du plan ;
//  · 23/12 (Ethan : « ce que j'ai importé comme ça bug pas mal ») : les traits du plan sont REDRESSÉS avant tout (redresse.js) — un coude dessiné en arrondi = un seul
//    sommet, les retours en arrière et petits décrochés disparaissent, jamais deux coudes à moins de 1 m ; tubes dessinés en double trait → la ligne passe au milieu ;
//    bouts qui se suivent → une seule ligne ; bouts de moins de 1,5 m laissés ; chaque ligne sort avec son ÉCART au plan, et la liste de ce qui n'est pas repris ;
//  · traits du plan en arc (arrondis, arcs, polylignes serrées) → courbe cintrée quand le rayon le permet pour le DN (sinon des coudes, signalé) ;
//  · DN : chaque étiquette va à la ligne la plus proche (à moins de 6 m) — y compris une ligne déjà dessinée à la main, qu'on ne lui vole pas ;
//    lecture sûre, ou DOUTEUSE avec la raison (pas d'étiquette, étiquettes contradictoires, DN hors catalogue, étiquette partagée, réduction non dessinée…) ;
//  · coexistence : ce qui est déjà dessiné (à la main ou gardé) n'est pas refait ; une antenne dont la ligne mère est déjà dessinée s'y accroche.
import {buildSite,buildSiteJBTP} from '../src/dxfimport.js';
import {redresse,rdp,axeEntre,decale,decalages,accroche,arcEnCoudes,departNet} from './redresse.js';
import {polyLen,projOnPoly,offsetPoly,ptAt} from './traceur.js';
import {tfApply,tfNorm} from '../src/plans.js';

const D2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const angOf=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const normA=d=>{while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const r3=v=>Math.round(v*1000)/1000;
const f1=v=>(Math.round(v*10)/10).toLocaleString('fr-FR');
const dedupe=(P,tol)=>P.filter((p,i)=>i===0||D2(p,P[i-1])>tol);
const bbOf=(P,m)=>{let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;P.forEach(p=>{if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];});return [x0-m,y0-m,x1+m,y1+m];};
function projSeg(a,b,p){const vx=b[0]-a[0],vy=b[1]-a[1];const L2=vx*vx+vy*vy;let t=L2>1e-12?((p[0]-a[0])*vx+(p[1]-a[1])*vy)/L2:0;t=Math.max(0,Math.min(1,t));const x=a[0]+vx*t,y=a[1]+vy*t;return {d:Math.hypot(p[0]-x,p[1]-y),x,y,t};}
// index spatial de segments (découpés en morceaux de la taille d'une case : un long trait en diagonale ne remplit pas des milliers de cases)
function gridOf(items,cell=20){const g={G:new Map(),cell};gridAdd(g,items);return g;}
function gridAdd(g,items){const G=g.G,cell=g.cell;items.forEach(s=>{const L=D2(s.a,s.b);const n=Math.max(1,Math.ceil(L/cell));for(let k=0;k<n;k++){const a=[s.a[0]+(s.b[0]-s.a[0])*k/n,s.a[1]+(s.b[1]-s.a[1])*k/n],b=[s.a[0]+(s.b[0]-s.a[0])*(k+1)/n,s.a[1]+(s.b[1]-s.a[1])*(k+1)/n];const c={a,b,ref:s.ref,dir:s.dir};
    const i0=Math.floor(Math.min(a[0],b[0])/cell),i1=Math.floor(Math.max(a[0],b[0])/cell),j0=Math.floor(Math.min(a[1],b[1])/cell),j1=Math.floor(Math.max(a[1],b[1])/cell);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const key=i+':'+j;let arr=G.get(key);if(!arr)G.set(key,arr=[]);arr.push(c);}}});return g;}
function gridNear(g,p,r){const out=[];const seen=new Set();const c=g.cell;const i0=Math.floor((p[0]-r)/c),i1=Math.floor((p[0]+r)/c),j0=Math.floor((p[1]-r)/c),j1=Math.floor((p[1]+r)/c);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=g.G.get(i+':'+j);if(a)a.forEach(s=>{if(!seen.has(s)){seen.add(s);out.push(s);}});}return out;}
const segsOf=(P,ref)=>{const out=[];for(let i=1;i<P.length;i++)if(D2(P[i-1],P[i])>1e-9)out.push({a:P[i-1],b:P[i],ref,dir:angOf(P[i-1],P[i])});return out;};
function resample(P,step){const out=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];const L=D2(a,b);if(L<1e-9)continue;const dir=angOf(a,b);const n=Math.max(1,Math.round(L/step));for(let k=(out.length?1:0);k<=n;k++){const t=k/n;out.push({p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],dir});}}return out;}
// part d'une polyligne qui longe déjà d'autres traits (à tol près), et qui la longe le plus
function coverOf(P,grids,tol){const S=resample(P,2);let hit=0;const by=new Map();S.forEach(s=>{let best=null;grids.forEach(g=>gridNear(g,s.p,tol).forEach(c=>{if(Math.abs(Math.cos(c.dir-s.dir))<0.85)return;const pr=projSeg(c.a,c.b,s.p);if(pr.d<=tol&&(!best||pr.d<best.d))best={d:pr.d,ref:c.ref};}));if(best){hit++;by.set(best.ref,(by.get(best.ref)||0)+1);}});
  let top=null,tn=0;by.forEach((n,r)=>{if(n>tn){tn=n;top=r;}});return {frac:S.length?hit/S.length:0,m:hit*2,top};}

/* ── 1) le DXF allégé, en mètres : traits des calques du réseau (arrondis et arcs développés), blocs utiles (tés, vannes, réductions, regards, pièces JBTP) ── */
function bulgeExpand(pts,closed){const n=pts.length;if(!pts.some(p=>p[2]))return (closed&&n>2?pts.concat([pts[0]]):pts).map(p=>[p[0],p[1]]);
  const out=[];const last=closed?n:n-1;
  for(let i=0;i<last;i++){const p=pts[i],q=pts[(i+1)%n];out.push([p[0],p[1]]);const b=p[2]||0;if(!b)continue;
    const th=4*Math.atan(b);const dx=q[0]-p[0],dy=q[1]-p[1];const d=Math.hypot(dx,dy);if(d<1e-9)continue;
    const r=d/(2*Math.sin(Math.abs(th)/2));const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;const h=Math.sqrt(Math.max(0,r*r-d*d/4))*(th>0?1:-1)*(Math.abs(th)>Math.PI?-1:1);
    const cx=mx-dy/d*h,cy=my+dx/d*h;const a0=Math.atan2(p[1]-cy,p[0]-cx);const k=Math.max(2,Math.ceil(Math.abs(th)/(Math.PI/36)));
    for(let j=1;j<k;j++){const a=a0+th*j/k;out.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}}
  const e=closed?pts[0]:pts[n-1];out.push([e[0],e[1]]);return out;}
function arcPts(cx,cy,r,d0,d1){let s=d0*Math.PI/180,e=d1*Math.PI/180;while(e<=s)e+=2*Math.PI;const sw=e-s;const n=Math.max(2,Math.ceil(sw/(Math.PI/36)));const out=[];for(let i=0;i<=n;i++){const a=s+sw*i/n;out.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}return out;}
const INS_UTILE=/t[ée]s?\b|tee|r[ée]duc|vanne|valve|purge|vidange|coude|regard|noeud|nœud|aller|retour|pr[ée]sentation|manchon|soudure|DN\s*\d/i;
export function miniDxf(dxf,axisSet,f){const ents=[];
  for(const e of dxf.ents){const t=e.type;
    if(axisSet.has(e.layer)){
      if((t==='LWPOLYLINE'||t==='POLYLINE'||t==='LINE')&&e.pts&&e.pts.length>=2){const closed=t==='LWPOLYLINE'&&((e.flags||0)&1);const P=t==='LWPOLYLINE'?bulgeExpand(e.pts,closed):e.pts.map(p=>[p[0],p[1]]);ents.push({type:'LWPOLYLINE',layer:e.layer,pts:P.map(p=>[p[0]*f,p[1]*f])});continue;}
      if(t==='ARC'&&isFinite(e.x)&&e.r>0){ents.push({type:'LWPOLYLINE',layer:e.layer,pts:arcPts(e.x*f,e.y*f,e.r*f,e.rot||0,e.rot2===undefined?360:e.rot2)});continue;}}
    if(t==='INSERT'&&isFinite(e.x)&&INS_UTILE.test((e.layer||'')+' '+(e.name||''))){ents.push(f===1?e:{...e,x:e.x*f,y:e.y*f,sx:(e.sx||1)*f,sy:(e.sy||1)*f});}}
  return {ents,blocks:dxf.blocks||{},layersCount:dxf.layersCount||{},layerDefs:dxf.layerDefs||{},truncated:[],units:1};}

/* ── candidats « calques du réseau » proposés dans la fenêtre ── */
export function autoCandidates(ctx){const an=ctx.an||{};const jbtp=an.profile==='jbtp';
  let rows=(an.axisCandidates||[]).filter(c=>c.nPoly>0).map(c=>({layer:c.layer,role:c.role,n:c.nPoly,checked:!!c.checked,dup:c.dup||null}));const guessed=rows.length>0;
  /* 23/12 : aucun calque « réseau » coché, mais deux calques jumeaux ALLER / RETOUR (le DXF sorti de Tracé, ou un nommage maison) : ce sont eux */
  if(!jbtp&&!rows.some(r=>r.checked)){const all=Object.keys(an.L||{}).map(l=>{const o=an.L[l]||{};return {layer:l,n:(o.LWPOLYLINE||0)+(o.LINE||0)+(o.POLYLINE||0)};}).filter(r=>r.n>0);const cle=l=>l.toUpperCase().replace(/ALLER|RETOUR/,'#');const A=all.filter(r=>/aller/i.test(r.layer)&&!/retour/i.test(r.layer)&&!/exist|abandon|d[ée]mol|texte|cote/i.test(r.layer)).sort((a,b)=>b.n-a.n);
    for(const a of A){const r=all.find(x=>/retour/i.test(x.layer)&&cle(x.layer)===cle(a.layer));if(!r)continue;const R=[{layer:a.layer,role:'A',n:a.n,checked:true,dup:null},{layer:r.layer,role:'R',n:r.n,checked:true,dup:null}];rows=R.concat(rows.filter(x=>x.layer!==a.layer&&x.layer!==r.layer));return {jbtp,rows,guessed:true,labels:(an.dnTexts||[]).length,dnSet:an.dnSet||[]};}}
  if(!rows.length)rows=Object.keys(an.L||{}).map(l=>{const o=an.L[l]||{};const n=(o.LWPOLYLINE||0)+(o.LINE||0)+(o.POLYLINE||0)+(o.ARC||0);return {layer:l,role:/retour/i.test(l)?'R':/aller/i.test(l)?'A':'S',n,checked:false};}).filter(r=>r.n>0).sort((a,b)=>b.n-a.n).slice(0,60);
  return {jbtp,rows,guessed,labels:(an.dnTexts||[]).length,dnSet:an.dnSet||[]};}

/* ── 2) aller + retour dessinés à part → axe de la paire (coude par coude, redresse.js) ── */
const latOf=(p,dir,q)=>(q[0]-p[0])*-Math.sin(dir)+(q[1]-p[1])*Math.cos(dir); // décalage signé de q vu de p, sens dir (+ à gauche)
const mediane=v=>{const s=v.slice().sort((a,b)=>a-b);return s[Math.floor(s.length/2)];};
function pairAR(LA,LR,rep){const DMAX=2.0;const out=[];const usedR=new Map(),rTo=new Map();
  const gR=gridOf([].concat(...LR.map(r=>segsOf(r.pts,r))),10);
  const nearR=(p,dir)=>{let best=null;gridNear(gR,p,DMAX).forEach(c=>{if(dir!==null&&Math.abs(Math.cos(c.dir-dir))<0.8)return;const pr=projSeg(c.a,c.b,p);if(pr.d<=DMAX&&(!best||pr.d<best.d))best={d:pr.d,q:[pr.x,pr.y],r:c.ref,s:dir===null?1:Math.cos(c.dir-dir)};});return best;};
  LA.forEach(a=>{const P=a.pts;const S=resample(P,1);let hit=0;const cov=new Map(),sens=new Map();S.forEach(s=>{const b=nearR(s.p,s.dir);if(b){hit++;cov.set(b.r,(cov.get(b.r)||0)+1);sens.set(b.r,(sens.get(b.r)||0)+b.s);}});
    if(!S.length||hit<0.5*S.length){out.push({key:'A:'+a.id,pts:P.map(p=>p.slice()),parentKey:a.parent?'A:'+a.parent:null,sp:a.sp.slice(),why:['aller dessiné sans retour à côté : la ligne suit l\'aller'],info:[],aRef:null,src:[a.brut]});rep.alone++;return;}
    cov.forEach((v,r)=>{usedR.set(r,(usedR.get(r)||0)+v);const k=rTo.get(r);if(!k||k.n<v)rTo.set(r,{key:'A:'+a.id,n:v});});
    const demi=decalages(P,(p,dir)=>{const b=nearR(p,dir);return b?[latOf(p,dir,b.q)/2]:null;},v=>v[0]);const Rs=[...cov.keys()];
    const pts=axeEntre(P,Rs.map(r=>sens.get(r)<0?r.pts.slice().reverse():r.pts),demi); /* retour tracé dans l'autre sens : remis dans celui de l'aller */
    out.push({key:'A:'+a.id,pts,parentKey:a.parent?'A:'+a.parent:null,sp:a.sp.slice(),why:[],info:['aller et retour dessinés à part : la ligne passe entre les deux'],aRef:S.filter((s,i)=>i%3===1).map(s=>s.p).slice(0,60),src:[a.brut,...Rs.map(r=>r.brut)]});rep.pairs++;});
  LR.forEach(r=>{const L=polyLen(r.pts);const c=usedR.get(r)||0;const partner=rTo.get(r);
    if(c>=0.5*L){if(partner){const ax=out.find(x=>x.key===partner.key);if(ax)ax.sp.push(...r.sp);}return;} // retour apparié : ses blocs (vannes, réductions côté retour) vont à l'axe
    out.push({key:'R:'+r.id,pts:r.pts.map(p=>p.slice()),parentKey:r.parent?'R:'+r.parent:null,sp:r.sp.slice(),why:['retour dessiné sans aller à côté : la ligne suit le retour'],info:[],aRef:null,src:[r.brut]});rep.alone++;});
  // un retour apparié qui était la ligne mère d'un retour seul : l'antenne s'accroche à l'axe qui l'a pris
  out.forEach(x=>{if(x.parentKey&&x.parentKey.startsWith('R:')&&!out.some(y=>y.key===x.parentKey)){const rp=LR.find(r=>'R:'+r.id===x.parentKey);const t=rp&&rTo.get(rp);if(t)x.parentKey=t.key;}});
  return out;}
/* tubes dessinés en double trait (ou aller et retour sur le même calque) : la ligne gardée est recentrée entre ses traits */
function recentre(x){const g=gridOf([].concat(...x.comp.map(P=>segsOf(P,1))),10);let w=0;const off=decalages(x.pts,(p,dir)=>{const v=[0];gridNear(g,p,1.3).forEach(c=>{if(Math.abs(Math.cos(c.dir-dir))<0.9)return;const pr=projSeg(c.a,c.b,p);if(pr.d<=1.25&&pr.d>0.02)v.push(latOf(p,dir,[pr.x,pr.y]));});return v.length>1?v:null;},v=>{const a=Math.min(...v),b=Math.max(...v);w=Math.max(w,b-a);return (a+b)/2;});
  if(!off.some(o=>Math.abs(o)>0.01))return;x.pts=decale(x.pts,off);x.info.push(`${x.comp.length+1} traits côte à côte dans le plan (tubes en double trait, ou aller et retour ensemble) : la ligne passe au milieu`);}
/* 23/12 : tube dessiné par ses deux bords (ou aller et retour sur le même calque) : traits de même longueur, côte à côte à moins de 1,25 m, bouts voisins → un seul trait, au milieu.
   Avant la lecture du réseau : sinon les bouts voisins sont pris pour le même point et le trait repart en sens inverse */
function doublesTraits(ents,rep){const L=ents.map((e,i)=>({e,i,len:e.type==='LWPOLYLINE'?polyLen(e.pts):0})).filter(m=>m.len>0.4);if(L.length<2)return ents;const c=1.3,G=new Map();const cle=p=>Math.floor(p[0]/c)+':'+Math.floor(p[1]/c);
  L.forEach(m=>{[m.e.pts[0],m.e.pts[m.e.pts.length-1]].forEach(p=>{const k=cle(p);if(!G.has(k))G.set(k,[]);G.get(k).push(m);});});
  const pres=p=>{const o=new Set();const x=Math.floor(p[0]/c),y=Math.floor(p[1]/c);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)(G.get((x+i)+':'+(y+j))||[]).forEach(m=>o.add(m));return o;};
  const jete=new Set();const out=new Map();L.slice().sort((a,b)=>b.len-a.len).forEach(m=>{if(jete.has(m.i)||out.has(m.i))return;const P=m.e.pts,a=P[0],b=P[P.length-1];const fam=[];pres(a).forEach(n=>{if(n===m||jete.has(n.i)||out.has(n.i)||n.e.layer!==m.e.layer||Math.abs(n.len-m.len)>Math.max(1.6,0.06*m.len))return;const Q=n.e.pts,q0=Q[0],q1=Q[Q.length-1];const s=D2(q0,a)<=c&&D2(q1,b)<=c,r=D2(q1,a)<=c&&D2(q0,b)<=c;if(!s&&!r)return;if(m.len<3&&Math.min(D2(q0,a),D2(q1,a))>0.6*m.len)return;
      const S=resample(Q,Math.max(0.5,n.len/8));if(S.every(z=>projOnPoly(P,z.p).d<=1.25))fam.push(n);});
    if(!fam.length)return;fam.forEach(n=>jete.add(n.i));const x={pts:P.map(p=>p.slice()),comp:fam.map(n=>n.e.pts),info:[]};recentre(x);out.set(m.i,{...m.e,pts:x.pts});rep.doubles=(rep.doubles||0)+fam.length;});
  if(!out.size)return ents;return ents.map((e,i)=>out.get(i)||e).filter((e,i)=>!jete.has(i));}
/* bouts qui se suivent (et rien d'autre à cet endroit) → une seule ligne */
function recolle(axes,gone,rep){let go=true,guard=0;const RJ=1.2;while(go&&guard++<800){go=false;
    const E=[];axes.forEach(x=>{E.push({x,e:0,p:x.pts[0]},{x,e:1,p:x.pts[x.pts.length-1]});});
    for(let i=0;i<E.length&&!go;i++)for(let j=i+1;j<E.length;j++){const u=E[i],v=E[j];if(u.x===v.x||D2(u.p,v.p)>RJ)continue;const mid=[(u.p[0]+v.p[0])/2,(u.p[1]+v.p[1])/2];
        if(E.some(w=>w!==u&&w!==v&&D2(w.p,mid)<=RJ))continue;if(axes.some(y=>y!==u.x&&y!==v.x&&projOnPoly(y.pts,mid).d<=0.9))continue;
        const A=u.x,B=v.x;const dir=(P,e)=>e?angOf(P[P.length-2],P[P.length-1]):angOf(P[1],P[0]);const t=Math.abs(normA(dir(A.pts,u.e)-(dir(B.pts,v.e)+Math.PI)));if(t>100*Math.PI/180)continue;
        /* la ligne qui a une mère garde son départ : elle passe devant */let a=A,ae=u.e,b=B,be=v.e;if(b.parentKey&&be===1&&!(a.parentKey&&ae===1)){a=B;ae=v.e;b=A;be=u.e;}
        const Pa=ae?a.pts:a.pts.slice().reverse(),Pb=be?b.pts.slice().reverse():b.pts;const lat=Math.abs(latOf(Pa[Pa.length-1],angOf(Pa[Pa.length-2],Pa[Pa.length-1]),Pb[0]));
        a.pts=t<20*Math.PI/180&&lat<0.35?Pa.slice(0,-1).concat([mid],Pb.slice(1)):Pa.concat(D2(Pa[Pa.length-1],Pb[0])>0.05?Pb:Pb.slice(1));if(!ae)a.parentKey=a.parentKey&&a.parentKey===b.key?null:(b.parentKey&&be===1?b.parentKey:a.parentKey);
        if(a.parentKey===b.key)a.parentKey=null;a.sp=a.sp.concat(b.sp);a.why=[...new Set(a.why.concat(b.why))];a.info=[...new Set(a.info.concat(b.info))];a.aRef=a.aRef||b.aRef;a.src=(a.src||[]).concat(b.src||[]);
        gone.set(b.key,{x:a});axes.splice(axes.indexOf(b),1);rep.colles++;go=true;break;}}}
/* l'aller s'interrompt quelques mètres mais le retour continue (ou l'inverse) : le trait qui continue dit par où passe la ligne → les deux morceaux n'en font qu'un */
const troncon=(P,m0,m1)=>{const r=m1<m0;const a=Math.min(m0,m1),b=Math.max(m0,m1);const o=[];let d=0;const A=ptAt(P,a),B=ptAt(P,b);o.push([A.x,A.y]);for(let i=1;i<P.length;i++){d+=D2(P[i-1],P[i]);if(d>a+0.02&&d<b-0.02)o.push(P[i].slice());}o.push([B.x,B.y]);return r?o.reverse():o;};
function enjambe(axes,traits,gone,rep){let go=true,guard=0;while(go&&guard++<400){go=false;const E=[];axes.forEach(x=>{E.push({x,e:0,p:x.pts[0]},{x,e:1,p:x.pts[x.pts.length-1]});});
    for(let i=0;i<E.length&&!go;i++)for(let j=i+1;j<E.length&&!go;j++){const u=E[i],v=E[j];const d=D2(u.p,v.p);if(u.x===v.x||d>15||d<0.05)continue;if((u.x.parentKey&&u.e===0)||(v.x.parentKey&&v.e===0))continue;
        for(const T of traits){const bb=T.bb;if(u.p[0]<bb[0]||u.p[0]>bb[2]||u.p[1]<bb[1]||u.p[1]>bb[3]||v.p[0]<bb[0]||v.p[0]>bb[2]||v.p[1]<bb[1]||v.p[1]>bb[3])continue;const a=projOnPoly(T.pts,u.p),b=projOnPoly(T.pts,v.p);if(a.d>1.3||b.d>1.3||Math.abs(a.m-b.m)>d*1.6+1||Math.abs(a.m-b.m)<0.3)continue;
          const Q=troncon(T.pts,a.m,b.m);const mid=Q[Q.length>>1];if(axes.some(y=>y!==u.x&&y!==v.x&&projOnPoly(y.pts,Q.length>2?mid:[(Q[0][0]+Q[1][0])/2,(Q[0][1]+Q[1][1])/2]).d<=0.9))continue;
          /* le trait doit vraiment sortir de l'un pour entrer dans l'autre : rien des deux lignes ne longe déjà ce morceau */const mm=ptAt(T.pts,(a.m+b.m)/2);if([u.x,v.x].some(y=>projOnPoly(y.pts,[mm.x,mm.y]).d<Math.min(0.9,Math.abs(a.m-b.m)*0.3)))continue;
          const du=[u.p[0]-Q[0][0],u.p[1]-Q[0][1]],dv=[v.p[0]-Q[Q.length-1][0],v.p[1]-Q[Q.length-1][1]];const pont=Q.slice(1,-1).map((p,k)=>{const f=(k+1)/(Q.length-1);return [p[0]+du[0]*(1-f)+dv[0]*f,p[1]+du[1]*(1-f)+dv[1]*f];});
          const A=u.x,B=v.x;const Pa=u.e?A.pts:A.pts.slice().reverse(),Pb=v.e?B.pts.slice().reverse():B.pts;A.pts=Pa.concat(pont,Pb);if(!u.e&&A.parentKey)A.parentKey=null;if(!A.parentKey&&B.parentKey&&v.e===1){A.pts.reverse();A.parentKey=B.parentKey;}
          A.sp=A.sp.concat(B.sp);A.why=[...new Set(A.why.concat(B.why))];A.info=[...new Set(A.info.concat(B.info,[`trait interrompu sur ${f1(d)} m : la ligne continue le long de l'autre conduite`]))];A.aRef=A.aRef||B.aRef;A.src=(A.src||[]).concat(B.src||[]);gone.set(B.key,{x:A});axes.splice(axes.indexOf(B),1);rep.colles++;go=true;break;}}}}
/* une ligne sans mère dont le bout touche une autre ligne (à 1,5 m), ou dont UNE des deux conduites va jusqu'à l'autre ligne (l'autre s'arrête au té) : antenne de cette ligne */
function rattache(axes,rep){axes.slice().sort((a,b)=>polyLen(a.pts)-polyLen(b.pts)).forEach(x=>{if(x.parentKey)return;let best=null;const autres=axes.filter(y=>y!==x&&y.parentKey!==x.key);
    const interieur=(y,p,tol)=>{const pr=projOnPoly(y.pts,p);const L=polyLen(y.pts);return pr.d<=tol&&pr.m>0.8&&pr.m<L-0.8?pr:null;};
    [0,1].forEach(e=>{const p=e?x.pts[x.pts.length-1]:x.pts[0];autres.forEach(y=>{const pr=interieur(y,p,1.5);if(pr&&(!best||pr.d<best.s))best={s:pr.d,e,y,Q:[]};});
      (x.src||[]).forEach(T0=>{const T=redresse(T0).pts;if(T.length<2)return;const a=projOnPoly(T,p);if(a.d>1.3)return;const LT=polyLen(T);[0,LT].forEach(m=>{const d=Math.abs(m-a.m);if(d<0.6||d>8)return;const Q=troncon(T,a.m,m);const mm=ptAt(T,(a.m+m)/2);if(projOnPoly(x.pts,[mm.x,mm.y]).d<Math.min(0.5,d*0.3))return;const E=Q[Q.length-1];autres.forEach(y=>{const pr=interieur(y,E,1.2);if(pr&&(!best||pr.d+d<best.s))best={s:pr.d+d,e,y,Q};});});});});
    if(!best)return;let P=best.e?x.pts.slice():x.pts.slice().reverse();const p=P[P.length-1];if(best.Q.length){const du=[p[0]-best.Q[0][0],p[1]-best.Q[0][1]];best.Q.slice(1).forEach((q,k,Z)=>{const f=1-(k+1)/Z.length;P.push([q[0]+du[0]*f,q[1]+du[1]*f]);});rep.prolonges=(rep.prolonges||0)+1;}
    x.pts=P.reverse();x.parentKey=best.y.key;});}

/* ── 3) droits + coudes (redresse.js), arcs de grand rayon repérés ── */
export function simplifyArcs(P0,tol=0.35){const r=redresse(P0,{tol});return {pts:r.pts,arcs:r.arcs};}
const revX=x=>{const n=x.pts.length;x.pts.reverse();x.arcs=(x.arcs||[]).map(c=>({...c,a:n-1-c.b,b:n-1-c.a}));}; // ligne retournée : ses arcs suivent
const pkOf=(P,i)=>{let d=0;for(let k=1;k<=i&&k<P.length;k++)d+=D2(P[k-1],P[k]);return d;};

/* ── DN au catalogue ── */
export function nearestDn(v,dns){if(!dns||!dns.length||dns.includes(v))return v;let b=dns[0];dns.forEach(d=>{if(Math.abs(d-v)<Math.abs(b-v)||(Math.abs(d-v)===Math.abs(b-v)&&d>b))b=d;});return b;}
/* étiquettes DN le long d'une ligne → zones (la lecture la plus simple : une étiquette isolée qui contredit ses voisines ne fait pas une réduction) */
export function zonesDn(labs){const n=labs.length;if(!n)return {runs:[],ign:[]};const K=[...new Set(labs.map(q=>q.dn))];const W=q=>(q.d<=3?1:0.6)*(q.amb?0.5:1);const CH=0.9;
  let C=K.map(k=>labs[0].dn===k?0:W(labs[0]));const B=[];for(let i=1;i<n;i++){const N=[],b=[];const mi=C.reduce((q,v,k)=>v<C[q]-1e-9?k:q,0);K.forEach((k,j)=>{const garde=C[j],change=C[mi]+CH;const from=garde<=change+1e-9?j:mi;b.push(from);N.push(Math.min(garde,change)+(labs[i].dn===k?0:W(labs[i])));});C=N;B.push(b);}
  let j=C.reduce((q,v,k)=>v<C[q]-1e-9?k:q,0);const S=new Array(n);for(let i=n-1;i>=0;i--){S[i]=j;if(i>0)j=B[i-1][j];}
  const runs=[],ign=[];labs.forEach((q,i)=>{const dn=K[S[i]];let r=runs[runs.length-1];if(!r||r.dn!==dn){if(q.dn!==dn){ign.push(q);return;}runs.push(r={dn,m0:q.m,m1:q.m,n:0,dmin:q.d});}if(q.dn===dn){r.m1=q.m;r.n++;r.dmin=Math.min(r.dmin,q.d);}else ign.push(q);});
  /* une courte bande d'un autre DN entre deux fois le même (les étiquettes d'une antenne au droit de son té), ou une étiquette seule quand il y en a beaucoup : pas une réduction */
  let go=true;while(go&&runs.length>1){go=false;for(let i=0;i<runs.length;i++){const r=runs[i],a=runs[i-1],b=runs[i+1];const faible=a&&b&&a.dn===b.dn&&(r.m1-r.m0<45)&&r.n<=0.5*Math.min(a.n,b.n)+1;const seul=r.n===1&&n>=8&&runs.length>2;if(!faible&&!seul)continue;
      labs.forEach(q=>{if(q.dn===r.dn&&q.m>=r.m0-1e-6&&q.m<=r.m1+1e-6&&!ign.includes(q))ign.push(q);});runs.splice(i,1);if(a&&b&&a.dn===b.dn){a.m1=b.m1;a.n+=b.n;a.dmin=Math.min(a.dmin,b.dmin);runs.splice(runs.indexOf(b),1);}go=true;break;}}
  return {runs,ign};}
const dnAtLine=(dn0,reds,m)=>{let d=dn0;reds.slice().sort((a,b)=>a.m-b.m).forEach(r=>{if(m>r.m+1e-6)d=r.dn2;});return d;};

/* ── comparer avec le plan ── */
// écart entre la ligne et SES traits du plan (milieu de l'aller et du retour quand il y en a deux) ; hors = longueur sans rien du plan dessous
export function ecartLigne(P,src){if(!src||!src.length||!P||P.length<2)return null;const g=gridOf([].concat(...src.map(Q=>segsOf(Q,1))),8);const S=resample(P,1);let demi=[];const v=[];let acc=0,prev=null;
  S.forEach(s=>{acc+=prev?D2(prev,s.p):0;prev=s.p;let mn=null,mx=null,near=null;gridNear(g,s.p,6).forEach(c=>{const pr=projSeg(c.a,c.b,s.p);if(pr.d>6)return;if(near===null||pr.d<near)near=pr.d;if(Math.abs(Math.cos(c.dir-s.dir))<0.97||pr.d>1.6)return;const q=latOf(s.p,s.dir,[pr.x,pr.y]);if(mn===null||q<mn)mn=q;if(mx===null||q>mx)mx=q;});if(mn!==null)demi.push((mx-mn)/2);v.push({m:acc,near,c:mn===null?null:Math.abs((mn+mx)/2)});});
  const h=demi.length?mediane(demi):0;let max=0,m=0,s=0,k=0,hors=0;v.forEach(q=>{if(q.near===null){hors++;return;}const e=q.c!==null?Math.min(q.c,Math.max(0,q.near-h)+0.02+q.c*0.5):Math.max(0,q.near-h);k++;s+=e;if(e>max){max=e;m=q.m;}});
  return {max:Math.round(max*100)/100,m:Math.round(m*10)/10,moy:k?Math.round(s/k*100)/100:null,hors:Math.round(hors)};}
// traits du plan que rien ne reprend (≥ 3 m) : l'aller et le retour d'un même bout ne comptent qu'une fois
export function oublisPlan(plan,lines,tol=1.4){const g=gridOf([].concat(...lines.map(P=>segsOf(P,1))),20);const out=[];plan.forEach(P=>{const S=resample(P,1);let run=null;const fin=()=>{if(run&&run.length>=4&&D2(run[0],run[run.length-1])>=2.5)out.push({pts:run,len:polyLen(run)});run=null;};
    S.forEach(s=>{const ok=gridNear(g,s.p,tol).some(c=>projSeg(c.a,c.b,s.p).d<=tol);if(ok)fin();else(run=run||[]).push(s.p);});fin();});
  out.sort((a,b)=>b.len-a.len);const keep=[];out.forEach(o=>{const S=resample(o.pts,1);const vu=keep.some(k=>{const n=S.filter(s=>projOnPoly(k.pts,s.p).d<=2).length;return n>=0.7*S.length;});if(!vu)keep.push(o);});
  return keep.map(o=>({len:Math.round(o.len*10)/10,pts:redresse(o.pts).pts.map(p=>[r3(p[0]),r3(p[1])])}));}

/* ══ le dessin automatique ══
   opts : {ctx:{dxf,an}, plan:{origin,transform}, units (facteur vers les mètres du fond), layers:[{layer,role}], jbtp, dns:[DN du catalogue], defaultDn, rmin:dn→m (rayon mini de cintrage),
           existing:[{id,name,pts,dn,specials}] (lignes déjà là, jamais touchées), view:[x0,y0,x1,y1]|null (seulement ce qui est à l'écran), catLabel}
   → {lines:[{key,pts,dn,inv,parent:{key|id,m,side}|null,reducers:[{m,dn2}],valves:[{m}],purges:[{m,kind}],courbes:[{m0,m1,R}],why:[],dnWhy:[],info:[],len}], rep} */
export function autoTrace(o){const t0=Date.now();const {dxf,an}=o.ctx;const f=+o.units||(dxf.units===4?0.001:dxf.units===5?0.01:1); /* facteur vers les mètres : celui du fond (plan.report.units), sinon $INSUNITS 4 = mm, 5 = cm */const jbtp=!!o.jbtp;const dns=(o.dns||[]).map(Number).sort((a,b)=>a-b);const defDn=+o.defaultDn||100;
  const rep={profile:jbtp?'jbtp':'axes',labels:0,labelsUsed:0,labelsManual:0,skipped:0,skippedM:0,partial:0,pairs:0,alone:0,colles:0,petits:0,petitsM:0,view:!!o.view,offView:0,warnings:[],plan:[],oublis:[],ms:0};
  // 1) lecture
  const axis={A:new Set(),R:new Set(),S:new Set()};(o.layers||[]).forEach(r=>axis[r.role==='A'?'A':r.role==='R'?'R':'S'].add(r.layer));
  const TF=tfNorm(o.plan.transform);const kf=TF.k>0?TF.k:1;const g=f*kf; /* plan calé avec une échelle (DXF sans unité, 📏) : la lecture se fait en vrais mètres */
  const mini=miniDxf(dxf,new Set([...axis.A,...axis.R,...axis.S]),g);
  const an2={...an,dnTexts:(an.dnTexts||[]).map(t=>({...t,x:t.x*g,y:t.y*g}))};
  if(!jbtp)mini.ents=doublesTraits(mini.ents,rep);if(rep.doubles)rep.warnings.push(`${rep.doubles} trait${rep.doubles>1?'s':''} double${rep.doubles>1?'s':''} (bords d'un même tube, ou aller et retour ensemble) : la ligne passe au milieu`);
  let site;
  if(jbtp)site=buildSiteJBTP(mini,an2,{tol:1.3,closeGaps:true,defaultDn:defDn});
  else{if(!axis.A.size&&!axis.R.size&&!axis.S.size)return {lines:[],rep:{...rep,warnings:['Aucun calque du réseau coché.']}};
    site=buildSite(mini,an2,{...(an.roles||{}),axesA:[...axis.A],axesR:[...axis.R],axes:[...axis.S]},{ruler:0,defaultDn:defDn});}
  (site.warnings||[]).forEach(w=>{if(/à l'écart|interruption|pièces dessinées dans une autre zone|écarts entre pièces|isolé/i.test(w))rep.warnings.push(w.replace(/\s*—\s*à vérifier\.?$/,'').replace(/ — le moteur.*$/,''));});
  // 2) coordonnées du dessin du Concepteur : repère du plan (origine) puis son calage (déplacement, rotation, échelle)
  const po0=o.plan.origin||{x0:site.origin.x0/kf,y1:site.origin.y1/kf},po={x0:po0.x0*kf,y1:po0.y1*kf},so=site.origin,T1={...TF,k:1};
  const W=p=>tfApply(T1,[p[0]+so.x0-po.x0,p[1]+(po.y1-so.y1)]);const Wr=p=>tfApply(T1,[p[0]-po.x0,po.y1-p[1]]);
  const raw=(site.lines||[]).map(l=>{let P=[];const sp=[];
      if(jbtp){l.els.forEach((e,i)=>e.axis[0].forEach((q,k)=>{if(i&&k===0)return;P.push(q);}));l.els.forEach(e=>{if(e.kind==='reducer'){const a=e.axis[0][0],b=e.axis[0][e.axis[0].length-1];sp.push({type:'reducer',p:W([(a[0]+b[0])/2,(a[1]+b[1])/2]),dn2:e.dn2||null,block:true});}});}
      else{P=l.pts;(l.specials||[]).forEach(s=>{if(s.type==='tee'||(s.type==='reducer'&&s.implied))return;const q=ptAt(l.pts,s.m);const X=W([q.x,q.y]);if(s.type==='reducer')sp.push({type:'reducer',p:X,dn1:s.dn1||null,dn2:s.dn2||null,block:true});else if(s.type==='valve')sp.push({type:s.sub==='purge'?(/vidange/i.test(s.block||'')?'vidange':'purge'):'valve',p:X});});}
      const brut=dedupe(P.map(W),0.01);return {id:l.id,cond:l.cond||null,parent:l.parent||null,brut,pts:brut,sp};}).filter(l=>l.brut.length>=2&&polyLen(l.brut)>=0.5);
  /* 23/12 : droits + vrais coudes AVANT d'apparier (redresse.js) */raw.forEach(l=>{l.pts=redresse(l.brut).pts;});
  // 3) axes : paires aller / retour, ou les traits tels quels (axe unique, ou un seul des deux tracés coché)
  let axes;const hasA=raw.some(l=>l.cond==='A'),hasR=raw.some(l=>l.cond==='R');
  if(hasA&&hasR)axes=pairAR(raw.filter(l=>l.cond==='A'),raw.filter(l=>l.cond==='R'),rep).concat(raw.filter(l=>!l.cond).map(l=>({key:'S:'+l.id,pts:l.pts,parentKey:l.parent?'S:'+l.parent:null,sp:l.sp,why:[],info:[],aRef:null,src:[l.brut]})));
  else axes=raw.map(l=>({key:(l.cond||'S')+':'+l.id,pts:l.pts,parentKey:l.parent?(l.cond||'S')+':'+l.parent:null,sp:l.sp,why:[],info:l.cond==='A'?['tracé de l\'aller seul : la ligne le suit']:l.cond==='R'?['tracé du retour seul : la ligne le suit']:[],aRef:null,src:[l.brut]}));
  // 4) déjà dessiné (à la main, gardé, ou en double dans le plan) : pas refait
  const exist=(o.existing||[]).filter(e=>e&&e.pts&&e.pts.length>=2);
  const gE=gridOf([].concat(...exist.map(e=>segsOf(e.pts,{e}))),20);const gK=gridOf([],20);const kept=[];const gone=new Map();
  axes.sort((a,b)=>polyLen(b.pts)-polyLen(a.pts)).forEach(x=>{const L=polyLen(x.pts);const cv=coverOf(x.pts,[gE,gK],1.2);
    if(cv.frac>=0.7){gone.set(x.key,cv.top);if(cv.top&&cv.top.e)rep.skippedM++;else{rep.skipped++;const k=cv.top&&cv.top.x;if(k&&k.key[0]==='S'&&x.key[0]==='S'){(k.comp=k.comp||[]).push(x.pts);k.src=(k.src||[]).concat(x.src||[]);}}return;}
    if(cv.frac>=0.25&&cv.m>=4){const t=cv.top;x.why.push(`longe ${t&&t.e?'« '+t.e.name+' » (déjà dessinée)':'une autre ligne du plan'} sur ${Math.round(cv.m)} m : doublon possible`);rep.partial++;}
    kept.push(x);gridAdd(gK,segsOf(x.pts,{x}));});
  axes=kept;axes.forEach(x=>{if(x.comp)recentre(x);});recolle(axes,gone,rep);enjambe(axes,raw.map(l=>({pts:l.pts,bb:bbOf(l.pts,2)})),gone,rep);recolle(axes,gone,rep);rattache(axes,rep);
  /* bouts de moins de 1,5 m (moitiés de pièces, amorces de tés) : laissés */axes=axes.filter(x=>{const L=polyLen(x.pts);if(L>=1.5)return true;rep.petits++;rep.petitsM+=L;return false;});
  // 5) seulement ce qui est à l'écran
  if(o.view){const [vx0,vy0,vx1,vy1]=o.view;const n0=axes.length;axes=axes.filter(x=>x.pts.some(p=>p[0]>=vx0&&p[0]<=vx1&&p[1]>=vy0&&p[1]<=vy1));rep.offView=n0-axes.length;}
  // 6) règle du chef + arcs (une 2e passe : l'axe d'une paire, une ligne recollée)
  axes.forEach(x=>{const r=redresse(x.pts);x.pts=r.pts;x.arcs=r.arcs;});
  // 7) lignes mères : axe gardé, sinon la ligne qui l'a remplacé (déjà dessinée), sinon une ligne déjà là sous le départ ; départ recalé SUR la ligne mère
  const byKey=new Map(axes.map(x=>[x.key,x]));
  const parentOf=x=>{if(!x.parentKey)return null;if(byKey.has(x.parentKey))return {x:byKey.get(x.parentKey)};const g=gone.get(x.parentKey);if(g&&g.e)return {e:g.e};if(g&&g.x&&byKey.has(g.x.key))return {x:g.x};return null;}; // mère gardée, sinon la ligne qui l'a remplacée (déjà dessinée, ou son double)
  const ord=[];const done=new Set();let guard=0;while(ord.length<axes.length&&guard++<axes.length+5){axes.forEach(x=>{if(done.has(x.key))return;const p=parentOf(x);if(!p||!p.x||done.has(p.x.key)||!byKey.has(p.x.key)||p.x===x){ord.push(x);done.add(x.key);}});}
  axes.forEach(x=>{if(!done.has(x.key)){ord.push(x);done.add(x.key);}});
  ord.forEach(x=>{let p=parentOf(x);if(p&&p.x===x)p=null;
    const tryOn=(pts,ref)=>{const pr=projOnPoly(pts,x.pts[0]);const Lp=polyLen(pts);if(pr.d>2.5)return false;const ac=accroche(x.pts,pts);if(ac.m<0.5||ac.m>Lp-0.5){x.why.push(`départ au bout ${ref.e?'de « '+ref.name+' »':'d\'une autre ligne de l\'essai'} : à recoller si c'est la suite`);return 'bout';}x.pts[0]=ac.p.slice();x.par=ref;return true;};
    if(p){const pts=p.x?p.x.pts:p.e.pts;const ref=p.x?{key:p.x.key,x:p.x}:{id:p.e.id,name:p.e.name,e:p.e};if(tryOn(pts,ref)===true)return;}
    for(const e of exist){const ends=[x.pts[0],x.pts[x.pts.length-1]];for(let w=0;w<2;w++){const pr=projOnPoly(e.pts,ends[w]);const Lp=polyLen(e.pts);if(pr.d<=1.0&&pr.m>0.5&&pr.m<Lp-0.5){if(w===1)revX(x);x.pts[0]=[pr.px,pr.py];x.par={id:e.id,name:e.name,e};return;}}}});
  // 7 bis) au té, la ligne mère continue tout droit : si elle tourne là où l'antenne file droit, elles échangent leurs suites
  const relie=(z,L2)=>{let b=null;L2.forEach(y=>{if(y===z)return;const pr=projOnPoly(y.pts,z.pts[0]);if(!b||pr.d<b.d)b={d:pr.d,y};});if(b)z.par={key:b.y.key,x:b.y};};
  ord.slice().forEach(x=>{const y=x.par&&x.par.x;if(!y||x.pts.length<2||y.pts.length<3)return;let i=-1,bd=0.9;y.pts.forEach((p,k)=>{if(k<1||k>y.pts.length-2)return;const d=D2(p,x.pts[0]);if(d<bd){bd=d;i=k;}});if(i<0)return;const P=y.pts,dI=angOf(P[i-1],P[i]),dO=angOf(P[i],P[i+1]);if(Math.abs(normA(dO-dI))<35*Math.PI/180||D2(x.pts[0],x.pts[1])<1)return;const dX=angOf(x.pts[0],x.pts[1]);const T20=20*Math.PI/180;let m2,a2;
    if(Math.abs(normA(dX-dI))<=T20){m2=P.slice(0,i+1).concat(x.pts.slice(1));a2=P.slice(i);}else if(!y.par&&Math.abs(normA(dX-dO-Math.PI))<=T20){m2=x.pts.slice(1).reverse().concat(P.slice(i));a2=P.slice(0,i+1).reverse();}else return;
    if(polyLen(a2)<1.5)return;const sp=y.sp.concat(x.sp),src=[...new Set((y.src||[]).concat(x.src||[]))];const ry=redresse(m2),rx=redresse(a2);y.pts=ry.pts;y.arcs=ry.arcs;x.pts=rx.pts;x.arcs=rx.arcs;y.src=src;x.src=src;y.sp=[];x.sp=[];sp.forEach(s=>{(projOnPoly(y.pts,s.p).d<=projOnPoly(x.pts,s.p).d?y:x).sp.push(s);});
    x.pts[0]=accroche(x.pts,y.pts).p.slice();x.par={key:y.key,x:y};ord.forEach(z=>{if(z!==x&&z!==y&&z.par&&(z.par.x===x||z.par.x===y)){relie(z,[x,y]);}});rep.droits=(rep.droits||0)+1;});
  /* mères d'abord (les échanges ont pu changer l'ordre) */{const fait=new Set(),o2=[];let g=0;while(o2.length<ord.length&&g++<ord.length+5)ord.forEach(x=>{if(!fait.has(x)&&(!x.par||!x.par.x||fait.has(x.par.x))){fait.add(x);o2.push(x);}});ord.forEach(x=>{if(!fait.has(x)){x.par=null;o2.push(x);}});ord.splice(0,ord.length,...o2);}
  ord.forEach(x=>{if(x.par)x.pts=departNet(x.pts,x.par.x?x.par.x.pts:x.par.e.pts);});
  /* une réduction se pose dans un droit : à 1,6 m d'un coude ou d'un té, au plus près de l'endroit voulu */
  const placeRed=(x,m,a,b)=>{const L=polyLen(x.pts);let d=0;const occ=[0,L];x.pts.forEach((p,i)=>{if(i){d+=D2(x.pts[i-1],p);if(i<x.pts.length-1&&Math.abs(normA(angOf(p,x.pts[i+1])-angOf(x.pts[i-1],p)))>8*Math.PI/180)occ.push(d);}});ord.forEach(z=>{if(z.par&&z.par.x===x)occ.push(projOnPoly(x.pts,z.pts[0]).m);});
    const libre=q=>occ.every(v=>Math.abs(v-q)>=1.6);if(libre(m))return m;let best=null;for(const plus of [0,6]){const lo=Math.max(1.6,Math.min(a,m)-plus),hi=Math.min(L-1.6,Math.max(b,m)+plus);for(let q=lo;q<=hi+1e-6;q+=0.25)if(libre(q)&&(best===null||Math.abs(q-m)<Math.abs(best-m)))best=q;if(best!==null)break;}return best===null?m:best;};
  // 8) DN : chaque étiquette → la ligne la plus proche (à moins de 6 m), ligne déjà dessinée comprise ; puis la lecture de chaque ligne, mères d'abord
  const DMAX=6,DSURE=3;const labels=[];(an2.dnTexts||[]).forEach(t=>{if(!isFinite(t.x)||!isFinite(t.y)||!(t.dn>0))return;const p=Wr([t.x,t.y]);if(labels.some(q=>q.dn===+t.dn&&D2(q.p,p)<0.3))return;labels.push({p,dn:+t.dn});});rep.labels=labels.length;
  const cands=axes.map(x=>({x,bb:bbOf(x.pts,DMAX)})).concat(exist.map(e=>({e,bb:bbOf(e.pts,DMAX)})));
  labels.forEach(lb=>{let b1=null,b2=null;cands.forEach(c=>{if(lb.p[0]<c.bb[0]||lb.p[0]>c.bb[2]||lb.p[1]<c.bb[1]||lb.p[1]>c.bb[3])return;const pr=projOnPoly(c.x?c.x.pts:c.e.pts,lb.p);if(pr.d>DMAX)return;const q={c,d:pr.d,m:pr.m};if(!b1||q.d<b1.d){b2=b1;b1=q;}else if(!b2||q.d<b2.d)b2=q;});
    if(!b1)return;if(b1.c.e){rep.labelsManual++;return;}rep.labelsUsed++;(b1.c.x.labs=b1.c.x.labs||[]).push({m:b1.m,dn:lb.dn,d:b1.d,amb:!!(b2&&b2.d<=Math.max(b1.d*1.6,b1.d+1))});});
  const dnAtRef=(ref,m)=>{if(ref.x)return dnAtLine(ref.x.dn,ref.x.reds||[],m);const e=ref.e;return dnAtLine(+e.dn,(e.specials||[]).filter(s=>s.type==='reducer'&&s.dn2).map(s=>({m:+s.m,dn2:+s.dn2})),m);};
  ord.forEach(x=>{const L=polyLen(x.pts);const runsOf=()=>{let labs=(x.labs||[]).slice();const clear=labs.filter(q=>!q.amb);const onlyAmb=!clear.length&&labs.length>0;if(clear.length)labs=clear;labs.sort((a,b)=>a.m-b.m);const {runs,ign}=zonesDn(labs);return {labs,runs,ign,onlyAmb};};
    let R=runsOf();const seqUp=r=>r.length>=2&&r.every((q,i)=>!i||q.dn>r[i-1].dn);
    if(!x.par&&seqUp(R.runs)){revX(x);(x.labs||[]).forEach(q=>{q.m=L-q.m;});R=runsOf();} // du gros DN vers le petit (comme un réseau qui part de la chaufferie)
    const dnWhy=[];const reds=[];let dn0;const runs=R.runs;const compte=labs=>{const cnt={};labs.forEach(q=>{cnt[q.dn]=(cnt[q.dn]||0)+1;});return Object.entries(cnt).sort((a,b)=>b[1]-a[1]||(+b[0])-(+a[0]));};const enTxt=c=>c.map(([d,n])=>'DN'+d+(n>1?' ×'+n:'')).join(', ');
    const beaucoup=R.ign.length&&R.ign.length>=0.2*R.labs.length;if(R.ign.length&&!beaucoup)x.info.push(`${R.ign.length} étiquette${R.ign.length>1?'s':''} d'à côté ignorée${R.ign.length>1?'s':''} (${enTxt(compte(R.ign))})`);
    if(!runs.length){if(x.par){dn0=dnAtRef(x.par,projOnPoly(x.par.x?x.par.x.pts:x.par.e.pts,x.pts[0]).m);dnWhy.push(`pas d'étiquette DN : DN${dn0} de la ligne mère repris`);}else{dn0=defDn;dnWhy.push(`pas d'étiquette DN à moins de 6 m : DN${dn0} par défaut`);}}
    else if(runs.length===1){dn0=runs[0].dn;x.info.unshift(`DN${dn0} lu ${runs[0].n>1?runs[0].n+' fois':'une fois'}`);if(R.onlyAmb)dnWhy.push('étiquette DN partagée avec une ligne voisine (croisement, départ d\'antenne ?)');else if(beaucoup)dnWhy.push(`étiquettes contradictoires (${enTxt(compte(R.labs))}) : DN${dn0} retenu`);else if(runs[0].dmin>DSURE)dnWhy.push(`étiquette DN à ${f1(runs[0].dmin)} m de la ligne`);}
    else{const seq=runs.map(r=>r.dn);const down=seq.every((v,i)=>!i||v<seq[i-1]),up=seqUp(runs);
      if(down||up||runs.every(r=>r.n>=2)){dn0=seq[0];if(!down)dnWhy.push(up?`DN qui augmente en s'éloignant de la ligne mère (${seq.map(d=>'DN'+d).join(' puis ')})`:`DN qui descend puis remonte (${seq.map(d=>'DN'+d).join(' → ')})`);if(beaucoup)dnWhy.push(`${R.ign.length} étiquettes d'un autre DN à côté (${enTxt(compte(R.ign))})`);
        for(let i=1;i<runs.length;i++){const a=runs[i-1],b=runs[i];let blk=null;x.sp.forEach(s=>{if(s.type!=='reducer'||s.used)return;const pr=projOnPoly(x.pts,s.p);if(pr.d<=2.5&&pr.m>=a.m1-2&&pr.m<=b.m0+2&&(!blk||Math.abs(pr.m-(a.m1+b.m0)/2)<Math.abs(blk.m-(a.m1+b.m0)/2)))blk={m:pr.m,s};});
          if(blk){blk.s.used=true;reds.push({m:placeRed(x,blk.m,blk.m-2.5,blk.m+2.5),dn2:b.dn});x.info.push(`réduction DN${a.dn} → DN${b.dn} (bloc du plan)`);}else{const m=placeRed(x,(a.m1+b.m0)/2,a.m1-1,b.m0+1);reds.push({m,dn2:b.dn});dnWhy.push(`DN${a.dn} puis DN${b.dn} sans réduction dessinée : réduction posée vers le PK ${Math.round(m)} m`);}}}
      else{const c=compte(R.labs);dn0=+c[0][0];dnWhy.push(`étiquettes contradictoires (${enTxt(c)}) : DN${dn0} retenu`);}}
    x.sp.forEach(s=>{if(s.type!=='reducer'||s.used)return;const pr=projOnPoly(x.pts,s.p);if(pr.d>2.5)return;s.used=true;if(reds.some(r=>Math.abs(r.m-pr.m)<3))return;const cur=dnAtLine(dn0,reds,pr.m);
      if(s.dn2&&s.dn2!==cur&&(!s.dn1||s.dn1===cur)){reds.push({m:placeRed(x,pr.m,pr.m-2.5,pr.m+2.5),dn2:s.dn2});dnWhy.push(`réduction dessinée (bloc DN${s.dn1||cur}×${s.dn2}) sans étiquette après : DN${s.dn2} d'après le bloc`);}else dnWhy.push('bloc de réduction dessiné mais un seul DN lu sur la ligne');});
    const c0=nearestDn(dn0,dns);if(c0!==dn0){dnWhy.push(`DN${dn0} lu : pas au catalogue${o.catLabel?' '+o.catLabel:''} → DN${c0}`);dn0=c0;}
    reds.forEach(r=>{const c=nearestDn(r.dn2,dns);if(c!==r.dn2){dnWhy.push(`DN${r.dn2} lu : pas au catalogue${o.catLabel?' '+o.catLabel:''} → DN${c}`);r.dn2=c;}});
    reds.sort((a,b)=>a.m-b.m);const R2=[];let prev=dn0;reds.forEach(r=>{if(r.dn2!==prev&&r.m>0.3&&r.m<L-0.3){R2.push({m:r3(r.m),dn2:r.dn2});prev=r.dn2;}});
    x.dn=dn0;x.reds=R2;x.dnWhy=dnWhy;});
  // 8 bis) arcs de grand rayon : cintrés si le rayon le permet pour le DN, sinon des coudes de catalogue tangents à l'arc ; les réductions et les antennes suivent la ligne
  ord.forEach(x=>{const garde=[];(x.arcs||[]).slice().sort((a,b)=>b.a-a.a).forEach(a=>{const m0=pkOf(x.pts,a.a),m1=pkOf(x.pts,a.b);if(m1-m0<1)return;const dn=dnAtLine(x.dn,x.reds,m0+0.01);const Rm=o.rmin?o.rmin(dn):0;const cintre=!Rm||a.R>=Rm*1.05;
      const Q=arcEnCoudes(x.pts,a,{fin:cintre});if(!Q){garde.push(cintre?a:{...a,non:1});return;}const pos=x.reds.map(r=>ptAt(x.pts,r.m));const d=Q.pts.length-x.pts.length;x.pts=Q.pts;x.reds.forEach((r,i)=>{r.m=r3(projOnPoly(x.pts,[pos[i].x,pos[i].y]).m);});garde.forEach(g=>{g.a+=d;g.b+=d;});
      if(cintre)garde.push({...a,a:Q.a,b:Q.b});else x.info.push(`virage en arc vers le PK ${Math.round(m0)} m trop serré pour cintrer en DN${dn} (R ≈ ${Math.round(a.R)} m, repère ${Math.round(Rm)} m) : dessiné ${Q.fc?'avec une fausse coupe à chaque barre':'en coudes'}`);});x.arcs=garde.reverse();});
  ord.forEach(x=>{if(!x.par)return;const M=x.par.x?x.par.x.pts:x.par.e.pts;const ac=accroche(x.pts,M);x.pts[0]=ac.p.slice();});
  // 9) pièces (vannes, purges, vidanges) posées au PK ; antenne : PK et côté sur la mère ; côté aller ; courbes cintrées
  const sPos=projOnPoly([[0,0],[10,0]],offsetPoly([[0,0],[10,0]],1)[0]).side; // côté où une conduite décalée « + » se dessine
  const lines=ord.map(x=>{const L=polyLen(x.pts);const valves=[],purges=[];
    x.sp.forEach(s=>{if(s.type==='reducer')return;const pr=projOnPoly(x.pts,s.p);if(pr.d>2.5)return;const m=r3(Math.max(0.3,Math.min(L-0.3,pr.m)));const arr=s.type==='valve'?valves:purges;if(arr.some(v=>Math.abs(v.m-m)<2))return;arr.push(s.type==='valve'?{m}:{m,kind:s.type==='vidange'?'vidange':'purge'});});
    let parent=null;if(x.par){const pts=x.par.x?x.par.x.pts:x.par.e.pts;const pr=projOnPoly(pts,x.pts[0]);const side=projOnPoly(pts,x.pts[Math.min(1,x.pts.length-1)]).side||1;parent=x.par.x?{key:x.par.x.key,m:r3(pr.m),side}:{id:x.par.id,m:r3(pr.m),side};}
    let inv=true;if(x.aRef&&x.aRef.length){let s=0;x.aRef.forEach(p=>{s+=projOnPoly(x.pts,p).side||0;});if(s)inv=Math.sign(s)!==sPos;} // aller À DROITE du sens de tracé = inv (défaut des lignes tracées à la main) ; plan aller / retour : le côté de l'aller du plan
    const courbes=[];(x.arcs||[]).forEach(a=>{if(a.non)return;const m0=pkOf(x.pts,a.a),m1=pkOf(x.pts,a.b);courbes.push({m0:r3(m0),m1:r3(m1),R:Math.round(a.R)});x.info.push(`courbe cintrée PK ${Math.round(m0)} → ${Math.round(m1)} m (arc du plan, R ≈ ${Math.round(a.R)} m)`);});
    const ecart=ecartLigne(x.pts,x.src||[]);
    return {key:x.key,pts:x.pts.map(p=>[r3(p[0]),r3(p[1])]),dn:x.dn,inv,parent,reducers:x.reds,valves:valves.sort((a,b)=>a.m-b.m),purges:purges.sort((a,b)=>a.m-b.m),courbes,ecart,why:x.why,dnWhy:x.dnWhy,info:x.info,len:Math.round(L*10)/10};});
  // 10) de quoi comparer : les traits du plan, et ceux que rien ne reprend
  const V=o.view;const dedans=P=>!V||P.some(p=>p[0]>=V[0]&&p[0]<=V[2]&&p[1]>=V[1]&&p[1]<=V[3]);const vus=raw.filter(l=>dedans(l.brut));rep.plan=vus.map(l=>({role:l.cond||'S',pts:rdp(l.brut,0.03).map(p=>[r3(p[0]),r3(p[1])])}));lines.forEach((l,i)=>{l.srcI=[...new Set((ord[i].src||[]).map(s=>vus.findIndex(q=>q.brut===s)).filter(k=>k>=0))];});
  rep.oublis=oublisPlan(vus.map(l=>l.brut),lines.map(l=>l.pts).concat(exist.map(e=>e.pts)));
  rep.ms=Date.now()-t0;return {lines,rep};}
