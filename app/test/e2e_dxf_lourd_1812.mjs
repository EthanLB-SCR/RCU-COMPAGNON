// e2e_dxf_lourd_1812.mjs — 18/12/2026 — traceur et DXF lourds (Ethan : « j'importe des DXF des fois un peu lourds qui rendent le dessin très très fastidieux,
// ça bug beaucoup ; choix des calques importés pour alléger par exemple ? et le système général »). Plan de BE 100 % FICTIF fabriqué ici (≈ 30 000 objets).
//  f1 fenêtre « calques à importer » : calques triés par poids, familles, total ; « Sans textes » décoche les calques de textes ; une case de plus à la main
//  f2 import : calques décochés absents du fond (plan.skipped), aucun texte, message « n calques non importés »
//  f3 même DXF réimporté : choix de la dernière fois repris ; « Annuler » n'ajoute rien
//  f4 « ◧ Calques » : masquer un calque à l'écran (plan.hide, fond redessiné, plus léger), retenu après rechargement
//  f5 calque du fond : #svgBg > #worldBg > (#aerial, #bg), sous le dessin ; #world ne contient plus les plans
//  f6 glisser : le fond suit par transformation CSS (aucun redessin pendant le geste), net à l'arrêt ; un long glisser ne redessine qu'en changeant de case
//  f7 molette : le réseau n'est redessiné qu'une fois à l'arrêt (plus à chaque cran) ; l'enregistrement aussi
//  f8 fluidité (indicatif, machine de test sans carte graphique) : glisser à plus de 30 images/s ; console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1366,height:820}});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|404|geopf|Failed to fetch/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>{logs.push('DIALOG: '+d.message().slice(0,120));d.accept().catch(()=>{});});
await page.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.href)&&/^https?:/.test(u.href),r=>r.fulfill({status:204,body:''}));
const C={};const J=x=>JSON.stringify(x);const wait=ms=>page.waitForTimeout(ms);
/* ── plan de BE fictif (Lambert 93, mètres) ── */
function dxfFictif(){let rs=7;const R=()=>{rs=(rs*16807)%2147483647;return (rs-1)/2147483646;};const X0=1355000,Y0=7210000,W=900,H=600;const o=[];const w=s=>o.push(s);const f=v=>v.toFixed(3);
  const lw=(lay,pts,cl)=>{w(`0\nLWPOLYLINE\n8\n${lay}\n90\n${pts.length}\n70\n${cl?1:0}\n`+pts.map(p=>`10\n${f(p[0])}\n20\n${f(p[1])}\n`).join(''));};
  const tx=(lay,x,y,h,t)=>w(`0\nTEXT\n8\n${lay}\n10\n${f(x)}\n20\n${f(y)}\n40\n${f(h)}\n1\n${t}\n50\n0\n`);
  const LAY=[['VOIRIE_BORDURE',9],['CADASTRE',30],['CADASTRE_NUM',30],['BATI',7],['BATI_HACH',252],['TOPO_POINTS',3],['TOPO_ALTI',3],['VEGETATION',96],['NOMS_RUES',7],['RCU_ALLER',1],['RCU_RETOUR',5]];
  w('0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1027\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n'+LAY.length+'\n'+LAY.map(([n,c])=>`0\nLAYER\n2\n${n}\n70\n0\n62\n${c}\n6\nCONTINUOUS\n`).join('')+'0\nENDTAB\n0\nENDSEC\n');
  w('0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n8\n0\n2\nARBRE\n70\n0\n10\n0\n20\n0\n3\nARBRE\n0\nCIRCLE\n8\n0\n10\n0\n20\n0\n40\n2.5\n0\nENDBLK\n8\n0\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n');
  for(let k=0;k<14;k++){const hz=k%2===0;const b=40+R()*(hz?H-80:W-80);const P=[];for(let i=0;i<40;i++){const u=i/39*(hz?W:H),v=b+8*Math.sin(i/6+k);P.push(hz?[X0+u,Y0+v]:[X0+v,Y0+u]);}
    [-6,6].forEach(d=>lw('VOIRIE_BORDURE',P.map(p=>hz?[p[0],p[1]+d]:[p[0]+d,p[1]])));tx('NOMS_RUES',P[12][0],P[12][1]+1,3,'RUE FICTIVE '+(k+1));
    if(k%2===0)for(let s0=0;s0<32;s0+=8){lw('RCU_ALLER',P.slice(s0,s0+9).map(p=>[p[0],p[1]+0.6]));lw('RCU_RETOUR',P.slice(s0,s0+9).map(p=>[p[0],p[1]-0.6]));}}
  for(let i=0;i<3200;i++){const cx=X0+R()*W,cy=Y0+R()*H,r=6+R()*10,n=6+Math.floor(R()*5);const P=[];for(let j=0;j<n;j++){const a=2*Math.PI*j/n;P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}lw('CADASTRE',P,true);tx('CADASTRE_NUM',cx,cy,1,'AB '+i);}
  for(let i=0;i<2000;i++){const cx=X0+R()*W,cy=Y0+R()*H,a=3+R()*5,b=2+R()*4;const P=[[cx-a,cy-b],[cx+a,cy-b],[cx+a,cy+b],[cx-a,cy+b]];lw('BATI',P,true);
    w(`0\nHATCH\n8\nBATI_HACH\n10\n0\n20\n0\n30\n0\n2\nSOLID\n70\n1\n71\n0\n91\n1\n92\n2\n72\n0\n73\n1\n93\n4\n`+P.map(p=>`10\n${f(p[0])}\n20\n${f(p[1])}\n`).join('')+'97\n0\n75\n0\n76\n1\n98\n0\n');}
  for(let i=0;i<8000;i++){const x=X0+R()*W,y=Y0+R()*H,z=140+R()*20;w(`0\nPOINT\n8\nTOPO_POINTS\n10\n${f(x)}\n20\n${f(y)}\n30\n${f(z)}\n`);tx('TOPO_ALTI',x+.3,y+.3,.4,z.toFixed(2));}
  for(let i=0;i<2000;i++)w(`0\nINSERT\n8\nVEGETATION\n2\nARBRE\n10\n${f(X0+R()*W)}\n20\n${f(Y0+R()*H)}\n41\n1\n42\n1\n50\n0\n`);
  w('0\nENDSEC\n0\nEOF\n');return Buffer.from(o.join(''),'utf8');}
const BUF=dxfFictif();const FILE={name:'plan_be_fictif.dxf',mimeType:'application/dxf',buffer:BUF};
const modalOn=()=>page.evaluate(()=>!!document.querySelector('#modal.show #dxfImpOk'));
const waitModal=async(ms=60000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await modalOn())return true;await wait(150);}return false;};
const waitPlan=async(n,ms=60000)=>{const t0=Date.now();while(Date.now()-t0<ms){const ok=await page.evaluate(n=>{const b=window.MAQ.state.bg;return !!(b&&b.plans&&b.plans.length>=n&&b.plans[n-1].drawing&&!document.querySelector('#prog'));},n);if(ok)return true;await wait(150);}return false;};
const rows=()=>page.evaluate(()=>[...document.querySelectorAll('#modal .dxfLays tr')].slice(1).map(tr=>({lay:tr.children[1].querySelector('b').textContent,on:tr.querySelector('input').checked,fam:tr.children[2].textContent,w:tr.querySelector('.dxfW span').textContent})));
await page.goto(BASE+'/traceur.html');await wait(500);await page.evaluate(()=>{localStorage.clear();indexedDB.deleteDatabase('trace-kv');});await page.reload();await wait(900);

/* ── f1 : fenêtre des calques ── */
await page.setInputFiles('#bgAdd',FILE);let o={modal:await waitModal()};
o.head=await page.evaluate(()=>document.querySelector('#modalBody .muted').textContent.slice(0,160));o.rows0=await rows();o.sum0=await page.evaluate(()=>document.getElementById('dxfImpSum').textContent);
await page.click('#modal [data-pre="txt"]');await wait(150);o.rows1=await rows();
await page.evaluate(()=>{const tr=[...document.querySelectorAll('#modal .dxfLays tr')].slice(1).find(t=>/^VEGETATION$/.test(t.children[1].querySelector('b').textContent));const c=tr.querySelector('input');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});await wait(120);
o.btn=await page.evaluate(()=>document.getElementById('dxfImpOk').textContent);o.sum1=await page.evaluate(()=>document.getElementById('dxfImpSum').textContent);
const off1=(await rows()).filter(r=>!r.on).map(r=>r.lay).sort();
const wN=s=>{const m=/([\d,]+)\s*(k|M)?/.exec(s.replace(/\s/g,''));if(!m)return 0;const v=parseFloat(m[1].replace(',','.'));return m[2]==='M'?v*1e6:m[2]==='k'?v*1e3:v;};
console.log('f1) fenêtre :',J({modal:o.modal,head:o.head,n:o.rows0.length,first:o.rows0.slice(0,3),off1,btn:o.btn,sum0:o.sum0.slice(0,80),sum1:o.sum1.slice(0,80)}));
C.f1=o.modal&&/plan_be_fictif\.dxf/.test(o.head)&&/objets sur \d+ calques/.test(o.head)&&o.rows0.length===10 /* les points topo (POINT) ne sont pas lus : pas de ligne */&&o.rows0.every(r=>r.on)&&wN(o.rows0[0].w)>=wN(o.rows0[1].w)&&wN(o.rows0[1].w)>=wN(o.rows0[2].w)
  &&o.rows0.some(r=>r.lay==='TOPO_ALTI'&&/textes 8/.test(r.fam))&&!o.rows0.some(r=>r.lay==='TOPO_POINTS')&&/lu en \d+,\d s/.test(o.head)&&J(off1)===J(['CADASTRE_NUM','NOMS_RUES','TOPO_ALTI','VEGETATION'])&&/Importer 6 calques/.test(o.btn)&&wN(o.sum1)<wN(o.sum0);

/* ── f2 : import sans ces calques ── */
await page.click('#dxfImpOk');o={ok:await waitPlan(1)};await wait(600);
o.plan=await page.evaluate(()=>{const P=window.MAQ.state.bg.plans[0];const tl=l=>{const i=(l||'').indexOf('/');return i<0?l:l.slice(0,i);};const lays=[...new Set(P.drawing.map(d=>tl(d.layer)))].sort();return {id:P.id,skipped:(P.skipped||[]).slice().sort(),lays,texts:P.drawing.filter(d=>d.text).length,n:P.drawing.length};});
o.flash=await page.evaluate(()=>{const f=document.getElementById('hint');return f&&f.style.display!=='none'?f.textContent:'';});
console.log('f2) import :',J(o));
C.f2=o.ok&&J(o.plan.skipped)===J(['CADASTRE_NUM','NOMS_RUES','TOPO_ALTI','VEGETATION'])&&!o.plan.lays.some(l=>o.plan.skipped.includes(l))&&o.plan.lays.includes('CADASTRE')&&o.plan.lays.includes('RCU_ALLER')&&o.plan.texts===0&&o.plan.n>5000&&/4 calques non importés/.test(o.flash);
const PID=o.plan.id;

/* ── f3 : réimport du même DXF : choix repris ; Annuler n'ajoute rien ── */
await page.setInputFiles('#bgAdd',FILE);o={modal:await waitModal()};o.memo=await page.evaluate(()=>/dernière fois est repris/.test(document.querySelector('#modalBody').textContent));o.off=(await rows()).filter(r=>!r.on).map(r=>r.lay).sort();
await page.click('#dxfImpCancel');await wait(600);o.n=await page.evaluate(()=>window.MAQ.state.bg.plans.length);o.closed=await page.evaluate(()=>!document.querySelector('#modal.show'));
console.log('f3) réimport :',J(o));
C.f3=o.modal&&o.memo&&J(o.off)===J(['CADASTRE_NUM','NOMS_RUES','TOPO_ALTI','VEGETATION'])&&o.n===1&&o.closed;

/* ── f4 : ◧ calques affichés ── */
await page.evaluate(()=>{const S=window.MAQ.state;const P=S.bg.plans[0];const b=window.MAQ.bg.tight(P.id);const svg=document.getElementById('svg');S.view.k=3;S.view.tx=svg.clientWidth/2-(b[0]+b[2])/2*3;S.view.ty=svg.clientHeight/2-(b[1]+b[3])/2*3;window.MAQ.applyView();});await wait(600);
o={len0:await page.evaluate(()=>document.getElementById('bg').innerHTML.length),r0:await page.evaluate(()=>window.MAQ.perf.bg())};
await page.evaluate(id=>window.MAQ.perf.vis(id),PID);await wait(250);o.visRows=await page.evaluate(()=>[...document.querySelectorAll('#modal .dxfVisLay')].length);
await page.evaluate(()=>{const tr=[...document.querySelectorAll('#modal .dxfLays tr')].find(t=>t.children[1]&&t.children[1].textContent==='CADASTRE');const c=tr.querySelector('input');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});await wait(400);
o.hide=await page.evaluate(()=>window.MAQ.state.bg.plans[0].hide);o.len1=await page.evaluate(()=>document.getElementById('bg').innerHTML.length);o.r1=await page.evaluate(()=>window.MAQ.perf.bg());
await page.click('#dxfVisOk');await wait(200);o.btnTxt=await page.evaluate(id=>{const b=document.querySelector(`#panel [data-act="plVis"][data-plan="${id}"]`);return b?b.textContent:'(onglet fermé)';},PID);
await page.reload();await waitPlan(1);await wait(900);o.after=await page.evaluate(()=>window.MAQ.state.bg.plans[0].hide||null);
console.log('f4) calques affichés :',J(o));
C.f4=o.visRows===6&&J(o.hide)===J(['CADASTRE'])&&o.len1<o.len0*0.8&&o.r1>o.r0&&J(o.after)===J(['CADASTRE']);

/* ── f5 : calque du fond ── */
o=await page.evaluate(()=>{const sb=document.getElementById('svgBg');const wb=document.getElementById('worldBg');return {kids:wb?[...wb.children].map(c=>c.id):null,inWorld:!!document.querySelector('#world #bg'),z:getComputedStyle(sb).zIndex,pe:getComputedStyle(sb).pointerEvents,wc:getComputedStyle(sb).willChange,before:sb.compareDocumentPosition(document.getElementById('svg'))&Node.DOCUMENT_POSITION_FOLLOWING?true:false};});
console.log('f5) calque :',J(o));
C.f5=J(o.kids)===J(['aerial','bg'])&&!o.inWorld&&o.z==='-1'&&o.pe==='none'&&/transform/.test(o.wc)&&o.before;

/* ── f6 : glisser ── */
await page.evaluate(()=>{const S=window.MAQ.state;const P=S.bg.plans[0];const b=window.MAQ.bg.tight(P.id);const svg=document.getElementById('svg');S.view.k=4;S.view.tx=svg.clientWidth/2-(b[0]+b[2])/2*4;S.view.ty=svg.clientHeight/2-(b[1]+b[3])/2*4;window.MAQ.applyView();});await wait(700);
const box=await page.evaluate(()=>{const r=document.getElementById('svg').getBoundingClientRect();return [r.left,r.top,r.width,r.height];});const cx=box[0]+box[2]/2,cy=box[1]+box[3]/2;
o={r0:await page.evaluate(()=>window.MAQ.perf.bg())};await page.mouse.move(cx,cy);await page.mouse.down({button:'middle'});for(let i=1;i<=10;i++)await page.mouse.move(cx+i*6,cy+i*2);
o.during=await page.evaluate(()=>({tf:window.MAQ.perf.layerTf(),r:window.MAQ.perf.bg()}));await page.mouse.up({button:'middle'});await wait(450);o.afterSmall=await page.evaluate(()=>({tf:window.MAQ.perf.layerTf(),r:window.MAQ.perf.bg()}));
const r1=o.afterSmall.r;await page.mouse.move(cx-500,cy);await page.mouse.down({button:'middle'});
await page.evaluate(()=>{window.__fr=[];let last=performance.now();const loop=t=>{window.__fr.push(t-last);last=t;window.__frId=requestAnimationFrame(loop);};window.__frId=requestAnimationFrame(loop);});
const tp=Date.now();for(let i=1;i<=60;i++)await page.mouse.move(cx-500+i*20,cy+i*4);await page.mouse.up({button:'middle'});const msPan=Date.now()-tp;await wait(450);
const F=await page.evaluate(()=>{cancelAnimationFrame(window.__frId);return window.__fr.slice(1);});o.bigR=(await page.evaluate(()=>window.MAQ.perf.bg()))-r1;o.fps=+(F.length/((msPan+450)/1000)).toFixed(1);
console.log('f6) glisser :',J(o));const fps6=o.fps;
C.f6=/translate\(/.test(o.during.tf)&&o.during.r===o.r0&&o.afterSmall.tf===''&&o.afterSmall.r-o.r0<=1&&o.bigR>=1&&o.bigR<=8;

/* ── f7 : molette ── */
o={n0:await page.evaluate(()=>window.MAQ.perf.net())};await page.mouse.move(cx,cy);for(let i=0;i<6;i++){await page.mouse.wheel(0,-120);await wait(30);}
o.nDuring=await page.evaluate(()=>window.MAQ.perf.net());await wait(500);o.n1=await page.evaluate(()=>window.MAQ.perf.net());o.k=await page.evaluate(()=>+window.MAQ.state.view.k.toFixed(2));
console.log('f7) molette :',J(o));
C.f7=o.nDuring-o.n0<=1&&o.n1-o.n0>=1&&o.n1-o.n0<=2 /* 6 crans : 1 redessin à l'arrêt (2 si le geste dépasse 0,35 s) au lieu de 6 */&&o.k>8;

/* ── f8 : fluidité, console ── */
console.log('f8) fluidité :',J({fps:fps6,logs}));
C.f8=fps6>30&&logs.length===0;
await browser.close();
const ok=Object.values(C).every(Boolean);console.log(J(C));console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC',Object.entries(C).filter(([,v])=>!v).map(([k])=>k).join(' '));process.exit(ok?0:1);
