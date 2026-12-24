// e2e_secteurs_2312.mjs — 23/12/2026 (Ethan, Word du 23/12) : V5 « Ok » (chacun son secteur), V4f (N+1 et N+2 ; « je ne sais pas pourquoi … est au-dessus de moi, nous ne
// sommes pas du même secteur »), V1 / V2 « tout en Socle pour tout le monde », V7b « autorise aux soudeurs » (réception de tranchée). Personnes et chantiers FICTIFS, serveur simulé.
//  s1  liste des chantiers : responsable de secteur / d'exploitation = tout son secteur, rien d'autre ; conducteur, chef = les leurs ; opérations, gérant, administrateur = tout
//  s2  pointages à valider : le responsable IDF ne voit que l'IDF, celui de l'Ouest que l'Ouest ; un administrateur qui est aussi responsable : son secteur, et « Tous les secteurs » à la demande
//  s3  tâches de l'accueil (« 1 pointage à valider ») : pareil, plus rien des autres secteurs
//  s4  N+1 d'office : jamais un responsable d'un autre secteur (celui de l'Ouest n'a pas celui de l'IDF au-dessus de lui)
//  s5  Organisation : le N+2 se règle, il est gardé au serveur et suivi par les bons de commande
//  s6  tout en Socle : un soudeur a tous les onglets de son poste, l'onglet Tranchées et « Réceptionner » ; la livraison pour remblai reste au chef et au-dessus
import { serveur, compte, J } from './_srv2312.mjs';
const BASE=process.env.BASE||'http://localhost:8765';const C={};
const ADM=compte(1,'Alix','TESTADMIN','resp_exploitation',{secteur:'ouest',admin:true}),RI=compte(2,'Igor','TESTIDF','resp_secteur',{secteur:'idf'}),RO=compte(3,'Rose','TESTOUEST','resp_exploitation',{secteur:'ouest'}),
  CO=compte(4,'Carl','TESTCONDUC','conducteur',{secteur:'ouest'}),CO2=compte(5,'Cora','TESTCONDUCB','conducteur',{secteur:'ouest'}),CH=compte(6,'Chloe','TESTCHEF','chef',{secteur:'ouest'}),SO=compte(7,'Sam','TESTSOUDEUR','soudeur',{secteur:'ouest'}),
  CI=compte(8,'Ines','TESTCONDUCIDF','conducteur',{secteur:'idf'}),HI=compte(9,'Hugo','TESTCHEFIDF','chef',{secteur:'idf'}),SI=compte(10,'Simon','TESTSOUDIDF','soudeur',{secteur:'idf'}),OP=compte(11,'Omar','TESTOPERATIONS','resp_operations'),DG=compte(12,'Dina','TESTGERANTE','gerant');
const JOUR='2026-11-10',HIER='2026-11-09';const S=await serveur({BASE,users:[ADM,RI,RO,CO,CO2,CH,SO,CI,HI,SI,OP,DG],jour:JOUR});
const NET=await S.plan();S.chantier(NET,'S_A','Chantier fictif A',{ville:'Villefictive',secteur:'ouest',chef:CH.email,conducteur:CO.email});S.chantier(NET,'S_B','Chantier fictif B',{ville:'Autreville',secteur:'ouest',conducteur:CO2.email});S.chantier(NET,'S_I','Chantier fictif IDF',{ville:'Troisville',secteur:'idf',chef:HI.email,conducteur:CI.email});
const ev=d=>[['start','07:30'],['pause','12:00'],['resume','13:00'],['end','16:30']].map(([t,h])=>({t,at:d+'T'+h}));
[[SO,'S_A',CH],[SI,'S_I',HI]].forEach(([u,s,c])=>{S.PTS[u.email+'|'+HIER]={p:u.email,d:HIER,site:s,events:ev(HIER),status:'declare',val:[{by:c.email,at:HIER+'T17:00'}],corr:null,updated_at:HIER+'T17:00:00Z'};});
const DEF='2026-11-06';[[SO,'S_A',CH,CO],[SI,'S_I',HI,CI]].forEach(([u,s,c,d])=>{S.PTS[u.email+'|'+DEF]={p:u.email,d:DEF,site:s,events:ev(DEF),status:'valide',val:[{by:c.email,at:DEF+'T17:00'},{by:d.email,at:DEF+'T18:00'}],corr:null,updated_at:DEF+'T18:00:00Z'};}); /* vendredi : validé par le conducteur → attend le niveau 3 (responsable) */
S.PLAN['2026-W46']={week:'2026-W46',data:{aff:{[SO.email]:{[HIER]:['S_A'],[JOUR]:['S_A']},[CH.email]:{[HIER]:['S_A'],[JOUR]:['S_A']},[SI.email]:{[HIER]:['S_I'],[JOUR]:['S_I']}}},updated_at:'2026-11-06T08:00:00Z'};
const voit=P=>P.T(async()=>{const T=window.TRACE;T.showScreen('home');document.getElementById('htSites').click();await new Promise(r=>setTimeout(r,900));const t=document.getElementById('homeBody').innerText;return ['Chantier fictif A','Chantier fictif B','Chantier fictif IDF'].filter(n=>t.includes(n)).map(n=>n.replace('Chantier fictif ',''));});
const valid=async P=>{await P.mod('htExpl');await P.T(()=>{const r=[...document.querySelectorAll('#eq-app .ac-row')].find(x=>/Pointages à valider/.test(x.textContent));if(r)r.click();});await P.w(500);const t=await P.txt();const i=t.indexOf('Pointages de l');return {sam:/Sam/.test(t),simon:/Simon/.test(t),puce:/Tous les secteurs/.test(t),t:t.slice(i<0?0:i,i+700)};};
const taches=async P=>{await P.mod('htHome');return P.T(()=>[...document.querySelectorAll('#eq-app [data-act=notif]')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).filter(t=>/pointage/i.test(t)));};
const R={};
for(const [k,U] of [['RI',RI],['RO',RO],['CO',CO],['CO2',CO2],['CH',CH],['CI',CI],['OP',OP],['DG',DG],['ADM',ADM]]){const P=await S.open(U);R[k]={v:await voit(P)};if(['RI','RO','OP','ADM','CO','CI'].includes(k)){R[k].val=await valid(P);R[k].t=await taches(P);}
  if(k==='ADM'){await valid(P);await P.clic('#eq-app [data-act=pttous][data-v="1"]');const t=await P.txt();R.ADM.tous=[/Sam/.test(t),/Simon/.test(t)];}
  await P.fin();}
console.log('s1)',J(Object.fromEntries(Object.entries(R).map(([k,x])=>[k,x.v]))));
const eq=(a,b)=>J(a)===J(b);C.s1=eq(R.RI.v,['IDF'])&&eq(R.RO.v,['A','B'])&&eq(R.CO.v,['A'])&&eq(R.CO2.v,['B'])&&eq(R.CH.v,['A'])&&eq(R.CI.v,['IDF'])&&['OP','DG','ADM'].every(k=>eq(R[k].v,['A','B','IDF']));
console.log('s2)',J(Object.fromEntries(['RI','RO','CO','CI','OP','ADM'].map(k=>[k,Object.assign({},R[k].val,{t:k==='ADM'?R[k].val.t:undefined})]))),'admin, tous :',J(R.ADM.tous));
C.s2=!R.RI.val.sam&&R.RI.val.simon&&R.RO.val.sam&&!R.RO.val.simon&&R.ADM.val.sam&&!R.ADM.val.simon&&R.ADM.val.puce&&eq(R.ADM.tous,[true,true])&&R.CO.val.sam&&!R.CO.val.simon&&R.CI.val.simon&&!R.CI.val.sam;
console.log('s3)',J(Object.fromEntries(['RI','RO','CO','CI','OP','ADM'].map(k=>[k,R[k].t]))));
C.s3=['RI','RO','CO','CI','ADM'].every(k=>R[k].t.some(t=>/^\D*1 pointage/.test(t))&&!R[k].t.some(t=>/2 pointages/.test(t)));
// s4 + s5
{const P=await S.open(ADM);await P.mod('htAdmin');await P.w(700);await P.clic('#homeBody [data-av="orga"]',900);
  const lig=()=>P.T(()=>Object.fromEntries([...document.querySelectorAll('#admOrga [data-orgp]')].map(r=>{const s=r.querySelector('select[data-orgn1]'),s2=r.querySelector('select[data-orgn2]');return [r.dataset.orgp.split('.')[0],[s?s.options[0].textContent:'',s2?s2.options[0].textContent:'',s2?s2.value:'']];})));
  const l0=await lig();const n2=await P.T(([co,dg])=>{const s=document.querySelector('#admOrga select[data-orgn2="'+co+'"]');if(!s)return false;s.value=dg;s.dispatchEvent(new Event('change',{bubbles:true}));return s.value===dg;},[CO.email,DG.email]);await P.w(500);
  const barre=await P.T(()=>{const b=document.querySelector('#admOrga .org-bar');return b?b.textContent.replace(/\s+/g,' ').trim():'';});await P.T(()=>{const b=[...document.querySelectorAll('#admOrga .org-bar button')].find(x=>/Enregistrer/.test(x.textContent));if(b)b.click();});await P.w(900);
  const H=S.SETTINGS.hierarchie||{};console.log('s4)',J({rose:l0.rose,alix:l0.alix,carl:l0.carl,sam:l0.sam,igor:l0.igor}));console.log('s5)',n2,barre,J(H));
  C.s4=!/Igor/.test(l0.rose[0]+l0.alix[0])&&/Dina|Omar/.test(l0.rose[0])&&!/Igor/.test(l0.carl.join())&&/Chloe|Carl|Rose|Alix/.test(l0.sam[0]);
  await P.fin();
  S.SETTINGS.hierarchie=Object.assign({},S.SETTINGS.hierarchie,{n1:{[CO.email]:RO.email}}); /* son N+1 : la responsable d'exploitation (15 000 €) ; au-dessus : son N+2 */
  const Q=await S.open(CO);const ch=await Q.T(()=>{const B=window.TRACE_BDC;const T=window.TRACE;const ctx=B.ctx?B.ctx():null;return ctx?B.chaine({byId:T.acces.current().email,site:'S_A',lignes:[{qte:1,pu:20000}]},ctx).chaine.map(p=>p.id):null;});
  await Q.mod('htExpl');await Q.T(()=>document.querySelector('#homeBody [data-act="xgo"][data-v="cmd"]').click());await Q.w(500);await Q.noTuto();await Q.clic('#homeBody [data-act="cmd"][data-v="new|"]');await Q.champ('[data-cmdf=site]','S_A');await Q.champ('[data-cmdf=fournisseur]','FOURNISSEUR FICTIF');await Q.champ('[data-cmdf=objet]','Groupe');await Q.champ('[data-cmdmt]','20000');
  const dit=await Q.T(()=>document.querySelector('.bdc-act .bdc-dit').innerText.replace(/\s+/g,' '));console.log('   bon de 20 000 € du conducteur :',dit,J(ch));
  C.s5=n2&&/1 changement/.test(barre)&&(H.n2||{})[CO.email]===DG.email&&/Dina|Gérant/i.test(dit)&&!/Igor/.test(dit);await Q.fin();}
// s6
{const P=await S.open(SO,{width:390,height:844},true);await P.site('S_A','tranchees');
  const t=await P.T(()=>{const T=window.TRACE;const el=document.getElementById('tranchview')||document.querySelector('.trn');return {onglet:[...document.querySelectorAll('#tabbar [data-tab]')].filter(b=>b.style.display!=='none').map(b=>b.dataset.tab),btn:!!document.querySelector('[data-trn="new"]'),tab:T.state.tab,labo:Object.keys(T.paliers.cfg().feat).length,on:T.paliers.on()};});
  const id=await P.T(()=>{const T=window.TRACE;return T.trn&&T.trn.creer?T.trn.creer([{line:'L1',m0:5,m1:40}],{rec:true}):null;});await P.w(500);
  const c=await P.T(()=>{window.TRACE.renderAll();const k=document.querySelector('.trn-card');return k?{t:k.innerText.replace(/\s+/g,' '),liv:!!k.querySelector('[data-trn="liv"]'),lev:!!k.querySelector('[data-trn="lev"]'),pv:!!k.querySelector('[data-trn="pv"]')}:null;});
  console.log('s6) soudeur :',J({t,id,c}));C.s6=t.tab==='tranchees'&&t.btn&&t.labo===0&&(!c||(!c.liv&&c.pv));await P.fin();
  const Q=await S.open(CH,{width:390,height:844},true);await Q.site('S_A','tranchees');const q=await Q.T(()=>({btn:!!document.querySelector('[data-trn="new"]'),liv:!!document.querySelector('[data-trn="liv"]'),n:document.querySelectorAll('.trn-card').length}));console.log('   chef :',J(q));C.s6=C.s6&&q.btn&&(!c||q.n===0||q.liv);await Q.fin();}
await S.fin(C);
