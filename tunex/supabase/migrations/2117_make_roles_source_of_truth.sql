-- Migration: Make public.roles the single source of truth for /role
-- Date: 2026-09-16
--
-- - Drop restrictive name check so future roles can be added freely.
-- - Remove super_admin from public.roles.
-- - Ensure admin and user roles exist.

ALTER TABLE public.roles DROP CONSTRAINT IF EXISTS roles_name_check;

DELETE FROM public.roles WHERE name = 'super_admin';

INSERT INTO public.roles (name, display_name, description, permissions, is_system_role)
VALUES ('admin', 'Admin', 'TuneX administrator', '{}'::jsonb, true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.roles (name, display_name, description, permissions, is_system_role)
VALUES ('user', 'User', 'TuneX user', '{}'::jsonb, true)
ON CONFLICT (name) DO NOTHING;
