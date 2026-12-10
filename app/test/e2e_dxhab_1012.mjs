// e2e_dxhab_1012.mjs — 10/12/2026 (Ethan, Word du 09/12 soir, L21) — Dossier du chantier : personnes, chantier, habilitations et justificatifs FICTIFS.
//  h1  pièces obligatoires : DT / DICT, PPSPS, « Habilitations / procédures (QMOS, DMOS…) », plans d'exé (4) ; la voirie est une pièce utile (hors compteur)
//  h2  « 🎖 Qualifications soudeurs / manchonneurs · habilitations des personnes pointées » : les 2 personnes pointées sur CE chantier (pas celle pointée ailleurs),
//      leurs habilitations (libellé, échéance, 📎), jours pointés
//  h3  « ⤓ Dossier des habilitations » : la liste à cocher (toutes cochées), on en décoche une → le zip ne contient que l'autre : tableau HTML + son justificatif
//  h4  console propre
import { chromium } from 'playwright';
import { unzipSync, strFromU8 } from 'fflate';
import fs from 'fs';
const BASE=process.env.BASE||'http://localhost:8765';const J=x=>JSON.stringify(x);const C={};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|geopf|open-meteo|geo\.api|WebSocket/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
await page.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.href)&&/^https?:/.test(u.href),r=>r.fulfill({status:204,body:''}));
const W=ms=>page.waitForTimeout(ms);
await page.goto(BASE+'/index.html');await W(500);
await page.evaluate(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});
await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await W(1500);{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await W(600);}
await page.evaluate(()=>{const T=window.TRACE;T.state.userId='ethan';T.renderHome();});await W(400);
/* un chantier de démo, deux personnes pointées dessus, une ailleurs ; habilitations fictives (un justificatif PDF fictif) */
const PDF='data:application/pdf;base64,'+Buffer.from('%PDF-1.4\n% justificatif fictif\n%%EOF\n').toString('base64');
const set=await page.evaluate(PDF=>{const T=window.TRACE;const sid=Object.keys(T.sites).find(k=>k!=='__vide'&&T.sites[k]&&T.sites[k].lines);const other=Object.keys(T.sites).find(k=>k!=='__vide'&&k!==sid&&T.sites[k]&&T.sites[k].lines)||'autre_fictif';
  const st=T.espace.state();const P=st.people;const ids=['l:karim','l:julien','l:sophie'];const d='2026-12-08';
  P['l:karim']=Object.assign({},P['l:karim']||{},{habs:[{type:'qs141',date:'2025-03-01',fin:'2027-03-01',ref:'QS fictive 141',fileName:'qs141_karim.pdf',fileData:PDF},{type:'aipr',date:'2024-01-10',fin:'2029-01-10',ref:'AIPR fictive'}]});
  P['l:julien']=Object.assign({},P['l:julien']||{},{habs:[{type:'manchonnage',date:'2025-06-01',fin:'',ref:'Manchonnage fictif'}]});
  st.pointages.push({p:'l:karim',d,site:sid,status:'declare',events:[{t:'start',at:d+'T07:30'},{t:'end',at:d+'T16:30'}],val:[]});
  st.pointages.push({p:'l:julien',d,site:sid,status:'declare',events:[{t:'start',at:d+'T07:30'},{t:'end',at:d+'T16:30'}],val:[]});
  st.pointages.push({p:'l:sophie',d,site:other,status:'declare',events:[{t:'start',at:d+'T07:30'},{t:'end',at:d+'T16:30'}],val:[]});
  T.espace.invalidate();const H=T.espace.habsChantier(sid);return {sid,H:H.map(x=>({id:x.id,nom:x.nom,j:x.jours,h:x.habs.map(h=>h.type+(h.hasFile?'📎':''))}))};},PDF);
console.log('pointés :',J(set));
await page.evaluate(async sid=>{const T=window.TRACE;await T.openSiteFromHome(sid);},set.sid);await W(1500);
await page.evaluate(()=>{const T=window.TRACE;T.state.tab='admin';T.renderAll();});await W(800);
const h1=await page.evaluate(()=>{const r=[...document.querySelectorAll('#admin .dx-list [data-dxman]')].map(b=>b.dataset.dxman);const tx=(document.getElementById('admin')||{}).textContent||'';return {r,qmos:/Habilitations \/ procédures \(QMOS, DMOS…\)/.test(tx),cnt:(document.querySelector('#admin .dx-n')||{}).textContent||''};});
const h2=await page.evaluate(()=>{const s=document.querySelector('#admin .dx-habs');return s?{n:s.querySelectorAll('.dx-hp').length,t:s.textContent.replace(/\s+/g,' ').slice(0,400),btn:!!s.querySelector('#dx-habs-dl')}:null;});
console.log('h1/h2 :',J({h1,h2}));
C.h1=J(h1.r.slice(0,4))===J(['dt','ppsps','habil','exe'])&&h1.r.includes('voirie')&&h1.r.indexOf('voirie')>3&&h1.qmos&&/\/4/.test(h1.cnt);
C.h2=set.H.length===2&&set.H.every(x=>x.j===1)&&!set.H.some(x=>x.id==='l:sophie')&&!!h2&&h2.n===2&&/QS 141 TIG/.test(h2.t)&&/📎/.test(h2.t)&&/Techniques de manchonnage/.test(h2.t)&&h2.btn;
/* h3 — téléchargement en décochant une personne */
await page.evaluate(()=>document.getElementById('dx-habs-dl').click());await W(300);
const m=await page.evaluate(()=>[...document.querySelectorAll('#modal [data-dxh]')].map(c=>({id:c.dataset.dxh,on:c.checked})));
await page.evaluate(()=>{const c=document.querySelector('#modal [data-dxh="l:julien"]');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});await W(150);
const go=await page.evaluate(()=>document.getElementById('dxh-go').textContent);
const [dl]=await Promise.all([page.waitForEvent('download',{timeout:8000}).catch(()=>null),page.evaluate(()=>document.getElementById('dxh-go').click())]);
let z=null;if(dl){const p=await dl.path();const u=unzipSync(new Uint8Array(fs.readFileSync(p)));const names=Object.keys(u);const html=names.find(n=>/\.html$/.test(n));z={name:dl.suggestedFilename(),names,html:html?strFromU8(u[html]).replace(/\s+/g,' ').slice(0,900):'',pdf:names.filter(n=>/\.pdf$/.test(n)).map(n=>strFromU8(u[n]).slice(0,12))};}
console.log('h3 zip :',J({m,go,z}));
C.h3=m.length===2&&m.every(x=>x.on)&&/1 personne/.test(go)&&!!z&&/^Habilitations_.*\.zip$/.test(z.name)&&z.names.length===2&&/QS 141 TIG/.test(z.html)&&!/manchonnage/i.test(z.html)&&z.pdf.length===1&&/^%PDF-1\.4/.test(z.pdf[0]);
console.log('console :',J(logs));C.h4=!logs.length;
const ko=Object.entries(C).filter(([k,v])=>!v).map(([k])=>k);console.log(J(C));console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();
