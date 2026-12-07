// unit_assistant_fn_0712.mjs — 07/12/2026 soir (Ethan, Word v2 L12 : « fail lors du déploiement » de la fonction assistant). La fonction n'importe plus rien (plus de
// npm:@supabase/supabase-js) : ce test la fait tourner dans Node (index.ts → JS par esbuild, petit « Deno » de remplacement), contre un faux Supabase et un faux modèle.
// Rien ne part sur internet : tout appel vers api.anthropic.com est détourné vers le faux modèle local.
//  f1  le fichier n'a aucun import (rien à télécharger au déploiement) ; il se transforme en JS sans erreur
//  f2  OPTIONS → CORS ; GET → 405 ; sans jeton → 401 ; jeton refusé → 401 « session expirée » ; compte inactif → 403
//  f3  question : la réponse du modèle revient ({ok, texte}) ; la requête au modèle : clé, version, modèle par défaut, manuel en cache 1 h, poste + écran à part, 20 messages max
//  f4  « En faire un bug » : {ok, titre, texte} lu dans le JSON du modèle
//  f5  le modèle refuse (clé invalide) → 502 « le modèle a refusé : … » ; clé absente → 500 qui le dit
import fs from 'node:fs'; import os from 'node:os'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const SRC = path.join(APP, 'supabase/functions/assistant/index.ts');
const C = {}; const J = x => JSON.stringify(x); const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'assistant-'));
const src = fs.readFileSync(SRC, 'utf8');
const imports = src.split('\n').filter(l => /^\s*import\s|^\s*export\s.*from\s|await\s+import\(/.test(l));
let js = ''; try { js = execFileSync('npx', ['--yes', 'esbuild@0.28.2', SRC, '--format=esm', '--platform=neutral', '--log-level=error'], { encoding: 'utf8' }); } catch (e) { js = ''; }
console.log('f1) imports :', J(imports), '· JS', js.length, 'caractères'); C.f1 = !imports.length && js.length > 5000;
// faux Supabase : jeton « bon » (actif), « inactif », sinon refusé
const sb = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const tok = (req.headers.authorization || '').replace(/^Bearer /, ''); const ok = req.headers.apikey === 'cle-publique-fictive';
  if (req.url === '/auth/v1/user') { if (ok && (tok === 'bon' || tok === 'inactif')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(J({ id: 'u-' + tok, email: 'fictif@exemple.fr' })); } else { res.writeHead(401); res.end('{"msg":"invalid JWT"}'); } return; }
  if (req.url === '/rest/v1/rpc/is_active' && req.method === 'POST') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(J(tok === 'bon')); return; }
  res.writeHead(404); res.end(); }); });
// faux modèle : garde la dernière requête ; « refus » si la clé est « mauvaise »
let last = null; let reponse = { content: [{ type: 'text', text: '1. Ouvre le chantier.\n2. Touche la soudure.' }], stop_reason: 'end_turn' };
const ia = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { last = { headers: req.headers, body: JSON.parse(b || '{}'), url: req.url };
  if (req.headers['x-api-key'] === 'sk-ant-mauvaise') { res.writeHead(401, { 'content-type': 'application/json' }); res.end(J({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } })); return; }
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(J(reponse)); }); });
await new Promise(r => sb.listen(0, '127.0.0.1', r)); await new Promise(r => ia.listen(0, '127.0.0.1', r));
const SB = 'http://127.0.0.1:' + sb.address().port + '/'; const IA = 'http://127.0.0.1:' + ia.address().port;
// « Deno » de remplacement : env + serve (le gestionnaire est gardé pour l'appeler directement)
const ENV = { SUPABASE_URL: SB, SUPABASE_ANON_KEY: 'cle-publique-fictive', ANTHROPIC_API_KEY: 'sk-ant-fictive' }; let handler = null;
globalThis.Deno = { env: { get: k => ENV[k] }, serve: h => { handler = h; } };
const vraiFetch = globalThis.fetch; globalThis.fetch = (u, o) => vraiFetch(String(u).replace('https://api.anthropic.com', IA), o);
fs.writeFileSync(path.join(TMP, 'fn.mjs'), js); await import(path.join(TMP, 'fn.mjs'));
const call = async (method, tok, body) => { const r = await handler(new Request('http://fonction/assistant', { method, headers: Object.assign({ 'content-type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: method === 'POST' ? J(body || {}) : undefined }));
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { } return { s: r.status, j, t, cors: r.headers.get('access-control-allow-origin') }; };
const Q = { mode: 'chat', messages: [{ role: 'user', content: 'Comment je pointe une soudure ?' }], contexte: 'Tracé Chantier › Plan', manuel: 'MANUEL FICTIF — Pointer : toucher la soudure.', profil: 'Soudeur' };
const f2 = { opt: await call('OPTIONS'), get: await call('GET', 'bon'), sans: await call('POST', '', Q), refuse: await call('POST', 'faux', Q), inactif: await call('POST', 'inactif', Q) };
console.log('f2) contrôles :', J(Object.fromEntries(Object.entries(f2).map(([k, v]) => [k, { s: v.s, e: v.j && v.j.error, cors: v.cors }]))));
C.f2 = f2.opt.s === 200 && f2.opt.cors === '*' && f2.get.s === 405 && f2.sans.s === 401 && f2.refuse.s === 401 && /session expirée/.test(f2.refuse.j.error) && f2.inactif.s === 403 && /compte inactif/.test(f2.inactif.j.error);
const many = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'message ' + i })); many.push({ role: 'user', content: 'Comment je pointe une soudure ?' });
const f3 = await call('POST', 'bon', Object.assign({}, Q, { messages: many })); const B = last.body;
const f3r = { s: f3.s, rep: f3.j, url: last.url, cle: last.headers['x-api-key'], version: last.headers['anthropic-version'], model: B.model, n: B.messages.length, premier: B.messages[0].role, cache: B.system[0].cache_control, manuel: /<manuel>\nMANUEL FICTIF/.test(B.system[0].text), dyn: B.system[1] && B.system[1].text, max: B.max_tokens };
console.log('f3) question :', J(f3r));
C.f3 = f3.s === 200 && f3.j.ok === true && /Touche la soudure/.test(f3.j.texte) && f3r.url === '/v1/messages' && f3r.cle === 'sk-ant-fictive' && f3r.version === '2026-10-21' && f3r.model === 'claude-haiku-5-5' && f3r.n <= 20 && f3r.premier === 'user'
  && f3r.cache && f3r.cache.type === 'ephemeral' && f3r.cache.ttl === '1h' && f3r.manuel && /Poste de la personne : Soudeur/.test(f3r.dyn) && /Écran où elle se trouve : Tracé Chantier › Plan/.test(f3r.dyn) && f3r.max === 3000;
reponse = { content: [{ type: 'text', text: '{"titre": "Pointage impossible (fictif)", "texte": "La personne ne trouve pas le bouton (fictif)."}' }] };
const f4 = await call('POST', 'bon', { mode: 'resume', type: 'bug', messages: Q.messages });
console.log('f4) bug :', J({ s: f4.s, j: f4.j, sys: typeof last.body.system })); C.f4 = f4.s === 200 && f4.j.ok && f4.j.titre === 'Pointage impossible (fictif)' && /bouton/.test(f4.j.texte) && typeof last.body.system === 'string';
ENV.ANTHROPIC_API_KEY = 'sk-ant-mauvaise'; const f5a = await call('POST', 'bon', Q); delete ENV.ANTHROPIC_API_KEY; const f5b = await call('POST', 'bon', Q);
console.log('f5) refus :', J({ a: { s: f5a.s, e: f5a.j && f5a.j.error }, b: { s: f5b.s, e: f5b.j && f5b.j.error } }));
C.f5 = f5a.s === 502 && /le modèle a refusé : invalid x-api-key/.test(f5a.j.error) && f5b.s === 500 && /ANTHROPIC_API_KEY absente/.test(f5b.j.error);
sb.close(); ia.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log('RÉSULTATS', J(C)); const ko = Object.keys(C).filter(k => !C[k]); console.log(ko.length ? 'RESULTAT: ÉCHEC ' + ko.join(' ') : 'RESULTAT: TOUT VERT'); process.exit(ko.length ? 1 : 0);
