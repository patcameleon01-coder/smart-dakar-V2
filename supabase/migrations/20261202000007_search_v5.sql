-- Recherche v5 (sur la base de v4) :
--  • les mots d'intention ne sont plus cherchés comme des noms : « ouvert », « open », « maintenant », « now », « 24h »
--    activent le filtre « ouvert maintenant » ; « pas cher », « cheap » sont ignorés ;
--  • « garde » n'élargit plus à toutes les pharmacies (la page des gardes s'en charge) ;
--  • fastfood → restaurants.
-- Rappel v4 :
--  • synonymes rattachés à des catégories (distributeur → banques, wave → bureaux de change / mobile money, pompiers → urgences…) ;
--  • rapprochement approximatif plus strict (0,6 au lieu de 0,5) : fini « dentiste » → « Piste », « pompiers » → « Pompidou » ;
--  • la note technique d'import OpenStreetMap n'entre plus dans le texte cherché ;
--  • tri par pertinence (nom, puis catégorie, puis le reste), fiches vérifiées et localisées d'abord ;
--  • total_count : nombre total de résultats, pour l'afficher.
drop function if exists public.search_establishments(text, text, text, double precision, double precision, integer, integer, integer, integer, text, boolean);

create function public.search_establishments(
  q text default null, cat_slug text default null, in_commune text default null,
  user_lat double precision default null, user_lng double precision default null,
  radius_m integer default null, max_price integer default null,
  page_size integer default 20, page_offset integer default 0,
  in_neighborhood text default null, only_open boolean default false
)
returns table(id uuid, slug text, name text, category_slug text, commune text, neighborhood text, address text,
  lat double precision, lng double precision, phone text, verification verification_status,
  price_min integer, price_max integer, price_as_of date, updated_at timestamptz, distance_m double precision,
  is_open boolean, total_count bigint)
language sql stable set search_path to 'public'
as $function$
  with syn(k, v) as (values
    ('medicament','pharmacie'),('docteur','clinique'),('medecin','clinique'),('toubib','clinique'),
    ('manger','restaurant'),('cafe','restaurant'),('hotel','hebergement'),('auberge','hebergement'),
    ('essence','station'),('carburant','station'),('colis','poste'),('courrier','poste'),
    ('lycee','ecole'),('college','ecole'),('fac','universite'),('train','ter'),
    ('pharmacy','pharmacie'),('hospital','hopital'),('doctor','clinique'),('bank','banque'),
    ('school','ecole'),('mosque','mosquee'),('church','eglise'),('beach','plage'),('police','commissariat'),
    ('embassy','ambassade'),('consulate','consulat'),('market','marche'),('museum','musee'),('airport','aeroport')
  ),
  -- Un mot qui désigne un type de lieu : il fait correspondre toute la catégorie.
  syn_cat(k, cat) as (values
    ('distributeur','banques'),('distributeurs','banques'),('atm','banques'),('dab','banques'),('gab','banques'),('retrait','banques'),
    ('wave','bureaux-de-change'),('wave','mobile-money'),('wave','transfert-argent'),
    ('money','bureaux-de-change'),('money','mobile-money'),('money','transfert-argent'),
    ('transfert','transfert-argent'),('transfert','bureaux-de-change'),('change','bureaux-de-change'),
    ('pompier','urgences'),('pompiers','urgences'),('sapeurs','urgences'),('samu','urgences'),('ambulance','urgences'),
    ('visa','ambassades'),('consulat','ambassades'),('ambassade','ambassades'),
    ('passeport','immigration'),('identite','commissariats'),('cni','commissariats'),
    ('nuit','pharmacies-de-nuit'),('fastfood','restaurants'),
    ('dentiste','dentistes'),('opticien','opticiens'),('lunettes','opticiens'),
    ('analyse','laboratoires'),('analyses','laboratoires'),('radio','laboratoires'),
    ('maternite','centres-de-sante'),('accouchement','centres-de-sante'),
    ('facture','paiement-factures'),('senelec','paiement-factures'),('woyofal','paiement-factures'),
    ('bus','dakar-dem-dikk'),('car','gares-routieres'),('ndiaga','gares-routieres'),('gare','gares-routieres'),
    ('boulangerie','boulangeries'),('pain','boulangeries'),('taxi','taxis'),('taxis','taxis')
  ),
  toks as (
    select t from unnest(regexp_split_to_array(public.norm_text(coalesce(q, '')), '\s+')) t
    where t <> '' and t not in ('de','du','des','la','le','les','l','d','a','au','aux','et','en','pour','the','of',
      'ouvert','ouverte','ouverts','ouvertes','open','now','maintenant','actuellement','24h','24h24','24h/24','24/24','24/7',
      'pas','cher','chere','cheap','garde','proche','pres','near','me','moi')
  ),
  -- Intention « ouvert maintenant » exprimée dans la recherche elle-même.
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
    select e.*, c.slug as cslug, p.slug as pslug, h.hay, h.nm, h.cat_hay, o.is_open,
           case when user_lat is not null and user_lng is not null and e.lat is not null
                then earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) end as dist
    from public.establishments e
    join public.categories c on c.id = e.category_id
    left join public.categories p on p.id = c.parent_id
    cross join lateral (
      select public.norm_text(e.name) as nm,
             public.norm_text(concat_ws(' ', c.name_fr, c.name_en, p.name_fr, p.name_en, c.slug)) as cat_hay,
             public.norm_text(concat_ws(' ', e.name, e.neighborhood, e.commune, e.address, e.subcategory,
               c.name_fr, c.name_en, p.name_fr, p.name_en,
               case when e.description_fr ilike 'Donnée OpenStreetMap%' then null else e.description_fr end,
               e.description_en)) as hay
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
           or public.norm_text(e.neighborhood) like '%' || public.norm_text(in_neighborhood) || '%')
      -- Chaque mot doit correspondre : texte, synonyme, catégorie synonyme ou faute de frappe proche du nom.
      and not exists (
        select 1 from toks
        where h.hay not like '%' || toks.t || '%'
          and not exists (select 1 from syn where syn.k = toks.t and h.hay like '%' || syn.v || '%')
          and not exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = c.slug or s.cat = p.slug))
          and (length(toks.t) < 4 or word_similarity(toks.t, h.nm) < 0.6)
      )
      and (max_price is null or e.price_min is null or e.price_min <= max_price)
      and (radius_m is null or user_lat is null or e.lat is null
           or earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) <= radius_m)
      and (not (select v from want_open) or o.is_open is true)
  ),
  scored as (
    select hits.*,
      -- 0 : la recherche entière est dans le nom ; 1 : tous les mots dans le nom ; 2 : catégorie visée ; 3 : ailleurs ; 4 : approximatif.
      case
        when coalesce(q, '') = '' then 0
        when nm like '%' || public.norm_text(q) || '%' then 0
        when not exists (select 1 from toks where nm not like '%' || toks.t || '%') then 1
        when exists (select 1 from toks where cat_hay like '%' || toks.t || '%'
                       or exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
                       or exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')) then 2
        when not exists (select 1 from toks where hay not like '%' || toks.t || '%') then 3
        else 4 end as rank,
      -- Le lieu appartient-il à la catégorie que désigne un des mots (hôtel → hébergements, police → commissariats) ?
      exists (select 1 from toks where exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
                                    or exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')
                                    or (length(toks.t) >= 4 and cat_hay like '%' || toks.t || '%')) as cat_hit
    from hits
  ),
  -- La recherche désigne-t-elle un type de lieu ? Alors ce type passe avant les homonymes (« Hôtel de Ville »).
  typed as (select exists (select 1 from scored where cat_hit) as is_type)
  select id, slug, name, cslug, commune, neighborhood, address, lat, lng, phone,
         verification, price_min, price_max, price_as_of, updated_at, dist, is_open,
         count(*) over () as total_count
  from scored, typed
  order by
    case when typed.is_type and not scored.cat_hit then 1 else 0 end,
    rank,
    dist nulls last,
    (verification = 'verified') desc,
    (neighborhood is not null and neighborhood <> '') desc,
    name
  limit least(greatest(page_size, 1), 50) offset greatest(page_offset, 0)
$function$;

grant execute on function public.search_establishments(text, text, text, double precision, double precision, integer, integer, integer, integer, text, boolean) to anon, authenticated;
