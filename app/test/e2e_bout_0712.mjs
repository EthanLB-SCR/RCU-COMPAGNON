// e2e_bout_0712.mjs — 07/12/2026 (Ethan, Word du 04/12 soir, L12 : « j'ai toujours 3 points pointables en bout de ligne plutôt qu'un et je ne vois pas où choisir le
// type de SST » ; L14 : « oui je veux ça [UN seul point par bout de ligne], mais avec différentes demandes sur ce point : les fils, la typologie »).
// Données 100 % FICTIVES, serveur SIMULÉ (repris de e2e_ptsuit_1911), tracé fait par le VRAI traceur : L2 (sous-station au bout), L3 (attente au bout).
//  b1  plan : au bout de L2, UNE pastille ◆ (l'aller ; le retour n'est plus dessiné) ; les pastilles « point de contrôle » des bouts (🏭 / 🔗) ne sont plus dessinées, la vanne oui
//  b2  la fiche du point (07/12 : + la typologie de SST lue dans la base de prix sans cadences publiées) : « Un seul point pour ce bout de ligne : l'aller et le retour ensemble (… aller · … retour) », la question des fils (Oui / Pas encore / Sans fils),
//      « Constats du point » ; L3 (attente) : « raccordés (boîtier / existant) »
//  b3  valider sans répondre aux fils → refusé (la question) ; « Oui » avec une seule photo → « 2e photo : les fils » ; deux photos → l'aller ET le retour pris (même photo,
//      réponse « ok », le retour marqué « duoDe ») ; au serveur : les deux soudures « soudée » ; pas d'alerte « photo identique »
//  b3bis (07/12 soir) le point « Oui » remplit l'état DH du bout (aller + retour) ; le pont relie les deux tubes sur le plan
//  b4  production : UNE SST au compteur (aller + retour en un point) ; cadence : deux opérations (½ + ½ du panier = le panier)
//  b5  le retour (liste des soudures) : sa fiche dit le point pris ; annuler le point annule les deux côtés
//  b6  donnée d'avant : l'aller pris seul → « ◆ Prendre aussi le retour (…) — même photo » → pris ; « Constats du point » ouvre la fiche du point de contrôle
//  b7  téléphone 390 : rien ne déborde ; console propre, aucun refus serveur inattendu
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
const REG={},SITES={},WELDS={},STORE={};const nowIso=()=>new Date().toISOString();let OFFLINE=false;const REFUS=[];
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
    if(p==='/rest/v1/rpc/site_set_part'){const row=SITES[b.p_site];if(!row)return json(null);row.data=Object.assign({},row.data,{[b.p_key]:b.p_value});row.updated_at=nowIso();return json({at:row.updated_at,value:b.p_value});}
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

const J=x=>JSON.stringify(x);const DATA='data:image/png;base64,'+PNG.toString('base64');
const srv=()=>Object.values(REG).filter(r=>r.kind==='pteq').map(r=>Object.assign({id:r.id},r.data));
const KS0='L2|sst@45.0',KS1='L2|sst@48.0',KR0='L3|racc@30.0',KR1='L3|sst@30.0',KV0='L2|vanne@20.0',KV1='L2|vanne@26.0';
const pts=pg=>pg.evaluate(()=>window.TRACE.ptseq.points().map(p=>({key:p.key,nat:p.nature,abs:!!p.absent,recs:p.recs.length,ph:p.nPhotos,glyph:p.glyph,alias:p.alias||[],suivis:(p.suivis||[]).map(x=>x.key+'×'+x.n)})));
const bouts=pg=>pg.evaluate(()=>{const T=window.TRACE;const o={};['A','R'].forEach(c=>{const cd=T.lines.L2.cond[c];const j=cd.joints.filter(j=>j.sst).pop();o[c]={id:j.weldId,st:j.status,ph:(((j.steps||{})[1]||{}).photos||[]).length,m:+(+j.m||0).toFixed(1)};});return o;});
const fiche=async(pg,key)=>{await pg.evaluate(k=>window.TRACE.ptseq.open(k),key);await pg.waitForTimeout(450);return pg.evaluate(()=>{const sh=document.getElementById('sheet');const s=window.TRACE.state.sel;return {sel:s&&s.pt,txt:sh.textContent.replace(/\s+/g,' ').trim(),cons:sh.querySelectorAll('.pt-con').length,imgs:sh.querySelectorAll('.pt-con .thumb img').length,suivi:[...sh.querySelectorAll('[data-ptsuivi]')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),orph:(sh.querySelector('.pt-orph')||{}).textContent||'',here:sh.querySelectorAll('[data-pact="ratthere"]').length,ratt:sh.querySelectorAll('[data-pact="ratt"]').length,add:!!sh.querySelector('input[data-ptph=new]')};});};
const liste=async pg=>{await pg.evaluate(()=>{const T=window.TRACE;T.closeSheet();T.state.tab='points';T.state.ptFilter='all';T.renderAll();});await pg.waitForTimeout(450);return pg.evaluate(()=>{const el=document.getElementById('points');return {abs:(el.querySelector('[data-ptabs]')||{}).textContent||'',sec:/Pièces absentes du tracé actuel/.test(el.textContent),rows:[...el.querySelectorAll('.pt-row[data-pt]')].map(r=>r.dataset.pt),ratt:[...el.querySelectorAll('[data-pact="ratt"]')].map(b=>b.dataset.pt),kpi:(el.querySelector('.pt-kpi')||{}).textContent.replace(/\s+/g,' ')};});};
// ══ s0 · chef (PC) : tracé fictif dans le vrai traceur → chantier sur le serveur
let {ctx,page}=await mkCtx(CHEF,{width:1366,height:900});
await page.goto(BASE+'/traceur.html?site=new');await page.waitForTimeout(1300);
await page.evaluate(()=>{const M=window.MAQ;M.state.supplier='AXIOM';M.state.serie=1;M.state.lines=[{id:'L1',name:'Rue Fictive',dn:150,bar:12,pts:[[0,0],[120,0]],specials:[],parent:null,endType:'kit'},
  {id:'L2',name:'Antenne école fictive',dn:100,bar:12,pts:[[60,0],[60,45]],specials:[{id:'v1',type:'valve',m:20}],parent:'L1',endType:'sousstation'},
  {id:'L3',name:'Antenne gymnase fictif',dn:100,bar:12,pts:[[90,0],[90,30]],specials:[],parent:'L1',endType:'attente'}];M.state.seq=4;M.setMode('select');M.rebuild();M.save();});await page.waitForTimeout(300);
await page.click('#bSave');await page.waitForTimeout(250);await page.fill('#svName','Villefictive antennes');await page.click('#svOk');await page.waitForTimeout(1500);
const CID=await page.evaluate(()=>window.MAQ.state.siteRef&&window.MAQ.state.siteRef.id);
await page.goto(BASE+'/index.html');await page.waitForTimeout(1500);await openSite(page,CID);
let out={cid:!!CID,srv:!!SITES[CID],keys:(await pts(page)).map(p=>p.key)};

// ══ b1 · le plan
const DATA2='data:image/png;base64,'+PNG.toString('base64');
const fil=(pg,v)=>pg.evaluate(v=>{const r=document.querySelector('#sheet input[name=st1-fils][value="'+v+'"]');if(!r)return false;r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));return true;},v);
const jIdx=(pg,line,c)=>pg.evaluate(([line,c])=>{const cd=window.TRACE.lines[line].cond[c];return cd.joints.map((j,i)=>({j,i})).filter(x=>x.j.sst&&x.j.idx>=cd.els.length/2).pop().i;},[line,c]);
const ouvre=async(pg,line,c)=>{const i=await jIdx(pg,line,c);await pg.evaluate(([line,c,i])=>window.TRACE.openJoint(line,c,i),[line,c,i]);await pg.waitForTimeout(500);return i;};
const etat=(pg,line)=>pg.evaluate(line=>{const T=window.TRACE;const o={};['A','R'].forEach(c=>{const cd=T.lines[line].cond[c];const j=cd.joints.filter(j=>j.sst&&j.idx>=cd.els.length/2).pop();const s=(j.steps||{})[1]||{};o[c]={id:j.weldId,st:j.status,done:!!s.done,ph:(s.photos||[]).length,h:(s.ph||[]).length,fils:s.fils||'',duo:s.duoDe||''};});return o;},line);
const pts0=await page.evaluate(()=>[...document.querySelectorAll('#ptG [data-pt]')].map(g=>g.dataset.pt)); /* vue d'ensemble : les pastilles visibles */
await page.evaluate(()=>{const T=window.TRACE;T.state.view.k=Math.max(T.state.view.k,40);T.renderAll();});await page.waitForTimeout(400);
await page.evaluate(()=>{const T=window.TRACE;const cd=T.lines.L2.cond.A;const j=cd.joints.filter(j=>j.sst&&j.idx>=cd.els.length/2).pop();const q=T.slide.pos('L2','A',j.idx);if(q)T.centerOn(q.x,q.y,40);});await page.waitForTimeout(700);
const b1=await page.evaluate(()=>{const T=window.TRACE;const ids=['A','R'].map(c=>{const cd=T.lines.L2.cond[c];return cd.joints.filter(j=>j.sst&&j.idx>=cd.els.length/2).pop().weldId;});const txt=[...document.querySelectorAll('#plan text.num, svg text.num')].map(t=>t.textContent);
  return {ids,dessins:ids.map(id=>txt.filter(t=>t.startsWith(id)).length),pts:[...document.querySelectorAll('#ptG [data-pt]')].map(g=>g.dataset.pt)};});
b1.pts=pts0;console.log('b1) plan :',J(b1));
C.b1=b1.dessins[0]>=1&&b1.dessins[1]===0&&!b1.pts.some(k=>/\|(sst|racc|bypass)@/.test(k))&&b1.pts.some(k=>/\|vanne@/.test(k));
// ══ b2 · la fiche du point
await ouvre(page,'L2','A');
const typ0=await page.evaluate(()=>!!document.querySelector('#sheet #st1-ssttype'));let typ=[];for(let k=0;k<20&&!typ.length;k++){await page.waitForTimeout(200);typ=await page.evaluate(()=>[...document.querySelectorAll('#sheet #st1-ssttype option')].map(o=>o.textContent.trim()));}
const b2=await page.evaluate(()=>{const sh=document.getElementById('sheet');const bx=sh.querySelector('.bout1');return {box:bx?bx.textContent.replace(/\s+/g,' ').trim():'',duo:bx?bx.dataset.bout:'',q:(sh.querySelector('[data-boutq=fils]')||{}).textContent||'',chips:[...sh.querySelectorAll('input[name=st1-fils]')].map(r=>r.value),pt:!!sh.querySelector('[data-act="bout-pt"]')};});
await ouvre(page,'L3','A');const b2r=await page.evaluate(()=>(document.querySelector('#sheet [data-boutq=fils]')||{}).textContent||'');
console.log('b2) fiche :',J({b2,b2r,typ0,typ}));
C.b2=/Un seul point pour ce bout de ligne : l'aller et le retour ensemble/.test(b2.box)&&/aller · .* retour/.test(b2.box)&&/\+/.test(b2.duo)&&/raccordés/.test(b2.q)&&J(b2.chips)===J(['ok','afaire','sans'])&&b2.pt&&/raccordés \(boîtier \/ existant\)/.test(b2r)&&typ.length===3&&typ.includes('Compacte')&&typ.includes('Double échangeur');
// ══ b3 · valider
await ouvre(page,'L2','A');
await page.evaluate(D=>{const T=window.TRACE;const s=T.state.sel;const j=T.lines[s.line].cond[s.cond].joints[s.i];j.steps={1:{photos:[D],ph:['h-fictive-1']}};T.renderAll();},DATA2);await page.waitForTimeout(300);
await page.evaluate(()=>document.querySelector('#sheet [data-stepok="1"]').click());await page.waitForTimeout(400);const t0=await toast(page);const e0=await etat(page,'L2');
await fil(page,'ok');await page.evaluate(()=>document.querySelector('#sheet [data-stepok="1"]').click());await page.waitForTimeout(400);const t1=await toast(page);const e1=await etat(page,'L2');
await page.evaluate(D=>{const T=window.TRACE;const s=T.state.sel;const j=T.lines[s.line].cond[s.cond].joints[s.i];j.steps[1].photos.push(D);j.steps[1].ph.push('h-fictive-2');T.renderAll();},DATA2);await page.waitForTimeout(300);
const garde=await page.evaluate(()=>{const r=document.querySelector('#sheet input[name=st1-fils]:checked');return r?r.value:'';});
await page.evaluate(()=>document.querySelector('#sheet [data-stepok="1"]').click());await page.waitForTimeout(1500);const t2=await toast(page);const e2=await etat(page,'L2');
const dup=await page.evaluate(()=>[...document.querySelectorAll('#sheet .thumb[title^="Photo identique"]')].length);
await page.evaluate(()=>window.TRACE.closeSheet());await page.waitForTimeout(2500);
const srvW=Object.values(WELDS).filter(r=>[e2.A.id,e2.R.id].includes(r.weld_id)).map(r=>r.weld_id+':'+r.status).sort();
console.log('b3) valider :',J({t0,e0,t1,e1,garde,t2,e2,dup,srvW}));
C.b3=/Oui, pas encore ou sans fils/.test(t0)&&!e0.A.done&&/2e photo obligatoire : les fils/.test(t1)&&!e1.A.done&&garde==='ok'&&e2.A.done&&e2.R.done&&e2.A.fils==='ok'&&e2.R.fils==='ok'&&e2.R.duo===e2.A.id&&e2.R.ph===2&&e2.R.h===0&&e2.A.st==='soudee'&&e2.R.st==='soudee'&&/\(aller \+ retour\)/.test(t2)&&dup===0
  &&J(srvW)===J([e2.A.id+':soudee',e2.R.id+':soudee'].sort());
// b3bis (07/12 soir, Ethan L6) : le point pris (« Oui », SST) remplit l'état DH du bout (aller + retour : « bouclé sortie de coiffe », d'après le point) ; le pont relie les deux tubes
const b3b=await page.evaluate(()=>{const T=window.TRACE;const l=T.lines.L2;const dd=T.net.dhData||{ends:{}};const ends=['A','R'].map(c=>{const els=l.cond[c].els;const el=els[els.length-1];const e=dd.ends&&dd.ends['L2:'+el.id];return {kind:el.kind,st:e&&e.state,from:e&&e.from};});T.closeSheet();T.state.tab='plan';T.renderAll();return {ends,pont:document.querySelectorAll('#net .boutPont').length};});
console.log('b3bis) bout → DH :',J(b3b));C.b3bis=b3b.ends.every(e=>e.kind==='endpoint'&&e.st==='sortie'&&e.from==='bout')&&b3b.pont>=1;
// ══ b4 · production
const b4=await page.evaluate(([cid,me])=>{const T=window.TRACE;const P=T.espace.prod();const p=P.personnes.find(x=>/Claude/.test(x.prenom||'')||/Claude/.test(x.acc||''));const pr=p?P.productions[p.id]||{}:{};const sst=Object.values(pr).reduce((a,d)=>a+(d.sst||0),0);
  const ops=T.espace.cad().ops().filter(o=>o.site===cid&&o.k==='sst').length;return {sst,ops};},[CID,CHEF.email]);
console.log('b4) production :',J(b4));C.b4=b4.sst===1&&b4.ops===2;
// ══ b5 · le retour ; annuler annule les deux
await ouvre(page,'L2','R');const b5r=await page.evaluate(()=>{const sh=document.getElementById('sheet');return {box:(sh.querySelector('.bout1')||{}).textContent||'',pris:/pris ✓/.test(sh.textContent)};});
await ouvre(page,'L2','A');const undo=await page.evaluate(()=>{const b=document.querySelector('#sheet [data-stepundo="1"]');if(!b)return false;b.click();return true;});await page.waitForTimeout(1200);const e5=await etat(page,'L2');
console.log('b5) retour / annulation :',J({b5r,undo,e5}));
C.b5=/Un seul point/.test(b5r.box)&&b5r.pris&&undo&&!e5.A.done&&!e5.R.done&&e5.A.st==='a_souder'&&e5.R.st==='a_souder';
// ══ b6 · donnée d'avant : l'aller pris seul
await ouvre(page,'L3','A');
await page.evaluate(D=>{const T=window.TRACE;const s=T.state.sel;const j=T.lines[s.line].cond[s.cond].joints[s.i];j.steps={1:{photos:[D],done:true,by:'Claude FICTIF',at:new Date().toISOString(),fils:'sans'}};j.status='soudee';T.renderAll();T.openJoint(s.line,s.cond,s.i);},DATA2);await page.waitForTimeout(400);
const b6a=await page.evaluate(()=>{const b=document.querySelector('#sheet [data-act="bout-duo"]');return b?b.textContent.replace(/\s+/g,' ').trim():'';});
await page.evaluate(()=>{const b=document.querySelector('#sheet [data-act="bout-duo"]');if(b)b.click();});await page.waitForTimeout(800);const e6=await etat(page,'L3');
await ouvre(page,'L2','A');await page.evaluate(()=>{const b=document.querySelector('#sheet [data-act="bout-pt"]');if(b)b.click();});await page.waitForTimeout(500);
const b6p=await page.evaluate(()=>{const s=window.TRACE.state.sel;return s&&s.kind==='pt'?s.pt:'';});
console.log('b6) aller seul → retour ; constats :',J({b6a,e6,b6p}));
C.b6=/Prendre aussi le retour \(S-\d+\) — même photo/.test(b6a)&&e6.A.done&&e6.R.done&&e6.R.duo===e6.A.id&&e6.R.st==='soudee'&&/^L2\|sst@/.test(b6p);
await ctx.close();
// ══ b7 · téléphone 390
({ctx,page}=await mkCtx(CHEF,{width:390,height:844},true));await openSite(page,CID);await ouvre(page,'L2','A');
const b7=await page.evaluate(()=>({doc:document.documentElement.scrollWidth<=innerWidth+1,sheet:(()=>{const r=document.getElementById('sheet').getBoundingClientRect();return r.right<=innerWidth+1;})(),chips:[...document.querySelectorAll('#sheet input[name=st1-fils]')].map(r=>Math.round(r.closest('label').getBoundingClientRect().height))}));
await shot(page,'bout_390');await ctx.close();
console.log('b7) 390 :',J(b7),'console :',J(logs),'refus :',J(REFUS));
C.b7=b7.doc&&b7.sheet&&b7.chips.length===3&&b7.chips.every(h=>h>=44)&&!logs.length&&!REFUS.length;
console.log('RÉSULTATS',J(C));const ko=Object.keys(C).filter(k=>!C[k]);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();process.exit(ko.length?1:0);
