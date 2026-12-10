// 21/10 (Ethan : « importation de chantiers commencés : déclarer en masse des tronçons posés sans traçabilité ») — ＋ → ✅ Déjà posé (reprise) → début / fin
// (ou « Jusqu'au bout » / « Toute la ligne ») → état (Manchonnées / Contrôlées / Soudées), fils raccordés au choix, note → les soudures « à souder » de l'aller et du
// retour passent à cet état avec un événement « reprise » (sans photo, sans étape, sans événement « soudée » : rien dans la production du jour) ; celles déjà saisies
// ne bougent pas ; fiche : « Déclarée posée avant l'appli … sans traçabilité » + « ↶ Annuler cette déclaration » (celles saisies depuis sont gardées).
// Réseau FICTIF du traceur : L1 DN 100, 40 m + coude + 25 m (8 soudures par conduite).
// 09/12 soir (Ethan : « ça oublie quelques soudures ; pouvoir sélectionner plusieurs soudures ; les soudures déclarées n'ont pas le moussage fait ») :
// c4 manchonnée = 4/4 (moussage compris, aucune étape proposée) · c10 un toucher à 1 m d'une soudure se cale dessus (elle est comprise) · c11 soudures choisies une à une
// (pastilles) → « ✅ Déclarer les N soudures » → déclarées, « choisies une à une » dans la liste, annulables · c12 le PK d'une soudure = sa projection (un « m » faux n'oublie plus rien)
// c1 le ＋ : « Déjà posé » pour le chef, grisé pour le soudeur · c2 début PK 5 + « Jusqu'au bout » → fenêtre : 13 à déclarer, 1 déjà saisie · c3 déclarées
// Manchonnées + fils : 13 soudures, S-0001 (PK 0) et S-0003 (déjà soudée) intactes, événement reprise, pas d'événement « soudée », fils raccordés · c4 fiche : mention +
// annuler → tout revient (état, fils) · c5 annulation partielle : une soudure contrôlée depuis reste · c6 « Toute la ligne » (Soudées, sans fils) · c7 tronçon déjà
// saisi en entier → rien à déclarer · c8 téléphone 390 px · c9 console.
// 10/12 (Ethan : « deux choix : soudure finie ou manchon fini, par défaut soudure finie ; les fils vont avec le manchon » ; « S0057 dit déjà finie mais visuellement non ») :
// la fenêtre propose « Soudure finie » (défaut) / « Manchon fini (fils compris) », le nombre suit le choix ; une soudure déjà soudée peut passer manchon fini ;
// c13 une soudure ENTAMÉE (étape cochée, photo, mais « à souder ») se déclare, et l'annulation la remet comme avant (ce qui était saisi reste).
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';const SHOTS=process.env.SHOTS||null;
const browser=await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH||undefined});
const C={};const logs=[];
async function mk(vp,who){const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:1});const page=await ctx.newPage();
  page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/supabase|Failed to fetch|net::ERR|404|geopf|WebSocket/i.test(m.text()))logs.push(m.text().slice(0,200));});page.on('dialog',d=>d.accept().catch(()=>{}));
  await page.goto(BASE+'/traceur.html');await page.waitForTimeout(500);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(500);
  await page.evaluate(()=>{const S=window.MAQ.state;S.lines=[{id:'L1',name:'Rue Fictive',dn:100,bar:12,pts:[[10,50],[50,50],[50,75]],specials:[],parent:null}];S.seq=2;window.MAQ.setMode('select');window.MAQ.rebuild();});
  await page.click('#bSave');await page.waitForTimeout(200);await page.fill('#svName','Reprise test');await page.click('#svOk');await page.waitForTimeout(800);
  await page.click('#svGo');await page.waitForTimeout(1500);await page.selectOption('#roleSel',who);await page.waitForTimeout(300);await page.evaluate(()=>{window.TRACE.state.tab='plan';window.TRACE.renderAll();});await page.waitForTimeout(200);return {ctx,page};}
const shot=async(page,n)=>{if(SHOTS)await page.screenshot({path:`${SHOTS}/rp_${n}.png`});};
const st=page=>page.evaluate(()=>{const L=window.TRACE.state.lines.L1;const o={};['A','R'].forEach(c=>L.cond[c].joints.forEach(j=>{o[j.weldId]={s:j.status,w:j.wire,ev:(j.events||[]).map(e=>e.type).join('+')};}));return o;});
const tapAt=async(page,m)=>{await page.evaluate(m=>{const T=window.TRACE;const L=T.state.lines.L1;const e=L.cond.A.els.find(x=>m>=x.m0&&m<=x.m1);const pl=e.axis[0];const t=(m-e.m0)/Math.max(.001,e.m1-e.m0);const a=pl[0],b=pl[pl.length-1];T.rep.tap(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);},m);await page.waitForTimeout(250);};

// ── c1) soudeur : « Déjà posé » grisé ; chef : actif
let {ctx,page}=await mk({width:1366,height:860},'karim');
await page.click('#btnMenu');await page.waitForTimeout(200);await page.click('#btnPose');await page.waitForTimeout(250);const soud=await page.evaluate(()=>{const b=document.querySelector('#modal [data-pose-mode="reprise"]');return b?{dis:b.disabled}:null;});await ctx.close();
({ctx,page}=await mk({width:1366,height:860},'ethan'));
await page.click('#btnMenu');await page.waitForTimeout(200);await page.click('#btnPose');await page.waitForTimeout(250);const chef=await page.evaluate(()=>{const b=document.querySelector('#modal [data-pose-mode="reprise"]');return b?{dis:b.disabled,t:b.textContent.replace(/\s+/g,' ').trim()}:null;});
await shot(page,'1_menu');await page.click('#modal [data-pose-mode="reprise"]');await page.waitForTimeout(250);let bar=await page.evaluate(()=>(document.getElementById('slideBar')||{}).textContent||'');
console.log('c1) menu :',JSON.stringify({soud,chef,bar}));C.c1=!!soud&&soud.dis&&!!chef&&!chef.dis&&/Déjà posé/.test(chef.t)&&/touche le DÉBUT/.test(bar);
// ── c2) S-0003 déjà soudée (saisie du jour) ; début PK 5 puis « Jusqu'au bout de la ligne » → la fenêtre compte 13 à déclarer, 1 déjà saisie
await page.evaluate(()=>{const L=window.TRACE.state.lines.L1;const j=L.cond.A.joints.find(x=>x.weldId==='S-0003');j.status='soudee';j.events.push({type:'soudee',by:'karim',at:new Date(),data:{procede:'141+111'},photos:[]});});
const S0=await st(page);await tapAt(page,5);bar=await page.evaluate(()=>(document.getElementById('slideBar')||{}).textContent||'');
await page.click('#slideBar [data-rp="end"]');await page.waitForTimeout(300);const modal=await page.evaluate(()=>{const m=document.getElementById('modal');return m?m.textContent.replace(/[\s  ]+/g,' '):'';});await shot(page,'2_fenetre');
console.log('c2) fenêtre :',JSON.stringify({bar:bar.slice(0,120),modal:modal.slice(0,400)}));
const ch2=await page.evaluate(()=>[...document.querySelectorAll('#rpSt .rp-c')].map(b=>({v:b.dataset.v,on:b.getAttribute('aria-checked'),h:Math.round(b.getBoundingClientRect().height),t:b.textContent.trim()})));
console.log('c2) choix :',JSON.stringify(ch2));
C.c2=/début Rue Fictive · PK 5 m — touche la FIN/.test(bar)&&/PK 5 → 65[,\d]* m/.test(modal)&&/13 soudures passent en soudure finie, sans traçabilité/.test(modal)&&/1 déjà soudée \(ou à reprendre\) : ne bouge pas/.test(modal)&&/Déclarer 13 soudures/.test(modal)
  &&ch2.length===2&&ch2[0].v==='soudee'&&ch2[0].on==='true'&&ch2[1].v==='manchonnee'&&/Manchon fini \(fils compris\)/.test(ch2[1].t)&&ch2.every(x=>x.h>=48)&&!/Contrôlée/.test(modal);
// ── c3) « Manchonnées » + fils + note → déclarées
await page.click('#rpSt .rp-c[data-v="manchonnee"]');await page.waitForTimeout(100);const m3=await page.evaluate(()=>({p:document.getElementById('rpTxt').textContent.replace(/\s+/g,' '),g:document.getElementById('rpGo').textContent}));
await page.fill('#rpNote','posé par l\'entreprise précédente');await page.click('#rpGo');await page.waitForTimeout(400);
const S1=await st(page);const toast1=await page.evaluate(()=>(document.getElementById('toast')||{}).textContent||'');
const decl=await page.evaluate(()=>{const L=window.TRACE.state.lines.L1;const j=L.cond.A.joints.find(x=>x.weldId==='S-0004');const ev=j.events.find(e=>e.type==='reprise');return ev?{data:ev.data,photos:ev.photos.length,label:ev.label}:null;});
console.log('c3) déclarées :',JSON.stringify({m3,S1,toast1,decl}));
const ids=Object.keys(S1);const changed=ids.filter(k=>S1[k].s!==S0[k].s);
C.c3=/14 soudures passent en manchon fini/.test(m3.p)&&/Déclarer 14 soudures/.test(m3.g)&&changed.length===14&&S1['S-0001'].s==='a_souder'&&S1['S-0003'].s==='manchonnee'&&S1['S-0003'].ev==='soudee+reprise'&&changed.every(k=>S1[k].s==='manchonnee'&&/reprise$/.test(S1[k].ev)&&S1[k].w==='raccorde')
  &&!!decl&&decl.data.status==='manchonnee'&&decl.data.from==='a_souder'&&decl.data.fils===true&&/entreprise précédente/.test(decl.data.note)&&decl.photos===0&&/sans traçabilité/.test(decl.label)&&/14 soudures déclarées · manchon fini \(fils compris\) · sans traçabilité/.test(toast1);
// ── c4) fiche de S-0004 : mention + annuler → les 13 reviennent « à souder », fils « à raccorder »
await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;const k=L.cond.A.joints.findIndex(j=>j.weldId==='S-0004');T.openJoint('L1','A',k);});await page.waitForTimeout(400);
const fiche=await page.evaluate(()=>{const s=document.getElementById('sheet');return {txt:s.textContent.replace(/[\s  ]+/g,' '),btn:!!s.querySelector('[data-act="rep-cancel"]'),next:(s.querySelector('[data-gostep]')||{dataset:{}}).dataset.gostep||''};});await shot(page,'4_fiche'); /* manchonnée en reprise : prochaine étape = moussage (4), pas la soudure */
const ops=await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;const j=L.cond.A.joints.find(x=>x.weldId==='S-0004');return {ops:T.act.ops(j,L).length,rep:Object.values(j.steps||{}).filter(x=>x&&x.rep).length,by:(j.steps&&j.steps[1]||{}).by};}); /* étapes cochées d'office à l'ouverture : jamais de la production */
if(fiche.btn){await page.click('#sheet [data-act="rep-cancel"]');await page.waitForTimeout(400);}const S2=await st(page);
console.log('c4) fiche + annuler :',JSON.stringify({ops,next:fiche.next,fiche:fiche.txt.match(/✅ Déclarée[^↶]*/)?.[0]||fiche.txt.slice(0,200),btn:fiche.btn,back:Object.keys(S2).filter(k=>S2[k].s!==S0[k].s)}));
C.c4=fiche.next===''&&ops.ops===0&&ops.rep===4&&/reprise, sans traçabilité/.test(ops.by)&&/✅ Déclarée posée avant l'appli \(reprise du .* par Ethan L\.\) — sans traçabilité · 14 soudures dans cette déclaration/.test(fiche.txt)&&/Posée avant l'appli : manchon fini \(fils compris\)/.test(fiche.txt)&&/reviennent comme avant/.test(fiche.txt)&&fiche.btn
  &&ids.every(k=>S2[k].s===S0[k].s&&S2[k].w===S0[k].w&&S2[k].ev===S0[k].ev);
// ── c5) annulation partielle : déclarée à nouveau (hooks), S-0006 contrôlée depuis → annuler : S-0006 gardée, les autres reviennent
let o=await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;const n=T.rep.apply('L1',5,1e9,'soudee','');const j=L.cond.A.joints.find(x=>x.weldId==='S-0006');j.events.push({type:'controle',by:'ethan',at:new Date(),data:{result:'OK',mode:'Visuel'},photos:[]});
  const id=j.events.find(e=>e.type==='reprise').data.decl;const R=T.rep.cancel(id);return {n,R,s6:j.status,s7:L.cond.A.joints.find(x=>x.weldId==='S-0007').status};});
console.log('c5) annulation partielle :',JSON.stringify(o));C.c5=o.n===13&&o.R.n===12&&o.R.kept===1&&o.s6==='soudee'&&o.s7==='a_souder';
// ── c6) « Toute la ligne » (Soudées, sans fils) : tout ce qui est encore à souder sur la ligne ; S-0003 / S-0006 déjà saisies
await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);await tapAt(page,20);await page.click('#slideBar [data-rp="all"]');await page.waitForTimeout(300);
const modal6=await page.evaluate(()=>(document.getElementById('modal')||{}).textContent.replace(/[\s  ]+/g,' '));
await page.click('#rpSt .rp-c[data-v="manchonnee"]');const g6m=await page.evaluate(()=>document.getElementById('rpGo').textContent);await page.click('#rpSt .rp-c[data-v="soudee"]');const g6s=await page.evaluate(()=>document.getElementById('rpGo').textContent);
await page.click('#rpGo');await page.waitForTimeout(400);const S6=await st(page);
console.log('c6) toute la ligne :',JSON.stringify({m:modal6.slice(0,260),g6m,g6s,n:Object.values(S6).filter(x=>x.ev.endsWith('reprise')).length}));
C.c6=/Toute la ligne/.test(modal6)&&/14 soudures passent en soudure finie/.test(modal6)&&/2 déjà soudées \(ou à reprendre\) : ne bougent pas/.test(modal6)&&/Déclarer 16 soudures/.test(g6m)&&/Déclarer 14 soudures/.test(g6s)&&Object.keys(S6).filter(k=>S6[k].s==='soudee'&&S6[k].ev==='reprise'&&S6[k].w==='a_raccorder').length===14;
// ── c7) tout est déjà saisi → « Rien à déclarer »
await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);await tapAt(page,20);await page.click('#slideBar [data-rp="all"]');await page.waitForTimeout(300);
const m7=await page.evaluate(()=>{const g=document.getElementById('rpGo');return {p:(document.getElementById('rpTxt')||{}).textContent||'',dis:g?g.disabled:null};});
await page.click('#rpSt .rp-c[data-v="manchonnee"]');const g7=await page.evaluate(()=>{const g=document.getElementById('rpGo');return {t:g.textContent,dis:g.disabled};});await page.click('#rpGo');await page.waitForTimeout(400);
await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);await tapAt(page,20);await page.click('#slideBar [data-rp="all"]');await page.waitForTimeout(300);
const t7=await page.evaluate(()=>({toast:(document.getElementById('toast')||{}).textContent||'',modal:!!document.querySelector('#modal #rpGo')}));console.log('c7) rien à déclarer :',JSON.stringify({m7,g7,t7}));
C.c7=/Rien à déclarer en soudure finie : les 16 soudures sont déjà à ce stade/.test(m7.p)&&m7.dis===true&&/Déclarer 16 soudures/.test(g7.t)&&g7.dis===false&&/Rien à déclarer : les 16 soudures du tronçon sont déjà manchonnées \(ou à reprendre\)/.test(t7.toast)&&!t7.modal;
// ── c10) calage : toucher à PK 23,2 (la soudure est au PK 24) → début calé sur elle ; « Jusqu'au bout » : elle est comprise
await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;['A','R'].forEach(c=>L.cond[c].joints.forEach(j=>{j.status='a_souder';j.events=[];j.wire='a_raccorder';delete j.steps;}));L._jm=null;T.renderAll();});
const wpk=await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;return L.cond.A.joints.map((j,i)=>({id:j.weldId,m:j.m}));});
const w24=wpk.find(x=>Math.abs(x.m-24)<0.6)||wpk[2];
await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);await tapAt(page,(w24.m||24)-0.8);const bar10=await page.evaluate(()=>(document.getElementById('slideBar')||{}).textContent||'');const pose10=await page.evaluate(()=>JSON.parse(JSON.stringify(window.TRACE.rep.pose()||{})));
await page.click('#slideBar [data-rp="end"]');await page.waitForTimeout(300);await page.click('#rpGo');await page.waitForTimeout(400);const S10=await st(page);
console.log('c10) calage :',JSON.stringify({w24,pose10,bar:bar10.slice(0,90),s:S10[w24.id]}));
C.c10=!!pose10.a&&Math.abs(pose10.a.m-w24.m)<0.15&&pose10.a.weldId===w24.id&&S10[w24.id].s==='soudee';
// ── c11) soudures choisies une à une : deux de l'aller, une du retour → déclarées ; la liste dit « choisies une à une » ; ↶ annuler
await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;['A','R'].forEach(c=>L.cond[c].joints.forEach(j=>{j.status='a_souder';j.events=[];j.wire='a_raccorder';delete j.steps;}));T.renderAll();});
await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);
await page.evaluate(()=>{const T=window.TRACE;T.rep.tapWeld('L1','A',1);T.rep.tapWeld('L1','A',4);T.rep.tapWeld('L1','R',2);T.rep.tapWeld('L1','A',4);T.rep.tapWeld('L1','A',5);});await page.waitForTimeout(200);
const bar11=await page.evaluate(()=>(document.getElementById('slideBar')||{}).textContent||'');const ring=await page.evaluate(()=>document.querySelectorAll('#phG circle[stroke="#15924d"]').length);await shot(page,'11_choix');
await page.click('#slideBar [data-rp="sel"]');await page.waitForTimeout(300);const modal11=await page.evaluate(()=>(document.getElementById('modal')||{}).textContent.replace(/[\s  ]+/g,' '));
await page.click('#rpGo');await page.waitForTimeout(400);const S11=await st(page);const ids11=await page.evaluate(()=>{const L=window.TRACE.state.lines.L1;return [L.cond.A.joints[1].weldId,L.cond.A.joints[5].weldId,L.cond.R.joints[2].weldId,L.cond.A.joints[4].weldId];});
await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);await page.click('#slideBar [data-rp="list"]');await page.waitForTimeout(300);const list11=await page.evaluate(()=>(document.getElementById('modal')||{}).textContent.replace(/[\s  ]+/g,' '));
await page.evaluate(()=>{const b=document.querySelector('#modal [data-rpx]');if(b)b.click();});await page.waitForTimeout(400);const S11b=await st(page);await page.evaluate(()=>{try{window.TRACE.closeSheet&&0;}catch(e){}const x=document.querySelector('#slideBar [data-rp="cancel"]');if(x)x.click();});
console.log('c11) une à une :',JSON.stringify({bar:bar11.slice(0,140),ring,modal:modal11.slice(0,160),ids11,s:ids11.map(k=>S11[k].s),list:list11.slice(0,200),back:ids11.map(k=>S11b[k].s)}));
C.c11=/3 soudures choisies/.test(bar11)&&ring>=3&&/3 soudures choisies/.test(modal11)&&ids11.slice(0,3).every(k=>S11[k].s==='soudee')&&S11[ids11[3]].s==='a_souder'&&/choisies une à une · 3 soudures en soudure finie/.test(list11)&&ids11.every(k=>S11b[k].s==='a_souder');
// ── c12) un « m » faux sur une soudure (soudure ajoutée / coulissée) : le PK vient de sa position sur le plan → elle est comprise
const o12=await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;const j=L.cond.A.joints[3];const m0=j.m;j.m=undefined;L._jm=null;const R=T.rep.range('L1',m0-0.5,m0+0.5);j.m=m0;return {id:j.weldId,todo:R.todo};});
console.log('c12) PK projeté :',JSON.stringify(o12));C.c12=o12.todo.includes(o12.id);
// ── c13) cas S0057 : une soudure ENTAMÉE (étape 1 cochée + photo, encore « à souder ») se déclare ; ↶ annuler la remet comme avant, ce qui était saisi reste
const o13=await page.evaluate(()=>{const T=window.TRACE;const L=T.state.lines.L1;['A','R'].forEach(c=>L.cond[c].joints.forEach(j=>{j.status='a_souder';j.events=[];j.wire='a_raccorder';delete j.steps;j.photos=[];}));
  const j=L.cond.A.joints[2];j.steps={1:{done:true,by:'karim',at:new Date().toISOString()}};j.photos=[{id:'ph1',at:new Date().toISOString()}];j.events.push({type:'photo',by:'karim',at:new Date(),data:{},photos:[]});
  const R0=T.rep.range('L1',0,1e9,'soudee');const n=T.rep.apply('L1',0,1e9,'soudee','');const s1=j.status;const id=j.events.find(e=>e.type==='reprise').data.decl;const R=T.rep.cancel(id);
  return {id:j.weldId,inTodo:R0.todo.includes(j.weldId),R0n:R0.todo.length,n,s1,R,s2:j.status,steps:!!(j.steps&&j.steps[1]&&j.steps[1].done),ph:(j.photos||[]).length,ev:j.events.map(e=>e.type).join('+')};});
console.log('c13) soudure entamée :',JSON.stringify(o13));
C.c13=o13.inTodo&&o13.R0n===16&&o13.n===16&&o13.s1==='soudee'&&o13.R.n===16&&o13.R.kept===0&&o13.s2==='a_souder'&&o13.steps&&o13.ph===1&&o13.ev==='photo';
await ctx.close();
// ── c8) téléphone 390 : la barre et la fenêtre tiennent
({ctx,page}=await mk({width:390,height:844},'ethan'));await page.evaluate(()=>window.TRACE.rep.start());await page.waitForTimeout(150);await tapAt(page,5);
o=await page.evaluate(()=>{const b=document.getElementById('slideBar').getBoundingClientRect();return {l:Math.round(b.left),r:Math.round(b.right),w:window.innerWidth,sw:document.documentElement.scrollWidth};});
await page.click('#slideBar [data-rp="end"]');await page.waitForTimeout(300);const o2=await page.evaluate(()=>{const g=document.getElementById('rpGo');const r=g.getBoundingClientRect();return {h:Math.round(r.height),r:Math.round(r.right),sw:document.documentElement.scrollWidth};});await shot(page,'8_tel');
console.log('c8) téléphone :',JSON.stringify({o,o2}));C.c8=o.l>=0&&o.r<=o.w&&o.sw<=o.w+1&&o2.h>=40&&o2.r<=390&&o2.sw<=391;
await ctx.close();
console.log('erreurs console :',JSON.stringify(logs));C.c9=logs.length===0;
const ko=Object.entries(C).filter(([k,v])=>!v).map(([k])=>k);console.log(JSON.stringify(C));console.log(ko.length?'RESULTAT: KO '+ko.join(','):'RESULTAT: TOUT VERT');
await browser.close();
