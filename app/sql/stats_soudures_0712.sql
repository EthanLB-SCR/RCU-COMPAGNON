-- stats_soudures_0712.sql — 07/12/2026 (Ethan : « 263/495 à l'avancement, un autre nombre dans le Commerce : le même nombre de soudures partout »).
-- Avancement des chantiers (accueil, carte, Pilotage) : le serveur ne compte plus que les SOUDURES — plus les points de bout de ligne
-- (◆ SST, raccordements, fins de ligne : data.sst = true), ni les soudures de préfabrication en attente (déjà exclues).
-- Même fonction, même signature : rien d'autre ne change. À passer UNE fois : Supabase → SQL Editor → coller tout → Run.
-- Sans ce SQL, l'appli prend déjà le total du plan (le bon) ; seul « soudées » peut compter en plus les points de bout de ligne déjà pris.
do $do$ begin
  if to_regprocedure('public.my_sites()') is not null then
    -- version du 27/11 (RGPD : un visiteur ne reçoit que ses chantiers) + les points de bout de ligne retirés
    execute $f$create or replace function public.site_stats()
      returns table(site_id text, total int, soud int, manch int, last timestamptz)
      language sql stable security definer set search_path=public as $b$
        select w.site_id, count(*)::int,
               count(*) filter (where w.status in ('soudee','controlee','manchonnee'))::int,
               count(*) filter (where w.status = 'manchonnee')::int,
               max(w.updated_at)
        from public.welds w
        where public.is_active() and coalesce(w.line_id, '') <> 'attente' and coalesce(w.data->>'sst', '') <> 'true'
          and ((select public.my_sites()) is null or w.site_id = any(coalesce((select public.my_sites()), array[]::text[])))
        group by w.site_id
      $b$ $f$;
  else
    execute $f$create or replace function public.site_stats()
      returns table(site_id text, total int, soud int, manch int, last timestamptz)
      language sql stable security definer set search_path=public as $b$
        select w.site_id, count(*)::int,
               count(*) filter (where w.status in ('soudee','controlee','manchonnee'))::int,
               count(*) filter (where w.status = 'manchonnee')::int,
               max(w.updated_at)
        from public.welds w
        where public.is_active() and coalesce(w.line_id, '') <> 'attente' and coalesce(w.data->>'sst', '') <> 'true'
        group by w.site_id
      $b$ $f$;
  end if;
end $do$;
grant execute on function public.site_stats() to authenticated;
-- Contrôle (facultatif) : select * from public.site_stats() order by total desc limit 10;
