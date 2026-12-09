// e2e_val3_0812.mjs — 08/12/2026 (lot C, Ethan, Word v2 L18 : « le chef de chantier peut valider avant le conduc et c'est au conduc de valider ; mais le conduc peut
// valider directement aussi et ça saute le chef ; le responsable d'exploitation derrière a la vraie validation définitive et doit voir qui a approuvé en dessous »).
// Serveur simulé et personnages FICTIFS (harnais de e2e_val_1011). Vendredi 06/11 : Hugo et Marc, journées complètes, sur les Tilleuls (cheffe Chloé, conducteur Denis).
//  t1  conducteur : les deux lignes à valider SANS attendre la cheffe (« pas encore visé par le chef »), bouton « ✅ Valider », « Tout valider (2) »
//  t2  cheffe : bouton « ✅ Viser » ; elle vise Marc → « Visé par le chef · attend le conducteur » ; Hugo reste à viser
//  t3  conducteur : valide Hugo directement → « Validé par le conducteur · attend la validation définitive » ; étapes : « – chef » (sauté) › « ✓ conducteur Denis » › « ○ définitif »
//  t4  responsable d'exploitation : « 1 à valider définitivement » (Hugo) ; Marc (visé, pas validé par le conducteur) : « pas encore validé par le conducteur », « ✅ Valider quand même » ;
//      il valide Hugo → « Validé définitivement par Rémi » ; étapes « ✓ définitif Rémi » ; « Tout valider » ne prend pas Marc
//  t5  serveur : niveaux posés (Hugo : 2 puis 3 ; Marc : 1) ; Hugo (le gars) voit « Validé définitivement » ; console propre, aucune écriture refusée
import { chromium } from 'playwright';
import fs from 'fs';
const BASE=process.env.BASE||'http://127.0.0.1:8832';const SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const SB='https://pghftlepduvfazbiavhq.supabase.co';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const mk=(n,prenom,nom,poste,role)=>({id:'0000000'+n+'-aaaa-4aaa-8aaa-00000000000'+n,email:(prenom+'.'+nom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')+'@exemple.fr',prenom,nom,poste,role,admin:false});
const SOUD=mk(1,'Hugo','TESTSOUDEUR','soudeur','soudeur'),TUY=mk(2,'Théo','TESTTUYAU','tuyauteur','tuyauteur'),MAN=mk(3,'Marc','TESTMANCHON','manchonneur','manchonneur'),
  NEUF=mk(4,'Lucas','TESTNOUVEAU','soudeur','soudeur'),CHEF=mk(5,'Chloé','TESTCHEF','chef','chef'),COND=mk(6,'Denis','TESTCONDUC','conducteur','chef'),BUR=mk(7,'Béa','TESTBUREAU','assist_rh','bureau'),INT=mk(8,'Nina','TESTINTERIM','soudeur','soudeur'),RESP=mk(9,'Rémi','TESTRESPEXPLOIT','resp_exploitation','chef');
const USERS=[SOUD,TUY,MAN,NEUF,CHEF,COND,BUR,INT,RESP];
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
const S45=['2026-11-02','2026-11-03','2026-11-04','2026-11-05','2026-11-06'],F='2026-11-06';
const wk=(d,s)=>Object.fromEntries(d.map(x=>[x,[s]]));
PLAN['2026-W45']={week:'2026-W45',data:{aff:{[SOUD.email]:wk(S45,'SRV_A'),[MAN.email]:wk(S45,'SRV_A'),[CHEF.email]:wk(S45,'SRV_A')}},updated_at:'2026-10-30T08:00:00Z'};
const ev=(d,a)=>a.map(([t,h])=>({t,at:d+'T'+h}));
const put=(u,d,events,extra)=>{PTS[u.email+'|'+d]=Object.assign({p:u.email,d,site:'SRV_A',events,status:'declare',val:[],corr:null,updated_at:'2026-11-06T17:00:00Z'},extra||{});};
[SOUD,MAN].forEach(u=>put(u,F,ev(F,[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']])));
const K=(u,d)=>u.email+'|'+d;
const rows=pg=>pg.evaluate(()=>[...document.querySelectorAll('#eq-app .eq-list > *')].map(el=>{if(el.classList.contains('eq-grp-h'))return {h:el.textContent.replace(/\s+/g,' ').trim()};
  const vb=el.querySelector('[data-act=valider]');return {cls:[...el.classList].filter(c=>c!=='eq-vrow').join(' '),t:(el.querySelector('.eq-t')||{}).textContent||'',etats:[...el.querySelectorAll('.eq-etat')].map(e=>e.textContent.trim()),btn:vb?vb.textContent.trim():'',et:(el.querySelector('.pi-et')||{}).textContent||''};}));
const r=(L,n)=>L.find(x=>x.t&&x.t.startsWith(n))||{};
const valOf=(u)=>(PTS[K(u,F)].val||[]).map(v=>v.n);
const goVal=async pg=>{await hub(pg);await hubRow(pg,/Pointages à valider/);await W(pg,300);};
const allBtn=pg=>pg.evaluate(()=>(document.querySelector('#eq-app [data-act=toutvalider]')||{}).textContent||'');
const titre=pg=>pg.evaluate(()=>{const h=[...document.querySelectorAll('#eq-app .card h3')].find(x=>/Pointages de l'équipe/.test(x.textContent));return h?h.textContent.replace(/\s+/g,' '):'';});
// ── t1 : le conducteur valide sans attendre la cheffe
let P=await open(COND,{width:1366,height:900},false,{wide:true});let o={};await goVal(P.page);
o.rows=await rows(P.page);o.all=await allBtn(P.page);o.titre=await titre(P.page);
console.log('t1) conducteur :',J(o));
C.t1=r(o.rows,'Hugo').cls==='todo'&&r(o.rows,'Hugo').btn==='✅ Valider'&&r(o.rows,'Hugo').etats.some(e=>/pas encore visé par le chef/.test(e))&&r(o.rows,'Marc').btn==='✅ Valider'&&/Tout valider \(2\)/.test(o.all)&&/2 à valider · avec ou sans le visa du chef/.test(o.titre);
await P.ctx.close();
// ── t2 : la cheffe vise Marc
P=await open(CHEF,{width:390,height:844},true);o={};await goVal(P.page);
o.avant=await rows(P.page);o.titre=await titre(P.page);
await P.page.evaluate(m=>{const row=[...document.querySelectorAll('#eq-app .eq-vrow')].find(x=>(x.querySelector('.eq-t')||{}).textContent.startsWith('Marc'));row.querySelector('[data-act=valider]').click();},null);await W(P.page,900);
o.apres=await rows(P.page);await until(P.page,()=>true,null,1200);
console.log('t2) cheffe :',J(o));
C.t2=r(o.avant,'Marc').btn==='✅ Viser'&&r(o.avant,'Hugo').btn==='✅ Viser'&&/2 à viser · le conducteur valide ensuite/.test(o.titre)&&r(o.apres,'Marc').etats.some(e=>/Visé par le chef · attend le conducteur/.test(e))&&r(o.apres,'Hugo').btn==='✅ Viser';
await W(P.page,4500);await P.ctx.close();
// ── t3 : le conducteur valide Hugo directement
P=await open(COND,{width:1366,height:900},false,{wide:true});o={};await goVal(P.page);
await P.page.evaluate(()=>{const row=[...document.querySelectorAll('#eq-app .eq-vrow')].find(x=>(x.querySelector('.eq-t')||{}).textContent.startsWith('Hugo'));row.querySelector('[data-act=valider]').click();});await W(P.page,900);
o.rows=await rows(P.page);
console.log('t3) conducteur :',J(o));
C.t3=r(o.rows,'Hugo').etats.some(e=>/Validé par le conducteur · attend la validation définitive/.test(e))&&/– chef/.test(r(o.rows,'Hugo').et)&&/✓ conducteur Denis/.test(r(o.rows,'Hugo').et)&&/○ définitif/.test(r(o.rows,'Hugo').et);
await W(P.page,4500);await P.ctx.close();
// ── t4 : le responsable d'exploitation valide définitivement
P=await open(RESP,{width:1366,height:900},false,{wide:true});o={};await goVal(P.page);
o.titre=await titre(P.page);o.all=await allBtn(P.page);o.avant=await rows(P.page);
await P.page.evaluate(()=>{const row=[...document.querySelectorAll('#eq-app .eq-vrow')].find(x=>(x.querySelector('.eq-t')||{}).textContent.startsWith('Hugo'));row.querySelector('[data-act=valider]').click();});await W(P.page,900);
await fake(P.page,'valjour',F,700); /* la liste passe au jour suivant qui attend (ici : les jours sans pointage du décor) : on revient au vendredi */
o.apres=await rows(P.page);
console.log('t4) responsable d\'exploitation :',J(o));
C.t4=/1 à valider définitivement · après le conducteur/.test(o.titre)&&/Tout valider \(1\)/.test(o.all)&&r(o.avant,'Hugo').btn==='✅ Valider définitivement'&&r(o.avant,'Marc').btn==='✅ Valider quand même'&&r(o.avant,'Marc').etats.some(e=>/pas encore validé par le conducteur/.test(e))
  &&r(o.apres,'Hugo').etats.some(e=>/Validé définitivement par Rémi/.test(e))&&/✓ définitif Rémi/.test(r(o.apres,'Hugo').et);
await W(P.page,4500);await P.ctx.close();
// ── t5 : serveur et le gars
o={hugo:valOf(SOUD),marc:valOf(MAN),refus:REFUS.slice()};
P=await open(SOUD,{width:390,height:844},true);await home(P.page,'htEspace');await fake(P.page,'sub','heures',900);o.gars=await P.page.evaluate(()=>{const m=(document.getElementById('eq-app')||document.body).textContent.replace(/\s+/g,' ').match(/✓ définitif[^›]{0,20}/);return m?m[0]:null;});
await P.ctx.close();
console.log('t5) serveur :',J({o,logs}));
C.t5=J(o.hugo)===J([2,3])&&J(o.marc)===J([1])&&!!o.gars&&!o.refus.length&&!logs.length;
console.log('RÉSULTATS',J(C));const ko=Object.keys(C).filter(k=>!C[k]);console.log(ko.length?'RESULTAT: ÉCHEC '+ko.join(' '):'RESULTAT: TOUT VERT');
await browser.close();process.exit(ko.length?1:0);
