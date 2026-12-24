// e2e_hydro_2312.mjs — 23/12/2026 : HYDRAULIQUE EN QUATRE PARTIES et SKID réglé comme une image dans Word (Ethan : « pouvoir changer la taille du skid comme quand on agrandit ou
// rétrécit une image dans Word » ; « ce que tu as fait pour l'onglet DH, pareil pour hydraulique »). Serveur simulé (_srv2312), données FICTIVES.
//  h1  quatre parties, une seule à l'écran ; chacune dit où on en est ; ⚙ Réglages ; la ligne « à faire » mène à la bonne partie
//  h2  Préparer : essais au choix ; outils posés DIRECTEMENT sur la carte de l'onglet (coupe, point d'eau, remplissage), sans passer par le plan ; ✕ enlève
//  h3  skid à la souris : posé, choisi, coin tiré (le coin d'en face ne bouge pas), côté tiré (l'autre dimension ne bouge pas), déplacé, tourné ; un par un (deux skids, deux tailles)
//  h4  skid : longueur et largeur au clavier ; « Un autre pareil » ; 🗑 ; enregistré au serveur ; le dossier imprimé n'a pas de poignées
//  h5  skid au doigt (téléphone) et sur le plan d'ensemble (＋ → Essai hydraulique → Skid)
//  h6  un skid d'avant (sans taille) garde la taille des réglages
//  h7  Calculer : totaux et un bloc par tronçon ; Planifier : une date par formulaire, enlevée d'un ✕ ; Réaliser : une fiche par essai et par tronçon
import { serveur, compte, J } from './_srv2312.mjs';
const BASE=process.env.BASE||'http://localhost:8827';const C={};
const AD=compte(1,'Alix','TESTDIR','gerant',{admin:true});
const S=await serveur({BASE,users:[AD],jour:'2026-11-10'});
const NET=await S.plan([{id:'L1',name:'Feeder fictif',dn:150,bar:12,pts:[[10,50],[70,50],[70,90],[150,90]],specials:[],parent:null}]);
S.chantier(NET,'S_H','Réseau fictif du Moulin',{ville:'Villefictive',secteur:'ouest'},{hydro:{prest:{},params:{},cuts:[],water:[],fills:[],skids:[],cal:[]}});
S.chantier(NET,'S_V','Réseau fictif ancien',{ville:'Villefictive',secteur:'ouest'},{hydro:{prest:{epreuve:true},params:{skidW:2.5,skidL:6},cuts:[],water:[],fills:[],skids:[{x:40,y:70,rot:30}],cal:[]}});
const hy=P=>P.T(()=>JSON.parse(JSON.stringify(window.TRACE.net.hydro)));
/* un point du plan → l'écran, sur la carte de l'onglet */
const ecran=(P,x,y)=>P.page.evaluate(([x,y])=>{const b=document.getElementById('hydroMap'),r=b.getBoundingClientRect(),V=window.TRACE.state.hydroMapView;return [r.left+x*V.k+V.tx,r.top+y*V.k+V.ty,V.k];},[x,y]);
const voir=P=>P.page.evaluate(()=>document.getElementById('hydroMap').scrollIntoView({block:'center'}));
/* un point du skid (côtés -1, 0, 1) → le plan */
const coin=(sk,sx,sy)=>{const a=(sk.rot||0)*Math.PI/180,l=sk.l*sx/2,w=sk.w*sy/2;return [sk.x+l*Math.cos(a)-w*Math.sin(a),sk.y+l*Math.sin(a)+w*Math.cos(a)];};
const tire=async(P,de,a)=>{const p=await ecran(P,...de),q=await ecran(P,...a);await P.page.mouse.move(p[0],p[1]);await P.page.mouse.down();for(let i=1;i<=6;i++)await P.page.mouse.move(p[0]+(q[0]-p[0])*i/6,p[1]+(q[1]-p[1])*i/6);await P.page.mouse.up();await P.w(250);};
const pres=(a,b,t=.2)=>Math.abs(a-b)<=t;
let P=await S.open(AD,{width:1366,height:900},false);await P.site('S_H','hydro');
/* ── h1 ── */
const nav=()=>P.T(()=>({n:[...document.querySelectorAll('#hyNav .dhN')].map(b=>b.querySelector('b').textContent+':'+b.querySelector('small').textContent),on:(document.querySelector('#hyNav .on b')||{}).textContent,h3:[...document.querySelectorAll('#hydro .dhPas h3')].map(x=>x.textContent),suite:(document.querySelector('#hydro .ptSuite')||{}).innerText||''}));
const n1=await nav();await P.clic('#hyNav [data-ptgo="plan"]');const n1b=await nav();await P.clic('#hydro .ptSuite button');const n1c=await nav();await P.clic('#hydro [data-hyreg="1"]');const reg=await P.T(()=>[...document.querySelectorAll('#hyRegl [data-hp]')].map(i=>i.dataset.hp).join());await P.clic('#hyRegl [data-hyreg="0"]');
C.h1=n1.n.length===4&&n1.on==='Préparer'&&/à choisir/.test(n1.n[0])&&n1.h3.join('|')==='Que faut-il faire ?|Montre-le sur la carte'&&n1b.on==='Planifier'&&/Choisis d'abord/.test(n1b.suite)&&n1c.on==='Préparer'&&reg==='vitesse,debit,skidL,skidW';if(!C.h1)console.log('h1',J(n1),J(n1b),J(n1c),reg);
/* ── h2 ── */
await P.clic('#hydro [data-p="epreuve"]');await P.clic('#hydro [data-p="rincage"]');await voir(P);
const pose=async(outil,x,y)=>{await P.clic(`#hydro .hyOut [data-hyoutil="${outil}"]`,200);await voir(P);await P.page.evaluate(()=>document.querySelector('#hydroMap [data-a="fit"]').click());await P.w(150);const p=await ecran(P,x,y);await P.page.mouse.click(p[0],p[1]);await P.w(250);};
await pose('cut',70,70);await pose('water',30,30);await pose('fill',16,54);const h2=await hy(P);const e2=await P.T(()=>({tab:window.TRACE.state.tab,puces:[...document.querySelectorAll('#hydro .hyPuces .hyChip')].map(x=>x.innerText.replace(/\s+/g,' ').trim())}));
await P.clic('#hydro [data-rmwater="0"]');const h2b=await hy(P);
C.h2=h2.prest.epreuve&&h2.prest.rincage&&h2.cuts.length===1&&h2.cuts[0].line==='L1'&&pres(h2.cuts[0].m,80,1.5)&&h2.water.length===1&&pres(h2.water[0].x,30,.6)&&h2.fills.length===1&&e2.tab==='hydro'&&e2.puces.length===3&&h2b.water.length===0;if(!C.h2)console.log('h2',J(h2),J(e2));
/* ── h3 ── */
await pose('skid',110,60);let s0=(await hy(P)).skids[0];await voir(P);
await tire(P,coin(s0,1,1),[coin(s0,1,1)[0]+4,coin(s0,1,1)[1]+2]);const s1=(await hy(P)).skids[0];const fixe=[coin(s0,-1,-1),coin(s1,-1,-1)];
await tire(P,coin(s1,-1,0),[coin(s1,-1,0)[0]+3,coin(s1,-1,0)[1]]);const s2=(await hy(P)).skids[0];
await tire(P,[s2.x,s2.y],[s2.x-10,s2.y+5]);const s3=(await hy(P)).skids[0];
const k3=(await ecran(P,0,0))[2];await tire(P,[s3.x,s3.y-Math.max(s3.w/2,26/k3)-24/k3],[s3.x+30,s3.y+.4]);const s4=(await hy(P)).skids[0];
const vu=await P.T(()=>({bar:document.querySelector('#hySkB b').textContent,poig:document.querySelectorAll('#hydroMap [data-sk] rect').length,txt:document.querySelector('#hydroMap [data-sk] text').textContent}));
C.h3=!!s0&&s0.l===8&&s0.w===3&&pres(s1.l,12)&&pres(s1.w,5)&&Math.hypot(fixe[0][0]-fixe[1][0],fixe[0][1]-fixe[1][1])<.15&&pres(s2.l,9)&&s2.w===s1.w&&pres(coin(s2,1,0)[0],coin(s1,1,0)[0],.15)&&pres(s3.x,s2.x-10,.4)&&pres(s3.y,s2.y+5,.4)&&s3.l===s2.l&&s4.rot===90&&s4.l===s3.l&&/Skid 1/.test(vu.bar)&&vu.poig>=9&&/^SKID 9(,\d)? × 5/.test(vu.txt);if(!C.h3)console.log('h3',J([s0,s1,s2,s3,s4]),J(fixe),J(vu));
/* ── h4 ── */
await P.champ('#hySkB [data-skd="l"]','12.5');await P.champ('#hySkB [data-skd="w"]','2.4');const s5=(await hy(P)).skids[0];await P.clic('#hySkB [data-skb="dup"]');await P.champ('#hySkB [data-skd="l"]','4');const s6=(await hy(P)).skids;const b6=await P.T(()=>document.querySelector('#hySkB b').textContent);
await P.w(1800);const srv=S.SITE.S_H.data.hydro;await P.clic('#hyNav [data-ptgo="calc"]');const [pop]=await Promise.all([P.ctx.waitForEvent('page'),P.page.click('#hyReport')]);await pop.waitForTimeout(700);const doc=await pop.evaluate(()=>({t:document.body.innerText,poig:document.querySelectorAll('[data-sk] rect').length,n:document.querySelectorAll('[data-sk]').length}));await pop.close();
await P.clic('#hyNav [data-ptgo="prep"]');await P.clic('#hydro .hyPuces [data-rmskid="1"]');const s7=(await hy(P)).skids;
C.h4=s5.l===12.5&&s5.w===2.4&&s6.length===2&&s6[1].l===4&&s6[1].w===2.4&&s6[0].l===12.5&&/Skid 2/.test(b6)&&!!srv&&srv.skids.length===2&&srv.skids[0].l===12.5&&doc.n>=2&&doc.poig===doc.n&&/12,5 × 2,4 m/.test(doc.t)&&s7.length===1&&s7[0].l===12.5;if(!C.h4)console.log('h4',J([s5,s6,s7]),b6,J(srv&&srv.skids),doc.n,doc.poig,(doc.t.match(/skid.{0,60}/ig)||[]).slice(0,4));
/* ── h7 ── */
await P.clic('#hyNav [data-ptgo="prep"]');await pose('fill',146,94);await P.clic('#hyNav [data-ptgo="calc"]');const c7=await P.T(()=>({tr:document.querySelectorAll('#hydro .hyTr').length,k:[...document.querySelectorAll('#hydro .kpi b')].map(x=>x.textContent)}));
await P.clic('#hyNav [data-ptgo="plan"]');await P.page.selectOption('#hyCalOp','epreuve');await P.page.selectOption('#hyCalT','0');await P.page.fill('#hyCalD','2026-11-24');await P.clic('#hyCalAdd');const d7=await hy(P);const t7=await P.T(()=>[...document.querySelectorAll('#hydro .hyDate')].map(x=>x.innerText.replace(/\s+/g,' ').trim()));const s7n=await nav();
await P.clic('#hyNav [data-ptgo="real"]');const r7=await P.T(()=>({f:document.querySelectorAll('#hydro [data-hxedit]').length,h3:[...document.querySelectorAll('#hydro .dhPas h3')].map(x=>x.textContent)}));await P.clic('#hyNav [data-ptgo="plan"]');await P.clic('#hydro [data-rmcal="0"]');const d7b=await hy(P);
C.h7=c7.tr===2&&c7.k[2]==='2'&&d7.cal.length===1&&d7.cal[0].d==='2026-11-24'&&t7.length===1&&/Épreuve hydraulique · tronçon 1/.test(t7[0])&&/Prochain essai : épreuve du tronçon 1, le 24\/11/.test(s7n.suite)&&r7.f===4&&r7.h3.join('|')==='Les vannes|Les étapes|Les fiches d\'essai'&&d7b.cal.length===0;if(!C.h7)console.log('h7',J(c7),J(d7.cal),J(t7),s7n.suite,J(r7));
/* ── h6 ── */
await P.site('S_V','hydro');await P.clic('#hyNav [data-ptgo="prep"]');const v6=await P.T(()=>document.querySelector('#hydro .hyPuces').innerText.replace(/\s+/g,' '));await P.clic('#hydro [data-hysk="0"]');const b6b=await P.T(()=>[...document.querySelectorAll('#hySkB [data-skd]')].map(i=>i.value).join());C.h6=/skid 1 · 6 × 2,5 m/.test(v6)&&b6b==='6,2.5';if(!C.h6)console.log('h6',v6,b6b);
/* ── h5 (plan d'ensemble, à la souris) ── */
await P.site('S_H','plan');const av=(await hy(P)).skids[0];await P.page.evaluate(()=>{document.getElementById('planFab').click();});await P.w(300);await P.clic('#modal [data-pose-mode="hydro"]');await P.clic('#modal [data-hpose="skid"]');await P.page.evaluate(([x,y])=>{const T=window.TRACE;T.centerOn(x,y,14);},[av.x,av.y]);await P.w(400);
const ep=(x,y)=>P.page.evaluate(([x,y])=>{const r=document.getElementById('canvas').getBoundingClientRect(),v=window.TRACE.state.view;return [r.left+x*v.k+v.tx,r.top+y*v.k+v.ty];},[x,y]);
{const p=await ep(av.x,av.y);await P.page.mouse.click(p[0],p[1]);await P.w(300);}const msg=await P.T(()=>document.getElementById('hyMsg').textContent);
{const a=coin(av,1,0),p=await ep(...a),q=await ep(a[0],a[1]+3);await P.page.mouse.move(p[0],p[1]);await P.page.mouse.down();await P.page.mouse.move((p[0]+q[0])/2,(p[1]+q[1])/2);await P.page.mouse.move(q[0],q[1]);await P.page.mouse.up();await P.w(300);}const ap=(await hy(P)).skids[0];await P.clic('#hyDone');const t5=await P.T(()=>window.TRACE.state.tab+':'+window.TRACE.state.hyPart);await P.fin();
/* téléphone : au doigt */
P=await S.open(AD,{width:390,height:844},true);await P.site('S_H','hydro');await P.clic('#hyNav [data-ptgo="prep"]');await P.clic('#hydro [data-hysk="0"]',500);await voir(P);await P.w(200);const d0=(await hy(P)).skids[0];const cdp=await P.ctx.newCDPSession(P.page);
{const a=coin(d0,1,0),p=await ecran(P,...a),q=await ecran(P,a[0],a[1]-2);const tc=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});await tc('touchStart',p[0],p[1]);for(let i=1;i<=5;i++)await tc('touchMove',p[0]+(q[0]-p[0])*i/5,p[1]+(q[1]-p[1])*i/5);await tc('touchEnd');await P.w(300);}const d1=(await hy(P)).skids[0];
const larg=await P.T(()=>({sw:document.documentElement.scrollWidth,ok:[...document.querySelectorAll('#hydro .hyO,#hyNav .dhN,#hySkB .btn')].every(b=>b.getBoundingClientRect().height>=40)}));await P.fin();
C.h5=/Skid 1/.test(msg)&&pres(ap.l,av.l+3,.3)&&ap.w===av.w&&t5==='hydro:prep'&&pres(d1.l,d0.l-2,.4)&&d1.w===d0.w&&larg.sw<=390&&larg.ok;if(!C.h5)console.log('h5',msg,J([av,ap,d0,d1]),t5,J(larg));
await S.fin(C);
