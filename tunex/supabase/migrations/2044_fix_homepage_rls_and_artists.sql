-- Fix RLS policies for homepage tables to allow public read access
-- This fixes the issue where unauthenticated users cannot view the homepage

-- ============================================
-- HOMEPAGE SECTIONS RLS Policies
-- ============================================
DROP POLICY IF EXISTS "anon_can_read_active_homepage_sections" ON homepage_sections;
CREATE POLICY "anon_can_read_active_homepage_sections"
ON homepage_sections FOR SELECT
USING (status = 'active');

-- ============================================
-- EXPLORE SECTIONS RLS Policies
-- ============================================
DROP POLICY IF EXISTS "anon_can_read_active_explore_sections" ON explore_sections;
CREATE POLICY "anon_can_read_active_explore_sections"
ON explore_sections FOR SELECT
USING (status = 'active');
