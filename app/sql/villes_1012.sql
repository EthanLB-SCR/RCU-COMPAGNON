-- sql/villes_1012.sql — 10/12/2026 : VILLES — plusieurs chantiers d'une même ville affichés ENSEMBLE, chacun reste SÉPARÉ (Ethan, 10/12 : « qu'à partir d'un chantier
--   je puisse créer un nouveau chantier dans un existant, et que la fusion des deux soit juste le nom de ville » ; « copie pas la fiche client et tout, on peut avoir
--   plusieurs clients ; les afficher ensemble pour que les gars ne se perdent pas, mais que tout soit séparé quand même, avec option de mélanger, cocher décocher »).
--   Le regroupement vit dans le registre de l'entreprise, kind « ville » : une ligne par groupe (id g|<groupe> : nom affiché, code postal, ce qu'on mélange) et une
--   ligne par chantier regroupé (id s|<chantier> : son groupe, l'empreinte simplifiée de son réseau en longitude / latitude pour le dessiner en gris chez les autres).
--   Aucun chantier n'est modifié : fiche, client, soudures, stock, pointages restent ceux de chaque chantier.
--   Écriture : encadrement / bureau (rôle serveur chef / bureau) et administrateur — comme les affaires. Lecture : tout compte actif SAUF les visiteurs
--   (la règle de lecture du registre ne leur donne déjà que les constats photo et les contrôles : rien à changer).
-- CONTIENT TOUT bdc_1012.sql (registre_set) : le passer suffit, que bdc_1012.sql soit passé ou non. Ré-exécutable.
-- Ne repasse pas bdc_1012.sql ni retours_2411.sql après celui-ci (ils refusent : « Fichier dépassé »).
-- 10/12 (lot F) : factures_1012.sql contient tout ce fichier ; une fois factures_1012.sql passé, celui-ci refuse (« Fichier dépassé »).
-- Sans ce fichier : les villes marchent sur l'appareil qui les règle (gardées, l'appli le dit), les autres appareils ne les voient pas.
do $do$ begin
  if exists (select 1 from pg_proc p where p.proname = 'registre_set' and pg_get_functiondef(p.oid) like '%factures_1012%') then raise exception 'Fichier dépassé : factures_1012.sql est déjà passé et contient déjà tout villes_1012.sql (ne rien faire de plus).'; end if;
  if not exists (select 1 from pg_proc p where p.proname = 'registre_set' and pg_get_functiondef(p.oid) like '%''planpub''%') then raise exception 'Passe d''abord sql/retours_2411.sql (registre « planpub » absent de registre_set).'; end if;
  if not exists (select 1 from pg_proc p where p.proname = 'can_mag') then raise exception 'Passe d''abord sql/retours_14-10a.sql (fonction can_mag absente).'; end if;
end $do$;
-- registre_set : celle de bdc_1012.sql (retours_2411.sql + bons de commande du magasin), + le registre « ville » (encadrement / bureau / administrateur)
create or replace function public.registre_set(p_kind text, p_id text, p_patch jsonb, p_mode text default 'merge') returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_row jsonb; mgr boolean; k text; v_st text; v_me text; v_cond text; v_a text;
begin
  if not public.is_active() then raise exception 'compte inactif'; end if;
  if p_id is null or length(p_id) = 0 or length(p_id) > 200 then raise exception 'identifiant invalide'; end if;
  mgr := public.is_admin() or coalesce(public.my_role(),'') in ('chef','bureau');
  v_me := coalesce(public.my_key(), '');
  if p_kind in ('prix','panier') then -- 13/10 (e) : la base de prix et les paniers SCR (et la ligne « v1 » : paramètres de l'ancien tableau V2B) = droit « Base de prix SCR : modifier »
    if not public.can_prix() then raise exception 'base de prix : droit « Base de prix SCR : modifier » nécessaire'; end if;
  elsif p_kind = 'cpth' or (p_kind = 'gdx' and p_id like 'force|%') then -- 13/10 (f) : contrat, compteurs d'heures, cas de déplacement forcé = droit RH « modifier »
    if not public.can_rh('rh.edit') then raise exception 'contrats et compteurs : droit RH « modifier » nécessaire (RH, administrateur)'; end if;
  elsif p_kind = 'vrec' then -- 19/10 (VH) : état des lieux / véhicule laissé — l'encadrement / bureau : tout ; le conducteur : SA vrec (conducteurKey = lui), en fusion, sans la décision du responsable ; 20/10 (VM) : + pris / contest sur la vrec d'un collègue qui lui a laissé le véhicule
    if not mgr then
      if p_mode = 'replace' then raise exception 'remise de véhicule : remplacement réservé à l''encadrement / bureau'; end if;
      if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'remise de véhicule : données invalides'; end if;
      if (p_patch ? 'valide' and jsonb_typeof(p_patch->'valide') <> 'null') or (p_patch ? 'refus' and jsonb_typeof(p_patch->'refus') <> 'null') or (p_patch ? 'sigResponsable' and jsonb_typeof(p_patch->'sigResponsable') <> 'null') or (p_patch ? 'arbitre' and jsonb_typeof(p_patch->'arbitre') <> 'null') then raise exception 'remise de véhicule : la validation est réservée à l''encadrement / bureau'; end if; -- 20/10 (VM) : une clé à null (= effacée, ex. sigResponsable null d'un état des lieux fait seul) n'est pas une validation
      if p_patch ? 'conducteurKey' and lower(coalesce(p_patch->>'conducteurKey','')) <> v_me then raise exception 'remise de véhicule d''une autre personne : réservé à l''encadrement / bureau'; end if;
      select data into v_old from public.registre where kind = p_kind and id = p_id;
      if v_old is null then
        if not (p_patch ? 'conducteurKey') then raise exception 'remise de véhicule : conducteur absent'; end if;
      elsif lower(coalesce(v_old->>'conducteurKey','')) <> v_me then
        -- 20/10 (VM) : prendre le véhicule laissé par un collègue = signer (pris) ou contester (contest) SON état des lieux, rien d'autre
        if not (v_old ? 'lache') then raise exception 'remise de véhicule d''une autre personne : réservé à l''encadrement / bureau'; end if;
        v_a := lower(coalesce(v_old->'a'->>'key',''));
        if v_a <> '' and v_a <> v_me then raise exception 'véhicule laissé à quelqu''un d''autre : c''est à lui de signer (ou à l''encadrement / bureau)'; end if;
        if v_old ? 'pris' or v_old ? 'contest' then raise exception 'état des lieux déjà signé ou contesté'; end if;
        for k in select jsonb_object_keys(p_patch) loop
          if k not in ('pris','contest') then raise exception 'remise de véhicule d''une autre personne : seule la signature « pris » ou la contestation « contest » (réservé sinon à l''encadrement / bureau)'; end if;
          if jsonb_typeof(p_patch->k) <> 'object' or lower(coalesce(p_patch->k->>'par','')) <> v_me then raise exception 'signature de véhicule : à son propre nom seulement'; end if;
        end loop;
      end if;
      v_old := null;
    end if;
  elsif p_kind = 'vehicule' then -- 19/10 (VH) : fiche du parc — l'encadrement / bureau : tout ; le conducteur : quelques clés de SON véhicule (ou d'un véhicule libre : laissé, nom libre) ; 20/10 (VM) : + depuis
    if not mgr then
      if p_mode = 'replace' then raise exception 'fiche véhicule : réservé à l''encadrement / bureau'; end if;
      if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'fiche véhicule : données invalides'; end if;
      for k in select jsonb_object_keys(p_patch) loop
        if k not in ('conducteur','conducteurKey','depuis','km','remise','laisse','vignette','vignetteAt','cartes','signalements') then raise exception 'fiche véhicule : « % » réservé à l''encadrement / bureau', k; end if;
      end loop;
      if (p_patch ? 'conducteurKey' and jsonb_typeof(p_patch->'conducteurKey') <> 'null' and lower(coalesce(p_patch->>'conducteurKey','')) <> v_me)
         or (p_patch ? 'conducteur' and jsonb_typeof(p_patch->'conducteur') <> 'null' and lower(coalesce(p_patch->>'conducteurKey','')) <> v_me) then
        raise exception 'fiche véhicule : on ne pose pas un véhicule sur quelqu''un d''autre (réservé à l''encadrement / bureau)'; end if;
      select data into v_old from public.registre where kind = p_kind and id = p_id;
      if v_old is null then raise exception 'fiche véhicule : véhicule inconnu (création réservée à l''encadrement / bureau)'; end if;
      v_cond := lower(coalesce(v_old->>'conducteurKey',''));
      if v_cond <> '' and v_cond <> v_me then raise exception 'fiche véhicule : véhicule d''une autre personne (réservé à l''encadrement / bureau)'; end if;
      v_old := null;
    end if;
  elsif p_kind = 'pteq' then -- 20/10 (PA) : constats des points photo du plan d'ensemble (vannes, purges, vidanges, sous-stations, raccordements) — une ligne par constat, id <site>|<point>|<uid>
    -- tout compte actif écrit ; l'encadrement / bureau : tout (y compris retirer le constat d'un autre : deleted) ; un compte sans rôle chef / bureau : seulement SES constats (byKey = lui), en fusion
    if not mgr then
      if p_mode = 'replace' then raise exception 'point de contrôle : remplacement réservé à l''encadrement / bureau'; end if;
      if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'point de contrôle : données invalides'; end if;
      if p_patch ? 'byKey' and lower(coalesce(p_patch->>'byKey','')) <> v_me then raise exception 'constat d''une autre personne : réservé à l''encadrement / bureau'; end if;
      select data into v_old from public.registre where kind = p_kind and id = p_id;
      if v_old is null then
        if not (p_patch ? 'byKey') then raise exception 'point de contrôle : auteur absent (byKey)'; end if;
      elsif lower(coalesce(v_old->>'byKey','')) <> v_me then raise exception 'constat d''une autre personne : réservé à l''encadrement / bureau'; end if;
      v_old := null;
    end if;
  elsif p_kind = 'commande' then -- 10/12 (bdc_1012) : bons de commande = encadrement / bureau, ET le magasin (droit « Magasin » : faire un bon, marquer une réception)
    if not (mgr or public.can_mag()) then raise exception 'bons de commande : réservé à l''encadrement, au bureau et au magasin'; end if;
  elsif p_kind in ('doc','affaire','mission','controle','qhs','qhstopic','prov','gdx','vcfg','ville') then -- 10/12 (villes_1012) : + ville (chantiers d'une même ville : groupe, réglages, empreinte du réseau) ; 14/10 : + vcfg (configuration de la réception de véhicule) ; 19/10 : vehicule et vrec traités au-dessus
    if not mgr then raise exception 'réservé à l''encadrement / bureau'; end if;
  elsif p_kind = 'entdoc' then -- 14/10 (b) : documents administratifs de l'entreprise (assurances RC / décennale, Kbis, URSSAF, attestation fiscale, RIB, qualifications…) = administrateur / bureau
    if not mgr then raise exception 'documents de l''entreprise : réservé à l''administrateur / au bureau'; end if;
  elsif p_kind in ('magcat','magmvt') then -- 14/10 : catalogue et mouvements de stock = droit « Magasin »
    if not public.can_mag() then raise exception 'magasin : droit « Magasin » nécessaire (référent magasin, administrateur)'; end if;
  elsif p_kind = 'magdem' then -- 14/10 : demande de matériel — la personne crée et annule SA demande (tant qu'elle n'est pas en préparation) ; le magasin / l'encadrement la traite
    if not (mgr or public.can_mag()) then
      if lower(split_part(p_id, '|', 1)) <> v_me then raise exception 'demande magasin d''une autre personne : réservé au magasin / à l''encadrement'; end if;
      if p_mode = 'replace' then raise exception 'demande magasin : réservé au magasin'; end if;
      v_st := p_patch->>'statut';
      if v_st is null or v_st not in ('envoyee','annulee') then raise exception 'demande magasin : ce changement est réservé au magasin'; end if;
      select data into v_old from public.registre where kind = p_kind and id = p_id;
      if v_old is not null and coalesce(v_old->>'statut','envoyee') <> 'envoyee' then raise exception 'demande déjà prise en charge par le magasin : vois avec le référent'; end if;
      v_old := null;
    end if;
  elsif p_kind in ('docsig','qhsig') then
    if not (mgr or lower(split_part(p_id, '|', 2)) = v_me) then raise exception 'signature réservée à la personne elle-même'; end if;
  elsif p_kind in ('debours','agenda') then -- la personne elle-même (id = <e-mail>|<…>) ou l'encadrement
    if not (mgr or lower(split_part(p_id, '|', 1)) = v_me) then raise exception 'réservé à la personne elle-même'; end if;
  elsif p_kind = 'accident' then -- toute personne active déclare ; elle ne retouche que SA déclaration ; le traitement (status) est réservé à l'encadrement / bureau
    select data into v_old from public.registre where kind = p_kind and id = p_id;
    if not mgr then
      if v_old is not null and lower(coalesce(v_old->>'byKey','')) <> v_me then raise exception 'déclaration d''une autre personne : réservé à l''encadrement'; end if;
      if coalesce(p_patch->>'status','declare') <> 'declare' or p_mode = 'replace' then raise exception 'le traitement d''une déclaration est réservé à la RH / direction / QSE'; end if;
    end if;
  elsif p_kind = 'rhabs' then -- 10/11 (RH) : absences et congés = responsable d'exploitation, RH, assistante RH (droit « rh.abs ») ou droit RH « modifier »
    if not (public.can_rh('rh.edit') or public.can_rh('rh.abs')) then raise exception 'absences et congés : réservé au responsable d''exploitation, à la RH et à l''assistante RH'; end if;
  elsif p_kind in ('rhpv','rhform','rhmut') then -- 10/11 (RH) : contraventions, plan de formation, mutuelle = droit RH « modifier » (RH, direction, administrateur)
    if not public.can_rh('rh.edit') then raise exception 'ressources humaines : droit RH « modifier » nécessaire (RH, direction, administrateur)'; end if;
  elsif p_kind in ('navliss','navchoix') then -- 10/11 nuit (navettes) : semaine réglée à la main (id = personne|lundi), choix de fin de mois « reporter » / « prime » (id = personne|AAAA-MM)
    if not (public.can_rh('rh.edit') or public.can_rh('rh.nav')) then raise exception 'navettes : réservé à la RH et au responsable d''exploitation (droit « contrôler les navettes »)'; end if;
    if p_kind = 'navliss' and not (p_id ~ '^[^|]+\|\d{4}-\d{2}-\d{2}$') then raise exception 'navettes : identifiant de semaine invalide'; end if;
    if p_kind = 'navchoix' and not (p_id ~ '^[^|]+\|\d{4}-\d{2}$') then raise exception 'navettes : identifiant de mois invalide'; end if;
  elsif p_kind in ('afgrille','afnature','afdep','afaff','affac','afequip') then -- 10/11 (Affaire, lot A) : taux, natures, dépenses saisies, paramètres d'affaire, factures, équipements = encadrement / bureau / administrateur
    if not mgr then raise exception 'module Affaire : réservé à l''encadrement, au bureau et à la direction'; end if;
    if p_kind = 'afgrille' and not (p_id ~ '^\d{4}-\d{2}-\d{2}$') then raise exception 'grille de taux : l''identifiant est la date d''effet (AAAA-MM-JJ)'; end if;
  elsif p_kind = 'retour' then -- 11/11 nuit (assistant) : bugs et idées — toute personne active envoie les siens (id = <sa clé>|<uid>) ; le traitement (statut, réponse) = administrateur
    select data into v_old from public.registre where kind = p_kind and id = p_id;
    if length(coalesce(p_patch::text, '')) > 30000 then raise exception 'retour trop long'; end if;
    if not public.is_admin() then
      if lower(split_part(p_id, '|', 1)) <> v_me then raise exception 'retour : l''identifiant commence par ta clé'; end if;
      if v_old is not null and lower(coalesce(v_old->>'parKey', '')) not in ('', v_me) then raise exception 'retour d''une autre personne'; end if;
      if p_mode = 'replace' then raise exception 'retour : remplacement réservé à l''administrateur'; end if;
      if (p_patch ? 'statut' and coalesce(p_patch->>'statut', 'nouveau') <> 'nouveau') or p_patch ? 'reponse' or p_patch ? 'traite' then raise exception 'le traitement d''un retour est réservé à l''administrateur'; end if;
    end if;
  elsif p_kind = 'rhdem' then -- 24/11 (RH) : demandes de congé (id = <clé>|d|<uid>) et signatures d'absence (id = <clé>|s|<absence>) — la personne : les siennes ; accorder / refuser = rh.abs ou RH « modifier »
    if length(coalesce(p_patch::text, '')) > 150000 then raise exception 'demande trop lourde (signature)'; end if;
    if not (public.can_rh('rh.edit') or public.can_rh('rh.abs')) then
      if lower(split_part(p_id, '|', 1)) <> v_me then raise exception 'demande de congé : l''identifiant commence par ta clé'; end if;
      if split_part(p_id, '|', 2) not in ('d', 's') then raise exception 'demande de congé : identifiant invalide'; end if;
      if p_mode = 'replace' then raise exception 'demande de congé : remplacement réservé à la RH'; end if;
      if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'demande de congé : données invalides'; end if;
      if p_patch ? 'val' or p_patch ? 'refus' or p_patch ? 'absId' then raise exception 'accorder ou refuser une demande : réservé au responsable d''exploitation, à la RH et à l''assistante RH'; end if;
      if p_patch ? 'pKey' and lower(coalesce(p_patch->>'pKey', '')) <> v_me then raise exception 'demande de congé : à ton nom seulement'; end if;
      if p_patch ? 'statut' and coalesce(p_patch->>'statut', '') not in ('demande', 'annulee') then raise exception 'demande de congé : ce statut est réservé au responsable'; end if;
      select data into v_old from public.registre where kind = p_kind and id = p_id;
      if v_old is not null and coalesce(v_old->>'statut', 'demande') not in ('demande') then raise exception 'demande déjà traitée : vois avec ton responsable'; end if;
      if v_old is not null and split_part(p_id, '|', 2) = 's' then raise exception 'absence déjà signée'; end if;
      v_old := null;
    end if;
  elsif p_kind = 'planpub' then -- 24/11 (planning) : publication d'une semaine par secteur (id = <semaine ISO>|<secteur ou *>) — l'encadrement (chef / bureau) et l'administrateur, comme planning_set
    if not mgr then raise exception 'publier le planning : réservé à l''encadrement'; end if;
    if p_id !~ '^\d{4}-W\d{2}\|(\*|ouest|idf|sudouest|sudest)$' then raise exception 'publication du planning : identifiant invalide (semaine|secteur)'; end if;
  else
    raise exception 'registre inconnu : %', p_kind;
  end if;
  insert into public.registre(kind, id, data, updated_by) values (p_kind, p_id, '{}'::jsonb, auth.uid()) on conflict (kind, id) do nothing;
  select data into v_old from public.registre where kind = p_kind and id = p_id for update;
  if p_mode = 'replace' then
    v_new := coalesce(p_patch, '{}'::jsonb);
  else
    v_new := coalesce(v_old, '{}'::jsonb) || coalesce(case when jsonb_typeof(p_patch) = 'object' then p_patch end, '{}'::jsonb);
    for k in select key from jsonb_each(coalesce(case when jsonb_typeof(p_patch) = 'object' then p_patch end, '{}'::jsonb)) where jsonb_typeof(value) = 'null' loop
      v_new := v_new - k;
    end loop;
  end if;
  update public.registre set data = v_new, updated_at = now(), updated_by = auth.uid() where kind = p_kind and id = p_id;
  select to_jsonb(x) into v_row from public.registre x where x.kind = p_kind and x.id = p_id;
  return v_row;
end $$;
grant execute on function public.registre_set(text, text, jsonb, text) to authenticated;
-- contrôle : select pg_get_functiondef(p.oid) like '%villes_1012%' as passe from pg_proc p where p.proname = 'registre_set';
