-- Vitesse : synonymes de chaque mot préparés une seule fois (tx).
CREATE OR REPLACE FUNCTION public.search_establishments(q text DEFAULT NULL::text, cat_slug text DEFAULT NULL::text, in_commune text DEFAULT NULL::text, user_lat double precision DEFAULT NULL::double precision, user_lng double precision DEFAULT NULL::double precision, radius_m integer DEFAULT NULL::integer, max_price integer DEFAULT NULL::integer, page_size integer DEFAULT 20, page_offset integer DEFAULT 0, in_neighborhood text DEFAULT NULL::text, only_open boolean DEFAULT false)
 RETURNS TABLE(id uuid, slug text, name text, category_slug text, commune text, neighborhood text, address text, lat double precision, lng double precision, phone text, verification verification_status, price_min integer, price_max integer, price_as_of date, updated_at timestamp with time zone, distance_m double precision, is_open boolean, total_count bigint, trust text)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with syn(k, v) as (values
    ('medicament','pharmacie'),('docteur','clinique'),('medecin','clinique'),('toubib','clinique'),
    ('manger','restaurant'),('cafe','restaurant'),('hotel','hebergement'),('auberge','hebergement'),
    ('essence','station'),('carburant','station'),('colis','poste'),('courrier','poste'),
    ('lycee','ecole'),('college','ecole'),('fac','universite'),('university','universite'),('universities','universite'),('train','ter'),
    ('pharmacy','pharmacie'),('hospital','hopital'),('doctor','clinique'),('bank','banque'),
    ('school','ecole'),('mosque','mosquee'),('church','eglise'),('beach','plage'),('police','commissariat'),
    ('embassy','ambassade'),('consulate','consulat'),('market','marche'),('museum','musee'),('airport','aeroport'),('cardiologue','cardiologie'),('coeur','cardiologie'),('ophtalmologue','ophtalmologie'),('ophtalmo','ophtalmologie'),('yeux','ophtalmologie'),('pediatre','pediatrie'),('gynecologue','gynecologie'),('gyneco','gynecologie'),('cancer','cancerologie'),('dialyse','dialyse'),('diabete','diabet'),('neurologue','neurologie'),('urgence','urgences'),
    ('courant','senelec'),('electricite','senelec'),('electricity','senelec'),('coupure','senelec'),('coupures','senelec'),('delestage','senelec'),('lumiere','senelec')
  ),
  syn_cat(k, cat) as (values
    ('distributeur','banques'),('distributeurs','banques'),('atm','banques'),('dab','banques'),('gab','banques'),('retrait','banques'),
    ('wave','bureaux-de-change'),('wave','mobile-money'),('wave','transfert-argent'),
    ('money','bureaux-de-change'),('money','mobile-money'),('money','transfert-argent'),
    ('transfert','transfert-argent'),('transfert','bureaux-de-change'),('change','bureaux-de-change'),
    ('pompier','urgences'),('pompiers','urgences'),('sapeurs','urgences'),('samu','urgences'),('ambulance','urgences'),
    ('visa','ambassades'),('consulat','ambassades'),('ambassade','ambassades'),
    ('passeport','immigration'),('identite','commissariats'),('cni','commissariats'),
    ('nuit','pharmacies-de-nuit'),('mall','centres-commerciaux'),('shopping','centres-commerciaux'),('commercial','centres-commerciaux'),('hopital','hopitaux'),('hospital','hopitaux'),('fastfood','restaurants'),
    ('dentiste','dentistes'),('opticien','opticiens'),('lunettes','opticiens'),
    ('analyse','laboratoires'),('analyses','laboratoires'),('radio','laboratoires'),
    ('maternite','centres-de-sante'),('accouchement','centres-de-sante'),
    ('facture','paiement-factures'),('senelec','paiement-factures'),('woyofal','paiement-factures'),
    ('bus','dakar-dem-dikk'),('car','gares-routieres'),('ndiaga','gares-routieres'),('gare','gares-routieres'),
    ('boulangerie','boulangeries'),('pain','boulangeries'),('taxi','taxis'),('taxis','taxis'),
    ('emploi','recrutement'),('emploi','emploi-insertion'),('emplois','recrutement'),('emplois','emploi-insertion'),
    ('travail','recrutement'),('travail','emploi-insertion'),('job','recrutement'),('jobs','recrutement'),('boulot','recrutement'),
    ('recrutement','recrutement'),('embauche','recrutement'),('interim','recrutement'),('cv','recrutement'),('stage','recrutement'),('stage','emploi-insertion'),
    ('chomage','emploi-insertion'),('work','recrutement'),
    ('medicament','pharmacies'),('medicament','pharmacies-de-nuit'),('medicament','hopitaux'),
    ('medicaments','pharmacies'),('medicaments','pharmacies-de-nuit'),('medicaments','hopitaux'),
    ('ordonnance','pharmacies'),('ordonnance','pharmacies-de-nuit'),('medicine','pharmacies'),('medicine','hopitaux'),
    ('plage','plages'),('plages','plages'),('baignade','plages'),('mer','plages'),('beach','plages'),
    ('etude','education'),('etudes','education'),('etudier','education'),('etudiant','education'),('etudiants','education'),
    ('apprendre','education'),('formation','education'),('inscription','education'),('study','education')
  ),
  toks as (
    select t from unnest(regexp_split_to_array(public.norm_text(coalesce(q, '')), '\s+')) t
    where t <> '' and t not in ('de','du','des','la','le','les','l','d','a','au','aux','et','en','pour','the','of',
      'ouvert','ouverte','ouverts','ouvertes','open','now','maintenant','actuellement','24h','24h24','24h/24','24/24','24/7',
      'pas','cher','chere','cheap','garde','proche','pres','near','me','moi')
  ),
  tx as materialized (
    select t, array['%' || t || '%'] || coalesce((select array_agg('%' || syn.v || '%') from syn where syn.k = t), '{}') as pats,
           coalesce((select array_agg(s.cat) from syn_cat s where s.k = t), '{}') as cats, length(t) >= 4 as lg
    from toks
  ),
  nq as materialized (select public.norm_text(in_neighborhood) as n),
  qpts as materialized (select ll_to_earth(qg.lat, qg.lng) as pt from public.quartiers qg
    where in_neighborhood is not null and in_neighborhood <> '' and qg.lat is not null and qg.key like (select n from nq) || '%'),
  qc as (select regexp_replace(public.norm_text(coalesce(q, '')), '[^a-z0-9]+', '', 'g') as c,
                ' ' || btrim(regexp_replace(public.norm_text(coalesce(q, '')), '[^a-z0-9]+', ' ', 'g')) || ' ' as w),
  ik as (
    select distinct t from unnest(regexp_split_to_array(
      regexp_replace(public.norm_text(coalesce(q, '')), 'sen[''’ ]?eau', 'seneau', 'g'), '[\s''’,.;!?]+')) t
    where t <> '' and t not in ('de','du','des','la','le','les','l','d','a','au','aux','et','en','pour','the','of','un','une',
      'ouvert','ouverte','ouverts','ouvertes','open','now','maintenant','actuellement','24h','24h24','24h/24','24/24','24/7',
      'pas','cher','chere','cheap','garde','proche','pres','near','me','moi','je','veux','cherche','chercher','trouver','acheter',
      'besoin','ou','mon','ma','mes','payer','faire','bon','bonne','bons','bonnes','meilleur','meilleure','meilleurs','quartier','ici','autour','i','want','need','find','buy','where','best','good')
  ),
  imode as (select exists (select 1 from ik) and not exists (select 1 from ik where t not in (select k from public.search_intents)) as v),
  imatch as (select i.cat, min(i.prio) as prio, count(distinct i.k) as nk from public.search_intents i join ik on ik.t = i.k group by i.cat),
  isel as (
    select cat, prio from imatch where nk = (select count(*) from ik)
    union all
    select cat, prio from imatch where not exists (select 1 from imatch where nk = (select count(*) from ik))
  ),
  want_open as (
    select coalesce(only_open, false)
        or public.norm_text(coalesce(q, '')) ~ '(^|\s)(ouverte?s?|open|now|maintenant|24h(24|/24)?|24/(24|7))(\s|$)' as v
  ),
  clk as (
    select (now() at time zone 'Africa/Dakar')::time as t,
           extract(dow from (now() at time zone 'Africa/Dakar'))::int as d,
           extract(dow from (now() at time zone 'Africa/Dakar') - interval '1 day')::int as pd
  ),
  hits as (
    select e.*, c.slug as cslug, p.slug as pslug, h.hay, h.nm, regexp_replace(h.nm, '[^a-z0-9]+', '', 'g') as nmc, ' ' || regexp_replace(h.nm, '[^a-z0-9]+', ' ', 'g') || ' ' as nmw, h.cat_hay, o.is_open,
           case when user_lat is not null and user_lng is not null and e.lat is not null
                then earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) end as dist,
           (select min(s.prio) from isel s where s.cat in (c.slug, p.slug)) as iprio
    from public.establishments e
    join public.categories c on c.id = e.category_id
    left join public.categories p on p.id = c.parent_id
    cross join lateral (
      select public.norm_text(e.name) as nm,
             public.norm_text(concat_ws(' ', c.name_fr, c.name_en, p.name_fr, p.name_en, c.slug)) as cat_hay,
             public.norm_text(concat_ws(' ', e.name, e.neighborhood, e.commune, e.address, e.subcategory, array_to_string(e.services, ' '), array_to_string(e.highlights, ' '), c.name_fr, c.name_en, p.name_fr, p.name_en,
               case when e.description_fr ilike 'Donnée OpenStreetMap%' then null else e.description_fr end,
               e.description_en)) as hay
      offset 0
    ) h
    cross join lateral (
      select case when not exists (select 1 from public.opening_hours x where x.establishment_id = e.id) then null
        else exists (
          select 1 from public.opening_hours x, clk
          where x.establishment_id = e.id and (
            (x.weekday = clk.d and ((x.opens < x.closes and clk.t >= x.opens and clk.t < x.closes)
                                     or (x.opens >= x.closes and clk.t >= x.opens)))
            or (x.weekday = clk.pd and x.opens >= x.closes and clk.t < x.closes)
          )
        ) end as is_open
    ) o
    where e.status = 'published'
      and (cat_slug is null or c.slug = cat_slug
           or c.parent_id = (select id from public.categories where slug = cat_slug))
      and (in_commune is null or public.norm_text(e.commune) = public.norm_text(in_commune))
      and (in_neighborhood is null or in_neighborhood = ''
           or public.norm_text(e.neighborhood) like '%' || (select n from nq) || '%'
           or public.norm_text(e.loc_quarter) like '%' || (select n from nq) || '%'
           or public.norm_text(e.loc_district) like '%' || (select n from nq) || '%'
           or (e.lat is not null and exists (select 1 from qpts where earth_distance(qpts.pt, ll_to_earth(e.lat, e.lng)) <= 700)))
      and (case when (select v from imode) then
             exists (select 1 from public.search_intents i join ik on ik.t = i.k join isel s on s.cat = i.cat
                     where i.cat in (c.slug, p.slug) and (i.rx is null or h.nm ~ i.rx))
           else not exists (
             select 1 from tx
             where not (h.hay like any (tx.pats))
               and not (c.slug = any (tx.cats) or coalesce(p.slug, '') = any (tx.cats))
               and (not tx.lg or word_similarity(tx.t, h.nm) < 0.6)
           ) or (length((select c from qc)) >= 5 and regexp_replace(h.nm, '[^a-z0-9]+', '', 'g') like '%' || (select c from qc) || '%') end)
      and (max_price is null or e.price_min is null or e.price_min <= max_price)
      and (radius_m is null or user_lat is null or e.lat is null
           or earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) <= radius_m)
      and (not (select v from want_open) or o.is_open is true)
  ),
  scored as (
    select hits.*,
      case when coalesce(q, '') = '' or (select v from imode) then 0
        when nmw like '%' || (select w from qc) || '%' then 0
        when length((select c from qc)) >= 5 and nmc like '%' || (select c from qc) || '%' then 0
        when not exists (select 1 from toks where nmw not like '% ' || btrim(regexp_replace(toks.t, '[^a-z0-9]+', ' ', 'g')) || ' %') then 1
        else 2 end as nb,
      case when coalesce(q, '') = '' or (select v from imode) then 0
        when not exists (select 1 from toks
          where ' ' || replace(cat_hay, '-', ' ') not like '% ' || toks.t || '%'
            and not exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
            and not exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')
            and nmw not like '% ' || btrim(regexp_replace(toks.t, '[^a-z0-9]+', ' ', 'g')) || ' %') then 0
        else 1 end as nt,
      case
        when coalesce(q, '') = '' then 0
        when nm like '%' || public.norm_text(q) || '%' then 0
        when not exists (select 1 from toks where nm not like '%' || toks.t || '%' and not exists (select 1 from syn where syn.k = toks.t and nm like '%' || syn.v || '%')) then 1
        when exists (select 1 from toks where ' ' || replace(cat_hay, '-', ' ') like '% ' || toks.t || '%'
                       or exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
                       or exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')) then 2
        when not exists (select 1 from toks where hay not like '%' || toks.t || '%') then 3
        else 4 end as rank,
      (select v from imode)
      or exists (select 1 from toks where exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
                                    or exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')
                                    or (length(toks.t) >= 4 and ' ' || replace(cat_hay, '-', ' ') like '% ' || toks.t || '%')) as cat_hit
    from hits
  ),
  typed as (select exists (select 1 from scored where cat_hit) as is_type)
  select id, slug, name, cslug, commune, neighborhood, address, lat, lng, phone,
         verification, price_min, price_max, price_as_of, updated_at, dist, is_open,
         count(*) over () as total_count, trust
  from scored, typed
  order by
    case when (select v from imode) then coalesce(scored.iprio, 99) else 0 end,
    case when typed.is_type and not scored.cat_hit then 1 else 0 end,
    case when (coalesce(q, '') = '' or scored.cat_hit or scored.rank <= 1) and public.is_sponsored(scored.id) then 0 else 1 end,
    case when typed.is_type then nt else nb end,
    case when typed.is_type or coalesce(q, '') = '' then 0 else rank end,
    dist nulls last,
    rank,
    (trust = 'verified') desc, (trust = 'to_check'),
    (neighborhood is not null and neighborhood <> '') desc,
    name
  limit least(greatest(page_size, 1), 50) offset greatest(page_offset, 0)
$function$;
