-- Recherche par intention : un mot du quotidien mène aux bonnes catégories, dans l'ordre utile.
-- « médicament » → pharmacies, puis pharmacies de nuit, puis hôpitaux ; « gâteau » → pâtisseries ;
-- « eau » → agences Sen'Eau ; « courant » → agences Senelec. Le mode intention ne s'active que si
-- tous les mots tapés sont des mots-clés connus : « Pharmacie Mandela » reste une recherche par nom.

create table if not exists public.search_intents (
  k text not null,          -- mot normalisé (sans accents, minuscules)
  cat text not null,        -- slug de catégorie (ou de catégorie parente)
  prio smallint not null default 1,
  rx text,                  -- filtre facultatif sur le nom normalisé
  primary key (k, cat)
);
alter table public.search_intents enable row level security;
drop policy if exists search_intents_read on public.search_intents;
create policy search_intents_read on public.search_intents for select using (true);

truncate public.search_intents;
insert into public.search_intents (k, cat, prio, rx)
select k, cat, prio, rx from (
  select unnest(ks) k, cat, prio, rx from (values
    (array['eau','eaux','seneau','sde','robinet','fuite'], 'paiement-factures', 1, '(sen.?eau|\msde\M|des eaux|eau du senegal)'),
    (array['courant','electricite','electricity','senelec','woyofal','lumiere','delestage','coupure','coupures','compteur'], 'paiement-factures', 1, 'senelec'),
    (array['facture','factures'], 'paiement-factures', 1, null),
    (array['gateau','gateaux','patisserie','patisseries','croissant','croissants','viennoiserie','viennoiseries','pain','pains','baguette','baguettes','boulangerie','boulangeries','tarte','tartes','dessert','desserts','cake','cakes','bakery'], 'boulangeries', 1, null),
    (array['medicament','medicaments','ordonnance','pharmacie','pharmacies','pharmacien','paracetamol','doliprane','medicine','pharmacy'], 'pharmacies', 1, null),
    (array['medicament','medicaments','ordonnance','pharmacie','pharmacies','pharmacien','paracetamol','doliprane','medicine','pharmacy','nuit'], 'pharmacies-de-nuit', 2, null),
    (array['medicament','medicaments','ordonnance','medicine'], 'hopitaux', 3, null),
    (array['malade','docteur','medecin','toubib','consultation','soigner','doctor'], 'cliniques', 1, null),
    (array['malade','docteur','medecin','toubib','consultation','soigner','doctor'], 'centres-de-sante', 2, null),
    (array['malade','docteur','medecin','toubib','consultation','soigner','doctor','hopital','hopitaux','hospital'], 'hopitaux', 3, null),
    (array['hopital','hopitaux','hospital'], 'cliniques', 4, null),
    (array['urgence','urgences','ambulance','samu','pompier','pompiers','emergency'], 'urgences', 1, null),
    (array['urgence','urgences','ambulance','samu','emergency'], 'hopitaux', 2, null),
    (array['dent','dents','dentiste','dentistes','dentist'], 'dentistes', 1, null),
    (array['lunettes','opticien','opticiens','vue','glasses'], 'opticiens', 1, null),
    (array['analyse','analyses','laboratoire','labo','prise de sang'], 'laboratoires', 1, null),
    (array['argent','retrait','retirer','cash','dab','gab','atm','distributeur','distributeurs','billets'], 'distributeurs', 1, null),
    (array['argent','retrait','retirer','cash','dab','gab','atm','distributeur','distributeurs','billets','banque','banques','bank','compte'], 'banques', 2, null),
    (array['transfert','envoyer','western','moneygram','ria','wari'], 'transfert-argent', 1, null),
    (array['change','devise','devises','euro','euros','dollar','dollars'], 'bureaux-de-change', 1, null),
    (array['essence','carburant','gasoil','gazole','station','fuel','gas'], 'stations-service', 1, null),
    (array['manger','faim','dejeuner','diner','resto','restaurant','restaurants','thieb','thiebou','thieboudienne','yassa','mafe','cafe','food'], 'restaurants', 1, null),
    (array['dormir','hotel','hotels','auberge','auberges','chambre','hebergement'], 'hebergements', 1, null),
    (array['prier','priere','mosquee','mosquees','jumaa','mosque'], 'mosquees', 1, null),
    (array['messe','eglise','eglises','paroisse','church'], 'eglises', 1, null),
    (array['courses','provisions','supermarche','supermarches','superette','supermarket'], 'supermarches', 1, null),
    (array['courses','provisions','marche','marches','market','legumes','poisson','viande'], 'marches', 2, null),
    (array['livre','livres','cahier','cahiers','fournitures','papeterie','librairie','books'], 'librairies', 1, null),
    (array['police','commissariat','plainte','vol','vole'], 'commissariats', 1, null),
    (array['police','plainte','gendarmerie'], 'gendarmeries', 2, null),
    (array['visa','ambassade','ambassades','consulat','consulats','embassy'], 'ambassades', 1, null),
    (array['passeport','sejour','titre'], 'immigration', 1, null),
    (array['bus','ddd'], 'dakar-dem-dikk', 1, null),
    (array['bus','brt'], 'brt', 2, null),
    (array['train','ter'], 'ter', 1, null),
    (array['avion','aeroport','airport','bateau','chaloupe','goree','ferry','port'], 'aeroport-port', 1, null),
    (array['car','cars','ndiaga','gare','sept-places','taxi-brousse'], 'gares-routieres', 1, null),
    (array['plage','plages','baignade','mer','beach','surf'], 'plages', 1, null),
    (array['enfants','enfant','jeux','manege','kids'], 'jeux-enfants', 1, null),
    (array['enfants','enfant','parc','parcs','jardin','promenade'], 'parcs', 2, null),
    (array['sport','gym','musculation','fitness','foot','football','piscine'], 'sport', 1, null),
    (array['musee','musees','expo','exposition','museum','histoire'], 'musees', 1, null),
    (array['musee','musees','expo','exposition','art','artisanat','galerie','souvenirs'], 'galeries-artisanat', 2, null),
    (array['histoire','monument','monuments'], 'monuments', 2, null),
    (array['concert','spectacle','theatre','cinema','culture'], 'centres-culturels', 1, null),
    (array['concert','sortir','soiree','boite','club','danser','sortie'], 'sorties', 2, null),
    (array['colis','courrier','lettre','poste','mandat'], 'poste', 1, null),
    (array['impot','impots','taxe','taxes','fisc','quitus'], 'services-fiscaux', 1, null),
    (array['universite','universites','fac','faculte','licence','master','etudier','etudes','university'], 'universites', 1, null),
    (array['ecole','ecoles','lycee','college','school'], 'ecoles', 1, null),
    (array['ecole','ecoles','lycee','college'], 'ecoles-catholiques', 2, null),
    (array['ecole','ecoles','daara','coranique','arabe'], 'ecoles-coraniques', 3, null),
    (array['bebe','garderie','creche','creches','maternelle','nounou'], 'creches', 1, null),
    (array['assurance','assurances','assureur'], 'assurances', 1, null),
    (array['emploi','travail','job','jobs','stage','interim','recrutement','boulot','cv'], 'recrutement', 1, null),
    (array['emploi','travail','stage','chomage'], 'emploi-insertion', 2, null),
    (array['television','tele','tv','radio','media','medias'], 'medias', 1, null),
    (array['radio','radiographie','scanner','echographie','irm'], 'laboratoires', 2, null),
    (array['mairie','extrait','naissance','mariage','legalisation'], 'mairies', 1, null),
    (array['tribunal','justice','casier'], 'justice', 1, null),
    (array['cimetiere','cimetieres','enterrement'], 'cimetieres', 1, null),
    (array['puce','forfait','orange','yas','free','telephone','internet'], 'electronique', 1, null)
  ) v(ks, cat, prio, rx)
) x
on conflict (k, cat) do update set prio = least(public.search_intents.prio, excluded.prio), rx = coalesce(excluded.rx, public.search_intents.rx);

create or replace function public.search_establishments(q text default null::text, cat_slug text default null::text, in_commune text default null::text, user_lat double precision default null::double precision, user_lng double precision default null::double precision, radius_m integer default null::integer, max_price integer default null::integer, page_size integer default 20, page_offset integer default 0, in_neighborhood text default null::text, only_open boolean default false)
 returns table(id uuid, slug text, name text, category_slug text, commune text, neighborhood text, address text, lat double precision, lng double precision, phone text, verification verification_status, price_min integer, price_max integer, price_as_of date, updated_at timestamp with time zone, distance_m double precision, is_open boolean, total_count bigint, trust text)
 language sql
 stable
 set search_path to 'public'
as $function$
  with syn(k, v) as (values
    ('medicament','pharmacie'),('docteur','clinique'),('medecin','clinique'),('toubib','clinique'),
    ('manger','restaurant'),('cafe','restaurant'),('hotel','hebergement'),('auberge','hebergement'),
    ('essence','station'),('carburant','station'),('colis','poste'),('courrier','poste'),
    ('lycee','ecole'),('college','ecole'),('fac','universite'),('train','ter'),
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
  /* intent_mode : mots du quotidien → catégories ordonnées */
  ik as (
    select distinct t from unnest(regexp_split_to_array(
      regexp_replace(public.norm_text(coalesce(q, '')), 'sen[''’ ]?eau', 'seneau', 'g'), '[\s''’,.;!?]+')) t
    where t <> '' and t not in ('de','du','des','la','le','les','l','d','a','au','aux','et','en','pour','the','of','un','une',
      'ouvert','ouverte','ouverts','ouvertes','open','now','maintenant','actuellement','24h','24h24','24h/24','24/24','24/7',
      'pas','cher','chere','cheap','garde','proche','pres','near','me','moi','je','veux','cherche','chercher','trouver','acheter',
      'besoin','ou','mon','ma','mes','payer','faire','bon','bonne','bons','bonnes','meilleur','meilleure','meilleurs','quartier','ici','autour','i','want','need','find','buy','where','best','good')
  ),
  imode as (
    select exists (select 1 from ik) and not exists (select 1 from ik where t not in (select k from public.search_intents)) as v
  ),
  imatch as (
    select i.cat, min(i.prio) as prio, count(distinct i.k) as nk
    from public.search_intents i join ik on ik.t = i.k group by i.cat
  ),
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
    select e.*, c.slug as cslug, p.slug as pslug, h.hay, h.nm, h.cat_hay, o.is_open,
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
           or public.norm_text(e.neighborhood) like '%' || public.norm_text(in_neighborhood) || '%'
           or public.norm_text(e.loc_quarter) like '%' || public.norm_text(in_neighborhood) || '%'
           or public.norm_text(e.loc_district) like '%' || public.norm_text(in_neighborhood) || '%'
           or (e.lat is not null and exists (select 1 from public.quartiers qg /* quartier_geo */
                 where qg.lat is not null and qg.key like public.norm_text(in_neighborhood) || '%'
                   and earth_distance(ll_to_earth(qg.lat, qg.lng), ll_to_earth(e.lat, e.lng)) <= 700)))
      and (case when (select v from imode) then
             exists (select 1 from public.search_intents i join ik on ik.t = i.k join isel s on s.cat = i.cat
                     where i.cat in (c.slug, p.slug) and (i.rx is null or h.nm ~ i.rx))
           else not exists (
             select 1 from toks
             where h.hay not like '%' || toks.t || '%'
               and not exists (select 1 from syn where syn.k = toks.t and h.hay like '%' || syn.v || '%')
               and not exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = c.slug or s.cat = p.slug))
               and (length(toks.t) < 4 or word_similarity(toks.t, h.nm) < 0.6)
           ) end)
      and (max_price is null or e.price_min is null or e.price_min <= max_price)
      and (radius_m is null or user_lat is null or e.lat is null
           or earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) <= radius_m)
      and (not (select v from want_open) or o.is_open is true)
  ),
  scored as (
    select hits.*,
      case
        when coalesce(q, '') = '' then 0
        when nm like '%' || public.norm_text(q) || '%' then 0
        when not exists (select 1 from toks where nm not like '%' || toks.t || '%' and not exists (select 1 from syn where syn.k = toks.t and nm like '%' || syn.v || '%')) then 1 /* syn_name */
        when exists (select 1 from toks where cat_hay like '%' || toks.t || '%'
                       or exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
                       or exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')) then 2
        when not exists (select 1 from toks where hay not like '%' || toks.t || '%') then 3
        else 4 end as rank,
      (select v from imode)
      or exists (select 1 from toks where exists (select 1 from syn_cat s where s.k = toks.t and (s.cat = cslug or s.cat = pslug))
                                    or exists (select 1 from syn where syn.k = toks.t and cat_hay like '%' || syn.v || '%')
                                    or (length(toks.t) >= 4 and cat_hay like '%' || toks.t || '%')) as cat_hit
    from hits
  ),
  typed as (select exists (select 1 from scored where cat_hit) as is_type)
  select id, slug, name, cslug, commune, neighborhood, address, lat, lng, phone,
         verification, price_min, price_max, price_as_of, updated_at, dist, is_open,
         count(*) over () as total_count, trust
  from scored, typed
  order by
    case when (select v from imode) then coalesce(scored.iprio, 99) else 0 end /* intent_order */,
    case when typed.is_type and not scored.cat_hit then 1 else 0 end,
    case when (coalesce(q, '') = '' or scored.cat_hit or scored.rank <= 1) and public.is_sponsored(scored.id) then 0 else 1 end /* sponsored_first */,
    case when typed.is_type or coalesce(q, '') = '' then 0 else rank end /* nearest_first */,
    dist nulls last,
    rank,
    (trust = 'verified') desc, (trust = 'to_check'),
    (neighborhood is not null and neighborhood <> '') desc,
    name
  limit least(greatest(page_size, 1), 50) offset greatest(page_offset, 0)
$function$;
