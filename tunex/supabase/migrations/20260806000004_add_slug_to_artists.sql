-- ============================================================================
-- Add slug field to artists table for URL-friendly artist pages
-- ============================================================================

-- Add slug column
alter table public.artists
  add column if not exists slug text;

-- Create unique index on slug
create unique index if not exists artists_slug_idx on public.artists(slug) where slug is not null;

-- Generate slugs for existing artists
update public.artists
set slug = lower(regexp_replace(name, '[^a-zA-Z0-9\s-]', '', 'g'))
where slug is null;

-- Clean up slugs: replace spaces with hyphens, remove consecutive hyphens
update public.artists
set slug = regexp_replace(regexp_replace(slug, '\s+', '-', 'g'), '-+', '-', 'g')
where slug is not null;

-- Ensure slugs are unique by appending ID if needed
do $$
declare
  artist_record record;
  base_slug text;
  counter integer;
  final_slug text;
begin
  for artist_record in select id, slug from public.artists where slug is not null loop
    base_slug := artist_record.slug;
    counter := 1;
    final_slug := base_slug;
    
    -- Check if slug is unique
    while exists (select 1 from public.artists where slug = final_slug and id != artist_record.id) loop
      final_slug := base_slug || '-' || counter;
      counter := counter + 1;
    end loop;
    
    -- Update if slug changed
    if final_slug != artist_record.slug then
      update public.artists set slug = final_slug where id = artist_record.id;
    end if;
  end loop;
end $$;

-- Add comment
comment on column public.artists.slug is 'URL-friendly identifier for artist pages';
