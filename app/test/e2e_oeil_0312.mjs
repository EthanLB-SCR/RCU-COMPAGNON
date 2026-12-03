// e2e_oeil_0312.mjs — 03/12/2026 (Ethan, capture du plan : « c'est encombré ici entre vouloir fermer le menu œil, la bulle du Claude dans l'appli »).
// Chantier FICTIF créé par le traceur, aucun réseau extérieur.
//  o1  PC 1530 × 642 (portable à 125 %) : panneau 👁 ouvert → il ne couvre plus la colonne ◎ 👁 📅 + − ⌂ (👁 cliquable : c'est bien lui sous le doigt),
//      la bulle 💬 est effacée ; panneau défilé jusqu'en bas → son ✕ est toujours visible et le referme ; la bulle revient
//  o2  👁 rouvre, 👁 referme ; Échap referme ; un toucher sur le plan referme (comme avant)
//  o3  bulle 💬 panneaux fermés : au-dessus de la colonne de boutons, sans la toucher, toujours dans l'écran
//  o4  panneau 📅 : ✕ en haut, il referme le panneau ; la bulle est effacée pendant qu'il est ouvert
//  o5  téléphone 390 × 844 : panneau 👁 dans l'écran, à gauche de la colonne, pastilles sur deux colonnes ≥ 40 px, ✕ visible après défilement ; bulle au-dessus
//      de la colonne ; console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const C={};const logs=[];const J=x=>JSON.stringify(x);
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNwaGgAAAHMAOFXDKBOAAAAAElFTkSuQmCC','base64');
async function mk(vp,large){const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:1});const page=await ctx.newPage();
  await page.route(/data\.geopf\.fr\/wmts/,r=>r.fulfill({body:PNG,contentType:'image/png'}));
  page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|geopf/i.test(m.text()))logs.push(m.text().slice(0,200));});
  page.on('dialog',d=>d.accept().catch(()=>{}));
  await page.goto(BASE+'/traceur.html');await page.waitForTimeout(500);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(500);
  await page.evaluate(()=>{const S=window.MAQ.state;S.lines=[{id:'L1',name:'Feeder',dn:100,bar:12,pts:[[10,50],[70,50],[70,80]],specials:[{id:'v1',type:'valve',m:22}],parent:null}];S.seq=2;window.MAQ.setMode('select');window.MAQ.rebuild();});
  if(large)await page.evaluate(()=>localStorage.setItem('trace:wide','1')); /* affichage large (PC d'Ethan) */
  await page.click('#bSave');await page.waitForTimeout(200);await page.fill('#svName','Encombrement test');await page.click('#svOk');await page.waitForTimeout(800);
  await page.click('#svGo');await page.waitForTimeout(1500);await page.selectOption('#roleSel','karim');await page.waitForTimeout(400);
  await page.evaluate(()=>window.TRACE.centerOn(40,50,25));await page.waitForTimeout(300);return {ctx,page};}
// ce qui est sous le centre d'un élément (est-il caché par autre chose ?)
const dessus=(page,sel)=>page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return 'absent';const r=e.getBoundingClientRect();if(!r.width)return 'invisible';const x=r.left+r.width/2,y=r.top+r.height/2;const h=document.elementFromPoint(x,y);return h===e||e.contains(h)?'libre':(h&&(h.id||h.className||h.tagName))+'';},sel);
const geo=page=>page.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.width?{l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom)}:null;};
  const ia=document.getElementById('ia-root');return {disp:R('#disp'),act:R('#actPanel'),zc:R('.zoomctl'),ia:R('#ia-root'),iaVis:!!ia&&getComputedStyle(ia).display!=='none'&&!ia.hidden,W:innerWidth,H:innerHeight,open:document.getElementById('disp').classList.contains('show')};});
const inter=(a,b)=>!!a&&!!b&&a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b;
let {ctx,page}=await mk({width:1530,height:642},true);let o={};
/* o1 */
await page.click('.zoomctl [data-z="eye"]');await page.waitForTimeout(250);o.g=await geo(page);o.oeil=await dessus(page,'.zoomctl [data-z="eye"]');o.gps=await dessus(page,'.zoomctl [data-z="gps"]');
await page.evaluate(()=>{const d=document.getElementById('disp');d.scrollTop=d.scrollHeight;});await page.waitForTimeout(150);o.scroll=await page.evaluate(()=>document.getElementById('disp').scrollTop);
o.croix=await dessus(page,'#disp [data-dclose]');await page.click('#disp [data-dclose]');await page.waitForTimeout(200);o.apres=await geo(page);
console.log('o1 PC, panneau 👁 :',J(o));
C.o1=o.g.open&&o.g.disp.r<=o.g.zc.l-2&&!inter(o.g.disp,o.g.zc)&&o.oeil==='libre'&&o.gps==='libre'&&!o.g.iaVis&&o.scroll>0&&o.croix==='libre'&&!o.apres.open&&o.apres.iaVis;
/* o2 */
o={};await page.click('.zoomctl [data-z="eye"]');await page.waitForTimeout(200);o.a=(await geo(page)).open;await page.click('.zoomctl [data-z="eye"]');await page.waitForTimeout(200);o.b=(await geo(page)).open;
await page.click('.zoomctl [data-z="eye"]');await page.waitForTimeout(200);await page.keyboard.press('Escape');await page.waitForTimeout(200);o.c=(await geo(page)).open;
await page.click('.zoomctl [data-z="eye"]');await page.waitForTimeout(200);
const libre=await page.evaluate(()=>{const d=document.getElementById('disp').getBoundingClientRect();const cv=document.getElementById('canvas').getBoundingClientRect();
  for(let y=Math.round(cv.top+40);y<cv.bottom-60;y+=6)for(let x=Math.round(cv.left+30);x<d.left-20;x+=40){const el=document.elementFromPoint(x,y);if(el&&el.closest('#canvas')&&!el.closest('.disp,.zoomctl,.legend,button,.weld,g[data-id],text'))return {x,y};}return null;});
if(libre)await page.mouse.click(libre.x,libre.y);await page.waitForTimeout(250);o.d=(await geo(page)).open;o.libre=libre;
console.log('o2 ouvrir / fermer :',J(o));
C.o2=o.a&&!o.b&&!o.c&&!o.d;
/* o3 */
o=await geo(page);o.btn=await dessus(page,'#ia-btn');console.log('o3 bulle, panneaux fermés :',J(o));
C.o3=o.iaVis&&o.ia&&o.zc.r>o.W-90&&o.ia.b<=o.zc.t-4&&!inter(o.ia,o.zc)&&o.ia.t>=0&&o.ia.b<=o.H&&o.btn==='libre';
/* o4 */
o={};await page.click('.zoomctl [data-z="act"]');await page.waitForTimeout(250);o.g=await geo(page);o.croix=await dessus(page,'#actPanel [data-aclose]');
await page.click('#actPanel [data-actpre="week"]');await page.waitForTimeout(250);await page.click('#actPanel [data-aclose]');await page.waitForTimeout(250);
o.ferme=await page.evaluate(()=>!document.getElementById('actPanel').classList.contains('show'));o.btnOn=await page.evaluate(()=>document.querySelector('.zoomctl [data-z=act]').classList.contains('on'));o.ia=(await geo(page)).iaVis;
console.log('o4 panneau 📅 :',J(o));
C.o4=o.g.act&&!inter(o.g.act,o.g.zc)&&!o.g.iaVis&&o.croix==='libre'&&o.ferme&&o.btnOn&&o.ia;
await ctx.close();
/* o5 */
({ctx,page}=await mk({width:390,height:844}));o={};
await page.click('.zoomctl [data-z="eye"]');await page.waitForTimeout(250);o.g=await geo(page);o.oeil=await dessus(page,'.zoomctl [data-z="eye"]');
o.chips=await page.evaluate(()=>{const ch=[...document.querySelectorAll('#disp label.dchip')].map(l=>l.getBoundingClientRect());return {minH:Math.round(Math.min(...ch.map(x=>x.height))),cols:new Set(ch.slice(0,6).map(x=>Math.round(x.left))).size};});
o.noHScroll=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
await page.evaluate(()=>{const d=document.getElementById('disp');d.scrollTop=d.scrollHeight;});await page.waitForTimeout(150);o.croix=await dessus(page,'#disp [data-dclose]');
await page.click('#disp [data-dclose]');await page.waitForTimeout(250);o.apres=await geo(page);
console.log('o5 téléphone :',J(o),'console :',J(logs));
C.o5=o.g.disp.l>=0&&o.g.disp.r<=o.g.zc.l-2&&o.oeil==='libre'&&o.chips.minH>=40&&o.chips.cols===2&&o.noHScroll&&!o.g.iaVis&&o.croix==='libre'&&!o.apres.open&&o.apres.iaVis&&o.apres.ia.b<=o.apres.zc.t-4&&!logs.length;
await ctx.close();
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
