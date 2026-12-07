// e2e_jours_0712.mjs — 07/12/2026 (Ethan, capture sur PC : « j'ai un bug ici dans le défilement des dates » — Pilotage → Pointages à valider → Par jour : les jours
// partent à droite, pas de barre ni de ▶ visibles, la molette ne fait rien, le jour affiché peut être hors de vue). Décor, serveur simulé et personnages FICTIFS
// repris de e2e_val_1011 (+ 2 semaines de pointages en attente du conducteur, pour que les jours débordent).
//  j1  conducteur, PC 1366 (cadre) : le bandeau des jours déborde ; ◀ et ▶ sont visibles en entier, aux deux bouts ; le jour affiché (actif) est dans la vue
//  j2  la molette sur le bandeau le fait défiler de gauche à droite (la page ne bouge pas) ; une barre fine sur ordinateur
//  j3  le plus ancien jour touché → actif et visible ; ▶ → le jour suivant, actif et visible
//  j4  téléphone 390 : ◀ ▶ visibles, rien ne déborde de la page
//  j5  console propre
import { chromium } from 'playwright';
import fs from 'fs';
const BASE=process.env.BASE||'http://127.0.0.1:8832';const SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const SB='https://pghftlepduvfazbiavhq.supabase.co';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const mk=(n,prenom,nom,poste,role)=>({id:'0000000'+n+'-aaaa-4aaa-8aaa-00000000000'+n,email:(prenom+'.'+nom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')+'@exemple.fr',prenom,nom,poste,role,admin:false});
const SOUD=mk(1,'Hugo','TESTSOUDEUR','soudeur','soudeur'),TUY=mk(2,'Théo','TESTTUYAU','tuyauteur','tuyauteur'),MAN=mk(3,'Marc','TESTMANCHON','manchonneur','manchonneur'),
  NEUF=mk(4,'Lucas','TESTNOUVEAU','soudeur','soudeur'),CHEF=mk(5,'Chloé','TESTCHEF','chef','chef'),COND=mk(6,'Denis','TESTCONDUC','conducteur','chef'),BUR=mk(7,'Béa','TESTBUREAU','assist_rh','bureau'),INT=mk(8,'Nina','TESTINTERIM','soudeur','soudeur');
const USERS=[SOUD,TUY,MAN,NEUF,CHEF,COND,BUR,INT];
const PROFILES=USERS.map(u=>({id:u.id,email:u.email,name:u.prenom+' '+u.nom,prenom:u.prenom,nom:u.nom,role:u.role,active:true,poste:u.poste,admin:u.admin,type:'salarie',rights:{},sites:null,created_at:'2026-10-01T09:00:00Z'}));
const REG={},PEOPLE={},PTS={},PLAN={},SITE={},SETTINGS={};const REFUS=[];const OFFLINE=new Set(); /* téléphones « sans réseau » : le serveur simulé ne leur répond plus */const logs=[];const C={};const OVF=[];
const nowIso=()=>new Date().toISOString();const J=x=>JSON.stringify(x);
const flt=(rows,u)=>{let r=rows;for(const [k,v] of u.searchParams.entries()){if(['select','order','limit','offset'].includes(k))continue;const m=/^(in|gt|gte|lt|lte|eq|neq)\.(.*)$/.exec(v);if(!m)continue;const op=m[1],val=m[2];
  r=r.filter(x=>{const xv=x[k]===undefined||x[k]===null?'':String(x[k]);if(op==='in')return val.replace(/^\(|\)$/g,'').split(',').map(s=>s.replace(/^"|"$/g,'')).includes(xv);if(op==='eq')return xv===val;if(op==='neq')return xv!==val;
    const a=Date.parse(xv),b=Date.parse(val);const c=(!isNaN(a)&&!isNaN(b))?(a-b):(xv<val?-1:xv>val?1:0);return op==='gt'?c>0:op==='gte'?c>=0:op==='lt'?c<0:c<=0;});}return r;};
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS'};
const metaRow=r=>({id:r.id,name:r.name,supplier:r.supplier||null,updated_at:r.updated_at,geo:null,origin:null,bgo:null,sat:null,w:null,h:null,bbox:null,nbox:null,nw:40,deleted:null,deletedAt:null,builtin:null,ville:(r.data.fiche||{}).ville||null,chef:(r.data.fiche||{}).chef||null,conducteur:(r.data.fiche||{}).conducteur||null,secteur:(r.data.fiche||{}).secteur||null,etude:null});
/* règle serveur de pointage_set (sql/espace_v1.sql) */
const ptRule=(U,row)=>{const mine=String(row.p||'').toLowerCase()===U.email;const mgr=U.admin||['chef','bureau'].includes(U.role);if(!(mine||mgr))return 'pointage d\'une autre personne';if(!mgr&&((row.val||[]).length>0||(row.corr&&typeof row.corr==='object')))return 'validation et correction réservées au chef / bureau';return null;};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
async function mkCtx(U,viewport,mobile){const ctx=await browser.newContext({viewport,isMobile:!!mobile,hasTouch:!!mobile,deviceScaleFactor:1});
  const user=()=>({id:U.id,aud:'authenticated',role:'authenticated',email:U.email,email_confirmed_at:'2026-10-01T09:00:00Z',app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:'2026-10-01T09:00:00Z',updated_at:nowIso()});
  const session=()=>{const t=Math.floor(Date.now()/1000);return {access_token:b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({iss:SB+'/auth/v1',sub:U.id,aud:'authenticated',exp:t+3600,iat:t,email:U.email,role:'authenticated'})+'.sig',token_type:'bearer',expires_in:3600,expires_at:t+3600,refresh_token:'rt-'+t,user:user()};};
  await ctx.route(u=>u.href.startsWith(SB),async route=>{const req=route.request();const u=new URL(req.url());const p=u.pathname;const acc=req.headers()['accept']||'';
    const json=(o,status=200)=>route.fulfill({status,contentType:'application/json',headers:CORS,body:JSON.stringify(o)});
    if(req.method()==='OPTIONS')return route.fulfill({status:200,headers:CORS,body:''});
    if(OFFLINE.has(U.email))return route.abort('internetdisconnected');
    let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}
    if(p==='/auth/v1/token')return json(session());if(p==='/auth/v1/user')return json(user());if(p.startsWith('/auth/v1/'))return json({});
    if(p.startsWith('/storage/v1/'))return json({statusCode:'400',error:'test',message:'stockage simulé indisponible'},400);
    if(p==='/rest/v1/profiles'){const m=/id=eq\.([^&]+)/.exec(u.search);const r=m?PROFILES.filter(x=>x.id===decodeURIComponent(m[1])):PROFILES;return json(/object/.test(acc)?(r[0]||null):r);}
    if(p==='/rest/v1/invites')return json([]);if(p==='/rest/v1/rpc/annuaire_invites')return json([]);
    if(p==='/rest/v1/app_settings'){const m=/key=eq\.([a-z_]+)/.exec(u.search);const k=m&&m[1];const row=k&&SETTINGS[k]!==undefined?{value:SETTINGS[k]}:null;return /object/.test(acc)?json(row):json(row?[row]:[]);}
    if(p==='/rest/v1/rpc/registre_set'){const k=b.p_kind+'|'+b.p_id;const old=(REG[k]||{}).data||{};const data=b.p_mode==='replace'?Object.assign({},b.p_patch||{}):Object.assign({},old,b.p_patch||{});Object.keys(b.p_patch||{}).forEach(x=>{if(b.p_patch[x]===null)delete data[x];});REG[k]={kind:b.p_kind,id:b.p_id,data,updated_at:nowIso(),by:U.email};return json(REG[k]);}
    if(p==='/rest/v1/registre')return json(flt(Object.values(REG),u));
    if(p==='/rest/v1/rpc/people_set_part'){const r=PEOPLE[b.p_key]||(PEOPLE[b.p_key]={key:b.p_key,data:{}});r.data=Object.assign({},r.data,{[b.p_part]:b.p_value});r.updated_at=nowIso();return json({at:r.updated_at,value:b.p_value});}
    if(p==='/rest/v1/people')return json(flt(Object.values(PEOPLE),u));
    if(p==='/rest/v1/rpc/pointage_set'){const err=ptRule(U,b.p_row||{});if(err){REFUS.push(U.prenom+' : '+err);return json({code:'P0001',message:err,details:null,hint:null},400);}const row=Object.assign({},b.p_row,{p:String(b.p_row.p).toLowerCase(),updated_at:nowIso(),updated_by:U.id});PTS[row.p+'|'+row.d]=row;return json(row);}
    if(p==='/rest/v1/pointages')return json(flt(Object.values(PTS),u));
    if(p==='/rest/v1/rpc/planning_set'){const w=b.p_week;const r=PLAN[w]||(PLAN[w]={week:w,data:{aff:{}}});const aff=Object.assign({},r.data.aff);Object.entries((b.p_patch&&b.p_patch.aff)||{}).forEach(([k,v])=>{if(v===null)delete aff[k];else aff[k]=v;});r.data={aff};r.updated_at=nowIso();return json(r);}
    if(p==='/rest/v1/planning')return json(flt(Object.values(PLAN),u));
    if(p==='/rest/v1/rpc/site_set_part'){const row=SITE[b.p_site];if(!row)return json(null);row.data=Object.assign({},row.data,{[b.p_key]:b.p_value});row.updated_at=nowIso();return json({at:row.updated_at,value:b.p_value});}
    if(p==='/rest/v1/sites'){const sel=u.searchParams.get('select')||'';if(req.method()!=='GET')return json([]);const m=/id=eq\.([^&]+)/.exec(u.search);const id=m?decodeURIComponent(m[1]):null;let rows=Object.values(SITE).filter(r=>!id||r.id===id);
      if(/missions:data->missions/.test(sel))return json(flt(Object.values(SITE),u).map(r=>({id:r.id,updated_at:r.updated_at,missions:r.data.missions||null})));
      if(/(^|,)data(,|$)/.test(sel))return json(/object/.test(acc)?(rows[0]?{id:rows[0].id,name:rows[0].name,supplier:rows[0].supplier,serie:null,data:rows[0].data,updated_at:rows[0].updated_at}:null):rows.map(r=>({id:r.id,name:r.name,supplier:r.supplier,serie:null,data:r.data,updated_at:r.updated_at})));
      return json(/object/.test(acc)?(rows[0]?metaRow(rows[0]):null):rows.map(metaRow));}
    if(p.startsWith('/rest/v1/rpc/'))return json(null);if(p.startsWith('/rest/v1/'))return json(/object/.test(acc)?null:[]);return json([]);});
  await ctx.route(u=>/open-meteo\.com$|(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  const page=await ctx.newPage();page.on('dialog',d=>d.accept().catch(()=>{}));
  page.on('pageerror',e=>logs.push(U.prenom+' PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/realtime|websocket|Failed to fetch|net::ERR|404|400|open-meteo|geopf|geo\.api|status of 4\d\d|supabase/i.test(m.text()))logs.push(U.prenom+': '+m.text().slice(0,200));});
  return {ctx,page,U};}
const W=(pg,ms)=>pg.waitForTimeout(ms);
const TODAY='2026-11-09';
const login=async(P,opts)=>{const page=P.page;await page.goto(BASE+'/index.html');await W(page,400);await page.evaluate(([t,wide])=>{localStorage.clear();localStorage.setItem('trace:syncMs','4000');localStorage.setItem('trace:testToday',t);if(wide)localStorage.setItem('trace:wide','1');},[TODAY,!!(opts&&opts.wide)]);await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));await page.reload();await W(page,800);
  await page.fill('#loginEmail',P.U.email);await page.fill('#loginPwd','Test-2026!');await page.click('#loginGo');await W(page,3000);
  await page.waitForFunction(()=>window.TRACE&&window.TRACE.espace&&window.TRACE.espace.state().loaded,null,{timeout:20000}).catch(()=>{});await W(page,300);};
const open=async(U,vp,mobile,opts)=>{const P=await mkCtx(U,vp,mobile);await login(P,opts);return P;};
const tap=async(pg,sel,ms)=>{await pg.evaluate(s=>{const el=document.querySelector(s);if(!el)throw new Error('absent : '+s+' · '+((document.getElementById('eq-app')||document.body).textContent||'').replace(/\s+/g,' ').slice(0,300));el.click();},sel);await W(pg,ms||300);};
const tapAct=(pg,act,v,ms)=>tap(pg,`#eq-app [data-act="${act}"][data-v="${v}"]`,ms);
const fake=async(pg,act,v,ms)=>{await pg.evaluate(([a,v])=>{const b=document.createElement('button');b.dataset.act=a;b.dataset.v=v;b.style.display='none';document.querySelector('#eq-app').append(b);b.click();},[act,v]);await W(pg,ms||400);};
const hubRow=async(pg,re)=>{await pg.evaluate(src=>{const re=new RegExp(src);const bk=document.querySelector('#eq-app .ac-back');if(bk)bk.click();const r=[...document.querySelectorAll('#eq-app .ac-row')].find(x=>re.test(x.textContent));if(!r)throw new Error('ligne absente : '+src);r.click();},re.source);await W(pg,450);};
const home=async(pg,tab)=>{await pg.evaluate(t=>{const T=window.TRACE;if(T.state.screen!=='home'){const b=document.getElementById('btnHome');if(b)b.click();}document.getElementById(t).click();},tab);await W(pg,450);};
const hub=async pg=>{await home(pg,'htSites');await home(pg,'htEq');};
const txt=pg=>pg.evaluate(()=>(document.getElementById('eq-app')||document.body).textContent.replace(/\s+/g,' '));
const notifs=pg=>pg.evaluate(()=>[...document.querySelectorAll('#eq-app [data-act=notif]')].map(x=>x.textContent.replace(/\s+/g,' ').trim()));
const until=async(pg,fn,arg,ms)=>{const t0=Date.now();while(Date.now()-t0<(ms||15000)){let v=null;try{v=await pg.evaluate(fn,arg);}catch(e){}if(v)return v;await W(pg,400);}return null;};
const noOverflow=pg=>pg.evaluate(()=>{const hb=document.getElementById('homeBody');return document.documentElement.scrollWidth<=window.innerWidth+1&&(!hb||hb.scrollWidth<=hb.clientWidth+1);});
const ovf=async(P,tag)=>{if(!(await noOverflow(P.page)))OVF.push(tag);};
const both=async(P,tag)=>{const vp=P.page.viewportSize();for(const w of [390,360]){await P.page.setViewportSize({width:w,height:800});await W(P.page,350);await ovf(P,tag+' '+w);}await P.page.setViewportSize(vp);await W(P.page,250);};
const shot=async(P,name,sel)=>{if(!SHOTS)return;try{if(sel){const el=await P.page.$(sel);if(el){await el.scrollIntoViewIfNeeded().catch(()=>{});await el.screenshot({path:SHOTS+'/'+name+'.png'});return;}}await P.page.screenshot({path:SHOTS+'/'+name+'.png'});}catch(e){console.log('capture '+name+' : '+e.message);}};
const minH=(pg,sel)=>pg.evaluate(s=>{const L=[...document.querySelectorAll(s)].filter(b=>b.offsetParent);return L.length?Math.min(...L.map(b=>b.getBoundingClientRect().height)):0;},sel);

// ── données fictives : un vrai plan (traceur, sans compte) servi par le serveur simulé pour deux chantiers fictifs
{const ctx=await browser.newContext({viewport:{width:900,height:900}});const pg=await ctx.newPage();pg.on('pageerror',e=>logs.push('traceur PAGEERROR: '+e.message.slice(0,200)));
  await ctx.route(u=>u.href.startsWith(SB),r=>r.fulfill({status:200,contentType:'application/json',headers:CORS,body:'[]'}));
  await pg.goto(BASE+'/traceur.html');await W(pg,500);await pg.evaluate(()=>{localStorage.clear();});await pg.reload();await W(pg,500);
  await pg.evaluate(()=>{const S=window.MAQ.state;S.supplier='AXIOM';S.lines=[{id:'L1',name:'Feeder fictif',dn:100,bar:12,pts:[[10,50],[70,50]],specials:[],parent:null}];S.seq=2;window.MAQ.setMode('select');window.MAQ.rebuild();});
  await pg.click('#bSave');await W(pg,200);await pg.fill('#svName','Plan fictif');await pg.click('#svOk');await W(pg,600);await pg.click('#svGo');await W(pg,1500);
  const NET=await pg.evaluate(()=>{const T=window.TRACE;const id=T.state.siteId;return JSON.parse(JSON.stringify(T.sites[id]));});await ctx.close();
  [['SRV_A','Chantier fictif des Tilleuls','Villefictive'],['SRV_B','Chantier fictif du Moulin','Autreville'],['SRV_C','Chantier fictif sans chef','Troisville']].forEach(([id,name,ville])=>{const d=Object.assign({},NET,{id,name,fiche:{ville,secteur:'ouest',chef:id==='SRV_C'?null:CHEF.email,conducteur:COND.email,horaires:'7 h 30 – 16 h 30'},sent:true});delete d.handoff;SITE[id]={id,name,supplier:'AXIOM',data:d,updated_at:'2026-10-20T08:00:00Z'};});
  C.c0_plan=!!(NET&&NET.lines&&NET.lines.length);}
const S45=['2026-11-02','2026-11-03','2026-11-04','2026-11-05','2026-11-06'],F='2026-11-06',JE='2026-11-05';
const wk=(d,s)=>Object.fromEntries(d.map(x=>[x,[s]]));
PLAN['2026-W45']={week:'2026-W45',data:{aff:{[SOUD.email]:Object.assign(wk(S45,'SRV_A'),{'eq:SRV_A':'A'}),[TUY.email]:Object.assign(wk(S45,'SRV_A'),{'eq:SRV_A':'A'}),[MAN.email]:Object.assign(wk(S45,'SRV_A'),{'eq:SRV_A':'B'}),[CHEF.email]:wk(S45,'SRV_A'),[NEUF.email]:{[JE]:['SRV_C'],[F]:['SRV_A']}}},updated_at:'2026-10-30T08:00:00Z'};
const ev=(d,a)=>a.map(([t,h])=>({t,at:d+'T'+h}));
const put=(u,d,events,extra)=>{PTS[u.email+'|'+d]=Object.assign({p:u.email,d,site:'SRV_A',events,status:'declare',val:[],corr:null,updated_at:'2026-11-06T17:00:00Z'},extra||{});};
put(SOUD,F,ev(F,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]));      /* complet et cohérent */
put(TUY,F,ev(F,[['start','07:30'],['end','16:30']]));                                           /* pas de pause pointée */
put(MAN,F,ev(F,[['start','07:30'],['pause','12:00'],['resume','13:00']]));                      /* fin manquante */
[SOUD,TUY,MAN].forEach(u=>put(u,JE,ev(JE,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{status:'valide',val:[{by:CHEF.email,at:JE+'T17:00'}]})); /* jeudi : déjà validé par la cheffe */
put(NEUF,JE,ev(JE,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{site:'SRV_C'}); /* chantier SANS chef : pas d'étape « chef », le conducteur valide directement */
S45.slice(0,3).forEach(d=>[SOUD,TUY,MAN].forEach(u=>put(u,d,ev(d,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{status:'valide',val:[{by:CHEF.email,at:d+'T17:00'},{by:COND.email,at:d+'T18:00'}]}))); /* lundi → mercredi : définitifs */
const K=(u,d)=>u.email+'|'+d;
/* 07/12 : deux semaines de plus, validées par la cheffe, en attente du conducteur → une quinzaine de jours dans le bandeau */
const S44=['2026-10-26','2026-10-27','2026-10-28','2026-10-29','2026-10-30'],S43=['2026-10-19','2026-10-20','2026-10-21','2026-10-22','2026-10-23'];
PLAN['2026-W44']={week:'2026-W44',data:{aff:{[SOUD.email]:Object.assign(wk(S44,'SRV_A'),{'eq:SRV_A':'A'}),[CHEF.email]:wk(S44,'SRV_A')}},updated_at:'2026-10-30T08:00:00Z'};
PLAN['2026-W43']={week:'2026-W43',data:{aff:{[SOUD.email]:Object.assign(wk(S43,'SRV_A'),{'eq:SRV_A':'A'}),[CHEF.email]:wk(S43,'SRV_A')}},updated_at:'2026-10-23T08:00:00Z'};
S44.concat(S43).forEach(d=>put(SOUD,d,ev(d,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{val:[{by:CHEF.email,at:d+'T17:00'}]}));
const strip=pg=>pg.evaluate(()=>{const s=document.querySelector('#eq-app .eq-jlist');if(!s)return null;const sr=s.getBoundingClientRect();const card=s.closest('.card')||s.parentElement;const cr=card.getBoundingClientRect();
  const nav=[...document.querySelectorAll('#eq-app .eq-jours > .eq-jnav')].map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent.trim(),l:Math.round(r.left),r:Math.round(r.right),vis:r.width>0&&r.left>=0&&r.right<=innerWidth+0.5&&r.right<=cr.right+0.5}});
  const a=s.querySelector('.chip.active');const ar=a?a.getBoundingClientRect():null;
  return {over:s.scrollWidth>s.clientWidth+2,n:s.querySelectorAll('[data-act=valjour]').length,sl:Math.round(s.scrollLeft),max:s.scrollWidth-s.clientWidth,nav,active:a?a.dataset.v:null,activeVis:!!ar&&ar.left>=sr.left-0.5&&ar.right<=sr.right+0.5,sbw:getComputedStyle(s).scrollbarWidth,pageY:Math.round((document.querySelector('#eq-app .mc-main')||document.scrollingElement).scrollTop)};});
// j1 : conducteur sur PC
let P=await open(COND,{width:1366,height:900},false,{wide:true});let o={};
await hub(P.page);await hubRow(P.page,/Pointages à valider/);await W(P.page,600);
o.j1=await strip(P.page);console.log('j1) PC :',J(o.j1));
C.j1=!!o.j1&&o.j1.over&&o.j1.n>=12&&o.j1.nav.length===2&&o.j1.nav[0].t==='◀'&&o.j1.nav[1].t==='▶'&&o.j1.nav.every(x=>x.vis)&&!!o.j1.active&&o.j1.activeVis;
// j2 : molette
{const box=await P.page.evaluate(()=>{const s=document.querySelector('#eq-app .eq-jlist');s.scrollLeft=0;const r=s.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});await W(P.page,150);
  const y0=(await strip(P.page)).pageY;await P.page.mouse.move(box.x,box.y);await P.page.mouse.wheel(0,300);await W(P.page,300);o.j2=await strip(P.page);o.j2.y0=y0;}
console.log('j2) molette :',J({sl:o.j2.sl,max:o.j2.max,y0:o.j2.y0,y1:o.j2.pageY,sbw:o.j2.sbw}));
C.j2=o.j2.sl>=200&&o.j2.pageY===o.j2.y0&&o.j2.sbw==='thin';
// j3 : le plus ancien jour, puis ▶
{const first=await P.page.evaluate(()=>{const b=document.querySelector('#eq-app .eq-jlist [data-act=valjour]');return b.dataset.v;});await tapAct(P.page,'valjour',first,600);o.j3a=await strip(P.page);
  await P.page.evaluate(()=>document.querySelectorAll('#eq-app .eq-jours > .eq-jnav')[1].click());await W(P.page,600);o.j3b=await strip(P.page);o.j3={first,a:o.j3a.active,aVis:o.j3a.activeVis,b:o.j3b.active,bVis:o.j3b.activeVis,nav:o.j3b.nav.every(x=>x.vis)};}
console.log('j3) jours :',J(o.j3));
C.j3=o.j3.a===o.j3.first&&o.j3.aVis&&o.j3.b>o.j3.first&&o.j3.bVis&&o.j3.nav;
await P.ctx.close();
// j4 : téléphone
P=await open(COND,{width:390,height:844},true);await hub(P.page);await hubRow(P.page,/Pointages à valider/);await W(P.page,600);
o.j4=await strip(P.page);o.j4.page=await noOverflow(P.page);console.log('j4) 390 :',J(o.j4));
C.j4=!!o.j4&&o.j4.nav.every(x=>x.vis)&&o.j4.activeVis&&o.j4.page;
await P.ctx.close();
console.log('j5) console :',J(logs));C.j5=!logs.length;
console.log('RÉSULTATS',J(C));const bad=Object.keys(C).filter(k=>!C[k]);console.log(bad.length?'RESULTAT: ÉCHEC '+bad.join(' '):'RESULTAT: TOUT VERT');
await browser.close();process.exit(bad.length?1:0);
