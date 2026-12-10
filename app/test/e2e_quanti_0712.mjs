// e2e_quanti_0712.mjs — 07/12/2026 (Ethan, Word du 04/12 soir, autres retours : « le commerce dessine et veut le nombre de soudures, de pièces… le quantitatif ; un
// espace, une fois le dessin fait, avec toutes les infos propres : linéaire par DN, pièces, soudures, SST, pénétrations, vannes, purges… dans Commerce et dans Tracé Chantier »).
// Données 100 % FICTIVES (repris de e2e_q_1410 : affaire, base de prix fixture_prix.xlsx, tracé remis par le traceur, 8 lignes, toutes les extrémités).
//  k1  Commerce → affaire → Quantités : en tête, « 📋 Quantitatif du tracé » : chiffres clés, tableau par DN (= les quantités du tracé), extrémités (sous-stations, chaufferie,
//      raccordements, fins de ligne), pénétrations ESTIMÉES (une par sous-station / chaufferie, dit comme tel), pièces variante par variante ; le reste de l'onglet inchangé
//  k2  « ⤓ Excel » : un classeur (Par DN, Extrémités, Pièces)
//  k3  Tracé Chantier → Récap du même tracé (rien de soudé) : le quantitatif en tête, mêmes chiffres, « ⤓ Excel du quantitatif »
//  k4  un chantier en cours (démo, soudures faites) : en tête « 📊 Avancement · 📋 Quantitatif », l'avancement d'abord ; « 📋 Quantitatif » → le quantitatif déplié, seul
//      (07/12 soir, Ethan : « caché, replié en bas du Récap ») ; téléphone 390 : rien ne déborde ; console propre
import { chromium } from 'playwright';
import { unzipSync, strFromU8 } from 'fflate';
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const HERE=path.dirname(fileURLToPath(import.meta.url));
const BASE=process.env.BASE||'http://localhost:8765';
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});const page=await ctx.newPage();
await page.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.href)&&/^https?:/.test(u.href),r=>r.fulfill({status:204,body:''})); /* rien ne sort */
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|pdf\.worker|cdnjs/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
const C={};const wait=ms=>page.waitForTimeout(ms);const J=x=>JSON.stringify(x);const sp=t=>String(t||'').replace(/[\s  ]+/g,' ').trim();
const N1='O2610-71',N2='O2610-72',N3='O2610-73';
const SHOT=async(n,sel)=>{if(!process.env.SHOTS)return;const f=path.join(process.env.SHOTS,'q_'+n+'.png');const vp=page.viewportSize();try{await page.setViewportSize({width:vp.width,height:3200});await wait(250);if(sel)await page.locator(sel).first().screenshot({path:f,timeout:8000});else await page.screenshot({path:f});}catch(e){console.log('capture',n,e.message.slice(0,80));}await page.setViewportSize(vp);await wait(150);}; /* captures pour relecture (SHOTS=<dossier>), hors dépôt */
const click=async v=>{await page.evaluate(v=>{const el=document.querySelector(`#eq-app [data-act=af][data-v="${v}"]`);if(!el)throw new Error('bouton absent '+v);el.click();},v);await wait(280);};
const has=v=>page.evaluate(v=>!!document.querySelector(`#eq-app [data-act=af][data-v="${v}"]`),v);
const checkModal=async()=>{const t=await page.evaluate(()=>{const M=document.getElementById('modal');if(!M||!M.classList.contains('show'))return '';const t=M.textContent.replace(/\s+/g,' ').trim();const b=M.querySelector('[data-close]');if(b)b.click();return t;});await wait(150);return t;}; /* « Zones du chiffrage : à vérifier » */
const chg=async(sel,val)=>{await page.evaluate(([s,v])=>{const el=document.querySelector(s);if(!el)throw new Error('absent '+s);if(el.type==='checkbox'||el.type==='radio')el.checked=!!v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('input',{bubbles:true}));},[sel,val]);await wait(200);};
const A=n=>page.evaluate(n=>window.TRACE.affaires.get(n),n);
const openAff=async(n,tab)=>{await page.evaluate(([n,t])=>{const T=window.TRACE;const S=T.affaires.state();S.view='fiche';S.cur=n;S.tab=t;T.renderHome();},[n,tab]);await wait(350);};
const newAff=async(n,nom)=>{await page.evaluate(async([n,nom])=>{const T=window.TRACE;T.state.userId='ethan';const S=T.affaires.state();S.cur=null;S.view='list';S.seg='devis';T.renderHome();document.getElementById('htCom').click();await new Promise(x=>setTimeout(x,300));
  for(let k=0;k<20&&!document.querySelector('#eq-app [data-act=af][data-v="new|"]');k++)await new Promise(x=>setTimeout(x,100));
  document.querySelector('#eq-app [data-act=af][data-v="new|"]').click();await new Promise(x=>setTimeout(x,150));document.getElementById('afn-num').value=n;document.getElementById('afn-nom').value=nom;document.getElementById('afn-client').value='CLIENT TEST';document.getElementById('afn-etat').value='devis';
  document.querySelector('#eq-app [data-act=af][data-v="create|"]').click();await new Promise(x=>setTimeout(x,250));},[n,nom]);await wait(250);};
// ── le tracé fictif, au format remis par le traceur (bridge.js) : 8 lignes, toutes les extrémités, 3 purges / 1 vidange, une option, deux zones
const T=(kind,dn,len,x)=>Object.assign({kind,dn,len},x||{});
const weldsOf=els=>els.slice(0,-1).map((e,i)=>({idx:i,dn:e.dn,m:i,weldId:'S-'+i}));
let Y0=0;const TL=(id,els,o)=>{const y=(Y0+=12);let m=0;els.forEach(e=>{e.m0=m;m+=e.len;e.m1=m;e.axis=[[[e.m0,y],[e.m1,y]]];e.from=[e.m0,y];e.to=[e.m1,y];e.casing=250;}); /* géométrie comme la remise du traceur (bridge.js) */
  return Object.assign({id,name:id,dn:els[0].dn,bar:12,traceur:true,axis:[[0,y],[m,y]],e:0.35,cond:{A:{els,welds:weldsOf(els),length:m,notes:[]},R:{els:els.map(e=>JSON.parse(JSON.stringify(e))),welds:weldsOf(els),length:m,notes:[]}}},o||{});};
const PU=(dn,dnb)=>T('tee',dn,0.9,{vert:'up',pvKind:'purge',pvDir:'up',dnb}),VI=(dn,dnb)=>T('tee',dn,0.8,{vert:'down',pvKind:'vidange',pvDir:'down',dnb});
const LINES=()=>[
  TL('L1',[T('endpoint',150,0),T('pipe',150,12),PU(150,25),T('pipe',150,12),T('tee',150,1.1),T('pipe',150,10),PU(150,25),T('pipe',150,6),T('reducer',100,0.5),T('pipe',100,12),T('endcap',100,0.3)],{name:'Feeder',startType:'chaufferie',endType:'kit',ends:{start:{type:'chaufferie',dn:150},end:{type:'kit',dn:100}},tranche:'ferme'}),
  TL('L2',[T('pipe',80,12),T('bend',80,0.4),T('pipe',80,8),T('endpoint',80,0)],{name:'Antenne école',parent:'L1',parentM:24,startType:null,endType:'sousstation',ends:{start:null,end:{type:'sousstation',dn:80}}}),
  TL('L3',[T('pipe',65,12),T('pipe',65,3),T('bypass',65,0.6)],{name:'Antenne gymnase',parent:'L1',parentM:36,startType:null,endType:'bypass_extrusion',ends:{start:null,end:{type:'bypass_extrusion',dn:65}}}),
  TL('L4',[T('endpoint',100,0),T('pipe',100,12),VI(100,40),T('pipe',100,12),T('valve',100,0.4),T('pipe',100,5),T('bypass',100,0.6)],{name:'Rue A',startType:'pec',endType:'bypass_regard',ends:{start:{type:'pec',dn:100},end:{type:'bypass_regard',dn:100}}}),
  TL('L5',[T('pipe',50,12),T('pipe',50,2),T('endcap',50,0.3)],{name:'Antenne B',parent:'L4',parentM:12,startType:null,endType:'fondbombe_regard',ends:{start:null,end:{type:'fondbombe_regard',dn:50}}}),
  TL('L6',[T('endpoint',80,0),T('pipe',80,12),PU(80,32),T('pipe',80,4),T('endpoint',80,0)],{name:'Option chaufferie',startType:'insertion',endType:'attente_chaufferie',tranche:'option',option:1,ends:{start:{type:'insertion',dn:80},end:{type:'attente_chaufferie',dn:80}}}),
  TL('L7',[T('endpoint',65,0),T('pipe',65,12),T('pipe',65,12),T('endpoint',65,0)],{name:'Option lotissement',startType:'attente',endType:'sousstation',tranche:'option',option:1}), /* sans ends : startType / endType + DN des bouts */
  TL('L8',[T('endpoint',50,0),T('pipe',50,9),T('bypass',50,0.5)],{name:'Impasse',startType:'sousstation',endType:'bypass'})]; /* ancienne valeur « bypass » = by-pass nu en regard */
const SITE=lines=>({id:'trc_q1',name:'Réseau test Q',source:'traceur',w:200,h:200,fiche:{etude:{aff:N1}},lines,traceur:{v:1,ctx:'etude',cv:1,zones:[{id:'z1',nom:'Zone Nord',lines:['L1','L2','L3','L8']},{id:'z2',nom:'Zone Sud',lines:['L4','L5','L6','L7']}],savedAt:'2026-10-14T18:00:00Z'}});
// ── un ANCIEN tracé (format DXF : els + joints, sans aucun champ du contrat) et l'ancien calcul de traceQty (copie conforme de la base 14/10 soir)
const mk=(id,els,joints,o)=>Object.assign({id,els,joints,length:els.reduce((s,e)=>s+e.len,0)},o||{});
const OLD={id:'trc_old',name:'Ancien tracé',w:100,h:100,fiche:{etude:{aff:N1}},lines:[mk('L1',[{kind:'pipe',dn:100,len:12},{kind:'bend',dn:100,len:0.5},{kind:'pipe',dn:100,len:8},{kind:'tee',dn:100,len:1},{kind:'pipe',dn:100,len:5}],[{idx:0},{idx:2},{idx:3}]),
  mk('L2',[{kind:'pipe',dn:80,len:10},{kind:'valve',dn:80,len:0.3},{kind:'pipe',dn:80,len:3},{kind:'endcap',dn:80,len:0.2}],[{idx:0},{idx:2}],{parent:'L1'}),mk('L3',[{kind:'pipe',dn:65,len:6.5}],[{idx:0}],{parent:'L1'})]};
function traceQtyOld(src,sess){if(!src.length)return null;
  const by={};const g=dn=>by[dn]||(by[dn]={dn,soud:0,mlTr:0,mlTube:0,mlPipe:0,coudes:0,tes:0,piq:0,red:0,vannes:0,kits:0,runs:[]});const ids=new Set(src.filter(Boolean).map(l=>l.id));
  const addRun=(dn,len,bar,n)=>{if(!(len>0.01)||!dn)return;g(dn).runs.push({len,bar:+bar||12,n:n||1});};
  const barresOf=runs=>{const B={};runs.forEach(r=>{const b=B[r.bar]=B[r.bar]||{full:0,rems:[]};for(let c=0;c<r.n;c++){const f=Math.floor(r.len/r.bar+1e-9);b.full+=f;const rem=r.len-r.bar*f;if(rem>0.05)b.rems.push(rem);}});
    let tot=0;Object.keys(B).forEach(k=>{const b=B[k];b.rems.sort((x,y)=>y-x);const bins=[];b.rems.forEach(r=>{let i=-1;for(let j=0;j<bins.length;j++)if(bins[j]+r<=+k+1e-9){i=j;break;}if(i<0)bins.push(r);else bins[i]+=r;});tot+=b.full+bins.length;});return tot;};
  src.forEach(l=>{if(!l)return;const els=Array.isArray(l.els)?l.els:[];const nC=l.single?1:2;const dnOf=i=>{for(let k=0;k<els.length;k++){const a=els[i-k],b=els[i+k];if(a&&+a.dn)return +a.dn;if(b&&+b.dn)return +b.dn;}return +l.dn||0;};
    els.forEach((e,i)=>{if(!e)return;const dn=dnOf(i);if(!dn)return;const r=g(dn);const len=+e.len||0;r.mlTr+=len;r.mlTube+=len*nC;if(e.kind==='pipe')r.mlPipe+=len*nC;else if(e.kind==='bend'||e.kind==='steelbend')r.coudes+=nC;else if(e.kind==='tee')r.tes+=nC;else if(e.kind==='reducer')r.red+=nC;else if(e.kind==='valve')r.vannes+=nC;else if(e.kind==='endcap')r.kits+=nC;});
    {let run=null;const endRun=()=>{if(run){addRun(run.dn,run.len,l.bar,nC);run=null;}};els.forEach((e,i)=>{if(!e)return;const dn=dnOf(i);const len=+e.len||0;if(e.kind==='pipe'&&dn){if(run&&run.dn===dn)run.len+=len;else{endRun();run={dn,len};}}else endRun();});endRun();}
    if(!els.length&&+l.dn&&+l.length){const r=g(+l.dn);r.mlTr+=+l.length;r.mlTube+=(+l.length)*nC;r.mlPipe+=(+l.length)*nC;addRun(+l.dn,+l.length,l.bar,nC);}
    if(l.parent&&ids.has(l.parent)){const d0=dnOf(0);if(d0)g(d0).piq+=nC;}
    if(sess&&l.cond){['A','R'].forEach(c=>{const C=l.cond[c];if(!C||!Array.isArray(C.joints))return;C.joints.forEach(j=>{const e=Array.isArray(C.els)?C.els[j.idx]:null;const dn=+(j.dn||(e&&e.dn)||dnOf(j.idx||0))||0;if(dn)g(dn).soud++;});});}
    else if(Array.isArray(l.joints))l.joints.forEach(j=>{const dn=dnOf(+j.idx||0);if(dn)g(dn).soud+=nC;});});
  const rows=Object.values(by).filter(r=>r.soud||r.mlTr).sort((x,y)=>y.dn-x.dn).map(r=>({dn:r.dn,barres:r.runs.length?barresOf(r.runs):Math.ceil(r.mlPipe/12-1e-9),mlTube:Math.round(r.mlTube*10)/10,mlTr:Math.round(r.mlTr*10)/10,soud:r.soud,coudes:r.coudes,tes:r.tes,piq:r.piq,red:r.red,vannes:r.vannes,kits:r.kits,src:'tracé'}));
  const Tt=k=>rows.reduce((x,r)=>x+(r[k]||0),0);return {rows,tot:{barres:Tt('barres'),mlTube:Tt('mlTube'),mlTr:Math.round(Tt('mlTr')*10)/10,soud:Tt('soud'),coudes:Tt('coudes'),tes:Tt('tes'),piq:Tt('piq'),red:Tt('red'),vannes:Tt('vannes'),kits:Tt('kits')}};}
// ══ mise en place : affaire en devis, base de prix fictive, les deux tracés liés ══
await page.goto(BASE+'/index.html');await wait(600);await page.evaluate(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await wait(1200);
{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await wait(700);}
await newAff(N1,'Réseau de chaleur test Q');await click('tab|chiffrage');
await page.setInputFiles('#eq-app input[data-afprix]',{name:'fixture_prix.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:fs.readFileSync(path.join(HERE,'fixture_prix.xlsx'))});await wait(1500);
await page.evaluate(([s1,s2,n])=>{const T=window.TRACE;T.etude.addSite(s1);T.etude.addSite(s2);T.affaires.set(n,{sites:['trc_q1','trc_old']});},[SITE(LINES()),OLD,N1]);
const Q=await page.evaluate(()=>window.TRACE.etude.qty('trc_q1'));
console.log('0) quantités du tracé :',J(Q.tot),'· extrémités',J(Q.ext),'· tranches',Object.keys(Q.byTranche||{}).join(),'· zones',(Q.byZone||[]).map(z=>z.nom).join());
C.c0=!!(await page.evaluate(()=>window.TRACE.reg.get('prix','base')))&&Q.tot.soud===38&&Q.tot.purges===3&&Q.tot.vidanges===1&&Object.keys(Q.byTranche||{}).join()==='ferme,option 1'&&(Q.byZone||[]).map(z=>z.nom).join()==='Zone Nord,Zone Sud';

const fdl=async(fn)=>{const [d]=await Promise.all([page.waitForEvent('download',{timeout:8000}).catch(()=>null),fn()]);if(!d)return null;const p=await d.path();const buf=fs.readFileSync(p);let wb='';try{const z=unzipSync(new Uint8Array(buf));wb=strFromU8(z['xl/workbook.xml']||new Uint8Array());}catch(e){wb='';}return {name:d.suggestedFilename(),zip:buf.slice(0,2).toString()==='PK',sheets:(wb.match(/<sheet [^>]*name="([^"]+)"/g)||[]).map(x=>x.replace(/.*name="([^"]+)".*/,'$1')),n:buf.length};};
// ══ k1 · Commerce
await openAff(N1,'quantites');
const k1=await page.evaluate(()=>{const c=document.querySelector('#eq-app .card.qt[data-quanti="trc_q1"]');if(!c)return null;const first=document.querySelector('#eq-app .card');const flow=document.querySelector('#eq-app .cm-qflow');return {top:!!flow&&!!(c.compareDocumentPosition(flow)&Node.DOCUMENT_POSITION_FOLLOWING),
  kpis:[...c.querySelectorAll('.qt-k')].map(k=>k.querySelector('b').textContent.trim()+' '+k.querySelector('span').textContent.trim()),dn:[...c.querySelectorAll('table[data-qt=dn] tr')].slice(1).map(r=>[...r.children].map(td=>td.textContent.trim()).join('|')),
  ext:[...c.querySelectorAll('[data-qt=ext] .qt-gc > b')].map(b=>b.textContent.trim()),pen:(c.querySelector('[data-qt=pen]')||{}).textContent||'',pcs:c.querySelectorAll('table[data-qt=pcs] tr').length-1,xl:!!c.querySelector('[data-v="qtxlsx|trc_q1"]'),
  reste:!!document.querySelector('#eq-app .cm-qflow')};});
const n2=await page.evaluate(()=>document.querySelectorAll('#eq-app .card.qt').length);
console.log('k1) commerce :',J({k1,n2,Q:{soud:Q.tot.soud,mlTr:Q.tot.mlTr}}));
C.k1=!!k1&&k1.top&&k1.xl&&k1.reste&&n2===2&&k1.kpis.some(k=>new RegExp('^'+String(Q.tot.mlTr).replace('.',',')+' m de tranchée').test(k))&&k1.kpis.some(k=>k==='38 soudures')&&k1.dn.length===Q.rows.length+1&&/^Total\|/.test(k1.dn[k1.dn.length-1])
  &&k1.ext.includes('Sous-station · 3')&&k1.ext.includes('Chaufferie · 2')&&k1.ext.includes('Raccordement sur existant · 3')&&k1.ext.includes('Fin de ligne · 5')&&!k1.pen /* 09/12 soir (L23) : plus de carte Pénétrations au quantitatif */&&k1.pcs>=5;
await SHOT('quanti_commerce','#eq-app .card.qt[data-quanti="trc_q1"]');
// ══ k2 · Excel
const k2=await fdl(()=>page.evaluate(()=>document.querySelector('#eq-app [data-v="qtxlsx|trc_q1"]').click()));
console.log('k2) excel :',J(k2));C.k2=!!k2&&k2.zip&&/^Quantitatif_.*\.xlsx$/.test(k2.name)&&J(k2.sheets)===J(['Par DN','Extrémités','Pièces']);
// ══ k3 · Tracé Chantier → Récap
/* une étude s'ouvre dans le traceur de son affaire, jamais dans Tracé Chantier : le même tracé, dessiné comme CHANTIER (sans affaire) */
await page.evaluate(async(site)=>{const T=window.TRACE;site.id='trc_q2';site.name='Chantier test Q';site.fiche={ville:'Villefictive'};T.etude.addSite(site);T.renderHome();await T.openSiteFromHome('trc_q2');},SITE(LINES()));await wait(1800);
await page.evaluate(()=>{const T=window.TRACE;T.state.tab='recap';T.renderAll();});await wait(700);
const k3=await page.evaluate(()=>{const el=document.getElementById('recap');if(window.TRACE.state.siteId!=='trc_q2')return {pasOuvert:window.TRACE.state.siteId};const c=el&&el.querySelector('.card.qt');if(!c)return null;return {avant:!!c.closest('details'),ordre:[...el.querySelectorAll('h3,.card.qt')].map(x=>x.classList.contains('qt')?'QT':x.textContent.trim().slice(0,20)).slice(0,3),soud:[...c.querySelectorAll('.qt-k')].map(k=>k.querySelector('b').textContent.trim()+' '+k.querySelector('span').textContent.trim()),btn:!!el.querySelector('#qtXlsx')};});
const k3x=await fdl(()=>page.evaluate(()=>document.getElementById('qtXlsx').click()));
console.log('k3) récap :',J({k3,k3x}));
C.k3=!!k3&&!k3.avant&&k3.ordre[0]==='QT'&&k3.soud.includes('38 soudures')&&k3.btn&&!!k3x&&k3x.zip;
// ══ k4 · chantier en cours (démo) + téléphone
await page.evaluate(async()=>{const T=window.TRACE;T.state.userId='ethan';await T.openSiteFromHome('saintlo');});await wait(2200);
await page.evaluate(()=>{const T=window.TRACE;T.state.tab='recap';T.renderAll();});await wait(700);
const k4=await page.evaluate(()=>{const el=document.getElementById('recap');const seg=[...el.querySelectorAll('.recapSeg [data-recapvue]')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':''));return {seg,qtAvant:!!el.querySelector('.card.qt'),h3:[...el.querySelectorAll('h3')].some(h=>/Soudures par/.test(h.textContent))};});
await page.evaluate(()=>document.querySelector('#recap [data-recapvue="quanti"]').click());await wait(400);
k4.apres=await page.evaluate(()=>{const el=document.getElementById('recap');const c=el.querySelector('.card.qt');return {qt:!!c,dansDetails:!!(c&&c.closest('details')),h3:[...el.querySelectorAll('h3')].some(h=>/Soudures par/.test(h.textContent)),on:(el.querySelector('.recapSeg .on')||{}).textContent||''};});
await page.setViewportSize({width:390,height:844});await wait(400);
const ov=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
console.log('k4) chantier en cours :',J({k4,ov}),'console :',J(logs));C.k4=J(k4.seg)===J(['📊 Avancement*','📋 Quantitatif'])&&!k4.qtAvant&&k4.h3&&k4.apres.qt&&!k4.apres.dansDetails&&!k4.apres.h3&&/Quantitatif/.test(k4.apres.on)&&ov&&!logs.length;
await page.evaluate(()=>{window.TRACE.state.recapVue=null;});
console.log('RÉSULTATS',J(C));const ko=Object.keys(C).filter(k=>!C[k]);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();process.exit(ko.length?1:0);
