\set ON_ERROR_STOP 0
-- 1. Chef A crée « Chefs » avec Chef B
set role authenticated; select set_config('test.uid','11111111-1111-1111-1111-111111111111',false);
select 'creer' t, (public.conv_prive_regler('Ptest1','site1','Organisation chefs','🔒',array['CHEF.B@exemple.fr'])->'membres') r;
select 'poster A' t, public.conv_prive_poster('Ptest1','{"id":"m1","at":"2026-12-08T08:00:00Z","upd":"2026-12-08T08:00:00Z","by":"Chef A","text":"réunion 7h","kind":"msg"}'::jsonb) is not null r;
-- 2. Chef B (membre) lit et répond
select set_config('test.uid','22222222-2222-2222-2222-222222222222',false);
select 'B voit' t, count(*) r from public.conv_prive;
select 'poster B' t, public.conv_prive_poster('Ptest1','{"id":"m2","at":"2026-12-08T08:05:00Z","by":"Chef B","text":"ok","kind":"task","task":{"to":"Chef A","done":false}}'::jsonb) is not null r;
select 'B règle (refusé)' t, public.conv_prive_regler('Ptest1','site1','pirate','🔒',array[]::text[]);
-- 3. Soudeur C (pas membre) : ne voit rien, ne poste pas
select set_config('test.uid','33333333-3333-3333-3333-333333333333',false);
select 'C voit' t, count(*) r from public.conv_prive;
select 'C poste (refusé)' t, public.conv_prive_poster('Ptest1','{"id":"m3","text":"coucou"}'::jsonb);
select 'C insère en direct (refusé)' t; insert into public.conv_prive(id,site_id,nom,membres,cree_par) values ('Px','site1','x','{}','c');
-- 4. visiteur : rien
select set_config('test.uid','55555555-5555-5555-5555-555555555555',false);
select 'E voit' t, count(*) r from public.conv_prive;
select 'E crée (refusé)' t, public.conv_prive_regler('Ptest2','site1','x',null,array[]::text[]);
-- 5. administrateur : voit, règle (le créateur reste membre)
select set_config('test.uid','44444444-4444-4444-4444-444444444444',false);
select 'D voit' t, count(*) r from public.conv_prive;
select 'D règle' t, (public.conv_prive_regler('Ptest1','site1','Organisation chefs (D)',null,array['chef.b@exemple.fr','soudeur.c@exemple.fr'])->'membres') r;
-- 6. remplacement par id : tâche faite (upd plus récent) → remplacée ; version plus ancienne → ignorée
select set_config('test.uid','11111111-1111-1111-1111-111111111111',false);
select 'A fait la tâche' t, public.conv_prive_poster('Ptest1','{"id":"m2","at":"2026-12-08T08:05:00Z","upd":"2026-12-08T09:00:00Z","by":"Chef B","text":"ok","kind":"task","task":{"to":"Chef A","done":true}}'::jsonb) is not null r;
select 'vieille version' t, public.conv_prive_poster('Ptest1','{"id":"m2","at":"2026-12-08T08:05:00Z","upd":"2026-12-08T08:30:00Z","by":"Chef B","text":"ok","kind":"task","task":{"to":"Chef A","done":false}}'::jsonb) is not null r;
select 'messages' t, jsonb_array_length(msgs) n, msgs->1->'task'->>'done' fait from public.conv_prive where id='Ptest1';
-- 7. C est membre maintenant (ajouté par D) : voit
select set_config('test.uid','33333333-3333-3333-3333-333333333333',false);
select 'C voit (ajouté)' t, count(*) r from public.conv_prive;
-- 8. B ne supprime pas ; A supprime
select set_config('test.uid','22222222-2222-2222-2222-222222222222',false);
select 'B supprime (refusé)' t, public.conv_prive_supprimer('Ptest1');
select set_config('test.uid','11111111-1111-1111-1111-111111111111',false);
select 'A supprime' t, public.conv_prive_supprimer('Ptest1') r;
select 'reste' t, count(*) r from public.conv_prive;
-- 9. postes
select set_config('test.uid','66666666-6666-6666-6666-666666666666',false);
select 'resp. secteur rh.abs' t, public.can_rh('rh.abs') a, public.can_rh('rh.nav') n, public.can_rh('rh.edit') e;
reset role;
select 'rôles' t, public.trace_role_for_poste('resp_secteur') rs, public.trace_role_for_poste('referent_dh') rdh, public.trace_role_for_poste('soudeur') s;
