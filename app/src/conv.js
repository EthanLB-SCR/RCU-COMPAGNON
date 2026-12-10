// conv.js — CONVERSATION DU CHANTIER (Ethan 08/10 : « par chantier un onglet conversation : laisser une note géoréférencée sur le plan — vanne fermée avec la photo,
// poubelle à ramasser — envoyée dans la conversation ; un chat propre au chantier ; des messages qui créent des tâches assignées à quelqu'un, l'opérateur voit
// la tâche et la déclare faite avec photo à l'appui ; ex. sous-station : le chef note « vannes dans le conteneur à souder », l'opérateur la fait et prend en photo »).
// Données : NET.conv = {msgs:[{id,at,by,text,photos,pos:[x,y]|null,line,pk,kind:'msg'|'note'|'task'|'undo'|'credit',task:{to,done,doneAt,doneBy,doneNote,donePhotos},
//   undo:{what:'etape'|'suppl',n,weldId,line,cond,status:'pending'|'done'|'refused',decidedBy,decidedAt,note,used,left,limit}, credit:{to,n}}],seq} — saveNet('conv').
// Garde-fou des annulations (Ethan 08/10) : une demande d'annulation (kind 'undo') attend la validation d'un chef ; un chef peut aussi redonner des crédits (kind 'credit').
import {POSTE_FAM,FAMILLES,posteLabel} from './acces.js';
import {mvRecIn,mvStamp} from './mutu2.js'; // 17/10 (lot MV) : chantier partagé — conversation commune d'office, séparée par affaire si on le règle
import {villeOf,villeConvForeign} from './villes.js'; // 10/12 (lot V) : fil « 📍 Toute la ville » (chantiers d'une même ville, conversation mélangée si on l'a coché)
let A=null;
export function initConv(api){A=api;}
// personnes à qui confier une tâche : connecté = les VRAIS comptes (profils + invitations, groupés par famille) ; hors connexion = personnages de démo
function peopleGroups(){if(A.can&&!A.can('team.view'))return []; /* 09/10 : sans « voir l'équipe », une tâche ne peut être qu'« à traiter » (pas de noms) */const accs=A.accounts&&A.accounts();if(accs&&accs.length){const me0=me();return Object.entries(FAMILLES).map(([f,fl])=>({label:fl,people:accs.filter(a=>a.active!==false&&POSTE_FAM[a.poste]===f).map(a=>({name:a.name,label:a.name+' — '+posteLabel(a.poste)+(a.type==='interim'?' (intérim)':'')+(a.name===me0?' (moi)':'')})).sort((x,y)=>x.name.localeCompare(y.name,'fr'))})).filter(g=>g.people.length);}
  return [{label:'Équipe',people:[...new Set([me(),...(A.users()||[]).map(u=>u.name)])].map(n=>({name:n,label:n}))}];}
const dhFR=x=>x?new Date(x).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})+' '+new Date(x).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'';
const TOUS='tous';
/* types de message (Ethan 09/10 : « on va créer des icônes selon ce que c'est pour s'y retrouver — barriérage / emprise chantier, tranchée, stockage, sécurité ») :
   l'icône est sur la carte, sur la pastille du plan et sert de filtre ; [clé, icône, libellé, exemples] */
export const CAT_DEF=[['balisage','🚧','Balisage / emprise','barrières, clôtures, signalisation, emprise chantier'],['tranchee','⛏️','Tranchée','fouille, blindage, remblai, enrobé'],['stockage','📦','Stockage','tubes, pièces, conteneur, livraison'],['securite','🦺','Sécurité','EPI, danger, presqu\'accident, consigne'],['reseau','⚡','Réseau rencontré','câble, conduite, DICT, réseau tiers'],['acces','🚗','Accès / riverains','circulation, déviation, plainte, accès engins'],['qualite','🔍','Qualité','défaut, reprise, contrôle, non-conformité'],['materiel','🔧','Matériel','engin, outillage, panne, besoin'],['divers','💬','Divers','tout le reste']];
const CAT=Object.fromEntries(CAT_DEF.map(([k,i,l,h])=>[k,{k,icon:i,label:l,hint:h}]));const catOf=m=>CAT[m&&m.cat]||CAT.divers;
function convOf(){if(!A)return null;const NET=A.net();if(!NET||NET.id==='__vide')return null;if(!NET.conv||typeof NET.conv!=='object')NET.conv={msgs:[],seq:1};const C=NET.conv;C.msgs=Array.isArray(C.msgs)?C.msgs:[];C.seq=C.seq||1;return C;}
/* 09/10 — plusieurs appareils écrivent la conversation en même temps : le serveur FUSIONNE les messages par id (SQL v4, la version la plus récente par `upd` gagne, aucune n'est perdue).
   Conséquences ici : un id unique même si deux appareils ont le même compteur, `upd` posé à chaque modification (tâche prise / faite, demande tranchée), suppression DOUCE (deleted=true : une suppression dure ressusciterait à la fusion) → on lit toujours `live(C)` */
const newId=(C,p)=>(p||'C')+(C.seq++).toString(36)+Date.now().toString(36).slice(-3)+Math.random().toString(36).slice(2,4);
const touch=m=>{m.upd=new Date().toISOString();return m;};
export const live=C=>(C&&Array.isArray(C.msgs)?C.msgs:[]).filter(m=>!m.deleted&&m.kind!=='chan'); /* 07/12 : les entrées kind 'chan' (une conversation du chantier) ne sont pas des messages */
/* 07/12 (Ethan : « pouvoir créer plusieurs conversations, si les chefs veulent s'organiser d'une manière, une conversation pour les photos de barrières ») :
   une conversation = une entrée {kind:'chan', chan:{name, icon}} DANS msgs (le serveur ne garde que msgs et seq, et les fusionne par id) ; un message porte ch = son id
   (sans ch : « Général »). Toute l'équipe du chantier les voit (ce sont des fils, pas des groupes privés). Les tâches restent visibles de partout avec « À faire » / « Mes tâches ». */
const CH_G='g';const chOf=m=>(m&&m.ch)||CH_G;
/* 10/12 (lot V) : fil virtuel « 📍 Toute la ville » (id V:<groupe>) — le Général de ce chantier + celui des autres chantiers de la ville (lus au serveur, en lecture seule ici) ;
   un message écrit dans ce fil part dans le Général de CE chantier (chacun reste dans le sien). N'existe que si la ville a coché « Conversation ». */
const VL='V:';const isVl=id=>typeof id==='string'&&id.slice(0,2)===VL;
function vlConv(){const N=A&&A.net&&A.net();if(!N||!N.id)return null;let v=null;try{v=villeOf(N.id);}catch(e){v=null;}return v&&v.mix.conv?v:null;}
export const chansOf=C=>(C&&Array.isArray(C.msgs)?C.msgs:[]).filter(m=>m&&!m.deleted&&m.kind==='chan'&&m.chan&&m.chan.name);
/* ══ 07/12 nuit (lot C, Ethan, Word v2 L34 : « conversation réservée : oui carrément — donc un chef qui crée une conv peut décider de qui la voit ? ») —
   CONVERSATIONS PRIVÉES : la personne qui la crée choisit les membres ; le SERVEUR ne renvoie la conversation et ses messages qu'à eux (table conv_prive,
   sql/lot_c_0812.sql) ; rien ne passe par la conversation du chantier (NET.conv, envoyée à toute l'équipe). Une conversation privée =
   {id:'P…', site_id, nom, icone, membres:[clés : e-mail en minuscules], cree_par, msgs:[les mêmes messages]} ; un message porte ch = son id.
   Hors connexion (démo, bac à sable) : gardée sur cet appareil. Sans réseau : le message attend sur l'appareil (⏳) et part au retour du réseau. ══ */
const PRIV={site:null,k:'',rows:[],at:0,err:'',absent:false,busy:false};
const privKey=()=>{const p=A.state&&A.state.profile;return p&&p.email?String(p.email).toLowerCase():'demo:'+String((A.state&&A.state.userId)||me());};
const enLigne=()=>!!(A.state&&A.state.cloudUser&&A.sync&&A.sync.convPriveList);
const privLS=id=>'trace:convPriv:'+id,PRIV_OUT='trace:convPrivOut';
const privRow=id=>PRIV.rows.find(r=>r.id===id)||null;
const isPriv=id=>typeof id==='string'&&id.charAt(0)==='P'&&!!privRow(id);
const privMembre=r=>!!r&&(r.cree_par===privKey()||(r.membres||[]).includes(privKey())||!!(A.isAdmin&&A.isAdmin()));
const privLive=id=>{const r=privRow(id);return r&&Array.isArray(r.msgs)?r.msgs.filter(m=>m&&!m.deleted&&m.kind!=='chan'):[];};
const privPeutRegler=r=>!!r&&(r.cree_par===privKey()||!!(A.isAdmin&&A.isAdmin()));
/* 08/12 : la copie de l'appareil garde aussi les conversations des AUTRES comptes de cet appareil (personnages de démo, téléphone partagé) : jamais affichées (privMembre), jamais écrasées */
function privLocalSave(){if(!PRIV.site)return;try{let L=[];try{L=JSON.parse(localStorage.getItem(privLS(PRIV.site))||'[]');}catch(e){}const ids=new Set(PRIV.rows.map(r=>r.id));const autres=(Array.isArray(L)?L:[]).filter(r=>r&&r.id&&!ids.has(r.id)&&!privMembre(r));localStorage.setItem(privLS(PRIV.site),JSON.stringify(autres.concat(PRIV.rows)));}catch(e){}}
function privOut(){try{const v=JSON.parse(localStorage.getItem(PRIV_OUT)||'[]');return Array.isArray(v)?v:[];}catch(e){return [];}}
function privOutSet(v){try{localStorage.setItem(PRIV_OUT,JSON.stringify(v));}catch(e){}}
const sansOut=m=>{const x=Object.assign({},m);delete x._out;return x;};
function privSite(){const NET=A.net&&A.net();if(!NET||NET.id==='__vide')return null;const k=NET.id+'|'+privKey();if(PRIV.k!==k){PRIV.k=k;PRIV.site=NET.id; /* 08/12 : chantier OU compte changé (déconnexion, autre personnage) → on relit, filtré pour CE compte */let L=[];try{L=JSON.parse(localStorage.getItem(privLS(NET.id))||'[]');}catch(e){}PRIV.rows=(Array.isArray(L)?L:[]).filter(privMembre);PRIV.at=0;PRIV.err='';PRIV.absent=false;}return NET.id;}
async function privFlush(){const L=privOut();if(!L.length||!enLigne())return;const rest=[];for(const it of L){let r=null;try{r=await A.sync.convPrivePoster(it.id,sansOut(it.m));}catch(e){r={error:String(e)};}if(!r||r.error||r.off)rest.push(it);else{const row=privRow(it.id);const m=row&&(row.msgs||[]).find(x=>x.id===it.m.id);if(m)delete m._out;}}privOutSet(rest);if(rest.length!==L.length)privLocalSave();}
/** relit les conversations privées du chantier ouvert (celles dont je suis membre) ; vrai si quelque chose a changé */
export async function privLoad(force){const site=privSite();if(!site||!enLigne())return false;if(PRIV.busy||(!force&&Date.now()-PRIV.at<20000))return false;PRIV.busy=true;
  try{await privFlush();const r=await A.sync.convPriveList(site);PRIV.at=Date.now();if(PRIV.site!==site)return false;
    if(r&&Array.isArray(r.rows)){const avant=JSON.stringify(PRIV.rows);const out=privOut();
      PRIV.rows=r.rows.map(x=>{const loc=(privRow(x.id)||{}).msgs||[];const ids=new Set((x.msgs||[]).map(m=>m.id));const att=loc.filter(m=>m._out&&!ids.has(m.id)&&out.some(o=>o.m.id===m.id));return Object.assign({},x,{msgs:(Array.isArray(x.msgs)?x.msgs:[]).concat(att)});});
      PRIV.err='';PRIV.absent=false;privLocalSave();return JSON.stringify(PRIV.rows)!==avant;}
    if(r&&r.error){const ch=PRIV.err!==r.error;PRIV.err=r.error;PRIV.absent=!!r.absent;return ch;}return false;}finally{PRIV.busy=false;}} /* 08/12 : une erreur nouvelle redessine (« passe sql/lot_c_0812.sql ») */
/** un message (nouveau ou modifié : tâche prise, faite, supprimé) dans une conversation privée */
async function privPost(id,m){const row=privRow(id);if(!row)return;m.ch=id;const L=row.msgs||(row.msgs=[]);const i=L.findIndex(x=>x.id===m.id);if(i>=0)L[i]=m;else L.push(m);
  if(!enLigne()){privLocalSave();return;}
  m._out=true;privLocalSave();let r=null;try{r=await A.sync.convPrivePoster(id,sansOut(m));}catch(e){r={error:String(e)};}
  if(r&&!r.error&&!r.off){delete m._out;privLocalSave();return;}
  const out=privOut().filter(o=>!(o.id===id&&o.m.id===m.id));out.push({id,m:sansOut(m)});privOutSet(out);
  A.toast(r&&r.error&&!/fetch|network|hors ligne/i.test(r.error)?'Conversation privée : '+r.error:'⏳ Pas de réseau : le message part dès le retour du réseau');}
const findMsg=(C,id)=>(C&&C.msgs.find(x=>x.id===id))||PRIV.rows.reduce((t,r)=>t||(r.msgs||[]).find(x=>x.id===id),null)||null;
/* enregistre un message modifié là où il vit : la conversation du chantier, ou sa conversation privée */
function saveMsg(m){if(m&&isPriv(m.ch)){privPost(m.ch,m);return;}save();}
function curCh(C){const S=A.state;const k=(A.net()||{}).id||'';S.convChBy=S.convChBy||{};if(!(k in S.convChBy)){let v=CH_G;try{v=localStorage.getItem('trace:convCh:'+k)||CH_G;}catch(e){}S.convChBy[k]=v;}let v=S.convChBy[k];if(v!==CH_G&&!chansOf(C).some(c=>c.id===v)&&!isPriv(v)&&!(isVl(v)&&(vlConv()||{}).gid===v.slice(2)))v=CH_G;return v;}
function setCh(v){const S=A.state;const k=(A.net()||{}).id||'';S.convChBy=S.convChBy||{};S.convChBy[k]=v;try{localStorage.setItem('trace:convCh:'+k,v);}catch(e){}}
const chanName=(C,id)=>{if(id===CH_G)return '💬 Général';{const r=privRow(id);if(r)return '🔒 '+r.nom;}const c=chansOf(C).find(x=>x.id===id);return c?(c.chan.icon||'💬')+' '+c.chan.name:'💬 (conversation retirée)';};
const NCOLS=['#1f7a8c','#b5179e','#d1495b','#2a9d8f','#6a4c93','#e07a1f','#3a6ea5','#7a8b2e'];
const nameCol=n=>{let h=0;String(n||'').split('').forEach(c=>{h=(h*31+c.charCodeAt(0))>>>0;});return NCOLS[h%NCOLS.length];};
const hm=x=>{const d=x?new Date(x):null;return d&&!isNaN(d)?d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'';};
const dayLab=d=>{if(!d)return '';const t=todayStr(),y=daysAgo(1);if(d===t)return 'Aujourd\'hui';if(d===y)return 'Hier';const D=new Date(d+'T12:00:00');const s=D.toLocaleDateString('fr-FR',{weekday:'short',day:'2-digit',month:'2-digit'});return d.slice(0,4)===t.slice(0,4)?s:s+' '+d.slice(0,4);};
function convCss(){if(document.getElementById('css-conv-0712'))return;const st=document.createElement('style');st.id='css-conv-0712';st.textContent=[
 '#convview .cvChans{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;margin-bottom:6px;scrollbar-width:thin}',
 '#convview .cvChan{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:40px;padding:0 12px;border-radius:999px;border:1.5px solid var(--line,#ddd);background:var(--surface,#fff);font:inherit;font-size:13px;font-weight:600;color:var(--ink,#222);cursor:pointer;position:relative}',
 '#convview .cvChan.active{background:#1c3d6b;border-color:#1c3d6b;color:#fff}#convview .cvChan .n{font-size:11px;font-weight:700;opacity:.75}#convview .cvChan .neu{width:8px;height:8px;border-radius:50%;background:#25d366;display:inline-block}',
 '#convview .cvChan.add{border-style:dashed;color:#1c3d6b}',
 '#convview .cvList{background:#efeae2;border-radius:12px;padding:8px 8px 10px;gap:0}',
 '#convview .cvMsg{border:0;border-radius:10px;box-shadow:0 1px .5px rgba(11,20,26,.18);background:#fff;max-width:86%;padding:5px 9px 3px;align-self:flex-start;margin-top:8px}',
 '#convview .cvMsg.cont{margin-top:2px}#convview .cvMsg.mine{align-self:flex-end;background:#d9fdd3}',
 '#convview .cvMsg:not(.mine):not(.cont){border-top-left-radius:2px}#convview .cvMsg.mine:not(.cont){border-top-right-radius:2px}',
 '#convview .cvMsg.task{border-left:4px solid #eb6834}#convview .cvMsg.note{border-left:4px solid #1c3d6b}#convview .cvMsg.undo{border-left:4px solid #b8560f;background:#fffaf3}#convview .cvMsg.credit{border-left:4px solid #2a9d5c;background:#f3fbf5}',
 '#convview .cvHead{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;font-size:11.5px;margin-bottom:1px}#convview .cvWho{font-size:12.5px;font-weight:700}',
 '#convview .cvMsg.mine .cvWho,#convview .cvMsg.cont .cvWho{display:none}#convview .cvOther{color:#667781;font-size:11px}#convview .cvDel{margin-left:auto}',
 '#convview .cvMeta{display:flex;justify-content:flex-end;font-size:10.5px;color:#667781;margin-top:1px}',
 '#convview .cvDay{align-self:center;background:#fff;color:#54656f;font-size:11.5px;font-weight:600;border-radius:8px;padding:3px 10px;margin:10px 0 2px;box-shadow:0 1px .5px rgba(11,20,26,.13)}',
 /* 07/12 soir (L30) : façon messagerie — en-tête collant (conversations, filtres sur une ligne qui défile), messages sur toute la hauteur, saisie collée en bas */
 '#convview.cv2{padding:0;display:flex;flex-direction:column;min-height:100%}',
 '#convview.cv2 .cvTop{position:sticky;top:0;z-index:6;background:var(--page,#f4f3ee);padding:8px 10px 6px;box-shadow:0 1px 0 rgba(0,0,0,.06)}',
 '#convview.cv2 .cvH{font-size:15px;margin:0 0 6px}',
 '#convview.cv2 .cvChans{margin:0;padding:0 0 6px;scrollbar-width:none}#convview.cv2 .cvChans::-webkit-scrollbar{display:none}',
 '#convview.cv2 .cvFilters{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;margin:0;padding:0 0 2px;scrollbar-width:none}#convview.cv2 .cvFilters::-webkit-scrollbar{display:none}',
 '#convview.cv2 .cvFilters .chip{flex:0 0 auto;min-height:34px;padding:0 11px;font-size:12.5px;white-space:nowrap}#convview.cv2 .cvFilters select.chip{max-width:170px}',
 '#convview.cv2 .cvRange,#convview.cv2>.card,#convview.cv2>.hint{margin:6px 10px}',
 '#convview.cv2 #cvList{flex:1 0 auto;min-height:40vh;max-height:none;overflow:visible;margin:0;border-radius:0;padding:6px 10px 14px;display:flex;flex-direction:column}',
 '#convview.cv2 #cvList>.card.muted{align-self:center;margin:24px 8px;background:#fffbe6;border-color:#f1e3a6;text-align:center;font-size:13px}',
 '#convview.cv2 .cvMsg{font-size:14.5px;line-height:1.38}#convview .cvCat.d{display:none}#convview .cvHead.vide{display:none}#convview .cvMeta{align-items:center;gap:8px}#convview .cvMeta .cvDel{margin:0;opacity:.45;font-size:11px;padding:0 2px;min-height:0}',
 '#convview.cv2 .cvComposer{position:sticky;bottom:0;z-index:6;margin:0;border:0;border-radius:0;background:#f0f2f5;padding:6px 8px 8px;box-shadow:0 -1px 0 rgba(0,0,0,.08)}',
 '#convview.cv2 .cvAtt{display:flex;gap:6px;overflow-x:auto;padding:0 2px 6px;scrollbar-width:none}#convview.cv2 .cvAtt::-webkit-scrollbar{display:none}',
 '#convview.cv2 .cvPill{flex:0 0 auto;min-height:32px;display:inline-flex;align-items:center;gap:4px;font-size:12.5px;white-space:nowrap}',
 '#convview.cv2 .cvCatPick{border:1px solid #d1d7db;background:#fff;border-radius:999px;padding:0 10px;font:inherit;font-size:12.5px;font-weight:600;color:#3b4a54;cursor:pointer}',
 '#convview.cv2 .cvRow{display:flex;align-items:flex-end;gap:4px}',
 '#convview.cv2 .cvRow textarea{flex:1 1 auto;min-width:0;min-height:44px;max-height:150px;margin:0;border:0;border-radius:22px;padding:11px 15px;background:#fff;font-size:15.5px;line-height:1.35;resize:none;box-shadow:0 1px .5px rgba(11,20,26,.12)}',
 '#convview.cv2 .cvIco{flex:none;width:42px;height:44px;border:0;background:none;border-radius:50%;font-size:22px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#54656f;padding:0}',
 '#convview.cv2 .cvIco.cvPlus{font-size:26px;font-weight:300}#convview.cv2 .cvIco.cvPlus.on{background:#d9dee2}',
 '#convview.cv2 .cvSendB{flex:none;width:48px;height:48px;min-height:48px;border-radius:50%;padding:0;font-size:20px;background:#00a884;border-color:#00a884;color:#fff;display:inline-flex;align-items:center;justify-content:center}',
 '#convview.cv2 .cvMore{background:#fff;border-radius:14px;padding:10px;margin:0 2px 8px;box-shadow:0 1px 3px rgba(0,0,0,.12)}#convview.cv2 .cvMoreT{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#667781;margin-bottom:6px}',
 '#convview.cv2 .cvMore .cvCats{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}#convview.cv2 .cvTaskTog{display:inline-flex;min-height:40px;align-items:center;gap:6px}',
 '#convview.cv2 .cvTaskRow{background:#fff;border-radius:12px;padding:8px;margin:0 2px 6px}',
 '@media (max-width:700px){#convview.cv2 .cvH{display:none}#convview.cv2 #cvList{padding-right:20px}}',
 /* la bulle de l'assistant (bord droit) se range en fine languette sur la conversation : elle ne cache plus l'heure des messages */
 'body:has(#view-conv.active) #ia-root:not(.open) .ia-btn{width:14px;padding:0;font-size:0;border-radius:10px 0 0 10px;opacity:.7}',
 '#convview .cvPrivInfo{margin:0 0 6px;padding:6px 10px;border-radius:10px;background:#eef4fd;color:#1c3d6b;font-size:12.5px}',
 '.cvPrivT{display:flex;align-items:center;gap:8px;min-height:44px;margin:4px 0;font-size:14px}.cvPrivT input{width:20px;height:20px}',
 '.cvMemS{margin:6px 0 2px;min-height:44px}.cvMemN{font-size:12.5px;font-weight:700;color:#1c3d6b;margin:4px 0}.cvMemG{border-bottom:1px solid #e3e1da;padding-bottom:2px}.cvMemGh{display:flex;align-items:center;gap:6px;padding:8px 0 4px;position:sticky;top:0;background:#fff;z-index:1}.cvMemGh .chip{margin-left:auto;min-height:36px}'+
 '.cvMemQ{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.cvMemL{max-height:42vh;overflow:auto;border:1px solid var(--line,#e3e1da);border-radius:10px;padding:2px 8px}.cvMem{display:flex;align-items:center;gap:10px;min-height:44px;border-bottom:1px solid #f0eee8;font-size:13.5px}.cvMem input{width:20px;height:20px;flex:0 0 auto}',
 '@media (min-width:900px){#convview.cv2{max-width:1000px;margin:0 auto;border-left:1px solid #e3e1da;border-right:1px solid #e3e1da;background:#fff}#convview.cv2 .cvMsg{font-size:15.5px;max-width:72%}#convview.cv2 .cvH{font-size:18px}#convview.cv2 #cvList{padding:10px 18px 18px}#convview.cv2 .cvComposer{padding:8px 14px 12px}}'].join('');document.head.appendChild(st);}

function save(){A.saveNet('conv');}
function draft(){const S=A.state;if(!S.convDraft)S.convDraft={text:'',photos:[],pos:null,line:null,pk:null,near:null,task:null,to:TOUS,cat:'divers'};return S.convDraft;}
const me=()=>A.userName();
const isMine=m=>m.kind==='task'&&m.task&&(m.task.to===TOUS||m.task.to===me());
/* ---------- filtres (plusieurs cochables, mémorisés sur l'appareil), période (du / au), non-lus ---------- */
const CATS={msg:m=>m.kind==='msg'||m.kind==='note',notes:m=>!!m.pos,open:m=>m.kind==='task'&&m.task&&!m.task.done,mine:m=>m.kind==='task'&&m.task&&!m.task.done&&isMine(m),done:m=>m.kind==='task'&&m.task&&m.task.done,undo:m=>m.kind==='undo'||m.kind==='credit'};
function filtersOf(){const S=A.state;if(!Array.isArray(S.convFilters))S.convFilters=[];return S.convFilters;} // le temps de la session : au prochain lancement, tout est affiché (les pastilles du plan suivent ces filtres)
function setFilters(f){A.state.convFilters=f;}
function toggleFilter(k){const f=filtersOf().slice();if(k==='all'){setFilters([]);return;}const i=f.indexOf(k);if(i>=0)f.splice(i,1);else f.push(k);setFilters(f);}
const dayOf=m=>{const d=m.at?new Date(m.at):null;if(!d||isNaN(d))return '';return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function inRange(m){const r=A.state.convRange;if(!r||(!r.from&&!r.to))return true;const d=dayOf(m);if(r.from&&d<r.from)return false;if(r.to&&d>r.to)return false;return true;}
// ce qui est visible = catégories cochées (aucune = tout) ET période : vaut pour la liste ET pour les pastilles du plan
export function convVisible(m){const f=filtersOf();const cat=!f.length||f.some(k=>CATS[k]&&CATS[k](m));const tc=A.state.convCat;const typeOk=!tc||(m.kind!=='undo'&&m.kind!=='credit'&&catOf(m).k===tc);return cat&&typeOk&&inRange(m);}
/* sur le PLAN (Ethan 09/10 : « une tâche faite, il ne faut pas que le check vert reste sur le plan, sinon en fin de chantier c'est complètement pollué ») :
   par défaut = tâches à faire + notes des 7 derniers jours ; les tâches faites et l'ancien ne reviennent que si on le demande (📅 période, filtre « ✓ Faites », ou 👁 « tout l'historique ») */
const RECENT_DAYS=7;
export function convOnPlan(m){if(!convVisible(m))return false;const S=A.state;const r=S.convRange;const all=!!(S.show&&S.show.convAll)||!!(r&&(r.from||r.to));if(all)return true;
  if(m.kind==='task'&&m.task){if(!m.task.done)return true;return filtersOf().includes('done');}
  return dayOf(m)>=daysAgo(RECENT_DAYS);}
const todayStr=()=>dayOf({at:new Date().toISOString()});const daysAgo=n=>dayOf({at:new Date(Date.now()-n*864e5).toISOString()});
const seenKey=()=>'trace:convSeen:'+((A.net()||{}).id||'');const getSeen=()=>{try{return localStorage.getItem(seenKey())||'';}catch(e){return '';}};const setSeen=v=>{try{localStorage.setItem(seenKey(),v);}catch(e){}};
export function unreadMsgs(){const C=convOf();if(!C)return [];const seen=getSeen();return live(C).filter(m=>m.by!==me()&&(m.at||'')>seen);}
export function openTasksForMe(){const C=convOf();if(!C)return [];const site=(A.net()||{}).id;return live(C).filter(m=>m.kind==='task'&&m.task&&!m.task.done&&isMine(m)).concat(PRIV.site===site?PRIV.rows.flatMap(r=>privLive(r.id)).filter(m=>m.kind==='task'&&m.task&&!m.task.done&&isMine(m)):[]);} /* 07/12 nuit : + les tâches des conversations privées */
/* ---------- pose d'une note sur le plan ---------- */
export function convStartPose(on){const S=A.state;if(on&&!A.can('conv.post')){A.toast('Tu n\'as pas le droit d\'écrire dans la conversation');return;}
  S.convPose=on?{}:null;if(on){S.tab='plan';A.closeSheet();A.toast('Touche le plan à l\'endroit de la note');}A.renderAll();}
export function convTap(wx,wy){const S=A.state;const d=draft();d.pos=[+wx.toFixed(2),+wy.toFixed(2)];d.line=null;d.pk=null;d.near=null;
  try{const n=A.nearestOnLines(wx,wy);const k=S.view.k;if(n&&n.d<=40/k){d.line=n.line;d.pk=+Math.max(0,n.m).toFixed(1);}}catch(e){}
  try{d.near=A.nearWelds?A.nearWelds(wx,wy):null;}catch(e){}
  S.convPose=null;S.tab='conv';A.renderAll();A.toast('Position posée — écris ta note ('+locText(d)+')');
  setTimeout(()=>{const ta=document.getElementById('cvText');if(ta)ta.focus();},50);}
const lineName=id=>{const l=A.lineOf(id);return l?(l.name||id):id;};
/* où c'est (Ethan 09/10 : « les "Ligne L13 · PK 20 m" pour localiser, on s'en fout, personne va comprendre ça ») : par les n° de soudure voisins —
   « entre S-0023 et S-0024 », « à 3 m de S-0024 » ; le nom de la ligne n'est ajouté que s'il parle (« Rue de la Gare », pas « Ligne L13 » ni « Antenne A2 ») */
const lineTalks=n=>{const r=String(n||'').replace(/\b(ligne|antenne|branche|conduite|tron[cç]on|principale|secondaire|aller|retour)\b/gi,' ').replace(/\b[A-Z]{0,2}\d+[a-z]?\b/g,' ').replace(/\bDN\s*\d+\b/gi,' ');return (r.match(/[A-Za-zÀ-ÿ]{3,}/g)||[]).length>0;};
export function locText(m){const n=Array.isArray(m.near)?m.near:null;const ln=m.line&&lineTalks(lineName(m.line))?lineName(m.line):'';const f1=v=>A.fmt(Math.round(v*10)/10);
  if(!n||!n.length)return ln?ln+(m.pk!=null?' · PK '+A.fmt(m.pk)+' m':''):(m.line?'PK '+A.fmt(m.pk)+' m':'voir sur le plan');
  const a=n[0];let t;
  const b=n.find(x=>x!==a&&x.line===a.line&&x.cond===a.cond&&Math.abs(x.idx-a.idx)===1&&a.m!=null&&x.m!=null&&m.pk!=null&&m.line===a.line&&(x.m-m.pk)*(a.m-m.pk)<0);
  if(a.d<1.5)t='sur '+a.id;else if(b)t='entre '+(a.m<b.m?a.id:b.id)+' et '+(a.m<b.m?b.id:a.id);else t='à '+f1(a.d)+' m de '+a.id;
  return ln?t+' · '+ln:t;}
/* ---------- rendu de l'onglet ---------- */
export function renderConv(){const el=document.getElementById('convview');if(!el)return;const C=convOf();const esc=A.esc;const S=A.state;
  if(!C){el.innerHTML='<h2 class="vt">Conversation</h2><div class="card muted">Ouvre un chantier.</div>';return;}
  const f=filtersOf();const r=S.convRange||null;const hasRange=!!(r&&(r.from||r.to));
  if(S.convSeenMark===undefined)S.convSeenMark=getSeen(); // repère des non-lus au moment où on ouvre l'onglet (sert à l'alerte « masqués par tes filtres »)
  privSite();if(enLigne()&&!PRIV.busy&&Date.now()-PRIV.at>20000)privLoad(false).then(ch=>{if(ch&&document.getElementById('convview'))renderConv();}).catch(()=>{}); /* 07/12 nuit (lot C) : conversations privées */
  convCss();const cur=curCh(C);const chans=chansOf(C);const pv=isPriv(cur)?privRow(cur):null;const taskF=f.some(k=>k==='open'||k==='mine'||k==='done');const inVl=isVl(cur);const inCh=m=>inVl?(chOf(m)===CH_G||!!m._vl):(chOf(m)===cur||(taskF&&m.kind==='task')); /* 10/12 (lot V) : fil de la ville = Général d'ici + Général des autres chantiers */ /* 07/12 : la conversation choisie ; une tâche reste visible de partout avec les filtres de tâches */
  const pubAll=live(C).filter(m=>mvRecIn('conv',m,[m.line]));const vlc=vlConv();const vlF=vlc?villeConvForeign(vlc,()=>{if(A.state.tab==='conv'&&document.getElementById('convview'))renderConv();}):[];const allCh=pv?privLive(cur):(inVl?pubAll.concat(vlF):pubAll); /* 10/12 (lot V) */ /* 07/12 nuit : une conversation privée a ses propres messages */
  const all=allCh.filter(inCh).slice().sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));const unreadBefore=all.filter(m=>m.by!==me()&&(m.at||'')>S.convSeenMark);const hiddenUnread=unreadBefore.filter(m=>!convVisible(m));setSeen(new Date().toISOString()); // vu = lu
  const msgs=all.filter(convVisible);const nMsg=all.filter(m=>m.kind==='msg'||m.kind==='note').length,nUndo=all.filter(m=>m.kind==='undo'||m.kind==='credit').length;
  const fmtD=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'…';
  const nOpen=allCh.filter(m=>m.kind==='task'&&m.task&&!m.task.done).length,nMine=openTasksForMe().length;
  const srcOf=id=>isPriv(id)?privLive(id):pubAll;const neuOf=id=>!isVl(id)&&srcOf(id).some(m=>chOf(m)===id&&m.by!==me()&&(m.at||'')>S.convSeenMark);const nOf=id=>isVl(id)?pubAll.filter(m=>chOf(m)===CH_G).length+vlF.length:srcOf(id).filter(m=>chOf(m)===id).length;
  const chip0=(id,icon,name)=>`<button type="button" class="cvChan${cur===id?' active':''}" data-cvch="${esc(id)}" role="tab" aria-selected="${cur===id}">${icon} ${esc(name)}<span class="n">${nOf(id)}</span>${cur!==id&&neuOf(id)?'<i class="neu" title="nouveaux messages"></i>':''}</button>`;
  const curChan=chans.find(c=>c.id===cur)||null;const canChEdit=pv?privPeutRegler(pv):!!(curChan&&(curChan.by===me()||A.can('conv.task')));
  const chBar=`<div class="cvChans" role="tablist" aria-label="Conversations du chantier">${chip0(CH_G,'💬','Général')}${vlc?chip0(VL+vlc.gid,'📍','Toute la ville · '+vlc.nom):''}${chans.map(c=>chip0(c.id,c.chan.icon||'💬',c.chan.name)).join('')}${PRIV.rows.filter(privMembre).map(r=>chip0(r.id,'🔒',(r.icone&&r.icone!=='🔒'&&r.icone!=='💬'?r.icone+' ':'')+r.nom)).join('')}${A.can('conv.post')?'<button type="button" class="cvChan add" data-cvchnew="1" title="Un fil à part : organisation des chefs, photos des barrières…">＋ Conversation</button>':''}${canChEdit?'<button type="button" class="cvChan" data-cvchedit="1" title="'+(pv?'Nom et membres de cette conversation privée':'Renommer cette conversation')+'">✎</button>':''}</div>${pv?`<div class="cvPrivInfo">🔒 <b>Conversation privée</b> · ${(pv.membres||[]).length} membre${(pv.membres||[]).length>1?'s':''} : ${esc(privNoms(pv).join(', ').replace(/\.$/,''))}. Les autres ne la voient pas.</div>`:PRIV.err&&PRIV.absent&&A.isAdmin&&A.isAdmin()?'<div class="cvPrivInfo" style="background:#fff4d6">🔒 Conversations privées : passe <b>sql/lot_c_0812.sql</b> dans Supabase (1 min).</div>':''}`;const pend=pendingUndos();const canVal=A.undo&&A.undo.canValidate();
  const chip=(k,l)=>`<button class="chip ${k==='all'?(!f.length?'active':''):(f.includes(k)?'active':'')}" data-cvf="${k}" title="${k==='all'?'tout afficher':'cocher / décocher (plusieurs possibles)'}">${l}</button>`;
  const d=draft();const canPost=A.can('conv.post'),canTask=A.can('conv.task');const groups=peopleGroups();
  el.classList.add('cv2'); /* 07/12 soir (Ethan, Word v2 L30 : « fonctionnel ; maintenant un gros travail visuel sur téléphone, aussi beau et fluide que Messages / WhatsApp ; sur PC c'est un peu petit ») */
  el.innerHTML=`<div class="cvTop"><h2 class="vt cvH">Conversation — ${esc(A.net().name||'')}</h2>${chBar}
  <div class="cvFilters">${chip('all','Tout ('+all.length+')')}${chip('msg','💬 Messages ('+nMsg+')')}${chip('notes','📍 Sur le plan ('+all.filter(m=>m.pos).length+')')}${chip('open','☐ À faire ('+nOpen+')')}${chip('mine','👤 Mes tâches ('+nMine+')')}${chip('done','✓ Faites')}${nUndo?chip('undo','🛡 Annulations ('+nUndo+')'+(pend.length?' <b>'+pend.length+' à valider</b>':'')):''}<button class="chip ${hasRange?'active':''}" data-cvrange="1" title="n'afficher qu'une période (liste et pastilles du plan)">📅 ${hasRange?'du '+fmtD(r.from)+' au '+fmtD(r.to):'Période'}</button><select id="cvCatSel" class="chip ${S.convCat?'active':''}" title="n'afficher qu'un type (liste et pastilles du plan)"><option value="">Type : tous</option>${CAT_DEF.map(([k,i,l])=>{const n=all.filter(m=>m.kind!=='undo'&&m.kind!=='credit'&&catOf(m).k===k).length;return n||S.convCat===k?`<option value="${k}" ${S.convCat===k?'selected':''}>${i} ${esc(l)} (${n})</option>`:'';}).join('')}</select></div></div>
  ${S.convRangeUI||hasRange?`<div class="cvRange"><label>du <input type="date" id="cvDFrom" class="f" value="${esc(r&&r.from||'')}"></label><label>au <input type="date" id="cvDTo" class="f" value="${esc(r&&r.to||'')}"></label><button class="btn sm" data-cvpre="today">Aujourd'hui</button><button class="btn sm" data-cvpre="7">7 jours</button><button class="btn sm" data-cvpre="30">30 jours</button><button class="btn sm" data-cvpre="clear">✕ Toute la période</button><span class="hint" style="margin:0;flex-basis:100%">La période vaut aussi pour les pastilles du plan d'ensemble — utile pour prouver ce qui était en place tel jour (balisage, fermeture…).</span></div>`:''}
  ${hiddenUnread.length?`<div class="card" style="background:#eef3fb;border-color:#9ec5f4;padding:8px 10px;font-size:12.5px">👁 <b>${hiddenUnread.length} message${hiddenUnread.length>1?'s':''} non lu${hiddenUnread.length>1?'s':''}</b> masqué${hiddenUnread.length>1?'s':''} par tes filtres ou la période. <button class="lnk" data-cvf="all" style="font-weight:700">Tout afficher</button></div>`:''}
  ${msgs.length!==all.length&&!hiddenUnread.length?`<div class="hint" style="margin:0 0 4px">${all.length-msgs.length} message${all.length-msgs.length>1?'s':''} masqué${all.length-msgs.length>1?'s':''} par les filtres${hasRange?' et la période':''}.</div>`:''}${pend.length&&canVal?`<div class="card" style="background:#fff7ec;border-color:#f2c38a;padding:8px 10px;font-size:12.5px">🛡 <b>${pend.length} demande${pend.length>1?'s':''} d'annulation</b> attend${pend.length>1?'ent':''} ta validation — ${pend.map(m=>esc(m.by)).filter((v,i,a)=>a.indexOf(v)===i).join(', ')}.</div>`:''}
  <div class="cvList" id="cvList">${msgs.length?(()=>{let h='',pd='',pv=null;msgs.forEach(m=>{const d=dayOf(m);if(d!==pd){h+=`<div class="cvDay">${esc(dayLab(d))}</div>`;pd=d;pv=null;}const cont=!!(pv&&pv.by===m.by&&!['undo','credit'].includes(pv.kind)&&!['undo','credit'].includes(m.kind)&&chOf(pv)===chOf(m)&&((pv._vl||{}).sid||'')===((m._vl||{}).sid||'')&&(Date.parse(m.at)-Date.parse(pv.at))<10*60e3);h+=msgHTML(m,{cont,other:m._vl?'📍 '+m._vl.nm:(inVl&&vlc?'📍 '+(A.net().name||''):(chOf(m)!==cur?chanName(C,chOf(m)):'')),ro:!!m._vl});pv=m;});return h;})():`<div class="card muted">${cur===CH_G?'Rien pour l\'instant. Une note, une photo, une tâche : tout ce qui se dit sur le chantier reste ici, daté et signé.':'Rien encore dans « '+esc(chanName(C,cur))+' » : écris le premier message.'}</div>`}</div>
  ${canPost?`<div class="cvComposer">
    <div class="cvAtt">${(()=>{const c=CAT_DEF.find(x=>x[0]===(d.cat||'divers'))||CAT_DEF[CAT_DEF.length-1];return `<button type="button" class="cvPill cvCatPick" data-cvmore="1" title="Le type du message : il donne l'icône de la pastille sur le plan">${c[1]} ${esc(c[2])} ▾</button>`;})()}${d.pos?`<span class="pill hot cvPill" data-cvpos="x">📍 ${esc(locText(d))} <span class="x">✕</span></span>`:''}${d.photos.map((p,i)=>`<span class="pill cvPill" data-cvph="${i}"><img src="${p}" style="height:28px;border-radius:4px;vertical-align:middle"> <span class="x">✕</span></span>`).join('')}${canTask&&d.task?'<span class="pill hot cvPill">☐ Tâche à faire</span>':''}</div>
    ${canTask&&d.task?`<div class="cvTaskRow"><b>Pour</b> <select id="cvTo" class="f"><option value="${TOUS}" ${d.to===TOUS?'selected':''}>À traiter — n'importe qui (non attribuée)</option>${groups.map(g=>`<optgroup label="${esc(g.label)}">${g.people.map(p=>`<option value="${esc(p.name)}" ${d.to===p.name?'selected':''}>${esc(p.label)}</option>`).join('')}</optgroup>`).join('')}</select><span class="hint" style="margin:0">La personne la voit dans « 👤 Mes tâches » (pastille sur l'onglet) et la déclare faite, photo à l'appui. Non attribuée : tout le monde la voit, le premier qui la prend la garde.</span></div>`:''}
    <div class="cvMore"${S.convMore?'':' hidden'}>
      <div class="cvMoreT">Type du message</div><div class="cvCats">${CAT_DEF.map(([k,i,l,h])=>`<button class="chip ${(d.cat||'divers')===k?'active':''}" data-cvcat="${k}" title="${esc(h)}">${i} ${esc(l)}</button>`).join('')}</div>
      ${canTask?`<label class="pill cvTaskTog ${d.task?'hot':''}" style="cursor:pointer"><input type="checkbox" id="cvTask" ${d.task?'checked':''}> ☐ C'est une tâche à faire</label>`:''}
      <div class="hint" style="margin-top:6px">Une note placée sur le plan (📍) apparaît en pastille au bon endroit, avec l'icône de son type ; une tâche reste « à faire » tant que la personne ne l'a pas déclarée faite, photo à l'appui. Sur le plan : tâches à faire + notes des ${RECENT_DAYS} derniers jours ; l'historique complet avec 📅 Période ou 👁 « tout l'historique ».</div></div>
    <div class="cvRow"><button type="button" class="cvIco cvPlus${S.convMore?' on':''}" data-cvmore="1" aria-label="Type, tâche" title="Type du message, tâche à faire">＋</button>
      <textarea id="cvText" class="f" rows="1" placeholder="${d.task?'Quoi faire ?':pv?'Message privé · '+esc(pv.nom):inVl?'Message · part dans « '+esc(A.net().name||'')+' », lu par toute la ville':cur!==CH_G?'Message · '+esc((curChan&&curChan.chan.name)||''):'Message'}">${esc(d.text)}</textarea>
      ${d.pos||pv?'':`<button type="button" class="cvIco" id="cvPose" aria-label="Placer sur le plan" title="Placer sur le plan">📍</button>`}<label class="cvIco" title="Photo" aria-label="Photo">📷<input type="file" accept="image/*" capture="environment" id="cvPhoto" style="display:none" multiple></label>
      <button class="btn primary cvSendB" id="cvSend" aria-label="Envoyer" title="Envoyer">➤</button></div></div>`:
'<div class="hint">Lecture seule : ton compte ne peut pas écrire dans la conversation.</div>'}`;
  el.querySelectorAll('[data-cvch]').forEach(b=>b.onclick=()=>{setCh(b.dataset.cvch);renderConv();}); /* 07/12 : changer de conversation */
  {const nb=el.querySelector('[data-cvchnew]');if(nb)nb.onclick=()=>chanForm(null);const eb=el.querySelector('[data-cvchedit]');if(eb)eb.onclick=()=>chanForm(cur);}
  el.querySelectorAll('[data-cvf]').forEach(b=>b.onclick=()=>{if(b.dataset.cvf==='all'){setFilters([]);S.convRange=null;S.convRangeUI=false;S.convCat=null;}else toggleFilter(b.dataset.cvf);renderConv();A.renderPlan();});
  const rb=el.querySelector('[data-cvrange]');if(rb)rb.onclick=()=>{S.convRangeUI=!S.convRangeUI;if(!S.convRangeUI&&!hasRange)S.convRange=null;renderConv();};
  const setRange=(from,to)=>{S.convRange={from:from||'',to:to||''};S.convRangeUI=true;renderConv();A.renderPlan();};
  const fi=el.querySelector('#cvDFrom'),ti=el.querySelector('#cvDTo'); /* ids distincts du select « Pour » (#cvTo) */if(fi)fi.onchange=()=>setRange(fi.value,ti?ti.value:'');if(ti)ti.onchange=()=>setRange(fi?fi.value:'',ti.value);
  el.querySelectorAll('[data-cvpre]').forEach(b=>b.onclick=()=>{const p=b.dataset.cvpre;if(p==='clear'){S.convRange=null;S.convRangeUI=false;renderConv();A.renderPlan();return;}if(p==='today')setRange(todayStr(),todayStr());else setRange(daysAgo(+p),todayStr());});
  const ta=el.querySelector('#cvText');const grow=()=>{if(!ta)return;ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight+2,150)+'px';};if(ta){ta.oninput=()=>{d.text=ta.value;grow();};grow();}
  el.querySelectorAll('[data-cvmore]').forEach(b=>b.onclick=()=>{d.text=ta?ta.value:d.text;S.convMore=!S.convMore;renderConv();}); /* 07/12 soir : ＋ = type du message, tâche */
  const pose=el.querySelector('#cvPose');if(pose)pose.onclick=()=>{d.text=ta?ta.value:d.text;convStartPose(true);};
  el.querySelectorAll('[data-cvpos]').forEach(x=>x.onclick=()=>{d.pos=null;d.line=null;d.pk=null;renderConv();});
  el.querySelectorAll('[data-cvph]').forEach(x=>x.onclick=()=>{d.photos.splice(+x.dataset.cvph,1);renderConv();});
  const ph=el.querySelector('#cvPhoto');if(ph)ph.onchange=async e=>{d.text=ta?ta.value:d.text;for(const f0 of [...e.target.files]){const dat=await A.compressPhoto(f0);d.photos.push(dat);}renderConv();};
  const tk=el.querySelector('#cvTask');if(tk)tk.onchange=()=>{d.text=ta?ta.value:d.text;d.task=tk.checked?{}:null;renderConv();};
  const to=el.querySelector('#cvTo');if(to)to.onchange=()=>{d.to=to.value;};
  el.querySelectorAll('[data-cvcat]').forEach(b=>b.onclick=()=>{d.text=ta?ta.value:d.text;d.cat=b.dataset.cvcat;S.convMore=false;renderConv();});
  const cs=el.querySelector('#cvCatSel');if(cs)cs.onchange=()=>{S.convCat=cs.value||null;renderConv();A.renderPlan();};
  const send=el.querySelector('#cvSend');if(send)send.onclick=()=>post(ta?ta.value:d.text);
  el.querySelectorAll('[data-cvdone]').forEach(b=>b.onclick=()=>doneModal(b.dataset.cvdone));
  el.querySelectorAll('[data-cvundo]').forEach(b=>b.onclick=()=>decideUndo(b.dataset.cvundo,b.dataset.cvact));
  el.querySelectorAll('[data-cvtake]').forEach(b=>b.onclick=()=>{const m=findMsg(C,b.dataset.cvtake);if(!m||!m.task||m.task.done)return;m.task.to=me();m.task.takenBy=me();m.task.takenAt=new Date().toISOString();touch(m);saveMsg(m);renderConv();convBadge();A.toast('Tâche prise — elle est dans « Mes tâches »');});
  el.querySelectorAll('[data-cvgo]').forEach(b=>b.onclick=()=>{const m=findMsg(C,b.dataset.cvgo);if(!m||!m.pos)return;S.tab='plan';A.renderAll();setTimeout(()=>A.centerOn&&A.centerOn(m.pos[0],m.pos[1],Math.max(S.view.k,6)),30);});
  el.querySelectorAll('[data-cvdel]').forEach(b=>b.onclick=()=>{if(!confirm('Supprimer ce message ?'))return;const m=findMsg(C,b.dataset.cvdel);if(m){m.deleted=true;m.deletedBy=me();touch(m);saveMsg(m);}else save();renderConv();convBadge();A.renderPlan();});
  el.querySelectorAll('[data-cvimg]').forEach(i=>i.onclick=()=>{const w=window.open('about:blank');if(w){w.document.write(`<img src="${i.dataset.cvimg}" style="max-width:100%">`);w.document.close();}});
  if(S.convFocus){const b=el.querySelector(`[data-cvid="${CSS.escape(S.convFocus)}"]`);if(b){b.scrollIntoView({block:'center'});b.classList.add('flash');}S.convFocus=null;}
  else{const L=el.querySelector('#cvList');if(L)L.scrollTop=L.scrollHeight;const V=el.closest('.view');if(V&&!S.convMore)V.scrollTop=V.scrollHeight;}} /* 07/12 soir : la vue défile, la zone de saisie reste en bas : on arrive sur les derniers messages */
function undoHTML(m){const esc=A.esc;const u=m.undo;const canVal=A.undo&&A.undo.canValidate();const what=u.what==='suppl'?'le retrait de la soudure ajoutée <b>'+esc(u.weldId)+'</b>':'l\'annulation de l\'étape <b>'+esc(String(u.n))+'</b> de <b>'+esc(u.weldId)+'</b>';
  const st=u.status==='pending'?'<span class="tag" style="background:#eb6834">⏳ à valider</span>':u.status==='done'?'<span class="tag" style="background:#0ca30c">✓ validée</span>':u.status==='credited'?'<span class="tag" style="background:#2a9d5c">＋ crédit redonné</span>':'<span class="tag" style="background:#8a877f">✕ refusée</span>';
  return `<div class="cvMsg undo" data-cvid="${esc(m.id)}"><div class="cvHead"><b>${esc(m.by||'')}</b> · ${dhFR(m.at)} · 🛡 demande d'annulation</div>
   <div class="cvTask ${u.status!=='pending'?'done':''}">${st} ${esc(m.by)} demande ${what}${m.text?' — « '+esc(m.text)+' »':''}${u.limit?' <span style="color:#b8560f;font-weight:700">· limite d\'annulations atteinte cette semaine</span>':u.left!=null?' <span class="dim">· '+u.used+' annulation'+(u.used>1?'s':'')+' déjà cette semaine</span>':''}
   ${u.status!=='pending'?`<br><span class="dim">${u.status==='done'?'validée et exécutée':u.status==='credited'?'crédit redonné (à lui de faire l\'annulation)':'refusée'} le ${dhFR(u.decidedAt)} par <b>${esc(u.decidedBy||'')}</b>${u.note?' : '+esc(u.note):''}</span>`:''}</div>
   ${u.status==='pending'&&canVal?`<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm primary" data-cvundo="${esc(m.id)}" data-cvact="ok">✓ Valider : ${u.what==='suppl'?'retirer la soudure':'annuler l\'étape'}</button><button class="btn sm" data-cvundo="${esc(m.id)}" data-cvact="credit">＋ Redonner 1 crédit à ${esc(m.by)}</button><button class="btn sm" data-cvundo="${esc(m.id)}" data-cvact="no" style="color:#d03b3b">✕ Refuser</button></div>`:''}</div>`;}
function creditHTML(m){const esc=A.esc;const c=m.credit||{};return `<div class="cvMsg credit" data-cvid="${esc(m.id)}"><div class="cvHead"><b>${esc(m.by||'')}</b> · ${dhFR(m.at)} · 🛡 crédits</div><div class="cvText">＋ ${c.n||1} crédit${(c.n||1)>1?'s':''} d'annulation redonné${(c.n||1)>1?'s':''} à <b>${esc(c.to||'')}</b>${m.text?' — '+esc(m.text):''}</div></div>`;}
function pendingUndos(){const C=convOf();if(!C)return [];return live(C).filter(m=>m.kind==='undo'&&m.undo&&m.undo.status==='pending');}
function decideUndo(id,act){const C=convOf();const m=C&&C.msgs.find(x=>x.id===id);if(!m||!m.undo||m.undo.status!=='pending')return;if(!(A.undo&&A.undo.canValidate())){A.toast('Réservé au chef');return;}
  if(act==='credit'){const n=1;const cid=newId(C);const at0=new Date().toISOString();C.msgs.push({id:cid,at:at0,upd:at0,by:me(),text:'',photos:[],pos:null,kind:'credit',credit:{to:m.by,n}});m.undo.status='credited';m.undo.decidedBy=me();m.undo.decidedAt=new Date().toISOString();touch(m);save();renderConv();convBadge();A.toast(n+' crédit redonné à '+m.by+' — il peut annuler lui-même');return;}
  if(act==='no'){const note=prompt('Motif du refus (facultatif)','');if(note===null)return;m.undo.status='refused';m.undo.decidedBy=me();m.undo.decidedAt=new Date().toISOString();m.undo.note=note.trim();touch(m);save();renderConv();convBadge();A.toast('Demande refusée');return;}
  const err=A.undo.apply(m,me());if(err){A.toast('Impossible : '+err);return;}m.undo.status='done';m.undo.decidedBy=me();m.undo.decidedAt=new Date().toISOString();touch(m);save();renderConv();convBadge();A.toast((m.undo.what==='suppl'?'Soudure retirée':'Étape '+m.undo.n+' annulée')+' — demande de '+m.by+' validée');}
function msgHTML(m,o){o=o||{};if(m.kind==='undo'&&m.undo)return undoHTML(m);if(m.kind==='credit')return creditHTML(m);const esc=A.esc;const t=m.task;const ro=!!o.ro; /* 10/12 (lot V) : message d'un autre chantier de la ville — lecture seule */const mine=m.by===me()&&!ro;const canClose=!ro&&t&&!t.done&&(isMine(m)||A.can('conv.task'));
  /* 07/12 (Ethan : « que la conversation ressemble à une discussion de groupe WhatsApp : des bulles, le nom de qui écrit ») : bulle à droite pour soi, à gauche pour les autres,
     le nom en couleur (pas pour soi ni pour un message qui suit le précédent du même auteur), l'heure en bas ; le jour en séparateur */
  const dv=catOf(m).k==='divers';const headVide=(mine||o.cont)&&dv&&!m.pos&&!o.other; /* 07/12 soir : « Divers » sans icône ; ✕ à côté de l'heure ; pas de ligne d'en-tête vide */
  return `<div class="cvMsg ${m.kind} ${mine?'mine':''}${o.cont?' cont':''}" data-cvid="${esc(m.id)}"><div class="cvHead${headVide?' vide':''}"><span class="cvCat${dv?' d':''}" title="${esc(catOf(m).label)}">${catOf(m).icon}</span> <b class="cvWho" style="color:${nameCol(m.by)}">${esc(m.by||'')}</b>${o.other?` <span class="cvOther">· ${esc(o.other)}</span>`:''}${m.pos?(ro?` <span class="dim">📍 sur son plan</span>`:` <button class="lnk" data-cvgo="${esc(m.id)}">📍 ${esc(locText(m))}</button>`):''}</div>
   ${m.kind==='task'?`<div class="cvTask ${t.done?'done':''}"><span class="tag">${t.done?'✓ fait':'☐ à faire'}</span> ${t.to===TOUS?'<b>à traiter</b> — non attribuée':'pour <b>'+esc(t.to)+'</b>'}${t.takenBy&&!t.done?` <span class="dim">(prise par ${esc(t.takenBy)} le ${dhFR(t.takenAt)})</span>`:''}${t.done?` — le ${dhFR(t.doneAt)} par <b>${esc(t.doneBy||'')}</b>${t.doneNote?' : '+esc(t.doneNote):''}`:''}</div>`:''}
   ${m.text?`<div class="cvText">${esc(m.text)}</div>`:''}
   ${(m.photos||[]).length?`<div class="cvPh">${m.photos.map(p=>`<img src="${esc(p)}" data-cvimg="${esc(p)}" loading="lazy">`).join('')}</div>`:''}
   ${t&&t.done&&(t.donePhotos||[]).length?`<div class="cvPh"><span class="dim" style="font-size:11px;width:100%">photo du travail fait :</span>${t.donePhotos.map(p=>`<img src="${esc(p)}" data-cvimg="${esc(p)}" loading="lazy">`).join('')}</div>`:''}
   ${canClose?`<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${t.to===TOUS&&A.can('conv.post')?`<button class="btn sm" data-cvtake="${esc(m.id)}">👋 Je la prends</button>`:''}<button class="btn sm primary" data-cvdone="${esc(m.id)}">✓ Déclarer fait (photo)</button></div>`:''}<div class="cvMeta">${!ro&&(mine||A.can('conv.task'))?`<button class="lnk dim cvDel" data-cvdel="${esc(m.id)}" title="supprimer" aria-label="supprimer">✕</button>`:''}<span class="cvTime" title="${esc(dhFR(m.at))}">${hm(m.at)}</span></div></div>`;}
/* 07/12 : créer / renommer une conversation du chantier */
/* 07/12 nuit (lot C) : les personnes qu'on peut mettre dans une conversation privée (connecté : les vrais comptes ; hors connexion : les personnages de démo) */
function privGens(){const accs=A.accounts&&A.accounts();const moi=privKey();const fo=po=>{const f=POSTE_FAM[po]||'exterieur';const i=Object.keys(FAMILLES).indexOf(f);return i<0?9:i;};
  const L=accs&&accs.length?accs.filter(a=>a.active!==false&&a.email&&a.poste!=='visiteur').map(a=>({k:String(a.email).toLowerCase(),nom:a.name||a.email,poste:a.poste})):(A.users?A.users()||[]:[]).map(u=>({k:'demo:'+u.id,nom:u.name,poste:u.poste||u.role}));
  return L.filter(x=>x.k!==moi).sort((a,b)=>fo(a.poste)-fo(b.poste)||String(a.nom).localeCompare(String(b.nom),'fr'));}
function privNoms(r){const G=privGens();const moi=privKey();const M=r.membres||[];return (M.includes(moi)?['toi']:[]).concat(M.filter(k=>k!==moi).map(k=>(G.find(x=>x.k===k)||{}).nom||k.replace(/^demo:/,'').split('@')[0]).sort((a,b)=>a.localeCompare(b,'fr')));} /* 08/12 : « toi » d'abord, puis les autres par ordre alphabétique */
/** crée ou règle (nom, icône, membres) une conversation privée ; la ligne revient du serveur */
async function privRegler(o){const site=privSite();if(!site)return null;const moi=privKey();const membres=[...new Set((o.membres||[]).concat(o.id&&privRow(o.id)?[]:[moi]))];
  if(enLigne()){let r=null;try{r=await A.sync.convPriveRegler({id:o.id,site,nom:o.nom,icone:o.icone,membres});}catch(e){r={error:String(e)};}
    if(!r||r.error||r.off){A.toast(r&&r.off?'Il faut la connexion pour créer ou régler une conversation privée':r&&/conv_prive|does not exist|schema cache|function/i.test(r.error||'')?'Conversations privées : le réglage du serveur manque (sql/lot_c_0812.sql à passer dans Supabase)':'Refusé : '+((r&&r.error)||'?'));return null;}
    const row=Object.assign({},r.row||{});const old=privRow(o.id);row.msgs=Array.isArray(row.msgs)?row.msgs:(old?old.msgs:[]);PRIV.rows=PRIV.rows.filter(x=>x.id!==o.id).concat([row]);privLocalSave();return row;}
  const old=privRow(o.id);const row=Object.assign({},old||{id:o.id,site_id:site,cree_par:moi,cree_le:new Date().toISOString(),msgs:[]},{nom:o.nom,icone:o.icone,membres:old?[...new Set(membres.concat([old.cree_par]))]:membres,maj:new Date().toISOString()});
  PRIV.rows=PRIV.rows.filter(x=>x.id!==o.id).concat([row]);privLocalSave();return row;}
function chanForm(id){const C=convOf();if(!C||!A.can('conv.post'))return;const esc=A.esc;const IC=['💬','🦺','🚧','📷','🔧','📦','🗓️','🚚'];
  const pr=id?privRow(id):null;const cur=id&&!pr?chansOf(C).find(x=>x.id===id):null;if(id&&!cur&&!pr)return;if(pr&&!privPeutRegler(pr)){A.toast('Seule la personne qui a créé cette conversation la règle');return;}
  const G=privGens();const sel=new Set(pr?(pr.membres||[]).filter(k=>k!==privKey()):[]);const neuf=!id;const nm=pr?pr.nom:cur?cur.chan.name:'';const ic0=pr?(pr.icone||'🔒'):cur?(cur.chan.icon||IC[0]):IC[0];
  const famL=k=>FAMILLES[POSTE_FAM[k]||'exterieur']||'';
  const memH=()=>`<div class="cvMemQ">${[['chef','Chefs de chantier'],['conducteur','Conducteurs'],['enc','Tout l\'encadrement'],['rien','Personne']].map(([k,t])=>`<button type="button" class="chip" data-cvq="${k}" style="min-height:40px">${t}</button>`).join('')}</div>
    ${G.length>6?`<input class="f cvMemS" id="cvmQ" type="search" placeholder="🔍 Chercher une personne ou un poste" autocomplete="off" aria-label="Chercher une personne">`:''}<div class="cvMemN" id="cvmN" aria-live="polite"></div>
    <div class="cvMemL">${G.length?(()=>{const by=[];G.forEach(g=>{const k=g.poste||'autre';let b=by.find(x=>x.k===k);if(!b){b={k,L:[]};by.push(b);}b.L.push(g);}); /* 09/12 soir (Ethan, L21 : « recherche de personne, par poste, cocher / décocher un peu plus simple ») : par poste, « Tout cocher » par poste, recherche */
      return by.map(b=>`<div class="cvMemG" data-cvg="${esc(b.k)}"><div class="cvMemGh"><b>${esc(posteLabel(b.k)||'Autres')}</b> <span class="hint">· ${b.L.length}</span><button type="button" class="chip cvMemGa" data-cvga="${esc(b.k)}">Tout cocher</button></div>${b.L.map(g=>`<label class="cvMem" data-cvn="${esc((g.nom+' '+(posteLabel(g.poste)||'')).toLowerCase())}"><input type="checkbox" data-cvm="${esc(g.k)}" data-cvp="${esc(b.k)}"${sel.has(g.k)?' checked':''}><span><b>${esc(g.nom)}</b> <span class="hint">· ${esc(posteLabel(g.poste)||'')}</span></span></label>`).join('')}</div>`).join('');})():'<div class="hint">Aucune autre personne connue sur cet appareil.</div>'}</div>`;
  A.openModal(`<h3 style="margin-top:0">${pr?'🔒 Conversation privée':cur?'✎ Renommer la conversation':'＋ Nouvelle conversation'}</h3><div class="hint" style="margin-bottom:6px">${pr?'Toi et les personnes cochées. Les autres ne la voient pas : le serveur ne la leur envoie pas.':'Un fil à part sur ce chantier (organisation des chefs, photos des barrières…). Toute l\'équipe du chantier le voit ; « 💬 Général » reste là.'}</div>
    <label class="f" for="cvchName">Nom</label><input class="f" id="cvchName" maxlength="40" placeholder="ex. Organisation chefs, Photos barrières" value="${esc(nm)}" autocomplete="off">
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${(pr?['🔒'].concat(IC):IC).map(i=>`<button type="button" class="chip${ic0===i?' active':''}" data-cvchic="${i}" style="min-height:40px;font-size:17px">${i}</button>`).join('')}</div>
    ${neuf?`<label class="cvPrivT"><input type="checkbox" id="cvchPriv"> <span>🔒 <b>Privée</b> : seulement les personnes que je choisis</span></label>`:''}
    <div id="cvchMem" style="display:${pr?'block':'none'}">${memH()}</div>
    <div class="actions"><button class="btn primary block" id="cvchOk">${cur||pr?'Enregistrer':'Créer'}</button>${pr?'<button class="btn block" id="cvchDel" style="color:#b3261e">Supprimer la conversation</button>':''}<button class="btn block" data-close>Annuler</button></div>`);
  const md=document.getElementById('modal');let ic=ic0;md.querySelectorAll('[data-cvchic]').forEach(b=>b.onclick=()=>{ic=b.dataset.cvchic;md.querySelectorAll('[data-cvchic]').forEach(x=>x.classList.toggle('active',x===b));});
  const pc=md.querySelector('#cvchPriv');if(pc)pc.onchange=()=>{md.querySelector('#cvchMem').style.display=pc.checked?'block':'none';};
  /* 09/12 soir : compteur, « Tout cocher / décocher » par poste, recherche */
  const memMaj=()=>{const n=md.querySelectorAll('[data-cvm]:checked').length;const N=md.querySelector('#cvmN');if(N)N.textContent=n?n+' personne'+(n>1?'s':'')+' choisie'+(n>1?'s':'')+' (+ toi)':'Personne de choisi pour l\'instant';
    md.querySelectorAll('[data-cvga]').forEach(b=>{const L=[...md.querySelectorAll(`[data-cvp="${b.dataset.cvga}"]`)];b.textContent=L.length&&L.every(c=>c.checked)?'Tout décocher':'Tout cocher';});};
  md.querySelectorAll('[data-cvq]').forEach(b=>b.onclick=()=>{const q=b.dataset.cvq;md.querySelectorAll('[data-cvm]').forEach(cb=>{const g=G.find(x=>x.k===cb.dataset.cvm);if(!g)return;if(q==='rien')cb.checked=false;else if(q==='enc'?POSTE_FAM[g.poste]==='encadrement':g.poste===q)cb.checked=true;});memMaj();});
  md.querySelectorAll('[data-cvga]').forEach(b=>b.onclick=()=>{const L=[...md.querySelectorAll(`[data-cvp="${b.dataset.cvga}"]`)].filter(c=>c.closest('.cvMem').style.display!=='none');const all=L.length&&L.every(c=>c.checked);L.forEach(c=>{c.checked=!all;});memMaj();});
  md.querySelectorAll('[data-cvm]').forEach(c=>c.addEventListener('change',memMaj));
  const mq=md.querySelector('#cvmQ');if(mq)mq.oninput=()=>{const t=String(mq.value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();md.querySelectorAll('.cvMem[data-cvn]').forEach(l=>{const v=l.dataset.cvn.normalize('NFD').replace(/[\u0300-\u036f]/g,'');l.style.display=!t||v.includes(t)?'':'none';});
    md.querySelectorAll('.cvMemG').forEach(g=>{g.style.display=[...g.querySelectorAll('.cvMem')].some(l=>l.style.display!=='none')?'':'none';});};
  memMaj();
  const del=md.querySelector('#cvchDel');if(del)del.onclick=async()=>{if(!confirm('Supprimer la conversation privée « '+pr.nom+' » et tous ses messages, pour tous ses membres ?'))return;
    if(enLigne()){let r=null;try{r=await A.sync.convPriveSupprimer(pr.id);}catch(e){r={error:String(e)};}if(!r||r.error||r.off){A.toast('Refusé : '+((r&&r.error)||'il faut la connexion'));return;}}
    PRIV.rows=PRIV.rows.filter(x=>x.id!==pr.id);privLocalSave();setCh(CH_G);A.closeModal();renderConv();A.toast('Conversation supprimée');};
  md.querySelector('#cvchOk').onclick=async()=>{const name=String(md.querySelector('#cvchName').value||'').replace(/\s+/g,' ').trim().slice(0,40);if(!name){A.toast('Donne un nom à la conversation');return;}
    const low=name.toLowerCase();if(low==='général'||low==='general'||chansOf(C).some(c=>c.id!==id&&String(c.chan.name).toLowerCase()===low)||PRIV.rows.some(r=>r.id!==id&&String(r.nom).toLowerCase()===low)){A.toast('Ce nom existe déjà');return;}
    const priv=!!pr||!!(pc&&pc.checked);
    if(priv){const membres=[...md.querySelectorAll('[data-cvm]:checked')].map(cb=>cb.dataset.cvm);if(!membres.length){A.toast('Choisis au moins une personne');return;}
      const ok=md.querySelector('#cvchOk');ok.disabled=true;const nid=pr?pr.id:'P'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      const row=await privRegler({id:nid,nom:name,icone:ic,membres});ok.disabled=false;if(!row)return;setCh(row.id);A.closeModal();renderConv();A.toast(pr?'Conversation privée enregistrée':'🔒 Conversation privée « '+name+' » créée ('+(membres.length+1)+' membres)');return;}
    if(cur){cur.chan=Object.assign({},cur.chan,{name,icon:ic});touch(cur);save();A.closeModal();renderConv();A.toast('Conversation renommée');return;}
    const at0=new Date().toISOString();const nid=newId(C,'K');C.msgs.push({id:nid,at:at0,upd:at0,by:me(),kind:'chan',text:'',photos:[],pos:null,chan:{name,icon:ic}});save();setCh(nid);A.closeModal();renderConv();A.toast('Conversation « '+name+' » créée');};
  setTimeout(()=>{const i=md.querySelector('#cvchName');if(i)i.focus();},50);}
async function post(text){const C=convOf();if(!C)return;const d=draft();text=(text||'').trim();if(!text&&!d.photos.length){A.toast('Écris quelque chose ou ajoute une photo');return;}
  if(!A.can('conv.post')){A.toast('Pas le droit d\'écrire');return;}if(d.task&&!A.can('conv.task')){A.toast('Pas le droit de créer une tâche');return;}
  const id=newId(C);const photos=[];for(const p of d.photos){let u=null;try{u=await A.uploadPhoto('conv:'+id,p);}catch(e){}photos.push(u||p);}
  const at0=new Date().toISOString();const m={id,at:at0,upd:at0,by:me(),text,photos,pos:d.pos,line:d.line,pk:d.pk,near:d.pos&&Array.isArray(d.near)?d.near.slice(0,6):null,cat:CAT[d.cat]?d.cat:'divers',kind:d.task?'task':(d.pos?'note':'msg')};if(d.task)m.task={to:d.to||TOUS,done:false};{const ch=curCh(C);if(ch!==CH_G&&!isVl(ch))m.ch=ch;} /* 10/12 (lot V) : fil de la ville → Général de ce chantier */ /* 07/12 : dans la conversation choisie */
  {const ch=curCh(C);if(isPriv(ch)){m.pos=null;m.line=null;m.pk=null;m.near=null;if(m.kind==='note')m.kind='msg';A.state.convDraft=null;await privPost(ch,m);renderConv();convBadge();if(!m._out)A.toast(m.kind==='task'?'Tâche créée (conversation privée)':'Envoyé (conversation privée)');return;}} /* 07/12 nuit (lot C) */
  C.msgs.push(mvStamp('conv',m,[m.line]));save();A.state.convDraft=null;renderConv();convBadge();A.renderPlan();A.toast(m.kind==='task'?'Tâche créée pour '+(m.task.to===TOUS?'tout le monde':m.task.to):m.pos?'Note posée sur le plan':'Envoyé');}
function doneModal(id){const C=convOf();const m=findMsg(C,id);if(!m||!m.task)return;const esc=A.esc;
  A.openModal(`<h3 style="margin-top:0">Déclarer fait</h3><div style="font-size:13px;margin-bottom:6px">${esc(m.text||'')}</div><div class="hint">Une photo du travail fait, c'est la preuve pour tout le monde (et pour le DOE).</div>
   <div class="thumbs" id="cvdThumbs" style="margin:6px 0"></div><label class="btn">📷 Photo<input type="file" accept="image/*" capture="environment" id="cvdPhoto" style="display:none" multiple></label>
   <label class="f" style="margin-top:8px">Commentaire (facultatif)</label><input class="f" id="cvdNote" placeholder="ex. : 2 vannes soudées, conteneur vidé">
   <div class="actions" style="margin-top:8px"><button class="btn primary block" id="cvdOk">✓ C'est fait</button><button class="btn block" data-close>Annuler</button></div>`);
  const md=document.getElementById('modal');const phs=[];const th=md.querySelector('#cvdThumbs');
  md.querySelector('#cvdPhoto').onchange=async e=>{for(const f0 of [...e.target.files]){phs.push(await A.compressPhoto(f0));}th.innerHTML=phs.map(p=>`<div class="thumb"><img src="${p}"></div>`).join('');};
  md.querySelector('#cvdOk').onclick=async()=>{const up=[];for(const p of phs){let u=null;try{u=await A.uploadPhoto('conv:'+id+':done',p);}catch(e){}up.push(u||p);}m.task.done=true;m.task.doneAt=new Date().toISOString();m.task.doneBy=me();m.task.doneNote=md.querySelector('#cvdNote').value.trim();m.task.donePhotos=up;touch(m);saveMsg(m);A.closeModal();renderConv();convBadge();A.renderPlan();A.toast('Tâche faite'+(up.length?' — photo jointe':''));};}
/* ---------- plan : pastilles des notes et tâches ; pastille rouge sur l'onglet ---------- */
export function renderConvOverlay(){const g=document.getElementById('convG');if(!g||!A)return;const C=convOf();if(!C||(A.state.show&&A.state.show.conv===false)){g.innerHTML='';return;}const k=A.state.view.k;const r=11/k;const esc=A.esc;let s='';
  live(C).filter(m=>m.pos&&convOnPlan(m)).forEach(m=>{const [x,y]=m.pos;const t=m.task;const col=m.kind==='task'?(t&&t.done?'#0ca30c':'#eb6834'):'#1c3d6b';const c=catOf(m);const typed=c.k!=='divers';const glyph=t&&t.done?'✓':(typed?c.icon:(m.kind==='task'?'!':'💬'));
    /* pastille = couleur de l'état (à faire orange, faite verte, note bleue) + icône du type ; une tâche à faire typée garde un petit « ! » */
    s+=`<g data-conv="${esc(m.id)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r*1.6}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#fff" stroke-width="${2/k}"/><text x="${x}" y="${y+r*.38}" font-size="${r*(typed&&!(t&&t.done)?1.15:1.05)}" text-anchor="middle" fill="#fff" font-weight="800" font-family="system-ui,sans-serif" style="pointer-events:none">${glyph}</text>${typed&&t&&!t.done?`<circle cx="${x+r*.78}" cy="${y-r*.78}" r="${r*.42}" fill="#d03b3b" stroke="#fff" stroke-width="${1.5/k}"/><text x="${x+r*.78}" y="${y-r*.78+r*.16}" font-size="${r*.62}" text-anchor="middle" fill="#fff" font-weight="800" font-family="system-ui,sans-serif" style="pointer-events:none">!</text>`:''}</g>`;});
  if(A.state.convPose){s+='';}g.innerHTML=s;}
export function convOpen(id){const S=A.state;S.tab='conv';S.convFocus=id;const C=convOf();const m=C&&C.msgs.find(x=>x.id===id);if(m&&!convVisible(m)){setFilters([]);S.convRange=null;S.convCat=null;} /* la pastille cliquée doit se voir */ A.renderAll();}
export function convBadge(){const b=document.querySelector('#tabbar [data-tab="conv"]');if(!b||!A)return;if(A.state.tab!=='conv')A.state.convSeenMark=undefined;
  const ids=new Set();openTasksForMe().forEach(m=>ids.add(m.id));if(A.undo&&A.undo.canValidate())pendingUndos().forEach(m=>ids.add(m.id));if(A.state.tab!=='conv')unreadMsgs().forEach(m=>ids.add(m.id));const n=ids.size;let i=b.querySelector('.qseBadge');if(!n){if(i)i.remove();return;}if(!i){i=document.createElement('i');i.className='qseBadge';b.appendChild(i);}i.textContent=n;}
