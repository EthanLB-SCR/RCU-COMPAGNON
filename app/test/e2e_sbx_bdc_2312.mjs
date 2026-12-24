// e2e_sbx_bdc_2312.mjs — 23/12/2026 : le BAC À SABLE ne laisse rien partir au serveur, bons de commande compris (serveur Supabase SIMULÉ, personnes fictives).
//  s1  un personnage de démo fait et envoie un bon → sur l'appareil seulement (avant : écrit au serveur, visible de tous)
//  s3  un vrai compte fait un bon → il part, comme avant · s4  un bon de démo repris en vrai part en entier · s5  « Retirer » efface bons et demandes de démo, garde les vrais
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';
const SB='https://pghftlepduvfazbiavhq.supabase.co';
const UID='11111111-2222-4333-8444-555555555555';const EMAIL='elebihan@scr-soudure.fr';
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const now=()=>Math.floor(Date.now()/1000);
let CUR={id:UID,email:EMAIL};const user=()=>({id:CUR.id,aud:'authenticated',role:'authenticated',email:CUR.email,email_confirmed_at:'2026-10-08T09:00:00Z',confirmed_at:'2026-10-08T09:00:00Z',last_sign_in_at:new Date().toISOString(),app_metadata:{provider:'email',providers:['email']},user_metadata:{},identities:[],created_at:'2026-10-08T09:00:00Z',updated_at:new Date().toISOString(),is_anonymous:false});
const session=()=>{const t=now();const jwt=b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({iss:SB+'/auth/v1',sub:CUR.id,aud:'authenticated',exp:t+3600,iat:t,email:CUR.email,role:'authenticated',session_id:'sess-'+CUR.id.slice(0,4)})+'.sig';
  return {access_token:jwt,token_type:'bearer',expires_in:3600,expires_at:t+3600,refresh_token:'rt-'+t,user:user()};};
const profile={id:UID,email:EMAIL,name:'Ethan LE BIHAN',role:'chef',active:true,poste:'resp_exploitation',admin:true,type:'salarie',rights:{},sites:null,prenom:'Ethan',nom:'LE BIHAN',created_at:'2026-10-08T09:00:00Z'};
const paul={id:'u-2',email:'paul.durand@scr-soudure.fr',name:'Paul DURAND',nom:'DURAND',prenom:'Paul',role:'soudeur',active:true,poste:'soudeur',admin:false,type:'salarie',rights:{},sites:null,created_at:'2026-10-08T09:30:00Z'};const profiles=[profile,paul];
const REAL={id:'site_real',name:'Réseau Lorient — réel',supplier:'LOGSTOR',serie:'S2',updated_at:'2026-10-08T10:00:00Z',data:{name:'Réseau Lorient — réel',lines:[{id:'L1',name:'Feeder',dn:100,bar:12,pts:[[10,50],[110,50]],specials:[],parent:null}],w:120,h:100,sheetType:'plain',source:'traceur'}};
const calls=[];const settings={};const REG={}; /* registre du serveur simulé */
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:900,height:940}});
await ctx.route(u=>u.href.startsWith(SB),async route=>{const req=route.request();const u=new URL(req.url());const p=u.pathname;const acc=req.headers()['accept']||'';calls.push(req.method()+' '+p+(u.search?u.search.slice(0,60):'')+' '+String(req.postData()||'').slice(0,400));
  const json=(o,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(o)});
  if(p==='/auth/v1/token'){let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}if(b.email){const pr=profiles.find(x=>x.email===String(b.email).toLowerCase());if(pr)CUR={id:pr.id,email:pr.email};}return json(session());}
  if(p==='/auth/v1/user')return json(user());
  if(p==='/auth/v1/logout')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'},body:''});
  if(p.startsWith('/auth/v1/'))return json({});
  if(p==='/rest/v1/profiles'){const m=/id=eq\.([^&]+)/.exec(u.search);const rows=m?profiles.filter(x=>x.id===decodeURIComponent(m[1])):profiles;return json(/object/.test(acc)?(rows[0]||null):rows);}
  if(p==='/rest/v1/app_settings'){const m=/key=eq\.([^&]+)/.exec(u.search);const k=m?decodeURIComponent(m[1]):'';const rows=settings[k]!==undefined?[{value:settings[k]}]:[];return json(/object/.test(acc)?(rows[0]||null):rows);}
  if(p==='/rest/v1/sites'&&req.method()==='GET'){const m=/id=eq\.([^&]+)/.exec(u.search);const rows=m?[REAL].filter(x=>x.id===decodeURIComponent(m[1])):[REAL];return json(/object/.test(acc)?(rows[0]||null):rows);}
  if(p==='/rest/v1/registre'){const m=/kind=in\.\(([^)]*)\)/.exec(decodeURIComponent(u.search));const K=m?m[1].split(',').map(x=>x.replace(/"/g,'')):null;const g=/updated_at=gt\.([^&]+)/.exec(u.search);const s=g?decodeURIComponent(g[1]):'';return json(Object.values(REG).filter(r=>(!K||K.includes(r.kind))&&(!s||r.updated_at>s)));}
  if(p.endsWith('/registre_set')){let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}const id=b.p_kind+'|'+b.p_id;const old=(REG[id]||{}).data||{};const d=b.p_mode==='replace'?b.p_patch:Object.assign({},old,b.p_patch);REG[id]={kind:b.p_kind,id:b.p_id,data:d,updated_at:new Date().toISOString()};return json(REG[id]);}
  if(p.startsWith('/rest/v1/rpc/')){let b={};try{b=JSON.parse(req.postData()||'{}');}catch(e){}const fn=p.slice('/rest/v1/rpc/'.length);if(fn==='admin_set_setting'){settings[b.p_key]=b.p_value;return json(null);}return json(null);}
  if(p.startsWith('/rest/v1/'))return json([]);
  return json([]);});
const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/realtime|websocket|Failed to fetch|net::ERR|404/i.test(m.text()))logs.push(m.text().slice(0,200));});
page.on('dialog',d=>d.accept().catch(()=>{}));
const C={};const wait=ms=>page.waitForTimeout(ms);
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
await page.clock.install({time:new Date(2026,9,9,8,30,0)}); /* vendredi 09/10/2026 */
await page.goto(BASE+'/index.html');await wait(600);await page.evaluate(()=>{localStorage.clear();});await page.reload();await wait(900);
await page.fill('#loginEmail',EMAIL);await page.fill('#loginPwd','Soudure-2026!');await page.click('#loginGo');await wait(1800);
const T=(f,a)=>page.evaluate(f,a);const noTuto=()=>T(()=>{try{window.TRACE.tuto.close(null);}catch(e){}});
const srv=k=>Object.values(REG).filter(r=>r.kind===k);const posts=k=>calls.filter(c=>/registre_set/.test(c)&&c.includes('"p_kind":"'+k+'"')).length;
await T(()=>document.getElementById('htAdmin').click());await page.waitForSelector('[data-av=sandbox]',{timeout:20000});await wait(200);await T(()=>document.querySelector('[data-av=sandbox]').click());await wait(200);
await T(()=>document.querySelector('[data-sbx=on]').click());await wait(1800);
const home=async()=>{await T(()=>{if(window.TRACE.state.screen==='site')window.TRACE.showScreen('home');document.getElementById('htHome').click();});await wait(400);};
const bons=async()=>{await T(()=>document.getElementById('htExpl').click());await wait(600);await noTuto();const l=page.locator('#homeBody [data-act="xgo"][data-v="cmd"]').first();await l.click({timeout:5000});await wait(600);await noTuto();};
const champ=async(s,v)=>{await T(([s,v])=>{const e=document.querySelector(s);if(!e)throw new Error('absent '+s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},[s,v]);await wait(200);};
const clic=async v=>{await T(v=>{const x=document.querySelector('#homeBody [data-act="cmd"][data-v="'+v+'"]');if(!x)throw new Error('absent '+v);x.click();},v);await wait(450);};
const faire=async(site,f)=>{await bons();await clic('new|');if(site)await champ('[data-cmdf=site]',site);await champ('[data-cmdf=fournisseur]',f);await champ('[data-cmdf=objet]','Nacelle');await champ('[data-cmdmt]','200');await clic('valider1|');await clic('envoyer|');await wait(900); /* 23/12 : remplir → valider → envoyer */
  return T(()=>{const L=window.TRACE.commandes.all().sort((a,b)=>String(b.at).localeCompare(String(a.at)));return {id:L[0].id,num:L[0].num,etat:L[0].etat,byId:L[0].byId,site:L[0].site};});};
// s1 : le chef de démo (Ethan L.) fait un bon sur le chantier de démo → il existe sur l'appareil, RIEN au serveur
await home();await page.selectOption('#homeAs','ethan');await wait(600);const b1=await faire('demo_caen','LOUEUR DE DEMO');const n1=posts('commande');
console.log('s1) bon du bac à sable :',JSON.stringify({b1,envois:n1,serveur:srv('commande').length}));C.s1=b1.etat==='envoyee'&&/^l:/.test(b1.byId)&&b1.site==='demo_caen'&&n1===0&&srv('commande').length===0;
// s2 : la demande de matériel de Karim (démo) et le bon qu'on en tire restent aussi sur l'appareil
await T(()=>{const R=window.TRACE.reg;const at=new Date().toISOString();R.set('magdem','dm_demo',{byKey:'l:karim',byName:'Karim B.',at,statut:'envoyee',circuit:'achat',lignes:[{label:'Disques 125',qte:3,unite:'u'}],imputation:{type:'chantier',id:'demo_caen',label:'Démo'},histo:[{at,by:'Karim B.',statut:'envoyee'}]},{local:true});});
// s3 : le vrai compte fait un bon sur le vrai chantier → celui-là part au serveur
await home();await page.selectOption('#homeAs','__me');await wait(700);const b3=await faire('site_real','LOUEUR REEL');const n3=posts('commande');
console.log('s3) vrai bon :',JSON.stringify({b3,envois:n3,serveur:srv('commande').map(r=>r.id+':'+r.data.etat)}));C.s3=b3.etat==='envoyee'&&/@/.test(b3.byId)&&n3>0&&srv('commande').length===1&&srv('commande')[0].id===b3.id&&srv('commande')[0].data.etat==='envoyee'&&b3.num!==b1.num;
// s4 : le bon de démo repris en vrai (vraie personne, vrai chantier) part en ENTIER, pas en morceau
await T(n=>window.TRACE.commandes.set(n,{demo:null,byId:'elebihan@scr-soudure.fr',site:'site_real'}),b1.id);await wait(1200);const r4=(REG['commande|'+b1.id]||{}).data||{};
console.log('s4) devenu vrai :',JSON.stringify({f:r4.fournisseur,l:(r4.lignes||[]).length,etat:r4.etat}));C.s4=r4.fournisseur==='LOUEUR DE DEMO'&&(r4.lignes||[]).length===1&&r4.etat==='envoyee';
// s5 : « Retirer le bac à sable » : bons, demandes et notes de démo effacés de l'appareil ; le vrai bon reste
await T(()=>window.TRACE.commandes.set('BC-9999-01',{num:'BC-9999-01',etat:'brouillon',byId:'l:ethan',site:'demo_caen',lignes:[],at:new Date().toISOString()}));await wait(900);const avant=await T(()=>window.TRACE.commandes.all().length);
await T(()=>document.getElementById('htAdmin').click());await wait(600);await T(()=>document.querySelector('[data-av=sandbox]').click());await wait(200);await T(()=>document.querySelector('[data-sbx=off]').click());await wait(3500);
const f5=await T(async()=>{const R=window.TRACE.reg;try{await R.load(['commande','magdem']);}catch(e){}return {bons:window.TRACE.commandes.all().map(c=>c.num),dem:R.all('magdem').length};});
console.log('s5) retiré :',JSON.stringify({avant,...f5,serveur99:!!REG['commande|BC-9999-01']}));C.s5=avant===3&&!f5.bons.includes('BC-9999-01')&&f5.bons.includes(b3.num)&&f5.dem===0&&!REG['commande|BC-9999-01'];
C.console=logs.length===0;if(logs.length)console.log(logs.slice(0,6));
console.log(JSON.stringify(C));await browser.close();const ko=Object.entries(C).filter(([,v])=>!v).map(([k])=>k);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');process.exit(ko.length?1:0);
