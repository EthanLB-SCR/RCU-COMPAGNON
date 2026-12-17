// e2e_trac_finlibre_1012.mjs — 10/12/2026 (Ethan, en séance : « à corriger dans le traceur aussi : deux fins libres, je ne peux pas les relier » — capture : la fin libre
// d'un DN 300 après un coude, face à la fin libre d'une autre ligne tracée dans l'autre sens). Réseau FICTIF, aucun réseau extérieur.
//  f1  Tracer, clic sur la fin ◉ de L1, un détour, clic sur la fin ◉ de L2 (tracée dans l'autre sens) → UNE ligne (L1 : nom, identifiant), L2 retournée : ses sommets
//      à l'envers au bout de L1, ses pièces à la même place en plan (vanne, réduction : DN dans l'autre sens, coupe, pénétration), son antenne raccrochée à L1 au même
//      endroit (de l'autre côté de la ligne), son départ (sous-station) devient la fin ; côtés aller / retour alignés sur L1 (dit à l'écran) ; repère « clic pour recoller »
//  f1b mêmes pièces au quantitatif qu'avant (vannes, réductions, tés, coudes) ; Ctrl+Z → les deux lignes d'origine, telles quelles
//  f2  dans l'autre sens : on part de la fin ◉ de L2, on clique la fin ◉ de L1 → une ligne (L2), L1 retournée
//  f3  deux DÉPARTS libres face à face : prolonger L5 par son début, clic sur le départ ◉ de L6 → une ligne (L6 retournée + L5)
//  f4  DN différents : pas reliées (message), le point est posé et le tracé continue
//  f5  numéros de soudure : une ligne retournée retrouve ses soudures (wmap retourné : PK d − m) — witness : la transformation aller-retour revient au départ ; console propre
//  f7  15/12 : la fin libre d'une ANTENNE (la ligne prolongée est retournée, la ligne réunie part du té) ; f7b deux antennes / f7c boucle : refus expliqués
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const C={};const logs=[];const J=x=>JSON.stringify(x);const dlg=[];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1400,height:900},deviceScaleFactor:1});const page=await ctx.newPage();const wait=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|WebSocket|geopf|ign\.fr|tile|nominatim/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>{dlg.push(d.message().slice(0,240));d.accept().catch(()=>{});});
await page.route(u=>/geopf|ign\.fr|tile\.openstreetmap|arcgis|nominatim|geo\.api/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await page.goto(BASE+'/traceur.html');await wait(300);await page.evaluate(()=>{try{localStorage.clear();}catch(e){}});await page.reload();await wait(900);
await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();});
const toScreen=async(wx,wy)=>page.evaluate(([x,y])=>{const v=window.MAQ.state.view;const r=document.getElementById('svg').getBoundingClientRect();return [r.left+x*v.k+v.tx,r.top+y*v.k+v.ty];},[wx,wy]);
const clickW=async(x,y)=>{const s=await toScreen(x,y);await page.mouse.move(s[0],s[1]);await wait(60);await page.mouse.click(s[0],s[1]);await wait(160);};
const moveW=async(x,y)=>{const s=await toScreen(x,y);await page.mouse.move(s[0],s[1]);await wait(120);};
const mode=()=>page.evaluate(()=>({mode:window.MAQ.state.mode,tr:window.MAQ.state.tracing?{resume:window.MAQ.state.tracing.resume||null,rs:window.MAQ.state.tracing.resumeStart||null,n:window.MAQ.state.tracing.pts.length}:null}));
const hint=()=>page.evaluate(()=>document.getElementById('hint').textContent);
const flashTxt=()=>page.evaluate(()=>document.getElementById('hint').textContent); /* flash() écrit dans la barre de consigne */
/* réseau fictif :
   L1 « Amont fictif » DN150 : (0,0) → (60,0) → (60,40), FIN LIBRE ; vanne v1 PK 30 ; antenne L3 DN80 au PK 20
   L2 « Aval fictif » tracée DANS L'AUTRE SENS : (160,60) → (100,60) → (80,60), départ sous-station DN100, réduction r2 au PK 30 → DN150, vanne v2 au PK 10,
      coupe (soudure coulissée) au PK 5, pénétration au PK 2, antenne L4 DN65 au PK 40 ; FIN LIBRE en (80,60) */
const reseau=()=>page.evaluate(()=>{const M=window.MAQ;const S=M.state;
  S.lines=[{id:'L1',name:'Amont fictif',dn:150,bar:12,pts:[[0,0],[60,0],[60,40]],specials:[{id:'v1',type:'valve',m:30}],parent:null,inv:true,endType:'libre'},
    {id:'L3',name:'Antenne amont',dn:80,bar:12,pts:[[20,0],[20,-25]],specials:[],parent:{line:'L1',m:20,side:-1},inv:true},
    {id:'L2',name:'Aval fictif',dn:100,bar:12,pts:[[160,60],[100,60],[80,60]],specials:[{id:'r2',type:'reducer',m:30,dn2:150},{id:'v2',type:'valve',m:10}],cuts:[{id:'c2',m:5}],pens:[{id:'p2',m:2}],parent:null,inv:true,startType:'sousstation',endType:'libre'},
    {id:'L4',name:'Antenne aval',dn:65,bar:12,pts:[[120,60],[120,85]],specials:[],parent:{line:'L2',m:40,side:1},inv:true},
    {id:'L5',name:'Départ libre est',dn:100,bar:12,pts:[[50,140],[90,140]],specials:[],parent:null,inv:true,startType:'libre',endType:'kit'},
    {id:'L6',name:'Départ libre ouest',dn:100,bar:12,pts:[[40,140],[0,140]],specials:[{id:'v6',type:'valve',m:20}],parent:null,inv:true,startType:'libre',endType:'sousstation'},
    {id:'L7',name:'Fin DN100',dn:100,bar:12,pts:[[0,100],[40,100]],specials:[],parent:null,inv:true,endType:'libre'},
    {id:'L8',name:'Fin DN65',dn:65,bar:12,pts:[[90,100],[50,100]],specials:[],parent:null,inv:true,endType:'libre'}];
  S.seq=9;S.siteRef=null;M.setMode('select');M.rebuild();S.view={k:3.2,tx:200,ty:120};M.applyView();M.rebuild();});
const lignes=()=>page.evaluate(()=>window.MAQ.state.lines.map(l=>({id:l.id,name:l.name,dn:l.dn,n:l.pts.length,L:+l.pts.reduce((s,p,i,a)=>i?s+Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0,0).toFixed(2),st:l.startType||'',et:l.endType||'',inv:!!l.inv,par:l.parent?l.parent.line+'@'+(+l.parent.m).toFixed(2)+'/'+(l.parent.side||1):'',sp:(l.specials||[]).map(s=>s.id+'@'+(+s.m).toFixed(2)+(s.dn2?'>'+s.dn2:'')).join(' ')})));
/* position en plan d'un objet repéré au PK (pièces, coupes, pénétrations, départs d'antenne) */
const ou=()=>page.evaluate(()=>{const S=window.MAQ.state;const at=(pts,m)=>{let d=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const s=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d+s>=m-1e-9){const t=s?(m-d)/s:0;return [+(a[0]+(b[0]-a[0])*t).toFixed(2),+(a[1]+(b[1]-a[1])*t).toFixed(2)];}d+=s;}return null;};
  const o={};S.lines.forEach(l=>{(l.specials||[]).forEach(s=>{if(!s.atEnd)o[s.id]=at(l.pts,+s.m);});(l.cuts||[]).forEach(c=>{o['cut:'+c.id]=at(l.pts,+c.m);});(l.pens||[]).forEach(p=>{o['pen:'+p.id]=at(l.pts,+p.m);});if(l.parent){const P=S.lines.find(x=>x.id===l.parent.line);o['dep:'+l.id]=P?at(P.pts,+l.parent.m):null;}});return o;});
const same=(a,b,keys)=>keys.every(k=>a[k]&&b[k]&&Math.hypot(a[k][0]-b[k][0],a[k][1]-b[k][1])<0.02);
/* le quantitatif des pièces d'une ligne (aller + retour) : vannes, réductions, tés, coudes */
const pieces=ids=>page.evaluate(ids=>{const B=window.MAQ.state.built||{};const o={};ids.forEach(id=>{const b=B[id];if(!b)return;['A','R'].forEach(c=>((b[c]&&b[c].pieces)||[]).forEach(p=>{if(!['valve','reducer','tee','bend'].includes(p.kind))return;const k=p.kind+(p.kind==='reducer'?' '+Math.max(p.dn,p.dn2||0)+'/'+Math.min(p.dn,p.dn2||p.dn):p.kind==='bend'?' '+p.angle:' DN'+p.dn);o[k]=(o[k]||0)+1;}));});return o;},ids);
const ptsOf=id=>page.evaluate(id=>{const l=window.MAQ.state.lines.find(x=>x.id===id);return l?l.pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]):null;},id);
let o;
await reseau();
const ref=await ou();const q0=await pieces(['L1','L2']);const L0=await lignes();
/* f1 — relier deux fins libres : fin ◉ de L1 → détour → fin ◉ de L2 */
o={};await page.keyboard.press('t');await clickW(60,40);o.m=await mode();await clickW(65,60);await moveW(80,60);
o.lab=await page.evaluate(()=>[...document.querySelectorAll('#svg text.libre')].map(t=>t.textContent).filter(t=>/fin libre/.test(t)));
await clickW(80,60);await wait(300);o.fl=await flashTxt();o.L=await lignes();o.ou=await ou();o.P=await ptsOf('L1');o.m2=await mode();o.q=await pieces(['L1']);
console.log('f1 deux fins libres :',J(o));
const R=o.L.find(l=>l.id==='L1');
C.f1=o.m.tr&&o.m.tr.resume==='L1'&&o.lab.some(t=>/Aval fictif|fin libre — clic pour recoller/.test(t))&&o.lab.some(t=>/clic pour recoller/.test(t))&&!o.L.some(l=>l.id==='L2')&&R&&R.name==='Amont fictif'&&R.et==='sousstation'&&R.st===''&&R.dn===150
  &&o.P.length===7&&J(o.P.slice(0,3))===J([[0,0],[60,0],[60,40]])&&J(o.P.slice(-3))===J([[80,60],[100,60],[160,60]])&&same(ref,o.ou,['v1','v2','r2','cut:c2','pen:p2','dep:L3','dep:L4'])&&/r2@\d+\.\d+>100/.test(R.sp)
  &&o.L.find(l=>l.id==='L4').par.startsWith('L1@')&&/\/-1$/.test(o.L.find(l=>l.id==='L4').par)&&o.L.find(l=>l.id==='L3').par==='L1@20.00/-1'&&R.inv===true&&/retournée/.test(o.fl)&&/côtés aller \/ retour suivent/.test(o.fl)&&!o.m2.tr;
/* f1b — mêmes pièces ; Ctrl+Z → les deux lignes d'origine */
const qd=Object.keys(Object.assign({},q0,o.q)).filter(k=>!/^bend/.test(k)&&q0[k]!==o.q[k]);
await page.keyboard.press('Control+z');await wait(300);const U=await lignes();const ouU=await ou();
console.log('f1b quantitatif, annuler :',J({q0,q:o.q,qd,U:U.filter(l=>/L[1-4]/.test(l.id))}));
C.f1b=!qd.length&&(o.q['bend 90']||0)>=(q0['bend 90']||0)&&J(U.filter(l=>/^L[1-4]$/.test(l.id)))===J(L0.filter(l=>/^L[1-4]$/.test(l.id)))&&same(ref,ouU,['v1','v2','r2','cut:c2','pen:p2','dep:L3','dep:L4']);
/* f2 — dans l'autre sens : on part de la fin ◉ de L2, on clique la fin ◉ de L1 */
o={};await page.keyboard.press('Escape');await page.keyboard.press('t');await clickW(80,60);o.m=await mode();await clickW(65,60);await clickW(60,40);await wait(300);
o.L=await lignes();o.ou=await ou();o.P=await ptsOf('L2');o.fl=await flashTxt();
console.log('f2 autre sens :',J(o));
const R2=o.L.find(l=>l.id==='L2');
C.f2=o.m.tr&&o.m.tr.resume==='L2'&&!o.L.some(l=>l.id==='L1')&&R2&&R2.name==='Aval fictif'&&R2.st==='sousstation'&&R2.dn===100&&o.P.length===7&&J(o.P.slice(0,3))===J([[160,60],[100,60],[80,60]])&&J(o.P.slice(-3))===J([[60,40],[60,0],[0,0]])&&same(ref,o.ou,['v1','v2','r2','cut:c2','pen:p2','dep:L3','dep:L4'])&&o.L.find(l=>l.id==='L3').par.startsWith('L2@')&&/\/1$/.test(o.L.find(l=>l.id==='L3').par)&&/« Amont fictif » retournée/.test(o.fl);
await page.keyboard.press('Control+z');await wait(300);
/* f3 — deux départs libres face à face : prolonger L5 par son début (50,140), clic sur le départ ◉ de L6 (40,140) */
o={};await page.keyboard.press('Escape');await page.keyboard.press('t');await clickW(50,140);o.m=await mode();await clickW(40,140);await wait(300);
o.L=await lignes();o.P5=await ptsOf('L5');o.P6=await ptsOf('L6');o.ou=await ou();o.fl=await flashTxt();
console.log('f3 deux départs libres :',J(o));
const R6=o.L.find(l=>l.id==='L6');
C.f3=o.m.tr&&o.m.tr.rs==='L5'&&!o.P5&&R6&&R6.st==='sousstation'&&R6.et==='kit'&&J(o.P6)===J([[0,140],[40,140],[50,140],[90,140]])&&same(ref,o.ou,['v6'])&&/retournée/.test(o.fl);
await page.keyboard.press('Control+z');await wait(300);
/* f4 — DN différents : pas reliées */
o={};await page.keyboard.press('Escape');await page.keyboard.press('t');await clickW(40,100);await clickW(50,100);await wait(250);o.fl=await flashTxt();o.m=await mode();o.n=(await lignes()).length;
await page.keyboard.press('Escape');await wait(150);
console.log('f4 DN différents :',J(o));
C.f4=/Pas recollées : DN différents \(DN100 au bout de « Fin DN100 », DN65 à la fin libre de « Fin DN65 »\)/.test(o.fl)&&o.m.tr&&o.m.tr.resume==='L7'&&o.m.tr.n>=3&&o.n===8;
/* f5 — numéros de soudure : le wmap retourné (PK d − m) et son retour */
o=await page.evaluate(()=>{const M=window.MAQ;const S=M.state;const l=S.lines.find(x=>x.id==='L2');const P0=JSON.stringify(l.pts);
  /* retourner deux fois = la ligne d'origine (géométrie, pièces, wmap identité) */
  return {ok:typeof M.reverseLine==='function'?(()=>{const c=JSON.parse(JSON.stringify(l));M.reverseLine(c);const w1=JSON.stringify(c.wmap);M.reverseLine(c);return {w1,w2:c.wmap,pts:JSON.stringify(c.pts)===P0,sp:c.specials.map(s=>s.id+'@'+s.m+(s.dn2?'>'+s.dn2:'')),dn:c.dn,st:c.startType,et:c.endType};})():null};});
console.log('f5 retourner deux fois :',J(o));
C.f5=!!o.ok&&/"r":true/.test(o.ok.w1)&&/"d":80/.test(o.ok.w1)&&Array.isArray(o.ok.w2)&&o.ok.w2.length===1&&!o.ok.w2[0].r&&Math.abs(o.ok.w2[0].d)<1e-9&&o.ok.pts&&J(o.ok.sp)===J(['r2@30>150','v2@10'])&&o.ok.dn===100&&o.ok.st==='sousstation'&&o.ok.et==='libre';
/* f5b — chantier enregistré, soudures pointées sur la ligne qui sera retournée (L2) : relier → avertissement, puis enregistrement → aucune soudure pointée perdue
   (mêmes numéros, mêmes états, sur la ligne reliée) */
const enregistre=async(nom)=>{await page.keyboard.press('Escape');await page.evaluate(()=>window.MAQ.setMode('select'));await page.click('#bSave');await wait(250);if(nom)await page.fill('#svName',nom);dlg.length=0;await page.click('#svOk');await wait(1500);
  const r={dlg:dlg.slice(),msg:await page.evaluate(()=>document.querySelector('#modalBody')?document.querySelector('#modalBody').textContent.slice(0,260):'')};await page.click('#svStay').catch(()=>{});await wait(200);return r;};
const welds=()=>page.evaluate(()=>(window.MAQ.state.siteRef&&window.MAQ.state.siteRef.welds||[]).map(w=>({id:w.weldId,line:w.line,cond:w.cond,m:+(+w.m).toFixed(2),st:w.status||''})));
await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>/^L[1-4]$/.test(l.id));window.MAQ.rebuild();});
o={};o.e0=await enregistre('Fins libres fictif');
await page.evaluate(()=>{const R=window.MAQ.state.siteRef;(R.welds||[]).forEach(w=>{if(w.line==='L2'||w.line==='L1')w.status='soudee';});});
const W0=await welds();const faites=W0.filter(w=>w.st==='soudee'&&(w.line==='L2'||w.line==='L1'));
dlg.length=0;await page.keyboard.press('t');await clickW(60,40);await clickW(65,60);await clickW(80,60);await wait(400);o.avert=dlg.slice();o.n=(await lignes()).length;
o.e1=await enregistre();const W1=await welds();
const perdues=faites.filter(f=>!W1.some(w=>w.id===f.id&&w.st==='soudee'&&w.line==='L1'));
console.log('f5b soudures pointées :',J({e0:o.e0.dlg.length,avert:o.avert.map(x=>x.slice(0,120)),n:o.n,e1:o.e1,faites:faites.length,perdues:perdues.map(w=>w.id+'@'+w.line+':'+w.m),W1:W1.length}));
C.f5b=faites.length>=6&&o.avert.length===1&&/RETOURNE \(sens du tracé\) — ses soudures restent à leur place/.test(o.avert[0])&&o.n===3&&!perdues.length&&!o.e1.dlg.some(x=>/hors du plan|perdu/i.test(x));
/* f7 — 15/12 (Ethan, chantier réel : deux fins libres dont celle d'une ANTENNE ; en partant de l'autre ligne, « clic pour recoller » ne faisait que poser un sommet) :
   fin ◉ de L3 → un détour → fin ◉ de l'antenne L2 → UNE ligne qui part du té de L2 (elle garde son nom), L3 retournée au bout (son départ sous-station devient la fin,
   sa vanne au même endroit) ; f7b deux antennes → refus expliqué ; f7c l'antenne de la ligne qu'on prolonge → refus (boucle) */
await page.keyboard.press('Escape');await wait(150);
const reseau7=()=>page.evaluate(()=>{const M=window.MAQ;const S=M.state;
  S.lines=[{id:'L1',name:'Collecteur fictif',dn:150,bar:12,pts:[[0,0],[120,0]],specials:[],parent:null,inv:true,startType:'sousstation',endType:'kit'},
    {id:'L2',name:'Antenne fictive',dn:65,bar:12,pts:[[80,0],[80,30]],specials:[],parent:{line:'L1',m:80,side:-1},inv:true,endType:'libre'},
    {id:'L3',name:'Ligne fictive',dn:65,bar:12,pts:[[160,60],[100,60]],specials:[{id:'v3',type:'valve',m:20}],parent:null,inv:true,startType:'sousstation',endType:'libre'},
    {id:'L4',name:'Antenne sœur',dn:65,bar:12,pts:[[20,0],[20,30]],specials:[],parent:{line:'L1',m:20,side:-1},inv:true,endType:'libre'},
    {id:'L5',name:'Antenne de la ligne',dn:65,bar:12,pts:[[130,60],[130,90]],specials:[],parent:{line:'L3',m:30,side:1},inv:true,endType:'libre'}];
  S.seq=9;S.siteRef=null;M.setMode('select');M.rebuild();S.view={k:3.2,tx:200,ty:120};M.applyView();M.rebuild();});
await reseau7();const ref7=await ou();
o={};await page.keyboard.press('t');await clickW(100,60);o.m=await mode();await clickW(85,45);await moveW(80,30);
o.lab=await page.evaluate(()=>[...document.querySelectorAll('#svg text.libre')].map(t=>t.textContent).filter(t=>/fin libre/.test(t)));
await clickW(80,30);await wait(300);o.fl=await flashTxt();o.L=await lignes();o.P=await ptsOf('L2');o.ou=await ou();o.m2=await mode();
console.log('f7 fin libre d\'une antenne :',J({m:o.m,lab:o.lab,fl:o.fl,L:o.L.map(l=>l.id+':'+l.name+':'+l.st+'>'+l.et+':'+(l.par||'')),P:o.P,v3:[ref7.v3,o.ou.v3],m2:o.m2}));
const R7=o.L.find(l=>l.id==='L2');
C.f7=o.m.tr&&o.m.tr.resume==='L3'&&o.lab.some(t=>/clic pour recoller/.test(t))&&!o.L.some(l=>l.id==='L3')&&!!R7&&R7.name==='Antenne fictive'&&/^L1@80/.test(R7.par||'')&&R7.et==='sousstation'
  &&J(o.P)===J([[80,0],[80,30],[85,45],[100,60],[160,60]])&&same(ref7,o.ou,['v3','dep:L5'])&&/retournée et reliée au bout de l'antenne « Antenne fictive »/.test(o.fl)&&!o.m2.tr;
await page.keyboard.press('Control+z');await wait(300);
/* f7b — deux antennes : refus expliqué, le tracé continue */
o={};await page.keyboard.press('Escape');await page.keyboard.press('t');await clickW(20,30);await clickW(50,40);await clickW(80,30);await wait(250);o.fl=await flashTxt();o.m=await mode();o.n=(await lignes()).length;
await page.keyboard.press('Escape');await wait(150);
/* f7c — l'antenne de la ligne qu'on prolonge : refus (boucle) */
o.c={};await page.keyboard.press('t');await clickW(100,60);await clickW(115,95);await clickW(130,90);await wait(250);o.c.fl=await flashTxt();o.c.m=await mode();o.c.n=(await lignes()).length;
await page.keyboard.press('Escape');await wait(150);
console.log('f7b deux antennes, f7c boucle :',J(o));
C.f7b=/Pas recollées : « Antenne sœur » et « Antenne fictive » partent chacune d'un té/.test(o.fl)&&o.m.tr&&o.m.tr.resume==='L4'&&o.n===5
  &&/Pas recollées : « Antenne de la ligne » part de « Ligne fictive » : les relier ferait une boucle/.test(o.c.fl)&&o.c.m.tr&&o.c.m.tr.resume==='L3'&&o.c.n===5;
console.log('console :',J(logs));C.f6=!logs.length;
const ko=Object.entries(C).filter(([k,v])=>!v).map(([k])=>k);console.log(J(C));console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();
