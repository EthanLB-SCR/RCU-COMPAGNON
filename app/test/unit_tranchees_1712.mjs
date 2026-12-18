// unit_tranchees_1712.mjs — 17/12/2026 soir — onglet Tranchées : états, jours ouverts, compteurs (mètres réunis ligne par ligne), avancement des soudures, PV.
// Données 100 % FICTIVES. Lancement : node test/unit_tranchees_1712.mjs
import {initTranchees,trnEtat,trnStats,trnWeldInfo,trnPVHTML,isTrnDoc,POINTS,trnDocs} from '../src/tranchees.js';
const C={};const J=x=>JSON.stringify(x);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d);};
const sig=(ph,role,name,at)=>({name,role,phase:ph,at:at||new Date().toISOString(),img:'data:image/png;base64,AAAA',org:role==='tp'?'TP Fictif':'SCR'});
const items=(ph,nc)=>POINTS[ph].map(p=>({k:p.k,lab:p.lab,e:nc&&nc.includes(p.k)?'NC':'C',r:nc&&nc.includes(p.k)?'réserve fictive':''}));
const W=[{weldId:'S1',j:{status:'manchonnee'}},{weldId:'S2',j:{status:'controlee',steps:{1:{done:true},2:{done:true}}}},{weldId:'S3',j:{status:'soudee',steps:{1:{done:true}}}},{weldId:'S4',j:{status:'a_reprendre'}},{weldId:'S5',j:{status:'a_souder'}}];
const N={id:'site_unit',name:'Chantier fictif unitaire',qse:{docs:[]}};
initTranchees({net:()=>N,lines:()=>({L1:{id:'L1',name:'Rue fictive'},L2:{id:'L2',name:'Antenne fictive'}}),lineLen:l=>l.id==='L1'?200:100,weldsInSpan:t=>t.line==='L1'?W:[],spanName:()=>'S1 → S5',trPath:()=>[],pathD:p=>'',posAt:()=>({x:0,y:0}),userName:()=>'Testeur',canAct:()=>true});

/* u1 : états successifs */
const d={id:'TRN-u1',type:'tranchee',num:1,tr:[{line:'L1',m0:0,m1:50}],len:50,rep:'Rue fictive · PK 0 → 50 (50 m)',sigs:[],rec:null,liv:null};
const st=[];st.push(trnEtat(d).k);
d.rec={at:ago(10),items:items('rec',['larg']),ph:[]};st.push(trnEtat(d).k);
d.sigs.push(sig('rec','tp','Paul Testeur'));st.push(trnEtat(d).k);
d.sigs.push(sig('rec','scr','Ethan Testeur'));st.push(trnEtat(d).k);const nc1=trnEtat(d).nc;
d.rec.items[1].fix={at:ago(8),r:'repris'};st.push(trnEtat(d).k);const open1=trnEtat(d).open;
d.liv={at:ago(2),items:items('liv',['manch']),ph:[]};d.sigs.push(sig('liv','scr','Ethan Testeur'));st.push(trnEtat(d).k);
d.sigs.push(sig('liv','tp','Paul Testeur'));st.push(trnEtat(d).k);const E7=trnEtat(d);
console.log('u1) états :',J({st,nc1,open1,E7}));
C.u1=J(st)===J(['vide','rec_sign','rec_sign','reserves','ouverte','liv_sign','livree'])&&nc1===1&&open1===10&&E7.open===8&&E7.ncL===1&&/réserves/.test(E7.lab);

/* u2 : compteurs — deux tranchées qui se chevauchent sur L1 (0→50 livrée, 40→80 ouverte) + une antenne à signer (pas comptée) */
N.qse.docs=[d,{id:'TRN-u2',type:'tranchee',num:2,tr:[{line:'L1',m0:40,m1:80}],len:40,sigs:[sig('rec','tp','A'),sig('rec','scr','B')],rec:{at:ago(20),items:items('rec')},liv:null},
  {id:'TRN-u3',type:'tranchee',num:3,tr:[{line:'L2',m0:0,m1:30}],len:30,sigs:[],rec:{at:ago(1),items:items('rec')},liv:null},{id:'TRN-del',type:'tranchee',num:4,deleted:true,tr:[{line:'L2',m0:0,m1:100}],sigs:[]},{id:'TRNCFG-x',type:'tranchee_cfg'},{id:'Q1',type:'pdf'}];
const K=trnStats(N);console.log('u2) compteurs :',J(K));
C.u2=K.n===3&&K.mRec===80&&K.mLiv===50&&K.mOpen===30&&K.total===300&&K.oldest===20&&K.sign===1&&K.res===0&&K.open===1&&K.livrees===1&&trnDocs(N).length===3;

/* u3 : avancement des soudures du tronçon (livraison) */
const I=trnWeldInfo([{line:'L1',m0:0,m1:50},{line:'L1',m0:0,m1:50}]);console.log('u3) soudures :',J(I));
C.u3=J(I)===J({n:5,soud:3,fils:2,manch:1,rep:1});

/* u4 : PV — titre, n°, signatures, livraison avec réserve, logos, échappement */
d.sigs.push(sig('lev','scr','Ethan Testeur'));d.adresse='rue <script>alert(1)</script>';
const h=trnPVHTML(d,{L:{data:'data:image/png;base64,QUJD',nom:'client'},R:{data:'data:image/png;base64,REVG',nom:'tp'}});
const o={title:/<title>PV tranchée T1 — Chantier fictif unitaire<\/title>/.test(h),h1:/Fiche de suivi d'avancement des travaux en tranchée/.test(h),no:/Procès-verbal n° <b>T1<\/b>/.test(h),names:(h.match(/Paul Testeur/g)||[]).length,
  ko:(h.match(/✗ Non conforme/g)||[]).length,lev:/Levée le/.test(h)&&/Levée des réserves signée par Ethan Testeur/.test(h),logos:(h.match(/data:image\/png;base64,(QUJD|REVG)/g)||[]).length,xss:!/<script>alert/.test(h)&&/&lt;script&gt;/.test(h),bands:(h.match(/class="pv-band"/g)||[]).length};
const d0={id:'TRN-v',type:'tranchee',num:9,tr:[],len:0,sigs:[],rec:null,liv:null};const h0=trnPVHTML(d0,{L:null,R:null});const o0={vides:(h0.match(/pv-sig vide/g)||[]).length,tirets:(h0.match(/class="vide">—/g)||[]).length,lab:/À réceptionner/.test(h0)};
console.log('u4) PV :',J({o,o0}));
C.u4=Object.values(o).every(v=>v===true||typeof v==='number')&&o.names>=2&&o.ko===2&&o.logos===2&&o.bands===2&&o.title&&o.h1&&o.no&&o.lev&&o.xss&&o0.vides===4&&o0.tirets===8&&o0.lab;

/* u5 : documents de tranchée reconnus (écartés des compteurs QSE) ; points de la fiche */
C.u5=isTrnDoc({type:'tranchee'})&&isTrnDoc({type:'tranchee_cfg'})&&!isTrnDoc({type:'pdf'})&&!isTrnDoc(null)&&POINTS.rec.length===4&&POINTS.liv.length===4&&POINTS.liv[0].lab==='Soudure réalisée';
console.log('u5) types :',C.u5);

const ok=Object.values(C).every(Boolean);console.log(J(C));console.log('RESULTAT:',ok?'TOUT VERT':'ÉCHEC',Object.entries(C).filter(([,v])=>!v).map(([k])=>k).join(' '));process.exit(ok?0:1);
