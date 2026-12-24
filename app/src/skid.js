// skid.js — 23/12/2026 : UN SKID SE RÈGLE COMME UNE IMAGE DANS WORD.
// Ethan : « sur l'onglet Hydraulique, pouvoir changer la taille du skid comme quand on agrandit ou rétrécit une image dans Word ».
//   toucher le skid = le choisir (cadre et poignées) · tirer un coin ou un côté = la taille, le bord d'en face ne bouge pas · tirer dedans = le déplacer · ↻ = le tourner.
// Donnée par skid : {x,y,rot,l,w} — l = longueur, w = largeur, en mètres ; absentes (skids d'avant) = la taille par défaut des réglages. Même code sur la carte de l'onglet et sur le plan.
const RAD=Math.PI/180;const r1=v=>Math.round(v*10)/10;export const SK_MIN=1;
export const skTaille=(sk,P)=>({l:+sk.l>0?+sk.l:+(P&&P.skidL)||8,w:+sk.w>0?+sk.w:+(P&&P.skidW)||3});
const PO=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
const local=(sk,x,y)=>{const a=(sk.rot||0)*RAD,dx=x-sk.x,dy=y-sk.y;return [dx*Math.cos(a)+dy*Math.sin(a),-dx*Math.sin(a)+dy*Math.cos(a)];};
/* demi-côtés du cadre à l'écran : jamais plus petit que 26 px, pour que les poignées restent séparées quand on est loin */
const cadre=(sk,o)=>{const T=skTaille(sk,o.P);return [Math.max(T.l*o.ppm/2,26/o.k),Math.max(T.w*o.ppm/2,26/o.k)];};
const curseur=(sx,sy,rot)=>{const a=((Math.atan2(sy,sx)/RAD+(rot||0))%180+180)%180;return a<22.5||a>=157.5?'ew-resize':a<67.5?'nwse-resize':a<112.5?'ns-resize':'nesw-resize';};
const nb=v=>String(r1(v)).replace('.',',');
/** dessin : l'emprise, son texte, et les poignées s'il est choisi — o={k,ppm,P,sel} */
export function skSVG(sk,i,o){const T=skTaille(sk,o.P),L=T.l*o.ppm,W=T.w*o.ppm,k=o.k;let s=`<g transform="translate(${sk.x} ${sk.y}) rotate(${sk.rot||0})" data-sk="${i}" style="cursor:${o.sel?'move':'pointer'}"><rect x="${-L/2}" y="${-W/2}" width="${L}" height="${W}" fill="#1c6fd6" fill-opacity="${o.sel?.24:.15}" stroke="#1c6fd6" stroke-width="${(o.sel?2:1.6)/k}"${o.sel?'':` stroke-dasharray="${5/k} ${3.5/k}"`}/>`;
  const fs=Math.min(12/k,W*.42,L/6);if(fs*k>5)s+=`<text font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="#1c3d6b" font-weight="700" font-family="system-ui,sans-serif" transform="rotate(${Math.abs(((sk.rot||0)%360+360)%360-180)<90?180:0})" style="pointer-events:none">SKID ${nb(T.l)} × ${nb(T.w)} m</text>`;
  else if(!o.sel){const t=(sk.rot||0)*RAD,bas=(Math.abs(Math.sin(t))*L+Math.abs(Math.cos(t))*W)/2; /* vu de loin, le texte ne tient plus dedans : son nom à côté, sinon on ne le retrouve pas */
    s+=`<text transform="rotate(${-(sk.rot||0)})" y="${bas+9/k}" font-size="${10.5/k}" text-anchor="middle" dominant-baseline="central" fill="#1c3d6b" stroke="#fff" stroke-width="${3/k}" paint-order="stroke" font-weight="800" font-family="system-ui,sans-serif" style="pointer-events:none">SKID</text>`;}
  if(o.sel){const [hx,hy]=cadre(sk,o);if(hx>L/2+1e-9||hy>W/2+1e-9)s+=`<rect x="${-hx}" y="${-hy}" width="${2*hx}" height="${2*hy}" fill="none" stroke="#1c6fd6" stroke-width="${1/k}" stroke-dasharray="${3/k} ${3/k}"/>`;
    s+=`<path d="M0 ${-hy} L0 ${-hy-24/k}" stroke="#1c6fd6" stroke-width="${1.6/k}"/><circle cx="0" cy="${-hy-24/k}" r="${9/k}" fill="#fff" stroke="#1c6fd6" stroke-width="${2/k}" style="cursor:grab"/><text x="0" y="${-hy-24/k}" font-size="${13/k}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="#1c6fd6" style="pointer-events:none">↻</text>`;
    const c=5.5/k;s+=PO.map(([sx,sy])=>`<rect x="${sx*hx-c}" y="${sy*hy-c}" width="${2*c}" height="${2*c}" rx="${1.5/k}" fill="#fff" stroke="#1c6fd6" stroke-width="${2/k}" style="cursor:${curseur(sx,sy,sk.rot)}"/>`).join('');}
  return s+'</g>';}
/** ce qui est sous le doigt : {i, t:'poignée'|'tourner'|'bouger', sx, sy} ou null. Les poignées du skid choisi d'abord (22 px autour), puis l'emprise du plus petit. */
export function skTouche(skids,sel,x,y,o){skids=skids||[];const tol=(o.doigt?24:13)/o.k;
  if(sel!=null&&skids[sel]){const sk=skids[sel],q=local(sk,x,y),[hx,hy]=cadre(sk,o);if(Math.hypot(q[0],q[1]+hy+24/o.k)<=tol)return {i:sel,t:'tourner'};
    let b=null;PO.forEach(([sx,sy])=>{const d=Math.hypot(q[0]-sx*hx,q[1]-sy*hy);if(d<=tol&&(!b||d<b.d))b={i:sel,t:'poignée',sx,sy,d};});if(b&&!(o.doigt&&Math.abs(q[0])<hx*.35&&Math.abs(q[1])<hy*.35))return b;}
  let best=null;skids.forEach((sk,i)=>{const T=skTaille(sk,o.P),q=local(sk,x,y),m=i===sel?0:6/o.k,hx=Math.max(T.l*o.ppm/2,i===sel?cadre(sk,o)[0]:14/o.k)+m,hy=Math.max(T.w*o.ppm/2,i===sel?cadre(sk,o)[1]:14/o.k)+m;if(Math.abs(q[0])<=hx&&Math.abs(q[1])<=hy){const a=T.l*T.w-(i===sel?1e6:0);if(!best||a<best.a)best={i,t:'bouger',a};}});return best;}
/** le skid après avoir tiré : sk0 = au départ, p0 = où le doigt s'est posé, (x,y) = où il est. Tailles au décimètre, 1 m au moins ; angle calé tous les 15° quand on en est près. */
export function skTire(sk0,h,p0,x,y,o){const T=skTaille(sk0,o.P);const n=Object.assign({},sk0);
  if(h.t==='bouger'){n.x=r1(sk0.x+(x-p0[0]));n.y=r1(sk0.y+(y-p0[1]));return n;}
  if(h.t==='tourner'){let a=Math.atan2(y-sk0.y,x-sk0.x)/RAD+90;const c=Math.round(a/15)*15;if(Math.abs(a-c)<4)a=c;n.rot=((Math.round(a)%360)+360)%360;return n;}
  const a=local(sk0,p0[0],p0[1]),b=local(sk0,x,y);const l=h.sx?Math.max(SK_MIN,r1(T.l+h.sx*(b[0]-a[0])/o.ppm)):T.l,w=h.sy?Math.max(SK_MIN,r1(T.w+h.sy*(b[1]-a[1])/o.ppm)):T.w;
  const cx=h.sx*(l-T.l)*o.ppm/2,cy=h.sy*(w-T.w)*o.ppm/2,t=(sk0.rot||0)*RAD; /* le bord d'en face ne bouge pas : le centre avance de la moitié */
  n.l=l;n.w=w;n.x=+(sk0.x+cx*Math.cos(t)-cy*Math.sin(t)).toFixed(3);n.y=+(sk0.y+cx*Math.sin(t)+cy*Math.cos(t)).toFixed(3);return n;}
export const skTxt=(sk,P)=>{const T=skTaille(sk,P);return nb(T.l)+' × '+nb(T.w)+' m';};
