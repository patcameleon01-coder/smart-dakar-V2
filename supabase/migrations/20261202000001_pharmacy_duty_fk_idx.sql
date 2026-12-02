-- Index sur les clés étrangères de pharmacy_duty (suppression en cascade et jointures).
create index if not exists pharmacy_duty_created_by_idx on public.pharmacy_duty (created_by);
