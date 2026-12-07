// e2e_trac_bout_0712.mjs — 07/12/2026 soir (Ethan, Word v2 L7 : « je n'arrive pas à supprimer un tronçon quand je pars du bout de la ligne ; ça me dit qu'il y a
// une antenne alors qu'elles sont beaucoup plus loin ; "utilise Raccourcir" pas clair ; ailleurs ça marche »). ✂ Retirer un tronçon qui touche un bout de la ligne :
// c'est CE bout qui part. Réseau FICTIF, aucun réseau extérieur.
//  b1  par la FIN (deux clics, le 2e sur le bout) : la ligne s'arrête au 1er clic, rien d'autre ne bouge (antennes, vannes) ; Ctrl+Z → ligne entière
//  b2  par le DÉBUT : la ligne repart du 2e clic (◉ départ libre), pièces et antennes à la même place sur le plan, PK recalés ; DN gardé ; Ctrl+Z
//  b3  par le DÉBUT, au-delà de la réduction : la ligne garde le DN d'après la réduction ; réduction et vanne du morceau retirées (confirmation qui les cite)
//  b4  une antenne part du début à retirer : refusé, message qui la nomme avec son PK ; le mode ✂ repart du DÉBUT (clic suivant = nouveau début)
//  b5  les deux bouts (toute la ligne) : refusé, « Supprimer la ligne » ; ligne intacte
//  b6  une antenne (départ sur un té) : son début → refusé (message clair) ; sa fin → retirée
//  b7  chantier enregistré, soudures faites : retirer le début → gros avertissement ; enregistré : les soudures faites plus loin gardent numéro et état ; console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const C={};const logs=[];const J=x=>JSON.stringify(x);const dlg=[];let dlgAccept=true;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1400,height:900},deviceScaleFactor:1});const page=await ctx.newPage();const wait=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|ign\.fr|tile|nominatim/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>{dlg.push(d.message().slice(0,400));(dlgAccept?d.accept():d.dismiss()).catch(()=>{});});
await page.route(u=>/geopf|ign\.fr|tile\.openstreetmap|arcgis|nominatim|geo\.api/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await page.goto(BASE+'/traceur.html');await wait(300);await page.evaluate(()=>{try{localStorage.clear();}catch(e){}});await page.reload();await wait(900);
await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});
const toScreen=async(wx,wy)=>page.evaluate(([x,y])=>{const v=window.MAQ.state.view;const r=document.getElementById('svg').getBoundingClientRect();return [r.left+x*v.k+v.tx,r.top+y*v.k+v.ty];},[wx,wy]);
const clickW=async(x,y)=>{const s=await toScreen(x,y);await page.mouse.move(s[0],s[1]);await wait(60);await page.mouse.click(s[0],s[1]);await wait(160);};
/* réseau fictif (le même que e2e_trac_troncon_0312) : L1 DN150 0,0 → 120,0 → 120,90 (210 m) ; réduction → DN100 à PK 60 ; vannes PK 30, 80, 160 ;
   antenne L2 DN80 à PK 150 ; antenne L3 DN65 à PK 85 */
const reseau=()=>page.evaluate(()=>{const M=window.MAQ;const S=M.state;
  S.lines=[{id:'L1',name:'Feeder fictif',dn:150,bar:12,pts:[[0,0],[120,0],[120,90]],specials:[{id:'r1',type:'reducer',m:60,dn2:100},{id:'v1',type:'valve',m:30},{id:'v2',type:'valve',m:80},{id:'v3',type:'valve',m:160}],parent:null,inv:true},
    {id:'L2',name:'Antenne aval',dn:80,bar:12,pts:[[120,30],[150,30]],specials:[],parent:{line:'L1',m:150,side:1},inv:true},
    {id:'L3',name:'Antenne tronçon',dn:65,bar:12,pts:[[85,0],[85,-25]],specials:[],parent:{line:'L1',m:85,side:-1},inv:true}];
  S.seq=4;S.siteRef=null;M.setMode('select');M.rebuild();S.view={k:3.5,tx:120,ty:180};M.applyView();M.rebuild();});
const lignes=()=>page.evaluate(()=>window.MAQ.state.lines.map(l=>({id:l.id,name:l.name,dn:l.dn,n:l.pts.length,L:+l.pts.reduce((s,p,i,a)=>i?s+Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0,0).toFixed(2),st:l.startType||'',et:l.endType||'',par:l.parent?l.parent.line+'@'+(+l.parent.m).toFixed(2):'',sp:(l.specials||[]).map(s=>s.id+'@'+(+s.m).toFixed(2)).join(' '),p0:l.pts[0].map(v=>+v.toFixed(2))})));
const ou=()=>page.evaluate(()=>{const S=window.MAQ.state;const at=(pts,m)=>{let d=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const s=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d+s>=m-1e-9){const t=s?(m-d)/s:0;return [+(a[0]+(b[0]-a[0])*t).toFixed(2),+(a[1]+(b[1]-a[1])*t).toFixed(2)];}d+=s;}return null;};
  const o={};S.lines.forEach(l=>{(l.specials||[]).forEach(s=>{if(!s.atEnd)o[s.id]=at(l.pts,+s.m);});if(l.parent){const P=S.lines.find(x=>x.id===l.parent.line);o['dep:'+l.id]=P?at(P.pts,+l.parent.m):null;}});return o;});
const memePlace=(a,b)=>Object.keys(b).every(k=>a[k]&&b[k]&&Math.hypot(a[k][0]-b[k][0],a[k][1]-b[k][1])<0.02);
const sel=id=>page.evaluate(id=>{const M=window.MAQ;M.setMode('select');M.state.sel={kind:'line',id};M.state.tab='sel';M.rebuild();},id);
const hint=()=>page.evaluate(()=>document.getElementById('hint').textContent);
const mode=()=>page.evaluate(()=>({mode:window.MAQ.state.mode,m1:window.MAQ.state.gap?window.MAQ.state.gap.m1:undefined}));
const ciseaux=async id=>{await sel(id);await page.click('#panel [data-act="gapLine"]');await wait(120);};
const L1=L=>L.find(l=>l.id==='L1');
let o;
/* b1 — par la FIN */
await reseau();o={};const av1=await ou();await ciseaux('L1');dlg.length=0;await clickW(120,60);await clickW(120,90);await wait(250);
o.h=await hint();o.L=await lignes();o.ou=await ou();o.m=await mode();o.dlg=dlg.slice();
await page.keyboard.press('Control+z');await wait(250);o.u=L1(await lignes()).L;
console.log('b1 par la fin :',J(o));
C.b1=/Fin retirée \(30 m\)/.test(o.h)&&/s'arrête maintenant à 180 m/.test(o.h)&&Math.abs(L1(o.L).L-180)<0.02&&o.L.length===3&&/v3@160\.00/.test(L1(o.L).sp)&&o.L.find(l=>l.id==='L2').par==='L1@150.00'&&memePlace(o.ou,av1)&&o.m.mode==='select'&&!o.dlg.length&&Math.abs(o.u-210)<0.02;
/* b2 — par le DÉBUT */
await reseau();o={};const av2=await ou();await ciseaux('L1');dlg.length=0;await clickW(0,0);await clickW(20,0);await wait(250);
o.h=await hint();o.L=await lignes();o.ou=await ou();o.m=await mode();o.dlg=dlg.slice();
await sel('L1');o.deb=await page.evaluate(()=>(document.getElementById('lineStart')||{}).value||'');o.libre=await page.evaluate(()=>document.querySelectorAll('#net circle.libre').length);
await page.keyboard.press('Control+z');await wait(250);o.u=L1(await lignes());
console.log('b2 par le début :',J(o));
const b2=L1(o.L);
C.b2=/Début retiré \(20 m\)/.test(o.h)&&/fait 190 m/.test(o.h)&&b2&&Math.abs(b2.L-190)<0.02&&J(b2.p0)===J([20,0])&&b2.st==='libre'&&b2.dn===150&&/r1@40\.00/.test(b2.sp)&&/v1@10\.00/.test(b2.sp)&&/v2@60\.00/.test(b2.sp)&&/v3@140\.00/.test(b2.sp)
  &&o.L.find(l=>l.id==='L2').par==='L1@130.00'&&o.L.find(l=>l.id==='L3').par==='L1@65.00'&&memePlace(o.ou,av2)&&o.m.mode==='select'&&o.dlg.length===1&&/départ libre/.test(o.dlg[0])&&o.deb==='libre'&&o.libre>=1
  &&Math.abs(o.u.L-210)<0.02&&o.u.st===''&&J(o.u.p0)===J([0,0]);
/* b3 — par le DÉBUT, au-delà de la réduction (L3 enlevée pour que PK 0 → 70 soit libre d'antenne) */
await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});o={};const av3=await ou();
dlg.length=0;o.r=await page.evaluate(()=>window.MAQ.gapLine('L1',0,70));await wait(200);o.L=await lignes();o.ou=await ou();o.dlg=dlg.slice();
console.log('b3 au-delà de la réduction :',J(o));
const b3=L1(o.L);delete av3.r1;delete av3.v1;
C.b3=/Début retiré \(70 m\)/.test(o.r||'')&&b3&&b3.dn===100&&Math.abs(b3.L-140)<0.02&&!/r1|v1/.test(b3.sp)&&/v2@10\.00/.test(b3.sp)&&/v3@90\.00/.test(b3.sp)&&o.L.find(l=>l.id==='L2').par==='L1@80.00'&&memePlace(o.ou,av3)
  &&o.dlg.length===1&&/réduction →DN100 PK 60/.test(o.dlg[0])&&/vanne PK 30/.test(o.dlg[0]);
/* b4 — une antenne part du début à retirer : refusé, le mode ✂ repart du DÉBUT */
await reseau();o={};await ciseaux('L1');dlg.length=0;await clickW(0,0);await clickW(90,0);await wait(250);
o.h=await hint();o.L=L1(await lignes());o.m=await mode();o.dlg=dlg.slice();
await clickW(100,0);o.m2=await mode();await page.keyboard.press('Escape');await wait(150);
console.log('b4 antenne au début :',J(o));
C.b4=/l'antenne « Antenne tronçon » \(PK 85 m\) part du morceau à retirer \(PK 0 → 90 m\)/.test(o.h)&&Math.abs(o.L.L-210)<0.02&&o.m.mode==='gap'&&o.m.m1===null&&!o.dlg.length&&o.m2.mode==='gap'&&Math.abs(o.m2.m1-100)<0.05;
/* b5 — toute la ligne */
await reseau();o={};await ciseaux('L2');await clickW(120,30);await clickW(150,30);await wait(250);o.h=await hint();o.n=(await lignes()).length;o.m=await mode();await page.keyboard.press('Escape');await wait(150);
console.log('b5 toute la ligne :',J(o));
C.b5=/c'est toute la ligne « Antenne aval » : pour l'enlever, 🗑 Supprimer la ligne/.test(o.h)&&o.n===3&&o.m.m1===null;
/* b6 — une antenne : début refusé, fin retirée */
await reseau();o={};o.deb=await page.evaluate(()=>window.MAQ.gapLine('L2',0,10));o.h=await hint();o.L2a=(await lignes()).find(l=>l.id==='L2');
o.fin=await page.evaluate(()=>window.MAQ.gapLine('L2',20,30));o.L2b=(await lignes()).find(l=>l.id==='L2');
console.log('b6 antenne :',J(o));
C.b6=o.deb===false&&/« Antenne aval » part d'un té de « Feeder fictif » : son début ne se retire pas/.test(o.h)&&Math.abs(o.L2a.L-30)<0.02&&/Fin retirée \(10 m\)/.test(o.fin||'')&&Math.abs(o.L2b.L-20)<0.02&&o.L2b.par==='L1@150.00';
/* b7 — chantier enregistré, soudures faites (au début ET plus loin) : retirer le début */
const enregistre=async(nom)=>{await page.keyboard.press('Escape');await page.evaluate(()=>window.MAQ.setMode('select'));await page.click('#bSave');await wait(250);if(nom)await page.fill('#svName',nom);dlg.length=0;await page.click('#svOk');await wait(1500);
  const r={dlg:dlg.slice()};await page.click('#svStay').catch(()=>{});await wait(200);return r;};
const welds=()=>page.evaluate(()=>(window.MAQ.state.siteRef&&window.MAQ.state.siteRef.welds||[]).map(w=>({id:w.weldId,line:w.line,cond:w.cond,m:+(+w.m).toFixed(2),st:w.status||''})));
await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});
o={};o.e0=await enregistre('Bout de ligne fictif');
await page.evaluate(()=>{const R=window.MAQ.state.siteRef;R.welds.forEach(w=>{if(w.line==='L1'&&(+w.m<15||+w.m>120))w.status='soudee';});});
const W0=await welds();const loin=W0.filter(w=>w.st==='soudee'&&w.m>120);const debut=W0.filter(w=>w.st==='soudee'&&w.m<15);
dlg.length=0;o.r=await page.evaluate(()=>window.MAQ.gapLine('L1',0,20));await wait(200);o.dlgCoupe=dlg.slice();
o.e1=await enregistre();const W1=await welds();
o.loin=loin.length;o.debut=debut.length;o.loinGardees=loin.filter(f=>W1.some(w=>w.id===f.id&&w.st==='soudee'&&w.line==='L1'&&Math.abs(w.m-(f.m-20))<0.05)).length;
console.log('b7 soudures faites :',J({...o,dlgCoupe:o.dlgCoupe.map(d=>d.slice(0,120))}),'console :',J(logs));
C.b7=/Début retiré/.test(o.r||'')&&o.dlgCoupe.length===1&&/TRONÇON DÉJÀ POINTÉ/.test(o.dlgCoupe[0])&&/Retirer le début de « Feeder fictif » \(PK 0 → 20 m\)/.test(o.dlgCoupe[0])&&o.loin>=4&&o.debut>=1&&o.loinGardees===o.loin&&!logs.length;
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
