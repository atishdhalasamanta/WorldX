-- Fix missing slug column on artists table
-- Error: {"code":"42703","message":"column artists.slug does not exist"}

alter table public.artists
  add column if not exists slug text;

create unique index if not exists artists_slug_idx
  on public.artists(slug)
  where slug is not null;

comment on column public.artists.slug is 'URL-friendly identifier for artist pages';
