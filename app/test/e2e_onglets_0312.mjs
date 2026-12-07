// e2e_onglets_0312.mjs — 03/12/2026 soir (Ethan, capture « Vie du chantier » : « allège aussi [Vie du chantier, Technique] : le nom, 0/533 soudures… on s'en fout ;
// comme sur Plan, qu'on voie en plus gros les onglets, que ce soit moins chargé »). Chantier FICTIF créé par le traceur, aucun réseau extérieur.
//  b1  PC large 1530 × 720 : sur Plan, Vie du chantier et Technique, le bandeau noir ne montre QUE les trois familles (nom, avancement, pièces masqués),
//      même hauteur partout (≤ 80 px), boutons des familles ≥ 44 px ; l'avancement et les pièces restent sur la carte « Aujourd'hui » du Bureau
//  b2  barre du bas : icônes ≥ 20 px, libellés foncés, onglet actif marqué ; sur grand écran (07/12) : en colonne à gauche (cadre commun du chantier)
//  b3  téléphone 360 × 740 : les trois familles tiennent sur une ligne (rien de coupé, rien à la ligne) ; la barre du bas défile comme avant ; console propre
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
  if(large)await page.evaluate(()=>localStorage.setItem('trace:wide','1'));
  await page.click('#bSave');await page.waitForTimeout(200);await page.fill('#svName','Bandeau test');await page.click('#svOk');await page.waitForTimeout(800);
  await page.click('#svGo');await page.waitForTimeout(1500);await page.selectOption('#roleSel','ethan');await page.waitForTimeout(400);return {ctx,page};}
const vis=(page,sel)=>page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return false;const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;let p=e;while(p){const c=getComputedStyle(p);if(c.display==='none'||c.visibility==='hidden')return false;p=p.parentElement;}return true;},sel);
const mesure=page=>page.evaluate(()=>{const h=document.getElementById('siteHead').getBoundingClientRect();const bs=[...document.querySelectorAll('#facets button')].map(b=>{const r=b.getBoundingClientRect();return {h:Math.round(r.height),coupe:b.scrollWidth>b.clientWidth+1,top:Math.round(r.top)};});
  const tb=[...document.querySelectorAll('#tabbar button')].filter(b=>b.getBoundingClientRect().width>0);const ic=tb[0]?parseFloat(getComputedStyle(tb[0],'::before').fontSize):0;const act=document.querySelector('#tabbar button.active');
  return {bandeau:Math.round(h.height),boutons:bs,nTab:tb.length,icone:ic,couleur:tb[1]?getComputedStyle(tb[1]).color:'',actif:act?getComputedStyle(act).boxShadow:'',gauche:tb[0]?Math.round(tb[0].getBoundingClientRect().left):0,W:innerWidth};});
let {ctx,page}=await mk({width:1530,height:720},true);const o={};
for(const f of ['plan','vie','tech']){await page.click(`#facets [data-facet="${f}"]`);await page.waitForTimeout(400);
  o[f]={...(await mesure(page)),nom:await vis(page,'#shName'),stat:await vis(page,'#shStat'),pieces:await vis(page,'#shDoss')};}
await page.click('#facets [data-facet="vie"]');await page.waitForTimeout(300);o.carte=await page.evaluate(()=>{const t=document.body.innerText;return /% SOUDÉ/i.test(t)&&/pièces du dossier/.test(t);});
console.log('b1/b2 PC large :',J(o));
/* 07/12 (Ethan : « la moitié de l'écran est prise par des menus ») : sur PC, cadre commun du chantier — plus de bandeau noir (0 px), les familles dans la barre du haut (toujours ≥ 44 px), les onglets en colonne à gauche */
C.b1=['plan','vie','tech'].every(f=>o[f].bandeau<=80&&!o[f].nom&&!o[f].stat&&!o[f].pieces&&o[f].boutons.length===3&&o[f].boutons.every(b=>b.h>=44))&&o.plan.bandeau===o.vie.bandeau&&o.vie.bandeau===o.tech.bandeau&&o.carte;
C.b2=o.vie.nTab>=4&&o.vie.icone>=20&&o.vie.couleur!=='rgb(136, 135, 128)'&&/inset/.test(o.vie.actif)&&o.vie.gauche<40&&o.tech.gauche<40; /* 07/12 : colonne à gauche (avant : barre du bas centrée, gauche > 100) */
await ctx.close();
({ctx,page}=await mk({width:360,height:740},false));const p={};
for(const f of ['plan','vie','tech']){await page.click(`#facets [data-facet="${f}"]`);await page.waitForTimeout(400);p[f]=await mesure(page);}
p.hscroll=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
console.log('b3 téléphone :',J(p),'console :',J(logs));
C.b3=['plan','vie','tech'].every(f=>p[f].boutons.every(b=>!b.coupe&&b.h<=48)&&new Set(p[f].boutons.map(b=>b.top)).size===1)&&p.hscroll&&!logs.length;
await ctx.close();
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
