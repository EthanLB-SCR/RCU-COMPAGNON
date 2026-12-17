// e2e_affaire_1412.mjs — 14/12/2026 : retours du Word « factures » (Ethan) sur Tracé Affaire. Données FICTIVES (jeu de la maquette + personnages de démo).
//  h1  L15 : le chef voit les affaires où il est chef de chantier OU où il a pointé ; ses chantiers sans affaire : au moins les heures
//  h2  page sans le droit (changement de personnage sur « Factures fournisseurs ») → le reporting, plus de « réservé à la compta »
//  h3  L16 : périmètre — direction « tous » (Toutes les agences, choix) ; resp. d'exploitation = son secteur sans choix ; conducteur / chef = ses chantiers
//  h4  L17 : envoi et « cédée » choisis sur la ligne du mois (registre de l'affaire, clé fse|mois|lot) ; le mois suivant les propose (« comme … »)
//  h5  console propre
import { chromium } from 'playwright'; import fs from 'fs';
const BASE=process.env.BASE||'http://127.0.0.1:8766';const J=x=>JSON.stringify(x);const C={};const logs=[];
const FIX=fs.readFileSync(new URL('./fixtures/affaire_demo.js',import.meta.url),'utf8');
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});const T=(f,a)=>page.evaluate(f,a);const W=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to fetch|404|supabase|fonts/i.test(m.text()))logs.push(m.text().slice(0,200));});
await page.goto(BASE+'/index.html');await W(600);await T(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});await T(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await W(1500);{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await W(700);}
const asUser=async id=>{await T(i=>{const Tr=window.TRACE;Tr.state.userId=i;Tr.renderHome();},id);await W(700);};
const navAff=async t=>{await T(x=>{const b=[...document.querySelectorAll('#eq-app .af-nav button')].find(y=>y.textContent.includes(x));if(b)b.click();},t);await W(700);};
/* le HTML du module vu par une personne donnée (moi fictif), sans toucher au reste */
const vuPar=(moi,route,extra)=>T(([moi,route,extra])=>{const A=window.TRACE.affaire,D=A.afd(),AF=A.af();const m0=D.moi,r0=Object.assign({},AF.etat.route),ag0=AF.etat.agence,sa0=D.sansAffaire;
  D.moi=moi;AF.etat.route=route;if(extra&&extra.agence)AF.etat.agence=extra.agence;if(extra&&extra.sansAffaire)D.sansAffaire=extra.sansAffaire;
  const h=AF.html(),vis=D.affaires.filter(a=>AF.visible(a)).map(a=>a.code),route2=AF.etat.route.page,tous=AF.tousSecteurs(),choix=AF.choixAgence();
  D.moi=m0;AF.etat.route=r0;AF.etat.agence=ag0;D.sansAffaire=sa0;const d=document.createElement('div');d.innerHTML=h;
  return {vis,route:route2,tous,choix:!!choix,nav:[...d.querySelectorAll('.af-nav button')].map(b=>b.textContent.trim()),agSel:!!d.querySelector('.af-nav select[data-chg=agence]'),txt:d.textContent.replace(/\s+/g,' ').slice(0,900)};},[moi,route,extra||null]);

await asUser('ethan');await T(()=>document.getElementById('htAff').click());await W(900);
await T(src=>{const w={};new Function('window',src)(w);window.TRACE.affaire.demo(w.AFD);},FIX);await W(800);
const codes=await T(()=>window.TRACE.affaire.afd().affaires.map(a=>[a.code,a.agence]));
console.log('affaires du jeu :',J(codes));

// ── h1 : le chef — chef de chantier OU pointé
const cible=codes.find(c=>c[1]==='ouest')[0];
await T(code=>{const a=window.TRACE.affaire.afd().affaires.find(x=>x.code===code);a.chefs=[];a.pointes=['l:chef_demo'];},cible);
const h1=await vuPar({id:'l:chef_demo',nom:'Chef Démo',role:'chef',perimetre:'perso'},{page:'reporting'},{sansAffaire:[{id:'s9',nom:'Chantier Démo sans affaire',h:37.5,agence:'est',pointes:['l:chef_demo'],chef:null,cond:null},{id:'s8',nom:'Autre chantier Démo',h:12,agence:'ouest',pointes:['l:autre'],chef:null,cond:null}]});
const h1b=await vuPar({id:'l:chef_absent',nom:'Chef Absent',role:'chef',perimetre:'perso'},{page:'reporting'});
console.log('h1)',J({vis:h1.vis,txt:h1.txt.slice(0,400),vis2:h1b.vis}));
C.h1=J(h1.vis)===J([cible])&&/Tes chantiers/.test(h1.txt)&&/Tes chantiers sans affaire/.test(h1.txt)&&/Chantier Démo sans affaire/.test(h1.txt)&&/37,5 h|38 h/.test(h1.txt)&&!/Autre chantier Démo/.test(h1.txt)&&J(h1b.vis)===J([]);

// ── h2 : page sans le droit → reporting
const h2={cond:await vuPar({id:'sophie',nom:'Sophie M.',role:'cond',perimetre:'perso'},{page:'factures'}),chef:await vuPar({id:'l:chef_demo',nom:'Chef Démo',role:'chef',perimetre:'perso'},{page:'agence'}),
  dir:await vuPar({id:'l:ethan',nom:'Ethan L.',role:'direction',perimetre:'tous'},{page:'factures'})};
console.log('h2)',J({cond:[h2.cond.route,h2.cond.txt.slice(0,160)],chef:[h2.chef.route],dir:[h2.dir.route]}));
C.h2=h2.cond.route==='reporting'&&!/réservé à la compta/.test(h2.cond.txt)&&/Reporting des chantiers/.test(h2.cond.txt)&&h2.chef.route==='reporting'&&h2.dir.route==='factures';

// ── h3 : périmètres
const h3={tous:await vuPar({id:'l:ethan',nom:'Ethan L.',role:'direction',perimetre:'tous'},{page:'reporting'},{agence:'*'}),
  secteur:await vuPar({id:'l:re',nom:'Resp. Démo',role:'direction',perimetre:'secteur',secteur:'ouest'},{page:'reporting'},{agence:'ouest'}),
  cond:await vuPar({id:'sophie',nom:'Sophie M.',role:'cond',perimetre:'perso'},{page:'reporting'},{agence:'*'})};
console.log('h3)',J({tous:[h3.tous.tous,h3.tous.choix,h3.tous.agSel],secteur:[h3.secteur.tous,h3.secteur.choix,h3.secteur.agSel,h3.secteur.txt.match(/Agence [^·]+·/)&&h3.secteur.txt.match(/Agence [^·]+·/)[0]],cond:[h3.cond.tous,h3.cond.agSel,(h3.cond.txt.match(/Tes chantiers|Toutes les agences/)||[''])[0]]}));
C.h3=h3.tous.tous&&h3.tous.choix&&h3.tous.agSel&&!h3.secteur.tous&&!h3.secteur.choix&&!h3.secteur.agSel&&/Agence Ouest/.test(h3.secteur.txt)&&!h3.cond.tous&&!h3.cond.agSel&&/Tes chantiers/.test(h3.cond.txt);
// et le vrai calcul du périmètre : Ethan (administrateur) = tous
C.h3=C.h3&&await T(()=>window.TRACE.affaire.afd().moi.perimetre==='tous');

// ── h4 : envoi et cession du mois
await navAff('Facturation du mois');
/* le mois choisi reste (avant le 14/12 : remis au mois dernier à chaque affichage) — on part de l'avant-dernier mois du jeu */
const mois=await T(()=>{const D=window.TRACE.affaire.afd();return D.mois[D.mois.length-2];});
await T(m=>{const s=document.querySelector('#eq-app select[data-chg=moisFact]');s.value=m;s.dispatchEvent(new Event('change',{bubbles:true}));},mois);await W(500);
await T(()=>{const c=document.querySelector('#eq-app input[data-chg=tous]');if(c&&!c.checked){c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));}});await W(600);
const moisVu=await T(()=>window.TRACE.affaire.af().etat.moisFact);
const k4=await T(()=>{const s=document.querySelector('#eq-app select[data-chg=envoiMois]');return s?s.dataset.k:null;});
await T(k=>{const s=document.querySelector('#eq-app select[data-chg=envoiMois][data-k="'+k+'"]');s.value='Chorus';s.dispatchEvent(new Event('change',{bubbles:true}));},k4);await W(500);
await T(k=>{const c=document.querySelector('#eq-app input[data-chg=cedeeMois][data-k="'+k+'"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));},k4);await W(500);
const h4={mois,moisVu,k:k4,reg:await T(([k,m])=>{const [code,lot]=k.split('/');const x=window.TRACE.reg.get('afaff',code)||{};return x['fse|'+m+'|'+lot]||null;},[k4,mois]),
  ecran:await T(k=>{const s=document.querySelector('#eq-app select[data-chg=envoiMois][data-k="'+k+'"]'),c=document.querySelector('#eq-app input[data-chg=cedeeMois][data-k="'+k+'"]');return [s&&s.value,c&&c.checked];},k4)};
// le mois suivant : proposé « comme <mois> »
const suiv=await T(m=>{const D=window.TRACE.affaire.afd();const i=D.mois.indexOf(m);return D.mois[i+1]||null;},mois);
if(suiv){await T(m=>{const s=document.querySelector('#eq-app select[data-chg=moisFact]');s.value=m;s.dispatchEvent(new Event('change',{bubbles:true}));},suiv);await W(500);
  await T(()=>{const c=document.querySelector('#eq-app input[data-chg=tous]');if(c&&!c.checked){c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));}});await W(600);
  h4.suivant=await T(k=>{const s=document.querySelector('#eq-app select[data-chg=envoiMois][data-k="'+k+'"]');const td=s&&s.closest('td');return s?[s.value,(td.textContent||'').replace(/\s+/g,' ').trim()]:null;},k4);}
console.log('h4)',J(h4));
C.h4=!!k4&&h4.moisVu===mois&&!!suiv&&J(h4.reg)===J({mode:'Chorus',cedee:true})&&J(h4.ecran)===J(['Chorus',true])&&h4.suivant&&h4.suivant[0]==='Chorus'&&/comme /.test(h4.suivant[1]);

C.h5=!logs.length;if(logs.length)console.log('console)',logs.slice(0,8));
const ok=Object.values(C).every(Boolean);console.log('RÉSULTAT',J(C),ok?'OK':'ÉCHEC');await browser.close();process.exit(ok?0:1);
