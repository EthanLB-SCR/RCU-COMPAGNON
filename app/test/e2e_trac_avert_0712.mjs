// e2e_trac_avert_0712.mjs — 07/12/2026 (Ethan, Word du 04/12 soir, L20 : « attention à la gestion des tronçons supprimés s'ils ont des photos, des trucs pointés, que ce
// soit pas perdu ; gros avertissement dès qu'il y a de la suppression ou des modifs sur un tronçon pointé : que fait-on des photos »). Réseau FICTIF (repris de
// e2e_trac_troncon_0312), aucun réseau extérieur. Rien n'est jamais effacé au serveur : l'avertissement le dit, avec ce qui sort du plan (numéros, états, photos).
//  a1  retirer un tronçon avec des soudures pointées : « ⚠️⚠️ ATTENTION : TRONÇON DÉJÀ POINTÉ », les numéros, l'état, les photos (📷), « RIEN N'EST EFFACÉ », où les
//      retrouver (« Soudures pointées hors du plan ») ; refusé → rien ne change ; accepté → retiré
//  a2  raccourcir au-delà de soudures pointées : le même avertissement ; refusé → la ligne garde sa longueur
//  a3  supprimer une ligne pointée (ses antennes comprises) : le même avertissement ; refusé → la ligne reste ; une ligne sans soudure pointée : « Supprimer cette ligne ? » comme avant
//  a4  rien de pointé dans le tronçon : la confirmation d'avant (pièces) ; console propre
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
const enregistre=async(nom)=>{await page.keyboard.press('Escape');await page.evaluate(()=>window.MAQ.setMode('select'));await page.click('#bSave');await wait(250);if(nom)await page.fill('#svName',nom);dlg.length=0;await page.click('#svOk');await wait(1500);await page.click('#svStay').catch(()=>{});await wait(200);};
await reseau();await page.evaluate(()=>{const S=window.MAQ.state;S.lines=S.lines.filter(l=>l.id!=='L3');window.MAQ.rebuild();});
await enregistre('Avertissement fictif');
/* soudures « pointées » : sur L1 entre PK 70 et 110 (3 photos sur la 1re), et sur l'antenne L2 */
const marque=await page.evaluate(()=>{const R=window.MAQ.state.siteRef;let n=0;R.welds.forEach(w=>{if(w.line==='L1'&&+w.m>70&&+w.m<110){w.status=n?'manchonnee':'soudee';w.ph=n?0:3;n++;}if(w.line==='L2'&&+w.m<10){w.status='controlee';}if(w.line==='L1'&&+w.m>190)w.status='soudee';});return {n,l2:R.welds.filter(w=>w.line==='L2'&&w.status!=='a_souder').length};});
// a1
o={};dlg.length=0;dlgAccept=false;o.ko=await page.evaluate(()=>window.MAQ.gapLine('L1',70,110));o.d1=dlg.slice();o.n1=(await lignes()).length;
dlg.length=0;dlgAccept=true;o.ok=await page.evaluate(()=>window.MAQ.gapLine('L1',70,110));o.n2=(await lignes()).length;
console.log('a1 retirer un tronçon pointé :',J({marque,ko:o.ko,d:o.d1,n1:o.n1,ok:o.ok,n2:o.n2}));
C.a1=marque.n>=2&&o.ko===false&&o.d1.length===1&&/ATTENTION : TRONÇON DÉJÀ POINTÉ/.test(o.d1[0])&&/Retirer le tronçon PK 70 → 110 m/.test(o.d1[0])&&new RegExp(marque.n+' soudures déjà pointées \\(3 photos\\)').test(o.d1[0])&&/soudée 📷3/.test(o.d1[0])&&o.n1===2&&o.ok!==false&&o.n2===3;
await page.keyboard.press('Control+z');await wait(250);
// a2 : raccourcir L1 à 180 m (des soudures pointées au-delà ; l'antenne part avant, à PK 150)
o={};dlg.length=0;dlgAccept=false;const L0=(await lignes()).find(l=>l.id==='L1').L;o.ko=await page.evaluate(()=>window.MAQ.shortenLine('L1',180));o.d=dlg.slice();o.L=(await lignes()).find(l=>l.id==='L1').L;dlgAccept=true;
console.log('a2 raccourcir :',J({L0,ko:o.ko,d:o.d,L:o.L}));
C.a2=o.ko===false&&o.d.length===1&&/ATTENTION : TRONÇON DÉJÀ POINTÉ/.test(o.d[0])&&/Raccourcir « Feeder fictif » à 180 m/.test(o.d[0])&&Math.abs(o.L-L0)<0.01;
// a3 : supprimer L2 (pointée) refusé ; une ligne neuve sans soudure : la question d'avant
o={};dlg.length=0;dlgAccept=false;await sel('L2');await page.evaluate(()=>{const b=document.querySelector('#panel [data-act="delLine"]');if(b)b.click();});await wait(250);o.d=dlg.slice();o.reste=(await lignes()).some(l=>l.id==='L2');
await page.evaluate(()=>{const S=window.MAQ.state;S.lines.push({id:'L9',name:'Ligne neuve',dn:80,bar:12,pts:[[0,40],[30,40]],specials:[],parent:null});window.MAQ.rebuild();});
dlg.length=0;await sel('L9');await page.evaluate(()=>{const b=document.querySelector('#panel [data-act="delLine"]');if(b)b.click();});await wait(250);o.d9=dlg.slice();dlgAccept=true;
console.log('a3 supprimer une ligne :',J(o));
C.a3=o.d.length===1&&/ATTENTION : TRONÇON DÉJÀ POINTÉ/.test(o.d[0])&&/Supprimer la ligne « Antenne aval »/.test(o.d[0])&&o.reste&&o.d9.length===1&&o.d9[0]==='Supprimer cette ligne ?';
// a4 : un tronçon sans soudure pointée → la confirmation d'avant ; texte complet de l'avertissement (où retrouver les soudures)
o={};dlg.length=0;dlgAccept=false;await page.evaluate(()=>window.MAQ.gapLine('L1',20,45));o.d=dlg.slice();dlgAccept=true;
o.full=await page.evaluate(()=>{let t='';const c=window.confirm;window.confirm=m=>{t=m;return false;};try{window.MAQ.gapLine('L1',70,110);}finally{window.confirm=c;}return t;});
console.log('a4 rien de pointé / texte :',J(o),'console :',J(logs));
C.a4=o.d.length<=1&&!o.d.some(x=>/ATTENTION/.test(x))&&/RIEN N'EST EFFACÉ/.test(o.full)&&/Soudures pointées hors du plan/.test(o.full)&&/photos s'ajoutent/.test(o.full)&&!logs.length;
console.log('RÉSULTATS',J(C));const bad=Object.keys(C).filter(k=>!C[k]);console.log(bad.length?'RESULTAT: ÉCHEC '+bad.join(','):'RESULTAT: TOUT VERT');
await browser.close();process.exit(bad.length?1:0);
