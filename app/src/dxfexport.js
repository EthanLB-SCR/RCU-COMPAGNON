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
  const lines=(o.lines||[]).filter(l=>l&&l.cond);const stat={lines:0,welds:0,pieces:0,troncons:0,kind:TF.kind};
  const condPts=cd=>{const pts=[];(cd.els||[]).forEach(e=>{const pl=e&&e.axis&&e.axis[0];if(!pl||!pl.length)return;pl.forEach(p=>{const L=pts[pts.length-1];if(L&&Math.hypot(L.x-p.x,L.y-p.y)<0.001)return;pts.push({x:+p.x,y:+p.y});});});return pts;};
  const endOf=e=>{const pl=e&&e.axis&&e.axis[0];return pl&&pl.length?pl[pl.length-1]:null;};
  const midOf=e=>{const pl=e&&e.axis&&e.axis[0];if(!pl||!pl.length)return null;const L=polyLen(pl);const s=axisSub(pl,0,L/2);return {p:s.length?s[s.length-1]:pl[0],a:pl[0],b:pl[pl.length-1]};};
  lines.forEach(l=>{let any=false;[['A','SCR_ALLER'],['R','SCR_RETOUR']].forEach(([c,lay])=>{const cd=l.cond[c];if(!cd)return;const pts=condPts(cd);if(pts.length>1){poly(lay,pts);any=true;}
      if(opts.soudures||opts.extremites)(cd.joints||[]).forEach(j=>{const e=(cd.els||[])[+j.idx];const p=endOf(e);if(!p)return;
        if(j.sst){if(!opts.extremites)return;circle('SCR_EXTREMITES',p,0.3);if(c==='A')text('SCR_EXTREMITES',{x:p.x,y:p.y-0.9},0.35,endLabel(j.endType||'sousstation'),0);return;}
        if(!opts.soudures)return;circle('SCR_SOUDURES',p,0.12);if(j.weldId)text('SCR_SOUDURES',{x:p.x+0.35,y:p.y-(c==='A'?0.35:-0.35)},0.2,j.weldId,0);stat.welds++;});});
    if(!any)return;stat.lines++;const A=l.cond.A||l.cond.R;const els=(A&&A.els)||[];
    if(opts.pieces)els.forEach(e=>{if(!e||e.kind==='pipe'||e.kind==='endpoint')return;const m=midOf(e);if(!m)return;const dn=num(e.dn)||num(l.dn);
      const lab=e.kind==='bend'?'C'+Math.abs(num(e.angle)||90)+' DN'+dn:e.kind==='steelbend'?'CA'+Math.abs(num(e.angle)||0)+' DN'+dn:e.kind==='tee'?'T DN'+dn+(num(e.dnb)?'/'+num(e.dnb):'')+(e.vert?(e.vert==='down'?' vidange':' purge'):''):e.kind==='reducer'?'R DN'+dn+'/'+(num(e.dn2)||'?'):e.kind==='valve'?'V DN'+dn:e.kind==='endcap'?'Kit DN'+dn:e.kind==='bypass'||e.kind==='bypassEnd'?'By-pass DN'+dn:'';
      if(!lab)return;circle('SCR_PIECES',m.p,0.2);text('SCR_PIECES',{x:m.p.x,y:m.p.y+0.7},0.25,lab,0);stat.pieces++;});
    if(opts.textes&&els.length){const LL=num(els[els.length-1].m1);const pl=Array.isArray(l.pts)&&l.pts.length>1?l.pts:condPts(A);const L=polyLen(pl);if(L>0.5){const s=axisSub(pl,0,L/2);const p=s.length?s[s.length-1]:pl[0];const s2=axisSub(pl,Math.max(0,L/2-1),Math.min(L,L/2+1));
      text('SCR_TEXTES',{x:p.x,y:p.y},0.6,(l.name||l.id)+' · DN'+(num(l.dn)||num((els.find(e=>num(e&&e.dn))||{}).dn))+(LL?' · '+Math.round(LL)+' m':''),s2.length>1?angOf(s2[0],s2[s2.length-1]):0);}}});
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
