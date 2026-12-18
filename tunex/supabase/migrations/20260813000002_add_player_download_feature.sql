-- Add the download feature flag without replacing any administrator choices.
-- app_settings is the existing centralized configuration store.
update public.app_settings
set value = jsonb_set(
  coalesce(value, '{}'::jsonb),
  '{download}',
  coalesce(value->'download', '{"enabled": true}'::jsonb),
  true
),
updated_at = now()
where key = 'player_features_config';

-- Let existing realtime-enabled clients observe player configuration changes.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.app_settings;
  end if;
exception
  when duplicate_object then null;
end $$;
