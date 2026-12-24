// e2e_affaire_1012.mjs — 10/12/2026 (Ethan : « travailler fort le Tracé Affaire : par chantier via le reporting, clair : à démarrer, en cours, en cours de finalisation,
//   finalisé ; dans un chantier, les comptes : facturé réel, produit, heures et dépenses, par mois, les BDC ; les notes de frais classées en dépense chantier ;
//   compte d'agence avec toutes les dépenses et le CA ; le suivi de facturation » + Word du 09/12 soir L25 : bons de commande, plafonds, N+1, vue de tous les bons).
// Jeu fictif de la maquette (test/fixtures/affaire_demo.js) pour les écrans Affaire ; personnes fictives pour le circuit des bons ; données de démo de l'appli sinon.
//  f1  reporting : 4 tuiles (À démarrer, En cours, En finalisation, Finalisés) avec leurs compteurs ; chaque tuile montre ses chantiers ; la recherche filtre
//  f2  fiche : s'ouvre sur la Synthèse (le compte : produit − débours = la marge des KPI) ; « Par mois » : le total retombe sur la marge ; onglet Bons de commande
//  f3  facturation du mois : une étape cochée part dans le registre de l'affaire (une clé par étape) ; f4 compte d'agence : CA, dépenses, frais généraux
//  f5  navigation : plus de « Notes de frais » dans Affaire ; Pilotage : « Notes de frais à valider » et « Bons de commande »
//  f6  note de frais : valider = classer ; « dépense du chantier » → au débours avec sa nature ; « hors chantier » → frais généraux de l'agence
//  f7  suivi de facturation relu depuis le registre (données réelles) ; f8 règle du circuit des bons (personnes fictives) ; f9 bon à valider : valider puis envoyer
//  f10 console propre
import { chromium } from 'playwright'; import fs from 'fs';
const BASE=process.env.BASE||'http://127.0.0.1:8766';const J=x=>JSON.stringify(x);const C={};const logs=[];
const FIX=fs.readFileSync(new URL('./fixtures/affaire_demo.js',import.meta.url),'utf8');
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});const T=(f,a)=>page.evaluate(f,a);const W=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to fetch|404|supabase|fonts/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept('Montant trop élevé (test)').catch(()=>{}));
await page.goto(BASE+'/index.html');await W(600);await T(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});await T(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await W(1500);{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await W(700);}
const asUser=async id=>{await T(i=>{const Tr=window.TRACE;Tr.state.userId=i;Tr.renderHome();},id);await W(700);};
await asUser('ethan');
const navAff=async t=>{await T(x=>{const b=[...document.querySelectorAll('#eq-app .af-nav button')].find(y=>y.textContent.includes(x));if(b)b.click();},t);await W(600);};
const tuile=async v=>{await T(x=>{const b=document.querySelector('#eq-app [data-act=onglet][data-k=repOnglet][data-v='+x+']');if(b)b.click();},v);await W(500);};
const lignes=()=>T(()=>[...document.querySelectorAll('#eq-app .af-rep tbody tr[data-act=affaire]')].map(r=>r.dataset.code));

// ── f5 (données de démo de l'appli) : navigation
await T(()=>document.getElementById('htAff').click());await W(1000);
const f5={affNav:await T(()=>[...document.querySelectorAll('#eq-app .af-nav button')].map(b=>b.textContent.trim()))};
await T(()=>{const b=document.getElementById('htExpl');if(b)b.click();});await W(900);
f5.pil=await T(()=>[...document.querySelectorAll('#eq-app [data-act=xgo]')].map(b=>b.dataset.v));
console.log('f5)',J(f5));
C.f5=!f5.affNav.some(t=>/Notes de frais/.test(t))&&f5.affNav.some(t=>/Facturation du mois/.test(t))&&f5.affNav.some(t=>/Compte d'agence/.test(t))&&f5.pil.includes('frais')&&f5.pil.includes('cmd');

// ── f6 : notes de frais → Pilotage → valider = classer
const now=new Date().toISOString(),today=now.slice(0,10);
await T(([now,today])=>{const R=window.TRACE.reg;
  R.set('debours','l:karim|t1012a',{key:'l:karim',name:'Karim B.',date:today,montant:120,nature:'outillage',site:'bain',moyen:'Carte SCR',justif:'ticket remis au chef',photos:[],commentaire:'location rainureuse (test)',etat:'saisi',at:now},{local:true});
  R.set('debours','l:karim|t1012b',{key:'l:karim',name:'Karim B.',date:today,montant:24,nature:'repas',site:'bain',moyen:'Carte SCR',justif:'ticket remis au chef',photos:[],commentaire:'repas (test)',etat:'saisi',at:now},{local:true});},[now,today]);
await T(()=>{const b=document.querySelector('#eq-app [data-act=xgo][data-v=frais]');if(b)b.click();});await W(900);
const f6={liste:await T(()=>({h:(document.querySelector('#eq-app h2.vt')||{}).textContent||'',ok:document.querySelectorAll('#eq-app [data-v^="dbok|l:karim|t1012"]').length,tabsBdc:!!document.querySelector('#eq-app .chip[data-v="tab|cmd"]')}))};
await T(()=>document.querySelector('#eq-app [data-v="dbok|l:karim|t1012a"]').click());await W(500);
f6.modal1=await T(()=>({titre:(document.querySelector('#modal h3')||{}).textContent||'',ch:(document.querySelector('input[name="db-cl"][value="chantier"]')||{}).checked,nat:(document.getElementById('db-cl-nat')||{}).value}));
await T(()=>document.getElementById('db-cl-ok').click());await W(600);
await T(()=>document.querySelector('#eq-app [data-v="dbok|l:karim|t1012b"]').click());await W(500);
f6.modal2=await T(()=>({fg:(document.querySelector('input[name="db-cl"][value="fg"]')||{}).checked}));
await T(()=>document.getElementById('db-cl-ok').click());await W(600);
f6.reg=await T(()=>{const g=k=>window.TRACE.reg.get('debours',k)||{};const a=g('l:karim|t1012a'),b=g('l:karim|t1012b');return {a:[a.etat,a.classe,a.natureAff],b:[b.etat,b.classe,b.natureAff||null]};});
f6.tag=await T(()=>/dépense du chantier/.test(document.getElementById('eq-app').textContent)&&/hors chantier/.test(document.getElementById('eq-app').textContent));
// une affaire de Commerce liée au chantier « bain » : la note « chantier » entre au débours, la note « hors chantier » va aux FG de l'agence
await T(([now])=>{const R=window.TRACE.reg;R.set('affaire','O9999-01',{num:'O9999-01',nom:'Affaire test Démo',client:'Client Démo',etat:'en_cours',montant:100000,sites:['bain'],secteur:'ouest',at:now},{local:true});},[now]);
await T(()=>document.getElementById('htAff').click());await W(1000);
f6.dep=await T(()=>window.TRACE.affaire.afd().depenses.filter(d=>/^ndf:l:karim\|t1012/.test(d.id)).map(d=>[d.id.slice(-1),d.a,d.nature,d.imput||'',d.ag||'',d.ht]));
console.log('f6)',J(f6));
C.f6=/Notes de frais à valider/.test(f6.liste.h)&&f6.liste.ok===2&&!f6.liste.tabsBdc&&f6.modal1.ch===true&&f6.modal1.nat==='loc'&&f6.modal2.fg===true
  &&J(f6.reg.a)===J(['valide','chantier','loc'])&&J(f6.reg.b)===J(['valide','fg',null])&&f6.tag
  &&f6.dep.some(x=>x[0]==='a'&&x[1]==='O9999-01'&&x[2]==='loc'&&!x[3])&&f6.dep.some(x=>x[0]==='b'&&x[3]==='fg'&&x[4]==='ouest'&&x[2]==='frais');

// ── f7 : suivi de facturation relu depuis le registre de l'affaire
await T(()=>{window.TRACE.reg.set('afaff','O9999-01',{'fs|2026-11|L|env':['l:ethan','2026-12-01'],'fs|2026-11|L|valS':['l:ethan','2026-12-02'],'fsr|2026-10|L':'En attente du BDC client'},{local:true});window.TRACE.affaire.rafraichir();});await W(300);
const f7=await T(()=>{const s=window.TRACE.affaire.afd().suivi;return {nov:s['2026-11']&&s['2026-11']['O9999-01/L'],oct:s['2026-10']&&s['2026-10']['O9999-01/L']};});
console.log('f7)',J(f7));
C.f7=!!f7.nov&&J(f7.nov.etapes.env)===J(['l:ethan','2026-12-01'])&&!!f7.nov.etapes.valS&&!!f7.oct&&f7.oct.rien==='En attente du BDC client';

// ── f9 : un bon de commande à valider (2 400 € HT, au-dessus du plafond d'un chef) : Ethan valide puis envoie
await T(([now])=>{window.TRACE.reg.set('commande','BC-9912-01',{num:'BC-9912-01',etat:'a_valider',site:'bain',affaire:'O9999-01',fournisseur:'Fournisseur Démo',objet:'Vannes DN 80 (test)',lignes:[{designation:'Vanne DN 80',qte:4,unite:'u',pu:600}],by:'Karim B.',byId:'l:karim',at:now,val:{a:'l:ethan',aNom:'Ethan L.',demandeLe:now,demandePar:'Karim B.',montant:2400,ok:false}},{local:true});},[now]);
await T(()=>{const b=document.getElementById('htExpl');if(b)b.click();});await W(900);
const f9={badge:await T(()=>{const b=document.querySelector('#eq-app [data-act=xgo][data-v=cmd]');return b?b.textContent.replace(/\s+/g,' ').trim():'';})};
await T(()=>document.querySelector('#eq-app [data-act=xgo][data-v=cmd]').click());await W(800);
f9.chip=await T(()=>{const c=document.querySelector('#eq-app [data-bdcsec=pourmoi] h3'); /* 23/12 : une section en tête de liste, plus une puce */return c?c.textContent.replace(/\s+/g,' ').trim():'';});
f9.tous=await T(()=>/Ton plafond/.test(document.getElementById('eq-app').textContent)&&!!document.querySelector('#eq-app [data-act=cmd][data-v="plafonds|"]')); /* 23/12 : les plafonds se règlent d'ici (administrateur) */
await T(()=>{const b=document.querySelector('#eq-app [data-act=cmd][data-v="open|BC-9912-01"]');if(b)b.click();});await W(700);
f9.circuit=await T(()=>{const c=document.querySelector('#eq-app .bdc-act .bdc-dit');return c?c.textContent.replace(/\s+/g,' ').trim().slice(0,200):'';});
await T(()=>{const b=document.querySelector('#eq-app [data-act=cmd][data-v="valider|"]');if(b)b.click();});await W(600);
f9.apresVal=await T(()=>{const c=window.TRACE.reg.get('commande','BC-9912-01');return [c.etat,!!(c.val&&c.val.ok),c.val&&c.val.montant];});
await T(()=>{const b=document.querySelector('#eq-app [data-act=cmd][data-v="envoyer|"]');if(b)b.click();});await W(600);
f9.apresEnv=await T(()=>window.TRACE.reg.get('commande','BC-9912-01').etat);
// dans Tracé Affaire : l'onglet Bons de commande du chantier
await T(()=>document.getElementById('htAff').click());await W(900);await navAff('Reporting');await tuile('a_demarrer'); /* rien de pointé ni de facturé : à démarrer, le bon y est en « préparation » */
f9.prep=await T(()=>{const r=[...document.querySelectorAll('#eq-app tr[data-act=affaire]')].find(x=>x.dataset.code==='O9999-01');return r?r.textContent.replace(/\s+/g,' ').trim():'';});
await T(()=>{const r=[...document.querySelectorAll('#eq-app tr[data-act=affaire]')].find(x=>x.dataset.code==='O9999-01');if(r)r.click();});await W(800);
await T(()=>{const b=document.querySelector('#eq-app [data-act=onglet][data-k=ficheOnglet][data-v=bdc]');if(b)b.click();});await W(500);
f9.fiche=await T(()=>{const r=[...document.querySelectorAll('#eq-app tr[data-act=bdc]')].find(x=>x.dataset.num==='BC-9912-01');return r?r.textContent.replace(/\s+/g,' ').trim():'';});
console.log('f9)',J(f9));
C.f9=/1/.test(f9.badge)&&/À valider pour toi 1/.test(f9.chip)&&f9.tous&&/Karim B\. te demande de valider 2\s?400,00/.test(f9.circuit)&&J(f9.apresVal)===J(['validee',true,2400])&&f9.apresEnv==='envoyee'&&/BC-9912-01/.test(f9.fiche)&&/Envoyé/.test(f9.fiche)&&/2\s?400/.test(f9.fiche)&&/1 bon de commande · 2\s?400/.test(f9.prep);

// ── f8 : la règle du circuit sur des personnes fictives (plafonds par défaut : chef 1 500, conducteur 5 000, resp. d'exploitation 15 000, resp. des opérations sans plafond)
const f8=await T(()=>{const B=window.TRACE_BDC;B.setPlaf(null);
  const P=[{id:'C1',poste:'chef',secteur:'ouest'},{id:'D1',poste:'conducteur',secteur:'ouest'},{id:'E1',poste:'resp_exploitation',secteur:'ouest'},{id:'E2',poste:'resp_exploitation',secteur:'idf'},{id:'O1',poste:'resp_operations',secteur:''},{id:'S1',poste:'soudeur',secteur:'ouest'}];
  const ctx=(o)=>Object.assign({people:P,chantiers:[{id:'ch1',conducteur:'D1',chef:'C1',secteur:'ouest'}],secteurDe:p=>p.secteur,canBdc:true,bdcTous:false,n1:()=>''},o||{});
  const bon=m=>({num:'T',site:'ch1',byId:'C1',etat:'brouillon',lignes:[{qte:1,pu:m}]});const id=p=>p?p.id:null;const me=k=>P.find(p=>p.id===k);
  const r={};r.b1500=B.besoinVal(bon(1500),me('C1'));r.b2000=B.besoinVal(bon(2000),me('C1'));r.v2000=id(B.valideur(bon(2000),ctx()));r.v8000=id(B.valideur(bon(8000),ctx()));r.v50000=id(B.valideur(bon(50000),ctx()));
  r.n1=id(B.valideur(bon(2000),ctx({n1:k=>k==='C1'?'E1':''})));
  const av=Object.assign(bon(8000),{etat:'a_valider',val:{a:'E1'}});r.pv={E1:B.peutValider(av,me('E1'),ctx()),D1:B.peutValider(av,me('D1'),ctx()),E2:B.peutValider(av,me('E2'),ctx()),O1:B.peutValider(av,me('O1'),ctx()),S1:B.peutValider(av,me('S1'),ctx({canBdc:false}))};
  r.vis={C1:B.visible(av,me('C1'),ctx()),S1:B.visible(av,me('S1'),ctx({canBdc:false})),E2:B.visible(av,me('E2'),ctx()),E1:B.visible(av,me('E1'),ctx()),O1tous:B.visible(av,me('O1'),ctx({bdcTous:true}))};
  B.setPlaf({p:{chef:3000}});r.chef3000=B.besoinVal(bon(2000),me('C1'));B.setPlaf(null);
  const val=Object.assign(bon(2000),{etat:'validee',val:{ok:true,montant:2000}});r.valide=B.besoinVal(val,me('C1'));val.lignes[0].pu=2500;r.augmente=B.besoinVal(val,me('C1'));
  return r;});
console.log('f8)',J(f8));
C.f8=f8.b1500===false&&f8.b2000===true&&f8.v2000==='D1'&&f8.v8000==='E1'&&f8.v50000==='O1'&&f8.n1==='E1'&&J(f8.pv)===J({E1:true,D1:false,E2:false,O1:true,S1:false})
  &&J(f8.vis)===J({C1:true,S1:false,E2:false,E1:true,O1tous:true})&&f8.chef3000===false&&f8.valide===false&&f8.augmente===true;

// ── le jeu fictif de la maquette (+ une affaire gagnée sans rien de pointé) : reporting, fiche, facturation, agence
await page.addStyleTag({content:'#app,#homeView,#homeBody{overflow:visible!important;height:auto!important;max-height:none!important;position:static!important}'});
await T(src=>{const w={};new Function('window',src)(w);w.AFD.affaires.push({code:'O2612-01',nom:'Chantier Démo à démarrer',client:'Client Démo',type:'marche',agence:'ouest',ca:'paul',cond:'sophie',statut:'en_cours',pctAcompte:0,pctRG:5,caution:false,avenants:0,lots:[{id:'L',nom:'Lot unique',marche:150000}],avancement:null,envoi:{mode:'Mail',dest:'',cedee:false}});window.TRACE.affaire.demo(w.AFD);},FIX);await W(800);
await navAff('Reporting');
/* 10/12 (lot F) : la direction voit « Toutes les agences » d'office (l'affaire de l'Est du jeu fictif en plus) ; le reste du contrôle se fait sur l'agence Ouest */
const tousAg=await T(()=>({ag:window.TRACE.affaire.af().etat.agence,cours:((document.querySelector('#eq-app .af-etat--en_cours .af-etat__n')||{}).textContent||'')}));
await T(()=>{const s=[...document.querySelectorAll('#eq-app select[data-chg=agence]')][0];if(s){s.value='ouest';s.dispatchEvent(new Event('change',{bubbles:true}));}});await W(700);
const f1={tousAg,tuiles:await T(()=>[...document.querySelectorAll('#eq-app .af-etat')].map(b=>[b.dataset.v,(b.querySelector('.af-etat__n')||{}).textContent]))};
await tuile('a_demarrer');f1.dem=await lignes();await tuile('finalisation');f1.fin=await lignes();await tuile('finalise');f1.fini=await lignes();await tuile('en_cours');f1.cours=await lignes();
await page.fill('#eq-app .af-cherche input','Ville');await T(()=>document.querySelector('#eq-app .af-cherche input').dispatchEvent(new Event('change',{bubbles:true})));await W(500);f1.cherche=await lignes();
await page.fill('#eq-app .af-cherche input','');await T(()=>document.querySelector('#eq-app .af-cherche input').dispatchEvent(new Event('change',{bubbles:true})));await W(400);
f1.reperes=await T(()=>{const r=[...document.querySelectorAll('#eq-app tr[data-act=affaire]')].find(x=>x.dataset.code==='O2603-12');return r?[...r.querySelectorAll('.af-reperes .af-pt')].map(x=>x.textContent.trim()):[];});
console.log('f1)',J(f1));
C.f1=f1.tousAg.ag==='*'&&f1.tousAg.cours==='5'&&J(f1.tuiles)===J([['a_demarrer','1'],['en_cours','4'],['finalisation','1'],['finalise','1']])&&J(f1.dem)===J(['O2612-01'])&&J(f1.fin)===J(['O2412-05'])&&f1.fini.length===1&&f1.cours.length===4&&J(f1.cherche)===J(['O2511-13'])&&f1.reperes.some(t=>/À facturer/.test(t))&&f1.reperes.some(t=>/non validées/.test(t));
await T(()=>{[...document.querySelectorAll('#eq-app tr[data-act=affaire]')].find(x=>x.dataset.code==='O2603-12').click();});await W(800);
const f2={onglet:await T(()=>(document.querySelector('#eq-app [data-k=ficheOnglet][aria-selected=true]')||{}).dataset.v),kpi:await T(()=>[...document.querySelectorAll('#eq-app .af-kpi')].map(k=>[(k.querySelector('span')||{}).textContent,(k.querySelector('b')||{}).textContent])),
  marge:await T(()=>{const t=[...document.querySelectorAll('#eq-app .af-cpt tr.af-cpt-total')][0];return t?t.textContent.replace(/\s+/g,' ').trim():'';}),pastille:await T(()=>(document.querySelector('#eq-app .af-titre .af-pt')||{}).textContent||'')};
await T(()=>document.querySelector('#eq-app [data-k=ficheOnglet][data-v=mois]').click());await W(500);
f2.mois=await T(()=>{const f=document.querySelector('#eq-app .af-mois tfoot tr');return f?[...f.querySelectorAll('td')].map(t=>t.textContent.trim()):[];});f2.nMois=await T(()=>document.querySelectorAll('#eq-app .af-mois tbody tr').length);
await T(()=>document.querySelector('#eq-app [data-k=ficheOnglet][data-v=bdc]').click());await W(400);f2.bdc=await T(()=>/Aucun bon de commande sur ce chantier/.test(document.getElementById('eq-app').textContent));
console.log('f2)',J(f2));const nbsp=s=>String(s||'').replace(/\s/g,' ');
C.f2=f2.onglet==='synthese'&&f2.kpi.some(k=>/Facturé réel/.test(k[0]))&&f2.kpi.some(k=>/À facturer/.test(k[0]))&&nbsp(f2.marge).includes('5 953 €')&&/En cours/.test(f2.pastille)&&nbsp(f2.mois[7]||'')==='5 953 €'&&f2.nMois>=7&&f2.bdc;
// f3 : facturation du mois — une étape cochée → registre de l'affaire
await navAff('Facturation du mois');
const f3={lignes:await T(()=>document.querySelectorAll('#eq-app .af-table tbody tr').length),btn:await T(()=>{const b=document.querySelector('#eq-app [data-act=etape]:not(.af-etape--fait):not([disabled])');return b?[b.dataset.k,b.dataset.e]:null;})};
if(f3.btn){await T(([k,e])=>document.querySelector('#eq-app [data-act=etape][data-k="'+k+'"][data-e="'+e+'"]').click(),f3.btn);await W(500);}
f3.reg=await T(b=>{if(!b)return null;const code=b[0].split('/')[0],lot=b[0].split('/')[1];const x=window.TRACE.reg.get('afaff',code)||{};const k=Object.keys(x).find(y=>y.startsWith('fs|')&&y.endsWith('|'+lot+'|'+b[1]));return k?[k,x[k]]:null;},f3.btn);
f3.fait=await T(b=>!!b&&!!document.querySelector('#eq-app [data-act=etape][data-k="'+b[0]+'"][data-e="'+b[1]+'"].af-etape--fait'),f3.btn);
console.log('f3)',J(f3));
C.f3=f3.lignes>=5&&!!f3.btn&&!!f3.reg&&/^fs\|\d{4}-\d{2}\|/.test(f3.reg[0])&&f3.reg[1][0]==='l:ethan'&&f3.fait;
// f4 : compte d'agence
await navAff("Compte d'agence");
const f4=await T(()=>{const t=document.getElementById('eq-app').textContent;const tot=[...document.querySelectorAll('#eq-app .af-cpt tr.af-cpt-total')].map(r=>r.textContent.replace(/\s+/g,' ').trim());return {compte:/Le compte de l'agence/.test(t),fg:/Frais généraux de l'agence/.test(t),somme:/Somme des chantiers/.test(t),tot};});
console.log('f4)',J(f4));
C.f4=f4.compte&&f4.fg&&f4.somme&&f4.tot.some(x=>/Résultat de l'agence/.test(x))&&f4.tot.some(x=>/Écart/.test(x));
await T(()=>window.TRACE.affaire.demo(null));await W(300);
// f10
console.log('f10) console :',J(logs));C.f10=!logs.length;
console.log('RÉSULTATS',J(C));const bad=Object.keys(C).filter(k=>!C[k]);
console.log(bad.length?'RESULTAT: ECHEC '+bad.join(','):'RESULTAT: TOUT VERT');
await browser.close();process.exit(bad.length?1:0);
