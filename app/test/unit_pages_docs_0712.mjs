// unit_pages_docs_0712.mjs — 07/12/2026 soir (Ethan, Word v2 L32 : « la création de lien ne marche pas »). GitHub Pages sert le dossier /docs du dépôt ; .gitignore n'y laisse
// entrer qu'une liste de fichiers. plan.html (la page qui affiche le plan interactif partagé par LIEN), l'icône et le manifest n'étaient pas dans la liste : jamais publiés, le lien
// ouvrait une page 404. Ce test vérifie que tout ce que l'appli sert à côté de sa page (app/public) peut être publié dans docs/, et qu'il y est.
//  p1  chaque fichier de app/public (plan.html, manifest, favicon, icons/…) : pas ignoré par Git dans docs/
//  p2  chaque fichier est présent dans docs/ (livré avec le build)
//  p3  index.html, traceur.html, version.json, sw.js : toujours publiables
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const ROOT = path.resolve(APP, '..'); const C = {}; const J = x => JSON.stringify(x);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const pub = walk(path.join(APP, 'public')).map(f => path.relative(path.join(APP, 'public'), f).split(path.sep).join('/')).filter(f => !/^\./.test(path.basename(f)));
const ignored = rel => { try { execFileSync('git', ['-C', ROOT, 'check-ignore', '-q', rel], { stdio: 'ignore' }); return true; } catch (e) { return e.status === 1 ? false : null; } };
const p1 = pub.map(f => ({ f, ign: ignored('docs/' + f) })); const bad1 = p1.filter(x => x.ign !== false);
console.log('p1) fichiers servis à côté de l\'appli :', J(pub), '— ignorés dans docs/ :', J(bad1)); C.p1 = pub.includes('plan.html') && pub.length >= 4 && !bad1.length;
const bad2 = pub.filter(f => !fs.existsSync(path.join(ROOT, 'docs', f)));
console.log('p2) absents de docs/ :', J(bad2)); C.p2 = !bad2.length;
const p3 = ['index.html', 'traceur.html', 'version.json', 'sw.js'].map(f => ({ f, ign: ignored('docs/' + f) }));
console.log('p3) appli :', J(p3)); C.p3 = p3.every(x => x.ign === false);
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ÉCHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT'); process.exit(ko.length ? 1 : 0);
