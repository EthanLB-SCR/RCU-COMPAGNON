// SECTEUR SUD-OUEST = « SO » (18/12 soir, Ethan : « sud ouest c'est SO pas W ») — données FICTIVES.
// s1 numéro proposé selon le secteur (SO / O / S) · s2 création d'un SO, secteur gardé · s3 saisie : 2 lettres acceptées, numéro mal formé refusé
// s4 numéros sans secteur : SO → Sud-Ouest, S → Sud, ancien W → Sud-Ouest (filtres) · s5 sous-affaire d'un SO reconnue · s6 aucune erreur
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:430,height:900}});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept('TS1').catch(()=>{}));
const C={};const wait=ms=>page.waitForTimeout(ms);
await page.goto(BASE+'/index.html');await wait(600);await page.evaluate(()=>{localStorage.clear();});await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await wait(1200);
const skip=async()=>{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await wait(700);};await skip();
const chg=async(sel,val)=>page.evaluate(([s,v])=>{const el=document.querySelector(s);el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('input',{bubbles:true}));},[sel,val]);
const d=new Date();const yymm=String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0');

// ── s1 : Commerce → ➕ Affaire → secteur → numéro proposé
await page.evaluate(async()=>{const T=window.TRACE;T.state.userId='ethan';T.renderHome();document.getElementById('htCom').click();await new Promise(x=>setTimeout(x,250));
  document.querySelector('#eq-app [data-act=af][data-v="new|"]').click();await new Promise(x=>setTimeout(x,150));});
const num=async()=>page.evaluate(()=>(document.getElementById('afn-num')||{}).value||'');
const N={};
for(const s of ['sudouest','ouest','sud']){await chg('#afn-sect',s);await wait(80);N[s]=await num();}
const hint=await page.evaluate(()=>{const t=document.getElementById('eq-app').textContent;return /SO Sud-Ouest/.test(t)&&!/W Sud-Ouest/.test(t);});
console.log('s1 numéros proposés :',JSON.stringify(N),'aide SO :',hint);
C.s1=N.sudouest==='SO'+yymm+'-01'&&N.ouest==='O'+yymm+'-01'&&N.sud==='S'+yymm+'-01'&&hint;

// ── s2 : création avec le numéro SO proposé
await chg('#afn-sect','sudouest');await wait(80);
let out=await page.evaluate(async()=>{const g=id=>document.getElementById(id);g('afn-nom').value='Réseau fictif Sud-Ouest';g('afn-client').value='CLIENT TEST';g('afn-ville').value='Villefictive';g('afn-cp').value='33000';g('afn-etat').value='devis';
  const n=g('afn-num').value;document.querySelector('#eq-app [data-act=af][data-v="create|"]').click();await new Promise(x=>setTimeout(x,250));
  const a=window.TRACE.affaires.get(n)||{};return {n,exists:!!a.num,secteur:a.secteur,fiche:((document.querySelector('#eq-app .af-num')||{}).textContent||'').trim().slice(0,40)};});
console.log('s2 création :',JSON.stringify(out));
C.s2=out.exists&&out.secteur==='sudouest'&&out.fiche.startsWith(out.n);

// ── s3 : saisie à la main — « SO2612-07 » accepté, « SO26-07 » refusé
out=await page.evaluate(async()=>{const T=window.TRACE;const r={};const back=async()=>{document.getElementById('htCom').click();await new Promise(x=>setTimeout(x,150));const b=document.querySelector('#eq-app [data-act=af][data-v="back|"]');if(b){b.click();await new Promise(x=>setTimeout(x,150));}const sg=document.querySelector('#eq-app [data-act=af][data-v="seg|devis"]');if(sg)sg.click();};
  const mk=async(n)=>{await back();await new Promise(x=>setTimeout(x,200));document.querySelector('#eq-app [data-act=af][data-v="new|"]').click();await new Promise(x=>setTimeout(x,150));
    const g=id=>document.getElementById(id);if(!g('afn-num'))return 'pas de formulaire';g('afn-num').value=n;g('afn-nom').value='Saisie '+n;g('afn-sect').value='sudouest';
    document.querySelector('#eq-app [data-act=af][data-v="create|"]').click();await new Promise(x=>setTimeout(x,250));return !!T.affaires.get(n);};
  r.ok=await mk('SO2612-07');r.bad=await mk('SO26-07');return r;});
console.log('s3 saisie :',JSON.stringify(out));
C.s3=out.ok===true&&out.bad===false;

// ── s4 : numéros SANS secteur (import, anciens) → secteur déduit du code en tête
await page.evaluate(()=>{const T=window.TRACE;
  T.affaires.set('SO2611-03',{num:'SO2611-03',nom:'Sans secteur SO',etat:'en_cours',at:new Date().toISOString()});
  T.affaires.set('S2611-04',{num:'S2611-04',nom:'Sans secteur S',etat:'en_cours',at:new Date().toISOString()});
  T.affaires.set('W2510-02',{num:'W2510-02',nom:'Ancien numéro W',etat:'en_cours',at:new Date().toISOString()});});
out=await page.evaluate(async()=>{const r={};document.getElementById('htCom').click();await new Promise(x=>setTimeout(x,250));{const b=document.querySelector('#eq-app [data-act=af][data-v="back|"]');if(b){b.click();await new Promise(x=>setTimeout(x,150));}}
  const seg=document.querySelector('#eq-app [data-act=af][data-v="seg|cours"]');if(seg)seg.click();await new Promise(x=>setTimeout(x,200));
  const chips=()=>[...document.querySelectorAll('#eq-app .eq-filtres [data-v^="sect|"]')];r.chips=chips().map(b=>b.textContent.trim());
  const rows=()=>[...document.querySelectorAll('#eq-app [data-act=af][data-v^="open|"]')].map(b=>b.dataset.v.slice(5));
  const pick=async k=>{const b=chips().find(x=>x.dataset.v==='sect|'+k);if(!b)return null;b.click();await new Promise(x=>setTimeout(x,200));return rows().sort();};
  r.so=await pick('sudouest');r.sud=await pick('sud');await pick('');return r;});
console.log('s4 filtres :',JSON.stringify(out));
C.s4=out.chips.includes('Sud-Ouest')&&out.chips.includes('Sud')&&Array.isArray(out.so)&&out.so.includes('SO2611-03')&&out.so.includes('W2510-02')&&!out.so.includes('S2611-04')
  &&Array.isArray(out.sud)&&out.sud.includes('S2611-04')&&!out.sud.includes('SO2611-03');

// ── s5 : sous-affaire d'un numéro SO
await page.evaluate(()=>window.TRACE.affaires.set('SO2611-03-TS1',{num:'SO2611-03-TS1',nom:'TS fictif',etat:'en_cours',at:new Date().toISOString()}));
out=await page.evaluate(async()=>{document.getElementById('htCom').click();await new Promise(x=>setTimeout(x,200));{const b=document.querySelector('#eq-app [data-act=af][data-v="back|"]');if(b){b.click();await new Promise(x=>setTimeout(x,150));}}const seg=document.querySelector('#eq-app [data-act=af][data-v="seg|cours"]');if(seg)seg.click();await new Promise(x=>setTimeout(x,200));
  const b=document.querySelector('#eq-app [data-act=af][data-v="open|SO2611-03-TS1"]');if(!b)return {err:'ligne absente'};b.click();await new Promise(x=>setTimeout(x,250));
  const t=((document.querySelector('#eq-app .af-head')||{}).textContent||'').replace(/\s+/g,' ');return {sub:/sous-affaire de\s*SO2611-03/.test(t),t:t.slice(0,120)};});
console.log('s5 sous-affaire :',JSON.stringify(out));
C.s5=out.sub===true;

C.s6=logs.length===0;if(logs.length)console.log('erreurs :',logs.slice(0,5));
console.log(JSON.stringify(C));
await browser.close();
process.exit(Object.values(C).every(Boolean)?0:1);
