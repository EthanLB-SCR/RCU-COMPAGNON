// redresse.js — 23/12/2026 (Ethan, dessin auto : « ce que j'ai importé comme ça bug pas mal ») : d'un trait de plan aux VRAIS sommets d'une ligne. Pur, sans DOM.
// Un plan de bureau d'études dessine les coudes arrondis (dix petits traits de 4 cm), des chanfreins, des décrochés de quelques centimètres, des traits qui reviennent
// en arrière. Tracés tels quels : deux ou trois coudes à 50 cm l'un de l'autre, des demi-tours, des fausses coupes partout — impossible à poser.
//  · sansPointes : les allers-retours du trait disparaissent ;
//  · redresse    : droits + coudes. Arrondi serré ou chanfrein → UN sommet, au croisement des deux droits ; grand arrondi → les coudes qu'il faut (écart ≤ 30 cm avec
//                  le plan, jamais à moins de dmin l'un de l'autre) ; arc de grand rayon → rendu à part (courbe cintrée) ; décroché impossible à poser → baïonnette étirée ;
//  · axeEntre    : ligne au milieu de deux traits (aller / retour), coude par coude : un angle droit reste un angle droit ;
//  · accroche    : départ d'antenne au croisement de son 1er droit et de la ligne mère (il garde sa direction) ;
//  · ecartPlan   : écart mesuré entre une ligne et le trait du plan (mètre par mètre).
const D2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const nA=d=>{while(d>Math.PI)d-=2*Math.PI;while(d<=-Math.PI)d+=2*Math.PI;return d;};
const DEG=Math.PI/180;
export const longueur=P=>{let L=0;for(let i=1;i<P.length;i++)L+=D2(P[i-1],P[i]);return L;};
function projSeg(a,b,p){const vx=b[0]-a[0],vy=b[1]-a[1];const L2=vx*vx+vy*vy;let t=L2>1e-12?((p[0]-a[0])*vx+(p[1]-a[1])*vy)/L2:0;t=Math.max(0,Math.min(1,t));const x=a[0]+vx*t,y=a[1]+vy*t;return {d:Math.hypot(p[0]-x,p[1]-y),x,y,t};}
export function projette(P,q){let b={d:1e9,m:0,i:1,x:0,y:0},acc=0;for(let i=1;i<P.length;i++){const r=projSeg(P[i-1],P[i],q);const L=D2(P[i-1],P[i]);if(r.d<b.d)b={d:r.d,m:acc+L*r.t,i,x:r.x,y:r.y};acc+=L;}return b;}
// croisement des DROITES a→b et c→d (null si presque parallèles)
function croise(a,b,c,d){const x1=b[0]-a[0],y1=b[1]-a[1],x2=d[0]-c[0],y2=d[1]-c[1];const det=x1*y2-y1*x2;const n=Math.hypot(x1,y1)*Math.hypot(x2,y2);if(n<1e-12||Math.abs(det)/n<0.02)return null;const t=((c[0]-a[0])*y2-(c[1]-a[1])*x2)/det;return [a[0]+x1*t,a[1]+y1*t];}
const cercle=(a,b,c)=>{const s2=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));return s2>1e-9?D2(a,b)*D2(b,c)*D2(a,c)/(2*s2):1e9;}; // rayon du cercle par 3 points
const dedupe=(P,tol)=>{const o=[];P.forEach(p=>{if(!o.length||D2(o[o.length-1],p)>tol)o.push([p[0],p[1]]);});return o;};
// Douglas-Peucker (itératif)
export function rdp(P,tol){const n=P.length;if(n<3)return P.map(p=>p.slice());const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];while(st.length){const [i,j]=st.pop();let dm=0,k=-1;for(let q=i+1;q<j;q++){const d=projSeg(P[i],P[j],P[q]).d;if(d>dm){dm=d;k=q;}}if(k>0&&dm>tol){keep[k]=1;st.push([i,k],[k,j]);}}return P.filter((_,i)=>keep[i]).map(p=>p.slice());}

/* ── allers-retours : un sommet où le trait repart sur lui-même n'est pas un coude ── */
export function sansPointes(P0,max=164){let P=dedupe(P0,0.01);let guard=0;
  for(let i=1;i<P.length-1&&guard++<20000;){const t=Math.abs(nA(ang(P[i],P[i+1])-ang(P[i-1],P[i])))/DEG;if(t<max){i++;continue;}
    const d0=D2(P[i-1],P[i]),d1=D2(P[i],P[i+1]);
    if(i===P.length-2&&d1<=Math.min(d0,1))P.pop();      // le trait revient un peu en arrière à la toute fin : le bout reste au plus loin
    else P.splice(i,1);
    P=dedupe(P,0.01);i=Math.max(1,i-1);}
  return P;}

/* ── droits + coudes ──
   o : {dmin: distance mini entre deux coudes (2 jambes recoupées), tol: cassures lissées (règle du chef, 0,35 m), grand: rayon à partir duquel un arrondi est rendu à part}
   → {pts, arcs:[{a,b,R,dev}] (indices dans pts : arc de grand rayon, points du plan gardés), etires, coudes} */
export function redresse(P0,o={}){const dmin=o.dmin||1.05,tol=o.tol===undefined?0.35:o.tol,grand=o.grand||18;const rep={etires:0,coins:0};
  let P=sansPointes(P0);if(P.length<3)return {pts:P,arcs:[],...rep};
  P=rdp(P,0.012);const n=P.length;if(n<3)return {pts:P,arcs:[],...rep};
  const L=i=>D2(P[i],P[i+1]);const T=new Array(n).fill(0);for(let i=1;i<n-1;i++)T[i]=nA(ang(P[i],P[i+1])-ang(P[i-1],P[i]));
  // 1) virages : suite de sommets qui tournent du même côté, à moins de lien l'un de l'autre (le lien grandit avec le rayon : un arrondi large a de longs traits)
  const G=[];for(let i=1;i<n-1;i++){if(Math.abs(T[i])<0.4*DEG)continue;const g=G[G.length-1];
      if(g&&Math.sign(T[i])===g.sg&&Math.abs(T[i])<=80*DEG&&Math.abs(T[g.j])<=80*DEG){let d=0;for(let k=g.j;k<i;k++)d+=L(k);const a=Math.max(Math.abs(T[i]),Math.abs(T[g.j]));
        /* même arrondi : pas serré (un chanfrein, un coude dessiné) ; ou grand arc régulier (petits angles, traits de longueurs voisines) */
        const court=d<=Math.min(0.62,dmin*0.6);const regul=!court&&a<=11*DEG&&d<=20&&(g.n===1?a<=8.2*DEG:(d<=g.pas*2.1&&(d>=g.pas*0.25||Math.abs(T[i])<4*DEG)));
        if(court||(regul&&!(g.n>1&&g.court))){g.j=i;g.n++;g.th+=T[i];g.pas=g.n===2?d:(g.pas*(g.n-2)+d)/(g.n-1);g.court=g.court&&court;continue;}}
      G.push({i,j:i,n:1,th:T[i],sg:Math.sign(T[i]),pas:0.62,court:true});}
  // 2) chaque virage → un sommet, plusieurs coudes, ou un arc gardé
  const V=[{p:P[0].slice()}];const arcs=[];
  G.forEach(g=>{const a=Math.abs(g.th);const l=(()=>{let d=0;for(let k=g.i;k<g.j;k++)d+=L(k);return d;})();
    const tels=()=>{for(let k=g.i;k<=g.j;k++)V.push({p:P[k].slice()});};if(g.n===1){tels();return;}
    const R=a<=1e-3?1e9:g.n>=3?Math.min(cercle(P[g.i],P[Math.round((g.i+g.j)/2)],P[g.j]),l/(a*(g.n-1)/g.n)*1.05):l/(a*(g.n-1)/g.n);if(!g.court&&(g.n===2||a<9.5*DEG)){tels();return;} /* deux déviations qui se suivent, léger galbe : des sommets comme les autres */
    const A0=P[g.i-1],A1=P[g.i],B0=P[g.j],B1=P[g.j+1];
    if(R>=grand&&g.n>=3){const q=P.slice(g.i,g.j+1);const s=V.length;q.forEach(p=>V.push({p:p.slice(),arc:1}));arcs.push({v0:V[s],v1:V[V.length-1],R,dev:a/DEG});return;}
    if(a>=165*DEG){ /* demi-tour arrondi (lyre serrée) : deux coudes au large */const m=P[Math.round((g.i+g.j)/2)];const t=[Math.cos(ang(A0,A1)+g.sg*Math.PI/2),Math.sin(ang(A0,A1)+g.sg*Math.PI/2)];const X=croise(A0,A1,m,[m[0]+t[0],m[1]+t[1]]),Y=croise(B0,B1,m,[m[0]+t[0],m[1]+t[1]]);if(X&&Y){V.push({p:X},{p:Y});rep.coins++;return;}}
    // nombre de coudes : le moins possible, écart au plan ≤ 30 cm, et des coudes posables (≥ dmin entre deux)
    let k=1;while(k<8&&R*(1/Math.cos(a/2/k)-1)>0.30&&2*R*Math.tan(a/2/(k+1))>=dmin*1.12)k++;
    if(k>1){const q=[k,k+1,k+2].find(q=>2*R*Math.tan(a/2/q)>=dmin*1.12&&Math.abs(a/DEG/q/15-Math.round(a/DEG/q/15))<0.12);if(q)k=q;} /* plutôt des coudes de catalogue (15, 30, 45°) */
    if(k===1){const X=croise(A0,A1,B0,B1);if(X&&D2(X,A1)<=Math.max(1.2,l*1.2)&&D2(X,B0)<=Math.max(1.2,l*1.2)){V.push({p:X});rep.coins++;return;}
      V.push({p:P[Math.round((g.i+g.j)/2)].slice()});rep.coins++;return;}
    // polygone tangent à l'arrondi : k sommets, directions régulièrement tournées de l'entrée à la sortie
    const t0=ang(A0,A1),c=(()=>{ /* centre : à R de l'entrée, côté du virage */const m=P[Math.round((g.i+g.j)/2)];const th=t0+g.th/2;return [m[0]-Math.sin(th)*g.sg*R,m[1]+Math.cos(th)*g.sg*R];})();
    const dirs=[];for(let q=0;q<=k;q++)dirs.push(t0+g.th*q/k);const tan=q=>{if(q===0)return [A0,A1];if(q===k)return [B0,B1];const th=dirs[q];const o1=[c[0]+Math.sin(th)*g.sg*R,c[1]-Math.cos(th)*g.sg*R];return [o1,[o1[0]+Math.cos(th),o1[1]+Math.sin(th)]];};
    let ok=true;const W=[];for(let q=0;q<k;q++){const u=tan(q),v=tan(q+1);const X=croise(u[0],u[1],v[0],v[1]);if(!X){ok=false;break;}W.push({p:X});}
    if(ok)V.push(...W);else V.push({p:P[g.i].slice()},{p:P[g.j].slice()});rep.coins++;});
  V.push({p:P[n-1].slice()});
  // 3) deux sommets trop près pour deux coudes : même sens → un seul (croisement) ; sens contraires → petit décroché lissé, ou baïonnette étirée (30° ou 45°, posable)
  let g2=0,bouge=true;while(bouge&&g2++<400){bouge=false;
    for(let i=1;i<V.length-2;i++){const a=V[i],b=V[i+1];if(a.arc||b.arc)continue;const d=D2(a.p,b.p);if(d>=dmin)continue;const p=V[i-1].p,q=V[i+2].p;const ta=nA(ang(a.p,b.p)-ang(p,a.p)),tb=nA(ang(b.p,q)-ang(a.p,b.p));
      if(Math.abs(ta)>95*DEG&&Math.abs(tb)>95*DEG&&Math.sign(ta)!==Math.sign(tb)){V.splice(i,2);bouge=true;break;} /* le trait recule puis repart (deux pièces qui se chevauchent) : effacé */
      if(Math.abs(ta)<0.5*DEG){V.splice(i,1);bouge=true;break;}if(Math.abs(tb)<0.5*DEG){V.splice(i+1,1);bouge=true;break;}
      if(Math.sign(ta)===Math.sign(tb)){if(Math.abs(ta+tb)>=150*DEG){if(d<0.5){V.splice(i,2);bouge=true;break;}continue;} /* à moins de 50 cm, un demi-tour = un trait qui revient sur ses pas */const X=croise(p,a.p,b.p,q);if(X&&D2(X,a.p)<=1.3&&D2(X,b.p)<=1.3){V.splice(i,2,{p:X});rep.coins++;bouge=true;break;}continue;}
      // baïonnette : décalage entre les deux droits
      const th=ang(p,a.p),u=[Math.cos(th),Math.sin(th)],nn=[-u[1],u[0]];const off=(b.p[0]-a.p[0])*nn[0]+(b.p[1]-a.p[1])*nn[1];const m=[(a.p[0]+b.p[0])/2,(a.p[1]+b.p[1])/2];
      const L0=D2(p,a.p),L1=D2(b.p,q);
      if(Math.abs(off)<=tol){ /* petit décroché : lissé — les deux droits se rejoignent s'ils se croisent près, sinon un seul point au milieu (la suite l'efface s'il ne sert à rien) */
        const X=croise(p,a.p,b.p,q);V.splice(i,2,{p:X&&D2(X,m)<=1.2?X:m});bouge=true;break;}
      const al=Math.asin(Math.min(1,Math.abs(off)/(dmin*1.04)));const st=[45,30,15].map(x=>x*DEG).find(x=>x<=al+1e-6)||15*DEG;const demi=Math.abs(off)/Math.tan(st)/2;if(a.et||demi>L0*0.45||demi>L1*0.45)continue;
      const t1=ang(b.p,q);const A=[m[0]-u[0]*demi-nn[0]*off/2,m[1]-u[1]*demi-nn[1]*off/2],B=[m[0]+Math.cos(t1)*demi+nn[0]*off/2,m[1]+Math.sin(t1)*demi+nn[1]*off/2];
      if(D2(A,B)<dmin*0.98)continue;V.splice(i,2,{p:A,et:1},{p:B,et:1});rep.etires++;bouge=true;break;}}
  // 3 bis) petite cassure collée à un coude (bout de coude dessiné de travers) : le droit d'après est prolongé jusqu'au coude
  for(let i=1;i<V.length-1;i++){if(V[i].arc)continue;const t=nA(ang(V[i].p,V[i+1].p)-ang(V[i-1].p,V[i].p));if(Math.abs(t)>=25*DEG)continue;
    for(const s of [-1,1]){const j=i+s;if(j<1||j>V.length-2||V[j].arc)continue;const tj=nA(ang(V[j].p,V[j+1].p)-ang(V[j-1].p,V[j].p));if(Math.abs(tj)<Math.max(25*DEG,1.6*Math.abs(t))||D2(V[i].p,V[j].p)>2.2)continue;
      const X=s<0?croise(V[j-1].p,V[j].p,V[i].p,V[i+1].p):croise(V[i-1].p,V[i].p,V[j].p,V[j+1].p);if(!X||D2(X,V[j].p)>tol)continue;const lo=Math.min(i,j);V.splice(lo,2,{p:X});i=Math.max(0,lo-1);break;}}
  // 4) règle du chef : droit entre les vrais angles, cassures < tol lissées ; les arcs gardés ne bougent pas
  const out=[];const pushR=Q=>{rdp(Q.map(v=>v.p),tol).forEach(p=>{const v=Q.find(x=>x.p[0]===p[0]&&x.p[1]===p[1]);if(v&&out[out.length-1]!==v)out.push(v);});};
  let cur=0;arcs.forEach(a=>{const s=V.indexOf(a.v0),e=V.indexOf(a.v1);pushR(V.slice(cur,s+1));for(let k=s;k<=e;k++)if(out[out.length-1]!==V[k])out.push(V[k]);cur=e;});pushR(V.slice(cur));
  // 5) sommets presque droits (moins de 0,8°) : effacés
  for(let i=1;i<out.length-1;){if(!out[i].arc&&Math.abs(nA(ang(out[i].p,out[i+1].p)-ang(out[i-1].p,out[i].p)))<0.8*DEG&&projSeg(out[i-1].p,out[i+1].p,out[i].p).d<=tol)out.splice(i,1);else i++;}
  return {pts:out.map(v=>v.p),arcs:arcs.map(a=>({a:out.indexOf(a.v0),b:out.indexOf(a.v1),R:a.R,dev:a.dev})).filter(a=>a.a>=0&&a.b>a.a),...rep};}

/* ── arc de grand rayon redessiné tangent à ses deux droits : en fausses coupes à chaque barre (R ≥ 90 m), en coudes de 15° (30° quand ils
   seraient trop près), ou en arc régulier (fin) pour une courbe cintrée ──
   → {pts, a, b} (indices du 1er et du dernier sommet de l'arc) ou null */
export function arcEnCoudes(P,a,o={}){const dmin=o.dmin||1.05;const A0=P[a.a-1]||P[a.a],A1=P[a.a],B0=P[a.b],B1=P[a.b+1]||P[a.b];const d0=a.a>0?ang(A0,A1):ang(P[a.a],P[a.a+1]),d1=a.b<P.length-1?ang(B0,B1):ang(P[a.b-1],P[a.b]);
  let th=0;for(let i=a.a;i<=a.b;i++){const u=i===a.a?d0:ang(P[i-1],P[i]),v=i===a.b?d1:ang(P[i],P[i+1]);th+=nA(v-u);}const sg=Math.sign(th)||1,ab=Math.abs(th);const R=a.R;
  const fc=!o.fin&&R>=90;const pas=o.fin?4:fc?Math.min(7.2,12/R/DEG):2*R*Math.tan(7.5*DEG)>=dmin*1.1?15:30;const k=Math.max(o.fin?3:1,fc?Math.ceil(ab/DEG/pas-1e-6):Math.round(ab/DEG/pas));const m=P[Math.round((a.a+a.b)/2)];const tm=d0+th/2;const c=[m[0]-Math.sin(tm)*sg*R,m[1]+Math.cos(tm)*sg*R];
  const tan=q=>{if(q===0)return a.a>0?[A0,A1]:[A1,[A1[0]+Math.cos(d0),A1[1]+Math.sin(d0)]];if(q===k)return a.b<P.length-1?[B0,B1]:[B0,[B0[0]+Math.cos(d1),B0[1]+Math.sin(d1)]];const t=d0+th*q/k;const o1=[c[0]+Math.sin(t)*sg*R,c[1]-Math.cos(t)*sg*R];return [o1,[o1[0]+Math.cos(t),o1[1]+Math.sin(t)]];};
  let W=[];
  if(o.fin){ /* courbe cintrée : le cercle tangent aux deux droits, de son point de départ à son point d'arrivée */if(a.a===0||a.b===P.length-1)return null;const X=croise(A0,A1,B0,B1);if(!X)return null;const r=D2(X,m)/(1/Math.cos(ab/2)-1);if(!(r>0)||Math.abs(r/R-1)>0.4)return null;const l=r*Math.tan(ab/2);const u0=[Math.cos(d0),Math.sin(d0)],u1=[Math.cos(d1),Math.sin(d1)];const T0=[X[0]-u0[0]*l,X[1]-u0[1]*l],T1=[X[0]+u1[0]*l,X[1]+u1[1]*l];
    if((T0[0]-A0[0])*u0[0]+(T0[1]-A0[1])*u0[1]<0.5||(B1[0]-T1[0])*u1[0]+(B1[1]-T1[1])*u1[1]<0.5)return null;const C=[T0[0]-Math.sin(d0)*sg*r,T0[1]+Math.cos(d0)*sg*r];for(let q=0;q<=k;q++){const t=d0+th*q/k;W.push(q===0?T0:q===k?T1:[C[0]+Math.sin(t)*sg*r,C[1]-Math.cos(t)*sg*r]);}}
  else for(let q=0;q<k;q++){const u=tan(q),v=tan(q+1);const X=croise(u[0],u[1],v[0],v[1]);if(!X)return null;W.push(X);}
  /* garde-fou : l'arc redessiné reste sur le plan, dans l'ordre */const L0=P.slice(a.a,a.b+1);if(W.some(p=>projette(L0,p).d>0.8))return null;for(let q=1;q<W.length;q++)if(Math.abs(nA(ang(W[q-1],W[q])-(d0+th*(o.fin?q-0.5:q)/k)))>20*DEG)return null;
  const av=P.slice(0,a.a+(a.a>0?0:1)),ap=P.slice(a.b+(a.b<P.length-1?1:0));return {pts:av.concat(W,ap),a:av.length,b:av.length+W.length-1,fc};}

/* ── ligne décalée droit par droit (décalage signé de chaque droit : + à gauche du sens de tracé), sommets au croisement des droits décalés ── */
export function decale(P,off){const n=P.length;if(n<2)return P.map(p=>p.slice());const S=[];for(let i=0;i<n-1;i++){const t=ang(P[i],P[i+1]);const o=off[i]||0;const nx=-Math.sin(t)*o,ny=Math.cos(t)*o;S.push([[P[i][0]+nx,P[i][1]+ny],[P[i+1][0]+nx,P[i+1][1]+ny],t]);}
  const out=[S[0][0]];for(let i=1;i<S.length;i++){const u=S[i-1],v=S[i];const d=Math.abs(nA(v[2]-u[2]));const X=d>4*DEG?croise(u[0],u[1],v[0],v[1]):null;out.push(X&&D2(X,P[i])<=3?X:[(u[1][0]+v[0][0])/2,(u[1][1]+v[0][1])/2]);}
  out.push(S[S.length-1][1]);return out;}
// décalage de chaque droit de P vers d'autres traits (near(p, dir) → [décalages signés]) ; un droit sans voisin prend celui du plus proche qui en a un
export function decalages(P,near,choix){const o=[];for(let i=1;i<P.length;i++){const L=D2(P[i-1],P[i]),t=ang(P[i-1],P[i]);const k=Math.max(3,Math.min(60,Math.round(L)));const v=[];for(let q=0;q<k;q++){const f=(q+0.5)/k;const p=[P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f];const r=near(p,t);if(r&&r.length)v.push(choix(r));}
    v.sort((a,b)=>a-b);o.push(v.length>=Math.max(1,k*0.3)?v[Math.floor(v.length/2)]:null);}
  /* un droit court (jambe de baïonnette, de lyre) se mesure mal : il prend l'écart du droit d'à côté */const long=[];for(let i=1;i<P.length;i++)long.push(D2(P[i-1],P[i])>=2.4);if(o.some((v,i)=>v!=null&&long[i]))for(let i=0;i<o.length;i++)if(!long[i])o[i]=null;
  return o.map((v,i)=>{if(v!=null)return v;for(let k=1;k<o.length;k++){if(o[i-k]!=null)return o[i-k];if(o[i+k]!=null)return o[i+k];}return 0;});}

/* ── ligne au milieu d'une paire aller / retour : chaque coude de l'aller avec le même coude du retour ──
   A : aller redressé ; B : [retours redressés] ; demi : décalage (moitié de l'écart) de chaque droit de l'aller vers le retour, pour ce qui n'a pas de vis-à-vis */
export function axeEntre(A,B,demi,max=2.2){const tr=(P,i)=>i>0&&i<P.length-1?nA(ang(P[i],P[i+1])-ang(P[i-1],P[i])):null;const D=decale(A,demi);const R=[];B.forEach((P,k)=>P.forEach((p,i)=>R.push({p,t:tr(P,i),k,i,bout:i===0||i===P.length-1})));
  const out=[];const pris=new Set();A.forEach((p,i)=>{const t=tr(A,i);let b=null;R.forEach((r,q)=>{if(pris.has(q))return;const d=D2(r.p,p);if(d>max)return;
        if(t===null){if(!r.bout)return;}else{if(r.t===null)return;if(Math.abs(nA(r.t-t))>38*DEG)return;if(Math.abs(t)>10*DEG&&Math.sign(r.t)!==Math.sign(t))return;}
        /* le vis-à-vis est du côté du retour, pas plus loin le long du tuyau */const s=D2(D[i],[(p[0]+r.p[0])/2,(p[1]+r.p[1])/2]);const sc=s+d*0.15;if(s>1.1)return;if(!b||sc<b.sc)b={sc,q,r};});
    if(b){pris.add(b.q);out.push({p:[(p[0]+b.r.p[0])/2,(p[1]+b.r.p[1])/2],v:1});}
    else out.push({p:D[i],v:0});}); /* sans vis-à-vis : décalé de la moitié de l'écart (la suite lisse ce qui ne sert à rien) */
  return out.map(o=>o.p);}

/* ── départ d'antenne : au croisement de son 1er droit et de la ligne mère (à moins de max), sinon au plus près ── */
export function accroche(P,M,max=2.5){const p=P[0],q=P[1];let b=null;for(let i=1;i<M.length;i++){const X=croise(p,q,M[i-1],M[i]);if(!X)continue;const r=projSeg(M[i-1],M[i],X);if(r.d>0.02)continue;const d=D2(X,p);if(d<=max&&(!b||d<b.d)&&D2(X,q)>0.6)b={d,p:X};}
  const pr=projette(M,p);if(b&&b.d<=Math.max(0.6,pr.d*2.2))return {p:b.p,m:projette(M,b.p).m,d:pr.d};return {p:[pr.x,pr.y],m:pr.m,d:pr.d};}

/* ── départ d'antenne avec un coude à moins d'un mètre du té (le té et le coude ne rentrent pas) : le 2e droit est prolongé jusqu'à la ligne mère, si ça bouge peu ── */
export function departNet(P,M,max=1.3){if(P.length<3||D2(P[0],P[1])>=0.95)return P;const t=Math.abs(nA(ang(P[1],P[2])-ang(P[0],P[1])));if(t>75*DEG)return P;let b=null;for(let i=1;i<M.length;i++){const X=croise(P[1],P[2],M[i-1],M[i]);if(!X||projSeg(M[i-1],M[i],X).d>0.02)continue;const d=D2(X,P[0]);if(d<=max&&(!b||d<b.d))b={d,p:X};}
  return b&&D2(b.p,P[2])>0.6?[b.p].concat(P.slice(2)):P;}
export const croisement=croise;

/* ── écart entre la ligne et le plan, mètre par mètre : near(p) → distance au trait du plan le plus proche (null = rien à moins de 3 m) ── */
export function ecartPlan(P,near,pas=1){const L=longueur(P);if(!(L>0))return null;const n=Math.max(2,Math.ceil(L/pas));let s=0,mx=0,mxm=0,hors=0,k=0;const zones=[];let z=null;let acc=0,i=1;for(let q=0;q<=n;q++){const m=L*q/n;while(i<P.length-1&&acc+D2(P[i-1],P[i])<m){acc+=D2(P[i-1],P[i]);i++;}const l=D2(P[i-1],P[i])||1e-9,f=Math.max(0,Math.min(1,(m-acc)/l));const d=near([P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f]);k++;
    if(d==null){hors++;if(z)z.m1=m;else zones.push(z={m0:m,m1:m});}else{z=null;s+=d;if(d>mx){mx=d;mxm=m;}}}
  return {moy:k>hors?s/(k-hors):null,max:mx,m:mxm,hors:hors/k*L,zones:zones.filter(x=>x.m1-x.m0>=1.5)};}
