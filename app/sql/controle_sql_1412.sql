-- CONTRÔLE DES SQL DE TRACÉ DEPUIS LE 24/11 — LECTURE SEULE, ne modifie rien. Supabase → SQL Editor → New query → coller → Run.
-- Une ligne par fichier : ✅ passé / ❌ à passer (dans l'ordre). Les fichiers d'avant le 24/11 sont tous passés.
with f as (
  select p.proname as n, pg_get_functiondef(p.oid) as d
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.prokind = 'f'),
pol as (
  select coalesce(string_agg(qual, ' '), '') as q
  from pg_policies where schemaname = 'public' and tablename = 'registre' and policyname = 'registre_read')
select ordre, fichier, case when ok then '✅ passé' else '❌ à passer' end as etat
from (values
  (1, 'retours_2411.sql (24/11)', exists (select 1 from f where n = 'registre_set' and d like '%''rhdem''%' and d like '%''planpub''%')),
  (2, 'rgpd_acces_2611.sql (27/11)', exists (select 1 from f where n = 'site_lisible') and exists (select 1 from f where n = 'is_visitor')),
  (3, 'rgpd_fichiers_0112.sql (01/12)', to_regclass('public.trace_regles_retirees') is not null),
  (4, 'rgpd_positions_3_auto.sql (01/12)', exists (select 1 from f where n = 'rgpd_positions_menage')),
  (5, 'perf_registre_0312.sql (03/12)', (select q from pol) like '%SELECT is_admin()%'),
  (6, 'stats_soudures_0712.sql (07/12)', exists (select 1 from f where n = 'site_stats' and d like '%sst%')),
  (7, 'lot_c_0812.sql (08/12)', to_regclass('public.conv_prive') is not null and exists (select 1 from f where n = 'conv_prive_poster') and exists (select 1 from f where n = 'trace_role_for_poste' and d like '%resp_secteur%')),
  (8, 'factures_1012.sql (10/12, contient bdc_1012 et villes_1012)', exists (select 1 from f where n = 'registre_set' and d like '%factures_1012%') and (select q from pol) like '%afcpt%')
) as t(ordre, fichier, ok)
order by ordre;
