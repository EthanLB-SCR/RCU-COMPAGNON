// e2e_pointage_2312.mjs — 23/12/2026 : POINTER, UN GESTE À PART (Ethan, Word du 23/12, ligne 4). Serveur simulé à plusieurs comptes (_srv2312), données FICTIVES.
//  p1  téléphone : une bande fixée en bas de l'accueil (≥ 64 px), aucune carte de pointage mêlée au reste ; un toucher → plein écran, le bouton « Commencer » ≥ 76 px ; ✕ referme
//  p2  commencer → pause → reprise → fin : les événements partent au serveur, la bande suit (Au travail, En pause, Journée finie)
//  p3  pas le bon chantier : « Changer » avant de commencer ; déjà commencé : « Le changer »
//  p4  route : hier pointé ailleurs → la question le dit ; formulaire pré-rempli (parti de, arrivé sur) ; 4 h 45 au quart d'heure, « ce matin » → enregistrée avec ses deux chantiers
//  p5  rien de pointé ni planifié la veille : l'appli demande d'où il est parti (rien d'inventé) ; sans réponse, rien n'est enregistré ; 8 h acceptées, 12 h au plus
//  p6  le chantier d'arrivée proposé n'est pas le bon : on le change, la journée suit
//  p7  le soir : « Demain, tu es sur… » → demain matin ; elle se modifie tant que personne n'a validé
//  p8  déclarée avant de commencer : la journée garde sa route quand il commence ; une journée qui n'a que sa route n'est pas « commencée »
//  p9  ordinateur : la bande est en haut de l'accueil, pas en bas
//  p10 le chef voit la route (parti de, arrivé sur, durée) ; elle est comptée à part des heures de la journée
//  p11 Compagnon → Heures : le pointage est dans la page ; Compagnon → Accueil : la bande
import { serveur, compte, J } from './_srv2312.mjs';
const BASE=process.env.BASE||'http://localhost:8827';const C={};const ph={width:390,height:844};
const CH=compte(1,'Chloe','TESTCHEF','chef',{secteur:'ouest'});const G=['Alex','Bruno','Cyril','Denis','Emile','Fabien','Gael'].map((n,i)=>compte(i+2,n,'TEST'+n.toUpperCase(),'soudeur',{secteur:'ouest'}));const [A1,B1,C1,D1,E1,F1,G1]=G;
const JR='2026-11-12',HIER='2026-11-11',DEM='2026-11-13'; /* jeudi 12 novembre 2026 ; le 11 est férié mais travaillé dans ce test */
const S=await serveur({BASE,users:[CH,...G],jour:JR,heure:'07:45'});
const NET=await S.plan();[['S_A','Chantier fictif A'],['S_B','Chantier fictif B'],['S_C','Chantier fictif C']].forEach(([id,n])=>S.chantier(NET,id,n,{ville:'Ville '+id,secteur:'ouest',chef:CH.email}));
const aff={};G.forEach(u=>{aff[u.email]={[JR]:['S_A'],[DEM]:u===E1?['S_C']:['S_A']};});S.PLAN['2026-W46']={week:'2026-W46',data:{aff},updated_at:'2026-11-06T08:00:00Z'};
const jour=(u,d,site,ev)=>{S.PTS[u.email+'|'+d]={p:u.email,d,site,events:ev,status:'declare',val:[],corr:null,updated_at:'2026-11-11T17:00:00Z'};};
jour(B1,HIER,'S_B',[{t:'start',at:HIER+'T07:30'},{t:'end',at:HIER+'T16:30'}]);jour(D1,HIER,'S_B',[{t:'start',at:HIER+'T07:30'},{t:'end',at:HIER+'T16:30'}]);
const pt=u=>S.PTS[u.email+'|'+JR];const ev=u=>(pt(u)?pt(u).events:[]).map(e=>e.t).join(',');const route=u=>(pt(u)?pt(u).events:[]).find(e=>e.t==='route');
const act=(a,v)=>`[data-act="${a}"]`+(v!==undefined?`[data-v="${v}"]`:'');const hors=P=>P.T(()=>(document.getElementById('pt-hors')||{innerText:''}).innerText.replace(/\s+/g,' '));const bande=P=>P.T(()=>{const b=[...document.querySelectorAll('.pt-bande')].find(b=>b.offsetParent!==null||getComputedStyle(b).position==='fixed'&&getComputedStyle(b).display!=='none');return b?b.innerText.replace(/\s+/g,' '):'';});
const heure=(P,h)=>P.page.clock.setSystemTime(new Date(JR+'T'+h+':00'));const geste=async(P,k)=>{await P.clic('#pt-hors '+act('pointer',k),1150);};const ouvre=async P=>{await P.clic(act('ptopen'));};
const val=(P,q)=>P.T(q=>{const e=document.querySelector(q);return e?e.value:null;},q);
/* ── p1 · p2 ── */
let P=await S.open(A1,ph,true);await P.mod('htHome');
const g1=await P.T(()=>{const b=document.querySelector('.pt-fixe');if(!b)return null;const r=b.getBoundingClientRect(),c=getComputedStyle(b);return {pos:c.position,h:Math.round(r.height),bas:Math.round(innerHeight-r.bottom),l:Math.round(r.width),carte:document.querySelectorAll('#eq-app section.ptc').length,large:getComputedStyle(document.querySelector('.pt-large')||b).display,t:b.innerText.replace(/\s+/g,' ')};});
await ouvre(P);const g1b=await P.T(()=>{const d=document.querySelector('.pt-plein');const b=document.querySelector('#pt-hors [data-v="start"]');const r=d&&d.getBoundingClientRect();return {plein:!!d&&r.width===innerWidth&&r.height===innerHeight,btn:b?Math.round(b.getBoundingClientRect().height):0,t:d?d.innerText.replace(/\s+/g,' '):''};});await P.clic(act('ptclose'));const ferme=await P.T(()=>!document.querySelector('.pt-plein'));
C.p1=!!g1&&g1.pos==='fixed'&&g1.h>=64&&g1.bas>=0&&g1.bas<=24&&g1.l>=350&&g1.carte===0&&g1.large==='none'&&/Commencer ma journée/.test(g1.t)&&g1b.plein&&g1b.btn>=76&&/Tu commences ta journée sur.*Chantier fictif A/.test(g1b.t)&&!/À faire|Demander du matériel/.test(g1b.t)&&ferme;if(!C.p1)console.log('p1',J(g1),J(g1b),ferme);
await ouvre(P);await geste(P,'start');const b2=await hors(P);await heure(P,'12:00');await geste(P,'pause');const b2p=await hors(P);await heure(P,'13:00');await geste(P,'resume');await heure(P,'16:45');await geste(P,'end');const b2f=await hors(P);await P.clic(act('ptclose'));const bf=await bande(P);await P.w(900);
C.p2=ev(A1)==='start,pause,resume,end'&&pt(A1).site==='S_A'&&/Au travail/.test(b2)&&/En pause/.test(b2p)&&/Journée finie/.test(b2f)&&/8 h/.test(b2f)&&/Journée finie · 8 h/.test(bf);if(!C.p2)console.log('p2',ev(A1),J(pt(A1)),b2f.slice(0,200),bf);
/* ── p11 ── */
await P.mod('htEspace');const comp=await P.T(()=>({b:document.querySelectorAll('#eq-app .pt-bande').length,fixe:document.querySelectorAll('.pt-fixe').length}));await P.T(()=>{const b=document.querySelector('[data-act="sub"][data-v="heures"]');b.click();});await P.w(500);const heures=await P.T(()=>document.querySelectorAll('#eq-app section.ptc').length);
C.p11=comp.b===1&&comp.fixe===0&&heures===1;if(!C.p11)console.log('p11',J(comp),heures);await P.fin();
/* ── p3 ── */
P=await S.open(C1,ph,true);await P.mod('htHome');await ouvre(P);await P.clic('#pt-hors '+act('ptautre'));await P.champ('#pt-hors #pt-site','S_C');await geste(P,'start');const s3=pt(C1)&&pt(C1).site;await P.clic('#pt-hors '+act('ptautre'));await P.champ('#pt-hors #pt-site2','S_B');await P.w(700);
C.p3=s3==='S_C'&&pt(C1).site==='S_B'&&ev(C1)==='start';if(!C.p3)console.log('p3',s3,J(pt(C1)));
/* ── p5 (rien hier : ni pointé, ni planifié) ── */
await P.clic('#pt-hors '+act('ptrt','oui'));const f5=await hors(P);const de5=await val(P,'#pt-hors #pt-rt-de');await P.clic('#pt-hors '+act('ptrt','ok'));await P.w(300);const rien=!route(C1)&&!!(await P.T(()=>document.querySelector('[data-ptrt="form"]')));
await P.champ('#pt-hors #pt-rt-de','S_A');await P.clic('#pt-hors '+act('ptrt','set|480'));for(let i=0;i<20;i++)await P.T(()=>document.querySelector('#pt-hors [data-act="ptrt"][data-v="min|15"]').click());const max=await P.T(()=>document.getElementById('pt-rt-min').innerText);await P.clic('#pt-hors '+act('ptrt','set|480'));await P.clic('#pt-hors '+act('ptrt','ok'),900);const r5=route(C1);
C.p5=/Rien de pointé hier : dis d'où tu es parti/.test(f5)&&de5===''&&rien&&max==='12 h'&&!!r5&&r5.min===480&&r5.de==='S_A'&&r5.vers==='S_B';if(!C.p5)console.log('p5',f5.slice(0,400),de5,rien,max,J(r5));await P.fin();
/* ── p4 ── */
P=await S.open(B1,ph,true);await P.mod('htHome');await ouvre(P);await geste(P,'start');const q4=await hors(P);await P.clic(act('ptclose'));const al4=await bande(P);await ouvre(P);await P.clic('#pt-hors '+act('ptrt','oui'));const pre=[await val(P,'#pt-hors #pt-rt-de'),await val(P,'#pt-hors #pt-rt-vers')];const f4=await hors(P);
await P.clic('#pt-hors '+act('ptrt','mom|matin'));await P.clic('#pt-hors '+act('ptrt','set|240'));for(let i=0;i<3;i++)await P.clic('#pt-hors '+act('ptrt','min|15'),150);const dur=await P.T(()=>document.getElementById('pt-rt-min').innerText);await P.clic('#pt-hors '+act('ptrt','ok'),900);const r4=route(B1);const d4=await hors(P);
C.p4=/Hier tu étais sur « Chantier fictif B », aujourd'hui sur « Chantier fictif A »/.test(q4)&&/Route à déclarer/.test(al4)&&pre.join()==='S_B,S_A'&&/Hier, tu as pointé sur « Chantier fictif B »/.test(f4)&&dur==='4 h 45'&&!!r4&&r4.min===285&&r4.de==='S_B'&&r4.vers==='S_A'&&r4.mom==='matin'&&/Route déclarée : 4 h 45, ce matin/.test(d4);if(!C.p4)console.log('p4',q4.slice(0,300),al4,pre,f4.slice(0,200),dur,J(r4),d4.slice(0,300));await P.fin();
/* ── p6 ── */
P=await S.open(D1,ph,true);await P.mod('htHome');await ouvre(P);await geste(P,'start');await P.clic('#pt-hors '+act('ptrt','oui'));await P.champ('#pt-hors #pt-rt-vers','S_C');await P.clic('#pt-hors '+act('ptrt','set|90'));await P.clic('#pt-hors '+act('ptrt','ok'),900);
C.p6=route(D1)&&route(D1).vers==='S_C'&&route(D1).min===90&&pt(D1).site==='S_C';if(!C.p6)console.log('p6',J(pt(D1)));await P.fin();
/* ── p7 ── */
P=await S.open(E1,ph,true);await P.mod('htHome');await ouvre(P);await geste(P,'start');await heure(P,'16:30');await geste(P,'end');const q7=await hors(P);await P.clic('#pt-hors '+act('ptrt','oui'));await P.clic('#pt-hors '+act('ptrt','mom|demain'));await P.clic('#pt-hors '+act('ptrt','set|120'));await P.clic('#pt-hors '+act('ptrt','ok'),900);const r7=JSON.parse(J(route(E1)||null));await P.clic('#pt-hors '+act('ptrt','edit'));await P.clic('#pt-hors '+act('ptrt','set|180'));await P.clic('#pt-hors '+act('ptrt','ok'),900);
C.p7=/Demain, tu es sur « Chantier fictif C »/.test(q7)&&!!r7&&r7.quand==='soir'&&r7.mom==='demain'&&r7.de==='S_A'&&r7.vers==='S_C'&&r7.min===120&&route(E1).min===180&&pt(E1).site==='S_A'&&pt(E1).events.filter(e=>e.t==='route').length===1;if(!C.p7)console.log('p7',q7.slice(0,400),J(r7),J(pt(E1)));await P.fin();
/* ── p8 ── */
P=await S.open(F1,ph,true);await P.mod('htHome');await ouvre(P);await P.clic('#pt-hors '+act('ptrt','oui'));await P.champ('#pt-hors #pt-rt-de','S_B');await P.clic('#pt-hors '+act('ptrt','set|60'));await P.clic('#pt-hors '+act('ptrt','ok'),900);const e8=ev(F1);const h8=await hors(P);await geste(P,'start');await P.w(500);
C.p8=e8==='route'&&/Journée pas commencée/.test(h8)&&/Route déclarée : 1 h/.test(h8)&&ev(F1)==='route,start'&&pt(F1).site==='S_A';if(!C.p8)console.log('p8',e8,ev(F1),h8.slice(0,300),J(pt(F1)));await P.fin();
/* ── p9 ── */
P=await S.open(G1,{width:1366,height:900},false);await P.mod('htHome');const g9=await P.T(()=>{const l=document.querySelector('.pt-large'),f=document.querySelector('.pt-fixe');return {l:l?Math.round(l.getBoundingClientRect().top):null,ld:l?getComputedStyle(l).display:'',f:f?getComputedStyle(f).display:'none'};});await ouvre(P);const pc=await P.T(()=>{const b=document.querySelector('.pp-box').getBoundingClientRect();return Math.round(b.width);});
C.p9=g9.l!==null&&g9.l<320&&g9.ld!=='none'&&g9.f==='none'&&pc<=560;if(!C.p9)console.log('p9',J(g9),pc);await P.fin();
/* ── p10 ── */
P=await S.open(CH,{width:1366,height:900},false);await P.mod('htExpl');await P.T(()=>{const b=document.querySelector('[data-act="xgo"][data-v="valid"]');if(b)b.click();});await P.w(700);const t10=await P.txt();
const c10=await P.T(u=>{const T=window.TRACE;const st=T.espace.state();const x=st.pointages.find(p=>p.p===u&&p.d==='2026-11-12');return x?x.events.length:0;},B1.email);
C.p10=/4 h 45/.test(t10)&&/Chantier fictif B/.test(t10)&&c10>=2;if(!C.p10)console.log('p10',t10.slice(0,1500));await P.fin();
await S.fin(C);
