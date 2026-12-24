// comptech.js — tuile « 💶 Compte chantier » du Bureau d'un chantier → la fiche de son affaire dans Tracé Affaire.
// 31/10 (lot CC) : compte par chantier, calculé ici. 10/11 soir (lot A · Débours) : UNE règle de calcul, la fiche de l'affaire (débours par nature).
// 23/12 (dit à Ethan dans le Word : « je le retire ») : l'ancien calcul est supprimé, avec sa ligne dans le menu d'Affaire et son tutoriel ; il ne reste que le chemin vers la fiche,
// et le message quand le chantier n'est lié à aucune affaire (ses heures et ses dépenses ne vont alors dans aucun débours).
// ACCÈS : conducteur, bureau, direction, chargé d'affaires, administrateur (droit « Planning » ou « Affaires : modifier ») ; le chef de chantier n'y a pas accès (coûts horaires).
import {feat,can} from './acces.js';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okRights=c=>!!(c('planning.edit')||c('affaires.edit'));
export const ccBureauOK=()=>{try{return feat('comptechantier')&&okRights(k=>can(k));}catch(e){return false;}}; /* la personne connectée */
export function ccBureauTile(id,tile){try{return id&&ccBureauOK()?tile('__compte','Compte chantier','💶','la fiche de son affaire',0):'';}catch(e){return '';}}
export default {id:'cc',feat:'comptechantier',hub:'affaire',
  xview:(key,me,ctx)=>{const carte=(t,b)=>`<div class="cc-root"><div class="card"><h3>💶 Compte chantier</h3><div class="eq-s" style="margin:0 0 10px">${t}</div>${b||''}</div></div>`;
    if(!(ctx&&okRights(k=>ctx.can(k))))return carte('Réservé au conducteur, au bureau et à la direction.');
    let af=null;try{af=(ctx.ext&&ctx.ext('af'))||null;}catch(e){af=null;}const s=((ctx.sites)||[]).find(x=>x.id===key);const nom=s?'« '+esc(s.name)+' »':'Ce chantier';const A=af&&key?(af.affaireDuChantier?af.affaireDuChantier(key,ctx) /* le contexte d'ici : sinon, module Affaire jamais ouvert = « lié à aucune affaire » */:{code:af.codeDuChantier(key),ouvrable:true}):null;const code=A&&A.code;
    if(code&&!A.ouvrable)return carte(`Les comptes de ${nom} sont dans l'affaire <b>${esc(code)}</b>, suivie par ${esc(A.ca||'un autre chargé d\'affaires')} : tu n'as pas accès à cette fiche. Demande-lui, ou au responsable d'exploitation.`);
    if(code)return carte(`Les comptes de ${nom} sont dans la fiche de son affaire, <b>${esc(code)}</b> : débours, facturé, produit, marge.`,`<button class="btn primary" data-act="x" data-v="af|fiche|${esc(code)}">Ouvrir la fiche ${esc(code)}</button>`);
    return carte(key?`${nom} n'est lié à aucune affaire : ses heures et ses dépenses ne vont dans aucun débours. Lie-le dans Commerce, sur la fiche de l'affaire, « Chantiers liés ».`:'Les comptes des chantiers sont dans Tracé Affaire.',af?'<button class="btn primary" data-act="x" data-v="af|page|reporting">Ouvrir le reporting</button>':'');}};
