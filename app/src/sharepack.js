// sharepack.js — 07/12/2026 soir (Ethan, capture : « Lien impossible : The object exceeded the maximum allowed size ») : le plan interactif d'un gros chantier
// (fond de plan, toutes les soudures) dépasse la taille maximale d'un fichier du stockage Supabase. Le .html se compresse 5 à 10 fois (gzip) : on dépose le .html.gz,
// plan.html le décompresse dans le navigateur (DecompressionStream). Un ancien lien (.html non compressé) s'ouvre toujours : plan.html reconnaît les deux.
import { gzipSync, strToU8 } from 'fflate';
export function sharePack(html) { const gz = gzipSync(strToU8(String(html || '')), { level: 6, mtime: 0 }); return { bytes: gz, ext: '.html.gz', type: 'application/gzip', size: gz.length, raw: strToU8(String(html || '')).length }; }
