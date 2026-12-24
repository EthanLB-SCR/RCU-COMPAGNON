// e2e_garde_2312.mjs — 23/12/2026 (Ethan, Word du 23/12, ligne 6 : « quand je veux renseigner des infos dans l'en-tête PV, ça se ferme souvent à la synchronisation, faut
// rouvrir 5 fois pour pouvoir tout saisir ; corriger ce genre de bug pour toutes les fonctionnalités où ça pourrait le faire »). Données FICTIVES, serveur SIMULÉ.
//  g1  en-tête des PV : 4 champs + un logo remplis à la suite pendant que le serveur répond et que des soudures arrivent → le panneau reste ouvert, tout est enregistré
//  g2  frappe en cours : un redessin demandé par la synchro attend la sortie du champ (rien de perdu, rien ne bouge), puis se fait, panneau ouvert
//  g3  chantier modifié sur un autre appareil PENDANT la frappe : rechargé à la sortie du champ seulement, avec la nouveauté de l'autre et notre texte
//  g4  fenêtre de réception ouverte, points cochés : l'autre appareil enregistre → la fenêtre et les coches restent ; à la validation, les deux saisies sont au serveur
//  g5  autres écrans du chantier (hydraulique, tronçons, stockage, fournitures, récap, dossier) : un panneau ouvert le reste, un champ rempli pas encore enregistré le reste
//  g6  fiche soudure en cours de saisie : le chantier n'est pas rechargé dessous ; il l'est à la fermeture · g7 un formulaire validé se vide toujours · g8 console propre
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
await page.click('#bSave');await page.waitForTimeout(250);await page.fill('#svName','Villefictive');await page.click('#svOk');await page.waitForTimeout(1500);
const CID=await page.evaluate(()=>window.MAQ.state.siteRef&&window.MAQ.state.siteRef.id);

await page.goto(BASE+'/index.html');await page.waitForTimeout(1500);await openSite(page,CID);
const T=(f,a)=>page.evaluate(f,a);const srv=k=>((SITES[CID]||{}).data||{})[k];
const tab=async(t,pg)=>{pg=pg||page;await pg.evaluate(t=>{const T=window.TRACE;try{T.tuto.close(null);}catch(e){}T.closeSheet();T.state.tab=t;T.renderAll();try{T.tuto.close(null);}catch(e){}},t);await pg.waitForTimeout(500);await pg.evaluate(()=>{try{window.TRACE.tuto.close(null);}catch(e){}});};
const ouvert=(sel)=>T(s=>{const d=document.querySelector(s);return d?d.open:null;},sel);
const recharger=()=>T(()=>{window.TRACE.state.ownSiteWrite=0;window.TRACE.syncCheck();});
/* une soudure pointée ailleurs, reçue pendant qu'on saisit */
const soudureRecue=()=>T(()=>(window.TRACE.renderSync||window.TRACE.renderAll)('soudure reçue'));
LAT=700;
// g1
await tab('tranchees');await page.click('.trn-set > summary');await page.waitForTimeout(150);
const cfgSrv=()=>(((srv('qse')||{}).docs||[]).find(d=>d.type==='tranchee_cfg')||{});const G1=[];
for(const [k,v] of [['chantier','Pose de réseaux — Villefictive'],['moa','Ville fictive'],['moe','BE Exemple'],['pose','SCR Exemple']]){await page.click('[data-trncfg="'+k+'"]');await page.keyboard.type(v,{delay:18});await soudureRecue();await page.waitForTimeout(120);G1.push(await ouvert('.trn-set'));}
await page.keyboard.press('Tab');await page.waitForTimeout(1100);await soudureRecue();await page.waitForTimeout(1500);G1.push(await ouvert('.trn-set'));
await page.setInputFiles('[data-trnlogo="client"]',{name:'logo.png',mimeType:'image/png',buffer:PNG});await page.waitForTimeout(500);G1.push(await ouvert('.trn-set'));await page.waitForTimeout(2600);G1.push(await ouvert('.trn-set'));
const c1=cfgSrv();const v1=await T(()=>[...document.querySelectorAll('[data-trncfg]')].map(i=>i.value));
console.log('g1) en-tête des PV ouvert :',J(G1),'· serveur :',J({chantier:c1.chantier,moa:c1.moa,moe:c1.moe,pose:c1.pose,logo:!!(c1.logos&&c1.logos.client)}),'· écran :',J(v1));
C.g1=G1.every(x=>x===true)&&c1.chantier==='Pose de réseaux — Villefictive'&&c1.moa==='Ville fictive'&&c1.moe==='BE Exemple'&&c1.pose==='SCR Exemple'&&!!(c1.logos&&c1.logos.client)&&v1[0]==='Pose de réseaux — Villefictive'&&v1[3]==='SCR Exemple';
// g2 : frappe en cours
await page.click('[data-trncfg="moa"]');await page.keyboard.press('Control+A');await page.keyboard.type('Ville nou',{delay:15});await T(()=>{window.__n=document.querySelector('[data-trncfg="moa"]');});
await soudureRecue();await soudureRecue();await page.waitForTimeout(400);const a2=await T(()=>({meme:window.__n===document.querySelector('[data-trncfg="moa"]'),actif:document.activeElement===window.__n,attend:window.TRACE.siteAttente()}));
await page.keyboard.type('velle',{delay:15});await page.click('.trn-set .trn-h4');await page.waitForTimeout(500);const b2=await T(()=>({neuf:window.__n!==document.querySelector('[data-trncfg="moa"]'),v:document.querySelector('[data-trncfg="moa"]').value,attend:window.TRACE.siteAttente()}));
console.log('g2) pendant la frappe :',J(a2),'· après :',J(b2),'· panneau :',await ouvert('.trn-set'));C.g2=a2.meme&&a2.actif&&!!(a2.attend&&a2.attend.redessin)&&b2.neuf&&b2.v==='Ville nouvelle'&&!b2.attend&&await ouvert('.trn-set')===true;await page.waitForTimeout(2200);
// g3 : l'autre appareil (Dominique) enregistre une fiche du chantier pendant qu'on tape
await page.click('[data-trncfg="moe"]');await page.keyboard.press('Control+A');await page.keyboard.type('BE Nouv',{delay:15});
SITES[CID].data.fiche=Object.assign({},SITES[CID].data.fiche||{},{ville:'Autreville'});SITES[CID].updated_at=new Date(Date.now()+2000).toISOString();await T(()=>{window.TRACE.state.ownSiteWrite=0;});
const g3a=await T(()=>window.TRACE.syncCheckDoux().then(()=>({why:(window.TRACE.state.syncLastCheck||{}).why,attend:window.TRACE.siteAttente(),actif:(document.activeElement.dataset||{}).trncfg,ville:(((typeof window.TRACE.net==='function'?window.TRACE.net():window.TRACE.net).fiche)||{}).ville||null})));
await page.keyboard.type('eau',{delay:15});await page.click('.trn-set .trn-h4');await page.waitForTimeout(3800);
const g3b=await T(()=>({ville:(((typeof window.TRACE.net==='function'?window.TRACE.net():window.TRACE.net).fiche)||{}).ville||null,v:document.querySelector('[data-trncfg="moe"]').value,ouvert:document.querySelector('.trn-set').open}));
console.log('g3) pendant :',J(g3a),'· après :',J(g3b),'· serveur :',cfgSrv().moe);C.g3=!!(g3a.attend&&(g3a.attend.controle||g3a.attend.recharge))&&g3a.actif==='moe'&&!g3a.ville&&g3b.ville==='Autreville'&&g3b.v==='BE Nouveau'&&g3b.ouvert&&cfgSrv().moe==='BE Nouveau';
// g4 : fenêtre de réception ouverte, l'autre appareil écrit
const tid=await T(()=>window.TRACE.tranchees.creer([{line:'L1',m0:10,m1:60}]));await page.waitForTimeout(500);
const g4a=await T(()=>{const m=document.querySelector('#modal.show');if(!m)return null;m.querySelector('#trn-all').click();window.__m=m.querySelector('.box');return m.querySelectorAll('.trn-seg .c.on').length;});await page.fill('#trn-note','fond de fouille propre');await T(()=>document.activeElement.blur());
SITES[CID].data.fiche.ville='Troisieme';SITES[CID].updated_at=new Date(Date.now()+4000).toISOString();await T(()=>{window.TRACE.state.ownSiteWrite=0;return window.TRACE.syncCheckDoux();});await soudureRecue();await page.waitForTimeout(500);
const g4b=await T(()=>({fenetre:!!document.querySelector('#modal.show')&&window.__m===document.querySelector('#modal .box'),coches:document.querySelectorAll('#modal .trn-seg .c.on').length,note:document.querySelector('#trn-note').value,attend:window.TRACE.siteAttente(),ville:(((typeof window.TRACE.net==='function'?window.TRACE.net():window.TRACE.net).fiche)||{}).ville}));
await page.click('#trn-save');await page.waitForTimeout(150);await page.click('#trn-save');await page.waitForTimeout(4200);const g4c=await T(()=>({ville:(((typeof window.TRACE.net==='function'?window.TRACE.net():window.TRACE.net).fiche)||{}).ville,trn:window.TRACE.tranchees.docs().map(d=>(d.rec||{}).note)}));const g4s=((srv('qse')||{}).docs||[]).filter(d=>d.type==='tranchee').map(d=>(d.rec||{}).note);
console.log('g4) fenêtre :',J({g4a,g4b,g4c,g4s}));C.g4=g4a>0&&g4b.fenetre&&g4b.coches===g4a&&g4b.note==='fond de fouille propre'&&!!g4b.attend&&g4b.ville==='Autreville'&&g4c.ville==='Troisieme'&&g4c.trn[0]==='fond de fouille propre'&&g4s[0]==='fond de fouille propre';
// g5 : autres écrans
const g5={};for(const [t,panneau] of [['hydro','details'],['troncons','details'],['stock','details'],['fourniture','details'],['recap','details'],['bureau','details'],['tranchees','details']]){await tab(t);
  g5[t]=await T(async([t])=>{const T=window.TRACE;const v=document.querySelector('.view.active');if(!v)return 'écran absent';const ds=[...v.querySelectorAll('details')].filter(d=>d.getClientRects().length);if(!ds.length)return 'aucun panneau';const avant=ds.map(d=>d.open);ds.forEach(d=>{const s=d.querySelector('summary');if(s&&s.getClientRects().length)s.click();});await new Promise(r=>setTimeout(r,60));const voulu=[...v.querySelectorAll('details')].map(d=>d.open);
    const ch=[...v.querySelectorAll('input[type=text],input:not([type]),input[type=number],textarea')].filter(x=>x.getClientRects().length&&!x.disabled&&!x.readOnly).slice(0,1);ch.forEach(x=>{x.value=x.type==='number'?'7':'pas encore enregistré';});const n0=v.querySelector('*');T.renderSync('test');await new Promise(r=>setTimeout(r,150));
    const apres=[...v.querySelectorAll('details')].map(d=>d.open);const ch2=[...v.querySelectorAll('input[type=text],input:not([type]),input[type=number],textarea')].filter(x=>x.getClientRects().length&&!x.disabled&&!x.readOnly).slice(0,1);return {n:ds.length,redessine:v.querySelector('*')!==n0||!ch.length||ch[0]!==ch2[0],garde:JSON.stringify(voulu)===JSON.stringify(apres),champ:ch.length?(ch2[0]&&ch2[0].value===ch[0].value):'sans champ'};},[t]);}
console.log('g5)',J(g5));const L5=Object.values(g5).filter(x=>typeof x==='object');C.g5=L5.length>=3&&L5.every(x=>x.garde&&x.champ!==false);
// g6 : fiche soudure en cours de saisie
await tab('plan');await T(()=>{const T=window.TRACE;const id=Object.values(T.state.lines).find(l=>l.cond.A).cond.A.joints[2].weldId;const l=Object.values(T.state.lines).find(l=>l.cond.A);T.openJoint(l.id,'A',2);});await page.waitForTimeout(500);
const g6a=await T(()=>{const T=window.TRACE;const n=document.querySelector('#sheet.show textarea,#sheet.show input[type=text],#sheet.show input:not([type])');if(T.saisie&&!n){T.saisie.open(1);}if(n)n.value='note en cours';return {fiche:document.getElementById('sheet').classList.contains('show'),saisie:T.saisie?T.saisie.state().open:null,note:!!n};});
SITES[CID].data.fiche.ville='Quatrieme';SITES[CID].updated_at=new Date(Date.now()+6000).toISOString();const g6b=await T(()=>{window.TRACE.state.ownSiteWrite=0;document.activeElement&&document.activeElement.blur&&document.activeElement.blur();return window.TRACE.syncCheckDoux().then(()=>({fiche:document.getElementById('sheet').classList.contains('show'),ville:(typeof window.TRACE.net==='function'?window.TRACE.net():window.TRACE.net).fiche.ville,attend:window.TRACE.siteAttente()}));});
await T(()=>window.TRACE.closeSheet());await page.waitForTimeout(2600);const g6c=await T(()=>(typeof window.TRACE.net==='function'?window.TRACE.net():window.TRACE.net).fiche.ville);
console.log('g6)',J({g6a,g6b,g6c}));C.g6=g6a.fiche&&(g6a.saisie||g6a.note)&&g6b.fiche&&g6b.ville==='Troisieme'&&!!g6b.attend&&g6c==='Quatrieme';
C.g8=logs.length===0;if(logs.length)console.log(logs.slice(0,6));
console.log(J(C));await browser.close();const ko=Object.entries(C).filter(([,v])=>!v).map(([k])=>k);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');process.exit(ko.length?1:0);
