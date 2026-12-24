// e2e_tranchees_1712.mjs — 17/12/2026 soir — onglet 🚧 Tranchées (Ethan : « faire des réceptions de tranchées, étant en lot séparé avec le terrassier ; on clique
// début / fin du tronçon en réception, on coche ce qu'on valide, photo, signature au doigt, une du TP une de SCR ; et hop un beau PV signé ; choisir au moment de
// l'export quel logo on veut mettre dessus en plus de SCR et celui du client (logo du terrassier) » ; « ça va être un onglet complet »).
// Données 100 % FICTIVES (chantier « Chantier fictif TRN », terrassier « TP Fictif », signataires « Paul Testeur » / « Ethan »).
//  t1  l'onglet est dans Technique, après Tronçons ; vide : « ＋ Réceptionner une tranchée », pas de compteurs
//  t2  ＋ → barre du plan « 🚧 Tranchée à réceptionner », début / fin sur Feeder → « Valider la tranchée » → le formulaire (4 points, repères, 2 cadres de signature)
//  t3  contrôles : rien coché → message ; « Non conforme » sans réserve → message ; réserve écrite, photo, 2 signatures → réception « Réserves à lever », compteurs
//  t4  lever la réserve (signature SCR) → « Réceptionnée » ; la levée est datée dans la tranchée
//  t5  livraison : avancement des soudures affiché (⚠ 0/n), puis tout manchonné → ✓ n/n ; signature SCR seule → « à signer » (2 touches), pastille 1 ; signature TP → « Livrée »
//  t6  PV : logos importés (client à gauche, terrassier à droite), SCR au centre ; contenu (titre, points, réserve levée, 4 signatures, plan de repérage, annexe photos) ; logos gardés
//  t7  plan : bande verte (livrée) sous le réseau, case 👁 « Tranchées » ; 🗺 → plan cadré, étiquette « 🚧 T1 »
//  t8  réception sans signature → « Réception à signer », pastille ; ⋯ → Supprimer (2 touches) ; registre (popup)
//  t9  Karim (soudeur) : l'onglet et « ＋ Réceptionner » (23/12, Ethan : « autorise aux soudeurs »), pas la livraison ; QSE : aucune tranchée parmi les documents à émarger
//  t10 téléphone 390 : onglet et formulaire sans débordement, boutons ≥ 44 px ; console propre
import { chromium } from 'playwright';import fs from 'fs';
const BASE=process.env.BASE||'http://localhost:8765';const SHOTS=process.env.SHOTS||'';
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1366,height:900},deviceScaleFactor:1});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|pdf\.worker|cdnjs/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
await page.route(u=>/(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$|open-meteo\.com$/.test(u.hostname),route=>route.fulfill({status:200,contentType:'application/json',body:'[]'}));
const C={};const J=x=>JSON.stringify(x);const wait=ms=>page.waitForTimeout(ms);
const waitFor=async(fn,ms=20000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await page.evaluate(fn))return true;}catch(e){}await wait(250);}return false;};
const isMine=()=>!!(window.TRACE&&window.TRACE.net&&window.TRACE.net.name==='Chantier fictif TRN'&&window.TRACE.lines&&window.TRACE.lines.L2);
const shot=async n=>{if(!SHOTS)return;try{fs.mkdirSync(SHOTS,{recursive:true});await page.screenshot({path:`${SHOTS}/${n}.png`});}catch(e){console.log('shot',n,e.message);}};
const tab=t=>page.evaluate(t=>{const T=window.TRACE;T.state.tab=t;T.renderAll();},t).then(()=>wait(350));
const asUser=id=>page.evaluate(id=>{const s=document.getElementById('roleSel');s.value=id;s.dispatchEvent(new Event('change',{bubbles:true}));},id).then(()=>wait(400));
const modalTxt=()=>page.evaluate(()=>{const m=document.getElementById('modal');return m&&m.classList.contains('show')?m.innerText:'';});
const warnTxt=()=>page.evaluate(()=>{const w=document.querySelector('#modal #trn-warn');return w&&!w.hidden?w.textContent:'';});
const docs=()=>page.evaluate(()=>window.TRACE.tranchees.docs());
const stats=()=>page.evaluate(()=>window.TRACE.tranchees.stats());
const cards=()=>page.evaluate(()=>[...document.querySelectorAll('#tranchees .trn-card')].map(c=>({id:c.dataset.trnid,etat:c.dataset.etat,txt:c.innerText.replace(/\s+/g,' ').slice(0,260),btns:[...c.querySelectorAll('[data-trn]')].map(b=>b.dataset.trn)})));
const badge=()=>page.evaluate(()=>{const i=document.querySelector('#tabbar [data-tab="tranchees"] .qseBadge');return i?i.textContent:'';});
const sign=async id=>{await page.evaluate(id=>document.getElementById(id).scrollIntoView({block:'center'}),id);await wait(150);const b=await page.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left,r.top,r.width,r.height];},id);
  await page.mouse.move(b[0]+b[2]*.18,b[1]+b[3]*.62);await page.mouse.down();await page.mouse.move(b[0]+b[2]*.4,b[1]+b[3]*.3,{steps:6});await page.mouse.move(b[0]+b[2]*.72,b[1]+b[3]*.7,{steps:6});await page.mouse.up();await wait(120);};
const seg=(lab,e)=>page.evaluate(([lab,e])=>{const row=[...document.querySelectorAll('#modal .trn-pt')].find(r=>r.querySelector('.trn-pl b').textContent===lab);if(!row)throw new Error('point absent '+lab);row.querySelector(`.trn-seg button[data-e="${e}"]`).click();},[lab,e]).then(()=>wait(120));
const save=()=>page.evaluate(()=>document.querySelector('#modal #trn-save').click()).then(()=>wait(500));
const cardBtn=(id,act)=>page.evaluate(([id,act])=>{const b=document.querySelector(`#tranchees .trn-card[data-trnid="${id}"] [data-trn="${act}"]`);if(!b)throw new Error('bouton '+act+' absent');b.click();},[id,act]).then(()=>wait(450));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const today=iso(new Date());const todayFR=today.slice(8,10)+'/'+today.slice(5,7)+'/'+today.slice(0,4);
const noOverflow=()=>page.evaluate(()=>{const m=document.querySelector('#modal.show .box');return {doc:document.documentElement.scrollWidth<=window.innerWidth+1,modal:!m||m.scrollWidth<=m.clientWidth+1,w:window.innerWidth};});

/* ── chantier fictif : Feeder L1 (200 m) + antenne L2 (100 m) tracées au traceur ── */
await page.goto(BASE+'/traceur.html');await wait(600);await page.evaluate(()=>{localStorage.clear();});await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await wait(600);
await page.evaluate(()=>{const S=window.MAQ.state;S.supplier='AXIOM';S.lines=[{id:'L1',name:'Feeder',dn:100,bar:12,pts:[[10,50],[210,50]],specials:[],parent:null},{id:'L2',name:'Antenne école',dn:65,bar:12,pts:[[110,50],[110,150]],specials:[],parent:'L1'}];S.seq=3;window.MAQ.setMode('select');window.MAQ.rebuild();});
await page.click('#bSave');await wait(200);await page.fill('#svName','Chantier fictif TRN');await page.click('#svOk');await wait(800);await page.click('#svGo');await wait(1500);
if(!await waitFor(isMine)){console.log('RESULTAT: ÉCHEC — le chantier fictif ne s\'est pas ouvert');await browser.close();process.exit(1);}
const sid=await page.evaluate(()=>window.TRACE.state.siteId);
await page.goto(BASE+'/index.html');await wait(1200);await waitFor(()=>!!(window.TRACE&&window.TRACE.go));await page.evaluate(id=>window.TRACE.go(id),sid);
if(!await waitFor(isMine)){console.log('RESULTAT: ÉCHEC — chantier fictif non rouvert');await browser.close();process.exit(1);}await wait(500);await asUser('ethan');
await page.evaluate(()=>{try{localStorage.setItem('trace:wide','1');}catch(e){}document.getElementById('app').classList.add('wide');});
const PNG=Buffer.from((await page.evaluate(()=>{const c=document.createElement('canvas');c.width=320;c.height=200;const x=c.getContext('2d');x.fillStyle='#7a5c3a';x.fillRect(0,0,320,200);x.fillStyle='#c9a36b';x.fillRect(0,120,320,80);x.fillStyle='#222';x.fillRect(40,90,240,18);return c.toDataURL('image/png');})).split(',')[1],'base64');
const LOGO=async(txt,col)=>Buffer.from((await page.evaluate(([t,c])=>{const cv=document.createElement('canvas');cv.width=360;cv.height=120;const x=cv.getContext('2d');x.fillStyle=c;x.font='bold 64px sans-serif';x.fillText(t,10,86);return cv.toDataURL('image/png');},[txt,col])).split(',')[1],'base64');
const LG_CLIENT=await LOGO('CLIENT','#1d6fd1'),LG_TP=await LOGO('TP FICTIF','#7d3fc1');

/* ── t1 : l'onglet ── */
await tab('tranchees');
let o=await page.evaluate(()=>{const tb=[...document.querySelectorAll('#tabbar [data-tab]')].filter(b=>b.style.display!=='none'&&!b.classList.contains('fhide')).map(b=>b.dataset.tab);const el=document.getElementById('tranchees');
  return {tabs:tb,active:document.getElementById('view-tranchees').classList.contains('active'),title:(el.querySelector('h2')||{}).textContent,neu:!!el.querySelector('[data-trn="new"]'),kpi:!!el.querySelector('.trn-ks'),empty:!!el.querySelector('.trn-empty'),set:!!el.querySelector('.trn-set')};});
console.log('t1) onglet :',J(o));
C.t1=o.active&&/Tranchées/.test(o.title)&&o.neu&&!o.kpi&&o.empty&&o.set&&o.tabs.indexOf('tranchees')===o.tabs.indexOf('troncons')+1;
await shot('trn_1_vide');

/* ── t2 : ＋ → début / fin sur le plan → formulaire ── */
const at=f=>page.evaluate(f=>{const P=window.TRACE.lines.L1.pts;let L=0;const seg=[];for(let i=1;i<P.length;i++){const d=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);seg.push(d);L+=d;}let t=L*f;for(let i=1;i<P.length;i++){if(t<=seg[i-1]||i===P.length-1){const u=seg[i-1]?Math.min(1,t/seg[i-1]):0;return {x:P[i-1].x+(P[i].x-P[i-1].x)*u,y:P[i-1].y+(P[i].y-P[i-1].y)*u,L};}t-=seg[i-1];}},f);
const tap=async q=>{await page.evaluate(q=>window.TRACE.centerOn(q.x,q.y,2),q);await wait(250);const sc=await page.evaluate(q=>{const c=document.getElementById('canvas').getBoundingClientRect();const v=window.TRACE.state.view;return [c.left+q.x*v.k+v.tx,c.top+q.y*v.k+v.ty];},q);await page.mouse.click(sc[0],sc[1]);await wait(300);};
await page.click('#tranchees [data-trn="new"]');await wait(500);
o={bar:await page.evaluate(()=>({show:getComputedStyle(document.getElementById('phBar')).display,msg:document.getElementById('phMsg').textContent,tab:window.TRACE.state.tab}))};
await tap(await at(0.1));await tap(await at(0.45));
o.ok=await page.evaluate(()=>({txt:document.getElementById('phOk').textContent,vis:getComputedStyle(document.getElementById('phOk')).display}));await shot('trn_2_pose');
await page.click('#phOk');await wait(700);
o.after=await page.evaluate(()=>{const m=document.getElementById('modal');return {tab:window.TRACE.state.tab,modal:m.classList.contains('show'),form:!!m.querySelector('.trn-form[data-ph="rec"]'),pts:[...m.querySelectorAll('.trn-pt .trn-pl b')].map(b=>b.textContent),pads:m.querySelectorAll('canvas.dr-pad').length,rep:(m.querySelector('.trn-fh .hint')||{}).textContent||'',num:(m.querySelector('.trn-num')||{}).textContent,date:(m.querySelector('#trn-at')||{}).value};});
console.log('t2) pose + formulaire :',J(o));
C.t2=o.bar.show!=='none'&&/🚧/.test(o.bar.msg)&&/Tranchée à réceptionner/.test(o.bar.msg)&&o.bar.tab==='plan'&&o.ok.txt==='Valider la tranchée'&&o.ok.vis!=='none'&&o.after.tab==='tranchees'&&o.after.modal&&o.after.form
  &&J(o.after.pts)===J(['Tranchée sécurisée','Largeur conforme','Fond de fouille conforme','Tranchée conforme aux plans EXE'])&&o.after.pads===2&&/^\d+(,\d)? m/.test(o.after.rep)&&!/PK/.test(o.after.rep) /* 23/12 : plus de repères PK, un schéma */&&o.after.num==='T1'&&o.after.date===today;
await shot('trn_3_form');

/* ── t3 : contrôles, réserve, photo, signatures ── */
await save();o={w1:await warnTxt(),saved1:(await docs()).length};
await page.click('#modal #trn-all');await wait(150);await seg('Largeur conforme','NC');await save();o.w2=await warnTxt();
await page.fill('#modal .trn-pt.nc .trn-r','largeur 0,60 m au lieu de 0,80 m sur 6 m');
await page.fill('#modal #trn-tporg','TP Fictif');await page.fill('#modal #trn-adr','rue des Essais, du n° 2 au n° 40'); /* plan pas calé sur la carte : l'adresse s'écrit ; 23/12 : plus d'« équipe concernée » */o.eq=await page.evaluate(()=>!!document.querySelector('#modal #trn-eq'));
await page.setInputFiles('#modal #trn-ph',{name:'tranchee.png',mimeType:'image/png',buffer:PNG});await waitFor(()=>document.querySelectorAll('#modal #trn-phs img').length===1,8000);
o.phs=await page.evaluate(()=>document.querySelectorAll('#modal #trn-phs img').length);
await page.fill('#modal #trn-tpname','Paul Testeur');await sign('trn-pad-tp');await sign('trn-pad-scr');await shot('trn_4_signe');
await save();o.modal=await page.evaluate(()=>document.getElementById('modal').classList.contains('show'));
let D=await docs();const d1=D[0]||{};o.doc={n:D.length,num:d1.num,items:(d1.rec&&d1.rec.items||[]).map(i=>i.k+':'+i.e),r:(d1.rec&&d1.rec.items||[]).find(i=>i.e==='NC'),ph:(d1.rec&&d1.rec.ph||[]).length,sigs:(d1.sigs||[]).map(s=>s.phase+'/'+s.role+'/'+s.name+'/'+(s.img||'').slice(0,14)),tp:d1.tp,adr:d1.adresse,eq:d1.equipe,len:d1.len};
o.etat=await page.evaluate(id=>window.TRACE.tranchees.etat(id),d1.id);o.cards=await cards();o.st=await stats();o.cfg=await page.evaluate(()=>{const c=window.TRACE.tranchees.cfg();return {tp:c.tp,noms:c.tpNoms};});
console.log('t3) réception :',J({...o,cards:o.cards.map(c=>c.etat+' | '+c.txt.slice(0,150)+' | '+c.btns.join(','))}));
C.t3=/Choisis/.test(o.w1)&&o.saved1===0&&/Écris la réserve/.test(o.w2)&&o.phs===1&&!o.modal&&o.doc.n===1&&o.doc.num===1&&J(o.doc.items)===J(['secu:C','larg:NC','fond:C','exe:C'])&&/0,60 m/.test(o.doc.r.r)&&o.doc.ph===1
  &&o.doc.sigs.length===2&&o.doc.sigs.some(s=>/^rec\/tp\/Paul Testeur\/data:image\/png/.test(s))&&o.doc.sigs.some(s=>/^rec\/scr\//.test(s))&&o.doc.tp.org==='TP Fictif'&&/Essais/.test(o.doc.adr)&&!o.eq
  &&o.etat.k==='reserves'&&o.cards.length===1&&o.cards[0].etat==='reserves'&&/1 réserve/.test(o.cards[0].txt)&&/Paul Testeur/.test(o.cards[0].txt)&&o.cards[0].btns.includes('lev')&&o.cards[0].btns.includes('liv')
  &&Math.abs(o.st.mRec-o.doc.len)<0.2&&o.st.mLiv===0&&Math.abs(o.st.mOpen-o.doc.len)<0.2&&o.st.res===1&&o.cfg.tp==='TP Fictif'&&J(o.cfg.noms)===J(['Paul Testeur'])&&o.doc.len>60&&o.doc.len<80;
await shot('trn_5_liste');const ID=d1.id;

/* ── t4 : lever la réserve ── */
await cardBtn(ID,'lev');o={txt:(await modalTxt()).slice(0,200)};await page.fill('#modal [data-levr="1"]','reprise au godet, 0,80 m mesurés');
await save();o.w=await warnTxt();await sign('trn-pad-scr');await save();
D=await docs();o.fix=D[0].rec.items[1].fix;o.lev=(D[0].sigs||[]).filter(s=>s.phase==='lev').map(s=>s.role);o.etat=await page.evaluate(id=>window.TRACE.tranchees.etat(id),ID);
console.log('t4) levée :',J(o));
C.t4=/Lever les réserves/.test(o.txt)&&/0,60 m/.test(o.txt)&&/signature SCR/.test(o.w)&&o.fix&&o.fix.at===today&&/godet/.test(o.fix.r)&&J(o.lev)===J(['scr'])&&o.etat.k==='ouverte'&&o.etat.nc===0;

/* ── t5 : livraison ── */
await cardBtn(ID,'liv');o={auto0:await page.evaluate(()=>[...document.querySelectorAll('#modal .trn-auto')].map(x=>x.className.split(' ').pop()+':'+x.textContent))};await page.click('[data-close]');await wait(250);
o.nw=await page.evaluate(()=>{let n=0;['L1'].forEach(id=>['A','R'].forEach(c=>{const cd=window.TRACE.lines[id].cond[c];cd.joints.forEach(j=>{if(j.sst)return;j.status='manchonnee';j.steps=Object.assign({},j.steps||{},{1:{done:true},2:{done:true},3:{done:true},4:{done:true}});n++;});}));window.TRACE.renderAll();return n;});
await cardBtn(ID,'liv');o.auto1=await page.evaluate(()=>[...document.querySelectorAll('#modal .trn-auto')].map(x=>x.className.split(' ').pop()+':'+x.textContent));
o.pts=await page.evaluate(()=>[...document.querySelectorAll('#modal .trn-pt .trn-pl b')].map(b=>b.textContent));await page.click('#modal #trn-all');await wait(150);
await sign('trn-pad-scr');await save();o.w=await warnTxt();o.lbl=await page.evaluate(()=>document.querySelector('#modal #trn-save').textContent);await save();
o.etat1=await page.evaluate(id=>window.TRACE.tranchees.etat(id),ID);o.badge1=await badge();o.cards1=await cards();
await cardBtn(ID,'signliv');o.locked=await page.evaluate(()=>({dis:[...document.querySelectorAll('#modal .trn-seg button')].every(b=>b.disabled),info:(document.querySelector('#modal .trn-info')||{}).textContent||'',pads:document.querySelectorAll('#modal canvas.dr-pad').length}));
await page.fill('#modal #trn-tpname','Paul Testeur');await sign('trn-pad-tp');await save();
o.etat2=await page.evaluate(id=>window.TRACE.tranchees.etat(id),ID);o.badge2=await badge();o.st=await stats();D=await docs();o.info=D[0].liv&&D[0].liv.info;
console.log('t5) livraison :',J({...o,cards1:o.cards1.map(c=>c.etat+' | '+c.btns.join(','))}));
C.t5=o.auto0.length===3&&o.auto0.every(x=>/^warn:/.test(x))&&/0 \/ \d+ soudées/.test(o.auto0[0])&&o.nw>0&&o.auto1.every(x=>/^ok:/.test(x))&&/(\d+) \/ \1 manchonnées/.test(o.auto1[1])
  &&J(o.pts)===J(['Soudure réalisée','Manchonnage réalisé','Autocontrôles réalisés','Pose conforme aux plans EXE'])&&/signature du terrassier/.test(o.w)&&/sans toutes les signatures/.test(o.lbl)
  &&o.etat1.k==='liv_sign'&&o.badge1==='1'&&o.cards1[0].btns.includes('signliv')&&o.locked.dis&&/figés/.test(o.locked.info)&&o.locked.pads===1&&o.etat2.k==='livree'&&o.badge2===''
  &&Math.abs(o.st.mLiv-o.st.mRec)<0.2&&o.st.mOpen===0&&o.info&&o.info.n>0&&o.info.manch===o.info.n;
await tab('tranchees');await shot('trn_6_livree');

/* ── t6 : PV et logos ── */
await cardBtn(ID,'pv');o={slots:await page.evaluate(()=>document.querySelectorAll('#modal .trn-lgslot').length)};
await page.setInputFiles('#modal [data-lgadd="L"]',{name:'logo-client.png',mimeType:'image/png',buffer:LG_CLIENT});await waitFor(()=>!!document.querySelector('#modal .trn-lgprev div:first-child img'),6000);
await page.setInputFiles('#modal [data-lgadd="R"]',{name:'logo-tp.png',mimeType:'image/png',buffer:LG_TP});await waitFor(()=>!!document.querySelector('#modal .trn-lgprev div:last-child img'),6000);
o.prev=await page.evaluate(()=>[...document.querySelectorAll('#modal .trn-lgprev img')].length);o.tiles=await page.evaluate(()=>document.querySelectorAll('#modal .trn-lgrow [data-lg="L"] img').length);await shot('trn_7_logos');
const [pop]=await Promise.all([page.waitForEvent('popup',{timeout:8000}),page.click('#modal #trn-pvgo')]);await pop.waitForLoadState('domcontentloaded').catch(()=>{});await wait(600);
o.pv=await pop.evaluate(()=>{const t=document.body.innerText;const L=[...document.querySelectorAll('.pv-logos img')];return {title:document.title,h1:(document.querySelector('.pv h1')||{}).textContent,logos:L.length,mid:/SCR/.test((L[1]||{}).alt||''),bands:[...document.querySelectorAll('.pv-band')].map(b=>b.textContent.replace(/\s+/g,' ').trim()),
  rows:[...document.querySelectorAll('.pv-t td.pt')].map(td=>td.textContent),ko:document.querySelectorAll('.pv-t .ko').length,lev:/Levée le/.test(t),sigImgs:document.querySelectorAll('.pv-sig img').length,map:document.querySelectorAll('.pv-map path').length,annexe:document.querySelectorAll('.pv-annexe img').length,
  tp:/TP Fictif/.test(t),adr:/rue des Essais/i.test(t),levSig:/Levée des réserves signée/.test(t),info:/Avancement relevé/.test(t),bar:!!document.querySelector('.xbar')};});
if(SHOTS){await pop.setViewportSize({width:900,height:1300});await pop.screenshot({path:SHOTS+'/trn_8_pv.png',fullPage:true});}
await pop.close();o.cfg=await page.evaluate(()=>{const c=window.TRACE.tranchees.cfg();return {L:!!(c.logos&&c.logos.client&&c.logos.client.data),R:!!(c.logos&&c.logos.tp&&c.logos.tp.data),Ln:c.logos&&c.logos.client&&c.logos.client.nom};});o.lib=await page.evaluate(()=>window.TRACE.tranchees.lib());
console.log('t6) PV :',J(o));
C.t6=o.slots===2&&o.prev===3&&o.tiles>=2&&/PV tranchée T1/.test(o.pv.title)&&/Fiche de suivi d'avancement des travaux en tranchée/i.test(o.pv.h1)&&o.pv.logos===3&&o.pv.mid&&o.pv.bands.length===2&&/1\. Réception de la tranchée/i.test(o.pv.bands[0])&&/2\. Livraison de la tranchée/i.test(o.pv.bands[1])
  &&o.pv.rows.length===8&&o.pv.ko===1&&o.pv.lev&&o.pv.sigImgs===4&&o.pv.map>=2&&o.pv.annexe===1&&o.pv.tp&&o.pv.adr&&o.pv.levSig&&o.pv.info&&o.pv.bar&&o.cfg.L&&o.cfg.R&&o.cfg.Ln==='logo-client'&&o.lib.includes('logo-client')&&o.lib.includes('logo-tp');

/* ── t7 : sur le plan ── */
await cardBtn(ID,'plan');await wait(400);
o={chk:await page.evaluate(()=>{const b=document.querySelector('.zoomctl [data-z=eye]');if(b)b.click();const i=document.querySelector('#disp input[data-k="tranchees"]');const r=!!i&&i.checked;if(b)b.click();return r;})};await wait(200);
o.plan=await page.evaluate(()=>{const g=document.getElementById('phG');return {tab:window.TRACE.state.tab,foc:window.TRACE.tranchees.focus(),green:g.querySelectorAll('path[stroke="#15924d"]').length,lab:[...g.querySelectorAll('text')].map(t=>t.textContent).find(t=>/🚧 T1/.test(t))||''};});await shot('trn_9_plan');
await page.evaluate(()=>{const T=window.TRACE;T.state.show.tranchees=false;T.state.trnFocus=null;T.renderAll();});o.off=await page.evaluate(()=>document.getElementById('phG').querySelectorAll('path[stroke="#15924d"]').length);
await page.evaluate(()=>{const T=window.TRACE;T.state.show.tranchees=true;T.renderAll();});o.on=await page.evaluate(()=>document.getElementById('phG').querySelectorAll('path[stroke="#15924d"]').length);
console.log('t7) plan :',J(o));
C.t7=o.chk&&o.plan.tab==='plan'&&o.plan.foc===ID&&o.plan.green>=1&&/Livrée/.test(o.plan.lab)&&o.off===0&&o.on>=1;

/* ── t8 : sans signature, suppression, registre ── */
await tab('tranchees');await page.click('#tranchees [data-trn="new"]');await wait(400);await tap(await at(0.6));await tap(await at(0.8));await page.click('#phOk');await wait(600);
await page.click('#modal #trn-all');await wait(100);await save();o={w:await warnTxt()};await save();D=await docs();const d2=D.find(x=>x.num===2);o.d2=!!d2;o.etat=d2&&await page.evaluate(id=>window.TRACE.tranchees.etat(id),d2.id);o.badge=await badge();
o.cards=(await cards()).map(c=>c.etat+'|'+c.btns.join(','));
await cardBtn(d2.id,'menu');await page.click('#modal [data-m="del"]');await wait(150);o.armed=await warnTxt();await page.click('#modal [data-m="del"]');await wait(400);
o.after=(await docs()).map(d=>d.num);o.badge2=await badge();
const [reg]=await Promise.all([page.waitForEvent('popup',{timeout:8000}),page.click('#tranchees [data-trn="reg"]')]);await wait(500);o.reg=await reg.evaluate(()=>({t:document.title,rows:document.querySelectorAll('table tr').length,txt:/Livrée/.test(document.body.innerText)}));await reg.close();
console.log('t8) à signer, suppression, registre :',J(o));
C.t8=/les deux signatures/.test(o.w)&&o.d2&&o.etat.k==='rec_sign'&&o.badge==='1'&&o.cards.some(c=>/^rec_sign\|signrec/.test(c))&&/confirmer/.test(o.armed)&&J(o.after)===J([1])&&o.badge2===''&&/Registre des tranchées/.test(o.reg.t)&&o.reg.rows===2&&o.reg.txt;

/* ── t9 : droits, QSE ── */
await tab('qse');o={qse:await page.evaluate(()=>/Tranchée n°|PV tranchée/.test(document.getElementById('qse').innerText))};
await asUser('karim');await page.evaluate(()=>{const T=window.TRACE;T.state.tab='plan';T.renderAll();});
o.karim=await page.evaluate(()=>{const b=document.querySelector('#tabbar [data-tab="tranchees"]');return {tab:b?b.style.display:'?',can:window.TRACE.acces.can('ong.chantier.tranchees')};});
await page.evaluate(()=>{const f=document.getElementById('planFab');if(f&&f.style.display!=='none')f.click();});await wait(400);o.pose=await page.evaluate(()=>{const b=document.querySelector('#modal [data-pose-mode="tranchee"]');return b?{dis:b.disabled}:null;});
await page.evaluate(()=>{const m=document.querySelector('#modal [data-close]');if(m)m.click();});await tab('tranchees');o.karimT=await page.evaluate(()=>({neuf:!!document.querySelector('#tranchees [data-trn="new"]'),liv:!!document.querySelector('#tranchees [data-trn="liv"]'),set:!!document.querySelector('#tranchees .trn-set input:not([disabled])')}));await asUser('ethan');
console.log('t9) droits / QSE :',J(o));
C.t9=!o.qse&&o.karim.tab!=='none'&&o.karim.can===true&&(o.pose===null||o.pose.dis===false)&&o.karimT.neuf&&!o.karimT.liv&&!o.karimT.set;

/* ── t10 : téléphone ── */
await page.setViewportSize({width:390,height:800});await wait(400);await tab('tranchees');o={list:await noOverflow(),btn:await page.evaluate(()=>Math.min(...[...document.querySelectorAll('#tranchees .trn-btns .btn')].map(b=>b.getBoundingClientRect().height)))};await shot('trn_10_tel_liste');
await page.click('#tranchees [data-trn="new"]');await wait(400);await tap(await at(0.6));await tap(await at(0.7));await page.click('#phOk');await wait(600);
o.form=await noOverflow();o.seg=await page.evaluate(()=>Math.min(...[...document.querySelectorAll('#modal .trn-seg button')].map(b=>b.getBoundingClientRect().height)));await shot('trn_11_tel_form');await page.click('#modal [data-close]');await wait(200);
await page.setViewportSize({width:1366,height:900});
console.log('t10) téléphone :',J(o),'console :',J(logs));
C.t10=o.list.doc&&o.form.doc&&o.form.modal&&o.btn>=44&&o.seg>=44&&!logs.length;

await browser.close();
const ok=Object.values(C).every(Boolean);console.log(J(C));console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC',Object.entries(C).filter(([,v])=>!v).map(([k])=>k).join(' '));process.exit(ok?0:1);
