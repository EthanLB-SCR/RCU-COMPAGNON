// e2e_troncons_0912.mjs — 09/12/2026 (lot D, Ethan : « entourer une partie du plan ou sélectionner comme pour un objectif, et que ça sorte le linéaire par DN,
// les soudures, vidanges, purges, SST, raccordements, les pièces pré-isolées, les jours de soudure d'après les cadences ; plusieurs tronçons, des dates, un planning ;
// dans Commerce (à la place du chiffrage, mémoire et DPGF masqués) et dans Tracé Chantier, repris sans rien perdre » ; « sortir un DXF de notre dessin, à part »).
// Données 100 % FICTIVES (affaire, tracé, cadences).
//  t1  Commerce → affaire : onglets Fiche, 1 · Dossier, 2 · Lecture, 3 · Quantités, 4 · Tronçons, 5 · Offre ; Chiffrage / Mémoire / DPGF masqués (⋯ les ré-affiche)
//  t2  4 · Tronçons : l'outil (plan, chiffres clés), tout « hors tronçon » ; ➕ Nouveau tronçon → « Tronçon 1 », mode Entourer
//  t3  LASSO à la souris sur le plan → les 30 premiers mètres de chaque ligne (calés sur les soudures) ; métré = traceQtyRanges ; jours de soudure (cadences)
//  t4  ➕ Tronçon 2, mode Ligne entière : toucher « Rue A » → toute la ligne dans le tronçon 2, retirée du tronçon 1 (un bout de réseau = un seul tronçon)
//  t5  dates : début du tronçon 1, ⟳ Caler la fin (jours ouvrés, semaine de 4 j) ; planning (barres) ; équipes + → jours ÷ 2
//  t6  ＋ En faire un tronçon (le hors tronçon) → tout est découpé ; somme des soudures = total + reprises
//  t7  ⤓ Excel (5 feuilles) ; 📐 DXF : fichier à part, calques SCR_*, coordonnées du DXF d'origine, tronçons
//  t8  l'affaire est gagnée → Tracé Chantier → ✂️ Tronçons : les mêmes tronçons (noms, dates), modifiables ; aussi dans le Phasage ; 🧽 Retirer puis ↶
//  t9  DOE et exports : 📐 Plan DXF ; téléphone 390 : rien ne déborde, boutons ≥ 44 px ; console propre
// 09/12 soir (retours de recette d'Ethan, L9 · L12 · L13 · L14) :
//  t1  onglets : 1 · Dossier (Lecture dedans), 2 · Quantités, 3 · Tronçons, 4 · Offre
//  t2  mode par défaut 📍 Début → fin ; t3 : ⭕ Entourer reste en option
//  t4b 📍 DÉBUT → FIN sur le tronçon 2 : début près du té → l'antenne proposée « en entier » ; fin sur la même rue ; une autre rue refusée ; ✓ Ajouter
//  t4c le plan : barre des tronçons (puces), DN sur le plan (épaisseur, étiquettes, changement de DN), 🛰 photo IGN (chantier calé), 🔎 cadrer le tronçon
//  t5  coefficient : jours de soudure (1 équipe) ÷ jours ouvrés ; « Caler la fin » → coef ≤ 1 ; 1 seul jour → coef = jours de soudure, plusieurs équipes
//  t5b ⚙ Cadences : la base SCR ; DN 150 modifié pour CE chantier → jours recalculés ; ↺ retour à la base
//  t8  le Phasage masqué (onglet caché, données gardées : la Fourniture / Tronçons les voient)
// 10/12 (retours de recette d'Ethan, L3 · L4 · L5 · L6 · L7 · L8) :
//  t1  onglets : 1 · Dossier (la fiche dedans), 2 · Lecture (visionneuse), 3 · Quantités, 4 · Tronçons, 5 · Offre
//  t4c plus de barre de puces ; la liste à droite (une ligne par tronçon, le choisi ouvert) ne dépasse pas la hauteur du plan ; menu « Tronçon » (téléphone)
//  t5  coefficient seul (plus de « → N équipes ») ; planning : colonnes Du / Au / Soudure / Ouvrés / Coef, ligne « Ensemble »
//  t5c équipe type : S / S+T / S+T+P (base SCR) pour le chantier, et pour un tronçon ; ↺ tout remettre ; t5d planning ⛶ plein écran + 📄 PDF
import { chromium } from 'playwright';
import { unzipSync, strFromU8 } from 'fflate';
import fs from 'fs';
import {parseDXF} from '../src/dxfimport.js';
const BASE=process.env.BASE||'http://localhost:8765';
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});const page=await ctx.newPage();
await page.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.href)&&/^https?:/.test(u.href),r=>r.fulfill({status:204,body:''}));
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|pdf\.worker|cdnjs/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
const C={};const wait=ms=>page.waitForTimeout(ms);
const SHOT=async(n,sel)=>{if(!process.env.SHOTS)return;try{const el=sel?await page.$(sel):null;if(el)await el.screenshot({path:process.env.SHOTS+'/trc_'+n+'.png'});else await page.screenshot({path:process.env.SHOTS+'/trc_'+n+'.png'});}catch(e){console.log('shot',n,e.message);}};const J=x=>JSON.stringify(x);
const N1='O2612-91';const SID='trc_t1';
const click=async v=>{await page.evaluate(v=>{const el=document.querySelector(`#eq-app [data-act=af][data-v="${v}"]`);if(!el)throw new Error('bouton absent '+v);el.click();},v);await wait(300);};
const openAff=async(n,tab)=>{await page.evaluate(([n,t])=>{const T=window.TRACE;const S=T.affaires.state();S.view='fiche';S.cur=n;S.tab=t;T.renderHome();},[n,tab]);await wait(500);};
const newAff=async(n,nom)=>{await page.evaluate(async([n,nom])=>{const T=window.TRACE;T.state.userId='ethan';const S=T.affaires.state();S.cur=null;S.view='list';S.seg='devis';T.renderHome();document.getElementById('htCom').click();await new Promise(x=>setTimeout(x,400));
  for(let k=0;k<20&&!document.querySelector('#eq-app [data-act=af][data-v="new|"]');k++)await new Promise(x=>setTimeout(x,100));
  document.querySelector('#eq-app [data-act=af][data-v="new|"]').click();await new Promise(x=>setTimeout(x,150));document.getElementById('afn-num').value=n;document.getElementById('afn-nom').value=nom;document.getElementById('afn-client').value='CLIENT TEST';
  document.querySelector('#eq-app [data-act=af][data-v="create|"]').click();await new Promise(x=>setTimeout(x,250));},[n,nom]);await wait(250);};
let R='#afTrc';
const trc=(k,v)=>page.evaluate(([k,v,R])=>{const b=document.querySelector(`${R} .trc [data-trc="${k}"]${v!==undefined?`[data-v="${v}"]`:''}`);if(!b)throw new Error('bouton tronçons absent '+k+' '+(v||''));b.click();},[k,v,R]).then(()=>wait(350));
const scr=(x,y)=>page.evaluate(([x,y,R])=>{const svg=document.querySelector(R+' .trc [data-trc-svg]');const m=svg.getScreenCTM();const p=svg.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(m);return [q.x,q.y];},[x,y,R]);
const vbox=()=>page.evaluate(R=>{const v=(document.querySelector(R+' .trc [data-trc-svg]').getAttribute('viewBox')||'0 0 1 1').split(' ').map(Number);return {x:v[0],y:v[1],w:v[2],h:v[3]};},R);
const lasso=async pts=>{await page.evaluate(R=>{const s=document.querySelector(R+' .trc [data-trc-svg]');s.scrollIntoView({block:'center'});},R);await wait(250);const P=[];for(const [x,y] of pts)P.push(await scr(x,y));
  await page.mouse.move(P[0][0],P[0][1]);await page.mouse.down();for(let i=1;i<P.length;i++)await page.mouse.move(P[i][0],P[i][1],{steps:8});await page.mouse.move(P[0][0],P[0][1],{steps:8});await page.mouse.up();await wait(450);};
const fdl=async(fn)=>{const [d]=await Promise.all([page.waitForEvent('download',{timeout:8000}).catch(()=>null),fn()]);if(!d)return null;const p=await d.path();return {name:d.suggestedFilename(),buf:fs.readFileSync(p)};};
const calc=()=>page.evaluate(id=>{const K=window.TRACE.troncons.calc(id);if(!K)return null;return {phs:K.phs,T:K.T,cad:K.cad,hors:K.hors?{soud:K.hors.tot.soud,ml:K.hors.tot.mlTr,lines:K.hors.lines}:null,q:Object.fromEntries(Object.entries(K.by).map(([k,g])=>[k,{soud:g.tot.soud,ml:g.tot.mlTr,rep:g.reprise,ext:g.ext,purges:g.tot.purges,vid:g.tot.vidanges,pcs:g.pcs.length,lines:g.lines}])),J:Object.fromEntries(Object.entries(K.J).map(([k,j])=>[k,j?{j:j.j,j1:j.j1,eq:j.eq,lines:j.lines}:null])),CO:K.CO,G:K.G,ov:K.ov};},SID);
// ── le tracé fictif (format remis par le traceur), 4 lignes horizontales, l'origine d'un DXF importé
const T=(kind,dn,len,x)=>Object.assign({kind,dn,len},x||{});
let Y0=0;const TL=(id,els,o)=>{const y=(Y0+=15);let m=0;els.forEach(e=>{e.m0=m;m+=e.len;e.m1=m;e.axis=[[[e.m0,y],[e.m1,y]]];e.from=[e.m0,y];e.to=[e.m1,y];e.casing=250;});
  const W=c=>els.slice(0,-1).map((e,i)=>({idx:i,dn:e.dn,m:e.m1,weldId:id+c+'-'+(i+1)}));
  return Object.assign({id,name:id,dn:els[0].dn||els[1].dn,bar:12,traceur:true,axis:[[0,y],[m,y]],e:0.35,cond:{A:{els,welds:W('A'),length:m,notes:[]},R:{els:els.map(e=>JSON.parse(JSON.stringify(e))),welds:W('R'),length:m,notes:[]}}},o||{});};
const PU=(dn,dnb)=>T('tee',dn,0.9,{vert:'up',pvKind:'purge',pvDir:'up',dnb}),VI=(dn,dnb)=>T('tee',dn,0.8,{vert:'down',pvKind:'vidange',pvDir:'down',dnb});
const LINES=()=>[
  TL('L1',[T('endpoint',150,0),T('pipe',150,12),PU(150,25),T('pipe',150,12),T('tee',150,1.1),T('pipe',150,10),T('pipe',150,6),T('reducer',100,0.5),T('pipe',100,12),T('endcap',100,0.3)],{name:'Feeder',startType:'chaufferie',endType:'kit',ends:{start:{type:'chaufferie',dn:150},end:{type:'kit',dn:100}}}),
  TL('L2',[T('pipe',80,12),T('bend',80,0.4,{angle:90}),T('pipe',80,8),T('endpoint',80,0)],{name:'Antenne école',parent:'L1',parentM:24,endType:'sousstation',ends:{start:null,end:{type:'sousstation',dn:80}}}),
  TL('L3',[T('endpoint',100,0),T('pipe',100,12),VI(100,40),T('pipe',100,12),T('valve',100,0.4),T('pipe',100,5),T('bypass',100,0.6)],{name:'Rue A',startType:'pec',endType:'bypass_regard',ends:{start:{type:'pec',dn:100},end:{type:'bypass_regard',dn:100}}}),
  TL('L4',[T('endpoint',65,0),T('pipe',65,12),T('pipe',65,9),T('endpoint',65,0)],{name:'Impasse',startType:'sousstation',endType:'sousstation',ends:{start:{type:'sousstation',dn:65},end:{type:'sousstation',dn:65}}})];
const SITE=()=>({id:SID,name:'Réseau test tronçons',source:'traceur',w:120,h:90,fiche:{etude:{aff:N1}},lines:LINES(),traceur:{v:1,ctx:'etude',cv:1,bgOrigin:{x0:1355000,y1:7210000},savedAt:'2026-12-01T10:00:00Z'}});
const CAD={v:1,at:'2026-12-01T00:00:00Z',par:'test',base:{version:'t',rev:''},H:10,minH:20,etinc:'record',pour:'enc',rep:'chacun',dn:[{dn:50,po:2,s:[10,14,16],mt:[[0,0],[0,0],[0,0]],me:[[0,0],[0,0],[0,0]],dh:20},{dn:65,po:2.5,s:[9,12,14],mt:[[0,0],[0,0],[0,0]],me:[[0,0],[0,0],[0,0]],dh:20},{dn:80,po:3,s:[8,11,12],mt:[[0,0],[0,0],[0,0]],me:[[0,0],[0,0],[0,0]],dh:20},{dn:100,po:4,s:[7,10,11],mt:[[0,0],[0,0],[0,0]],me:[[0,0],[0,0],[0,0]],dh:25},{dn:150,po:6,s:[5,8,9],mt:[[0,0],[0,0],[0,0]],me:[[0,0],[0,0],[0,0]],dh:30}],
  pan:{sst:{id:'sst',t:'SST',u:2,dn:{65:[8,4],80:[10,4],150:[14,6]}},pec:{id:'pec',t:'PEC',u:2,dn:{100:[12,4]}},bypass:{id:'bypass',t:'By-pass',u:2,dn:{100:[6,2]}},fonds:{id:'fonds',t:'Fonds',u:2,dn:{100:[3,1]}}},ext:{},sstT:{}};
// ══ mise en place
await page.goto(BASE+'/index.html');await wait(600);await page.evaluate(c=>{localStorage.clear();localStorage.setItem('trace:wide','1');localStorage.setItem('trace:cadref',JSON.stringify(c));},CAD);await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await wait(1200);
{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await wait(700);}
await newAff(N1,'Réseau de chaleur test tronçons');
await page.evaluate(([s,n])=>{const T=window.TRACE;T.etude.addSite(s);T.affaires.set(n,{sites:[s.id]});},[SITE(),N1]);
// ══ t1 · onglets de l'affaire
await openAff(N1,'fiche');
const t1=await page.evaluate(()=>{const ch=[...document.querySelectorAll('#eq-app .eq-filtres [data-v^="tab|"]')];const shown=b=>getComputedStyle(b).display!=='none';return {vis:ch.filter(shown).map(b=>b.textContent.trim()),hid:ch.filter(b=>!shown(b)).map(b=>b.dataset.v),more:!!document.querySelector('#eq-app [data-v="allsteps|"]')};});
await click('allsteps|');const t1b=await page.evaluate(()=>[...document.querySelectorAll('#eq-app .eq-filtres [data-v^="tab|"]')].filter(b=>getComputedStyle(b).display!=='none').length);await click('allsteps|');
console.log('t1) onglets :',J({t1,t1b}));
/* 10/12 (retour Ethan L3) : la Fiche est en haut de 1 · Dossier ; la Lecture (visionneuse) a retrouvé son onglet */
const t1c=await page.evaluate(()=>({fiche:!!document.querySelector('#eq-app [data-afin="nom"]'),consult:/La consultation/.test(document.getElementById('eq-app').textContent),lect:!!document.querySelector('#eq-app .cm-lcard'),act:(document.querySelector('#eq-app .eq-filtres .chip.active')||{}).textContent||''}));await click('tab|lecture');const t1d=await page.evaluate(()=>({lect:!!document.querySelector('#eq-app .cm-lcard'),fiche:!!document.querySelector('#eq-app [data-afin="nom"]')}));
console.log('t1c) Dossier (fiche comprise) + Lecture :',J({t1c,t1d}));
C.t1=J(t1.vis)===J(['1 · Dossier','2 · Lecture','3 · Quantités','4 · Tronçons','5 · Offre','Tracé & chantiers'])&&J(t1.hid.sort())===J(['tab|chiffrage','tab|dpgf','tab|memoire'])&&t1.more&&t1b===9&&t1c.fiche&&t1c.consult&&!t1c.lect&&/1 · Dossier/.test(t1c.act)&&t1d.lect&&!t1d.fiche;
// ══ t2 · l'outil, premier tronçon
await click('tab|troncons');await wait(500);
const t2a=await page.evaluate(sid=>{const h=document.querySelector('#afTrc .trc');if(!h)return {html:(document.querySelector('#afTrc')||{}).textContent};return {site:h.dataset.trcSite,svg:document.querySelectorAll('.trc .trc-l').length,ks:[...h.querySelectorAll('.trc-head~.trc-ks .trc-k')].map(k=>k.textContent.trim()),hors:!!h.querySelector('.trc-card.hors, .trc-row.hors'),dxf:!!h.querySelector('[data-trc="dxf"]')};},SID);
await trc('new');const t2b=await page.evaluate(()=>({cards:[...document.querySelectorAll('.trc .trc-card:not(.hors) .trc-name')].map(x=>x.value||x.textContent),mode:(document.querySelector('.trc-m.on')||{}).textContent||''}));
console.log('t2) outil :',J({t2a,t2b}));
C.t2=t2a.site===SID&&t2a.svg===4&&t2a.hors&&t2a.dxf&&t2a.ks.some(k=>/^0\s*tronçon/.test(k))&&J(t2b.cards)===J(['Tronçon 1'])&&/Début → fin/.test(t2b.mode);
await trc('mode','lasso');
// ══ t3 · lasso : x ∈ [−2, 30], toutes les lignes
{const v=await vbox();const y0=v.y+0.6,y1=v.y+v.h-0.6,x0=Math.max(v.x+0.6,-2);await lasso([[x0,y0],[30,y0],[30,y1],[x0,y1]]);}
const K3=await calc();const p1=K3&&K3.phs[0];
const t3=await page.evaluate(()=>({card:(document.querySelector('.trc .trc-card.on .trc-cs')||{}).textContent||'',det:!!document.querySelector('.trc .trc-det table'),dn:[...document.querySelectorAll('.trc .trc-det table.trc-t tr')].length}));
console.log('t3) lasso :',J({tr:p1&&p1.tr,q:K3&&K3.q[p1&&p1.id],J:K3&&K3.J[p1&&p1.id],t3}));
const by3={};(p1?p1.tr:[]).forEach(t=>{by3[t.line]=[t.m0,t.m1];});
C.t3=!!p1&&Object.keys(by3).sort().join()==='L1,L2,L3,L4'&&by3.L1[0]===0&&Math.abs(by3.L1[1]-30)<0.6&&by3.L2[0]===0&&by3.L2[1]>=20&&by3.L4[1]>=20.9&&K3.cad&&K3.J[p1.id]&&K3.J[p1.id].j>0&&/m · \d+ soudures? · ≈/.test(t3.card)&&t3.det&&t3.dn>=4;
// ══ t4 · tronçon 2, ligne entière « Rue A »
await trc('new');await trc('mode','tap');await page.evaluate(R=>{const s=document.querySelector(R+' .trc [data-trc-svg]');s.scrollIntoView({block:'center'});},R);await wait(250);const yA=45;const [px,py]=await scr(20,yA);await page.mouse.click(px,py);await wait(450);
const K4=await calc();const P1=K4.phs[0],P2=K4.phs[1];
console.log('t4) ligne entière :',J({p1:P1.tr,p2:P2&&P2.tr}));
C.t4=!!P2&&P2.tr.length===1&&P2.tr[0].line==='L3'&&P2.tr[0].m0===0&&Math.abs(P2.tr[0].m1-30.8)<0.05&&!P1.tr.some(t=>t.line==='L3');
// ══ t4b · 📍 début → fin (tronçon 2) : début près du té de l'antenne (L2 part de L1 au PK 24) → proposée en entier ; fin ; une autre rue refusée ; ✓ Ajouter
await trc('pick',P2.id);await trc('mode','span');
const clickAt=async(x,y)=>{await page.evaluate(R=>{const s=document.querySelector(R+' .trc [data-trc-svg]');const r=s.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)s.scrollIntoView({block:'center'});},R);const [cx,cy]=await scr(x,y);await page.mouse.click(cx,cy);await wait(380);};
await clickAt(24.4,15);const b1=await page.evaluate(sid=>({st:window.TRACE.troncons.state(sid),bar:(document.querySelector('.trc .trc-pose')||{}).textContent||'',ask:!!document.querySelector('.trc [data-trc="askyes"]'),pv:document.querySelectorAll('.trc .trc-pm').length}),SID).catch(e=>({err:e.message}));
await trc('askyes');await clickAt(40,15);
await clickAt(10,60); /* L4 : ni la même rue ni une antenne de L1 → refusée */
const b2=await page.evaluate(sid=>({st:window.TRACE.troncons.state(sid),bar:(document.querySelector('.trc .trc-pose')||{}).textContent||'',ok:!!document.querySelector('.trc [data-trc="posok"]'),pvp:document.querySelectorAll('.trc .trc-pv').length}),SID);
await trc('posok');const K4b=await calc();const Q2=K4b.phs.find(p=>p.id===P2.id),Q1=K4b.phs.find(p=>p.id===P1.id);const by4b={};Q2.tr.forEach(t=>{(by4b[t.line]=by4b[t.line]||[]).push([t.m0,t.m1]);});const st4b=await page.evaluate(sid=>window.TRACE.troncons.state(sid),SID);
console.log('t4b) début → fin :',J({b1,b2:{pose:b2.st.pose,bar:b2.bar.slice(0,200),ok:b2.ok,pvp:b2.pvp},tr2:Q2.tr,tr1:Q1.tr,pose:st4b.pose}));
C.t4b=!!b1.st&&b1.st.pose&&b1.st.pose.a.line==='L1'&&Math.abs(b1.st.pose.a.m-24.9)<0.05&&b1.st.ask==='L2'&&b1.ask&&/Antenne école/.test(b1.bar)&&b1.pv===1
  &&b2.st.pose.b&&b2.st.pose.b.m===40&&b2.st.pose.ant.some(x=>x.line==='L2'&&Math.abs(x.m1-20.4)<0.05)&&/Feeder · PK 24,9 → 40/.test(b2.bar)&&/Antenne école \(entière\)/.test(b2.bar)&&/soudure/.test(b2.bar)&&b2.ok&&b2.pvp>=2
  &&!!by4b.L1&&by4b.L1.some(([a,b])=>Math.abs(a-24.9)<0.05&&b===40)&&!!by4b.L2&&by4b.L2[0][0]===0&&Math.abs(by4b.L2[0][1]-20.4)<0.05&&!Q1.tr.some(t=>t.line==='L2')&&!st4b.pose;
// ══ t4c · le plan : puces des tronçons, DN, photo IGN (le tracé de test est calé par l'origine de son DXF), 🔎 cadrer
const c4=await page.evaluate(()=>{const h=document.querySelector('.trc');const nm=e=>{if(!e)return '';const i=e.querySelector('input.trc-name');return i?i.value:((e.querySelector('.trc-rn b, .trc-name')||{}).textContent||'');};const pb=h.querySelector('.trc-planbox').getBoundingClientRect(),sd=h.querySelector('.trc-side').getBoundingClientRect();
  return {chips:h.querySelectorAll('.trc-chip').length,rows:[...h.querySelectorAll('.trc-side .trc-row, .trc-side .trc-card')].map(nm),on:nm(h.querySelector('.trc-side .trc-card.on')),sel:h.querySelectorAll('.trc-actsel option').length,hp:Math.round(pb.height),hs:Math.round(sd.height),
  dnl:[...h.querySelectorAll('.trc-lb.dn text')].map(t=>t.textContent),names:[...h.querySelectorAll('.trc-lb:not(.dn) text')].map(t=>t.textContent),w:[...h.querySelectorAll('.trc-l')].map(p=>p.style.strokeWidth),photo:!!h.querySelector('[data-trc="photo"]'),dim:h.querySelectorAll('.trc-s.dim').length};});
await trc('pick',P1.id);const on2=await page.evaluate(()=>{const c=document.querySelector('.trc .trc-side .trc-card.on');const i=c&&c.querySelector('input.trc-name');return i?i.value:'';});
const v0=await vbox();await trc('zoomact');await wait(300);const v1=await vbox();
await trc('photo');await wait(600);const ph4=await page.evaluate(()=>({ph:document.querySelector('.trc .trc-svg').classList.contains('ph'),img:[...document.querySelectorAll('.trc .trc-ortho image')].map(i=>i.getAttribute('href')).slice(0,1),n:document.querySelectorAll('.trc .trc-ortho image').length,cred:!!document.querySelector('.trc .trc-cred')}));await trc('photo');await trc('fit');
console.log('t4c) plan :',J({c4,on2,v0,v1,ph4}));
C.t4c=c4.chips===0&&c4.rows.length>=3&&c4.sel>=3&&c4.hs<=c4.hp+2&&/Tronçon 2/.test(c4.on)&&c4.dnl.includes('DN100')&&c4.names.some(n=>/Feeder · DN150/.test(n))&&c4.w.some(w=>w!==c4.w[0])&&c4.photo&&c4.dim>0&&/Tronçon 1/.test(on2)&&Math.abs(v1.x+v1.w/2-12.45)<0.6&&Math.abs(v1.y+v1.h/2-37.5)<0.6&&ph4.ph&&ph4.n>0&&/data\.geopf\.fr\/wmts/.test(ph4.img[0]||'')&&ph4.cred;
// ══ t5 · dates, caler la fin, planning, équipes
await trc('pick',P1.id);
await page.evaluate(id=>{const i=document.querySelector(`.trc [data-trcin="d0"][data-v="${id}"]`);i.value='2026-12-14';i.dispatchEvent(new Event('change',{bubbles:true}));},P1.id);await wait(350);
await trc('cale',P1.id);
const K5=await calc();const p5=K5.phs.find(p=>p.id===P1.id);
const exp5=await page.evaluate(([d0,j])=>{const isW=k=>window.TRACE.troncons.isWork(k,4);const n=Math.max(1,Math.ceil(j-1e-9));let k=0;const d=new Date(d0+'T00:00');const iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');for(let g=0;g<400;g++){if(isW(iso(d))){k++;if(k>=n)return iso(d);}d.setDate(d.getDate()+1);}return '';},['2026-12-14',K5.J[P1.id].j]);
const g5=await page.evaluate(()=>({bars:document.querySelectorAll('.trc .trc-gantt .trc-gb').length,txt:(document.querySelector('.trc .trc-gantt .trc-dh')||{}).textContent||''}));
const j1=K5.J[P1.id].j1;const co5=K5.CO[P1.id];const cd5=await page.evaluate(id=>(document.querySelector(`.trc .trc-card[data-v="${id}"] .trc-coef`)||{}).textContent||'',P1.id);
await page.evaluate(id=>{const i=document.querySelector(`.trc [data-trcin="d1"][data-v="${id}"]`);i.value='2026-12-14';i.dispatchEvent(new Event('change',{bubbles:true}));},P1.id);await wait(350);const K5b=await calc();const co5b=K5b.CO[P1.id];
const g5b=await page.evaluate(()=>({gl:(document.querySelector('.trc .trc-gantt .trc-gr:not(.trc-gh):not(.trc-gtot) .trc-gk.c')||{}).textContent||'',cols:[...document.querySelectorAll('.trc .trc-gantt .trc-gh:not(.trc-gm) .trc-gk')].map(x=>x.textContent.trim()),tot:!!document.querySelector('.trc .trc-gantt .trc-gtot'),hd:(document.querySelector('.trc .trc-gantt .trc-dh')||{}).textContent||'',k:[...document.querySelectorAll('.trc .trc-head~.trc-ks .trc-k')].map(k=>k.textContent.trim())}));
await trc('cale',P1.id);const K5c=await calc();
console.log('t5) dates, coefficient :',J({so:p5.dates.so,exp5,g5,j1,co5,cd5,co5b,g5b,so5c:K5c.phs.find(p=>p.id===P1.id).dates.so}));
C.t5=p5.dates.so[0]==='2026-12-14'&&p5.dates.so[1]===exp5&&g5.bars===1&&/du 14\/12 au 17\/12/.test(g5.txt)&&co5&&co5.c<=1.0001&&/coef/.test(cd5)&&!/équipe/.test(cd5)&&/÷ \d+ j ouvrés/.test(cd5)
  &&co5b.wd===1&&Math.abs(co5b.c-j1)<0.001&&!/→|équipes/.test(g5b.hd)&&/coef 3,67/.test(g5b.hd)&&g5b.gl==='3,67'&&J(g5b.cols)===J(['Tronçon','Du','Au','Soudure','Ouvrés','Coef'])&&g5b.tot&&g5b.k.some(k=>/^coef/.test(k))&&!g5b.k.some(k=>/équipes? en moyenne/.test(k))&&K5c.phs.find(p=>p.id===P1.id).dates.so[1]===exp5;
// ══ t5b · ⚙ Cadences : la base SCR, DN 150 modifié pour ce chantier, ↺ retour à la base
const cb=await page.evaluate(()=>{const d=document.querySelector('.trc details.trc-cad');if(!d)return null;d.open=true;return {txt:d.textContent.replace(/\s+/g,' ').slice(0,260),inp:[...d.querySelectorAll('[data-trcin="cadn"]')].map(i=>i.dataset.v+':'+i.placeholder),pan:d.querySelectorAll('[data-trcin="capan"]').length};});
const jb=K5c.J[P1.id];const r150=jb.lines.find(L=>L.k==='soud'&&L.dn===150);
await page.evaluate(()=>{const i=document.querySelector('.trc [data-trcin="cadn"][data-v="150"]');i.value='4';i.dispatchEvent(new Event('change',{bubbles:true}));});await wait(400);
const K5d=await calc();const jd=K5d.J[P1.id];const r150d=jd.lines.find(L=>L.k==='soud'&&L.dn===150);const cd=await page.evaluate(()=>({open:!!(document.querySelector('.trc details.trc-cad')||{}).open,mod:(document.querySelector('.trc .trc-modn')||{}).textContent||'',det:/cadence du chantier/.test((document.querySelector('.trc .trc-det')||{}).textContent||'')}));
await trc('cadreset');const K5e=await calc();
console.log('t5b) cadences :',J({cb,r150,r150d,ov:K5d.ov,cd,ov2:K5e.ov,j:[jb.j1,jd.j1,K5e.J[P1.id].j1]}));
C.t5b=!!cb&&/base de chiffrage SCR/.test(cb.txt)&&cb.inp.includes('150:8')&&!!r150&&r150.cad===8&&!!r150d&&r150d.cad===4&&Math.abs(r150d.j-2*r150.j)<1e-6&&K5d.ov&&K5d.ov.dn&&K5d.ov.dn['150']===4&&cd.open&&/1 modifiée/.test(cd.mod)&&cd.det&&!K5e.ov&&Math.abs(K5e.J[P1.id].j1-jb.j1)<1e-6;
// ══ t5c · équipe type (variantes de la base SCR) : le chantier en S+T+P (DN 150 : 9 / j), un tronçon en S (5 / j) ; ↺ tout remettre à la base
const j0c=(await calc()).J[P1.id];const r0c=j0c.lines.find(L=>L.k==='soud'&&L.dn===150);
await page.evaluate(()=>{const d=document.querySelector('.trc details.trc-cad');if(d)d.open=true;});await trc('cadeq','2');const K5f=await calc();const rf=K5f.J[P1.id].lines.find(L=>L.k==='soud'&&L.dn===150);
const eqb=await page.evaluate(()=>[...document.querySelectorAll('.trc [data-trc="cadeq"]')].map(b=>b.getAttribute('aria-checked')+':'+b.textContent.trim().slice(0,5)));
await trc('pick',P1.id);await page.evaluate(id=>{const sl=document.querySelector(`.trc [data-trcin="eqv"][data-v="${id}"]`);sl.value='0';sl.dispatchEvent(new Event('change',{bubbles:true}));},P1.id);await wait(350);
const K5g=await calc();const rg=K5g.J[P1.id].lines.find(L=>L.k==='soud'&&L.dn===150);const ks5=await page.evaluate(()=>[...document.querySelectorAll('.trc .trc-head~.trc-ks .trc-k')].map(k=>k.textContent.trim()));const det5=await page.evaluate(()=>(document.querySelector('.trc .trc-det')||{}).textContent||'');
await trc('cadreset');const K5h=await calc();const rh=K5h.J[P1.id].lines.find(L=>L.k==='soud'&&L.dn===150);
console.log('t5c) équipe type :',J({r0c:r0c&&r0c.cad,rf:rf&&rf.cad,eqb,rg:rg&&rg.cad,ks5,det:/équipe S \(soudeur seul\)/.test(det5),rh:rh&&rh.cad,ov:K5h.ov}));
C.t5c=!!r0c&&r0c.cad===8&&!!rf&&rf.cad===9&&rf.v===2&&eqb[2]==='true:S+T+P'&&!!rg&&rg.cad===5&&rg.v===0&&ks5.some(k=>/de soudure à 1 équipe \(S\+T\+P\)/.test(k))&&/équipe S \(soudeur seul\)/.test(det5)&&!!rh&&rh.cad===8&&!K5h.ov;
// ══ t5d · planning en plein écran (imprimable) et en PDF (A4 paysage)
await trc('gfull');await wait(300);const gf=await page.evaluate(()=>{const o=document.getElementById('trcGFull');if(!o)return null;const r=o.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),rows:o.querySelectorAll('.trc-gr:not(.trc-gh):not(.trc-gtot)').length,btn:[...o.querySelectorAll('[data-g]')].map(b=>b.dataset.g)};});
await page.keyboard.press('Escape');await wait(200);const gfOff=await page.evaluate(()=>!document.getElementById('trcGFull'));
const [pop]=await Promise.all([page.waitForEvent('popup',{timeout:5000}).catch(()=>null),trc('gpdf')]);let pdf5=null;if(pop){await pop.waitForLoadState().catch(()=>{});pdf5=await pop.evaluate(()=>({t:document.title,land:/landscape/.test([...document.querySelectorAll('style')].map(x=>x.textContent).join('')),rows:document.querySelectorAll('.trc-gr:not(.trc-gh):not(.trc-gtot)').length,btn:document.querySelectorAll('.trc-gacts').length}));await pop.close();}
console.log('t5d) plein écran, PDF :',J({gf,gfOff,pdf5}));
C.t5d=!!gf&&gf.w>=1300&&gf.rows>=2&&J(gf.btn)===J(['pdf','print','close'])&&gfOff&&!!pdf5&&/^Planning/.test(pdf5.t)&&pdf5.land&&pdf5.rows>=2&&pdf5.btn===0;
await SHOT('commerce','#afTrc');
// ══ t6 · le reste → tronçon 3
await trc('pick','_hors');await trc('horsnew');const K6=await calc();
const all=await page.evaluate(id=>window.TRACE.troncons.ctx(id)&&window.TRACE.quanti.qty(id),SID);
const tot6=Object.values(K6.q).reduce((s,g)=>s+g.soud,0),rep6=Object.values(K6.q).reduce((s,g)=>s+g.rep,0);
const ok6=await page.evaluate(()=>[...document.querySelectorAll('.trc .trc-k')].some(k=>/tout est découpé/.test(k.textContent)));
console.log('t6) découpe complète :',J({n:K6.phs.length,hors:K6.hors,tot6,rep6,total:all&&all.tot.soud,ok6}));
C.t6=K6.phs.length===3&&!K6.hors&&ok6&&!!all&&tot6===all.tot.soud+rep6;
// ══ t7 · Excel, DXF
const x7=await fdl(()=>trc('xlsx'));let sheets=[];try{const z=unzipSync(new Uint8Array(x7.buf));const wb=strFromU8(z['xl/workbook.xml']);sheets=(wb.match(/<sheet [^>]*name="([^"]+)"/g)||[]).map(x=>x.replace(/.*name="([^"]+)".*/,'$1'));}catch(e){}
await trc('dxf');const m7=await page.evaluate(()=>{const M=document.getElementById('modal');return M&&M.classList.contains('show')?M.textContent.replace(/\s+/g,' ').slice(0,400):'';});
const d7=await fdl(()=>page.evaluate(()=>document.getElementById('dxfGo').click()));let dx={};
if(d7){const D=parseDXF(d7.buf.toString('latin1'));const lay=new Set(D.ents.map(e=>e.layer));const pl=D.ents.find(e=>e.layer==='SCR_ALLER'&&e.pts&&e.pts.length);dx={name:d7.name,lay:[...lay].sort(),p0:pl&&pl.pts[0],nT:D.ents.filter(e=>e.layer==='SCR_TRONCONS'&&e.type==='POLYLINE').length,txt:D.ents.filter(e=>e.type==='TEXT').length};}
console.log('t7) exports :',J({x:x7&&x7.name,sheets,m7:m7.slice(0,160),dx}));
C.t7=!!x7&&/^Troncons_.*\.xlsx$/.test(x7.name)&&J(sheets)===J(['Synthèse','Par DN','Extrémités','Pièces','Jours de soudure'])&&/coordonnées du DXF d'origine/.test(m7)&&!!d7&&/_trace_SCR\.dxf$/.test(dx.name)
  &&['SCR_ALLER','SCR_RETOUR','SCR_SOUDURES','SCR_EXTREMITES','SCR_PIECES','SCR_TEXTES'].every(k=>dx.lay.includes(k))&&dx.p0&&Math.abs(dx.p0[0]-1355000)<1&&Math.abs(dx.p0[1]-(7210000-15.175))<0.5&&dx.nT===0&&!dx.lay.includes('SCR_TRONCONS') /* 10/12 : tronçons décochés d'office */;
// ══ t8 · gagnée → Tracé Chantier
const names=K6.phs.map(p=>p.name);
await page.evaluate(n=>window.TRACE.affaires.set(n,{etat:'a_debuter'}),N1);await wait(300);
await page.evaluate(async id=>{const T=window.TRACE;T.renderHome();await T.openSiteFromHome(id);},SID);await wait(1800);
await page.evaluate(()=>{const T=window.TRACE;T.state.tab='troncons';T.renderAll();});await wait(700);R='#troncons';
{const K8a=await calc();await trc('pick',K8a.phs[0].id);} /* 10/12 : seul le tronçon choisi est ouvert (ses dates) */
const t8=await page.evaluate(sid=>{const T=window.TRACE;const h=document.querySelector('#troncons .trc');return {site:T.state.siteId,screen:T.state.screen,on:!!h,names:[...document.querySelectorAll('#troncons .trc-side .trc-row:not(.hors) .trc-rn b, #troncons .trc-side .trc-card:not(.hors) .trc-name')].map(x=>(x.value||x.textContent).replace(/ 🔒$/,'')),d0:(document.querySelector('#troncons [data-trcin="d0"]')||{}).value||'',edit:!!document.querySelector('#troncons [data-trc="new"]'),tab:!!document.querySelector('#tabbar [data-tab="troncons"]')};},SID);
await page.evaluate(()=>{const i=document.querySelector('#troncons [data-trcin="name"]');i.value='Tranche place';i.dispatchEvent(new Event('change',{bubbles:true}));});await wait(400);
const phHid=await page.evaluate(()=>{const b=document.querySelector('#tabbar [data-tab="phasage"]');return !!b&&getComputedStyle(b).display==='none';});
const ph8=await page.evaluate(()=>{const T=window.TRACE;T.state.tab='phasage';T.renderAll();return [...document.querySelectorAll('#phasage')].map(x=>x.textContent).join(' ');});
await page.evaluate(()=>{const T=window.TRACE;T.state.tab='troncons';T.renderAll();});await wait(500);
const K8=await calc();const before=J(K8.phs[0].tr);
await trc('pick',K8.phs[0].id);await trc('mode','erase');await (async()=>{const v=await vbox();const y0=Math.max(v.y+0.6,8),x0=Math.max(v.x+0.6,-2);await lasso([[x0,y0],[8,y0],[8,22],[x0,22]]);})();const mid=J((await calc()).phs[0].tr);await trc('undo');const after=J((await calc()).phs[0].tr);
console.log('t8) chantier :',J({t8,phasage:/Tranche place/.test(ph8),phHid,before,mid,after}));
C.t8=phHid&&t8.site===SID&&t8.screen==='site'&&t8.on&&t8.tab&&J(t8.names)===J(names)&&t8.d0==='2026-12-14'&&t8.edit&&/Tranche place/.test(ph8)&&mid!==before&&after===before;
await SHOT('chantier','#troncons');
if(process.env.SHOTS){await page.evaluate(()=>{const d=document.querySelector('#troncons .trc-det');if(d)d.scrollIntoView({block:'start'});});await wait(300);await SHOT('detail');await page.evaluate(()=>{const d=document.querySelector('#troncons .trc-gantt');if(d)d.scrollIntoView({block:'start'});});await wait(300);await SHOT('gantt');}
// ══ t9 · DOE et exports, téléphone
await page.evaluate(()=>{const T=window.TRACE;T.state.tab='export';T.renderAll();});await wait(500);
const t9a=await page.evaluate(()=>!!document.querySelector('#exportview #doeDxf'));
await page.evaluate(()=>document.querySelector('#exportview #doeDxf').click());await wait(300);const t9m=await page.evaluate(()=>{const M=document.getElementById('modal');const ok=!!(M&&M.classList.contains('show')&&M.querySelector('#dxfGo'));const b=M&&M.querySelector('[data-close]');if(b)b.click();return ok;});
await page.setViewportSize({width:390,height:844});await wait(300);await page.evaluate(()=>{const T=window.TRACE;T.state.tab='troncons';T.renderAll();});await wait(600);
const t9=await page.evaluate(()=>{const small=[...document.querySelectorAll('#troncons .trc-m,#troncons .trc-new,#troncons .trc-chip,#troncons .trc-x,#troncons .trc-pacts .btn')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<39.5).map(b=>b.textContent.trim().slice(0,12));return {ov:document.documentElement.scrollWidth<=innerWidth+1,small,svgH:Math.round((document.querySelector('#troncons .trc-svgw')||{getBoundingClientRect:()=>({height:0})}).getBoundingClientRect().height)};});
await SHOT('phone');
console.log('t9) exports + téléphone :',J({t9a,t9m,t9}),'console :',J(logs));
C.t9=t9a&&t9m&&t9.ov&&!t9.small.length&&t9.svgH>=280&&!logs.length;
console.log('RÉSULTATS',J(C));const ko=Object.keys(C).filter(k=>!C[k]);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();process.exit(ko.length?1:0);
