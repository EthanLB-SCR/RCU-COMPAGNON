// e2e_trac_fcgeo_1012.mjs — 10/12/2026 (Ethan, en séance) — réseau et coordonnées FICTIFS, tuiles IGN interceptées (aucun réseau extérieur).
//  « la fausse coupe à 9°, ça doit passer sur un coude à 15° » :
//  g1  sommet à 9° → un COUDE de 15° (le reste, 6°, en petite fausse coupe), plus de « FC 9° » ; sommet à 5° → fausse coupe 5° (pas de coude) ; 2° → simple déviation
//  « la vue aérienne demande de caler dans le Concepteur alors qu'à l'enregistrement ça se cale direct parce que le DXF était géoréférencé ; caler c'est s'il n'y a
//    pas de géoréférencement » :
//  g2  tracé dont l'origine DXF est en Lambert 93 : « 📍 Vue aérienne » → la photo s'affiche tout de suite (géoréférencement repris du DXF, même calcul que
//      l'appli), message « rien à caler », pas de champ d'adresse obligatoire ; ⌖ Caler n'est plus demandé
//  g3  plan DXF déplacé à la main (✥) : le géoréférencement suit le plan (transformation composée) ; tracé sans coordonnées : rien d'automatique (adresse, calage)
//  g4  console propre
import { chromium } from 'playwright';
import {geoOfOrigin,planToLonLat,CRS} from '../src/geo.js';
const BASE=process.env.BASE||'http://localhost:8765';
const C={};const logs=[];const J=x=>JSON.stringify(x);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1400,height:900},deviceScaleFactor:1});const page=await ctx.newPage();const wait=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|ign\.fr|tile|nominatim/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
const PNG1=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
await page.route(u=>/geopf|ign\.fr|tile\.openstreetmap|arcgis|nominatim|geo\.api/.test(u.hostname),r=>/wmts|tile/i.test(r.request().url())?r.fulfill({status:200,contentType:'image/png',body:PNG1}):r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await page.goto(BASE+'/traceur.html');await wait(300);await page.evaluate(()=>{try{localStorage.clear();}catch(e){}});await page.reload();await wait(900);
await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});
/* g1 — angles : 0,0 → 40,0 → sommet à 9° → … ; 5° ; 2° */
const g1=await page.evaluate(()=>{const M=window.MAQ;const S=M.state;const d=a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];let p=[0,0],h=0;const pts=[p.slice()];
  const seg=(L,turn)=>{h+=turn;const v=d(h);p=[p[0]+v[0]*L,p[1]+v[1]*L];pts.push(p.map(x=>+x.toFixed(4)));};seg(40,0);seg(40,9);seg(40,5);seg(40,2);
  S.lines=[{id:'L1',name:'Angles fictifs',dn:150,bar:12,pts,specials:[],parent:null,inv:true}];S.seq=2;S.siteRef=null;M.setMode('select');M.rebuild();
  const B=S.built.L1;const out={};['A','R'].forEach(c=>{const P=B[c].pieces;out[c]={bends:P.filter(x=>x.kind==='bend').map(x=>x.angle),fc:B[c].welds.filter(w=>w.fc).map(w=>+Math.abs(w.dev||0).toFixed(1))};});
  return {out,fcMax:M.rules.fausseCoupeMax};});
console.log('g1 angles :',J(g1));
C.g1=g1.fcMax===7.5&&['A','R'].every(c=>J(g1.out[c].bends)===J([15])&&g1.out[c].fc.some(x=>Math.abs(x-5)<0.6)&&!g1.out[c].fc.some(x=>Math.abs(x-9)<0.6)&&g1.out[c].fc.some(x=>Math.abs(x-6)<0.6)&&!g1.out[c].fc.some(x=>x<2.5));
/* g2 — origine DXF en Lambert 93 (fictive, près d'Angers) : la vue aérienne sans adresse ni calage */
const O={x0:432000,y1:6716000};
const g2=await page.evaluate(O=>{const M=window.MAQ;const S=M.state;S.lines=[{id:'L1',name:'Réseau géoréférencé fictif',dn:100,bar:12,pts:[[100,200],[160,200],[160,240]],specials:[],parent:null,inv:true}];S.seq=2;
  M.fond.reset();S.bg={show:true,active:null,origin:{x0:O.x0,y1:O.y1},plans:[]};M.rebuild();
  const before=JSON.stringify(M.fond.aer().geo);M.fond.openAer();const a=M.fond.aer();const box=document.querySelector('#modalBody .t2aer');
  return {before,geo:a.geo,show:a.show,msg:(document.querySelector('#modalBody .t2msg')||{}).textContent||'',layer:!!(box&&box.querySelector('[data-t2="aerLayer"]')),cal:!!(box&&box.querySelector('[data-t2="calOpen"]')),btn:(document.getElementById('bAer')||{}).textContent||''};},O);
await wait(400);const tiles=await page.evaluate(()=>window.MAQ.fond.tiles());
/* le même calcul que l'appli (geoOfSite / geoOfOrigin) sur le milieu du réseau */
const ref=geoOfOrigin(O,[130,220]);const ll=g2.geo?planToLonLat(g2.geo,[160,240]):null,llRef=ref?planToLonLat({crs:ref.crs,aff:ref.aff},[160,240]):null;
console.log('g2 vue aérienne :',J({g2:{...g2,geo:g2.geo&&{crs:g2.geo.crs,src:g2.geo.src,aff:g2.geo.aff}},tiles,ll,llRef}));
C.g2=g2.before==='null'&&!!g2.geo&&g2.geo.src==='dxf'&&g2.geo.crs==='EPSG:2154'&&g2.show===true&&/rien à caler/.test(g2.msg)&&g2.layer&&/✓/.test(g2.btn)&&tiles>0&&!!ll&&!!llRef&&Math.abs(ll[0]-llRef[0])<1e-9&&Math.abs(ll[1]-llRef[1])<1e-9;
await page.evaluate(()=>{const m=document.getElementById('modal');if(m)m.classList.remove('show');});
/* g3 — plan DXF déplacé à la main de (+10, −5) : la vue aérienne suit le plan ; tracé sans coordonnées : rien */
const g3=await page.evaluate(O=>{const M=window.MAQ;const S=M.state;M.fond.reset();
  S.bg={show:true,active:'P1',origin:{x0:O.x0,y1:O.y1},plans:[{id:'P1',kind:'dxf',name:'Plan BE fictif',show:true,opacity:.5,transform:{tx:10,ty:-5,rot:0,k:1},drawing:[],bbox:[0,0,300,300],origin:{x0:O.x0,y1:O.y1},geo:'coords'}]};M.rebuild();
  M.fond.openAer();const g=M.fond.aer().geo;document.getElementById('modal').classList.remove('show');
  M.fond.reset();S.bg={show:true,active:null,origin:{x0:0,y1:0},plans:[]};M.rebuild();M.fond.openAer();const none=M.fond.aer().geo;const addr=!!document.querySelector('#modalBody [data-t2="aerAddr"]');document.getElementById('modal').classList.remove('show');
  return {aff:g&&g.aff,none,addr};},O);
console.log('g3 plan déplacé, sans coordonnées :',J(g3));
/* un point du réseau (q) = point du plan p + (10, −5) → X = x0 + (q.x − 10), Y = y1 − (q.y + 5) */
C.g3=!!g3.aff&&Math.abs(g3.aff.a-1)<1e-9&&Math.abs(g3.aff.d+1)<1e-9&&Math.abs(g3.aff.e-(O.x0-10))<1e-6&&Math.abs(g3.aff.f-(O.y1-5))<1e-6&&g3.none===null&&g3.addr;
console.log('console :',J(logs));C.g4=!logs.length;
const ko=Object.entries(C).filter(([k,v])=>!v).map(([k])=>k);console.log(J(C));console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();
