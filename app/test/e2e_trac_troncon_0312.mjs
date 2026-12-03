// e2e_trac_troncon_0312.mjs — 03/12/2026 : TRONÇONS dans le traceur (Ethan : « pouvoir repartir du bout d'une ligne en traçant, comme lorsqu'on met en pause ;
// supprimer un bout en milieu de ligne sans que ça supprime l'amont et l'aval ; il suffit de redessiner entre deux points et de les connecter : ça recrée une
// seule ligne »). Réseau FICTIF, aucun réseau extérieur.
//  t1  mode Tracer, clic sur le dernier sommet d'une ligne FINIE : on la prolonge (pas mise en pause), Entrée → + 1 sommet, bout inchangé ; Échap → inchangée
//  t2  ✂ Retirer un tronçon (fiche, 2 clics) : refusé si une antenne part du tronçon ; sinon confirmation (vanne du tronçon), l'amont s'arrête (fin libre, à lui), la suite
//      (◉ départ libre) garde DN après réduction, pièces à la même place, antenne raccrochée, bout de ligne ; Ctrl+Z → ligne entière
//  t3  recoller : Tracer, clic sur le bout ⏸, un détour, clic sur le départ ◉ → UNE ligne (nom et identifiant de l'amont), pièces et antenne à la même place,
//      bout de ligne revenu ; Ctrl+Z → deux lignes
//  t4  recoller dans l'autre sens : clic sur le départ ◉ (prolongement par le début), détour, clic sur le bout ⏸ → une ligne
//  t5  DN différents : pas recollées (message), le point est posé et le tracé continue
//  t6  chantier enregistré, soudures faites (amont et aval) : coupe + détour + recollage + enregistrement → aucune soudure perdue, mêmes numéros, mêmes états ;
//      témoin : sans l'origine des morceaux (wmap), les soudures de l'aval seraient perdues
//  t7  enregistrement ENTRE la coupe et le recollage : toujours aucune soudure perdue ; console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const C={};const logs=[];const J=x=>JSON.stringify(x);const dlg=[];let dlgAccept=true;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1400,height:900},deviceScaleFactor:1});const page=await ctx.newPage();const wait=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|ign\.fr|tile|nominatim/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>{dlg.push(d.message().slice(0,240));(dlgAccept?d.accept():d.dismiss()).catch(()=>{});});
await page.route(u=>/geopf|ign\.fr|tile\.openstreetmap|arcgis|nominatim|geo\.api/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await page.goto(BASE+'/traceur.html');await wait(300);await page.evaluate(()=>{try{localStorage.clear();}catch(e){}});await page.reload();await wait(900);
await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});
const toScreen=async(wx,wy)=>page.evaluate(([x,y])=>{const v=window.MAQ.state.view;const r=document.getElementById('svg').getBoundingClientRect();return [r.left+x*v.k+v.tx,r.top+y*v.k+v.ty];},[wx,wy]);
const clickW=async(x,y)=>{const s=await toScreen(x,y);await page.mouse.move(s[0],s[1]);await wait(60);await page.mouse.click(s[0],s[1]);await wait(160);};
/* réseau fictif : L1 DN150 de 0,0 → 120,0 → 120,90 (210 m) ; réduction DN150 → DN100 à PK 60 ; vannes à PK 30 (amont), 80 (dans le tronçon), 160 (aval) ;
   antenne L2 DN80 à PK 150 (aval) ; antenne L3 DN65 à PK 85 (sert au refus) */
const reseau=()=>page.evaluate(()=>{const M=window.MAQ;const S=M.state;
  S.lines=[{id:'L1',name:'Feeder fictif',dn:150,bar:12,pts:[[0,0],[120,0],[120,90]],specials:[{id:'r1',type:'reducer',m:60,dn2:100},{id:'v1',type:'valve',m:30},{id:'v2',type:'valve',m:80},{id:'v3',type:'valve',m:160}],parent:null,inv:true},
    {id:'L2',name:'Antenne aval',dn:80,bar:12,pts:[[120,30],[150,30]],specials:[],parent:{line:'L1',m:150,side:1},inv:true},
    {id:'L3',name:'Antenne tronçon',dn:65,bar:12,pts:[[85,0],[85,-25]],specials:[],parent:{line:'L1',m:85,side:-1},inv:true}];
  S.seq=4;S.siteRef=null;M.setMode('select');M.rebuild();S.view={k:3.5,tx:120,ty:180};M.applyView();M.rebuild();});
const lignes=()=>page.evaluate(()=>window.MAQ.state.lines.map(l=>({id:l.id,name:l.name,dn:l.dn,n:l.pts.length,L:+l.pts.reduce((s,p,i,a)=>i?s+Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0,0).toFixed(2),pause:!!l.pause,st:l.startType||'',et:l.endType||'',par:l.parent?l.parent.line+'@'+(+l.parent.m).toFixed(2):'',sp:(l.specials||[]).map(s=>s.id+'@'+(+s.m).toFixed(2)).join(' ')})));
// position en plan d'une pièce (PK sur l'axe de sa ligne) et du départ d'une antenne
const ou=()=>page.evaluate(()=>{const S=window.MAQ.state;const at=(pts,m)=>{let d=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const s=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d+s>=m-1e-9){const t=s?(m-d)/s:0;return [+(a[0]+(b[0]-a[0])*t).toFixed(2),+(a[1]+(b[1]-a[1])*t).toFixed(2)];}d+=s;}return null;};
  const o={};S.lines.forEach(l=>{(l.specials||[]).forEach(s=>{if(!s.atEnd)o[s.id]=at(l.pts,+s.m);});if(l.parent){const P=S.lines.find(x=>x.id===l.parent.line);o['dep:'+l.id]=P?at(P.pts,+l.parent.m):null;}});return o;});
const ptsOf=id=>page.evaluate(id=>{const l=window.MAQ.state.lines.find(x=>x.id===id);return l?l.pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]):null;},id);
/* une ligne recollée = l'amont d'origine (0,0 → 70,0), au moins un sommet du détour, puis la suite d'origine (110,0 → 120,0 → 120,90) */
const recollee=P=>!!P&&P.length>=6&&J(P.slice(0,2))===J([[0,0],[70,0]])&&J(P.slice(-3))===J([[110,0],[120,0],[120,90]]);
const mode=()=>page.evaluate(()=>({mode:window.MAQ.state.mode,tr:window.MAQ.state.tracing?{resume:window.MAQ.state.tracing.resume||null,rs:window.MAQ.state.tracing.resumeStart||null,n:window.MAQ.state.tracing.pts.length}:null}));
const sel=id=>page.evaluate(id=>{const M=window.MAQ;M.setMode('select');M.state.sel={kind:'line',id};M.state.tab='sel';M.rebuild();},id);
const hint=()=>page.evaluate(()=>document.getElementById('hint').textContent);
let o;
await reseau();
/* t1 — prolonger une ligne FINIE par son bout */
o={};await page.keyboard.press('t');await clickW(120,90);o.m1=await mode();o.pause=await page.evaluate(()=>!!window.MAQ.state.lines[0].pause);
await clickW(120,110);await page.keyboard.press('Enter');await wait(250);o.apres=(await lignes())[0];
await page.keyboard.press('Control+z');await wait(250);o.annule=(await lignes())[0];
await page.keyboard.press('t');await clickW(120,90);await clickW(140,90);await page.keyboard.press('Escape');await wait(200);o.echap=(await lignes())[0];o.m2=await mode();
console.log('t1 prolonger une ligne finie :',J(o));
C.t1=o.m1.tr&&o.m1.tr.resume==='L1'&&!o.pause&&o.apres.n===4&&Math.abs(o.apres.L-230)<0.01&&!o.apres.pause&&o.annule.n===3&&Math.abs(o.annule.L-210)<0.01&&o.echap.n===3&&!o.echap.pause&&!o.m2.tr;
/* t2 — ✂ Retirer un tronçon */
o={};const avant=await ou();await sel('L1');await page.click('#panel [data-act="gapLine"]');o.mode=(await mode()).mode;
await clickW(80,0);await clickW(110,0);await wait(200);o.refus=await hint();o.encore=(await lignes()).length; /* L3 part de PK 85 : refusé */
await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});
await sel('L1');await page.click('#panel [data-act="gapLine"]');dlg.length=0;await clickW(70,0);await clickW(110,0);await wait(300);o.dlg=dlg.slice();
o.L=await lignes();o.ou=await ou();o.mode2=(await mode()).mode;o.libre=await page.evaluate(()=>document.querySelectorAll('#net circle.libre').length);
/* 03/12 soir (Ethan) : chaque morceau a SES extrémités — l'amont : fin libre (pas « en pause ») ; la suite : départ libre */
await sel('L1');o.finA=await page.evaluate(()=>(document.getElementById('lineEnd')||{}).value||'');await sel((o.L.find(l=>/suite/.test(l.name))||{}).id);o.debB=await page.evaluate(()=>(document.getElementById('lineStart')||{}).value||'');o.finB=await page.evaluate(()=>(document.getElementById('lineEnd')||{}).value||'');
const diff=(a,b)=>Object.keys(a).filter(k=>b[k]).every(k=>Math.hypot(a[k][0]-b[k][0],a[k][1]-b[k][1])<0.02);
console.log('t2 retirer un tronçon :',J(o));
const L1=o.L.find(l=>l.id==='L1'),S1=o.L.find(l=>l.id!=='L1'&&l.id!=='L2');
C.t2=o.mode==='gap'&&/antenne « Antenne tronçon »/.test(o.refus)&&o.encore===3&&o.dlg.length===1&&/vanne PK 80/.test(o.dlg[0])&&L1&&S1&&Math.abs(L1.L-70)<0.02&&!L1.pause&&L1.et==='libre'&&o.finA==='libre'&&o.debB==='libre'&&o.finB==='kit'&&o.libre===2&&/r1@60.00/.test(L1.sp)&&/v1@30.00/.test(L1.sp)&&!/v2/.test(L1.sp)
  &&S1.name==='Feeder fictif (suite)'&&S1.st==='libre'&&S1.dn===100&&Math.abs(S1.L-100)<0.02&&/v3@50.00/.test(S1.sp)&&!/v2/.test(S1.sp)&&o.L.find(l=>l.id==='L2').par===S1.id+'@40.00'&&diff(avant,o.ou)&&o.mode2==='select';
/* Ctrl+Z : ligne entière */
await page.keyboard.press('Control+z');await wait(250);o={u:await lignes()};await page.keyboard.press('Control+y');await wait(250);o.r=await lignes();
console.log('t2 annuler / rétablir :',J(o));
C.t2u=o.u.length===2&&o.u[0].n===3&&Math.abs(o.u[0].L-210)<0.02&&!o.u[0].pause&&o.u[0].et===''&&o.r.length===3&&o.r[0].et==='libre';
/* t3 — recoller : bout ⏸ → détour → départ ◉ */
o={};const sid=(await lignes()).find(l=>/suite/.test(l.name)).id;const ref3=await ou();
await page.keyboard.press('t');await clickW(70,0);o.m=await mode();await clickW(80,-15);await clickW(105,-15);await clickW(110,0);await wait(300);
o.L=await lignes();o.ou=await ou();o.m2=await mode();o.P=await ptsOf('L1');
console.log('t3 recoller :',J(o));
const R=o.L.find(l=>l.id==='L1');
C.t3=o.m.tr&&o.m.tr.resume==='L1'&&o.L.length===2&&R&&!R.pause&&R.et===''&&recollee(o.P)&&R.L>210.5&&!o.L.some(l=>l.id===sid)&&o.L.find(l=>l.id==='L2').par.startsWith('L1@')&&diff(ref3,o.ou)&&/v3/.test(R.sp)&&!o.m2.tr;
await page.keyboard.press('Control+z');await wait(250);o={u:await lignes()};console.log('t3 annuler :',J(o));
C.t3u=o.u.length===3&&o.u.some(l=>l.id===sid&&l.st==='libre')&&o.u.find(l=>l.id==='L1').et==='libre';
/* t4 — recoller dans l'autre sens : départ ◉ → détour → bout ⏸ */
o={};const ref4=await ou();await page.keyboard.press('Escape');await page.keyboard.press('t');await clickW(110,0);o.m=await mode();await clickW(100,12);await clickW(80,12);await clickW(70,0);await wait(300);
o.L=await lignes();o.ou=await ou();o.P=await ptsOf('L1');
console.log('t4 recoller dans l\'autre sens :',J(o));
const R4=o.L.find(l=>l.id==='L1');
C.t4=o.m.tr&&o.m.tr.rs===sid&&o.L.length===2&&R4&&!R4.pause&&recollee(o.P)&&o.P[2][1]>5&&R4.L>210.5&&diff(ref4,o.ou)&&o.L.find(l=>l.id==='L2').par.startsWith('L1@');
/* t5 — DN différents : pas recollées */
o={};await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});
await page.evaluate(()=>window.MAQ.gapLine('L1',70,110));await wait(200);const s5=(await lignes()).find(l=>/suite/.test(l.name)).id;
await page.evaluate(id=>{const l=window.MAQ.state.lines.find(x=>x.id===id);l.dn=65;window.MAQ.rebuild();},s5);
await page.keyboard.press('Escape');await page.keyboard.press('t');await clickW(70,0);await clickW(90,-10);await clickW(110,0);await wait(250);o.h=await hint();o.m=await mode();o.n=(await lignes()).length;
await page.keyboard.press('Escape');await wait(150);
console.log('t5 DN différents :',J(o));
C.t5=/Pas recollées : DN différents/.test(o.h)&&o.m.tr&&o.m.tr.n>=4&&o.n===3;
/* t6 — chantier enregistré, soudures faites : coupe + détour + recollage → mêmes numéros, mêmes états */
const enregistre=async(nom)=>{await page.keyboard.press('Escape');await page.evaluate(()=>window.MAQ.setMode('select'));await page.click('#bSave');await wait(250);if(nom)await page.fill('#svName',nom);dlg.length=0;await page.click('#svOk');await wait(1500);
  const r={dlg:dlg.slice(),msg:await page.evaluate(()=>document.querySelector('#modalBody')?document.querySelector('#modalBody').textContent.slice(0,260):'')};await page.click('#svStay').catch(()=>{});await wait(200);return r;};
const welds=()=>page.evaluate(()=>(window.MAQ.state.siteRef&&window.MAQ.state.siteRef.welds||[]).map(w=>({id:w.weldId,line:w.line,cond:w.cond,m:+(+w.m).toFixed(2),st:w.status||''})));
await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});
o={};o.e0=await enregistre('Tronçons fictif');let W0=await welds();
// soudures « faites » : sur L1, en amont (PK < 60) et en aval (PK > 120) — rien dans le tronçon PK 70 → 110
await page.evaluate(()=>{const R=window.MAQ.state.siteRef;R.welds.forEach(w=>{if(w.line==='L1'&&(+w.m<60||+w.m>120))w.status='soudee';});});
W0=await welds();const faites=W0.filter(w=>w.st==='soudee');
await page.evaluate(()=>window.MAQ.gapLine('L1',70,110));await wait(200);
await page.keyboard.press('t');await clickW(70,0);await clickW(80,-15);await clickW(105,-15);await clickW(110,0);await wait(300);
o.n=(await lignes()).length;
// témoin : sans wmap, les soudures faites de l'aval ne seraient pas retrouvées → le traceur demande confirmation (refusée ici : rien n'est enregistré)
const wm=await page.evaluate(()=>JSON.stringify(window.MAQ.state.lines.map(l=>l.wmap||null)));
await page.evaluate(()=>window.MAQ.state.lines.forEach(l=>{delete l.wmap;}));dlgAccept=false;o.temoin=await enregistre();dlgAccept=true;
await page.evaluate(w=>{const A=JSON.parse(w);window.MAQ.state.lines.forEach((l,i)=>{if(A[i])l.wmap=A[i];});},wm);
o.e1=await enregistre();const W1=await welds();
const gardees=faites.filter(f=>W1.some(w=>w.id===f.id&&w.st==='soudee'&&w.line==='L1'));
o.faites=faites.length;o.gardees=gardees.length;o.amont=faites.filter(f=>f.m<60).length;o.aval=faites.filter(f=>f.m>120).length;
o.wmapVide=await page.evaluate(()=>window.MAQ.state.lines.every(l=>!l.wmap));
console.log('t6 soudures gardées :',J(o));
C.t6=o.n===2&&o.faites>=8&&o.aval>=4&&o.gardees===o.faites&&!o.e1.dlg.some(d=>/plus retrouvées/.test(d))&&o.temoin.dlg.some(d=>/plus retrouvées/.test(d))&&o.wmapVide;
/* t7 — enregistrement ENTRE la coupe et le recollage */
await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});
o={};o.e0=await enregistre('Tronçons fictif 2');await page.evaluate(()=>{const R=window.MAQ.state.siteRef;R.welds.forEach(w=>{if(w.line==='L1'&&(+w.m<60||+w.m>120))w.status='soudee';});});
const faites7=(await welds()).filter(w=>w.st==='soudee');
await page.evaluate(()=>window.MAQ.gapLine('L1',70,110));await wait(200);o.e1=await enregistre();const Wc=await welds();
const aval=faites7.filter(f=>f.m>120);o.avalSurSuite=aval.filter(f=>Wc.some(w=>w.id===f.id&&w.st==='soudee'&&w.line!=='L1')).length;
await page.keyboard.press('t');await clickW(70,0);await clickW(90,-12);await clickW(110,0);await wait(300);o.n=(await lignes()).length;o.e2=await enregistre();const W2=await welds();
o.gardees=faites7.filter(f=>W2.some(w=>w.id===f.id&&w.st==='soudee'&&w.line==='L1')).length;o.faites=faites7.length;
console.log('t7 enregistré entre les deux :',J(o),'console :',J(logs));
C.t7=o.avalSurSuite===aval.length&&o.n===2&&o.gardees===o.faites&&!o.e1.dlg.some(d=>/plus retrouvées/.test(d))&&!o.e2.dlg.some(d=>/plus retrouvées/.test(d))&&!logs.length;
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
