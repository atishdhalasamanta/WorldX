-- ============================================================================
-- Artists table enhancement migration
-- Adds missing columns for the production-ready artist module
-- ============================================================================

-- Add missing columns
alter table public.artists
  add column if not exists display_name text,
  add column if not exists banner_url text,
  add column if not exists photo_storage_path text,
  add column if not exists banner_storage_path text,
  add column if not exists is_verified boolean not null default false,
  add column if not exists is_active boolean not null default true,
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_trending boolean not null default false,
  add column if not exists is_recommended boolean not null default false,
  add column if not exists published boolean not null default true,
  add column if not exists visibility text not null default 'public',
  add column if not exists display_order integer not null default 0,
  add column if not exists published_at timestamptz,
  add column if not exists deleted_at timestamptz,
  add column if not exists followers integer not null default 0,
  add column if not exists plays integer not null default 0,
  add column if not exists metadata jsonb default '{}'::jsonb,
  add column if not exists verification_status text not null default 'unverified',
  add column if not exists verification_requested_at timestamptz,
  add column if not exists verified_at timestamptz,
  add column if not exists verified_by uuid,
  add column if not exists rejection_reason text;

-- Create artists storage bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artists',
  'artists',
  true,
  5242880,
  '{"image/jpeg","image/png","image/webp"}'::text[]
)
on conflict (id) do nothing;

-- Storage RLS policies
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'artists_storage_select_public'
  ) then
    create policy "artists_storage_select_public"
      on storage.objects for select
      using (bucket_id = 'artists');
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'artists_storage_insert_admin'
  ) then
    create policy "artists_storage_insert_admin"
      on storage.objects for insert
      with check (
        bucket_id = 'artists'
        and exists (
          select 1 from admin_accounts
          where email = auth.jwt() ->> 'email'
          and role = 'admin'
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'artists_storage_update_admin'
  ) then
    create policy "artists_storage_update_admin"
      on storage.objects for update
      using (
        bucket_id = 'artists'
        and exists (
          select 1 from admin_accounts
          where email = auth.jwt() ->> 'email'
          and role = 'admin'
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'artists_storage_delete_admin'
  ) then
    create policy "artists_storage_delete_admin"
      on storage.objects for delete
      using (
        bucket_id = 'artists'
        and exists (
          select 1 from admin_accounts
          where email = auth.jwt() ->> 'email'
          and role = 'admin'
        )
      );
  end if;
end $$;

-- Update artists RLS to allow admin operations based on admin_accounts
drop policy if exists "artists_insert_admin" on public.artists;
drop policy if exists "artists_update_admin" on public.artists;
drop policy if exists "artists_delete_admin" on public.artists;

create policy "artists_insert_admin"
  on public.artists for insert
  with check (
    exists (
      select 1 from admin_accounts
      where email = auth.jwt() ->> 'email'
      and role = 'admin'
    )
  );

create policy "artists_update_admin"
  on public.artists for update
  using (
    exists (
      select 1 from admin_accounts
      where email = auth.jwt() ->> 'email'
      and role = 'admin'
    )
  );

create policy "artists_delete_admin"
  on public.artists for delete
  using (
    exists (
      select 1 from admin_accounts
      where email = auth.jwt() ->> 'email'
      and role = 'admin'
    )
  );

-- Add trigger for updated_at
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_artists_updated_at on public.artists;
create trigger update_artists_updated_at
  before update on public.artists
  for each row
  execute function public.update_updated_at_column();
