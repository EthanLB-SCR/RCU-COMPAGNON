// e2e_ptnuit_0712.mjs — 07/12/2026 (Ethan, Word du 04/12 soir) — L5 : « il faut pouvoir aussi rentrer directement les heures travaillées par chantier et les heures
// d'interchantier : soit début, fin et pause et ça calcule, soit les heures directement par chantier » ; L16 : « travail de nuit : go » (case « 🌙 Fin le lendemain »,
// heures et production comptées sur le jour de début). Décor, serveur simulé et personnages FICTIFS repris de e2e_corr_0412.
//  n1  correction de Théo en « 🧮 Heures par chantier » : pré-rempli avec le pointé (Tilleuls 9 h 00) ; Tilleuls 6 h + Moulin 2 h + trajet 30 min → « Après correction »
//      recalculé ; enregistré : début 07:30, trajet 13:30 → 14:00 vers le Moulin, fin 16:00 ; 8 h 30 ; ce qui était pointé gardé (avantEv, sans position)
//  n2  la façon d'avant reste : « ⏱ Début · fin · pause » revient, ses 4 blocs ; une journée de jour se corrige comme avant (fin 17:00 → +30 min)
//  n3  Nina, de nuit (début 21:00, fin oubliée) : fin 05:00 sans la case → refusé (« de nuit ? ») ; avec « 🌙 Fin le lendemain » → fin le 07/11 à 05:00, 8 h 00
//  n4  saisie de Lucas en heures par chantier (Tilleuls 4 h, Moulin 3 h 30, trajet 45 min) ; saisie de Paul de nuit (20:00 → 04:00, pause 30 min à 00:30) → 7 h 30
//  n5  production de nuit : une opération à 01:30 le lendemain compte le jour de début ; à 09:00 le lendemain : ce jour-là
//  n6  téléphone 390 / 360 : rien ne déborde ; console propre, aucune écriture refusée
import { chromium } from 'playwright';
import fs from 'fs';
const BASE=process.env.BASE||'http://127.0.0.1:8832';const SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const SB='https://pghftlepduvfazbiavhq.supabase.co';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const mk=(n,prenom,nom,poste,role)=>({id:'0000000'+n+'-aaaa-4aaa-8aaa-00000000000'+n,email:(prenom+'.'+nom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')+'@exemple.fr',prenom,nom,poste,role,admin:false});
const SOUD=mk(1,'Hugo','TESTSOUDEUR','soudeur','soudeur'),TUY=mk(2,'Théo','TESTTUYAU','tuyauteur','tuyauteur'),MAN=mk(3,'Marc','TESTMANCHON','manchonneur','manchonneur'),
  NEUF=mk(4,'Lucas','TESTNOUVEAU','soudeur','soudeur'),CHEF=mk(5,'Chloé','TESTCHEF','chef','chef'),COND=mk(6,'Denis','TESTCONDUC','conducteur','chef'),BUR=mk(7,'Béa','TESTBUREAU','assist_rh','bureau'),INT=mk(8,'Nina','TESTINTERIM','soudeur','soudeur');
const NUIT=mk(9,'Paul','TESTNUIT','soudeur','soudeur');
const USERS=[SOUD,TUY,MAN,NEUF,CHEF,COND,BUR,INT,NUIT];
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
PLAN['2026-W45']={week:'2026-W45',data:{aff:{[SOUD.email]:Object.assign(wk(S45,'SRV_A'),{'eq:SRV_A':'A'}),[TUY.email]:Object.assign(wk(S45,'SRV_A'),{'eq:SRV_A':'A'}),[MAN.email]:Object.assign(wk(S45,'SRV_A'),{'eq:SRV_A':'B'}),[CHEF.email]:wk(S45,'SRV_A'),[NEUF.email]:{[JE]:['SRV_C'],[F]:['SRV_A']},[INT.email]:{[F]:['SRV_A']},[NUIT.email]:{[F]:['SRV_B']}}},updated_at:'2026-10-30T08:00:00Z'};
const ev=(d,a)=>a.map(([t,h])=>({t,at:d+'T'+h}));
const put=(u,d,events,extra)=>{PTS[u.email+'|'+d]=Object.assign({p:u.email,d,site:'SRV_A',events,status:'declare',val:[],corr:null,updated_at:'2026-11-06T17:00:00Z'},extra||{});};
put(SOUD,F,ev(F,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]));      /* complet et cohérent */
put(TUY,F,ev(F,[['start','07:30'],['end','16:30']]));                                           /* pas de pause pointée */
put(MAN,F,ev(F,[['start','07:30'],['pause','12:00'],['resume','13:00']]));                      /* fin manquante */
[SOUD,TUY,MAN].forEach(u=>put(u,JE,ev(JE,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{status:'valide',val:[{by:CHEF.email,at:JE+'T17:00'}]})); /* jeudi : déjà validé par la cheffe */
put(NEUF,JE,ev(JE,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{site:'SRV_C'}); /* chantier SANS chef : pas d'étape « chef », le conducteur valide directement */
S45.slice(0,3).forEach(d=>[SOUD,TUY,MAN].forEach(u=>put(u,d,ev(d,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']]),{status:'valide',val:[{by:CHEF.email,at:d+'T17:00'},{by:COND.email,at:d+'T18:00'}]}))); /* lundi → mercredi : définitifs */
const K=(u,d)=>u.email+'|'+d;
put(INT,F,ev(F,[['start','21:00']])); /* Nina : de nuit, fin oubliée */
const evs=x=>x.events.map(e=>e.t+'@'+e.at.slice(11)).join();
const vis=pg=>pg.evaluate(()=>{const f=document.querySelector('#eq-app .eq-corrform');if(!f)return null;return {mode:f.dataset.mode,blocs:[...f.querySelectorAll('.eq-cbloc b')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()),
  res:[...document.querySelectorAll('#eq-app .eq-cres > div')].map(d=>d.textContent.replace(/\s+/g,' ').trim()),rows:[0,1,2,3].map(i=>{const r=document.getElementById(f.dataset.pfx+'dr'+i);return r&&!r.hidden?[(document.getElementById(f.dataset.pfx+'d'+i+'s')||{}).value,(document.getElementById(f.dataset.pfx+'d'+i+'h')||{}).value]:null;}).filter(Boolean)};});
const mode=async(pg,m)=>{await pg.evaluate(m=>{const b=document.querySelector('#eq-app .eq-corrform [data-cmode="'+m+'"]');if(!b)throw new Error('pas de bouton '+m);b.click();},m);await W(pg,250);};
const toast=pg=>pg.evaluate(()=>(document.getElementById('toast')||{}).textContent||'');
let P=await open(CHEF,{width:390,height:844},true);let o={};
await hub(P.page);await hubRow(P.page,/Pointages à valider/);
// ── n1 : Théo en heures par chantier
await tapAct(P.page,'corr',K(TUY,F),500);o.n1a=await vis(P.page);
await mode(P.page,'direct');o.n1b=await vis(P.page);
await P.page.selectOption('#eq-c-d0h','360');await P.page.evaluate(()=>document.querySelector('#eq-app [data-cdadd]').click());await W(P.page,150);
await P.page.selectOption('#eq-c-d1s','SRV_B');await P.page.selectOption('#eq-c-d1h','120');await P.page.selectOption('#eq-c-dit','30');await W(P.page,200);o.n1c=await vis(P.page);
await shot(P,'ptnuit_n1_direct_390','#eq-app .eq-corrform');await both(P,'n1 direct');
await tapAct(P.page,'corrok',await P.page.evaluate(()=>document.querySelector('#eq-app [data-act=corrok]').dataset.v),900);await W(P.page,4500);
{const x=PTS[K(TUY,F)];o.n1={ev:x?evs(x):null,mode:x&&x.corr&&x.corr.mode,av:x&&x.corr&&Array.isArray(x.corr.avantEv)?x.corr.avantEv.map(e=>e.t).join():'',pos:x&&x.corr?JSON.stringify(x.corr.avantEv||[]).includes('"pos"'):null,chg:x&&x.corr?(x.corr.chg||[]).join(' ; '):'',site:x&&x.site,
  leave:x?(x.events.find(e=>e.t==='leave')||{}).vers:null,arrive:x?(x.events.find(e=>e.t==='arrive')||{}).site:null,
  tot:await P.page.evaluate(k=>{const r=[...document.querySelectorAll('#eq-app .eq-vrow')].find(el=>/Théo/.test(el.textContent));return r?r.textContent.replace(/\s+/g,' '):'';},K(TUY,F))};}
console.log('n1) heures par chantier :',J({avant:o.n1a&&o.n1a.mode,direct:o.n1b,saisi:o.n1c,serveur:o.n1}));
C.n1=o.n1a&&o.n1a.mode==='horaires'&&o.n1b.mode==='direct'&&J(o.n1b.blocs)===J(['① Heures par chantier','② Trajet entre deux journées','③ Motif'])&&J(o.n1b.rows)===J([['SRV_A','540']])
  &&/Tilleuls 6 h 00 · Chantier fictif du Moulin 2 h 00 · trajet 30 min · 8 h 30 \(−30 min\)/.test(o.n1c.res[1])
  &&o.n1.ev==='start@07:30,leave@13:30,arrive@14:00,end@16:00'&&o.n1.mode==='direct'&&o.n1.av==='start,end'&&o.n1.pos===false&&o.n1.leave==='SRV_B'&&o.n1.arrive==='SRV_B'&&o.n1.site==='SRV_A'&&/heures par chantier : Chantier fictif des Tilleuls 6 h 00 · Chantier fictif du Moulin 2 h 00 · trajet entre chantiers 30 min/.test(o.n1.chg);
// ── n2 : la façon d'avant reste (Marc : fin oubliée)
await tapAct(P.page,'corr',K(MAN,F),500);o.n2a=await vis(P.page);await mode(P.page,'direct');await mode(P.page,'horaires');o.n2b=await vis(P.page);
await P.page.fill('#eq-c-h1','17:00');await W(P.page,200);o.n2c=await vis(P.page);
await tapAct(P.page,'corrok',K(MAN,F),900);await W(P.page,4500);{const x=PTS[K(MAN,F)];o.n2={ev:x?evs(x):null,heure:x&&x.corr&&x.corr.heure,mode:x&&x.corr&&x.corr.mode||''};}
console.log('n2) la façon d\'avant :',J({a:o.n2a,b:o.n2b.blocs,c:o.n2c.res,srv:o.n2}));
C.n2=J(o.n2a.blocs)===J(['① Horaires','② Pause','③ Chantier et trajets','④ Motif'])&&J(o.n2b.blocs)===J(o.n2a.blocs)&&/^Après correction ?7 h 30 → 17 h 00 · pause 1 h · 8 h 30$/.test(o.n2c.res[1])&&o.n2.ev==='start@07:30,pause@12:00,resume@13:00,end@17:00'&&o.n2.heure==='07:30 → 17:00'&&!o.n2.mode;
// ── n3 : Nina de nuit
await tapAct(P.page,'corr',K(INT,F),500);await P.page.fill('#eq-c-h1','05:00');await P.page.selectOption('#eq-c-pd','0');await W(P.page,200);o.n3a=await vis(P.page);
await tapAct(P.page,'corrok',K(INT,F),700);o.n3ko={t:await toast(P.page),srv:!!(PTS[K(INT,F)]&&PTS[K(INT,F)].corr)};
await P.page.check('#eq-c-nuit');await W(P.page,200);o.n3b=await vis(P.page);await tapAct(P.page,'corrok',K(INT,F),900);await W(P.page,4500);
{const x=PTS[K(INT,F)];o.n3={ev:x?x.events.map(e=>e.t+'@'+e.at).join():null,heure:x&&x.corr&&x.corr.heure,nuit:x&&x.corr&&x.corr.apres&&x.corr.apres.nuit,
  ligne:await P.page.evaluate(()=>{const r=[...document.querySelectorAll('#eq-app .eq-vrow')].find(el=>/Nina/.test(el.textContent));return r?r.textContent.replace(/\s+/g,' '):'';})};}
console.log('n3) nuit :',J({sans:o.n3a.res,ko:o.n3ko,avec:o.n3b.res,srv:o.n3}));
C.n3=/fin avant le début \(de nuit \? coche « 🌙 Fin le lendemain »\)/.test(o.n3a.res[1])&&/travail de nuit \? coche « 🌙 Fin le lendemain »/.test(o.n3ko.t)&&!o.n3ko.srv&&/^Après correction ?21 h 00 → 5 h 00 \(le lendemain\) · sans pause · 8 h 00$/.test(o.n3b.res[1])
  &&o.n3.ev==='start@2026-11-06T21:00,end@2026-11-07T05:00'&&o.n3.heure==='21:00 → 05:00 (le lendemain)'&&o.n3.nuit===true&&/8 h 00/.test(o.n3.ligne);
// ── n4 : saisies (Lucas en heures par chantier, Paul de nuit)
await tapAct(P.page,'pi','saisie|'+K(NEUF,F),500);await mode(P.page,'direct');o.n4a=await vis(P.page);
await P.page.selectOption('#pi-s-d0s','SRV_A');await P.page.selectOption('#pi-s-d0h','240');await P.page.evaluate(()=>document.querySelector('#eq-app [data-cdadd]').click());await W(P.page,150);
await P.page.selectOption('#pi-s-d1s','SRV_B');await P.page.selectOption('#pi-s-d1h','210');await P.page.selectOption('#pi-s-dit','45');await P.page.fill('#pi-s-dh0','07:00');await W(P.page,200);o.n4b=await vis(P.page);
await both(P,'n4 saisie directe');await tapAct(P.page,'pi','saisieok|'+K(NEUF,F),900);await W(P.page,4500);
{const x=PTS[K(NEUF,F)];o.n4={ev:x?evs(x):null,mode:x&&x.corr&&x.corr.mode,t:x&&x.corr&&x.corr.t,st:x&&x.status};}
await tapAct(P.page,'pi','saisie|'+K(NUIT,F),500);await P.page.fill('#pi-s-h0','20:00');await P.page.fill('#pi-s-h1','04:00');await P.page.fill('#pi-s-p0','00:30');await P.page.selectOption('#pi-s-pd','30');await P.page.check('#pi-s-nuit');await W(P.page,200);o.n4c=await vis(P.page);
await tapAct(P.page,'pi','saisieok|'+K(NUIT,F),900);await W(P.page,4500);
{const x=PTS[K(NUIT,F)];o.n4n={ev:x?x.events.map(e=>e.t+'@'+e.at).join():null,heure:x&&x.corr&&x.corr.heure,nuit:x&&x.corr&&x.corr.nuit};}
console.log('n4) saisies :',J({direct:o.n4b,srv:o.n4,nuit:o.n4c&&o.n4c.res,srvNuit:o.n4n}));
C.n4=J(o.n4a.blocs)===J(['① Heures par chantier','② Trajet entre deux journées','③ Motif'])&&/Tilleuls 4 h 00 · Chantier fictif du Moulin 3 h 30 · trajet 45 min · 8 h 15$/.test(o.n4b.res[1])
  &&o.n4.ev==='start@07:00,leave@11:00,arrive@11:45,end@15:15'&&o.n4.mode==='direct'&&o.n4.t==='saisie'&&o.n4.st==='corrige'
  &&/^Après correction ?20 h 00 → 4 h 00 \(le lendemain\) · pause 30 min · 7 h 30$/.test(o.n4c.res[1])&&o.n4n.ev==='start@2026-11-06T20:00,pause@2026-11-07T00:30,resume@2026-11-07T01:00,end@2026-11-07T04:00'&&o.n4n.heure==='20:00 → 04:00 (le lendemain)'&&o.n4n.nuit===true;
// ── n5 : production de nuit
o.n5=await P.page.evaluate(([nina,paul])=>{const c=window.TRACE.espace.cad();return [c.jourTravail(nina,'2026-11-07T01:30'),c.jourTravail(nina,'2026-11-07T09:00'),c.jourTravail(paul,'2026-11-07T03:50'),c.jourTravail(nina,'2026-11-06T22:00'),c.jourTravail('personne','2026-11-07T01:30')].join();},[INT.email,NUIT.email]);
console.log('n5) jour de travail des opérations :',o.n5);C.n5=o.n5==='2026-11-06,2026-11-07,2026-11-06,2026-11-06,2026-11-07';
await P.ctx.close();
console.log('n6) débordements :',J(OVF),'console / refus :',J({logs,refus:REFUS}));C.n6=!OVF.length&&!logs.length&&!REFUS.length;
console.log('RÉSULTATS',J(C));const bad=Object.keys(C).filter(k=>!C[k]);
console.log(bad.length?'RESULTAT: ECHEC '+bad.join(','):'RESULTAT: TOUT VERT');
await browser.close();process.exit(bad.length?1:0);
