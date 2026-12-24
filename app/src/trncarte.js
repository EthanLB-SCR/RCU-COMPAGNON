// trncarte.js — 23/12/2026 : OÙ EST LA TRANCHÉE, sans rien écrire. Ethan (Word du 23/12, lignes 7 et 8) : « adresse, l'idéal serait de ne pas avoir à l'écrire mais que ce soit
// un lien, comme tu as posé le tronçon sur la carte et que la carte est géoréférencée » ; « les repères, personne ne les connaît : mieux vaut un petit schéma de la vue
// d'ensemble et l'adresse ».
//   · ADRESSE : début, milieu et fin de la tranchée → géocodage inverse de la Géoplateforme (IGN), réunis en une ligne : « Rue des Lilas (n° 2 à 40), Ville » ;
//   · LIEN : la carte ouverte au milieu de la tranchée (itinéraire sur le téléphone) ;
//   · SCHÉMA : le réseau en gris sur le Plan IGN, la tranchée en bleu, début en vert, fin en rouge. Sans réseau internet, le schéma reste (sans le fond), l'adresse vient au retour.
import {planToLonLat,tilesFor,ignTileURL} from './geo.js';
let A=null;export const initTrnCarte=api=>{A=api;};
const geoDe=()=>{try{return (A&&A.geo&&A.geo())||null;}catch(e){return null;}};
const ppmDe=()=>{try{return +(A&&A.ppm&&A.ppm())||1;}catch(e){return 1;}};
const lignes=()=>{try{return (A&&A.lines&&A.lines())||{};}catch(e){return {};}};
const condDe=l=>l&&l.cond&&l.cond.A?'A':(l&&l.cond&&l.cond.R?'R':null);
const ok=v=>typeof v==='number'&&isFinite(v);
/** début, milieu, fin de la tranchée en longitude / latitude — null si le plan n'est pas calé sur la carte */
export function trnPoints(tr){try{const g=geoDe();if(!g||!tr||!tr.length)return null;const L=lignes();const t0=tr[0],l0=L[t0.line];if(!l0||!A.posAt)return null;
    const P=m=>{const p=A.posAt(l0,m);if(!p)return null;const ll=planToLonLat(g,[p.x,p.y]);return ok(ll[0])&&ok(ll[1])?[+ll[0].toFixed(6),+ll[1].toFixed(6)]:null;};
    const a=P(Math.min(t0.m0,t0.m1)),b=P(Math.max(t0.m0,t0.m1)),m=P((t0.m0+t0.m1)/2);return m?{a:a||m,m,b:b||m}:null;}catch(e){return null;}}
/** la carte ouverte à cet endroit (l'appli Cartes du téléphone propose l'itinéraire) */
export const lienCarte=p=>p&&ok(+p.lat)&&ok(+p.lon)?`https://www.google.com/maps/search/?api=1&query=${(+p.lat).toFixed(6)},${(+p.lon).toFixed(6)}`:'';
const lire=async u=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)return null;const j=await r.json();const f=j&&j.features&&j.features[0];return f&&f.properties?f.properties:null;}catch(e){return null;}finally{clearTimeout(t);}};
const inverse=async([lon,lat])=>(await lire(`https://data.geopf.fr/geocodage/reverse?lon=${lon}&lat=${lat}&index=address&limit=1`))||(await lire(`https://api-adresse.data.gouv.fr/reverse/?lon=${lon}&lat=${lat}`));
/** trois adresses (début, milieu, fin) → une ligne lisible */
export function adresseTxt(a,m,b){const rue=p=>p?String(p.street||(['street','locality','housenumber'].includes(p.type)?p.name:'')||'').trim():'';const num=p=>p&&p.housenumber?String(p.housenumber):'';
  const L=[a,m,b].filter(Boolean);if(!L.length)return '';const ville=String((L.find(p=>p.city)||{}).city||'');const eg=(x,y)=>!!x&&!!y&&x.toLowerCase()===y.toLowerCase();const ra=rue(a),rb=rue(b),rm=rue(m);let r='';
  const nums=(...P)=>{const N=[...new Set(P.map(num).filter(Boolean))].sort((x,y)=>(parseInt(x,10)||0)-(parseInt(y,10)||0));return N.length>1?` (n° ${N[0]} à ${N[N.length-1]})`:N.length?` (n° ${N[0]})`:'';};
  if(eg(ra,rb))r=ra+nums(a,b);else if(ra&&rb)r=(num(a)?num(a)+' ':'')+ra+' → '+(num(b)?num(b)+' ':'')+rb;else{const p=ra?a:rb?b:rm?m:null;r=p?rue(p)+nums(p):'';}
  return [r,ville].filter(Boolean).join(', ');}
/** l'adresse de la tranchée, lue sur la carte — null hors connexion ou si le plan n'est pas calé */
export async function adresseAuto(tr){const P=trnPoints(tr);if(!P)return null;const memes=(x,y)=>Math.abs(x[0]-y[0])<2e-5&&Math.abs(x[1]-y[1])<2e-5;
  const [a,m,b]=await Promise.all([inverse(P.a),memes(P.a,P.m)?null:inverse(P.m),memes(P.b,P.m)?null:inverse(P.b)]);const t=adresseTxt(a,m||a,b||m||a);return t?{t,lat:P.m[1],lon:P.m[0]}:null;}
/* ── schéma ── */
const boite=P=>{let a=1e15,b=1e15,c=-1e15,e=-1e15;P.forEach(pl=>pl.forEach(p=>{a=Math.min(a,p.x);b=Math.min(b,p.y);c=Math.max(c,p.x);e=Math.max(e,p.y);}));return [a,b,c,e];};
/** le réseau du plan où se trouve la tranchée (calculé une fois pour tout un registre) */
export function reseauBase(tr){const L=lignes();const l0=tr&&tr[0]&&L[tr[0].line];const all=[];Object.values(L).forEach(l=>{if(l0&&l0.sheetId&&l.sheetId&&l.sheetId!==l0.sheetId)return;const c=condDe(l);const len=+(A.lineLen?A.lineLen(l):0)||0;if(!c||!(len>0))return;
    (A.trPath({line:l.id,m0:0,m1:len,cond:c})||[]).forEach(p=>{if(p&&p.length>1)all.push(p);});});return {all,box:all.length?boite(all):null,sheet:(l0&&l0.sheetId)||''};}
/** o : {W,H, vue:'ensemble'|'pres', fond (Plan IGN), base, num, cls} → SVG autonome (attributs écrits dedans : marche dans l'appli, le PV et le registre) */
export function schema(tr,o={}){try{const L=lignes();const W=o.W||270,H=o.H||170;const span=[];(tr||[]).forEach(t=>{const c=condDe(L[t.line]);if(!c)return;(A.trPath(Object.assign({},t,{cond:c}))||[]).forEach(p=>{if(p&&p.length>1)span.push(p);});});if(!span.length)return '';
    const B=o.base||reseauBase(tr);const S=boite(span),T=B.box||S;const E=o.vue==='ensemble';const ppm=ppmDe();
    let w=E?Math.max((T[2]-T[0])*1.12,30*ppm):Math.max((S[2]-S[0])*1.7,60*ppm),h=E?Math.max((T[3]-T[1])*1.12,30*ppm):Math.max((S[3]-S[1])*1.7,60*ppm);if(w/h>W/H)h=w*H/W;else w=h*W/H;
    const cx=E?(T[0]+T[2])/2:(S[0]+S[2])/2,cy=E?(T[1]+T[3])/2:(S[1]+S[3])/2,vb=[cx-w/2,cy-h/2,w,h];const u=w/W; /* 1 px du schéma, en unités du plan */
    const dans=pl=>{const b=boite([pl]);return !(b[2]<vb[0]||b[0]>vb[0]+w||b[3]<vb[1]||b[1]>vb[1]+h);};
    let fond='';const g=o.fond===false?null:geoDe();if(g){const Q=tilesFor(g,[vb[0],vb[1],vb[0]+w,vb[1]+h],ppm/u,18,24);if(Q&&Q.tiles.length){const mx=Math.min(...Q.tiles.map(t=>t.x)),my=Math.min(...Q.tiles.map(t=>t.y));const [a,b,c,d,e,f]=Q.matrix;const ox=mx*256,oy=my*256;
        fond=`<g transform="matrix(${[a,b,c,d,e+a*ox+c*oy,f+b*ox+d*oy].map(x=>(+x).toPrecision(10)).join(' ')})">${Q.tiles.map(t=>`<image href="${ignTileURL('plan',Q.z,t.x,t.y).replace(/&/g,'&amp;')}" x="${(t.x-mx)*256}" y="${(t.y-my)*256}" width="256.5" height="256.5"/>`).join('')}</g>`;}}
    const tr2=(P,col,px,op)=>P.map(p=>`<path d="${A.pathD(p)}" fill="none" stroke="${col}" stroke-width="${(px*u).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"${op?` opacity="${op}"`:''}/>`).join('');
    const vus=B.all.filter(dans);const t0=tr[0],l0=L[t0.line];const pa=l0&&A.posAt?A.posAt(l0,Math.min(t0.m0,t0.m1)):null,pb=l0&&A.posAt?A.posAt(l0,Math.max(t0.m0,t0.m1)):null;const pm=l0&&A.posAt?A.posAt(l0,(t0.m0+t0.m1)/2):null;
    const pt=(p,col,r)=>p?`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${(r*u).toFixed(3)}" fill="${col}" stroke="#fff" stroke-width="${(1.6*u).toFixed(3)}"/>`:'';const petit=pa&&pb?Math.hypot(pb.x-pa.x,pb.y-pa.y)/u<16:false;
    const lb=6+4.2*String(o.num||'').length;const dx=pm?Math.max(0,lb+2-(pm.x-vb[0])/u)-Math.max(0,lb+2-(vb[0]+w-pm.x)/u):0;const bs=pm&&(pm.y-vb[1])/u<34?1:-1; /* étiquette au-dessus ; en dessous si elle sortait du cadre */
    const bulle=o.num&&pm?`<g transform="translate(${pm.x.toFixed(2)} ${pm.y.toFixed(2)}) scale(${u.toPrecision(5)})"><path d="M0 ${5*bs}l-6 ${8*bs}h12z" fill="#0b6ea8"/><rect x="${(dx-lb).toFixed(1)}" y="${bs<0?-30:12}" width="${(2*lb).toFixed(1)}" height="18" rx="9" fill="#0b6ea8"/><text x="${dx.toFixed(1)}" y="${bs<0?-17:25}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="#fff">${String(o.num).replace(/[<&>]/g,'')}</text></g>`:'';
    return `<svg class="${o.cls||'trn-map'}" viewBox="${vb.map(v=>+v.toFixed(3)).join(' ')}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Schéma : la tranchée sur le réseau" data-vue="${E?'ensemble':'pres'}" style="display:block;width:100%;background:#f4f6f7">${fond}
      ${fond?tr2(vus,'#fff',5,.85):''}${tr2(vus,fond?'#5b6670':'#aeb7bf',2.4)}${tr2(span,'#fff',E&&petit?11:9.5,.9)}${tr2(span,'#14a5ee',E&&petit?8:6.5)}${petit?pt(pm,'#14a5ee',6):pt(pa,'#15924d',5)+pt(pb,'#d1352b',5)}${bulle}
      ${fond?`<text x="${(vb[0]+w-3*u).toFixed(2)}" y="${(vb[1]+h-3*u).toFixed(2)}" text-anchor="end" font-family="system-ui,sans-serif" font-size="${(7.5*u).toFixed(2)}" fill="#5b6670">© IGN</text>`:''}</svg>`;}catch(e){console.warn('schéma tranchée',e);return '';}}
/** la vue d'ensemble apprend-elle quelque chose de plus que la vue de près ? (petit réseau : une seule vue suffit) */
export function deuxVues(tr,base){try{const B=base||reseauBase(tr);if(!B.box)return false;const L=lignes();const span=[];(tr||[]).forEach(t=>{const c=condDe(L[t.line]);if(c)(A.trPath(Object.assign({},t,{cond:c}))||[]).forEach(p=>span.push(p));});if(!span.length)return false;const S=boite(span),T=B.box;return Math.max(T[2]-T[0],T[3]-T[1])>2.4*Math.max(S[2]-S[0],S[3]-S[1],60*ppmDe());}catch(e){return false;}}
