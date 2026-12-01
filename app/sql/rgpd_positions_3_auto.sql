-- RGPD · POSITIONS DES POINTAGES — 3/3 MÉNAGE MAINTENANT + CHAQUE NUIT (01/12/2026). À coller dans Supabase → SQL Editor → Run. Ré-exécutable.
-- ⚠️ MODIFIE LES DONNÉES (positions seulement) : à passer quand tu le décides, après l'aperçu (rgpd_positions_1_apercu.sql). Remplace 2/2 (inutile de passer les deux).
-- Pourquoi : la page « Tes données personnelles » annonce une position arrondie à ≈ 100 m et gardée 2 mois. Les positions d'avant le 27/11 sont à ≈ 1 m, et les
-- premières (09/10) atteignent 62 jours le 10/12 : sans ménage automatique, la page dit faux à partir de cette date.
-- Ce que fait ce script :
--  1. copie de sécurité des lignes qui vont changer (table pointages_pos_copie_2611, lisible seulement ici ; effacée par le ménage au bout de 7 jours) ;
--  2. ménage maintenant : position retirée des pointages de plus de 62 jours (les heures restent), arrondie à 3 décimales (≈ 100 m) pour les autres ;
--  3. le même ménage chaque nuit à 3 h 17 (heure UTC) si l'extension pg_cron est activée (Database → Extensions → pg_cron, ou Integrations → Cron) ;
--     sans pg_cron, le contrôle final le dit : l'activer puis relancer ce script.
-- Ce qui NE change PAS : heures, pauses, trajets, chantiers, validations, corrections. Aucun pointage n'est supprimé.

create table if not exists public.pointages_pos_copie_2611 as select id, events, updated_at, now() as copie_le from public.pointages where false;
alter table public.pointages_pos_copie_2611 enable row level security; -- aucune règle : lisible seulement depuis le SQL Editor

-- une position « à arrondir » : 2 nombres (ou textes de nombres) dont l'un a plus de 3 décimales ; tout autre format est laissé tel quel
-- (CASE : les tests sont faits dans cet ordre — une position qui n'est pas une liste ne fait jamais d'erreur)
create or replace function public.rgpd_pos_a_arrondir(p jsonb) returns boolean language sql immutable as $$
  select case when jsonb_typeof(p) is distinct from 'array' then false
              when jsonb_array_length(p) < 2 then false
              when not (coalesce(p->>0, '') ~ '^-?[0-9]+(\.[0-9]+)?$' and coalesce(p->>1, '') ~ '^-?[0-9]+(\.[0-9]+)?$') then false
              else length(split_part(p->>0, '.', 2)) > 3 or length(split_part(p->>1, '.', 2)) > 3 end;
$$;

-- 1 · copie de sécurité (une seule fois par ligne)
insert into public.pointages_pos_copie_2611(id, events, updated_at, copie_le)
  select p.id, p.events, p.updated_at, now() from public.pointages p
  where jsonb_typeof(p.events) = 'array' and p.events::text like '%"pos"%'
    and (p.d < current_date - 62 or exists (select 1 from jsonb_array_elements(p.events) e where e ? 'pos' and public.rgpd_pos_a_arrondir(e->'pos')))
    and p.id not in (select c.id from public.pointages_pos_copie_2611 c);

-- 2 · le ménage (maintenant, puis chaque nuit) — réservé au serveur : aucun compte de l'appli ne peut l'appeler
create or replace function public.rgpd_positions_menage() returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.pointages p set
    events = (select coalesce(jsonb_agg(
        case when not (e ? 'pos') then e
             when p.d < current_date - 62 then e - 'pos'
             when public.rgpd_pos_a_arrondir(e->'pos')
               then jsonb_set(e, '{pos}', jsonb_build_array(round((e->'pos'->>0)::numeric, 3), round((e->'pos'->>1)::numeric, 3)))
             else e end order by o), '[]'::jsonb)
      from jsonb_array_elements(p.events) with ordinality as t(e, o)),
    updated_at = now()
  where jsonb_typeof(p.events) = 'array' and p.events::text like '%"pos"%'
    and ((p.d < current_date - 62 and exists (select 1 from jsonb_array_elements(p.events) e where e ? 'pos'))
         or exists (select 1 from jsonb_array_elements(p.events) e where e ? 'pos' and public.rgpd_pos_a_arrondir(e->'pos')));
  get diagnostics n = row_count;
  delete from public.pointages_pos_copie_2611 where copie_le < now() - interval '7 days'; -- la copie de sécurité ne garde rien plus de 7 jours
  return n;
end $$;
revoke all on function public.rgpd_positions_menage() from public, anon, authenticated;
select public.rgpd_positions_menage();

-- 3 · chaque nuit à 3 h 17 (UTC), si pg_cron est activé
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'trace-positions-2-mois') then perform cron.unschedule('trace-positions-2-mois'); end if;
    perform cron.schedule('trace-positions-2-mois', '17 3 * * *', 'select public.rgpd_positions_menage()');
  end if;
end $$;

-- contrôle (lecture seule)
with ev as (
  select p.d, e from public.pointages p, jsonb_array_elements(case when jsonb_typeof(p.events) = 'array' then p.events else '[]'::jsonb end) e where e ? 'pos')
select 'positions de plus de 62 jours restantes (attendu : 0)' as objet, count(*)::text as valeur from ev where d < current_date - 62
union all select 'positions à plus de 3 décimales restantes (attendu : 0)', count(*)::text from ev where public.rgpd_pos_a_arrondir(e->'pos')
union all select 'positions gardées (62 derniers jours, ≈ 100 m)', count(*)::text from ev where d >= current_date - 62
union all select 'positions ailleurs que dans les événements (attendu : 0)', count(*)::text from public.pointages
  where coalesce(val::text, '') like '%"pos"%' or coalesce(corr::text, '') like '%"pos"%'
union all select 'copie de sécurité (lignes, effacées au bout de 7 jours)', count(*)::text from public.pointages_pos_copie_2611
union all select 'ménage automatique chaque nuit (3 h 17 UTC)',
  case when not exists (select 1 from pg_extension where extname = 'pg_cron') then 'NON : pg_cron pas activé — l''activer puis relancer ce script'
       when (xpath('/row/n/text()', query_to_xml('select count(*) as n from cron.job where jobname = ''trace-positions-2-mois''', false, true, '')))[1]::text::int > 0 then 'programmé'
       else 'NON : relancer ce script' end;
