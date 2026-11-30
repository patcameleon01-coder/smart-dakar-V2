-- Recherche v3 : état « ouvert maintenant » (fuseau Africa/Dakar) et filtre only_open.
-- is_open = NULL quand les horaires de la fiche sont inconnus (jamais présumé ouvert ou fermé).
drop function if exists public.search_establishments(text, text, text, double precision, double precision, integer, integer, integer, integer, text);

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
  is_open boolean)
language sql stable set search_path to 'public'
as $function$
  with syn(k, v) as (values
    ('medicament','pharmacie'),('docteur','clinique'),('medecin','clinique'),('toubib','clinique'),
    ('atm','distributeur'),('guichet','distributeur'),('gab','distributeur'),('retrait','distributeur'),
    ('manger','restaurant'),('cafe','restaurant'),('hotel','hebergement'),('auberge','hebergement'),
    ('essence','station'),('carburant','station'),('colis','poste'),('courrier','poste'),
    ('lycee','ecole'),('college','ecole'),('fac','universite'),('garagiste','garage'),('mecanicien','garage'),
    ('vulcanisateur','pneus'),('coiffeur','coiffure'),('couturier','couture'),('tailleur','couture'),
    ('plombier','plomberie'),('electricien','electricite'),('serrurier','serrurerie'),('laverie','pressing'),
    ('cyber','cybercafe'),('visa','ambassade'),('consulat','ambassade'),('wave','mobile money'),
    ('orange money','mobile money'),('taxi','taxis'),('train','ter'),('bus','transport'),
    ('pharmacy','pharmacie'),('hospital','hopital'),('doctor','clinique'),('bank','banque'),
    ('school','ecole'),('mosque','mosquee'),('church','eglise'),('beach','plage'),('police','commissariat')
  ),
  toks as (
    select t from unnest(regexp_split_to_array(public.norm_text(coalesce(q, '')), '\s+')) t where t <> ''
  ),
  clk as (
    select (now() at time zone 'Africa/Dakar')::time as t,
           extract(dow from (now() at time zone 'Africa/Dakar'))::int as d,
           extract(dow from (now() at time zone 'Africa/Dakar') - interval '1 day')::int as pd
  )
  select e.id, e.slug, e.name, c.slug, e.commune, e.neighborhood, e.address, e.lat, e.lng, e.phone,
         e.verification, e.price_min, e.price_max, e.price_as_of, e.updated_at,
         case when user_lat is not null and user_lng is not null and e.lat is not null
              then earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) end,
         o.is_open
  from public.establishments e
  join public.categories c on c.id = e.category_id
  left join public.categories p on p.id = c.parent_id
  cross join lateral (
    select public.norm_text(concat_ws(' ', e.name, e.neighborhood, e.commune, e.address, e.subcategory,
             c.name_fr, c.name_en, p.name_fr, p.name_en, e.description_fr, e.description_en)) as hay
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
    and not exists (
      select 1 from toks
      where h.hay not like '%' || toks.t || '%'
        and not exists (select 1 from syn where syn.k = toks.t and h.hay like '%' || syn.v || '%')
        and word_similarity(toks.t, public.norm_text(e.name)) < 0.5
    )
    and (max_price is null or e.price_min is null or e.price_min <= max_price)
    and (radius_m is null or user_lat is null or e.lat is null
         or earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) <= radius_m)
    and (not coalesce(only_open, false) or o.is_open is true)
  order by
    case when coalesce(q, '') <> '' and public.norm_text(e.name) like '%' || public.norm_text(q) || '%' then 0 else 1 end,
    case when user_lat is not null and user_lng is not null and e.lat is not null
         then earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) end nulls last,
    similarity(e.name, coalesce(q, '')) desc,
    e.name
  limit least(greatest(page_size, 1), 50) offset greatest(page_offset, 0)
$function$;

grant execute on function public.search_establishments(text, text, text, double precision, double precision, integer, integer, integer, integer, text, boolean) to anon, authenticated;
