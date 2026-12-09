// trcalc.js — 09/12/2026 (lot D) — TRONÇONS : la logique PURE (aucun accès à l'écran ni au serveur ; testée dans Node : test/unit_troncons.mjs).
// Ethan : « pouvoir entourer une partie du plan ou sélectionner comme on sélectionne pour poser un objectif, et que ça nous sorte le linéaire par DN, le nombre de
// soudures, vidanges, purges, SST, raccordements… les pièces pré-isolées ; en fonction des cadences de base, le nombre de jours de soudure ; plusieurs tronçons pour
// découper tout le chantier ; des dates par tronçon, un planning ». Les quantités d'un tronçon : qtrace.js (traceQtyRanges). Ici :
//  · les PLAGES de PK d'une ligne (intervalles [a, b] en mètres) : fusion, soustraction, longueur, calage sur les soudures ;
//  · le LASSO : les parties d'une ligne (éléments de la conduite aller, axe + PK) à l'intérieur d'un contour dessiné au doigt ;
//  · les JOURS DE SOUDURE d'un tronçon d'après les cadences publiées (cadence.js) : soudures ÷ cadence « S+T » du DN + heures soudeur des paniers des points
//    de bout de ligne (SST, raccordements, fins de ligne, by-pass), ÷ le nombre d'équipes ;
//  · le PLANNING : jours ouvrés (semaine de 4 ou 5 jours, fériés fournis), fin calée sur la durée.
import {cadDn,cadPan,cadPanKey} from './cadence.js';
const num=v=>v===null||v===undefined||v===''?0:(isFinite(+v)?+v:0);
const r1=x=>Math.round(x*10)/10;
/* ═════════ 1 · PLAGES DE PK ═════════ */
export function ivMerge(I){const s=(I||[]).filter(x=>x&&isFinite(x[0])&&isFinite(x[1])).map(x=>[Math.min(x[0],x[1]),Math.max(x[0],x[1])]).filter(x=>x[1]-x[0]>0.02).sort((x,y)=>x[0]-y[0]);
  const out=[];s.forEach(iv=>{const L=out[out.length-1];if(L&&iv[0]<=L[1]+0.05)L[1]=Math.max(L[1],iv[1]);else out.push(iv);});return out;}
/* I − J */
export function ivSub(I,J){let cur=ivMerge(I);ivMerge(J).forEach(([c,d])=>{const nx=[];cur.forEach(([a,b])=>{if(d<=a||c>=b){nx.push([a,b]);return;}if(c>a+0.02)nx.push([a,c]);if(d<b-0.02)nx.push([d,b]);});cur=nx;});return cur.filter(x=>x[1]-x[0]>0.05);}
export const ivAdd=(I,J)=>ivMerge((I||[]).concat(J||[]));
export const ivLen=I=>(I||[]).reduce((s,x)=>s+Math.max(0,x[1]-x[0]),0);
export const ivInter=(I,J)=>{const out=[];ivMerge(I).forEach(([a,b])=>ivMerge(J).forEach(([c,d])=>{const lo=Math.max(a,c),hi=Math.min(b,d);if(hi-lo>0.02)out.push([lo,hi]);}));return ivMerge(out);};
/* bornes calées sur un arrêt proche (soudures = fins d'élément, bouts de ligne) à tol mètres près ; plages trop courtes retirées */
export function ivSnap(I,stops,L,tol){tol=tol===undefined?1.5:tol;const S=[0,num(L)].concat(stops||[]).filter(x=>isFinite(x));const near=m=>{let best=m,bd=tol+1e-9;S.forEach(s=>{const d=Math.abs(s-m);if(d<bd){bd=d;best=s;}});return best;};
  return ivMerge((I||[]).map(([a,b])=>[near(a),near(b)])).map(([a,b])=>[Math.max(0,a),Math.min(num(L)||b,b)]).filter(x=>x[1]-x[0]>=0.3);}
/* tronçon (phase) ⇄ plages par ligne */
export function trToBy(tr){const by={};(tr||[]).forEach(t=>{if(!t||t.line===undefined||t.line===null)return;(by[String(t.line)]=by[String(t.line)]||[]).push([num(t.m0),num(t.m1)]);});Object.keys(by).forEach(k=>{by[k]=ivMerge(by[k]);if(!by[k].length)delete by[k];});return by;}
export function trFromBy(by,order){const keys=Object.keys(by||{}).filter(k=>(by[k]||[]).length);const ord=order||[];keys.sort((a,b)=>{const ia=ord.indexOf(a),ib=ord.indexOf(b);return (ia<0?1e9:ia)-(ib<0?1e9:ib)||String(a).localeCompare(String(b));});
  const out=[];keys.forEach(k=>ivMerge(by[k]).forEach(([a,b])=>out.push({line:k,m0:+a.toFixed(1),m1:+b.toFixed(1)})));return out;}
export const trLen=tr=>r1(Object.values(trToBy(tr)).reduce((s,I)=>s+ivLen(I),0));
/* AJOUT EXCLUSIF : les plages `add` (par ligne) vont au tronçon `id` et sont retirées des autres tronçons non figés ; un tronçon figé (locked) garde les siennes
   (rien ne lui est pris). phs = les tronçons (phases exé) ; renvoie {changed:[ids], kept:m (mètres non pris car figés)} — modifie phs en place. */
export function trAssign(phs,id,add,order){const T=(phs||[]).find(p=>p&&p.id===id);if(!T||T.locked)return {changed:[],kept:0};let kept=0;const ch=new Set();const by={};Object.keys(add||{}).forEach(k=>{by[k]=ivMerge(add[k]);});
  phs.forEach(p=>{if(!p||p.id===id||!p.locked)return;const pb=trToBy(p.tr);Object.keys(by).forEach(k=>{if(!pb[k])return;const before=ivLen(by[k]);by[k]=ivSub(by[k],pb[k]);kept+=before-ivLen(by[k]);});});
  phs.forEach(p=>{if(!p||p.id===id||p.locked)return;const pb=trToBy(p.tr);let mod=false;Object.keys(by).forEach(k=>{if(!pb[k])return;const nb=ivSub(pb[k],by[k]);if(ivLen(nb)<ivLen(pb[k])-0.01){mod=true;if(nb.length)pb[k]=nb;else delete pb[k];}});if(mod){p.tr=trFromBy(pb,order);ch.add(p.id);}});
  const tb=trToBy(T.tr);let mod=false;Object.keys(by).forEach(k=>{if(!by[k].length)return;const nb=ivAdd(tb[k],by[k]);if(ivLen(nb)>ivLen(tb[k]||[])+0.01){tb[k]=nb;mod=true;}});if(mod){T.tr=trFromBy(tb,order);ch.add(T.id);}
  return {changed:[...ch],kept:r1(kept)};}
/* RETRAIT : les plages `rm` (par ligne) sortent du tronçon `id` */
export function trRemove(phs,id,rm,order){const T=(phs||[]).find(p=>p&&p.id===id);if(!T||T.locked)return false;const tb=trToBy(T.tr);let mod=false;Object.keys(rm||{}).forEach(k=>{if(!tb[k])return;const nb=ivSub(tb[k],rm[k]);if(ivLen(nb)<ivLen(tb[k])-0.01){mod=true;if(nb.length)tb[k]=nb;else delete tb[k];}});if(mod)T.tr=trFromBy(tb,order);return mod;}
/* ═════════ 2 · GÉOMÉTRIE : lasso, sous-tracés ═════════ */
export function pip(poly,x,y){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/((yj-yi)||1e-12)+xi))c=!c;}return c;}
function segT(p,q,a,b){const rx=q.x-p.x,ry=q.y-p.y,sx=b[0]-a[0],sy=b[1]-a[1];const den=rx*sy-ry*sx;if(Math.abs(den)<1e-12)return null;const t=((a[0]-p.x)*sy-(a[1]-p.y)*sx)/den,u=((a[0]-p.x)*ry-(a[1]-p.y)*rx)/den;return t>=0&&t<=1&&u>=0&&u<=1?t:null;}
function segIn(poly,p,q){const ts=[0,1];for(let i=0,j=poly.length-1;i<poly.length;j=i++){const t=segT(p,q,poly[j],poly[i]);if(t!==null)ts.push(t);}ts.sort((a,b)=>a-b);const out=[];
  for(let k=0;k<ts.length-1;k++){const a=ts[k],b=ts[k+1];if(b-a<1e-9)continue;const m=(a+b)/2;if(pip(poly,p.x+(q.x-p.x)*m,p.y+(q.y-p.y)*m)){const L=out[out.length-1];if(L&&Math.abs(L[1]-a)<1e-9)L[1]=b;else out.push([a,b]);}}return out;}
/* poly = [[x,y],…] (au moins 3 points) ; els = éléments de la conduite aller [{m0, m1, axis:[[{x,y},…]]}] → plages de PK dans le contour */
export function lassoLine(poly,els){if(!Array.isArray(poly)||poly.length<3)return [];const out=[];(els||[]).forEach(e=>{const pl=e&&e.axis&&e.axis[0];if(!pl||pl.length<2||!(num(e.m1)>num(e.m0)))return;
  const seg=[];let tot=0;for(let i=1;i<pl.length;i++){const d=Math.hypot(pl[i].x-pl[i-1].x,pl[i].y-pl[i-1].y);seg.push(d);tot+=d;}if(!(tot>0))return;let acc=0;const sp=num(e.m1)-num(e.m0);
  for(let i=1;i<pl.length;i++){const d=seg[i-1];if(d>0)segIn(poly,pl[i-1],pl[i]).forEach(([a,b])=>{out.push([num(e.m0)+sp*(acc+a*d)/tot,num(e.m0)+sp*(acc+b*d)/tot]);});acc+=d;}});return ivMerge(out);}
export const polyLen=pl=>{let s=0;for(let i=1;i<pl.length;i++)s+=Math.hypot(pl[i].x-pl[i-1].x,pl[i].y-pl[i-1].y);return s;};
/* la partie [d0, d1] (distances le long) d'une polyligne */
export function axisSub(pl,d0,d1){const out=[];let acc=0;for(let i=1;i<pl.length;i++){const a=pl[i-1],b=pl[i];const L=Math.hypot(b.x-a.x,b.y-a.y);const s0=acc,s1=acc+L;acc=s1;if(s1<d0||s0>d1||L<=0)continue;
  const t0=Math.max(0,(d0-s0)/L),t1=Math.min(1,(d1-s0)/L);const p0={x:a.x+(b.x-a.x)*t0,y:a.y+(b.y-a.y)*t0},p1={x:a.x+(b.x-a.x)*t1,y:a.y+(b.y-a.y)*t1};if(!out.length)out.push(p0);out.push(p1);}return out;}
/* le tracé d'une plage [a, b] le long des éléments (polylignes raccordées) */
export function ivPath(els,a,b){const parts=[];(els||[]).forEach(e=>{const pl=e&&e.axis&&e.axis[0];if(!pl||pl.length<2)return;const lo=Math.max(a,num(e.m0)),hi=Math.min(b,num(e.m1));if(hi-lo<=0.01)return;const L=polyLen(pl);const sp=(num(e.m1)-num(e.m0))||1;const s=axisSub(pl,L*(lo-num(e.m0))/sp,L*(hi-num(e.m0))/sp);if(s.length>1)parts.push(s);});
  const out=[];parts.forEach(s=>{const L=out[out.length-1];if(L){const q=L[L.length-1];if(Math.hypot(q.x-s[0].x,q.y-s[0].y)<0.05){L.push(...s.slice(1));return;}}out.push(s.slice());});return out;}
/* le point au PK m d'une ligne */
export function posAt(els,m){for(const e of els||[]){const pl=e&&e.axis&&e.axis[0];if(!pl||pl.length<2)continue;if(m<num(e.m0)-1e-6||m>num(e.m1)+1e-6)continue;const L=polyLen(pl);const sp=(num(e.m1)-num(e.m0))||1;const s=axisSub(pl,0,L*(m-num(e.m0))/sp);return s.length?s[s.length-1]:pl[0];}return null;}
/* ═════════ 3 · JOURS DE SOUDURE (cadences publiées) ═════════
   q = quantités d'un tronçon (traceQtyRanges) ; ref = référence des cadences (cadence.js : cadRef / publiée) ; eq = nombre d'équipes de soudure (1 par défaut).
   Une équipe = soudeur + tuyauteur : cadence « S+T » du DN (sinon S+T+P, sinon S). Les points de bout de ligne (SST, chaufferie, raccordements, fonds, by-pass)
   prennent les heures soudeur de leur panier (chiffré à la paire aller + retour = une extrémité), ÷ heures de la journée. → {j (avec eq), j1 (1 équipe), lignes du calcul} */
export function trJours(q,ref,eq){if(!q||!ref||!Array.isArray(ref.dn))return null;eq=Math.max(1,Math.round(num(eq))||1);const H=num(ref.H)||10;const lines=[];let j=0,approx=false;const miss=[];
  (q.rows||[]).forEach(r=>{const n=num(r.soud);if(!(n>0))return;const x=cadDn(ref,r.dn);const s=x&&Array.isArray(x.r.s)?x.r.s:[];const cad=num(s[1])||num(s[2])||num(s[0]);if(!x||!(cad>0)){miss.push('DN '+r.dn);return;}
    const d=n/cad;j+=d;if(x.approx)approx=true;lines.push({k:'soud',dn:num(r.dn),n,cad,dnRef:x.r.dn,approx:!!x.approx,j:d});});
  Object.keys(q.ext||{}).forEach(t=>{const key=cadPanKey(t);if(!key)return;Object.keys(q.ext[t]||{}).forEach(dn=>{const n=num(q.ext[t][dn]);if(!n)return;const P=cadPan(ref,key,dn);if(!P||!(P.pan>0))return;const h=n*P.pan;const d=h/H;j+=d;if(P.approx)approx=true;lines.push({k:'ext',type:t,dn:num(dn),n,hPan:P.pan,h,t:P.t,approx:!!P.approx,j:d});});});
  return {j:j/eq,j1:j,eq,H,lines,approx,miss};}
/* arrondi au demi-jour supérieur (affichage) */
export const demiJ=j=>Math.ceil(num(j)*2-1e-9)/2;
/* ═════════ 4 · PLANNING ═════════ */
export const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dOf=s=>{if(!s)return null;const d=new Date(String(s)+'T00:00');return isFinite(d)?d:null;};
/* jours ouvrés entre deux dates (incluses) : isWork(iso) fourni (semaine de 4 ou 5 jours, fériés) */
export function workDays(d0,d1,isWork){const a=dOf(d0),b=dOf(d1);if(!a||!b||b<a)return 0;let n=0;for(let d=new Date(a);d<=b;d.setDate(d.getDate()+1))if(isWork(isoOf(d)))n++;return n;}
/* fin d'une période de n jours ouvrés qui commence à d0 (d0 compté s'il est ouvré) */
export function endAfter(d0,n,isWork){const a=dOf(d0);if(!a)return '';n=Math.max(1,Math.ceil(num(n)-1e-9));let k=0;const d=new Date(a);for(let g=0;g<800;g++){if(isWork(isoOf(d))){k++;if(k>=n)return isoOf(d);}d.setDate(d.getDate()+1);}return isoOf(d);}
/* lundi de la semaine d'une date */
export function mondayOf(s){const d=dOf(s);if(!d)return null;const wd=(d.getDay()+6)%7;d.setDate(d.getDate()-wd);return d;}
