-- sql/lot_c_0812.sql — 08/12/2026 (lot C, Word v2 d'Ethan, lignes 4 et 34) — À PASSER UNE FOIS dans Supabase → SQL Editor → coller tout → Run. Ré-exécutable.
-- Prérequis (déjà passés) : navettes_1011.sql (can_rh), rgpd_acces_2611.sql (site_lisible, is_visitor), espace_v1.sql (my_key), comptes_acces_v2.sql.
--
-- 1. Nouveaux postes (appli : Responsable de secteur « resp_secteur », Référent DH national « referent_dh ») :
--    · can_rh : le responsable de secteur a d'office, comme le responsable d'exploitation, les droits « Absences » (rh.abs) et « Navettes » (rh.nav) ;
--    · trace_role_for_poste : rôle serveur à la création du compte (resp_secteur → chef, referent_dh → bureau ; l'appli le réaligne ensuite d'après les droits).
-- 2. Conversations PRIVÉES d'un chantier (table conv_prive) : la personne qui la crée choisit les membres ; le serveur ne renvoie la conversation ET ses messages
--    qu'à ses membres (et à l'administrateur). Écriture uniquement par les fonctions ci-dessous (contrôles : compte actif, pas visiteur, membre, chantier lisible).
--    Les messages gardent la forme de ceux de la conversation du chantier ; un message renvoyé avec le même id le remplace (le plus récent, par upd, gagne).
-- Sans ce fichier : l'appli marche comme avant ; « ＋ Conversation → 🔒 Privée » dit qu'il manque ce réglage, rien n'est créé.
do $do$ begin
  if not exists (select 1 from pg_proc where proname = 'can_rh') then raise exception 'Passe d''abord sql/navettes_1011.sql (fonction can_rh absente).'; end if;
  if not exists (select 1 from pg_proc where proname = 'site_lisible') then raise exception 'Passe d''abord sql/rgpd_acces_2611.sql (fonction site_lisible absente).'; end if;
  if not exists (select 1 from pg_proc where proname = 'my_key') then raise exception 'Passe d''abord sql/espace_v1.sql (fonction my_key absente).'; end if;
end $do$;

-- ── 1. postes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- can_rh : celle de navettes_1011.sql + « resp_secteur » dans les listes d'office de rh.abs et rh.nav (rien d'autre ne change)
create or replace function public.can_rh(p_perm text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.profiles p
    left join public.app_settings s on s.key = 'poste_rights'
    where p.id = auth.uid() and p.active
      and case
        when coalesce(p.rights, '{}'::jsonb) ? p_perm then coalesce((p.rights->>p_perm)::boolean, false)
        when s.value is not null and jsonb_typeof(s.value -> p.poste) = 'object' and (s.value -> p.poste) ? p_perm then coalesce((s.value -> p.poste ->> p_perm)::boolean, false)
        else coalesce(p.poste, '') = any (case p_perm
          when 'rh.voir' then array['gerant','dir_adjointe','dir_technique','resp_rh','assist_rh','charge_dev_rh']
          when 'rh.edit' then array['resp_rh','assist_rh','charge_dev_rh']
          when 'rh.abs' then array['resp_secteur','resp_exploitation','resp_rh','assist_rh','charge_dev_rh'] -- 08/12 : + responsable de secteur
          when 'rh.nav' then array['resp_secteur','resp_exploitation','resp_rh','assist_rh','charge_dev_rh'] -- 08/12 : + responsable de secteur
          else array[]::text[] end)
      end
  );
$$;
-- rôle serveur approché d'après le poste (création du profil ; l'appli le réaligne ensuite d'après les droits effectifs)
create or replace function public.trace_role_for_poste(p text) returns text language sql immutable as $$
  select case
    when p in ('gerant','dir_adjointe','dir_technique','resp_secteur','resp_exploitation','resp_operations','conducteur','chef','admin') then 'chef'
    when p in ('resp_rh','assist_rh','charge_dev_rh','resp_admin_fin','resp_commercial','charge_affaires','bureau','referent_dh') then 'bureau'
    when p = 'manchonneur' then 'manchonneur'
    else 'soudeur' end;
$$;

-- ── 2. conversations privées ──────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.conv_prive (
  id text primary key check (length(id) between 2 and 80),
  site_id text not null,
  nom text not null default 'Conversation privée',
  icone text,
  membres text[] not null default '{}',          -- clés des personnes : e-mail en minuscules (my_key)
  cree_par text not null,                        -- clé de la personne qui l'a créée (toujours membre)
  cree_le timestamptz not null default now(),
  msgs jsonb not null default '[]'::jsonb,       -- les messages (même forme que la conversation du chantier)
  maj timestamptz not null default now()
);
create index if not exists conv_prive_site_idx on public.conv_prive (site_id);
alter table public.conv_prive enable row level security;
revoke all on public.conv_prive from anon;
grant select on public.conv_prive to authenticated;
-- lecture : les membres (et la personne qui l'a créée) d'un chantier qu'ils peuvent lire ; l'administrateur. Aucune écriture directe (pas de politique) : les fonctions.
drop policy if exists conv_prive_lire on public.conv_prive;
create policy conv_prive_lire on public.conv_prive for select to authenticated using (
  (select public.is_admin()) or (
    (select public.is_active()) and not (select public.is_visitor()) and public.site_lisible(site_id)
    and (coalesce((select public.my_key()), '') = any (membres) or coalesce((select public.my_key()), '') = cree_par)));

-- créer ou régler (nom, icône, membres) : la création = tout compte actif (pas visiteur) qui lit le chantier ; le réglage = la personne qui l'a créée, ou l'administrateur
create or replace function public.conv_prive_regler(p_id text, p_site text, p_nom text, p_icone text, p_membres text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_me text := lower(coalesce(public.my_key(), '')); v_row public.conv_prive%rowtype; v_m text[];
begin
  if not public.is_active() or public.is_visitor() then raise exception 'compte inactif ou visiteur'; end if;
  if v_me = '' then raise exception 'compte inconnu'; end if;
  if p_id is null or length(p_id) not between 2 and 80 then raise exception 'identifiant invalide'; end if;
  select array(select distinct lower(trim(x)) from unnest(coalesce(p_membres, '{}'::text[])) x where length(trim(x)) between 3 and 200) into v_m;
  if cardinality(v_m) > 300 then raise exception 'trop de membres (300 au plus)'; end if;
  select * into v_row from public.conv_prive where id = p_id for update;
  if found then
    if v_row.cree_par <> v_me and not public.is_admin() then raise exception 'seule la personne qui a créé la conversation la règle'; end if;
    update public.conv_prive set
      nom = left(coalesce(nullif(trim(p_nom), ''), nom), 60),
      icone = left(coalesce(p_icone, icone), 8),
      membres = array(select distinct x from unnest(v_m || array[v_row.cree_par]) x),
      maj = now()
    where id = p_id returning * into v_row;
  else
    if p_site is null or not public.site_lisible(p_site) then raise exception 'chantier inaccessible'; end if;
    insert into public.conv_prive (id, site_id, nom, icone, membres, cree_par)
    values (p_id, p_site, left(coalesce(nullif(trim(p_nom), ''), 'Conversation privée'), 60), left(p_icone, 8), array(select distinct x from unnest(v_m || array[v_me]) x), v_me)
    returning * into v_row;
  end if;
  return to_jsonb(v_row);
end $$;

-- poster un message (ou le remplacer : tâche prise, faite, message retiré) : membres seulement
create or replace function public.conv_prive_poster(p_id text, p_msg jsonb) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_me text := lower(coalesce(public.my_key(), '')); v_row public.conv_prive%rowtype; v_mid text; v_i int; v_old jsonb; v_now timestamptz := now();
begin
  if not public.is_active() or public.is_visitor() then raise exception 'compte inactif ou visiteur'; end if;
  select * into v_row from public.conv_prive where id = p_id for update;
  if not found then raise exception 'conversation inconnue'; end if;
  if not (v_me = any (v_row.membres) or v_me = v_row.cree_par or public.is_admin()) then raise exception 'pas membre de cette conversation'; end if;
  if p_msg is null or jsonb_typeof(p_msg) <> 'object' or coalesce(p_msg->>'id', '') = '' then raise exception 'message invalide'; end if;
  if octet_length(p_msg::text) > 3000000 then raise exception 'message trop lourd (3 Mo au plus, photos comprises)'; end if;
  v_mid := p_msg->>'id';
  select (e.n - 1)::int into v_i from jsonb_array_elements(v_row.msgs) with ordinality as e(m, n) where e.m->>'id' = v_mid limit 1;
  if v_i is null then
    if jsonb_array_length(v_row.msgs) >= 5000 then raise exception 'conversation pleine (5 000 messages) : crée-en une autre'; end if;
    update public.conv_prive set msgs = msgs || jsonb_build_array(p_msg), maj = v_now where id = p_id;
  else
    v_old := v_row.msgs -> v_i;
    if coalesce(p_msg->>'upd', p_msg->>'at', '') >= coalesce(v_old->>'upd', v_old->>'at', '') then
      update public.conv_prive set msgs = jsonb_set(msgs, array[v_i::text], p_msg), maj = v_now where id = p_id;
    end if;
  end if;
  return v_now;
end $$;

-- supprimer la conversation (et ses messages) : la personne qui l'a créée, ou l'administrateur
create or replace function public.conv_prive_supprimer(p_id text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_me text := lower(coalesce(public.my_key(), '')); v_row public.conv_prive%rowtype;
begin
  if not public.is_active() then raise exception 'compte inactif'; end if;
  select * into v_row from public.conv_prive where id = p_id;
  if not found then return false; end if;
  if v_row.cree_par <> v_me and not public.is_admin() then raise exception 'seule la personne qui a créé la conversation la supprime'; end if;
  delete from public.conv_prive where id = p_id;
  return true;
end $$;

revoke all on function public.conv_prive_regler(text, text, text, text, text[]), public.conv_prive_poster(text, jsonb), public.conv_prive_supprimer(text) from public, anon;
grant execute on function public.conv_prive_regler(text, text, text, text, text[]), public.conv_prive_poster(text, jsonb), public.conv_prive_supprimer(text) to authenticated;

-- contrôle : doit afficher « lot C : OK »
select case when exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'conv_prive')
             and exists (select 1 from pg_proc where proname = 'conv_prive_poster')
             and public.trace_role_for_poste('resp_secteur') = 'chef'
            then 'lot C : OK' else 'lot C : INCOMPLET' end as resultat;
