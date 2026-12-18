-- ============================================================================
-- TuneX — Player Feature Configuration Migration
-- ============================================================================
-- This migration adds centralized player feature configuration to app_settings
-- Allows Admin Dashboard to control which player features are available
-- ============================================================================

-- Insert or update player feature configuration in app_settings
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'app_settings') then
    -- Sleep Timer Configuration (already exists, update to ensure consistency)
    insert into public.app_settings (key, value, category, description, is_public)
    values (
      'sleep_timer_config',
      '{"enabled": true, "available_durations": [5, 10, 15, 30, 45, 60], "allow_end_of_song": true, "default_duration": 30, "default_mode": "minutes"}'::jsonb,
      'player',
      'Global Sleep Timer options and configurations for TuneX player',
      true
    )
    on conflict (key) do update
    set value = excluded.value,
        updated_at = now();

    -- Player Features Configuration
    insert into public.app_settings (key, value, category, description, is_public)
    values (
      'player_features_config',
      '{
        "sleep_timer": {"enabled": true},
        "connect_device": {"enabled": true},
        "lyrics": {"enabled": true},
        "download": {"enabled": true},
        "queue": {"enabled": true},
        "theater_mode": {"enabled": true},
        "crossfade": {"enabled": true},
        "waveform": {"enabled": true},
        "smart_dj": {"enabled": true},
        "radio": {"enabled": true},
        "mood_radio": {"enabled": true},
        "fusion": {"enabled": true},
        "tunex_jam": {"enabled": true}
      }'::jsonb,
      'player',
      'Centralized player feature availability configuration controlled by Admin Dashboard',
      true
    )
    on conflict (key) do update
    set value = excluded.value,
        updated_at = now();
  end if;
end $$;

-- Ensure RLS policies allow public read access for player settings
drop policy if exists "app_settings_select_public" on public.app_settings;
create policy "app_settings_select_public"
  on public.app_settings for select
  using (is_public = true OR key IN ('sleep_timer_config', 'player_features_config'));

-- Create admin-only write policy for player settings
drop policy if exists "app_settings_update_admin" on public.app_settings;
create policy "app_settings_update_admin"
  on public.app_settings for update
  using (
    key IN ('sleep_timer_config', 'player_features_config') AND
    EXISTS (
      SELECT 1 FROM public.admin
      WHERE admin.supabase_user_id = auth.uid()
      AND admin.role = 'admin'
      AND admin.approval_status = 'approved'
    )
  );

-- Create admin-only insert policy for player settings
drop policy if exists "app_settings_insert_admin" on public.app_settings;
create policy "app_settings_insert_admin"
  on public.app_settings for insert
  with check (
    key IN ('sleep_timer_config', 'player_features_config') AND
    EXISTS (
      SELECT 1 FROM public.admin
      WHERE admin.supabase_user_id = auth.uid()
      AND admin.role = 'admin'
      AND admin.approval_status = 'approved'
    )
  );

-- Update trigger for updated_at
drop trigger if exists app_settings_touch_updated_at on public.app_settings;
create trigger app_settings_touch_updated_at
  before update on public.app_settings
  for each row execute function public.touch_updated_at();

-- Add index for faster player config lookups
create index if not exists app_settings_category_key_idx on public.app_settings (category, key);
