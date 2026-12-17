// e2e_tronjours_1712.mjs — 17/12/2026 soir (Ethan : « pour tronçon, si on peut, avant export choisir d'arrondir au supérieur les nombres de jours de soudure,
// voire même faire + 1 aussi sur certains tronçons »). Données 100 % FICTIVES (même tracé et mêmes cadences que e2e_troncons_0912).
//  j1  sans option : jours calculés au dixième (« ≈ x j »), case « jours arrondis au jour supérieur » décochée
//  j2  case cochée → la fiche dit « → n j retenus (arrondi au jour supérieur) », la ligne et l'en-tête aussi ; coefficient sur les jours retenus
//  j3  « ＋ 1 j » sur le tronçon → retenus = arrondi + 1 ; « (+1) » dans la liste ; « − » revient
//  j3b « ＋ 1 j de manchonnage » (Ethan : « notamment rajouter + 1 jour manchonnage ») → retenus = arrondi + 1 manchonnage + 1 marge ; « (+2) »
//  j4  « ⟳ Caler la fin » prend les jours retenus ; ⤓ Excel : colonne « Jours retenus », lignes « Arrondi… / Marge… / Jours retenus » ; décocher → comme avant ; console propre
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

const J5=x=>JSON.stringify(x);
await openAff(N1,'troncons');await wait(500);
await trc('new');await trc('mode','lasso');
{const v=await vbox();const y0=v.y+0.6,y1=v.y+v.h-0.6,x0=Math.max(v.x+0.6,-2);await lasso([[x0,y0],[30,y0],[30,y1],[x0,y1]]);}
const kj=()=>page.evaluate(id=>{const K=window.TRACE.troncons.calc(id);const p=K.phs[0];const j=K.J[p.id];return {id:p.id,j1:j&&j.j1,jr:j&&j.jr,plus:j?j.plus:0,keys:Object.keys(p).join(','),c:K.CO[p.id].c,wd:K.CO[p.id].wd,so:p.dates&&p.dates.so,T:K.T};},SID);
const ui=()=>page.evaluate(()=>({card:(document.querySelector('.trc .trc-card.on .trc-cs')||{}).textContent||'',jp:(document.querySelector('.trc .trc-card.on .trc-jp')||{}).textContent||'',arr:(()=>{const c=document.querySelector('.trc input[data-trcin="jarr"]');return c?c.checked:null;})(),ks:[...document.querySelectorAll('.trc .trc-ks .trc-k')].map(k=>k.textContent.replace(/\s+/g,' ').trim()).join(' | ')}));
const k1=await kj();const u1=await ui();
console.log('j1) sans option :',J5({k1,u1}));
C.j1=k1.j1>0&&Math.abs(k1.jr-k1.j1)<1e-9&&k1.j1%1!==0&&u1.arr===false&&/≈ \d+,\d j/.test(u1.card)&&!/retenus/.test(u1.card)&&/aucune/.test(u1.jp);
// j2 : arrondi au jour supérieur
await page.evaluate(()=>{const c=document.querySelector('.trc input[data-trcin="jarr"]');c.click();});await wait(500);
const k2=await kj();const u2=await ui();
console.log('j2) arrondi :',J5({k2,u2}));
C.j2=k2.jr===Math.ceil(k2.j1)&&u2.arr===true&&new RegExp('→ '+k2.jr+' j retenus \\(arrondi au jour supérieur\\)').test(u2.card)&&/retenus à 1 équipe/.test(u2.ks);
// j3 : marge + 1 j, puis − et + de nouveau
await trc('jplus',k2.id);const k3=await kj();const u3=await ui();
const row3=await page.evaluate(()=>[...document.querySelectorAll('.trc .trc-row small, .trc .trc-card.on .trc-cs')].map(x=>x.textContent).join(' | '));
await trc('jmoins',k2.id);const k3b=await kj();await trc('jplus',k2.id);
console.log('j3) marge :',J5({k3,u3:u3.card,jp:u3.jp,k3b:k3b.jr}));
C.j3=k3.jr===Math.ceil(k3.j1)+1&&k3.plus===1&&/\+ 1 j/.test(u3.jp)&&/arrondi au jour supérieur \+ 1 j de marge/.test(u3.card)&&k3b.jr===Math.ceil(k3.j1);
// j3b : + 1 j de manchonnage
await page.evaluate(id=>{const c=document.querySelector(`.trc input[data-trcin="jmanch"][data-v="${id}"]`);c.click();},k2.id);await wait(500);
const k3c=await kj();const u3c=await ui();const row3c=await page.evaluate(()=>[...document.querySelectorAll('.trc .trc-row small')].map(x=>x.textContent).join(' | '));
console.log('j3b) manchonnage :',J5({jr:k3c.jr,card:u3c.card,jp:u3c.jp}));
C.j3b=k3c.jr===Math.ceil(k3c.j1)+2&&/arrondi au jour supérieur \+ 1 j de manchonnage \+ 1 j de marge/.test(u3c.card)&&/[+＋] 1 j de manchonnage/.test(u3c.jp)&&await page.evaluate(id=>{const c=document.querySelector(`.trc input[data-trcin="jmanch"][data-v="${id}"]`);return !!c&&c.checked;},k2.id);
// j4 : dates, Caler la fin, Excel, décocher
await page.evaluate(id=>{const i=document.querySelector(`.trc input[data-trcin="d0"][data-v="${id}"]`);i.value='2027-01-04';i.dispatchEvent(new Event('change',{bubbles:true}));},k2.id);await wait(400);
await trc('cale',k2.id);const k4=await kj();
const x4=await fdl(()=>trc('xlsx'));let syn='',jsh='';try{const z=unzipSync(new Uint8Array(x4.buf));const all=Object.keys(z).filter(k=>/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(k)).map(k=>strFromU8(z[k])).join(' ');syn=all;jsh=all;}catch(e){syn='ERR '+e.message;}
await page.evaluate(()=>{const c=document.querySelector('.trc input[data-trcin="jarr"]');c.click();});await wait(500);await trc('jmoins',k2.id);await page.evaluate(id=>{const c=document.querySelector(`.trc input[data-trcin="jmanch"][data-v="${id}"]`);c.click();},k2.id);await wait(500);const k5=await kj();const u5=await ui();
console.log('j4) caler, Excel, retour :',J5({so:k4.so,wd:k4.wd,c:k4.c,jr:k4.jr,xl:/Jours retenus/.test(syn),arr:/Arrondi au jour supérieur/.test(jsh),marge:/Marge du tronçon/.test(jsh),k5:{jr:k5.jr,j1:k5.j1,plus:k5.plus},card5:u5.card.slice(0,80)}));
C.j4=k4.wd===k4.jr&&Math.abs(k4.c-1)<1e-9&&!!x4&&/Jours retenus/.test(syn)&&/Arrondi au jour supérieur/.test(jsh)&&/Marge du tronçon/.test(jsh)&&/Manchonnage \(fin du tronçon\)/.test(jsh)&&Math.abs(k5.jr-k5.j1)<1e-9&&k5.plus===0&&!/retenus/.test(u5.card);
console.log('console :',J5(logs));C.console=logs.length===0;
await browser.close();
const ok=Object.values(C).every(Boolean);console.log('RÉSULTAT',J5(C));console.log(ok?'OK':'ÉCHEC');process.exit(ok?0:1);
