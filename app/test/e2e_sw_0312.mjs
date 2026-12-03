// e2e_sw_0312.mjs — 03/12/2026 (audit rapidité) : service worker (public/sw.js) — l'appli et le traceur s'ouvrent SANS RÉSEAU, version.json n'est jamais pris
// dans la copie de l'appareil, arrêt d'urgence « ?nosw ». Démo hors connexion, données fictives, aucun réseau extérieur.
//  s1  1re visite (trace:swtest = 1, sinon pas de service worker pendant les tests) : sw.js inscrit et actif ; la page suivante est servie par lui
//  s2  appareil hors réseau : index.html se recharge (appli prête : window.TRACE), le traceur aussi (visité une fois avant) ; version.json ne répond pas
//      (pas de copie : le contrôle de version voit toujours le serveur)
//  s3  de retour en ligne : la page vient du serveur (réseau d'abord) ; police et icône servies par la copie de l'appareil
//  s4  « ?nosw » : service worker désinscrit, copies « trace-… » vidées
//  s5  sans trace:swtest (cas des autres tests automatiques) : aucun service worker inscrit
//  s6  console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://127.0.0.1:8798';const C={};const J=x=>JSON.stringify(x);const logs=[];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:390,height:844}});
await ctx.addInitScript(()=>{try{localStorage.setItem('trace:swtest','1');}catch(e){}});
const page=await ctx.newPage();page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|version\.json/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.dismiss().catch(()=>{}));
await ctx.route(/supabase\.co|geopf|open-meteo|geo\.api/,r=>r.abort());
const wait=ms=>page.waitForTimeout(ms);
/* s1 */
await page.goto(BASE+'/index.html');await wait(5500); /* inscription 3 s après le chargement */
let o=await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistrations();await navigator.serviceWorker.ready;return {n:r.length,scope:r[0]&&r[0].scope.replace(location.origin,'')};});
await page.reload();await wait(1500);o.ctrl=await page.evaluate(()=>!!navigator.serviceWorker.controller);
await page.goto(BASE+'/traceur.html');await wait(2000);o.trac=await page.evaluate(()=>!!window.MAQ);
await page.goto(BASE+'/index.html');await wait(1500);
console.log('s1) inscription :',J(o));C.s1=o.n===1&&/\/$/.test(o.scope)&&o.ctrl&&o.trac;
/* s2 */
await ctx.setOffline(true);o={};
await page.reload();await page.waitForFunction(()=>!!window.TRACE,null,{timeout:20000}).catch(()=>{});o.app=await page.evaluate(()=>!!window.TRACE&&!!document.getElementById('app'));
o.ver=await page.evaluate(async()=>{try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});return 'servi '+r.status;}catch(e){return 'échec';}});
await page.goto(BASE+'/traceur.html').catch(e=>{o.err=e.message.slice(0,80);});await wait(1500);o.trac=await page.evaluate(()=>!!window.MAQ).catch(()=>false);
console.log('s2) hors réseau :',J(o));C.s2=o.app&&o.ver==='échec'&&o.trac;
/* s3 */
await ctx.setOffline(false);o={};
const vus=[];page.on('response',r=>{if(/index\.html|fonts\/|icons\//.test(r.url()))vus.push({u:r.url().replace(BASE,''),sw:r.fromServiceWorker(),st:r.status()});});
await page.goto(BASE+'/index.html');await wait(2500);
o.page=vus.find(v=>/index\.html$/.test(v.u));o.cache=await page.evaluate(async()=>{const k=await caches.keys();const c=await caches.open('trace-pages-v1');return {k,pages:(await c.keys()).map(r=>r.url.replace(location.origin,''))};});
o.ic=await page.evaluate(async()=>{const r=await fetch('icons/trace-192.png');return r.ok;});o.icCache=await page.evaluate(async()=>{const c=await caches.open('trace-statique-v1');return (await c.keys()).some(r=>/icons\/trace-192\.png$/.test(r.url));});
console.log('s3) en ligne :',J(o));C.s3=!!o.page&&o.page.st===200&&o.cache.k.includes('trace-pages-v1')&&o.cache.pages.includes('/index.html')&&o.cache.pages.includes('/traceur.html')&&o.ic&&o.icCache;
/* s4 */
await page.goto(BASE+'/index.html?nosw');await wait(2500);
o=await page.evaluate(async()=>({n:(await navigator.serviceWorker.getRegistrations()).length,k:(await caches.keys()).filter(k=>/^trace-/.test(k))}));
console.log('s4) arrêt « ?nosw » :',J(o));C.s4=o.n===0&&!o.k.length;
await ctx.close();
/* s5 */
const ctx2=await browser.newContext({viewport:{width:390,height:844}});const p2=await ctx2.newPage();await ctx2.route(/supabase\.co|geopf|open-meteo|geo\.api/,r=>r.abort());
await p2.goto(BASE+'/index.html');await p2.waitForTimeout(5000);o={n:await p2.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length)};await ctx2.close();
console.log('s5) tests automatiques sans trace:swtest :',J(o));C.s5=o.n===0;
console.log('s6) console :',J(logs));C.s6=!logs.length;
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
