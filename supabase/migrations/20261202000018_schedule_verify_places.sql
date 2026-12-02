-- Lancement nocturne du contrôle automatique (fonction Supabase « verify-places ») par la base elle-même.
-- La clé utilisée est la clé publique « anon » (déjà présente dans l'application) : la fonction ne fait rien sans le secret Google, et chaque fiche
-- n'est contrôlée qu'une fois tous les 30 jours, ce qui plafonne le volume même en cas d'appels répétés.
do $$ begin
  -- Base de test locale : ni pg_net ni pg_cron, on ne planifie rien.
  if not exists (select 1 from pg_available_extensions where name = 'pg_net') or not exists (select 1 from pg_extension where extname = 'pg_cron') then
    return;
  end if;
  create extension if not exists pg_net;
  perform cron.unschedule(jobid) from cron.job where jobname = 'verify-places-nightly';
  perform cron.schedule('verify-places-nightly', '41 2 * * *', $job$
    select net.http_post(
      url := 'https://dgcijuuxccuirsrqjids.supabase.co/functions/v1/verify-places',
      headers := jsonb_build_object('Content-Type', 'application/json',
                                    'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnY2lqdXV4Y2N1aXJzcnFqaWRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0ODQ1MzcsImV4cCI6MjEwOTA2MDUzN30.fohdWcQLg_3msGVdibVDXu6zBpZY6wxaaZfj84EZ10I'),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000)
  $job$);
end $$;
