-- SAMU : source officielle (site du ministère de la Santé, bandeau « SAMU – Composer le 1515 »), consultée le 2026-12-02.
update public.emergency_numbers set
  note_fr = 'Numéro du SAMU national affiché par le ministère de la Santé et de l''Action sociale. Appel gratuit.',
  note_en = 'National SAMU number shown by the Ministry of Health and Social Action. Free call.',
  source_name = 'Ministère de la Santé et de l''Action sociale (sante.gouv.sn)',
  source_url = 'https://sante.gouv.sn/',
  consulted_on = '2026-12-02', updated_at = now()
where slug = 'samu';
insert into public.emergency_numbers (slug, number, label_fr, label_en, note_fr, note_en, source_name, source_url, consulted_on, sort_order, published)
select 'numero-vert-sante', '800 00 50 50', 'Numéro vert du ministère de la Santé', 'Ministry of Health toll-free line',
  'Numéro vert affiché par le ministère de la Santé et de l''Action sociale (informations santé).',
  'Toll-free line shown by the Ministry of Health and Social Action (health information).',
  'Ministère de la Santé et de l''Action sociale (sante.gouv.sn)', 'https://sante.gouv.sn/', '2026-12-02',
  coalesce((select max(sort_order) from public.emergency_numbers), 0) + 1, true
where not exists (select 1 from public.emergency_numbers where slug = 'numero-vert-sante');
