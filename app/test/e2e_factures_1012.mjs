// e2e_factures_1012.mjs — 10/12/2026 (lot F) : FACTURES FOURNISSEURS. Ethan (Word du 10/12, L5 / L7) : « rapprochement entre les factures reçues et un bon de commande,
//   attribuer les factures à quelque chose toujours, parce que pour se contrôler on va importer les comptes comme je fais actuellement avec mes débours » ;
//   « que la compta puisse rapidement chercher via n° de bon de commande ou autre pour faire des rapprochements ». Données FICTIVES (fournisseurs « Démo »).
//  g1  la page est dans le menu de la direction (pas du chargé d'affaires) ; registre des factures chargé à la demande
//  g2  import d'un collage façon grand-livre : colonnes reconnues, 401 et intérim laissés de côté, total et ligne « Total » ignorés, agence obligatoire
//  g3  propositions : n° de bon dans le libellé (et l'avoir), même fournisseur + même montant, compte « toujours FG » ; le reste « à attribuer »
//  g4  « Valider les propositions sûres » : le bon prend ses factures (clés fac|…, montant facturé, Facturé à 98 %), le gaz part aux FG de l'agence
//  g5  attribution à la main au chantier + « retenir la section » : la ligne suivante de la même section est proposée toute seule ; écarter une ligne
//  g6  débours : bon au montant facturé (dernière facture cochée), factures sans bon au chantier, FG à l'agence ; contrôle : à attribuer = 0
//  g7  recherche (n° de bon, montant) ; réimporter le même collage ne double rien ; grand-livre « par groupes » (compte en ligne de titre, paie écartée)
//  g8  annuler l'import : lignes, rapprochements et dépenses retirés, le bon revient à « Envoyée »
//  g9  le chef de chantier : le module ne montre que ses chantiers (reporting), sans les factures fournisseurs ; droit « aff.ses » d'office pour le chef
//  g10 lecture des montants et des dates (français, Excel), colonnes d'un export Sage ; g11 console propre
import { chromium } from 'playwright';
const BASE=process.env.BASE||'http://127.0.0.1:8766';const J=x=>JSON.stringify(x);const C={};const logs=[];
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});const T=(f,a)=>page.evaluate(f,a);const W=ms=>page.waitForTimeout(ms);
page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message.slice(0,300)));page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to fetch|404|supabase|fonts/i.test(m.text()))logs.push(m.text().slice(0,200));});
await page.goto(BASE+'/index.html');await W(600);await T(()=>{localStorage.clear();localStorage.setItem('trace:wide','1');});await T(()=>new Promise(r=>{try{const q=indexedDB.deleteDatabase('trace-kv');q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}}));
await page.reload();await W(1500);{const s=await page.$('#loginSkip');if(s&&await s.isVisible())await s.click();await W(700);}
const asUser=async id=>{await T(i=>{const Tr=window.TRACE;Tr.state.userId=i;Tr.renderHome();},id);await W(700);};
const navAff=async t=>{await T(x=>{const b=[...document.querySelectorAll('#eq-app .af-nav button')].find(y=>y.textContent.includes(x));if(b)b.click();},t);await W(700);};
const txt=()=>T(()=>(document.getElementById('eq-app')||{textContent:''}).textContent.replace(/\s+/g,' '));
const modal=()=>T(()=>(document.querySelector('#modal')||{textContent:''}).textContent.replace(/\s+/g,' '));
const clic=async(sel,ms)=>{await T(s=>{const b=document.querySelector(s);if(b)b.click();},sel);await W(ms||500);};
const ligneDe=piece=>T(p=>{const r=[...document.querySelectorAll('#eq-app tr[data-cpt]')].find(x=>x.textContent.includes(p));return r?{id:r.dataset.cpt,t:r.textContent.replace(/\s+/g,' ').trim()}:null;},piece);
const reg=(k,id)=>T(([k,id])=>window.TRACE.reg.get(k,id),[k,id]);

// fixtures : une affaire sur le chantier « bain » (agence ouest), deux bons envoyés
const now=new Date().toISOString();
await asUser('ethan');
await T(([now])=>{const R=window.TRACE.reg;const S=window.TRACE.sites;S.bain.fiche=Object.assign(S.bain.fiche||{},{secteur:'ouest',chef:'l:julien'});
  R.set('affaire','O9999-01',{num:'O9999-01',nom:'Affaire test Démo',client:'Client Démo',etat:'en_cours',montant:100000,sites:['bain'],secteur:'ouest',at:now},{local:true});
  R.set('commande','BC-9912-01',{num:'BC-9912-01',etat:'envoyee',site:'bain',affaire:'O9999-01',fournisseur:'Tubes Démo',objet:'Tubes DN 100 (test)',typeDepense:'soudure',lignes:[{designation:'Tube DN 100',qte:10,unite:'u',pu:250}],by:'Ethan L.',at:now},{local:true});
  R.set('commande','BC-9912-02',{num:'BC-9912-02',etat:'envoyee',site:'bain',affaire:'O9999-01',fournisseur:'Location Démo',objet:'Mini-pelle 2 semaines (test)',typeDepense:'location',lignes:[{designation:'Mini-pelle',qte:1,unite:'forfait',pu:1800}],by:'Ethan L.',at:now},{local:true});},[now]);
await T(()=>document.getElementById('htAff').click());await W(1000);

// ── g1 : menu et chargement
const g1={nav:await T(()=>[...document.querySelectorAll('#eq-app .af-nav button')].map(b=>b.textContent.trim()))};
await navAff('Factures fournisseurs');await W(600);
g1.page=(await txt()).slice(0,400);g1.charge=await T(()=>window.TRACE.affaire.afd().cptCharge);
await asUser('sophie');await T(()=>{const b=document.getElementById('htAff');if(b&&b.style.display!=='none')b.click();});await W(800);
g1.navCa=await T(()=>[...document.querySelectorAll('#eq-app .af-nav button')].map(b=>b.textContent.trim()));
await asUser('ethan');await T(()=>document.getElementById('htAff').click());await W(800);await navAff('Factures fournisseurs');
console.log('g1)',J(g1));
C.g1=g1.nav.some(t=>/Factures fournisseurs/.test(t))&&/Factures fournisseurs/.test(g1.page)&&/Importer les comptes/.test(g1.page)&&g1.charge===true&&!g1.navCa.some(t=>/Factures fournisseurs/.test(t));

// ── g2 : import d'un collage façon grand-livre
const GL=['Date\tJournal\tN° pièce\tCompte\tFournisseur\tLibellé\tSection\tDébit\tCrédit',
 '03/11/2026\tHA\tF-1001\t602260\tTubes Démo\tTubes DN100 BC-9912-01\tTESTSEC\t2 500,00\t',
 '03/11/2026\tHA\tF-1001\t401000\tTubes Démo\tTubes Démo\t\t\t3 000,00',
 '05/11/2026\tHA\tF-1002\t613500\tLocation Démo SARL\tLocation pelle novembre\t\t1 800,00\t',
 '06/11/2026\tHA\tF-1003\t602220\tGaz Démo\tBouteilles argon\tOUEST\t96,40\t',
 '07/11/2026\tHA\tF-1004\t604000\tContrôles Démo\tContrôle radio soudures\tTESTSEC\t640,00\t',
 '08/11/2026\tHA\tF-1005\t606310\tQuincaillerie Démo\tVannes 1/4 tour\tTESTSEC\t210,00\t',
 '09/11/2026\tOD\tPAIE11\t621100\tIntérim Démo\tIntérim semaine 45\tOUEST\t1 950,00\t',
 '10/11/2026\tHA\tF-1006\t606310\tDivers Démo\tAchat divers\t\t75,50\t',
 '12/11/2026\tHA\tAV-1001\t602260\tTubes Démo\tAvoir tubes BC-9912-01\tTESTSEC\t\t120,00',
 'Total\t\t\t\t\t\t\t7 271,90\t3 120,00'].join('\n');
await clic('#eq-app [data-act=cptImporter]',500);
const g2={fen:(await modal()).slice(0,200)};
await page.fill('#cpt-colle',GL);await clic('#modal [data-act=cptColler]',600);
g2.map=await T(()=>Object.fromEntries([...document.querySelectorAll('#modal select[data-chg=cptMap]')].map(s=>[s.dataset.k,+s.value])));
g2.ag=await T(()=>document.getElementById('cpt-imp-ag').value);
g2.resume=await T(()=>(document.querySelector('#modal .tr-alerte')||{textContent:''}).textContent.replace(/\s+/g,' ').trim());
g2.btnOff=await T(()=>{const b=document.querySelector('#modal [data-act=cptImportOk]');return b?b.disabled:null;});
await T(()=>{const s=document.getElementById('cpt-imp-ag');s.value='ouest';s.dispatchEvent(new Event('change',{bubbles:true}));});await W(500);
g2.btn=await T(()=>{const b=document.querySelector('#modal [data-act=cptImportOk]');return b?[b.disabled,b.textContent.trim()]:null;});
await clic('#modal [data-act=cptImportOk]',900);
g2.reg=await T(()=>{const r=window.TRACE.reg.get('afcpt','m|2026-11|ouest')||{};return Object.keys(r).filter(k=>k!=='id').length;});
g2.imp=await T(()=>window.TRACE.affaire.afd().cptImports.map(j=>[j.n,j.ht,j.ag]));
console.log('g2)',J(g2));
C.g2=/Importer les comptes/.test(g2.fen)&&g2.map.date===0&&g2.map.piece===2&&g2.map.compte===3&&g2.map.tiers===4&&g2.map.lib===5&&g2.map.section===6&&g2.map.debit===7&&g2.map.credit===8
  &&/7 lignes à importer · 5\s201,90 € HT/.test(g2.resume)&&/1 hors comptes 6/.test(g2.resume)&&/1 de paie \/ intérim/.test(g2.resume)&&g2.btnOff===true&&g2.btn&&g2.btn[0]===false&&g2.reg===7&&J(g2.imp)===J([[7,5201.9,'ouest']]);

// ── g3 : propositions
const g3={};for(const p of ['F-1001','AV-1001','F-1002','F-1003','F-1004','F-1005','F-1006'])g3[p]=(await ligneDe(p)||{}).t||'';
g3.kpi=await T(()=>[...document.querySelectorAll('#eq-app .af-kpi')].map(k=>k.textContent.replace(/\s+/g,' ').trim()));
g3.btnSures=await T(()=>{const b=document.querySelector('#eq-app [data-act=cptValiderSures]');return b?b.textContent.trim():'';});
console.log('g3)',J(g3));
C.g3=/Proposée.*BC-9912-01.*n° de bon dans la ligne/.test(g3['F-1001'])&&/Proposée.*BC-9912-01/.test(g3['AV-1001'])&&/Proposée.*BC-9912-02.*même fournisseur, même montant/.test(g3['F-1002'])
  &&/Proposée.*Frais généraux.*Gaz/.test(g3['F-1003'])&&/À attribuer/.test(g3['F-1004'])&&/À attribuer/.test(g3['F-1005'])&&/À attribuer/.test(g3['F-1006'])&&/Valider les 4 propositions sûres/.test(g3.btnSures)
  &&g3.kpi.some(k=>/À attribuer.*5\s202 €.*7 lignes/.test(k));

// ── g4 : valider les propositions sûres
await clic('#eq-app [data-act=cptValiderSures]',900);
const g4={bc1:await reg('commande','BC-9912-01'),bc2:await reg('commande','BC-9912-02')};
g4.bc1k=Object.keys(g4.bc1).filter(k=>k.startsWith('fac|')).length;g4.bc2k=Object.keys(g4.bc2).filter(k=>k.startsWith('fac|')).length;
g4.fg=await T(()=>window.TRACE.affaire.afd().depenses.filter(d=>d.src==='facture').map(d=>[d.ref,d.a,d.imput||'',d.ag||'',d.nature,d.ht]));
g4.reste=await T(()=>[...document.querySelectorAll('#eq-app tr[data-cpt]')].length);
console.log('g4)',J({bc1:[g4.bc1.etat,g4.bc1.facture,g4.bc1k],bc2:[g4.bc2.etat,g4.bc2.facture,g4.bc2k],fg:g4.fg,reste:g4.reste}));
C.g4=g4.bc1.etat==='envoyee'&&g4.bc1.facture&&g4.bc1.facture.montant===2380&&g4.bc1k===2&&g4.bc2.etat==='facturee'&&g4.bc2.etatAvantFact==='envoyee'&&g4.bc2.facture.montant===1800&&g4.bc2k===1
  &&J(g4.fg)===J([['F-1003','','fg','ouest','gaz',96.4]])&&g4.reste===3;

// ── g5 : à la main, au chantier, en retenant la section ; la ligne suivante de la section est proposée ; écarter une ligne
const l4=await ligneDe('F-1004');
await T(id=>{const b=document.querySelector('#eq-app tr[data-cpt="'+id+'"] [data-act=cptChoisir]');b.click();},l4.id);await W(600);
const g5={fen:await modal(),sec:await T(()=>(document.getElementById('cpt-sec')||{}).checked),natch:await T(()=>(document.getElementById('cpt-natch')||{}).value)};
await T(()=>{const s=document.getElementById('cpt-ch');s.value='bain';});
await clic('#modal [data-act=cptCh]',800);
g5.secReg=await reg('afcpt','sec');
g5.f5=(await ligneDe('F-1005')||{}).t||'';
const l5=await ligneDe('F-1005');await T(id=>{document.querySelector('#eq-app tr[data-cpt="'+id+'"] [data-act=cptValider]').click();},l5.id);await W(700);
const l6=await ligneDe('F-1006');await T(id=>{document.querySelector('#eq-app tr[data-cpt="'+id+'"] [data-act=cptChoisir]').click();},l6.id);await W(600);
await T(()=>{document.getElementById('cpt-motif').value='saisie';});await clic('#modal [data-act=cptIgn]',800);
g5.vide=await T(()=>(document.querySelector('#eq-app .af-table tbody')||{textContent:''}).textContent.replace(/\s+/g,' ').trim());
console.log('g5)',J(Object.assign({},g5,{fen:g5.fen.slice(0,160)+' … '+g5.fen.slice(-260)})));
C.g5=/Contrôles Démo/.test(g5.fen)&&/Retenir pour la section TESTSEC/.test(g5.fen)&&g5.sec===true&&g5.natch==='st'&&g5.secReg&&g5.secReg.TESTSEC&&g5.secReg.TESTSEC.t==='a'&&g5.secReg.TESTSEC.site==='bain'
  &&/Proposée.*Chantier.*Bain.*O9999-01.*section TESTSEC retenue/.test(g5.f5)&&/tout a sa place/.test(g5.vide);

// ── g6 : dernière facture du bon 1, débours, contrôle
await T(()=>{const b=document.querySelector('#eq-app [data-act=onglet][data-k=cptF][data-v=bc]');b.click();});await W(500);
const l1=await ligneDe('F-1001');await T(id=>{document.querySelector('#eq-app tr[data-cpt="'+id+'"] [data-act=cptChoisir]').click();},l1.id);await W(600);
await T(()=>{document.getElementById('cpt-solde').checked=true;});await clic('#modal [data-act=cptBc]',800);
const g6={bc1:await reg('commande','BC-9912-01')};
g6.dep=await T(()=>window.TRACE.affaire.afd().depenses.filter(d=>d.a==='O9999-01'&&(d.src==='bc'||d.src==='facture')).map(d=>[d.src,d.ref,d.nature,d.ht]).sort((a,b)=>String(a[1]).localeCompare(String(b[1]))));
g6.fg=await T(()=>window.TRACE.affaire.afd().depenses.filter(d=>d.src==='facture'&&d.imput==='fg').map(d=>[d.ref,d.ag,d.ht]));
await T(()=>{const b=document.querySelector('#eq-app [data-act=onglet][data-k=cptF][data-v=toutes]');b.click();});await W(500);
g6.ctl=await T(()=>{const p=[...document.querySelectorAll('#eq-app .af-note')].find(x=>/^Contrôle/.test(x.textContent.trim()));return p?p.textContent.replace(/\s+/g,' ').trim():'';});
console.log('g6)',J(g6));
C.g6=g6.bc1.etat==='facturee'&&g6.bc1.facture.montant===2380&&J(g6.dep)===J([['bc','BC-9912-01','tubes',2380],['bc','BC-9912-02','loc',1800],['facture','F-1004','st',640],['facture','F-1005','pm',210]])
  &&J(g6.fg)===J([['F-1003','ouest',96.4]])&&/compta 5 201,90 € = bons 4 180,00 € \+ chantiers sans bon 850,00 € \+ frais généraux 96,40 € \+ écartées 75,50 € \+ à attribuer 0,00 €/.test(g6.ctl.replace(/[\u202f\u00a0]/g,' '));

// ── g7 : recherche, réimport, grand-livre par groupes
const g7={};
await T(()=>{const i=document.querySelector('#eq-app input[data-chg=cptQ]');i.value='BC-9912-02';i.dispatchEvent(new Event('change',{bubbles:true}));});await W(600);
g7.parBon=await T(()=>[...document.querySelectorAll('#eq-app tr[data-cpt]')].map(r=>r.textContent.includes('F-1002')));
await T(()=>{const i=document.querySelector('#eq-app input[data-chg=cptQ]');i.value='640';i.dispatchEvent(new Event('change',{bubbles:true}));});await W(600);
g7.parMontant=await T(()=>[...document.querySelectorAll('#eq-app tr[data-cpt]')].map(r=>r.textContent.includes('F-1004')));
await T(()=>{const i=document.querySelector('#eq-app input[data-chg=cptQ]');i.value='';i.dispatchEvent(new Event('change',{bubbles:true}));});await W(500);
await clic('#eq-app [data-act=cptImporter]',500);await page.fill('#cpt-colle',GL);await clic('#modal [data-act=cptColler]',600);
await T(()=>{const s=document.getElementById('cpt-imp-ag');s.value='ouest';s.dispatchEvent(new Event('change',{bubbles:true}));});await W(500);
const toasts=[];page.on('console',()=>{});
await clic('#modal [data-act=cptImportOk]',900);
g7.n=await T(()=>{const r=window.TRACE.reg.get('afcpt','m|2026-11|ouest')||{};return Object.keys(r).filter(k=>k!=='id').length;});
g7.toast=await T(()=>{const t=document.querySelector('#toast,.toast');return t?t.textContent:'';});
const GR=['Date\tPièce\tLibellé\tDébit\tCrédit\tSolde','604000 Sous-traitance\t\t\t\t\t','14/11/2026\tF-2001\tContrôle Démo ultrasons\t500,00\t\t500,00','\t\t(suite de la pièce)\t\t\t','Total 604000\t\t\t500,00\t\t',
  '641100 Salaires\t\t\t\t\t','30/11/2026\tOD11\tSalaires novembre\t10 000,00\t\t10 000,00','Total 641100\t\t\t10 000,00\t\t'].join('\n');
await clic('#eq-app [data-act=cptImporter]',500);await page.fill('#cpt-colle',GR);await clic('#modal [data-act=cptColler]',600);
g7.gr=await T(()=>({resume:(document.querySelector('#modal .tr-alerte')||{textContent:''}).textContent.replace(/\s+/g,' ').trim(),six:(document.querySelector('#modal input[data-k=only6]')||{}).checked,apercu:(document.querySelector('#modal .af-table tbody')||{textContent:''}).textContent.replace(/\s+/g,' ').trim()}));
await clic('#modal [data-act=fermer]',300);
console.log('g7)',J(g7));
C.g7=J(g7.parBon)===J([true])&&J(g7.parMontant)===J([true])&&g7.n===7&&/1 ligne à importer/.test(g7.gr.resume)&&/1 de paie \/ intérim/.test(g7.gr.resume)&&g7.gr.six===true&&/F-2001.*604000/.test(g7.gr.apercu);

// ── g12 : le bon de commande (Pilotage → Bons de commande) — où il en est, l'affaire du chantier, la période, ses factures, la recherche de la compta
await T(()=>{const b=document.querySelector('#eq-app [data-act=xgo][data-v=cmd]');if(b)b.click();});await W(900);
const g12={};
const chercheBdc=async q=>{await T(q=>{const i=document.querySelector('#eq-app input[data-cmdq]');i.value=q;i.dispatchEvent(new Event('change',{bubbles:true}));},q);await W(500);return T(()=>[...document.querySelectorAll('#eq-app [data-act=cmd][data-v^="open|"]')].map(b=>b.dataset.v.slice(5)));};
g12.qFact=await chercheBdc('F-1002');g12.qMont=await chercheBdc('2 500');g12.qVide=await chercheBdc('zzz introuvable');
g12.ligne=(await chercheBdc('BC-9912-01'),await T(()=>{const b=document.querySelector('#eq-app [data-act=cmd][data-v="open|BC-9912-01"]');return b?b.textContent.replace(/\s+/g,' ').trim():'';}));
await T(()=>document.querySelector('#eq-app [data-act=cmd][data-v="open|BC-9912-01"]').click());await W(800);
g12.et=await T(()=>[...document.querySelectorAll('#eq-app .bdc-et__s')].map(x=>x.textContent.trim()+(x.classList.contains('bdc-et__s--cur')?'*':'')));
g12.dit=await T(()=>(document.querySelector('#eq-app .bdc-dit')||{textContent:''}).textContent.trim());
g12.aff=await T(()=>({txt:(document.querySelector('#eq-app .bdc-aff')||{textContent:''}).textContent.trim(),select:!!document.querySelector('#eq-app select[data-cmdf=affaire]'),etatCache:!!document.querySelector('#eq-app details.bdc-etat select[data-cmdf=etat]')}));
const setF=async(k,v)=>{await T(([k,v])=>{const el=document.querySelector('#eq-app [data-cmdf="'+k+'"]');el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},[k,v]);await W(450);};
await setF('debut','2026-12-01');await setF('dureeU','sem');await setF('duree','2');
g12.per1=await T(()=>{const c=window.TRACE.reg.get('commande','BC-9912-01');return [c.debut,c.fin,c.duree,c.dureeU];});
await setF('fin','2026-12-20');g12.per2=await T(()=>{const c=window.TRACE.reg.get('commande','BC-9912-01');return [c.fin,c.duree,c.dureeU];});
g12.perTxt=await T(()=>(document.querySelector('#eq-app .bdc-per__dit')||{textContent:''}).textContent.trim());
g12.fac=await T(()=>{const c=[...document.querySelectorAll('#eq-app .card')].find(x=>/Factures du fournisseur/.test(x.textContent));return c?c.textContent.replace(/\s+/g,' ').trim():'';});
console.log('g12)',J(g12));
C.g12=J(g12.qFact)===J(['BC-9912-02'])&&J(g12.qMont)===J(['BC-9912-01'])&&J(g12.qVide)===J([])&&/facturé 2\s380,00 €/.test(g12.ligne)&&J(g12.et)===J(['✓ Brouillon','✓ Envoyé','✓ Reçu','Facturé*'])
  &&/^Facturée : le débours prend le montant facturé/.test(g12.dit)&&/^O9999-01 · Affaire test Démo \(celle du chantier\)/.test(g12.aff.txt)&&!g12.aff.select&&g12.aff.etatCache
  &&J(g12.per1)===J(['2026-12-01','2026-12-14',2,'sem'])&&J(g12.per2)===J(['2026-12-20',20,'j'])&&/20 jours calendaires, du 01\/12\/2026 au 20\/12\/2026/.test(g12.perTxt)
  &&/F-1001/.test(g12.fac)&&/AV-1001/.test(g12.fac)&&/Facturé\s*2\s380,00 €/.test(g12.fac)&&/95 % du bon/.test(g12.fac)&&/Reste à facturer 120,00 € HT · bon soldé/.test(g12.fac);
await T(()=>document.getElementById('htAff').click());await W(900);await navAff('Factures fournisseurs');await W(400);

// ── g8 : annuler l'import
await T(()=>{const d=[...document.querySelectorAll('#eq-app details')].find(x=>/Derniers imports/.test(x.textContent));if(d)d.open=true;});
await clic('#eq-app [data-act=cptAnnuler]',500);const g8={fen:(await modal()).slice(0,200)};
await clic('#modal [data-act=cptAnnulerOk]',900);
g8.n=await T(()=>{const r=window.TRACE.reg.get('afcpt','m|2026-11|ouest')||{};return Object.keys(r).filter(k=>k!=='id').length;});
g8.bc1=await reg('commande','BC-9912-01');g8.bc2=await reg('commande','BC-9912-02');
g8.dep=await T(()=>window.TRACE.affaire.afd().depenses.filter(d=>d.src==='facture').length);
g8.bcDeb=await T(()=>window.TRACE.affaire.afd().depenses.filter(d=>d.src==='bc'&&d.a==='O9999-01').map(d=>[d.ref,d.ht]));
console.log('g8)',J({fen:g8.fen,n:g8.n,bc1:[g8.bc1.etat,g8.bc1.facture||null,Object.keys(g8.bc1).filter(k=>k.startsWith('fac|')).length],bc2:[g8.bc2.etat,g8.bc2.facture||null],dep:g8.dep,bcDeb:g8.bcDeb}));
C.g8=/7 lignes/.test(g8.fen)&&/déjà attribuées/.test(g8.fen)&&g8.n===0&&g8.bc1.etat==='envoyee'&&!g8.bc1.facture&&Object.keys(g8.bc1).filter(k=>k.startsWith('fac|')).length===0&&g8.bc2.etat==='envoyee'&&!g8.bc2.facture&&g8.dep===0
  &&J(g8.bcDeb.sort())===J([['BC-9912-01',2500],['BC-9912-02',1800]]);

// ── g9 : le chef de chantier (persona fictive : Julien, chef du chantier « bain »)
const g9=await T(()=>{const A=window.TRACE.affaire,D=A.afd(),AF=A.af();const moi=D.moi,et=Object.assign({},AF.etat.route);
  D.moi={id:'l:julien',nom:'Julien R.',role:'chef',perimetre:'perso'};AF.etat.route={page:'factures'};const h=AF.html();D.moi=moi;AF.etat.route=et;
  const d=document.createElement('div');d.innerHTML=h;return {nav:[...d.querySelectorAll('.af-nav button')].map(b=>b.textContent.trim()),txt:d.textContent.replace(/\s+/g,' ').slice(0,600),aff:(D.affaires.find(a=>a.code==='O9999-01')||{}).chefs};});
g9.droit=await T(()=>{const a=window.TRACE.acces;try{return a&&a.DEFAULT_RIGHTS?[a.DEFAULT_RIGHTS.chef['aff.ses'],a.DEFAULT_RIGHTS.soudeur['aff.ses']]:null;}catch(e){return 'err:'+e.message;}});
console.log('g9)',J(g9));
C.g9=J(g9.nav)===J(['Reporting des chantiers'])&&/Tes chantiers/.test(g9.txt)&&/Les comptes de tes chantiers/.test(g9.txt)&&/À démarrer\s*1/.test(g9.txt)&&!/Importer les comptes/.test(g9.txt)&&J(g9.aff)===J(['l:julien'])&&J(g9.droit)===J([true,false]);

// ── g10 : lecture des montants, dates, colonnes d'un export Sage
const g10=await T(()=>{const t=window.TRACE.affaire.af().cptTest;return {m:[t.montant('1 234,56'),t.montant('1.234,56'),t.montant('1,234.56'),t.montant('(12,50)'),t.montant('12.5-'),t.montant('-3,2'),t.montant('abc'),t.montant('2 500,00 €')],
  d:[t.dateIso('03/11/26'),t.dateIso('3/11/2026'),t.dateIso('2026-11-03'),t.dateIso('46329'),t.dateIso('13/13/2026'),t.dateIso('Total')],
  sage:t.devine([['Extrait du grand-livre'],['Date','Code journal','N° compte général','N° compte tiers','Intitulé compte tiers','N° pièce','Libellé écriture','Débit','Crédit','Section analytique']]),
  csv:t.lignesTexte('Date;Libellé;Montant HT\n"03/11/2026";"Tubes; lot 2";"1 200,00"\n')};});
console.log('g10)',J(g10));
C.g10=J(g10.m)===J([1234.56,1234.56,1234.56,-12.5,-12.5,-3.2,null,2500])&&J(g10.d)===J(['2026-11-03','2026-11-03','2026-11-03','2026-11-03','',''])
  &&g10.sage.hdr===1&&J(g10.sage.map)===J({date:0,debit:7,credit:8,ht:-1,piece:5,compte:2,tiers:4,lib:6,section:9,ref:-1})&&J(g10.csv)===J([['Date','Libellé','Montant HT'],['03/11/2026','Tubes; lot 2','1 200,00']]);

C.g11=!logs.length;if(logs.length)console.log('console)',logs.slice(0,8));
const ok=Object.values(C).every(Boolean);console.log('RÉSULTAT',J(C),ok?'OK':'ÉCHEC');await browser.close();process.exit(ok?0:1);
