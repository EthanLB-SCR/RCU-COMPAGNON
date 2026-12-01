-- RGPD · FICHIERS — retirer la règle « auth photos » (01/12/2026). À coller dans Supabase → SQL Editor → Run. Ré-exécutable. Ne supprime AUCUN fichier.
-- Le contrôle de rgpd_acces_2611.sql a trouvé, à côté des 3 règles de l'appli (trace_photos_read / write / del), une 4e règle « auth photos » créée hors des scripts
-- du dépôt (tableau de bord Supabase). Les règles s'additionnent : elle rouvre les fichiers déposés (photos d'accident, RIB, justificatifs, PDF RH…) à des comptes
-- qui ne doivent pas les voir, et selon sa définition l'envoi, le remplacement ou l'effacement de fichiers.
-- L'appli n'en a pas besoin : envoyer = trace_photos_write, lister / ouvrir = trace_photos_read, effacer = trace_photos_del ; la page publique du plan et le bureau 3D
-- passent par des liens signés (pas de règle). Sa définition est gardée dans public.trace_regles_retirees (pour la recréer si besoin), puis elle est retirée.
create table if not exists public.trace_regles_retirees (
  le timestamptz not null default now(), schema_nom text, table_nom text, regle text, commande text, roles text, mode text, condition text, controle_ecriture text);
alter table public.trace_regles_retirees enable row level security; -- aucune règle : lisible seulement depuis le SQL Editor
insert into public.trace_regles_retirees(schema_nom, table_nom, regle, commande, roles, mode, condition, controle_ecriture)
  select p.schemaname, p.tablename, p.policyname, p.cmd, array_to_string(p.roles, ','), p.permissive, p.qual, p.with_check
  from pg_policies p
  where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname = 'auth photos'
    and not exists (select 1 from public.trace_regles_retirees r where r.schema_nom = p.schemaname and r.table_nom = p.tablename and r.regle = p.policyname);
drop policy if exists "auth photos" on storage.objects;

-- contrôle (lecture seule)
select 'règle retirée « auth photos » : commande · rôles · mode · condition · contrôle d''écriture' as objet,
       coalesce((select commande || ' · ' || coalesce(roles, '—') || ' · ' || coalesce(mode, '—') || ' · ' || coalesce(condition, '—') || ' · ' || coalesce(controle_ecriture, '—')
                 from public.trace_regles_retirees where regle = 'auth photos' order by le limit 1), 'aucune trace (déjà absente)') as valeur
union all select 'règles des fichiers restantes (attendu : trace_photos_del, trace_photos_read, trace_photos_write)',
       coalesce(string_agg(policyname, ', ' order by policyname), 'aucune') from pg_policies where schemaname = 'storage' and tablename = 'objects'
union all select 'déclencheurs visiteur (attendu : 10)', count(*)::text from pg_trigger where tgname = 'trace_lecture_seule_visiteur'
union all select 'visiteur(s) actif(s) sans chantier coché → Administrateur → Comptes',
       coalesce(string_agg(coalesce(nullif(name, ''), email), ', '), 'aucun') from public.profiles where coalesce(type, '') = 'visiteur' and active and (sites is null or cardinality(sites) = 0);
