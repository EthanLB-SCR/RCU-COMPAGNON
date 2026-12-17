// unit_troncons.mjs — 09/12/2026 (lot D) : quantités par tronçon (qtrace.traceQtyRanges), plages / lasso / jours de soudure / planning (trcalc.js), DXF (dxfexport.js).
// Données 100 % FICTIVES. node test/unit_troncons.mjs → « TOUT VERT » ou la liste des écarts.
import {traceQtyRanges,traceQtyOf} from '../src/qtrace.js';
import {ivMerge,ivSub,ivSnap,trAssign,trRemove,trToBy,trFromBy,lassoLine,ivPath,posAt,trJours,demiJ,endAfter,workDays,spanTap,spanBy,spanAddWhole,spanAnc,trCadMerge,trCoef,trEquipes} from '../src/trcalc.js';
import {dxfOf} from '../src/dxfexport.js';
import {parseDXF} from '../src/dxfimport.js';
const KO=[];const ok=(c,m)=>{if(!c)KO.push(m);};const near=(a,b,t)=>Math.abs(a-b)<=(t===undefined?0.051:t);
// ── un tracé remis par le traceur (format brut) : une ligne de 37,3 m, SST au départ, kit au bout ; une antenne avec piquage
const T=(kind,dn,len,x)=>Object.assign({kind,dn,len},x||{});
const TL=(id,els,o,y)=>{let m=0;els.forEach(e=>{e.m0=m;m+=e.len;e.m1=m;e.axis=[[[e.m0,y],[e.m1,y]]];e.from=[e.m0,y];e.to=[e.m1,y];});
  const welds=els.slice(0,-1).map((e,i)=>({idx:i,dn:e.dn,m:e.m1,weldId:id+'-'+i,sst:(i===0&&els[0].kind==='endpoint')||els[i+1].kind==='endcap'?true:undefined}));
  return Object.assign({id,name:id,dn:els[0].dn||els[1].dn,bar:12,traceur:true,axis:[[0,y],[m,y]],e:0.35,cond:{A:{els,welds,length:m},R:{els:JSON.parse(JSON.stringify(els)),welds:JSON.parse(JSON.stringify(welds)),length:m}}},o||{});};
const L1=TL('L1',[T('endpoint',150,0),T('pipe',150,12),T('pipe',150,12),T('bend',150,1,{angle:90}),T('pipe',150,12),T('endcap',150,0.3)],{ends:{start:{type:'sousstation',dn:150},end:{type:'kit',dn:150}},pens:[{id:'p1',m:5}]},0);
const L2=TL('L2',[T('pipe',80,12),T('pipe',80,6),T('endcap',80,0.3)],{parent:'L1',parentM:12,ends:{start:null,end:{type:'sousstation',dn:80}}},20);
const LINES=[L1,L2];
const Q=(groups)=>traceQtyRanges({lines:LINES,sess:false,meta:LINES},groups);
const sum=(q,k)=>q.rows.reduce((s,r)=>s+(r[k]||0),0);
{ // tracé entier = la somme
  const all=traceQtyOf({lines:LINES,sess:false,meta:LINES});
  const R=Q([]);ok(R.groups.length===0&&R.hors,'r0 : sans tronçon, tout est hors tronçon');
  ok(R.hors.tot.soud===all.tot.soud,'r0 soudures hors = total ('+R.hors.tot.soud+' / '+all.tot.soud+')');ok(near(R.hors.tot.mlTr,all.tot.mlTr),'r0 ml hors = total');
  ok(all.tot.soud===8,'r0 : 8 soudures au total (3 × 2 sur L1, 1 × 2 sur L2 — la soudure du kit est un point de bout de ligne) — '+all.tot.soud);
}
{ // deux tronçons qui se touchent au milieu d'un tube
  const R=Q([{id:'T1',tr:[{line:'L1',m0:0,m1:18}]},{id:'T2',tr:[{line:'L1',m0:18,m1:37.3}]}]);const [a,b]=R.groups;
  ok(a.tot.soud===2,'r1 T1 : 1 soudure × 2 conduites ('+a.tot.soud+')');ok(near(a.tot.mlTr,18),'r1 T1 : 18 m ('+a.tot.mlTr+')');ok(a.reprise===0,'r1 T1 : pas de reprise');
  ok(a.ext.sousstation&&a.ext.sousstation[150]===1,'r1 T1 : la SST du départ');ok(!a.ext.kit,'r1 T1 : pas le kit du bout');ok(a.pen===1,'r1 T1 : la pénétration au PK 5');
  ok(b.tot.soud===6,'r1 T2 : 2 × 2 + 2 de reprise ('+b.tot.soud+')');ok(b.reprise===2,'r1 T2 : 2 reprises');ok(near(b.tot.mlTr,19.3),'r1 T2 : 19,3 m ('+b.tot.mlTr+')');
  ok(b.ext.kit&&b.ext.kit[150]===1,'r1 T2 : le kit');ok(b.tot.coudes===2,'r1 T2 : le coude (× 2)');ok(b.pen===0,'r1 T2 : pas de pénétration');
  ok(R.hors&&R.hors.lines.join()==='L2','r1 : hors tronçon = L2 seule ('+(R.hors&&R.hors.lines)+')');ok(R.hors.tot.piq===2,'r1 hors : le piquage de L2 (× 2)');
  ok(R.hors.ext.sousstation&&R.hors.ext.sousstation[80]===1,'r1 hors : la SST de L2');
}
{ // antenne coupée, tronçon sur deux lignes
  const R=Q([{id:'T3',tr:[{line:'L2',m0:0,m1:10},{line:'L1',m0:24,m1:37.3}]}]);const g=R.groups[0];
  ok(g.tot.piq===2,'r2 : le piquage compte avec le départ de l\'antenne');ok(!g.ext.sousstation||!g.ext.sousstation[80],'r2 : pas la SST du bout de L2');
  ok(near(g.len,23.3),'r2 : longueur 23,3 m ('+g.len+')');
  const H=R.hors;ok(H.reprise===2,'r2 hors : la reprise au PK 10 de L2 ('+H.reprise+')');
}
// ── plages
ok(JSON.stringify(ivMerge([[5,8],[0,2],[1.9,3],[8.02,9]]))==='[[0,3],[5,9]]','iv1 fusion '+JSON.stringify(ivMerge([[5,8],[0,2],[1.9,3],[8.02,9]])));
ok(JSON.stringify(ivSub([[0,10]],[[2,3],[8,12]]))==='[[0,2],[3,8]]','iv2 soustraction '+JSON.stringify(ivSub([[0,10]],[[2,3],[8,12]])));
ok(JSON.stringify(ivSnap([[0.8,11.2]],[12,24],37.3,1.5))==='[[0,12]]','iv3 calage '+JSON.stringify(ivSnap([[0.8,11.2]],[12,24],37.3,1.5)));
{ const phs=[{id:'A',tr:[{line:'L1',m0:0,m1:20}]},{id:'B',tr:[{line:'L1',m0:20,m1:37.3}]},{id:'C',locked:true,tr:[{line:'L2',m0:0,m1:5}]}];
  const r=trAssign(phs,'B',{L1:[[10,25]],L2:[[0,18.3]]},['L1','L2']);
  ok(JSON.stringify(trToBy(phs[0].tr))==='{"L1":[[0,10]]}','iv4 A perd 10 → 20 '+JSON.stringify(phs[0].tr));ok(JSON.stringify(trToBy(phs[1].tr))==='{"L1":[[10,37.3]],"L2":[[5,18.3]]}','iv4 B gagne, sans prendre au figé '+JSON.stringify(phs[1].tr));
  ok(near(r.kept,5),'iv4 : 5 m gardés par le tronçon figé ('+r.kept+')');ok(r.changed.sort().join()==='A,B','iv4 : A et B modifiés');
  ok(trRemove(phs,'B',{L2:[[0,30]]})&&!trToBy(phs[1].tr).L2,'iv5 retrait');ok(!trRemove(phs,'C',{L2:[[0,30]]}),'iv5 : un figé ne bouge pas');
  ok(trFromBy({L2:[[1,2]],L1:[[3,4]]},['L1','L2'])[0].line==='L1','iv6 ordre des lignes');}
// ── lasso : un rectangle autour de x ∈ [5, 20] sur la ligne y = 0
{ const els=L1.cond.A.els.map(e=>({m0:e.m0,m1:e.m1,axis:[e.axis[0].map(p=>({x:p[0],y:p[1]}))]}));
  const I=lassoLine([[5,-3],[20,-3],[20,3],[5,3]],els);ok(I.length===1&&near(I[0][0],5)&&near(I[0][1],20),'la1 lasso '+JSON.stringify(I));
  const P=ivPath(els,5,20);ok(P.length===1&&near(P[0][0].x,5)&&near(P[0][P[0].length-1].x,20),'la2 tracé de la plage');
  const p=posAt(els,30);ok(p&&near(p.x,30),'la3 point au PK 30');}
// ── jours de soudure
{ const ref={v:1,H:10,dn:[{dn:80,s:[10,14,16]},{dn:150,s:[6,8,9]}],pan:{sst:{t:'SST',u:2,dn:{80:[8,4],150:[12,6]}},fonds:{t:'Fonds',u:2,dn:{150:[3,1]}}}};
  const q={rows:[{dn:150,soud:16},{dn:80,soud:7}],ext:{sousstation:{150:1,80:2},kit:{150:1}}};
  const J=trJours(q,ref,1);ok(J&&near(J.j1,16/8+7/14+1.2+1.6+0.3,0.001),'cj1 jours 1 équipe '+(J&&J.j1));const J2=trJours(q,ref,2);ok(near(J2.j,J.j1/2,0.001),'cj2 deux équipes');
  ok(demiJ(5.64)===5.6&&demiJ(5.66)===5.7&&demiJ(5.01)===5&&demiJ(-0.01)===0,'cj3 jours au dixième (14/12 : plus d\'arrondi au demi-jour)');ok(trJours(q,null,1)===null,'cj4 sans cadence : rien');}
// ── planning (semaine de 4 jours, 11/11 férié)
{ const H=new Set(['2026-11-11']);const isW=k=>{const d=new Date(k+'T00:00');const wd=(d.getDay()+6)%7;return wd<4&&!H.has(k);};
  ok(endAfter('2026-11-09',3,isW)==='2026-11-12','pl1 3 jours ouvrés depuis le lundi 09/11 (11/11 férié) → jeudi 12 ('+endAfter('2026-11-09',3,isW)+')');ok(workDays('2026-11-09','2026-11-20',isW)===7,'pl2 7 jours ouvrés ('+workDays('2026-11-09','2026-11-20',isW)+')');}
// ── 09/12 soir (retours Ethan L9 / L12) : DÉBUT → FIN comme la pose d'objectif ; cadences du chantier ; coefficient
{ const net=[{id:'R',LL:100},{id:'A1',parent:'R',parentM:40,LL:30},{id:'A2',parent:'A1',parentM:12,LL:20},{id:'X',LL:50}];
  let P={a:null,b:null,ant:[]};let r=spanTap(net,P,'R',10);ok(r.kind==='a'&&P.a.line==='R'&&P.a.m===10,'sp1 début posé');
  r=spanTap(net,P,'R',39.5);ok(r.kind==='b'&&r.ask==='A1','sp2 fin sur la même rue, près du té : antenne A1 proposée');
  r=spanTap(net,P,'R',60);ok(r.kind==='b'&&P.b.m===60&&!r.ask,'sp3 re-toucher la rue déplace la fin');
  r=spanTap(net,P,'A2',15);ok(r.kind==='ant'&&P.ant.some(x=>x.line==='A2'&&x.m1===15)&&P.ant.some(x=>x.line==='A1'&&x.m1===12),'sp4 antenne d\'antenne : A1 prise jusqu\'au départ de A2 '+JSON.stringify(P.ant));
  r=spanTap(net,P,'X',5);ok(r.kind==='notAnt','sp5 une autre rue : refusée');
  let by=spanBy(net,P);ok(JSON.stringify(by)===JSON.stringify({R:[[10,60]],A2:[[0,15]],A1:[[0,12]]}),'sp6 plages '+JSON.stringify(by));
  r=spanTap(net,P,'A2',0.1);ok(r.kind==='antOff'&&!P.ant.some(x=>x.line==='A2'),'sp7 toucher le départ de l\'antenne la retire');
  const Q2={a:null,b:null,ant:[]};spanTap(net,Q2,'R',10);spanTap(net,Q2,'A1',25);by=spanBy(net,Q2);ok(JSON.stringify(by)===JSON.stringify({R:[[10,40]],A1:[[0,25]]}),'sp8 sans fin : la rue jusqu\'au départ de l\'antenne '+JSON.stringify(by));
  spanAddWhole(net,Q2,'A1');ok(Q2.ant.find(x=>x.line==='A1').m1===30,'sp9 antenne en entier');ok(spanAnc(net,'A2').map(x=>x.id).join()==='A1,R','sp10 ascendance');
  /* le tracé de test : L2 part de L1 au PK 12 */ const n2=[{id:'L1',LL:37.3},{id:'L2',parent:'L1',parentM:12,LL:18.3}];const P3={a:null,b:null,ant:[]};spanTap(n2,P3,'L1',0);spanTap(n2,P3,'L1',24);spanTap(n2,P3,'L2',18.3);
  const R3=Q([{id:'S',tr:trFromBy(spanBy(n2,P3))}]);ok(R3.groups[0]&&R3.groups[0].tot.soud>0&&R3.groups[0].lines.length===2,'sp11 quantités d\'une pose début → fin + antenne');}
{ const ref={v:1,H:10,dn:[{dn:80,s:[10,14,16]},{dn:150,s:[6,8,9]}],pan:{sst:{t:'SST',u:2,dn:{80:[8,4],150:[12,6]}}}};
  const q={rows:[{dn:150,soud:16},{dn:80,soud:7}],ext:{sousstation:{150:1}}};
  const M=trCadMerge(ref,{dn:{150:4},pan:{sst:{150:20}}});ok(M!==ref&&M.dn.find(r=>r.dn===150).s[1]===4&&ref.dn.find(r=>r.dn===150).s[1]===8,'ca1 cadence modifiée (copie, la base intacte)');
  const J0=trJours(q,ref,1),J1=trJours(q,M,1);ok(near(J1.j1,16/4+7/14+20/10,0.001)&&near(J0.j1,16/8+7/14+12/10,0.001),'ca2 jours avec les cadences du chantier '+(J1&&J1.j1));
  ok(trCadMerge(ref,{dn:{},pan:{}})===ref&&trCadMerge(ref,null)===ref,'ca3 sans modification : la base');
  const M2=trCadMerge(ref,{dn:{200:5}});ok(M2.dn.some(r=>r.dn===200&&r.s[1]===5),'ca4 DN absent de la base : ajouté');
  /* 10/12 (L6) : variantes d'équipe de la base — S (0), S+T (1, défaut), S+T+P (2) ; la cadence du chantier vaut pour toutes */
  const V0=trJours(q,ref,1,0),V2=trJours(q,ref,1,2),VM=trJours(q,M,1,0);ok(near(V0.j1,16/6+7/10+1.2,0.001)&&near(V2.j1,16/9+7/16+1.2,0.001)&&V0.v===0&&V2.v===2&&V0.lines[0].v===0&&near(VM.j1,16/4+7/10+2,0.001)&&trJours(q,ref,1).v===1&&trJours(q,ref,1,'x').v===1,'ca5 variantes d\'équipe '+[V0.j1,V2.j1,VM.j1].map(x=>x.toFixed(3)).join(' '));
  const V3=trJours(q,{v:1,H:10,dn:[{dn:80,s:[10,0,0]},{dn:150,s:[6,8,0]}],pan:{}},1,2);ok(near(V3.j1,16/8+7/10,0.001)&&V3.lines.find(l=>l.dn===150).v===1&&V3.lines.find(l=>l.dn===80).v===0,'ca6 colonne vide dans la base : S+T, puis les autres '+V3.j1);
  ok(near(trCoef(6,4),1.5,1e-9)&&trEquipes(1.5)===2&&trEquipes(1)===1&&trEquipes(1.003)===1&&trEquipes(0.4)===1&&trCoef(5,0)===null,'co1 coefficient jours de soudure ÷ jours ouvrés ; équipes');}
// ── DXF : nos calques, coordonnées d'origine
{ const sl=LINES.map(L=>({id:L.id,name:L.name,dn:L.dn,cond:{A:{els:L.cond.A.els.map(e=>Object.assign({},e,{axis:[e.axis[0].map(p=>({x:p[0],y:p[1]+0.175}))]})),joints:L.cond.A.welds.map(w=>({idx:w.idx,weldId:w.weldId,sst:w.sst}))},R:{els:L.cond.R.els.map(e=>Object.assign({},e,{axis:[e.axis[0].map(p=>({x:p[0],y:p[1]-0.175}))]})),joints:L.cond.R.welds.map(w=>({idx:w.idx,weldId:w.weldId+'r',sst:w.sst}))}},pts:L.axis.map(p=>({x:p[0],y:p[1]}))}));
  const txt=dxfOf({lines:sl,name:'Essai été',origin:{x0:1350000,y1:7200000},troncons:[{id:'T1',name:'Tronçon 1',color:'#2a78d6',tr:[{line:'L1',m0:0,m1:18}]}],opts:{soudures:true,textes:true,troncons:true}});const LT=dxfOf.last;
  ok(/AC1009/.test(txt)&&/\nEOF\s*$/.test(txt),'dx1 DXF R12 complet');const D=parseDXF(txt);const lay=new Set(D.ents.map(e=>e.layer));
  ['SCR_ALLER','SCR_RETOUR','SCR_SOUDURES','SCR_TEXTES','SCR_TRONCONS'].forEach(k=>ok(lay.has(k),'dx2 calque '+k+' ('+[...lay].join(',')+')'));
  const pl=D.ents.find(e=>e.layer==='SCR_ALLER'&&e.pts&&e.pts.length);ok(pl&&near(pl.pts[0][0],1350000,0.01)&&near(pl.pts[0][1],7200000-0.175,0.01),'dx3 coordonnées d\'origine (x0 + x, y1 − y) '+JSON.stringify(pl&&pl.pts[0]));
  ok(D.ents.some(e=>e.type==='TEXT'&&/L1-1/.test(e.text||'')),'dx4 n° de soudure');ok(D.ents.some(e=>e.type==='TEXT'&&/Tron\\U\+00E7on 1|Tronçon 1/.test(e.text||'')),'dx5 nom du tronçon (accent échappé) '+(D.ents.filter(e=>e.type==='TEXT').map(e=>e.text).slice(-3).join(' | ')));
  const mm=dxfOf({lines:sl,origin:{x0:10,y1:20},opts:{mm:true}});const D2=parseDXF(mm);const p2=D2.ents.find(e=>e.layer==='SCR_ALLER'&&e.pts&&e.pts.length);ok(p2&&near(p2.pts[0][0],10000,0.5),'dx6 en millimètres');
  /* 09/12 (retour Ethan « un DXF sans dessin ») : la VUE D'OUVERTURE (VPORT *ACTIVE) est centrée sur le dessin, aux coordonnées réelles, et le montre en entier */
  const vpI=txt.indexOf('*ACTIVE');const vp=txt.slice(vpI,vpI+600).split(/\r\n/);const g=c=>{for(let i=1;i<vp.length-1;i+=2)if(vp[i].trim()===String(c))return +vp[i+1];return NaN;};
  const L0=LT;ok(vpI>0&&/\r\nVPORT\r\n/.test(txt),'dx7 table VPORT *ACTIVE présente');
  ok(L0&&near(g(12),(L0.ext[0]+L0.ext[2])/2,0.01)&&near(g(22),(L0.ext[1]+L0.ext[3])/2,0.01)&&g(40)>=L0.ext[3]-L0.ext[1]&&g(40)*g(41)>=L0.ext[2]-L0.ext[0]&&g(12)>1349000,'dx8 vue centrée sur le dessin ('+g(12)+', '+g(22)+', h '+g(40)+')');
  ok(!/\$INSUNITS|\$MEASUREMENT/.test(txt)&&/\$VIEWCTR/.test(txt)&&/\$ACADVER\r\n\s*1\r\nAC1009/.test(txt),'dx9 en-tête R12 strict (pas de variables R2000)');
  /* un vrai réseau : 40 lignes de 2 000 sommets (≈ 1,6 million de valeurs) — plus de « Maximum call stack size exceeded » */
  const big=[];for(let n=0;n<40;n++){const pts=[];for(let i=0;i<2000;i++)pts.push({x:i*0.5,y:n*10+Math.sin(i/50)});big.push({id:'B'+n,name:'B'+n,dn:100,cond:{A:{els:[{kind:'pipe',dn:100,m0:0,m1:999.5,axis:[pts]}],joints:[]},R:{els:[{kind:'pipe',dn:100,m0:0,m1:999.5,axis:[pts.map(p=>({x:p.x,y:p.y+0.35}))]}],joints:[]}}});}
  let bt=null,be=null;try{bt=dxfOf({lines:big,name:'gros',origin:{x0:1350000,y1:7200000}});}catch(e){be=String(e&&e.message||e);}ok(!!bt&&!be&&bt.length>1e6&&dxfOf.last.lines===40,'dx10 gros réseau exporté sans erreur ('+(be||(bt&&bt.length))+')');
  /* 14/12 (Word du 10/12, L13) : n° de soudure et noms de pièces sans chevauchement ; antenne raccordée à sa conduite mère (le « vide » au té) */
  const texts=t=>{const a=t.split(/\r\n/);const out=[];for(let i=0;i<a.length-1;i+=2){if(a[i].trim()==='0'&&a[i+1]==='TEXT'){const o={};for(let j=i+2;j<a.length-1;j+=2){const c=a[j].trim();if(c==='0')break;o[c]=a[j+1];}out.push({lay:o['8'],s:o['1'],x:+o['11'],y:+o['21'],h:+o['40'],r:+(o['50']||0)});}}return out;};
  const segs=T=>T.map(t=>{const hl=t.s.length*t.h*0.45,a=t.r*Math.PI/180;return {t,a:{x:t.x-Math.cos(a)*hl,y:t.y-Math.sin(a)*hl},b:{x:t.x+Math.cos(a)*hl,y:t.y+Math.sin(a)*hl}};});
  const pS=(p,u,v)=>{const vx=v.x-u.x,vy=v.y-u.y,L2=vx*vx+vy*vy;let k=L2>0?((p.x-u.x)*vx+(p.y-u.y)*vy)/L2:0;k=Math.max(0,Math.min(1,k));return Math.hypot(u.x+vx*k-p.x,u.y+vy*k-p.y);};
  const cr=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);const sD=(a,b,c,d)=>{const d1=cr(c,d,a),d2=cr(c,d,b),d3=cr(a,b,c),d4=cr(a,b,d);if(((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0)))return 0;return Math.min(pS(a,c,d),pS(b,c,d),pS(c,a,b),pS(d,a,b));};
  const nOver=T=>{const S=segs(T);let n=0;for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++)if(sD(S[i].a,S[i].b,S[j].a,S[j].b)<(S[i].t.h+S[j].t.h)/2)n++;return n;};
  const pipeEls=(y0,n,step,pre)=>{const els=[],joints=[];for(let i=0;i<n;i++){els.push({kind:i===6?'bend':'pipe',dn:100,angle:90,m0:i*step,m1:(i+1)*step,axis:[[{x:i*step,y:y0},{x:(i+1)*step,y:y0}]]});joints.push({idx:i,weldId:pre+'-'+String(i+1).padStart(4,'0')});}return {els,joints};};
  const dense=[{id:'P',name:'P',dn:100,cond:{A:pipeEls(0,20,0.35,'S'),R:pipeEls(0.35,20,0.35,'T')}},{id:'C',name:'C',dn:65,parent:'P',cond:{A:{els:[{kind:'pipe',dn:65,m0:0,m1:6,axis:[[{x:3,y:-1.4},{x:3,y:-7.4}]]}],joints:[]},R:{els:[{kind:'pipe',dn:65,m0:0,m1:6,axis:[[{x:3.35,y:-1.1},{x:3.35,y:-7.1}]]}],joints:[]}}}];
  const dt=dxfOf({lines:dense,origin:{x0:0,y1:0}});const TT=texts(dt);const W=TT.filter(t=>t.lay==='SCR_SOUDURES'),PP=TT.filter(t=>t.lay==='SCR_PIECES');
  ok(W.length===40&&PP.length===1&&nOver(W.concat(PP))===0,'dx11 40 n° de soudure tous les 35 cm + une pièce : aucun texte ne se chevauche ('+nOver(W.concat(PP))+' chevauchement(s), '+W.length+' n°, serrés '+dxfOf.last.serres+')');
  const rac=dt.split(/\r\n0\r\n/).filter(b=>/^POLYLINE/.test(b.trim())||/\r\nPOLYLINE\r\n/.test(b)).length;
  ok(dxfOf.last.raccords===2,'dx12 antenne prolongée jusqu\'à sa conduite mère : aller et retour raccordés ('+dxfOf.last.raccords+')');}
console.log(KO.length?'ÉCARTS ('+KO.length+') :\n - '+KO.join('\n - '):'TOUT VERT');process.exit(KO.length?1:0);
