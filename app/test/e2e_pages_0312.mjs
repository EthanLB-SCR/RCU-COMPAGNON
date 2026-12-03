// e2e_pages_0312.mjs — 03/12/2026 (audit « préparer l'arrivée de 100 personnes ») : Supabase renvoie AU PLUS 1 000 lignes par requête (réglage « Max rows »
// par défaut). Avant : registre, pointages de 14 semaines et soudures d'un gros chantier s'arrêtaient à 1 000 lignes SANS erreur. Serveur simulé qui fait
// pareil (offset / limit, 1 000 lignes au plus par réponse), compte administrateur FICTIF, données fictives, aucun réseau extérieur.
//  p1  registre : 2 350 lignes d'un même type → listRegistre et listRegistreSince (sans « depuis ») les rendent TOUTES, sans doublon
//  p2  pointages : 2 600 lignes dans la fenêtre → listPointages et listPointagesSince les rendent toutes ; les fiches (people) aussi (1 200)
//  p3  soudures d'un chantier : 1 450 lignes → loadWelds les rend toutes ; loadWeldsSince ne rend que celles modifiées après (3), puis rien
//  p4  planning : listPlanningSince ne rend que la semaine modifiée depuis la date donnée ; sans date, toutes celles demandées
//  p5  un serveur qui ignore « offset » (ancien faux serveur des tests) : pas de boucle, pas de doublon
//  p6  console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://127.0.0.1:8798';const SB='https://pghftlepduvfazbiavhq.supabase.co';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const U={id:'00000009-aaaa-4aaa-8aaa-000000000009',email:'alice.testadmin@exemple.fr',prenom:'Alice',nom:'TESTADMIN'};
const PROFILE={id:U.id,email:U.email,name:'Alice TESTADMIN',prenom:'Alice',nom:'TESTADMIN',role:'bureau',active:true,poste:'administratif',admin:true,type:'salarie',rights:{},sites:null,created_at:'2026-10-01T09:00:00Z'};
const iso=d=>d.toISOString();const now=Date.now();
const REG=[];for(let i=0;i<2350;i++)REG.push({kind:'zztest',id:'r'+String(i).padStart(5,'0'),data:{n:i},updated_at:iso(new Date(now-86400000*30))});
const PEOPLE=[];for(let i=0;i<1200;i++)PEOPLE.push({key:'p'+i+'@exemple.fr',data:{prenom:'P'+i,nom:'FICTIF'},updated_at:iso(new Date(now-86400000*20))});
const PTS=[];for(let i=0;i<130;i++)for(let d=0;d<20;d++){const day=new Date(2026,10,2+d);PTS.push({p:'p'+i+'@exemple.fr',d:day.toISOString().slice(0,10),site:'S1',events:[],status:'declare',val:[],corr:null,updated_at:iso(new Date(now-86400000*5))});}
const WELDS=[];for(let i=0;i<1450;i++)WELDS.push({site_id:'S1',weld_id:'S-'+String(i).padStart(4,'0'),line_id:'L1',cond:'A',status:'soudee',data:{},updated_at:iso(new Date(now-86400000*3+i*60000))}); /* une minute d'écart entre deux soudures */
const PLAN=[{week:'2026-W48',data:{aff:{}},updated_at:iso(new Date(now-86400000*9))},{week:'2026-W49',data:{aff:{x:{}}},updated_at:iso(new Date(now-3600000))},{week:'2026-W50',data:{aff:{}},updated_at:iso(new Date(now-86400000*2))}];
let IGNORE_OFFSET=false;const REQS=[];
const flt=(rows,u)=>{let r=rows;for(const [k,v] of u.searchParams.entries()){if(['select','order','limit','offset'].includes(k))continue;const m=/^(in|gt|gte|lt|lte|eq|neq)\.(.*)$/.exec(v);if(!m)continue;const op=m[1],val=m[2];
  r=r.filter(x=>{const xv=x[k]===undefined||x[k]===null?'':String(x[k]);if(op==='in')return val.replace(/^\(|\)$/g,'').split(',').map(s=>s.replace(/^"|"$/g,'')).includes(xv);if(op==='eq')return xv===val;if(op==='neq')return xv!==val;
    const a=Date.parse(xv),b=Date.parse(val);const c=(!isNaN(a)&&!isNaN(b))?(a-b):(xv<val?-1:xv>val?1:0);return op==='gt'?c>0:op==='gte'?c>=0:op==='lt'?c<0:c<=0;});}return r;};
/* comme Supabase : offset / limit, et 1 000 lignes au plus par réponse */
const page1000=(rows,u)=>{const off=IGNORE_OFFSET?0:+(u.searchParams.get('offset')||0);const lim=Math.min(1000,+(u.searchParams.get('limit')||1000));return rows.slice(off,off+lim);};
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS'};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:1280,height:900}});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR '+e.message.slice(0,200)));page.on('console',m=>{if(m.type()==='error'&&!/Failed to fetch|net::ERR|404|WebSocket|geopf|open-meteo|realtime/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.dismiss().catch(()=>{}));
const user=()=>({id:U.id,aud:'authenticated',role:'authenticated',email:U.email,email_confirmed_at:'2026-10-01T09:00:00Z',app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:'2026-10-01T09:00:00Z',updated_at:iso(new Date())});
const session=()=>{const t=Math.floor(Date.now()/1000);return {access_token:b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({iss:SB+'/auth/v1',sub:U.id,aud:'authenticated',exp:t+3600,iat:t,email:U.email,role:'authenticated'})+'.sig',token_type:'bearer',expires_in:3600,expires_at:t+3600,refresh_token:'rt-'+t,user:user()};};
await ctx.route(u=>u.href.startsWith(SB),async route=>{const req=route.request();const u=new URL(req.url());const p=u.pathname;const acc=req.headers()['accept']||'';
  const json=(o,status=200)=>route.fulfill({status,contentType:'application/json',headers:CORS,body:JSON.stringify(o)});
  if(req.method()==='OPTIONS')return route.fulfill({status:200,headers:CORS,body:''});
  if(p==='/auth/v1/token')return json(session());if(p==='/auth/v1/user')return json(user());if(p.startsWith('/auth/v1/'))return json({});
  if(p.startsWith('/storage/v1/'))return json({statusCode:'400',error:'test',message:'stockage simulé'},400);
  if(p==='/rest/v1/profiles')return json(/object/.test(acc)?PROFILE:[PROFILE]);
  const T={registre:REG,people:PEOPLE,pointages:PTS,welds:WELDS,planning:PLAN}[p.replace('/rest/v1/','')];
  if(T&&req.method()==='GET'){REQS.push(p.replace('/rest/v1/','')+'?'+['offset','limit'].map(k=>k+'='+(u.searchParams.get(k)||'')).join('&'));return json(page1000(flt(T,u),u));}
  if(p.startsWith('/rest/v1/rpc/'))return json(null);return json(/object/.test(acc)?null:[]);});
await ctx.route(u=>/open-meteo\.com$|(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$/.test(u.hostname),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await page.goto(BASE+'/index.html');await page.waitForTimeout(800);await page.evaluate(()=>{localStorage.clear();});await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await page.waitForTimeout(1500);
await page.fill('#loginEmail',U.email);await page.fill('#loginPwd','Test-2026!');await page.click('#loginGo');await page.waitForTimeout(3000);
const C={};const J=x=>JSON.stringify(x);
const run=src=>page.evaluate(new Function('return (async()=>{const S=window.TRACE.wq.syncApi();'+src+'})()'));
let o=await run(`const a=await S.listRegistre(['zztest']);const b=await S.listRegistreSince(['zztest'],null);return {a:a&&a.length,au:a&&new Set(a.map(r=>r.id)).size,b:b&&b.length};`);
console.log('p1) registre 2 350 lignes :',J(o));C.p1=o.a===2350&&o.au===2350&&o.b===2350;
o=await run(`const a=await S.listPointages('2026-11-01');const b=await S.listPointagesSince(null,'2026-11-01');const p=await S.listPeople();const q=await S.listPeopleSince(null);return {a:a&&a.length,au:a&&new Set(a.map(r=>r.p+'|'+r.d)).size,b:b&&b.length,p:p&&p.length,q:q&&q.length};`);
console.log('p2) pointages 2 600, fiches 1 200 :',J(o));C.p2=o.a===2600&&o.au===2600&&o.b===2600&&o.p===1200&&o.q===1200;
o=await run(`const a=await S.loadWelds('S1');const s0=await S.loadWeldsSince('S1');return {a:a.length,s0:s0&&s0.length};`);
const t=new Date().toISOString();await page.evaluate(()=>{});WELDS[10].updated_at=t;WELDS[700].updated_at=t;WELDS[1400].updated_at=t;
const o2=await run(`const s1=await S.loadWeldsSince('S1');const s2=await S.loadWeldsSince('S1');return {s1:s1&&s1.map(r=>r.weld_id).sort(),s2:s2&&s2.length};`);
console.log('p3) soudures 1 450 :',J(o),'· modifiées ensuite :',J(o2));
/* marge de 2 min : la dernière lecture revient (S-1448, S-1449 : 1 min d'écart), puis les 3 modifiées ; sans danger, même contenu */
C.p3=o.a===1450&&o.s0===2&&J(o2.s1)===J(['S-0010','S-0700','S-1400','S-1448','S-1449'])&&o2.s2===3;
o=await run(`const since=new Date(Date.now()-86400000).toISOString();const a=await S.listPlanningSince(['2026-W48','2026-W49','2026-W50'],since);const b=await S.listPlanningSince(['2026-W48','2026-W49','2026-W50'],null);return {a:a&&a.map(r=>r.week),b:b&&b.length};`);
console.log('p4) planning depuis hier :',J(o));C.p4=J(o.a)===J(['2026-W49'])&&o.b===3;
IGNORE_OFFSET=true;const n0=REQS.length;o=await run(`const a=await S.listRegistre(['zztest']);return {a:a&&a.length};`);const pages=REQS.length-n0;IGNORE_OFFSET=false;
console.log('p5) serveur qui ignore offset :',J(o),'pages demandées :',pages);C.p5=o.a===1000&&pages===2;
console.log('p6) console :',J(logs));C.p6=!logs.length;
console.log('RÉSULTATS',J(C));const ok=Object.values(C).every(Boolean);console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC '+Object.keys(C).filter(k=>!C[k]).join(' '));await browser.close();process.exit(ok?0:1);
