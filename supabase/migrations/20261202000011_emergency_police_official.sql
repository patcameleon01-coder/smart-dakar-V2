-- 17 : cité dans un communiqué de la Direction générale de la Police nationale (9 octobre 2026), relayé par Le Petit Journal Dakar.
update public.emergency_numbers set
  note_fr = 'Cité dans un communiqué de la Direction générale de la Police nationale du 9 octobre 2026 (appel gratuit), relayé par la presse.',
  note_en = 'Given in a communiqué of the National Police headquarters dated 9 October 2026 (free call), reported by the press.',
  source_name = 'Communiqué DGPN du 9 oct. 2026 — Le Petit Journal Dakar',
  source_url = 'https://lepetitjournal.com/dakar/senegal-la-police-nationale-met-en-garde-contre-une-campagne-darnaques-ciblant-le-mobile-money',
  consulted_on = '2026-12-02', updated_at = now()
where slug = 'police-secours';
-- 18 : le site officiel de la BNSP n'affiche pas de numéro d'urgence ; on le dit honnêtement.
update public.emergency_numbers set
  note_fr = 'Numéro donné par plusieurs guides concordants ; le site officiel de la Brigade nationale des sapeurs-pompiers ne l''affiche pas (vérifié le 2 décembre 2026).',
  note_en = 'Given by several matching guides; the official fire brigade website does not display it (checked 2 December 2026).',
  consulted_on = '2026-12-02', updated_at = now()
where slug = 'sapeurs-pompiers';
-- Numéro vert de la Police nationale, même communiqué.
insert into public.emergency_numbers (slug, number, label_fr, label_en, note_fr, note_en, source_name, source_url, consulted_on, sort_order, published)
select 'numero-vert-police', '800 00 17 00', 'Numéro vert de la Police nationale', 'National Police toll-free line',
  'Cité avec le 17 dans le communiqué de la Direction générale de la Police nationale du 9 octobre 2026 (appel gratuit).',
  'Given with 17 in the National Police headquarters communiqué of 9 October 2026 (free call).',
  'Communiqué DGPN du 9 oct. 2026 — Le Petit Journal Dakar',
  'https://lepetitjournal.com/dakar/senegal-la-police-nationale-met-en-garde-contre-une-campagne-darnaques-ciblant-le-mobile-money',
  '2026-12-02', coalesce((select max(sort_order) from public.emergency_numbers), 0) + 1, true
where not exists (select 1 from public.emergency_numbers where slug = 'numero-vert-police');
