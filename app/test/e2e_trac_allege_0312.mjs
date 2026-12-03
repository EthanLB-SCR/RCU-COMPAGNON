// e2e_trac_allege_0312.mjs — 03/12/2026 : TRACEUR ALLÉGÉ (Ethan : « alléger le traceur quand l'écran n'est pas grand, l'espace de travail prend trop peu de place…
// moderne, ventilé »). Réseau et plan de fond FICTIFS (image générée ici), aucun réseau extérieur.
//  a1  portable 1280 × 608 (15″ à 150 %) : une seule barre d'outils (≤ 60 px), bandeau 48 px, barre d'état ≤ 32 px, dessin ≥ 900 × 460, rien ne déborde en largeur ;
//      tous les identifiants de l'ancienne barre sont toujours là (aucun outil retiré) ; outils avec un nom lisible (icône + petit nom) ; onglets du panneau entiers
//  a2  menu « Fond » : fermé au départ (Vue aérienne invisible) ; « Fond » l'ouvre ; un plan ajouté → « Fond 1 », « Plan actif » et les outils de calage ;
//      « 📏 Échelle » arme l'échelle (mode scale, consigne affichée) et referme le menu ; Échap et un clic sur le dessin le referment ; curseur d'opacité : le menu reste ouvert
//  a3  menu « ⋯ » : JSON de secours (exporter, importer) et « Tout effacer » ; « Tout effacer » demande confirmation (refusée → les lignes restent)
//  a4  panneau de droite : la poignée le replie (le dessin prend toute la largeur), choix gardé au rechargement, la poignée le rouvre ; lien « onglet Fond » du menu → panneau ouvert sur Fond
//  a5  légende : repliée d'office sur ce portable (pastille « Légende »), dépliée au clic, choix gardé au rechargement
//  a6  barre d'état sur une ligne : l'alerte de dilatation en tête, la molette la fait défiler
//  a7  guide pas à pas du traceur : l'étape « Fond de plan » ouvre le menu « Fond » et surligne « Vue aérienne » ; l'étape suivante le referme
//  a8  téléphone 390 × 844 : barre ≤ 200 px, rien ne déborde, boutons ≥ 34 px, dessin ≥ 500 px de haut ; menu « Fond » en feuille dans l'écran
//  a9  grand écran 1920 × 1000 : noms longs (« Tracer une ligne », « Enregistrer dans Tracé »), légende dépliée d'office ; console propre partout
import { chromium } from 'playwright';import zlib from 'zlib';
const BASE=process.env.BASE||'http://localhost:8765';const SHOTS=process.env.SHOTS||'';
const C={};const logs=[];const J=x=>JSON.stringify(x);
function png(w,h){const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++){raw[y*(w*3+1)]=0;for(let x=0;x<w;x++){const q=y*(w*3+1)+1+x*3;const l=(x%40<2||y%40<2);raw[q]=l?160:238;raw[q+1]=l?160:238;raw[q+2]=l?170:242;}}
  const T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;T[n]=c>>>0;}const crc=b=>{let r=0xffffffff;for(const x of b)r=T[(r^x)&0xff]^(r>>>8);return (r^0xffffffff)>>>0;};
  const ch=(ty,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(ty),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]);}
const OLD_IDS=['supplier','serie','dn','bar','prof','mTrace','mSelect','mAdd','mOne','bUndo','bRedo','bgAdd','bAer','bgTools','bgScale','bgEch','bgMove','bgCal2','bgOp','bgShow','bgLayers','bgInfo','bgFit','bgClear','bClear','bSave','bOpenApp','bTuto','bExport','impFile','siteBadge','siteBadge2','zEye','zIn','zOut','zFit','panel','foot','hint','zoominfo','disp','svg'];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
let ctx,page;const wait=ms=>page.waitForTimeout(ms);
async function open(vp,{fresh=true}={}){ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h},deviceScaleFactor:1});page=await ctx.newPage();
  page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));
  page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|ign\.fr|tile|nominatim/i.test(m.text()))logs.push(m.text().slice(0,200));});
  page.on('dialog',d=>d.dismiss().catch(()=>{}));
  await page.route(u=>/geopf|ign\.fr|tile\.openstreetmap|arcgis|nominatim|geo\.api/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await page.goto(BASE+'/traceur.html');await wait(300);
  if(fresh){await page.evaluate(()=>{try{localStorage.clear();}catch(e){}});await page.reload();}
  await wait(900);await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});}
const reseau=()=>page.evaluate(()=>{const M=window.MAQ;M.state.lines=[{id:'L1',name:'Feeder fictif',dn:150,bar:12,pts:[[0,0],[80,-6],[150,-6],[230,30],[300,30]],specials:[],parent:null},
  {id:'L2',name:'Antenne fictive',dn:65,bar:12,pts:[[80,-6],[80,-70]],specials:[],parent:'L1'}];M.state.seq=3;M.setMode('select');M.rebuild();});
const R=s=>page.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),l:Math.round(r.left),t:Math.round(r.top)};},s);
const vis=s=>page.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);let p=e;while(p){const c=getComputedStyle(p);if(c.visibility==='hidden'||c.display==='none'||+c.opacity===0)return false;p=p.parentElement;}return r.width>0&&r.height>0;},s);

/* ── a1 : portable 1280 × 608 ── */
await open({w:1280,h:608});await reseau();await wait(300);
let o={header:await R('header'),band:await R('.tbBand'),foot:await R('footer'),main:await R('main'),docW:await page.evaluate(()=>document.documentElement.scrollWidth)};
o.ids=await page.evaluate(ids=>ids.filter(i=>!document.getElementById(i)),OLD_IDS);
o.noms=await page.evaluate(()=>['mTrace','mSelect','mAdd','mOne','bUndo','bRedo','tbFond','tbPlus','bSave'].map(id=>{const b=document.getElementById(id);const t=(b.innerText||'').trim();return t||b.getAttribute('aria-label')||b.title?'ok':id;}).filter(x=>x!=='ok'));
o.lus=await page.evaluate(()=>['mTrace','mSelect','mAdd','mOne'].map(id=>document.getElementById(id).innerText.replace(/\s+/g,' ').trim()));
o.onglets=await page.evaluate(()=>[...document.querySelectorAll('.tabs button .tl')].map(t=>t.textContent+(t.scrollWidth>t.clientWidth+0.5?' (coupé)':'')));
console.log('a1)',J(o));
C.a1=o.header.h<=60&&o.band.h===48&&o.foot.h<=32&&o.main.w>=900&&o.main.h>=460&&o.docW<=1280&&!o.ids.length&&!o.noms.length&&o.lus.join('|')==='Tracer|Sélection|Pièce|1 côté'
  &&o.onglets.length===7&&!o.onglets.some(t=>/coupé/.test(t));
if(SHOTS)await page.screenshot({path:SHOTS+'/allege_1280.png'});
/* ── a2 : menu « Fond » ── */
o={ferme:!(await vis('#bAer')),btn:await vis('#tbFond')};
await page.click('#tbFond');await wait(200);o.ouvert=await vis('#bAer');o.ajout=await vis('#bgAdd')===false&&await vis('label:has(> #bgAdd)');o.sansPlan=!(await vis('#bgScale'))&&!(await vis('#popFondAct'));
await page.keyboard.press('Escape');await wait(200);o.echap=!(await vis('#bAer'));
await page.setInputFiles('#bgAdd',{name:'plan-fictif.png',mimeType:'image/png',buffer:png(400,300)});await wait(1300);
o.n=await page.evaluate(()=>document.getElementById('tbFondN').textContent);o.apresAjout=!(await vis('#bAer'));
await page.click('#tbFond');await wait(200);o.outils=await vis('#bgScale')&&await vis('#bgCal2')&&await vis('#bgMove')&&await vis('#popFondAct');
const op=await R('#bgOp');await page.mouse.click(op.l+op.w*0.8,op.t+op.h/2);await wait(200);o.opaciteOuvert=await vis('#bgScale');
await page.click('#bgScale');await wait(250);o.echelle=await page.evaluate(()=>({mode:window.MAQ.state.mode,hint:getComputedStyle(document.getElementById('hint')).display!=='none'}));o.refermeOutil=!(await vis('#bgScale'));
await page.evaluate(()=>window.MAQ.setMode('select'));await wait(150);
await page.click('#tbFond');await wait(150);const mn=await R('main');await page.mouse.click(mn.l+mn.w*0.4,mn.t+mn.h*0.6);await wait(200);o.cliqueDessin=!(await vis('#bAer'));
console.log('a2)',J(o));
C.a2=o.ferme&&o.btn&&o.ouvert&&o.ajout&&o.sansPlan&&o.echap&&o.n==='1'&&o.apresAjout&&o.outils&&o.opaciteOuvert&&o.echelle.mode==='scale'&&o.echelle.hint&&o.refermeOutil&&o.cliqueDessin;
/* ── a3 : menu « ⋯ » ── */
o={ferme:!(await vis('#bClear'))};await page.click('#tbPlus');await wait(200);
o.contenu=await vis('#bExport')&&await vis('label:has(> #impFile)')&&await vis('#bClear');
const n0=await page.evaluate(()=>window.MAQ.state.lines.length);await page.click('#bClear');await wait(300);o.lignes=await page.evaluate(()=>window.MAQ.state.lines.length)===n0;o.referme=!(await vis('#bClear'));
console.log('a3)',J(o));C.a3=o.ferme&&o.contenu&&o.lignes&&o.referme;
/* ── a4 : panneau de droite ── */
o={avant:(await R('main')).w};await page.click('#asideTog');await wait(350);o.replie=(await R('main')).w;o.aside=await vis('aside');
await page.reload();await wait(1200);await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});o.garde=!(await vis('aside'))&&(await R('main')).w===1280;
await page.click('#asideTog');await wait(350);o.rouvert=await vis('aside')&&(await R('main')).w===o.avant;
await page.click('#asideTog');await wait(300);await page.click('#tbFond');await wait(200);await page.click('#popFond [data-go-tab="fond"]');await wait(400);
o.lienFond=await vis('aside')&&await page.evaluate(()=>window.MAQ.state.tab==='fond');
console.log('a4)',J(o));C.a4=o.avant>=900&&o.replie===1280&&!o.aside&&o.garde&&o.rouvert&&o.lienFond;
await ctx.close();
/* ── a5 / a6 : légende et barre d'état (portable) ── */
await open({w:1280,h:608});await reseau();await wait(300);
o={plie:await page.evaluate(()=>document.querySelector('main .legend').classList.contains('fold')),cles:!(await vis('main .legend > span:not([id])'))}; /* les clés de couleur (aller, retour…) : les seules <span> sans identifiant */
await page.click('.legTog');await wait(200);o.deplie=await vis('main .legend > span:not([id])');
await page.reload();await wait(1200);await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});o.garde=await page.evaluate(()=>!document.querySelector('main .legend').classList.contains('fold'));
await page.click('.legTog');await wait(150);
console.log('a5)',J(o));C.a5=o.plie&&o.cles&&o.deplie&&o.garde;
await reseau();await wait(300);
o=await page.evaluate(()=>{const f=document.getElementById('foot');return {h:Math.round(f.getBoundingClientRect().height),deborde:f.scrollWidth>f.clientWidth,tete:(()=>{const k=[...f.children].filter(e=>getComputedStyle(e).display!=='none').sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left)[0];return k?k.textContent.slice(0,40):'';})()};});
const ft=await R('footer');await page.mouse.move(ft.l+ft.w/2,ft.t+ft.h/2);await page.mouse.wheel(0,300);await wait(200);o.defile=await page.evaluate(()=>document.getElementById('foot').scrollLeft);
console.log('a6)',J(o));C.a6=o.h<=32&&(!o.deborde||o.defile>0)&&/dilatation/.test(o.tete);
await ctx.close();
/* ── a7 : guide pas à pas (tutoriel du Concepteur, 12 étapes) ── */
await open({w:1280,h:608});await page.click('#bTuto');await wait(450);
const etape=()=>page.evaluate(()=>{const t=(document.querySelector('#tuto .tutoT')||{}).textContent||'';const h=document.querySelector('#tuto .tutoHole');const pop=document.getElementById('popFond');
  const menu=getComputedStyle(pop).visibility==='visible';const cible=/Vue aérienne/.test(t)?document.getElementById('bAer'):/Plan \(DXF/.test(t)?document.querySelector('label:has(> #bgAdd)'):null;
  let couvre=false;if(cible&&h&&getComputedStyle(h).display!=='none'){const a=cible.getBoundingClientRect(),r=h.getBoundingClientRect();const cx=(a.left+a.right)/2,cy=(a.top+a.bottom)/2;couvre=cx>=r.left&&cx<=r.right&&cy>=r.top&&cy<=r.bottom;}
  return {t,menu,couvre};});
o={vus:[]};for(let i=0;i<14;i++){const E=await etape();if(!E.t)break;o.vus.push(E);const dernier=await page.evaluate(()=>{const g=document.querySelector('#tuto .tutoGo');return !!g&&/Terminé/.test(g.textContent);});if(dernier)break;await page.click('#tuto .tutoGo');await wait(320);}
o.dansMenu=o.vus.filter(e=>/Plan \(DXF|Vue aérienne/.test(e.t));o.horsMenu=o.vus.filter(e=>/Tracer une ligne|Zones|Enregistrer/.test(e.t));
console.log('a7)',J({n:o.vus.length,dansMenu:o.dansMenu,horsMenu:o.horsMenu.map(e=>({t:e.t,menu:e.menu}))}));
C.a7=o.dansMenu.length===2&&o.dansMenu.every(e=>e.menu&&e.couvre)&&o.horsMenu.length>=2&&o.horsMenu.every(e=>!e.menu);
await ctx.close();
/* ── a8 : téléphone ── */
await open({w:390,h:844});await reseau();await wait(300);
o={header:await R('header'),main:await R('main'),docW:await page.evaluate(()=>document.documentElement.scrollWidth)};
o.petits=await page.evaluate(()=>[...document.querySelectorAll('header .btn, #t1Bar .btn, .zoomctl button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<34).map(b=>b.id||b.textContent.trim()).slice(0,5));
await page.click('#tbFond');await wait(250);o.feuille=await page.evaluate(()=>{const p=document.getElementById('popFond').getBoundingClientRect();return {l:Math.round(p.left),r:Math.round(p.right),b:Math.round(p.bottom),dans:p.left>=0&&p.right<=innerWidth&&p.bottom<=innerHeight&&p.top>=0};});
if(SHOTS)await page.screenshot({path:SHOTS+'/allege_390_fond.png'});
console.log('a8)',J(o));C.a8=o.header.h<=200&&o.docW<=390&&!o.petits.length&&o.main.h>=500&&o.feuille.dans;
await ctx.close();
/* ── a9 : grand écran ── */
await open({w:1920,h:1000});await reseau();await wait(300);
o={noms:await page.evaluate(()=>['mTrace','bSave','mAdd'].map(id=>document.getElementById(id).innerText.replace(/\s+/g,' ').trim())),leg:await page.evaluate(()=>!document.querySelector('main .legend').classList.contains('fold')),band:(await R('.tbBand')).h};
console.log('a9)',J(o));C.a9=o.noms[0]==='Tracer une ligne'&&o.noms[1]==='Enregistrer dans Tracé'&&/Pièces \(té, vanne…\)/.test(o.noms[2])&&o.leg&&o.band===64;
if(SHOTS)await page.screenshot({path:SHOTS+'/allege_1920.png'});
await ctx.close();
C.a10=!logs.length;console.log('console :',J(logs));
console.log(Object.entries(C).map(([k,v])=>k+':'+(v?'✓':'✗')).join(' '));
console.log('RESULTAT:',Object.values(C).every(Boolean)?'TOUT VERT':'ÉCHEC');
await browser.close();
