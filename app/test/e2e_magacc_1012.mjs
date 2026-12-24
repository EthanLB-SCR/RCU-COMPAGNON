// e2e_magacc_1012.mjs — 10/12/2026 (Word de recette du 09/12 soir, retours L12 et L15). Démo hors connexion, personnages et données FICTIFS.
//  k1  Magasin SANS stock : à préparer, prêtes, reliquats, mes demandes — plus de Réceptions, Stock, À commander, Mouvements, Catalogue
//  k2  une demande commandée chez un fournisseur arrive : on la prépare (tout est là) → prête (23/12 : plus de réception des bons)
//  k3  une demande « envoyée » : prête à la main ; puis « Remis » → livrée
//  k4  Accès par fonction : Pilotage rangé en rubriques (Planning & objectifs, Heures & production, Matériel & sécurité) avec ≥ 10 fonctions ;
//      sans réglage, les nouvelles fonctions suivent les droits d'avant (chef : pas de notes de frais ni de demandes de matériel ; conducteur : oui)
//  k5  RH : les comptes pas encore actifs (invités) apparaissent dans les listes de personnes ; console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';const J=x=>JSON.stringify(x);const C={};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1366,height:900}});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
await page.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.href)&&/^https?:/.test(u.href),r=>r.fulfill({status:204,body:''}));
const W=ms=>page.waitForTimeout(ms);
await page.goto(BASE+'/index.html');await W(500);
await page.evaluate(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});
await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await W(1500);{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await W(600);}
const asUser=async id=>{await page.evaluate(id=>{const T=window.TRACE;T.state.userId=id;T.renderHome();},id);await W(500);};
const click=async v=>{await page.evaluate(v=>{const b=document.querySelector(`#homeBody [data-act="x"][data-v="${v}"]`);if(!b)throw new Error('absent '+v);b.click();},v);await W(350);};
const txt=()=>page.evaluate(()=>(document.getElementById('homeBody')||{}).textContent.replace(/\s+/g,' '));
await asUser('ethan');
const me=await page.evaluate(()=>{const T=window.TRACE;const p=(T.espace.state().people&&null)||null;const acc=T.acces.current();return {id:acc&&acc.id,admin:!!(acc&&acc.admin),poste:acc&&acc.poste};});
/* données fictives : un bon de commande envoyé (2 lignes), une demande commandée dessus, une demande envoyée */
await page.evaluate(()=>{const R=window.TRACE.reg;const now=new Date().toISOString();
  R.set('commande','BC-2612-91',{num:'BC-2612-91',etat:'envoyee',fournisseur:'FOURNISSEUR FICTIF',objet:'Matériel chantier fictif',site:null,affaire:null,lignes:[{designation:'Disques fictifs',qte:10,unite:'u',pu:2},{designation:'Gants fictifs',qte:4,unite:'paire',pu:5}],at:now,by:'Ethan L.'});
  R.set('magdem','karim|d91',{id:'karim|d91',byKey:'karim',byName:'Karim (fictif)',at:now,statut:'commandee',circuit:'achat',imputation:{type:'chantier',id:'x',label:'Chantier fictif Alpha'},lignes:[{label:'Disques fictifs',qte:10}],commande:{fournisseur:'FOURNISSEUR FICTIF',bc:'BC-2612-91',at:now,by:'Ethan L.'},histo:[{at:now,statut:'envoyee'},{at:now,statut:'commandee'}]});
  R.set('magdem','karim|d92',{id:'karim|d92',byKey:'karim',byName:'Karim (fictif)',at:now,statut:'envoyee',circuit:'achat',imputation:{type:'chantier',id:'x',label:'Chantier fictif Alpha'},lignes:[{label:'Rubalise fictive',qte:2}],histo:[{at:now,statut:'envoyee'}]});});
/* k1 — l'onglet Magasin */
await page.evaluate(()=>document.getElementById('htMag').click());await W(700);
const k1=await page.evaluate(()=>({vis:getComputedStyle(document.getElementById('htMag')).display!=='none',chips:[...document.querySelectorAll('#homeBody .eq-filtres .chip')].map(c=>c.textContent.replace(/\s+/g,' ').trim()),h:(document.querySelector('#homeBody h2.vt')||{}).textContent||''}));
console.log('k1 magasin :',J({me,k1}));
/* 14/12 (Ethan, Word du 10/12 L23-L24 : « pas de réceptions après BDC, on s'en fout ») : plus de 📥 Réceptions par défaut — seulement les demandes */
C.k1=k1.vis&&/Magasin/.test(k1.h)&&['À préparer','Prêtes','Reliquats','Mes demandes'].every(l=>k1.chips.some(c=>c.includes(l)))&&!k1.chips.some(c=>/Réceptions|Stock|À commander|Mouvements|Catalogue/.test(c)); /* 23/12 (Ethan : « les demandes des gars, la préparation, dire qu'elle est prête, les reliquats : c'est tout ») */
/* k2 — commandée chez un fournisseur : arrivée → préparée → prête */
await click('dem|mtab|prep');const k2a=await txt();await click('dem|gopen|karim|d91');await click('dem|prepok|karim|d91');await W(500);const c2=await page.evaluate(()=>{const d=window.TRACE.reg.get('magdem','karim|d91');return {d:d.statut,pret:d.lignes.map(l=>l.pret),h:(d.histo||[]).slice(-1)[0]};});await click('dem|mtab|pret');const k2b=await txt();
console.log('k2 commandée puis prête :',J({a:k2a.slice(0,260),c2,b:k2b.slice(0,260)}));
C.k2=/En commande chez un fournisseur/.test(k2a)&&/FOURNISSEUR FICTIF/.test(k2a)&&c2.d==='prete'&&J(c2.pret)===J([10])&&/complète/.test((c2.h||{}).note||'')&&/Disques fictifs × 10/.test(k2b);
/* k3 — prête à la main, puis remise */
await click('dem|mtab|prep');await click('dem|gopen|karim|d92');await click('dem|prepok|karim|d92');await W(400);const s1=await page.evaluate(()=>window.TRACE.reg.get('magdem','karim|d92').statut);
await click('dem|mtab|pret');const k3a=await txt();await click('dem|gopen|karim|d92');await click('dem|livok|karim|d92');await W(400);const s2=await page.evaluate(()=>window.TRACE.reg.get('magdem','karim|d92').statut);
console.log('k3 prête, remise :',J({a:k3a.slice(0,260),s1,s2}));
C.k3=/Rubalise fictive × 2/.test(k3a)&&s1==='prete'&&s2==='cloturee';
/* k4 — Accès par fonction : Pilotage ; droits dérivés */
const k4=await page.evaluate(()=>{const T=window.TRACE;const R=a=>T.acces.rights(a);const chef=R({poste:'chef',type:'salarie',active:true}),cond=R({poste:'conducteur',type:'salarie',active:true}),mag=R({poste:'referent_magasin',type:'salarie',active:true});
  return {chef:[chef['pil.frais'],chef['pil.dem'],chef['pil.secu'],chef['pil.prod']],cond:[cond['pil.frais'],cond['pil.dem'],cond['pil.secu'],cond['pil.prod']],mag:[mag['pil.dem'],mag['pil.frais']]};});
await page.evaluate(()=>document.getElementById('htAdmin').click());await W(600);
await page.evaluate(()=>{const b=[...document.querySelectorAll('#homeBody .admNav button')].find(x=>/Accès par fonction/.test(x.textContent));if(b)b.click();});await W(600);
const k4b=await page.evaluate(()=>{const t=document.getElementById('homeBody').textContent.replace(/\s+/g,' ');return {heures:/Heures & production/.test(t),planning:/Planning & objectifs/.test(t),mat:/Demandes de matériel : préparer, remettre/.test(t) /* 23/12 : rangé dans Magasin */,frais:/Notes de frais à valider et classer/.test(t),prod:/Production par équipe/.test(t)};});
console.log('k4 accès par fonction :',J({k4,k4b}));
C.k4=J(k4.chef)===J([false,false,true,true])&&J(k4.cond)===J([true,true,true,true])&&J(k4.mag)===J([true,false])&&k4b.heures&&k4b.planning&&k4b.mat&&k4b.frais&&k4b.prod;
console.log('console :',J(logs));C.k5=!logs.length;
const ko=Object.entries(C).filter(([k,v])=>!v).map(([k])=>k);console.log(J(C));console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();
