// e2e_retours_0312.mjs — 03/12/2026 : retours d'Ethan sur le Word de recette du 03/12 après-midi. Personnages de démo, chantiers fictifs, rien ne part au serveur.
//  r1  page « Tes données personnelles » : plus d'incitation à refuser la localisation (« le pointage marche quand même ») ; la finalité est dite
//  r2  html { touch-action: manipulation } : plus de zoom au double toucher (iPhone) ; le zoom à deux doigts reste
//  r3  demande de congé (Karim) : « Du (inclus) » / « Au (inclus) » ; types : paternité et maternité, plus « Événement familial » ; plus de champ « message » ;
//      21/12 → 25/12/2026 : 4 jours ouvrés, « férié déduit : vendredi 25 décembre » ; compteur d'heures 42 h → « ≈ 6 j » ; 2,5 j sur le compteur → il resterait
//      24 h 30 ≈ 3,5 j ; trop sur le compteur → avertissement ; congés payés : « ton solde est sur ta fiche de paie » ; la demande part (4 j, sans note)
//  r4  planning (Ethan, semaine en cours) : Karim absent mer. et jeu. (congé accordé) → carte « 🏖 Absents cette semaine », sa puce « À placer » le dit, au
//      placement ses jours d'absence ne sont pas cochés d'office (« 🏖 absent ») ; grille : « 🏖 absent » ; légende
//  r5  Production par équipe : la légende « Soud./h = soudures faites ÷ heures pointées »
//  r6  correction d'un pointage : « ＋ Deux chantiers dans la journée ? » (dans l'appli construite)
//  r7  « Nouvelle version » : version.json différent → bandeau ; ✕ le ferme ; même version → rien ; « Mettre à jour » recharge, puis la même version n'est plus
//      proposée dans la session (pas de boucle)
//  r8  console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1280,height:950}});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
await page.route(u=>/(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$|open-meteo\.com$/.test(u.hostname),route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({type:'FeatureCollection',features:[],results:[],daily:{time:[],weathercode:[],temperature_2m_max:[],precipitation_sum:[],precipitation_probability_max:[]}})}));
let VJ=null;await page.route(/\/version\.json/,route=>VJ?route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({v:VJ})}):route.fulfill({status:404,body:''}));
const C={};const wait=ms=>page.waitForTimeout(ms);const J=x=>JSON.stringify(x);
await page.clock.install({time:new Date(2026,11,1,8,30,0)}); /* mardi 01/12/2026 : semaine 49 (30/11 → 04/12) */
await page.goto(BASE+'/index.html');await wait(600);await page.evaluate(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');try{sessionStorage.clear();}catch(e){}});await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await wait(1200);{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await wait(700);}
const as=async id=>{await page.evaluate(u=>{const T=window.TRACE;T.state.userId=u;T.renderHome();},id);await wait(500);};
const goRh=async tab=>{await page.evaluate(async t=>{const w=ms=>new Promise(r=>setTimeout(r,ms));document.getElementById('htRh').click();await w(350);const b=document.querySelector('#eq-app .rh-tabs [data-act="x"][data-v="rh|tab|'+t+'"]');if(b){b.click();await w(500);}},tab);};
const mtxt=()=>page.evaluate(()=>{const m=document.querySelector('#modal.show');return m?m.textContent.replace(/\s+/g,' '):'';});
const closeM=()=>page.evaluate(()=>{const b=document.querySelector('#modal.show [data-close]');if(b)b.click();});
const sign=async id=>{const b=await page.locator('#'+id).boundingBox();if(!b)return false;await page.mouse.move(b.x+20,b.y+b.height*0.6);await page.mouse.down();for(let i=1;i<=12;i++)await page.mouse.move(b.x+20+i*(b.width-40)/12,b.y+b.height*(0.6+0.25*Math.sin(i)));await page.mouse.up();return true;};
const set=(sel,v)=>page.evaluate(([s,x])=>{const e=document.querySelector(s);e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},[sel,v]);
/* 04/12 (Ethan : « demander un congé, plutôt dans l'espace compagnon de chacun ») : « ＋ Demander un congé » est dans Compagnon → 🏖 Mes congés ; depuis RH → Absences, le bouton « 🏖 Mes congés » y mène */
const demNew=async()=>{if(!(await page.$('[data-act="x"][data-v="rh|demnew"]'))){await page.click('[data-act="x"][data-v="rh|moiconges"]');await page.waitForTimeout(500);}await page.click('[data-act="x"][data-v="rh|demnew"]');};
const html=await (await page.request.get(BASE+'/index.html')).text();

// ── r1) page RGPD
let o={};await as('karim');
o.page=await page.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));document.getElementById('htEspace').click();await w(600);const b=document.querySelector('#eq-app [data-act="rgpd"]');if(b)b.click();await w(700);const m=document.querySelector('#modal.show');return m?m.textContent.replace(/\s+/g,' '):'';});
await closeM();await wait(300);
o.bundle={refus:/Si tu refuses la localisation/.test(html),quandMeme:/sans localisation, le pointage marche quand même/.test(html)};
console.log('r1) page RGPD :',J({longueur:o.page.length,refus:/refuses la localisation|marche quand même/.test(o.page),finalite:/confirmer le chantier et les trajets/.test(o.page),bundle:o.bundle}));
C.r1=o.page.length>200&&!/refuses la localisation|marche quand même/.test(o.page)&&/confirmer le chantier et les trajets/.test(o.page)&&/Jamais de suivi en continu/.test(o.page)&&!o.bundle.refus&&!o.bundle.quandMeme;

// ── r2) double toucher
o=await page.evaluate(()=>getComputedStyle(document.documentElement).touchAction);console.log('r2) touch-action :',o);C.r2=o==='manipulation';

// ── r3) demande de congé de Karim, compteur d'heures 42 h (solde arrêté au dimanche 29/11)
await page.evaluate(()=>window.TRACE.rh.testSet('cpth','l:karim',{contrat:35,on:{recup:true,report:true},soldes:{recup:{h:42,at:'2026-11-29'}}}));
await goRh('abs');await demNew();await wait(400);
o={labels:await page.evaluate(()=>[...document.querySelectorAll('#modal.show label.f')].map(l=>l.textContent.replace(/\s+/g,' ').trim())),
  types:await page.evaluate(()=>[...document.querySelectorAll('#dm-type option')].map(x=>x.value+':'+x.textContent)),note:await page.evaluate(()=>!!document.getElementById('dm-note'))};
await set('#dm-du','2026-12-21');await set('#dm-au','2026-12-25');await wait(150);
o.j=await page.$eval('#dm-j',e=>e.value);o.sum=await page.$eval('#dm-sum',e=>e.textContent.replace(/\s+/g,' '));o.sold0=await page.$eval('#dm-sold',e=>e.textContent.replace(/\s+/g,' '));
await set('#dm-cpt','2.5');await wait(100);o.sold1=await page.$eval('#dm-sold',e=>e.textContent.replace(/\s+/g,' '));
await set('#dm-cpt','4');await set('#dm-j','7');await wait(100);o.sold2=await page.$eval('#dm-sold',e=>e.textContent.replace(/\s+/g,' '));
await set('#dm-j','4');await set('#dm-cpt','2.5');await wait(100);
await sign('dm-pad');await page.click('#dm-ok');await wait(600);
o.dem=await page.evaluate(()=>{const d=window.TRACE.rh.dem().find(r=>r.t==='dem'&&r.p==='l:karim'&&r.du==='2026-12-21');return d?{type:d.type,au:d.au,jours:d.jours,jCpt:d.jCpt,note:d.note,statut:d.statut}:null;});
console.log('r3) demande de congé :',J(o));
C.r3=o.labels.includes('Du (inclus)')&&o.labels.includes('Au (inclus)')&&!o.labels.some(t=>/Message pour/.test(t))&&!o.note&&o.types.includes('pat:Congé paternité')&&o.types.includes('mat:Congé maternité')&&!o.types.some(t=>/^evt:/.test(t))
  &&o.j==='4'&&/Du lundi 21 décembre \(inclus\) au vendredi 25 décembre \(inclus\) : 4 jours ouvrés · férié déduit : vendredi 25 décembre/.test(o.sum)
  &&/Ton compteur d'heures : 42 h ≈ 6 j de congé/.test(o.sold0)&&/1 jour = 7 h, contrat 35 h/.test(o.sold0)&&/Congés payés : ton solde est sur ta fiche de paie/.test(o.sold0)
  &&/ta demande en prend 2,5 j = 17 h 30 : il resterait 24 h 30 ≈ 3,5 j/.test(o.sold1)&&/ta demande en prend 4 j = 28 h : il resterait 14 h ≈ 2 j/.test(o.sold2)&&!/⚠/.test(o.sold2)
  &&!!o.dem&&o.dem.type==='cp'&&o.dem.au==='2026-12-25'&&o.dem.jours===4&&o.dem.jCpt===2.5&&o.dem.note===''&&o.dem.statut==='demande';
/* trop sur le compteur : 8 j demandés sur un compteur de 42 h (6 j) */
await demNew();await wait(400);await set('#dm-du','2027-01-04');await set('#dm-au','2027-01-13');await set('#dm-cpt','8');await wait(120);
o.trop=await page.$eval('#dm-sold',e=>e.textContent.replace(/\s+/g,' '));await page.selectOption('#dm-type','rec');await wait(120);o.rec=await page.$eval('#dm-sold',e=>e.textContent.replace(/\s+/g,' '));await closeM();await wait(300);
console.log('    trop sur le compteur :',J({trop:o.trop,rec:o.rec}));
C.r3=C.r3&&/⚠ ta demande prend 8 j = 56 h : 14 h de plus que ton compteur/.test(o.trop)&&/⚠ ta demande prend 8 j = 56 h/.test(o.rec)&&!/fiche de paie/.test(o.rec);

// ── r4) planning de la semaine : Karim absent mer. 02 et jeu. 03 (congé accordé)
await page.evaluate(()=>{const T=window.TRACE;T.rh.testSet('rhabs','l:karim|abs0312',{p:'l:karim',pKey:'l:karim',type:'cp',du:'2026-12-02',au:'2026-12-03',jours:2,at:new Date().toISOString(),by:'test'});T.espace.savePlanning('2026-W49',{'l:karim':null});});
await as('ethan');
await page.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const T=window.TRACE;document.getElementById('htHome').click();T.renderHome();document.getElementById('htExpl').click();await w(300);const r=[...document.querySelectorAll('#eq-app .ac-row')].find(x=>/Planning de la semaine/.test(x.textContent));if(r)r.click();await w(500);
  const s=document.querySelector('#eq-app select[data-chg="plSect"]');if(s){s.value='';s.dispatchEvent(new Event('change',{bubbles:true}));await w(400);}});
o={carte:await page.evaluate(()=>{const c=document.getElementById('pi-abs');if(!c)return null;const r=c.querySelector('[data-pabs="l:karim"]');return {titre:c.querySelector('h3').textContent.replace(/\s+/g,' '),karim:r?r.textContent.replace(/\s+/g,' '):null};}),
  puce:await page.evaluate(()=>{const b=document.querySelector('#eq-app .pi-tray [data-v="who|l:karim"]');return b?b.textContent.replace(/\s+/g,' '):null;}),
  sum:await page.evaluate(()=>(document.querySelector('#eq-app .pi-sum')||{}).textContent||''),leg:await page.evaluate(()=>/absent/.test((document.querySelector('#eq-app .pi-leg')||{}).textContent||''))};
await page.evaluate(()=>{const b=document.querySelector('#eq-app .pi-tray [data-v="who|l:karim"]');if(b)b.click();});await wait(350);
await page.evaluate(()=>{const b=document.querySelector('#eq-app #pi-panel [data-act="pi"][data-v^="site|"]');if(b)b.click();});await wait(350);
o.jours=await page.evaluate(()=>[...document.querySelectorAll('#eq-app #pi-panel [data-v^="day|"]')].map(b=>b.dataset.v.slice(4)+(b.classList.contains('active')?'✓':'·')+' '+(b.querySelector('small')||{}).textContent));
await page.evaluate(()=>{const b=document.querySelector('#eq-app #pi-panel [data-v="close|"]');if(b)b.click();});await wait(300);
await page.evaluate(()=>{const b=document.querySelector('#eq-app [data-act="plvue"][data-v="grille"]');if(b)b.click();});await wait(400);
o.grille=await page.evaluate(()=>{const tr=document.querySelector('#eq-app table.pg tr[data-pgp="l:karim"]');return tr?[...tr.querySelectorAll('td')].map(td=>td.textContent.replace(/\s+/g,' ').trim()):null;});
o.carteGrille=await page.evaluate(()=>!!document.getElementById('pi-abs'));
await page.evaluate(()=>{const b=document.querySelector('#eq-app [data-act="plvue"][data-v="chantiers"]');if(b)b.click();});await wait(300);
console.log('r4) planning :',J(o));
C.r4=!!o.carte&&/Absents cette semaine/.test(o.carte.titre)&&!!o.carte.karim&&/Congés payés : mer\., jeu\./.test(o.carte.karim)&&!!o.puce&&/libre lun\., mar\., ven\. · 🏖 absent mer\., jeu\./.test(o.puce)&&/🏖 1 absent/.test(o.sum)&&o.leg
  &&o.jours.length===5&&/^2026-12-02· 🏖 absent$/.test(o.jours[2])&&/^2026-12-03· 🏖 absent$/.test(o.jours[3])&&/^2026-11-30✓/.test(o.jours[0])&&/^2026-12-04✓/.test(o.jours[4])
  &&!!o.grille&&o.grille.length===5&&/🏖 absent/.test(o.grille[2])&&/🏖 absent/.test(o.grille[3])&&!/absent/.test(o.grille[0])&&o.carteGrille;

// ── r5) Production par équipe : la légende de « Soud./h »
o=await page.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const T=window.TRACE;document.getElementById('htHome').click();T.renderHome();document.getElementById('htExpl').click();await w(300);const b=document.querySelector('#eq-app [data-v="prodEq"]');if(b)b.click();await w(600);const l=document.querySelector('#eq-app .pe-leg');return l?l.textContent.replace(/\s+/g,' '):null;});
console.log('r5) légende :',o);C.r5=!!o&&/« Soud\.\/h » = soudures faites ÷ heures pointées/.test(o);

// ── r6) correction : deux chantiers dans la journée
C.r6=/＋ Il a changé de chantier dans la journée : ajoute le trajet entre les deux/.test(html) /* 04/12 (Ethan : « pas super clair ») : libellé reformulé */&&!/Ajouter un trajet dans la journée \(il ne l'a pas pointé\)/.test(html);console.log('r6) libellé de la correction :',C.r6);

// ── r7) nouvelle version
o={build:await page.evaluate(()=>window.__traceMaj&&window.__traceMaj.build)};
VJ='09/12/2026 · abc123';o.c1=await page.evaluate(async()=>{window.__traceMaj.reset();return await window.__traceMaj.check(true);});await wait(200);
o.bar=await page.evaluate(()=>{const b=document.getElementById('maj-bar');if(!b)return null;const r=b.getBoundingClientRect();return {t:b.textContent.replace(/\s+/g,' '),top:Math.round(r.top),w:Math.round(r.width),vis:getComputedStyle(b).display!=='none'};});
await page.click('#maj-x');await wait(150);o.ferme=await page.evaluate(()=>!document.getElementById('maj-bar'));
VJ=o.build;o.c2=await page.evaluate(async()=>{window.__traceMaj.reset();return await window.__traceMaj.check(true);});o.bar2=await page.evaluate(()=>!!document.getElementById('maj-bar'));
VJ='09/12/2026 · abc123';o.c3=await page.evaluate(async()=>{window.__traceMaj.reset();return await window.__traceMaj.check(true);});await wait(150);
await Promise.all([page.waitForNavigation({timeout:20000}).catch(()=>null),page.click('#maj-go')]);await wait(1500);
o.apres=await page.evaluate(async()=>{let s='';try{s=sessionStorage.getItem('trace:majv')||'';}catch(e){}if(!window.__traceMaj)return {s,r:'absent'};window.__traceMaj.reset();return {s,r:await window.__traceMaj.check(true),bar:!!document.getElementById('maj-bar')};});
VJ=null;
console.log('r7) nouvelle version :',J(o));
C.r7=!!o.build&&o.build!=='dev'&&o.c1==='nouvelle'&&!!o.bar&&/Nouvelle version de Tracé 09\/12\/2026 · abc123\s*Mettre à jour/.test(o.bar.t)&&o.bar.vis&&o.bar.top>=0&&o.ferme&&o.c2==='a-jour'&&!o.bar2&&o.c3==='nouvelle'
  &&o.apres.s==='09/12/2026 · abc123'&&o.apres.r==='deja'&&o.apres.bar===false;

// ── r8) console
console.log('r8) console :',J(logs));C.r8=!logs.length;
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
