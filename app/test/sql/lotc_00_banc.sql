-- banc d'essai local du lot C : un Supabase minimal (auth.uid(), rôles, profils, réglages) + les fonctions d'avant (copies conformes)
create role anon nologin; create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
create table public.profiles (id uuid primary key, email text, name text, active boolean default true, admin boolean default false, poste text, role text, rights jsonb default '{}', type text default 'salarie', sites text[]);
create table public.app_settings (key text primary key, value jsonb);
grant usage on schema public to authenticated, anon;
-- comptes_acces_v2.sql
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and (p.admin or p.poste = 'admin' or lower(p.email) = 'elebihan@scr-soudure.fr'));
$$;
create or replace function public.is_active() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.active);
$$;
create or replace function public.my_key() returns text language sql stable security definer set search_path = public as $$
  select lower(p.email) from public.profiles p where p.id = auth.uid();
$$;
create or replace function public.is_visitor() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and (coalesce(p.type,'') = 'visiteur' or p.poste = 'visiteur'));
$$;
create or replace function public.site_lisible(p_site text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.active
    and (coalesce(p.type, 'salarie') <> 'visiteur' or p.sites is null or cardinality(p.sites) = 0 or p_site = any(p.sites)));
$$;
create function public.can_rh(p_perm text) returns boolean language sql as $$ select false $$;
-- personnes fictives
insert into public.profiles(id,email,name,poste,admin,type) values
 ('11111111-1111-1111-1111-111111111111','chef.a@exemple.fr','Chef A','chef',false,'salarie'),
 ('22222222-2222-2222-2222-222222222222','chef.b@exemple.fr','Chef B','chef',false,'salarie'),
 ('33333333-3333-3333-3333-333333333333','soudeur.c@exemple.fr','Soudeur C','soudeur',false,'salarie'),
 ('44444444-4444-4444-4444-444444444444','admin.d@exemple.fr','Admin D','resp_exploitation',true,'salarie'),
 ('55555555-5555-5555-5555-555555555555','visiteur.e@exemple.fr','Visiteur E','visiteur',false,'visiteur'),
 ('66666666-6666-6666-6666-666666666666','rs.f@exemple.fr','Resp secteur F','resp_secteur',false,'salarie');
