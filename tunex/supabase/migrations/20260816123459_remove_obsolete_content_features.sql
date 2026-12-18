-- ============================================
-- REMOVE OBSOLETE CONTENT FEATURES
-- Keeps only: explore_sections, explore_section_songs, homepage_sections
-- ============================================

-- Drop views first (they depend on tables)
DROP VIEW IF EXISTS public.active_explore_collections CASCADE;
DROP VIEW IF EXISTS public.active_story_cards CASCADE;
DROP VIEW IF EXISTS public.active_music_universe_categories CASCADE;
DROP VIEW IF EXISTS public.active_energy_levels CASCADE;
DROP VIEW IF EXISTS public.active_emotion_spaces CASCADE;
DROP VIEW IF EXISTS public.active_time_machine_periods CASCADE;
DROP VIEW IF EXISTS public.active_rising_stars CASCADE;
DROP VIEW IF EXISTS public.active_creator_spotlight CASCADE;
DROP VIEW IF EXISTS public.active_sound_waves CASCADE;
DROP VIEW IF EXISTS public.active_hidden_vault CASCADE;
DROP VIEW IF EXISTS public.active_community_picks CASCADE;
DROP VIEW IF EXISTS public.active_ai_recommendations CASCADE;
DROP VIEW IF EXISTS public.active_daily_journeys CASCADE;
DROP VIEW IF EXISTS public.active_explore_challenges CASCADE;
DROP VIEW IF EXISTS public.active_tunex_originals CASCADE;
DROP VIEW IF EXISTS public.active_countries CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS public.increment_explore_section_song_count CASCADE;
DROP FUNCTION IF EXISTS public.decrement_explore_section_song_count CASCADE;

-- Drop tables (in reverse dependency order)
DROP TABLE IF EXISTS public.explore_challenges CASCADE;
DROP TABLE IF EXISTS public.tunex_originals CASCADE;
DROP TABLE IF EXISTS public.daily_journeys CASCADE;
DROP TABLE IF EXISTS public.ai_recommendations CASCADE;
DROP TABLE IF EXISTS public.community_picks CASCADE;
DROP TABLE IF EXISTS public.hidden_vault_items CASCADE;
DROP TABLE IF EXISTS public.sound_waves CASCADE;
DROP TABLE IF EXISTS public.creator_spotlight CASCADE;
DROP TABLE IF EXISTS public.rising_stars CASCADE;
DROP TABLE IF EXISTS public.country_music CASCADE;
DROP TABLE IF EXISTS public.countries CASCADE;
DROP TABLE IF EXISTS public.time_machine_periods CASCADE;
DROP TABLE IF EXISTS public.emotion_spaces CASCADE;
DROP TABLE IF EXISTS public.energy_levels CASCADE;
DROP TABLE IF EXISTS public.music_universe_categories CASCADE;
DROP TABLE IF EXISTS public.story_cards CASCADE;
DROP TABLE IF EXISTS public.explore_collections CASCADE;

-- Drop indexes that were created for removed tables
DROP INDEX IF EXISTS public.idx_explore_collections_status CASCADE;
DROP INDEX IF EXISTS public.idx_explore_collections_priority CASCADE;
DROP INDEX IF EXISTS public.idx_story_cards_status CASCADE;
DROP INDEX IF EXISTS public.idx_story_cards_priority CASCADE;
DROP INDEX IF EXISTS public.idx_music_universe_categories_status CASCADE;
DROP INDEX IF EXISTS public.idx_energy_levels_status CASCADE;
DROP INDEX IF EXISTS public.idx_emotion_spaces_status CASCADE;
DROP INDEX IF EXISTS public.idx_time_machine_periods_status CASCADE;
DROP INDEX IF EXISTS public.idx_countries_status CASCADE;
DROP INDEX IF EXISTS public.idx_rising_stars_status CASCADE;
DROP INDEX IF EXISTS public.idx_creator_spotlight_status CASCADE;
DROP INDEX IF EXISTS public.idx_sound_waves_status CASCADE;
DROP INDEX IF EXISTS public.idx_hidden_vault_items_status CASCADE;
DROP INDEX IF EXISTS public.idx_community_picks_status CASCADE;
DROP INDEX IF EXISTS public.idx_ai_recommendations_status CASCADE;
DROP INDEX IF EXISTS public.idx_daily_journeys_status CASCADE;
DROP INDEX IF EXISTS public.idx_explore_challenges_status CASCADE;
DROP INDEX IF EXISTS public.idx_tunex_originals_status CASCADE;

-- Remove tables from realtime publication
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'explore_collections') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE explore_collections;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'story_cards') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE story_cards;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'music_universe_categories') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE music_universe_categories;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'energy_levels') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE energy_levels;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'emotion_spaces') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE emotion_spaces;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'time_machine_periods') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE time_machine_periods;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'countries') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE countries;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'rising_stars') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE rising_stars;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'creator_spotlight') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE creator_spotlight;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'sound_waves') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE sound_waves;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'hidden_vault_items') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE hidden_vault_items;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'community_picks') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE community_picks;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'ai_recommendations') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE ai_recommendations;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'daily_journeys') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE daily_journeys;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'explore_challenges') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE explore_challenges;
  END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'tunex_originals') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE tunex_originals;
  END IF;
END $$;
