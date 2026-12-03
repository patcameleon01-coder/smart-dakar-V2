-- Classement des itinéraires : un changement de bus coûte plus cher (attente incertaine, second ticket) : pénalité portée
-- de 5 à 10 min dans le tri. Et le meilleur trajet SANS changement, s'il existe, figure toujours parmi les 5 propositions
-- (Médina → SAMU : l'AFTU 1 directe passait au 6e rang derrière des trajets BRT + AFTU).
do $d$ declare src text;
  o1 text := '+ abs(d.pos - x.pos2) / s2.m_per_min + d.walk_m * 1.3 / 80 + 5 score';
  o2 text := 'select coalesce(jsonb_agg(j order by score), ''[]''::jsonb) from (select j, score from ranked order by score limit 5) z';
begin
  select pg_get_functiondef('public.plan_trip_v2(double precision, double precision, double precision, double precision, integer)'::regprocedure) into src;
  if position(o1 in src) = 0 or position(o2 in src) = 0 then raise exception 'patch classement incomplet'; end if;
  src := replace(src, o1, '+ abs(d.pos - x.pos2) / s2.m_per_min + d.walk_m * 1.3 / 80 + 10 score');
  src := replace(src, o2, 'select coalesce(jsonb_agg(j order by score), ''[]''::jsonb) from (
  select j, score from (
    select j, score, row_number() over (order by (j ->> ''kind'' = ''direct'' and rd = 1) desc, score) pick
    from (select j, score, row_number() over (partition by j ->> ''kind'' order by score) rd from ranked) r0
  ) r1 where pick <= 5) z');
  execute src;
end $d$;
