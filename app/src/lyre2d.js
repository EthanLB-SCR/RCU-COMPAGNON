// lyre2d.js — 23/12/2026 : LYRE VERTICALE ET PASSAGE SUR LE PLAN (Concepteur et Tracé Chantier, le même dessin).
// Ethan (Word du 23/12, ligne 30) : « Ok mais le dessin reste catastrophique ». Vu de dessus, tout ce qui se passe dans une jambe verticale tombe au même endroit : pièces, soudures et
// numéros se superposaient sous une bande violette et des flèches. Maintenant, comme sur un plan de BE :
//   · SUR LE PLAN, un signe et rien d'autre : la conduite plonge (⊗) ou monte (⊙) aux deux jambes, le fond est en tirets (dessous) ou passe par-dessus (dessus) ;
//   · À CÔTÉ, une VUE DE CÔTÉ : le U avec ses 4 coudes, l'aller devant, le retour derrière, la hauteur, la longueur, et CHAQUE soudure à sa vraie place (touchable) ;
//   · de loin, une étiquette : « ⇅ Lyre ↓ 1,6 m » (dans l'appli : avec les soudures faites) ; en grand (lyGrand), un profil par conduite, avec les numéros.
// C'est un schéma : les soudures sont réparties sur chaque tronçon, les cotes écrites sont les vraies. Aucun accès à l'écran ici : des chaînes SVG, testées par unit_lyre2d_2312.
export const LY_V='#6b3fa0',LY_A='#c8382f',LY_R='#2a5fb4';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const m2=n=>(Math.round((+n||0)*100)/100).toLocaleString('fr-FR',{maximumFractionDigits:2});
const f1=n=>(Math.round(n*100)/100).toString();
export const lyNom=g=>g.vert?'Lyre verticale':'Passage';
export const lyFleche=g=>g.dir==='up'?'↑':'↓';
export const lyCourt=g=>`${g.vert?'Lyre':'Passage'} ${lyFleche(g)} ${m2(g.H)} m`;
export const lyLong=g=>`${lyNom(g)} : la conduite ${g.dir==='up'?'monte de':'descend de'} ${m2(g.H)} m${g.vert?'':' (coudes '+m2(g.A)+'°)'}, ${m2(g.W)} m ${g.dir==='up'?'en haut':'au fond'}`;
/** les lyres d'une conduite : els = ses pièces dans l'ordre, coudes marqués lyreV {id, k 1..4, H, W, dir, A} ; w = les soudures (rang de la pièce d'avant) par tronçon du U */
export function lyGroupes(els){const G=new Map();(els||[]).forEach((e,i)=>{const v=e&&e.lyreV;if(!v||v.id==null)return;const g=G.get(v.id)||{id:v.id,H:+v.H||0,W:+v.W||0,A:+v.A||90,dir:v.dir==='up'?'up':'down',i:{}};g.i[v.k]=i;G.set(v.id,g);});
  const rg=(a,b)=>{const o=[];for(let x=a;x<b;x++)o.push(x);return o;};
  return [...G.values()].filter(g=>[1,2,3,4].every(k=>g.i[k]!==undefined)&&g.i[1]<g.i[2]&&g.i[2]<g.i[3]&&g.i[3]<g.i[4]).map(g=>{const i=g.i;g.vert=g.A>89.9;g.w={pre:i[1]>0?[i[1]-1]:[],j1:rg(i[1],i[2]),fond:rg(i[2],i[3]),j2:rg(i[3],i[4]),post:i[4]<els.length-1?[i[4]]:[]};return g;});}
/** soudures à ne plus dessiner sur le plan (jambes et fond) : elles sont dans la vue de côté */
export function lyCachees(els){const s=new Set();lyGroupes(els).forEach(g=>[...g.w.j1,...g.w.fond,...g.w.j2].forEach(i=>s.add(i)));return s;}
/** les pièces d'une lyre (coudes, tubes de jambe et de fond) : pas d'étiquette sur le plan */
export function lyPieces(els){const s=new Set();lyGroupes(els).forEach(g=>{for(let i=g.i[1];i<=g.i[4];i++)s.add(i);});return s;}

/* ── le profil en U, en pixels : 6 points, y vers le bas ; 5 tronçons dans l'ordre pre, j1, fond, j2, post ── */
const ORDRE=['pre','j1','fond','j2','post'];
function profil(g,o){const s=g.dir==='up'?-1:1;const lp=g.vert?0:Math.min(o.j*1.25,o.j/Math.tan(Math.max(5,g.A)*Math.PI/180));const x1=o.pre,x2=x1+lp,x3=x2+o.fond,x4=x3+lp,x5=x4+o.pre;return {P:[[0,0],[x1,0],[x2,s*o.j],[x3,s*o.j],[x4,0],[x5,0]],L:x5,s};}
function arrondi(P,r){let d=`M${f1(P[0][0])} ${f1(P[0][1])}`;for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1];const la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]);const q=Math.min(r,la/2,lc/2);
    d+=`L${f1(b[0]-(b[0]-a[0])/la*q)} ${f1(b[1]-(b[1]-a[1])/la*q)}Q${f1(b[0])} ${f1(b[1])} ${f1(b[0]+(c[0]-b[0])/lc*q)} ${f1(b[1]+(c[1]-b[1])/lc*q)}`;}const z=P[P.length-1];return d+`L${f1(z[0])} ${f1(z[1])}`;}
/* place d'une soudure : n-ième du tronçon, régulièrement répartie ; k = rang du tronçon */
const place=(P,k,n,N)=>{const a=P[k],b=P[k+1],t=(n+1)/(N+1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};

/** VUE DE CÔTÉ en vignette. g : lyre (lyGroupes de l'aller, ou du retour) ; conds : {A:{g, sou:i=>({fill,stroke,titre,attr,pt})}, R:…} ; opt : {fait, tot, sel} → {w, h, svg} (origine en haut à gauche) */
export function lyVignette(conds,opt={}){const c0=conds.A||conds.R;const g=c0.g;const O={pre:24,j:46,fond:Math.max(92,Math.min(150,26*Math.max(...Object.values(conds).map(c=>c.g.w.fond.length))+44))};const {P,L,s}=profil(g,O);
  const DX=conds.A&&conds.R?17:0,DY=conds.A&&conds.R?-10:0,PAD=11,TIT=21;const haut=s>0?0:O.j,bas=s>0?O.j:0;const x0=PAD,y0=TIT+PAD-2-DY+haut+(s<0?15:0);const w=PAD*2+L+DX,h=y0+bas+(s>0?25:14);
  let r=`<rect x="0" y="0" width="${f1(w)}" height="${f1(h)}" rx="11" fill="#fff" fill-opacity=".97" stroke="${LY_V}" stroke-width="1.4"/><text x="${PAD}" y="17" font-size="12" font-weight="800" fill="#2B1B5A">${lyNom(g)} ${lyFleche(g)}</text>`;
  if(opt.tot)r+=`<text x="${f1(w-PAD)}" y="17" font-size="11.5" font-weight="700" text-anchor="end" fill="${opt.fait===opt.tot?'#157a43':'#57526B'}">${opt.fait} / ${opt.tot}</text>`;
  /* le niveau de la conduite, de part et d'autre : on voit d'où elle part */
  r+=`<path d="M${f1(x0+P[1][0]+6)} ${f1(y0)}H${f1(x0+P[4][0]-6)}" stroke="#b9b3cc" stroke-width="1" stroke-dasharray="3 3"/>`;
  ['R','A'].forEach(c=>{const cd=conds[c];if(!cd)return;const ox=x0+(c==='R'?DX:0),oy=y0+(c==='R'?DY:0);const Q=P.map(p=>[p[0]+ox,p[1]+oy]);const d=arrondi(Q,9);
    r+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="10.5" stroke-linejoin="round"/><path class="lyU" data-c="${c}" d="${d}" fill="none" stroke="${c==='A'?LY_A:LY_R}" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="butt"/>`;});
  /* les soudures : après les deux conduites, pour qu'aucune ne soit cachée */
  ['R','A'].forEach(c=>{const cd=conds[c];if(!cd)return;const ox=x0+(c==='R'?DX:0),oy=y0+(c==='R'?DY:0);const Q=P.map(p=>[p[0]+ox,p[1]+oy]);
    ORDRE.forEach((k,n)=>{const L2=cd.g.w[k];L2.forEach((i,q)=>{const p=place(Q,n,q,L2.length);const S=cd.sou(i)||{};r+=`<g class="lyW" ${S.attr||''} style="cursor:pointer">${S.titre?`<title>${esc(S.titre)}</title>`:''}<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="9" fill="transparent"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="5" fill="${S.fill||'#fff'}" stroke="${S.stroke||'#33303f'}" stroke-width="${S.sel?3:1.5}"/></g>`;});});});
  const cx=x0+(P[2][0]+P[3][0])/2;
  r+=`<text class="lyH" x="${f1(cx)}" y="${f1(y0+(s>0?(O.j+DY)/2+3:-O.j/2+7))}" font-size="12" font-weight="800" text-anchor="middle" fill="${LY_V}" stroke="#fff" stroke-width="3" paint-order="stroke">↕ ${m2(g.H)} m</text><text class="lyL" x="${f1(cx)}" y="${f1(s>0?y0+O.j+18:y0-O.j+DY-8)}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#57526B">↔ ${m2(g.W)} m${g.vert?'':' · coudes '+m2(g.A)+'°'}</text>`;
  return {w,h,svg:r};}
/** l'étiquette de loin */
export function lyEtiquette(txt){const w=txt.length*6.25+18;return {w,h:22,svg:`<rect x="0" y="0" width="${f1(w)}" height="22" rx="11" fill="#fff" fill-opacity=".97" stroke="${LY_V}" stroke-width="1.3"/><text x="${f1(w/2)}" y="15" font-size="11" font-weight="700" text-anchor="middle" fill="${LY_V}">${esc(txt)}</text>`};}

/* ── où la poser : du côté libre (réseau, vignettes déjà posées), sinon plus loin ; null si rien ne convient ── */
const coupe=(R,a,b)=>{let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R[0]],[dx,R[2]-a[0]],[-dy,a[1]-R[1]],[dy,R[3]-a[1]]]){if(p===0){if(q<0)return false;}else{const t=q/p;if(p<0){if(t>t1)return false;if(t>t0)t0=t;}else{if(t<t0)return false;if(t<t1)t1=t;}}}return true;};
export function lyPlacer({x,y,th,w,h,k,dmin,occ,lignes,vue}){const nx=-Math.sin(th),ny=Math.cos(th);const W=w/k,H=h/k;const pref=ny>0.15?-1:ny<-0.15?1:nx>0?1:-1; /* d'abord au-dessus, ou à droite */let best=null;
  for(const pl of [0,34,72])for(const sd of [pref,-pref]){const d=dmin+Math.abs(nx)*W/2+Math.abs(ny)*H/2+pl/k;const cx=x+nx*sd*d,cy=y+ny*sd*d;const R=[cx-W/2,cy-H/2,cx+W/2,cy+H/2];if(occ.some(o=>!(o[2]<=R[0]||o[0]>=R[2]||o[3]<=R[1]||o[1]>=R[3])))continue;
    let n=0;for(const P of lignes){for(let i=1;i<P.length;i++)if(coupe(R,P[i-1],P[i])){n++;break;}}if(vue&&(R[0]<vue[0]||R[1]<vue[1]||R[2]>vue[2]||R[3]>vue[3]))n+=0.6; /* coupée par le bord de l'écran */
    const s=n*100+pl+(sd===pref?0:1);if(!best||s<best.s){/* le trait de rappel s'arrête au bord de la vignette */const vx=cx-x,vy=cy-y;const t=Math.min(Math.abs(vx)>1e-9?1-(W/2)/Math.abs(vx):-9,1)>Math.min(Math.abs(vy)>1e-9?1-(H/2)/Math.abs(vy):-9,1)?1-(W/2)/Math.abs(vx):1-(H/2)/Math.max(1e-9,Math.abs(vy));const q=Math.max(0,Math.min(1,t));best={s,x:R[0],y:R[1],R,bx:x+vx*q,by:y+vy*q};}}
  return best;}
/** la vignette posée sur le plan (unités du plan), avec son trait de rappel ; attr : attributs du groupe */
export function lyPoser(V,pos,x,y,k,cls,attr){return `<g class="${cls}" ${attr||''} style="cursor:pointer" font-family="system-ui,sans-serif"><path d="M${f1(x)} ${f1(y)}L${pos.bx.toFixed(3)} ${pos.by.toFixed(3)}" stroke="#fff" stroke-width="${(3.4/k).toFixed(4)}"/><path class="lyT" d="M${x.toFixed(3)} ${y.toFixed(3)}L${pos.bx.toFixed(3)} ${pos.by.toFixed(3)}" stroke="${LY_V}" stroke-width="${(1.4/k).toFixed(4)}"/><circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${(2.6/k).toFixed(4)}" fill="${LY_V}"/><g transform="translate(${pos.x.toFixed(3)} ${pos.y.toFixed(3)}) scale(${(1/k).toFixed(6)})">${V.svg}</g></g>`;}

/** LE SIGNE SUR LE PLAN. legs : [{A:[x,y], R:[x,y], x, y, th}] (jambes 1 et 2 : place sur chaque conduite et sur l'axe) ; e : entraxe ; k : px par unité ; cas : largeur de gaine */
export function lySigne(g,legs,{e,k,cas}){let h='';const up=g.dir==='up';const t=`${lyNom(g)} : la conduite ${up?'monte':'descend'} ici de ${m2(g.H)} m`;
  legs.forEach((q,j)=>{h+=`<g class="lyLeg" data-sid="${esc(g.id)}" data-leg="${j+1}" pointer-events="none"><title>${esc(t)}</title>`;
    if(!g.vert){const hw=Math.max(e/2+cas*1.1,8/k),nx=-Math.sin(q.th),ny=Math.cos(q.th);h+=`<path d="M${(q.x+nx*hw).toFixed(3)} ${(q.y+ny*hw).toFixed(3)}L${(q.x-nx*hw).toFixed(3)} ${(q.y-ny*hw).toFixed(3)}" stroke="#fff" stroke-width="${(4.4/k).toFixed(4)}" stroke-linecap="round"/><path d="M${(q.x+nx*hw).toFixed(3)} ${(q.y+ny*hw).toFixed(3)}L${(q.x-nx*hw).toFixed(3)} ${(q.y-ny*hw).toFixed(3)}" stroke="${LY_V}" stroke-width="${(2.2/k).toFixed(4)}" stroke-linecap="round"/>`;}
    else{const deux=q.A&&q.R&&e*k>=13;const P=deux?[[q.A,LY_A],[q.R,LY_R]]:[[[q.x,q.y],LY_V]];const r=deux?Math.min(Math.max(cas*.72,5.6/k),e*.48):Math.max(6.4/k,e*.5+cas*.35);
      P.forEach(([p,c])=>{const a=r*.7;h+=`<circle cx="${p[0].toFixed(3)}" cy="${p[1].toFixed(3)}" r="${r.toFixed(3)}" fill="#fff" stroke="${c}" stroke-width="${Math.max(1.8/k,r*.24).toFixed(4)}"/>${up?`<circle class="lyPt" cx="${p[0].toFixed(3)}" cy="${p[1].toFixed(3)}" r="${(r*.34).toFixed(3)}" fill="${c}"/>`:`<path class="lyX" d="M${(p[0]-a*.72).toFixed(3)} ${(p[1]-a*.72).toFixed(3)}L${(p[0]+a*.72).toFixed(3)} ${(p[1]+a*.72).toFixed(3)}M${(p[0]+a*.72).toFixed(3)} ${(p[1]-a*.72).toFixed(3)}L${(p[0]-a*.72).toFixed(3)} ${(p[1]+a*.72).toFixed(3)}" stroke="${c}" stroke-width="${Math.max(1.5/k,r*.2).toFixed(4)}" stroke-linecap="round"/>`}`;});}
    h+='</g>';});return h;}

/** EN GRAND (appli) : un profil par conduite, numéros écrits, soudures larges pour le doigt. sou(c,i) → {num, fill, titre, attr} */
export function lyGrand(conds){const un=(c,cd)=>{const g=cd.g;const O={pre:46,j:92,fond:Math.max(178,Math.min(360,58*g.w.fond.length+62))};const {P,L,s}=profil(g,O);const PX=30,H=O.j+92,oy=s>0?40:O.j+48;const Q=P.map(p=>[p[0]+PX,p[1]+oy]);const W=L+PX*2;const col=c==='A'?LY_A:LY_R;let r='';
    ORDRE.forEach((k,n)=>{const L2=cd.g.w[k];L2.forEach((i,q)=>{const p=place(Q,n,q,L2.length);const S=cd.sou(i)||{};const jb=k==='j1'||k==='j2';const tx=jb?p[0]+(k==='j1'?-20:20):p[0],ty=jb?p[1]+4.5:k==='fond'?p[1]+(s>0?32:-22):p[1]-22;
      r+=`<g class="lyW" ${S.attr||''} style="cursor:pointer" role="button" tabindex="0" aria-label="${esc(S.titre||S.num||'')}"><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="22" fill="transparent"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="12" fill="${S.fill||'#fff'}" stroke="#fff" stroke-width="3"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="13" fill="none" stroke="${col}" stroke-width="2.4"/>${S.glyph?`<text x="${f1(p[0])}" y="${f1(p[1]+4.5)}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#fff" pointer-events="none">${esc(S.glyph)}</text>`:''}<text class="lyN" x="${f1(tx)}" y="${f1(ty)}" font-size="13" font-weight="700" text-anchor="${jb?(k==='j1'?'end':'start'):'middle'}" fill="#1B1530" stroke="#fff" stroke-width="3" paint-order="stroke" pointer-events="none">${esc(S.num||'')}</text></g>`;});});
    const cx=(Q[2][0]+Q[3][0])/2;const d=arrondi(Q,16);
    return `<div class="lyG"><div class="lyGt"><i style="background:${col}"></i>${c==='A'?'Aller':'Retour'}</div><svg viewBox="0 0 ${f1(W)} ${f1(H)}" width="100%" style="display:block;max-height:240px" font-family="system-ui,sans-serif"><path d="M${f1(Q[1][0]+12)} ${f1(oy)}H${f1(Q[4][0]-12)}" stroke="#b9b3cc" stroke-width="1.4" stroke-dasharray="5 5"/><path d="${d}" fill="none" stroke="${col}" stroke-width="13" stroke-linejoin="round" opacity=".32"/><path class="lyU" data-c="${c}" d="${d}" fill="none" stroke="${col}" stroke-width="5" stroke-linejoin="round"/><text x="${f1(cx)}" y="${f1(oy+s*O.j/2+5)}" font-size="16" font-weight="800" text-anchor="middle" fill="${LY_V}">↕ ${m2(g.H)} m</text><text x="${f1(cx)}" y="${f1(oy+s*O.j/2+22)}" font-size="12.5" font-weight="600" text-anchor="middle" fill="#57526B">↔ ${m2(g.W)} m</text>${r}</svg></div>`;};
  return ['A','R'].filter(c=>conds[c]).map(c=>un(c,conds[c])).join('');}
