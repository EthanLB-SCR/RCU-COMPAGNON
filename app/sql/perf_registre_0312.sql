-- PERF · LECTURE DU REGISTRE PLUS RAPIDE (03/12/2026). À coller dans Supabase → SQL Editor → Run. Ré-exécutable. Ne change AUCUNE donnée.
-- Pourquoi : le registre (magasin, véhicules, documents, signatures, planning publié, retours…) est la grosse source de données de l'appli. Sa règle de lecture
-- appelait les fonctions de droits (is_admin, my_role, my_key, can_rh…) À CHAQUE LIGNE lue. Même règle, mêmes lignes vues par chaque compte, mais chaque
-- fonction est maintenant évaluée UNE fois par requête : « (select public.is_admin()) » au lieu de « public.is_admin() ».
-- Mesuré sur le banc de test (30 000 lignes fictives, mêmes fonctions que le serveur) : chef 160–250 ms → 15–21 ms ; compagnon 560–610 ms → 15–23 ms ;
-- lignes vues identiques pour les 9 comptes de test (administrateur, chefs, bureau, soudeurs, intérimaire, visiteurs, compte désactivé).
-- Si quelque chose n'allait pas : rgpd_acces_2611.sql (section 4) remet la règle d'avant à l'identique.

drop policy if exists registre_read on public.registre;
create policy registre_read on public.registre for select using (
  ((select public.is_active()) or (select public.is_admin()))
  and (kind not in ('prix','panier') or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau'))
  and (kind <> 'cpth' or (select public.is_admin()) or (select public.can_rh('rh.voir')) or (select public.can_rh('rh.edit')) or (select public.can_rh('rh.nav')) or lower(id) = coalesce((select public.my_key()), ''))
  and (not (kind = 'doc' and id = 'memlib') or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau'))
  and (kind <> 'vrec' or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau') or lower(coalesce(data->>'conducteurKey','')) = coalesce((select public.my_key()), '')
       or (data ? 'lache' and lower(coalesce(data->'a'->>'key','')) in ('', coalesce((select public.my_key()), ''))))
  and (kind <> 'magdem' or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau') or (select public.can_mag()) or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), ''))
  and (kind not in ('rhpv','rhform','rhmut') or (select public.is_admin()) or (select public.can_rh('rh.voir')) or (select public.can_rh('rh.edit')) or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), '') or lower(coalesce(data->>'pKey', '')) = coalesce((select public.my_key()), ''))
  and (kind <> 'rhabs' or (select public.is_admin()) or (select public.can_rh('rh.voir')) or (select public.can_rh('rh.edit')) or (select public.can_rh('rh.abs')) or (select public.can_rh('rh.nav')) or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), '') or lower(coalesce(data->>'pKey', '')) = coalesce((select public.my_key()), ''))
  and (kind not in ('afgrille','afnature','afdep','afaff','affac','afequip') or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau'))
  and (kind not in ('navliss','navchoix') or (select public.is_admin()) or (select public.can_rh('rh.voir')) or (select public.can_rh('rh.edit')) or (select public.can_rh('rh.nav')) or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), '')
       or (kind = 'navliss' and split_part(id, '|', 1) = 'tous'))
  and (kind <> 'retour' or (select public.is_admin()) or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), ''))
  and (kind <> 'rhdem' or (select public.is_admin()) or (select public.can_rh('rh.voir')) or (select public.can_rh('rh.edit')) or (select public.can_rh('rh.abs')) or (select public.can_rh('rh.nav')) or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), ''))
  -- 26/11 : documents de l'entreprise (assurances, Kbis, URSSAF, attestation fiscale, RIB…) = encadrement / bureau
  and (kind <> 'entdoc' or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau'))
  -- 26/11 : signatures (documents à signer, quart d'heure sécurité ; id = <document ou séance>|<personne>) = la personne + encadrement / bureau / RH
  and (kind not in ('docsig','qhsig') or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau') or (select public.can_rh_any()) or lower(split_part(id, '|', 2)) = coalesce((select public.my_key()), ''))
  -- 26/11 : accidents = qui déclare, les personnes concernées (who), encadrement / bureau / RH
  and (kind <> 'accident' or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau') or (select public.can_rh_any()) or lower(coalesce(data->>'byKey','')) = coalesce((select public.my_key()), '')
       or (jsonb_typeof(data->'who') = 'array' and (data->'who') ? coalesce((select public.my_key()), '')))
  -- 26/11 : agendas (Outlook) et débours (id = <personne>|…) = la personne + encadrement / bureau
  and (kind not in ('agenda','debours') or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau') or lower(split_part(id, '|', 1)) = coalesce((select public.my_key()), ''))
  -- 26/11 : cas de déplacement forcé d'une personne (gdx force|<personne>) = la personne + encadrement / bureau / RH ; le barème reste lisible
  and (not (kind = 'gdx' and id like 'force|%') or (select public.is_admin()) or coalesce((select public.my_role()),'') in ('chef','bureau') or (select public.can_rh_any()) or lower(split_part(id, '|', 2)) = coalesce((select public.my_key()), ''))
  -- 26/11 : visiteurs (client, MOE) = seulement les constats photo et les contrôles
  and (not (select public.is_visitor()) or kind in ('pteq','controle'))
);

-- contrôle (lecture seule) : une seule règle de LECTURE sur le registre, celle-ci
select policyname as regle, cmd as action, (qual like '%( SELECT is_admin()%' or qual like '%(SELECT is_admin()%' or qual like '%SELECT is_admin() AS%') as optimisee
from pg_policies where schemaname = 'public' and tablename = 'registre' order by cmd, policyname;
