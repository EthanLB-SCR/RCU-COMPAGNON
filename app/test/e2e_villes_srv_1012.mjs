// e2e_villes_srv_1012.mjs — 10/12/2026 (lot V) : VILLES AVEC LE SERVEUR (simulé, harnais de e2e_cadence_srv_1611) — plusieurs appareils, vraies règles d'écriture.
// Deux chantiers FICTIFS de la même ville (clients différents), calés en Lambert 93, à 500 m l'un de l'autre ; personnages fictifs.
//  s1  Chloé (cheffe, PC) regroupe « Nord » avec « Sud » AVANT que sql/villes_1012.sql soit passé : la ville marche sur son PC, le serveur répond « registre inconnu »
//      → rien au serveur, l'écriture attend sur l'appareil, la fenêtre de la ville dit « passe le SQL sql/villes_1012.sql »
//  s2  le SQL est passé → au retour du réseau les lignes partent toutes seules : g|<ville>, s|Nord (avec l'empreinte de son réseau : Nord est ouvert chez elle), s|Sud
//  s3  Béa (bureau, autre PC) n'a jamais ouvert « Nord » : elle ouvre « Sud » → le réseau de Nord est dessiné en GRIS sur son plan à partir de l'empreinte du registre
//      (sans charger Nord) ; son PC envoie l'empreinte de Sud
//  s4  Chloé coche « Conversation » : fil « 📍 Toute la ville » sur Nord → le message du Général de Sud, lu au serveur (partie « conv » seulement), marqué « Sud », sans ✕
//  s5  Hugo (soudeur, téléphone) : l'accueil range Nord et Sud dans la carte « 📍 Villefictive · 2 chantiers » ; il ne peut rien régler (aucune écriture « ville » de lui)
//  s6  console propre ; seul refus serveur : « registre inconnu » de s1
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://127.0.0.1:8832';
const SB='https://pghftlepduvfazbiavhq.supabase.co';const C={};const logs=[];const REFUS=[];
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const mk=(n,prenom,nom,poste,role)=>({id:'0000000'+n+'-aaaa-4aaa-8aaa-00000000000'+n,email:(prenom+'.'+nom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')+'@exemple.fr',prenom,nom,poste,role,admin:false});
const SOUD=mk(1,'Hugo','TESTSOUDEUR','soudeur','soudeur'),CHEF=mk(5,'Chloé','TESTCHEF','chef','chef'),BUR=mk(7,'Béa','TESTBUREAU','assist_rh','bureau');
const USERS=[SOUD,CHEF,BUR];
const PROFILES=USERS.map(u=>({id:u.id,email:u.email,name:u.prenom+' '+u.nom,prenom:u.prenom,nom:u.nom,role:u.role,active:true,poste:u.poste,admin:u.admin,type:'salarie',rights:{},sites:null,created_at:'2026-10-01T09:00:00Z'}));
const REG={},SITE={},PLAN={};const UNKNOWN=new Set(['ville']);const SITE_READS=[];
const nowIso=()=>new Date().toISOString();const J=x=>JSON.stringify(x);
const flt=(rows,u)=>{let r=rows;for(const [k,v] of u.searchParams.entries()){if(['select','order','limit','offset'].includes(k))continue;const m=/^(in|gt|gte|lt|lte|eq|neq)\.(.*)$/.exec(v);if(!m)continue;const op=m[1],val=m[2];
  r=r.filter(x=>{const xv=x[k]===undefined||x[k]===null?'':String(x[k]);if(op==='in')return val.replace(/^\(|\)$/g,'').split(',').map(s=>s.replace(/^"|"$/g,'')).includes(xv);if(op==='eq')return xv===val;if(op==='neq')return xv!==val;
    const a=Date.parse(xv),b=Date.parse(val);const c=(!isNaN(a)&&!isNaN(b))?(a-b):(xv<val?-1:xv>val?1:0);return op==='gt'?c>0:op==='gte'?c>=0:op==='lt'?c<0:c<=0;});}return r;};
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS'};
const metaRow=r=>({id:r.id,name:r.name,supplier:r.supplier||null,updated_at:r.updated_at,geo:r.data.geo||null,origin:null,bgo:null,sat:null,w:r.data.w||null,h:r.data.h||null,bbox:null,nbox:null,nw:40,deleted:null,deletedAt:null,builtin:null,ville:(r.data.fiche||{}).ville||null,chef:(r.data.fiche||{}).chef||null,conducteur:null,secteur:(r.data.fiche||{}).secteur||null,etude:null,manuel:null,createdAt:null,createdBy:null,l0:'L1'});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
async function mkCtx(U,viewport,mobile){const ctx=await browser.newContext({viewport,isMobile:!!mobile,hasTouch:!!mobile,deviceScaleFactor:1});
  const user=()=>({id:U.id,aud:'authenticated',role:'authenticated',email:U.email,email_confirmed_at:'2026-10-01T09:00:00Z',app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:'2026-10-01T09:00:00Z',updated_at:nowIso()});
  const session=()=>{const t=Math.floor(Date.now()/1000);return {access_token:b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({iss:SB+'/auth/v1',sub:U.id,aud:'authenticated',exp:t+3600,iat:t,email:U.email,role:'authenticated'})+'.sig',token_type:'bearer',expires_in:3600,expires_at:t+3600,refresh_token:'rt-'+t,user:user()};};
  await ctx.route(u=>u.href.startsWith(SB),async route=>{const req=route.request();const u=new URL(req.url());const p=u.pathname;const acc=req.headers()['accept']||'';
    const json=(o,status=200)=>route.fulfill({status,contentType:'application/json',headers:CORS,body:JSON.stringify(o)});
    if(req.method()==='OPTIONS')return route.fulfill({status:200,headers:CORS,body:''});
    let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}
    if(p==='/auth/v1/token')return json(session());if(p==='/auth/v1/user')return json(user());if(p.startsWith('/auth/v1/'))return json({});
    if(p.startsWith('/storage/v1/'))return json({statusCode:'400',error:'test',message:'stockage simulé indisponible'},400);
    if(p==='/rest/v1/profiles'){const m=/id=eq\.([^&]+)/.exec(u.search);const r=m?PROFILES.filter(x=>x.id===decodeURIComponent(m[1])):PROFILES;return json(/object/.test(acc)?(r[0]||null):r);}
    if(p==='/rest/v1/invites')return json([]);if(p==='/rest/v1/rpc/annuaire_invites')return json([]);
    if(p==='/rest/v1/app_settings')return /object/.test(acc)?json(null):json([]);
    if(p==='/rest/v1/rpc/registre_set'&&UNKNOWN.has(b.p_kind)){REFUS.push(U.prenom+' : registre inconnu : '+b.p_kind);return json({code:'P0001',message:'registre inconnu : '+b.p_kind,details:null,hint:null},400);} /* SQL pas encore passé */
    if(p==='/rest/v1/rpc/registre_set'){const mgr=U.admin||['chef','bureau'].includes(U.role); /* règle de sql/villes_1012.sql : « ville » = encadrement / bureau / administrateur */
      if(b.p_kind==='ville'&&!mgr){REFUS.push(U.prenom+' : ville');return json({code:'P0001',message:'réservé à l\'encadrement / bureau',details:null,hint:null},400);}
      const k=b.p_kind+'|'+b.p_id;const old=(REG[k]||{}).data||{};const data=b.p_mode==='replace'?Object.assign({},b.p_patch||{}):Object.assign({},old,b.p_patch||{});Object.keys(b.p_patch||{}).forEach(x=>{if(b.p_patch[x]===null)delete data[x];});REG[k]={kind:b.p_kind,id:b.p_id,data,updated_at:nowIso(),by:U.email};return json(REG[k]);}
    if(p==='/rest/v1/registre')return json(flt(Object.values(REG),u));
    if(p==='/rest/v1/rpc/site_set_part'){const row=SITE[b.p_site];if(!row)return json(null);row.data=Object.assign({},row.data,{[b.p_key]:b.p_value});row.updated_at=nowIso();return json({at:row.updated_at,value:b.p_value});}
    if(p==='/rest/v1/planning')return json(flt(Object.values(PLAN),u));
    if(p==='/rest/v1/sites'){const sel=u.searchParams.get('select')||'';if(req.method()!=='GET')return json([]);const m=/id=eq\.([^&]+)/.exec(u.search);const id=m?decodeURIComponent(m[1]):null;let rows=Object.values(SITE).filter(r=>!id||r.id===id);
      if(/conv:data->conv|admin:data->admin/.test(sel)){const L=flt(Object.values(SITE),u);SITE_READS.push(U.prenom+' : '+sel+' → '+L.map(r=>r.id).join(','));return json(L.map(r=>({id:r.id,updated_at:r.updated_at,conv:r.data.conv||null,admin:r.data.admin||null})));} /* 10/12 (lot V) : parties d'autres chantiers (listSiteParts) */
      if(/missions:data->missions/.test(sel))return json(flt(Object.values(SITE),u).map(r=>({id:r.id,updated_at:r.updated_at,missions:r.data.missions||null})));
      if(/(^|,)data(,|$)/.test(sel)){SITE_READS.push(U.prenom+' : plan complet '+(id||'*'));return json(/object/.test(acc)?(rows[0]?{id:rows[0].id,name:rows[0].name,supplier:rows[0].supplier,serie:null,data:rows[0].data,updated_at:rows[0].updated_at}:null):rows.map(r=>({id:r.id,name:r.name,supplier:r.supplier,serie:null,data:r.data,updated_at:r.updated_at})));}
      return json(/object/.test(acc)?(rows[0]?metaRow(rows[0]):null):rows.map(metaRow));}
    if(p.startsWith('/rest/v1/rpc/'))return json(null);if(p.startsWith('/rest/v1/'))return json(/object/.test(acc)?null:[]);return json([]);});
  await ctx.route(u=>/open-meteo\.com$|(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  try{if(ctx.routeWebSocket)await ctx.routeWebSocket(u=>u.href.indexOf('supabase.co')>=0,ws=>{try{ws.close();}catch(e){}});}catch(e){}
  const page=await ctx.newPage();page.on('dialog',d=>d.accept().catch(()=>{}));
  page.on('pageerror',e=>logs.push(U.prenom+' PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/realtime|websocket|Failed to fetch|net::ERR|404|400|open-meteo|geopf|geo\.api|status of 4\d\d|supabase/i.test(m.text()))logs.push(U.prenom+': '+m.text().slice(0,200));});
  return {ctx,page,U};}
const W=(pg,ms)=>pg.waitForTimeout(ms);
const login=async P=>{const page=P.page;await page.goto(BASE+'/index.html');await W(page,400);await page.evaluate(()=>{localStorage.clear();localStorage.setItem('trace:syncMs','4000');});await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));await page.reload();await W(page,800);
  await page.fill('#loginEmail',P.U.email);await page.fill('#loginPwd','Test-2026!');await page.click('#loginGo');await W(page,3000);
  await page.waitForFunction(()=>window.TRACE&&window.TRACE.espace&&window.TRACE.espace.state().loaded,null,{timeout:20000}).catch(()=>{});await W(page,300);};
const open=async(U,vp,mobile)=>{const P=await mkCtx(U,vp,mobile);await login(P);return P;};
const ouvrir=async(P,id)=>{await P.page.evaluate(id=>window.TRACE.openSiteFromHome(id),id);await P.page.waitForFunction(i=>{const T=window.TRACE;return T.state.siteId===i&&T.state.screen==='site'&&T.sites[i]&&Array.isArray(T.sites[i].lines);},id,{timeout:20000}).catch(()=>{});await W(P.page,1200);await P.page.evaluate(()=>{try{window.TRACE.tuto.close(null);}catch(e){}});};
const villeRows=()=>Object.values(REG).filter(r=>r.kind==='ville');
// ── données fictives : un vrai plan (traceur, sans compte) — une ligne DN 100 de 300 m
{const ctx=await browser.newContext({viewport:{width:900,height:900}});const pg=await ctx.newPage();pg.on('pageerror',e=>logs.push('traceur PAGEERROR: '+e.message.slice(0,200)));
  await ctx.route(u=>u.href.startsWith(SB),r=>r.fulfill({status:200,contentType:'application/json',headers:CORS,body:'[]'}));
  await pg.goto(BASE+'/traceur.html');await W(pg,500);await pg.evaluate(()=>{localStorage.clear();});await pg.reload();await W(pg,500);
  await pg.evaluate(()=>{const S=window.MAQ.state;S.supplier='AXIOM';S.lines=[{id:'L1',name:'Feeder fictif',dn:100,bar:12,pts:[[10,50],[310,50],[310,200]],specials:[],parent:null,startType:'chaufferie',endType:'sousstation'}];S.seq=2;window.MAQ.setMode('select');window.MAQ.rebuild();});
  await pg.click('#bSave');await W(pg,200);await pg.fill('#svName','Plan fictif');await pg.click('#svOk');await W(pg,700);await pg.click('#svGo');
  await pg.waitForFunction(()=>{const T=window.TRACE;if(!T||!T.state||!T.sites)return false;const n=T.sites[T.state.siteId];return !!(n&&n.name==='Plan fictif'&&n.lines&&n.lines[0]&&n.lines[0].cond);},null,{timeout:40000}).catch(()=>{});await W(pg,600);
  const NET=await pg.evaluate(()=>{const T=window.TRACE;const id=T.state.siteId;return JSON.parse(JSON.stringify(T.sites[id]));});await ctx.close();
  const at=new Date(Date.now()-3600e3).toISOString();
  const mkSite=(id,name,client,e,extra)=>{const d=Object.assign({},NET,{id,name,fiche:{ville:'Villefictive',cp:'35000',client,secteur:'ouest',chef:CHEF.email},geo:{crs:'EPSG:2154',aff:{a:1,b:0,c:0,d:-1,e,f:6789500}},sent:true},extra||{});delete d.handoff;delete d.traceur;delete d.origin;SITE[id]={id,name,supplier:'AXIOM',data:d,updated_at:'2026-12-01T08:00:00Z'};};
  mkSite('SRV_N','Chantier fictif Nord','Client Alpha',351000);
  mkSite('SRV_S','Chantier fictif Sud','Client Beta',351500,{conv:{msgs:[{id:'Cs1',at,upd:at,by:'Béa TESTBUREAU',text:'Livraison commune lundi (fictif)',photos:[],pos:null,kind:'msg',cat:'divers'}],seq:2}});
  C.s0_plan=!!(NET&&NET.lines&&NET.lines.length);}

// ── s1 : Chloé regroupe AVANT le SQL
const K=await open(CHEF,{width:1280,height:900},false);
await ouvrir(K,'SRV_N');
await K.page.evaluate(()=>window.TRACE.villes.modal());await W(K.page,300);
await K.page.evaluate(()=>document.querySelector('#modal [data-vlact="link"]').click());await W(K.page,300);
const s1l=await K.page.evaluate(()=>[...document.querySelectorAll('#modal .vlRow')].map(r=>({id:r.dataset.vllink,same:r.classList.contains('same')})));
await K.page.evaluate(()=>document.querySelector('#modal [data-vllink="SRV_S"]').click());await W(K.page,2500);
await K.page.evaluate(()=>window.TRACE.villes.modal());await W(K.page,300);
const s1=await K.page.evaluate(()=>({of:(window.TRACE.villes.of('SRV_N')||{}).ids||null,pend:(window.TRACE.reg.pending()||[]).filter(w=>w.kind==='ville').length,hint:/passe le SQL sql\/villes_1012\.sql/.test((document.querySelector('#modal .vlM')||{}).textContent||'')}));
await K.page.evaluate(()=>{const x=document.querySelector('#modal [data-close]');if(x)x.click();});
const s1srv=villeRows().length;
console.log('s1) avant le SQL :',J({s1l,s1,s1srv,refus:REFUS.slice()}));
C.s1=s1l.length>=1&&s1l[0].id==='SRV_S'&&s1l[0].same&&J(s1.of)===J(['SRV_N','SRV_S'])&&s1.pend>=3&&s1.hint&&s1srv===0&&REFUS.some(r=>/registre inconnu : ville/.test(r));

// ── s2 : le SQL est passé → les lignes partent au retour du réseau
UNKNOWN.delete('ville');
await K.page.evaluate(()=>window.dispatchEvent(new Event('online')));{const t0=Date.now();while(Date.now()-t0<15000){if(villeRows().length>=3)break;await W(K.page,400);}}await W(K.page,800);
const s2=await K.page.evaluate(()=>({pend:(window.TRACE.reg.pending()||[]).filter(w=>w.kind==='ville').length}));
const gRow=villeRows().find(r=>/^g\|/.test(r.id)),nRow=REG['ville|s|SRV_N'],sRow=REG['ville|s|SRV_S'];
const s2r={g:gRow?{nom:gRow.data.nom,cp:gRow.data.cp,mix:gRow.data.mix}:null,n:nRow?{g:nRow.data.g,fp:!!(nRow.data.fp&&nRow.data.fp.L&&nRow.data.fp.L.length),pts:nRow.data.fp?nRow.data.fp.L.reduce((t,pl)=>t+pl.length,0):0}:null,s:sRow?{g:sRow.data.g,fp:!!(sRow.data.fp)}:null};
console.log('s2) SQL passé :',J({s2,s2r}));
C.s2=s2.pend===0&&!!gRow&&s2r.g.nom==='Villefictive'&&s2r.g.cp==='35000'&&s2r.g.mix&&s2r.g.mix.plan===true&&s2r.n&&s2r.n.g===gRow.id.slice(2)&&s2r.n.fp&&s2r.n.pts>=2&&s2r.s&&s2r.s.g===s2r.n.g&&s2r.s.fp===false;

// ── s3 : Béa ouvre « Sud » sans avoir jamais ouvert « Nord » → Nord en gris (empreinte du registre)
const B=await open(BUR,{width:1280,height:900},false);
await ouvrir(B,'SRV_S');await B.page.evaluate(()=>{window.TRACE.state.tab='plan';window.TRACE.renderAll();});await W(B.page,800);
const s3=await B.page.evaluate(()=>{const g=document.getElementById('vlG');const s=g&&g.querySelector('[data-vl="SRV_N"]');const N=window.TRACE.sites.SRV_N;return {gris:!!s,txt:s?(s.querySelector('text')||{}).textContent:'',nordCharge:!!(N&&Array.isArray(N.lines)&&N.lines.length)};});
{const t0=Date.now();while(Date.now()-t0<8000){if(REG['ville|s|SRV_S']&&REG['ville|s|SRV_S'].data.fp)break;await W(B.page,400);}}
const s3b={fpSud:!!(REG['ville|s|SRV_S']&&REG['ville|s|SRV_S'].data.fp),lectures:SITE_READS.filter(x=>/^Béa/.test(x))};
console.log('s3) Béa :',J({s3,s3b}));
C.s3=s3.gris&&/Chantier fictif Nord/.test(s3.txt||'')&&!s3.nordCharge&&s3b.fpSud&&!s3b.lectures.some(x=>/plan complet SRV_N/.test(x));
await B.ctx.close();

// ── s4 : Chloé coche « Conversation » → fil « Toute la ville » avec le message de Sud (partie « conv » seulement)
await K.page.evaluate(()=>window.TRACE.villes.modal());await W(K.page,300);
await K.page.evaluate(()=>{const c=document.querySelector('#modal [data-vlmix="conv"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));});await W(K.page,1500);
await K.page.evaluate(()=>{const x=document.querySelector('#modal [data-close]');if(x)x.click();});
await K.page.evaluate(()=>{window.TRACE.state.tab='conv';window.TRACE.renderAll();});await W(K.page,1500);
await K.page.evaluate(()=>{const c=document.querySelector('#convview [data-cvch^="V:"]');if(c)c.click();});await W(K.page,1500);
const s4=await K.page.evaluate(()=>{const m=[...document.querySelectorAll('#cvList .cvMsg')].find(x=>/Livraison commune lundi/.test(x.textContent));return {has:!!m,tag:m?(m.querySelector('.cvOther')||{}).textContent:'',del:m?!!m.querySelector('[data-cvdel]'):null};});
const s4r={mixSrv:gRow?(REG['ville|'+gRow.id].data.mix||{}).conv:null,parts:SITE_READS.filter(x=>/^Chloé.*conv:data->conv/.test(x))};
console.log('s4) conversation :',J({s4,s4r}));
C.s4=s4.has&&/Chantier fictif Sud/.test(s4.tag||'')&&s4.del===false&&s4r.mixSrv===true&&s4r.parts.length>=1&&s4r.parts.every(x=>/→ SRV_S$/.test(x));

// ── s5 : Hugo (soudeur, téléphone) — l'accueil range les deux chantiers ensemble ; il ne règle rien
const H=await open(SOUD,{width:390,height:844},true);
await H.page.evaluate(()=>{const T=window.TRACE;if(T.state.screen!=='home'){const b=document.getElementById('btnHome');if(b)b.click();}T.state.homeTab='list';T.renderHome();});await W(H.page,1500);
const s5=await H.page.evaluate(()=>{const c=document.querySelector('#homeBody .vlCard');return {card:!!c,head:c?c.querySelector('.vlHead').textContent.replace(/\s+/g,' ').trim():'',ins:c?[...c.querySelectorAll('.siteCard[data-open]')].map(x=>x.dataset.open).sort():[],newBtn:!!(c&&c.querySelector('[data-vlnew]')),can:window.TRACE.villes.can(),link:window.TRACE.villes.link('SRV_N','SRV_S')};});
await W(H.page,1200);
console.log('s5) Hugo :',J({s5,refus:REFUS}));
C.s5=s5.card&&/Villefictive/.test(s5.head)&&/2 chantiers/.test(s5.head)&&J(s5.ins)===J(['SRV_N','SRV_S'])&&!s5.newBtn&&s5.can===false&&s5.link===null&&!REFUS.some(r=>/^Hugo/.test(r));
await H.ctx.close();await K.ctx.close();

// ── s6 : console propre ; seul refus : « registre inconnu » de s1
console.log('s6)',J({logs,REFUS}));C.s6=logs.length===0&&REFUS.length>=1&&REFUS.every(r=>/^Chloé : registre inconnu : ville$/.test(r));
console.log('RÉSULTAT',J(C));console.log(Object.values(C).every(Boolean)?'TOUT VERT':'ÉCHEC');
await browser.close();process.exit(Object.values(C).every(Boolean)?0:1);
