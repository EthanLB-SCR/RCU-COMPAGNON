// e2e_dhclair_2312.mjs — 23/12/2026 (Ethan : « rends l'onglet DH plus clair, quelle partie sert à quoi, mieux sectorisé entre fonctionnalités » ; « quand tu changes le statut
// d'une antenne en série ou isolé, des fois le clic saute, ça revient sur le statut d'avant, il faut cliquer plusieurs fois »). Données FICTIVES, serveur SIMULÉ (latence réglable,
// clés rangées comme Postgres), réseau tracé par le vrai traceur : une rue, 4 antennes.
//  d1  quatre parties (Préparer, Suivre, Mesurer, Localiser), une seule à l'écran, chacune dit quand elle sert ; réglages à part
//  d2  un clic = le statut voulu ; recliquer le même ne change rien ; sur la carte : toucher le té → deux boutons ; un doigt qui tremble compte, un glissement non
//  d3  serveur lent (700 et 2 000 ms) : les clics faits pendant l'envoi ne reviennent jamais en arrière, le serveur finit avec les bons statuts, « ✓ enregistré »
//  d4  deux appareils : le chef change le plan, un collègue enregistre une mesure avec sa copie d'avant → les deux restent, au serveur et chez chacun
//  d5  Suivre : avancement, prochain manchon, prévu / fait (différence signalée), la fiche s'ouvre depuis la carte
//  d6  Mesurer : manchon touché sur la carte, comparaison, enregistrée UNE fois (« ✓ Mesure enregistrée »), isolement mauvais → « Localiser le défaut »
//  d7  Localiser : rien d'affiché tant qu'aucune distance n'est tapée ; résultat ; « Voir sur le plan »
//  d8  soudeur au téléphone : arrive sur « Suivre », le plan en lecture ; rien ne déborde, boutons ≥ 44 px · d9 valeur en cours de frappe gardée quand la synchro redessine · d10 console propre
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
const BASE=process.env.BASE||'http://localhost:8817';
const SHOTS=process.env.SHOTS||'';if(SHOTS)try{mkdirSync(SHOTS,{recursive:true});}catch(e){}
const SB='https://pghftlepduvfazbiavhq.supabase.co';
const CHEF={id:'cccccccc-3333-4333-8333-333333333333',email:'claude.fictif@exemple.fr',name:'Claude FICTIF',prenom:'Claude',nom:'FICTIF',role:'bureau',active:true,poste:'chef',admin:false,type:'salarie',rights:{},sites:null,created_at:'2026-09-01T08:00:00Z'};
const SOUD={id:'dddddddd-4444-4444-8444-444444444444',email:'dominique.fictif@exemple.fr',name:'Dominique FICTIF',prenom:'Dominique',nom:'FICTIF',role:'soudeur',active:true,poste:'soudeur',admin:false,type:'salarie',rights:{},sites:null,created_at:'2026-09-01T08:00:00Z'};
const SOUD2={id:'bbbbbbbb-2222-4222-8222-222222222222',email:'bruno.essai@exemple.fr',name:'Bruno ESSAI',prenom:'Bruno',nom:'ESSAI',role:'soudeur',active:true,poste:'manchonneur',admin:false,type:'salarie',rights:{},sites:null,created_at:'2026-10-14T09:30:00Z'};
const PROFILES=[CHEF,SOUD,SOUD2];const MGR=P=>P.admin||P.role==='chef'||P.role==='bureau';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const userOf=P=>({id:P.id,aud:'authenticated',role:'authenticated',email:P.email,email_confirmed_at:'2026-10-01T09:00:00Z',app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:P.created_at,updated_at:new Date().toISOString()});
const sessionOf=P=>{const t=Math.floor(Date.now()/1000);return {access_token:b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({iss:SB+'/auth/v1',sub:P.id,aud:'authenticated',exp:t+3600,iat:t,email:P.email,role:'authenticated'})+'.sig',token_type:'bearer',expires_in:3600,expires_at:t+3600,refresh_token:'rt-'+t,user:userOf(P)};};
/* ── serveur simulé : registre (règle pteq de sql/retours_20-10pa.sql), chantiers, soudures, stockage ── */
const REG={},SITES={},WELDS={},STORE={};const nowIso=()=>new Date().toISOString();let OFFLINE=false;const REFUS=[];const ENV=[];let LAT=0;
/* Postgres (jsonb) range les clés par longueur puis par ordre alphabétique : la réponse n'est jamais « le même texte » que l'envoi */
const PG=x=>Array.isArray(x)?x.map(PG):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort((a,b)=>a.length-b.length||(a<b?-1:1)).map(k=>[k,PG(x[k])])):x;
const regPut=(kind,id,data)=>{REG[kind+'|'+id]={kind,id,data:JSON.parse(JSON.stringify(data)),updated_at:nowIso()};};
/* 07/12 (L12) : la base de prix (FICTIVE) au serveur, pas de cadences publiées → la fiche propose les typologies de SST de la base */
const BASE_PRIX={op:{paniers:[{id:'sst_compacte',title:'SST — Compacte'},{id:'sst_double',title:'SST — Double échangeur'},{id:'vanne_dn',title:'Vanne'}]}};
regPut('prix','base',BASE_PRIX); /* au serveur dès le départ, comme en vrai : l'appli la lit au démarrage (affLoad) */
const regRows=(kinds,since)=>Object.values(REG).filter(r=>(!kinds||kinds.includes(r.kind))&&(!since||r.updated_at>since));
const pteq=()=>Object.values(REG).filter(r=>r.kind==='pteq'&&!r.data.deleted).map(r=>Object.assign({id:r.id},r.data));
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS','access-control-expose-headers':'*'};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAABU0lEQVR4nA3LIQHFIBRAUSIgCDCJJACCCC/CBAGQVy4AgggvwgQBJpEEQBCBCP8ff4wxWMNlCIZkEMNtKIbH0AxqeA2fYRq24RiMcVjH5QiO5BDH7SiOx9Ec6ngdn2M6tuO4f/BYz+UJnuQRz+0pnsfTPOp5PZ9nerbn+H+I2MgVCZEUkcgdKZEn0iIaeSNfZEZ25MR/EKxwCUFIggi3UIRHaIIKr/AJU9jCkX/I2MyVCZmUkcydKZkn0zKaeTNfZmZ25uR/AAsXBEggcEOBBxoovPDBhA2Hf6jYylUJlVSRyl0plafSKlp5K19lVnbl1H9QrHIpQUmKKLdSlEdpiiqv8ilT2crRf+jYztUJndSRzt0pnafTOtp5O19ndnbn9H8Y2ME1CIM0kME9KINn0AY6eAffYA724Ix/WNjFtQiLtJDFvSiLZ9EWungX32Iu9uIsflUEBpBsGbC5AAAAAElFTkSuQmCC','base64'); /* 16×12, fictif */
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const logs=[];const C={};let CUR=CHEF;
async function mkCtx(who,vp,mobile){CUR=who;const ctx=await browser.newContext(Object.assign({viewport:vp,acceptDownloads:true},mobile?{deviceScaleFactor:2,isMobile:true,hasTouch:true}:{}));
  await ctx.route(u=>!/^(127\.0\.0\.1|localhost)$/.test(u.hostname)&&!u.href.startsWith(SB),route=>route.fulfill({status:200,contentType:'application/json',headers:CORS,body:'{}'})); /* rien ne sort */
  await ctx.route(u=>u.href.startsWith(SB),async route=>{const req=route.request();const u=new URL(req.url());const p=u.pathname;const acc=req.headers()['accept']||'';const json=(o,status=200)=>route.fulfill({status,contentType:'application/json',headers:CORS,body:JSON.stringify(o)});
    if(req.method()==='OPTIONS')return route.fulfill({status:200,headers:CORS,body:''});if(OFFLINE)return route.abort('internetdisconnected');let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}
    if(p==='/auth/v1/token')return json(sessionOf(who));if(p==='/auth/v1/user')return json(userOf(who));if(p.startsWith('/auth/v1/'))return json({});
    if(p==='/rest/v1/profiles'){const m=/id=eq\.([^&]+)/.exec(u.search);const r=m?PROFILES.filter(x=>x.id===decodeURIComponent(m[1])):PROFILES;return json(/object/.test(acc)?(r[0]||null):r);}
    if(p==='/rest/v1/registre'){const m=/kind=in\.\(([^)]+)\)/.exec(decodeURIComponent(u.search));const kinds=m?m[1].replace(/"/g,'').split(','):null;const g=/updated_at=gt\.([^&]+)/.exec(u.search);return json(regRows(kinds,g?decodeURIComponent(g[1]):null));}
    if(p==='/rest/v1/rpc/registre_set'){const k=b.p_kind+'|'+b.p_id;const old=(REG[k]||{}).data||null;const me=who.email;
      if(b.p_kind==='pteq'&&!MGR(who)){const pt=b.p_patch||{};const ko=m=>{REFUS.push({who:me,id:b.p_id,m});return json({code:'P0001',message:m,details:null,hint:null},400);};
        if(b.p_mode==='replace')return ko('point de contrôle : remplacement réservé à l\'encadrement / bureau');
        if(pt.byKey!==undefined&&String(pt.byKey).toLowerCase()!==me)return ko('constat d\'une autre personne : réservé à l\'encadrement / bureau');
        if(!old){if(pt.byKey===undefined)return ko('point de contrôle : auteur absent (byKey)');}else if(String(old.byKey||'').toLowerCase()!==me)return ko('constat d\'une autre personne : réservé à l\'encadrement / bureau');}
      const data=b.p_mode==='replace'?Object.assign({},b.p_patch):Object.assign({},old||{},b.p_patch||{});Object.keys(b.p_patch||{}).forEach(x=>{if(b.p_patch[x]===null)delete data[x];});REG[k]={kind:b.p_kind,id:b.p_id,data,updated_at:nowIso()};return json(REG[k]);}
    if(p==='/rest/v1/rpc/site_set_part'){const row=SITES[b.p_site];if(!row)return json(null);ENV.push({k:b.p_key,t:Date.now(),v:JSON.stringify(b.p_value)});await new Promise(r=>setTimeout(r,LAT));row.data=Object.assign({},row.data,{[b.p_key]:b.p_value});row.updated_at=nowIso();return json({at:row.updated_at,value:PG(b.p_value)});}
    if(p.startsWith('/rest/v1/rpc/'))return json(null);
    if(p==='/rest/v1/sites'){const sel=u.searchParams.get('select')||'';const m=/id=eq\.([^&]+)/.exec(u.search);const id=m?decodeURIComponent(m[1]):null;
      if(req.method()==='POST'){const rows=Array.isArray(b)?b:[b];const prefer=req.headers()['prefer']||'';rows.forEach(r=>{if(SITES[r.id]&&/ignore-duplicates/.test(prefer))return;SITES[r.id]={id:r.id,name:r.name,supplier:r.supplier||null,serie:r.serie||null,data:r.data||{},updated_at:r.updated_at||nowIso()};});return json([]);}
      let rows=Object.values(SITES).filter(r=>!id||r.id===id);
      if(/sat:/.test(sel))rows=rows.map(r=>({id:r.id,name:r.name,supplier:r.supplier,updated_at:r.updated_at,geo:r.data.geo||null,origin:null,bgo:null,sat:r.data.traceur&&r.data.traceur.savedAt||null,w:r.data.w||null,h:r.data.h||null,bbox:null,nbox:null,nw:null,deleted:r.data.deleted||null,deletedAt:r.data.deletedAt||null,builtin:null,ville:(r.data.fiche||{}).ville||null,chef:(r.data.fiche||{}).chef||null,conducteur:(r.data.fiche||{}).conducteur||null,secteur:null,etude:(r.data.fiche||{}).etude||null}));
      return json(/object/.test(acc)?(rows[0]||null):rows);}
    if(p==='/rest/v1/welds'){if(req.method()==='POST'){(Array.isArray(b)?b:[b]).forEach(r=>{WELDS[r.site_id+'|'+r.weld_id]=r;});return json([]);}const m=/site_id=eq\.([^&]+)/.exec(u.search);const sid=m?decodeURIComponent(m[1]):null;return json(Object.values(WELDS).filter(r=>!sid||r.site_id===sid).map(r=>({weld_id:r.weld_id,line_id:r.line_id,cond:r.cond,status:r.status,data:r.data||{}})));}
    if(p==='/rest/v1/people')return json([]);
    /* stockage : envoi (multipart) → objet gardé ; adresse signée ; lecture de l'adresse signée → l'image fictive */
    if(p.startsWith('/storage/v1/object/sign/')){const path=p.slice('/storage/v1/object/sign/'.length);if(req.method()==='POST')return json({signedURL:'/object/sign/'+path+'?token=fictif'});if(!STORE[path])return route.fulfill({status:404,headers:CORS,body:'absent'});return route.fulfill({status:200,contentType:'image/png',headers:CORS,body:PNG});}
    if(p.startsWith('/storage/v1/object/')){const path=p.slice('/storage/v1/object/'.length);if(req.method()==='POST'||req.method()==='PUT'){STORE[path]={at:nowIso(),by:who.email,size:(req.postDataBuffer()||Buffer.alloc(0)).length};return json({Key:path,Id:'x'});}return route.fulfill({status:404,headers:CORS,body:'absent'});}
    if(p.startsWith('/storage/v1/'))return json({});
    if(p.startsWith('/rest/v1/'))return json(/object/.test(acc)?null:[]);
    return json([]);});
  const page=await ctx.newPage();page.on('dialog',d=>d.accept().catch(()=>{}));
  page.on('pageerror',e=>logs.push('PAGEERROR ('+who.prenom+') : '+e.message.slice(0,300)+' @ '+String(e.stack||'').split('\n').slice(1,4).join(' | ').slice(0,400)));page.on('console',m=>{if(m.type()==='error'&&!/realtime|websocket|Failed to fetch|net::ERR|404|400|ERR_/i.test(m.text()))logs.push(who.prenom+': '+m.text().slice(0,200));});
  await page.goto(BASE+'/index.html');await page.waitForTimeout(500);await page.evaluate(w=>{localStorage.clear();if(w)localStorage.setItem('trace:wide','1');},!mobile);await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
  await page.reload();await page.waitForTimeout(900);await page.fill('#loginEmail',who.email);await page.fill('#loginPwd','Mot-de-passe-fictif-1');await page.click('#loginGo');await page.waitForTimeout(3000);
  return {ctx,page};}
const shot=async(pg,name)=>{if(!SHOTS)return;try{await pg.screenshot({path:SHOTS+'/'+name+'.png'});}catch(e){console.log('capture '+name+' : '+e.message);}};
const OV=[];const ov=async(page,tag)=>{const o=await page.evaluate(()=>{const sh=document.getElementById('sheet');const pv=document.getElementById('points');const r=sh&&sh.classList.contains('show')?sh.getBoundingClientRect():null;return {doc:document.documentElement.scrollWidth,win:window.innerWidth,sheet:r?r.right:0,pts:pv?pv.scrollWidth-pv.clientWidth:0,rows:[...document.querySelectorAll('#points .pt-row,#sheet .pt-con,#sheet .pt-etat')].every(el=>el.getBoundingClientRect().right<=window.innerWidth+1)};});const ok=o.doc<=o.win+1&&o.sheet<=o.win+1&&o.pts<=1&&o.rows;if(!ok)console.log('DÉBORDEMENT 390 :',tag,JSON.stringify(o));OV.push(ok);};
const flushed=async page=>{await page.waitForFunction(()=>window.TRACE&&window.TRACE.reg.pending().length===0&&window.TRACE.ptseq.pending().length===0,null,{timeout:20000}).catch(()=>{});await page.waitForTimeout(250);};
const openSite=async(pg,id)=>{await pg.evaluate(id=>window.TRACE.openSiteFromHome(id),id);await pg.waitForFunction(id=>window.TRACE.state.screen==='site'&&window.TRACE.state.siteId===id,id,{timeout:20000}).catch(()=>{});await pg.waitForTimeout(1500);};
const sheetTxt=page=>page.evaluate(()=>document.getElementById('sheet').textContent.replace(/\s+/g,' ').trim());
const glyphs=page=>page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#ptG [data-pt]')].map(g=>[g.dataset.pt,g.querySelector('text').textContent])));
const toast=page=>page.evaluate(()=>(document.getElementById('toast')||{}).textContent||'');
/* tap « doigt » sur une pastille : la même séquence pointer que le plan (pointerdown / pointerup sur la cible, sans bouger) — sans le clic de compatibilité du navigateur */
const tapPt=async(page,key)=>{const ok=await page.evaluate(key=>{const g=document.querySelector(`#ptG [data-pt="${key}"] circle`);if(!g)return false;const r=g.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const o={bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:7,pointerType:'touch',isPrimary:true};g.dispatchEvent(new PointerEvent('pointerdown',o));document.getElementById('canvas').dispatchEvent(new PointerEvent('pointerup',o));return true;},key);
  await page.waitForTimeout(350);await page.evaluate(()=>{const b=document.querySelector('#modal.show [data-pickel]');if(b)b.click();}); /* 19/11 : depuis le 04/11, un toucher qui tombe aussi sur des soudures ouvre « Quelle soudure ? » → on y choisit « le repère » (ce test n'avait pas suivi) */return ok;};


const J=x=>JSON.stringify(x);
let {ctx,page}=await mkCtx(CHEF,{width:1366,height:900});
await page.goto(BASE+'/traceur.html?site=new');await page.waitForTimeout(1300);
await page.evaluate(()=>{const M=window.MAQ;const a=(id,name,x,y,e)=>({id,name,dn:100,bar:12,pts:[[x,0],[x,y]],specials:[],parent:{line:'L1',m:x,side:y>0?1:-1},endType:e});M.state.supplier='AXIOM';M.state.serie=1;M.state.lines=[{id:'L1',name:'Rue Fictive',dn:150,bar:12,pts:[[0,0],[240,0]],specials:[],parent:null,endType:'kit'},
  a('L2','Antenne école',40,45,'sousstation'),a('L3','Antenne gymnase',90,-30,'attente'),a('L4','Antenne mairie',140,36,'sousstation'),a('L5','Antenne piscine',200,-40,'sousstation')];M.state.seq=6;M.setMode('select');M.rebuild();M.save();});await page.waitForTimeout(300);
await page.click('#bSave');await page.waitForTimeout(250);await page.fill('#svName','Villefictive DH');await page.click('#svOk');await page.waitForTimeout(1500);
const CID=await page.evaluate(()=>window.MAQ.state.siteRef&&window.MAQ.state.siteRef.id);
const dh=async(pg,sub)=>{await pg.evaluate(s=>{const T=window.TRACE;try{T.tuto.close(null);}catch(e){}T.closeSheet();T.state.tab='bouclage';T.renderAll();if(s)T.bp.sub(s);try{T.tuto.close(null);}catch(e){}},sub||null);await pg.waitForTimeout(500);await pg.evaluate(()=>{try{window.TRACE.tuto.close(null);}catch(e){}});};
await page.goto(BASE+'/index.html');await page.waitForTimeout(1500);await openSite(page,CID);await dh(page);
const NETd=pg=>pg.evaluate(()=>{const N=window.TRACE.net;const n=typeof N==='function'?N():N;return JSON.parse(JSON.stringify(n.dhData||{}));});
const tees=async pg=>((await NETd(pg)).plan||{}).tees||{};const srvDh=()=>((SITES[CID]||{}).data||{}).dhData||{};
const vue=pg=>pg.evaluate(()=>{const b=document.getElementById('bouclage');const q=s=>!!b.querySelector(s);return {on:(b.querySelector('.dhN.on')||{dataset:{}}).dataset.dhgo,n:b.querySelectorAll('.dhN').length,why:(b.querySelector('.dhWhy')||{}).textContent||'',plan:q('#bpCard'),rows:q('#dh-rows'),mes:q('#dh-mesure'),loc:q('#dh-loc'),reg:q('#dhReg')};});
// d1
const v1={};for(const s of ['plan','suivi','mesure','loc']){await page.click('.dhN[data-dhgo="'+s+'"]');await page.waitForTimeout(350);v1[s]=await vue(page);}
await page.click('[data-dhreg="1"]');await page.waitForTimeout(250);const r1=await page.evaluate(()=>['dh-rkm','dh-iso','dh-tol','dh-piql'].every(i=>!!document.getElementById(i)));await page.click('#dhReg [data-dhreg="0"]');await page.waitForTimeout(200);
const seul={plan:'plan',suivi:'rows',mesure:'mes',loc:'loc'};
C.d1=Object.entries(v1).every(([s,v])=>v.n===4&&v.on===s&&v.why.length>40&&!v.reg&&['plan','rows','mes','loc'].every(k=>v[k]===(k===seul[s])))&&new Set(Object.values(v1).map(v=>v.why)).size===4&&r1;
console.log('d1) parties :',J(Object.fromEntries(Object.entries(v1).map(([k,v])=>[k,v.why.slice(0,34)]))),'réglages',r1);
// d2
await dh(page,'plan');const set=async(pg,id,m)=>{await pg.click('.bpAnt[data-bpant="'+id+'"] [data-bpset="'+id+'|'+m+'"]');};
await set(page,'L2','isole');const a=(await tees(page)).L2;await set(page,'L2','isole');const a2=(await tees(page)).L2;await set(page,'L2','serie');const a3=(await tees(page)).L2;
const posT=(pg,id)=>pg.evaluate(id=>{document.getElementById('bpMap').scrollIntoView({block:'center'});const r=document.querySelector('#bpMap [data-bptee="'+id+'"] circle').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];},id);
await page.waitForTimeout(200);let q=await posT(page,'L4');
await page.evaluate(([x,y])=>{const b=document.getElementById('bpMap');const e=(t,dx,dy)=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:x+dx,clientY:y+dy,pointerId:5,pointerType:'touch',isPrimary:true}));e('pointerdown',0,0);for(const [dx,dy] of [[3,2],[-3,1],[2,-4],[-2,3],[4,1],[1,1]])e('pointermove',dx,dy);e('pointerup',1,1);},q);await page.waitForTimeout(350);
const pk=await page.evaluate(()=>(document.querySelector('#bpPickW .bpPick')||{}).textContent||'');await page.click('#bpPickW [data-bpset="L4|isole"]');await page.waitForTimeout(200);const a4=(await tees(page)).L4;
q=await posT(page,'L3');await page.click('#bpPickW .bpX');await page.waitForTimeout(200);const v0=await page.evaluate(()=>window.TRACE.bp.st().view.tx);
await page.mouse.move(q[0],q[1]);await page.mouse.down();await page.mouse.move(q[0]+30,q[1]+4,{steps:5});await page.mouse.up();await page.waitForTimeout(250);
const gl=await page.evaluate(()=>({pick:!!document.querySelector('#bpPickW .bpPick'),tx:window.TRACE.bp.st().view.tx}));
console.log('d2) clic :',J({a,a2,a3,tremble:pk.slice(0,40),a4,glisse:gl.pick,bouge:Math.round(gl.tx-v0)}));C.d2=a==='isole'&&a2==='isole'&&a3==='serie'&&/Antenne mairie/.test(pk)&&a4==='isole'&&!gl.pick&&gl.tx-v0>15;
// d3
const d3={};for(const lat of [700,2000]){LAT=lat;const att={};let saut=0;
  for(const [id,m] of [['L2','isole'],['L3','isole'],['L4','serie'],['L5','isole'],['L2','serie'],['L3','serie'],['L4','isole']]){await set(page,id,m);att[id]=m;for(let k=0;k<9;k++){await page.waitForTimeout(150);const v=await tees(page);for(const z in att)if(v[z]!==att[z])saut++;}}
  await page.waitForTimeout(2*lat+2400);const f=await tees(page),s=(srvDh().plan||{}).tees||{};d3[lat]={saut,ici:Object.keys(att).every(k=>f[k]===att[k]),srv:Object.keys(att).every(k=>s[k]===att[k]),txt:await page.evaluate(()=>document.getElementById('dhSave').textContent)};}
LAT=0;console.log('d3) serveur lent :',J(d3));C.d3=Object.values(d3).every(x=>x.saut===0&&x.ici&&x.srv&&x.txt==='✓ enregistré');
// d4 — le collègue a ouvert le chantier avant ; le chef change une antenne ; le collègue enregistre une mesure
const t2=await mkCtx(SOUD2,{width:390,height:844},true);await openSite(t2.page,CID);await dh(t2.page,'mesure');const c0=(await tees(t2.page)).L5;
await dh(page,'plan');await set(page,'L5','serie');await page.waitForTimeout(2300);
const w1=await t2.page.evaluate(()=>window.TRACE.lines.L1.cond.A.joints[2].weldId);await t2.page.evaluate(w=>{const T=window.TRACE;const N=typeof T.net==='function'?T.net():T.net;N.dhData.temps=N.dhData.temps||{};const o=[...document.querySelectorAll('#dh-pt option')].find(o=>o.textContent.startsWith(w));const e=document.getElementById('dh-pt');e.value=o.value;e.dispatchEvent(new Event('change'));},w1);await t2.page.waitForTimeout(400);
await t2.page.fill('#dh-iso2','900');await t2.page.click('#dh-check');await t2.page.waitForTimeout(300);await t2.page.click('#dh-save-mesure');await t2.page.waitForTimeout(2600);
const s4=srvDh(),n4=await NETd(t2.page);await page.evaluate(()=>{window.TRACE.state.ownSiteWrite=0;});await page.evaluate(id=>window.TRACE.syncCheck?window.TRACE.syncCheck(id):null,CID);await page.waitForTimeout(1800);const p4=await NETd(page);
console.log('d4) deux appareils :',J({avant:c0,serveur:{L5:s4.plan&&s4.plan.tees.L5,mes:(s4.mesures||[]).length},collegue:n4.plan&&n4.plan.tees.L5,chef:{L5:p4.plan.tees.L5,mes:(p4.mesures||[]).length}}));
C.d4=c0==='isole'&&s4.plan.tees.L5==='serie'&&s4.mesures.length===1&&n4.plan.tees.L5==='serie'&&p4.plan.tees.L5==='serie'&&p4.mesures.length===1;
// d5 — l'école prévue « en série » ; au té, elle est déclarée isolée → différence
await page.evaluate(()=>{const T=window.TRACE;const L=T.lines.L1.cond.A.joints;L.forEach((j,i)=>{if(i<6){j.wire='raccorde';j.conn={E:'E',N:'N'};}});const j=T.lines.L2.cond.A.joints[0];j.wire='raccorde';j.conn={E:'E',N:'N'};j.tee={mode:'boucle'};});await dh(page,'suivi');
const d5=await page.evaluate(()=>{const b=document.getElementById('bouclage');return {prog:b.querySelector('.dhProg').textContent.replace(/\s+/g,' ').trim(),nxt:(b.querySelector('.dhNxt span')||{}).textContent||'',ko:[...b.querySelectorAll('.dhAnt.ko')].map(x=>x.textContent.replace(/\s+/g,' ')),bulles:b.querySelectorAll('#bpMap .bpJ').length};});
const pj=await page.evaluate(()=>{document.getElementById('bpMap').scrollIntoView({block:'center'});const c=[...document.querySelectorAll('#bpMap .bpJ')][2];const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:c.dataset.bpj};});await page.mouse.click(pj.x,pj.y);await page.waitForTimeout(500);
const f5=await page.evaluate(()=>{const s=document.getElementById('sheet');return {ouv:s.classList.contains('show'),t:s.textContent.slice(0,400)};});await page.evaluate(()=>window.TRACE.closeSheet());
console.log('d5) suivre :',J({...d5,fiche:f5.ouv&&f5.t.includes(pj.w)}));C.d5=/^\d+ manchons raccordés sur \d+/.test(d5.prog)&&/Prochain manchon à raccorder : S/.test(d5.nxt)&&d5.ko.length===1&&/école/.test(d5.ko[0])&&/prévu en série/.test(d5.ko[0])&&/fait isolée/.test(d5.ko[0])&&d5.bulles>10&&f5.ouv&&f5.t.includes(pj.w);
// d6
await page.evaluate(()=>{const T=window.TRACE;const N=typeof T.net==='function'?T.net():T.net;N.dhData.temps={[T.lines.L1.cond.A.joints[5].weldId]:{by:'Essai',at:new Date().toISOString()}};});await dh(page,'mesure');const n6=(await NETd(page)).mesures.length;
const pm=await page.evaluate(()=>{const w=window.TRACE.lines.L1.cond.A.joints[2].weldId;document.getElementById('bpMap').scrollIntoView({block:'center'});const c=document.querySelector('#bpMap .bpJ[data-bpj="'+w+'"]');const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w};});await page.mouse.click(pm.x,pm.y);await page.waitForTimeout(500);
const att6=await page.evaluate(()=>{const o=document.querySelector('#dh-pt option:checked');const on=document.querySelector('#dh-mesure .dhdir.on .dr');return {pt:o?o.textContent:'',R:on?parseFloat(on.textContent.replace(',','.')):0,theo:/Prévu au plan/.test(document.getElementById('dh-mesure').textContent)};});
await page.fill('#dh-meas',String(att6.R));await page.fill('#dh-iso2','12');await page.click('#dh-check');await page.waitForTimeout(350);const c6=await page.evaluate(()=>{const t=document.getElementById('dh-mesure').textContent;return {ok:/✓ Correspond à la boucle/.test(t),iso:/humidité probable/.test(t),btn:!!document.querySelector('#dh-mesure [data-dhgo="loc"]')};});
await page.click('#dh-save-mesure');await page.waitForTimeout(350);const e6=await page.evaluate(()=>({btn:!!document.getElementById('dh-save-mesure'),dit:!!document.getElementById('dh-gardee'),liste:document.querySelectorAll('#bouclage .dhMes').length}));const n6b=(await NETd(page)).mesures.length;
console.log('d6) mesurer :',J({pt:att6.pt.slice(0,30),R:att6.R,...c6,...e6,n:n6b-n6}));C.d6=att6.pt.startsWith(pm.w)&&att6.R>0&&att6.theo&&c6.ok&&c6.iso&&c6.btn&&!e6.btn&&e6.dit&&n6b-n6===1&&e6.liste===n6b;
// d7
await dh(page,'loc');const l0=await page.evaluate(()=>({res:!!document.querySelector('#dh-loc .okbox,#dh-loc .err'),d:document.getElementById('loc-d').value}));await page.fill('#loc-d','15');await page.click('#loc-go');await page.waitForTimeout(350);const l1=await page.evaluate(()=>(document.querySelector('#dh-loc .okbox')||{}).textContent||'');await page.click('#loc-show');await page.waitForTimeout(500);const l2=await page.evaluate(()=>window.TRACE.state.tab);
console.log('d7) localiser :',J({l0,l1:l1.replace(/\s+/g,' ').slice(0,90),l2}));C.d7=!l0.res&&l0.d===''&&/barre de|coude|té/.test(l1)&&/PK/.test(l1)&&!/pipe/.test(l1)&&l2==='plan';
// d8 / d9
const p2=t2.page;const d8={};await p2.evaluate(()=>{window.TRACE.state.dhSub=undefined;});await dh(p2);d8.arrive=(await vue(p2)).on;
for(const s of ['plan','suivi','mesure','loc']){await dh(p2,s);d8[s]=await p2.evaluate(()=>{const v=document.getElementById('view-bouclage');const b=[...document.querySelectorAll('#bouclage button,#bouclage select')].filter(x=>x.offsetParent&&!x.closest('.bpCtl')&&!x.closest('.hyChip')&&!x.closest('details:not([open])'));return {dx:v.scrollWidth-v.clientWidth,doc:document.documentElement.scrollWidth-innerWidth,min:Math.min(...b.map(x=>Math.round(x.getBoundingClientRect().height))),seg:document.querySelectorAll('[data-bpset],[data-bpmode]').length};});}
if(SHOTS)await shot(p2,'dh_tel');await dh(p2,'mesure');await p2.evaluate(()=>{const e=document.getElementById('dh-pt');e.value=e.options[3].value;e.dispatchEvent(new Event('change'));});await p2.waitForTimeout(300);await p2.fill('#dh-meas','1.2');await p2.evaluate(()=>window.TRACE.renderAll());await p2.waitForTimeout(250);const g9=await p2.evaluate(()=>(document.getElementById('dh-meas')||{}).value);await p2.evaluate(()=>document.activeElement.blur());await p2.waitForTimeout(600);const g9b=await p2.evaluate(()=>!!document.getElementById('dh-meas'));
console.log('d8) téléphone :',J(d8),'· d9) frappe gardée :',g9,g9b);C.d8=d8.arrive==='suivi'&&['plan','suivi','mesure','loc'].every(s=>d8[s].dx<=1&&d8[s].doc<=1&&d8[s].min>=36)&&d8.plan.seg===0;C.d9=g9==='1.2'&&g9b;
C.d10=logs.length===0;if(logs.length)console.log(logs.slice(0,5));
console.log(J(C));await browser.close();const ko=Object.entries(C).filter(([,v])=>!v).map(([k])=>k);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');process.exit(ko.length?1:0);
