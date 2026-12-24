// e2e_bdc_2312.mjs — 23/12/2026 : bons de commande refaits (Ethan, Word du 23/12, V4). Serveur Supabase SIMULÉ, fournisseurs et montants FICTIFS.
//  b1  numéro InitialesJJMMAA-00 (comme leur formulaire), le rang du jour monte · b2 le bon qui « n'existait plus » : supprimer puis refaire → il est dans la liste et vivant au
//      serveur ; un bon né supprimé avant le correctif réapparaît · b3 brouillon retrouvé dans « À finir » après un retour ; un bon resté vide ne laisse rien
//  b4  saisie au clavier (Tab) d'un bout à l'autre · b5 validé → PDF (n°, montant, devis, mentions légales), mail prérempli, .eml avec le PDF joint, envoyé à …
//  b6  ce qui manque est dit ; au-dessus du plafond → le bon valideur : jamais un responsable d'un autre secteur, N+1 et N+2 réglés suivis
//  b7  mentions légales réglées dans l'appli, sur le PDF · b8 plafonds réglés depuis les bons, gardés au serveur · b9 même numéro sur deux appareils → renuméroté à la validation
//  b10 même fournisseur : contact et mail repris · b11 l'auteur est prévenu quand son bon est validé ou refusé · b12 console propre
import { readFileSync } from 'node:fs';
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
const ctx=await browser.newContext({viewport:{width:1100,height:900},acceptDownloads:true});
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
const faire=async(site,f)=>{await bons();await clic('new|');if(site)await champ('[data-cmdf=site]',site);await champ('[data-cmdf=fournisseur]',f);await champ('[data-cmdl="0|designation"]','Nacelle');await champ('[data-cmdl="0|qte"]','2');await champ('[data-cmdl="0|pu"]','100');await clic('envoyer|');await wait(900);
  return T(()=>{const L=window.TRACE.commandes.all().sort((a,b)=>String(b.at).localeCompare(String(a.at)));return {num:L[0].num,etat:L[0].etat,byId:L[0].byId,site:L[0].site};});};

await home();await page.selectOption('#homeAs','__me').catch(()=>{});await wait(500);const J=x=>JSON.stringify(x);
const LST=()=>T(()=>Object.fromEntries([...document.querySelectorAll('#homeBody [data-bdcsec]')].map(s=>[s.dataset.bdcsec,[...s.querySelectorAll('.bdc-row')].map(r=>r.innerText.replace(/\s+/g,' ').trim())])));
const tous=()=>T(()=>window.TRACE.commandes.all().map(c=>({id:c.id,num:c.num,etat:c.etat,f:c.fournisseur||'',m:window.TRACE_BDC.total(c)})));
const taper=async L=>{for(const [s,v] of L){await page.click(s);await page.keyboard.press('Control+A');await page.keyboard.type(v,{delay:4});}await page.keyboard.press('Tab');await wait(250);};
const lirePdf=f=>{const s=readFileSync(f).toString('latin1');return [...s.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m=>m[1].replace(/\\([()\\])/g,'$1')).join('\n');};
const J2=new Date(2026,9,9);const PRE='ELB'+String(J2.getDate()).padStart(2,'0')+'1026-';
// b1 + b2
await bons();await clic('new|');const n1=await T(()=>document.querySelector('.bdc-tete h2').innerText.replace(/\s*\?$/,''));await page.selectOption('#bc-site','site_real');await taper([['#bc-fournisseur','PREMIER']]);await clic('back|');const l1=await LST();
await clic('open|'+(await tous())[0].id);await clic('del|');await wait(900);await clic('new|');const n2=await T(()=>document.querySelector('.bdc-tete h2').innerText.replace(/\s*\?$/,''));
await page.selectOption('#bc-site','site_real');await taper([['#bc-fournisseur','Loueur Exemple'],['#bc-mail','devis@loueur-exemple.fr'],['#bc-contact','Mme Exemple'],['#bc-refFournisseur','DEV-2610-034'],['#bc-objet','Location nacelle 12 m'],['#bc-montant','1 250,50']]);
await clic('valider1|');await wait(700);await clic('back|');const l2=await LST();const s2=srv('commande').filter(r=>!r.data.deleted).map(r=>[r.data.num,r.data.etat]);
REG['commande|BC-2612-01']={kind:'commande',id:'BC-2612-01',data:{num:'BC-2612-01',etat:'envoyee',fournisseur:'NE SUPPRIME',objet:'x',site:'site_real',lignes:[{designation:'x',qte:1,pu:10}],byId:'elebihan@scr-soudure.fr',by:'Ethan LE BIHAN',deleted:true,deletedAt:'2026-10-08T10:00:00.000Z',at:'2026-10-08T11:00:00.000Z'},updated_at:new Date(Date.now()+60000).toISOString()};await T(()=>window.TRACE.reg.reload('commande'));await wait(300);await bons();const l2b=await LST();
await T(()=>window.TRACE.commandes.set('BC-2612-01',{notes:'relu'}));await wait(900);const s2b=(REG['commande|BC-2612-01']||{}).data||{};
console.log('b1)',n1,n2,'b2)',J({l1,l2,s2,rev:(l2b.envoyes||[]).length,del:s2b.deleted}));C.b1=n1===PRE+'01'&&n2===PRE+'01';
C.b2=(l1.finir||[]).length===1&&/PREMIER/.test(l1.finir[0])&&(l2.envoyer||[]).length===1&&/Loueur Exemple/.test(l2.envoyer[0])&&J(s2)===J([[PRE+'01','validee']])&&(l2b.envoyes||[]).some(x=>/NE SUPPRIME/.test(x))&&!s2b.deleted;
// b3
await clic('new|');await clic('back|');const b3a=(await tous()).length;await clic('new|');const n3=await T(()=>document.querySelector('.bdc-tete h2').innerText.replace(/\s*\?$/,''));await taper([['#bc-objet','Disques à tronçonner']]);await clic('back|');const l3=await LST();
console.log('b3)',b3a,n3,J(l3.finir));C.b3=b3a===2&&n3===PRE+'02'&&(l3.finir||[]).length===1&&/Disques/.test(l3.finir[0]);
// b4 clavier
await clic('open|'+(await tous()).find(c=>c.num===PRE+'02').id);await page.focus('#bc-site');await page.selectOption('#bc-site','site_real');await wait(200);await page.focus('#bc-fournisseur');const tapes=['Quincaillerie Exemple','','','','Disques 125','89,90'];const vus=[];
for(const v of tapes){if(v)await page.keyboard.type(v,{delay:5});await page.keyboard.press('Tab');await wait(160);vus.push(await T(()=>document.activeElement&&(document.activeElement.id||document.activeElement.innerText||document.activeElement.tagName)));}
const c4=await T(n=>{const c=window.TRACE.commandes.all().find(x=>x.num===n);return [c.fournisseur,c.objet,window.TRACE_BDC.total(c)];},PRE+'02');console.log('b4)',J(vus),J(c4));C.b4=J(c4)===J(['Quincaillerie Exemple','Disques à tronçonnerDisques 125'.replace('Disques à tronçonner',''),89.9])||J(c4)===J(['Quincaillerie Exemple','Disques 125',89.9]);
// b7 mentions légales (avant l'envoi)
await clic('back|');await clic('open|'+(await tous()).find(c=>c.num===PRE+'01').id);await clic('mail|');await wait(900);const avert=await T(()=>/mentions légales/.test(document.querySelector('#modal .box').innerText));await page.click('#bm-legal');await wait(250);
await page.fill('#lg-t','SOCIETE EXEMPLE, SARL au capital de 1 000 € | 1 rue Fictive, 00000 Villefictive | SIRET 000 000 000 00000 | RCS Villefictive | TVA FR00000000000');await page.fill('#lg-f','compta@exemple.fr');await page.click('#lg-ok');await wait(1100);
const avert2=await T(()=>/mentions légales/.test(document.querySelector('#modal .box').innerText));C.b7=avert&&!avert2&&/SARL au capital/.test(((settings.entreprise||{}).bdc||{}).legal||'');
// b5 mail + PDF
const m5=await T(()=>({a:document.getElementById('bm-a').value,s:document.getElementById('bm-s').value,t:document.getElementById('bm-t').value,pj:document.querySelector('.bdc-pj').innerText}));
const [d1]=await Promise.all([page.waitForEvent('download',{timeout:8000}),page.click('#bm-eml')]);const eml=readFileSync(await d1.path()).toString('utf8');const pdf64=(eml.split('Content-Type: application/pdf')[1]||'').split('\r\n\r\n')[1]||'';const pdfOk=Buffer.from(pdf64.split('------')[0].replace(/\s/g,''),'base64').slice(0,5).toString();
await T(()=>{window.__mt='';document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="mailto:"]');if(a){window.__mt=a.href;e.preventDefault();}},true);});
const [d2]=await Promise.all([page.waitForEvent('download',{timeout:8000}),page.click('#bm-to')]);const tx=lirePdf(await d2.path());await wait(600);const mt=await T(()=>decodeURIComponent(window.__mt||window.__bdcMailto||''));await page.click('#bm-oui');await wait(500);
const c5=await T(n=>{const c=window.TRACE.commandes.all().find(x=>x.num===n);return [c.etat,c.envoyeA,!!c.envoyeLe];},PRE+'01');
console.log('b5)',J({m5:Object.assign({},m5,{t:m5.t.slice(0,170)}),d1:d1.suggestedFilename(),pdfOk,d2:d2.suggestedFilename(),c5,mt:mt.slice(0,120)}));console.log('   pdf :',tx.replace(/\n/g,' | ').slice(0,520));
C.b5=m5.a==='devis@loueur-exemple.fr'&&m5.s.includes(PRE+'01')&&/ci-joint notre bon de commande n° /.test(m5.t)&&/votre devis « DEV-2610-034 »/.test(m5.t)&&/^X-Unsent: 1/.test(eml)&&pdfOk==='%PDF-'&&/mailto:devis@loueur-exemple.fr\?subject=/.test(mt)&&/ci-joint/.test(mt)
  &&tx.includes(PRE+'01')&&/1 250,50/.test(tx)&&!/\?250/.test(tx)&&/DEV-2610-034/.test(tx)&&/SARL au capital/.test(tx)&&/compta@exemple\.fr/.test(tx)&&J(c5)===J(['envoyee','devis@loueur-exemple.fr',true]);
// b6 ce qui manque + valideur du bon secteur
const v6=await T(()=>{const B=window.TRACE_BDC;B.setPlaf(null);const P=[{id:'cond',poste:'conducteur',secteur:'ouest',active:true},{id:'exp_ouest',poste:'resp_exploitation',secteur:'ouest',active:true},{id:'sect_idf',poste:'resp_secteur',secteur:'idf',active:true},{id:'ope',poste:'resp_operations',secteur:'',active:true},{id:'dg',poste:'gerant',secteur:'',active:true},{id:'autre',poste:'conducteur',secteur:'ouest',active:true}];
  const c=m=>({byId:'cond',site:'s1',etat:'brouillon',lignes:[{qte:1,pu:m}]});const x=(o)=>Object.assign({people:P,chantiers:[{id:'s1',secteur:'ouest',conducteur:'cond'}],secteurDe:p=>p.secteur},o||{});const v=(m,o)=>(B.valideur(c(m),x(o))||{}).id;
  return {m8:v(8000),m20:v(20000),ch:B.chaine(c(1),x()).chaine.map(p=>p.id),n1:v(8000,{n1:id=>id==='cond'?'ope':''}),n2:B.chaine(c(1),x({n2:id=>id==='cond'?'dg':''})).chaine.map(p=>p.id),manque:B.manque({lignes:[]})};});
console.log('b6)',J(v6));C.b6=v6.m8==='exp_ouest'&&v6.m20==='ope'&&!v6.ch.includes('sect_idf')&&v6.n1==='ope'&&v6.n2[0]==='exp_ouest'&&v6.n2[1]==='dg'&&v6.manque.length===4;
// b8 plafonds
await clic('back|');await clic('plafonds|');await wait(200);await page.fill('[data-plaf="conducteur"]','6 500');await page.fill('[data-plaf="gerant"]','');await page.click('#pl-ok');await wait(600);const p8=(settings.bdc_plafonds||{}).p||{};console.log('b8)',J(p8));C.b8=p8.conducteur===6500&&p8.gerant===null&&p8.chef===1500;
// b9 numéro pris ailleurs · b10 même fournisseur
await clic('new|');const n9=await T(()=>document.querySelector('.bdc-tete h2').innerText.replace(/\s*\?$/,''));await page.selectOption('#bc-site','site_real');await taper([['#bc-fournisseur','loueur exemple']]);const c10=await T(()=>[document.getElementById('bc-mail').value,document.getElementById('bc-contact').value]);await taper([['#bc-objet','Groupe électrogène'],['#bc-montant','300']]);
await T(n=>window.TRACE.reg.set('commande','bc~autre',{num:n,etat:'validee',fournisseur:'PRIS AILLEURS',objet:'y',site:'site_real',by:'Autre',byId:'autre@x.fr',at:new Date().toISOString(),lignes:[{qte:1,pu:5}]}),n9);await wait(400);const dit=await T(()=>/renuméroté/.test(document.querySelector('.bdc-tete').innerText));await clic('valider1|');await wait(300);
const l9=(await tous()).filter(c=>[n9,PRE+'04',PRE+'05'].includes(c.num)).map(c=>c.num+' '+c.f+' '+c.etat).sort();console.log('b9)',n9,dit,J(l9),'b10)',J(c10));C.b9=dit&&l9.some(x=>x===n9+' PRIS AILLEURS validee')&&l9.some(x=>/loueur exemple validee/.test(x)&&!x.startsWith(n9));C.b10=J(c10)===J(['devis@loueur-exemple.fr','Mme Exemple']);
// b11 l'auteur est prévenu
await T(()=>{const me='elebihan@scr-soudure.fr';window.TRACE.reg.set('commande','bc~v',{num:'ELB081026-01',etat:'validee',fournisseur:'VALIDE PAR AUTRE',objet:'z',site:'site_real',by:'Ethan LE BIHAN',byId:me,at:new Date().toISOString(),lignes:[{qte:1,pu:9000}],val:{ok:true,par:'Le Directeur',le:new Date().toISOString()}});window.TRACE.reg.set('commande','bc~r',{num:'ELB081026-02',etat:'refusee',fournisseur:'REFUSE',objet:'z',site:'site_real',by:'Ethan LE BIHAN',byId:me,at:new Date().toISOString(),lignes:[{qte:1,pu:9000}],val:{ok:false,par:'Le Directeur',motif:'trop cher',le:new Date().toISOString()}});});
await home();await wait(700);const t11=await T(()=>document.getElementById('homeBody').innerText.replace(/\s+/g,' '));const a11=/ELB081026-01 validé : à envoyer/i.test(t11),r11=/ELB081026-02 refusé : à corriger/i.test(t11);console.log('b11)',a11,r11);C.b11=a11&&r11;
C.b12=logs.length===0;if(logs.length)console.log(logs.slice(0,5));
console.log(J(C));await browser.close();const ko=Object.entries(C).filter(([,v])=>!v).map(([k])=>k);console.log(ko.length?'RESULTAT: ECHEC '+ko.join(','):'RESULTAT: TOUT VERT');process.exit(ko.length?1:0);
