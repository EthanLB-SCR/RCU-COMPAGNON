// e2e_magasin_2312.mjs — 23/12/2026 : MAGASIN = les demandes des gars, la préparation, « c'est prêt », les reliquats. Rien d'autre (Ethan, Word du 23/12, lignes 14 à 16).
// Serveur simulé à plusieurs comptes (_srv2312). Personnes, chantiers et articles FICTIFS.
//  m1  l'accueil du gars : « Demander du matériel » (un toucher → le formulaire) ; plus rien dans Compagnon ; 2 articles, le chantier du jour proposé, envoyée au serveur ; suivi sur l'accueil
//  m2  le magasin : tâche sur l'accueil, « À préparer » ; quantités pré-remplies, « Pas là » sur un article ; « C'est prêt en partie » → prête, l'article manquant dans Reliquats
//  m3  le gars la voit prête (accueil, À faire, sa fiche : prêt / à venir)
//  m4  ses chefs la voient (chef et conducteur du chantier : « Mes chantiers », À savoir) ; le chef d'un autre chantier ne voit rien
//  m5  remise : l'article pas prêt est à part ; « Remis » → en partie ; le reste se prépare et se remet → livrée
//  m6  « Autre » : refuser demande un motif ; commander demande un fournisseur → rubrique « En commande »
//  m7  un seul endroit : plus de ligne dans Pilotage ; un visiteur n'a ni le bouton ni le module
//  m8  première connexion d'un téléphone : une demande plus ancienne que les autres données est là tout de suite (avant : il fallait relancer l'appli)
//  m9  sans réseau : gardée sur le téléphone, partie toute seule au retour
import { serveur, compte, J } from './_srv2312.mjs';
const BASE=process.env.BASE||'http://localhost:8827';const C={};
const CO=compte(4,'Carl','TESTCONDUC','conducteur',{secteur:'ouest'}),CH=compte(6,'Chloe','TESTCHEF','chef',{secteur:'ouest'}),C2=compte(5,'Colin','TESTAUTRE','chef',{secteur:'ouest'}),SO=compte(7,'Sam','TESTSOUDEUR','soudeur',{secteur:'ouest'}),RM=compte(8,'Remi','TESTMAGASIN','referent_magasin',{role:'bureau'}),VI=compte(9,'Vera','TESTVISITE','visiteur',{type:'visiteur',role:'visiteur'});
const S=await serveur({BASE,users:[CO,CH,C2,SO,RM,VI],jour:'2026-11-10'});
const NET=await S.plan();S.chantier(NET,'S_A','Chantier fictif A',{ville:'Villefictive',secteur:'ouest',chef:CH.email,conducteur:CO.email});S.chantier(NET,'S_B','Chantier fictif B',{ville:'Autreville',secteur:'ouest',chef:C2.email});
S.PLAN['2026-W46']={week:'2026-W46',data:{aff:{[SO.email]:{'2026-11-10':['S_A']},[CH.email]:{'2026-11-10':['S_A']}}},updated_at:'2026-11-06T08:00:00Z'};
/* m8 : une demande d'hier, plus ancienne que la dernière ligne d'agenda */
const vieille={byKey:SO.email,byName:'Sam TESTSOUDEUR',at:'2026-11-09T07:00:00Z',statut:'envoyee',circuit:'achat',lignes:[{label:'Meuleuse fictive',qte:1,remis:0}],imputation:{type:'chantier',id:'S_A',label:'Chantier fictif A'},histo:[{at:'2026-11-09T07:00:00Z',statut:'envoyee'}]};
S.REG['agenda|a1']={kind:'agenda',id:'a1',data:{t:'x'},updated_at:'2026-11-10T07:20:00Z'};
const x=v=>`[data-act="x"][data-v="${v}"]`;const ph={width:390,height:844};const vu=(P,q)=>P.T(q=>!!document.querySelector(q),q);const dem=id=>S.REG['magdem|'+id].data;
/* ── m1 ── */
let P=await S.open(SO,ph,true);await P.mod('htHome');const h1=await P.txt();const btn=await P.T(()=>{const b=document.querySelector('.dm-accb');const r=b&&b.getBoundingClientRect();return r?[Math.round(r.height),Math.round(r.width)]:null;});
await P.mod('htEspace');const sansComp=!(await vu(P,'#eq-app [data-act="sub"][data-v="dem"]'));await P.mod('htHome');
await P.clic(x('dem|accnew|'));for(const [a,q] of [['Disques à tronçonner 125','10'],['Gants taille 9','4']]){await P.champ('#dm-lib',a);await P.champ('#dm-libq',q);await P.clic(x('dem|libadd|'));}
await P.clic(x('dem|step|2'));const chantier=await P.T(()=>document.querySelector('#dm-site').value);await P.clic(x('dem|send|'),900);await P.w(900);
const id=Object.values(S.REG).filter(r=>r.kind==='magdem').map(r=>r.id)[0];await P.mod('htHome');const suivi=await P.T(()=>(document.querySelector('.dm-accs')||{}).innerText||'');
C.m1=/Demander du matériel/.test(h1)&&!!btn&&btn[0]>=64&&btn[1]>300&&sansComp&&chantier==='S_A'&&!!id&&dem(id).statut==='envoyee'&&dem(id).lignes.length===2&&dem(id).lignes[0].qte===10&&/Suivre ma demande : envoyée/.test(suivi);if(!C.m1)console.log('m1',btn,sansComp,chantier,id,suivi);await P.fin();
/* ── m2 ── */
let R=await S.open(RM,ph,true);await R.mod('htHome');const h2=await R.txt();await R.mod('htMag');const t2=await R.txt();await R.clic(x('dem|gopen|'+id));
const q0=await R.T(()=>[...document.querySelectorAll('.dm-qn')].map(i=>i.value).join(','));const b0=await R.T(()=>document.querySelector('[data-v^="dem|prepok|"]').innerText);await R.clic(x('dem|fq|1|0'));const b1=await R.T(()=>document.querySelector('[data-v^="dem|prepok|"]').innerText);
await R.clic(x('dem|prepok|'+id),1300);const d2=dem(id);await R.clic(x('dem|mtab|reste'));const t2b=await R.txt();
C.m2=/1 demande de matériel à préparer/.test(h2)&&/À préparer/.test(t2)&&/Sam TESTSOUDEUR · Disques à tronçonner 125 × 10/.test(t2)&&q0==='10,4'&&/C'est prêt : prévenir Sam/.test(b0)&&/en partie/.test(b1)&&d2.statut==='prete'&&d2.lignes[0].pret===10&&d2.lignes[1].pret===0&&/Ce qui manque en tout.*Gants taille 9 4 Sam/i.test(t2b);if(!C.m2)console.log('m2',q0,b0,b1,J(d2),t2b.slice(0,300));
/* ── m3 ── */
P=await S.open(SO,ph,true);await P.mod('htHome');const h3=await P.txt();await P.clic(x('dem|acclist|'));await P.clic(x('dem|open|'+id));const f3=await P.txt();
C.m3=/1 prête au magasin/.test(h3)&&/Ta demande est prête : passe la prendre au magasin/.test(h3)&&/Prête au magasin : passe la prendre\. Une partie seulement/.test(f3)&&/10 prêt/.test(f3)&&/4 à venir/.test(f3);if(!C.m3)console.log('m3',h3.slice(0,600),f3.slice(0,400));await P.fin();
/* ── m4 ── */
const chef=async U=>{const Q=await S.open(U,ph,true);await Q.mod('htHome');const h=await Q.txt();await Q.mod('htMag');if(await vu(Q,x('dem|mtab|equipe')))await Q.clic(x('dem|mtab|equipe'));const t=await Q.txt();const ouvre=await vu(Q,x('dem|eopen|'+id));let f='';if(ouvre){await Q.clic(x('dem|eopen|'+id));f=await Q.txt();}await Q.fin();return {h,t,ouvre,f};};
const a4=await chef(CH),b4=await chef(CO),c4=await chef(C2);
C.m4=a4.ouvre&&/Matériel prêt 1 demande de tes équipes/.test(a4.h)&&/Prête au magasin/.test(a4.t)&&/10 prêt/.test(a4.f)&&!/Annuler la demande/.test(a4.f)&&b4.ouvre&&!c4.ouvre&&/Aucune demande en cours sur tes chantiers/.test(c4.t);if(!C.m4)console.log('m4',a4.ouvre,b4.ouvre,c4.ouvre,a4.h.slice(0,500),c4.t.slice(0,200));
/* ── m5 ── */
await R.clic(x('dem|mtab|pret'));await R.clic(x('dem|gopen|'+id));const f5=await R.txt();const n5=await R.T(()=>document.querySelectorAll('.dm-qn').length);await R.clic(x('dem|livok|'+id),1300);const d5=JSON.parse(J(dem(id)));
await R.clic(x('dem|mtab|reste'));await R.clic(x('dem|gopen|'+id));const f5b=await R.txt();await R.clic(x('dem|prepok|'+id),1300);const s5=dem(id).statut;await R.clic(x('dem|mtab|pret'));await R.clic(x('dem|gopen|'+id));await R.clic(x('dem|livok|'+id),1300);const d5b=dem(id);
C.m5=/Pas prêt, reste en reliquat Gants taille 9 × 4/.test(f5)&&n5===1&&d5.statut==='remise'&&d5.lignes[0].remis===10&&!d5.lignes[1].remis&&/Préparer le reste/i.test(f5b)&&s5==='prete'&&d5b.statut==='cloturee'&&d5b.lignes[1].remis===4&&d5b.remises.length===2;if(!C.m5)console.log('m5',n5,J(d5),s5,J(d5b).slice(0,500),f5.slice(0,400));
/* ── m6 ── */
S.REG['magdem|z1']={kind:'magdem',id:'z1',data:Object.assign({},vieille,{lignes:[{label:'Lampe fictive',qte:2,remis:0}]}),updated_at:new Date().toISOString()};S.REG['magdem|z2']={kind:'magdem',id:'z2',data:Object.assign({},vieille,{lignes:[{label:'Sangle fictive',qte:3,remis:0}]}),updated_at:new Date().toISOString()};
await R.T(()=>window.TRACE.reg.reload('magdem'));await R.clic(x('dem|mtab|prep'));await R.clic(x('dem|gopen|z1'));const autreFerme=await R.T(()=>{const d=document.querySelector('details.dm-autre');return !!d&&!d.open;});await R.clic(x('dem|refus|z1'));await R.clic(x('dem|refusok|z1'));const s6a=dem('z1').statut;await R.champ('#dm-motif','Déjà au dépôt du chantier');await R.clic(x('dem|refusok|z1'),1200);
await R.clic(x('dem|gback|'));await R.clic(x('dem|gopen|z2'));await R.clic(x('dem|cmd|z2'));await R.clic(x('dem|cmdok|z2'));const s6b=dem('z2').statut;await R.champ('#dm-four','FOURNISSEUR FICTIF');await R.clic(x('dem|cmdok|z2'),1200);await R.clic(x('dem|mtab|prep'));const t6=await R.txt();
C.m6=autreFerme&&s6a==='envoyee'&&dem('z1').statut==='refusee'&&dem('z1').motifRefus==='Déjà au dépôt du chantier'&&s6b==='envoyee'&&dem('z2').statut==='commandee'&&/En commande chez un fournisseur 1/i.test(t6);if(!C.m6)console.log('m6',autreFerme,s6a,J(dem('z1')).slice(0,300),s6b,dem('z2').statut,t6.slice(0,300));await R.fin();
/* ── m7 ── */
P=await S.open(CO,{width:1366,height:900},false);await P.mod('htExpl');const pil=await P.txt();await P.mod('htMag');const mag=await P.txt();await P.fin();P=await S.open(VI,ph,true);await P.mod('htHome').catch(()=>{});const vis=await P.T(()=>({b:!!document.querySelector('.dm-accb'),m:(document.getElementById('htMag')||{style:{}}).style.display}));await P.fin();
C.m7=!/Demandes de matériel/.test(pil)&&/Bons de commande/.test(pil)&&['À préparer','Prêtes','Reliquats','Mes chantiers','Mes demandes'].every(t=>mag.includes(t))&&!vis.b&&vis.m==='none';if(!C.m7)console.log('m7',pil.slice(0,500),mag.slice(0,200),J(vis));
/* ── m8 ── */
S.REG['magdem|v1']={kind:'magdem',id:'v1',data:vieille,updated_at:'2026-11-09T07:00:00Z'};S.REG['agenda|a2']={kind:'agenda',id:'a2',data:{t:'y'},updated_at:new Date().toISOString()};
R=await S.open(RM,ph,true);await R.mod('htMag');const t8=await R.txt();C.m8=/Meuleuse fictive × 1/.test(t8);if(!C.m8)console.log('m8',t8.slice(0,300));await R.fin();
/* ── m9 ── */
P=await S.open(SO,ph,true);await P.mod('htHome');S.reseau.coupe=true;await P.ctx.setOffline(true);await P.clic(x('dem|accnew|'));await P.champ('#dm-lib','Craie fictive');await P.clic(x('dem|libadd|'));await P.clic(x('dem|step|2'));await P.clic(x('dem|send|'),900);const t9=await P.txt();const n9=Object.values(S.REG).filter(r=>r.kind==='magdem'&&/Craie/.test(J(r.data))).length;
S.reseau.coupe=false;await P.ctx.setOffline(false);await P.T(()=>{dispatchEvent(new Event('online'));return window.TRACE.reg.reload('magdem');});await P.w(2500);await P.T(()=>window.TRACE.reg.reload('magdem'));await P.w(1500);const n9b=Object.values(S.REG).filter(r=>r.kind==='magdem'&&/Craie/.test(J(r.data))).length;
C.m9=/pas encore partie/.test(t9)&&n9===0&&n9b===1;if(!C.m9)console.log('m9',n9,n9b,t9.slice(0,300));await P.fin();
await S.fin(C);
