-- Orphelinats et pouponnières de la région de Dakar (relevé Google Maps + web, 24/12/2026).
-- Aucune fiche « vérifiée ». Brouillon = une seule source faible, à confirmer sur place (risque de faux appels aux dons).
insert into public.categories (slug, parent_id, icon, sort_order, name_fr, name_en)
select 'orphelinats', id, 'home', 20, 'Orphelinats et pouponnières', 'Orphanages & infant homes' from public.categories where slug = 'services'
on conflict (slug) do nothing;

insert into public.sources (name, url, trust_level, consulted_on, license_terms, notes)
select v.* from (values
 ('La Pouponnière de Dakar — site officiel', 'http://www.dakarpouponniere.com/', 4, date '2026-12-24', 'Faits seulement', 'Téléphones, e-mail, date de fondation ; adresse et position : Google Maps'),
 ('Orphelinats de la région de Dakar — Google Maps recoupé avec le web', 'https://www.google.com/maps/search/orphelinat+dakar', 2, date '2026-12-24', 'Consultation manuelle ; faits seulement', 'Recoupements : sos-senegal.org, Facebook Daaray Serigne Saliou, helloasso.com/associations/naomy (Maison du Fils), enfant-tresor-eternel.fr (Remar), dakaractu a196737 (Serigne Abass Sall), Waze (La Rescousse), allAfrica 201407030002 (Keur Sokhna Diarra)')
) v(name, url, trust_level, consulted_on, license_terms, notes)
where not exists (select 1 from public.sources s where s.url = v.url);

with cat as (select id from public.categories where slug = 'orphelinats'),
v(slug, name, st, tr, reason, lat, lng, addr, nb, com, phone, email, web, fr, en, src) as (values
 ('la-pouponniere-de-dakar-medina','La Pouponnière de Dakar (Sœurs franciscaines)','published','community','Site officiel et Google Maps concordants, à confirmer',14.6853253,-17.4561167,'19 avenue Cheikh Anta Diop, Dakar','Gueule Tapée','Gueule Tapée-Fass-Colobane','+221 33 842 65 78','pouponsfmm@yahoo.fr','http://www.dakarpouponniere.com/',
  'Pouponnière fondée en 1955 par les Sœurs franciscaines missionnaires de Marie. Elle accueille des bébés orphelins de mère ou abandonnés, confiés par le tribunal. Autre numéro : +221 77 506 02 34.',
  'Infant home founded in 1955 by the Franciscan Missionaries of Mary. It cares for babies who lost their mother or were abandoned, placed by the court. Other number: +221 77 506 02 34.','p'),
 ('village-enfants-sos-dakar','Village d’Enfants SOS de Dakar','published','community','Association connue ; position Google Maps, à confirmer',14.70839,-17.4665263,null,null,'Mermoz-Sacré Cœur','+221 76 529 82 30',null,'https://sos-senegal.org',
  'Village de SOS Villages d’Enfants, organisation présente au Sénégal depuis 1976 : accueil de type familial pour des enfants privés de soutien parental. Bureau national : +221 33 825 21 90.',
  'Village run by SOS Children’s Villages, present in Senegal since 1976: family-style care for children without parental support. National office: +221 33 825 21 90.','g'),
 ('orphelinat-daaray-serigne-saliou-mbacke','Orphelinat Daaray Serigne Saliou Mbacké','published','community','Page Facebook et Google Maps concordants, à confirmer',14.76443,-17.25555,'Kounoune','Kounoune','Sangalkam','+221 77 447 99 72','daarayserignesaliou@gmail.com',null,
  'Orphelinat situé vers Kounoune, dans le département de Rufisque. L’établissement cite aussi une adresse aux Parcelles Assainies, unité 11 : appelez avant de vous déplacer.',
  'Orphanage near Kounoune, in Rufisque department. It also mentions an address in Parcelles Assainies, unit 11: call before going.','g'),
 ('la-maison-du-fils-bambilor','La Maison du Fils','published','community','Association partenaire et Google Maps concordants, à confirmer',14.79959,-17.18361,null,null,'Bambilor',null,null,null,
  'Pouponnière de Bambilor qui accueille des tout-petits abandonnés ou orphelins.','Infant home in Bambilor caring for abandoned or orphaned toddlers.','g'),
 ('orphelinat-serigne-abass-sall-diamniadio','Orphelinat Serigne Abass Sall','published','community','Presse et Google Maps concordants, à confirmer',14.71014,-17.18636,null,null,'Diamniadio',null,null,null,
  'Orphelinat de Diamniadio, rattaché au complexe offert par la famille de Serigne Abass Sall.','Orphanage in Diamniadio, part of the complex donated by the family of Serigne Abass Sall.','g'),
 ('remar-senegal-keur-massar','Remar Sénégal','published','to_check','Statut d’orphelinat cité par une seule association, à confirmer',14.77569,-17.31587,null,'Keur Massar','Keur Massar Nord','+221 77 769 13 62',null,null,
  'Association de Keur Massar, citée comme orphelinat par une association d’aide. Activité actuelle à confirmer par téléphone.','Association in Keur Massar, listed as an orphanage by an aid group. Call to confirm its current activity.','g'),
 ('orphelinat-la-rescousse','Orphelinat La Rescousse','published','to_check','Position Google Maps seule, à confirmer',14.7338118,-17.4632242,'19 rue GY-93, Grand Yoff','Sud Foire (Cite CSE)','Grand Yoff','+221 33 867 10 19',null,null,
  'Orphelinat de Grand Yoff. Informations à confirmer par téléphone.','Orphanage in Grand Yoff. Call to confirm details.','g'),
 ('orphelinat-de-dakar-sebikotane','Orphelinat de Dakar (Sébikotane)','published','to_check','Position Google Maps seule, à confirmer',14.73969,-17.13993,'Cité feu colonel Abdoulaye Lath Diouf, Ndiogaloup, Sébikotane',null,'Sébikotane','+221 78 455 88 54',null,null,
  'Orphelinat de Sébikotane. Informations à confirmer par téléphone.','Orphanage in Sébikotane. Call to confirm details.','g'),
 ('orphelinat-ahmad-batty-ahmad','Orphelinat Ahmad Batty Ahmad','published','to_check','Position Google Maps seule, à confirmer',14.72396,-17.15764,null,null,'Diamniadio','+221 77 646 14 14',null,null,
  'Orphelinat situé vers Dougar, commune de Diamniadio. Informations à confirmer par téléphone.','Orphanage near Dougar, in Diamniadio. Call to confirm details.','g'),
 ('orphelinat-said-khalfaane-as-souwaydi','Orphelinat Sa’id Khalfaane As-Souwaydi','published','to_check','Position Google Maps seule, à confirmer',14.72380,-17.15740,null,null,'Diamniadio',null,null,null,
  'Orphelinat situé vers Dougar, commune de Diamniadio, à côté de l’orphelinat Ahmad Batty Ahmad. Aucun téléphone trouvé.','Orphanage near Dougar, in Diamniadio, next to Ahmad Batty Ahmad orphanage. No phone number found.','g'),
 ('orphelinat-faail-khayr','Orphelinat Faa’il Khayr','published','to_check','Position Google Maps seule, à confirmer',14.72313,-17.15842,null,null,'Diamniadio',null,null,null,
  'Orphelinat situé vers Dougar, commune de Diamniadio, près de l’orphelinat Ahmad Batty Ahmad. Aucun téléphone trouvé.','Orphanage near Dougar, in Diamniadio, close to Ahmad Batty Ahmad orphanage. No phone number found.','g'),
 ('orphelinat-alkhayria','Orphelinat Alkhayria','published','to_check','Position Google Maps seule, à confirmer',14.70386,-17.45096,null,null,'Grand Dakar',null,null,null,
  'Orphelinat signalé à Grand Dakar. Aucun téléphone trouvé : existence et activité à confirmer.','Orphanage reported in Grand Dakar. No phone number found: still to be confirmed.','g'),
 ('orphelinat-guediawaye-hamo','Orphelinat Guédiawaye','draft','to_check','Fiche Google classée « villa », à confirmer',14.78512,-17.38560,null,'Hamo VI','Ndiarème Limamoulaye',null,null,null,null,null,'g'),
 ('orphelinat-guediawaye-rassoul-akram','Orphelinat Guédiawaye Rassoul Akram','draft','to_check','Fiche Google classée « centre social », à confirmer',14.77505,-17.39488,null,null,'Sam Notaire',null,null,null,null,null,'g'),
 ('grace-and-mercy-orphanage-home','Grace And Mercy Orphanage Home','draft','to_check','Fiche Google sans avis ni site, à confirmer',14.7117,-17.4684,'Cité Keur Gorgui','Cité Keur Gorgui','Mermoz-Sacré Cœur','+221 70 927 24 48',null,null,null,null,'g'),
 ('orphelinat-keur-sokhna-diarra-sebikotane','Orphelinat Keur Sokhna Diarra','draft','to_check','Inauguration rapportée en 2014 ; position et activité actuelle inconnues',null,null,null,null,'Sébikotane',null,null,null,null,null,'g')
)
insert into public.establishments (slug,name,category_id,status,trust,trust_reason,trust_at,lat,lng,address,neighborhood,commune,phone,phone_source,email,website,description_fr,description_en,source_id,source_checked_on)
select v.slug, v.name, cat.id, v.st::listing_status, v.tr, v.reason, now(), v.lat::float8, v.lng::float8, v.addr, v.nb, v.com, v.phone, case when v.phone is not null then 'Google Maps' end, v.email, v.web,
 v.fr || ' Visite et don : prenez rendez-vous et vérifiez l’établissement avant tout versement. Ne photographiez pas les enfants.',
 v.en || ' Visits and donations: make an appointment and check the organisation before giving money. Do not photograph the children.',
 (select id from public.sources where url = case v.src when 'p' then 'http://www.dakarpouponniere.com/' else 'https://www.google.com/maps/search/orphelinat+dakar' end), date '2026-12-24'
from v, cat on conflict (slug) do nothing;

insert into public.search_intents (k, cat, prio)
select unnest(array['orphelinat','orphelinats','orphelin','orphelins','pouponniere','pouponnieres','orphanage','orphanages']), 'orphelinats', 1
on conflict (k, cat) do nothing;
