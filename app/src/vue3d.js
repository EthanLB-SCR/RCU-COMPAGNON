/* 16/12/2026 (lot H, Ethan : « jusque-là on est qu'en 2D ; la possibilité de voir les altimétries en 3D aussi… pour des lyres verticales par exemple »)
   VUE 3D LÉGÈRE de l'altimétrie — partagée par Tracé Concepteur (maquette) et le plan chantier de l'appli.
   Pas de moteur 3D : projection orthographique dessinée en SVG (téléphone, hors réseau, gants) — les conduites aller / retour, lyres verticales, passages,
   remontées en SST, drapeaux (une conduite au-dessus de l'autre), purges / vidanges ; repères ⇅ ; grille au niveau des conduites (terrain si la profondeur est connue).
   Gestes : un doigt (ou souris) = tourner · deux doigts / molette = zoom (+ déplacer) · Maj + glisser = déplacer. Vues : Dessus, Biais, Côté (de profil sur la ligne).
   Relief ×1 / ×3 / ×10 : les hauteurs sont exagérées pour qu'une lyre de 2 m se lise sur 40 m de réseau (affiché en permanence).

   17/12 (Ethan : « ça doit pas se jouer sur la prof ; je dois pouvoir mettre lyre verticale ou en passage sur la vue 3D, bouger à la souris l'altimétrie, orienter
   mes coudes, des soudures… je dois pouvoir dessiner ça ») — ÉDITION (Concepteur seulement, option `edition`) : « ＋ Lyre verticale » / « ＋ Passage » puis clic
   sur une conduite ; poignées violettes à la souris (● fond : hauteur et position ; ◆ bouts : largeur) ; sens (dessous / dessus) et angle des coudes
   (90° lyre, 45° / 30° / 15° passage) dans la fiche ; clic sur une soudure ou un coude : sa fiche ; une soudure entre deux tubes se glisse le long du tube ;
   ↶ ↷ (Ctrl+Z / Ctrl+Y), Suppr. Tout passe par le moteur du Concepteur (comptage, soudures) : la vue se recharge après chaque modification.

   ouvrirVue3D({titre, lignes:[{id, nom, prof, conds:[{c:'A'|'R', col, casing, p3:[[x,y,z]…], welds:[[x,y,z] | {p,id,txt,glisse}…], coudes:[{p,id,txt,obj}…], pv:[{p:[x,y,z], up}]}]}],
                reperes:[{x, y, txt, kind, sid?}], objets:[{id, line, nom, A, H, W, m, dir, F, L, axe:[[x,y]…], txt, err:[…]}], focus:{x, y} | null, marque, selection,
                profDefaut, relief, onClose, edition:{donnees, pick, ajouter, modifier, supprimer, coulisser, annuler, retablir, pk?}})
     x, y : mètres, repère du plan (y vers le bas, comme le SVG du plan) ; z : mètres, relatif au niveau des conduites de la ligne (0 = conduite courante, + = vers le haut).
     Profondeur connue : terrain à z = 0 du monde, la ligne dessinée à −prof ; inconnue : la grille est au niveau des conduites (rien à régler pour voir et dessiner).
   Renvoie {fermer, el, …}. */
const CSS=`.v3d{position:fixed;inset:0;z-index:2147483000;background:#f4f3ee;display:flex;flex-direction:column;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#22252a;touch-action:none}
.v3d .v3h{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;background:#fff;border-bottom:1px solid #d9d6cc;box-shadow:0 1px 6px rgba(0,0,0,.06)}
.v3d .v3t{font-weight:700;font-size:15px;margin-right:6px;flex:1 1 160px;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.v3d .v3g{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.v3d .v3g .cap{font-size:12px;color:#6b6860;margin-right:2px}
.v3d button{min-height:40px;min-width:40px;padding:0 12px;border-radius:10px;border:1px solid #cfcbc0;background:#fff;font:inherit;font-size:14px;color:#22252a;cursor:pointer}
.v3d button.on{background:#5b2e91;border-color:#5b2e91;color:#fff;font-weight:600}
.v3d button.x{font-size:18px;font-weight:700}
.v3d button.add{border-color:#5b2e91;color:#5b2e91;font-weight:600}
.v3d button.add.on{color:#fff}
.v3d button.danger{color:#b3261e;border-color:#e5b4ae}
.v3d .v3c{position:relative;flex:1;min-height:0}
.v3d svg{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;user-select:none;-webkit-user-select:none}
.v3d svg:active{cursor:grabbing}
.v3d svg.ajout{cursor:crosshair}
.v3d .v3i{position:absolute;left:10px;right:10px;bottom:10px;background:rgba(255,255,255,.94);border:1px solid #d9d6cc;border-radius:10px;padding:6px 10px;font-size:12.5px;color:#45423b;pointer-events:none;line-height:1.35}
.v3d .v3i b{color:#5b2e91}
.v3d .v3k{position:absolute;right:10px;top:10px;background:rgba(255,255,255,.94);border:1px solid #d9d6cc;border-radius:10px;padding:5px 9px;font-size:12px;color:#45423b;pointer-events:none;display:flex;flex-direction:column;gap:2px}
.v3d .v3k i{display:inline-block;width:18px;height:4px;border-radius:2px;vertical-align:middle;margin-right:5px}
.v3d .v3p{position:absolute;left:10px;bottom:64px;width:min(400px,calc(100% - 20px));max-height:calc(100% - 80px);overflow:auto;background:#fff;border:1px solid #d9d6cc;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.12);padding:10px 12px;font-size:13px;display:none;touch-action:auto}
.v3d .v3p.show{display:block}
.v3d .v3p .t{display:flex;align-items:center;gap:8px}.v3d .v3p .t b{flex:1;color:#5b2e91;font-size:14px}
.v3d .v3p .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.v3d .v3p .cap{font-size:12px;color:#6b6860;min-width:52px}
.v3d .v3p input{width:76px;min-height:40px;border:1px solid #cfcbc0;border-radius:8px;padding:0 6px;font:inherit;font-size:14px}
.v3d .v3p label{display:flex;align-items:center;gap:4px}
.v3d .v3p .note{font-size:12px;color:#6b6860;margin-top:8px;line-height:1.35}
.v3d .v3p .err{font-size:12px;color:#b3261e;margin-top:6px;line-height:1.35}
@media (max-width:640px){.v3d .v3t{flex-basis:100%}.v3d button{padding:0 10px}.v3d .v3k{display:none}.v3d .v3p{bottom:74px}}`;
let cssOn=false;
const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RAD=Math.PI/180;
export const VUE3D_COUL='#5b2e91'; // violet « altimétrie » (repères ⇅ du plan 2D et de la vue 3D)

export function ouvrirVue3D(o){
  o=o||{};if(!cssOn&&typeof document!=='undefined'){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);cssOn=true;}
  const ED=o.edition&&typeof o.edition.donnees==='function'?o.edition:null;
  // ---------- données (rechargées après chaque modification) ----------
  let lignes=[],segs=[],welds=[],coudes=[],pvs=[],names=[],reps=[],objs=[],conds3=[],bb=[0,0,10,10],zmin=-1,zmax=0,hasGround=false,pd=null;
  const profOf=l=>l&&l.prof!=null&&l.prof!==''&&isFinite(+l.prof)?+l.prof:pd;
  function charger(D){D=D||{};lignes=(D.lignes||[]).filter(l=>l&&l.conds&&l.conds.length);
    pd=D.profDefaut!=null&&D.profDefaut!==''&&isFinite(+D.profDefaut)?+D.profDefaut:(o.profDefaut!=null&&o.profDefaut!==''&&isFinite(+o.profDefaut)?+o.profDefaut:null);
    hasGround=lignes.some(l=>profOf(l)!=null);segs=[];welds=[];coudes=[];pvs=[];names=[];conds3=[];let b=[Infinity,Infinity,-Infinity,-Infinity],z0=Infinity,z1=-Infinity;
    lignes.forEach(l=>{const dz=-(profOf(l)||0);l.conds.forEach((cd,ci)=>{const P=(cd.p3||[]).map(q=>[+q[0],+q[1],(+q[2]||0)+dz]).filter(q=>isFinite(q[0])&&isFinite(q[1]));
      const k3=conds3.length;const col=cd.col||(cd.c==='R'?'#2a5fb4':'#c8382f');conds3.push({line:l.id,c:cd.c,P});
      for(let i=1;i<P.length;i++)segs.push({a:P[i-1],b:P[i],col,w:+cd.casing||0.2,line:l.id,k3});
      P.forEach(q=>{b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])];z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2]);});
      (cd.welds||[]).forEach(w=>{const X=Array.isArray(w)?{p:w}:w;if(!X||!Array.isArray(X.p)||!isFinite(+X.p[0]))return;welds.push({p:[+X.p[0],+X.p[1],(+X.p[2]||0)+dz],id:X.id||null,txt:X.txt||'',glisse:!!X.glisse,k3,line:l.id});});
      (cd.coudes||[]).forEach(c=>{if(!c||!Array.isArray(c.p)||!isFinite(+c.p[0]))return;coudes.push({p:[+c.p[0],+c.p[1],(+c.p[2]||0)+dz],id:c.id||null,txt:c.txt||'',obj:c.obj||null,line:l.id});});
      (cd.pv||[]).forEach(v=>{if(v&&v.p)pvs.push({p:[+v.p[0],+v.p[1],(+v.p[2]||0)+dz],up:!!v.up});});
      if(ci===0&&P.length>1){let Lp=0;for(let i=1;i<P.length;i++)Lp+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);let acc=0,m=P[0];for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(acc+d>=Lp/2&&d>0){const t=(Lp/2-acc)/d;m=[P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t,P[i-1][2]+(P[i][2]-P[i-1][2])*t];break;}acc+=d;}names.push({p:m,txt:l.nom||''});}});}); /* nom au milieu de la ligne (en plan) */
    if(!segs.length){b=[0,0,10,10];z0=-1;z1=0;}bb=b;zmin=z0;zmax=z1;
    reps=(D.reperes||[]).filter(r=>r&&isFinite(+r.x)&&isFinite(+r.y)).map(r=>{const sp=zSpan(+r.x,+r.y);const n=zNear(+r.x,+r.y);return {x:+r.x,y:+r.y,z:sp?(r.kind==='lyreV'||r.kind==='riser'?(sp[0]+sp[1])/2:sp[1]):(n?n.z:0),txt:r.txt||'',kind:r.kind||'',sid:r.sid||null,line:r.line||null};});
    objs=(D.objets||[]).filter(ob=>ob&&ob.id!=null&&Array.isArray(ob.axe)&&ob.axe.length>1).map(ob=>{const l=lignes.find(x=>x.id===ob.line);return {...ob,dz:-(profOf(l)||0)};});}
  // z d'un point du plan : la conduite la plus proche (pour centrer un repère à sa vraie cote) ; jambes verticales ignorées (pas de direction en plan)
  function zNear(x,y){let best=null,d0=Infinity;segs.forEach(s=>{const vx=s.b[0]-s.a[0],vy=s.b[1]-s.a[1];const L2=vx*vx+vy*vy;if(L2<1e-6)return;let t=((x-s.a[0])*vx+(y-s.a[1])*vy)/L2;t=Math.max(0,Math.min(1,t));const px=s.a[0]+vx*t,py=s.a[1]+vy*t;const d=Math.hypot(x-px,y-py);if(d<d0-1e-6){d0=d;best={z:s.a[2]+(s.b[2]-s.a[2])*t,th:Math.atan2(vy,vx),d};}});return best;}
  // les repères à leur cote : la plus basse / la plus haute des conduites voisines (≤ 3 m), sinon la plus proche
  function zSpan(x,y){let lo=Infinity,hi=-Infinity;segs.forEach(({a,b})=>{const vx=b[0]-a[0],vy=b[1]-a[1];const L2=vx*vx+vy*vy;let t=L2?((x-a[0])*vx+(y-a[1])*vy)/L2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-(a[0]+vx*t),y-(a[1]+vy*t));if(d<=3){lo=Math.min(lo,a[2],b[2]);hi=Math.max(hi,a[2],b[2]);}});return lo<=hi?[lo,hi]:null;}
  charger(o);
  // ---------- fenêtre ----------
  const el=document.createElement('div');el.className='v3d';el.setAttribute('role','dialog');el.setAttribute('aria-label','Vue 3D de l\'altimétrie');
  el.innerHTML=`<div class="v3h"><span class="v3t">🧊 Vue 3D${o.titre?' — '+esc(o.titre):''}</span>
    ${ED?`<span class="v3g" role="group" aria-label="dessiner"><button class="add" data-e="lyre" title="poser une lyre verticale : choisis-la, puis clique la conduite à son endroit">＋ Lyre verticale</button><button class="add" data-e="passage" title="poser un passage (la conduite descend ou monte avec des coudes 45°, 30° ou 15°) : choisis-le, puis clique la conduite">＋ Passage</button><button data-e="undo" title="annuler la dernière modification (Ctrl+Z)" aria-label="annuler">↶</button><button data-e="redo" title="rétablir (Ctrl+Y)" aria-label="rétablir">↷</button></span>`:''}
    <span class="v3g" role="group" aria-label="point de vue"><button data-v="dessus" title="vu du dessus (comme le plan)">Dessus</button><button data-v="biais" title="vue de biais">Biais</button><button data-v="cote" title="de profil, perpendiculaire à la ligne au centre de la vue : la lyre verticale se lit comme un profil en long">Côté</button></span>
    <span class="v3g" role="group" aria-label="relief"><span class="cap">relief</span><button data-x="1">×1</button><button data-x="3">×3</button><button data-x="10">×10</button></span>
    <button data-a="centre" title="recentrer sur le point de départ">⌖</button><button class="x" data-a="fermer" title="fermer la vue 3D (Échap)" aria-label="fermer">✕</button></div>
    <div class="v3c"><svg xmlns="http://www.w3.org/2000/svg" aria-label="réseau en 3D"></svg>
      <div class="v3k"><span><i style="background:#c8382f"></i>aller</span><span><i style="background:#2a5fb4"></i>retour</span><span><i style="background:${VUE3D_COUL}"></i>⇅ altimétrie</span><span class="v3kg"><i style="background:#b9b3a2"></i><span></span></span></div>
      <div class="v3p"></div><div class="v3i"></div></div>`;
  document.body.appendChild(el);
  const svg=el.querySelector('svg'),info=el.querySelector('.v3i'),pane=el.querySelector('.v3p');
  let W=0,H=0;const size=()=>{const r=svg.getBoundingClientRect();W=r.width||window.innerWidth;H=r.height||window.innerHeight*0.8;};size();
  const f0=o.focus&&isFinite(+o.focus.x)&&isFinite(+o.focus.y)?{x:+o.focus.x,y:+o.focus.y}:null;
  const nf=f0?zNear(f0.x,f0.y):null;const sf=f0?zSpan(f0.x,f0.y):null;
  const C0=f0?[f0.x,f0.y,sf?(sf[0]+sf[1])/2:(nf?nf.z:0)]:[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2,(zmin+zmax)/2];
  const th0=nf&&nf.d<30?nf.th:0;
  let C=C0.slice(),yaw=0,pitch=Math.PI/2,ex=[1,3,10].includes(+o.relief)?+o.relief:3,s=1,pan={x:0,y:0},vue='biais',msg='';
  // édition : sélection, mode « poser », valeurs pendant un glisser, aperçu d'une soudure qui coulisse
  let sel=o.selection!=null&&objs.some(x=>x.id===o.selection)?{kind:'obj',id:o.selection}:null,mode=null,tmp=null,wPrev=null,drag=null;
  const fitS=()=>{if(f0)return Math.max(2,Math.min(W,H)/32);const dx=Math.max(5,bb[2]-bb[0]),dy=Math.max(5,bb[3]-bb[1]);return Math.max(0.05,Math.min(W/dx,H/dy)*0.8);};
  const setVue=v=>{vue=v;if(v==='dessus'){yaw=0;pitch=Math.PI/2;}else if(v==='cote'){const n=zNear(C[0],C[1]);yaw=-(n&&n.d<40?n.th:th0);pitch=6*RAD;}else{const n=zNear(C[0],C[1]);yaw=-(n&&n.d<40?n.th:th0)+35*RAD;pitch=32*RAD;}};
  const recentre=()=>{C=C0.slice();pan={x:0,y:0};s=fitS();};
  recentre();setVue('biais');
  // projection : rotation autour de la verticale (yaw), puis inclinaison (pitch : 90° = dessus, 0° = de côté)
  let cy=1,sy=0,sp=1,cp=0;const prep=()=>{cy=Math.cos(yaw);sy=Math.sin(yaw);sp=Math.sin(pitch);cp=Math.cos(pitch);};
  const P=(x,y,z)=>{const dx=x-C[0],dy=y-C[1],dz=(z-C[2])*ex;const xr=dx*cy-dy*sy,yr=dx*sy+dy*cy;return [W/2+pan.x+xr*s,H/2+pan.y+(yr*sp-dz*cp)*s,yr*cp+dz*sp];};
  const r1=v=>Math.round(v*10)/10;
  // de côté (presque à l'horizontale) : ce qui est loin derrière / devant le centre s'efface (sinon tout le réseau se superpose sur le profil)
  const fog=(x,y)=>{if(pitch>0.35)return 1;const yr=(x-C[0])*sy+(y-C[1])*cy;return Math.abs(yr)>4?0.18:1;};
  // ---------- géométrie d'une lyre / d'un passage (gabarit, poignées) le long de l'axe de sa ligne ----------
  const axeAt=(ob,m)=>{const A=ob.axe;let d=0;for(let i=1;i<A.length;i++){const a=A[i-1],b=A[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d+L>=m-1e-9||i===A.length-1){const t=L?Math.max(0,Math.min(1,(m-d)/L)):0;return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,th:Math.atan2(b[1]-a[1],b[0]-a[0])};}d+=L;}return {x:A[0][0],y:A[0][1],th:0};};
  const geo=(ob,v)=>{v=v||ob;const A=+v.A||+ob.A||90,Hh=+v.H||0,Wd=+v.W||0,m=+v.m||0;const vert=A>89.9;const Lp=vert?0:Hh/Math.tan(A*RAD);const F=Wd+2*Lp;const zb=(v.dir==='up'?1:-1)*Hh;const dz=ob.dz||0;
    const a=axeAt(ob,m),b=axeAt(ob,m+Lp),c=axeAt(ob,m+Lp+Wd),d=axeAt(ob,m+F);
    return {gab:[[a.x,a.y,dz],[b.x,b.y,dz+zb],[c.x,c.y,dz+zb],[d.x,d.y,dz]],bas:[(b.x+c.x)/2,(b.y+c.y)/2,dz+zb],debut:[a.x,a.y,dz],fin:[d.x,d.y,dz],thB:axeAt(ob,m+Lp+Wd/2).th,thD:a.th,thF:d.th,F,Lp,zb};};
  const objSel=()=>sel&&sel.kind==='obj'?objs.find(x=>x.id===sel.id)||null:null;
  const cadrer=ob=>{if(!ob)return;const g=geo(ob);C=[(g.debut[0]+g.fin[0])/2,(g.debut[1]+g.fin[1])/2,(ob.dz||0)+g.zb/2];pan={x:0,y:0};const need=Math.min(W,H)/((+ob.F||+ob.W||3)+Math.abs(g.zb)*ex*0.6+6);if(s<need)s=Math.min(60,need);}; /* une lyre posée / choisie : centrée, assez grosse pour tirer ses poignées */
  const vals=ob=>tmp&&tmp.id===ob.id?tmp:ob;
  const nomObj=ob=>(+ob.A||90)>89.9?'Lyre verticale':'Passage';
  const weldsVisible=()=>s>=7||(ED&&s>=4);
  function draw(){size();prep();let h='';const k=s;
    // grille : au niveau des conduites (terrain si la profondeur est connue), pas adapté au zoom
    const steps=[1,2,5,10,20,50,100,200,500];const st=steps.find(v=>v*k>=46)||500;const R=Math.min(Math.max(W,H)/k*0.75,Math.max(60,1.2*Math.max(bb[2]-bb[0],bb[3]-bb[1])));
    const gz=0;const gx0=Math.floor((C[0]-R)/st)*st,gx1=Math.ceil((C[0]+R)/st)*st,gy0=Math.floor((C[1]-R)/st)*st,gy1=Math.ceil((C[1]+R)/st)*st;
    if(pitch<0.35){const y0=P(C[0],C[1],0)[1];if(y0>-20&&y0<H+20){h+=`<rect x="0" y="${r1(Math.max(-20,y0-34))}" width="${W}" height="${r1(Math.min(34,y0+20))}" fill="#d9d2bd" opacity=".45"/><path d="M0 ${r1(y0)}H${W}" stroke="#8f887a" stroke-width="2"/><text x="12" y="${r1(y0-8)}" font-size="12" fill="#6b6455">${hasGround?'terrain naturel':'niveau des conduites'}</text>`;}} /* de côté : le terrain = une ligne (profil) */
    else if((gx1-gx0)/st<=160&&(gy1-gy0)/st<=160){const c1=P(gx0,gy0,gz),c2=P(gx1,gy0,gz),c3=P(gx1,gy1,gz),c4=P(gx0,gy1,gz);
      h+=`<polygon points="${[c1,c2,c3,c4].map(q=>r1(q[0])+','+r1(q[1])).join(' ')}" fill="${hasGround?'#e9e5d8':'#efede6'}" fill-opacity="${pitch>1.3?0.35:0.55}" stroke="none"/>`;let g='';
      for(let x=gx0;x<=gx1+1e-9;x+=st){const a=P(x,gy0,gz),b=P(x,gy1,gz);g+=`M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;}for(let y=gy0;y<=gy1+1e-9;y+=st){const a=P(gx0,y,gz),b=P(gx1,y,gz);g+=`M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;}
      h+=`<path d="${g}" fill="none" stroke="${hasGround?'#b9b3a2':'#cfcbc0'}" stroke-width="1" ${hasGround?'':'stroke-dasharray="4 4"'} opacity=".8"/>`;}
    // repères : fil vertical du sol à la conduite (on voit la profondeur)
    if(hasGround)reps.forEach(r=>{if(fog(r.x,r.y)<1)return;const a=P(r.x,r.y,0),b=P(r.x,r.y,r.z);h+=`<path d="M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}" stroke="${VUE3D_COUL}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".7"/>`;});
    // ombre des conduites sur le sol (on lit la profondeur : l'écart entre la conduite et son ombre)
    if(hasGround&&pitch>0.2){let o2='';segs.forEach(sg=>{const a=P(sg.a[0],sg.a[1],0),b=P(sg.b[0],sg.b[1],0);if(Math.max(a[0],b[0])<-50||Math.min(a[0],b[0])>W+50||Math.max(a[1],b[1])<-50||Math.min(a[1],b[1])>H+50)return;o2+=`M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;});if(o2)h+=`<path d="${o2}" fill="none" stroke="#8f887a" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`;}
    // conduites : segments triés du plus loin au plus proche (halo blanc → croisements lisibles)
    const L=segs.map(sg=>{const a=P(...sg.a),b=P(...sg.b);return {a,b,d:(a[2]+b[2])/2,sg};}).filter(q=>!(Math.max(q.a[0],q.b[0])<-50||Math.min(q.a[0],q.b[0])>W+50||Math.max(q.a[1],q.b[1])<-50||Math.min(q.a[1],q.b[1])>H+50)).sort((x,y)=>x.d-y.d);
    const halo=L.length<=2500;L.forEach(q=>{const w=Math.max(2.5,Math.min(16,q.sg.w*k));const d=`M${r1(q.a[0])} ${r1(q.a[1])}L${r1(q.b[0])} ${r1(q.b[1])}`;const f=fog((q.sg.a[0]+q.sg.b[0])/2,(q.sg.a[1]+q.sg.b[1])/2);h+=`<g${f<1?` opacity="${f}"`:''}>${halo?`<path d="${d}" stroke="#fff" stroke-width="${r1(w+3)}" stroke-linecap="round"/>`:''}<path d="${d}" stroke="${q.sg.col}" stroke-width="${r1(w)}" stroke-linecap="round"/></g>`;});
    // purges (▲, branche vers le haut) / vidanges (▼) : un bout de branche vertical
    pvs.forEach(v=>{const a=P(...v.p),b=P(v.p[0],v.p[1],v.p[2]+(v.up?0.6:-0.6));if(fog(v.p[0],v.p[1])<1)return;h+=`<path d="M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}" stroke="#333" stroke-width="2.5"/><circle cx="${r1(b[0])}" cy="${r1(b[1])}" r="3.5" fill="${v.up?'#0b0b0b':'#2a5fb4'}"/>`;});
    // coudes (édition, assez zoomé) : petits losanges ; soudures : petits ronds
    if(ED&&k>=7)coudes.forEach(c=>{const a=P(...c.p);if(a[0]<-10||a[0]>W+10||a[1]<-10||a[1]>H+10||fog(c.p[0],c.p[1])<1)return;const on=sel&&sel.kind==='coude'&&sel.id===c.id&&sel.line===c.line;const r=on?6:4;h+=`<path d="M${r1(a[0])} ${r1(a[1]-r)}L${r1(a[0]+r)} ${r1(a[1])}L${r1(a[0])} ${r1(a[1]+r)}L${r1(a[0]-r)} ${r1(a[1])}Z" fill="${on?'#f0c76a':'#2b2e33'}" stroke="#fff" stroke-width="1"/>`;});
    if(weldsVisible())welds.forEach(w=>{const a=P(...w.p);if(a[0]<-10||a[0]>W+10||a[1]<-10||a[1]>H+10||fog(w.p[0],w.p[1])<1)return;const on=sel&&sel.kind==='weld'&&sel.id===w.id;h+=`<circle cx="${r1(a[0])}" cy="${r1(a[1])}" r="${on?5.5:k>=20?3.6:2.8}" fill="${on?'#f0c76a':'#fff'}" stroke="${on?'#7a5200':'#333'}" stroke-width="1.2"/>`;});
    if(wPrev){const a=P(wPrev.x,wPrev.y,wPrev.z);h+=`<circle cx="${r1(a[0])}" cy="${r1(a[1])}" r="7" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="2"/><text x="${r1(a[0]+11)}" y="${r1(a[1]-9)}" font-size="12.5" font-weight="700" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="3.5" paint-order="stroke">${esc(wPrev.txt||'')}</text>`;}
    // noms des lignes
    if(k>=1.5)names.forEach(n=>{const a=P(...n.p);if(a[0]<0||a[0]>W||a[1]<0||a[1]>H)return;h+=`<text x="${r1(a[0])}" y="${r1(a[1]-12)}" font-size="12" text-anchor="middle" fill="#45423b" stroke="#fff" stroke-width="3" paint-order="stroke">${esc(n.txt)}</text>`;});
    // repères ⇅
    reps.forEach(r=>{if(sel&&sel.kind==='obj'&&r.sid===sel.id)return; /* la lyre qu'on règle a son étiquette à elle */const a=P(r.x,r.y,r.z);if(a[0]<-30||a[0]>W+30||a[1]<-30||a[1]>H+30)return;const f=fog(r.x,r.y);h+=`<g class="v3rep"${f<1?' opacity=".3"':''}><circle cx="${r1(a[0])}" cy="${r1(a[1])}" r="11" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="2"/><text x="${r1(a[0])}" y="${r1(a[1]+4.5)}" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">⇅</text><text x="${r1(a[0]+15)}" y="${r1(a[1]-9)}" font-size="12.5" font-weight="600" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="3.5" paint-order="stroke">${esc(r.txt)}</text></g>`;});
    // édition : poignées des lyres / passages (● fond), gabarit et poignées ◆ de celle qu'on règle
    if(ED)objs.forEach(ob=>{const on=sel&&sel.kind==='obj'&&sel.id===ob.id;const v=vals(ob);const g=geo(ob,v);
      if(on){const pts=g.gab.map(q=>P(...q));h+=`<path d="M${pts.map(q=>r1(q[0])+' '+r1(q[1])).join('L')}" fill="none" stroke="${VUE3D_COUL}" stroke-width="3" stroke-dasharray="7 5" opacity=".9"/>`;
        [g.debut,g.fin].forEach(q=>{const a=P(...q);h+=`<path class="v3h-bout" d="M${r1(a[0])} ${r1(a[1]-10)}L${r1(a[0]+10)} ${r1(a[1])}L${r1(a[0])} ${r1(a[1]+10)}L${r1(a[0]-10)} ${r1(a[1])}Z" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="2"/>`;});
        const a=P(...g.bas);h+=`<circle class="v3h-bas" cx="${r1(a[0])}" cy="${r1(a[1])}" r="11" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="2.5"/><text x="${r1(a[0]+16)}" y="${r1(a[1]+22)}" font-size="13" font-weight="700" fill="${VUE3D_COUL}" stroke="#fff" stroke-width="4" paint-order="stroke">${v.dir==='up'?'↑':'↓'} ${fmt(+v.H)} m · W ${fmt(+v.W)} m · ${fmt(+v.A||90)}° · PK ${fmt(+v.m)}</text>`;}
      else{const a=P(...g.bas);h+=`<circle cx="${r1(a[0])}" cy="${r1(a[1])}" r="8" fill="#fff" stroke="${VUE3D_COUL}" stroke-width="3"/>`;}});
    // point de départ (repère cliqué)
    if(f0&&o.marque&&!sel){const a=P(C0[0],C0[1],C0[2]);h+=`<circle cx="${r1(a[0])}" cy="${r1(a[1])}" r="20" fill="none" stroke="${VUE3D_COUL}" stroke-width="2" stroke-dasharray="5 4" opacity=".75"/>`;}
    if(!segs.length)h+=`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="#6b6860">Rien à montrer en 3D : aucune conduite.</text>`;
    svg.innerHTML=h;svg.classList.toggle('ajout',!!mode);
    el.querySelectorAll('.v3h [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===vue));el.querySelectorAll('.v3h [data-x]').forEach(b=>b.classList.toggle('on',+b.dataset.x===ex)); /* seulement les boutons du bandeau (la fiche a ses propres data-v) */
    el.querySelectorAll('[data-e="lyre"],[data-e="passage"]').forEach(b=>b.classList.toggle('on',b.dataset.e===mode));
    const kg=el.querySelector('.v3kg span');if(kg)kg.textContent=hasGround?'sol (terrain)':'niveau des conduites';
    const prf=[...new Set(lignes.map(profOf).filter(v=>v!=null))];
    info.innerHTML=(msg?`<b>${esc(msg)}</b><br>`:'')+(mode?`<b>Clique sur la conduite à l'endroit ${mode==='passage'?'du passage':'de la lyre'} (Échap : annuler).</b> `:'')+`Relief <b>×${ex}</b>${ex>1?' (hauteurs exagérées)':''} · ${hasGround?`terrain naturel, conduites à ${prf.length===1?fmt(prf[0])+' m':'leur profondeur de pose'}`:'grille au niveau des conduites'} · glisser : tourner · 2 doigts / molette : zoom · Maj+glisser : déplacer`;}
  let raf=0;const later=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;draw();});};
  // ---------- fiche (panneau) : lyre / passage, soudure, coude ----------
  function panneau(){if(!ED){pane.classList.remove('show');return;}let h='';
    const ob=objSel();
    if(ob){const A=+ob.A||90;const As=[90,45,30,15];h=`<div class="t"><b>⇅ ${nomObj(ob)} — ${esc(ob.nom||'')}</b><button data-p="desel" title="fermer la fiche" aria-label="fermer la fiche">✕</button></div>
      <div class="row"><span class="cap">sens</span><button data-p="dir" data-v="down" class="${ob.dir!=='up'?'on':''}">↓ Dessous</button><button data-p="dir" data-v="up" class="${ob.dir==='up'?'on':''}">↑ Dessus</button></div>
      <div class="row"><span class="cap">coudes</span>${As.map(a=>`<button data-p="A" data-v="${a}" class="${Math.abs(a-A)<0.05?'on':''}" title="${a===90?'lyre verticale (jambes verticales)':'passage (jambes inclinées)'}">${a}°</button>`).join('')}</div>
      <div class="row"><label>H <input data-p="H" type="number" step="0.05" min="0.2" value="${(+ob.H).toFixed(2)}"> m</label><label>W <input data-p="W" type="number" step="0.05" min="0.3" value="${(+ob.W).toFixed(2)}"> m</label><label>PK <input data-p="m" type="number" step="0.05" min="0" value="${(+ob.m).toFixed(2)}"> m</label></div>
      <div class="row"><button data-p="del" class="danger">🗑 Supprimer</button></div>
      ${(ob.err||[]).map(t=>`<div class="err">${esc(t)}</div>`).join('')}
      <div class="note">À la souris : ● le fond (hauteur, et position le long de la ligne) ; ◆ les bouts (largeur). ${A>89.9?'Lyre : 4 coudes 90°, jambes verticales.':'Passage : 4 coudes '+fmt(A)+'°, jambes inclinées ; '+fmt(+ob.F||0)+' m de long en plan.'} H d'axe à axe.</div>`;}
    else if(sel&&sel.kind==='weld'){const w=welds.find(x=>x.id===sel.id);if(w)h=`<div class="t"><b>Soudure ${esc(w.id||'')}</b><button data-p="desel" aria-label="fermer la fiche">✕</button></div><div class="note" style="color:#22252a">${esc(w.txt)}</div><div class="note">${w.glisse?'↔ Entre deux tubes : glisse le rond le long du tube pour la déplacer (soudure coulissée, les barres se recalculent).':'Contre une pièce (coude, té, vanne…) : elle suit la pièce, elle ne coulisse pas.'}</div>`;}
    else if(sel&&sel.kind==='coude'){const c=coudes.find(x=>x.id===sel.id&&x.line===sel.line);if(c){const ob2=c.obj?objs.find(x=>x.id===c.obj):null;h=`<div class="t"><b>Coude ${esc(c.id||'')}</b><button data-p="desel" aria-label="fermer la fiche">✕</button></div><div class="note" style="color:#22252a">${esc(c.txt)}</div>${ob2?`<div class="row"><button data-p="objsel" data-v="${esc(ob2.id)}" class="on">⇅ Régler ${(+ob2.A||90)>89.9?'la lyre':'le passage'} (sens, angle des coudes, H, W)</button></div>`:'<div class="note">Coude en plan : il s\'oriente sur le plan 2D (glisser son sommet).</div>'}`;}}
    else h=`<div class="note" style="margin-top:0">${mode?`Clique sur la conduite à l'endroit ${mode==='passage'?'du passage':'de la lyre'}.`:'« ＋ Lyre verticale » ou « ＋ Passage », puis clic sur une conduite. Clic sur un ● violet : régler une lyre / un passage. Clic sur une soudure ou un coude (zoome) : sa fiche.'}</div>`;
    pane.innerHTML=h;pane.classList.add('show');}
  function recharger(){if(!ED)return;let D=null;try{D=ED.donnees();}catch(e){msg='Erreur : '+(e&&e.message||e);}if(D)charger(D);if(sel&&sel.kind==='obj'&&!objs.some(x=>x.id===sel.id))sel=null;if(sel&&sel.kind==='weld'&&!welds.some(x=>x.id===sel.id))sel=null;panneau();later();}
  const res=r=>{if(r&&r.err){msg=r.err;return false;}if(r&&r.msg)msg=r.msg;return true;};
  function modifier(id,vv){let r=null;try{r=ED.modifier(id,vv);}catch(e){r={err:String(e&&e.message||e)};}if(res(r)&&!(r&&r.msg))msg='';recharger();}
  // ---------- recherche sous le doigt ----------
  const rect=()=>svg.getBoundingClientRect();
  function surConduite(mx,my,k3){prep();let best=null,bd=k3==null?24:1e9;segs.forEach(sg=>{if(k3!=null&&sg.k3!==k3)return;const a=P(...sg.a),b=P(...sg.b);const vx=b[0]-a[0],vy=b[1]-a[1];const L2=vx*vx+vy*vy;let t=L2?((mx-a[0])*vx+(my-a[1])*vy)/L2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(mx-(a[0]+vx*t),my-(a[1]+vy*t));if(d<bd){bd=d;best={x:sg.a[0]+(sg.b[0]-sg.a[0])*t,y:sg.a[1]+(sg.b[1]-sg.a[1])*t,z:sg.a[2]+(sg.b[2]-sg.a[2])*t,line:sg.line,k3:sg.k3};}});return best;}
  function sous(mx,my){prep();
    const ob=objSel();if(ED&&ob){const g=geo(ob,vals(ob));for(const [k,q] of [['bas',g.bas],['debut',g.debut],['fin',g.fin]]){const a=P(...q);if(Math.hypot(a[0]-mx,a[1]-my)<=20)return {kind:'hdl',h:k,ob,g};}}
    if(ED)for(const o2 of objs){const g=geo(o2);const a=P(...g.bas);if(Math.hypot(a[0]-mx,a[1]-my)<=18)return {kind:'obj',ob:o2,g};}
    if(weldsVisible()){let best=null,bd=13;welds.forEach(w=>{const a=P(...w.p);const d=Math.hypot(a[0]-mx,a[1]-my);if(d<bd){bd=d;best=w;}});if(best)return {kind:'weld',w:best};}
    if(ED&&s>=7){let best=null,bd=12;coudes.forEach(c=>{const a=P(...c.p);const d=Math.hypot(a[0]-mx,a[1]-my);if(d<bd){bd=d;best=c;}});if(best)return {kind:'coude',c:best};}
    {let best=null,bd=26;reps.forEach(r=>{const a=P(r.x,r.y,r.z);const d=Math.hypot(a[0]-mx,a[1]-my);if(d<bd){bd=d;best=r;}});if(best)return {kind:'rep',r:best};}
    return null;}
  // glisser une poignée : déplacement écran → hauteur (verticale) et PK (le long de la ligne)
  function majPoignee(ev){const dg=drag;const mx=ev.clientX-dg.x0,my=ev.clientY-dg.y0;prep();const ob=dg.ob,v0=dg.v0;
    const th=dg.h==='bas'?dg.g.thB:dg.h==='debut'?dg.g.thD:dg.g.thF;const d=[Math.cos(th),Math.sin(th)];
    const Sd=[(d[0]*cy-d[1]*sy)*s,((d[0]*sy+d[1]*cy)*sp)*s];const Szy=-ex*cp*s;const n2=Sd[0]*Sd[0]+Sd[1]*Sd[1];let dm=0,dz=0;dg.hint='';
    if(dg.h==='bas'){if(Math.abs(Szy)<0.12*s*ex){dm=n2>1e-6?(mx*Sd[0]+my*Sd[1])/n2:0;dg.hint='Vu de dessus, la hauteur ne se tire pas : passe en Biais ou Côté.';}
      else if(Math.abs(Sd[0])<0.15*s){dz=my/Szy;}else{dm=mx/Sd[0];dz=(my-dm*Sd[1])/Szy;}}
    else dm=n2>1e-6?(mx*Sd[0]+my*Sd[1])/n2:0;
    const sn=(x,q)=>Math.round(x/q)*q;let Hh=+v0.H,Wd=+v0.W,m=+v0.m,dir=v0.dir;const A=+v0.A||90;
    if(dg.h==='bas'){let zb=(v0.dir==='up'?1:-1)*(+v0.H)+dz;zb=sn(zb,0.05);if(Math.abs(zb)<0.2)zb=zb>0||(zb===0&&v0.dir==='up')?0.2:-0.2;dir=zb>0?'up':'down';Hh=Math.abs(zb);m=sn(+v0.m+dm,0.05);}
    else if(dg.h==='debut'){const dd=sn(dm,0.05);m=+v0.m+dd;Wd=+v0.W-dd;if(Wd<0.3){m-=0.3-Wd;Wd=0.3;}if(m<0){Wd+=m;m=0;}}
    else Wd=Math.max(0.3,sn(+v0.W+dm,0.05));
    const F=Wd+(A>89.9?0:2*Hh/Math.tan(A*RAD));const Lmax=+ob.L||1e9;if(m+F>Lmax){if(dg.h==='fin')Wd=Math.max(0.3,Wd-(m+F-Lmax));else m=Math.max(0,Lmax-F);}m=Math.max(0,m);
    tmp={id:ob.id,A,H:+Hh.toFixed(3),W:+Wd.toFixed(3),m:+m.toFixed(3),dir};msg=dg.hint||'';}
  // ---------- gestes ----------
  const ptrs=new Map();let moved=false,downAt=null;
  svg.addEventListener('pointerdown',e=>{try{svg.setPointerCapture(e.pointerId);}catch(_){}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;downAt={x:e.clientX,y:e.clientY,n:ptrs.size};e.preventDefault();
    drag=null;if(ED&&ptrs.size===1&&!mode&&!(e.shiftKey||e.button===2||e.button===1)){const r=rect();const hh=sous(e.clientX-r.left,e.clientY-r.top);
      if(hh&&hh.kind==='hdl')drag={kind:'hdl',h:hh.h,ob:hh.ob,g:hh.g,v0:{...vals(hh.ob)},x0:e.clientX,y0:e.clientY};
      else if(hh&&hh.kind==='weld'&&hh.w.glisse&&sel&&sel.kind==='weld'&&sel.id===hh.w.id)drag={kind:'weld',w:hh.w,x0:e.clientX,y0:e.clientY};}});
  const zoomAt=(mx,my,f)=>{const r=rect();const x=mx-r.left-W/2,y=my-r.top-H/2;const ns=Math.max(0.02,Math.min(600,s*f));const g=ns/s;pan={x:x-(x-pan.x)*g,y:y-(y-pan.y)*g};s=ns;};
  svg.addEventListener('pointermove',e=>{const pv=ptrs.get(e.pointerId);if(!pv)return;
    if(downAt&&Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)>5)moved=true;
    if(drag&&ptrs.size===1){if(moved){if(drag.kind==='hdl')majPoignee(e);else{const r=rect();const q=surConduite(e.clientX-r.left,e.clientY-r.top,drag.w.k3);if(q){let pk=null;try{pk=ED.pk?ED.pk(q.line,q.x,q.y):null;}catch(_){}wPrev={...q,txt:pk!=null?'PK '+fmt(pk)+' m':''};}}}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});later();return;}
    if(ptrs.size>=2){drag=null;tmp=null;wPrev=null;const ids=[...ptrs.keys()];const o2=ptrs.get(ids[0]===e.pointerId?ids[1]:ids[0]);const d0=Math.hypot(pv.x-o2.x,pv.y-o2.y),d1=Math.hypot(e.clientX-o2.x,e.clientY-o2.y);const m0={x:(pv.x+o2.x)/2,y:(pv.y+o2.y)/2},m1={x:(e.clientX+o2.x)/2,y:(e.clientY+o2.y)/2};
      if(d0>4)zoomAt(m0.x,m0.y,d1/d0);pan.x+=m1.x-m0.x;pan.y+=m1.y-m0.y;moved=true;}
    else{const dx=e.clientX-pv.x,dy=e.clientY-pv.y;
      if(e.shiftKey||e.buttons===2||e.buttons===4){pan.x+=dx;pan.y+=dy;}else if(moved){yaw+=dx*0.009;pitch=Math.max(0,Math.min(Math.PI/2,pitch+dy*0.009));vue='';}}
    ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});later();});
  function clic(mx,my){
    if(ED&&mode){const q=surConduite(mx,my);if(!q){msg='Clique SUR une conduite (rouge ou bleue).';later();return;}let pk=null;try{pk=ED.pick(q.x,q.y);}catch(e){pk=null;}if(!pk){msg='Pas de ligne ici.';later();return;}
      let r=null;try{r=ED.ajouter(mode,pk.line,pk.m);}catch(e){r={err:String(e&&e.message||e)};}const mo=mode;mode=null;if(res(r)&&r&&r.id){msg=(mo==='passage'?'Passage posé':'Lyre verticale posée')+' : règle-'+(mo==='passage'?'le':'la')+' à la souris (● fond, ◆ bouts) ou dans la fiche.';recharger();sel={kind:'obj',id:r.id};cadrer(objSel());panneau();later();}else{panneau();later();}return;}
    const hh=sous(mx,my);
    if(hh&&(hh.kind==='hdl'||hh.kind==='obj')){sel={kind:'obj',id:hh.ob.id};msg='';panneau();later();return;}
    if(hh&&hh.kind==='weld'){sel={kind:'weld',id:hh.w.id};msg='';panneau();later();return;}
    if(hh&&hh.kind==='coude'){sel={kind:'coude',id:hh.c.id,line:hh.c.line};msg='';panneau();later();return;}
    if(hh&&hh.kind==='rep'){const rp=hh.r;if(ED&&rp.sid&&objs.some(x=>x.id===rp.sid)){sel={kind:'obj',id:rp.sid};msg='';panneau();later();return;}
      msg=rp.txt+(hasGround?` — ${fmt(Math.abs(rp.z))} m sous le terrain`:'');C=[rp.x,rp.y,rp.z];pan={x:0,y:0};later();return;}
    if(ED&&sel){sel=null;panneau();later();}}
  const up=e=>{const was=ptrs.has(e.pointerId);ptrs.delete(e.pointerId);if(!was)return;
    if(drag&&e.type==='pointerup'){const dg=drag;drag=null;
      if(moved&&dg.kind==='hdl'&&tmp){const t=tmp;tmp=null;modifier(dg.ob.id,{H:t.H,W:t.W,m:t.m,dir:t.dir});return;}
      if(moved&&dg.kind==='weld'&&wPrev){const q=wPrev;wPrev=null;let r=null;try{r=ED.coulisser(dg.w.id,q.x,q.y);}catch(err){r=String(err&&err.message||err);}msg=r?String(r):'Soudure coulissée : les barres sont recalculées.';sel=null;recharger();return;}
      tmp=null;wPrev=null;}
    if(!moved&&downAt&&downAt.n===1&&e.type==='pointerup'){const r=rect();clic(e.clientX-r.left,e.clientY-r.top);}
    if(e.type==='pointercancel'){drag=null;tmp=null;wPrev=null;later();}};
  svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);svg.addEventListener('contextmenu',e=>e.preventDefault());
  svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.15:1/1.15);later();},{passive:false});
  function annuler(redo){if(!ED)return;try{redo?ED.retablir():ED.annuler();}catch(e){}tmp=null;wPrev=null;msg=redo?'Rétabli.':'Annulé.';recharger();}
  el.querySelector('.v3h').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.e==='lyre'||b.dataset.e==='passage'){mode=mode===b.dataset.e?null:b.dataset.e;sel=null;msg='';panneau();later();return;}
    if(b.dataset.e==='undo'){annuler(false);return;}if(b.dataset.e==='redo'){annuler(true);return;}
    if(b.dataset.v){setVue(b.dataset.v);later();}else if(b.dataset.x){ex=+b.dataset.x;later();}else if(b.dataset.a==='centre'){recentre();msg='';later();}else if(b.dataset.a==='fermer')fermer();});
  pane.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!ED)return;const ob=objSel();const p=b.dataset.p;
    if(p==='desel'){sel=null;panneau();later();return;}
    if(p==='objsel'){sel={kind:'obj',id:b.dataset.v};panneau();later();return;}
    if(!ob)return;
    if(p==='dir'){modifier(ob.id,{dir:b.dataset.v==='up'?'up':'down'});return;}
    if(p==='A'){modifier(ob.id,{A:+b.dataset.v});return;}
    if(p==='del'){let r=null;try{r=ED.supprimer(ob.id);}catch(err){r={err:String(err)};}res(r);sel=null;if(!(r&&r.err))msg=nomObj(ob)+' supprimé'+(nomObj(ob)==='Passage'?'':'e')+' (↶ pour annuler).';recharger();}});
  pane.addEventListener('change',e=>{const i=e.target.closest('input[data-p]');if(!i||!ED)return;const ob=objSel();if(!ob)return;const v=+String(i.value).replace(',','.');if(!isFinite(v))return;modifier(ob.id,{[i.dataset.p]:v});});
  const onKey=e=>{const inInput=e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
    if(e.key==='Escape'){e.stopPropagation();e.preventDefault();if(mode){mode=null;msg='';panneau();later();return;}if(sel){sel=null;panneau();later();return;}fermer();return;}
    if(!ED||inInput)return;
    if((e.ctrlKey||e.metaKey)&&(e.key==='z'||e.key==='Z')){e.preventDefault();e.stopPropagation();annuler(e.shiftKey);return;}
    if((e.ctrlKey||e.metaKey)&&(e.key==='y'||e.key==='Y')){e.preventDefault();e.stopPropagation();annuler(true);return;}
    if((e.key==='Delete'||e.key==='Backspace')&&objSel()){e.preventDefault();e.stopPropagation();const ob=objSel();let r=null;try{r=ED.supprimer(ob.id);}catch(err){}res(r);sel=null;msg=nomObj(ob)+' supprimé'+(nomObj(ob)==='Passage'?'':'e')+' (↶ pour annuler).';recharger();}};
  window.addEventListener('keydown',onKey,true);const onRs=()=>later();window.addEventListener('resize',onRs);
  let open=true;function fermer(){if(!open)return;open=false;window.removeEventListener('keydown',onKey,true);window.removeEventListener('resize',onRs);el.remove();if(typeof o.onClose==='function')try{o.onClose();}catch(_){}}
  if(sel){size();cadrer(objSel());}panneau();draw();
  const ecran=(x,y,z)=>{prep();const r=rect();const a=P(x,y,z);return [r.left+a[0],r.top+a[1]];}; // tests : un point du monde → coordonnées écran
  const api={fermer,el,etat:()=>({yaw,pitch,ex,s,vue,C:C.slice(),mode,sel:sel?{...sel}:null,msg,n:{segs:segs.length,reps:reps.length,welds:welds.length,coudes:coudes.length,objs:objs.length},reps:reps.map(r=>({...r}))}),
    objets:()=>objs.map(x=>({id:x.id,line:x.line,A:x.A,H:x.H,W:x.W,m:x.m,dir:x.dir,F:x.F,err:x.err})),
    poignees:()=>{const ob=objSel();if(!ob)return null;const g=geo(ob,vals(ob));return {bas:ecran(...g.bas),debut:ecran(...g.debut),fin:ecran(...g.fin)};},
    ecran,soudure:id=>{const w=welds.find(x=>x.id===id);return w?{...w,ecran:ecran(...w.p)}:null;},soudures:()=>welds.map(w=>({id:w.id,glisse:w.glisse,p:w.p,line:w.line})),
    vue:v=>{setVue(v);draw();},zoom:k=>{s=k;draw();},centrer:(x,y,z)=>{C=[x,y,z!=null?z:C[2]];pan={x:0,y:0};draw();}};
  if(typeof window!=='undefined')window.__vue3d=api; // tests
  return api;}

/* repères ⇅ d'une ligne de l'APPLI (données exportées par le Concepteur : els des conduites) — lyre verticale, passage, remontée, drapeau (coudes de jeu), purge / vidange.
   Les deux conduites portent la même chose : un repère par endroit (≤ 2,5 m), sur l'axe de la ligne si on l'a. → [{x, y, txt, kind, m}] */
export function reperesAltiLigne(ligne){const out=[];const cond=(ligne&&ligne.cond)||{};const add=(x,y,txt,kind,m)=>{if(!isFinite(x)||!isFinite(y))return;if(out.some(r=>r.kind===kind&&Math.hypot(r.x-x,r.y-y)<2.5))return;out.push({x,y,txt,kind,m});};
  const xy=q=>!q?null:q.x!=null?[+q.x,+q.y]:[+q[0],+q[1]]; // appli : {x, y} ; export du Concepteur : [x, y]
  const mid=e=>{const a=(e.axis&&e.axis[0])||[];if(!a.length)return null;return xy(a[Math.floor(a.length/2)]);};
  ['A','R'].forEach(c=>{const cd=cond[c];if(!cd||!Array.isArray(cd.els))return;const lv={};
    cd.els.forEach(e=>{if(!e)return;
      if(e.lyreV&&e.lyreV.id!=null){const g=lv[e.lyreV.id]||(lv[e.lyreV.id]={els:[],lv:e.lyreV});g.els.push(e);return;}
      if(e.riser&&e.kind==='bend'){const q=mid(e);if(q)add(q[0],q[1],'remontée ↑','riser',+e.m0);return;}
      if(e.plane==='3D'&&e.kind==='bend'){const q=mid(e);if(q)add(q[0],q[1],'drapeau (jeu de coudes)','drap',+e.m0);return;}
      if(e.kind==='tee'&&e.vert){const f=xy(e.from),t=xy(e.to);const q=f&&t?[(f[0]+t[0])/2,(f[1]+t[1])/2]:mid(e);if(q)add(q[0],q[1],e.vert==='up'?'purge ▲':'vidange ▼','pv',+e.m0);}});
    Object.values(lv).forEach(g=>{const c3=g.els.filter(e=>Array.isArray(e.c3)).map(e=>[+e.c3[0],+e.c3[1]]);const pts=c3.length?c3:g.els.map(mid).filter(Boolean);if(!pts.length)return; /* vrai plan (c3) : la lyre est sur la conduite, pas sur son dessin rabattu */
      const x=pts.reduce((s,q)=>s+q[0],0)/pts.length,y=pts.reduce((s,q)=>s+q[1],0)/pts.length;const A=+g.lv.A||90;add(x,y,`${A>89.9?'lyre verticale':'passage'} ${g.lv.dir==='up'?'↑':'↓'} ${fmt(g.lv.H)} m${A>89.9?'':' ('+fmt(A)+'°)'}`,'lyreV',+g.els[0].m0);});});
  return out;}

/* données de la vue 3D pour une ligne de l'APPLI : polyligne 3D exportée (p3) si la conduite monte / descend, sinon les axes des pièces à plat (z = 0) ;
   soudures (p3 exportée, sinon bout de la pièce) ; purges / vidanges (c3, sinon milieu de la pièce) */
export function ligne3DAppli(line,cols){const xy=q=>!q?null:q.x!=null?[+q.x,+q.y]:[+q[0],+q[1]];const conds=[];
  ['A','R'].forEach(c=>{const cd=line&&line.cond&&line.cond[c];if(!cd||!Array.isArray(cd.els)||!cd.els.length)return;let p3=Array.isArray(cd.p3)&&cd.p3.length>1?cd.p3.map(q=>[+q[0],+q[1],+q[2]||0]):null;
    if(!p3){p3=[];cd.els.forEach(e=>{if(e.link)return;((e.axis&&e.axis[0])||[]).forEach(q=>{const v=xy(q);if(!v)return;const l=p3[p3.length-1];if(!l||Math.hypot(v[0]-l[0],v[1]-l[1])>1e-3)p3.push([v[0],v[1],0]);});});
      if(p3.length>2){const o=[p3[0]];for(let i=1;i<p3.length-1;i++){const a=o[o.length-1],b=p3[i],c2=p3[i+1];const cr=(b[0]-a[0])*(c2[1]-a[1])-(b[1]-a[1])*(c2[0]-a[0]);const L=Math.hypot(c2[0]-a[0],c2[1]-a[1])||1;if(Math.abs(cr)/L>0.02)o.push(b);}o.push(p3[p3.length-1]);p3=o;}} /* barres alignées : un seul segment (gros chantiers : la 3D reste fluide au téléphone) */
    const welds=(cd.joints||cd.welds||[]).filter(j=>j&&!j.sst).map(j=>{if(Array.isArray(j.p3))return j.p3;const e=cd.els[j.idx];const t=e&&xy(e.to);return t?[t[0],t[1],+j.z||0]:null;}).filter(Boolean);
    const pv=cd.els.filter(e=>e.kind==='tee'&&e.vert).map(e=>{const f=xy(e.from),t=xy(e.to);const p=Array.isArray(e.c3)?e.c3:f&&t?[(f[0]+t[0])/2,(f[1]+t[1])/2,0]:null;return p?{p,up:e.vert==='up'}:null;}).filter(Boolean);
    conds.push({c,col:(cols&&cols[c])||(c==='R'?'#2a5fb4':'#c8382f'),casing:(+((cd.els.find(e=>e.casing)||{}).casing)||200)/1000,p3,welds,pv});});
  return {id:line&&line.id,nom:line&&line.name,prof:line&&line.prof,conds};}
