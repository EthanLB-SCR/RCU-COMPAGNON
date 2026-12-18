// autotrace.js — 18/12/2026 : DESSIN AUTOMATIQUE (essai) dans Tracé Concepteur — moteur pur, sans DOM.
// Ethan : « Il y avait l'option importer DXF et ça dessine seul ? sauf que quand on fait je ne peux pas modifier derrière, ça doit coexister, pas l'un ou l'autre :
// pouvoir tenter le dessin automatique, contrôler, et si c'est foiré tout enlever pour partir sur le dessin manuel, parce que je doute de la lecture de tous les DN. »
// DXF lu (ctx.dxf + ctx.an) + plan de fond (repère, calage) → lignes du Concepteur, en coordonnées du dessin :
//  · lecture du réseau par le moteur de l'import de l'appli (buildSite / buildSiteJBTP : zone principale, traits recollés, trous < 4 m pontés, antennes, blocs) ;
//  · aller et retour dessinés à part → UNE ligne au milieu (axe de la paire, comme une ligne tracée à la main), côté aller repris du plan ;
//  · traits du plan en arc (arrondis, arcs, polylignes serrées) → courbe cintrée quand le rayon le permet pour le DN (sinon des coudes, signalé) ;
//  · DN : chaque étiquette va à la ligne la plus proche (à moins de 6 m) — y compris une ligne déjà dessinée à la main, qu'on ne lui vole pas ;
//    lecture sûre, ou DOUTEUSE avec la raison (pas d'étiquette, étiquettes contradictoires, DN hors catalogue, étiquette partagée, réduction non dessinée…) ;
//  · coexistence : ce qui est déjà dessiné (à la main ou gardé) n'est pas refait ; une antenne dont la ligne mère est déjà dessinée s'y accroche.
import {buildSite,buildSiteJBTP,simplify} from '../src/dxfimport.js';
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
  if(!rows.length)rows=Object.keys(an.L||{}).map(l=>{const o=an.L[l]||{};const n=(o.LWPOLYLINE||0)+(o.LINE||0)+(o.POLYLINE||0)+(o.ARC||0);return {layer:l,role:/retour/i.test(l)?'R':/aller/i.test(l)?'A':'S',n,checked:false};}).filter(r=>r.n>0).sort((a,b)=>b.n-a.n).slice(0,60);
  return {jbtp,rows,guessed,labels:(an.dnTexts||[]).length,dnSet:an.dnSet||[]};}

/* ── 2) aller + retour dessinés à part → axe de la paire (milieu, sommet par sommet de l'aller) ── */
function pairAR(LA,LR,rep){const DMAX=2.0;const out=[];const usedR=new Map(),rTo=new Map();
  const gR=gridOf([].concat(...LR.map(r=>segsOf(r.pts,r))),10);
  const nearR=(p,dir)=>{let best=null;gridNear(gR,p,DMAX).forEach(c=>{if(dir!==null&&Math.abs(Math.cos(c.dir-dir))<0.8)return;const pr=projSeg(c.a,c.b,p);if(pr.d<=DMAX&&(!best||pr.d<best.d))best={d:pr.d,q:[pr.x,pr.y],r:c.ref};});return best;};
  LA.forEach(a=>{const P=a.pts,n=P.length;const S=resample(P,1);let hit=0;const cov=new Map();S.forEach(s=>{const b=nearR(s.p,s.dir);if(b){hit++;cov.set(b.r,(cov.get(b.r)||0)+1);}});
    if(!S.length||hit<0.5*S.length){out.push({key:'A:'+a.id,pts:P.map(p=>p.slice()),parentKey:a.parent?'A:'+a.parent:null,sp:a.sp.slice(),why:['aller dessiné sans retour à côté : la ligne suit l\'aller'],info:[],aRef:null});rep.alone++;return;}
    cov.forEach((v,r)=>{usedR.set(r,(usedR.get(r)||0)+v);const k=rTo.get(r);if(!k||k.n<v)rTo.set(r,{key:'A:'+a.id,n:v});});
    const dirAt=i=>angOf(P[Math.max(0,i-1)],P[Math.min(n-1,i+1)]);
    const o=P.map((p,i)=>{const b=nearR(p,dirAt(i));return b?[(b.q[0]-p[0])/2,(b.q[1]-p[1])/2]:null;});
    const off=o.map((v,i)=>{if(v)return v;for(let k=1;k<n;k++){if(i-k>=0&&o[i-k])return o[i-k];if(i+k<n&&o[i+k])return o[i+k];}return [0,0];});
    const pts=P.map((p,i)=>[p[0]+off[i][0],p[1]+off[i][1]]);
    out.push({key:'A:'+a.id,pts,parentKey:a.parent?'A:'+a.parent:null,sp:a.sp.slice(),why:[],info:['aller et retour dessinés à part : la ligne passe entre les deux'],aRef:P.filter((p,i)=>o[i]).slice(0,40)});rep.pairs++;});
  LR.forEach(r=>{const L=polyLen(r.pts);const c=usedR.get(r)||0;const partner=rTo.get(r);
    if(c>=0.5*L){if(partner){const ax=out.find(x=>x.key===partner.key);if(ax)ax.sp.push(...r.sp);}return;} // retour apparié : ses blocs (vannes, réductions côté retour) vont à l'axe
    out.push({key:'R:'+r.id,pts:r.pts.map(p=>p.slice()),parentKey:r.parent?'R:'+r.parent:null,sp:r.sp.slice(),why:['retour dessiné sans aller à côté : la ligne suit le retour'],info:[],aRef:null});rep.alone++;});
  // un retour apparié qui était la ligne mère d'un retour seul : l'antenne s'accroche à l'axe qui l'a pris
  out.forEach(x=>{if(x.parentKey&&x.parentKey.startsWith('R:')&&!out.some(y=>y.key===x.parentKey)){const rp=LR.find(r=>'R:'+r.id===x.parentKey);const t=rp&&rTo.get(rp);if(t)x.parentKey=t.key;}});
  return out;}

/* ── 3) règle du chef (droit entre les vrais angles, cassures < 35 cm lissées) + arcs du plan repérés ── */
const ARC_MAX=8*Math.PI/180,ARC_TINY=0.25*Math.PI/180;
const circR=(a,b,c)=>{const A=D2(b,c),B=D2(a,c),C=D2(a,b);const s2=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));return s2>1e-9?A*B*C/(2*s2):Infinity;}; // rayon du cercle par 3 sommets de l'arc
export function simplifyArcs(P0,tol=0.35){const P=dedupe(P0,0.05);const n=P.length;if(n<3)return {pts:P.map(p=>p.slice()),arcs:[]};
  const tr=new Array(n).fill(0);for(let i=1;i<n-1;i++)tr[i]=normA(angOf(P[i],P[i+1])-angOf(P[i-1],P[i]));
  const runs=[];let i=1;
  while(i<n-1){const a=Math.abs(tr[i]);if(a>=ARC_TINY&&a<=ARC_MAX){const sg=Math.sign(tr[i]);let j=i,last=i;
      while(j+1<n-1){const b=Math.abs(tr[j+1]);if(b>ARC_MAX)break;if(b>=ARC_TINY&&Math.sign(tr[j+1])!==sg)break;j++;if(b>=ARC_TINY)last=j;}
      let dev=0;for(let k=i;k<=last;k++)dev+=tr[k];dev=Math.abs(dev);
      if(last-i+1>=3&&dev>=10*Math.PI/180)runs.push({i,j:last,dev,R:circR(P[i],P[Math.round((i+last)/2)],P[last])});
      i=last+1;}else i++;}
  const out=[],arcs=[];let cur=0;const push=Q=>Q.forEach((p,k)=>{if(out.length&&k===0&&D2(out[out.length-1],p)<1e-9)return;out.push(p.slice());});
  runs.forEach(r=>{push(simplify(P.slice(cur,r.i+1),tol));const s=out.length-1;push(simplify(P.slice(r.i,r.j+1),0.08));arcs.push({a:s,b:out.length-1,R:r.R,dev:r.dev*180/Math.PI});cur=r.j;});
  push(simplify(P.slice(cur),tol));return {pts:out,arcs};}
const revX=x=>{const n=x.pts.length;x.pts.reverse();x.arcs=(x.arcs||[]).map(c=>({...c,a:n-1-c.b,b:n-1-c.a}));}; // ligne retournée : ses arcs suivent
const pkOf=(P,i)=>{let d=0;for(let k=1;k<=i&&k<P.length;k++)d+=D2(P[k-1],P[k]);return d;};

/* ── DN au catalogue ── */
export function nearestDn(v,dns){if(!dns||!dns.length||dns.includes(v))return v;let b=dns[0];dns.forEach(d=>{if(Math.abs(d-v)<Math.abs(b-v)||(Math.abs(d-v)===Math.abs(b-v)&&d>b))b=d;});return b;}
const dnAtLine=(dn0,reds,m)=>{let d=dn0;reds.slice().sort((a,b)=>a.m-b.m).forEach(r=>{if(m>r.m+1e-6)d=r.dn2;});return d;};

/* ══ le dessin automatique ══
   opts : {ctx:{dxf,an}, plan:{origin,transform}, units (facteur vers les mètres du fond), layers:[{layer,role}], jbtp, dns:[DN du catalogue], defaultDn, rmin:dn→m (rayon mini de cintrage),
           existing:[{id,name,pts,dn,specials}] (lignes déjà là, jamais touchées), view:[x0,y0,x1,y1]|null (seulement ce qui est à l'écran), catLabel}
   → {lines:[{key,pts,dn,inv,parent:{key|id,m,side}|null,reducers:[{m,dn2}],valves:[{m}],purges:[{m,kind}],courbes:[{m0,m1,R}],why:[],dnWhy:[],info:[],len}], rep} */
export function autoTrace(o){const t0=Date.now();const {dxf,an}=o.ctx;const f=+o.units||(dxf.units===4?0.001:dxf.units===5?0.01:1); /* facteur vers les mètres : celui du fond (plan.report.units), sinon $INSUNITS 4 = mm, 5 = cm */const jbtp=!!o.jbtp;const dns=(o.dns||[]).map(Number).sort((a,b)=>a-b);const defDn=+o.defaultDn||100;
  const rep={profile:jbtp?'jbtp':'axes',labels:0,labelsUsed:0,labelsManual:0,skipped:0,skippedM:0,partial:0,pairs:0,alone:0,view:!!o.view,offView:0,warnings:[],ms:0};
  // 1) lecture
  const axis={A:new Set(),R:new Set(),S:new Set()};(o.layers||[]).forEach(r=>axis[r.role==='A'?'A':r.role==='R'?'R':'S'].add(r.layer));
  const TF=tfNorm(o.plan.transform);const kf=TF.k>0?TF.k:1;const g=f*kf; /* plan calé avec une échelle (DXF sans unité, 📏) : la lecture se fait en vrais mètres */
  const mini=miniDxf(dxf,new Set([...axis.A,...axis.R,...axis.S]),g);
  const an2={...an,dnTexts:(an.dnTexts||[]).map(t=>({...t,x:t.x*g,y:t.y*g}))};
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
      return {id:l.id,cond:l.cond||null,parent:l.parent||null,pts:dedupe(P.map(W),0.05),sp};}).filter(l=>l.pts.length>=2&&polyLen(l.pts)>=0.5);
  // 3) axes : paires aller / retour, ou les traits tels quels (axe unique, ou un seul des deux tracés coché)
  let axes;const hasA=raw.some(l=>l.cond==='A'),hasR=raw.some(l=>l.cond==='R');
  if(hasA&&hasR)axes=pairAR(raw.filter(l=>l.cond==='A'),raw.filter(l=>l.cond==='R'),rep).concat(raw.filter(l=>!l.cond).map(l=>({key:'S:'+l.id,pts:l.pts,parentKey:l.parent?'S:'+l.parent:null,sp:l.sp,why:[],info:[],aRef:null})));
  else axes=raw.map(l=>({key:(l.cond||'S')+':'+l.id,pts:l.pts,parentKey:l.parent?(l.cond||'S')+':'+l.parent:null,sp:l.sp,why:[],info:l.cond==='A'?['tracé de l\'aller seul : la ligne le suit']:l.cond==='R'?['tracé du retour seul : la ligne le suit']:[],aRef:null}));
  // 4) déjà dessiné (à la main, gardé, ou en double dans le plan) : pas refait
  const exist=(o.existing||[]).filter(e=>e&&e.pts&&e.pts.length>=2);
  const gE=gridOf([].concat(...exist.map(e=>segsOf(e.pts,{e}))),20);const gK=gridOf([],20);const kept=[];const gone=new Map();
  axes.sort((a,b)=>polyLen(b.pts)-polyLen(a.pts)).forEach(x=>{const L=polyLen(x.pts);const cv=coverOf(x.pts,[gE,gK],1.2);
    if(cv.frac>=0.7){gone.set(x.key,cv.top);if(cv.top&&cv.top.e)rep.skippedM++;else rep.skipped++;return;}
    if(cv.frac>=0.25&&cv.m>=4){const t=cv.top;x.why.push(`longe ${t&&t.e?'« '+t.e.name+' » (déjà dessinée)':'une autre ligne du plan'} sur ${Math.round(cv.m)} m : doublon possible`);rep.partial++;}
    kept.push(x);gridAdd(gK,segsOf(x.pts,{x}));});
  axes=kept;
  // 5) seulement ce qui est à l'écran
  if(o.view){const [vx0,vy0,vx1,vy1]=o.view;const n0=axes.length;axes=axes.filter(x=>x.pts.some(p=>p[0]>=vx0&&p[0]<=vx1&&p[1]>=vy0&&p[1]<=vy1));rep.offView=n0-axes.length;}
  // 6) règle du chef + arcs
  axes.forEach(x=>{const r=simplifyArcs(x.pts,0.35);x.pts=r.pts;x.arcs=r.arcs;});
  // 7) lignes mères : axe gardé, sinon la ligne qui l'a remplacé (déjà dessinée), sinon une ligne déjà là sous le départ ; départ recalé SUR la ligne mère
  const byKey=new Map(axes.map(x=>[x.key,x]));
  const parentOf=x=>{if(!x.parentKey)return null;if(byKey.has(x.parentKey))return {x:byKey.get(x.parentKey)};const g=gone.get(x.parentKey);if(g&&g.e)return {e:g.e};if(g&&g.x&&byKey.has(g.x.key))return {x:g.x};return null;}; // mère gardée, sinon la ligne qui l'a remplacée (déjà dessinée, ou son double)
  const ord=[];const done=new Set();let guard=0;while(ord.length<axes.length&&guard++<axes.length+5){axes.forEach(x=>{if(done.has(x.key))return;const p=parentOf(x);if(!p||!p.x||done.has(p.x.key)||!byKey.has(p.x.key)||p.x===x){ord.push(x);done.add(x.key);}});}
  axes.forEach(x=>{if(!done.has(x.key)){ord.push(x);done.add(x.key);}});
  ord.forEach(x=>{let p=parentOf(x);if(p&&p.x===x)p=null;
    const tryOn=(pts,ref)=>{const pr=projOnPoly(pts,x.pts[0]);const Lp=polyLen(pts);if(pr.d>2.5)return false;if(pr.m<0.5||pr.m>Lp-0.5){x.why.push(`départ au bout ${ref.e?'de « '+ref.name+' »':'d\'une autre ligne de l\'essai'} : à recoller si c'est la suite`);return 'bout';}x.pts[0]=[pr.px,pr.py];x.par=ref;return true;};
    if(p){const pts=p.x?p.x.pts:p.e.pts;const ref=p.x?{key:p.x.key,x:p.x}:{id:p.e.id,name:p.e.name,e:p.e};if(tryOn(pts,ref)===true)return;}
    for(const e of exist){const ends=[x.pts[0],x.pts[x.pts.length-1]];for(let w=0;w<2;w++){const pr=projOnPoly(e.pts,ends[w]);const Lp=polyLen(e.pts);if(pr.d<=1.0&&pr.m>0.5&&pr.m<Lp-0.5){if(w===1)revX(x);x.pts[0]=[pr.px,pr.py];x.par={id:e.id,name:e.name,e};return;}}}});
  // 8) DN : chaque étiquette → la ligne la plus proche (à moins de 6 m), ligne déjà dessinée comprise ; puis la lecture de chaque ligne, mères d'abord
  const DMAX=6,DSURE=3;const labels=[];(an2.dnTexts||[]).forEach(t=>{if(!isFinite(t.x)||!isFinite(t.y)||!(t.dn>0))return;const p=Wr([t.x,t.y]);if(labels.some(q=>q.dn===+t.dn&&D2(q.p,p)<0.3))return;labels.push({p,dn:+t.dn});});rep.labels=labels.length;
  const cands=axes.map(x=>({x,bb:bbOf(x.pts,DMAX)})).concat(exist.map(e=>({e,bb:bbOf(e.pts,DMAX)})));
  labels.forEach(lb=>{let b1=null,b2=null;cands.forEach(c=>{if(lb.p[0]<c.bb[0]||lb.p[0]>c.bb[2]||lb.p[1]<c.bb[1]||lb.p[1]>c.bb[3])return;const pr=projOnPoly(c.x?c.x.pts:c.e.pts,lb.p);if(pr.d>DMAX)return;const q={c,d:pr.d,m:pr.m};if(!b1||q.d<b1.d){b2=b1;b1=q;}else if(!b2||q.d<b2.d)b2=q;});
    if(!b1)return;if(b1.c.e){rep.labelsManual++;return;}rep.labelsUsed++;(b1.c.x.labs=b1.c.x.labs||[]).push({m:b1.m,dn:lb.dn,d:b1.d,amb:!!(b2&&b2.d<=Math.max(b1.d*1.6,b1.d+1))});});
  const dnAtRef=(ref,m)=>{if(ref.x)return dnAtLine(ref.x.dn,ref.x.reds||[],m);const e=ref.e;return dnAtLine(+e.dn,(e.specials||[]).filter(s=>s.type==='reducer'&&s.dn2).map(s=>({m:+s.m,dn2:+s.dn2})),m);};
  ord.forEach(x=>{const L=polyLen(x.pts);const runsOf=()=>{let labs=(x.labs||[]).slice();const clear=labs.filter(q=>!q.amb);const onlyAmb=!clear.length&&labs.length>0;if(clear.length)labs=clear;labs.sort((a,b)=>a.m-b.m);const runs=[];labs.forEach(q=>{const r=runs[runs.length-1];if(r&&r.dn===q.dn){r.m1=q.m;r.n++;r.dmin=Math.min(r.dmin,q.d);}else runs.push({dn:q.dn,m0:q.m,m1:q.m,n:1,dmin:q.d});});return {labs,runs,onlyAmb};};
    let R=runsOf();const seqUp=r=>r.length>=2&&r.every((q,i)=>!i||q.dn>r[i-1].dn);
    if(!x.par&&seqUp(R.runs)){revX(x);(x.labs||[]).forEach(q=>{q.m=L-q.m;});R=runsOf();} // du gros DN vers le petit (comme un réseau qui part de la chaufferie)
    const dnWhy=[];const reds=[];let dn0;const runs=R.runs;
    if(!runs.length){if(x.par){dn0=dnAtRef(x.par,projOnPoly(x.par.x?x.par.x.pts:x.par.e.pts,x.pts[0]).m);dnWhy.push(`pas d'étiquette DN : DN${dn0} de la ligne mère repris`);}else{dn0=defDn;dnWhy.push(`pas d'étiquette DN à moins de 6 m : DN${dn0} par défaut`);}}
    else if(runs.length===1){dn0=runs[0].dn;x.info.unshift(`DN${dn0} lu ${runs[0].n>1?runs[0].n+' fois':'une fois'}`);if(R.onlyAmb)dnWhy.push('étiquette DN partagée avec une ligne voisine (croisement, départ d\'antenne ?)');else if(runs[0].dmin>DSURE)dnWhy.push(`étiquette DN à ${f1(runs[0].dmin)} m de la ligne`);}
    else{const seq=runs.map(r=>r.dn);const down=seq.every((v,i)=>!i||v<seq[i-1]),up=seqUp(runs);
      if(down||up){dn0=seq[0];if(up)dnWhy.push(`DN qui augmente en s'éloignant de la ligne mère (${seq.map(d=>'DN'+d).join(' puis ')})`);
        for(let i=1;i<runs.length;i++){const a=runs[i-1],b=runs[i];let blk=null;x.sp.forEach(s=>{if(s.type!=='reducer'||s.used)return;const pr=projOnPoly(x.pts,s.p);if(pr.d<=2.5&&pr.m>=a.m1-2&&pr.m<=b.m0+2&&(!blk||Math.abs(pr.m-(a.m1+b.m0)/2)<Math.abs(blk.m-(a.m1+b.m0)/2)))blk={m:pr.m,s};});
          if(blk){blk.s.used=true;reds.push({m:blk.m,dn2:b.dn});x.info.push(`réduction DN${a.dn} → DN${b.dn} (bloc du plan)`);}else{const m=(a.m1+b.m0)/2;reds.push({m,dn2:b.dn});dnWhy.push(`DN${a.dn} puis DN${b.dn} sans réduction dessinée : réduction posée vers le PK ${Math.round(m)} m`);}}}
      else{const cnt={};R.labs.forEach(q=>{cnt[q.dn]=(cnt[q.dn]||0)+1;});const best=Object.entries(cnt).sort((a,b)=>b[1]-a[1]||(+b[0])-(+a[0]))[0];dn0=+best[0];dnWhy.push(`étiquettes contradictoires (${Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([d,n])=>'DN'+d+(n>1?' ×'+n:'')).join(', ')}) : DN${dn0} retenu`);}}
    x.sp.forEach(s=>{if(s.type!=='reducer'||s.used)return;const pr=projOnPoly(x.pts,s.p);if(pr.d>2.5)return;s.used=true;if(reds.some(r=>Math.abs(r.m-pr.m)<3))return;const cur=dnAtLine(dn0,reds,pr.m);
      if(s.dn2&&s.dn2!==cur&&(!s.dn1||s.dn1===cur)){reds.push({m:pr.m,dn2:s.dn2});dnWhy.push(`réduction dessinée (bloc DN${s.dn1||cur}×${s.dn2}) sans étiquette après : DN${s.dn2} d'après le bloc`);}else dnWhy.push('bloc de réduction dessiné mais un seul DN lu sur la ligne');});
    const c0=nearestDn(dn0,dns);if(c0!==dn0){dnWhy.push(`DN${dn0} lu : pas au catalogue${o.catLabel?' '+o.catLabel:''} → DN${c0}`);dn0=c0;}
    reds.forEach(r=>{const c=nearestDn(r.dn2,dns);if(c!==r.dn2){dnWhy.push(`DN${r.dn2} lu : pas au catalogue${o.catLabel?' '+o.catLabel:''} → DN${c}`);r.dn2=c;}});
    reds.sort((a,b)=>a.m-b.m);const R2=[];let prev=dn0;reds.forEach(r=>{if(r.dn2!==prev&&r.m>0.3&&r.m<L-0.3){R2.push({m:r3(r.m),dn2:r.dn2});prev=r.dn2;}});
    x.dn=dn0;x.reds=R2;x.dnWhy=dnWhy;});
  // 9) pièces (vannes, purges, vidanges) posées au PK ; antenne : PK et côté sur la mère ; côté aller ; courbes cintrées
  const sPos=projOnPoly([[0,0],[10,0]],offsetPoly([[0,0],[10,0]],1)[0]).side; // côté où une conduite décalée « + » se dessine
  const lines=ord.map(x=>{const L=polyLen(x.pts);const valves=[],purges=[];
    x.sp.forEach(s=>{if(s.type==='reducer')return;const pr=projOnPoly(x.pts,s.p);if(pr.d>2.5)return;const m=r3(Math.max(0.3,Math.min(L-0.3,pr.m)));const arr=s.type==='valve'?valves:purges;if(arr.some(v=>Math.abs(v.m-m)<2))return;arr.push(s.type==='valve'?{m}:{m,kind:s.type==='vidange'?'vidange':'purge'});});
    let parent=null;if(x.par){const pts=x.par.x?x.par.x.pts:x.par.e.pts;const pr=projOnPoly(pts,x.pts[0]);const side=projOnPoly(pts,x.pts[Math.min(1,x.pts.length-1)]).side||1;parent=x.par.x?{key:x.par.x.key,m:r3(pr.m),side}:{id:x.par.id,m:r3(pr.m),side};}
    let inv=true;if(x.aRef&&x.aRef.length){let s=0;x.aRef.forEach(p=>{s+=projOnPoly(x.pts,p).side||0;});if(s)inv=Math.sign(s)!==sPos;} // aller À DROITE du sens de tracé = inv (défaut des lignes tracées à la main) ; plan aller / retour : le côté de l'aller du plan
    const courbes=[];(x.arcs||[]).forEach(a=>{const m0=pkOf(x.pts,a.a),m1=pkOf(x.pts,a.b);if(m1-m0<1)return;const dn=dnAtLine(x.dn,x.reds,m0+0.01);const Rm=o.rmin?o.rmin(dn):0;
      if(!Rm||a.R>=Rm*1.05){courbes.push({m0:r3(m0),m1:r3(m1),R:Math.round(a.R)});x.info.push(`courbe cintrée PK ${Math.round(m0)} → ${Math.round(m1)} m (arc du plan, R ≈ ${Math.round(a.R)} m)`);}
      else x.info.push(`virage en arc PK ${Math.round(m0)} → ${Math.round(m1)} m trop serré pour cintrer en DN${dn} (R ≈ ${Math.round(a.R)} m, mini ${Math.round(Rm)} m) : coudes`);});
    return {key:x.key,pts:x.pts.map(p=>[r3(p[0]),r3(p[1])]),dn:x.dn,inv,parent,reducers:x.reds,valves:valves.sort((a,b)=>a.m-b.m),purges:purges.sort((a,b)=>a.m-b.m),courbes,why:x.why,dnWhy:x.dnWhy,info:x.info,len:Math.round(L*10)/10};});
  rep.ms=Date.now()-t0;return {lines,rep};}
