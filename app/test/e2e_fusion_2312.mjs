// e2e_fusion_2312.mjs — 23/12/2026 : CHANTIERS FUSIONNÉS (Ethan, Word du 23/12, ligne 11 : « dans le bandeau supérieur le nom des chantiers est écrit blanc sur blanc, et il
// devrait y avoir un petit menu de modération sur les chantiers fusionnés pour pouvoir changer le nom global de la fusion, bien que dedans chaque affaire garde son nom »)
// et CHANTIER SANS TRACÉ (« pas encore de tracé », « importer un DXF » doivent disparaître, juste « tracer avec le traceur »). Serveur simulé (_srv2312), données FICTIVES.
//  f1  chantier partagé par deux affaires : les puces du bandeau se lisent (contraste ≥ 4,5) sur ordinateur et au téléphone ; bandeau clair partout
//  f2  ⚙ Fusion : le nom du chantier se change (serveur, sélecteur, liste) ; les affaires gardent le leur ; le même menu depuis la carte de la liste
//  f3  un soudeur : ni puces ni menu ; pas de ⚙ sur les cartes
//  f4  chantiers regroupés (ville) : ⚙ sur la carte du groupe → « Nom du groupe » en tête ; renommé au serveur, chaque chantier garde son nom
//  f5  chantier sans tracé : un seul bouton « Tracer avec le traceur » (≥ 56 px) ; plus de « Pas encore de tracé » ni d'import ; le soudeur lit qui dessine, sans bouton
import { serveur, compte, J } from './_srv2312.mjs';
const BASE=process.env.BASE||'http://localhost:8827';const C={};
const AD=compte(1,'Alix','TESTDIR','gerant',{admin:true}),SO=compte(7,'Sam','TESTSOUDEUR','soudeur',{secteur:'ouest'});
const S=await serveur({BASE,users:[AD,SO],jour:'2026-11-10'});
const NET=await S.plan([{id:'L1',name:'Feeder fictif',dn:100,bar:12,pts:[[10,50],[130,50]],specials:[],parent:null},{id:'L2',name:'Extension',dn:80,bar:12,pts:[[10,90],[90,90]],specials:[],parent:null}]);
S.chantier(NET,'S_A','Chantier fictif phase 1',{ville:'Villefictive',cp:'00000',secteur:'ouest'});S.chantier(NET,'S_B','Chantier fictif phase 2',{ville:'Villefictive',cp:'00000',secteur:'ouest'});
const M=S.chantier(NET,'S_M','Réseau fictif du Moulin',{ville:'Ailleurs',secteur:'ouest'},{affaires:['O2501-81','O2610-82'],mutu:{nom:'Réseau fictif du Moulin',hist:[{aff:'O2610-82',prev:{name:'Moulin 2025'},etudeNom:'Moulin 2026'}]}});M.data.lines.forEach((l,i)=>{if(i)l.aff='O2610-82';});
const V=S.chantier(NET,'S_V','Chantier fictif vide',{ville:'Ailleurs',secteur:'ouest'},{manuel:true,createdAt:'2026-11-09T07:00:00Z'});V.data.lines=[];V.data.nw=0;
const reg=(kind,id,data)=>{S.REG[kind+'|'+id]={kind,id,data,updated_at:'2026-11-09T07:00:00Z'};};reg('ville','g|v1',{nom:'Villefictive',cp:'00000',mix:{plan:true,conv:false,docs:false}});reg('ville','s|S_A',{g:'v1',nm:'A'});reg('ville','s|S_B',{g:'v1',nm:'B'});
reg('affaire','O2501-81',{num:'O2501-81',nom:'Moulin 2025',client:'RÉGIE FICTIVE',etat:'en_cours',sites:['S_M']});reg('affaire','O2610-82',{num:'O2610-82',nom:'Moulin 2026',client:'RÉGIE FICTIVE',etat:'en_cours',sites:['S_M']});
S.PLAN['2026-W46']={week:'2026-W46',data:{aff:{[SO.email]:{'2026-11-10':['S_M','S_V','S_A']}}},updated_at:'2026-11-06T08:00:00Z'};
/* contraste WCAG entre le texte et le premier fond opaque derrière lui */
const contraste=P=>P.T(()=>{const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*f[0]+.7152*f[1]+.0722*f[2];};
  const fond=e=>{let b=e;while(b){const c=rgb(getComputedStyle(b).backgroundColor);if(c.length>=3&&(c.length<4||c[3]>.95))return c;b=b.parentElement;}return [255,255,255];};
  return [...document.querySelectorAll('#muChips button, #muChips .mu-lab')].map(e=>{const a=lum(rgb(getComputedStyle(e).color)),b=lum(fond(e));return Math.round(10*(Math.max(a,b)+.05)/(Math.min(a,b)+.05))/10;});});
const liste=async P=>{await P.T(()=>{const T=window.TRACE;if(T.state.screen!=='home')T.showScreen('home');document.getElementById('htSites').click();const l=document.getElementById('htList');if(l)l.click();});await P.w(700);await P.noTuto();};
/* ── f1 ── */
let P=await S.open(AD,{width:1366,height:850},false);await P.site('S_M','plan');const c1=await contraste(P);const n1=await P.T(()=>[...document.querySelectorAll('#muChips button')].map(b=>b.textContent.trim()));
const Q=await S.open(AD,{width:390,height:844},true);await Q.site('S_M','plan');const c1t=await contraste(Q);const noir=await Q.T(()=>getComputedStyle(document.getElementById('siteHead')).backgroundColor);await Q.fin();
C.f1=c1.length===5&&c1.every(x=>x>=4.5)&&c1t.every(x=>x>=4.5)&&n1.join('|')==='Toutes|2025|2026|⚙ Fusion'&&noir==='rgb(243, 242, 249)';if(!C.f1)console.log('f1',c1,c1t,n1,noir);
/* ── f2 ── */
await P.clic('#muChips .mu-gear',500);const t2=await P.T(()=>document.getElementById('modal').innerText.replace(/\s+/g,' '));await P.champ('#muNom','Réseau du Moulin et de la Gare');await P.clic('#muNomOk',1600);
const sel=await P.T(()=>document.querySelector('#siteSel option:checked').textContent);const srv=S.SITE.S_M;await liste(P);const carte=await P.T(()=>{const c=[...document.querySelectorAll('#homeBody .siteCard')].find(x=>/Moulin/.test(x.textContent));return c?c.innerText.replace(/\s+/g,' '):'';});
await P.clic('#homeBody .mu-card [data-mufus]',500);const re=await P.T(()=>({m:!!document.querySelector('#muFus'),v:(document.getElementById('muNom')||{}).value,ecran:window.TRACE.state.screen}));await P.T(()=>document.querySelector('#modal [data-close]').click());
C.f2=/Chantier fusionné/i.test(t2)&&/Moulin 2025/.test(t2)&&/Moulin 2026/.test(t2)&&/chaque affaire garde son nom/.test(t2)&&sel==='Réseau du Moulin et de la Gare'&&srv.name==='Réseau du Moulin et de la Gare'&&srv.data.affaires.join()==='O2501-81,O2610-82'&&S.REG['affaire|O2501-81'].data.nom==='Moulin 2025'&&/Réseau du Moulin et de la Gare/.test(carte)&&/2 affaires : 2025 · 2026/.test(carte)&&re.m&&re.v==='Réseau du Moulin et de la Gare'&&re.ecran==='home';if(!C.f2)console.log('f2',t2,sel,srv.name,carte,J(re));
/* ── f4 ── */
await P.clic('#homeBody .vlCard .vlGear',500);const o4=await P.T(()=>{const m=document.querySelector('.vlM');const i=document.getElementById('vlNom');const L=[...m.querySelectorAll('input,button')];return {nom:i.value,rang:L.indexOf(i)};});await P.champ('#vlNom','Villefictive centre');await P.clic('.vlM [data-vlact="ren"]',900);await P.T(()=>{const b=document.querySelector('#modal [data-close]');if(b)b.click();});await P.w(900);
const g4=S.REG['ville|g|v1'].data.nom;await liste(P);const v4=await P.T(()=>document.querySelector('#homeBody .vlCard').innerText.replace(/\s+/g,' '));C.f4=o4.nom==='Villefictive'&&o4.rang===0&&g4==='Villefictive centre'&&/Villefictive centre/.test(v4)&&/Chantier fictif phase 1/.test(v4)&&/Chantier fictif phase 2/.test(v4);if(!C.f4)console.log('f4',J(o4),g4,v4.slice(0,300));
/* ── f5 ── */
await P.site('S_V','plan');const o5=await P.T(()=>{const e=document.getElementById('ncEmpty');const b=e&&e.querySelectorAll('button');return e?{t:e.innerText.trim(),n:b.length,h:b[0]?Math.round(b[0].getBoundingClientRect().height):0,tr:b[0]?b[0].dataset.ncTraceur:null,vu:e.style.display!=='none'}:null;});const page5=await P.T(()=>document.body.innerText);
await liste(P);const imp=await P.T(()=>!!document.getElementById('homeNew')||/importer un DXF/i.test(document.getElementById('homeBody').innerText));await P.fin();
/* ── f3 ── */
P=await S.open(SO,{width:390,height:844},true);await P.site('S_M','plan');const s3={chips:await P.T(()=>!!document.getElementById('muChips'))};await P.site('S_V','plan');s3.vide=await P.T(()=>{const e=document.getElementById('ncEmpty');return e?{t:e.innerText.trim(),n:e.querySelectorAll('button').length}:null;});await liste(P);s3.gear=await P.T(()=>document.querySelectorAll('#homeBody [data-mufus],#homeBody .vlGear').length);await P.fin();
C.f3=!s3.chips&&s3.gear===0;if(!C.f3)console.log('f3',J(s3));
C.f5=!!o5&&o5.vu&&o5.t==='✎ Tracer avec le traceur'&&o5.n===1&&o5.h>=56&&o5.tr==='1'&&!/Pas encore de tracé|Importer un plan/i.test(page5)&&!imp&&!!s3.vide&&s3.vide.n===0&&/dessine le réseau/.test(s3.vide.t);if(!C.f5)console.log('f5',J(o5),imp,J(s3.vide));
await S.fin(C);
