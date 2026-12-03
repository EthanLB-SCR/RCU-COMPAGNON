// e2e_dxf.mjs — plan de fond DXF dans le traceur : fond automatique, options des calques, retour après F5, enregistrement → appli avec le fond.
// 03/12/2026 : plan FICTIF généré par le test (avant : un vrai plan pris sur un poste, absent ailleurs → le test ne se jouait jamais) + vrais contrôles d1–d5.
// Captures dans test/ (ignorées par git). Un vrai plan reste possible pour mesurer le temps : node test/e2e_dxf.mjs <fichier.dxf> (les contrôles d1–d5 sont écrits pour le plan fictif).
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
const ouvreFond=async p=>{if(!(await p.isVisible('#popFond.show').catch(()=>false))&&await p.isVisible('#tbFond').catch(()=>false))await p.click('#tbFond');}; /* 03/12/2026 : les outils de fond sont rangés dans le menu « Fond » de la barre (traceur allégé) */
const BASE=process.env.BASE||'http://localhost:8765';
/* quartier inventé (coordonnées rondes, rues « fictives ») : 12 × 12 îlots de 80 m — bordures de voirie, parcelles, bâtiments numérotés, arbres,
   et un réseau de chaleur PROJET (calques RCU aller / retour + DN en texte) ≈ 4 400 objets */
function planFictif(){
  const X0=300000,Y0=6700000,B=80,N=12,W=N*B;const f=v=>(+v).toFixed(3);const E=[];
  const line=(lay,x1,y1,x2,y2)=>E.push('0','LINE','8',lay,'10',f(x1),'20',f(y1),'30','0','11',f(x2),'21',f(y2),'31','0');
  const poly=(lay,pts,closed)=>{E.push('0','LWPOLYLINE','8',lay,'90',String(pts.length),'70',closed?'1':'0');pts.forEach(([x,y])=>E.push('10',f(x),'20',f(y)));};
  const text=(lay,x,y,h,t,rot)=>{E.push('0','TEXT','8',lay,'10',f(x),'20',f(y),'30','0','40',f(h),'1',t);if(rot)E.push('50',f(rot));};
  const circle=(lay,x,y,r)=>E.push('0','CIRCLE','8',lay,'10',f(x),'20',f(y),'30','0','40',f(r));
  for(let i=0;i<=N;i++){const c=i*B;for(let k=0;k<N;k++){const a=k*B+6,b=(k+1)*B-6;
      line('VOIRIE_BORDURE',X0+a,Y0+c-6,X0+b,Y0+c-6);line('VOIRIE_BORDURE',X0+a,Y0+c+6,X0+b,Y0+c+6);line('VOIRIE_BORDURE',X0+c-6,Y0+a,X0+c-6,Y0+b);line('VOIRIE_BORDURE',X0+c+6,Y0+a,X0+c+6,Y0+b);}
    text('TEXTE_RUES',X0+W/2,Y0+c+1,3,'Rue fictive '+(i+1));text('TEXTE_RUES',X0+c-1,Y0+W/2,3,'Avenue fictive '+(i+1),90);}
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=X0+i*B+6,y=Y0+j*B+6,s=B-12;
    for(let p=1;p<4;p++)line('CADASTRE_LIMITE',x+p*s/4,y,x+p*s/4,y+s);line('CADASTRE_LIMITE',x,y+s/2,x+s,y+s/2);
    for(let p=0;p<4;p++)for(let q=0;q<2;q++){const bx=x+p*s/4+3,by=y+q*s/2+3,bw=s/4-6,bh=s/2-10;poly('BATI',[[bx,by],[bx+bw,by],[bx+bw,by+bh],[bx,by+bh]],true);text('TEXTE_RUES',bx+1,by+1,1.5,String((i*N+j)*8+p*2+q+1));}
    for(let t=0;t<6;t++)circle('VEGETATION_ARBRES',x+3+t*s/6,y-3,1.5);}
  const tube=(pts,dn)=>{poly('RCU_PROJET_ALLER',pts,false);poly('RCU_PROJET_RETOUR',pts.map(([x,y])=>[x+0.5,y+0.5]),false);const [a,b]=pts;text('RCU_TEXTE',(a[0]+b[0])/2,(a[1]+b[1])/2+1.2,1,'DN'+dn);};
  const yA=Y0+5*B;tube([[X0+B,yA],[X0+W-B,yA]],200);
  for(let i=1;i<N-1;i++){const xa=X0+i*B+B/2,sg=i%2?1:-1;tube([[xa,yA],[xa,yA+sg*B*0.8],[xa+(i%3)*8,yA+sg*B*1.6]],i%2?80:65);}
  const file=join(tmpdir(),'trace_e2e_dxf_fictif.dxf');
  writeFileSync(file,['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES',...E,'0','ENDSEC','0','EOF'].join('\n'));return file;}
const FICTIF=!process.argv[2];const FILE=process.argv[2]||planFictif();
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined, args:['--js-flags=--max-old-space-size=4096']});
const page=await browser.newPage({viewport:{width:1400,height:900}});const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('dialog',d=>{logs.push('DIALOG: '+d.message().slice(0,200));d.accept();});
const C={};
await page.goto(BASE+'/traceur.html');await page.waitForTimeout(400);await page.evaluate(()=>{localStorage.clear();indexedDB.deleteDatabase('trace-kv');});await page.reload();await page.waitForTimeout(400);
/* 03/12/2026 : plans de fond multiples (depuis le 14/10) — le fichier s'ajoute par « ＋ Plan » (#bgAdd, avant #bgFile) et vit dans state.bg.plans (avant state.bg.drawing) */
const plan0=()=>page.evaluate(()=>{const b=window.MAQ.state.bg;const P=b&&b.plans&&b.plans[0];return {plans:b&&b.plans?b.plans.length:0,kind:P&&P.kind,traits:P&&P.drawing?P.drawing.length:0,net:P&&P.drawing?P.drawing.filter(d=>d.net).length:0,origin:b&&b.origin,paths:document.querySelectorAll('#bg path').length};});
const t0=Date.now();await page.setInputFiles('#bgAdd',FILE);
// fond automatique : attendre la fin du dessin
await page.waitForFunction(()=>{const b=window.MAQ.state.bg;const P=b&&b.plans&&b.plans[0];return P&&P.drawing&&P.drawing.length&&!document.querySelector('#prog');},null,{timeout:900000});await page.waitForTimeout(300);
let out=await plan0();
console.log('fond auto',((Date.now()-t0)/1000).toFixed(1),'s',JSON.stringify(out));const traits0=out.traits;
C.d1=out.plans===1&&out.kind==='dxf'&&out.traits>2000&&out.net>0&&out.paths>0; /* d1 fond automatique : le plan est dessiné, les calques du réseau reconnus */
// options : la modale s'ouvre et se ferme
await ouvreFond(page);await page.click('#bgLayers');await page.waitForSelector('#dxfOk',{timeout:5000});out=await page.evaluate(()=>{const rows=[...document.querySelectorAll('.dxfLay')];return {layers:rows.length,checked:rows.filter(c=>c.checked).map(c=>c.closest('tr').children[1].textContent).slice(0,6)};});console.log('options',JSON.stringify(out));await page.click('#dxfCancel');await page.waitForTimeout(200);
const optFerme=!(await page.isVisible('#dxfOk').catch(()=>false));
C.d2=out.layers>=6&&out.checked.length>0&&optFerme; /* d2 options : un calque par ligne, des calques cochés, Annuler ferme */
await page.screenshot({path:new URL('./e2e_dxf_bg.png',import.meta.url).pathname});
// F5 : le fond revient depuis IndexedDB
await page.reload();await page.waitForTimeout(2500);await page.waitForFunction(()=>{const b=window.MAQ.state.bg;const P=b&&b.plans&&b.plans[0];return P&&P.drawing&&P.drawing.length;},null,{timeout:30000}).catch(()=>{});
out=await plan0();console.log('après F5:',JSON.stringify(out));
C.d3=out.plans===1&&out.traits===traits0&&out.paths>0; /* d3 F5 : le même fond revient */
// tracer une ligne au milieu du fond et enregistrer → appli avec le fond
await page.evaluate(()=>{const S=window.MAQ.state;let x0=1e12,y0=1e12,x1=-1e12,y1=-1e12;S.bg.plans[0].drawing.forEach(d=>(d.pts||[]).forEach(([x,y])=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}));const cx=(x0+x1)/2,cy=(y0+y1)/2;S.lines=[{id:'L1',name:'L1',dn:100,bar:12,pts:[[cx-40,cy],[cx+40,cy]],specials:[],parent:null}];S.seq=2;window.MAQ.setMode('select');window.MAQ.rebuild();});
await page.click('#bSave');await page.waitForTimeout(200);await page.click('#svOk');await page.waitForTimeout(3000);
out=await page.evaluate(()=>document.querySelector('#modalBody')?document.querySelector('#modalBody').textContent.slice(0,200):'');console.log('enregistré:',out);
await page.click('#svGo');await page.waitForTimeout(4000);
out=await page.evaluate(()=>({site:document.querySelector('#siteSel').value,bgPaths:document.querySelectorAll('#bg path').length,els:document.querySelectorAll('#net g.el').length,zoom:document.querySelector('.zoominfo')?document.querySelector('.zoominfo').textContent:''}));console.log('appli:',JSON.stringify(out));
C.d4=!!out.site&&out.bgPaths>0&&out.els>0; /* d4 appli : le chantier enregistré s'ouvre avec son fond et la ligne tracée */
await page.screenshot({path:new URL('./e2e_dxf_app.png',import.meta.url).pathname});
console.log(logs);C.d5=!logs.some(l=>/PAGEERROR/.test(l)); /* d5 aucune erreur de page */
if(!FICTIF){console.log('plan fourni : contrôles écrits pour le plan fictif, à lire à titre indicatif',JSON.stringify(C));await browser.close();process.exit(0);}
console.log('RÉSULTATS',JSON.stringify(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
