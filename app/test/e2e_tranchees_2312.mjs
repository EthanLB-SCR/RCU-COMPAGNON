// e2e_tranchees_2312.mjs — 23/12/2026 (Ethan, Word du 23/12, lignes 6 à 8 et V7b). Serveur simulé, chantier, terrassiers et signataires FICTIFS.
//  u1  adresse de la tranchée (début / milieu / fin) mise en une ligne : même rue → « n° 2 à 40 » ; deux rues → « A → B » ; rien → vide
//  r1  réception par un SOUDEUR au téléphone : deux terrassiers sur le chantier → il faut dire lequel ; signataire en un toucher ; adresse lue sur la carte, rien à écrire ; plus d'« équipe »
//  r2  « Un autre » terrassier et un nouveau signataire → gardés dans la liste ; la fois d'après, un toucher
//  r3  PV de RÉCEPTION SEULE sur une tranchée pas livrée : pas de partie « Livraison », logo du bon terrassier, adresse en lien, schéma, ni repères PK ni équipe
//  r4  registre : schéma + adresse par ligne, colonne terrassier, registre d'un seul terrassier ; aucun PK
//  r5  réserve jamais levée : la fenêtre de livraison le dit, livrée → plus « en réserve » (compteur 0, filtre), trace gardée carte / registre / PV complet
//  r6  le soudeur ne livre pas, ne supprime pas une tranchée signée, ne change pas l'en-tête ; le chef, si
//  r7  réception SANS réseau : adresse absente, position gardée ; au retour du réseau elle se remplit toute seule et part au serveur
//  r8  ancien chantier (un seul terrassier, ancien format) : lu tel quel, PV avec son logo
import { serveur, compte, J, adresseFictive } from './_srv2312.mjs';
const BASE=process.env.BASE||'http://localhost:8765';const C={};
const CH=compte(6,'Chloe','TESTCHEF','chef',{secteur:'ouest'}),SO=compte(7,'Sam','TESTSOUDEUR','soudeur',{secteur:'ouest'});
const S=await serveur({BASE,users:[CH,SO],jour:'2026-11-10'});
const NET=await S.plan([{id:'L1',name:'Feeder fictif',dn:100,bar:12,pts:[[10,50],[210,50],[210,160],[420,190]],specials:[],parent:null},{id:'L2',name:'Antenne école',dn:65,bar:12,pts:[[110,50],[110,150]],specials:[],parent:'L1'}]);
NET.geo={crs:'EPSG:2154',aff:{a:1,b:0,c:0,d:-1,e:352000,f:6789000}};
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const CFG={id:'TRNCFG-S_A',type:'tranchee_cfg',chantier:'Réseau de chaleur fictif',moa:'Client Exemple',logos:{client:{id:'c',nom:'client',data:PIX+'#client'}},tps:[{id:'tpa',nom:'TP Nord Exemple',logo:{id:'a',nom:'nord',data:PIX+'#nord'},noms:['Paul Testeur','Jean Essai']},{id:'tpb',nom:'Terra Sud Exemple',logo:{id:'b',nom:'sud',data:PIX+'#sud'},noms:['Luc Fictif']}],at:'2026-11-01T08:00:00Z',upd:'2026-11-01T08:00:00Z'};
S.chantier(NET,'S_A','Chantier fictif A',{ville:'Villefictive',secteur:'ouest',chef:CH.email},{qse:{docs:[CFG]}});
S.chantier(NET,'S_B','Chantier fictif B',{ville:'Villefictive',secteur:'ouest',chef:CH.email},{qse:{docs:[{id:'TRNCFG-S_B',type:'tranchee_cfg',tp:'TP Ancien Exemple',tpNoms:['Rémi Vieux'],logos:{tp:{id:'v',nom:'ancien',data:PIX+'#ancien'}},at:'2026-10-01T08:00:00Z'},
  {id:'TRN-old',type:'tranchee',num:1,title:'Tranchée n° 1',tr:[{line:'L1',m0:20,m1:60}],len:40,nom:'Feeder fictif · PK 20 → 60',rep:'Feeder fictif · PK 20 → 60 (40 m)',adresse:'Rue écrite à la main',equipe:'Équipe 2',tp:{org:'TP Ancien Exemple'},rec:{at:'2026-10-02',items:[{k:'secu',lab:'Tranchée sécurisée',e:'C',r:''}]},liv:null,sigs:[{name:'Rémi Vieux',org:'TP Ancien Exemple',role:'tp',phase:'rec',at:'2026-10-02T09:00:00Z',img:''},{name:'Chloe TESTCHEF',org:'SCR',role:'scr',phase:'rec',at:'2026-10-02T09:01:00Z',img:''}],at:'2026-10-02T09:00:00Z'}]}});
S.PLAN['2026-W46']={week:'2026-W46',data:{aff:{[SO.email]:{'2026-11-10':['S_A']},[CH.email]:{'2026-11-10':['S_A']}}},updated_at:'2026-11-06T08:00:00Z'};
let RESEAU=true;const geo=u=>{if(!/geocodage\/reverse/.test(u))return null;return RESEAU?adresseFictive(u):{};};
const nu=h=>h.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<svg[\s\S]*?<\/svg>/g,' [schéma] ').replace(/<img[^>]*src="[^"]*#(\w+)"[^>]*>/g,' [logo $1] ').replace(/<[^>]+>/g,' ').replace(/&#39;/g,"'").replace(/\s+/g,' ');
const signe=async(P,id)=>{await P.T(id=>document.getElementById(id).scrollIntoView({block:'center'}),id);await P.w(150);const b=await P.T(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left,r.top,r.width,r.height];},id);await P.page.mouse.move(b[0]+b[2]*.2,b[1]+b[3]*.6);await P.page.mouse.down();await P.page.mouse.move(b[0]+b[2]*.5,b[1]+b[3]*.3,{steps:5});await P.page.mouse.move(b[0]+b[2]*.8,b[1]+b[3]*.7,{steps:5});await P.page.mouse.up();await P.w(100);};
const m$=(P,s)=>P.T(s=>{const e=document.querySelector('#modal '+s);if(!e)throw new Error('absent : '+s);e.click();},s).then(()=>P.w(250));
const avis=P=>P.T(()=>{const w=document.querySelector('#modal #trn-warn');return w&&!w.hidden?w.textContent:'';});
const docs=P=>P.T(()=>window.TRACE.tranchees.docs());const cfgSrv=()=>S.SITE.S_A.data.qse.docs.find(d=>d.type==='tranchee_cfg');
let P=await S.open(SO,{width:390,height:844},true,{geo});await P.site('S_A','tranchees');
// u1
const u=await P.T(()=>{const A=window.TRACE.tranchees.adresse;const p=(n,s,c)=>({type:'housenumber',housenumber:String(n),street:s,city:c||'Villefictive'});return [A(p(40,'Rue des Lilas'),null,p(2,'Rue des Lilas')),A(p(3,'Rue A'),null,p(9,'Avenue B')),A(null,p(7,'Rue C'),null),A(null,null,null),A({type:'municipality',name:'Villefictive',city:'Villefictive'},null,null)];});
console.log('u1)',J(u));C.u1=J(u)===J(['Rue des Lilas (n° 2 à 40), Villefictive','3 Rue A → 9 Avenue B, Villefictive','Rue C (n° 7), Villefictive','','Villefictive']);
// r1
const r1={neuf:await P.T(()=>!!document.querySelector('[data-trn="new"]')),liv:await P.T(()=>!!document.querySelector('[data-trn="liv"]'))};
await P.T(()=>window.TRACE.tranchees.creer([{line:'L1',m0:20,m1:85}]));await P.w(900);
r1.form=await P.T(()=>{const m=document.querySelector('#modal .trn-form');return {q:/Quel terrassier te remet cette tranchée/.test(m.textContent),tps:[...m.querySelectorAll('[data-tpb]')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')),adr:(m.querySelector('#trn-oua b')||{}).textContent,lien:(m.querySelector('#trn-oua a')||{}).href||'',map:!!m.querySelector('.trn-map image'),eq:!!m.querySelector('#trn-eq'),champAdr:!!m.querySelector('#trn-adr'),pk:/PK/.test(m.textContent),dep:document.documentElement.scrollWidth<=innerWidth+1};});
await m$(P,'#trn-all');await signe(P,'trn-pad-scr');await m$(P,'#trn-save');r1.avis=await avis(P);await m$(P,'[data-tpb="tpb"]');r1.noms=await P.T(()=>[...document.querySelectorAll('#trn-nch [data-nom]')].map(b=>b.textContent));await m$(P,'[data-tpb="tpa"]');r1.noms2=await P.T(()=>[...document.querySelectorAll('#trn-nch [data-nom]')].map(b=>b.textContent));
await m$(P,'#trn-nch [data-nom="Paul Testeur"]');r1.nom=await P.T(()=>document.getElementById('trn-tpname').value);await signe(P,'trn-pad-tp');await m$(P,'#trn-save');await P.w(700);
const d1=(await docs(P))[0];r1.doc=d1&&{tp:d1.tp,adr:d1.adresse,auto:d1.adrAuto,lieu:!!d1.lieu,eq:d1.equipe,sigs:d1.sigs.map(s=>s.role+':'+s.name+':'+s.org)};console.log('r1)',J(r1));
C.r1=r1.neuf&&!r1.liv&&r1.form.q&&J(r1.form.tps)===J(['TP Nord Exemple','Terra Sud Exemple','＋ Un autre'])&&/^Rue des Essais \(n° \d+/.test(r1.form.adr)&&/google\.com\/maps\/search\/\?api=1&query=48\.\d+,-1\.\d+/.test(r1.form.lien)&&r1.form.map&&!r1.form.eq&&!r1.form.champAdr&&!r1.form.pk&&r1.form.dep&&/Choisis le terrassier/.test(r1.avis)&&J(r1.noms)===J(['Luc Fictif'])&&J(r1.noms2)===J(['Paul Testeur','Jean Essai'])&&r1.nom==='Paul Testeur'
  &&!!d1&&d1.tp.id==='tpa'&&d1.tp.org==='TP Nord Exemple'&&/Rue des Essais/.test(d1.adresse)&&d1.adrAuto===true&&!d1.equipe&&d1.sigs.some(s=>s.role==='tp'&&s.name==='Paul Testeur'&&s.org==='TP Nord Exemple');
// r2
await P.T(()=>window.TRACE.tranchees.creer([{line:'L2',m0:5,m1:60}]));await P.w(700);await m$(P,'[data-tpb="__new"]');await P.page.fill('#modal #trn-tporg','Troisième TP Exemple');await m$(P,'#trn-all');await P.page.fill('#modal #trn-tpname','Noé Nouveau');await signe(P,'trn-pad-tp');await signe(P,'trn-pad-scr');await m$(P,'#trn-save');await P.w(900);
const r2={tps:(await P.T(()=>window.TRACE.tranchees.tps())).map(t=>t.nom+':'+t.noms.join('/')),d2:(await docs(P)).find(d=>d.num===2).tp,ancien:(cfgSrv()||{}).tp};
await P.T(()=>window.TRACE.tranchees.creer([{line:'L1',m0:260,m1:320}]));await P.w(500);await P.T(()=>{const b=[...document.querySelectorAll('[data-tpb]')].find(x=>/Troisième/.test(x.textContent));b.click();});await P.w(150);r2.un=await P.T(()=>[...document.querySelectorAll('#trn-nch [data-nom]')].map(b=>b.textContent));await m$(P,'[data-close]');
console.log('r2)',J(r2));C.r2=J(r2.tps)===J(['TP Nord Exemple:Paul Testeur/Jean Essai','Terra Sud Exemple:Luc Fictif','Troisième TP Exemple:Noé Nouveau'])&&r2.d2.org==='Troisième TP Exemple'&&!!r2.d2.id&&J(r2.un)===J(['Noé Nouveau'])&&r2.ancien==='TP Nord Exemple';
// r3 : fenêtre du PV et PV de réception seule
await P.T(id=>document.querySelector('.trn-card[data-trnid="'+id+'"] [data-trn="pv"]').click(),d1.id);await P.w(300);const r3={modes:await P.T(()=>[...document.querySelectorAll('#modal [data-pvp]')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':'')))};
const [pop]=await Promise.all([P.page.waitForEvent('popup',{timeout:8000}),m$(P,'#trn-pvgo')]);await pop.waitForTimeout(600);const h3=await pop.content();await pop.close();const t3=nu(h3);
r3.t=t3.slice(0,520);console.log('r3)',J(r3));C.r3=J(r3.modes)===J(['📥 Réception seule*','📥 📦 Réception + livraison'])&&/Procès-verbal de réception de tranchée/i.test(t3)&&!/Livraison de la tranchée/i.test(t3)&&/\[logo client\]/.test(t3)&&/\[logo nord\]/.test(t3)&&!/\[logo sud\]/.test(t3)&&/Adresse : Rue des Essais/.test(t3)&&/google\.com\/maps/.test(h3)&&/\[schéma\]/.test(t3)&&!/PK |Repères|Équipe concernée/.test(t3);
await P.fin();
// r5 + r6 : le chef
P=await S.open(CH,{width:1366,height:900},false,{geo});await P.site('S_A','tranchees');
await P.T(()=>{const it=nc=>[{k:'secu',lab:'Tranchée sécurisée',e:'C',r:''},{k:'larg',lab:'Largeur conforme',e:nc?'NC':'C',r:nc?'0,60 m au lieu de 0,80 m':''}];const sg=(r,n)=>({name:n,org:r==='tp'?'Terra Sud Exemple':'SCR',role:r,phase:'rec',at:'2026-11-04T10:00:00Z',img:''});window.TRACE.tranchees.poser([{line:'L1',m0:330,m1:380}],{tp:{id:'tpb',org:'Terra Sud Exemple'},rec:{at:'2026-11-04',items:it(true)},sigs:[sg('tp','Luc Fictif'),sg('scr','Chloe TESTCHEF')]});});await P.w(900);
const id3=(await docs(P)).find(d=>d.num===3).id;const r5={avant:await P.T(id=>({e:window.TRACE.tranchees.etat(id),res:window.TRACE.tranchees.stats().res}),id3)};
await P.T(id=>document.querySelector('.trn-card[data-trnid="'+id+'"] [data-trn="liv"]').click(),id3);await P.w(400);r5.dit=await P.T(()=>(document.querySelector('#modal .trn-reste')||{}).textContent||'');await m$(P,'#trn-all');await m$(P,'#trn-nch [data-nom="Luc Fictif"]');await signe(P,'trn-pad-tp');await signe(P,'trn-pad-scr');await m$(P,'#trn-save');await P.w(700);
r5.apres=await P.T(id=>({e:window.TRACE.tranchees.etat(id),res:window.TRACE.tranchees.stats().res,carte:document.querySelector('.trn-card[data-trnid="'+id+'"]').innerText.replace(/\s+/g,' '),filtre:!!document.querySelector('[data-trn="filt"][data-v="res"]')}),id3);
const reg=nu(await P.T(()=>window.TRACE.tranchees.registre()));const regS=nu(await P.T(()=>window.TRACE.tranchees.registre('Terra Sud Exemple')));const pvC=nu(await P.T(id=>window.TRACE.tranchees.pv(id),id3));
r5.reg=(reg.match(/livrée malgré 1 réserve[^✓]{0,80}/)||[''])[0];r5.pv=(pvC.match(/Livrée malgré[^.]*\./)||[''])[0];console.log('r5)',J(r5));
C.r5=r5.avant.e.k==='reserves'&&r5.avant.res===1&&/1 réserve de la réception jamais levée/.test(r5.dit)&&/Tu peux livrer quand même/.test(r5.dit)&&r5.apres.e.k==='livree'&&r5.apres.e.nc===0&&r5.apres.e.malgre===1&&r5.apres.res===0&&!r5.apres.filtre&&/livrée malgré 1 réserve/.test(r5.apres.carte)&&!/Lever les réserves/.test(r5.apres.carte)&&/Largeur conforme : 0,60 m/.test(r5.reg)&&/Largeur conforme \(0,60 m/.test(r5.pv);
// r4
console.log('r4)',(reg.match(/T1 .{0,260}/)||[''])[0]);C.r4=(reg.match(/\[schéma\]/g)||[]).length===3&&/N° Où Terrassier/.test(reg)&&/T1 \[schéma\] Rue des Essais/.test(reg)&&!/PK |Repères/.test(reg)&&(regS.match(/\[schéma\]/g)||[]).length===1&&!/TP Nord Exemple/.test(regS)&&/Terra Sud Exemple/.test(regS)&&/Réserves à lever 0/.test(reg);
// r6
const r6={set:await P.T(()=>!!document.querySelector('.trn-set input:not([disabled])'))};await P.T(id=>document.querySelector('.trn-card[data-trnid="'+id+'"] [data-trn="menu"]').click(),d1.id);await P.w(250);r6.del=await P.T(()=>!!document.querySelector('#modal [data-m="del"]'));await m$(P,'[data-close]');await P.w(1200);await P.fin();
P=await S.open(SO,{width:390,height:844},true,{geo});await P.site('S_A','tranchees');r6.sou=await P.T(id=>{document.querySelector('.trn-card[data-trnid="'+id+'"] [data-trn="menu"]').click();return {set:!!document.querySelector('.trn-set input:not([disabled])'),liv:!!document.querySelector('[data-trn="liv"]'),del:!!document.querySelector('#modal [data-m="del"]'),lev:!!document.querySelector('[data-trn="new"]')};},d1.id);await m$(P,'[data-close]');
console.log('r6)',J(r6));C.r6=r6.set&&r6.del&&!r6.sou.set&&!r6.sou.liv&&!r6.sou.del&&r6.sou.lev;
// r7 : sans réseau
RESEAU=false;await P.T(()=>window.TRACE.tranchees.creer([{line:'L1',m0:200,m1:230}]));await P.w(900);const r7={dit:await P.T(()=>document.querySelector('#modal #trn-oua').textContent)};await m$(P,'[data-tpb="tpa"]');await m$(P,'#trn-all');await signe(P,'trn-pad-scr');await m$(P,'#trn-save');await m$(P,'#trn-save');await P.w(600);
const d4=(await docs(P)).find(d=>d.num===4);r7.sans={adr:d4.adresse,lieu:!!d4.lieu};RESEAU=true;await P.T(()=>window.TRACE.renderAll());await P.w(2200);const d5=(await docs(P)).find(d=>d.num===4);r7.avec=d5.adresse;const srv5=S.SITE.S_A.data.qse.docs.find(d=>d.id===d4.id);r7.srv=srv5&&srv5.adresse;
console.log('r7)',J(r7));C.r7=/Position gardée/.test(r7.dit)&&!r7.sans.adr&&r7.sans.lieu&&/Rue des Essais/.test(r7.avec)&&r7.srv===r7.avec;await P.fin();
// r8 : ancien format
P=await S.open(CH,{width:1366,height:900},false,{geo});await P.site('S_B','tranchees');const h8=nu(await P.T(()=>window.TRACE.tranchees.pv('TRN-old')));const r8={tps:await P.T(()=>window.TRACE.tranchees.tps().map(t=>t.nom+'/'+t.noms.join())),adr:await P.T(()=>document.querySelector('.trn-card .trn-ti b').textContent)};
console.log('r8)',J(r8),h8.slice(0,300));C.r8=J(r8.tps)===J(['TP Ancien Exemple/Rémi Vieux'])&&r8.adr==='Rue écrite à la main'&&/\[logo ancien\]/.test(h8)&&/Rue écrite à la main/.test(h8);await P.fin();
await S.fin(C);
