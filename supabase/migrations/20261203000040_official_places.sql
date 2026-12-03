-- Quartiers et communes OFFICIELS uniquement.
-- * Quartiers : Répertoire des localités de l'ANSD (Agence nationale de la statistique et de la démographie, RGPHAE 2013),
--   région de Dakar : https://www.ansd.sn/donnees-recensements — 1 431 quartiers/villages. Écriture officielle conservée
--   (casse adaptée). Les communes de 2013 sont ramenées aux 57 communes actuelles (vie-publique.sn) ; Keur Massar (découpée
--   en Nord/Sud en 2021) et Pikine Sud gardent leur département, la commune est déduite de la carte quand c'est possible.
-- * Communes des fiches : limites administratives OpenStreetMap (admin_level 8) → commune officielle au point de la fiche.
-- * Fiches : le quartier n'est gardé que s'il correspond à un quartier officiel (même nom, chiffres arabes ou romains
--   indifférents) ; sinon il est retiré de l'affichage et conservé dans neighborhood_raw. Idem pour une commune non officielle.

-- clé de comparaison : minuscules, sans accents ni ponctuation, « Commune de » retiré, 1–30 → chiffres romains
create or replace function public.place_key(s text) returns text language plpgsql immutable set search_path = public as $$
declare t text; r text[] := array['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi','xvii','xviii','xix','xx',
  'xxi','xxii','xxiii','xxiv','xxv','xxvi','xxvii','xxviii','xxix','xxx']; w text; out text[] := '{}';
begin
  t := replace(replace(norm_text(coalesce(s, '')), 'œ', 'oe'), 'æ', 'ae');
  t := regexp_replace(t, '^\s*(commune d''arrondissement d[eu]s?|commune d''|commune de|commune du|commune des|arrondissement d''|arrondissement de|arrondissement des|com\.)\s*', '');
  t := regexp_replace(t, '[^a-z0-9]+', ' ', 'g');
  foreach w in array regexp_split_to_array(trim(t), ' ') loop
    continue when w = '';
    if w ~ '^[0-9]+$' and w::int between 1 and 30 then w := r[w::int]; end if;
    out := out || w;
  end loop;
  return array_to_string(out, ' ');
end $$;

drop table if exists public.quartiers;
create table public.quartiers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_ansd text not null,
  ansd_commune text not null,
  commune text,
  department text,
  key text not null,
  lat double precision,
  lng double precision,
  source text not null default 'ANSD, Répertoire des localités (RGPHAE 2013)',
  unique (ansd_commune, name_ansd)
);
create index quartiers_key on public.quartiers (key);
alter table public.quartiers enable row level security;
create policy quartiers_read on public.quartiers for select to anon, authenticated using (true);
grant select on public.quartiers to anon, authenticated;

-- mise en forme d'un nom ANSD (MAJUSCULES) : initiales en capitales, chiffres romains et sigles conservés
create or replace function public.quartier_pretty(s text) returns text language plpgsql immutable set search_path = public as $$
declare w text; core text; out text[] := '{}'; r text;
begin
  foreach w in array regexp_split_to_array(trim(regexp_replace(s, '\s+', ' ', 'g')), ' ') loop
    core := regexp_replace(w, '[()]', '', 'g');
    if core ~ '^(X{0,4})(IX|IV|V?I{0,3})$' and core <> '' or core ~ '^[IVX]+[AB]$'
       or lower(core) in ('ab', 'ade', 'agetip', 'apecsy', 'asecna', 'bceao', 'beceao', 'capec', 'cde', 'chs', 'cices', 'conachap', 'cpi', 'cse', 'dpv', 'ensut', 'ex', 'h1', 'h2', 'h3', 'hlm', 'icotaf', 'ird', 'isenco', 'isra', 'kochapec', 'lonase', 'mecs', 'mtoa', 'nosoco', 'orstom', 'pamecas', 'promocap', 'ptt', 'rip', 'rts', 'safco', 'sagam', 'sagef', 'sapco', 'sapem', 'sapi', 'sar', 'sats', 'sde', 'sdv', 'senelec', 'shs', 'sica', 'sicap', 'sipres', 'soboa', 'socabeg', 'sococim', 'sodeva', 'sonacos', 'sonatel', 'sones', 'soprim', 'sores', 'sotiba', 'sotrac', 'tsf', 'ucad', 'vdn', 'zac') then
      out := out || w;
    elsif lower(core) in ('de', 'des', 'du', 'la', 'le', 'et', 'sur') then
      out := out || lower(w);
    else
      out := out || initcap(lower(w));
    end if;
  end loop;
  r := array_to_string(out, ' ');
  return upper(left(r, 1)) || substr(r, 2);
end $$;

insert into public.quartiers (ansd_commune, commune, department, name_ansd, name, key)
select distinct on (v.a, trim(x)) v.a, v.b, v.d, trim(x), quartier_pretty(trim(x)), place_key(quartier_pretty(trim(x)))
from (values
  ('GOREE', 'Gorée', null, 'MBAMBARA; NDAW RAYON; PONTY; TONGHOR'),
  ('PLATEAU', 'Dakar-Plateau', null, 'CITE CAP VERDIENNE; DAROU SALAM I; DIECKO; DIECKO PLATEAU II; GOUYE SALANE; HOCK SANS FILS; KAYES FINDIW; KAYES GUEDJI; LAMBINASSE; MBOTTE; NIAYES THIOKER; PARC FOURRAGE; PETERSEN; REUBEUSS; ROUKHOU DJINE; SANDIAL; THIEDEME; YAKHA DIEUF'),
  ('MEDINA', 'Médina', null, 'ABATTOIRS I; ABATTOIRS II; ABATTOIRS III; ABATTOIRS IV; ABATTOIRS V; BOULEVARD GENERAL DE GAULLE; DIECKO NORD I; DIECKO NORD II; DIECKO NORD PINTH; DIECKO PINTH; DIECKO SUD; GIGRALTAR I; GIGRALTAR II; GOUYE MARIAMA LAYENE; GOUYE MARIAMA PINTH; GOUYE SALANE II; GOUYE SALANE PINTH; GOUYE SALANE RUE XXXV; GOUYE SALANE RUE XXXXI; GOUYE SALANE SUD II; GOUYE SALANE VI; GOUYE TANN; KAYE OUSMANE DIENG; MBACKEUDEU; NGARAFF; NGARAFF PINTH; RASS MISSION; SANTHIABA PINTH; THIEURIGNE I; THIEURIGNE II; THIEURIGNE III; TILLENE'),
  ('COLOBANE/FASS/GUEULE TAPEE', 'Gueule Tapée-Fass-Colobane', null, 'COLOBANE BAYELAYE; COLOBANE HOCK; COLOBANE HOCK PINTH; COLOBANE TSF; FASS BATIMENT (FASS LOUVEAU); FASS CASIER; FASS DELORME; FASS PAILLOTTE I; FASS PAILLOTTE II; GUEULE TAPEE I; GUEULE TAPEE II; GUEULE TAPEE III (NDOYENE); HLM FASS; HLM GUEULE TAPEE (GUEULE TAPEE IV)'),
  ('FANN/POINT E/ AMITIE', 'Fann-Point E-Amitié', null, 'AMITIE I; AMITIE II; FANN HOCK; FANN RESIDENCE; POINT E; SICAP RUE X; ZONE B BALLON; ZONE B BATIMENT'),
  ('GRAND DAKAR', 'Grand Dakar', null, 'GRAND DAKAR I A (DARABIS); GRAND DAKAR I B; GRAND DAKAR II A; GRAND DAKAR II B; GRAND DAKAR IV A; GRAND DAKAR IV B; GRAND DAKAR IX; GRAND DAKAR V; GRAND DAKAR VI A; GRAND DAKAR VI B; GRAND DAKAR VII A (TAIBA); GRAND DAKAR VII B (ZONE A); GRAND DAKAR VIII; SICAP BOURGUIBA'),
  ('BISCUITERIE', 'Biscuiterie', null, 'BISCUITERIE IA; BISCUITERIE IB; BISCUITERIE III; BISCUITERIE KAYES; BISCUITERIE MADIAMA; BISCUITERIE TOUBA; BISCUITERIE V (POTOU); BISCUITERIE VI (USINE PARC); BOPP; CITE CHEIKH AHMADOU BAMBA; CITE NDAR (OUAGOU NIAYE III); DJIDDAH NGUELAW; GOUYE THIEURIGNE (CITE BISSAP); GRAND DAKAR I; GRAND DAKAR X (NIARY TALLY); OUAGOU NIAYE I; OUAGOU NIAYE II; USINE BEN TALLY (BISCUITERIE IV MISTRA); ZONE INDUSTRIELLE'),
  ('HLM', 'H.L.M', null, 'CITE DES EAUX; CITE DOUANES; CITE PORT; HLM ANGLE MOUSSE; HLM I; HLM II; HLM III; HLM IV A; HLM IV B; HLM IV C; HLM MONTAGNE; HLM NIMZATT (HLM VI); HLM VA; HLM VB'),
  ('HANN/ BEL AIR', 'Hann-Bel Air', null, 'CITE BELLE VUE; CITE ELISABETH DIOUF; CITE ISRA; CITE KEUR YARAKH; CITE MARINAS; CITE SANDIAL; CITE SCAT URBAM MARISTE I; CITE SCAT URBAM MARISTE II; CITE SOME; COLOBANE WAKHINANE; FORD B; HANN EQUIPE; HANN GANGUI; HANN III; HANN MARIGOT I; HANN MARIGOT II; HANN MARISTE; HANN MONTAGNE I; HANN MONTAGNE V; HANN MONTAGNE VI; HANN PARC I; HANN PARC II; HANN SANTHIE; HANN TEFESS; HANN YENE; HLM HANN MARISTE; LEBOUGUI (HANN PECHE); WALOGUI (HANN PLAGE); ZONE INDUSTRIELLE'),
  ('SICAP LIBERTE', 'Sicap-Liberté', null, 'CITE BARAQUE; LIBERTE I; LIBERTE II; LIBERTE III; LIBERTE IV; LIBERTE V; LIBERTE VI; LIBERTE VI EXTENSION; SACRE COEUR III'),
  ('DIEUPPEUL DERKLE', 'Dieuppeul-Derklé', null, 'CASTOR (CITE ELEVAGE); CASTOR (CITE MARINE); CASTOR I; CASTOR II; CASTOR III (BOURGUIBA); CITE ASECNA & SOTRAC; CITE GEOGRAPHIE; CITE GRANDE IMPRIMERIE AFRICAINE; CITE MINIERE; CITE NOSOCO; CITE ORSTOM; CITE PTT; DERKLE (CITE CREDIT FONCIER); DERKLE (GAZELLE SOBOA); DERKLE II (DAROU SALAM); DERKLE II (MARGARY); DERKLE II (NOTAIRE); DIEUPPEUL II (CITE PRESTATION FAMILIALE); SICAP DIEUPEUL I; SICAP DIEUPEUL II; SICAP DIEUPEUL III; SICAP DIEUPEUL IV; SICAP LIBERTE V B; SICAP LIBERTE V C'),
  ('OUAKAM', 'Ouakam', null, 'ANCIENNE PISTE; BALLON; BIRA OUAKAM (TOUBA OUAKAM); BOULGA; CITE ASECNA; CITE ASECNA III; CITE ASSEMBLE NATIONALE; CITE COMICO; CITE COMMUNAUTE URBAINE; CITE EL HADJI MALICK SY; CITE ENSEIGNEMENT SUPERIEUR; CITE URBANISME-HABITAT; GOUYE SOR; LEONA; MAMELLES AVIATION; MBOUL; MERINA (MERINA I); MERINA (MERINA II); MONTAGNE ROUGE; OUAKAM CORNICHE; RIP; SACRE CŒUR III VDN; SINTHIA; SUD AFRICA; TAGLOU; TERME SUD; TOUBA ALMADIES; TOUBA OUAKAM II (CITE AVION); TOUBA RENAISSANCE; ZONE DE L''AEROPORT'),
  ('N’GOR', 'Ngor', null, 'ALMADIES EST; ALMADIES OUEST; GRAND NGOR; ILE DE NGOR; NDIONGORANE; NGOR VIRAGE; PETIT NGOR; RESIDENCE NORD; RESIDENCE SUD; ZONE EXTENTION EST; ZONE EXTENTION OUEST'),
  ('YOFF', 'Yoff', null, 'CDE; CITE A EL MAS; CITE AIR AFRIQUE A; CITE AIR AFRIQUE B; CITE AIR FRANCE; CITE AIR SENEGAL; CITE ALLIA DIENE; CITE AMADOU DIOP; CITE APECSY ECOLOGIQUE; CITE APECSY I; CITE APECSY II EST; CITE APECSY II OUEST; CITE APECSY III; CITE ASECNA; CITE ASECNA EXTENSION; CITE AZUR I; CITE AZUR II; CITE AZUR III; CITE BARA MBOUP; CITE BCEAO I; CITE BCEAO II; CITE BECEAO OCEAN; CITE BIAGUI; CITE DAKAR MARINE; CITE DIACKSAO; CITE DJILY MBAYE; CITE IBRAHIMA NIANG; CITE LA POSTE (DIAMALAYE); CITE LOBATT FALL; CITE LONASE; CITE PALENE; CITE POSTE; CITE SAGEF; CITE SODA LO; CITE SONATEL; CITE SONATEL III; CITE TOBAGO; DAGOUDANE; DIAMALAYE EXTENSION; DIAMALAYE I; DIAMALAYE II; DIAMALAYE III; LAYENE; MAME RHANE; NDENATE; NDEUNGAGNE; NGAPAROU; SICAP LAYENE; SIPRES IV; TELECOM RESIDENCE; TERME NORD TRAVAUX ET CADRE; TONGHOR; TOUNDOUP RYA; YOFF EXTENSION; YOFF MBENGUENE; YOFF RAND RAR'),
  ('CA.MERMOZ/ SACRE -COEUR', 'Mermoz-Sacré Cœur', null, 'AMITIE III; BAOBAB; CITE IBA NDIAYE DIADJI; KARACK; MERMOZ (1ere PORTE); MERMOZ (2e PORTE); MERMOZ PYROTECHNIQUE; SACRE CŒUR I; SACRE CŒUR II; SACRE CŒUR III EXTENSION; SACRE CŒUR III PYROTECHNIQUE; TERANGA'),
  ('GRAND YOFF', 'Grand Yoff', null, 'ARAFAT; BAGDAD; CAMP SEKOU MBALLO (LIBERTE VI EXTENSION); CICES EST; CITE BASTOS I; CITE BASTOS II VILLA XIV; CITE CPI; CITE FOIRE MAGISTRAT; CITE KERETOU; CITE MILLIONNAIRE; CITE SIPRES I; CITE SIPRES II SICA; DAROU RAHMANE I; DAROU RAHMANE II; DAROU RAKHMANE III; DAROU SALAM I; DAROU SALAM II; DAROU SALAM III; DAROU SANTHIE II; DJIEDDAH; GAZELLE I; GRAND YOFF LEONA; HAMO GRAND YOFF; HLM GRAND YOFF; HLM GRAND YOFF I; HLM GRAND YOFF II; HLM GRAND YOFF II (CITE ASSANE DIOP); HLM GRAND YOFF III; HLM PATTE D''OIE; HLM SHELTER I; HLM SHELTER II; KHAR YALLA (CITE TELE); KHAR YALLA II; MAKA I; MAKA II; MAKA III; MISSIRAH; SANTHIABA; SCAT URBAM (CITE CONACHAP); SCAT URBAM (CITE FOUGEROLLE); SCAT URBAM (CITE KEUR KHADIM I); SCAT URBAM (CITE KEUR KHADIM II); SCAT URBAM (ILOT A); SCAT URBAM (ILOT B); SCAT URBAM (ILOT C); SCAT URBAM (ILOT D); SCAT URBAM (ILOT E); SCAT URBAM (ILOT F); SCAT URBAM (ILOT G); SCAT URBAM (ILOT H); SCAT URBAM (ILOT M); SCAT URBAM (ILOT N); SCAT URBAM ARAFAT; SHELTER (ZONE COMMERCIALE); SICAP FOIRE; SUD FOIRE (CITE CSE); SUD FOIRE (CITE LIBASSE NIANG); SUD FOIRE (CITE OUSMANE DIOP); SUD FOIRE (CITE SONATEL I); SUD FOIRE (CITE SONATEL II); SUD FOIRE (CITE SONATEL III); TAIBA I; TAIBA II; TAIBA III; TAIBA IV; ZONE DE CAPTAGE'),
  ('PATTE D’OIE', 'Patte D''Oie', null, 'CITE BCEAO; CITE EL AMAL; CITE IMPOTS ET DOMAINES; CITE KEUR DAMEL; CITE LEOPOLD SEDAR SENGHOR; CITE MIXTA; CITE SOPRIM; CITE SOPRIM EXTENSION; GRAND MEDINE IRREGULIER; PATTE D''OIE BUILDERS'),
  ('PARCELLES ASSAINIES', 'Parcelles Assainies', null, 'HLM GRAND MEDINE (UNITE XXIII); UNITE IX; UNITE VII; UNITE VIII; UNITE X; UNITE XI; UNITE XII; UNITE XIII; UNITE XIV; UNITE XIX; UNITE XV; UNITE XVI; UNITE XVII; UNITE XVIII; UNITE XX; UNITE XXI; UNITE XXII; UNITE XXIV; UNITE XXV; UNITE XXVI'),
  ('CAMBERENE', 'Cambérène', null, 'CAMBERENE II A; CAMBERENE II B; CAMBERENE II C; CAYOR; CITE DES NATIONS UNIES; DEGGO; DIAMAGUENE; ISLAM; ISLAM EXTENSION; KAWSARA; KEUR GOUMACK; MBANE; MEDINA; PEULGA; THIOKHOLANE'),
  ('YEUMBEUL NORD', 'Yeumbeul Nord', null, 'AFIA III; AFIA III A; AFIA III B; AFIA VI; AINOUMADY; AINOUMADY I; AINOUMADY II; AINOUMADY III; AINOUMADY IV; AINOUMADY SOTRAC; ALPOULAR IA; ALPOULAR II; ASECNA; BENE BARAQUE; BENE BARAQUE BIS; BENE BARAQUE II A; BENE BARAQUE III; BENE BARAQUE IV; BENE BARAQUE V; BENE BARAQUE VI; BENE BARAQUE VI BIS; CITE COMICO I; CITE COMICO II; CITE COMICO III; CITE COMICO IV; DAROU RAHMANE II; DAROU RAHMANE II B; DAROU RAHMANE III; DAROU SALAM; DAROU SALAM GAROU; DAROU SALAM I; DAROU SALAM I BIS; DAROU SALAM III; DAROU SALAM IV; DAROU SALAM IV B; DAROU SALAM IV C; DAROU SALAM IX; DAROU SALAM TER; DAROU SALAM V; DAROU SALAM V A; DAROU SALAM V A BIS; DAROU SALAM V B; DAROU SALAM V C; DAROU SALAM VI D; DAROU SALAM VI D BIS; DAROU SALAM VI DIAMALAYE; DAROU SALAM VI E; DAROU SALAM VIII; DAROU SALAM WROUWAYE; DIAMALAYE; DJIDA MARINE; FASS I; FASS II; HOUDALAYE; KHAIRA; LEONA YEUMBEUL; MBAT NGOM; MEDINA ASECNA I; NDIOLOFENE; NEMA; OUEST III B; SOTRAC; YEMBEUL NDIAYENE; YEUMBEUL MALIKA SUD; YEUMBEUL NORD I; YEUMBEUL NORD II B; YEUMBEUL NORD II C'),
  ('YEUMBEUL SUD', 'Yeumbeul Sud', null, 'ABDOU BASSE; AFFIA; AFFIA I; AFFIA II; AFFIA II B; AFFIA IV; AFFIA IV A; AFFIA IV B; AFFIA NIMZATT; AKHLOULAYE; ALWAR I B; BOUNE III; DAOUDA DIOUF; DAROU SALAM II; DEMBA DIOUM; LAYENE; MBAWORE THIEURIGNE; MEDINA SALAM; MEDINA THIAROYE KAO I; MEDINA THIAROYE KAW II; MEDINA YEUMBEUL (NDAWENE); MEDINA YEUMBEUL II; MEDINA YEUMBEUL II A; MEDINATOUL MOUNAWARA; MINAME I; MINAME II; NDIAGA FALL; NDIOBENE YEUMBEUL; SAM-SAM III; SANTHIABA; SEYDOU NOUROU I; SEYDOU NOUROU II; THIAROYE KAO; THIAROYE KAO I (ALIOU DIA); THIAROYE KAO II; THIAROYE KAO II BIS; THIAROYE KAO III; THIAROYE KAO III A (NDANDE); THIAROYE KAO III D; THIAROYE KAO V (OUMAR FOUTIYOU); THIEURIGNE; THIEURIGNE I; TOUBA MINAME II; TOUBA YEUMBEUL; YEUMBEUL NORD'),
  ('MALIKA', 'Malika', null, 'ALIOUNE GAD (SAM I); ALIOUNE NDIAYE; CITE SONATEL; DIAMAGUENE I; DIAMAGUENE II; DIAMAGUENE III; DIAMALAYE MALIKA; GADIAGA (MALIKA EST); KAWSARA; MALIKA NORD (GUEDIAGA EXTENSION NORD); MALIKA SUR MER; MEDINA MALIKA; MEDINA PEULH I; MEDINA PEULH II'),
  ('KEUR MASSAR', null, 'Keur Massar', 'ABDOU AZIZ SY DABAKH; AINOUMADY (CITE SANTE); AINOUMADY I; AINOUMADY II; AINOUMADY II (CITE POLICE); AINOUMADY II (CITE SENELEC); AINOUMADY II (CITE SONACOS); AINOUMADY III; ALHAMDOULILAHI; ARAFAT I; ARAFAT II; BAYE GANA AW; BAYE NIASS; BOUNE I; CASTOR SOTRAC EST; CASTOR SOTRAC OUEST; CITE CAMILLE BASSE; CITE GENDARMERIE; CITE MAME DIOR; CITE MUNICIPALE; CITE NIMRAN; CONACHAP (CITE PENITENCIERE); DAARAY KAMIL; DAROU MISSETTE (KANEL); DAROU MISSETTE CENTRE I; DAROU MISSETTE CENTRE II; DAROU MISSETTE EST I; DAROU MISSETTE EST II; DAROU MISSETTE EST III; DAROU MISSETTE NORD; DAROU MISSETTE OUEST ALWAR; DAROU MISSETTE SUD; DAROU RAHMANE I; DAROU RAHMANE II; DAROU SALAM; DAROU SALAM I; DAROU SALAM I BIS; DAROU SALAM II; DAROU SALAM II (BOUNE); DAROU SALAM II BIS; DAROU SALAM MONTAGNE; DIACKSAO I; DIACKSAO II (DEKH GOUMACK); DIAMALAYE; DIAMWELLI; DINGUIRAYE; DIOKOUL KEUR EL HADJ; FASS; GRAND MEDINE; HAMDALAYE; HAMDALLAHI III; HOUSNA; JARDIN; KANGUE II (CITE LA LINGUERE); KAWSARA; KEUR BAKA; KEUR EL HADJI PATHE; KEUR MASSAR; KEUR MASSAR CENTRE; KHAIRA; KHAR YALLA; KHEUREUP; MADIABEL DIOP; MALIKA TOUBA MONTAGNE; MAMADOU FAYE; MEDINA (GANA SARR); MEDINA KELLE; MEDINA KEUR MASSAR; MEDINATOUL MOUNAWARA; MEDINATOUL RASSOUL; MEDINATOUL SALAM; MEDINATOUL SALAM I; MEDINATOUL SALAM II; MINAM GABANE; MINAME KEUR MASSAR; MISSIRAH; MONTAGNE; MONTAGNE I (DARADJI); MONTAGNE II; NDIAYENE; NDIAYES NDIORANE; NIAYES NDIORANE; NIMZAT SANT YALLA; OUMAR DIALLO; PARCELLES ASSAINIES UNITE I; PARCELLES ASSAINIES UNITE II; PARCELLES ASSAINIES UNITE III; PARCELLES ASSAINIES UNITE IV; PARCELLES ASSAINIES UNITE IX; PARCELLES ASSAINIES UNITE V; PARCELLES ASSAINIES UNITE VI; PARCELLES ASSAINIES UNITE VII; PARCELLES ASSAINIES UNITE VIII; PARCELLES ASSAINIES UNITE X; PARCELLES ASSAINIES UNITE XI; PARCELLES ASSAINIES UNITE XII; PARCELLES ASSAINIES UNITE XIII; PARCELLES ASSAINIES UNITE XIV; PARCELLES ASSAINIES UNITE XV; PARCELLES ASSAINIES UNITE XVI; PARCELLES ASSAINIES UNITE XVII; PEULGHA; SAM SAM I (ZONE RECASEMENT I); SAM SAM III (ZONE RECASEMENT III); SANT YALLA BOUNE; SANTE YALLA I; SANTE YALLA II; SANTHIABA; TAIBA KEUR MASSAR; TAWFEX; TOUBA NIANI; UCAD I ET UCAD II; UCAD IV; ZONE RECASEMENT II'),
  ('PIKINE OUEST', 'Pikine Ouest', null, 'CITE ICOTAF (ZONE INDUSTRIELLE ); CITE LOBATT FALL; CITE SOTIBA; COLOBANE NIANGHOR; CREDIT FONCIER; DAROU NIANGHOR; DAROU SALAM I; DAROU SALAM II (CITE TECHNOPOLE); DAROU SALAM III; DIAMAGUENE; DIAMAGUENE II; GAZELLE EST; GAZELLE OUEST; ICOTAF I; ICOTAF II; KHOUROUNAR; MAKA COLOBANE DIAMAGUENE; MAKA COLOBANE I; MAKA COLOBANE II; MISSIRAH COLOBANE; MISSIRAH WAKHALDIAM; SOTIBA EXTENSION'),
  ('PIKINE EST', 'Pikine Est', null, 'ALLEES COURSINS I; ALLEES COURSINS II; CHAMPS DE COURSE I; CHAMPS DE COURSE II; CITE COCOTIERS; CITE PEPINIERE; CITE PEPINIERE ZONE ARTISANALE; CITE SERIGNE MANSOUR SY; CITE STADE; FASS MARIGOT I; NIMZATT II; TOUBA DIACKSAO; WAKHINANE I; WAKHINANE II; WAKHINANE III A; WAKHINANE III B; WAKHINANE III C'),
  ('PIKINE SUD', null, 'Pikine', 'AINOUMANE I; AINOUMANE II; COLOBANE ARAFAT; COLOBANE LANSAR; COLOBANE ROBINET TILL; DAROU KHOUDOSS; DIACKSAO FASS I; DIACKSAO FASS II; FASS MARIGOT II; GUEULE TAPEE; MEDINA PIKINE; NDIASSANE; NIMZATT I; NIMZATT II; ROUTE DES NIAYES; SAM COLOBANE; SEUKEUBE; WAKHINANE NORD'),
  ('DALIFORD', 'Dalifort', null, 'CITE ASSURANCE; CITE BELVEDERE I; CITE BELVEDERE II; CITE DES FORCES ARMEES (GENDARMERIE); CITE EAUX ET FORETS; CITE HACIENDA; CITE HILAL; CITE MARINE III; CITE MOR MATY SARR; CITE MUNICIPALITE (MAIRIE); CITE POSTE; CITE SOLEIL; DALIFORD; DAROU SALAM; DEGGO; PENC BADA LO; TOUBA SERAS'),
  ('DJIDAH THIAROYE KAO', 'Djidah Thiaroye Kao', null, 'AINOUMANE I; AINOUMANE II; AINOUMANE III; AINOUMANE SANT YALLA I; BAGDAD ALWARE; BAGDAD I; BAGDAD II; BAGDAD III; BAGDAD IV; DAROU LAYE; DJIBRIL DIAW; DJIDAH DAROU RAHMANE I; DJIDAH DAROU RAHMANE II; FASS THIAROYE; GOUYE SALANE I; GOUYE SALANE II; GOUYE SALANE II B; HAMDALLAYE II A; HAMDALLAYE II B; HAMDALLAYE II C; I-MINAME II B; LANSAR; LEONA I; LEONA II; MEDINA IV; MEDINA V; MEDINATOUL MOUNAWARA; MESSERE; MOUSDALLIFA I; MOUSDALLIFA II; MOUSDALLIFA III; MOUSDALLIFA IV; NIETTY MBAR; SAM SAM II; SANT YALLA DJIDAH THIAROYE KAO I; SANT YALLA DJIDAH THIAROYE KAO II; SANT YALLA I; SEFFA; SEFFA EXTENSION; SINAYE BABACAR SY; THIAROYE MINAME I; TOUBA PIKINE; TOUBA THIAROYE'),
  ('GUINAW RAIL NORD', 'Guinaw Rail Nord', null, 'DAROU RAHMATY; DAROU SALAM I; DAROU SALAM II; DAROU SALAM II BIS; GRAND THIAROYE I; GRAND THIAROYE II BIS; GRAND THIAROYE V; MEDINATOUL MOUNAWARA I; MEDINATOUL MOUNAWARA THIAROYE; SAM II BIS; SANGOMAR; THIAROYE II'),
  ('GUINAW RAIL SUD', 'Guinaw Rail Sud', null, 'AINOUMANE IV A; AINOUMANE IV B; CITE EL HADJI MALICK SY; DAROU KHOUDOSS; DAROU MARNANE I; DAROU MARNANE II; DAROU MARNANE III; DAROU MARNANE IV; DAROU MARNANE SANT YALLA I; DAROU MARNANE SANT YALLA II; DAROU MARNANE V; DAROU NAHIM; GRAND THIAROYE III; GRAND THIAROYE IV; GRAND THIAROYE VII; MOUSDALIFA I; MOUSDALIFA II; MOUSDALIFA III; MOUSDALIFA IV; SAM II; TIVAOUANE II; YALLA YANA'),
  ('THIAROYE /MER', 'Thiaroye sur Mer', null, 'CHEIKH SOW; CITE ALIZE; CITE ISRA; CITE MANDIAYE DIOP; CITE OUSMANE FALL; CITE SOCABEG; FALLENE; FASS THIAROYE (FASS I); GARAGE MBEYENE; IBRAHIMA NDAO; IBRAHIMA NGOM; LEYE DJITE; MACOUMBA SYLLA; MAME MATAR DIA (ORYX); MATAR NIANG; MBATAL I; MBATAL II; MOR LAYE SENE (SENENE); NGAGNE DIAW (FASS II); NIAGHE; ORYX MEDINA NIANG; SAFCO I; SAFCO II; SAFCO II (CITE DPV); SAFCO II (CITE OUMAR FAYE); SANTHIABA (ALY MAREME GUEYE); SAPCO I; SAPCO II; SAPI; THIAROYE AZUR (CITE KHADIJA); THIAROYE BAGDAD; USINE (ABDOU GUEYE); USINE EXTENSSION VIE'),
  ('DIACK SAO', 'Tivaouane-Diacksao', null, 'CITE NALA; DIACKSAO I; DIACKSAO II; DIACKSAO WALO; DIAMAGUENE II; LANSAR I ET II; LANSAR III; MEDINA MARENA; TIVAOUANE I; TIVAOUANE II; WAKHINANE I; WAKHINANE II; WAKHINANE III; WAKHINANE IV'),
  ('DIAMAGUENE/SICAP M’BAO', 'Diamagueune-Sicap Mbao', null, 'AINOUMADY; AMDALLAH IV A; AMDALLAH V; ARAFAT; CITE MILLIONNAIRE; CITE NELSON MANDELA; CITE PASTEUR; CITE SICA; CITE SOBOA; CITE TOUBA FASS MBAO; DAROU MINAM; DAROU MINAM II; DAROU RAHMANE II B; DAROU RAHMANE III A; DAROU SALAM I; DAROU SALAM II; DAROU SALAM SANTE YALLA; DIACKSAO II; DIAMAGUENE MAREGE (SAMBA DRAME); FASS MBAO I; FASS MBAO II; FASS MBAO III; FORA; LEONA DIAMAGUENE; MEDINA FASS MBAO; MEDINA MARENE; MEDINATOUL MOUNAWARA; MEDINATOUL RASSOUL; MISSIRAH I; NASSOUROULAYE I; NASSOUROULAYE II B; NASSOUROULAYE III A; SAM SAM DIAMAGUENE; SAM SAM I A; SAM SAM I B; SAM SAM III; SAM SAM III B TOUBA; SAM SAM III C TAIF; SAM SAM III DAROU KHAFOR; SAM SAM III MEDINA; SAM SAM NIMZATT; SICAP DAROUL IMANE; SICAP EXTENSION; SICAP MBAO; TAIF I B; TAIF I SUD; TAIF III; TOUBA DIAMAGUENE; TOUBA SAM SAM II'),
  ('THIAROYE GARE', 'Thiaroye Gare', null, 'CITE ROCHETTE A; CITE ROCHETTE B (CITE CHEMINOTS); DAROU SALAM I; FASS I; FASS II; HAMDALAHI III; HAMDALAHI III C; HAMDALAHI THIAROYE I; LAYENE; MEDINATOUL THIAROYE KAW; PIKINI BOUGOU'),
  ('M’BAO', 'Mbao', null, 'AB GOKH (GOKH BI); ALDIANA; BAOBAB; BEAU SEJOUR; BENOU SANT YALLA; CITE ADJIA MAREME DIOP (CITE DIAGNE NAR); CITE ALMAMY; CITE ASECNA; CITE ASSURANCE ZAC MBAO; CITE BALICO; CITE BOUGOUMA SECK; CITE ELEVAGE; CITE ENDA; CITE ENVIRONNEMENT; CITE FEMMES IMMIGREES; CITE FINANCE; CITE FLAMBOYANT; CITE GABONAISE; CITE HOLDING BAOBAB ZAC MBAO; CITE MANTOR DIOUF; CITE MUNICIPALE; CITE NDEYE MARIE; CITE NOUVELLE; CITE PENITANCE; CITE PERSONNELLE FORCE FRANCAISE DU CAP VERT; CITE POLICE; CITE PORT (SATS); CITE POSTE; CITE PROMOCAP; CITE RTS; CITE SABA; CITE SAFCO; CITE SATAR ZAC MBAO; CITE SENELEC; CITE SERIGNE MANSOUR SY; CITE SHELL; CITE SIPRES V; CITE SODEVA; CITE SONES; CITE SOUTOUREU; CITE SUDES; CITE SYNDIELLY ZAC MBAO; CITE TAIBA; DABAKH MALICK; DAL DIAM; DAROU SALAM; DAROU SALAM I; DAROU SALAM II; DAROU SALAM RUE X; DIAMAGUENE; DIAMAGUENE MBAO GARE; DJANATOU FIRDAWSI; EX-SONES; EXTENSION SUD KEUR MBAYE FALL; FASS; GRAND MBAO EXTENSION; KAMB GARAGE; KAMB MOSQUEE; KAMB NORD (KAMB FALL); KAMB OUEST; KAMB PEULH; KAOSSARA MBAO GARE RUE X; KEUR MBAYE FALL I; KHEWEUL; LAMSAR; LOTISSEMENT BAOBAB; MBAO CONCORDE; MBAO PEULH; MBAO VILLENEUVE; MEDINA MBAO GARE; MEDINE; NDIOBENE; NDOYENE KAW; NDOYENE SOUF; NOUVELLE CITE; PETIT MBAO; PETIT MBAO EXTENTION; RUE 10 ZAC MBAO; SANT YALLA; SDV; SERIGNE MANSOUR SY; SEYDOU NOUROU TALL; THIEKENE; TOUBA GUEDE; TOUBA TAIF; ZONE DES PARTICULIERS; ZONE INDUSTRIELLE (FORET CLASSEE DE MBAO)'),
  ('COM. BARGNY', 'Bargny', null, 'CITE CASTOR 3 EXTENTION; CITE CASTOR EXTENTION; CITE CASTOR II; CITE I; CITE II; CITE SERIGNE BABACAR SY; DAROU I; DAROU II; DIAMALAYE; DIAMALAYE (WAKHANDE); GOUYE DAGA; GOUYE DIOULANCAR; GOUYE NDIANDIA; KIP CARRIERE; KIP FINCONE; LAYENE; MARNANE; MBOTH KAW; MBOTH WAGUE; MEDINATOUL MOUNAWARA; MINAME; MISSIRAH; NDALDALY; NDIAGA SAMB; NDIANDIA I; NDIANDIA II; NDIAYENE GUEDJI; NDIOLMANE; NGOUDA NDIAYENE; NGOUDE BAYE; NGOUNOU; NGUENE; NIANGUENE; SANTHIOUB GUEDJI'),
  ('COM. SEBIKOTANE', 'Sébikotane', null, 'DAROU SALAM; GUENTH; KEURI KAW; KHOUTANE SERERE; NDIOLA; NDOYENE; SEBI ESCALE; SEBI FASS; SEBI GARAGE; SEBI GARE; SEBI KIP KIP; SEBI TANGOR; SEBI THIOKHO; YEBA'),
  ('COM. DIAMNIADIO', 'Diamniadio', null, 'BOUNKA BAMBARA; DENY BABACAR DIOP; DENY DEMBA CODOU; DENY MALICK GUEYE; DENY NDIAKHIRATE; DENY YOUSSOU; DIAMNIADIO ROUTE DE MBOUR; DIAMNIADIO ROUTE DE THIES; DOUGAR AITHIA; DOUGAR I (LOSSA GOLA); DOUGAR KANOUNE; DOUGAR OUEST (BOUNKA SERERE); DOUGAR PEULH; NDOUKHOURA PEULH I; NDOUKHOURA PEULH II; NDOYENE; POTOU TANGOR; SANTHIE; SEBY PONTY; YAM'),
  ('COM. JAXAAY PARCELLE NIAKOUL RAP', 'Jaxaay-Parcelles', null, 'CITE GENDARMERIE; LEBOUGUI 2000; MEDINA THIOUB; NIACOUL RAB; NIACOUL RAB EXTENSION; PARCELLE ASSAINIE UNITE II; PARCELLE ASSAINIE UNITE III; PARCELLE ASSAINIE UNITE IV; PARCELLE ASSAINIE UNITE IX; PARCELLE ASSAINIE UNITE V; PARCELLE ASSAINIE UNITE VI; PARCELLE ASSAINIE UNITE X; PARCELLE ASSAINIE UNITE XI A; PARCELLE ASSAINIE UNITE XI B; PARCELLE ASSAINIE UNITE XII A; PARCELLE ASSAINIE UNITE XII B; PARCELLE ASSAINIE UNITE XIII; PARCELLE ASSAINIE UNITE XIV; PARCELLE ASSAINIE UNITE XIX; PARCELLE ASSAINIE UNITE XV; PARCELLE ASSAINIE UNITE XVI; PARCELLE ASSAINIE UNITE XVII A; PARCELLE ASSAINIE UNITE XVII B; PARCELLE ASSAINIE UNITE XVIII; PARCELLE ASSAINIE UNITE XX; PARCELLE ASSAINIE UNITE XXI; PARCELLE ASSAINIE UNITE XXII; PARCELLE ASSAINIE UNITE XXIII; PARCELLE ASSAINIE UNITE XXIV; PARCELLE ASSAINIE UNITE XXV; PARCELLE ASSAINIE UNITE XXVI; PARCELLE ASSAINIE UNITE XXVII'),
  ('COM. SANGALKAM', 'Sangalkam', null, 'BAKARY DIOP; BAYAAL; CITE EL HADJI DOUDOU BASSE II; DAROU RAHMANE; DAROU SALAM I; DAROU SALAM II; DIAMAGUENE; ESCALE; GRANDE MOSQUEE; MEDINE; NDIAKHIRATE DIGUE; NDIAKHIRATE NDIAYENE; SERERE; TAWFEKH'),
  ('COM. SENDOU', 'Sendou', null, 'PANTHIOUR; SENDOU EST EXTENSION; SENDOU EST SUR MER; SENDOU OUEST EXTENSION; SENDOU OUEST SUR MER; SENDOU THIOSSANE'),
  ('YENE', 'Yenne', null, 'KELLE; NDITAKH; NDOUKHOURA OUOLOF; NIANGHAL; NIAYES KHAYES; TOUBAB DIALAW; YENE GUEDJI; YENE KAW; YENE TODD'),
  ('BAMBYLOR', 'Bambilor', null, 'BAMBILOR; CITE EL HADJ DOUDOU BASSE I; CITE NOUVEL HORIZON; CITE SAPEM ISENCO; CITE SERIGNE BARA; CITE SOCOCIM; CITE YACINE IMMO; DEN BIRAME NDAO NORD; DENI BIRAME NDAO SUD; DENI GUEDJ SUD; H1 KOURKA PENE; GOROM I; GOROM II; GOROM III; KANIACK NDIAWDOUNE; KEUR DAOUDA SARR; KEUR NDIAYE LO; KOUNOUNE; KOUNOUNE (CITE KOCHAPEC); KOUNOUNE EXTENSION (CITE AIR FRANCE); KOUNOUNE EXTENSION (CITE SAGEF); KOUNOUNE NGALAP; MBEUTHE; MEDINA; MERE THERESA; NDIAKHIRATE PEULH; NDIOUGOUYE DIACKSAO; NGUENDOUF; SYR YAYE DIOR; WAYABAME; H1 MBEYE; H2 KHOSS KHAR YALLA'),
  ('TIVAOUANE PEULH-NIAGHA', 'Tivaouane Peulh-Niagha', null, 'BENEUBA; H1 KEUR NAR; H2 KEUR MAREME MBENGUE; H2 KEUR MBALLO; CITE SAFCO III; DAROU SALAM I; DAROU SALAM II; DENY GUEDJI NORD; NIACOUL RAB EXTENTION; NIAGHA OUOLOF; NIAGHA PEULH; TIVAOUANE PEULH'),
  ('RUFISQUE CENTRE (NORD)', 'Rufisque Nord', null, 'AYNOMANE FASS; CITE DABAKH; CITE ENSEIGNANTS; CITE SALAM; CITE SENELEC; CITE TACKO; DANGOU MINAME I; DANGOU MINAME II; DANGOU MISSIRAH; DANGOU NORD; DANGOU NORD RESIDENCE; DANGOU SUD; DAROU RAKHMANE CENTRE; DAROU RAKHMANE II (CITE JARAFF); DAROU RAKHMANE NORD EST; DAROU RAKHMANE NORD OUEST; DAROU SALAM; DIAMAGUENE; DIORGA CHERIF; FASS I; FASS II; FASS NOFLAYE I; FASS NOFLAYE II (FASS MANKHATANE); GOUYE ALDIANA; GUENDEL II; GUENDEL III; GUENDEL IV; LEONA CHERIF; NDAR GOU NDAW; NIMZAT I; NIMZAT II; SANTA YALLA RESIDENCE; SANTA YALLA I; SANTA YALLA II; SANTHIABA NDIOBENE; SANTHIABA THIARENE; SANTHIABA WAGUE; THIOKHO RESIDENCE'),
  ('RUFISQUE  EST', 'Rufisque Est', null, 'ALWAR; ARAFAT I; ARAFAT II; ARAFAT III; CAMP MARCHAND; CHAMPS DE COURSE; CHEIKH; CITE CASTOR; COLOBANE I BIS; COLOBANE I NORD; COLOBANE II NORD; COLOBANE II SUD; DAROU KARIM; DAROU NAHIM; DIATTA; KEURY KAW; KEURY SOUF; KEURY SOUF GARE; MERINA I; MERINA II; THIAWLENE BOUTE; THIAWLENE DIGUE; THIAWLENE POUYENE; YOUSSOU MBARGANE DIOP'),
  ('RUFISQUE OUEST', 'Rufisque Ouest', null, 'CITE ADE; CITE AGETIP; CITE ASECNA; CITE BATA-ZONE CAP DES BICHES-CITE SENELEC; CITE BEL AIR; CITE BINAL (BINETA THIAM); CITE CAISSE DE SECURITE SOCIALE; CITE CAPEC; CITE COLGATE; CITE COLOBANE; CITE CORA FALL; CITE DIOKOUL GABON; CITE ENSUT; CITE FILAO; CITE IMPRIMERIE; CITE IRD (ORSTOM); CITE KEUR SERIGNE KOKI-ANDRE KENNY; CITE KHALIFA ABABACAR SY; CITE MAME SIGA; CITE MAME SIGA I; CITE MAME SIGA II; CITE MBAO HORIZON; CITE MECS; CITE MILLIONNAIRE; CITE MTOA; CITE PAMECAS; CITE PARAGES; CITE POSTE; CITE RADIO; CITE SAGAM; CITE SAGEF I; CITE SAGEF II; CITE SANTE (CHS); CITE SAPEURS POMPIERS; CITE SAR; CITE SENELEC; CITE SERIGNE MANSOUR SY; CITE SHS; CITE SIPRES; CITE SOBOA; CITE SOCABEG; CITE SONACOS; CITE SONATEL; CITE SONATEL-ZAC MBAO; CTE TECHNICIENS DES EAUX (SDE); DAROU SALAM AZUR; DIOKOUL KAW; DIOKOUL KHER I; DIOKOUL KHER NORD; DIOKOUL LANSAR; DIOKOUL NDIAYENE; DIOKOUL NDIOURENE; DIOKOUL WAGUE; GUENDEL I; HLM I; HLM II; HLM III NDEFAN; LEONA VALDA; MEDINA ZAC MBAO; MEDINE; MOUSDALIFA SOCABEG; NDEUCKOU; NGUESSOU; RUFISQUE II OUEST; TAIF; THIOKHO'),
  ('GOLF SUD', 'Golf Sud', null, 'CHAMPS DE COURSE; CITE ALIOU SOW; CITE ATEPA; CITE DES ENSEIGNANTS; CITE DOUANES; CITE FADIA; CITE FAYECAL; CITE IBRAHIMA DIOP; CITE SHS; FITH MITH; GUENTEBA I; GUENTEBA II; GUENTEBA III; HAMO I; HAMO II; HAMO III; HLM LAS PALMAS BLOC I; HLM LAS PALMAS BLOC II; HLM LAS PALMAS BLOC III; PARCELLES ASSAINIES UNITE I; PARCELLES ASSAINIES UNITE II; PARCELLES ASSAINIES UNITE III; PARCELLES ASSAINIES UNITE IV; PARCELLES ASSAINIES UNITE V; PARCELLES ASSAINIES UNITE VI; RASS MISSION; STATION X; TAIBA; TECHNOPOLE NIAYES'),
  ('SAM  NOTAIRE', 'Sam Notaire', null, 'CITE ADAMA DIOP; CITE BARRY ET LY; CITE HAMO TEFESS; CITE URBANISME; DAROU MINAM; DAROU SALAM I; DAROU SALAM II; DIAMAGUEUNE; GIBRALTAR I; GIBRALTAR II; GOLF NORD EST; GOLF NORD I; GOLF NORD I BIS; GOLF NORD II; GOLF NORD II B; GUEULE TAPEE; GUEULE TAPEE II; HLM PARIS; MBODE I; MBODE II; MBODE III; MBODE IV; MBODE V; MBODE VI A; MBODE VI A BIS; MBODE VI B; NOTAIRE EST; NOTAIRE NORD; NOTAIRE OUEST; NOTAIRE SUD; PYROTECHNIQUE; SAM GUEDIAWAYE'),
  ('N’DIAREME LIMAMOULAYE', 'Ndiarème Limamoulaye', null, 'ANGLE MOUSSE DAROU NAHIM; ANGLE MOUSSE II; ANGLE MOUSSE III; HAMO IV; HAMO V; HAMO VI; NDIAREME I; NIMZAT II; NIMZAT III; NIMZAT NDIOLOFENE; NIMZAT TAPITO I; NIMZAT TAPITO II; NIMZAT V'),
  ('WAKHINANE NIMZATT', 'Wakhinane Nimzatt', null, 'ALMINKO; ANGLE MOUSSE II; BAYE LAYE; CITE ABDOU KARIM FALL; CITE AIR AFRIQUE; CITE BIAGUI; CITE CAISSE DE SECURITE SOCIALE (SERIGNE SALIOU); CITE COMICO II; CITE COUR SUPREME; CITE DARE SALAM; CITE GADAYE; CITE JUSTICE; CITE MADIENG KHARY DIENG; CITE MARCEL MAHE; CITE MINISTERE COOPERATIVE ET PLAN; CITE MUNICIPALITE; CITE RONDON; CITE SANTE; CITE SAR; CITE SDE; CITE SENELEC; CITE SENTENAC; CITE SOFRACO; CITE SOLEIL; CITE SORES; CITE TRESOR; DAROU KHOUDOSS; DAROU RAHMANE I B; DAROU RAHMANE II; DAROU RAHMANE IV; DAROU RAHMANE VI; DAROU RAHMANE VII; DAROU RAHMANE VIII; DAROU SALAM; DAROUKHANE I; DAROUKHANE II; KAWSARA; KIP KM I; KIP KM II; KIP KOKO; NDIOBENE (CITE VIVIANE); NIMZATT; NIMZATT CARREFOUR; TIVAOUANE; TOUBA GUEDIAWAYE; WAKHINANE; WAKHINANE IV'),
  ('MEDINA GOUNASS', 'Médina Gounass', null, 'BAGDAD I; BAGDAD II; CHAMPS DE COURSES; DAROU RAHMANE IV A; DEMBA SOW (PARC); LANSAR II C; MEDINA GOUNASS AB BIS; MEDINA GOUNASS I A; MEDINA GOUNASS I B; MEDINA GOUNASS I B V; MEDINA GOUNASS I C; MEDINA GOUNASS II; MEDINA GOUNASS II B; MEDINA GOUNASS II BIS; MEDINA GOUNASS III; MEDINA GOUNASS III B; MEDINA GOUNASS IV A; SANT YALLA II; SANT YALLA II BIS')
) v(a, b, d, items), unnest(string_to_array(v.items, '; ')) x;
update public.quartiers q set department = c.department from public.communes c where c.name = q.commune and q.department is null;

-- limites des communes (OpenStreetMap), stockées comme listes de tronçons [[lat,lng],…] (règle pair-impair)
create table if not exists public.commune_boundaries (
  osm_id bigint primary key,
  osm_name text not null,
  commune text not null,
  ways jsonb not null,
  minlat float8 not null, maxlat float8 not null, minlng float8 not null, maxlng float8 not null
);
alter table public.commune_boundaries enable row level security;

create table if not exists public.commune_edges (
  osm_id bigint not null, commune text not null,
  a0 float8 not null, o0 float8 not null, a1 float8 not null, o1 float8 not null,
  lo float8 not null, hi float8 not null
);
create index if not exists commune_edges_lat on public.commune_edges (lo, hi);
alter table public.commune_edges enable row level security;

-- commune officielle contenant le point (règle pair-impair sur les tronçons de limite ; la plus petite commune gagne)
create or replace function public.commune_at(p_lat float8, p_lng float8) returns text
language sql stable security definer set search_path = public as $$
  select e.commune from commune_edges e join commune_boundaries b on b.osm_id = e.osm_id
  where e.lo <= p_lat and e.hi > p_lat and p_lng < (e.o1 - e.o0) * (p_lat - e.a0) / (e.a1 - e.a0) + e.o0
  group by e.osm_id, e.commune, b.maxlat, b.minlat, b.maxlng, b.minlng
  having count(*) % 2 = 1
  order by (b.maxlat - b.minlat) * (b.maxlng - b.minlng) limit 1
$$;
grant execute on function public.commune_at(float8, float8) to anon, authenticated;

-- import des limites depuis une réponse Overpass (relation … out geom) déjà reçue par pg_net
create or replace function public.ingest_commune_boundaries(resp jsonb) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  insert into commune_boundaries (osm_id, osm_name, commune, ways, minlat, maxlat, minlng, maxlng)
  select x.id, x.nm, c.name, x.ways, x.a1, x.a2, x.o1, x.o2
  from (
    select (e ->> 'id')::bigint id, e -> 'tags' ->> 'name' nm,
           (select jsonb_agg(g.pts) from (
              select (select jsonb_agg(jsonb_build_array((p ->> 'lat')::float8, (p ->> 'lon')::float8)) from jsonb_array_elements(m -> 'geometry') p) pts
              from jsonb_array_elements(e -> 'members') m where m ->> 'type' = 'way' and m ? 'geometry') g) ways,
           (select min((p ->> 'lat')::float8) from jsonb_array_elements(e -> 'members') m, jsonb_array_elements(m -> 'geometry') p) a1,
           (select max((p ->> 'lat')::float8) from jsonb_array_elements(e -> 'members') m, jsonb_array_elements(m -> 'geometry') p) a2,
           (select min((p ->> 'lon')::float8) from jsonb_array_elements(e -> 'members') m, jsonb_array_elements(m -> 'geometry') p) o1,
           (select max((p ->> 'lon')::float8) from jsonb_array_elements(e -> 'members') m, jsonb_array_elements(m -> 'geometry') p) o2
    from jsonb_array_elements(resp -> 'elements') e
    where e ->> 'type' = 'relation' and e -> 'tags' ->> 'admin_level' = '8'
  ) x
  cross join lateral (
    select c.name from communes c
    order by (place_key(c.name) = place_key(x.nm)) desc,
             (replace(place_key(c.name), ' ', '') = replace(place_key(x.nm), ' ', '')) desc,
             similarity(place_key(c.name), place_key(x.nm)) desc
    limit 1) c
  where x.ways is not null
    and (place_key(c.name) = place_key(x.nm) or replace(place_key(c.name), ' ', '') = replace(place_key(x.nm), ' ', '')
         or similarity(place_key(c.name), place_key(x.nm)) >= 0.6)
  on conflict (osm_id) do update set ways = excluded.ways, commune = excluded.commune, osm_name = excluded.osm_name,
    minlat = excluded.minlat, maxlat = excluded.maxlat, minlng = excluded.minlng, maxlng = excluded.maxlng;
  get diagnostics n = row_count;
  delete from commune_edges where true;
  insert into commune_edges (osm_id, commune, a0, o0, a1, o1, lo, hi)
  select b.osm_id, b.commune, (w -> i ->> 0)::float8, (w -> i ->> 1)::float8, (w -> (i + 1) ->> 0)::float8, (w -> (i + 1) ->> 1)::float8,
         least((w -> i ->> 0)::float8, (w -> (i + 1) ->> 0)::float8), greatest((w -> i ->> 0)::float8, (w -> (i + 1) ->> 0)::float8)
  from commune_boundaries b, jsonb_array_elements(b.ways) w, generate_series(0, jsonb_array_length(w) - 2) i
  where (w -> i ->> 0)::float8 <> (w -> (i + 1) ->> 0)::float8;
  return n;
end $$;
revoke execute on function public.ingest_commune_boundaries(jsonb) from public, anon, authenticated;

alter table public.establishments add column if not exists neighborhood_raw text, add column if not exists commune_raw text;

-- applique les noms officiels aux fiches publiées (réversible : anciennes valeurs dans *_raw)
create or replace function public.apply_official_places() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n_c int; n_q int; n_qx int; n_lq int;
begin
  -- quartiers sans commune actuelle (Keur Massar, Pikine Sud) : commune lue sur la carte si le lieu OSM du même nom y est
  update quartiers q set lat = g.lat, lng = g.lng
  from (select distinct on (place_key(name)) place_key(name) k, lat, lng from osm_gazetteer
        where kind in ('neighbourhood', 'quarter', 'suburb', 'village', 'hamlet', 'locality') order by place_key(name)) g
  where g.k = q.key and q.lat is null
    and (select count(*) from quartiers q2 where q2.key = q.key) = 1;
  update quartiers q set commune = commune_at(q.lat, q.lng) where q.commune is null and q.lat is not null and commune_at(q.lat, q.lng) is not null;
  -- 1) commune : officielle déjà → gardée ; sinon commune lue sur la carte au point de la fiche
  -- (une fiche qui deviendrait identique à une autre — même nom, commune, adresse — n'est pas touchée : doublon à revoir)
  update establishments e set commune_raw = coalesce(e.commune_raw, e.commune), commune = x.c
  from (select y.* from (
          select id, name, address, commune_at(lat, lng) c,
                 row_number() over (partition by norm_text(name), norm_text(commune_at(lat, lng)), norm_text(address) order by created_at) rn
          from establishments
          where status = 'published' and (commune is null or commune not in (select name from communes))) y
        where y.rn = 1 and y.c is not null
          and not exists (select 1 from establishments o where o.id <> y.id and norm_text(o.name) = norm_text(y.name) and norm_text(o.commune) = norm_text(y.c)
                          and norm_text(o.address) = norm_text(y.address))) x
  where x.id = e.id and e.commune is distinct from x.c;
  get diagnostics n_c = row_count;
  -- commune non officielle restée sans correspondance : retirée (conservée dans commune_raw)
  update establishments e set commune_raw = coalesce(e.commune_raw, e.commune), commune = null
  where e.status = 'published' and e.commune is not null and e.commune not in (select name from communes)
    and not exists (select 1 from establishments o where o.id <> e.id and norm_text(o.name) = norm_text(e.name)
                    and norm_text(o.commune) = '' and norm_text(o.address) = norm_text(e.address));
  -- 2) quartier : nom officiel de la même commune (ou unique dans la région) ; un nom de commune n'est pas un quartier
  -- règle : même commune ; ou quartier encore sans commune actuelle (Keur Massar, Pikine Sud) du même département ;
  -- ou fiche sans commune et nom unique dans la région. Toujours recalculé depuis la valeur d'origine (neighborhood_raw).
  update establishments e set neighborhood_raw = coalesce(e.neighborhood_raw, e.neighborhood), neighborhood = m.name
  from (
    select e2.id, (select q.name from quartiers q
                   where q.key = place_key(coalesce(e2.neighborhood_raw, e2.neighborhood))
                     and (q.commune = e2.commune
                          or (q.commune is null and q.department = (select c.department from communes c where c.name = e2.commune))
                          or (e2.commune is null and (select count(*) from quartiers q3 where q3.key = q.key) = 1))
                   order by (q.commune = e2.commune) desc nulls last limit 1) name
    from establishments e2 where e2.status = 'published' and coalesce(e2.neighborhood_raw, e2.neighborhood) is not null) m
  where m.id = e.id and e.neighborhood is distinct from m.name;
  get diagnostics n_q = row_count;
  n_qx := 0;
  update establishments e set loc_district = commune_at(e.lat, e.lng) where e.status = 'published' and e.lat is not null;
  update establishments e set loc_quarter = (select q.name from quartiers q where q.key = place_key(e.loc_quarter)
                                             and (q.commune = e.loc_district
                                                  or (q.commune is null and q.department = (select c.department from communes c where c.name = e.loc_district)))
                                             limit 1)
  where e.status = 'published' and e.loc_quarter is not null;
  get diagnostics n_lq = row_count;
  return jsonb_build_object('communes_corrigees', n_c, 'quartiers_officiels', n_q, 'quartiers_retires', n_qx, 'quartiers_calcules_revus', n_lq);
end $$;
revoke execute on function public.apply_official_places() from public, anon, authenticated;
drop function if exists public.rebuild_quartiers();
drop function if exists public.quartier_norm(text);
