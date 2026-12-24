// _srv2312.mjs — 23/12/2026 : serveur Supabase SIMULÉ à plusieurs comptes, partagé par les tests du lot « retours du Word » (secteurs, tranchées, pointage, magasin…).
// Tout est FICTIF : personnes, chantiers, villes. Rien ne sort de la machine.
import { chromium } from 'playwright';import zlib from 'node:zlib';
export const SB='https://pghftlepduvfazbiavhq.supabase.co';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
export const J=x=>JSON.stringify(x);
export const compte=(n,prenom,nom,poste,o={})=>({id:'0000000'+(n%10)+'-aaaa-4aaa-8aaa-0000000000'+String(n).padStart(2,'0'),email:(prenom+'.'+nom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')+'@exemple.fr',prenom,nom,poste,role:o.role||(['soudeur','tuyauteur','manchonneur'].includes(poste)?poste:poste==='chef'?'chef':'bureau'),admin:!!o.admin,type:o.type||'salarie',secteur:o.secteur||''});
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS'};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
/* une tuile de carte FICTIVE (rues blanches sur fond clair) : le Plan IGN n'est pas joignable pendant les tests */
function tuile(){const w=256;const T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;T[n]=c>>>0;}const crc=b=>{let c=0xffffffff;for(const x of b)c=T[(c^x)&0xff]^(c>>>8);return (c^0xffffffff)>>>0;};
  const ch=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(w,4);ih[8]=8;ih[9]=2;const raw=Buffer.alloc((w*3+1)*w);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const o=y*(w*3+1)+1+x*3;const r=Math.abs(y-128)<9||Math.abs(x-70)<6||Math.abs((x+y)%256-200)<5;const h=!r&&(x%64>16&&x%64<48&&y%64>14&&y%64<44);const c=r?[255,255,255]:h?[222,214,204]:[240,237,230];raw[o]=c[0];raw[o+1]=c[1];raw[o+2]=c[2];}
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]);}
const TUILE=tuile();
/* adresse FICTIVE au format de la Géoplateforme (features[0].properties : housenumber, street, city…) : le numéro monte vers l'est */
export const adresseFictive=u=>{const q=new URL(u).searchParams;const lon=+q.get('lon'),lat=+q.get('lat');const n=String(2*Math.max(1,Math.round((lon-Math.floor(lon*100)/100)*7000/10)));return {type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[lon,lat]},properties:{type:'housenumber',name:n+' Rue des Essais',label:n+' Rue des Essais 00000 Villefictive',street:'Rue des Essais',housenumber:n,postcode:'00000',city:'Villefictive',distance:6,score:.99}}]};};
export async function serveur({BASE,users,jour,heure}){const now=()=>new Date().toISOString();
  const REG={},PEOPLE={},PTS={},PLAN={},SITE={},SETTINGS={};const logs=[],calls=[];const reseau={coupe:false}; /* reseau.coupe=true : le serveur ne répond plus (perte de réseau) */
  users.forEach(u=>{PEOPLE[u.email]={key:u.email,data:{secteur:u.secteur},updated_at:'2026-10-01T08:00:00Z'};});
  const PROFILES=users.map(u=>({id:u.id,email:u.email,name:u.prenom+' '+u.nom,prenom:u.prenom,nom:u.nom,role:u.role,active:true,poste:u.poste,admin:u.admin,type:u.type,rights:{},sites:null,created_at:'2026-10-01T09:00:00Z'}));
  const flt=(rows,u)=>{let r=rows;for(const [k,v] of u.searchParams.entries()){if(['select','order','limit','offset'].includes(k))continue;const m=/^(in|gt|gte|lt|lte|eq|neq)\.(.*)$/.exec(v);if(!m)continue;const op=m[1],val=m[2];
    r=r.filter(x=>{const xv=x[k]===undefined||x[k]===null?'':String(x[k]);if(op==='in')return val.replace(/^\(|\)$/g,'').split(',').map(s=>s.replace(/^"|"$/g,'')).includes(xv);if(op==='eq')return xv===val;if(op==='neq')return xv!==val;
      const a=Date.parse(xv),b=Date.parse(val);const c=(!isNaN(a)&&!isNaN(b))?(a-b):(xv<val?-1:xv>val?1:0);return op==='gt'?c>0:op==='gte'?c>=0:op==='lt'?c<0:c<=0;});}return r;};
  const metaRow=r=>({id:r.id,name:r.name,supplier:r.supplier||null,updated_at:r.updated_at,geo:null,origin:null,bgo:null,sat:null,w:null,h:null,bbox:null,nbox:null,nw:(r.data.lines||[]).length*10,deleted:null,deletedAt:null,builtin:null,ville:(r.data.fiche||{}).ville||null,chef:(r.data.fiche||{}).chef||null,conducteur:(r.data.fiche||{}).conducteur||null,secteur:(r.data.fiche||{}).secteur||null,etude:null,groupe:r.data.groupe||null});
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  async function mkCtx(U,viewport,mobile,opt={}){const ctx=await browser.newContext({viewport,isMobile:!!mobile,hasTouch:!!mobile,deviceScaleFactor:opt.dsf||1,acceptDownloads:true});
    const user=()=>({id:U.id,aud:'authenticated',role:'authenticated',email:U.email,email_confirmed_at:'2026-10-01T09:00:00Z',app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:'2026-10-01T09:00:00Z',updated_at:now()});
    const session=()=>{const t=Math.floor(Date.now()/1000);return {access_token:b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({iss:SB+'/auth/v1',sub:U.id,aud:'authenticated',exp:t+36000,iat:t,email:U.email,role:'authenticated'})+'.sig',token_type:'bearer',expires_in:36000,expires_at:t+36000,refresh_token:'rt-'+t,user:user()};};
    await ctx.route(u=>u.href.startsWith(SB),async route=>{const req=route.request();if(reseau.coupe)return route.abort('internetdisconnected').catch(()=>{});const u=new URL(req.url());const p=u.pathname;const acc=req.headers()['accept']||'';
      const json=(o,status=200)=>route.fulfill({status,contentType:'application/json',headers:CORS,body:JSON.stringify(o)});
      if(req.method()==='OPTIONS')return route.fulfill({status:200,headers:CORS,body:''});
      let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}
      if(p==='/auth/v1/token')return json(session());if(p==='/auth/v1/user')return json(user());if(p.startsWith('/auth/v1/'))return json({});
      if(p.startsWith('/storage/v1/object/sign/')){if(req.method()==='GET')return route.fulfill({status:200,contentType:'image/png',headers:CORS,body:PNG});return json({signedURL:p.replace('/storage/v1','')+'?token=fictif'});}
      if(p.startsWith('/storage/v1/object/'))return json({Key:p.replace('/storage/v1/object/',''),Id:'id-fictif'});
      if(p.startsWith('/storage/v1/'))return json([]);
      if(p==='/rest/v1/profiles'){const m=/id=eq\.([^&]+)/.exec(u.search);const r=m?PROFILES.filter(x=>x.id===decodeURIComponent(m[1])):PROFILES;return json(/object/.test(acc)?(r[0]||null):r);}
      if(p==='/rest/v1/invites')return json([]);if(p==='/rest/v1/rpc/annuaire_invites')return json([]);
      if(p==='/rest/v1/app_settings'){const m=/key=eq\.([a-z_]+)/.exec(u.search);const k=m&&m[1];const row=k&&SETTINGS[k]!==undefined?{value:SETTINGS[k]}:null;return /object/.test(acc)?json(row):json(row?[row]:[]);}
      if(p==='/rest/v1/rpc/admin_set_setting'){SETTINGS[b.p_key]=b.p_value;calls.push(['setting',b.p_key,U.email]);return json(null);}
      if(p==='/rest/v1/rpc/registre_set'){const k=b.p_kind+'|'+b.p_id;const old=(REG[k]||{}).data||{};const data=b.p_mode==='replace'?Object.assign({},b.p_patch||{}):Object.assign({},old,b.p_patch||{});Object.keys(b.p_patch||{}).forEach(x=>{if(b.p_patch[x]===null)delete data[x];});REG[k]={kind:b.p_kind,id:b.p_id,data,updated_at:now(),by:U.email};calls.push(['reg',b.p_kind,b.p_id,U.email]);return json(REG[k]);}
      if(p==='/rest/v1/registre')return json(flt(Object.values(REG),u));
      if(p==='/rest/v1/rpc/people_set_part'){const r=PEOPLE[b.p_key]||(PEOPLE[b.p_key]={key:b.p_key,data:{}});r.data=Object.assign({},r.data,{[b.p_part]:b.p_value});r.updated_at=now();return json({at:r.updated_at,value:b.p_value});}
      if(p==='/rest/v1/people')return json(flt(Object.values(PEOPLE),u));
      if(p==='/rest/v1/rpc/pointage_set'){const row=Object.assign({},b.p_row,{p:String(b.p_row.p).toLowerCase(),updated_at:now(),updated_by:U.id});PTS[row.p+'|'+row.d]=row;calls.push(['pt',row.p,row.d,U.email]);return json(row);}
      if(p==='/rest/v1/pointages')return json(flt(Object.values(PTS),u));
      if(p==='/rest/v1/rpc/planning_set'){const w=b.p_week;const r=PLAN[w]||(PLAN[w]={week:w,data:{aff:{}}});const aff=Object.assign({},r.data.aff);Object.entries((b.p_patch&&b.p_patch.aff)||{}).forEach(([k,v])=>{if(v===null)delete aff[k];else aff[k]=v;});r.data=Object.assign({},r.data,{aff});r.updated_at=now();return json(r);}
      if(p==='/rest/v1/planning')return json(flt(Object.values(PLAN),u));
      if(p==='/rest/v1/rpc/site_set_part'){const row=SITE[b.p_site];if(!row)return json(null);row.data=Object.assign({},row.data,{[b.p_key]:b.p_value});row.updated_at=now();calls.push(['part',b.p_site,b.p_key,U.email]);return json({at:row.updated_at,value:b.p_value});}
      if(p==='/rest/v1/sites'){const sel=u.searchParams.get('select')||'';if(req.method()==='POST'){(Array.isArray(b)?b:[b]).forEach(r=>{if(!r||!r.id)return;SITE[r.id]={id:r.id,name:r.name,supplier:r.supplier||null,data:r.data||{},updated_at:now()};calls.push(['site',r.id,U.email]);});return json((Array.isArray(b)?b:[b]).map(r=>({id:r.id,updated_at:(SITE[r.id]||{}).updated_at})));}if(req.method()!=='GET')return json([]);const m=/id=eq\.([^&]+)/.exec(u.search);const id=m?decodeURIComponent(m[1]):null;const rows=Object.values(SITE).filter(r=>!id||r.id===id);
        if(/missions:data->missions/.test(sel))return json(flt(Object.values(SITE),u).map(r=>({id:r.id,updated_at:r.updated_at,missions:r.data.missions||null})));
        if(/(^|,)data(,|$)/.test(sel))return json(/object/.test(acc)?(rows[0]?{id:rows[0].id,name:rows[0].name,supplier:rows[0].supplier,serie:null,data:rows[0].data,updated_at:rows[0].updated_at}:null):rows.map(r=>({id:r.id,name:r.name,supplier:r.supplier,serie:null,data:r.data,updated_at:r.updated_at})));
        return json(/object/.test(acc)?(rows[0]?metaRow(rows[0]):null):rows.map(metaRow));}
      if(p.startsWith('/rest/v1/rpc/'))return json(null);if(p.startsWith('/rest/v1/'))return json(/object/.test(acc)?null:[]);return json([]);});
    await ctx.route(u=>/open-meteo\.com$|(^|\.)geopf\.fr$|^geo\.api\.gouv\.fr$/.test(u.hostname),async r=>{const url=r.request().url();if(/\/wmts\?/.test(url))return r.fulfill({status:200,contentType:'image/png',headers:CORS,body:TUILE});const f=opt.geo?await opt.geo(url):/geocodage\/reverse/.test(url)?adresseFictive(url):null;return r.fulfill({status:200,contentType:'application/json',headers:CORS,body:f?JSON.stringify(f):'{}'});});
    const page=await ctx.newPage();page.on('dialog',d=>d.accept(opt.dialogue||undefined).catch(()=>{}));
    page.on('pageerror',e=>logs.push(U.prenom+' PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/realtime|websocket|Failed to fetch|net::ERR|404|400|open-meteo|geopf|geo\.api|status of 4\d\d|supabase/i.test(m.text()))logs.push(U.prenom+': '+m.text().slice(0,200));});
    return {ctx,page,U};}
  const W=(pg,ms)=>pg.waitForTimeout(ms);
  async function open(U,vp,mobile,opt={}){const P=await mkCtx(U,vp||{width:1366,height:900},mobile,opt);const page=P.page;if(jour)await page.clock.install({time:new Date(jour+'T'+(heure||'08:30')+':00')});
    await page.goto(BASE+'/index.html');await W(page,300);await page.evaluate(([t,w])=>{localStorage.clear();if(t)localStorage.setItem('trace:testToday',t);if(w)localStorage.setItem('trace:wide','1');},[jour||'',!mobile]);
    await page.evaluate(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));await page.reload();await W(page,800);
    await page.fill('#loginEmail',U.email);await page.fill('#loginPwd','Test-2026!');await page.click('#loginGo');await W(page,2600);
    await page.waitForFunction(()=>window.TRACE&&window.TRACE.espace&&window.TRACE.espace.state().loaded,null,{timeout:20000}).catch(()=>{});await W(page,300);
    P.T=(f,a)=>page.evaluate(f,a);P.w=ms=>W(page,ms);P.noTuto=()=>page.evaluate(()=>{try{window.TRACE.tuto.close(null);}catch(e){}});await P.noTuto();
    P.txt=()=>page.evaluate(()=>(document.getElementById('homeBody')||document.body).innerText.replace(/\s+/g,' '));
    P.mod=async id=>{await page.evaluate(id=>{const T=window.TRACE;if(T.state.screen!=='home'){T.showScreen('home');}document.getElementById(id).click();},id);await W(page,500);await P.noTuto();};
    P.clic=async(sel,ms)=>{await page.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error('absent : '+s+' · '+(document.getElementById('homeBody')||document.body).innerText.replace(/\s+/g,' ').slice(0,300));e.click();},sel);await W(page,ms||400);await P.noTuto();};
    P.champ=async(sel,v)=>{await page.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw new Error('absent : '+s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},[sel,v]);await W(page,250);};
    P.site=async(id,tab)=>{await page.evaluate(async([id,tab])=>{await window.TRACE.openSiteFromHome(id);},[id,tab]);await page.waitForFunction(id=>window.TRACE.state.screen==='site'&&window.TRACE.state.siteId===id,id,{timeout:15000}).catch(()=>{});await W(page,900);await P.noTuto();if(tab){await page.evaluate(t=>{const T=window.TRACE;T.showScreen('site');T.state.tab=t;T.renderAll();},tab);await W(page,500);await P.noTuto();}};
    P.fin=()=>P.ctx.close();return P;}
  /* un vrai plan (deux branches) dessiné dans le Concepteur, servi pour les chantiers fictifs */
  async function plan(lignes){const ctx=await browser.newContext({viewport:{width:900,height:900}});const pg=await ctx.newPage();
    await ctx.route(u=>u.href.startsWith(SB),r=>r.fulfill({status:200,contentType:'application/json',headers:CORS,body:'[]'}));
    await pg.goto(BASE+'/traceur.html');await W(pg,500);await pg.evaluate(()=>{localStorage.clear();});await pg.reload();await W(pg,600);
    await pg.evaluate(L=>{const S=window.MAQ.state;S.supplier='AXIOM';S.lines=L;S.seq=L.length+1;window.MAQ.setMode('select');window.MAQ.rebuild();},lignes||[{id:'L1',name:'Feeder fictif',dn:100,bar:12,pts:[[10,50],[130,50]],specials:[],parent:null}]);
    await pg.click('#bSave');await W(pg,250);await pg.fill('#svName','Plan fictif');await pg.click('#svOk');await W(pg,600);await pg.click('#svGo');await W(pg,1600);
    const NET=await pg.evaluate(()=>{const T=window.TRACE;return JSON.parse(JSON.stringify(T.sites[T.state.siteId]));});await ctx.close();return NET;}
  const chantier=(NET,id,name,fiche,extra)=>{const d=Object.assign({},JSON.parse(JSON.stringify(NET)),{id,name,fiche:Object.assign({horaires:'7 h 30 – 16 h 30'},fiche),sent:true},extra||{});delete d.handoff;SITE[id]={id,name,supplier:'AXIOM',data:d,updated_at:'2026-10-20T08:00:00Z'};return SITE[id];};
  const fin=async C=>{await browser.close();C.console=logs.length===0;if(logs.length)console.log('console :',logs.slice(0,8));console.log('RÉSULTATS',J(C));const ko=Object.entries(C).filter(([,v])=>!v).map(([k])=>k);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');process.exit(ko.length?1:0);};
  return {reseau,browser,REG,PEOPLE,PTS,PLAN,SITE,SETTINGS,PROFILES,logs,calls,open,plan,chantier,fin};}
