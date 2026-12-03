// e2e_trac_clavier_0312.mjs — 03/12/2026 : raccourcis clavier du traceur (réseau FICTIF, aucun réseau extérieur)
//  k1  T / S / A changent d'outil (Tracer / Sélection / Pièce), le bouton actif suit
//  k2  Ctrl+A ne passe plus en « Pièce » ; Ctrl+S ouvre « Enregistrer » sans changer d'outil (au lieu de la boîte « enregistrer la page » du navigateur)
//  k3  des lettres tapées dans un champ (nom du chantier) ne changent pas d'outil
//  k4  les touches sont écrites : infobulles Tracer (T), Sélection (S), Pièce (A), Enregistrer (Ctrl+S) ; ligne « clavier » de la légende, cachée légende repliée
//  k5  G (aimant d'angle) et Échap marchent toujours ; console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const C={};const logs=[];const J=x=>JSON.stringify(x);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1400,height:900},deviceScaleFactor:1});const page=await ctx.newPage();const wait=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|ign\.fr|tile|nominatim/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.dismiss().catch(()=>{}));
await page.route(u=>/geopf|ign\.fr|tile\.openstreetmap|arcgis|nominatim|geo\.api/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await page.goto(BASE+'/traceur.html');await wait(300);await page.evaluate(()=>{try{localStorage.clear();}catch(e){}});await page.reload();await wait(900);
await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();const M=window.MAQ;M.state.lines=[{id:'L1',name:'Feeder fictif',dn:150,bar:12,pts:[[0,0],[80,-6],[150,-6]],specials:[],parent:null}];M.state.seq=2;M.setMode('select');M.rebuild();});
await page.evaluate(()=>{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();});
const etat=()=>page.evaluate(()=>({mode:window.MAQ.state.mode,on:['mTrace','mSelect','mAdd'].filter(id=>document.getElementById(id).classList.contains('on')),modal:!!document.querySelector('#svOk')&&document.querySelector('#svOk').offsetParent!==null}));
let o={};
/* k1 */
await page.keyboard.press('t');o.t=await etat();await page.keyboard.press('Escape');await page.keyboard.press('a');o.a=await etat();await page.keyboard.press('s');o.s=await etat();
console.log('k1 T / A / S :',J(o));
C.k1=o.t.mode==='trace'&&o.t.on.join()==='mTrace'&&o.a.mode==='add'&&o.a.on.join()==='mAdd'&&o.s.mode==='select'&&o.s.on.join()==='mSelect';
/* k2 */
o={};await page.keyboard.press('Control+a');o.ctrlA=await etat();await page.keyboard.press('Control+s');await wait(300);o.ctrlS=await etat();
console.log('k2 Ctrl+A / Ctrl+S :',J(o));
C.k2=o.ctrlA.mode==='select'&&!o.ctrlA.modal&&o.ctrlS.mode==='select'&&o.ctrlS.modal;
/* k3 */
o={};await page.click('#svName');await page.keyboard.type('tas');o.val=await page.inputValue('#svName');o.e=await etat();await page.click('#svCancel');await wait(200);o.ferme=!(await etat()).modal;
console.log('k3 lettres dans un champ :',J(o));
C.k3=/tas$/.test(o.val)&&o.e.mode==='select'&&o.ferme;
/* k4 */
o=await page.evaluate(()=>{const t=id=>document.getElementById(id).title;const L=document.querySelector('main .legend');const sp=[...L.querySelectorAll(':scope > span')].find(s=>/^clavier :/.test(s.textContent.trim()));
  return {tT:/touche T/.test(t('mTrace')),tS:/touche S/.test(t('mSelect')),tA:/touche A/.test(t('mAdd')),tSave:/Ctrl\+S/.test(t('bSave')),ligne:!!sp,txt:sp?sp.textContent.trim().slice(0,60):'',plie:L.classList.contains('fold'),visPlie:!!sp&&getComputedStyle(sp).display!=='none'};});
await page.click('main .legTog');await wait(200);o.visOuvert=await page.evaluate(()=>{const sp=[...document.querySelectorAll('main .legend > span')].find(s=>/^clavier :/.test(s.textContent.trim()));if(!sp)return false;const r=sp.getBoundingClientRect();return getComputedStyle(sp).display!=='none'&&r.width>0&&r.height>0;});
console.log('k4 touches écrites :',J(o));
C.k4=o.tT&&o.tS&&o.tA&&o.tSave&&o.ligne&&o.plie&&!o.visPlie&&o.visOuvert;
/* k5 */
o={};o.g0=await page.evaluate(()=>window.MAQ.state.snap);await page.keyboard.press('g');o.g1=await page.evaluate(()=>window.MAQ.state.snap);await page.keyboard.press('g');o.g2=await page.evaluate(()=>window.MAQ.state.snap);
await page.keyboard.press('t');await page.keyboard.press('Escape');o.esc=(await etat()).mode;
console.log('k5 G / Échap :',J(o),'console :',J(logs));
C.k5=o.g0!==o.g1&&o.g2===o.g0&&o.esc==='select'&&!logs.length;
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
