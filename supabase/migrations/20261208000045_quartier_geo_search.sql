-- Recherche par quartier : un quartier connu avec une position trouve aussi les fiches situées à moins de 700 m
-- de son centre (la plupart des fiches n'ont pas de champ « quartier » renseigné). Le nom saisi est comparé
-- au début du nom du quartier (« Castor » trouve « Castor », « Castor I », « Castor III (Bourguiba) »…).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  if position('quartier_geo' in d) = 0 then
    d := replace(d,
      $a$or public.norm_text(e.loc_district) like '%' || public.norm_text(in_neighborhood) || '%')$a$,
      $b$or public.norm_text(e.loc_district) like '%' || public.norm_text(in_neighborhood) || '%'
           or (e.lat is not null and exists (select 1 from public.quartiers qg /* quartier_geo */
                 where qg.lat is not null and qg.key like public.norm_text(in_neighborhood) || '%'
                   and earth_distance(ll_to_earth(qg.lat, qg.lng), ll_to_earth(e.lat, e.lng)) <= 700)))$b$);
    execute d;
  end if;
end $$;
