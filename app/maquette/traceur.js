// Traceur : sommets → pièces catalogue posées selon les règles. Fonctions pures, sans DOM.
// Une « conduite » = polyligne (m) + DN + spéciaux (tés, vannes, réductions, bouchons) → chaîne de pièces avec positions, soudures, notes.
import {endKindOf,endTxt} from './extremites.js'; // 14/10 soir (lot T1) : extrémités de ligne (contrat C1)
const rad=a=>a*Math.PI/180,deg=r=>r*180/Math.PI;const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
export const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
/* 17/12/2026 soir (Ethan : « rue en cintre, flexion des tubes ; si je dessine tel quel ça me met des coudes partout, rajoute des soudures, alors que je n'aurais
   aucun coude sur cette partie ») — COURBE CINTRÉE (flexion élastique sur chantier) : rayon mini par DN, Brugg PREMANT fiche PRE 6.265 « Bending radius for
   elastic-plastic strain on site » (DN 20 → 250) ; au-delà : 620 × Ø extérieur acier (même rapport). Remplaçable par rules.rayonCintrageMin {DN: m}. */
export const RAYON_CINTRAGE={20:19,25:23,32:29,40:33,50:41,65:51,80:60,100:77,125:95,150:115,200:150,250:170};
export function polyLen(pts){let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L;}
// 14/10 (édition du tracé) : nature d'un té vertical — « purge » (branche vers le haut) ou « vidange » (branche vers le bas, OU té droit branche vers le haut :
// Ethan « les vidanges peuvent être des tés droits vers le haut »). sp.vert = sens de la branche, sp.pvKind = nature ; absent sur les anciens tracés → déduit du sens.
export const pvKindOf=sp=>sp&&sp.pvKind?sp.pvKind:(sp&&sp.vert==='down'?'vidange':'purge');
export const pvLabel=sp=>{const k=pvKindOf(sp);return k==='purge'?'purge ▲':(sp&&sp.vert==='up'?'vidange ▲ té droit':'vidange ▼');};
export function ptAt(pts,m){let d=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const s=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d+s>=m-1e-9){const t=s?(m-d)/s:0;return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,th:Math.atan2(b[1]-a[1],b[0]-a[0]),i};}d+=s;}const a=pts[pts.length-2]||pts[0],b=pts[pts.length-1];return {x:b[0],y:b[1],th:Math.atan2(b[1]-a[1],b[0]-a[0]),i:pts.length-1};}
export function projOnPoly(pts,q){let best={d:1e9,m:0,i:1};let acc=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const vx=b[0]-a[0],vy=b[1]-a[1];const L=Math.hypot(vx,vy)||1e-9;let t=((q[0]-a[0])*vx+(q[1]-a[1])*vy)/(L*L);t=Math.max(0,Math.min(1,t));const px=a[0]+vx*t,py=a[1]+vy*t;const d=Math.hypot(q[0]-px,q[1]-py);if(d<best.d)best={d,m:acc+L*t,i,px,py,side:Math.sign((q[0]-px)*(-vy)+(q[1]-py)*vx)||1};acc+=L;}return best;}
// décale une polyligne latéralement (entraxe) : vraie parallèle — chaque tronçon est décalé, les sommets sont à l'intersection des tronçons décalés (angles conservés), les extrémités perpendiculairement
export function offsetPoly(pts,off){if(!off)return pts.map(p=>p.slice());if(pts.length<2)return pts.map(p=>p.slice());
  /* 30/10 : deux sommets au même endroit (sommet doublé, DXF…) : le décalage se calcule sur les sommets DISTINCTS (le segment de longueur nulle n'a pas de direction →
     il fabriquait un faux demi-tour de 180°), puis chaque sommet d'origine reprend le point décalé de son jumeau — même nombre de points, mêmes indices */
  const uniq=[],idx=[];pts.forEach(p=>{const u=uniq[uniq.length-1];if(u&&Math.hypot(p[0]-u[0],p[1]-u[1])<=1e-6)idx.push(uniq.length-1);else{uniq.push(p);idx.push(uniq.length-1);}});
  if(uniq.length<2)return pts.map(p=>p.slice());const outU=offsetUniq(uniq,off);return idx.map(j=>outU[j].slice());}
function offsetUniq(pts,off){const n=pts.length;
  const segs=[];for(let i=1;i<n;i++){const a=pts[i-1],b=pts[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-9;const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;const nx=uy,ny=-ux;segs.push({a:[a[0]+nx*off,a[1]+ny*off],b:[b[0]+nx*off,b[1]+ny*off],ux,uy});}
  const out=[segs[0].a.slice()];
  for(let i=1;i<segs.length;i++){const s1=segs[i-1],s2=segs[i];const den=s1.ux*s2.uy-s1.uy*s2.ux;
    if(Math.abs(den)<1e-9){out.push(s1.b.slice());continue;} // colinéaires
    const t=((s2.a[0]-s1.a[0])*s2.uy-(s2.a[1]-s1.a[1])*s2.ux)/den;const P=[s1.a[0]+s1.ux*t,s1.a[1]+s1.uy*t];
    // angle très fermé : le sommet décalé part loin → on le borne à 4 × off le long de la bissectrice (l'écart est signalé par les règles ensuite)
    const dx=P[0]-pts[i][0],dy=P[1]-pts[i][1];const d=Math.hypot(dx,dy);const lim=Math.abs(off)*4;if(d>lim){out.push([pts[i][0]+dx/d*lim,pts[i][1]+dy/d*lim]);}else out.push(P);}
  out.push(segs[segs.length-1].b.slice());return out;}
// répartition d'une longueur droite en barres entières + une chute (jamais > barre ; chute ≥ chuteMin sinon l'avant-dernière est recoupée)
export function splitBars(G,bar,chuteMin){if(G<=1e-6)return [];const n=Math.max(1,Math.ceil(G/bar-1e-6));if(n===1)return [G];let rem=G-bar*(n-1);if(rem<chuteMin){return [...Array(n-2).fill(bar),bar-(chuteMin-rem),chuteMin];}return [...Array(n-1).fill(bar),rem];}
/* buildConduit({pts, dn, cat, rules, specials, bar, head, endStart, endEnd, e, bypassTurn})
   specials : [{m, type:'tee'|'valve'|'reducer'|'endcap'|'bend3d', dnb, dn2, side, teeType, id}]
   head : {id, ref} — la conduite part d'une sortie de té (branche du té de la parente) : la soudure au bout de la branche compte
   endStart / endEnd : 'libre' | 'kit' (kit fin de ligne) | 'provisoire' (fond bombé soudé, à reprendre) | 'sousstation' (raccordement) | 'bypass' (les deux conduites se rejoignent)
     — 14/10 soir (lot T1, contrat C1) : + 'fondbombe_regard' (fond bombé, comme provisoire) · 'pec' 'insertion' 'attente' 'chaufferie' 'attente_chaufferie' (raccordements, comme sous-station)
     · 'bypass_extrusion' 'bypass_regard' (= ancien 'bypass') ; toutes possibles aux deux bouts (by-pass au départ : arc symétrique) — voir extremites.js
   riserStart / riserEnd : 27/10 (Ethan : « en SST pouvoir choisir si c'est des coudes de remontée pour bien compter une paire de coudes du DN » ; 27/10 soir : « deux soudures
     en plus pré-isolé puis le point de la SST, comme avant » ; pas de vanne) — vrai / faux : REMONTÉE au bout « raccordement » (sous-station, chaufferie…) : par conduite, un coude
     90° pré-isolé du DN (catalogue, compté et commandé comme les autres) soudé au bout du tube — la conduite monte dans le local — puis le raccordement :
     tube → coude = soudure enterrée (manchonnée, comptée) ; coude → raccordement = POINT SST (sst:true — 27/10 soir, Ethan : « à l'intérieur : ne compte ni soudure ni
     manchon, c'est dans le chiffrage de la SST (by-pass, vannes…) ; juste le point à prendre en photo, en production une SST du DN »). Une paire de coudes = un par conduite.
     Dessinée « dépliée » dans l'axe au-delà du bout : PK < 0 (départ) ou > Ltot (fin), pièces riser:true.
   → {pieces:[{kind, id, L, m0, m1, mc, angle, turn, legIn, legOut, long, R, x, y, th, path:[[x,y]...], ref, dn, dn2, note, err, key}], welds:[{i, m, x, y, dev, between}], notes:[{kind,txt,m}], length} */
export function buildConduit(o){
  const {pts,dn,cat,rules}=o;const specials=(o.specials||[]).slice().sort((a,b)=>a.m-b.m);const notes=[];const bar=o.bar||rules.barreParDefaut||12;const chuteMin=rules.chuteMin,legMin=rules.jambeMin,devMax=rules.devMax;
  const Ltot=polyLen(pts);const casing=cat.casing(dn);const B=cat.bend(dn);
  // DN par tronçon : une réduction change le DN de tout ce qui suit (gaine, jambes de coude, manchons, références) — dnAt(m) = DN en vigueur au chaînage m (la réduction elle-même : DN amont, dn2 aval)
  const reds=specials.filter(sp=>sp.type==='reducer'&&sp.dn2).sort((a,b)=>a.m-b.m);const dnAt=m=>{let d=dn;for(const r of reds){if(m>r.m+1e-6)d=r.dn2;}return d;};
  // 27/10 (remontée SST) : chaînage « développé » u = m + sh — sh = place prise par une remontée au DÉPART (hauteur + jambe horizontale du coude haut, côté raccordement) ;
  // la remontée de FIN prolonge le chaînage au-delà de Ltot. Tous les nœuds sont en u ; pAt(u) place en plan (au-delà des bouts : dans l'axe, « déplié ») ; les PK rendus sont remis en plan (− sh) à la fin.
  // Sans remontée : sh = 0, Lu = Ltot, pAt = ptAt — strictement le comportement d'avant.
  const riserOn=(v,type)=>!!v&&endKindOf(type)==='endpoint';const hS=riserOn(o.riserStart,o.endStart),hE=riserOn(o.riserEnd,o.endEnd);
  const BS=hS?cat.bend(dnAt(0)):null,BE=hE?cat.bend(dnAt(Ltot)):null;const sh=hS?BS.legs[0]+BS.legs[1]:0;
  /* 16/12 (lot H, Ethan : « voir les altimétries en 3D… pour des lyres verticales ») — LYRE VERTICALE (spécial type 'lyreV' : m = PK du début en plan, W = largeur en plan,
     H = hauteur, dir 'down' (défaut) | 'up') : 4 coudes 90° en élévation — la ligne reste DROITE en plan, le chaînage développé s'allonge de 2H par lyre (les deux jambes
     verticales). En plan (19/12) : vue de DESSUS — la conduite reste sur son tracé, une jambe verticale n'est qu'un point (ses soudures s'y empilent : les dessins les écartent).
     PK rendus : en plan (une jambe verticale = PK de son pied). Sans lyre verticale : LV vide, tout est strictement comme avant. */
  /* 17/12 (Ethan : « mettre lyre verticale ou en passage sur la vue 3D… orienter mes coudes ») — PASSAGE = même pièce avec des coudes de A° < 90 (45, 30, 15) :
     jambes INCLINÉES (longueur développée Ld = H / sin A, emprise en plan Lp = H / tan A), palier de W au fond ; emprise totale en plan F = W + 2 Lp ;
     le chaînage développé s'allonge de 2 (Ld − Lp). A = 90 (défaut) : la lyre verticale d'avant, à l'identique (Lp = 0, Ld = H). */
  const LV=[],lvErr=[];{let off=0,last=-Infinity;specials.filter(sp=>sp.type==='lyreV').forEach(sp=>{const H=+sp.H,W=+sp.W;if(!(H>0)||!(W>0)||!isFinite(+sp.m))return;
    const A=Math.round(Math.max(5,Math.min(90,+sp.A||90))*10)/10;const vert=A>89.9;const Ld=vert?H:H/Math.sin(rad(A)),Lp=vert?0:H/Math.tan(rad(A));const F=W+2*Lp;const nm=vert?'lyre verticale':'passage';
    if(F>Ltot-0.05){lvErr.push([0,`${nm} (PK ${fmt(+sp.m)} m) : ${fmt(F)} m de long en plan, la ligne n'en fait que ${fmt(Ltot)} — réduis la largeur${vert?'':', la hauteur ou prends des coudes plus raides'}`]);return;}
    const mA=Math.max(0,Math.min(Ltot-F,+sp.m));if(mA<last-1e-6){lvErr.push([mA,`${nm} (PK ${fmt(mA)} m) : ${vert?'elle chevauche':'il chevauche'} la lyre verticale ou le passage précédent — écarte-les`]);return;}
    const U1=mA+off;LV.push({sp,id:sp.id,mA,W,H,A,vert,Ld,Lp,F,nm,cs:vert?0:Math.cos(rad(A)),sn:vert?1:Math.sin(rad(A)),dir:sp.dir==='up'?1:-1,off,U1,U2:U1+Ld,U3:U1+Ld+W,U4:U1+2*Ld+W,r:Math.min(H,1.5)});off+=2*(Ld-Lp);last=mA+F;});}
  const LVoff=LV.reduce((s,L)=>s+2*(L.Ld-L.Lp),0);
  /* 17/12/2026 soir (Ethan : « glisser mes angles, réorienter mon coude en face, à gauche, à droite » ; dessin : la descente posée SUR le coin, le coude du bas
     tourné vers la nouvelle direction) — JAMBE SUR UN COIN : une jambe VERTICALE (lyre 90°) posée sur un sommet du plan (à 2 cm près : main.js la pose au PK exact
     du sommet de CETTE conduite) prend le virage : la conduite descend (ou monte) au coin, le coude du bas de la jambe de départ (2/4) — ou le coude du haut de
     la jambe de fin (4/4) — part dans la nouvelle direction. Pas de coude de plan en plus (les deux coudes 90° de la jambe sont simplement tournés l'un par
     rapport à l'autre autour de la jambe). Une jambe INCLINÉE (passage) ne tourne pas en plan : un coin sur elle est signalé. */
  const lvCoin=m=>{for(const L of LV){if(!L.vert)continue;if(Math.abs(m-L.mA)<=0.02)return {L,k:1};if(Math.abs(m-(L.mA+L.F))<=0.02)return {L,k:2};}return null;};
  const lvIncl=m=>LV.find(L=>!L.vert&&((m>L.mA-0.02&&m<L.mA+L.Lp+0.02)||(m>L.mA+L.Lp+L.W-0.02&&m<L.mA+L.F+0.02)));
  const Lu=sh+Ltot+LVoff+(hE?BE.legs[0]+BE.legs[1]:0);
  const uOf=LV.length?m=>{let u=m+sh;for(const L of LV){const e1=L.mA+L.Lp,e2=e1+L.W,e3=L.mA+L.F;if(m>=e3-1e-9){u+=2*(L.Ld-L.Lp);continue;}if(m<=L.mA+1e-9)break;
    if(m<e1)return sh+L.U1+(m-L.mA)/L.cs;if(m<=e2)return sh+L.U2+(m-e1);return sh+L.U3+(m-e2)/L.cs;}return u;}:m=>m+sh; // PK en plan → u (jambe inclinée : PK / cos A)
  const planOfU=u=>{const v=u-sh;for(const L of LV){if(v<=L.U1+1e-9)return {m:v-L.off,z:0};if(v<L.U2-1e-9){const t=v-L.U1;return {m:L.mA+t*L.cs,z:L.dir*t*L.sn,leg:1,L,t};} // u → PK en plan, cote relative, jambe / dos
      if(v<=L.U3+1e-9)return {m:L.mA+L.Lp+(v-L.U2),z:L.dir*L.H,dos:true,L};if(v<L.U4-1e-9){const s2=v-L.U3;return {m:L.mA+L.Lp+L.W+s2*L.cs,z:L.dir*(L.H-s2*L.sn),leg:2,L,t:L.Ld-s2};}}return {m:v-LVoff,z:0};};
  const toPK=LV.length?u=>planOfU(u).m:u=>u-sh;lvErr.forEach(([mm,t])=>notes.push({kind:'err',m:uOf(mm),txt:t}));
  /* 17/12 soir : dessin rabattu sur un PARALLÈLE du tracé — abandonné le 19/12 (ci-dessous). cumV : PK des sommets (barres cintrées). */
  const cumV=[0];for(let i=1;i<pts.length;i++)cumV.push(cumV[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  /* 19/12 (Ethan, capture : « il faut absolument revoir le dessin des lyres verticales ») — plus de dessin RABATTU : les deux conduites s'écartaient sur toute la
     lyre (on croyait la conduite déviée, ou une lyre horizontale). En plan = vue de dessus : la lyre est SUR le tracé (comme le passage) ; les dessins la signalent
     (bande violette, ▼ ▲ aux jambes, tirets au fond, repère ⇅). */
  const vDraw=i=>pts[i].slice();
  const pAt=u=>{const q=LV.length?planOfU(u):null;const m=q?q.m:u-sh;
    if(m<-1e-9&&hS){const a=pts[0],b=pts[1]||pts[0];const th=Math.atan2(b[1]-a[1],b[0]-a[0]);return {x:a[0]+Math.cos(th)*m,y:a[1]+Math.sin(th)*m,th,i:1};}
    if(m>Ltot+1e-9&&hE){const a=pts[pts.length-2]||pts[0],b=pts[pts.length-1];const th=Math.atan2(b[1]-a[1],b[0]-a[0]);const d=m-Ltot;return {x:b[0]+Math.cos(th)*d,y:b[1]+Math.sin(th)*d,th,i:pts.length-1};}
    return ptAt(pts,m);};
  /* 10/12 (Ethan, recette L22 : « derrière la pénétration : acier nu ») — ZONES ACIER NU : o.nuZones = [[a, b]] (PK de la conduite, en plan) — la conduite y est en ACIER NU,
     dans le bâtiment, calorifugée sur place : barres de 6 m (rules.barreNu), coudes acier à souder à l'angle exact (rayon 1,5 × Ø ext.), pièces en acier ; soudures NUES (ni fils,
     ni manchon, ni moussage) ; une soudure de TRANSITION (pré-isolé → acier nu) au bord de la zone ; rien de pré-isolé à commander dedans. Sans zone : rien ne change. */
  const barNu=rules.barreNu||6;
  const NZ=(o.nuZones||[]).map(z=>[+z[0],+z[1]]).filter(z=>isFinite(z[0])&&isFinite(z[1])&&z[1]-z[0]>0.05).map(([za,zb])=>[za<=0.05?0:uOf(za),zb>=Ltot-0.05?Lu:uOf(zb)]);
  const inNu=u=>NZ.some(([za,zb])=>u>za+1e-6&&u<zb-1e-6);
  // 1) nœuds rigides le long du chaînage : coudes aux sommets (angle ≥ devMax), spéciaux ; départ/fin
  /* 17/12 soir : COURBES CINTRÉES — o.courbes = [[a, b]] (PK en plan sur CETTE conduite) : les sommets de la courbe (à 0,5 m près) ne font ni coude, ni fausse coupe,
     ni coupe : les barres suivent la courbe (flexion élastique), les soudures tombent seulement aux jonctions de barres. Rayon contrôlé plus bas (notes). */
  const CB=(o.courbes||[]).map(c=>[+c[0],+c[1]]).filter(c=>isFinite(c[0])&&isFinite(c[1])&&c[1]-c[0]>0.5).sort((x,y)=>x[0]-y[0]);const curv=[];
  const nodes=[{kind:'start',m:0}];let acc=0;const fcMax=rules.fausseCoupeMax===undefined?15:rules.fausseCoupeMax;const pas=rules.coudeAnglePas||15;
  // extrémités : la pièce de bout est un nœud rigide collé au départ / à la fin (kit = bouchon catalogue, provisoire = fond bombé soudé, sous-station = raccordement sans pièce, by-pass = coude 90° recoupé vers l'autre conduite)
  const endNode=(type,atStart)=>{const ek=endKindOf(type);if(!ek)return null;const sid='end:'+(atStart?'start':'end');const dl=dnAt(atStart?0:Ltot); // 14/10 soir (lot T1) : la pièce posée dépend de la famille du bout (extremites.js)
    if(ek==='endcap'){const ec=cat.endcap(dl);const L=ec.L||0.3;return {kind:'endcap',sub:type,m:atStart?L/2:Lu-L/2,L,legIn:L/2,legOut:L/2,sid,dn:dl,ref:type==='kit'?`kit fin de ligne DN${dl} (${ec.ref})`:type==='purge_dep'||type==='vidange_dep'?`kit fin de ligne DN${dl} (${ec.ref}) — ${type==='purge_dep'?'purge':'vidange'} déportée vers un regard (té collé au kit)`:type==='provisoire'?`fin de ligne provisoire DN${dl} — fond bombé soudé, à reprendre`:`fond bombé nu en regard DN${dl} — fond bombé soudé, acier nu dans le regard`};}
    if(ek==='endpoint'){const h=atStart?hS:hE;return {kind:'endpoint',sub:type,m:atStart?0:Lu,L:0,legIn:0,legOut:0,sid,dn:dl,riser:h?true:undefined,ref:(type==='sousstation'?(atStart?'raccordement (chaufferie / sous-station)':'raccordement sous-station'):endTxt(type))+(h?' — au bout du coude de remontée':'')};}
    if(ek==='bypass'){const L=legMin;const Bl=cat.bend(dl);return {kind:'bypassEnd',sub:type,atStart,m:atStart?L/2:Lu-L/2,L,legIn:L/2,legOut:L/2,sid,dn:dl,turn:o.bypassTurn||1,r:(o.e||casing+0.15)/2,ref:`${type==='bypass'?'by-pass':endTxt(type)} : coude 90° ${Bl.ref} recoupé (jambe ${fmt(legMin)} m) vers l'autre conduite`};}
    return null;};
  const nStart=endNode(o.endStart,true),nEnd=endNode(o.endEnd,false);if(nStart)nodes.push(nStart);
  // 27/10 soir : remontée = un coude 90° pré-isolé du DN soudé au bout du tube (vertex à une jambe du bout), le raccordement au bout de son autre jambe (au départ : symétrique, le plan commence à u = sh)
  const riserNodes=(atStart,Bl)=>{const dl=dnAt(atStart?0:Ltot);const sid='riser:'+(atStart?'start':'end')+':coude';
    const bend=m=>({kind:'bend',plane:'V',riser:true,atStart,m,angle:90,angleReal:90,resid:0,turn:1,legIn:Bl.legs[0],legOut:Bl.legs[1],sid,dn:dl,B:Bl});
    return [atStart?bend(Bl.legs[0]):bend(sh+Ltot+LVoff+Bl.legs[0])];};
  if(hS)nodes.push(...riserNodes(true,BS));if(hE)nodes.push(...riserNodes(false,BE));
  // coupes forcées (soudure coulissée à la main entre deux tubes) : nœud rigide sans longueur — les barres se réorganisent de part et d'autre (barres entières + chute)
  const dropCuts=new Set(o.dropCuts||[]),snapForce=new Set(o.snapForce||[]);const snapOut={droppedCuts:[],moved:[]}; /* 28/10 : la paire aller / retour décide ensemble (main.js) : coupes à retirer / pièces à coller d'office */
  (o.cuts||[]).forEach((cm,i)=>{const m=typeof cm==='object'&&cm?+cm.m:+cm;const cid=typeof cm==='object'&&cm&&cm.id!=null?cm.id:i;if(dropCuts.has(cid)){snapOut.droppedCuts.push(cid);if(m>0.05&&m<Ltot-0.05)notes.push({kind:'info',m:uOf(m),txt:`soudure coulissée au chaînage ${fmt(m)} m : c'est la même soudure que sa voisine sur l'autre conduite (à moins de ${fmt(rules.soudureProcheMin===undefined?0.3:rules.soudureProcheMin)} m) — retirée ici aussi`});return;}if(m>0.05&&m<Ltot-0.05)nodes.push({kind:'cut',m:uOf(m),L:0,legIn:0,legOut:0,sid:'cut:'+cid,cid});});
  NZ.forEach(([za,zb],k)=>[za,zb].forEach((u,e2)=>{const cid='nu:'+k+':'+e2;if(u>0.05&&u<Lu-0.05&&!dropCuts.has(cid))nodes.push({kind:'cut',m:u,L:0,legIn:0,legOut:0,sid:cid,cid,nuEdge:true});})); /* 10/12 : soudure de transition pré-isolé → acier nu */
  const covered=m=>specials.some(sp=>sp.type==='bend3d'&&Math.abs(sp.m-m)<=(sp.cover||1.3)); // sommets « mangés » par un coude de jeu en altimétrie (la cassure en plan fait partie du coude 3D)
  let lastH=null;for(let i=1;i<pts.length-1;i++){const d0=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc+=d0;if(d0>1e-6)lastH=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]);const d1=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);if(d1<=1e-6||lastH===null)continue; /* 30/10 : sommet doublé (deux points au même endroit) : pas de virage ici, le cap se mesure au segment suivant */if(covered(acc))continue;const h0=lastH,h1=Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]);const t=deg(norm(h1-h0));
    if(LV.length){const lc=lvCoin(acc);if(lc){lc.L['coin'+lc.k]={vertex:i,t:+t.toFixed(2)};continue;} /* 17/12 soir : coin pris par la jambe verticale (pas de coude de plan) */
      const li=lvIncl(acc);if(li&&Math.abs(t)>=devMax)notes.push({kind:'err',m:uOf(acc),txt:`passage PK ${fmt(li.mA)} m : le coin du sommet ${i} (${fmt(Math.abs(t))}°) tombe sur une jambe inclinée — une jambe inclinée ne tourne pas en plan : écarte le passage du coin, ou prends des coudes 90° (lyre verticale) et pose la jambe sur le coin`});}
    if(CB.length){const cb=CB.find(c=>acc>=c[0]-0.5&&acc<=c[1]+0.5);if(cb){curv.push({i,acc,t,d0,d1,cb});continue;}} /* 17/12 soir : sommet d'une courbe cintrée — le tube suit, rien ici */
    if(NZ.length&&inNu(uOf(acc))&&Math.abs(t)>=devMax){const dl=dnAt(acc);const A=Math.min(165,Math.max(1,Math.round(Math.abs(t))));const R=1.5*cat.od(dl);const T=+(R*Math.tan(rad(A)/2)).toFixed(4); /* 10/12 : acier nu — coude acier à souder, recoupé à l'angle exact (pas de pas de 15°, pas de fausse coupe) */
      nodes.push({kind:'bend',nu:true,m:uOf(acc),angle:A,angleReal:+Math.abs(t).toFixed(2),resid:0,turn:t>=0?1:-1,legIn:T,legOut:T,vertex:i,dn:dl,B:{R,legs:[T,T],std:[A],anyAngle:true,ref:'coude acier DN'+dl}});continue;}
    if(Math.abs(t)<fcMax){nodes.push({kind:'dev',m:uOf(acc),ang:t,fc:Math.abs(t)>=devMax,vertex:i});} /* 23/10 : vertex → la soudure sait quel sommet la crée (✂ Supprimer cette soudure) */ // en dessous de fausseCoupeMax : pas de coude — la barre est coupée là ; ≤ devMax : simple déviation au manchon, au-delà : fausse coupe (tubes coupés en biais)
    else{let A=Math.round(Math.abs(t)/pas)*pas;if(A<pas)A=pas;const r=+(Math.abs(t)-A).toFixed(2);const dl=dnAt(acc),Bl=cat.bend(dl); // coude au pas de 15° le plus proche, le reste en fausse coupe à la soudure voisine
      if(A>=180){A=165;notes.push({kind:'err',m:uOf(acc),txt:`sommet ${i} : demi-tour (${fmt(Math.abs(t))}°) — pas un coude : déplace ou supprime ce sommet`});} /* 30/10 : tan(90°) explosait la géométrie (points à 10¹⁴ m) */
      nodes.push({kind:'bend',m:uOf(acc),angle:A,angleReal:+Math.abs(t).toFixed(2),resid:A===165&&Math.abs(t)>=180?0:r,turn:t>=0?1:-1,legIn:Bl.legs[0],legOut:Bl.legs[1],vertex:i,dn:dl,B:Bl});}}
  // 16/12 (lot H) : lyre verticale = 4 coudes 90° en élévation aux sommets du profil (haut de jambe, pied, pied, haut de jambe) — 2 jambes verticales de H, un dos de W
  LV.forEach(L=>{const dl=dnAt(L.mA),Bl=cat.bend(dl);if(!Bl.std.includes(L.A))notes.push({kind:Bl.anyAngle?'info':'doubt',m:sh+L.U1,txt:Bl.anyAngle?`passage PK ${fmt(L.mA)} m : coudes ${fmt(L.A)}° sur mesure à commander (catalogue : ${Bl.std.join('/')}°)`:`passage PK ${fmt(L.mA)} m : coudes ${fmt(L.A)}° — pas au catalogue de ce fournisseur (${Bl.std.join('/')}°) → coudes spéciaux ?`});[L.U1,L.U2,L.U3,L.U4].forEach((Uk,k)=>nodes.push({kind:'bend',plane:'V',lyreV:{id:L.id,k:k+1,H:L.H,W:L.W,dir:L.dir>0?'up':'down',A:L.A,F:+L.F.toFixed(3),coin:k===1&&L.coin1?L.coin1:k===3&&L.coin2?L.coin2:undefined},m:sh+Uk,angle:L.A,angleReal:L.A,resid:0,turn:1,legIn:Bl.legs[0],legOut:Bl.legs[1],sid:'lyreV:'+L.id+':'+(k+1),vertex:null,dn:dl,B:Bl}));});
  specials.forEach(sp=>{if(sp.type==='lyreV')return;let L=1,extra={};const dl=dnAt(sp.m);
    if(sp.type==='tee'&&sp.vert){ // té de purge (branche vers le haut) / de vidange (vers le bas) : pas de branche en plan, un symbole ; type catalogue dédié s'il existe, sinon le té droit avec le DN de la branche
      // 14/10 (édition du tracé) : vidange « haute » = té DROIT branche vers le haut (pvKind vidange + vert up) : pièce du catalogue = té droit, même comptage (2 soudures par té), compté en vidange
      const kindTxt=pvKindOf(sp);const haute=kindTxt==='vidange'&&sp.vert==='up';const types=cat.teeTypes();const tt=haute?(sp.teeType||rules.teeTypeParDefaut):(types.find(k=>new RegExp(kindTxt,'i').test(k))||sp.teeType||rules.teeTypeParDefaut);const dnb=sp.dnb||(kindTxt==='purge'?(rules.purgeDN||25):(rules.vidangeDN||40));const t=cat.tee(dl,dnb,tt);L=t.L;
      extra={B:0,H:t.H,ref:`té de ${kindTxt} DN${dl}/${dnb} — ${t.ref}${haute?' (té droit, branche vers le haut)':new RegExp(kindTxt,'i').test(t.type||'')?'':' (té droit, branche verticale)'}${sp.dep?` — ${kindTxt} déportée vers un regard (fin de ligne)`:''}`,teeType:t.type,dnb,side:0,vert:sp.vert,pvKind:kindTxt,photo:sp.photo||null,atEnd:!!sp.atEnd,dep:sp.dep?true:undefined};} /* 18/12 : dep = purge / vidange déportée (terminaison) */
    else if(sp.type==='tee'){const t=cat.tee(dl,sp.dnb||dl,sp.teeType||rules.teeTypeParDefaut);L=t.L;extra={B:t.B,H:t.H,ref:t.ref,teeType:t.type,dnb:sp.dnb||dl,side:sp.side||1,aim:sp.aim,sautDir:sp.sautDir==='bas'?'bas':undefined};} /* 23/12 : té à saut, branche par-dessus (défaut) ou par-dessous la conduite voisine */
    else if(sp.type==='valve'){const v=cat.valve(dl);L=v.L;extra={ref:v.ref,H:v.H};}else if(sp.type==='reducer'){const r=cat.reducer(dl,sp.dn2||dl);L=r.L;extra={ref:r.ref,dn2:sp.dn2||dl};}else if(sp.type==='endcap'){const e=cat.endcap(dl);L=e.L;extra={ref:e.ref};}
    else if(sp.type==='bend3d'){const A=sp.angle||15;const m=Math.max(0,Math.min(Ltot,sp.m));const Bl=cat.bend(dnAt(m));nodes.push({kind:'bend',plane:'3D',m:uOf(m),angle:A,angleReal:A,resid:0,turn:sp.turn||1,legIn:Bl.legs[0],legOut:Bl.legs[1],sid:sp.id,vertex:null,dz:sp.dz||0,jeu:sp.jeu,dn:dnAt(m),B:Bl});return;}
    const m=Math.max(L/2,Math.min(Ltot-L/2,sp.m));nodes.push({kind:sp.type,m:uOf(m),L,legIn:L/2,legOut:L/2,sid:sp.id,dn:dl,...extra});});
  if(nEnd)nodes.push(nEnd);nodes.push({kind:'end',m:Lu});nodes.sort((a,b)=>a.m-b.m);
  if(NZ.length)nodes.forEach(n=>{if(n.kind!=='start'&&n.kind!=='end'&&n.kind!=='dev'&&n.kind!=='cut'&&inNu(n.m))n.nu=true;}); /* 10/12 : pièces de la zone acier nu (vanne, té, réduction, bout…) : en acier, rien de pré-isolé */
  // 28/10 (Ethan : « deux soudures proches ne font qu'une — moins de 30 cm on va dire, au-dessus il peut y en avoir deux » ; « quand tu déplaces une pièce il doit y avoir un aimant près
  // d'une soudure proche ») : JAMAIS un bout de tube de moins de soudureProcheMin entre deux soudures.
  //   1) une soudure coulissée à moins de cette distance d'une autre soudure (coude, pièce, autre coulissée, sortie de té) : c'est la même soudure — la coupe tombe ;
  //   2) un écart < soudureProcheMin entre deux pièces rigides : la pièce mobile (vanne, réduction, purge / vidange, té sans antenne) glisse contre sa voisine (aimant) → une seule
  //      soudure ; si rien ne bouge (coude contre coude, bout de ligne contre té d'antenne…) : comme avant (manchette, ou manchette nue sous manchetteMin).
  const snapW=rules.soudureProcheMin===undefined?0.3:rules.soudureProcheMin;
  {const rig0=nodes.filter(n=>n.kind!=='dev'&&n.kind!=='cut');const wPos=[];if(o.head)wPos.push(0);rig0.forEach(n=>{if(n.kind==='start'||n.kind==='end')return;wPos.push(n.m-(n.legIn||0));wPos.push(n.m+(n.legOut||0));});
    const kept=[];nodes.filter(n=>n.kind==='cut').forEach(c=>{const near=wPos.some(w=>Math.abs(w-c.m)<snapW-1e-6)||kept.some(k=>Math.abs(k.m-c.m)<snapW-1e-6);if(near){snapOut.droppedCuts.push(c.cid);notes.push({kind:'info',m:c.m,txt:`soudure coulissée au chaînage ${fmt(toPK(c.m))} m : à moins de ${fmt(snapW)} m d'une autre soudure — c'est la même (pas de bout de tube entre deux soudures)`});}else{kept.push(c);wPos.push(c.m);}});
    for(let i=nodes.length-1;i>=0;i--)if(nodes[i].kind==='cut'&&!kept.includes(nodes[i]))nodes.splice(i,1);}
  {const rig0=nodes.filter(n=>n.kind!=='dev');const mov=n=>!n.riser&&!n.atEnd&&(n.kind==='valve'||n.kind==='reducer'||(n.kind==='tee'&&!n.aim))&&!(String(n.sid||'').startsWith('auto:'));const nomN=x=>x.kind==='bend'?'le coude'+(x.vertex!=null?' du sommet '+x.vertex:''):x.kind==='tee'?(x.vert?'la '+(x.pvKind||'purge'):'le té'):x.kind==='valve'?'la vanne':x.kind==='reducer'?'la réduction':x.kind==='endcap'?'la fin de ligne':x.kind==='endpoint'?'le raccordement':x.kind==='cut'?'la soudure coulissée':x.kind==='start'?'la sortie du té':x.kind;
    /* 28/10 après-midi (lot 2810c, tracé réel d'Ethan : une vidange coincée entre une réduction et un coude) : jamais décoller une pièce déjà collée (sinon elle fait la navette entre ses
       deux voisines) ; un chevauchement se règle en reculant / avançant la pièce mobile, AU PLUS de la place libre de l'autre côté (avant : elle reculait dans la réduction → « les pièces
       ne rentrent pas ») — le reste du chevauchement se prend sur la jambe du coude (remplissage) ; plusieurs passes jusqu'à ce que plus rien ne bouge. */
    const lo=n=>n.kind==='start'||n.kind==='end'?n.m:n.m-(n.legIn||0),hi=n=>n.kind==='start'||n.kind==='end'?n.m:n.m+(n.legOut||0);const gapAt=k=>k<0||k>=rig0.length-1?Infinity:lo(rig0[k+1])-hi(rig0[k]);
    const GL=new Map();const gl=n=>GL.get(n)||{};const setG=(n,side)=>GL.set(n,Object.assign({},gl(n),{[side]:true}));const fem=x=>x.kind==='valve'||x.kind==='reducer'||(x.kind==='tee'&&x.vert)?'e':'';
    let changed=true;
    for(let pass=0;pass<4&&changed;pass++){changed=false;
      for(let k=0;k<rig0.length-1;k++){const a=rig0[k],b=rig0[k+1];if((a.kind==='start'&&!o.head)||b.kind==='end')continue;const G=gapAt(k);const forced=(mov(b)&&snapForce.has(b.sid))||(mov(a)&&snapForce.has(a.sid));const lim=forced?snapW+(o.e||0.35):snapW; /* collée d'office (l'autre conduite l'a collée) : la différence de chaînage au coude vaut au plus l'entraxe */
        if(!(Math.abs(G)>1e-3&&G<lim-1e-6&&G>-lim+1e-6))continue;
        let moved=null,d=0,full=true;
        if(G>0){if(mov(b)&&!gl(b).R){moved=b;d=-G;setG(b,'L');}else if(mov(a)&&!gl(a).L){moved=a;d=G;setG(a,'R');}} /* écart : la pièce mobile vient contre sa voisine (un coude est à son sommet, un bout de ligne à son bout) */
        else{const ov=-G,rB=gapAt(k+1),rA=gapAt(k-1); /* chevauchement (pièce posée un peu trop près) */
          if(mov(b)&&!gl(b).L&&rB>1e-3){moved=b;d=Math.min(ov,rB);full=d>=ov-1e-6;if(full)setG(b,'L');if(d>=rB-1e-6)setG(b,'R');}
          else if(mov(a)&&!gl(a).R&&rA>1e-3){moved=a;d=-Math.min(ov,rA);full=-d>=ov-1e-6;if(full)setG(a,'R');if(-d>=rA-1e-6)setG(a,'L');}}
        if(!moved)continue;moved.m=+(moved.m+d).toFixed(4);changed=true;const other=moved===b?a:b;
        if(full&&!snapOut.moved.includes(moved.sid))snapOut.moved.push(moved.sid);
        notes.push({kind:'interp',m:a.m,txt:full?`${G<0?fmt(-G)+' m de chevauchement':fmt(G)+' m'} entre ${nomN(a)} et ${nomN(b)} (< ${fmt(lim)} m) → une seule soudure : ${nomN(moved)} glissé${fem(moved)} contre ${nomN(other)} (aimant)`
          :`${fmt(-G)} m de chevauchement entre ${nomN(a)} et ${nomN(b)} : ${nomN(moved)} ${d<0?'recule':'avance'} de ${fmt(Math.abs(d))} m (toute la place libre, contre sa voisine) — le reste se prend sur la jambe du coude`});}}
    if(nodes.some(n=>n.kind!=='dev'&&n.kind!=='start'&&n.kind!=='end'))nodes.sort((a,b)=>a.m-b.m);}
  const rigid=nodes.filter(n=>n.kind!=='dev');const devs=nodes.filter(n=>n.kind==='dev');
  // 2) écarts entre nœuds rigides consécutifs → barres, coude contre coude, jambes recoupées, ou erreur
  const fills=[];
  for(let k=0;k<rigid.length-1;k++){const a=rigid[k],b=rigid[k+1];const D=b.m-a.m;const la=a.kind==='start'?0:a.legOut,lb=b.kind==='end'?0:b.legIn;let G=D-la-lb;const bendA=a.kind==='bend',bendB=b.kind==='bend';let bars=[];let note=null,err=null,manch=false,nue=false;
    const manchetteMin=rules.manchetteMin===undefined?0.2:rules.manchetteMin;const nom=x=>x.kind==='start'?(o.head?'la sortie du té':'le départ'):x.kind==='end'?'la fin':x.kind==='bend'?(x.lyreV?'le coude '+x.lyreV.k+'/4 '+(x.lyreV.A<89.9?'du passage':'de la lyre verticale'):x.riser?'le coude de remontée':x.plane==='3D'?'le coude en altimétrie':'le coude du sommet '+x.vertex):x.kind==='tee'?'le té':x.kind==='valve'?'la vanne':x.kind==='reducer'?'la réduction':x.kind==='endcap'?(x.sub==='kit'?'le kit fin de ligne':x.sub==='fondbombe_regard'?'le fond bombé en regard':'la fin de ligne provisoire'):x.kind==='endpoint'?'le raccordement':x.kind==='bypassEnd'?'le coude du by-pass':x.kind==='cut'?'la soudure coulissée':x.kind;
    const lvV=x=>!(x.lyreV.A<89.9),lvNm=x=>lvV(x)?'lyre verticale':'passage',lvPart=x=>x.lyreV.k===2?(lvV(x)?'dos':'palier'):(lvV(x)?'jambe':'jambe inclinée');
    const lvTxt=(x,D)=>`${lvNm(x)} (${lvPart(x)} de ${fmt(D)} m)`; /* 16/12 (lot H) ; 17/12 : passage */
    const nuF=NZ.length>0&&inNu((a.m+b.m)/2); /* 10/12 : tronçon en acier nu → barres de 6 m */
    if(G>=chuteMin-1e-6){bars=splitBars(G,nuF?barNu:bar,chuteMin);}
    else if(G>1e-3&&G<Math.min(snapW,chuteMin)-1e-6&&!(bendA&&bendB)&&a.kind!=='cut'&&b.kind!=='cut'&&!(a.kind==='start'&&!o.head)&&b.kind!=='end'){ // 28/10 après-midi (lot 2810c) : deux pièces côte à côte
      // à moins de soudureProcheMin (Ethan : « deux soudures proches ne font qu'une ») qu'on n'a pas pu coller (coincée entre deux voisines, té d'antenne, coude) : UNE soudure, l'écart se rattrape
      // sur les tubes voisins — dessin : la pièce (sinon le coude) couvre l'écart, pas de trou ; jamais entre deux coudes (jeu de coudes : la manchette, « ça arrive »)
      const st=x=>x.kind==='tee'||x.kind==='valve'||x.kind==='reducer'||x.kind==='endcap'||x.kind==='bypassEnd';if(st(b))b.legIn+=G;else if(st(a))a.legOut+=G;else if(bendB)b.legIn+=G;else if(bendA)a.legOut+=G;
      note={kind:'interp',txt:`écart de ${fmt(G*100)} cm entre ${nom(a)} et ${nom(b)} : pièces côte à côte → une seule soudure (moins de ${fmt(snapW)} m ; l'écart se rattrape sur les tubes voisins)`};}
    else if(G>=manchetteMin-1e-6){ // pas la place d'une chute : une manchette (bout de tube court, deux soudures) — c'est ce qui se fait entre deux pièces (lyre extérieure, chicane…)
      bars=[G];manch=true;note={kind:'interp',txt:`manchette de ${fmt(G)} m entre ${nom(a)} et ${nom(b)} (pas la place d'une chute ≥ ${fmt(chuteMin)} m)`};}
    else if(G>=0.03){ // moins que la manchette mini : manchette nue (bout d'acier sans isolant), deux soudures dans le même manchon — jamais un trou ; les fausses coupes des coudes voisins se prennent à ces soudures
      bars=[G];manch=true;nue=true;note={kind:'interp',txt:`manchette nue de ${fmt(G)} m entre ${nom(a)} et ${nom(b)} (moins que la manchette mini ${fmt(manchetteMin)} m) : deux soudures dans le même manchon${(bendA&&a.resid)||(bendB&&b.resid)?', tubes coupés en biais (fausse coupe)':''}`};}
    else if(G>1e-3){ // quelques centimètres : les jambes de coude voisines se recoupent de l'écart ; sinon l'écart est absorbé à la soudure (note, pas d'erreur)
      let need=G;const cutA=bendA?Math.min(need/(bendB?2:1),a.legOut-legMin):0;const cutB=bendB?Math.min(need-cutA,b.legIn-legMin):0;
      if(cutA+cutB>=need-1e-3){a.legOut=+(a.legOut-cutA).toFixed(3);b.legIn=+(b.legIn-cutB).toFixed(3);if(cutA>0)a.cut=true;if(cutB>0)b.cut=true;note={kind:'interp',txt:`${fmt(G)} m entre ${nom(a)} et ${nom(b)} → jambes recoupées (${fmt(a.legOut)} + ${fmt(b.legIn)} m), soudées l'une sur l'autre`};}
      else{note={kind:'interp',txt:`écart de ${fmt(G*100)} cm entre ${nom(a)} et ${nom(b)} absorbé à la soudure`};}}
    else if(G>=-1e-3&&bendA&&bendB){note={kind:'interp',txt:`${a.lyreV&&b.lyreV?lvTxt(a,D):a.riser&&b.riser?'remontée de '+fmt(D)+' m':a.plane==='3D'||b.plane==='3D'?'jeu de coudes en altimétrie':'sommets '+a.vertex+' et '+b.vertex} : coude contre coude (jambes ${fmt(la)} + ${fmt(lb)} m, ${fmt(D)} m entre sommets)`};}
    else if(G>=-1e-3){}
    else { // chevauchement : on recoupe les jambes de coude (jamais sous jambeMin) ; les autres pièces ne se recoupent pas
      let need=-G;const cutA=bendA?Math.min(need/(bendB?2:1),a.legOut-legMin):0;const cutB=bendB?Math.min(need-cutA,b.legIn-legMin):0;a.legOut=+(a.legOut-cutA).toFixed(3);b.legIn=+(b.legIn-cutB).toFixed(3);need-=cutA+cutB;
      if(bendA&&cutA>0)a.cut=true;if(bendB&&cutB>0)b.cut=true;
      if(need>1e-3){err=a.lyreV&&b.lyreV?`${lvNm(a)} : ${a.lyreV.k===2?(lvV(a)?'largeur':'palier'):(lvV(a)?'hauteur':'jambe inclinée')} de ${fmt(D)} m trop courte pour deux coudes ${fmt(a.angle)}° DN${a.dn} (jambes recoupées à ${fmt(legMin)} m, il manque ${fmt(need)} m) — augmente la ${a.lyreV.k===2?'largeur':'hauteur'}${lvV(a)?'':', ou des coudes moins raides'} ou prévois des coudes acier nus`:a.riser&&b.riser?`remontée de ${fmt(D)} m : trop courte pour deux coudes 90° DN${a.dn} (jambes recoupées à ${fmt(legMin)} m, il manque ${fmt(need)} m) — monte la hauteur ou prévois des coudes acier nus isolés sur place`:`${fmt(D)} m entre ${a.kind==='start'?'le départ':a.lyreV||b.lyreV?nom(a):a.kind+(a.vertex!==undefined?' (sommet '+a.vertex+')':'')} et ${b.kind==='end'?'la fin':a.lyreV||b.lyreV?nom(b):b.kind+(b.vertex!==undefined?' (sommet '+b.vertex+')':'')} : les pièces catalogue ne rentrent pas (il manque ${fmt(need)} m même jambes recoupées à ${fmt(legMin)} m)`;}
      else note={kind:'interp',txt:bendA&&bendB?`${a.lyreV&&b.lyreV?lvTxt(a,D):a.riser&&b.riser?'remontée de '+fmt(D)+' m':a.plane==='3D'||b.plane==='3D'?'jeu de coudes en altimétrie':'sommets '+(a.vertex!==undefined&&a.vertex!==null?a.vertex:'?')+' et '+(b.vertex!==undefined&&b.vertex!==null?b.vertex:'?')} : coude contre coude, jambes recoupées (${fmt(a.legOut)} + ${fmt(b.legIn)} m, ${fmt(D)} m entre sommets)`:`${fmt(-G)} m de chevauchement entre ${nom(a)} et ${nom(b)} → jambe du coude recoupée (${fmt(bendA?a.legOut:b.legIn)} m), une seule soudure`};} /* 28/10 : le texte « coude contre coude » seulement entre deux coudes */
    fills.push({bars,note,err,a,b,manch,nue,nu:nuF});}
  const nuRef=(dl,L,std)=>`acier nu DN${dl} · ${std?'barre '+fmt(barNu)+' m':'coupe '+fmt(L)+' m'} (à calorifuger sur place)`; /* 10/12 */
  // 3) pièces dans l'ordre, avec positions (marche le long de la polyligne, sommet par sommet)
  const pieces=[];let n={P:0,M:0,C:0,T:0,V:0,R:0,B:0,F:0,X:0,U:0};const idOf=k=>k+(++n[k]);let carry=null;
  const pushPiece=p=>{pieces.push(p);return p;};
  const place=(m0,m1)=>{const a=pAt(m0),b=pAt(m1);return {x:a.x,y:a.y,th:a.th,x1:b.x,y1:b.y};};
  for(let k=0;k<rigid.length;k++){const nd=rigid[k];
    if(nd.kind==='bend'&&nd.plane){const m0=nd.m-nd.legIn,m1=nd.m+nd.legOut;const path=[];const a=pAt(Math.max(0,m0));const bq=pAt(Math.min(Lu,m1));path.push([a.x,a.y]);if(nd.lyreV){const c=pAt(nd.m);for(let i=a.i;i<c.i;i++)path.push(vDraw(i));path.push([c.x,c.y]);for(let i=c.i;i<bq.i;i++)path.push(vDraw(i));}else for(let i=a.i;i<bq.i;i++)path.push(vDraw(i));path.push([bq.x,bq.y]); /* 16/12 (lot H) ; 19/12 : coude de lyre verticale = vue de dessus (jambe horizontale sur le tracé, la verticale réduite à un point) */ // coude hors du plan (altimétrie, remontée) : suit l'axe en plan
      const Bl=nd.B||B,dl=nd.dn||dn;const ref=nd.lyreV?Bl.ref.replace(/90/,String(nd.angle))+(nd.cut?' · jambes recoupées':''):nd.riser?Bl.ref+(nd.cut?' · jambes recoupées':''):Bl.ref.replace(/90/,String(nd.angle))+' · en altimétrie (jeu de coudes'+(nd.dz?(nd.dz>0?', monte':', descend'):'')+')'+(nd.cut?' · jambes recoupées':''); // remontée : même référence qu'un coude 90° ordinaire (nomenclature, fourniture : une paire de coudes du DN) ; le rôle est dans riserTxt
      pushPiece({kind:'bend',plane:nd.plane,jeu:nd.jeu,dz:nd.dz||undefined,lyreV:nd.lyreV||undefined,lyreTxt:nd.lyreV?`coude ${nd.lyreV.k}/4 ${nd.lyreV.A<89.9?"d'un passage":"d'une lyre verticale"} ${nd.lyreV.dir==='up'?'↑':'↓'} ${fmt(nd.lyreV.H)} m${nd.lyreV.A<89.9?' (coudes '+fmt(nd.lyreV.A)+'°)':''} (${nd.lyreV.k===1||nd.lyreV.k===4?'au niveau de la ligne':nd.lyreV.dir==='up'?(nd.lyreV.A<89.9?'en haut du passage':'en haut de la lyre'):(nd.lyreV.A<89.9?'au fond du passage':'en bas de la lyre')})${nd.lyreV.coin?` — au coin du sommet ${nd.lyreV.coin.vertex} : part ${nd.lyreV.coin.t>=0?'à droite':'à gauche'} (virage de ${fmt(Math.abs(nd.lyreV.coin.t))}°)`:''}`:undefined, /* 16/12 : même référence qu'un coude 90° (nomenclature, fourniture) ; le rôle est ici */riser:nd.riser||undefined,riserTxt:nd.riser?'coude de remontée (la conduite monte dans le local ; au bout de la jambe : le point SST, à photographier, sans soudure ni manchon comptées)':undefined,id:idOf('C'),m0,m1,mc:nd.m,angle:nd.angle,angleReal:nd.angle,resid:0,turn:nd.turn,legIn:nd.legIn,legOut:nd.legOut,cut:!!nd.cut,R:Bl.R,path,x:a.x,y:a.y,th:a.th,dn:dl,casing:cat.casing(dl),ref,std:Bl.std.includes(nd.angle),vertex:null,L:nd.legIn+nd.legOut,sid:nd.sid});carry=null;}
    else if(nd.kind==='bend'){const m0=nd.m-nd.legIn,m1=nd.m+nd.legOut;const a=pAt(Math.max(0,m0)),c=pAt(nd.m);const B=nd.B||cat.bend(dn),dl=nd.dn||dn;
      const A=nd.angle,r=nd.resid||0;const R=Math.min(B.R,Math.max(.05,Math.min(nd.legIn,nd.legOut)/Math.tan(rad(A)/2)-1e-3));const T=R*Math.tan(rad(A)/2);
      const hIn0=Math.atan2(pts[nd.vertex][1]-pts[nd.vertex-1][1],pts[nd.vertex][0]-pts[nd.vertex-1][0]);
      // où passe le reste d'angle (fausse coupe) : à la soudure aval si un tube suit, sinon à la soudure amont ; sans tube voisin on le note
      const tubeAfter=k<rigid.length-1&&fills[k].bars.length>0,tubeBefore=k>0&&fills[k-1].bars.length>0;const fcWhere=Math.abs(r)<0.01?null:tubeAfter?'aval':tubeBefore?'amont':'none';
      const hIn=fcWhere==='amont'?hIn0+nd.turn*rad(r):hIn0; // fausse coupe amont : le coude part déjà tourné du reste
      const lIn=nd.legIn-T,lOut=nd.legOut-T;const p0=[a.x,a.y];const p1=[p0[0]+Math.cos(hIn)*lIn,p0[1]+Math.sin(hIn)*lIn];const path=[p0,p1];const steps=Math.max(3,Math.round(A/8));const cx=p1[0]-Math.sin(hIn)*R*nd.turn,cy=p1[1]+Math.cos(hIn)*R*nd.turn;const a0=Math.atan2(p1[1]-cy,p1[0]-cx);for(let s=1;s<=steps;s++){const ang=a0+nd.turn*rad(A)*s/steps;path.push([cx+R*Math.cos(ang),cy+R*Math.sin(ang)]);}
      const hOut=hIn+nd.turn*rad(A);const pe=path[path.length-1];const E=[pe[0]+Math.cos(hOut)*lOut,pe[1]+Math.sin(hOut)*lOut];path.push(E);
      const std=B.std.includes(A);const p=pushPiece({kind:'bend',id:idOf('C'),m0,m1,mc:nd.m,angle:A,angleReal:nd.angleReal,resid:r,fcWhere,turn:nd.turn,legIn:nd.legIn,legOut:nd.legOut,long:!!nd.long,cut:!!nd.cut,R,path,x:p0[0],y:p0[1],th:hIn,dn:dl,casing:cat.casing(dl),ref:B.ref.replace(/90/,String(A))+(std?'':' (angle sur mesure)')+(nd.long?' · jambe longue':'')+(nd.cut?' · jambes recoupées':''),std,vertex:nd.vertex,L:nd.legIn+nd.legOut,E});
      if(fcWhere==='aval')carry=E;else carry=null; // le tube suivant démarre au bout de la jambe (fausse coupe à cette soudure)
      if(fcWhere)notes.push({kind:fcWhere==='none'?'warn':'info',m:nd.m,txt:`sommet ${nd.vertex} : angle tracé ${fmt(nd.angleReal)}° → coude ${A}° + fausse coupe de ${fmt(Math.abs(r))}° à la soudure ${fcWhere==='none'?'voisine (aucun tube adjacent : écart de quelques cm à absorber)':fcWhere}`});
      if(!std&&!B.anyAngle)notes.push({kind:'doubt',m:nd.m,txt:`sommet ${nd.vertex} : coude de ${A}° — pas au catalogue de ce fournisseur (angles ${B.std.join('/')}) → coude spécial ? déviations aux manchons ?`});
      else if(!std)notes.push({kind:'info',m:nd.m,txt:`sommet ${nd.vertex} : coude ${A}° sur mesure à commander (${B.ref.replace(/90/,String(A))})`});}
    else if(nd.kind==='cut'){carry=null;}
    else if(nd.kind==='tee'||nd.kind==='valve'||nd.kind==='reducer'||nd.kind==='endcap'||nd.kind==='endpoint'||nd.kind==='bypassEnd'){const m0=nd.m-nd.legIn,m1=nd.m+nd.legOut;const g=place(m0,m1);const c=pAt(nd.m);const path=(()=>{try{const a=pAt(Math.max(0,m0)),bq=pAt(Math.min(Lu,m1));if(a&&bq&&a.i!=null&&bq.i!=null&&bq.i>a.i){const P=[[a.x,a.y]];for(let q=a.i;q<bq.i;q++)P.push(vDraw(q));P.push([bq.x,bq.y]);return P;}}catch(e){}return [[g.x,g.y],[g.x1,g.y1]];})(); /* 05/11 (lot 4) : pièce posée à cheval sur un léger angle du tracé → dessinée le long du tracé (plus de décroché « de biais » avec les barres voisines) */const dl=nd.dn||dn;const p={kind:nd.kind,id:idOf(nd.kind==='tee'?'T':nd.kind==='valve'?'V':nd.kind==='reducer'?'R':nd.kind==='endpoint'?'X':nd.kind==='bypassEnd'?'U':nd.sub?'F':'B'),m0,m1,mc:nd.m,L:nd.L,path,x:g.x,y:g.y,th:g.th,dn:dl,casing:cat.casing(dl),ref:nd.ref,sid:nd.sid,dn2:nd.dn2,dnb:nd.dnb,side:nd.side,teeType:nd.teeType,Bb:nd.B,H:nd.H,sub:nd.sub,vert:nd.vert,pvKind:nd.pvKind,photo:nd.photo,atEnd:nd.atEnd,riser:nd.riser,dep:nd.dep};
      if(nd.kind==='tee'&&nd.vert){p.center=[c.x,c.y];p.cth=c.th;} // purge / vidange : branche verticale, symbole au centre
      // aim (antenne à 1 m) : la branche part du côté réel de l'antenne ; sinon side (té posé à la main)
      else if(nd.kind==='tee'){const s=nd.aim?(((-Math.sin(c.th))*(nd.aim[0]-c.x)+Math.cos(c.th)*(nd.aim[1]-c.y))>=0?1:-1):(nd.side||1);const nx=-Math.sin(c.th)*s,ny=Math.cos(c.th)*s;p.branch=[[c.x,c.y],[c.x+nx*(nd.B||1),c.y+ny*(nd.B||1)]];p.branchPort={x:c.x+nx*(nd.B||1),y:c.y+ny*(nd.B||1),th:Math.atan2(ny,nx)};p.saut=/saut/i.test(nd.teeType||'');if(p.saut&&nd.sautDir==='bas')p.sautDir='bas';}
      if(nd.kind==='bypassEnd'&&nd.atStart){const t=nd.turn||1,r=nd.r||0.2;const th=g.th;p.turn=t;p.r=r;p.atStart=true;const cx=g.x-Math.sin(th)*r*t,cy=g.y+Math.cos(th)*r*t;p.apex=[cx-Math.cos(th)*r,cy-Math.sin(th)*r]; // 14/10 soir (lot T1) : by-pass au DÉPART (ligne tracée depuis son bout) — même coude, symétrique : l'arc part de la jonction (sur l'axe, en arrière du départ) et rejoint le début de la conduite
        const steps=6;const a0=Math.atan2(p.apex[1]-cy,p.apex[0]-cx);const arc=[];for(let s=0;s<steps;s++){const ang=a0+t*(Math.PI/2)*s/steps;arc.push([cx+r*Math.cos(ang),cy+r*Math.sin(ang)]);}p.path=arc.concat(path);}
      else if(nd.kind==='bypassEnd'){const t=nd.turn||1,r=nd.r||0.2;const th=g.th;p.turn=t;p.r=r;p.apex=[g.x1+Math.cos(th)*r-Math.sin(th)*r*t,g.y1+Math.sin(th)*r+Math.cos(th)*r*t]; // bout de l'arc de 90° : point de jonction des deux conduites (soudure du by-pass)
        const steps=6;const cx=g.x1-Math.sin(th)*r*t,cy=g.y1+Math.cos(th)*r*t;const a0=Math.atan2(g.y1-cy,g.x1-cx);for(let s=1;s<=steps;s++){const ang=a0+t*(Math.PI/2)*s/steps;path.push([cx+r*Math.cos(ang),cy+r*Math.sin(ang)]);}}
      pushPiece(p);}
    if(k<rigid.length-1){const f=fills[k];let m=nd.kind==='start'?0:nd.m+nd.legOut;const vert=false;
      if(f.nu){f.bars.forEach((L,j)=>{const g=place(m,m+L);const start=(j===0&&carry)?carry:[g.x,g.y];const std=Math.abs(L-barNu)<1e-6;const dl=dnAt(Math.max(0,Math.min(Ltot,toPK(m)))+1e-3); /* 10/12 : acier nu — barre de 6 m ou coupe, sans gaine */
        const p=pushPiece({kind:'tube',nu:true,id:idOf('P'),m0:m,m1:m+L,L,path:[start,[g.x1,g.y1]],x:start[0],y:start[1],th:Math.atan2(g.y1-start[1],g.x1-start[0]),dn:dl,casing:cat.od(dl),std,cut:!std,manchette:false,nue:false,fcBefore:(j===0&&carry)?true:false,ref:nuRef(dl,L,std)});if(f.err&&j===f.bars.length-1){p.err=f.err;}m+=L;});carry=null;
        if(f.err){notes.push({kind:'err',m:f.a.m,txt:f.err});if(!f.bars.length&&pieces.length)pieces[pieces.length-1].err=f.err;}if(f.note)notes.push({...f.note,m:f.a.m});continue;}
      f.bars.forEach((L,j)=>{const g=place(m,m+L);const start=(j===0&&carry)?carry:[g.x,g.y];const std=Math.abs(L-bar)<1e-6;const dl=dnAt(Math.max(0,Math.min(Ltot,toPK(m)))+1e-3),cl=cat.casing(dl);const nueP=!!f.manch&&(f.nue||L<=2*cat.bareEnds(dl)+0.05);const mids=CB.length?(()=>{const a=pAt(m),b2=pAt(m+L);const r=[];if(a&&b2&&a.i!=null&&b2.i!=null){const pa=toPK(m),pb=toPK(m+L);for(let i=a.i;i<b2.i;i++){if(cumV[i]>pa+1e-6&&cumV[i]<pb-1e-6)r.push(vDraw(i));}}return r;})():[]; /* 17/12 soir : barre cintrée → dessinée le long de la courbe */const p=pushPiece({kind:'tube',id:idOf(f.manch?'M':'P'),m0:m,m1:m+L,L,path:[start,...mids,[g.x1,g.y1]],x:start[0],y:start[1],th:Math.atan2(g.y1-start[1],g.x1-start[0]),dn:dl,casing:cl,std,cut:!std,manchette:!!f.manch,nue:nueP,fcBefore:(j===0&&carry)?true:false,ref:`R-${dl}/${Math.round(cl*1000)}`+(std?` · barre ${bar} m`:f.manch?(nueP?` · manchette nue ${fmt(L)} m (acier nu, un seul manchon)`:` · manchette ${fmt(L)} m`):` · barre coupée ${fmt(L)} m`)});if(f.err&&j===f.bars.length-1){p.err=f.err;}m+=L;});carry=null;
      if(f.err){notes.push({kind:'err',m:f.a.m,txt:f.err});if(!f.bars.length&&pieces.length)pieces[pieces.length-1].err=f.err;}if(f.note)notes.push({...f.note,m:f.a.m});}}
  if(NZ.length)pieces.forEach(p=>{if(p.kind==='tube'||p.kind==='teeBranch'||p.kind==='endpoint')return;const u=p.mc!=null?p.mc:(p.m0+p.m1)/2;if(!inNu(u))return;const dl=p.dn||dn;p.nu=true;p.casing=cat.od(dl); /* 10/12 : pièces de la zone acier nu */
    if(p.kind==='bend'){p.ref=`coude acier ${p.angle}° DN${dl} (à souder, à calorifuger sur place)`;p.std=true;}else p.ref='acier nu — '+p.ref;});
  // les tubes qui traversent un point de déviation (angle < devMax) sont coupés là : la déviation se prend au manchon
  devs.forEach(d=>{const lbl=d.fc?`fausse coupe de ${fmt(Math.abs(d.ang))}°`:`déviation de ${fmt(Math.abs(d.ang))}°`;const i=pieces.findIndex(p=>p.kind==='tube'&&p.m0<d.m-0.05&&p.m1>d.m+0.05);if(i<0){notes.push({kind:'warn',m:d.m,txt:`${lbl} au chaînage ${fmt(d.m)} m : tombe dans une pièce rigide, pas dans une barre — à vérifier`});return;}
    const p=pieces[i];const L1=d.m-p.m0,L2=p.m1-d.m;if(L1<chuteMin||L2<chuteMin){notes.push({kind:'warn',m:d.m,txt:`${lbl} au chaînage ${fmt(d.m)} m : la soudure tomberait à ${fmt(Math.min(L1,L2))} m d'une autre (< chute mini) — déplace le sommet ou fais un coude`});return;}
    const g1=place(p.m0,d.m),g2=place(d.m,p.m1);const cr=L=>p.nu?nuRef(p.dn,L,false):`R-${p.dn}/${Math.round(p.casing*1000)} · barre coupée ${fmt(L)} m`; /* 10/12 : acier nu */const q={...p,id:p.id+'b',m0:d.m,m1:p.m1,L:L2,path:[[g2.x,g2.y],[g2.x1,g2.y1]],x:g2.x,y:g2.y,th:g2.th,std:false,cut:true,fcBefore:!!d.fc,ref:cr(L2)};Object.assign(p,{m1:d.m,L:L1,path:[p.path[0],[g1.x1,g1.y1]],std:false,cut:true,ref:cr(L1),devAfter:d.ang,fcAfter:!!d.fc,devVertex:d.vertex});pieces.splice(i+1,0,q);
    notes.push({kind:'info',m:d.m,txt:`${lbl} au chaînage ${fmt(d.m)} m (soudure entre ${p.id} et ${q.id})${d.fc?' — tubes coupés en biais, pas de coude':' — reprise au manchon'}`});});
  /* 05/11 (lot 3, Ethan : « quand des soudures sont ajoutées via le raccourci, il faut qu'elles soient intégrées dans le concepteur ; et qu'on puisse supprimer une
     soudure si ça ne crée pas une barre de plus de 12 m ») — soudures faites SUR PLACE depuis l'appli : AJOUTÉE (o.splits) = la barre est coupée à ce PK, les autres
     ne bougent pas (comme sur le terrain) ; RETIRÉE (o.merges) = les deux barres qui la touchent n'en font qu'une, seulement si elles font au plus une barre. */
  (o.splits||[]).forEach(sp=>{const m=uOf(+sp.m);const i=pieces.findIndex(p=>p.kind==='tube'&&p.m0<m-0.049&&p.m1>m+0.049);
    if(i<0){notes.push({kind:'warn',m,txt:`soudure ajoutée sur place ${sp.weldId||''} (PK ${fmt(+sp.m)} m) : ne tombe plus dans une barre — gardée dans l'appli, à vérifier`});return;}
    const p=pieces[i];const L1=m-p.m0,L2=p.m1-m;const g1=place(p.m0,m),g2=place(m,p.m1);const rf=L=>p.nu?nuRef(p.dn,L,false):`R-${p.dn}/${Math.round(p.casing*1000)} · barre coupée ${fmt(L)} m`;
    const q={...p,id:p.id+'b',m0:m,m1:p.m1,L:L2,path:[[g2.x,g2.y],[g2.x1,g2.y1]],x:g2.x,y:g2.y,th:g2.th,std:false,cut:true,ref:rf(L2)};
    Object.assign(p,{m1:m,L:L1,path:[p.path[0],[g1.x1,g1.y1]],std:false,cut:true,ref:rf(L1),extraAfter:sp.weldId||true});pieces.splice(i+1,0,q);
    notes.push({kind:'info',m,txt:`soudure ajoutée sur place ${sp.weldId||''} au PK ${fmt(+sp.m)} m : barre coupée là, les autres ne bougent pas`});});
  (o.merges||[]).forEach(mg=>{const m=uOf(+mg.m);pieces.sort((a,b)=>a.m0-b.m0);const i=pieces.findIndex((p,k)=>p.kind==='tube'&&pieces[k+1]&&pieces[k+1].kind==='tube'&&Math.abs(p.m1-m)<(+mg.tol||0.35));
    if(i<0){notes.push({kind:'warn',m,txt:`soudure retirée sur place ${mg.weldId||''} (PK ${fmt(+mg.m)} m) : n'est plus entre deux barres — gardée`});return;}
    const p=pieces[i],q=pieces[i+1];const L=p.L+q.L;const bL=p.nu?barNu:bar; /* 10/12 : acier nu → barres de 6 m */if(L>bL+0.01){notes.push({kind:'warn',m,txt:`soudure retirée sur place ${mg.weldId||''} : les deux barres feraient ${fmt(L)} m (plus de ${fmt(bL)} m) — gardée`});return;}
    const std=Math.abs(L-bL)<0.01;Object.assign(p,{m1:q.m1,L,path:p.path.concat(q.path.slice(1)),std,cut:!std,ref:p.nu?nuRef(p.dn,L,std):`R-${p.dn}/${Math.round(p.casing*1000)}`+(std?` · barre ${bar} m`:` · barre coupée ${fmt(L)} m`),extraAfter:undefined});pieces.splice(i+1,1);
    notes.push({kind:'info',m,txt:`soudure retirée sur place ${mg.weldId||''} : une barre de ${fmt(L)} m`});});
  pieces.sort((a,b)=>a.m0-b.m0);
  // sortie de té : la branche du té de la parente est la pièce d'avant la première — la soudure au bout de la branche (distance catalogue B) compte, ce n'est pas une fin de ligne
  if(o.head){const P0=pts[0];pieces.unshift({kind:'teeBranch',id:o.head.id,fixedId:true,noNomen:true,L:0,m0:0,m1:0,mc:0,path:[[P0[0],P0[1]],[P0[0],P0[1]]],x:P0[0],y:P0[1],th:0,dn,casing,ref:o.head.ref,sid:o.head.sid});}
  // 4) soudures : entre deux pièces consécutives
  const welds=[];for(let i=0;i<pieces.length-1;i++){const p=pieces[i],q=pieces[i+1];const c=pAt(p.m1);const E=(p.kind==='bend'&&p.fcWhere==='aval')?p.E:null;let dev=p.devAfter||0,fc=!!p.fcAfter;const vtx=p.devVertex;if(p.kind==='bend'&&p.fcWhere==='aval'){dev=p.resid;fc=true;}if(q.kind==='bend'&&q.fcWhere==='amont'){dev=q.resid;fc=true;}welds.push({i,m:p.m1,x:E?E[0]:c.x,y:E?E[1]:c.y,between:[p.id,q.id],dev,fc,dn:p.kind==='reducer'?(p.dn2||p.dn):(p.dn||dn),teeOut:p.kind==='teeBranch',vtx});}
  // renumérotation lisible : chaque type dans l'ordre du chaînage
  const cnt={};pieces.forEach(p=>{if(p.fixedId)return;const k=p.id.replace(/\d+b?$/,'');cnt[k]=(cnt[k]||0)+1;p.id=k+cnt[k];});welds.forEach((w,i)=>{w.between=[pieces[i].id,pieces[i+1].id];});
  // manchette nue : ses deux soudures passent dans le même manchon
  pieces.forEach((p,i)=>{if(!p.nue)return;welds.forEach(w=>{if(w.i===i-1||w.i===i)w.sleeve=p.id;});});
  /* 10/12 : soudure qui touche une pièce en acier nu (dans la zone, ou la transition pré-isolé → acier nu) = SOUDURE NUE : ni fils, ni manchon, ni moussage */
  if(NZ.length){welds.forEach(w=>{const p=pieces[w.i],q=pieces[w.i+1];if((p&&p.nu)||(q&&q.nu)){w.nu=true;delete w.sleeve;}});
    NZ.forEach(([za,zb])=>{const a0=Math.max(0,toPK(za)),b0=Math.min(Ltot,toPK(zb));const ml=pieces.filter(p=>p.nu&&p.kind==='tube'&&p.m0>=za-1e-6&&p.m1<=zb+1e-6).reduce((x,p)=>x+p.L,0);notes.push({kind:'info',m:za,txt:`acier nu du PK ${fmt(a0)} au PK ${fmt(b0)} m (derrière la pénétration) : ${fmt(ml)} m de tube en barres de ${fmt(barNu)} m, coudes acier, soudures sans manchon — à calorifuger sur place`});});}
  // 27/10 : remontée au départ → PK rendus en plan (u − sh) : les pièces de la remontée ont des PK < 0, tout le reste retrouve son chaînage ; soudures dans la remontée : riser (l'appli les étiquette)
  /* 16/12 (lot H) : ALTIMÉTRIE — 3D réelle (u → [x, y, z], z relatif à la profondeur de pose de la conduite) : remontées (jambe verticale vers le haut), lyres verticales
     (jambes, dos), jeux de coudes des drapeaux (rampe entre les deux coudes d'un jeu). Seulement si la conduite en a : p3 (polyligne 3D), soudures p3 + z, pièces c3 (centre). */
  const JZ=[];{const b3=specials.filter(sp=>sp.type==='bend3d'&&+sp.dz).slice().sort((a,b)=>a.m-b.m);const key=x=>String(x.id||'').replace(/:\d+$/,'');let zc=0;
    for(let i=0;i<b3.length-1;i++){const a=b3[i],b=b3[i+1];if(key(a)&&key(a)===key(b)){const ma=Math.max(0,Math.min(Ltot,+a.m)),mb=Math.max(0,Math.min(Ltot,+b.m));JZ.push([ma,zc,mb,zc+(+a.dz)]);zc+=+a.dz;i++;}}}
  const zJ=m=>{let z=0;for(const [ma,za,mb,zb] of JZ){if(m<ma)return z;if(m<=mb)return mb>ma?za+(zb-za)*(m-ma)/(mb-ma):zb;z=zb;}return z;};
  const alti=hS||hE||LV.length>0||JZ.length>0;let p3;
  if(alti){const r3=x=>Math.round(x*1000)/1000;
    const p3At=u=>{const v=u-sh;if(v<0&&hS){const a=pts[0],b=pts[1]||pts[0];const th=Math.atan2(b[1]-a[1],b[0]-a[0]);const l1=BS.legs[1];const d=Math.max(v,-l1);return [a[0]+Math.cos(th)*d,a[1]+Math.sin(th)*d,zJ(0)+(v<-l1?-l1-v:0)];} // remontée au départ : jambe horizontale dans l'axe, puis verticale
      const q=planOfU(u);if(q.m>Ltot+1e-9&&hE){const a=pts[pts.length-2]||pts[0],b=pts[pts.length-1];const th=Math.atan2(b[1]-a[1],b[0]-a[0]);const l0=BE.legs[0];const d=q.m-Ltot;return [b[0]+Math.cos(th)*Math.min(d,l0),b[1]+Math.sin(th)*Math.min(d,l0),zJ(Ltot)+Math.max(0,d-l0)];}
      const P=ptAt(pts,Math.max(0,Math.min(Ltot,q.m)));return [P.x,P.y,q.z+zJ(q.m)];};
    const us=new Set([0,Lu]);let ac=0;pts.forEach((q,i)=>{if(i)ac+=Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1]);us.add(uOf(ac));});LV.forEach(L=>[L.U1,L.U2,L.U3,L.U4].forEach(U=>us.add(sh+U)));JZ.forEach(([ma,,mb])=>{us.add(uOf(ma));us.add(uOf(mb));});if(hS)us.add(BS.legs[0]);if(hE)us.add(sh+Ltot+LVoff+BE.legs[0]);
    p3=[];[...us].filter(u=>u>=-1e-9&&u<=Lu+1e-9).sort((a,b)=>a-b).forEach(u=>{const P=p3At(u).map(r3);const l=p3[p3.length-1];if(!l||Math.hypot(P[0]-l[0],P[1]-l[1],P[2]-l[2])>1e-3)p3.push(P);});
    welds.forEach(w=>{const P=p3At(w.m).map(r3);w.p3=P;if(Math.abs(P[2])>=5e-4)w.z=P[2];});
    pieces.forEach(p=>{if(p.fixedId||p.kind==='tube')return;p.c3=p3At(p.mc!=null?p.mc:(p.m0+p.m1)/2).map(r3);});}
  if(LV.length)pieces.forEach(p=>{if(p.kind!=='tube')return;const um=(p.m0+p.m1)/2;const L=LV.find(x=>um>sh+x.U1&&um<sh+x.U4);if(L){const v=um-sh;p.lv={id:L.id,part:v<L.U2||v>L.U3?'jambe':'dos'};}}); /* 16/12 (lot H) : tubes de la lyre verticale (jambe / dos) */
  // 27/10 : remontée au départ → PK rendus en plan (u − sh) : les pièces de la remontée ont des PK < 0, tout le reste retrouve son chaînage ; 16/12 : lyres verticales → toPK (PK en plan)
  if(sh||LV.length){pieces.forEach(p=>{if(p.fixedId)return;p.m0=toPK(p.m0);p.m1=toPK(p.m1);if(p.mc!=null)p.mc=toPK(p.mc);});welds.forEach(w=>{w.m=toPK(w.m);});notes.forEach(n=>{if(n.m!=null)n.m=toPK(n.m);});}
  if(hS||hE)welds.forEach(w=>{const p=pieces[w.i],q=pieces[w.i+1];if((p&&p.riser)||(q&&q.riser))w.riser=true;}); /* soudures de la remontée : tube → coude = soudure enterrée, manchonnée comme les autres ; coude → raccordement = point de bout de ligne (ci-dessous) */
  // 28/10 (Ethan : « ça ne doit pas compter les fins de ligne : pas de soudure ni de manchon sur les bouts de ligne — c'est compris dans les by-pass, sous-station, etc. ; sauf les coudes de remontée :
  // leurs deux soudures comptent ») : la soudure contre une pièce de bout (raccordement, kit / fond bombé / fin provisoire, coude de by-pass) = POINT DE BOUT DE LIGNE (sst:true, endType) :
  // à photographier, mais ni soudure ni manchon comptés. La soudure tube → coude de remontée reste une soudure.
  welds.forEach(w=>{const p=pieces[w.i],q=pieces[w.i+1];const e=(p&&(p.kind==='endpoint'||p.kind==='endcap'||p.kind==='bypassEnd'))?p:(q&&(q.kind==='endpoint'||q.kind==='endcap'||q.kind==='bypassEnd'))?q:null;if(e){w.sst=true;w.endType=e.sub||e.kind;}});
  /* 17/12 soir : contrôle du rayon des courbes cintrées — rayon de la courbe = longueur entre ses premier et dernier sommets / somme des déviations (exact pour un
     arc tracé par cordes : déviation φ/2 aux deux bouts, φ entre deux cordes) ; le plus serré : demi-cordes intérieures / déviation, sommet par sommet */
  let courbesOut;if(CB.length){const RC=rules.rayonCintrageMin||RAYON_CINTRAGE;const rmin=d=>RC[d]!=null?+RC[d]:Math.round(620*((cat.od&&cat.od(d))||0));courbesOut=[];
    CB.forEach(([a,b])=>{const vs=curv.filter(c=>c.cb[0]===a&&c.cb[1]===b);const dl=dnAt((a+b)/2);const Rm=rmin(dl);const ins=(m0,m1)=>m0>=a-0.5&&m1<=b+0.5;
      /* rayon local : sur une longueur de barre (12 m) glissante — un sommet un peu plus marqué qu'un autre ne fausse pas la mesure */
      let Th=0,Rl=Infinity,vl=null;const U=vs.map(c=>({i:c.i,t:Math.abs(c.t)*Math.PI/180,l:(ins(c.acc-c.d0,c.acc)?c.d0/2:0)+(ins(c.acc,c.acc+c.d1)?c.d1/2:0)}));U.forEach(u=>{Th+=u.t;});
      U.forEach((u,i)=>{let a0=i,b0=i,l=u.l,s=u.t;while(l<12&&(b0<U.length-1||a0>0)){if(b0<U.length-1){b0++;l+=U[b0].l;s+=U[b0].t;}else{a0--;l+=U[a0].l;s+=U[a0].t;}}if(s>1e-4&&l>0){const r=l/s;if(r<Rl){Rl=r;let k=a0;for(let j=a0;j<=b0;j++)if(U[j].t>U[k].t)k=j;vl=U[k].i;}}});
      const S=vs.length>1?vs[vs.length-1].acc-vs[0].acc:0;const R=vs.length>1&&Th>1e-4?S/Th:Rl;const ok=!(Rl<Rm-0.5);const fr=x=>isFinite(x)?fmt(Math.round(x)):'∞';
      courbesOut.push({a:+a.toFixed(3),b:+b.toFixed(3),n:vs.length,dev:+(Th*180/Math.PI).toFixed(1),R:isFinite(R)?+R.toFixed(1):null,Rloc:isFinite(Rl)?+Rl.toFixed(1):null,sommet:vl,Rmin:Rm,ok});
      /* 23/12 (Ethan : « je n'ai pas de rayon officiel ») : un repère, pas une règle — plus serré = « à valider », jamais une erreur */
      notes.push(ok?{kind:'info',m:uOf(a),txt:`courbe cintrée du PK ${fmt(a)} au PK ${fmt(b)} m : ${vs.length} sommet${vs.length>1?'s':''} sans coude ni soudure (flexion élastique, ${fmt(+(Th*180/Math.PI).toFixed(1))}° en tout), rayon ≈ ${fr(R)} m — repère indicatif DN${dl} : ${fmt(Rm)} m`}
        :{kind:'warn',m:uOf(a),txt:`courbe cintrée du PK ${fmt(a)} au PK ${fmt(b)} m : rayon ≈ ${fr(Rl)} m au sommet ${vl}, plus serré que le repère indicatif (DN${dl} : ${fmt(Rm)} m) — à valider avec le fabricant du tube, sinon coude ou courbe plus large`});});}
  return {pieces,welds,notes,length:Ltot,casing,dn,riser:(hS||hE)?{start:hS,end:hE}:undefined,snap:snapOut,p3,lyresV:LV.length?LV.map(L=>({id:L.id,m:L.mA,W:L.W,H:L.H,dir:L.dir>0?'up':'down',A:L.A,F:+L.F.toFixed(3),coin1:L.coin1||undefined,coin2:L.coin2||undefined})):undefined,courbes:courbesOut};
}
// nomenclature : comptage par référence (les raccordements et sorties de té ne sont pas des pièces à commander)
export function nomenclature(conduits){const by={};conduits.forEach(c=>c.pieces.forEach(p=>{if(p.noNomen||p.kind==='teeBranch'||p.kind==='endpoint')return;const k=p.kind==='tube'&&p.nu?`acier nu DN${p.dn} · ${p.std?'barres':'coupes'} (à calorifuger sur place)`:p.kind==='tube'?(p.std?p.ref:p.manchette?(p.nue?`R-${p.dn}/${Math.round(p.casing*1000)} · manchettes nues (un seul manchon)`:`R-${p.dn}/${Math.round(p.casing*1000)} · manchettes`):`R-${p.dn}/${Math.round(p.casing*1000)} · barre coupée`):p.ref;const e=by[k]||(by[k]={ref:k,kind:p.kind,n:0,L:0,cuts:[]});e.n++;e.L+=p.L||0;if(p.kind==='tube'&&!p.std)e.cuts.push(+p.L.toFixed(2));}));return Object.values(by).sort((a,b)=>a.kind.localeCompare(b.kind)||b.n-a.n);}
