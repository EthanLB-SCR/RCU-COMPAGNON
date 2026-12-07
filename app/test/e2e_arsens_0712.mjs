// e2e_arsens_0712.mjs — 07/12/2026 soir (Ethan, Word v2 L26 : « sur Saint-Lô Zone Bleue, l'aller est à droite en sortie de chaufferie et c'est en rouge » ;
// « revois la définition ; un avertissement : outil d'aide, le plan d'exé fait foi »). Le sens de l'eau se lit sur le réseau depuis la chaufferie : un départ de
// chaufferie dessiné comme une ANTENNE (té sur la ligne mère, fin à la chaufferie) n'est plus lu depuis sa ligne mère. Réseau FICTIF.
//   Feeder P (0 → 190 m, aller à droite du tracé) ; antenne A (té à 40 m sur P, descend à la chaufferie ; aller à GAUCHE du tracé = à DROITE en partant de la chaufferie) ;
//   antenne B (té à 140 m, aller à droite : juste) ; antenne D (té à 170 m, aller à gauche : vraie inversion)
//  s1  sans repère ni bout « Chaufferie » : règle d'avant (antenne lue depuis sa mère) → A et D signalées
//  s2  repère 🏭 posé à la chaufferie (bout de A) : A n'est plus signalée (lue depuis sa fin, côté chaufferie) ; P lue depuis le té de A ; B juste ; D toujours signalée
//  s3  fenêtre ⇄ de D : la règle (dos à la chaufferie, aller à droite), comment le sens est lu (« antenne : l'eau vient de sa ligne mère « Feeder fictif » »), l'avertissement
//      « Outil d'aide … le plan d'exécution fait foi » ; fiche d'une soudure de D : « il fait foi, Tracé n'est qu'une aide »
//  s4  sans repère, bout « Chaufferie » dessiné sur A : même lecture qu'avec le repère
//  s5  console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://localhost:8765';const C={};const J=x=>JSON.stringify(x);const errs=[];
const b=await chromium.launch();const page=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();page.on('pageerror',e=>errs.push(String(e).slice(0,200)));page.on('dialog',d=>d.accept().catch(()=>{}));
await page.route(/supabase\.co|geopf|open-meteo|geo\.api|tile\.openstreetmap|arcgis|nominatim/,r=>r.abort());
await page.goto(BASE+'/traceur.html');await page.waitForTimeout(600);await page.evaluate(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});await page.reload();await page.waitForTimeout(800);
await page.evaluate(()=>{const t=document.getElementById('tuto');if(t)t.remove();const S=window.MAQ.state;S.supplier='AXIOM';S.lines=[
  {id:'L1',name:'Feeder fictif',dn:100,bar:12,inv:true,pts:[[10,50],[200,50]],specials:[],parent:null},
  {id:'L2',name:'Départ chaufferie fictif',dn:100,bar:12,inv:false,pts:[[50,50],[50,130]],specials:[],parent:{line:'L1',m:40,side:1}},
  {id:'L3',name:'Antenne B fictive',dn:65,bar:12,inv:true,pts:[[150,50],[150,90]],specials:[],parent:{line:'L1',m:140,side:1}},
  {id:'L4',name:'Antenne D fictive',dn:65,bar:12,inv:false,pts:[[180,50],[180,90]],specials:[],parent:{line:'L1',m:170,side:1}}];S.seq=5;window.MAQ.setMode('select');window.MAQ.rebuild();});
await page.click('#bSave');await page.waitForTimeout(200);await page.fill('#svName','Sens de l eau fictif');await page.click('#svOk');await page.waitForTimeout(800);
await page.click('#svGo');await page.waitForTimeout(1200);
for(let k=0;k<40;k++){if(await page.evaluate(()=>!!(window.TRACE&&window.TRACE.lines&&Object.values(window.TRACE.lines).some(l=>l.name==='Antenne D fictive'))).catch(()=>false))break;await page.waitForTimeout(400);} /* sous charge, la remise traceur → appli peut prendre plus de 2 s */
await page.evaluate(()=>{try{window.TRACE.tuto.close(null);}catch(e){}});
const ids=await page.evaluate(()=>{const T=window.TRACE;T.state.userId='julien';T.renderAll();const by=n=>Object.values(T.lines).find(l=>l.name===n);const A=by('Départ chaufferie fictif');
  return {P:by('Feeder fictif').id,A:A.id,B:by('Antenne B fictive').id,D:by('Antenne D fictive').id,end:A.pts[A.pts.length-1]};});
const etat=()=>page.evaluate(ids=>{const T=window.TRACE;const r={};['P','A','B','D'].forEach(k=>{r[k]={inv:T.ar.inv(ids[k]),flow:T.ar.flow(ids[k])};});return r;},ids);
const s1=await etat();console.log('s1) sans repère :',J(s1));
C.s1=s1.A.inv===true&&s1.D.inv===true&&s1.B.inv===false&&s1.P.inv===false&&!s1.A.flow;
await page.evaluate(e=>window.TRACE.ar.chaufAt(e.x,e.y+4),ids.end);await page.waitForTimeout(800);
const s2=await etat();s2.halo=await page.evaluate(ids=>({A:document.querySelectorAll(`#net path.arHalo[data-l="${ids.A}"]`).length,D:document.querySelectorAll(`#net path.arHalo[data-l="${ids.D}"]`).length}),ids);
console.log('s2) repère à la chaufferie :',J(s2));
C.s2=s2.A.inv===false&&s2.A.flow&&s2.A.flow.rev===true&&s2.A.flow.how==='repere'&&s2.P.inv===false&&s2.P.flow.how==='remonte'&&s2.P.flow.mid===true&&s2.B.inv===false&&s2.B.flow.how==='antenne'&&s2.D.inv===true&&s2.halo.A===0&&s2.halo.D===1;
await page.evaluate(id=>window.TRACE.ar.open(id),ids.D);await page.waitForTimeout(400);
const s3=await page.evaluate(()=>{const m=document.getElementById('modal');return {txt:m?m.textContent.replace(/\s+/g,' '):'',avert:!!(m&&m.querySelector('[data-ar-avert]'))};});
await page.evaluate(()=>{const m=document.getElementById('modal');const x=m&&m.querySelector('[data-close]');if(x)x.click();});await page.waitForTimeout(200);
await page.evaluate(id=>window.TRACE.openJoint(id,'A',0),ids.D);await page.waitForTimeout(400);
s3.fiche=await page.evaluate(()=>{const b=document.querySelector('#sheet .arInvBox');return b?b.textContent:'';});
console.log('s3) fenêtre et fiche :',J({txt:s3.txt.slice(0,600),avert:s3.avert,fiche:s3.fiche}));
C.s3=s3.avert&&/dos à la chaufferie, dans le sens où part l'eau chaude, l'aller \(rouge\) est à droite/.test(s3.txt)&&/antenne : l'eau vient de sa ligne mère « Feeder fictif »/.test(s3.txt)&&/Outil d'aide .* Le plan d'exécution fait foi/.test(s3.txt)&&/il fait foi, Tracé n'est qu'une aide/.test(s3.fiche);
await page.evaluate(ids=>{const T=window.TRACE;const N=T.net;if(N.fiche)delete N.fiche.chauf;T.lines[ids.A].end='chaufferie';T.renderAll();},ids);await page.waitForTimeout(500);
const s4=await etat();console.log('s4) bout « Chaufferie » :',J(s4));
C.s4=s4.A.inv===false&&s4.A.flow&&s4.A.flow.how==='bout'&&s4.A.flow.rev===true&&s4.D.inv===true&&s4.B.inv===false&&s4.P.inv===false;
console.log('s5) console :',J(errs));C.s5=!errs.length;
await b.close();console.log('RÉSULTATS',J(C));const ko=Object.entries(C).filter(([,v])=>!v).map(([k])=>k);console.log(ko.length?'RESULTAT: ÉCHEC '+ko.join(' '):'RESULTAT: TOUT VERT');process.exit(ko.length?1:0);
